-- Bài thử tệp 320 (nhân viên sửa báo nhận muộn: giữ ngày / giờ / người nhận lần đầu — anh Tiến chọn 18/12/2026 "Giữ ngày nhận lần đầu") trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/nhan_dau_320_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác — không để lại dữ liệu.
-- Vai: hai nhân viên được gán cơ sở 1 (người nhận đầu, người sửa sau).
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare cs bigint := 1; homnay text := public.app__nh_today(); hqua text := to_char(public.app__nh_today()::date - 1, 'YYYY-MM-DD');
  nv1 bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv2 bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id offset 1 limit 1);
  x bigint; la bigint; k bigint; lk bigint; e text; j jsonb; v public.delivery_invoices; t1 text; t2 text; nhan jsonb;
begin
  begin
    -- phiếu X có hoá đơn: nv1 nhận hôm qua 20:00
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU320', 50000, 'thu320/hd_giao.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'T320A', 'Món A thử', 'Hộp', 5, 10000, 50000) returning id into la;
    nhan := jsonb_build_array(jsonb_build_object('id', la, 'qty', 5));
    perform pg_temp.vai_id(nv1);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, %L)', x, nhan, ''));
    select * into v from public.delivery_invoices where id = x;
    perform pg_temp.dat('D1 nhận lần đầu ghi người / ngày nhận, chưa có giờ sửa', e is null and v.received_by = nv1 and v.received_date = homnay and v.received_at is not null and v.sua_at is null, coalesce(e, v.sua_at));
    update public.delivery_invoices set received_date = hqua, received_at = hqua || ' 20:00:00' where id = x;
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu320/anh1.jpg', nv1);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, la from public.delivery_receipt_photos p where p.invoice_id = x;

    -- D2 hôm nay nv2 sửa số: ngày / giờ / người nhận giữ như lần đầu, giờ sửa mới
    perform pg_temp.vai_id(nv2);
    nhan := jsonb_set(nhan, '{0,qty}', '4');
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, %L)', x, nhan, hqua || ' 20:00:00'));
    select * into v from public.delivery_invoices where id = x;
    perform pg_temp.dat('D2a sửa muộn được (dấu = giờ nhận khi chưa ai sửa)', e is null and (select qty_received from public.delivery_lines where id = la) = 4, e);
    perform pg_temp.dat('D2b người / ngày / giờ nhận giữ lần đầu', v.received_by = nv1 and v.received_date = hqua and v.received_at = hqua || ' 20:00:00', v.received_by || ' ' || v.received_date || ' ' || v.received_at);
    perform pg_temp.dat('D2c ghi giờ sửa + người sửa', v.sua_at is not null and v.sua_by = nv2 and v.sua_tu = hqua || ' 20:00:00', coalesce(v.sua_at, '-') || ' ' || coalesce(v.sua_by::text, '-') || ' ' || coalesce(v.sua_tu, '-'));
    t1 := v.sua_at;

    -- D3 người mở trang trước lần sửa (dấu = giờ nhận cũ) bị báo tải lại
    perform pg_temp.vai_id(nv1);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, %L)', x, nhan, hqua || ' 20:00:00'));
    perform pg_temp.dat('D3 dấu cũ → "Có người vừa sửa", không đè', e like 'Có người vừa sửa%', e);

    -- D4 dấu mới (giờ sửa) thì sửa tiếp được; người nhận vẫn giữ
    update public.delivery_invoices set sua_at = hqua || ' 23:00:00' where id = x;   -- giờ sửa khác giờ hiện tại để thấy đổi
    t1 := hqua || ' 23:00:00';
    nhan := jsonb_set(nhan, '{0,qty}', '3');
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, %L)', x, nhan, t1));
    select * into v from public.delivery_invoices where id = x;
    perform pg_temp.dat('D4 dấu = giờ sửa → sửa được, người nhận vẫn giữ', e is null and v.sua_by = nv1 and v.sua_tu = t1 and v.sua_at <> t1 and v.received_by = nv1 and v.received_date = hqua, coalesce(e, v.sua_at));
    t2 := v.sua_at;

    -- D5 chính mình gửi lại (lần trước đã lưu mà mất mạng) với dấu trước đó → không tự chặn
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, %L)', x, nhan, t1));
    perform pg_temp.dat('D5 tự gửi lại dấu trước → không chặn', e is null, e);

    -- D6 dữ liệu trang có giờ sửa (web lấy làm dấu)
    j := public.app__nh_json((select i from public.delivery_invoices i where i.id = x), false);
    perform pg_temp.dat('D6 app__nh_json có sua_at', (j ->> 'sua_at') = (select sua_at from public.delivery_invoices where id = x) and (j ->> 'received_at') = hqua || ' 20:00:00', j ->> 'sua_at');

    -- D7 phiếu nhận không hoá đơn: sửa giữ giờ nhận, ghi giờ sửa; dấu cũ bị chặn
    insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, receive_note)
      values (cs, hqua, nv1, 'khong_hd', 'cho_hoa_don', nv1, hqua || ' 19:00:00', hqua, null) returning id into k;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_received) values (k, 1, 'Món K thử', 'Gói', 2) returning id into lk;
    perform pg_temp.vai_id(nv2);
    e := pg_temp.loi(format('select public.app_gh_receipt_save(%s, %s, %L::jsonb, null, %L)', k, cs, jsonb_build_array(jsonb_build_object('id', lk, 'name', 'Món K thử', 'unit', 'Gói', 'qty', 3)), hqua || ' 19:00:00'));
    select * into v from public.delivery_invoices where id = k;
    perform pg_temp.dat('D7a không hoá đơn: sửa được, giờ / người nhận giữ', e is null and v.received_at = hqua || ' 19:00:00' and v.received_by = nv1 and v.sua_at is not null and v.sua_by = nv2, coalesce(e, v.received_at));
    perform pg_temp.vai_id(nv1);
    e := pg_temp.loi(format('select public.app_gh_receipt_save(%s, %s, %L::jsonb, null, %L)', k, cs, jsonb_build_array(jsonb_build_object('id', lk, 'name', 'Món K thử', 'unit', 'Gói', 'qty', 4)), hqua || ' 19:00:00'));
    perform pg_temp.dat('D7b không hoá đơn: dấu cũ → báo tải lại', e like 'Có người vừa sửa%', e);

    raise exception 'HOANTAC';
  exception when others then
    if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa bài: %', sqlerrm; end if;
  end;
end $$;
