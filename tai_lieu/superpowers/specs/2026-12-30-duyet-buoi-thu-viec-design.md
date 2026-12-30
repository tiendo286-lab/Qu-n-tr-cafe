# Duyệt theo buổi — người thử việc chưa có tài khoản + gọn Đổi cơ sở

Ngày: 30/12/2026 · Trạng thái: **ĐÃ LÊN WEB 2026.12.30.2** (anh Tiến chốt từng ý trong chat; 30/12 tối anh: "Đưa toàn bộ phần duyệt mới lên web"; máy chủ tệp 365 + 366 chạy thật 30/12 ~22:25)

Vùng khoá 2 (phần lương: đổi cơ sở, duyệt x2) — đã báo anh trong chat; chỉ đổi màn hình chọn, cách tính giờ / x2 / trừ / phạt giữ nguyên.

## Anh đã chốt (30/12)
1. Chốt ca / đối soát ca thêm được người thử việc chỉ bằng tên (đã có từ web 2026.12.30.1 — nhóm "Người ngoài / thử việc").
2. Ở **Duyệt theo buổi**, người duyệt (Chủ, Quản lý tổng — người thứ ba anh nêu dùng tài khoản Chủ, anh xác nhận 30/12, nên không phải mở thêm quyền) có nút **"Tạo tài khoản cho người này"** cạnh người thử việc chưa có tài khoản.
3. **Luôn hiện tổng số buổi đã làm mà chưa có tài khoản** (thử việc 2 ngày rồi mới có tài khoản).
4. Nút **"Đã nghỉ việc"** khi người thử việc bỏ ngang: không hiện ở danh sách chờ tạo tài khoản và danh sách chọn người nữa; buổi đã làm giữ nguyên (anh sửa chữ: không phải "Cho nghỉ").
5. Mẫu đã xem: khung vàng "Người thử việc chưa có tài khoản" ở đầu trang + nút ở dòng tên trong từng ca.
6. **Khung Sửa › Đổi cơ sở gọn lại** (anh: "đổi ca sang dài dòng vậy" → chọn "Chỉ chọn quán, Lưu"): khung chỉ còn chọn quán + Đi làm / Vẫn nghỉ + Lưu; lý do sửa tự ghi "Quản lý sửa lịch"; "Đổi với ai" thu thành một dòng chữ nhỏ bấm mới mở. Người nghỉ sang quán mới thì lý do, người làm thay, x2 chọn ngay dưới tên ở cột quán mới (4 nút như mọi người nghỉ khác).
7. **x2 luôn có lý do** (anh 30/12) → chọn **"Web tự ghi lý do"**: không phải gõ; web tự ghi từ tình huống, vd "x2 · làm hộ A (bỏ ca)", "x2 · QL yêu cầu làm thêm".
   - Hiện ở **4 chỗ** (anh chọn cả 4): ngay dưới ô x2 lúc duyệt (Duyệt theo buổi) · Bảng công + Công của tôi · Đối soát lương HRM (dòng x2 + nội dung phiếu cộng đẩy lên HRM) · thông báo cho nhân viên khi duyệt. Mẫu ảnh đã gửi anh 30/12.
   - Các kiểu lý do (em đề xuất): làm hộ <người nghỉ> (<lý do nghỉ>) · QL yêu cầu làm thêm (ngoài lịch, không thay ai) · làm hộ <người> ở quán cũ (người nghỉ đã đổi cơ sở) · khoản cộng x2 (người chuyển quán làm hộ).

## Đã chốt sau (30/12)
- Bước duyệt x2: làm theo "Đề xuất trang Duyệt theo buổi mới" dưới đây.
- Hộp "Tạo tài khoản": mã nhân viên HRM, họ tên, cơ sở, số điện thoại; mật khẩu tạm web cấp ngay sau khi tạo.
- **Tiền khi tạo tài khoản** (anh chọn "Theo luật 2 ngày thử việc"): buổi chưa trả tiền mặt sang Đối soát lương HRM; 2 ngày đi làm đầu tiên web gợi ý "Thử việc, không lương" như mọi người mới (luật 23/12, anh vẫn bấm); từ ngày thứ 3 trả qua HRM; buổi đã trả tiền mặt giữ nguyên.

