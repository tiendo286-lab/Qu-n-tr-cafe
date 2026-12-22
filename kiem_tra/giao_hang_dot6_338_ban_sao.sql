-- Bài thử tệp 338 (rà soát giao hàng đợt 6 — nháp số đếm lên máy chủ, sửa phiếu giao không hoá đơn) trên BẢN SAO máy chủ: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_hang_dot6_338_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Mỗi khối tự hoàn tác — không để lại dữ liệu.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;


-- ===== P: phiếu giao không hoá đơn — sửa giữ món Ngừng dùng, mở được phiếu hẹn ngày sau (mục 12)
do $$ declare homnay text := public.app__nh_today(); sau text; k1 text; k2 text; k3 text; n2 text; pid bigint; l1 bigint; l2 bigint; lx bigint; e text; j jsonb; nv bigint; begin
  begin
    perform pg_temp.vai_id(1);
    sau := (homnay::date + 3)::text;
    select x ->> 'key' into k1 from jsonb_array_elements(public.app_hh_items() -> 'items') x where not (x ->> 'off')::boolean order by x ->> 'name' limit 1;
    select x ->> 'key', x ->> 'name' into k2, n2 from jsonb_array_elements(public.app_hh_items() -> 'items') x where not (x ->> 'off')::boolean and x ->> 'key' <> k1 order by x ->> 'name' limit 1;
    select x ->> 'key' into k3 from jsonb_array_elements(public.app_hh_items() -> 'items') x where not (x ->> 'off')::boolean and x ->> 'key' not in (k1, k2) order by x ->> 'name' limit 1;
    pid := public.app_hh_khd_save(null, jsonb_build_object('branch_id', 1, 'work_date', sau, 'note', 'thử 338', 'lines', jsonb_build_array(jsonb_build_object('key', k1, 'qty', 2), jsonb_build_object('key', k2, 'qty', 3))));
    select min(id), max(id) into l1, l2 from public.delivery_lines where invoice_id = pid;
    perform public.app_hh_item_off(k2, true);
    e := pg_temp.loi(format('select public.app_hh_khd_save(%s, %L::jsonb)', pid, jsonb_build_object('work_date', sau, 'lines', jsonb_build_array(jsonb_build_object('key', k1, 'qty', 5), jsonb_build_object('key', k2, 'qty', 3)))));
    perform pg_temp.dat('P0 cách cũ (chọn lại món theo danh sách) → món Ngừng dùng bị chặn', e like '%đã ngừng dùng%', e);
    e := pg_temp.loi(format('select public.app_hh_khd_save(%s, %L::jsonb)', pid, jsonb_build_object('work_date', sau, 'lines', jsonb_build_array(jsonb_build_object('line_id', l1, 'qty', 5), jsonb_build_object('line_id', l2, 'qty', 3)))));
    perform pg_temp.dat('P1 sửa phiếu giữ món đã có (kể cả món Ngừng dùng) → lưu được', e is null, e);
    perform pg_temp.dat('P2 phiếu vẫn đủ 2 món, món Ngừng dùng giữ tên + số, món kia đổi số 5',
      (select count(*) = 2 and bool_or(name = n2 and qty_plan = 3) and bool_or(qty_plan = 5) from public.delivery_lines where invoice_id = pid),
      (select string_agg(name || '=' || qty_plan, ', ') from public.delivery_lines where invoice_id = pid));
    select min(id), max(id) into l1, l2 from public.delivery_lines where invoice_id = pid;
    e := pg_temp.loi(format('select public.app_hh_khd_save(%s, %L::jsonb)', pid, jsonb_build_object('work_date', sau, 'lines', jsonb_build_array(jsonb_build_object('line_id', l1, 'qty', 5), jsonb_build_object('key', k1, 'qty', 1)))));
    perform pg_temp.dat('P3 thêm lại đúng món đã có trên phiếu → báo chọn hai lần', e like '%chọn hai lần%', e);
    select min(l.id) into lx from public.delivery_lines l where l.invoice_id <> pid;
    e := pg_temp.loi(format('select public.app_hh_khd_save(%s, %L::jsonb)', pid, jsonb_build_object('work_date', sau, 'lines', jsonb_build_array(jsonb_build_object('line_id', lx, 'qty', 1)))));
    perform pg_temp.dat('P4 dòng của phiếu khác → bị chặn', e like '%không còn trong phiếu này%', e);
    e := pg_temp.loi(format('select public.app_hh_khd_save(%s, %L::jsonb)', pid, jsonb_build_object('work_date', sau, 'note', 'thử 338', 'lines', jsonb_build_array(jsonb_build_object('line_id', l1, 'qty', 5), jsonb_build_object('line_id', l2, 'qty', 3), jsonb_build_object('key', k3, 'qty', 1)))));
    perform pg_temp.dat('P5 giữ 2 món cũ + thêm 1 món mới → 3 món', e is null and (select count(*) from public.delivery_lines where invoice_id = pid) = 3, e);
    perform pg_temp.dat('P6 phiếu hẹn ngày sau KHÔNG có trong app_gh_inbox (vì sao trang sửa báo "không tìm thấy")',
      not exists (select 1 from jsonb_array_elements(public.app_gh_inbox(null) -> 'rows') r where (r ->> 'id')::bigint = pid));
    j := public.app_hh_khd_get(pid);
    perform pg_temp.dat('P7 app_hh_khd_get mở được phiếu hẹn ngày sau (đủ món, ngày, ghi chú)', (j ->> 'id')::bigint = pid and jsonb_array_length(j -> 'lines') = 3 and j ->> 'work_date' = sau and j ->> 'plan_note' = 'thử 338', format('lines=%s work_date=%s plan_note=%s', jsonb_array_length(j -> 'lines'), j ->> 'work_date', j ->> 'plan_note'));
    perform pg_temp.dat('P8 số không phải phiếu giao → null', public.app_hh_khd_get(-1) is null);
    select a.id into nv from public.accounts a where coalesce(a.system_role, '') = 'nv' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_hh_khd_get(%s)', pid));
    perform pg_temp.dat('P9 nhân viên (không được tạo phiếu giao) → không xem qua hàm này', e is not null, coalesce(e, 'lọt'));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG P lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== N: nháp số nhân viên đếm lên máy chủ (mục 11)
