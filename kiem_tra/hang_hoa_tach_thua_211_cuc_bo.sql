-- Bài thử cho supabase/211_hang_hoa_tach_hang_thua.sql (anh Tiến chốt 29/11/2026): hàng thừa tự tách thành phiếu nhận chưa có phiếu xuất.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 209, 210, 211):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_tach_thua_211_cuc_bo.sql
do $$
declare chu public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today(); msg text; mo text := left(public.app__nh_today(), 7);
  inv bigint; l1 bigint; l2 bigint; l3 bigint; ex bigint; sp bigint; sp2 bigint; m0 bigint; r jsonb; j jsonb; js jsonb; paths jsonb; n int; kinds text;
begin
  select * into chu from public.accounts where login_name = 'chu';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXT211', 'ship_at', t || ' 08:15', 'total', 100000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'T1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 10000, 'amount', 50000),
    jsonb_build_object('code', 'T2', 'name', 'Sữa thử', 'unit', 'Hộp', 'qty', 2, 'price', 10000, 'amount', 20000),
    jsonb_build_object('code', 'T3', 'name', 'Trà thử', 'unit', 'Gói', 'qty', 3, 'price', 10000, 'amount', 30000))));
  select id into inv from public.delivery_invoices where doc_no = 'PXT211';
  select id into l1 from public.delivery_lines where invoice_id = inv and name = 'Cam thử';
  select id into l2 from public.delivery_lines where invoice_id = inv and name = 'Sữa thử';
  select id into l3 from public.delivery_lines where invoice_id = inv and name = 'Trà thử';
  ex := (public.app_gh_extra_add(inv, jsonb_build_array(jsonb_build_object('name', 'Món dư thử', 'unit', 'Hộp', 'qty', 2))) ->> 0)::bigint;
  perform public.app_gh_photo_add(inv, 'gh' || inv || '/p1.jpg', array[l1, ex]);
  perform public.app_gh_photo_add(inv, 'gh' || inv || '/p2.jpg', array[l2, l3]);
  perform public.app_gh_deliv(inv, 'gh' || inv || '/hd.jpg', null);
  perform public.app_gh_receive(inv, jsonb_build_array(jsonb_build_object('id', l1, 'qty', 6), jsonb_build_object('id', l2, 'qty', 1), jsonb_build_object('id', l3, 'qty', 3), jsonb_build_object('id', ex, 'qty', 2)), 'lệch');
  perform public.app_nh_check(l1, null, null); perform public.app_nh_check(l2, null, null); perform public.app_nh_check(l3, null, null); perform public.app_nh_check(ex, null, null);
  m0 := public.app__nh_month_total(1, mo);
  r := public.app_gh_recon_done(inv);
  select id into sp from public.delivery_invoices where split_from = inv;

  -- 1. không sinh "chờ hoá đơn bổ sung"; món thiếu vẫn "chờ giao bù"; báo số món đã tách
  if (r ->> 'hd_bs')::int = 0 and (r ->> 'bu')::int = 1 and (r ->> 'tach')::int = 2 and (r ->> 'tach_id')::bigint = sp
     and not exists (select 1 from public.delivery_followups where invoice_id = inv and kind = 'hd_bs') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 ' || r::text; end if;
  -- 2. phiếu tách: chưa có phiếu xuất, đã đối soát sẵn, đúng 2 dòng (Cam 1, Món dư 2), chép hoá đơn giao
  if (select kind || '/' || state || '/' || (recon_at is not null)::text || '/' || coalesce(deliv_path, '') from public.delivery_invoices where id = sp) = 'khong_hd/cho_hoa_don/true/gh' || inv || '/hd.jpg'
     and (select string_agg(name || '=' || trim(to_char(qty_received, 'FM990.###')) || '/' || (checked_at is not null)::text, ',' order by name) from public.delivery_lines where invoice_id = sp) = 'Cam thử=1/true,Món dư thử=2/true'
     then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 phiếu tách sai'; end if;
  -- 3. ảnh: một dòng ảnh (cùng tệp p1) gắn cả 2 món của phiếu tách
  if (select count(*) from public.delivery_receipt_photos where invoice_id = sp) = 1
     and (select path from public.delivery_receipt_photos where invoice_id = sp) = 'gh' || inv || '/p1.jpg'
     and (select count(*) from public.delivery_photo_lines pl join public.delivery_receipt_photos p on p.id = pl.photo_id where p.invoice_id = sp) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 ảnh'; end if;
  -- 4. phiếu gốc: chỉ còn 1 món lệch (Sữa thiếu), không còn "ngoài phiếu"; có liên kết hai chiều
  j := public.app__nh_json((select d from public.delivery_invoices d where d.id = inv), true);
  js := public.app__nh_json((select d from public.delivery_invoices d where d.id = sp), true);
  if (j ->> 'n_mismatch')::int = 1 and (j ->> 'n_extra')::int = 0 and (j ->> 'split_to')::bigint = sp and js ->> 'split_from_doc' = 'PXT211'
     and (select (x ->> 'split_qty')::numeric from jsonb_array_elements(j -> 'lines') x where (x ->> 'id')::bigint = l1) = 1 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 json n_mis=' || (j ->> 'n_mismatch') || ' n_extra=' || (j ->> 'n_extra'); end if;
  -- 5. tách xong tiền phải trả kho chưa đổi (phiếu tách chưa có phiếu xuất)
  if public.app__nh_month_total(1, mo) = m0 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 tiền đổi'; end if;
  -- 6. phiếu tách không nằm trong hàng chờ đối soát; không mở lại được phiếu tách
  if not exists (select 1 from jsonb_array_elements(public.app_gh_inbox(null) -> 'rows') x where (x ->> 'id')::bigint = sp) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6 phiếu tách nằm trong chờ đối soát'; end if;
  begin perform public.app_gh_recon_reopen(sp); bad := bad + 1; rep := rep || ' ✗6b mở lại phiếu tách được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%phiếu tách từ hàng thừa%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6b ' || msg; end if; end;
  -- 7. lịch sử hai phía
  if exists (select 1 from public.delivery_events where invoice_id = inv and kind = 'tach') and exists (select 1 from public.delivery_events where invoice_id = sp and kind = 'tach_tu') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 lịch sử'; end if;
  -- 8. mở lại phiếu gốc khi chưa ghép: phiếu tách bị gỡ, dấu tách xoá; xác nhận lại → đúng MỘT phiếu tách
  perform public.app_gh_recon_reopen(inv);
  if not exists (select 1 from public.delivery_invoices where split_from = inv) and not exists (select 1 from public.delivery_lines where invoice_id = inv and split_qty is not null)
     and not exists (select 1 from public.delivery_followups where invoice_id = inv) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8 mở lại còn sót'; end if;
  perform public.app_gh_recon_done(inv);
  select count(*) into n from public.delivery_invoices where split_from = inv; select id into sp from public.delivery_invoices where split_from = inv;
  if n = 1 and (select count(*) from public.delivery_lines where invoice_id = sp) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8b số phiếu tách = ' || n; end if;
  perform public.app__nh_followups(inv);   -- gọi lại lần nữa: không tách thêm
  if (select count(*) from public.delivery_lines where invoice_id = sp) = 2 and (select count(*) from public.delivery_invoices where split_from = inv) = 1 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8c tách trùng'; end if;
  -- 9. kế toán ghép phiếu xuất của kho vào phiếu tách: tiền tăng đúng tổng phiếu; phiếu kho ghi Cam 0,5 (nhận 1) → phiếu tách thừa: "chờ hoá đơn bổ sung", KHÔNG tách tiếp
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXT211B', 'ship_at', t || ' 15:00', 'total', 25000, 'merge_id', sp, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'T1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 0.5, 'price', 10000, 'amount', 5000),
    jsonb_build_object('code', 'D1', 'name', 'Món dư thử', 'unit', 'Hộp', 'qty', 2, 'price', 10000, 'amount', 20000))));
  if public.app__nh_month_total(1, mo) = m0 + 25000 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗9 tiền sau ghép ' || (public.app__nh_month_total(1, mo) - m0); end if;
  if (select string_agg(kind || ':' || name, ',') from public.delivery_followups where invoice_id = sp) = 'hd_bs:Cam thử'
     and not exists (select 1 from public.delivery_invoices where split_from = sp) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗9b phiếu tách tách tiếp / sai món chờ'; end if;
  -- 10. mở lại phiếu gốc sau khi phiếu tách đã ghép: bị chặn
  begin perform public.app_gh_recon_reopen(inv); bad := bad + 1; rep := rep || ' ✗10 mở lại được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã được kế toán ghép phiếu xuất%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗10 ' || msg; end if; end;
  -- 11. Chủ xoá phiếu tách: không trả tệp ảnh / hoá đơn giao còn phiếu gốc dùng; món thừa ở phiếu gốc hiện lại
  paths := public.app_nh_delete(sp);
  if not (paths ? ('gh' || inv || '/p1.jpg')) and not (paths ? ('gh' || inv || '/hd.jpg'))
     and not exists (select 1 from public.delivery_lines where invoice_id = inv and split_qty is not null)
     and exists (select 1 from public.delivery_receipt_photos where invoice_id = inv and path = 'gh' || inv || '/p1.jpg') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗11 xoá phiếu tách: ' || paths::text; end if;
  -- 12. Chủ xoá phiếu gốc (không còn phiếu nào dùng chung): trả đủ tệp
  paths := public.app_nh_delete(inv);
  -- tệp 261 (a4.30, anh Tiến 02/12): tệp giữ 30 ngày → không trả về để xoá ngay, nằm ở gh_anh_cho_xoa
  if paths = '[]'::jsonb and exists (select 1 from public.gh_anh_cho_xoa where path = 'gh' || inv || '/p1.jpg') and exists (select 1 from public.gh_anh_cho_xoa where path = 'gh' || inv || '/hd.jpg') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗12 xoá phiếu gốc: ' || paths::text; end if;

  -- 13. lần nhận KHÔNG có phiếu xuất ngay từ đầu, đối soát xong: không tách, không sinh món chờ
  inv := public.app_gh_receipt_save(null, 1, jsonb_build_array(jsonb_build_object('name', 'Hàng lẻ thử', 'unit', 'Hộp', 'qty', 3)), null);
  perform public.app_gh_photo_add(inv, 'gh' || inv || '/a.jpg', array(select id from public.delivery_lines where invoice_id = inv));
  perform public.app_gh_deliv(inv, 'gh' || inv || '/hd.jpg', null);
  perform public.app_nh_check((select id from public.delivery_lines where invoice_id = inv), null, null);
  perform public.app_gh_recon_done(inv);
  if not exists (select 1 from public.delivery_invoices where split_from = inv) and not exists (select 1 from public.delivery_followups where invoice_id = inv) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗13 phiếu không hoá đơn bị tách'; end if;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
