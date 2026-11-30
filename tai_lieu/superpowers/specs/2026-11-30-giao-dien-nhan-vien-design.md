# Giao diện nhân viên cùng kiểu quản lý

Anh Tiến 30/11/2026: "chỉnh lại cho giống quản lý cho dễ nhìn"; chọn cách B: "chọn B, làm mẫu cho anh xem". ĐÃ DUYỆT 30/11 ("duyệt mẫu, làm thật đi"; thanh dưới: "chọn 1, làm thật đi" = gọn 4 nút, ẩn ở phiếu chốt ca).

## Vì sao
Màn nhân viên khó nhìn so với màn quản lý: đầu trang cao, 8 mục nằm cuối trang, máy tính bị bó cột hẹp.

## Làm gì
1. Đầu trang như quản lý: tên web, chuông, ☰ MENU trên một hàng, dưới là mã – tên – vai. Bỏ lời chào.
2. Menu ba nhóm: Ca làm (Việc hôm nay, Lịch làm, Order ca, Chốt ca, Nhận hàng) · Của tôi (Công của tôi, Khoản âm, Điểm đánh giá, Phiếu đào tạo) · Quán (Nội quy, Quy trình, Hỗ trợ). Dưới cùng: Đổi mật khẩu, Đăng xuất. Mục nào cần quyền thì theo đúng quyền đang có.
3. Nút MENU có số đỏ = khoản âm chưa xem + hàng chờ nhận / giao bù + tin Hỗ trợ mới.
4. Điện thoại (≤ 900px) thanh dưới còn 4 nút ngang nhau: Hôm nay · Lịch · Order · Chốt ca (bỏ nút + tròn nhô lên; Nội quy, Hỗ trợ vào MENU); ẩn thanh dưới ở phiếu chốt ca (`/ca/phieu`). Máy tính: cột menu bên trái, trang trải rộng, không có thanh dưới.
5. Dải 7 ngày chỉ ở trang Lịch. Bỏ 8 dòng chữ cuối trang.
6. Trang Lịch, Order, Chốt ca, Thông báo, Hỗ trợ, Phiếu đào tạo, Đổi mật khẩu có tiêu đề như quản lý.
7. Sửa hai chỗ đang bị thanh dưới che (bản hiện nay cũng hỏng): hàng nút Quay lại / Lưu & tiếp tục của phiếu chốt ca, và nút Tiếp tục đọc ở Nội quy.
8. Nhân viên có thêm quyền Kế toán: nút sang màn Kế toán nằm trong menu thay vì đầu mỗi trang.

## Không làm
- Không đổi `isManager()`: phiếu chốt ca dựa vào nó để chọn kiểu đi từng bước. Chỉ đổi khung hiển thị.
- Không đổi quyền, tiền, đối soát, dữ liệu. Không tệp SQL. Không dùng HUBS của quản lý cho nhân viên (có mục không cần quyền, sẽ lộ mục quản lý).
- Không đổi màn Chủ / Quản lý / Kế toán, màn đăng nhập.

## Cách làm đã cân nhắc
- A: giống hệt quản lý, bỏ thanh dưới. Thoáng nhất, nhưng Chốt ca / Order / Lịch thành 2 lần chạm.
- **B (anh chọn)**: khung quản lý + giữ thanh dưới trên điện thoại.

## Người làm tự lo
- Giữ lớp `mobile` ở khung ngoài (CSS của phiếu ca, hỗ trợ và nhiều bài thử dựa vào).
- Lần đầu đăng nhập phải đổi mật khẩu: ẩn menu và thanh dưới, vẫn có Đăng xuất.
- "Xem như người khác" (khung điện thoại 390px) phải chạy đúng.

## Kiểm tra
Bài thử mới (role nv, nv có Kế toán; máy tính + 390px) + các bài nv cũ có dùng thanh dưới / `m-foot` / dải ngày; `flow_ql_tu_ds` (ql, chu) vì sửa gần `phieu_ca` / khung. Không tràn ngang.
