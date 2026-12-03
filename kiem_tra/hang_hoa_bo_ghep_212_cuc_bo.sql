-- Bài thử cho supabase/212_hang_hoa_bo_ghep_xoa.sql (anh Tiến chốt 29/11/2026): kế toán bỏ ghép, quản lý xoá phiếu nhận nhầm.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 209–212):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_bo_ghep_212_cuc_bo.sql
-- tệp 271 bỏ cách nhân viên tự gõ món nhận hàng không hoá đơn (máy chủ chặn tạo mới) → bài thử dựng sẵn lần nhận kiểu cũ (như dữ liệu cũ còn trên máy chủ) rồi lưu món bằng hàm thật
create or replace function pg_temp.khd_cu(p_branch bigint, p_lines jsonb, p_note text) returns bigint language plpgsql as $kc$
declare a public.accounts := public.app_account(); r bigint;
begin
  if not coalesce(public.app__gh_branch_ok(p_branch, public.app__nh_today()), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, receive_note)
  values (p_branch, public.app__nh_today(), a.id, 'khong_hd', 'cho_hoa_don', a.id, public.vn_now_text(), public.app__nh_today(), nullif(trim(coalesce(p_note, '')), '')) returning id into r;
  return public.app_gh_receipt_save(r, p_branch, p_lines, p_note);
