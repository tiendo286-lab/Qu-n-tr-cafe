-- CHẠY THỬ tệp 272 + 273 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_272_273_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Số trước → sau khi nạp hai tệp, từng quán: tồn TM / TK cuối 30/11 và hôm nay, lãi T11 / T12, số + tổng phiếu rút (phải Y NGUYÊN), dấu vân bảng công T11.
-- 2) Ca 552 nhận âm: Hoàn thành bị chặn; quản lý được giao làm phiếu 132329000 tháng 11 → ca nhận, tồn TK 30/11 / hôm nay; xoá phiếu → về như cũ.
-- 3) Chốt tiền tháng 11 của quán ca đó: điều kiện; ép một dòng chốt để thử khoá quản lý / Chủ vẫn sửa; Mở lại.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu27$
declare u text; uq text; b record; kq text := ''; bc1 text; bc2 text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); br bigint; x jsonb; e text; oid bigint; r0 bigint;
  t0 bigint; t1 bigint; n0 bigint; wid bigint; qa record; cid bigint; uf text; rc public.shift_reports;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s27(lan int, noi text, muc text, so bigint) on commit drop;
  select branch_id into br from public.shift_reports where id = 552;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s27 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint),
      (1, b.ma, '7 số phiếu rút', (select count(*) from public.fund_withdrawals w where w.branch_id = b.id)),
      (1, b.ma, '8 tổng phiếu rút', (select coalesce(sum(w.amount), 0) from public.fund_withdrawals w where w.branch_id = b.id));
  end loop;
  bc1 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  execute $nap1$
-- 272 — Luật chốt tiền, đợt 1b (anh Tiến chốt 03/12/2026): tiền đã chuyển khỏi tài khoản quán = phiếu "Chuyển tiền về quỹ" làm ngay trong ca.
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
 returns jsonb language plpgsql volatile security definer set search_path to 'public' as $f272$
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
end $f272$;

-- ===== 1. Lưu phiếu =====
create or replace function public.app_ca_ve_quy_save(p_report bigint, p jsonb)
 returns bigint language plpgsql security definer set search_path to 'public' as $f272$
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
end $f272$;

-- ===== 1. Xoá phiếu (sửa = xoá rồi làm lại) =====
create or replace function public.app_ca_ve_quy_delete(p_out bigint, p_reason text)
 returns void language plpgsql security definer set search_path to 'public' as $f272$
declare o public.shift_bank_outs;
begin
  select * into o from public.shift_bank_outs where id = p_out;
  if o.id is null then raise exception 'Không tìm thấy phiếu (có thể đã bị xoá).'; end if;
  if o.kind <> 'rut_quy' or o.fund_withdrawal_id is null then raise exception 'Đây không phải phiếu chuyển tiền về quỹ.'; end if;
  perform set_config('app.ds_moi', '1', true);
  perform public.app__stc_ds_need(o.report_id, true);   -- quyền đối soát ca, ca chưa Hoàn thành
  perform public.app_ca_bank_out_delete(p_out, p_reason);   -- gỡ phiếu rút + phần chuyển ra của tài khoản (một nguồn)
end $f272$;

-- ===== 2. Ca còn nhận về số âm thì không Hoàn thành được =====
do $d272$ declare d text; a text := $v$  if cardinality(miss) > 0 then raise exception 'Còn mục chưa kiểm tra: %', array_to_string(miss, ' · '); end if;$v$; n int;
begin
  d := pg_get_functiondef('public.app_stc_ds_done(bigint)'::regprocedure);
  if position('ve_quy_272' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '272: app_stc_ds_done đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$
  -- ve_quy_272: tiền đã chuyển khỏi tài khoản quán (ngân hàng ca nhận âm) phải có phiếu "Chuyển tiền về quỹ" trước khi Hoàn thành (ca từ 01/12/2026)
  --   phần âm đã có Nợ Kho tổng ghi trong ca (trả hộ Kho tổng) thì không tính; chỉ chặn phần âm còn lại (app__ca_ck_am)
  if r.work_date >= '2026-12-01' and coalesce((public.app__ca_ck_am(r) ->> 'con')::bigint, 0) < 0 then
    raise exception 'Ngân hàng ca này còn −% chưa có phiếu (tiền đã chuyển khỏi tài khoản quán). Làm phiếu "Chuyển tiền về quỹ" ở bước ② Tiền — hoặc ghi Nợ Kho tổng / phiếu chi chuyển khoản nếu đó là trả hộ / khoản chi — rồi mới Hoàn thành.',
      public.app__vnd(abs((public.app__ca_ck_am(r) ->> 'con')::bigint));
  end if;$v$);
end $d272$;

-- ===== 3. Nhiều phiếu rút cuối tháng mỗi tháng =====
do $d272$ declare d text; n int;
  a text := $v$    if exists (select 1 from public.fund_withdrawals w where w.branch_id = br and w.kind = 'cuoi_thang' and w.method = m and left(w.wdate, 7) = left(d, 7) and w.id is distinct from p_id) then
      raise exception 'Tháng này đã có phiếu rút cuối tháng % — sửa phiếu đó, không tạo thêm.', case when m = 'tien_mat' then 'tiền mặt' else 'tài khoản' end;
    end if;
$v$;
begin
  d := pg_get_functiondef('public.app_fund_withdraw_save(bigint,jsonb)'::regprocedure);
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n = 0 then return; end if;   -- đã bỏ
  if n <> 1 then raise exception '272: app_fund_withdraw_save đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$    -- tệp 272: một tháng có thể có nhiều phiếu rút cuối tháng (anh Tiến 03/12)
$v$);
end $d272$;

revoke all on function public.app_ca_ve_quy(bigint), public.app_ca_ve_quy_save(bigint, jsonb), public.app_ca_ve_quy_delete(bigint, text) from public, anon;
grant execute on function public.app_ca_ve_quy(bigint), public.app_ca_ve_quy_save(bigint, jsonb), public.app_ca_ve_quy_delete(bigint, text) to authenticated;

insert into public.app_migrations(file) values ('272_chuyen_ve_quy_trong_ca.sql') on conflict (file) do nothing;

$nap1$;
  execute $nap2$
