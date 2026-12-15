# Đối soát HRM tuần — phần 3: máy sửa HRM cho tuần đã chốt (phiếu x2 / trừ, thêm lịch bỏ ca, tính lại lương) + sổ các việc đã sửa

Ngày: 15/12/2026. Trạng thái: **ANH ĐÃ CHỐT 15/12 23:49** ("Chốt, làm đi" — xem ảnh mẫu, làm xong gửi anh xem trước khi đưa lên web). Thiết kế chung: `2026-12-15-doi-soat-cham-cong-tuan-design.md` (mục 5l10 của TINH_NANG_DA_CHOT).

## Mục đích
Sau khi tuần đã Chốt tuần, máy tự sửa trên HRM đúng những gì web đã tính: lập phiếu x2 người làm hộ, phiếu trừ người nghỉ, thêm lịch cho ca bỏ mà HRM chưa có lịch (để HRM tự phạt), rồi bấm Tính lại lương. Mỗi việc ghi vào một sổ để anh kiểm, việc sai thì anh bấm Hoàn lại. Anh không phải tải file phiếu rồi nạp tay vào HRM cho những việc này nữa.

## Anh đã chốt (15/12 tối)
1. Hằng tuần máy lập **chỉ phiếu x2 + phiếu trừ**. Trừ âm tiền, phụ cấp thông ca, khoản nhập tay vẫn làm ở khung Cuối tháng như hiện nay.
2. **Bỏ ca** (web phạt 200.000đ): kiểm trên HRM người đó đã có lịch làm ca đó chưa. Có lịch mà không chấm công → HRM tự phạt 200.000đ (anh sửa "nhầm 200k"), máy không làm gì thêm. **HRM chưa có lịch → MÁY tự thêm lịch ca đó trên HRM** (anh chọn 1), HRM tự phạt sau khi tính lại. Thay ý cũ "máy lập phiếu phạt".
3. **Máy được bấm "Tính lại lương" trên HRM**: trước mỗi lần lấy file (kể cả lượt 08:30 hằng ngày của phần 2) và sau khi thêm / gỡ lịch, lập / xoá phiếu. Chỉ cho tháng chưa Chốt tháng trên web và HRM chưa Gửi phiếu lương.
4. Máy **hỏi Đồng ý từng tuần cho tới khi anh tích "Từ nay tự lập không cần hỏi"**.
5. Cho em thử thật 1 phiếu trừ 1.000đ bằng "Thêm từ Excel" rồi xoá, lúc bắt tay vào code.
6. (23:49) Người nghỉ **"Nhờ quản lý tìm" mà HRM đã tự phạt ca đó** (lịch HRM vẫn ghi người nghỉ): **giữ nguyên phạt HRM, không lập phiếu trừ; máy lập phiếu cộng phần chênh** = mức HRM đã phạt ca đó − tiền trừ của web (vd HRM phạt 200.000đ, web trừ 115.000đ → cộng 85.000đ; người đó mất đúng 115.000đ như web). Anh chọn "Chỉ cộng phần chênh" thay cho "cộng bù 200.000đ + trừ 115.000đ".

## Đã thử thật trên HRM (15/12 tối, đã hoàn lại hết)
- **Phiếu cộng** 1.000đ nạp bằng "Thêm từ Excel" rồi xoá: được. Phiếu trừ mới xem, chưa nạp thử.
- **Thêm lịch** (anh cho: thêm thử lịch của một quản lý; một quản lý LHP mã NV01, Ca tối 17:30 – 23:00 thứ Hai 14/12 ở LHP):
  - HRM lưu ngay, **không cần duyệt** (tên hiện màu xanh như lịch thường).
  - Trang Lịch làm việc (`/work-schedule`): bảng theo tuần, mỗi chi nhánh; hàng = ca (vd Ca Sáng 06:45 – 12:30), cột = ngày; mỗi ô có nút "+" (cả ngày đã qua) → khung "Xếp lịch cho Ca … / Thứ … – ngày" có ô tìm nhân viên và ô tích từng người. Khung mở ra đã **tích sẵn những người đang có lịch** ở ô đó, nút lưu đổi tên thành "Cập nhật", và HRM lưu lại **cả danh sách người của ô** → máy phải giữ nguyên người đang tích, chỉ tích thêm đúng người; Hoàn lại = chỉ bỏ tích đúng người đó.
