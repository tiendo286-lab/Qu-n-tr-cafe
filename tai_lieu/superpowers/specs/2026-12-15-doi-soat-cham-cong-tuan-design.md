# Đối soát chấm công hằng tuần với HRM — thiết kế (bản chờ anh Tiến duyệt)

Ngày: 15/12/2026. Trạng thái: CHỜ DUYỆT, chưa code.

## Mục đích
Anh Tiến không phải so web với HRM vào cuối tháng nữa. Mỗi tuần: Quản lý tổng duyệt xong → máy tự sửa HRM theo kết quả duyệt → tự lấy số liệu HRM về → web so và hiện báo cáo. Lương vẫn tính ở HRM (anh chốt 12/12).

## Điều anh đã chốt (15/12)
- Tuần không cố định ngày: Quản lý tổng duyệt xong lúc nào thì bấm **Chốt tuần** lúc đó.
- **Máy tự lấy** số liệu HRM, không ai phải làm, giống tiện ích tải file Fabi.
- **Máy (em viết luật) sửa HRM**, ghi lại **toàn bộ các ca đã sửa** để anh kiểm tra.
- Báo cáo **chỉ trên trang web**, không gửi thông báo / email.
- Người làm hộ được x2: **phiếu cộng tiền** = giờ x2 × lương giờ (lấy từ file HRM), ở chi nhánh ca đó (anh đổi 15/12: "không thêm hệ số 2, làm phiếu cộng tiền cho nhanh" — thay cách hệ số 200% chốt 12/12).
- Người nghỉ bị trừ x2: **phiếu trừ tiền** = đúng tiền x2 người làm hộ được cộng, ở chi nhánh ca đó.
- Người bị phạt 200.000đ (bỏ ca): **để HRM tự phạt**; máy chỉ kiểm. Ai HRM phạt mà web không phạt → đưa vào danh sách xoá phạt.

## Các cách đã cân nhắc
1. **Tiện ích Chrome tự sửa qua đường gọi máy chủ của chính trang HRM** (chọn). Nhanh, mỗi tuần cùng một luật, ghi sổ đủ từng dòng. Rủi ro: HRM đổi đường gọi thì phải sửa tiện ích. Có bước kiểm lại sau khi sửa nên sai sẽ hiện ra.
2. AI bấm tay trên trang HRM mỗi tuần: chậm, dễ bấm nhầm, khó ghi sổ chính xác. Bỏ.
3. Kế toán sửa tay theo danh sách: anh không muốn. Bỏ.

## Cách chạy
1. Quản lý tổng bấm **Chốt tuần** (từ ngày – tới ngày) ở trang Duyệt theo buổi. Chốt rồi thì x2 / trừ / phạt của tuần đó không sửa được nữa, chỉ Chủ mở lại được. *(Đụng vùng khoá 2 — báo anh trước khi làm phần này.)*
2. Web lập **danh sách việc sửa HRM** của tuần: lập phiếu cộng (x2), lập phiếu trừ, xoá phạt HRM sai. Phiếu cộng / trừ đưa lên HRM bằng "Thêm từ Excel" (web đã có sẵn cách làm file phiếu, mục 5l9).
3. **Hai tuần đầu:** tiện ích chỉ hiện "sẽ sửa", anh bấm **Đồng ý** mới sửa thật. Sau đó tự sửa.
4. Tiện ích (trên Chrome Mac mini, HRM đã đăng nhập) làm từng dòng, mỗi dòng ghi sổ trên web: ca, người, việc, trước – sau, giờ sửa, kết quả (được / lỗi).
5. Tiện ích bấm **Tính lại lương** chi nhánh liên quan, rồi **tự lấy** Bảng chấm công, Báo cáo lương, Phiếu cộng / trừ của tuần về web.
6. Web so theo tuần (dùng lại phần so của trang Đối soát lương HRM) → trang **Báo cáo tuần**: khớp hết thì 1 dòng; lệch thì liệt kê ai, ngày, ca, web ghi gì, HRM ghi gì.
7. Trang **Các ca đã sửa trên HRM**: anh xem từng dòng; dòng sai bấm **Hoàn lại** (tiện ích xoá đúng bản ghi đã tạo).

## Ràng buộc
- Không lưu lương giờ, email, mã đăng nhập HRM trên web; tiện ích dùng phiên HRM sẵn có của Chrome.
- Không đổi luật duyệt x2 / trừ / phạt của web.
- Tiện ích làm thêm trong tiện ích Fabi hiện có hay tiện ích riêng: em quyết lúc lập kế hoạch (thêm quyền HRM vào tiện ích cũ thì anh phải bấm nạp lại một lần).

## Còn để em quyết khi làm
- Giới hạn an toàn: một lần chạy quá nhiều dòng (vd > 60) thì dừng, chờ anh.
- Lỗi giữa chừng: dừng, ghi sổ dòng lỗi, không làm tiếp dòng sau.
- 15/12 đã thử: bấm "Xuất Excel" Bảng chấm công trên trang HRM bắt được file, đúng loại web đang đọc. Gọi thẳng máy chủ HRM bị chặn (mã đăng nhập ẩn) → tiện ích thao tác trên trang như người dùng (anh đồng ý 15/12).
- 15/12 đã thử thật: nạp 1 phiếu cộng 1.000đ (mã 002, LHP) bằng "Thêm từ Excel" (file mẫu HRM tải về, giữ đúng 1 dòng) → HRM báo Hợp lệ (1), Thêm thành công; xoá bằng nút Xoá ở cột Thao tác → Đồng ý → hết. Loại phiếu mặc định "Phiếu thưởng" — tiện ích chọn "Phiếu cộng tiền khác" (em đề xuất, anh chưa xác nhận).