-- 273 — Luật chốt tiền, đợt 2 (anh Tiến chốt 03/12/2026, luật 4): quản lý bấm CHỐT TIỀN ở Chốt tháng trước khi Chủ chốt tháng. Áp dụng từ tháng 11/2026.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md (Đợt 2 + phần "lệch quỹ cuối tháng" của Đợt 1b). VÙNG KHOÁ 1 (tiền đối soát).
-- PHẢI chạy SAU tệp 272.
--  1. Bảng fin_money_closes (một dòng = quán + tháng đã Chốt tiền; giữ tổng sổ quỹ tiền mặt / tài khoản của tháng lúc chốt) + nhật ký fin_money_close_log.
--  2. Điều kiện Chốt tiền (app__tien_dk) là DANH SÁCH VIỆC cùng dạng (app__tien_viec), Chốt tiền kiểm bằng chính danh sách đó: mọi ca dự kiến có phiếu + đã gửi (thiếu phiếu chưa ghi Quán nghỉ / lý do, phiếu chốt dở đều chặn);
--     mọi ca đã gửi Hoàn thành đối soát (đếm theo stc_ca_done); không còn nợ khách của tháng chưa xử lý; không còn khoản chưa xếp hạng mục; không còn chênh lệch ca đang chờ xử lý; tháng đã hết. Lúc bấm quản lý xác nhận đã rút hết tiền mặt và tài khoản.
--     app_fin_tien_xem (đọc), app_fin_tien_chot (chốt — kiểm lại trong cùng giao dịch), app_fin_tien_mo (mở lại, lý do bắt buộc, trước khi Chủ chốt tháng).
--  3. Khoá: tháng đã Chốt tiền thì quản lý / Quản lý tổng / kế toán không sửa được tiền của tháng đó (app__stc_ds_need + trigger z_tien_khoa):
--     khoản ngoài ca, phiếu rút, xếp hạng mục bị chặn hẳn; các bảng khác chỉ chặn khi làm đổi sổ quỹ của tháng (như khoá tháng đã chốt của tệp 268).
--     Chủ sửa được: dấu Chốt tiền GIỮ, nhật ký 'chu_sua', báo người đã Chốt tiền (Q3). Đường hệ thống: cờ phiên app.tien_he_thong (đợt 4 dùng).
--  4. Lệch quỹ cuối tháng (theo sổ − tổng các phiếu rút cuối tháng) chỉ thành dòng lệch khi quản lý Chốt tiền. Tháng ≤ 11/2026 giữ cách của tệp 267
--     (có phiếu rút cuối tháng là có dòng lệch) để tồn quỹ tháng 11 đã về 0 không đổi.
--  5. Khung rút tiền của Chốt tháng trả danh sách nhiều phiếu (slips[]), kèm dấu Chốt tiền. Chủ chốt tháng: phải có Chốt tiền.
-- Chạy lại nhiều lần không sao. Không đổi dữ liệu có sẵn.
set local lock_timeout = '3s';

create table if not exists public.fin_money_closes (
  branch_id bigint not null references public.branches(id),
  month text not null,
  by_account bigint, at text not null default public.vn_now_text(), note text,
  rows_tm bigint not null default 0, rows_ck bigint not null default 0,   -- tổng các dòng sổ quỹ (gốc) của tháng — đổi thì là có người sửa tiền của tháng
  primary key (branch_id, month));
create table if not exists public.fin_money_close_log (
  id bigserial primary key,
  branch_id bigint not null, month text not null,
  action text not null check (action in ('chot', 'mo', 'tu_mo', 'chu_sua')),
  by_account bigint, at text not null default public.vn_now_text(), detail jsonb);
alter table public.fin_money_closes enable row level security;
alter table public.fin_money_close_log enable row level security;
revoke all on public.fin_money_closes, public.fin_money_close_log from public, anon, authenticated;
revoke all on sequence public.fin_money_close_log_id_seq from public, anon, authenticated;

-- ===== 3. Khoá =====
create or replace function public.app__tien_he_thong() returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(current_setting('app.tien_he_thong', true), '') = '1' $$;
-- tháng đã Chốt tiền mà người đang làm không được sửa (không phải Chủ, không phải đường hệ thống; phiên không có tài khoản = nạp / khôi phục dữ liệu → không chặn)
create or replace function public.app__tien_locked(p_branch bigint, p_date text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_branch is not null and p_date is not null
     and exists (select 1 from public.fin_money_closes c where c.branch_id = p_branch and c.month = left(p_date, 7))
     and not public.app__tien_he_thong()
     and coalesce((select coalesce(a.system_role, '') <> 'chu' from public.accounts a where a.id = (public.app_account()).id), false) $$;

create or replace function public.app__tien_tong(p_branch bigint, p_month text, out tm bigint, out ck bigint) language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(r.amount) filter (where r.method = 'tien_mat'), 0)::bigint, coalesce(sum(r.amount) filter (where r.method = 'chuyen_khoan'), 0)::bigint
    from public.app__fund_rows_goc(p_branch, p_month || '-01', public.app__thang_cuoi(p_month)) r $$;

-- p_cung: chặn mọi thay đổi (khoản ngoài ca, phiếu rút, xếp hạng mục); không cứng: chỉ chặn khi sổ quỹ của tháng đổi
create or replace function public.app__tien_kiem(p_branch bigint, p_date text, p_cung boolean, p_bang text, p_cu jsonb, p_moi jsonb)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare m text := left(p_date, 7); c public.fin_money_closes; t record; a public.accounts := public.app_account(); k text;
begin
  if p_branch is null or p_date is null or p_date !~ '^\d{4}-\d{2}' then return; end if;
  select * into c from public.fin_money_closes x where x.branch_id = p_branch and x.month = m;
  if c.branch_id is null then return; end if;
  t := public.app__tien_tong(p_branch, m);
  if public.app__tien_locked(p_branch, p_date) then
    if p_cung or t.tm <> c.rows_tm or t.ck <> c.rows_ck then
      raise exception 'Tháng % của cơ sở này đã CHỐT TIỀN nên không sửa được tiền của tháng đó. Quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.',
        to_char((m || '-01')::date, 'MM/YYYY');
    end if;
    return;
  end if;
  -- Chủ / hệ thống: dấu Chốt tiền giữ, cập nhật tổng sổ quỹ; Chủ sửa thì ghi nhật ký và báo người đã Chốt tiền (Q3)
  if t.tm <> c.rows_tm or t.ck <> c.rows_ck then
    update public.fin_money_closes set rows_tm = t.tm, rows_ck = t.ck where branch_id = p_branch and month = m;
  end if;
  if a.id is not null and coalesce(a.system_role, '') = 'chu' and not public.app__tien_he_thong() then
    insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
    values (p_branch, m, 'chu_sua', a.id, jsonb_build_object('bang', p_bang, 'cu', p_cu, 'moi', p_moi,
            'quy_tm', jsonb_build_array(c.rows_tm, t.tm), 'quy_ck', jsonb_build_array(c.rows_ck, t.ck)));
    k := 'app.tien_bao_' || p_branch || '_' || replace(m, '-', '_');
    if coalesce(current_setting(k, true), '') <> '1' and c.by_account is not null and c.by_account <> a.id then
      perform set_config(k, '1', true);
      perform public.app__notify(c.by_account, 'Chủ sửa tiền tháng ' || to_char((m || '-01')::date, 'MM/YYYY') || ' sau khi bạn Chốt tiền',
        'Cơ sở ' || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = p_branch), '') || ': dấu Chốt tiền giữ nguyên. Xem nhật ký Chốt tiền ở Chốt tháng.',
        '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || m);
    end if;
  end if;
end $$;

