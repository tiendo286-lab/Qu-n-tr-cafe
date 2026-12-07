# Chốt tháng xếp theo màu — đỏ cần xử lý, xanh đã xong (anh Tiến duyệt mẫu 07/12/2026)

Mẫu anh đã xem và bấm "duyệt": trang riêng tư "Mẫu Chốt tháng — đỏ cần xử lý, xanh đã xong" (3 khung: ① một quán đủ mọi nút · ② Tổng hợp các quán + Cài đặt · ③ Sau khi chốt). Bản này ghi lại mẫu đó để làm trên trang thật (`#/quan-ly/chot-thang`, web 2026.12.07.1).

## 1. Vì sao

Anh Tiến 07/12: "sắp xếp lại cho dễ nhìn phần nào cần xử lý hiện đỏ, phần nào xong hiện xanh" và "phải có rõ bảng tiền để t hình dung được". Hôm nay danh sách việc chia 3 nhóm, việc còn làm (ô cam nhạt) nằm lẫn với việc đã xong; các khung tiền bên dưới không nói khung nào còn việc.

## 2. Phạm vi — CHỈ GIAO DIỆN

- Chỉ sửa `docs/` (trang `pages/chot_thang.js`, `chot_thang_no.js`, phần tính thuần trong `chot_thang_tinh.js`, chữ / màu). **Không** tệp SQL, **không** đổi lệnh gọi máy chủ, cách tính số, quyền, điều kiện chặn Chốt tiền / Chốt tháng.
- Mọi nút đang có giữ nguyên lệnh và hộp của nó (Đã thu, Trừ lương, Quán chịu, Sửa, Thành nợ, ×, Thêm phiếu rút, Đã nhận tiền, Xác nhận đã đủ, Quán nghỉ, Chốt tiền, Chốt tháng, Mở lại…). Chỉ đổi chỗ đặt và màu.
- Hai vùng khoá: nút Đã thu ghi vào ca (vùng khoá 1) và Trừ lương (vùng khoá 2) ở khung Khách nợ — **không sửa mã của nút**, chỉ đổi màu dòng. Vẫn chạy bộ thử vùng khoá tiền vì trang có đụng khung này.
- Loại việc theo quy tắc 07/12: chỉ giao diện, số không đổi. Vì là trang tiền, em vẫn gửi anh ảnh trước – sau và xác nhận các số (phải rút về, lãi, số việc chặn) **giống hệt** trước khi đưa lên; anh "ok" mới đưa lên.

## 3. Các cách đã cân nhắc

| Cách | Được | Mất | Chọn |
|---|---|---|---|
| A. Sửa ngay trong trang Chốt tháng đang chạy: xếp lại danh sách việc, thêm màu cho đầu khung và từng dòng | ít mã mới, giữ mọi nút / mã bài thử, làm một đợt | phải sửa cẩn thận các bài thử dựa vào thứ tự nhóm | **✓** |
| B. Làm trang mới song song rồi chuyển | so được hai trang | gấp đôi mã, hai trang lệch nhau, phải chuyển đường dẫn | ✗ |
| C. Chỉ đổi màu (CSS), không xếp lại | nhanh nhất | việc còn làm vẫn lẫn với việc xong — không đúng điều anh muốn | ✗ |

## 4. Luật màu (dùng chung cả trang)

- **Đỏ** = còn việc phải làm. Dòng / việc chặn nút chốt có nhãn "chặn Chốt tiền" hoặc "chặn Chốt tháng".
- **Vàng** = chờ kế toán / Chủ làm (quản lý chỉ xem), hoặc chờ Chủ bấm (phiếu rút chờ nhận, Hàng kho tổng chờ xác nhận).
- **Xanh** = đã xong (gập lại ở cuối danh sách).
- **Xám** = chỉ để biết (Nợ nội bộ, phép tính).
- Không chỉ dựa vào màu: luôn có số / dấu ✓ / chữ ("Còn nợ", "Cần chọn mục"…) để người mù màu vẫn đọc được. Màu lấy đúng bảng màu web (`--off-*`, `--warn-*`, `--ok-*`).

## 5. Khung ① — một quán (thứ tự từ trên xuống)

1. **Đầu trang**: tên quán · tháng · trạng thái; 4 ô số (Doanh thu, Chi phí, Thu khác, Lãi tạm tính) như nay.
2. **Ba ô đếm**: đỏ "N việc cần xử lý" (dòng nhỏ: "k việc đang khoá nút Chốt tiền"), vàng "N chờ kế toán / Chủ", xanh "N việc đã xong".
3. **Việc trước khi Chốt tiền** — MỘT danh sách, không chia 3 nhóm nữa:
   - thanh tiến độ (chỉ đếm việc chặn Chốt tiền như nay) + dòng hạn Chốt tiền (vàng; quá hạn thì đỏ).
   - CẦN XỬ LÝ: việc chưa xong, việc chặn trước, rồi việc nên làm (`nhac`); mỗi việc ô số đỏ, tên, một dòng chữ, nút đỏ "Xử lý ›", bấm mở ra chi tiết (danh sách ca / khoản như nay) + "Xong khi".
   - CHỜ KẾ TOÁN / CHỦ: việc `cho` (vàng).
   - "Đã xong N việc — bấm để xem" (xanh, gập).
   - Gộp khung "Còn thiếu để chốt tháng" vào đây: dòng nào trùng việc đã có (ca chưa đối soát, nợ khách, chưa chọn mục, ca thiếu phiếu, phiếu rút chờ Chủ, lệch chờ xử lý) thì không hiện lần hai; dòng chỉ chặn Chốt tháng (vd khoản Quỹ ngoài chưa chia hết, ca dư "Để sau") thành việc đỏ có nhãn "chặn Chốt tháng". Công cụ tích ca + "Tích hết / Quán nghỉ / Ghi lý do…" nằm trong việc "Phiếu chốt ca" khi mở ra. "Quán chưa mở cả tháng" / "Bỏ ghi cả tháng" giữ như nay.
   - Cuối khung: "Ca không có phiếu đã ghi lý do (n)" (Bỏ ghi) và "Nhật ký Chốt tiền (n)", gập.