end $kc$;
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 265 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
do $$
declare chu public.accounts; nv public.accounts; kt public.accounts; ql public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today(); mo text := left(public.app__nh_today(), 7); msg text;
  r1 bigint; r2 bigint; m0 bigint; paths jsonb; fu bigint; st text; n int;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into nv from public.accounts where login_name = 'nv6';
  select * into kt from public.accounts where login_name = 'kt';
  select * into ql from public.accounts where login_name = 'ql1';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  -- phiếu nhận chưa có phiếu xuất: Đá 3 Bao, Ly 2 Cây (có ảnh, hoá đơn giao), đã soát từng món
  r1 := pg_temp.khd_cu(1, jsonb_build_array(jsonb_build_object('name', 'Đá thử', 'unit', 'Bao', 'qty', 3), jsonb_build_object('name', 'Ly thử', 'unit', 'Cây', 'qty', 2)), null);
  perform public.app_gh_photo_add(r1, 'gh' || r1 || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_deliv(r1, 'gh' || r1 || '/hd.jpg', null);
  m0 := public.app__nh_month_total(1, mo);
  -- kế toán ghép NHẦM: phiếu kho có Đá 3 + một món nhân viên không nhận (Trà 5)
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXNHAM212', 'ship_at', t || ' 09:00', 'total', 80000, 'merge_id', r1, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'N1', 'name', 'Đá thử', 'unit', 'Bao', 'qty', 3, 'price', 10000, 'amount', 30000),
    jsonb_build_object('code', 'N2', 'name', 'Trà thử', 'unit', 'Gói', 'qty', 5, 'price', 10000, 'amount', 50000))));
  insert into public.delivery_invoice_files(invoice_id, path, name, created_by) values (r1, 'hd' || r1 || '/px.xlsx', 'px.xlsx', chu.id);

  -- 1. thiếu lý do bị chặn
  begin perform public.app_gh_unmatch(r1, '  '); bad := bad + 1; rep := rep || ' ✗1 không lý do vẫn bỏ ghép';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%lý do%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 ' || msg; end if; end;
  -- 2. quản lý / nhân viên không bỏ ghép được
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_unmatch(r1, 'thử'); bad := bad + 1; rep := rep || ' ✗2 quản lý bỏ ghép được'; exception when others then ok := ok + 1; end;
  -- 3. kế toán bỏ ghép: phiếu về "chưa có phiếu xuất", giữ 2 món nhân viên nhận (số + ảnh), gỡ món chỉ có trên phiếu kho, trả tệp phiếu xuất, tiền trở lại
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  if public.app__nh_month_total(1, mo) = m0 + 80000 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3a tiền sau ghép'; end if;
  paths := public.app_gh_unmatch(r1, 'ghép nhầm phiếu của ĐK');
  select kind || '/' || state || '/' || coalesce(doc_no, '∅') || '/' || coalesce(total::text, '∅') || '/' || coalesce(matched_at, '∅') into st from public.delivery_invoices where id = r1;
  if st = 'khong_hd/cho_hoa_don/∅/∅/∅' and paths ? ('hd' || r1 || '/px.xlsx')
     and (select string_agg(name || '=' || trim(to_char(qty_received, 'FM990.###')) || '/' || coalesce(qty_invoice::text, '∅'), ',' order by name collate "C") from public.delivery_lines where invoice_id = r1) = 'Ly thử=2/∅,Đá thử=3/∅'   -- collate "C": máy chủ thật xếp chữ Đ khác máy cục bộ
     and (select count(*) from public.delivery_photo_lines pl join public.delivery_receipt_photos p on p.id = pl.photo_id where p.invoice_id = r1) = 2
     and not exists (select 1 from public.delivery_followups where invoice_id = r1)
     and public.app__nh_month_total(1, mo) = m0 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 sau bỏ ghép: ' || st || ' ' || paths::text; end if;
  -- 4. lịch sử có dòng bỏ ghép kèm lý do
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  if exists (select 1 from jsonb_array_elements(public.app_gh_history(r1)) x where x ->> 'kind' = 'bo_ghep' and x -> 'data' ->> 'doc_no' = 'PXNHAM212' and x -> 'data' ->> 'reason' = 'ghép nhầm phiếu của ĐK') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 lịch sử'; end if;
  -- 5. bỏ ghép lần hai (phiếu chưa ghép) bị chặn; ghép lại đúng phiếu được
  begin perform public.app_gh_unmatch(r1, 'thử'); bad := bad + 1; rep := rep || ' ✗5 bỏ ghép phiếu chưa ghép';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%không có gì để bỏ ghép%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 ' || msg; end if; end;
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXDUNG212', 'ship_at', t || ' 09:30', 'total', 40000, 'merge_id', r1, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'N1', 'name', 'Đá thử', 'unit', 'Bao', 'qty', 4, 'price', 10000, 'amount', 40000))));
  if (select doc_no from public.delivery_invoices where id = r1) = 'PXDUNG212' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5b ghép lại'; end if;
  -- 6. đối soát xong (Đá thiếu 1 → chờ giao bù; Ly ngoài phiếu → tách), kế toán huỷ món chờ → bỏ ghép bị chặn; hoàn tác → bỏ ghép được, phiếu tách + món chờ gỡ theo
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = r1;
  perform public.app_gh_recon_done(r1);
  select id into fu from public.delivery_followups where invoice_id = r1 and kind = 'bu';
  perform public.app_gh_fu_cancel(fu, 'thử');
  begin perform public.app_gh_unmatch(r1, 'thử'); bad := bad + 1; rep := rep || ' ✗6 bỏ ghép khi đã xử lý món lệch';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Hoàn tác trước%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6 ' || msg; end if; end;
  perform public.app_gh_fu_undo(fu);
  select count(*) into n from public.delivery_invoices where split_from = r1;
  perform public.app_gh_unmatch(r1, 'ghép nhầm lần hai');
  if n = 1 and not exists (select 1 from public.delivery_invoices where split_from = r1) and not exists (select 1 from public.delivery_followups where invoice_id = r1)
     and not exists (select 1 from public.delivery_lines where invoice_id = r1 and (split_qty is not null or qty_invoice is not null))
     and (select recon_at is not null from public.delivery_invoices where id = r1) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6b bỏ ghép sau đối soát (n tách trước = ' || n || ')'; end if;

  -- ===== quản lý xoá phiếu nhận nhầm
  r2 := pg_temp.khd_cu(1, jsonb_build_array(jsonb_build_object('name', 'Nhầm thử', 'unit', 'Hộp', 'qty', 1)), null);
  perform public.app_gh_photo_add(r2, 'gh' || r2 || '/n.jpg', array(select id from public.delivery_lines where invoice_id = r2));
  -- 7. nhân viên / kế toán không xoá được
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_receipt_delete(r2, 'thử'); bad := bad + 1; rep := rep || ' ✗7 nhân viên xoá được'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_receipt_delete(r2, 'thử'); bad := bad + 1; rep := rep || ' ✗7b kế toán xoá được'; exception when others then ok := ok + 1; end;
  -- 8. quản lý: thiếu lý do bị chặn; có lý do thì xoá, trả đường dẫn ảnh, nhật ký hệ thống ghi đủ
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_receipt_delete(r2, ''); bad := bad + 1; rep := rep || ' ✗8 không lý do vẫn xoá';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%lý do%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8 ' || msg; end if; end;
  paths := public.app_gh_receipt_delete(r2, 'nhân viên bấm nhầm');
  -- tệp 265 (a4.30, anh Tiến 02/12): tệp ảnh giữ 30 ngày → máy chủ không trả tệp để xoá ngay, ghi vào gh_anh_cho_xoa
  if paths = '[]'::jsonb and exists (select 1 from public.gh_anh_cho_xoa where path = 'gh' || r2 || '/n.jpg') and not exists (select 1 from public.delivery_invoices where id = r2)
     and exists (select 1 from public.audit_log where action = 'hang_hoa_xoa_phieu_nhan' and detail like '%nhân viên bấm nhầm%' and detail like '%Nhầm thử 1 Hộp%') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8b xoá: ' || paths::text; end if;
  -- 9. quản lý không xoá được phiếu có phiếu xuất / phiếu đã ghép / phiếu tách
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXCO212', 'ship_at', t || ' 10:00', 'total', 10000, 'lines', jsonb_build_array(jsonb_build_object('code', 'C1', 'name', 'Có phiếu', 'unit', 'Hộp', 'qty', 1, 'price', 10000, 'amount', 10000))));
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_receipt_delete((select id from public.delivery_invoices where doc_no = 'PXCO212'), 'thử'); bad := bad + 1; rep := rep || ' ✗9 xoá được phiếu có phiếu xuất';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%CHƯA có phiếu xuất%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗9 ' || msg; end if; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