- **Phạt chỉ có sau khi bấm "Tính lại lương":** lấy file ngay sau khi thêm lịch → ngày 14/12 của người này vẫn 300.000đ (100.000đ đi muộn ca sáng + 200.000đ bỏ CA QUẢN LÝ CHIỀU có lịch mà không chấm công). Bấm "Tính lại lương" (kỳ Tháng 12; HRM tính ngay, không hỏi lại, khoảng 30 giây, chuông báo "Đã tính toán xong lương") → **500.000đ**. Gỡ lịch + tính lại → **300.000đ** như cũ. HRM phạt theo từng ca (file tháng 12 có 4 lần một người bị 400.000đ một ngày).
- **Tính lại lương cập nhật cả việc khác đang chờ:** so với file trước khi tính lại, 4 dòng ngày · chi nhánh của 3 người khác (13 – 14/12) đổi: 3 lần phạt 200.000đ ca có lịch không chấm công, 1 lần phạt quên check-out 20.000đ. Không do lần thử. → File HRM lấy khi chưa tính lại có thể thiếu phạt của vài ngày gần nhất (lý do anh chốt ý 3).
- Sau khi tính lại, trang "Lương theo ngày" có thêm nhiều dòng trống (mỗi người × mỗi chi nhánh); web đã bỏ dòng không có số → không ảnh hưởng.
- Chuông HRM chỉ giữ 20 thông báo → đếm số thông báo "Tải xuống" có thể không tăng. Tiện ích hiện vẫn nhận nhờ thấy ô báo nổi rồi tải lại trang; không thấy thì báo lỗi, thử lại sau 1 giờ (không nhận nhầm file ngày khác vì kiểm ngày trong đường dẫn file). Sửa trong phần 3: nhận thông báo mới theo giờ ghi trong thông báo.

## Đã có sẵn (dùng lại, không tính lại)
- Web đã tính sẵn từng phiếu và trạng thái so với file HRM (trang Bảng lương theo ngày, chữ vàng "HRM chưa có phiếu…"): x2 = giờ x2 × lương giờ trong file HRM; trừ "Nhờ quản lý tìm" = đúng tiền phiếu x2 của người thay (người thay không x2 → trừ 150.000đ); mỗi phiếu ở chi nhánh của ca. Phạt bỏ ca: web so với mức HRM tự phạt của ngày · chi nhánh (`phatQuen`). Web đã có cách dựng file nhập phiếu theo mẫu "Thêm từ Excel" của HRM (khung Cuối tháng).
- Ca web ↔ hàng ca HRM: web Sáng / Chiều / Tối = khung 06:45 – 12:30 · 12:30 – 17:30 · 17:30 – 23:00, đúng giờ các hàng "Ca Sáng", "Ca chiều", "Ca tối" của HRM. Cơ sở web ↔ chi nhánh HRM: bảng `HRM_CS` web đang dùng.
- File Báo cáo lương HRM tự lấy mỗi sáng (phần 2) → có lương giờ, danh sách phiếu HRM đang có, mức phạt từng ngày.

## Cách chạy
1. Tuần đã Chốt tuần → trong thẻ của tuần đó (Duyệt theo buổi › Chốt tuần) hiện khung **"Máy sửa trên HRM"**: từng việc — người, ngày · ca · quán, việc gì (phiếu cộng / phiếu trừ / thêm lịch), số tiền, trạng thái.
2. Việc chưa làm được thì máy **bỏ qua**, ghi rõ lý do, anh tự làm như cũ: thiếu lương giờ, mã không có trên HRM, không tìm được hàng ca HRM khớp, HRM có chấm công đúng ca web ghi bỏ ca (hai bên khác nhau — anh xem).
3. **Chủ bấm "Đồng ý cho máy lập n phiếu + thêm m lịch"** (hoặc đã tích "Từ nay tự lập không cần hỏi") → trong vòng 15 phút máy ở quán (Chrome có tiện ích) làm lần lượt:
   a. **Thêm lịch** từng ca bỏ: mở Lịch làm việc đúng chi nhánh, tuần, hàng ca, ngày → "+" → kiểm khung đúng ca / ngày → người đó đã có lịch thì không thêm (ghi "HRM đã có lịch") → chưa thì tích thêm đúng người, kiểm số người tích = trước + 1 → Cập nhật → tải lại trang, kiểm ô có đúng người cũ + người mới.
   b. **Lập phiếu**: mỗi chi nhánh một file phiếu cộng, một file phiếu trừ, nạp bằng "Thêm từ Excel". HRM phải báo **Hợp lệ đúng n dòng, 0 dòng lỗi** thì mới bấm Thêm; khác đi thì huỷ, không lưu, báo lỗi.
   c. **Tính lại lương** tháng của tuần (đúng kỳ "Tháng MM năm YYYY"), chờ xong.
   d. **Lấy file HRM mới** và nạp vào web như phần 2 → so với sổ.
