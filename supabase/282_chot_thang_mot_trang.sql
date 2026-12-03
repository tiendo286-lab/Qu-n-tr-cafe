-- 282 — Chốt tháng một trang (anh Tiến duyệt mẫu 03–04/12/2026; thiết kế tai_lieu/superpowers/specs/2026-12-04-chot-thang-mot-trang-design.md).
--       Chạy SAU tệp 281. Chạy lại nhiều lần không sao. Không xoá dữ liệu; không đổi cách tính tồn quỹ / lãi.
-- VÙNG KHOÁ 1 (tiền đối soát):
--   L15  app_fin_ca_sua: THÊM khoản (thu chi / cho nợ / thu nợ / luân chuyển) vào ca đã Hoàn thành → ca TỰ MỞ LẠI (bỏ dấu Hoàn thành như tệp 280),
--        không ghi dòng bù; tháng đã Chốt tiền (chỉ Chủ tới được) → dấu Chốt tiền tự bỏ. Sửa / Xoá / đổi loại giữ đường cũ (ca giữ Hoàn thành, dòng bù).
--   L21  app_fund_withdraw_delete: Chủ xoá được phiếu rút ĐÃ NHẬN (lý do bắt buộc, báo người tạo); người khác vẫn bị chặn.
--   L8/9 hỏi lại khi nghi ghi trùng trong tháng (cơ chế "vẫn ghi?" của tệp 242): khoản lấy quỹ ngoài ca, nợ ngoài ca, khoản thêm vào ca ở Chốt tháng.
-- VÙNG KHOÁ 2 (lương):
--   L23  app_fin_close: còn lượt trả lương tiền mặt chưa ghép phiếu chi → không cho Chốt tháng (chỉ ĐỌC kết quả ghép của tệp 233).
-- Ngoài vùng khoá:
--   L3   app__tien_dk: việc "Xếp hạng mục" liệt kê thêm khoản TRONG CA chưa xếp (cách đếm không đổi).
--   L10  app__fin_rut: "khoản nghi ghi trùng" thêm cặp nợ ngoài ca ↔ nợ trong ca (cùng người, ngày, số).
--   L13  app_cn_quan_chiu / app_cn_quan_chiu_huy: Chủ bấm Quán chịu cho nợ khách không đòi được (đóng nợ + một khoản chi không lấy quỹ).
set local lock_timeout = '3s';

-- ===== 0. Công cụ vá: thay đúng MỘT đoạn trong hàm đang chạy; đã vá (có p_dau) thì bỏ qua; không thấy đoạn cũ thì báo lỗi =====
create or replace function pg_temp.va282(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '282: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '282: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== 1. L8 / L9 — hỏi lại khi nghi ghi trùng trong tháng =====
-- Trả câu mô tả khoản đã có (null = không thấy). p_nguoi có → so nợ: cùng người + cùng ngày + cùng số;
-- p_nguoi trống → so thu chi: bất kỳ khoản nào cùng ngày + cùng số (khoản ở phiếu ca, khoản ngoài ca lấy quỹ, khoản cho nợ lấy tiền).
create or replace function public.app__trung_thang(p_branch bigint, p_date text, p_amount bigint, p_nguoi text default null) returns text
 language plpgsql stable security definer set search_path to 'public' as $f$
declare t text;
begin
  if p_branch is null or p_date is null or p_date !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_amount, 0) <= 0 then return null; end if;
  if nullif(btrim(coalesce(p_nguoi, '')), '') is not null then
    select 'khoản nợ ' || d.table_name || ' ' || public.app__vnd(d.amount) || case when o.id is not null then ' ghi ở ca ' || o.shift else ' ghi ngoài ca' end into t
      from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
     where d.branch_id = p_branch and d.amount = p_amount and d.rest_of is null and d.split_from is null
       and coalesce(o.work_date, left(d.created_at, 10)) = p_date and lower(btrim(d.table_name)) = lower(btrim(p_nguoi))
     order by d.id limit 1;
    return t;
  end if;
  select 'khoản "' || coalesce(nullif(m.note, ''), '(không ghi nội dung)') || '" ' || public.app__vnd(abs(m.amount)) || ' ở ca ' || m.shift into t
    from public.app__tc_moves_x(p_branch, p_date, p_date) m where abs(m.amount) = p_amount order by m.report_id, m.ord limit 1;
  if t is not null then return t; end if;
  select 'khoản "' || e.note || '" ' || public.app__vnd(e.amount) || ' ghi ngoài ca' into t
    from public.fin_entries e where e.branch_id = p_branch and e.entry_date = p_date and e.amount = p_amount and not coalesce(e.no_fund, false) order by e.id limit 1;
  if t is not null then return t; end if;
  select 'khoản nợ ' || d.table_name || ' ' || public.app__vnd(d.amount) || case when o.id is not null then ' ghi ở ca ' || o.shift else ' ghi ngoài ca' end into t
    from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
   where d.branch_id = p_branch and d.amount = p_amount and d.rest_of is null and d.split_from is null and coalesce(d.kind, 'bill') in ('muon', 'ck')
     and coalesce(o.work_date, left(d.created_at, 10)) = p_date
   order by d.id limit 1;
  return t;
