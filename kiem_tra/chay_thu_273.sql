-- CHẠY THỬ tệp 273 trên máy chủ thật: đọc số trước, nạp nguyên tệp, đọc số sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- So: tiền mỗi ca (lệch TM / CK theo app__ca_money), tiền hàng mỗi cơ sở × tháng (app__nh_month_total), giờ công / x2 / trừ / phạt / ca nghỉ từng người × tháng (app_bang_cong),
--   dấu vân các bảng tiền / hàng / Fabi. Tệp 273 chỉ đổi chữ báo lỗi, cách đọc ngày file Fabi MỚI tải, thứ tự khoá khi tải file, quyền gọi app_stc_ca_final → không được đổi số nào.
-- Kèm số dòng thật: file Fabi đã lưu với ngày trống (lỗi cũ a3.10 — tệp 273 không sửa dòng cũ, chỉ đếm).
-- Sinh từ supabase/273_thap_con_lai.sql — sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '90s';
do $thu273$
declare ds text[] := array['shift_reports', 'shift_report_recon', 'shift_debts', 'fabi_shifts', 'fabi_phu', 'delivery_invoices', 'delivery_lines', 'hh_month_payments', 'hh_month_closes',
                           'branch_loans', 'fin_entries', 'stc_ca_ticks', 'stc_ca_done', 'shift_report_results', 'shift_report_checks', 'notifications'];
  t text; u text; r record; kq text := ''; n1 int; n2 int; n3 int; n4 int; n5 int; n6 int; n7 int; n8 int; t0 timestamptz; t1 timestamptz;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so273(lan int, k text, so text) on commit drop;
  -- số dòng thật (chỉ đếm, không sửa): file Fabi đã lưu với ngày / ca trống (lỗi cũ a3.10)
  select count(*) into n1 from public.fabi_shifts where work_date is null or shift is null;
  select count(*) into n2 from public.fabi_phu where work_date is null or shift is null;
  kq := format(E'\nẢnh hưởng (chỉ đếm, KHÔNG sửa dữ liệu cũ): a3.10 file Fabi đã lưu ngày trống: %s (file phụ: %s)', n1, n2);
  -- trước
  foreach t in array ds loop execute format($q$insert into _so273 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so273 select 1, 'ca ' || x.id, coalesce(m ->> 'tm_left', '-') || '/' || coalesce(m ->> 'ck_left', '-') from public.shift_reports x, lateral (select public.app__ca_money(x.id) m) z where x.work_date >= '2026-11-01';
  insert into _so273 select 1, 'hàng ' || b.id || ' ' || mo, public.app__nh_month_total(b.id, mo)::text from public.branches b, (values ('2026-11'), ('2026-12')) v(mo);
  for t in select distinct left(work_date, 7) from public.shift_reports where work_date >= '2026-10-01' loop
    begin insert into _so273 select 1, 'công ' || t || ' ' || (r2 ->> 'employee_id'), concat_ws('/', r2 ->> 'hours', r2 ->> 'x2_hours', r2 ->> 'deduct_hours', r2 ->> 'fine', r2 ->> 'absent') from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r2;
    exception when others then insert into _so273 values (1, 'công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  t0 := clock_timestamp();
  execute $m273$
-- Tệp 273 — các lỗi mức THẤP còn lại phía máy chủ (rà soát 01/12, anh Tiến chốt 02/12).
--   a10.14 tháng trong câu báo lỗi hiện "11/2026" thay vì "2026-11" (tiền ở app_hh_month_pay đã dùng app__vnd từ trước — không cần sửa)
--   a10.15 câu báo lỗi chỉ tới menu đã bỏ / đổi tên → chỉ tới menu hiện tại
--   a10.16 câu báo lỗi hiện mã kỹ thuật (pos_cash, tien_mat…) → tên mục tiếng Việt
--   a3.10  file Fabi: đọc được ngày d/m/yyyy và ngày dạng số của Excel; không đọc được ngày / giờ mở thì CHẶN, báo rõ (như cũ, câu rõ hơn)
--   a3b.12 tải file Fabi: khoá trước theo thứ tự cố định (nhóm ca rồi phiếu ca) → hết "deadlock detected"
--   a2.22  khung Chốt ca vĩnh viễn (app_stc_ca_final) web không còn gọi → thu hồi quyền gọi từ web (không xoá hàm, không đổi luật)
--   a4.32  mã web nhập hàng cũ + hàm máy chủ cũ đi kèm: đã dọn / thu hồi từ trước (tệp 243 và đợt 03/12) — tệp này không cần làm gì thêm.
-- Vùng khoá tiền / lương: chỉ đổi CHỮ báo lỗi, không đổi điều kiện / cách tính.
-- Chạy lại nhiều lần không sao: vá theo đoạn (đã vá thì bỏ qua, không thấy đoạn thì báo lỗi).

create or replace function pg_temp.va273(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text; n int := 0; xong int := 0;
begin
  for o in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn loop
    d := pg_get_functiondef(o);
    if position(p_moi in d) > 0 then xong := xong + 1; continue; end if;   -- đã vá
    if position(p_cu in d) = 0 then continue; end if;
    execute replace(d, p_cu, p_moi); n := n + 1;
  end loop;
  if n = 0 and xong = 0 then raise exception 'Tệp 273: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
end $va$;

-- ===== hàm phụ (nội bộ, web không gọi)
create or replace function public.app__thang_vn(p text) returns text language sql immutable as $$
  select case when coalesce(p, '') ~ '^\d{4}-\d{2}' then substr(p, 6, 2) || '/' || left(p, 4) else p end
$$;
revoke all on function public.app__thang_vn(text) from public, anon, authenticated;

create or replace function public.app__recon_field_label(k text) returns text language sql immutable as $$
  select case k when 'total_revenue' then 'Tổng doanh thu' when 'pos_cash' then 'Tiền mặt theo Fabi' when 'pos_transfer' then 'Chuyển khoản theo Fabi'
    when 'reported_transfer' then 'Chuyển khoản trên hotline' when 'cash_counted' then 'Tiền mặt đếm được' when 'opening_cash' then 'Tiền đầu ca'
    when 'cups' then 'Số cốc' when 'ipos_opening' then 'Số dư đầu ca trên Fabi' when 'pos_debt' then 'Nợ trên phiếu Fabi' when 'pos_diff' then 'Chênh lệch Fabi'
    else k end
$$;
revoke all on function public.app__recon_field_label(text) from public, anon, authenticated;

-- a3.10: chuẩn ngày giờ của file Fabi về dd/mm/yyyy hh:mm — nhận d/m/yyyy h:mm và số ngày kiểu Excel (vd 46000.375); không đọc được thì giữ nguyên (bị chặn ở app__fabi_kiem)
create or replace function public.app__fabi_ngay_chuan(p text) returns text language plpgsql immutable as $$
declare m text[]; t timestamp; s text := trim(coalesce(p, ''));
begin
  if s = '' then return p; end if;
  if s ~ '^\d{2}/\d{2}/\d{4} \d{2}:\d{2}' then return p; end if;
  m := regexp_match(s, '^(\d{1,2})/(\d{1,2})/(\d{4})(?:[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?');
  if m is not null then
    if m[4] is null then return p; end if;   -- chỉ có ngày, không có giờ: không biết ca → để chặn
    return lpad(m[1], 2, '0') || '/' || lpad(m[2], 2, '0') || '/' || m[3] || ' ' || lpad(m[4], 2, '0') || ':' || m[5] || coalesce(':' || m[6], '');
  end if;
  if s ~ '^\d{5}(\.\d+)?$' and s::numeric between 36526 and 73051 then   -- số ngày Excel (năm 2000–2099)
    t := timestamp '1899-12-30' + make_interval(secs => round(s::numeric * 86400 / 60) * 60);
    return to_char(t, 'DD/MM/YYYY HH24:MI');
  end if;
  return p;
exception when others then return p;
end $$;
revoke all on function public.app__fabi_ngay_chuan(text) from public, anon, authenticated;

-- ===== a10.14 — tháng hiện 11/2026
select pg_temp.va273('app__hh_lock_inv', E'trước khi sửa.'', left(old.work_date, 7);', E'trước khi sửa.'', public.app__thang_vn(old.work_date);');
select pg_temp.va273('app__hh_lock_inv', E'trước khi sửa.'', left(new.work_date, 7);', E'trước khi sửa.'', public.app__thang_vn(new.work_date);');
select pg_temp.va273('app__hh_lock_line', E'trước khi sửa.'', left(w, 7);', E'trước khi sửa.'', public.app__thang_vn(w);');
select pg_temp.va273('app_dg_add', E'Nhờ Chủ mở lại.'', left(d, 7);', E'Nhờ Chủ mở lại.'', public.app__thang_vn(d);');
select pg_temp.va273('app_dg_delete', E'Nhờ Chủ mở lại.'', left(m.work_date, 7);', E'Nhờ Chủ mở lại.'', public.app__thang_vn(m.work_date);');
select pg_temp.va273('app_dg_edit', E'Nhờ Chủ mở lại.'', left(m.work_date, 7);', E'Nhờ Chủ mở lại.'', public.app__thang_vn(m.work_date);');
select pg_temp.va273('app_dg_resolve', E'Nhờ Chủ mở lại.'', left(m.work_date, 7);', E'Nhờ Chủ mở lại.'', public.app__thang_vn(m.work_date);');
select pg_temp.va273('app_dg_restore', E'Nhờ Chủ mở lại.'', left(m.work_date, 7);', E'Nhờ Chủ mở lại.'', public.app__thang_vn(m.work_date);');
select pg_temp.va273('app_ext_entry_save', E'các cơ sở trước.'', left(old.entry_date, 7);', E'các cơ sở trước.'', public.app__thang_vn(old.entry_date);');
select pg_temp.va273('app_ext_entry_save', E'vào tháng này được.'', left(d, 7);', E'vào tháng này được.'', public.app__thang_vn(d);');
select pg_temp.va273('app_ka_delete', E'nên không xóa được.'', left(r.work_date, 7);', E'nên không xóa được.'', public.app__thang_vn(r.work_date);');
select pg_temp.va273('app_ka_edit', E'nên không sửa được.'', left(r.work_date, 7);', E'nên không sửa được.'', public.app__thang_vn(r.work_date);');
select pg_temp.va273('app_kho_huy', E'mở lại tháng trước.'', left(k.ngay, 7);', E'mở lại tháng trước.'', public.app__thang_vn(k.ngay);');
select pg_temp.va273('app_kho_tra', E'hoặc mở lại tháng.'', left(d, 7);', E'hoặc mở lại tháng.'', public.app__thang_vn(d);');
select pg_temp.va273('app_kho_tra', E'''Quán không có nợ kho tháng %.'', m;', E'''Quán không có nợ kho tháng %.'', public.app__thang_vn(m);');
select pg_temp.va273('app_hh_month_lock', E'''Tháng % đã chốt rồi.'', p_month;', E'''Tháng % đã chốt rồi.'', public.app__thang_vn(p_month);');

-- ===== a10.15 — menu hiện tại
select pg_temp.va273(f, 'Khoản này tạo từ tab Âm tiền — sửa / bỏ ở Quản lý ca › Âm tiền.',
  'Khoản này sinh ra từ phần xử lý chênh lệch tiền của ca — sửa / bỏ ở Quản lý ca › Chênh lệch tiền.')
  from unnest(array['app_fin_entry_delete', 'app_fin_entry_save', 'app_tc_entry_delete', 'app_tc_entry_save', 'app_tc_to_loan']) f;
select pg_temp.va273(f, 'ghi Nợ TM / Nợ CK ở Thu chi › Công nợ.', 'ghi Nợ TM / Nợ CK ở Quản lý ca › Công nợ.')
  from unnest(array['app_loan_save', 'app_tc_to_loan']) f;
select pg_temp.va273(f, 'Chọn người vay (khai báo ở Cài đặt › Người vay).', 'Chọn người vay đang dùng (mục Người vay đã bỏ — ghi nợ ở Quản lý ca › Công nợ).')
  from unnest(array['app_loan_save', 'app_tc_to_loan']) f;
select pg_temp.va273('app_cn_debt_to_family', 'Chọn người trong Công nợ gia đình (Chủ / Quản lý tổng bật ở Cài đặt › Người vay).', 'Chọn người trong Công nợ gia đình.');
select pg_temp.va273('app__stc_gap_need', 'xác nhận ở tab Đối soát Fabi trước.', 'xác nhận ở bước ② Tiền của trang đối soát ca (Chốt ca › bấm vào ca) trước.');
select pg_temp.va273('app_stc_move_exchange_delete', 'xác nhận ở Đối soát Fabi trước rồi mới xoá', 'xác nhận ở bước ② Tiền của trang đối soát ca trước rồi mới xoá');
select pg_temp.va273('app_stc_move_save', 'chốt ở tab Đối soát tiền trước.', 'chốt ở bước ② Tiền của trang đối soát ca trước.');
select pg_temp.va273('app_ca_check', 'Đối soát hàng ở menu Hàng hoá › Đối soát trước.', 'Đối soát ở Hàng hoá › Nhận hàng hoá trước.');
select pg_temp.va273('app__cv_sources', 'Tải hóa đơn bù tại Hàng hóa › Kiểm soát.', 'Tải hóa đơn bù ở màn Kiểm soát hàng hoá (bấm để mở).');
select pg_temp.va273('app_nh_create', 'nhận ở Hàng hoá › Nhận hàng (', 'nhận ở Hàng hoá › Nhận hàng hoá (');
select pg_temp.va273('app_nh_replace', 'ở Hàng hoá › Nhận hàng.', 'ở Hàng hoá › Nhận hàng hoá.');
select pg_temp.va273('app_nh_tick', 'nhận ở Hàng hoá › Nhận hàng.', 'nhận ở Hàng hoá › Nhận hàng hoá.');
select pg_temp.va273('app__fund_alert', '(Chốt tháng › Sổ quỹ › Phiếu rút)', '(Sổ thu chi › Tổng › Chuyển về Quỹ ngoài)');

-- ===== a10.16 — tên mục thay mã kỹ thuật (chỉ chữ)
select pg_temp.va273('app_ca_recon_save', E'''Số liệu % phải là số nguyên.'', k;', E'''Số liệu % phải là số nguyên.'', public.app__recon_field_label(k);');
select pg_temp.va273('app_ca_recon_save', E'''Số liệu % không được âm.'', k;', E'''Số liệu % không được âm.'', public.app__recon_field_label(k);');
select pg_temp.va273('app_ca_submit_unified', E'''Chưa đủ số liệu %.'',it;', E'''Chưa đủ số liệu %.'', public.app__ca_item_label(it);');

-- ===== a3.10 — file Fabi: chuẩn ngày trước khi kiểm; câu chặn rõ hơn
select pg_temp.va273('app__fabi_kiem',
  E'if not public.app__fabi_gio_ok(x ->> ''open'') then out := out || ''thiếu ngày / giờ mở ca (không biết ca nào)''::text; end if;',
  E'if not public.app__fabi_gio_ok(x ->> ''open'') then out := out || case when trim(coalesce(x ->> ''open'', '''')) = '''' then ''thiếu ngày / giờ mở ca (không biết ca nào)''\n    else ''không đọc được ngày / giờ mở ca "'' || left(x ->> ''open'', 40) || ''" (cần dạng ngày/tháng/năm giờ:phút, vd 05/11/2026 06:30)'' end; end if;   -- tệp 273 (a3.10)');
select pg_temp.va273('app_fabi_upload',
  E'  for x in select * from jsonb_array_elements(p_rows) loop\n    ma := trim(',
  E'  for x in select * from jsonb_array_elements(p_rows) loop\n    -- tệp 273 (a3.10): ngày d/m/yyyy, số ngày Excel → dd/mm/yyyy hh:mm\n    if jsonb_typeof(x) = ''object'' then\n      if x ? ''open'' then x := x || jsonb_build_object(''open'', public.app__fabi_ngay_chuan(x ->> ''open'')); end if;\n      if x ? ''close'' then x := x || jsonb_build_object(''close'', public.app__fabi_ngay_chuan(x ->> ''close'')); end if;\n    end if;\n    ma := trim(');

-- ===== a3b.12 — khoá trước theo thứ tự cố định: nhóm ca (sắp theo khoá) rồi phiếu ca (sắp theo mã phiếu), giống thứ tự Hoàn thành ca (phiếu ca trước)
select pg_temp.va273('app_fabi_upload', E'  pay jsonb; mas text[];\n', E'  pay jsonb; mas text[]; k273 bigint;\n');
select pg_temp.va273('app_fabi_upload',
  E'  if jsonb_array_length(p_rows) > 100 then raise exception ''Mỗi lần tải tối đa 100 file.''; end if;\n',
  E'  if jsonb_array_length(p_rows) > 100 then raise exception ''Mỗi lần tải tối đa 100 file.''; end if;\n'
  || E'  -- tệp 273 (a3b.12): khoá hết các ca của lượt tải theo thứ tự cố định trước khi ghi → hai người tải cùng lúc / lúc quản lý bấm Hoàn thành ca không còn "deadlock"\n'
  || E'  for k273 in select distinct hashtext(''fabi_nhom:'' || s.branch_id || '':'' || left(t.o, 10) || '':'' || public.app__fabi_shift(t.o))\n'
  || E'      from jsonb_array_elements(p_rows) y cross join lateral (select public.app__fabi_ngay_chuan(case when jsonb_typeof(y) = ''object'' then y ->> ''open'' end) g) g\n'
  || E'      cross join lateral (select public.app__fabi_ts(g.g) o) t join public.fabi_stores s on lower(s.store_name) = lower(trim(coalesce(y ->> ''store'', '''')))\n'
  || E'      where public.app__fabi_gio_ok(g.g) order by 1 loop\n'
  || E'    perform pg_advisory_xact_lock(k273);\n'
  || E'  end loop;\n'
  || E'  for k273 in select r.id from public.shift_reports r\n'
  || E'      where exists (select 1 from jsonb_array_elements(p_rows) y cross join lateral (select public.app__fabi_ngay_chuan(case when jsonb_typeof(y) = ''object'' then y ->> ''open'' end) g) g\n'
  || E'        cross join lateral (select public.app__fabi_ts(g.g) o) t join public.fabi_stores s on lower(s.store_name) = lower(trim(coalesce(y ->> ''store'', '''')))\n'
  || E'        where public.app__fabi_gio_ok(g.g) and r.branch_id = s.branch_id and r.work_date = left(t.o, 10) and r.shift = public.app__fabi_shift(t.o)) order by r.id loop\n'
  || E'    perform 1 from public.shift_reports where id = k273 for update;\n'
  || E'  end loop;\n');

-- ===== a2.22 — khung Chốt ca vĩnh viễn: web không còn nút gọi (bước 158) → thu hồi quyền gọi từ web; hàm giữ nguyên
revoke execute on function public.app_stc_ca_final(bigint) from public, anon, authenticated;

insert into public.app_migrations(file) values ('273_thap_con_lai.sql') on conflict (file) do nothing;
$m273$;
  t1 := clock_timestamp();
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  foreach t in array ds loop execute format($q$insert into _so273 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so273 select 2, 'ca ' || x.id, coalesce(m ->> 'tm_left', '-') || '/' || coalesce(m ->> 'ck_left', '-') from public.shift_reports x, lateral (select public.app__ca_money(x.id) m) z where x.work_date >= '2026-11-01';
  insert into _so273 select 2, 'hàng ' || b.id || ' ' || mo, public.app__nh_month_total(b.id, mo)::text from public.branches b, (values ('2026-11'), ('2026-12')) v(mo);
  for t in select distinct left(work_date, 7) from public.shift_reports where work_date >= '2026-10-01' loop
    begin insert into _so273 select 2, 'công ' || t || ' ' || (r2 ->> 'employee_id'), concat_ws('/', r2 ->> 'hours', r2 ->> 'x2_hours', r2 ->> 'deduct_hours', r2 ->> 'fine', r2 ->> 'absent') from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r2;
    exception when others then insert into _so273 values (2, 'công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  raise exception 'REPORT>> ca so: % · tiền ca đổi (phải 0): % · hàng cơ sở×tháng đổi (phải 0): % · người×tháng so: % · công đổi (phải 0): % · bảng đổi dấu vân: % % · nạp tệp % ms%',
    (select count(*) from _so273 where lan = 1 and k like 'ca %'),
    (select count(*) from _so273 a join _so273 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k like 'ca %' and a.so is distinct from b.so),
    (select count(*) from _so273 a join _so273 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k like 'hàng %' and a.so is distinct from b.so),
    (select count(*) from _so273 where lan = 1 and k like 'công %'),
    (select count(*) from _so273 a full join (select * from _so273 where lan = 2) b on b.k = a.k where coalesce(a.lan, 1) = 1 and coalesce(a.k, b.k) like 'công %' and a.so is distinct from b.so),
    (select string_agg(a.k, ', ') from _so273 a join _so273 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k = any(ds) and a.so is distinct from b.so),
    (select string_agg(a.k || ': ' || a.so || ' → ' || b.so, ' · ') from _so273 a join _so273 b on b.k = a.k and b.lan = 2 where a.lan = 1 and (a.k like 'ca %' or a.k like 'hàng %') and a.so is distinct from b.so),
    round(extract(epoch from t1 - t0) * 1000), kq;
end $thu273$;