## Đã làm (lên web 2026.12.30.2; máy chủ tệp `365_thu_viec_tai_khoan.sql`)
- Khung Đổi cơ sở gọn (`duyet_buoi_sua.js`).
- Khung vàng "Người thử việc chưa có tài khoản" đầu thẻ Cần duyệt (`duyet_buoi_tv.js`): tên · số buổi · ngày / quán / ca từng buổi · nhãn "Đủ 2 buổi" · nút Tạo tài khoản (ô: mã nhân viên HRM, họ tên bỏ chữ "(thử việc)", cơ sở tích sẵn quán đã làm, số điện thoại) · nút Đã nghỉ việc (hỏi lại).
- Máy chủ thật (tệp 365) + máy chủ giả (`ca_gia.js`): `app_tv_ds`, `app_tv_tao`, `app_tv_nghi`; bài thử `flow_tv365`.

## Em tự quyết (anh sửa được)
- Hồ sơ gọn giữ nguyên mã số người trong máy (id) nên mọi ca đã làm tự thuộc về nhân viên mới; cấp bậc ban đầu "Thử việc", tên đăng nhập = mã nhân viên, mật khẩu tạm, đăng nhập lần đầu phải đổi.
- Vị trí (pha chế / chạy bàn) và các thông tin khác sửa sau ở trang Nhân viên.
- Khung liệt kê mọi người ngoài / thử việc có ca (web chưa phân biệt người ngoài thật với thử việc); người ngoài thật thì bấm Đã nghỉ việc để ẩn.
- Nút chỉ ở khung vàng đầu trang (chưa gắn vào dòng tên trong từng ca).

## Đề xuất trang Duyệt theo buổi mới (30/12 — anh: "thật dễ nhìn và đầy đủ các trường hợp") — ĐÃ LÀM, LÊN WEB 2026.12.30.2
Mẫu: `2026-12-30-duyet-buoi-moi-mau.html` (tên giả). Giữ nguyên cách tính và máy chủ; chỉ đổi cách bày:
1. Người đi làm đúng lịch gộp một dòng xanh (bấm Sửa mới mở từng người).
2. Mỗi người cần xử lý là một "việc" đánh số, có câu hỏi: nghỉ → "vì sao?" + "ai làm thay?"; ngoài lịch → "đến làm vì?" (QL gọi làm thêm · Làm thay <người nghỉ> · Bỏ khỏi ca).
3. Nút lý do ghi luôn hậu quả: không trừ / trừ cả ca / phạt 200k.
4. x2 luôn kèm lý do web tự ghi.
5. Cuối thẻ "Khi duyệt ca này": ai bị trừ / phạt, ai được x2 (kèm lý do), ở quán nào.
6. Nút Duyệt mờ và nói còn thiếu gì (vd còn việc giờ sai).
7. Ca đã duyệt / đủ người / chưa chốt thu gọn.
8. Khung thử việc đầu trang.
9. Đổi cơ sở / chuyển quán tự nhận (xanh lam), nút Thêm khoản cộng x2 (tính vào lương quán làm hộ).

## Nghỉ hẳn (anh Tiến 30/12: "thêm nghỉ hẳn ở đây" — khung Sửa của người nghỉ)
Anh đã chọn (hỏi bằng nút, từng câu):
- **Nghỉ hẳn = nghỉ việc luôn → web cho Ngừng làm**, tính từ ngày của ca. Giống nút Ngừng làm ở trang Nhân viên: khoá tài khoản ngay, không còn trong order và xếp lịch mới, ca đã xếp sau ngày đó hiện đỏ để thay người. Lịch sử và giờ công các ca trước giữ nguyên.
- **Không cần chọn lý do nghỉ** khi tích Nghỉ hẳn. Nút Duyệt không báo thiếu lý do. Người làm thay và x2 vẫn chọn ở Duyệt theo buổi như cũ. Lý do x2 web tự ghi: "làm hộ <người nghỉ> (nghỉ hẳn)".
- **Tiền ca đó (phạt 200k / trừ cả ca / không trừ) Chủ chọn sau ở Đối soát lương HRM.** Anh trả lời: "tích nghỉ hẳn chủ sẽ chọn sau ở phần đối soát lương hrm". Lúc duyệt chưa phạt, chưa trừ.

Đã làm trên bản thử (phần 1):
- Nút "Nghỉ hẳn" (tím, nét đứt) đứng sau Bỏ ca, ở hai chỗ: ô người nghỉ trên bảng, và khung Sửa (chế độ Nghỉ làm thường).
- Không có ở Đổi cơ sở / đổi lịch, không có ở ô "áp hàng loạt" (không cho Ngừng làm nhiều người một lúc).
- Chỉ hiện cho người có quyền Quản lý nhân viên, tức quyền của nút Ngừng làm, nên không mở thêm quyền.
- Duyệt ca có Nghỉ hẳn thì web hỏi lại như nút Ngừng làm. Hỏi ở cả 4 đường duyệt trên bảng và ở khung Sửa.
- Khung "Khi duyệt ca này" ghi: "<người>: nghỉ hẳn — duyệt xong thành Ngừng làm…; tiền ca này Chủ chọn ở Đối soát lương HRM". Sau khi duyệt, dòng tên ghi "Nghỉ hẳn — đã cho Ngừng làm · tiền ca này Chủ chọn ở Đối soát lương HRM".
- Máy chủ giả chỉ cho Ngừng làm khi ca được **duyệt**, không làm lúc chỉ Lưu. Duyệt cả buổi thì chỉ khi cả buổi duyệt được.