end $f$;
revoke all on function public.app__trung_thang(bigint, text, bigint, text) from public, anon, authenticated;

-- Báo "vẫn ghi?" (hint trung_phieu — web hỏi người dùng, đồng ý thì gửi lại kèm xac_nhan). Đã xác nhận thì bỏ qua.
create or replace function public.app__trung_hoi(p_branch bigint, p_date text, p_amount bigint, p_nguoi text default null) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare t text;
begin
  if coalesce(current_setting('app.xac_nhan', true), '') = '1' then return; end if;
  t := public.app__trung_thang(p_branch, p_date, p_amount, p_nguoi);
  if t is not null then
    raise exception 'Ngày % đã có % — cùng số tiền%. Nếu là khoản KHÁC thì bấm OK để vẫn ghi; nếu là ghi trùng thì bấm Huỷ.',
      to_char(p_date::date, 'DD/MM'), t, case when nullif(btrim(coalesce(p_nguoi, '')), '') is not null then ', cùng người' else '' end using hint = 'trung_phieu';
  end if;
end $f$;
revoke all on function public.app__trung_hoi(bigint, text, bigint, text) from public, anon, authenticated;

-- khoản lấy quỹ ngoài ca (Chốt tháng, Sổ thu chi): chỉ hỏi khi THÊM mới
select pg_temp.va282('public.app_fin_entry_save(bigint, jsonb)'::regprocedure,
$a$  if p_id is null then
    insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by)$a$,
$a$  if p_id is null then perform public.app__trung_hoi(br, d, amt); end if;   -- tệp 282 (L8)
  if p_id is null then
    insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by)$a$,
'app__trung_hoi(br, d, amt)');

-- nợ ngoài ca (Công nợ, Sổ thu chi, Chốt tháng): chỉ hỏi khi THÊM mới
select pg_temp.va282('public.app_cn_debt_save(bigint, jsonb)'::regprocedure,
$a$  if p_id is null then
    insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, grp, fund_out)$a$,
$a$  if p_id is null then perform public.app__trung_hoi(br, d, amt, nm); end if;   -- tệp 282 (L8)
  if p_id is null then
    insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, grp, fund_out)$a$,
'app__trung_hoi(br, d, amt, nm)');

-- ===== 2. L15 — thêm khoản vào ca đã Hoàn thành ở Chốt tháng → ca tự mở lại (VÙNG KHOÁ 1) =====
-- Bỏ dấu Hoàn thành của ca (như "ca tự mở lại" của tệp 280: phần xử lý chênh lệch đã làm giữ nguyên). Tháng đã có dấu Chốt tiền → tự bỏ dấu (luật 6).
create or replace function public.app__ct_ca_mo_lai(p_report bigint, p_why text) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); r public.shift_reports; c public.fin_money_closes; b public.branches; dn public.stc_ca_done;
begin
  select * into r from public.shift_reports where id = p_report for update;
  select * into dn from public.stc_ca_done where report_id = p_report;
  if dn.report_id is null then return; end if;
  select * into b from public.branches where id = r.branch_id;
  select * into c from public.fin_money_closes where branch_id = r.branch_id and month = left(r.work_date, 7) for update;
  if c.branch_id is not null then
    delete from public.fin_money_closes where branch_id = c.branch_id and month = c.month;
    insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
    values (c.branch_id, c.month, 'tu_mo', a.id, jsonb_build_object('reason', 'Thêm khoản vào ' || public.app__ca_title(r)
              || ' ở Chốt tháng — ca tự mở lại nên dấu Chốt tiền tự bỏ. Hoàn thành lại ca rồi Chốt tiền lại. Lý do thêm: ' || coalesce(p_why, ''),
              'report_id', p_report, 'nguon', 'chot_thang', 'chot_cu', jsonb_build_object('by', c.by_account, 'at', c.at, 'rows_tm', c.rows_tm, 'rows_ck', c.rows_ck)));
    if c.by_account is not null and c.by_account is distinct from a.id then
      perform public.app__notify(c.by_account, 'Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((c.month || '-01')::date, 'MM/YYYY') || ' đã tự bỏ',
        public.app__acc_name(a.id) || ' thêm khoản vào ' || public.app__ca_title(r) || ' — ca tự mở lại. Hoàn thành lại ca rồi Chốt tiền lại.', '/ca/doi-soat?id=' || p_report);
    end if;
    perform public.app_log('tu_mo_chot_tien', 'branch=' || c.branch_id || ' ' || c.month || ' report=' || p_report || ' chot_thang');
  end if;
  delete from public.stc_ca_done where report_id = p_report;
  -- như nút Mở lại (app_stc_ds_undone) và đường kế toán đổi số (tệp 280): phiếu về trạng thái "mở lại" để Hoàn thành lại ghi được số mới
  update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = p_report and recon_status = 'hoan_thanh';
  insert into public.shift_recon_log(report_id, action, reason, by_account)
  values (p_report, 'tu_mo_lai_them_khoan', 'Thêm khoản ở Chốt tháng — ca tự mở lại, chờ Hoàn thành đối soát lại. Lý do: ' || coalesce(p_why, ''), a.id);
  if dn.by_account is not null and dn.by_account is distinct from a.id and dn.by_account is distinct from c.by_account then
    perform public.app__notify(dn.by_account, public.app__ca_title(r) || ' tự mở lại',
      public.app__acc_name(a.id) || ' thêm khoản vào ca này ở Chốt tháng. Vào trang đối soát của ca xem lại rồi bấm Hoàn thành.', '/ca/doi-soat?id=' || p_report);
  end if;
