# Milano — Lấy số liệu HRM (tiện ích Chrome)

**Lấy file (bản 0.1, phần 2).** Mỗi sáng từ 08:30 tiện ích tự: mở iPOS HRM › Bảng lương theo công ty → chọn kỳ lương tháng này
→ (bản 0.2) bấm **Tính lại lương** khi được → Thao tác › **Xuất cho chu kỳ này** → chờ HRM xử lý xong (khoảng 1 phút) → lấy file
→ trang Milano: web đọc file và lưu (giống bấm "Chọn Báo cáo lương HRM"). Ngày 1–5 lấy thêm tháng trước. Lỗi thì 1 giờ sau tự thử lại.

**Máy sửa HRM (bản 0.2, phần 3 — anh Tiến chốt 15/12/2026).** Mỗi 15 phút tiện ích hỏi web việc của tuần đã **Chốt tuần** mà Chủ đã
bấm **Đồng ý** (hoặc anh đã tích "Từ nay tự lập không cần hỏi"), rồi làm lần lượt trên HRM:
1. **Thêm / gỡ lịch** ca bỏ: Lịch làm việc › đúng chi nhánh, tuần, hàng ca (Ca Sáng / Ca chiều / Ca tối), ngày › "+" › tích / bỏ tích đúng
   một người theo mã, giữ nguyên người khác (số người tích phải đúng ±1) › Cập nhật › mở lại ô kiểm.
2. **Lập phiếu** x2 / trừ: Phiếu cộng / trừ tiền › Thêm mới › Thêm từ Excel › chi nhánh + loại "Phiếu cộng tiền khác" / "Phiếu trừ tiền khác"
   › nạp file web làm › chỉ bấm Thêm khi HRM báo **Hợp lệ đúng số dòng**, không dòng lỗi. HRM bắt buộc cột Email NV mà file lương HRM
   không có email → mỗi lượt máy đọc **Danh sách nhân viên** HRM (chỉ đọc: mã · email dưới tên · họ tên) cho các mã cần lập, web điền vào file;
   mã chưa có email trên HRM thì file đó báo lỗi, không lập. Ghi chú phiếu kết thúc bằng mã sổ `· M<số>`;
   trước khi lập máy tìm mã này (lượt trước đứt giữa chừng thì không lập lại), sau khi lập kiểm lại đủ từng phiếu.
3. **Xoá phiếu** Chủ bấm Hoàn lại: tìm phiếu mang mã sổ › Xoá › Đồng ý › kiểm đã hết.
4. Báo web kết quả từng việc (sổ "Máy sửa trên HRM" ở Duyệt theo buổi › Chốt tuần) → **Tính lại lương** → lấy file mới → web đánh dấu
   việc "đã thấy trên HRM".

- Lỗi một bước: việc đó ghi "lỗi", dừng cả lượt (việc chưa làm vẫn chờ), 1 giờ sau mới thử lại.
- **Tính lại lương** chỉ khi tháng chưa Chốt tháng trên web và mọi dòng bảng lương HRM đều "Chưa gửi phiếu lương".
- Không bao giờ bấm Gửi phiếu lương / Thanh toán / Huỷ gửi / Tính lương tháng 13. Không gọi thẳng máy chủ HRM, chỉ bấm trên trang.
- Không đọc, không lưu mật khẩu hay mã đăng nhập: dùng phiên HRM và Milano đang đăng nhập sẵn trên Chrome. Có thẻ Milano mở sẵn thì
  dùng thẻ đó (không đóng); không có thì mở thẻ nền rồi đóng, và khi không có việc thì 1 giờ mới hỏi lại.
- Số liệu HRM y hệt bản đang lưu thì không ghi lại. Tháng đã Chốt bảng công thì lượt tự chạy không ghi đè.
- Mỗi lần xuất, HRM tự gửi email báo đã xuất (của HRM, không tắt được từ đây).
- Cửa sổ tiện ích: "Lấy ngay tháng này", "Làm ngay việc đang chờ", bật / tắt từng phần.

## Cài trên máy Mac ở quán (một lần)
1. Chép thư mục này ra `~/Milano_tien_ich/hrm_chrome` (đúng đường dẫn này — trang web nhận mã tiện ích tính từ đường dẫn).
2. Chrome → `chrome://extensions` → bật **Chế độ dành cho nhà phát triển** → **Tải tiện ích đã giải nén** → chọn thư mục trên.
3. Trên Chrome đó đăng nhập sẵn **iPOS HRM** và **Milano** (tài khoản Chủ — máy tự Đồng ý thay Chủ chỉ khi thẻ Milano là Chủ).
4. Bấm biểu tượng tiện ích → **Lấy ngay tháng này** để thử. Hoặc mở Milano › Chốt tháng › Bảng lương theo ngày → **Lấy lại số liệu HRM**.

**Lên bản mới:** chép đè thư mục ở bước 1. Từ bản 0.2 tiện ích tự thấy bản mới trên đĩa và tự tải lại (trong vòng 15 phút);
riêng lần lên 0.1 → 0.2 phải bấm nút tải lại (↻) của tiện ích ở `chrome://extensions` một lần.

## Thử
`node cong_cu/hrm_chrome/test.mjs` (phần tính + kiểm `hrm_page.js` chép y hệt các hàm của `core.mjs`) · bài thử web
`kiem_tra/trinh_duyet/flow_hrm_nap.js`, `flow_hrm_may.js`.