Em tự quyết (anh sửa được):
- Chỉ đổi sang Ngừng làm khi ca được duyệt. Chỉ Lưu (chờ duyệt) thì chưa khoá tài khoản.
- Bỏ tích Nghỉ hẳn sau này không tự cho đi làm lại. Muốn đi làm lại thì vào trang Nhân viên bấm Đi làm lại.

Đã làm (lên web 2026.12.30.2; máy chủ tệp `366_ft_mot_ca_nghi_han.sql`):
- **Phần 2:** Chốt tháng › Đối soát lương HRM (trang ngày) có dòng "<người> nghỉ hẳn — chọn: Phạt 200.000đ / Trừ cả ca / Không trừ" cho Chủ bấm; Quản lý tổng chỉ xem; ngày còn ca nghỉ hẳn chưa chọn thì không Chốt ngày được (trigger `bln_nh_chan`). Bài thử `flow_nh366`.
- **Cách lưu:** chưa chọn thì lý do `nghi_han`, phạt 0, trừ 0. Chủ chọn thì ghi `shift_covers.nh_chon` và đổi lý do để mọi chỗ tính tiền cũ dùng được nguyên: Phạt → Bỏ ca (200.000đ, một lần); Trừ cả ca → Nhờ QL tìm (trừ đủ giờ lịch); Không trừ → QL cho nghỉ. Bỏ chọn → về `nghi_han` 0 / 0. `app__nh_ds` liệt kê dòng `nghi_han` hoặc có `nh_chon`.
- `app_cv_approve` / `app_cv_approve_buoi` cho Ngừng làm khi duyệt (quyền `quan_ly_nhan_vien`, `stopped_at` = ngày của ca).

## Ca FULL TIME nằm hai phiếu — một ca, tính một lần (anh chọn 30/12 sau vụ 27/12; tệp 366)
- Vụ 27/12: một người FULL TIME nghỉ cả ca nhưng ca nằm hai phiếu (Chiều + Tối) nên mỗi phần được chọn lý do riêng — một phần Bỏ ca (phạt 200.000đ), phần kia Nhờ QL tìm (trừ giờ) → một ca bị tính hai kiểu.
- Nay: chọn lý do ở một phần thì phần kia (phiếu đã Hoàn thành, người đó cũng ghi nghỉ) tự theo; Bỏ ca phạt 200.000đ một lần cho cả ca; Nhờ QL tìm trừ đủ giờ cả hai phần. Dòng "FULL TIME … · phần kia: …" dưới tên người nghỉ.
- Một phiếu ghi có làm mà phiếu kia ghi nghỉ (giờ làm trùm sang phần nghỉ từ 30 phút — em tự quyết) → đỏ, máy chủ chặn duyệt tới khi sửa nhân sự một trong hai phiếu.
- Tệp 366 trả lại 3 lần phạt trùng tháng 12 (chạy thử tự hoàn tác trên máy chủ thật: chỉ 2 người đổi, 139/139 dòng bảng công còn lại không đổi; anh OK "Chạy thật, đưa lên web"). Các ca lệch / khác lý do còn lại (tháng 12) anh / Quản lý tổng chọn lại trên web. Bài thử `flow_ft366`, `kiem_tra/ft_mot_ca_366_cuc_bo.sql`.

## Đổi cơ sở gọn — sửa lỗi lúc làm (30/12)
- Khung gọn từng gửi ngầm người làm thay + x2 web tự ghép khi giữ lý do cũ → bỏ: không đổi cho nhau với ai thì chỉ giữ lý do cũ, không có "Lưu và duyệt"; người thay, x2 chọn ở bảng sau khi lưu. Bài thử `flow_dcs232`, `flow_l237` viết lại theo khung gọn.

## Chưa làm (để sau)
- Bấm Duyệt đã xác nhận định biên nhưng Đối soát lương HRM chưa tự tích "Đồng ý thiếu / thừa" theo đó.
- Các dòng gợi ý 💡 (đổi ca cho nhau, đổi cơ sở…) vẫn hiện ở ca đã duyệt.