end $f$;
revoke all on function public.app__ct_ca_mo_lai(bigint, text) from public, anon, authenticated;

create or replace function public.app_fin_ca_sua(p_report bigint, p_op text, p jsonb, p_reason text, p_xem boolean default false) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts := public.app_account(); r public.shift_reports; chu boolean; why text := nullif(trim(coalesce(p_reason, '')), ''); th text;
        cu jsonb; moi jsonb; bu jsonb; kq jsonb; res jsonb; mo record; dn public.shift_debts; op text := coalesce(p_op, '');
        mk text := nullif(p ->> 'mkey', ''); did bigint := case when (p ->> 'debt') ~ '^[0-9]+$' then (p ->> 'debt')::bigint end;
        oid_ bigint := case when (p ->> 'out') ~ '^[0-9]+$' then (p ->> 'out')::bigint end; amt bigint; t text;
        them boolean; ten text;   -- tệp 282
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then raise exception 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'; end if;
  if op not in ('move', 'no_them', 'no_sua', 'no_xoa', 'mv_no', 'no_chi', 'mv_lc', 'lc_them', 'lc_xoa', 'thu_no', 'bo_thu_no', 'ck_doi', 'ck_xoa', 'bo_no_cu') then
    raise exception 'Thao tác không hợp lệ.'; end if;
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  chu := coalesce(a.system_role, '') = 'chu';
  if not chu and not coalesce(public.app__stc_can(r.branch_id), false) then raise exception 'Bạn không được sửa thu chi của cơ sở này.'; end if;
  th := to_char(r.work_date::date, 'MM/YYYY');
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % của cơ sở này đã CHỐT — Chủ mở lại chốt tháng (ghi lý do) rồi mới sửa.', th; end if;
  if not chu and exists (select 1 from public.fin_money_closes c where c.branch_id = r.branch_id and c.month = left(r.work_date, 7)) then
    raise exception 'Tháng % đã Chốt tiền — Mở lại Chốt tiền trước (nút "Mở lại Chốt tiền" ở Chốt tháng, ghi lý do) rồi mới sửa.', th;
  end if;
  if r.status <> 'hoan_thanh' or not exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
    raise exception 'Ca % % chưa Hoàn thành đối soát — sửa ở trang đối soát của ca.', r.shift, to_char(r.work_date::date, 'DD/MM');
  end if;
  if why is null and not coalesce(p_xem, false) then raise exception 'Ghi lý do sửa.'; end if;
  if op in ('ck_doi', 'ck_xoa') and not exists (select 1 from public.shift_bank_outs o where o.id = oid_ and o.report_id = r.id) then
    raise exception 'Không tìm thấy phiếu chi của ca này (có thể đã bị xoá). Tải lại trang.'; end if;
  cu := public.app__gap238_tien(r.id);
  -- tệp 282 (L15): bốn việc THÊM → ca tự mở lại, không ghi dòng bù; các việc khác giữ đường sửa thẳng (tệp 279 / 281)
  them := (op = 'move' and mk is null) or op in ('no_them', 'thu_no', 'lc_them');
  perform public.app__xac_nhan(p); p := p - 'xac_nhan';
  if them and not coalesce(p_xem, false) then   -- L8: hỏi lại khi nghi ghi trùng
    if op = 'move' and coalesce(p ->> 'amount', '') ~ '^-?[0-9]{1,15}$' then
      perform public.app__trung_hoi(r.branch_id, r.work_date, abs((p ->> 'amount')::bigint));
    elsif op = 'no_them' and coalesce(p ->> 'amount', '') ~ '^[0-9]{1,15}$' and coalesce(p ->> 'person_id', '') ~ '^[0-9]{1,15}$' then
      select pp.name into ten from public.debt_people pp where pp.id = (p ->> 'person_id')::bigint and pp.branch_id = r.branch_id;
      if ten is not null then perform public.app__trung_hoi(r.branch_id, r.work_date, (p ->> 'amount')::bigint, ten); end if;
    end if;
  end if;
  perform set_config('app.sua_thang', case when them then '' else '1' end, true);
  perform set_config('app.ds_moi', '1', true);
  perform set_config('app.sua_thang_ly_do', case when them then '' else coalesce(why, 'xem trước') end, true);
  begin
    -- ---- làm việc (cùng một khối cho xem trước và lưu thật) ----
    if them then perform public.app__ct_ca_mo_lai(r.id, coalesce(why, 'xem trước')); end if;
    if op = 'move' then
      res := to_jsonb(public.app_stc_move_save(r.id, mk, p - 'mkey', coalesce(why, 'xem trước')));
    elsif op = 'no_them' then
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, null, p, coalesce(why, 'xem trước')));
    elsif op = 'no_sua' then
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, did, p - 'debt', coalesce(why, 'xem trước')));
    elsif op = 'no_xoa' then
      perform public.app_stc_ca_debt_delete(r.id, did, coalesce(why, 'xem trước'));
    elsif op = 'mv_no' then   -- khoản chi của ca → nợ trong ca cùng số, cùng hình thức (tiền mặt = nợ TM, chuyển khoản = nợ CK)
      select * into mo from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x where x.report_id = r.id and x.mkey = mk;
      if mo.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.'; end if;
      if coalesce(mo.amount, 0) >= 0 then raise exception 'Chỉ khoản chi mới đổi thành nợ được.'; end if;
      perform public.app_stc_move_save(r.id, mk, '{"delete": true}'::jsonb, coalesce(why, 'xem trước'));
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, null, jsonb_build_object('kind', case when mo.pay = 'chuyen_khoan' then 'ck' else 'muon' end,
               'amount', (-mo.amount)::text, 'person_id', p ->> 'person_id', 'grp', p ->> 'grp', 'note', coalesce(nullif(btrim(coalesce(p ->> 'note', '')), ''), mo.note)),
               'Đổi khoản chi thành nợ: ' || coalesce(why, 'xem trước')));
    elsif op = 'no_chi' then   -- nợ trong ca → khoản chi của ca cùng số, cùng hình thức
      dn := public.app__stc_ca_debt_pick(r.id, did);
      perform public.app_stc_ca_debt_delete(r.id, did, coalesce(why, 'xem trước'));
      res := to_jsonb(public.app_stc_move_save(r.id, null, jsonb_build_object('kind', case when dn.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end, 'amount', -dn.amount,
               'note', coalesce(nullif(btrim(coalesce(p ->> 'note', '')), ''), nullif(dn.note, ''), 'Nợ ' || coalesce(dn.table_name, '')), 'category_id', nullif(p ->> 'category_id', '')),
               'Đổi nợ thành khoản chi: ' || coalesce(why, 'xem trước')));
    elsif op = 'mv_lc' then
      res := to_jsonb(public.app_stc_move_exchange(r.id, mk, coalesce(why, 'xem trước')));
    elsif op = 'lc_them' then
      amt := case when (p ->> 'amount') ~ '^[0-9]+$' then (p ->> 'amount')::bigint end;
      res := to_jsonb(public.app_stc_move_lc(r.id, p ->> 'out_kind', amt, p ->> 'note', coalesce(why, 'xem trước')));
    elsif op = 'lc_xoa' then
      perform public.app_stc_move_exchange_delete(r.id, mk, coalesce(why, 'xem trước'));
    elsif op = 'thu_no' then
      amt := case when (p ->> 'amount') ~ '^[0-9]+$' then (p ->> 'amount')::bigint end;
      perform public.app_ca_recon_debt_collect(r.id, did, p ->> 'kind', amt, coalesce(why, 'xem trước'));
    elsif op = 'bo_thu_no' then
      perform public.app_ca_recon_debt_uncollect(r.id, did, coalesce(why, 'xem trước'));
    elsif op = 'ck_doi' then
      res := public.app_ca_bank_out_doi(oid_, p - 'out', coalesce(why, 'xem trước'));
    elsif op = 'ck_xoa' then
      perform public.app_ca_bank_out_delete(oid_, coalesce(why, 'xem trước'));
    elsif op = 'bo_no_cu' then
      perform public.app_tc_move_undebt(r.id, mk);
    end if;
    perform set_config('app.ds_moi', '1', true);   -- lệnh con (vd app_ca_bank_out_doi) có thể đã tự bỏ cờ
    if them then bu := '[]'::jsonb; else bu := public.app__sua_thang_bu(); end if;
    moi := public.app__gap238_tien(r.id);
    kq := jsonb_build_object('xem', coalesce(p_xem, false), 'kq', res, 'lech_cu', cu, 'lech_moi', moi, 'bu', coalesce(bu, '[]'::jsonb), 'mo_lai', them);
    if coalesce(p_xem, false) then raise exception using errcode = 'ZX281', message = 'sua_thang_xem'; end if;
  exception when sqlstate 'ZX281' then null;
  end;
  if not coalesce(p_xem, false) then
    insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
    values (r.id, case when them then 'them_chot_thang' else 'sua_thang_chot_thang' end, op, jsonb_build_object('lech', cu), jsonb_build_object('p', p, 'kq', res, 'lech', moi, 'bu', bu),
            case when them then 'Thêm ở Chốt tháng (ca tự mở lại): ' else 'Sửa thẳng ở Chốt tháng: ' end || why, a.id);
    perform public.app__tien_kiem(r.branch_id, r.work_date, false, 'shift_report_recon', jsonb_build_object('ca', r.id, 'op', op, 'lech', cu),
      jsonb_build_object('ca', r.id, 'op', op, 'p', p, 'lech', moi, 'ly_do', why));
    perform public.app_log(case when them then 'them_chot_thang' else 'sua_thang_chot_thang' end, 'report=' || r.id || ' ' || op || ' ' || left(p::text, 200));
  end if;
  perform set_config('app.sua_thang', '', true); perform set_config('app.sua_thang_ly_do', '', true); perform set_config('app.ds_moi', '', true);
  return kq;
