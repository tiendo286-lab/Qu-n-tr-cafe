# Nghỉ, chuyển quán, trùng giờ — thiết kế (CHỜ anh Tiến duyệt)

Ngày 30/11/2026. Quy tắc do anh Tiến chốt qua 4 lượt hỏi. Dấu **[em chọn]** = phần em tự chọn, anh chưa nói.
Kho công khai: tệp này không ghi tên nhân viên, số tiền.

## Vì sao làm
- Duyệt nghỉ khó vì web xét từng cơ sở riêng: người chuyển quán cùng buổi hiện hai lần (nghỉ ở nơi cũ, hỗ trợ ở nơi mới). Chỉ ghép được hai người đổi thẳng.
- `app_bang_cong`, `app_cong_mine` cộng giờ từng phiếu: FULL TIME bị tính đôi, trùng giờ không bị bắt; `app__hours` coi giờ về ≤ giờ đến là qua đêm (06:45–00:30 ra 17,75 giờ).
- Số thật 01–29/11, phiếu đã gửi, đọc 30/11 trưa: FULL TIME tính đôi 18 cặp 137,25 giờ · trùng giờ 19 cặp 43,1 giờ · 8 lượt giờ về ≤ giờ đến · 1 lượt giờ ngoài ca.
  98 ca chờ / 228 dòng tên; 78 dòng là chuyển quán; 16 ca chỉ toàn người chuyển quán.

## Mục tiêu / không làm
- Mục tiêu: người duyệt chỉ xử lý người nghỉ thật, làm thêm thật; không duyệt được khi giờ sai; bảng công FULL TIME tính một lần.
- Không làm: không tự sửa giờ trên phiếu; không sửa ca đã duyệt; không đổi mức phạt bỏ ca, không đổi ai được duyệt; không chặn ở bước nhân viên chốt ca (để sau); không đụng tiền đối soát.
- Hỏng dù chạy được, nếu: ca đã Hoàn thành bị web tự mở lại; ca đã duyệt đổi trừ giờ / x2 / số ca nghỉ; trang duyệt chậm hẳn.

## Quy tắc đã chốt
1. Chuyển quán (nghỉ nơi này, có làm nơi khác cùng ngày + cùng ca): không nghỉ, không trừ, lương thường, KHÔNG x2 trong mọi trường hợp. Thiếu giờ thì trả giờ thật.
2. Ca chỉ toàn người chuyển quán: tự xong, khỏi duyệt, vẫn xem lại được.
3. Không ai trùng giờ trong một ngày (khác ca, khác cơ sở đều tính). Báo đỏ, chặn duyệt, 1 phút cũng chặn. Giờ nối nhau (08:00 và 08:00) không phải trùng.
4. FULL TIME nằm hai phiếu liền: tính công một lần, không đỏ.
5. Giờ về ≤ giờ đến, thiếu giờ, giờ không thuộc ca: đỏ, sửa xong mới duyệt.
6. Nhờ quản lý tìm: trừ người nghỉ CẢ CA theo lịch, kể cả không có người thay / thay một phần / thay quá giờ (thay quy tắc 11/11 "trừ đúng giờ người thay"). Người thay hưởng theo giờ thật. Hai người chia nhau thay: trừ một lần.
7. Một người nghỉ chọn được nhiều người thay, mỗi người một số giờ.
8. Nghỉ ca này, làm ngoài lịch ca khác cùng ngày: chỉ gợi ý "Có thể là đổi ca". Đổi ca khác ngày giữ như cũ (7 ngày). Đổi ca một chiều được, không theo dõi nợ ca.
9. Người dư (sau khi bỏ chuyển quán), kể cả làm bù chỗ người chuyển quán: "làm thêm", mặc định thường, người duyệt tích x2 được. Làm 3 ca: chỉ cảnh báo. Người ngoài: như cũ.
10. Duyệt cả buổi: bật khi mọi người đã có lý do và buổi không còn đỏ.
11. Duyệt rồi nhân sự bị sửa: chỉ xử lý lại người bị ảnh hưởng. Sửa lịch sau khi làm: chỉ báo "lịch đã đổi". Duyệt xong ca mở lại vì tiền: giữ phần nghỉ, báo rõ.
12. Áp cho ca chưa duyệt. Ca đã duyệt giữ nguyên, chỉ liệt kê. Tháng đã khoá chỉ xem.

