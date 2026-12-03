-- 273 — Luật chốt tiền, đợt 1b (anh Tiến chốt 03/12/2026): tiền đã chuyển khỏi tài khoản quán = phiếu "Chuyển tiền về quỹ" làm ngay trong ca.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md (Đợt 1b). VÙNG KHOÁ 1 (tiền đối soát).
--  1. Ca có ngân hàng nhận về số âm (app__kt_bank_sum(r).received < 0 — tiền đã chuyển về Chủ): quản lý đối soát ca làm phiếu ở bước ② Tiền.
--     Quản lý CHỌN THÁNG của tiền (tháng của ca hoặc tháng trước). Lưu = một giao dịch:
--       - phiếu rút tài khoản (fund_withdrawals, cột mới report_id = ca, for_month = tháng chọn): tháng trước → rút cuối tháng, ngày cuối tháng đó
--         (trừ luôn tồn quỹ tài khoản của tháng đó); tháng của ca → rút giữa tháng theo ngày của ca;
--       - phần "chuyển ra" của tài khoản trong ca (bank_account_balances.transfers_out) cộng đúng số tiền phiếu → ca trở lại số nhận bình thường.
--     Dùng lại đường phiếu chi chuyển khoản loại "rút tiền" của ca (shift_bank_outs.kind = 'rut_quy'): xoá phiếu (app_ca_ve_quy_delete) thì cả hai cùng gỡ;
--     sửa / xoá thẳng phiếu rút ở chỗ khác bị chặn (trigger a0_bank_out đang có).
--  2. Ca từ 01/12/2026 còn nhận về số âm thì KHÔNG Hoàn thành được (app_stc_ds_done — mọi đường Hoàn thành đều qua đây).
--  3. Một tháng có thể có NHIỀU phiếu rút cuối tháng (bỏ luật "mỗi quán / tháng / loại tiền một phiếu" của tệp 267).
-- Chạy lại nhiều lần không sao. Không đổi dữ liệu có sẵn.
set local lock_timeout = '3s';

alter table public.fund_withdrawals add column if not exists for_month text;
alter table public.fund_withdrawals add column if not exists report_id bigint references public.shift_reports(id) on delete set null;

-- ===== 0. Phần âm của ngân hàng ca CHƯA được giải thích (anh Tiến 03/12 chiều) =====
-- received = ngân hàng ca nhận (app__kt_bank_sum — đã cộng phần chuyển ra, gồm phiếu Chuyển tiền về quỹ). Khoản quán trả hộ Kho tổng bằng chuyển khoản
-- đã ghi Nợ Kho tổng TRONG CA (shift_debts của ca, loại 'ck', người nợ Kho tổng) cũng giải thích phần âm. con = received + nợ Kho tổng đó; con < 0 mới phải làm phiếu.
create or replace function public.app__ca_ck_am(r public.shift_reports) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with b as (select (public.app__kt_bank_sum(r) ->> 'received')::bigint rec),
       k as (select coalesce(sum(d.amount), 0)::bigint kho from public.shift_debts d
              where d.report_id = r.id and d.kind = 'ck' and d.amount > 0 and (d.grp = 'kho' or lower(trim(coalesce(d.table_name, ''))) = 'kho tổng'))
  select jsonb_build_object('received', b.rec, 'kho', k.kho, 'con', case when b.rec is null then null else b.rec + k.kho end) from b, k $$;
revoke all on function public.app__ca_ck_am(public.shift_reports) from public, anon, authenticated;

-- ===== 1. Đọc: ngân hàng của ca + các phiếu chuyển về quỹ =====
create or replace function public.app_ca_ve_quy(p_report bigint)
 returns jsonb language plpgsql volatile security definer set search_path to 'public' as $f273$