end $function$;
revoke all on function public.app_fin_ca_sua(bigint, text, jsonb, text, boolean) from public, anon;
grant execute on function public.app_fin_ca_sua(bigint, text, jsonb, text, boolean) to authenticated;

-- ===== 3. L21 — Chủ xoá được phiếu rút đã nhận (VÙNG KHOÁ 1) =====
select pg_temp.va282('public.app__fund_withdraw_lock()'::regprocedure,
$a$  if OLD.status = 'da_nhan' then raise exception$a$,
$a$  if OLD.status = 'da_nhan' and not (TG_OP = 'DELETE' and coalesce(current_setting('app.rut_chu_xoa', true), '') = '1') then raise exception$a$,   -- tệp 282 (L21)
'app.rut_chu_xoa');

select pg_temp.va282('public.app_fund_withdraw_delete(bigint)'::regprocedure,
$a$  if w.status = 'da_nhan' then raise exception 'Chủ đã xác nhận nhận tiền nên phiếu này không xóa được.'; end if;
  delete from public.fund_withdrawals where id = p_id;$a$,
$a$  if w.status = 'da_nhan' then   -- tệp 282 (L21): chỉ Chủ, bắt buộc lý do, tháng chưa Chốt tháng; báo người tạo phiếu
    if coalesce((public.app_account()).system_role, '') <> 'chu' then raise exception 'Chủ đã xác nhận nhận tiền nên phiếu này không xóa được. Chỉ Chủ xoá được (ghi lý do).'; end if;
    if nullif(btrim(coalesce(current_setting('app.xoa_ly_do', true), '')), '') is null then raise exception 'Ghi lý do xoá phiếu rút đã nhận.'; end if;
    if public.app__fin_locked(w.branch_id, w.wdate) then raise exception 'Tháng % đã CHỐT — mở lại chốt tháng rồi mới xoá phiếu rút.', to_char(w.wdate::date, 'MM/YYYY'); end if;
    perform set_config('app.rut_chu_xoa', '1', true);
    if w.created_by is not null and w.created_by is distinct from (public.app_account()).id then
      perform public.app__notify(w.created_by, 'Chủ xoá phiếu rút đã nhận',
        'Phiếu rút ' || case w.method when 'tien_mat' then 'tiền mặt ' else 'tài khoản ' end || public.app__vnd(w.amount) || ' ngày ' || to_char(w.wdate::date, 'DD/MM')
          || ' đã bị xoá · lý do: ' || btrim(current_setting('app.xoa_ly_do', true)), '/quan-ly/chot-thang?cn=' || w.branch_id || '&thang=' || left(w.wdate, 7));
    end if;
  end if;
  delete from public.fund_withdrawals where id = p_id;
  perform set_config('app.rut_chu_xoa', '', true);$a$,
'app.rut_chu_xoa');