create or replace function public.app__tien_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare x jsonb; o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; r record; b bigint; d text;
begin
  if not exists (select 1 from public.fin_money_closes) then return null; end if;
  foreach x in array array[o, n] loop
    continue when x is null;
    b := null; d := null;
    if TG_TABLE_NAME in ('fin_entries') then b := (x ->> 'branch_id')::bigint; d := x ->> 'entry_date';
    elsif TG_TABLE_NAME = 'fund_withdrawals' then b := (x ->> 'branch_id')::bigint; d := x ->> 'wdate';
    elsif TG_TABLE_NAME = 'fund_transfers' then b := (x ->> 'branch_id')::bigint; d := x ->> 'tdate';
    elsif TG_TABLE_NAME = 'kho_quy' then b := (x ->> 'branch_id')::bigint; d := x ->> 'ngay';
    elsif TG_TABLE_NAME = 'branch_loans' then b := (x ->> 'branch_id')::bigint; d := x ->> 'loan_date';
    elsif TG_TABLE_NAME = 'branch_loan_payments' then b := (select l.branch_id from public.branch_loans l where l.id = (x ->> 'loan_id')::bigint); d := x ->> 'pay_date';
    elsif TG_TABLE_NAME = 'shift_debts' then
      perform public.app__tien_kiem((x ->> 'branch_id')::bigint, left(x ->> 'closed_at', 10), false, TG_TABLE_NAME, o, n);
      b := (x ->> 'branch_id')::bigint; d := left(x ->> 'created_at', 10);
    else   -- gắn với phiếu ca: shift_shortfalls (theo ngày bù), bank_account_balances, shift_bank_outs, stc_ca_done, fin_move_cats (theo ngày ca)
      select s.branch_id, s.work_date into r from public.shift_reports s where s.id = (x ->> 'report_id')::bigint;
      b := r.branch_id; d := case when TG_TABLE_NAME = 'shift_shortfalls' then left(x ->> 'status_at', 10) else r.work_date end;
    end if;
    perform public.app__tien_kiem(b, d, TG_TABLE_NAME in ('fin_entries', 'fund_withdrawals', 'fin_move_cats'), TG_TABLE_NAME, o, n);
  end loop;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['fin_entries', 'fund_withdrawals', 'fin_move_cats', 'stc_ca_done', 'fund_transfers', 'kho_quy', 'branch_loans', 'branch_loan_payments',
                           'shift_debts', 'shift_shortfalls', 'bank_account_balances', 'shift_bank_outs'] loop
    if not exists (select 1 from pg_trigger where tgrelid = ('public.' || t)::regclass and tgname = 'z_tien_khoa') then
      execute format('create trigger z_tien_khoa after insert or update or delete on public.%I for each row execute function public.app__tien_trg()', t);
    end if;
  end loop; end $$;

-- mọi thao tác đối soát ca (sửa tiền, tích, Hoàn thành, Mở lại…) đều qua app__stc_ds_need
do $$ declare d text; a text := $v$  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;$v$; n int; begin
  d := pg_get_functiondef('public.app__stc_ds_need(bigint,boolean)'::regprocedure);
  if position('app__tien_locked' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '273: app__stc_ds_need đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$
  if public.app__tien_locked(r.branch_id, r.work_date) then   -- tệp 273: tháng đã Chốt tiền
    raise exception 'Tháng % đã CHỐT TIỀN — quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.', to_char(r.work_date::date, 'MM/YYYY');
  end if;$v$);
end $$;

-- ===== 4. Lệch quỹ cuối tháng: chỉ khi đã Chốt tiền (tháng ≤ 11/2026 giữ cách tệp 267) =====
create or replace function public.app__fund_lech_thang(p_branch bigint) returns table(m text, method text) language sql stable security definer set search_path to 'public' as $$
  select c.month, x.method from public.fin_money_closes c cross join (values ('tien_mat'), ('chuyen_khoan')) x(method) where c.branch_id = p_branch
  union
  select left(w.wdate, 7), w.method from public.fund_withdrawals w where w.branch_id = p_branch and w.kind = 'cuoi_thang' and left(w.wdate, 7) <= '2026-11' $$;

create or replace function public.app__fund_lech(p_branch bigint)
 returns table(month text, method text, d text, book bigint, actual bigint, gap bigint)
 language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
declare st text := public.app__fund_start(); e0 text; dmax text;
begin
  return query select g.month, g.method, public.app__thang_cuoi(g.month), g.book, g.actual, g.gap from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(g.month)) into e0 from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(t.m)) into dmax from public.app__fund_lech_thang(p_branch) t
   where public.app__thang_cuoi(t.m) >= st and (e0 is null or public.app__thang_cuoi(t.m) > e0);
  if dmax is null then return; end if;
  return query
  with t as (select t.m, t.method from public.app__fund_lech_thang(p_branch) t where public.app__thang_cuoi(t.m) >= st and (e0 is null or public.app__thang_cuoi(t.m) > e0)),
       w as (select t.m, t.method, coalesce((select sum(x.amount) from public.fund_withdrawals x where x.branch_id = p_branch and x.kind = 'cuoi_thang'
                                              and x.method = t.method and left(x.wdate, 7) = t.m), 0)::bigint actual from t),
       r as materialized (select y.d, y.method, y.amount
                            from public.app__fund_rows_goc(p_branch, case when e0 is null then st else to_char(e0::date + 1, 'YYYY-MM-DD') end, dmax) y),
       c as (select w.m, w.method, public.app__thang_cuoi(w.m) d, w.actual,
                    (case when e0 is null then coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = w.method), 0) else 0 end
                      + coalesce((select sum(r.amount) from r where r.method = w.method and r.d <= public.app__thang_cuoi(w.m)), 0))::bigint cum
               from w),
       k as (select c.*, c.cum - coalesce(lag(c.cum) over (partition by c.method order by c.m), 0) g from c)
  select k.m, k.method, k.d, (k.g + k.actual)::bigint, k.actual, k.g::bigint from k;
end $$;

-- ===== 2. Điều kiện Chốt tiền =====
-- Điều kiện Chốt tiền = DANH SÁCH VIỆC, mỗi việc một mục cùng dạng:
--   { k: khoá, ten: tên việc, ok, n: số còn lại, text: câu hiện cho quản lý, list: [từng ca / khoản còn lại] }
-- app_fin_tien_xem trả nguyên danh sách; app_fin_tien_chot kiểm bằng CHÍNH danh sách này (ok = mọi mục n = 0).
-- Thêm việc sau này: thêm một khối "it := it || public.app__tien_viec(...)" bên dưới, không phải sửa chỗ khác.

