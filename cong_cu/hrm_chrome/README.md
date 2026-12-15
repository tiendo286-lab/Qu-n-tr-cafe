# Milano — Lấy số liệu HRM (tiện ích Chrome)

Mỗi sáng từ 08:30 tiện ích tự: mở iPOS HRM › Bảng lương theo công ty → chọn kỳ lương tháng này → Thao tác › **Xuất cho chu kỳ này**
→ chờ HRM xử lý xong (khoảng 1 phút) → lấy file → mở trang Milano › Chốt tháng › Bảng lương theo ngày → web đọc file và lưu
(giống bấm "Chọn Báo cáo lương HRM"). Ngày 1–5 lấy thêm tháng trước. Lỗi thì 1 giờ sau tự thử lại.

- Chỉ **xuất file** trên HRM. Không bấm Gửi phiếu lương / Thanh toán / Tính lại lương, không sửa gì trên HRM.
- Không đọc, không lưu mật khẩu hay mã đăng nhập: dùng phiên HRM và Milano đang đăng nhập sẵn trên Chrome.
- Số liệu HRM y hệt bản đang lưu thì không ghi lại. Tháng đã Chốt bảng công thì lượt tự chạy không ghi đè.
- Mỗi lần xuất, HRM tự gửi email báo đã xuất (của HRM, không tắt được từ đây).

## Cài trên máy Mac ở quán (một lần)
1. Chép thư mục này ra `~/Milano_tien_ich/hrm_chrome` (đúng đường dẫn này — trang web nhận mã tiện ích tính từ đường dẫn).
2. Chrome → `chrome://extensions` → bật **Chế độ dành cho nhà phát triển** → **Tải tiện ích đã giải nén** → chọn thư mục trên.
3. Trên Chrome đó đăng nhập sẵn **iPOS HRM** và **Milano** (tài khoản Chủ hoặc Quản lý tổng).
4. Bấm biểu tượng tiện ích → **Lấy ngay tháng này** để thử. Hoặc mở Milano › Chốt tháng › Bảng lương theo ngày → **Lấy lại số liệu HRM**.

## Thử
`node cong_cu/hrm_chrome/test.mjs` (phần tính) · bài thử web `kiem_tra/trinh_duyet/flow_hrm_nap.js`.