-- ===== 4. L23 — ghép lương tiền mặt chưa xong thì chặn Chốt tháng (VÙNG KHOÁ 2; chỉ ĐỌC kết quả ghép của tệp 233) =====
create or replace function public.app__fin_tm_con(p_branch bigint, p_month text) returns int
 language sql stable security definer set search_path to 'public' as $f$
  select count(*)::int from jsonb_array_elements(public.app__tm_nguoi(p_month || '-01', public.app__thang_cuoi(p_month))) x
   where (x ->> 'branch_id')::bigint = p_branch and x ->> 'st' in ('chua', 'doi') $f$;
revoke all on function public.app__fin_tm_con(bigint, text) from public, anon, authenticated;

select pg_temp.va282('public.app_fin_close(bigint, text, text, jsonb)'::regprocedure,
$a$  perform set_config('app.tien_he_thong', '1', true);   -- tệp 274$a$,
$a$  n := public.app__fin_tm_con(p_branch, p_month);   -- tệp 282 (L23)
  if n > 0 then raise exception 'Còn % lượt trả lương tiền mặt của tháng chưa ghép phiếu chi. Chủ / Quản lý tổng ghép ở Nghỉ & làm thay › Duyệt theo buổi rồi mới chốt tháng.', n; end if;
  perform set_config('app.tien_he_thong', '1', true);   -- tệp 274$a$,
'app__fin_tm_con');