declare r public.shift_reports; can boolean := false; cm text; pm text; rec bigint; am jsonb;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if not coalesce(public.app__ca_auto_ok(public.app_account(), r.branch_id), false) then raise exception 'Bạn không có quyền đối soát ca này.'; end if;
  if r.status = 'hoan_thanh' and not exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
    -- cùng cửa với lúc lưu phiếu (app_ca_ve_quy_save): cờ trang mới + ds_need(..., true) — vd ca đang chờ kế toán thì chưa làm phiếu được
    begin perform set_config('app.ds_moi', '1', true); perform public.app__stc_ds_need(r.id, true); perform public.app__ca_recon_require_ready(r.id); can := true; exception when others then can := false; end;
  end if;
  cm := left(r.work_date, 7); pm := to_char((cm || '-01')::date - interval '1 month', 'YYYY-MM');
  am := public.app__ca_ck_am(r); rec := (am ->> 'received')::bigint;
  return jsonb_build_object('report_id', r.id, 'received', rec, 'kho', (am ->> 'kho')::bigint, 'con', (am ->> 'con')::bigint,
    'need', coalesce((am ->> 'con')::bigint, 0) < 0 and r.work_date >= '2026-12-01', 'can', can,
    'accounts', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'bank', k.bank, 'account_no', k.account_no,
        'received', case when x.opening is not null and x.closing is not null then x.closing - x.opening + coalesce(x.transfers_out, 0) + coalesce(li.s, 0) - coalesce(lo.s, 0) end) order by k.id)
      from public.bank_accounts k
      join public.bank_account_balances x on x.report_id = r.id and x.account_id = k.id
      left join lateral (select sum(l.amount) s from public.bank_late_receipts l where l.origin_report_id = r.id and l.account_id = k.id) li on true
      left join lateral (select sum(l.amount) s from public.bank_late_receipts l where l.arrived_report_id = r.id and l.account_id = k.id) lo on true
     where k.branch_id = r.branch_id), '[]'),
    'slips', coalesce((select jsonb_agg(jsonb_build_object('out_id', o.id, 'withdrawal_id', w.id, 'amount', o.amount, 'account', k.bank || ' ' || k.account_no,
        'month', coalesce(w.for_month, left(w.wdate, 7)), 'kind', w.kind, 'status', w.status, 'note', o.note,
        'by', public.app__acc_name(o.created_by), 'at', o.created_at) order by o.id)
      from public.shift_bank_outs o join public.fund_withdrawals w on w.id = o.fund_withdrawal_id left join public.bank_accounts k on k.id = o.account_id
     where o.report_id = r.id and o.kind = 'rut_quy'), '[]'),
    'months', jsonb_build_array(
      jsonb_build_object('month', pm, 'closed', public.app__fin_locked(r.branch_id, pm || '-01'), 'ok', public.app__thang_cuoi(pm) >= public.app__fund_start()),
      jsonb_build_object('month', cm, 'closed', public.app__fin_locked(r.branch_id, cm || '-01'), 'ok', true)));
end $f273$;

-- ===== 1. Lưu phiếu =====
create or replace function public.app_ca_ve_quy_save(p_report bigint, p jsonb)
 returns bigint language plpgsql security definer set search_path to 'public' as $f273$
declare a public.accounts; r public.shift_reports; k public.bank_accounts; x public.bank_account_balances; b public.branches;
        amt bigint := nullif(p ->> 'amount', '')::bigint; m text := nullif(trim(coalesce(p ->> 'month', '')), ''); nt text := trim(coalesce(p ->> 'note', ''));
        cm text; kd text; d text; fw bigint; nid bigint; rec bigint; th text; o bigint;