4. **Đầu mỗi khung tiền có dải màu + nhãn**: đỏ "Cần xử lý · lý do ngắn", xanh "✓ Xong", xám "Để biết". Thứ tự khung **giữ nguyên** như web nay.
5. **Tiền rút về cuối tháng**: ô Tiền mặt / Tài khoản; ô chưa nhập số viền đỏ; phiếu chờ Chủ nhận nền vàng; Lệch nếu Chốt tiền bây giờ: nhãn đỏ Thiếu / Thừa, xanh Khớp.
6. **Phải rút về**: bảng **3 cột Tiền mặt · Tài khoản · Cộng** (em tự quyết, anh đã thấy trong mẫu), cùng các dòng như nay: Doanh thu, Phiếu chi, Nợ từng người lớn, Nợ lẻ (bấm xem), Lệch ca, Thu thêm trong ca, Luân chuyển / quỹ kho, Tồn đầu tháng, = Phải rút về, Đã rút giữa tháng, Rút cuối tháng (thực tế — "chưa nhập" thì đỏ), Thực tế rút về; ô **Lệch quỹ cuối tháng**: đỏ khi chưa nhập đủ hoặc lệch, xanh khi khớp.
7. **Khách nợ**: dòng còn nợ nền đỏ; khoản đã xử lý gập "✓ Khách đã trả / đã xử lý" (xanh).
8. **Nợ nội bộ** (xám) và **Luân chuyển** (xanh khi không còn gì phải làm) như nay.
9. **Bảng chi phí**: dòng "Chưa phân nhóm" và "Quán trả nhà cung cấp" đỏ; "Hàng kho tổng" vàng khi Chủ chưa xác nhận, xanh khi đã xác nhận; mục hằng tháng chưa ghi chữ đỏ + dòng "Còn thiếu".
10. **Bảng thu theo ngày**: ngày có ca chưa Hoàn thành đối soát nền đỏ + chấm ●; Thu khác theo hạng mục giữ ngay dưới.
11. **Khoản không tính**: khoản "cần chọn mục" đỏ; nhóm còn lại như nay.
12. **Kết quả và chốt**: hai ô — "Quản lý: Chốt tiền" và "Chủ: Chốt tháng" (KHÔNG ghi Bước 1 / Bước 2 — anh dặn 04/12 không chia bước), mỗi ô đỏ khi còn chặn, vàng khi đang chờ người kia, xanh khi xong; dòng chặn ghép lương; Lịch sử chốt. Quản lý vẫn chỉ thấy "Chỉ Chủ chốt tháng".
13. Số liệu chi tiết gập ở cuối như nay.

## 6. Khung ② — Tổng hợp các quán (Chủ / Quản lý tổng)

- Ba ô đếm: quán còn việc (đỏ) · đủ điều kiện chờ Chủ chốt (vàng) · đã chốt (xanh).
- "Còn thiếu để chốt" xếp quán đỏ lên đầu, mỗi quán một dòng màu.
- Bảng tổng hợp giữ cột như nay, dòng tô theo trạng thái; nút ⚙ Cài đặt như nay.
- Chữ "Chưa Chốt tiền / chờ Chủ chốt" chỉ hiện khi máy chủ đã trả thông tin đó cho từng quán; không có thì giữ chữ như nay (không gọi thêm máy chủ).

## 7. Khung ③ — sau khi chốt

- Đã Chốt tiền: khung xanh "✓ … đã Chốt tiền lúc …" + Mở lại Chốt tiền (như nay, đổi màu); danh sách việc gập thành một dòng xanh.
- Quá hạn Chốt tiền: dải đỏ.
- Đã Chốt tháng: đầu trang xanh "ĐÃ CHỐT"; "Đã xử lý lệch khi chốt"; Mở lại tháng (Chủ).

## 8. Em đã tự quyết (anh đã thấy trong mẫu)

1. Bảng Phải rút về chia 3 cột (trang cũ: một cột tổng + dòng nhỏ tiền mặt · tài khoản).
2. "Quản lý: Chốt tiền" / "Chủ: Chốt tháng", không đánh số bước.
3. Thứ tự các khung tiền giữ nguyên; chỉ danh sách việc xếp theo màu.
4. Gộp khung "Còn thiếu để chốt tháng" vào danh sách việc (mục 5.3) — không bỏ dòng nào, chỉ bỏ dòng trùng.

## 9. Không làm

- Không đổi máy chủ, không đổi điều kiện chặn, không đổi số.
- Không làm hộp mới; các hộp (Thêm khoản, Đã thu, Trừ lương, Quán chịu, Chốt tháng chọn ai chịu…) giữ nguyên.

## 10. Bài thử

- Thuần: `kiem_tra/chot_thang_tinh.mjs`, `chot_thang_mot_trang.mjs` (+ ý mới cho phần xếp đỏ / vàng / xanh).
- Trình duyệt (Chủ / Quản lý tổng / Quản lý × máy tính + 390px): `flow_ct`, `flow_ct242`, `flow_ct242b`, `flow_ct277`, `flow_ct281`, `flow_ct282`, `flow_ctnotm`, `flow_rct` + bộ vùng khoá tiền (`ds_thu/vung_khoa_tien.txt`); không tràn ngang ở 390px.
- So số: trước – sau trên bản sao máy chủ, 5 quán tháng 11: phải rút về, lãi, số việc chặn — phải giống hệt.