select pg_temp.va282('public.app_fin_tien_xem(bigint, text)'::regprocedure,
$a$    'can', coalesce(public.app__stc_can(p_branch), false),$a$,
$a$    'can', coalesce(public.app__stc_can(p_branch), false),
    'tm_con', public.app__fin_tm_con(p_branch, p_month),   -- tệp 282 (L23)$a$,
'app__fin_tm_con');

-- ===== 5. L3 — việc "Xếp hạng mục" liệt kê thêm khoản TRONG CA chưa xếp (cách đếm không đổi) =====
select pg_temp.va282('public.app__tien_dk(bigint, text)'::regprocedure,
$a$  it := it || public.app__tien_viec('xep', 'Xếp hạng mục', n, 'Mọi khoản thu chi đã xếp hạng mục', n || ' khoản thu chi chưa xếp hạng mục', xl);$a$,
$a$  select xl || coalesce(jsonb_agg(jsonb_build_object('report_id', m.report_id, 'mkey', m.mkey, 'date', m.work_date, 'shift', m.shift, 'amount', m.amount, 'note', m.note)
                           order by m.work_date, m.report_id, m.ord), '[]') into xl   -- tệp 282 (L3): khoản trong ca chưa xếp
    from (select m.* from public.app__tc_moves_x(p_branch, d0, d1) m
            left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
           where coalesce(m.auto, '') <> 'muon'
             and (coalesce(fc.checked, 0) = 0 or (m.amount < 0 and fc.category_id is null and coalesce(fc.excluded, 0) = 0))
           order by m.work_date, m.report_id, m.ord limit 200) m;
  it := it || public.app__tien_viec('xep', 'Xếp hạng mục', n, 'Mọi khoản thu chi đã xếp hạng mục', n || ' khoản thu chi chưa xếp hạng mục', xl);$a$,
'khoản trong ca chưa xếp');

-- ===== 6. L10 — khoản nghi ghi trùng: thêm cặp nợ ngoài ca ↔ nợ trong ca (cùng người, cùng ngày, cùng số) =====
select pg_temp.va282('public.app__fin_rut(bigint, text, jsonb)'::regprocedure,
$a$   where q.chi is not null;$a$,
$a$   where q.chi is not null;
  select dups || coalesce(jsonb_agg(jsonb_build_object('debt_id', dd.id, 'date', left(dd.created_at, 10), 'amount', dd.amount,
           'pm', case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end, 'no', dd.table_name,
           'no_ca', jsonb_build_object('debt_id', q.id, 'report_id', q.report_id, 'shift', q.shift)) order by left(dd.created_at, 10), dd.id), '[]') into dups   -- tệp 282 (L10)
    from public.shift_debts dd
    cross join lateral (select c2.id, c2.report_id, o.shift from public.shift_debts c2 join public.shift_reports o on o.id = c2.report_id
                         where c2.branch_id = p_branch and o.work_date = left(dd.created_at, 10) and c2.amount = dd.amount
                           and lower(btrim(c2.table_name)) = lower(btrim(dd.table_name)) order by c2.id limit 1) q
   where dd.branch_id = p_branch and dd.report_id is null and dd.rest_of is null and dd.split_from is null and left(dd.created_at, 10) between d0 and d1;$a$,
'tệp 282 (L10)');