## Các hướng đã cân nhắc
- A. Làm tay từng buổi: không sửa gì, nhưng 78 dòng thừa và giờ đôi vẫn còn.
- B. Web tự nhận chuyển quán + chặn giờ sai (ANH CHỌN): sửa máy chủ + bảng theo ca.
- C. Bắt quản lý sửa lịch trước ca: đỡ về sau, không gỡ được ca cũ. Không loại trừ B.

## Đợt 1 — giờ công (một tệp SQL, một lần lên web)
**Hàm nội bộ `app__gio_ngay(từ, đến)`**: mỗi người × phiếu `status = 'hoan_thanh'`, lấy từ `app__ca_eff(id) -> 'staff'`, `worked` (thiếu coi là có). Trả `report_id, employee_id, gio_ghi, gio_tinh, ft, loi[]`. Bảng công, Công của tôi, danh sách đỏ, phép chặn đều dùng chung hàm này.
- Giờ ngoài nửa đêm **[em chọn]**: ca Tối về ≤ 02:00 và khác giờ đến là qua đêm hợp lệ; còn lại `ve <= den` là lỗi.
- FULL TIME: cùng người, ngày, cơ sở; hai ca liền (Sáng + Chiều hoặc Chiều + Tối); cơ sở có ca FULL TIME bật; và (lịch tuần ngày đó là FULL TIME **hoặc** một trong hai phiếu ghi đúng giờ FULL TIME trong `branch_shifts`). Giờ tính = phần HỢP của hai khoảng, cắt tại giờ bắt đầu ca sau: phiếu trước giữ phần trước mốc, phiếu sau giữ phần sau. Vd 15:00–23:00 ở cả hai phiếu → 2,5 + 5,5 = 8. FULL TIME Sáng 06:45–15:00 = 8,25 (giờ thật trong cài đặt).
- Hai phiếu liền đều ghi 12:30–23:00 không phải FULL TIME → đỏ.
- `loi`: `trung` (giao > 0 phút với phiếu khác, trừ cặp FULL TIME) · `ve_den` · `thieu_gio` · `ngoai_ca` (không có phút nào chung với giờ ca của cơ sở; ca FULL TIME không tính).
- Phiếu đang chốt (`dang_chot`) chưa tính; gửi xong mới xét.
**Bảng công / Công của tôi**: giờ = `gio_tinh`. FULL TIME đếm 1 ca **[em chọn, cần anh xác nhận]**. Giờ đang đỏ vẫn cộng như ghi trên phiếu, có cột "Giờ đang đỏ" + băng đỏ ở đầu trang + cột trong Excel (không tự bớt).
**Chặn**: `app_cv_approve`, `app__cv_auto_ok` (ca toàn Đổi ca không tự xong, vẫn lưu phân loại), `app_ca_check('nhan_su', true)`, `app__ca_auto_green` — CHỈ bỏ `nhan_su` khỏi phần THÊM dấu; tuyệt đối không đưa vào phần gỡ dấu (nếu không ca Hoàn thành bị mở lại). `app_ca_recon_direct` phần nhân sự: người trước đó không đỏ mà sau khi sửa thành đỏ thì báo lỗi, hoàn tác.
Lưu nhân sự thường (`app_ca_recon_save`) không chặn, vì sửa hai phiếu phải qua bước trung gian.
**Trang "Giờ cần sửa"**: thẻ thứ ba của Yêu cầu duyệt (Chủ, Quản lý tổng). Hàm đọc `app_gio_sua(p_month)`. Hai phần: *Cần sửa* (ca chưa duyệt) và *Đã duyệt nhưng giờ sai* (chỉ liệt kê, sửa khi người duyệt bấm). Mỗi dòng: người, ngày, hai ca + giờ, loại lỗi, nút Sửa mở hộp sửa nhân sự sẵn có (`staffEdit`). "Đã duyệt" = `shift_cover_reviews.ok_at` có giá trị hoặc `recon_status = 'hoan_thanh'`. Đường dẫn `#/quan-ly/cho-duyet?tab=gio`.
**Bảng theo ca**: dòng tên lỗi có nhãn đỏ ghi ca trùng; nút Duyệt ca này tắt kèm lý do.

