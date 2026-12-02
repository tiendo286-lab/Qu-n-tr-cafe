-- Bài thử cho supabase/223_hang_hoa_ke_toan_doi_soat.sql (anh Tiến duyệt mẫu 30/11/2026): bước Kế toán đối soát.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 223):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_ke_toan_doi_soat_223_cuc_bo.sql
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 261 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
do $$
declare chu public.accounts; kt public.accounts; ql public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today();
  r1 bigint; r2 bigint; kid bigint; msg text; j jsonb; n int;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into kt from public.accounts where login_name = 'kt';
  select * into ql from public.accounts where login_name = 'ql1';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  -- phiếu có hoá đơn: Cam 5, Sữa 4 — nhận đủ, quản lý soát xong
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXKT223', 'ship_at', t || ' 08:00', 'total', 250000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'K1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 30000, 'amount', 150000),
    jsonb_build_object('code', 'K2', 'name', 'Sữa thử', 'unit', 'Hộp', 'qty', 4, 'price', 25000, 'amount', 100000))));
  select id into r1 from public.delivery_invoices where doc_no = 'PXKT223';
  perform public.app_gh_photo_add(r1, 'gh' || r1 || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_deliv(r1, 'gh' || r1 || '/hd.jpg', null);
  perform public.app_gh_receive(r1, (select jsonb_agg(jsonb_build_object('id', id, 'qty', qty_invoice)) from public.delivery_lines where invoice_id = r1), null);
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = r1;
  perform public.app_gh_recon_done(r1);

  -- 1. sau quản lý xong: chưa có kt_at, dữ liệu phiếu có trường kt_at, nằm trong danh sách chờ kế toán
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  select public.app__nh_json(i, true) into j from public.delivery_invoices i where id = r1;
  if j ? 'kt_at' and j ->> 'kt_at' is null and (j -> 'lines' -> 0) ? 'kt_checked_at'
     and exists (select 1 from jsonb_array_elements(public.app_gh_kt_todo(null)) x where (x ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 dữ liệu / danh sách chờ'; end if;
  -- 2. quản lý không bấm được bước kế toán
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_kt_check((select min(id) from public.delivery_lines where invoice_id = r1)); bad := bad + 1; rep := rep || ' ✗2 quản lý bấm khớp được';
  exception when others then ok := ok + 1; end;
  begin perform public.app_gh_kt_done(r1); bad := bad + 1; rep := rep || ' ✗2b quản lý bấm xong được'; exception when others then ok := ok + 1; end;
  -- 3. kế toán bấm xong khi chưa khớp đủ → chặn, báo số món
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_kt_done(r1); bad := bad + 1; rep := rep || ' ✗3 chưa khớp vẫn xong';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Còn 2 món chưa xem ảnh%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 ' || msg; end if; end;
  -- 4. khớp 1 món, bỏ khớp, khớp lại cả 2 → xong; lịch sử có kt_soat / kt_bo_soat / kt_xong
  perform public.app_gh_kt_check((select min(id) from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_kt_uncheck((select min(id) from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_kt_check(l.id) from public.delivery_lines l where l.invoice_id = r1;
  perform public.app_gh_kt_done(r1);
  if (select kt_at is not null and kt_by = kt.id from public.delivery_invoices where id = r1)
     and (select count(*) from public.delivery_events where invoice_id = r1 and kind in ('kt_soat', 'kt_bo_soat', 'kt_xong')) = 5
     and not exists (select 1 from jsonb_array_elements(public.app_gh_kt_todo(null)) x where (x ->> 'id')::bigint = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 xong / lịch sử'; end if;
  -- 5. đã xong: quản lý mở lại đối soát bị chặn; chủ xoá phiếu bị chặn; kế toán bỏ khớp bị chặn
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_recon_reopen(r1); bad := bad + 1; rep := rep || ' ✗5 quản lý mở lại được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Kế toán đã đối soát xong%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 ' || msg; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_nh_delete(r1); bad := bad + 1; rep := rep || ' ✗5b xoá được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Kế toán đã đối soát xong%' or msg like '%đã nhận%' or msg like '%không xoá%' or msg like '%không xóa%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5b ' || msg; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_kt_uncheck((select min(id) from public.delivery_lines where invoice_id = r1)); bad := bad + 1; rep := rep || ' ✗5c bỏ khớp sau khi xong';
  exception when others then ok := ok + 1; end;
  -- 6. kế toán mở lại → quản lý mở lại đối soát được
  perform public.app_gh_kt_reopen(r1);
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_recon_reopen(r1); ok := ok + 1;
  exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗6 ' || msg; end;
  if (select kt_at is null and recon_at is null from public.delivery_invoices where id = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6b trạng thái'; end if;

  -- 7. phiếu thừa → phiếu con tách (tệp 211): kế toán không cần / không được đối soát phiếu con
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXKT223B', 'ship_at', t || ' 09:00', 'total', 60000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'K3', 'name', 'Trà thử', 'unit', 'Kg', 'qty', 2, 'price', 30000, 'amount', 60000))));
  select id into r2 from public.delivery_invoices where doc_no = 'PXKT223B';
  perform public.app_gh_photo_add(r2, 'gh' || r2 || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r2));
  perform public.app_gh_deliv(r2, 'gh' || r2 || '/hd.jpg', null);
  perform public.app_gh_receive(r2, (select jsonb_agg(jsonb_build_object('id', id, 'qty', 3)) from public.delivery_lines where invoice_id = r2), 'thừa');
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = r2;
  perform public.app_gh_recon_done(r2);
  select id into kid from public.delivery_invoices where split_from = r2;
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  if kid is not null and not exists (select 1 from jsonb_array_elements(public.app_gh_kt_todo(null)) x where (x ->> 'id')::bigint = kid)
     and exists (select 1 from jsonb_array_elements(public.app_gh_kt_todo(null)) x where (x ->> 'id')::bigint = r2) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 danh sách chờ có phiếu con'; end if;
  begin perform public.app_gh_kt_done(kid); bad := bad + 1; rep := rep || ' ✗7b đối soát phiếu con';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Phiếu hàng thừa không cần%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7b ' || msg; end if; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