-- ===== 7. L13 — Quán chịu nợ khách không đòi được (chỉ Chủ) =====
alter table public.shift_debts add column if not exists qc_entry bigint;   -- khoản chi (fin_entries) sinh ra khi Chủ bấm Quán chịu
alter table public.shift_debts drop constraint if exists shift_debts_collect_kind_check;
alter table public.shift_debts add constraint shift_debts_collect_kind_check
  check (collect_kind is null or collect_kind = any (array['tien_mat', 'chuyen_khoan', 'gia_dinh', 'tru_luong', 'quan_chiu']));

create or replace function public.app_cn_quan_chiu(p_debt bigint, p_category bigint, p_reason text) returns bigint
 language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); d public.shift_debts; g public.shift_reports; rs text := nullif(btrim(coalesce(p_reason, '')), ''); ngay text; eid bigint;
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ bấm Quán chịu được.'; end if;
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if d.closed_at is not null then raise exception 'Khoản nợ này đã thu hoặc đã xử lý rồi — tải lại trang.'; end if;
  if coalesce(d.grp, 'khach') <> 'khach' or coalesce(d.family, 0) = 1 then raise exception 'Chỉ nợ nhóm Khách hàng mới bấm Quán chịu.'; end if;
  if d.gap_report is not null or d.mv_report is not null or d.from_loan is not null or coalesce(d.amount, 0) <= 0 then raise exception 'Khoản này không xử lý ở đây.'; end if;
  if rs is null then raise exception 'Ghi lý do quán chịu.'; end if;
  if p_category is null or not exists (select 1 from public.fin_categories c where c.id = p_category and c.kind = 'chi' and coalesce(c.active, 1) = 1) then
    raise exception 'Chọn hạng mục chi cho khoản quán chịu.'; end if;
  select * into g from public.shift_reports where id = public.app__no_goc(d.id);
  ngay := coalesce(g.work_date, left(d.created_at, 10));
  if public.app__fin_locked(d.branch_id, ngay) then raise exception 'Tháng % đã CHỐT. Chủ mở lại chốt tháng rồi mới làm được.', to_char(ngay::date, 'MM/YYYY'); end if;
  perform set_config('app.xac_nhan', '1', true);
  insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
  values (d.branch_id, ngay, 'chi', p_category, d.amount, 'Khách nợ không đòi được – ' || d.table_name || ' · quán chịu: ' || rs,
          case when d.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end, a.id, a.id, true) returning id into eid;
  update public.shift_debts set closed_at = public.vn_now_text(), closed_by = a.id, closed_report_id = null, collect_kind = 'quan_chiu',
         close_note = 'Không trả, quán chịu · ' || rs, qc_entry = eid where id = d.id;
  perform public.app_log('khach_no_quan_chiu', 'debt=' || d.id || ' entry=' || eid || ' ' || d.amount || ' · ' || rs);
  return eid;
end $f$;
revoke all on function public.app_cn_quan_chiu(bigint, bigint, text) from public, anon;
grant execute on function public.app_cn_quan_chiu(bigint, bigint, text) to authenticated;

