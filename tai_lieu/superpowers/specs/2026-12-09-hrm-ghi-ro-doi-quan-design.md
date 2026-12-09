# So ca với HRM: ghi rõ ca "xếp lịch quán này, về quán khác làm" (anh Tiến duyệt 09/12/2026)

- **Vì sao:** một ca xếp lịch ở Lela nhưng về LHP làm; bảng So ca với HRM chỉ ghi "web LHP · HRM không có ca · có thể xếp nhầm chi nhánh / ca". Web biết chắc đây là đổi quán nên phải nói thẳng.
- **Mục tiêu:** chỉ thêm chữ cho rõ, cho mọi ca như vậy. **Không làm:** sửa dữ liệu ca, đổi giờ công / x2 / trừ / phạt, đổi luật khoá file phiếu.
- **Các cách đã cân nhắc:** (1) máy chủ trả thêm ô `lich` cho từng ca rồi web hiển thị — đã chọn, vì web không tự suy được lịch quán khác; (2) web tự đoán từ file HRM — bỏ, vẫn là đoán; (3) sửa riêng dữ liệu ca đó — anh không chọn.
- **Thiết kế:** tệp 300 thêm `lich` vào `app_bc_hrm_ca` (từ `app__cv_moved`, chỉ đọc). Web: ô Web thêm "Lịch ở A, về B làm"; HRM còn xếp ca ở A và quên chấm công → nhãn "Đổi quán", ô HRM hiện ca ở A, việc cần làm "chuyển ca từ A sang B rồi bổ sung chấm công", kèm tiền HRM đang phạt. Khoá dòng giữ như dòng Thêm công cũ.
- **Kiểm tra:** `kiem_tra/bang_cong_hrm_ca_tinh.mjs`, `flow_bch296` (máy tính + 390px); so danh sách ca trước – sau tệp 300 trên bản sao và trên máy chủ thật (tự hoàn tác).