-- Tài khoản khớp ngân hàng (anh Tiến chốt 03/12): mỗi ngày của tháng mà kế toán đã nhập ĐỦ số dư ngân hàng ở ca CUỐI ngày
-- (bank_account_balances — số dư cuối ngày thật, như app__kt_bank_sum: entered = account_count) → so tổng số dư cuối các tài khoản
-- với tồn quỹ tài khoản của sổ cuối ngày đó (app__fund_balance ... 'chuyen_khoan'). Chỉ so cuối ngày (ca lệch trong ngày đã ghép bù nhau thì không tính).
-- Sổ cộng lại phần tiền đã ghi rút khỏi quỹ nhưng CHƯA rời ngân hàng ở cuối ngày đó: phiếu rút tài khoản làm ở một ca sau ngày đó (report_id),
-- phiếu rút cuối tháng không gắn ca có ngày rút = đúng ngày đó (tiền còn trong tài khoản tới khi chuyển), và dòng "Lệch quỹ cuối tháng" tài khoản của ngày cuối tháng;
-- tiền CK của ca: ca đã Hoàn thành có lệch ghép bù qua ngày → dùng số ngân hàng thật của ca; ca chưa Hoàn thành → cộng số thật (sổ chưa tính);
-- tiền về muộn (bank_late_receipts) qua ngày: sổ tính cho ca gốc, ngân hàng có ở ngày tiền về → trừ phần của ca gốc ≤ ngày đó mà về sau ngày đó, cộng phần về ≤ ngày đó của ca gốc sau ngày đó.
-- Ngày chưa nhập đủ số ngân hàng: không so (việc của kế toán). Chỉ tài khoản, không so tiền mặt.
create or replace function public.app__tien_ngan_hang(p_branch bigint, p_month text)
 returns table(d text, so bigint, bank bigint, lech bigint) language sql stable security definer set search_path to 'public' as $$
  with k as (select p_month || '-01' d0, public.app__thang_cuoi(p_month) d1),
       cuoi as (select distinct on (r.work_date) r.* from public.shift_reports r, k
                 where r.branch_id = p_branch and r.work_date between k.d0 and k.d1
                 order by r.work_date, array_position(public.app__shifts(), r.shift) desc, r.id desc),
       nh as (select c.work_date d, c.id, public.app__kt_bank_sum(c) b from cuoi c),
       du as (select nh.d, (select sum(x.closing) from public.bank_account_balances x where x.report_id = nh.id and x.closing is not null)::bigint bank
                from nh where coalesce((nh.b ->> 'account_count')::int, 0) > 0 and (nh.b ->> 'entered')::int = (nh.b ->> 'account_count')::int),
       -- tiền CK từng ca (app__fund_ca_all): amount = số sổ tính, that = số ngân hàng thật của ca (null khi chưa có)
       ca as (select c.d, c.amount, c.that, exists (select 1 from public.stc_ca_done z where z.report_id = c.report_id) done
                from k, public.app__fund_ca_all(p_branch, public.app__fund_start(), k.d1) c where c.pm = 'chuyen_khoan'),
       s as (select du.d, du.bank,
                    (public.app__fund_balance(p_branch, 'chuyen_khoan', du.d)
                     + coalesce((select sum(w.amount) from public.fund_withdrawals w left join public.shift_reports wr on wr.id = w.report_id
                                  where w.branch_id = p_branch and w.method = 'chuyen_khoan' and w.wdate <= du.d
                                    and ((w.report_id is not null and wr.work_date > du.d) or (w.report_id is null and w.kind = 'cuoi_thang' and w.wdate = du.d))), 0)
                     + coalesce((select sum(l.gap) from public.app__fund_lech(p_branch) l where l.method = 'chuyen_khoan' and l.d = du.d and l.gap <> 0 and l.d >= public.app__fund_start()), 0)
                     - coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date <= du.d and v.work_date > du.d), 0)
                     + coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date > du.d and v.work_date <= du.d), 0)
                     -- ghép ca qua ngày: ca đã Hoàn thành mà sổ tính khác ngân hàng thật của ca (lệch ghép bù ca ngày sau) → so theo số thật của ca
                     + coalesce((select sum(case when ca.done and ca.that is not null then ca.that - ca.amount else 0 end) from ca where ca.d <= du.d), 0)
                     -- ca đã gửi chưa Hoàn thành đối soát: sổ chưa tính (tệp 270) nhưng tiền đã vào ngân hàng → cộng số thật của ca (mục "Đối soát ca" đã chặn riêng)
                     + coalesce((select sum(case when not ca.done then coalesce(ca.that, 0) else 0 end) from ca where ca.d <= du.d), 0))::bigint so
               from du where du.d >= public.app__fund_start())
  select s.d, s.so, s.bank, (s.so - s.bank)::bigint from s order by s.d $$;
create or replace function public.app__tien_viec(p_k text, p_ten text, p_n int, p_ok_text text, p_todo_text text, p_list jsonb default '[]')
 returns jsonb language sql immutable set search_path to 'public' as $$
  select jsonb_build_array(jsonb_build_object('k', p_k, 'ten', p_ten, 'ok', coalesce(p_n, 0) = 0, 'n', coalesce(p_n, 0),
    'text', case when coalesce(p_n, 0) = 0 then p_ok_text else p_todo_text end, 'list', coalesce(p_list, '[]')));
$$;

create or replace function public.app__tien_dk(p_branch bigint, p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); kk jsonb; ca jsonb; dp jsonb; tp jsonb; nk jsonb; xl jsonb; n_mv int; n_cat int; n_fe int; n_gap int; n_du int; n int; it jsonb := '[]';
begin
  kk := public.app__fin_chan(p_branch, p_month);
  -- 1. Phiếu chốt ca (anh Tiến chốt 03/12): ca dự kiến chưa có phiếu (chưa ghi "Quán nghỉ" / lý do — app__fin_chan.thieu_phieu)
  --    + phiếu đang chốt dở chưa gửi (như app__fin_missing.in_progress; ở đây lấy mọi phiếu chưa 'hoan_thanh' cho chắc)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_gui') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into dp from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status <> 'hoan_thanh';
  tp := coalesce(kk -> 'thieu_phieu', '[]');
  n := jsonb_array_length(dp) + jsonb_array_length(tp);
  it := it || public.app__tien_viec('phieu', 'Phiếu chốt ca', n, 'Mọi ca của tháng đã có phiếu chốt ca và đã gửi',
          concat_ws(' · ', case when jsonb_array_length(tp) > 0 then jsonb_array_length(tp) || ' ca chưa có phiếu (ghi "Quán nghỉ" / lý do nếu không mở)' end,
                           case when jsonb_array_length(dp) > 0 then jsonb_array_length(dp) || ' phiếu đang chốt dở chưa gửi' end),
          dp || (select coalesce(jsonb_agg(t || jsonb_build_object('state', 'thieu')), '[]') from jsonb_array_elements(tp) t));
  -- 2. Đối soát ca: ca đã gửi mà chưa có dấu Hoàn thành đối soát (stc_ca_done — không theo recon_status)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_xong') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into ca from public.shift_reports r
   where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'
     and not exists (select 1 from public.stc_ca_done x where x.report_id = r.id);
  it := it || public.app__tien_viec('ca', 'Đối soát ca', jsonb_array_length(ca), 'Mọi ca đã gửi đều Hoàn thành đối soát',
          jsonb_array_length(ca) || ' ca chưa Hoàn thành đối soát', ca);
  -- 3. Nợ khách phát sinh trong tháng chưa xử lý (anh Tiến chốt 03/12; đếm như app__fin_chan.no_khach: chưa thu / chưa chuyển trừ lương)
  nk := coalesce(kk -> 'no_khach', '[]');
  it := it || public.app__tien_viec('no_khach', 'Nợ khách', jsonb_array_length(nk), 'Không còn nợ khách của tháng chưa xử lý',
          jsonb_array_length(nk) || ' khoản nợ khách chưa thu / chưa trừ lương · ' || public.app__vnd((select coalesce(sum((x ->> 'amount')::bigint), 0) from jsonb_array_elements(nk) x)::bigint), nk);
  -- 4. Xếp hạng mục: luân chuyển của ca chưa xếp + khoản trong ca chưa nhóm + khoản ngoài ca chưa nhóm
  select count(*) into n_mv from public.app__tc_moves_x(p_branch, d0, d1) m
    left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
   where coalesce(fc.checked, 0) = 0 and coalesce(m.auto, '') <> 'muon';
  select count(*) into n_fe from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null;
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'date', e.entry_date, 'amount', e.amount, 'note', e.note) order by e.entry_date, e.id), '[]')   -- khoản ngoài ca chưa nhóm (tối đa 200)
    into xl from (select * from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null order by e.entry_date, e.id limit 200) e;
  n_cat := coalesce((public.app__fin_full(p_branch, p_month) -> 'totals' ->> 'uncat')::int, 0);
  n := n_mv + n_cat + n_fe;
  it := it || public.app__tien_viec('xep', 'Xếp hạng mục', n, 'Mọi khoản thu chi đã xếp hạng mục', n || ' khoản thu chi chưa xếp hạng mục', xl);
  -- 5. Chênh lệch ca chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)
  n_gap := public.app__gap_pending(p_branch, d0, d1);
  n_du := jsonb_array_length(coalesce(kk -> 'ca_du', '[]'));
  it := it || public.app__tien_viec('lech', 'Chênh lệch ca', n_gap + n_du, 'Không còn chênh lệch ca chờ xử lý',
          (n_gap + n_du) || ' ca còn chênh lệch chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)', coalesce(kk -> 'ca_du', '[]'));
  -- 6b. Tài khoản khớp ngân hàng (anh Tiến chốt 03/12): ngày lệch ĐẦU TIÊN + số lệch; list = mọi ngày lệch
  select coalesce(jsonb_agg(jsonb_build_object('date', g.d, 'so', g.so, 'bank', g.bank, 'lech', g.lech) order by g.d), '[]') into xl
    from public.app__tien_ngan_hang(p_branch, p_month) g where g.lech <> 0;
  it := it || public.app__tien_viec('ngan_hang', 'Tài khoản khớp ngân hàng', jsonb_array_length(xl), 'Tài khoản khớp số dư ngân hàng mọi ngày kế toán đã nhập',
          case when jsonb_array_length(xl) > 0 then 'Tài khoản lệch ngân hàng từ ngày ' || to_char((xl -> 0 ->> 'date')::date, 'DD/MM') || ': sổ '
            || case when (xl -> 0 ->> 'lech')::bigint < 0 then 'thiếu ' else 'thừa ' end || public.app__vnd(abs((xl -> 0 ->> 'lech')::bigint))
            || ' (sổ ' || public.app__vnd((xl -> 0 ->> 'so')::bigint) || ' · ngân hàng ' || public.app__vnd((xl -> 0 ->> 'bank')::bigint) || ')'
            || case when jsonb_array_length(xl) > 1 then ' · ' || jsonb_array_length(xl) || ' ngày lệch' else '' end end, xl);
  -- 6. Tháng đã hết
  it := it || public.app__tien_viec('het', 'Hết tháng', case when p_month < to_char(public.vn_now(), 'YYYY-MM') then 0 else 1 end, 'Tháng đã kết thúc', 'Hết tháng mới Chốt tiền được');
  return jsonb_build_object('ok', not exists (select 1 from jsonb_array_elements(it) v where not (v ->> 'ok')::boolean), 'items', it);
