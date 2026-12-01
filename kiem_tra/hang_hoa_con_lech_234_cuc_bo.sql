-- Bài thử cho supabase/234_hang_hoa_con_lech.sql (anh Tiến 30/11/2026: "sửa nốt"): lần nhận còn hàng lệch hiện hết, không theo khoảng ngày.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 234):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_con_lech_234_cuc_bo.sql
do $$
declare chu public.accounts; nv public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today(); old text := to_char(public.app__nh_today()::date - 70, 'YYYY-MM-DD');
  r1 bigint; r2 bigint; r3 bigint; kid bigint; j jsonb; b text := 'x';
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into nv from public.accounts where login_name = 'nv1';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- A: thiếu 2 (chờ giao bù) · B: thừa 1 (phiếu con chờ hoá đơn) · C: đủ. Cả ba của 70 ngày trước.
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', x.d, 'ship_at', t || ' 08:00', 'total', 150000, 'lines', jsonb_build_array(
    jsonb_build_object('code', x.d, 'name', 'Món ' || x.d, 'unit', 'Kg', 'qty', 5, 'price', 30000, 'amount', 150000)))) from (values ('PX234A'), ('PX234B'), ('PX234C')) x(d);
  select id into r1 from public.delivery_invoices where doc_no = 'PX234A'; select id into r2 from public.delivery_invoices where doc_no = 'PX234B'; select id into r3 from public.delivery_invoices where doc_no = 'PX234C';
  perform public.app_gh_photo_add(x.r, 'gh' || x.r || '/a.jpg', array(select id from public.delivery_lines where invoice_id = x.r)) from (values (r1), (r2), (r3)) x(r);
  perform public.app_gh_deliv(x.r, 'gh' || x.r || '/hd.jpg', null) from (values (r1), (r2), (r3)) x(r);
  perform public.app_gh_receive(x.r, (select jsonb_agg(jsonb_build_object('id', id, 'qty', x.q)) from public.delivery_lines where invoice_id = x.r), 'x') from (values (r1, 3), (r2, 6), (r3, 5)) x(r, q);
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id in (r1, r2, r3);
  -- 1. chưa đối soát → chưa có
  j := public.app_gh_lech_open(null);
  if not exists (select 1 from jsonb_array_elements(j) y where (y ->> 'id')::bigint in (r1, r2, r3)) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1'; end if;
  perform public.app_gh_recon_done(r1); perform public.app_gh_recon_done(r2); perform public.app_gh_recon_done(r3);
  select id into kid from public.delivery_invoices where split_from = r2;
  perform set_config('app.gh_trong', '1', true);   -- tệp 243 khoá ngày của phiếu đã đối soát: bài thử tự dời ngày
  update public.delivery_invoices set work_date = old, received_date = old, received_at = old || ' 09:00:00', recon_at = old || ' 10:00:00', kt_at = case when id <> kid then old || ' 11:00:00' end where id in (r1, r2, r3, kid);
  perform set_config('app.gh_trong', '', true);
  -- 2. thiếu 70 ngày trước vẫn có; thừa: có cả phiếu gốc và phiếu con; phiếu đủ không có
  j := public.app_gh_lech_open(null);
  if exists (select 1 from jsonb_array_elements(j) y where (y ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 thiếu'; end if;
  if kid is not null and (select count(*) from jsonb_array_elements(j) y where (y ->> 'id')::bigint in (r2, kid)) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 thừa'; end if;
  if not exists (select 1 from jsonb_array_elements(j) y where (y ->> 'id')::bigint = r3) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 đủ'; end if;
  -- 5. đúng khuôn của danh sách (có món, có phiếu con), mỗi lần một dòng
  if exists (select 1 from jsonb_array_elements(j) y where (y ->> 'id')::bigint = r2 and (y ->> 'split_to')::bigint = kid and jsonb_array_length(y -> 'lines') = 1)
     and (select count(*) = count(distinct y ->> 'id') from jsonb_array_elements(j) y) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 khuôn'; end if;
  -- 6. lọc cơ sở
  if exists (select 1 from jsonb_array_elements(public.app_gh_lech_open(1)) y where (y ->> 'id')::bigint = r1)
     and not exists (select 1 from jsonb_array_elements(public.app_gh_lech_open(2)) y where (y ->> 'branch_id')::bigint <> 2) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6 cơ sở'; end if;
  -- 7. ghép hoá đơn cho phiếu con, đóng món nợ → hết lệch thì ra khỏi danh sách
  update public.delivery_invoices set doc_no = 'PX234K', state = 'da_nhan' where id = kid; update public.delivery_followups set status = 'xong' where invoice_id in (r1, kid);
  if not exists (select 1 from jsonb_array_elements(public.app_gh_lech_open(null)) y where (y ->> 'id')::bigint in (r1, r2, kid)) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 hết lệch'; end if;
  -- 8. nhân viên, không đăng nhập → bị chặn
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_lech_open(1); bad := bad + 1; rep := rep || ' ✗8 nhân viên xem được'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', '{}', true);
  begin perform public.app_gh_lech_open(null); bad := bad + 1; rep := rep || ' ✗8b không đăng nhập'; exception when others then ok := ok + 1; end;
  -- 9. quyền chạy hàm
  if has_function_privilege('authenticated', 'public.app_gh_lech_open(bigint)', 'execute') and not has_function_privilege('anon', 'public.app_gh_lech_open(bigint)', 'execute') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗9 quyền hàm'; end if;
  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
