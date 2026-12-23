# Trang "Chốt ca thành công" — thiết kế (anh Tiến duyệt 23/12/2026)

## Vì sao
Mở ca đã có trang "Mở ca thành công" để nộp HRM. Chốt ca chưa có: gửi phiếu xong chỉ hiện dòng thông báo vài giây.
Anh Tiến muốn một trang **đủ cả phiếu** và nút **tải ảnh xuống** để nhân viên lưu gửi HRM, không phải chụp màn hình.

## Anh đã chốt
- Kiểu B + toàn bộ phiếu (bản vẽ duyệt 23/12: màn ① sau khi gửi, ② ảnh tải xuống).
- Nội dung từ trên xuống: ✓ · cơ sở · ca · ngày · khung giờ · giờ gửi · người gửi; nút nâu "Tải ảnh phiếu xuống";
  Kết quả tiền (TM / CK khớp hay lệch, số máy chủ tính); Tiền trong ca (TM: đầu ca, bán Fabi, thu, chi, đếm được ·
  CK: bán Fabi, thu, chi, hotline nhận · tổng doanh thu Fabi); Thu chi trong ca (từng khoản); Khách nợ (nợ mới trong ca,
  khách trả nợ cũ); Người làm ca (giờ đến – về, nghỉ + lý do); Bàn giao cho ca sau; Nhận hàng kho tổng; nút "Về trang Chốt ca".
- Ảnh tải xuống: cùng nội dung, nền trắng, không nút, một ảnh dài, cuối ảnh ghi số phiếu + giờ tải; tên tệp `LHP_Sang_23-12.png`.

## Em tự quyết (anh duyệt bản tóm tắt 23/12)
- Hiện ngay sau **Gửi phiếu** / **Gửi & hoàn thành** khi phiếu đã gửi xong (`completed`); chỉ gửi một phần thì giữ thông báo cũ.
- Phiếu đã gửi / đã hoàn thành có dòng "Xem trang Chốt ca thành công ›" để mở lại (cả ca cũ).
- Không sửa máy chủ, không tệp SQL: lấy hết từ `app_ca_get` (có `money.tm_left` / `ck_left` máy chủ tính).
- Ảnh do web tự vẽ (canvas), không thêm thư viện. Điện thoại: bảng chia sẻ (Lưu ảnh / Zalo); không có thì tải tệp.
- Người không được xem tiền (tệp 345, `an_tien`): trang ẩn mọi phần tiền như phiếu đang làm.

## Không làm
- Không đổi cách tính tiền, đối soát, quyền, dữ liệu. Không ghi gì thêm lên máy chủ.

## Cách làm (đã chọn)
- Một hàm thuần dựng "mô hình phiếu" từ dữ liệu `app_ca_get` → dùng chung cho trang (HTML) và ảnh (canvas), để hai bên luôn khớp.
- Phương án đã bỏ: thêm thư viện chụp HTML (thêm phụ thuộc, hay lỗi trên iPhone); chỉ dặn chụp màn hình (anh không muốn).