begin
  perform public.app__xac_nhan(p);
  perform set_config('app.ds_moi', '1', true);
  r := public.app__stc_ds_need(p_report, true);   -- quyền đối soát ca, phiếu đã gửi, ca CHƯA Hoàn thành, tháng của ca chưa chốt
  perform public.app__ca_recon_require_ready(p_report);   -- ca đang chờ kế toán (thiếu file Fabi / số ngân hàng) thì chưa làm phiếu (như mọi phần kiểm tra của ca — tệp 104)
  a := public.app_account();
  perform 1 from public.shift_reports where id = p_report for update;
  if amt is null or amt <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  cm := left(r.work_date, 7);
  if m is null or m !~ '^\d{4}-\d{2}$' then raise exception 'Chọn tiền của tháng nào.'; end if;
  if m <> cm and m <> to_char((cm || '-01')::date - interval '1 month', 'YYYY-MM') then
    raise exception 'Chỉ chọn tiền của tháng của ca (%) hoặc tháng trước.', to_char((cm || '-01')::date, 'MM/YYYY'); end if;
  th := to_char((m || '-01')::date, 'MM/YYYY');
  if public.app__thang_cuoi(m) < public.app__fund_start() then raise exception 'Sổ quỹ bắt đầu từ %.', to_char(public.app__fund_start()::date, 'DD/MM/YYYY'); end if;
  if public.app__fin_locked(r.branch_id, m || '-01') then raise exception 'Tháng % của cơ sở này đã CHỐT — Chủ mở lại tháng trước khi ghi thêm phiếu rút.', th; end if;
  rec := (public.app__ca_ck_am(r) ->> 'con')::bigint;   -- phần âm còn lại sau Nợ Kho tổng ghi trong ca và các phiếu đã có
  if rec is null then raise exception 'Kế toán chưa nhập đủ số dư ngân hàng của ca này.'; end if;
  if rec >= 0 then raise exception 'Ngân hàng ca này không còn phần âm chưa có phiếu — không cần phiếu chuyển tiền về quỹ.'; end if;
  o := nullif(p ->> 'account_id', '')::bigint;
  if o is null then   -- không chọn: tài khoản tụt nhiều nhất trong ca
    select k2.id into o from public.bank_accounts k2 join public.bank_account_balances x2 on x2.report_id = r.id and x2.account_id = k2.id
     where k2.branch_id = r.branch_id and x2.opening is not null and x2.closing is not null
     order by x2.closing - x2.opening + coalesce(x2.transfers_out, 0), k2.id limit 1;
  end if;
  select * into k from public.bank_accounts where id = o;
  if k.id is null or k.branch_id <> r.branch_id then raise exception 'Chọn tài khoản ngân hàng của cơ sở.'; end if;
  select * into x from public.bank_account_balances where report_id = p_report and account_id = k.id for update;
  if x.report_id is null or x.opening is null or x.closing is null then
    raise exception 'Tài khoản % chưa có số dư đầu / cuối của ca này. Kế toán nhập số dư trước.', k.account_no; end if;
  if m < cm then kd := 'cuoi_thang'; d := public.app__thang_cuoi(m); else kd := 'giua_thang'; d := r.work_date; end if;
  insert into public.fund_withdrawals(branch_id, method, kind, wdate, amount, note, created_by, updated_by, for_month, report_id)
  values (r.branch_id, 'chuyen_khoan', kd, d, amt,
          'Chuyển tiền về quỹ — ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') || ' (' || k.bank || ' ' || k.account_no || ')' || case when nt <> '' then ' · ' || nt else '' end,
          a.id, a.id, m, r.id)
  returning id into fw;
  insert into public.shift_bank_outs(report_id, account_id, kind, amount, category_id, note, fin_entry_id, fund_withdrawal_id, created_by)
  values (p_report, k.id, 'rut_quy', amt, null, 'Chuyển tiền về quỹ tháng ' || th || case when nt <> '' then ': ' || nt else '' end, null, fw, a.id)
  returning id into nid;
  update public.bank_account_balances set transfers_out = coalesce(transfers_out, 0) + amt,
         note = concat_ws(' · ', nullif(note, ''), 'chuyển về quỹ ' || public.app__vnd(amt)), updated_by = a.id, updated_at = public.vn_now_text()
   where report_id = p_report and account_id = k.id;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (p_report, 've_quy', 'bank_transfers_out', to_jsonb(coalesce(x.transfers_out, 0)), to_jsonb(coalesce(x.transfers_out, 0) + amt),
          'Chuyển tiền về quỹ ' || public.app__vnd(amt) || ' (tiền của tháng ' || th || ') từ ' || k.bank || ' ' || k.account_no || case when nt <> '' then ': ' || nt else '' end, a.id);
  if coalesce(a.system_role, '') <> 'chu' then
    select * into b from public.branches where id = r.branch_id;
    perform public.app__notify(u.id, 'Phiếu chuyển tiền về quỹ ' || coalesce(b.display_code, b.code) || ' chờ anh xác nhận: ' || public.app__vnd(amt),
        public.app__acc_name(a.id) || ' ghi ở ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') || ' · tiền tài khoản của tháng ' || th
        || case when nt <> '' then ' · ' || nt else '' end || '. Nhận đủ thì bấm "Đã nhận tiền".',
        '/quan-ly/chot-thang?cn=' || r.branch_id || '&thang=' || m)
      from public.accounts u where u.system_role = 'chu' and coalesce(u.locked, 0) = 0;
  end if;
  perform public.app_log('ca_ve_quy', 'report=' || p_report || ' out=' || nid || ' ' || amt || ' thang=' || m);
  return nid;