4. Ghi chú mỗi phiếu = như file cuối tháng hiện nay, thêm mã sổ ở cuối (vd "x2 5,75 giờ ca Sáng 08/12, làm thay … · M123") để tìm đúng phiếu khi Hoàn lại và để biết phiếu do máy lập.
5. Mỗi việc ghi vào **sổ**: lúc làm, ai đồng ý, kết quả (đã làm / lỗi). Sau bước 3d: thấy phiếu có mã sổ, hoặc mức HRM tự phạt ngày · chi nhánh đã có thêm 200.000đ cho ca vừa thêm lịch → sổ ghi **"đã thấy trên HRM"**; không thấy → báo đỏ.
6. **Hoàn lại** (chỉ Chủ, từng việc): phiếu → máy tìm phiếu theo mã sổ trên HRM, bấm Xoá › Đồng ý; lịch → bỏ tích đúng người khỏi ô đó (giữ người khác), Cập nhật. Xong bấm Tính lại lương, lấy file kiểm; sổ ghi "đã hoàn lại".
7. Chủ mở lại tuần, sửa duyệt rồi chốt lại → web so danh sách mới với sổ: việc đã làm mà không còn đúng → dòng "sẽ xoá / sẽ gỡ lịch"; việc mới → "sẽ làm". Luôn chờ Chủ Đồng ý lại.
8. Bảng lương theo ngày, cột "Lệch chỗ nào": phiếu của tuần đã chốt không còn ô "đồng ý lập" (tránh vào file cuối tháng thành hai lần) mà ghi "Máy sẽ lập khi anh đồng ý" / "✓ Máy đã lập trên HRM 16/12 08:41" / lỗi; bỏ ca HRM chưa có lịch: "Máy sẽ thêm lịch khi anh đồng ý" / "✓ Máy đã thêm lịch … · HRM đã phạt 200.000đ".
9. **Lượt lấy file hằng ngày (phần 2)** thêm bước bấm Tính lại lương trước khi Xuất (cùng điều kiện ở ý 3 "Anh đã chốt"); không đủ điều kiện thì vẫn lấy file, không tính lại, ghi rõ ở dòng trạng thái tiện ích.

## Em tự quyết (anh chưa nói, theo cách web đang làm)
- Chỗ báo: việc máy làm hiện trong khung tuần ở Chốt tuần + sổ, cùng chỗ với phiếu; lỗi thì đỏ ở đó và ở cột "Lệch chỗ nào" của Bảng lương theo ngày.
- Thêm lịch vào hàng ca thường cùng tên (Ca Sáng / Ca chiều / Ca tối) của chi nhánh ca đó; chi nhánh không có hàng khớp giờ → bỏ qua, báo đỏ.
- Điều kiện "HRM chưa Gửi phiếu lương": máy đọc cột trạng thái ở trang Bảng lương theo công ty; có người "Đã gửi phiếu lương" trở lên → không tính lại, không sửa, báo.

- Phần chênh ở ý 6 "Anh đã chốt": tiền trừ web lớn hơn mức HRM phạt → máy lập **phiếu trừ phần thiếu**; bằng nhau → không lập, ghi "HRM phạt đúng bằng tiền trừ". Ghi chú phiếu nói rõ cả hai số (vd "bù phạt HRM 200.000đ ca Sáng 08/12, web trừ 115.000đ (x2 người thay) · M123").
- Biết "HRM đã tự phạt ca đó": mức HRM tự phạt của ngày · chi nhánh (`phatQuen`) sau khi trừ phần đã gán cho các ca bỏ khác cùng ngày của người đó; mỗi ca tối đa một mức phạt.

## Không làm ở phần 3
- **Xoá phạt HRM sai** (HRM phạt mà web không phạt: tự tìm người thay, đổi lịch, đổi cơ sở…) → phần 4: anh chốt luật trước (cách có thể: gỡ lịch người cũ + tính lại như đã thử, hoặc phiếu cộng bù như ý 6 — anh chưa hiểu câu hỏi 23:49, hỏi lại bằng ví dụ khi làm phần 4).
- Không đổi luật x2 / trừ / phạt của web (vùng khoá 2: chỉ đọc số đã duyệt).
- Không bấm Gửi phiếu lương / Thanh toán lương / Huỷ gửi / Tính lương tháng 13 trên HRM.

