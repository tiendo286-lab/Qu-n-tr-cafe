# Mở order lại cho người được chọn — thiết kế (17/12/2026)

## Vì sao làm
Hết giờ order, anh Tiến muốn cho **một vài nhân viên** order lại lịch làm. Hiện chỉ có hai cách: quản lý sửa hộ từng ô, hoặc lùi giờ hết hạn của cả tuần (khi đó **mọi** nhân viên đều sửa được). Cần một nút mở riêng cho đúng người được chọn, có hạn, tự đóng.

## Anh Tiến đã chốt (17/12/2026)
1. **Đóng lúc nào:** mở tới giờ anh chọn; trong hạn người đó sửa bao nhiêu lần cũng được; hết hạn tự đóng.
2. **Tuần đã bắt đầu xếp lịch:** vẫn cho mở. Ô đã xếp ca mà nhân viên đổi sang Nghỉ thì lịch hiện cảnh báo như khi quản lý sửa hộ. **Tuần đã chốt lịch thì không cho mở.**
3. **Ai được mở:** người có quyền "Sửa order sau hạn" (mặc định Chủ, Quản lý tổng). Không thêm quyền mới.
4. **Báo nhân viên:** có, web gửi thông báo cho người được mở.

## Mục tiêu / không làm
- Làm: nút mở riêng ở trang Order lịch làm (quản lý), cả máy tính và điện thoại; nhân viên được mở thì tự order lại ở trang order của mình.
- Không làm: không đổi giờ order chung, không đổi cách quản lý sửa hộ, không đổi cách xếp lịch.
- Không được xảy ra: người không được chọn sửa được order sau hạn; người được chọn còn sửa được sau khi hết hạn riêng hoặc sau khi tuần đã chốt lịch.
- Không đụng vùng khoá tiền đối soát, không đụng vùng khoá lương.

## Các cách đã cân nhắc
- **A. Bảng "mở riêng" theo từng người từng tuần (chọn).** Mỗi dòng: tuần, nhân viên, hạn riêng, ai mở, lúc nào. Máy chủ kiểm tra dòng này khi nhân viên gửi order. Rõ ràng, có lịch sử, tự hết hạn.
- B. Lùi giờ hết hạn cả tuần rồi khoá những người khác: phải khoá ngược hàng chục người, dễ sót — bỏ.
- C. Cấp tạm quyền "Sửa order sau hạn" cho nhân viên: họ sẽ sửa được order của **người khác** — bỏ.

## Thiết kế

### Phía quản lý — trang Order lịch làm
- **Anh Tiến chốt 17/12 (sau khi xem mẫu): tích nhân viên ngay trong bảng order**, không chọn người trong hộp riêng — vì có thể mở lại cả cho người đã order.
- Bảng order thêm một cột ô tích ở đầu mỗi dòng nhân viên (tích được cả người đã order lẫn chưa order); ô trên cùng = tích tất cả người đang hiện theo bộ lọc. Cột chỉ hiện với người có quyền "Sửa order sau hạn", khi order chung không còn mở (đã hết hạn hoặc đã bắt đầu xếp lịch) và tuần chưa chốt lịch.
- Khung "Bước tiếp theo" có nút **"Mở order cho N người đã tích"** (mờ khi chưa tích ai).
- Bấm nút ra hộp chỉ hỏi giờ:

```
Mở order cho 2 người đã tích — tuần 21/12 – 27/12
034 Nhân viên B, 051 Nhân viên C
Mở tới:  (•) thêm 2 giờ   ( ) hết hôm nay   ( ) giờ khác [__/__ __:__]
                         [ Huỷ ]  [ Mở cho 2 người ]
```

- Người đã order vẫn giữ order cũ; họ sửa lại rồi gửi.
- Hạn phải ở tương lai và trước 00:00 Thứ Hai của tuần được order (em tự quyết — tuần đã chạy thì order không còn ý nghĩa).
- Trong bảng order, cạnh tên người đang được mở hiện nhãn **"Mở riêng tới 21:00 T5"** và nút **Đóng** (đóng sớm). Mở lại cho người đang mở = đổi hạn mới.

### Phía nhân viên — trang Order lịch làm của mình
- Người được mở thấy: **"Bạn được mở lại order tới 21:00 Thứ Năm"**, các ô bấm được, nút gửi như bình thường.
- Trong hạn riêng: sửa và gửi nhiều lần được, kể cả khi Chủ đang tắt "sửa lại trước hạn" (em tự quyết — anh đã cố ý mở cho người này).
- Hết hạn riêng, hoặc quản lý bấm Đóng, hoặc tuần được chốt lịch: trang về "Đã hết hạn" như cũ.
- Nhận thông báo web: "Bạn được mở lại order tuần … tới …".

### Máy chủ (một tệp SQL mới)
- Bảng mới `order_mo_rieng` (tuần, nhân viên, hạn, người mở, lúc mở, lúc đóng). Không cấp quyền cho web; chỉ đọc / ghi qua hàm.
- `app_order_mo_rieng(tuần, danh sách nhân viên, hạn)`: cần quyền `sua_order_sau_han`; từ chối khi tuần đã chốt lịch, hạn không hợp lệ, nhân viên không còn "Đang làm"; ghi dòng, gửi thông báo, ghi nhật ký.
- `app_order_dong_rieng(tuần, nhân viên)`: đóng sớm, cùng quyền.
- `app_order_window`: giữ nguyên các trường cũ, thêm trường `rieng` (hạn riêng của chính người đang gọi, nếu còn hiệu lực) — các trang quản lý không bị đổi trạng thái.
- `app_submit_order`: nếu người gọi có dòng mở riêng còn hiệu lực và tuần chưa chốt lịch thì bỏ qua 3 cửa chặn (hết giờ order, đã bắt đầu xếp lịch, đã gửi rồi không được sửa). Tuần đã bắt đầu xếp lịch thì mỗi ô đổi gọi `app__sync_order_change` giống quản lý sửa hộ, để lịch tự cập nhật / cảnh báo.
- Trang quản lý lấy danh sách người đang được mở qua một hàm đọc `app_order_mo_rieng_ds(tuần)`.

## Kiểm tra
- Bài SQL cục bộ: người được mở gửi được sau hạn và sau khi bắt đầu xếp lịch; người không được mở vẫn bị chặn; hết hạn riêng / đã đóng / tuần đã chốt thì bị chặn; người không có quyền không mở được.
- Bài trình duyệt mới (máy tính + điện thoại 390px): quản lý mở cho 2 người → nhãn hiện; nhân viên được mở thấy ô bấm được và gửi được; nhân viên khác vẫn khoá.
- Chạy lại các bài order / xếp lịch đang có.

## Để người làm tự quyết
Tên nút phụ, vị trí nhãn trên điện thoại, cách ghi nhật ký.