create or replace function public.app_cn_quan_chiu_huy(p_debt bigint, p_reason text) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); d public.shift_debts; e public.fin_entries; rs text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ huỷ Quán chịu được.'; end if;
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if d.closed_at is null or coalesce(d.collect_kind, '') <> 'quan_chiu' then raise exception 'Khoản nợ này không ở trạng thái Quán chịu — tải lại trang.'; end if;
  if rs is null then raise exception 'Ghi lý do huỷ.'; end if;
  select * into e from public.fin_entries where id = d.qc_entry;
  if e.id is not null then
    if public.app__fin_locked(e.branch_id, e.entry_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại chốt tháng rồi mới huỷ được.', to_char(e.entry_date::date, 'MM/YYYY'); end if;
    update public.shift_debts set qc_entry = null where id = d.id;
    delete from public.fin_entries where id = e.id;
  end if;
  update public.shift_debts set closed_at = null, closed_by = null, collect_kind = null, close_note = null, qc_entry = null where id = d.id;
  perform public.app_log('khach_no_quan_chiu_huy', 'debt=' || d.id || ' ' || d.amount || ' · ' || rs);
end $f$;
revoke all on function public.app_cn_quan_chiu_huy(bigint, text) from public, anon;
grant execute on function public.app_cn_quan_chiu_huy(bigint, text) to authenticated;

-- khoản chi sinh từ Quán chịu: không xoá / đổi số ở chỗ khác (muốn bỏ thì Huỷ quán chịu ở khung Khách nợ)
select pg_temp.va282('public.app_fin_entry_delete(bigint)'::regprocedure,
$a$  perform public.app__stc_fin_need(e.branch_id);
  delete from public.fin_entries where id = p_id;$a$,
$a$  if exists (select 1 from public.shift_debts q where q.qc_entry = p_id) then raise exception 'Khoản này sinh từ "Quán chịu" nợ khách — bấm Huỷ quán chịu ở khung Khách nợ của Chốt tháng.'; end if;   -- tệp 282 (L13)
  perform public.app__stc_fin_need(e.branch_id);
  delete from public.fin_entries where id = p_id;$a$,
'q.qc_entry = p_id');

select pg_temp.va282('public.app_fin_entry_save(bigint, jsonb)'::regprocedure,
$a$    perform public.app__stc_fin_need(old.branch_id);
    br := old.branch_id;$a$,
$a$    if exists (select 1 from public.shift_debts q where q.qc_entry = p_id) and (amt is distinct from old.amount or k is distinct from old.kind or d is distinct from old.entry_date) then   -- tệp 282 (L13)
      raise exception 'Khoản này sinh từ "Quán chịu" nợ khách — chỉ đổi được hạng mục. Muốn bỏ thì Huỷ quán chịu ở khung Khách nợ của Chốt tháng.'; end if;
    perform public.app__stc_fin_need(old.branch_id);
    br := old.branch_id;$a$,
'q.qc_entry = p_id');

-- danh sách nợ khách chặn chốt (app__fin_chan.no_khach) đã bỏ qua nợ đã đóng nên nợ Quán chịu tự hết chặn.
-- Trang Chốt tháng cần biết nợ khách nào Chủ đã bấm Quán chịu trong tháng (để hiện và cho Huỷ): app_fin_tien_xem trả thêm qc.
select pg_temp.va282('public.app_fin_tien_xem(bigint, text)'::regprocedure,
$a$    'tm_con', public.app__fin_tm_con(p_branch, p_month),   -- tệp 282 (L23)$a$,
$a$    'tm_con', public.app__fin_tm_con(p_branch, p_month),   -- tệp 282 (L23)
    'qc', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'name', q.table_name, 'amount', q.amount, 'date', e.entry_date, 'note', q.close_note,
                      'by', public.app__acc_name(q.closed_by), 'at', q.closed_at) order by e.entry_date, q.id)
                    from public.shift_debts q join public.fin_entries e on e.id = q.qc_entry
                   where q.branch_id = p_branch and q.collect_kind = 'quan_chiu' and left(e.entry_date, 7) = p_month), '[]'),   -- tệp 282 (L13)
    -- tệp 282 (L11, L14): mọi khoản nợ của tháng (ghi trong tháng, hoặc ghi trước mà thu / xử lý trong tháng) để trang vẽ khung Khách nợ và Nợ nội bộ.
    --   Ngày của khoản nợ tính như app__fin_chan.no_khach (ngày ca gốc; ngoài ca thì ngày ghi). Chỉ đọc, không đổi luật chặn chốt.
    'no', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'name', q.table_name, 'amount', q.amount, 'date', q.d, 'shift', q.shift, 'report_id', q.rid,
                      'kind', coalesce(q.kind, 'bill'), 'grp', case when coalesce(q.family, 0) = 1 then 'nha' else coalesce(q.grp, 'khach') end, 'fund_out', coalesce(q.fund_out, 0),
                      'closed_at', q.closed_at, 'collect_kind', q.collect_kind, 'close_note', q.close_note, 'closed_report_id', q.closed_report_id,
                      'cu', left(q.d, 7) <> p_month) order by q.d, q.id)
                    from (select d.*, o.shift, o.id rid, coalesce(o.work_date, left(d.created_at, 10)) d
                            from public.shift_debts d left join public.shift_reports o on o.id = public.app__no_goc(d.id)
                           where d.branch_id = p_branch and d.amount > 0) q
                   where left(q.d, 7) = p_month or (left(q.d, 7) < p_month and left(coalesce(q.closed_at, ''), 7) = p_month)), '[]'),$a$,
'tệp 282 (L13)');

insert into public.app_migrations(file) values ('282_chot_thang_mot_trang.sql') on conflict (file) do nothing;
