# Duyệt theo buổi — người thử việc chưa có tài khoản + gọn Đổi cơ sở

Ngày: 30/12/2026 · Trạng thái: **ĐANG BÀN — chưa code** (anh Tiến chốt từng ý trong chat)

Vùng khoá 2 (phần lương: đổi cơ sở, duyệt x2) — đã báo anh trong chat; chỉ đổi màn hình chọn, cách tính giờ / x2 / trừ / phạt giữ nguyên.

## Anh đã chốt (30/12)
1. Chốt ca / đối soát ca thêm được người thử việc chỉ bằng tên (đã có từ web 2026.12.30.1 — nhóm "Người ngoài / thử việc").
2. Ở **Duyệt theo buổi**, người duyệt (Chủ, Quản lý tổng — người thứ ba anh nêu dùng tài khoản Chủ, anh xác nhận 30/12, nên không phải mở thêm quyền) có nút **"Tạo tài khoản cho người này"** cạnh người thử việc chưa có tài khoản.
3. **Luôn hiện tổng số buổi đã làm mà chưa có tài khoản** (thử việc 2 ngày rồi mới có tài khoản).
4. Nút **"Đã nghỉ việc"** khi người thử việc bỏ ngang: không hiện ở danh sách chờ tạo tài khoản và danh sách chọn người nữa; buổi đã làm giữ nguyên (anh sửa chữ: không phải "Cho nghỉ").
5. Mẫu đã xem: khung vàng "Người thử việc chưa có tài khoản" ở đầu trang + nút ở dòng tên trong từng ca.
6. **Khung Sửa › Đổi cơ sở gọn lại** (anh: "đổi ca sang dài dòng vậy" → chọn "Chỉ chọn quán, Lưu"): khung chỉ còn chọn quán + Đi làm / Vẫn nghỉ + Lưu; lý do sửa tự ghi "Quản lý sửa lịch"; "Đổi với ai" thu thành một dòng chữ nhỏ bấm mới mở. Người nghỉ sang quán mới thì lý do, người làm thay, x2 chọn ngay dưới tên ở cột quán mới (4 nút như mọi người nghỉ khác).
7. **x2 luôn có lý do** (anh 30/12) → chọn **"Web tự ghi lý do"**: không phải gõ; web tự ghi từ tình huống, vd "x2 · làm hộ Hoàng (bỏ ca)", "x2 · QL yêu cầu làm thêm".
   - Hiện ở **4 chỗ** (anh chọn cả 4): ngay dưới ô x2 lúc duyệt (Duyệt theo buổi) · Bảng công + Công của tôi · Đối soát lương HRM (dòng x2 + nội dung phiếu cộng đẩy lên HRM) · thông báo cho nhân viên khi duyệt. Mẫu ảnh đã gửi anh 30/12.
   - Các kiểu lý do (em đề xuất): làm hộ <người nghỉ> (<lý do nghỉ>) · QL yêu cầu làm thêm (ngoài lịch, không thay ai) · làm hộ <người> ở quán cũ (người nghỉ đã đổi cơ sở) · khoản cộng x2 (người chuyển quán làm hộ).

## Còn đang bàn
- Thay đổi ở bước duyệt x2 (anh đang thao tác bản thử để chỉ chỗ).
- Hộp "Tạo tài khoản": cần những ô nào (mã nhân viên, cơ sở, vai trò, số điện thoại / mật khẩu).

## Đã làm trên bản thử (30/12, chưa lên web, máy chủ thật chưa có hàm)
- Khung Đổi cơ sở gọn (`duyet_buoi_sua.js`).
- Khung vàng "Người thử việc chưa có tài khoản" đầu thẻ Cần duyệt (`duyet_buoi_tv.js`): tên · số buổi · ngày / quán / ca từng buổi · nhãn "Đủ 2 buổi" · nút Tạo tài khoản (ô: mã nhân viên HRM, họ tên bỏ chữ "(thử việc)", cơ sở tích sẵn quán đã làm, số điện thoại) · nút Đã nghỉ việc (hỏi lại).
- Máy chủ giả: `app_tv_ds`, `app_tv_tao`, `app_tv_nghi` (`ca_gia.js`).

## Em tự quyết (anh sửa được)
- Hồ sơ gọn giữ nguyên mã số người trong máy (id) nên mọi ca đã làm tự thuộc về nhân viên mới; cấp bậc ban đầu "Thử việc", tên đăng nhập = mã nhân viên, mật khẩu tạm, đăng nhập lần đầu phải đổi.
- Vị trí (pha chế / chạy bàn) và các thông tin khác sửa sau ở trang Nhân viên.
- Khung liệt kê mọi người ngoài / thử việc có ca (web chưa phân biệt người ngoài thật với thử việc); người ngoài thật thì bấm Đã nghỉ việc để ẩn.
- Nút chỉ ở khung vàng đầu trang (chưa gắn vào dòng tên trong từng ca).

## Còn phải làm trước khi lên web
- Tệp SQL: `app_tv_ds`, `app_tv_tao` (đổi hồ sơ gọn thành nhân viên + tạo tài khoản qua đường cấp mật khẩu hiện có), `app_tv_nghi`.
- Bài thử phần lương (vùng khoá 2) + bài thử mới cho khung thử việc.

## Đề xuất trang Duyệt theo buổi mới (30/12 — anh: "thật dễ nhìn và đầy đủ các trường hợp") — CHỜ ANH CHỐT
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

Còn phải làm:
- **Phần 2:** Đối soát lương HRM có dòng "<người> nghỉ hẳn — chọn: Phạt 200k / Trừ cả ca / Không trừ" cho Chủ bấm. Chưa làm, chờ anh xem phần 1.
- **Máy chủ thật** (khi anh "chốt"):
  - Thêm giá trị `nghi_han` cho lý do ở `shift_covers`, với `app__cv_write` cho phạt 0 và trừ 0 tới khi Chủ chọn.
  - `app_cv_approve` / `app_cv_approve_buoi` cho Ngừng làm. Kiểm quyền `quan_ly_nhan_vien` bằng `app_can`, `stopped_at` = ngày của ca (hàm Ngừng làm hiện ghi giờ bấm).
  - Nơi lưu lựa chọn tiền của Chủ, và phần tính phạt / trừ / phiếu HRM theo lựa chọn đó.
  - Phải chạy thử tự hoàn tác và so số từng người trước – sau.