end $$;

create or replace function public.app_fin_tien_xem(p_branch bigint, p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare c public.fin_money_closes;
begin
  perform public.app__fin_need(p_branch);
  perform public.app__fin_month_ok(p_month);
  select * into c from public.fin_money_closes where branch_id = p_branch and month = p_month;
  return jsonb_build_object('dk', public.app__tien_dk(p_branch, p_month),
    'chot', case when c.branch_id is null then null else jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at, 'note', c.note) end,
    'closed', exists (select 1 from public.fin_month_closes x where x.branch_id = p_branch and x.month = p_month),
    'can', coalesce(public.app__stc_can(p_branch), false),
    'log', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'by', public.app__acc_name(l.by_account), 'at', l.at,
                       'reason', coalesce(l.detail ->> 'reason', l.detail ->> 'note'), 'bang', l.detail ->> 'bang') order by l.id desc)
                     from public.fin_money_close_log l where l.branch_id = p_branch and l.month = p_month), '[]'));
end $$;

create or replace function public.app_fin_tien_chot(p_branch bigint, p_month text, p_note text, p_rut jsonb)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); dk jsonb; t record; nt text := nullif(trim(coalesce(p_note, '')), ''); b public.branches;
begin
  if not coalesce(public.app__stc_can(p_branch), false) then raise exception 'Bạn không được Chốt tiền cơ sở này.'; end if;
  perform public.app__fin_month_ok(p_month);
  perform 1 from public.branches where id = p_branch for update;   -- hai người bấm cùng lúc: người sau chờ rồi nhận lỗi rõ
  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này Chủ đã chốt.'; end if;
  if exists (select 1 from public.fin_money_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này đã Chốt tiền rồi.'; end if;
  dk := public.app__tien_dk(p_branch, p_month);
  if not (dk ->> 'ok')::boolean then
    raise exception 'Chưa Chốt tiền được: %.', (select string_agg(v ->> 'text', ' · ') from jsonb_array_elements(dk -> 'items') v where not (v ->> 'ok')::boolean);
  end if;
  if coalesce((p_rut ->> 'tm')::boolean, false) is not true or coalesce((p_rut ->> 'ck')::boolean, false) is not true then
    raise exception 'Xác nhận đã rút hết tiền mặt và tài khoản của tháng (không có tiền để rút vẫn tích).';
  end if;
  t := public.app__tien_tong(p_branch, p_month);
  insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) values (p_branch, p_month, a.id, nt, t.tm, t.ck);
  insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
  values (p_branch, p_month, 'chot', a.id, jsonb_build_object('note', nt, 'rut', p_rut, 'quy_tm', t.tm, 'quy_ck', t.ck,
          'lech', (select jsonb_object_agg(l.method, l.gap) from public.app__fund_lech(p_branch) l where l.month = p_month)));
  select * into b from public.branches where id = p_branch;
  perform public.app__notify(u.id, 'Đã Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((p_month || '-01')::date, 'MM/YYYY'),
      public.app__acc_name(a.id) || ' đã soát và Chốt tiền' || case when nt is not null then ' · ' || nt else '' end || '. Anh chốt tháng được rồi.',
      '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || p_month)
    from public.accounts u where u.system_role = 'chu' and coalesce(u.locked, 0) = 0 and u.id <> a.id;
  perform public.app_log('chot_tien', 'branch=' || p_branch || ' ' || p_month);
end $$;

create or replace function public.app_fin_tien_mo(p_branch bigint, p_month text, p_reason text)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); rs text := nullif(trim(coalesce(p_reason, '')), ''); b public.branches;
begin
  if not coalesce(public.app__stc_can(p_branch), false) then raise exception 'Bạn không được mở lại Chốt tiền cơ sở này.'; end if;
  perform public.app__fin_month_ok(p_month);
  if rs is null then raise exception 'Ghi lý do mở lại Chốt tiền.'; end if;
  perform 1 from public.branches where id = p_branch for update;
  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then
    raise exception 'Chủ đã chốt tháng này — Chủ mở lại chốt tháng trước rồi mới mở lại Chốt tiền.'; end if;
  delete from public.fin_money_closes where branch_id = p_branch and month = p_month;
  if not found then raise exception 'Tháng này chưa Chốt tiền.'; end if;
  insert into public.fin_money_close_log(branch_id, month, action, by_account, detail) values (p_branch, p_month, 'mo', a.id, jsonb_build_object('reason', rs));
  select * into b from public.branches where id = p_branch;
  perform public.app__notify(u.id, 'Mở lại Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((p_month || '-01')::date, 'MM/YYYY'),
      public.app__acc_name(a.id) || ' mở lại Chốt tiền · lý do: ' || rs, '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || p_month)
    from public.accounts u where u.system_role = 'chu' and coalesce(u.locked, 0) = 0 and u.id <> a.id;
  perform public.app_log('mo_chot_tien', 'branch=' || p_branch || ' ' || p_month || ' · ' || rs);
end $$;

-- ===== 5. Khung rút tiền của Chốt tháng: nhiều phiếu + dấu Chốt tiền =====
create or replace function public.app__fin_rut(p_branch bigint, p_month text, p_moves jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); res jsonb := '{}'; m text; l record; sl jsonb; tot bigint; bk bigint; dups jsonb; c public.fin_money_closes;
begin
  foreach m in array array['tien_mat', 'chuyen_khoan'] loop
    select * into l from public.app__fund_lech(p_branch) x where x.month = p_month and x.method = m;
    select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'amount', w.amount, 'status', w.status, 'note', w.note,
             'by', public.app__acc_name(w.created_by), 'at', w.created_at, 'received_by', public.app__acc_name(w.received_by), 'received_at', w.received_at,
             'ca', case when o.report_id is not null then jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift) end) order by w.id), '[]'),
           coalesce(sum(w.amount), 0)
      into sl, tot
      from public.fund_withdrawals w
      left join public.shift_bank_outs o on o.fund_withdrawal_id = w.id
      left join public.shift_reports r on r.id = o.report_id
     where w.branch_id = p_branch and w.kind = 'cuoi_thang' and w.method = m and left(w.wdate, 7) = p_month;
    -- theo sổ = tồn hết ngày cuối tháng trước các phiếu rút cuối tháng (phiếu đã trừ trong sổ quỹ)
    bk := case when l.month is not null then l.book else public.app__fund_balance(p_branch, m, d1) + tot end;
    res := res || jsonb_build_object(case when m = 'tien_mat' then 'tm' else 'ck' end, jsonb_build_object(
      'book', bk, 'actual', case when l.month is not null then l.actual when jsonb_array_length(sl) > 0 then tot end, 'gap', l.gap,
      'gap_tam', bk - tot,   -- lệch nếu chốt bây giờ (chưa thành dòng lệch tới khi quản lý Chốt tiền)
      'slips', sl, 'slip', case when jsonb_array_length(sl) > 0 then sl -> 0 end));
  end loop;
  -- khoản nghi ghi trùng: cùng ngày, cùng số tiền, cùng loại tiền — một bên là chi, một bên là nợ quản lý ghi "tiền đưa từ quỹ"
  select coalesce(jsonb_agg(jsonb_build_object('debt_id', q.id, 'date', q.dd, 'amount', q.amount, 'pm', q.pm, 'no', q.table_name, 'chi', q.chi) order by q.dd, q.id), '[]') into dups
    from (select dd.id, left(dd.created_at, 10) dd, dd.amount, case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end pm, dd.table_name,
                 coalesce((select e.note from public.fin_entries e where e.branch_id = p_branch and e.kind = 'chi' and not coalesce(e.no_fund, false)
                            and e.entry_date = left(dd.created_at, 10) and e.amount = dd.amount
                            and e.pay_method = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end order by e.id limit 1),
                          (select v ->> 'note' from jsonb_array_elements(coalesce(p_moves, '[]')) v
                            where v ->> 'date' = left(dd.created_at, 10) and (v ->> 'amount')::bigint = -dd.amount
                              and v ->> 'kind' = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end limit 1)) chi
            from public.shift_debts dd
           where dd.branch_id = p_branch and dd.fund_out = 1 and dd.report_id is null and left(dd.created_at, 10) between d0 and d1) q
   where q.chi is not null;
  select * into c from public.fin_money_closes where branch_id = p_branch and month = p_month;
  return res || jsonb_build_object(
    'ready', p_month < to_char(public.vn_now(), 'YYYY-MM'), 'date', d1,
    'bank_real', (public.app__fund_bank_actual(p_branch, d1) ->> 'amount')::bigint,
    'dups', dups,
    'managers', coalesce((select jsonb_agg(jsonb_build_object('employee_id', q.employee_id, 'name', q.name, 'cua_quan', q.cua_quan) order by q.cua_quan desc, q.name) from public.app__fin_ql(p_branch) q), '[]'),
    'can_close', coalesce((public.app_account()).system_role, '') = 'chu',
    'tien_can', coalesce(public.app__stc_can(p_branch), false),   -- tệp 273: được bấm Chốt tiền / Mở lại Chốt tiền
    'chot', case when c.branch_id is null then null else jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at, 'note', c.note) end,
    'xu_ly', coalesce((select jsonb_agg(jsonb_build_object('method', g.method, 'book', g.book, 'actual', g.actual, 'gap', g.gap, 'quan_chiu', g.quan_chiu, 'reason', g.reason,
                 'people', coalesce((select jsonb_agg(jsonb_build_object('employee_id', p.employee_id, 'name', (select e.name from public.employees e where e.id = p.employee_id), 'amount', p.amount) order by p.id)
                                       from public.fin_month_gap_people p where p.branch_id = g.branch_id and p.month = g.month and p.method = g.method), '[]')) order by g.method desc)
                         from public.fin_month_gaps g where g.branch_id = p_branch and g.month = p_month), '[]'));