do $$ declare homnay text := public.app__nh_today(); y bigint; z bigint; l bigint; e text; j jsonb; begin
  begin
    perform pg_temp.vai_id(1);
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total) values (1, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU338N', 1000) returning id into y;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, price, amount) values (y, 1, 'Cam thử 338', 'Kg', 5, 200, 1000) returning id into l;
    perform pg_temp.dat('N0 chưa có nháp → null', public.app_gh_nhap_get(y) is null);
    e := pg_temp.loi(format('select public.app_gh_nhap_save(%s, %L::jsonb)', y, jsonb_build_object('q', jsonb_build_object(l::text, 4), 'n', jsonb_build_object(l::text, 'thiếu 1'), 'p', 0, 's', '')));
    perform pg_temp.dat('N1 lưu nháp được', e is null, e);
    j := public.app_gh_nhap_get(y);
    perform pg_temp.dat('N2 đọc lại đúng số 4 + ghi chú, có tên người ghi', (j -> 'nhap' -> 'q' ->> l::text)::numeric = 4 and j -> 'nhap' -> 'n' ->> l::text = 'thiếu 1' and j ->> 'by' is not null and j ->> 'at' is not null, left(coalesce(j::text, 'null'), 200));
    perform pg_temp.vai_id(2);
    perform pg_temp.dat('N3 người khác (quản lý LHP) mở tiếp → thấy nháp', (public.app_gh_nhap_get(y) -> 'nhap' -> 'q' ->> l::text)::numeric = 4);
    perform public.app_gh_nhap_save(y, jsonb_build_object('q', jsonb_build_object(l::text, 5), 'n', '{}'::jsonb, 'p', 0, 's', ''));
    perform pg_temp.dat('N4 lưu lại → ghi đè, một dòng nháp', (public.app_gh_nhap_get(y) -> 'nhap' -> 'q' ->> l::text)::numeric = 5 and (select count(*) from public.delivery_nv_nhap where invoice_id = y) = 1);
    e := pg_temp.loi(format('select public.app_gh_nhap_save(%s, %L::jsonb)', y, '[1,2]'));
    perform pg_temp.dat('N5 nháp không phải dạng đối tượng → chặn', e like 'Bản nháp không hợp lệ%', e);
    perform public.app_gh_nhap_save(y, null);
    perform pg_temp.dat('N6 gửi xong xoá nháp → null', public.app_gh_nhap_get(y) is null and not exists (select 1 from public.delivery_nv_nhap where invoice_id = y));
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total) values (1, (homnay::date + 2)::text, 'hoa_don', 'dang_chuyen', 'XNBTHU338Z', 1000) returning id into z;
    e := pg_temp.loi(format('select public.app_gh_nhap_save(%s, %L::jsonb)', z, '{"q":{}}'));
    perform pg_temp.dat('N7 phiếu chưa tới ngày giao → không lưu nháp (cùng luật lưu ảnh)', e like '%chưa tới ngày%', e);
    perform public.app_gh_nhap_save(y, '{"q":{}}'::jsonb);
    update public.delivery_invoices set recon_at = public.vn_now_text() where id = y;
    perform pg_temp.dat('N8 lần nhận đã đối soát → không trả nháp', public.app_gh_nhap_get(y) is null);
    e := pg_temp.loi(format('select public.app_gh_nhap_save(%s, %L::jsonb)', y, '{"q":{}}'));
    perform pg_temp.dat('N9 đã đối soát → không lưu nháp được', e like '%đối soát%', e);
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG N lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== R: quyền gọi
do $$ begin
  perform pg_temp.dat('R1 web (authenticated) gọi được 3 hàm mới', has_function_privilege('authenticated', 'public.app_gh_nhap_get(bigint)', 'execute') and has_function_privilege('authenticated', 'public.app_gh_nhap_save(bigint, jsonb)', 'execute') and has_function_privilege('authenticated', 'public.app_hh_khd_get(bigint)', 'execute'));
  perform pg_temp.dat('R2 khách chưa đăng nhập (anon) không gọi được', not has_function_privilege('anon', 'public.app_gh_nhap_save(bigint, jsonb)', 'execute') and not has_function_privilege('anon', 'public.app_hh_khd_get(bigint)', 'execute') and not has_function_privilege('anon', 'public.app_gh_nhap_get(bigint)', 'execute'));
  perform pg_temp.dat('R3 bảng nháp không mở thẳng cho web', not has_table_privilege('authenticated', 'public.delivery_nv_nhap', 'select') and not has_table_privilege('anon', 'public.delivery_nv_nhap', 'select'));
end $$;
