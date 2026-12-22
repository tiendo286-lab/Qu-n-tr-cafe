-- Tệp 332 — rà soát giao hàng ĐỢT 3: sửa dữ liệu gõ sai (anh Tiến 22/12/2026 "làm đợt 3 đi", duyệt số trước – sau trong chat).
-- Chỉ sửa số / dòng gõ nhầm, KHÔNG đổi tiền phiếu (tiền dòng hoá đơn, tổng phiếu, tiền trả kho giữ nguyên).
--  (1) Phiếu 16 (LL 16/11): xoá dòng "HÀNG THỬ — Sữa đặc" (mã THU1, dòng thử sót lại, không thuộc hoá đơn, quản lý đã ghi 0 "giao nhầm").
--  (2) Phiếu 73 (ĐK 25/11): QUẤT — nhân viên ghi vào dòng ngoài phiếu "QUẤT / Kg0,5 / 1" (= 0,5 Kg), quản lý gõ 0.5 thành 5 (bộ đọc số cũ
--      trước 29/11 bỏ dấu chấm) → dòng hoá đơn QUẤT 0,5 Kg: nhân viên 0,5 · quản lý 0,5; ảnh của dòng ngoài phiếu chuyển sang dòng hoá đơn;
--      xoá dòng ngoài phiếu. Món hàng thừa QUẤT 4,5 (đã huỷ "nhân viên đếm nhầm") giữ nguyên.
--  (3) Phiếu 56 (ĐK 23/11): CAM — nhân viên gõ 3.4 thành 34 (bộ đọc số cũ) → 3,4. Số quản lý (3) giữ nguyên.
-- Mỗi chỗ ghi một dòng Lịch sử phiếu (người ghi: tài khoản Chủ, vì anh Tiến duyệt). Bỏ qua trigger khoá phiếu đã đối soát
-- (session_replication_role = replica, như tệp 115) vì đây là sửa dữ liệu có duyệt. Chạy lại nhiều lần không sao (điều kiện theo số cũ).
do $$
declare n int; chu bigint := 1;
begin
  set local session_replication_role = replica;

  -- (1) phiếu 16
  if exists (select 1 from public.delivery_lines where id = 124 and invoice_id = 16 and code = 'THU1' and qty_invoice is null) then
    delete from public.delivery_photo_lines where line_id = 124;
    delete from public.delivery_lines where id = 124;
    insert into public.delivery_events(invoice_id, account_id, kind, data)
    values (16, chu, 'xoa_mon', jsonb_build_object('name', 'HÀNG THỬ — Sữa đặc', 'sl', 12, 'unit', 'Hộp', 'note', 'Sửa dữ liệu đợt 3 (22/12): dòng thử sót lại'));
    raise notice '(1) phiếu 16: đã xoá dòng HÀNG THỬ';
  end if;

  -- (2) phiếu 73
  if exists (select 1 from public.delivery_lines where id = 472 and invoice_id = 73 and code = 'NVL095' and qty_checked = 5 and qty_received = 0)
     and exists (select 1 from public.delivery_lines where id = 498 and invoice_id = 73 and code = 'NVL095' and qty_invoice is null) then
    update public.delivery_lines set qty_received = 0.5, qty_checked = 0.5 where id = 472;
    insert into public.delivery_photo_lines(photo_id, line_id)
      select pl.photo_id, 472 from public.delivery_photo_lines pl where pl.line_id = 498 on conflict do nothing;
    delete from public.delivery_photo_lines where line_id = 498;
    delete from public.delivery_lines where id = 498;
    insert into public.delivery_events(invoice_id, account_id, kind, data)
    values (73, chu, 'ghep_ten', jsonb_build_object('tu', 'QUẤT', 'tu_unit', 'Kg0,5', 'sang', 'QUẤT', 'sl', 0.5, 'unit', 'Kg', 'note', 'Sửa dữ liệu đợt 3 (22/12)')),
           (73, chu, 'sl', jsonb_build_object('name', 'QUẤT', 'cu', 5, 'moi', 0.5, 'unit', 'Kg', 'note', 'Sửa dữ liệu đợt 3 (22/12): quản lý gõ 0.5 thành 5'));
    raise notice '(2) phiếu 73: QUẤT 0,5 Kg';
  end if;

  -- (3) phiếu 56
  update public.delivery_lines set qty_received = 3.4 where id = 316 and invoice_id = 56 and code = 'NVL091' and qty_received = 34;
  get diagnostics n = row_count;
  if n = 1 then
    insert into public.delivery_events(invoice_id, account_id, kind, data)
    values (56, chu, 'sl', jsonb_build_object('name', 'CAM', 'cu', 34, 'moi', 3.4, 'unit', 'Kg', 'note', 'Sửa dữ liệu đợt 3 (22/12): nhân viên gõ 3.4 thành 34'));
    raise notice '(3) phiếu 56: CAM 3,4 Kg';
  end if;

  set local session_replication_role = origin;
end $$;

insert into public.app_migrations(file) values ('332_sua_du_lieu_giao_hang_dot3.sql') on conflict (file) do nothing;