end $f273$;

-- ===== 1. Xoá phiếu (sửa = xoá rồi làm lại) =====
create or replace function public.app_ca_ve_quy_delete(p_out bigint, p_reason text)
 returns void language plpgsql security definer set search_path to 'public' as $f273$
declare o public.shift_bank_outs;
begin
  select * into o from public.shift_bank_outs where id = p_out;
  if o.id is null then raise exception 'Không tìm thấy phiếu (có thể đã bị xoá).'; end if;
  if o.kind <> 'rut_quy' or o.fund_withdrawal_id is null then raise exception 'Đây không phải phiếu chuyển tiền về quỹ.'; end if;
  perform set_config('app.ds_moi', '1', true);
  perform public.app__stc_ds_need(o.report_id, true);   -- quyền đối soát ca, ca chưa Hoàn thành
  perform public.app_ca_bank_out_delete(p_out, p_reason);   -- gỡ phiếu rút + phần chuyển ra của tài khoản (một nguồn)
end $f273$;

-- ===== 2. Ca còn nhận về số âm thì không Hoàn thành được =====
do $d273$ declare d text; a text := $v$  if cardinality(miss) > 0 then raise exception 'Còn mục chưa kiểm tra: %', array_to_string(miss, ' · '); end if;$v$; n int;
begin
  d := pg_get_functiondef('public.app_stc_ds_done(bigint)'::regprocedure);
  if position('ve_quy_273' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '273: app_stc_ds_done đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$
  -- ve_quy_273: tiền đã chuyển khỏi tài khoản quán (ngân hàng ca nhận âm) phải có phiếu "Chuyển tiền về quỹ" trước khi Hoàn thành (ca từ 01/12/2026)
  --   phần âm đã có Nợ Kho tổng ghi trong ca (trả hộ Kho tổng) thì không tính; chỉ chặn phần âm còn lại (app__ca_ck_am)
  if r.work_date >= '2026-12-01' and coalesce((public.app__ca_ck_am(r) ->> 'con')::bigint, 0) < 0 then
    raise exception 'Ngân hàng ca này còn −% chưa có phiếu (tiền đã chuyển khỏi tài khoản quán). Làm phiếu "Chuyển tiền về quỹ" ở bước ② Tiền — hoặc ghi Nợ Kho tổng / phiếu chi chuyển khoản nếu đó là trả hộ / khoản chi — rồi mới Hoàn thành.',
      public.app__vnd(abs((public.app__ca_ck_am(r) ->> 'con')::bigint));
  end if;$v$);
end $d273$;

-- ===== 3. Nhiều phiếu rút cuối tháng mỗi tháng =====
do $d273$ declare d text; n int;
  a text := $v$    if exists (select 1 from public.fund_withdrawals w where w.branch_id = br and w.kind = 'cuoi_thang' and w.method = m and left(w.wdate, 7) = left(d, 7) and w.id is distinct from p_id) then
      raise exception 'Tháng này đã có phiếu rút cuối tháng % — sửa phiếu đó, không tạo thêm.', case when m = 'tien_mat' then 'tiền mặt' else 'tài khoản' end;
    end if;
$v$;
begin
  d := pg_get_functiondef('public.app_fund_withdraw_save(bigint,jsonb)'::regprocedure);
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n = 0 then return; end if;   -- đã bỏ
  if n <> 1 then raise exception '273: app_fund_withdraw_save đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$    -- tệp 273: một tháng có thể có nhiều phiếu rút cuối tháng (anh Tiến 03/12)
$v$);
end $d273$;

revoke all on function public.app_ca_ve_quy(bigint), public.app_ca_ve_quy_save(bigint, jsonb), public.app_ca_ve_quy_delete(bigint, text) from public, anon;
grant execute on function public.app_ca_ve_quy(bigint), public.app_ca_ve_quy_save(bigint, jsonb), public.app_ca_ve_quy_delete(bigint, text) to authenticated;

insert into public.app_migrations(file) values ('273_chuyen_ve_quy_trong_ca.sql') on conflict (file) do nothing;