## Đợt 2 — chuyển quán (một hoặc hai tệp SQL)
- `app__cv_chuyen(report_id)`: người chuyển quán của phiếu, tính sống từ phiếu cùng ngày + cùng ca của cơ sở khác, `status = 'hoan_thanh'`. Chỉ tính khi phiếu có người nghỉ / hỗ trợ.
- `app__cv_people` bỏ người chuyển quán. `app__cv_state` so theo khoảng: (na − chuyển) ⊆ ra ⊆ na đủ; (nh − chuyển) ⊆ rh ⊆ nh đủ ∪ người có làm → dòng cũ và ca đã duyệt không thành `lech`. Ca toàn chuyển quán ra `khong_can`.
- Phiếu đổi nhân sự / mới gửi: gọi `app__ca_auto_finish` cho các phiếu cùng ngày + ca để ca vừa thành `khong_can` tự xong. Ngược lại ca Hoàn thành mà hết chuyển quán thì hiện lại ở danh sách chờ (như tệp 226), không tự mở lại.
- `app__cv_write` (cả hai bản): người thay là người chuyển quán → `x2 = false`; `nho_ql` không bắt buộc người thay; `deduct_hours` = giờ ca theo lịch, ghi vào dòng ĐẦU của người nghỉ; cho nhiều dòng cùng `absent_id` (khác `helper_id`, cùng lý do), dòng sau `deduct_hours = fine = 0`.
- `app__ca_gio_lich(report, emp)`: giờ ca cài ở cơ sở; người FULL TIME theo lịch tuần → phần giao khoảng FULL TIME với ca của phiếu (Chiều 2,5 + Tối 5,5 = 8). Nghỉ một nửa chỉ trừ nửa đó. Số giờ lưu tại lúc phân loại, đổi cài đặt sau không đổi số cũ.
- Bảng công cột nghỉ: không đếm người chuyển quán, TRỪ khi phiếu đã duyệt có dòng nghỉ của người đó (giữ nguyên số cũ). Màn hình "Nghỉ nhưng có làm nơi khác" liệt kê các dòng đã duyệt này để anh quyết từng dòng.
- `app_cv_approve`: so dòng cũ – mới, chỉ báo cho người có thay đổi. Câu báo trừ giờ đổi thành "trừ cả ca theo lịch". Thêm chặn `app__cv_open` ở máy chủ (save, save_one, approve).
- `app_cv_approve_buoi(p_date, p_shift, p_items jsonb)`: duyệt mọi ca còn chờ của buổi trong MỘT giao dịch, gọi `app_cv_approve`; một ca lỗi thì không ca nào lưu, báo đúng ca. Trả về ca nào bị mở lại vì tiền.
- Giao diện `duyet_x2.js`: dòng chuyển quán gọn, màu riêng, không ô xử lý; nút "+ Thêm người thay"; gợi ý đổi ca; cảnh báo 3 ca; nhãn "lịch đã đổi"; nút Duyệt cả buổi. Danh sách cũ `?kieu=ds` và `nghi_thay.js` dùng chung quy tắc máy chủ.

## Vùng khoá (báo anh trước)
Đợt 1: `app__ca_auto_green` (phần thêm dấu nhân sự), `app_ca_check`, `app_ca_recon_direct`. Đợt 2: `app__ca_auto_finish` được gọi thêm; `app__cv_state` đổi nên ca toàn chuyển quán hoàn thành được. Không đổi ai được sửa / duyệt. Chạy `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`.

## Kiểm tra
- Viết bài thử hỏng trước rồi mới sửa. SQL: mỗi quy tắc một ca, gồm vòng ba cơ sở, FULL TIME đủ / lệch giờ / nghỉ nửa, ca đã duyệt giữ nguyên, ca Hoàn thành không bị mở lại, 23:00–00:30 ca Tối.
- Giao diện: máy tính + 390px, vai chu / ql_tong / ql; `flow_x2p`, `flow_ccd*`, `flow_cv*` cũ phải đạt; `cv_gia.js` cập nhật theo.
- Đối chiếu số thật (chỉ đọc, ngoài giờ cao điểm) trước khi chạy thật: tổng giờ mỗi người cũ – mới chỉ lệch ở FULL TIME; danh sách đỏ đúng 28 lượt ở trên (trừ lượt anh đã sửa); các cột x2, trừ, phạt, số ca nghỉ của ca đã duyệt không đổi.
- `app_cv_todo` hiện ~236 ms; mục tiêu < 600 ms. Chạy thật vào giờ vắng, thử bằng khối tự hoàn tác.

## Thứ tự
Đợt 1: SQL → giao diện → anh xem hình → chạy thật → lên web. Đợt 2 sau khi đợt 1 ổn. Số tệp SQL lấy ngay trước lúc chạy (hiện 226 là cuối).

## Người làm tự quyết
Tên hàm phụ, bố cục nhỏ, câu chữ theo cách web đang dùng; không được đổi quy tắc ở trên.