end $$;

-- ===== Chủ chốt tháng: phải có Chốt tiền; ghi dòng lệch / gỡ khi mở lại là đường hệ thống (không ghi 'chu_sua') =====
do $$ declare d text; n int;
  a text := $v$  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này đã chốt rồi.'; end if;$v$;
  b text := $v$  perform public.app__fin_lech_ghi(p_branch, p_month, p_lech, a.id);$v$;
begin
  d := pg_get_functiondef('public.app_fin_close(bigint,text,text,jsonb)'::regprocedure);
  if position('fin_money_closes' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 or (length(d) - length(replace(d, b, ''))) / length(b) <> 1 then raise exception '273: app_fin_close đổi khác dự kiến'; end if;
  d := replace(d, a, a || $v$
  if not exists (select 1 from public.fin_money_closes where branch_id = p_branch and month = p_month) then   -- tệp 273
    raise exception 'Quản lý chưa Chốt tiền tháng này. Quản lý soát rồi bấm "Chốt tiền" ở Chốt tháng, sau đó Chủ mới chốt tháng.';
  end if;$v$);
  d := replace(d, b, $v$  perform set_config('app.tien_he_thong', '1', true);   -- tệp 273
$v$ || b);
  execute d;
end $$;
do $$ declare d text; a text := $v$  perform public.app__fin_lech_go(p_branch, p_month);$v$; n int; begin
  d := pg_get_functiondef('public.app_fin_reopen(bigint,text,text)'::regprocedure);
  if position('tien_he_thong' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '273: app_fin_reopen đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$  perform set_config('app.tien_he_thong', '1', true);   -- tệp 273: dấu Chốt tiền giữ nguyên
$v$ || a || $v$
  perform set_config('app.tien_he_thong', '', true);$v$);
end $$;

revoke all on function public.app__tien_he_thong(), public.app__tien_locked(bigint, text), public.app__tien_tong(bigint, text), public.app__tien_kiem(bigint, text, boolean, text, jsonb, jsonb),
  public.app__tien_trg(), public.app__fund_lech_thang(bigint), public.app__fund_lech(bigint), public.app__tien_dk(bigint, text), public.app__tien_viec(text, text, int, text, text, jsonb), public.app__tien_ngan_hang(bigint, text), public.app__fin_rut(bigint, text, jsonb) from public, anon, authenticated;
revoke all on function public.app_fin_tien_xem(bigint, text), public.app_fin_tien_chot(bigint, text, text, jsonb), public.app_fin_tien_mo(bigint, text, text) from public, anon;
grant execute on function public.app_fin_tien_xem(bigint, text), public.app_fin_tien_chot(bigint, text, text, jsonb), public.app_fin_tien_mo(bigint, text, text) to authenticated;

insert into public.app_migrations(file) values ('273_chot_tien.sql') on conflict (file) do nothing;

$nap2$;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s27 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint),
      (2, b.ma, '7 số phiếu rút', (select count(*) from public.fund_withdrawals w where w.branch_id = b.id)),
      (2, b.ma, '8 tổng phiếu rút', (select coalesce(sum(w.amount), 0) from public.fund_withdrawals w where w.branch_id = b.id));
  end loop;
  bc2 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  kq := 'bảng công T11 ' || case when bc1 = bc2 then 'Y NGUYÊN' else 'ĐỔI !!!' end;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s27 a join _s27 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
  end loop;
  -- điều kiện Chốt tiền tháng 11 từng quán (số việc còn lại theo từng mục)
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    x := public.app__tien_dk(b.id, '2026-11');
    kq := kq || chr(10) || '   Chốt tiền T11 ' || b.ma || ': đạt ' || (x ->> 'ok') || ' · ' || (select string_agg((i ->> 'k') || '=' || (i ->> 'n'), ' ') from jsonb_array_elements(x -> 'items') i)
      || coalesce(' · phiếu: ' || (select string_agg(coalesce(l ->> 'date', '') || ' ' || coalesce(l ->> 'shift', '') || ' ' || coalesce(l ->> 'state', ''), ', ') from jsonb_array_elements(x -> 'items') i, jsonb_array_elements(i -> 'list') l where i ->> 'k' = 'phieu'), '')
      || chr(10) || '      ngân hàng: ' || (select i ->> 'text' from jsonb_array_elements(x -> 'items') i where i ->> 'k' = 'ngan_hang')
      || ' · số ngày đã so ' || (select count(*) from public.app__tien_ngan_hang(b.id, '2026-11'))
      || coalesce(' · các ngày lệch: ' || (select string_agg(right(g.d, 5) || ' ' || g.lech, ', ' order by g.d) from public.app__tien_ngan_hang(b.id, '2026-11') g where g.lech <> 0), '')
      || coalesce(' · 01–04/11: ' || (select string_agg(right(g.d, 5) || ' sổ ' || g.so || ' nh ' || g.bank, ', ' order by g.d) from public.app__tien_ngan_hang(b.id, '2026-11') g where g.d <= '2026-11-04'), '');
  end loop;
  -- 2) ca nhận âm
  x := public.app_ca_ve_quy(552);
  kq := kq || chr(10) || '--- ca 552: nhận ' || (x ->> 'received') || ' · Nợ Kho tổng trong ca ' || (x ->> 'kho') || ' · còn âm ' || (x ->> 'con') || ' · cần phiếu ' || (x ->> 'need') || ' · Chủ sửa được ' || (x ->> 'can') || ' · tháng chọn được ' || (x -> 'months')::text
    || ' · tài khoản ' || (select string_agg((k ->> 'id') || ':' || (k ->> 'received'), ', ') from jsonb_array_elements(x -> 'accounts') k);
  begin perform public.app_stc_ds_done(552); raise exception 'KHÔNG bị chặn !!!'; exception when others then e := sqlerrm; end;
  kq := kq || chr(10) || '   Hoàn thành khi còn âm: ' || left(e, 220);
  -- ca 552 chưa làm phiếu được (vd chờ kế toán) → GIẢ LẬP trên một ca tháng 12 đã sẵn sàng: hạ số dư cuối một tài khoản để ca nhận đúng như ca 552 (tự hoàn tác)
  cid := 552;
  if not coalesce((x ->> 'can')::boolean, false) then
    cid := null; r0 := (x ->> 'received')::bigint;
    select r.id into cid from public.shift_reports r
     where r.work_date >= '2026-12-01' and r.status = 'hoan_thanh' and not exists (select 1 from public.stc_ca_done dn where dn.report_id = r.id)
       and coalesce((public.app__kt_bank_sum(r) ->> 'account_count')::int, 0) > 0 and (public.app__kt_bank_sum(r) ->> 'entered')::int = (public.app__kt_bank_sum(r) ->> 'account_count')::int
       and coalesce((public.app_ca_ve_quy(r.id) ->> 'can')::boolean, false)
     order by (r.branch_id = br) desc, r.work_date desc, r.id desc limit 1;
    if cid is null then raise exception 'REPORT>> % || không có ca tháng 12 nào sẵn sàng để giả lập', kq; end if;
    select * into rc from public.shift_reports where id = cid; br := rc.branch_id;
    update public.bank_account_balances x2 set closing = x2.closing - ((public.app__kt_bank_sum(rc) ->> 'received')::bigint - r0)
     where x2.report_id = cid and x2.account_id = (select min(x3.account_id) from public.bank_account_balances x3 where x3.report_id = cid and x3.closing is not null);
    x := public.app_ca_ve_quy(cid);
    kq := kq || chr(10) || '   ca 552 chưa làm phiếu được → GIẢ LẬP trên ca ' || cid || ' (' || rc.work_date || ' ' || rc.shift || ', quán ' || br || '): hạ số dư cuối để ca nhận ' || (x ->> 'received')
      || ' · còn âm ' || (x ->> 'con') || ' · cần phiếu ' || (x ->> 'need') || ' · Chủ sửa được ' || (x ->> 'can');
    begin perform public.app_stc_ds_done(cid); raise exception 'KHÔNG bị chặn !!!'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Hoàn thành ca giả lập khi còn âm: ' || left(e, 220);
  end if;
  -- tìm quản lý (không phải Chủ) sửa được ca này
  for qa in select ac.auth_user_id::text uid, ac.system_role ro from public.accounts ac where coalesce(ac.system_role, '') <> 'chu' and coalesce(ac.locked, 0) = 0 and ac.auth_user_id is not null order by ac.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', qa.uid, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', qa.uid, true);
    begin if (public.app_ca_ve_quy(cid) ->> 'can')::boolean then uq := qa.uid; kq := kq || chr(10) || '   quản lý thử: vai ' || coalesce(qa.ro, '?'); exit; end if; exception when others then null; end;
  end loop;
  if uq is null then uq := u; kq := kq || chr(10) || '   không có quản lý sửa được ca — thử bằng Chủ'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
  t0 := public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30'); t1 := public.app__fund_balance(br, 'chuyen_khoan', nay); r0 := (x ->> 'received')::bigint;
  begin
    oid := public.app_ca_ve_quy_save(cid, jsonb_build_object('amount', 132329000, 'month', '2026-11', 'note', 'chạy thử'));
    x := public.app_ca_ve_quy(cid);
    select w.id into wid from public.fund_withdrawals w where w.report_id = cid order by w.id desc limit 1;
    kq := kq || chr(10) || '   LƯU phiếu 132329000 tháng 11: phiếu chi ca ' || oid || ' · ca nhận ' || r0 || ' → ' || (x ->> 'received')
      || ' · TK 30/11 ' || t0 || ' → ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30') || ' · TK nay ' || t1 || ' → ' || public.app__fund_balance(br, 'chuyen_khoan', nay)
      || ' · phiếu rút ' || (select w.kind || ' ' || w.wdate || ' ' || w.amount || ' ' || w.status || ' tháng ' || coalesce(w.for_month, '?') from public.fund_withdrawals w where w.id = wid)
      || ' · Chốt tháng T11 (app__fin_rut) hiện ' || jsonb_array_length(coalesce(public.app__fin_rut(br, '2026-11', '[]'::jsonb) #> '{ck,slips}', '[]')) || ' phiếu TK';
    begin perform public.app_stc_ds_done(cid); raise exception 'QUA: Hoàn thành được (đã hoàn tác bước này)'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Hoàn thành sau khi có phiếu: ' || left(e, 200);
    -- lưu lần hai: đã hết âm → phải chặn
    begin perform public.app_ca_ve_quy_save(cid, jsonb_build_object('amount', 1000, 'month', '2026-11')); e := 'KHÔNG chặn !!!'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   lưu thêm khi hết âm: ' || left(e, 160);
    perform public.app_ca_ve_quy_delete(oid, 'chạy thử');
    x := public.app_ca_ve_quy(cid);
    kq := kq || chr(10) || '   XOÁ phiếu: ca nhận → ' || (x ->> 'received') || ' · TK 30/11 → ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30') || ' · TK nay → ' || public.app__fund_balance(br, 'chuyen_khoan', nay)
      || ' · phiếu rút còn ' || (select count(*) from public.fund_withdrawals w where w.report_id = cid);
    -- Nợ Kho tổng ghi trong ca (trả hộ Kho tổng, chuyển khoản) giải thích phần âm
    begin
      insert into public.shift_debts(branch_id, report_id, table_name, amount, kind, grp) values (br, cid, 'Kho tổng', (-(x ->> 'received')::bigint) - 346000, 'ck', 'kho');
      x := public.app_ca_ve_quy(cid);
      kq := kq || chr(10) || '   thêm Nợ Kho tổng trong ca ' || (x ->> 'kho') || ': còn âm ' || (x ->> 'con') || ' · cần phiếu ' || (x ->> 'need');
      begin perform public.app_stc_ds_done(cid); raise exception 'QUA (đã hoàn tác bước này)'; exception when others then e := sqlerrm; end;
      kq := kq || ' · Hoàn thành: ' || left(e, 160);
      update public.shift_debts set amount = amount + 346000 where report_id = cid and table_name = 'Kho tổng' and created_at = (select max(created_at) from public.shift_debts where report_id = cid and table_name = 'Kho tổng') and kind = 'ck';
      x := public.app_ca_ve_quy(cid);
      kq := kq || chr(10) || '   Nợ Kho tổng đủ bù: còn âm ' || (x ->> 'con') || ' · cần phiếu ' || (x ->> 'need');
      begin perform public.app_stc_ds_done(cid); raise exception 'QUA: Hoàn thành được (đã hoàn tác bước này)'; exception when others then e := sqlerrm; end;
      kq := kq || ' · Hoàn thành: ' || left(e, 160);
    exception when others then kq := kq || chr(10) || '   LỖI thử Nợ Kho tổng: ' || sqlerrm;
    end;
  exception when others then kq := kq || chr(10) || '   LỖI phiếu: ' || sqlerrm;
  end;
  -- 3) Chốt tiền tháng 11: người không phải Chủ được Chốt tiền quán này (app__stc_can + xem Chốt tháng)
  for qa in select ac.auth_user_id::text uid, ac.system_role ro from public.accounts ac where coalesce(ac.system_role, '') <> 'chu' and coalesce(ac.locked, 0) = 0 and ac.auth_user_id is not null order by ac.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', qa.uid, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', qa.uid, true);
    begin if (public.app_fin_tien_xem(br, '2026-11') ->> 'can')::boolean then uf := qa.uid; kq := kq || chr(10) || '--- người Chốt tiền thử: vai ' || coalesce(qa.ro, '?'); exit; end if; exception when others then null; end;
  end loop;
  if uf is null then uf := u; kq := kq || chr(10) || '--- không có người (không phải Chủ) được Chốt tiền quán ' || br || ' — thử bằng Chủ'; end if;
  uq := uf;
  perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
  begin
    x := public.app_fin_tien_xem(br, '2026-11');
    kq := kq || chr(10) || '--- Chốt tiền T11 (quán của ca): đạt ' || (x #>> '{dk,ok}') || ' · ' || (select string_agg((i ->> 'k') || '=' || (i ->> 'ok') || '(' || coalesce(i ->> 'n', '') || ')', ' ') from jsonb_array_elements(x #> '{dk,items}') i)
      || ' · được bấm ' || (x ->> 'can');
    begin perform public.app_fin_tien_chot(br, '2026-11', 'chạy thử', '{"tm":true,"ck":true}'); e := 'CHỐT ĐƯỢC'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   bấm Chốt tiền: ' || left(e, 260);
    if not exists (select 1 from public.fin_money_closes where branch_id = br and month = '2026-11') then
      select tm, ck into t0, t1 from public.app__tien_tong(br, '2026-11');
      insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) values (br, '2026-11', null, 'ép thử', t0, t1);
      kq := kq || ' → ép dòng chốt để thử khoá';
    end if;
    kq := kq || chr(10) || '   sau Chốt tiền: TM 30/11 ' || public.app__fund_balance(br, 'tien_mat', '2026-11-30') || ' · TK 30/11 ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30')
      || ' · TM nay ' || public.app__fund_balance(br, 'tien_mat', nay) || ' · TK nay ' || public.app__fund_balance(br, 'chuyen_khoan', nay);
    begin perform public.app_fund_withdraw_save(null, jsonb_build_object('branch_id', br, 'method', 'tien_mat', 'kind', 'cuoi_thang', 'wdate', '2026-11-30', 'amount', 1000, 'note', 'thử')); e := 'KHÔNG khoá !!!'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   quản lý thêm phiếu rút T11: ' || left(e, 180);
    perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
    begin perform public.app_fund_withdraw_save(null, jsonb_build_object('branch_id', br, 'method', 'tien_mat', 'kind', 'cuoi_thang', 'wdate', '2026-11-30', 'amount', 1000, 'note', 'thử')); e := 'Chủ thêm được'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Chủ thêm phiếu rút T11: ' || left(e, 180) || ' · nhật ký ' || (select string_agg(action, ',' order by id) from public.fin_money_close_log where branch_id = br and month = '2026-11');
    perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
    begin perform public.app_fin_tien_mo(br, '2026-11', 'chạy thử'); e := 'mở lại được, còn dòng chốt: ' || exists (select 1 from public.fin_money_closes where branch_id = br and month = '2026-11'); exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Mở lại Chốt tiền: ' || left(e, 160);
  exception when others then kq := kq || chr(10) || '   LỖI Chốt tiền: ' || sqlerrm;
  end;
  raise exception 'REPORT>> %', kq;
end $thu27$;