## Giới hạn an toàn
- Một lượt quá 60 việc (phiếu + lịch) → dừng, chờ anh. Lỗi một bước → dừng cả lượt, các việc chưa làm giữ "chờ".
- Thêm lịch chỉ cho ngày thuộc tuần đã chốt; không bao giờ bỏ tích người khác (kiểm số người trước / sau; khác → bấm Quay lại, không lưu).
- Trước khi làm, đọc file HRM mới nhất (sau Tính lại lương): phiếu HRM đã có y hệt (cùng người, ngày, tiền, quán) → không lập lại; ca HRM đã phạt → không thêm lịch. Chạy lại cùng tuần không tạo trùng.
- Tính lại lương chỉ cho tháng chưa Chốt tháng trên web và HRM chưa Gửi phiếu lương.
- Quyền: Chủ + Quản lý tổng xem; **Đồng ý và Hoàn lại chỉ Chủ**.

## Phần máy chủ (tệp mới, số lấy lúc chạy)
- Bảng sổ `hrm_sua_so` (tuần, khoá việc, loại phiếu cộng / phiếu trừ / lịch / tính lại, người, ngày, ca, quán, số tiền, ghi chú, mã sổ, trạng thái chờ / đã làm / đã thấy / lỗi / sẽ xoá / đã hoàn lại, lúc, ai đồng ý, lỗi). Không cấp quyền thẳng cho web; đọc / ghi qua hàm `app_hrm_so*`.
- `hrm_tuan` thêm cột ai / lúc Đồng ý, cờ "Từ nay tự lập". Hàm Đồng ý chỉ Chủ; tiện ích ghi sổ qua thẻ Milano đã đăng nhập.

## Cách đã cân nhắc
1. **Máy nạp phiếu bằng "Thêm từ Excel" trên trang HRM** (chọn): dùng đúng file web đã dựng, mỗi chi nhánh 1–2 lần nạp, HRM tự kiểm "Hợp lệ". Đã thử thật được.
2. Máy bấm "Thêm thủ công" từng phiếu: chậm, nhiều ô, dễ chọn nhầm người. Bỏ.
3. Gọi thẳng máy chủ HRM: bị chặn (mã đăng nhập ẩn). Bỏ.
4. Bỏ ca HRM chưa có lịch: **thêm lịch** (anh chọn) thay vì lập phiếu phạt — lịch HRM đúng người, HRM tự phạt theo luật của HRM; đổi lại phải bấm Tính lại lương mới thấy phạt.

## Đã thử thật bằng lệnh của tiện ích (16/12 rạng sáng, đã hoàn lại hết)
- **Mọi ô lọc của HRM chỉ có tác dụng khi bấm "Lọc"** (trang phiếu, Lịch làm việc, Bảng lương theo công ty): chọn chi nhánh khác mà chưa bấm Lọc thì bảng vẫn là chi nhánh cũ → máy luôn bấm Lọc và kiểm cột chi nhánh từng dòng.
- **HRM bắt buộc cột Email NV** khi "Thêm từ Excel": file chỉ có mã → "Lỗi (1): Email NV không được để trống", máy không lập (đúng chặn). File lương HRM không có email → máy đọc trang **Danh sách nhân viên** của HRM (email nằm dưới tên, đọc ~4 giây cho cả danh sách), web điền email + họ tên như HRM vào file. Người chưa có email trên HRM thì file đó báo lỗi, không lập.
- **Phiếu trừ 1.000đ** (mã NV01, LHP, ngày 15/12, loại "Phiếu trừ tiền khác", ghi chú kết thúc "· M0") bằng lệnh máy: HRM báo "Hợp lệ (1)", nút cuối "Thêm phiếu trừ tiền" → lập được, trang phiếu có đúng 1 phiếu M0 → bấm "Tính lại lương" (~40 giây) → lấy file: trang "Phiếu cộng tiền, trừ tiền" có phiếu M0, bộ đọc file của web nhận là "đã thấy trên HRM" → lệnh xoá của máy xoá được (Xoá › Đồng ý), trang còn 0 phiếu M0 → tính lại + lấy file: hết phiếu, Thực nhận của người đó tăng lại đúng 1.000đ.
- **Tính lại lương** bằng lệnh máy 2 lần: đọc đủ 64 dòng "Chưa gửi phiếu lương" rồi mới bấm; khung tiến độ tắt sau ~40 giây.
- Chỉ xem (không lưu): thêm lịch Ca tối Đông Khê 08/12 — tìm đúng 1 người theo mã trong khung Xếp lịch (51 người cả công ty), đóng khung không lưu.

## Còn cần thử thật
- Lệnh thêm / gỡ lịch của máy (lưu thật) — **chờ anh cho phép lại** (15/12 em đã thử bằng tay, chưa thử bằng lệnh máy).
