-- Bài thử cho supabase/209_hang_hoa_lich_su.sql (anh Tiến chốt 29/11/2026): mỗi thao tác trên phiếu giao để lại đúng dòng lịch sử.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ:
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_lich_su_209_cuc_bo.sql
-- tệp 255: xác nhận xong phải đủ ảnh — dựng ảnh cho món chưa có
create or replace function pg_temp.du_anh(i bigint) returns void language plpgsql as $$
declare p bigint; begin
  if not exists (select 1 from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id)) then return; end if;
  insert into public.delivery_receipt_photos(invoice_id, path) values (i, 'gh' || i || '/dung255.jpg') returning id into p;
  insert into public.delivery_photo_lines(photo_id, line_id) select p, l.id from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id);
  delete from public.delivery_events where id = (select max(id) from public.delivery_events where invoice_id = i and kind = 'them_anh'); end $$;   -- ảnh dựng không tính vào lịch sử
do $$
declare chu public.accounts; nv public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today();
  inv bigint; l1 bigint; l2 bigint; fu bigint; h jsonb; kinds text; msg text; e jsonb;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into nv from public.accounts where login_name = 'nv6';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXLS209', 'ship_at', t || ' 08:15', 'total', 70000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'A1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 10000, 'amount', 50000),
    jsonb_build_object('code', 'A2', 'name', 'Sữa thử', 'unit', 'Hộp', 'qty', 2, 'price', 10000, 'amount', 20000))));
  select id into inv from public.delivery_invoices where doc_no = 'PXLS209';
  select id into l1 from public.delivery_lines where invoice_id = inv and name = 'Cam thử';
  select id into l2 from public.delivery_lines where invoice_id = inv and name = 'Sữa thử';

  perform public.app_gh_deliv(inv, null, 'tài xế quên');
  perform public.app_gh_receive(inv, jsonb_build_array(jsonb_build_object('id', l1, 'qty', 4), jsonb_build_object('id', l2, 'qty', 2)), 'Cam thử: phiếu 5, nhận 4 — rách');
  perform public.app_gh_receive(inv, jsonb_build_array(jsonb_build_object('id', l1, 'qty', 3), jsonb_build_object('id', l2, 'qty', 2)), 'Cam thử: phiếu 5, nhận 3 — rách');
  perform public.app_nh_check(l1, 4, 'đếm lại thấy 4');
  perform public.app_nh_uncheck(l1);
  perform public.app_nh_check(l1, null, null);
  perform public.app_nh_check(l2, null, null);
  perform public.app_gh_bu_file(inv, 'hd' || inv || '/a.pdf', 'a.pdf');
  perform pg_temp.du_anh(inv); perform public.app_gh_recon_done(inv);
  select id into fu from public.delivery_followups where invoice_id = inv and kind = 'bu';
  perform public.app_gh_fu_cancel(fu, 'kho báo hết hàng');
  perform public.app_gh_fu_undo(fu);
  perform public.app_gh_recon_reopen(inv);

  h := public.app_gh_history(inv);
  select string_agg(x ->> 'kind', ',' order by o) into kinds from jsonb_array_elements(h) with ordinality as y(x, o);
  -- 1. đủ các loại, đúng thứ tự
  if kinds = 'tao,hd_giao,nhan_lech,nhan,sl,gui_lai,soat,bo_soat,soat,soat,hd_bu,ds_xong,fu_tao,fu_huy,fu_hoan_tac,ds_mo_lai' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 thứ tự: ' || kinds; end if;
  -- 2. sửa số có số cũ → mới
  select x into e from jsonb_array_elements(h) x where x ->> 'kind' = 'sl';
  if (e -> 'data' ->> 'cu')::numeric = 4 and (e -> 'data' ->> 'moi')::numeric = 3 and e -> 'data' ->> 'name' = 'Cam thử' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 sl: ' || e::text; end if;
  -- 3. quản lý sửa số: có số nhân viên, số quản lý, ghi chú
  select x into e from jsonb_array_elements(h) x where x ->> 'kind' = 'soat' limit 1;
  if (e -> 'data' ->> 'nv')::numeric = 3 and (e -> 'data' ->> 'ql')::numeric = 4 and e -> 'data' ->> 'note' = 'đếm lại thấy 4' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 soat: ' || e::text; end if;
  -- 4. có tên người làm + giờ
  if not exists (select 1 from jsonb_array_elements(h) x where coalesce(x ->> 'by', '') = '' or coalesce(x ->> 'at', '') = '') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 thiếu người / giờ'; end if;
  -- 5. huỷ món chờ ghi lý do
  select x into e from jsonb_array_elements(h) x where x ->> 'kind' = 'fu_huy';
  if e -> 'data' ->> 'note' = 'kho báo hết hàng' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 fu_huy: ' || e::text; end if;

  -- 6. nhân viên không đọc được lịch sử
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_history(inv); bad := bad + 1; rep := rep || ' ✗6 nhân viên đọc được lịch sử';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%không có quyền%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6 ' || msg; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  -- 7. lý do từ app.gh_reason được gắn vào dòng
  perform set_config('app.gh_reason', 'lý do thử', true);
  perform public.app__gh_ev(inv, 'thu', '{}');
  perform set_config('app.gh_reason', '', true);
  if (select data ->> 'reason' from public.delivery_events where invoice_id = inv and kind = 'thu') = 'lý do thử' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 reason'; end if;

  -- 8. Chủ xoá phiếu (có món, món chờ, lịch sử): không lỗi, lịch sử mất theo
  begin
    perform public.app_nh_delete(inv);
    if not exists (select 1 from public.delivery_events where invoice_id = inv) and not exists (select 1 from public.delivery_invoices where id = inv) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8 còn sót'; end if;
  exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗8 xoá phiếu lỗi: ' || msg; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
