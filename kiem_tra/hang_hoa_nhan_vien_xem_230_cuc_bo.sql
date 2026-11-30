-- Bài thử cho supabase/230_hang_hoa_nhan_vien_xem.sql (anh Tiến chốt 30/11/2026): nhân viên xem lại hàng đã đối soát 7 ngày, không thấy giá.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 230):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_nhan_vien_xem_230_cuc_bo.sql
do $$
declare chu public.accounts; nv public.accounts; ql2 public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today();
  r1 bigint; r2 bigint; kid bigint; msg text; j jsonb; x jsonb; n int;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into nv from public.accounts where login_name = 'nv1';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- PX230A (cơ sở 1): Cam hoá đơn 5, NV đếm 5, quản lý sửa 3 → thiếu 2; Trà hoá đơn 2, nhận 3 → thừa 1 (tách phiếu con). PX230B: chưa đối soát.
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PX230A', 'ship_at', t || ' 08:00', 'total', 510000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'V1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 30000, 'amount', 150000),
    jsonb_build_object('code', 'V2', 'name', 'Trà thử', 'unit', 'Kg', 'qty', 2, 'price', 180000, 'amount', 360000))));
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PX230B', 'ship_at', t || ' 09:00', 'total', 90000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'V3', 'name', 'Đường thử', 'unit', 'Kg', 'qty', 3, 'price', 30000, 'amount', 90000))));
  select id into r1 from public.delivery_invoices where doc_no = 'PX230A';
  select id into r2 from public.delivery_invoices where doc_no = 'PX230B';
  perform public.app_gh_photo_add(r1, 'gh' || r1 || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_deliv(r1, 'gh' || r1 || '/hd.jpg', null);
  perform public.app_gh_receive(r1, (select jsonb_agg(jsonb_build_object('id', id, 'qty', case when name = 'Cam thử' then 5 else 3 end)) from public.delivery_lines where invoice_id = r1), 'x');
  perform public.app_nh_check(l.id, case when l.name = 'Cam thử' then 3 end, case when l.name = 'Cam thử' then 'đếm lại theo ảnh' end) from public.delivery_lines l where l.invoice_id = r1;
  -- 1. chưa đối soát → chưa có trong danh sách
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  if not exists (select 1 from jsonb_array_elements(public.app_gh_staff_done(1)) y where (y ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_gh_recon_done(r1);
  select id into kid from public.delivery_invoices where split_from = r1;
  -- 2. đối soát xong: nhân viên thấy PX230A, không thấy PX230B (chưa nhận), phiếu con không thành dòng riêng
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_gh_staff_done(1);
  select y into x from jsonb_array_elements(j) y where (y ->> 'id')::bigint = r1;
  if x is not null and kid is not null and not exists (select 1 from jsonb_array_elements(j) y where (y ->> 'id')::bigint in (r2, kid)) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 danh sách'; end if;
  -- 3. đủ số từng món: hoá đơn, nhân viên nhận, quản lý chốt
  if exists (select 1 from jsonb_array_elements(x -> 'lines') l where l ->> 'name' = 'Cam thử' and (l ->> 'qty_invoice')::numeric = 5 and (l ->> 'qty_received')::numeric = 5 and (l ->> 'qty')::numeric = 3)
     and exists (select 1 from jsonb_array_elements(x -> 'lines') l where l ->> 'name' = 'Trà thử' and (l ->> 'qty_received')::numeric = 3 and (l ->> 'qty')::numeric = 3)
     and (x ->> 'n_lines')::int = 2 and x ->> 'recon_at' is not null and x ->> 'doc_no' = 'PX230A' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 ' || coalesce(x::text, 'null'); end if;
  -- 4. không có giá, tiền, tệp, đường dẫn ảnh — kể cả khi Chủ gọi
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  if public.app_gh_staff_done(1)::text !~ '"(price|amount|total|files|photos|path|deliv_path|bu_path)"' and public.app_gh_staff_done(1)::text not like '%180000%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 lộ giá / tệp'; end if;
  -- 5. nhân viên cơ sở 1 hỏi cơ sở 2 → bị chặn; không chọn cơ sở → bị chặn
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_staff_done(2); bad := bad + 1; rep := rep || ' ✗5 xem được cơ sở khác';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%cơ sở%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 ' || msg; end if; end;
  begin perform public.app_gh_staff_done(null); bad := bad + 1; rep := rep || ' ✗5b cơ sở trống';
  exception when others then ok := ok + 1; end;
  -- 6. không đăng nhập → bị chặn
  perform set_config('request.jwt.claims', '{}', true);
  begin perform public.app_gh_staff_done(1); bad := bad + 1; rep := rep || ' ✗6 không đăng nhập vẫn xem';
  exception when others then ok := ok + 1; end;
  -- 7. đối soát 6 ngày trước còn thấy, 7 ngày trước hết thấy (7 ngày tính cả hôm nay)
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  update public.delivery_invoices set recon_at = to_char(t::date - 6, 'YYYY-MM-DD') || ' 10:00:00' where id = r1;
  if exists (select 1 from jsonb_array_elements(public.app_gh_staff_done(1)) y where (y ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 ngày thứ 7'; end if;
  update public.delivery_invoices set recon_at = to_char(t::date - 7, 'YYYY-MM-DD') || ' 10:00:00' where id = r1;
  if not exists (select 1 from jsonb_array_elements(public.app_gh_staff_done(1)) y where (y ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7b ngày thứ 8 vẫn thấy'; end if;
  -- 8. quyền chạy hàm: authenticated có, anon không
  if has_function_privilege('authenticated', 'public.app_gh_staff_done(bigint)', 'execute') and not has_function_privilege('anon', 'public.app_gh_staff_done(bigint)', 'execute') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8 quyền hàm'; end if;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
