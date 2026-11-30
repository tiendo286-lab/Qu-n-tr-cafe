# Giờ của nhân viên ở phiếu chốt ca (30/11/2026)

Trạng thái: ANH TIẾN CHỌN "A" 30/11/2026 (báo, xác nhận rồi cho gửi). Vùng khoá 2 (giờ công), đã báo anh trước khi làm. Thử xong báo anh, anh "DUYỆT" → web 2026.11.30.25, tệp 234. Tài liệu không ghi tên thật.

## Vì sao
Anh hỏi "chốt ca đã chặn giờ của nhân viên chưa". Đo trên mã và máy chủ: lúc gửi phiếu mới chặn thiếu giờ và (chỉ ở màn hình, từ bản .19) giờ về ≤ giờ đến. Trùng giờ, giờ ngoài ca, giờ dài bất thường đều lọt; trùng giờ và giờ ngoài ca chỉ lộ lúc duyệt, dài bất thường không lộ ở đâu. Tháng 11: 34 dòng trùng giờ (17 cặp), 7 dòng giờ ngược.

## Anh chốt
1. **Giờ về ≤ giờ đến:** máy chủ chặn luôn lúc gửi (máy còn mở web cũ cũng không lọt). Ca Tối về sau nửa đêm, tới 02:00, là hợp lệ.
2. **Giờ ngoài ca, giờ dài bất thường** (đến sớm hơn / về muộn hơn giờ ca từ 60 phút): màn hình hỏi lại, nhân viên xác nhận đúng mới đi tiếp.
3. **Trùng giờ** với phiếu khác cùng ngày đã gửi (quán khác hoặc ca khác): màn hình báo rõ đang ghi ở đâu, giờ nào; **xác nhận rồi cho gửi, không chặn hẳn** (lỗi có thể nằm ở phiếu quán kia, nhân viên không sửa được).

## Em tự chọn
- Mỗi người có giờ lạ hiện khung vàng ngay dưới ô giờ kèm ô tích "Đúng giờ này, đã xem lại". Đổi giờ thì ô tích tự bỏ. Chưa tích thì không sang bước sau.
- Dòng FULL TIME nằm hai phiếu không tính là trùng (cùng luật máy chủ `app__gio_ngay`). Người có lịch FULL TIME: khung giờ so = hợp của giờ ca và giờ lịch FULL TIME.
- Đã báo "ngoài ca" thì không báo thêm "dài bất thường".
- Không lưu dấu xác nhận xuống máy chủ; duyệt và xác nhận Nhân sự vẫn chặn trùng giờ / ngoài ca như hiện nay.
- Máy chủ chưa có hàm mới hoặc mạng lỗi thì bỏ qua phần trùng giờ, vẫn chốt ca được.
- Chỉ người đang nhận phiếu, hoặc người có quyền Đối soát, đọc được giờ ở phiếu khác, và chỉ của những người có tên trong phiếu.

## Máy chủ (tệp 234)
- `app__ca_part_check` (vá một câu): phần nhân sự, người có làm mà giờ về ≤ giờ đến → báo lỗi.
- `app_ca_gio_khac(p_id, p_emps bigint[])` → `{ ft: [{start, end}], khac: [{employee_id, report_id, shift, branch_id, branch, time_in, time_out, lich_ft}] }`: giờ của các người đó ở phiếu ĐÃ GỬI khác cùng ngày (bản đối soát nếu có).

## Giao diện
- `docs/js/gio_ca_tinh.js` (hàm thuần), `docs/js/chot_ca_moi.js` (bước Nhân viên). Cả nhân viên và quản lý chốt ca.

## Kiểm tra
- SQL cục bộ, hàm thuần (so với máy chủ trên cả 1.031 dòng tháng 11), trình duyệt (nv, chu; máy tính + 390px), bài vùng khoá 2 và chốt ca cũ. Máy chủ thật: tự hoàn tác.
