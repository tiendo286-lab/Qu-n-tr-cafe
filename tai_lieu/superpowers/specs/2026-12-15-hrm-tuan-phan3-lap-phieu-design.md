# Đối soát HRM tuần — phần 3: máy lập phiếu cộng / trừ trên HRM + sổ các ca đã sửa (bản chờ anh Tiến duyệt)

Ngày: 15/12/2026. Trạng thái: anh đã trả lời 4 câu (15/12 tối, xem mục "Anh đã chốt"), CHỜ anh chốt cả bản rồi mới code. Thiết kế chung: `2026-12-15-doi-soat-cham-cong-tuan-design.md` (mục 5l10 của TINH_NANG_DA_CHOT).

## Mục đích
Sau khi tuần đã Chốt tuần, máy tự lập trên HRM các phiếu web đã tính (x2 người làm hộ, trừ người nghỉ), ghi lại từng phiếu vào một sổ để anh kiểm, phiếu sai thì anh bấm Hoàn lại. Anh không phải tải file phiếu rồi nạp tay vào HRM cho những phiếu này nữa.

## Anh đã chốt (15/12 tối, ô chọn)
- Máy lập hằng tuần **chỉ phiếu x2 + phiếu trừ** (và phiếu phạt ở ý dưới). Trừ âm tiền, phụ cấp thông ca, khoản nhập tay vẫn làm ở khung Cuối tháng như hiện nay.
- Phạt bỏ ca 200.000đ mà **HRM KHÔNG tự phạt** (vd người đó không có lịch trên HRM) → **máy lập phiếu phạt** (Phiếu trừ tiền, loại "Phiếu phạt"). Ca HRM đã tự phạt thì máy không lập thêm.
- Máy **hỏi Đồng ý từng tuần cho tới khi anh tích "Từ nay tự lập không cần hỏi"** (thay cách "2 tuần đầu").
- Đồng ý cho em thử thật 1 phiếu trừ 1.000đ bằng "Thêm từ Excel" rồi xoá, lúc bắt tay vào code.

## Anh nói thêm 15/12 tối — ca bị đổi / bỏ ca (đang bàn, chưa chốt)
- Anh hỏi "ca mà bị đổi thì sao". Số thật 01–15/12 (so sơ bộ theo mã + ngày): HRM tự phạt 46 lần; khớp web Bỏ ca 7; còn lại web không phạt: Tự tìm người thay 7, Quản lý đồng ý cho nghỉ 2, Nhờ quản lý tìm 2, web không ghi nghỉ 28 (đổi lịch / đổi cơ sở / quên chấm công?). Lý do: lịch HRM vẫn ghi người cũ.
- Luật anh nói: **web báo nhân viên bỏ ca → kiểm trên HRM người đó đã có lịch làm ca đó chưa.** Có lịch mà không chấm công thì HRM tự phạt **200.000đ** (anh sửa "nhầm 200k", khớp file HRM tháng 12). **HRM chưa có lịch → báo đỏ ngay.**
- Anh trả lời (2): "hrm sẽ thêm lịch cho nhân viên" → HRM chưa có lịch thì **thêm lịch ca đó cho nhân viên trên HRM** (rồi HRM tự phạt 200.000đ), thay cho máy lập phiếu phạt. Anh chọn **1: MÁY tự thêm lịch trên HRM** (như máy lập phiếu, ghi sổ để anh kiểm). Em xem trước trang lịch HRM (chỉ xem) để chắc làm được.
- Đã xem trang HRM (15/12 tối, chỉ xem, không lưu): Lịch làm việc (`/work-schedule`) là bảng theo tuần, mỗi chi nhánh; hàng = ca (vd Ca Sáng 06:45 – 12:30), cột = ngày; mỗi ô có nút "+" (cả ngày đã qua trong tuần) → khung "Xếp lịch cho Ca …" có ô tìm nhân viên, ô tích từng người, nút "Thêm nhân viên vào ca" / "Quay lại". → Máy làm được: tìm đúng chi nhánh, tuần, ca, ngày → "+" → tìm mã → tích → Thêm. Mỗi lần thêm ghi sổ; Hoàn lại = gỡ người khỏi ô đó.
- **Đã thử thật 15/12 tối (anh cho: thêm thử lịch của một quản lý):** thêm một quản lý LHP (mã NV01) vào Ca tối 17:30 – 23:00 thứ Hai 14/12 ở LHP lúc 22:46.
  - Thêm lịch: HRM lưu ngay, **không cần duyệt** (tên hiện màu xanh như lịch thường). Khung "Xếp lịch" mở ra đã **tích sẵn những người đang có lịch** ở ô đó, nút đổi tên thành "Cập nhật", và HRM lưu lại **cả danh sách người của ô** → máy phải giữ nguyên người đang tích, chỉ tích thêm đúng người; Hoàn lại = chỉ bỏ tích đúng người đó.
  - Phạt: lấy file lương ngay sau (22:48) → ngày 14/12 của người này vẫn phạt 300.000đ như trước (100.000đ đi muộn ca sáng + 200.000đ bỏ CA QUẢN LÝ CHIỀU 15:00 – 17:00 có lịch mà không chấm công). Nếu HRM phạt ngay thì phải thành 500.000đ (file tháng 12 có 4 lần một người bị 400.000đ một ngày → HRM phạt theo từng ca, không gộp theo ngày). → **HRM không tự phạt ngay khi thêm lịch cho ngày đã qua.**
  - Đã gỡ lịch thử lúc 22:51 (bỏ tích đúng người, Cập nhật) → ô về đúng 3 người như cũ. Tiền phạt của người này không đổi lúc nào.
  - Trang Bảng lương theo công ty có nút **"Tính lại lương"**.
- **Thử tiếp 15/12 23:31 – 23:36 (anh chọn "Bấm Tính lại lương"):** thêm lại lịch thử → bấm "Tính lại lương" (kỳ Tháng 12; HRM tính ngay, không hỏi lại, khoảng 30 giây, chuông báo "Đã tính toán xong lương") → xuất file: ngày 14/12 của người này **500.000đ** (thêm đúng 200.000đ cho ca vừa thêm). Gỡ lịch → tính lại lần nữa → **300.000đ** như cũ. Ô lịch về đúng 3 người.
  - → **HRM chỉ phạt ca thêm lịch sau khi bấm "Tính lại lương"**; gỡ lịch rồi tính lại thì hết phạt.
  - Tính lại lương cũng làm HRM cập nhật những thay đổi khác đang chờ: so với file 22:48 (trước khi tính lại), 4 dòng ngày · chi nhánh của 3 người khác (ngày 13 – 14/12) đổi: 3 lần phạt 200.000đ ca có lịch mà không chấm công, 1 lần phạt quên check-out 20.000đ. Không do lần thử. → **File HRM lấy khi chưa bấm tính lại có thể thiếu phạt của vài ngày gần nhất.**
  - Sau khi tính lại, trang "Lương theo ngày" có thêm nhiều dòng trống (mỗi người × mỗi chi nhánh); web đã bỏ dòng không có số → không ảnh hưởng.
  - Chuông HRM chỉ giữ 20 thông báo → đếm số thông báo "Tải xuống" có thể không tăng. Tiện ích vẫn nhận nhờ thấy ô báo nổi rồi tải lại trang; nếu không thấy thì báo lỗi và thử lại sau 1 giờ (không nhận nhầm file ngày khác vì có kiểm ngày trong đường dẫn file). Nên sửa cho chắc: nhận thông báo mới theo giờ ghi trong thông báo.
- **Chờ anh quyết:** máy có được bấm "Tính lại lương" trên HRM không — (a) trước mỗi lần lấy file (để số mới nhất), (b) sau khi thêm / gỡ lịch bỏ ca. Em đề xuất: có, chỉ cho tháng chưa Chốt tháng trên web và chưa Gửi phiếu lương trên HRM.
- Em tự quyết (anh chưa nói chỗ báo): việc máy thêm lịch hiện trong khung tuần ở Chốt tuần + sổ các ca đã sửa, cùng chỗ với phiếu; lỗi thì đỏ ở đó và ở cột "Lệch chỗ nào" của Bảng lương theo ngày.
- Đã trả lời (câu cũ): (2) HRM chưa có lịch → máy thêm lịch trên HRM (anh chọn 1); (3) chỗ báo: em tự quyết như dòng trên.
- Em đề xuất thêm (chưa chốt): phiếu trừ "Nhờ quản lý tìm" mà HRM đang tự phạt ca đó → máy chưa lập, báo đỏ (tránh trừ hai lần).

## Đã có sẵn (dùng lại, không tính lại)
- Web đã tính sẵn từng phiếu và trạng thái so với file HRM (trang Bảng lương theo ngày, chữ vàng "HRM chưa có phiếu…"): x2 = giờ x2 × lương giờ trong file HRM; trừ "Nhờ quản lý tìm" = đúng tiền phiếu x2 của người thay (người thay không x2 → trừ 150.000đ); mỗi phiếu ở chi nhánh của ca. Web đã có cách dựng file nhập phiếu theo mẫu "Thêm từ Excel" của HRM (khung Cuối tháng).
- File Báo cáo lương HRM nay tự lấy mỗi sáng (phần 2) → có lương giờ và danh sách phiếu HRM đang có.
- HRM: trang Phiếu cộng tiền và Phiếu trừ tiền cùng một cách: Thêm mới › Thêm từ Excel › chọn chi nhánh + loại phiếu › nạp file › HRM báo "Hợp lệ (n)" › Thêm. Có loại "Phiếu cộng tiền khác" và "Phiếu trừ tiền khác". Xoá: nút Xoá ở cột Thao tác › Đồng ý. (Đã thử thật nạp + xoá 1 phiếu cộng 1.000đ ngày 15/12; phiếu trừ mới xem, chưa thử nạp.)

## Cách chạy
1. Tuần đã Chốt tuần → trong thẻ của tuần đó (Duyệt theo buổi › Chốt tuần) hiện khung **"Phiếu máy lập trên HRM"**: từng phiếu — người, ngày · ca · quán, phiếu gì, số tiền, trạng thái.
2. Phiếu chưa tính được tiền (thiếu lương giờ, mã không có trên HRM) → máy **bỏ qua**, ghi rõ lý do, anh tự lập như cũ.
3. **Chủ bấm "Đồng ý cho máy lập n phiếu"** (hoặc đã tích "Từ nay tự lập không cần hỏi") → trong vòng 15 phút máy ở quán (Chrome có tiện ích) lập trên HRM: mỗi chi nhánh một file phiếu cộng, một file phiếu trừ, nạp bằng "Thêm từ Excel". HRM phải báo **Hợp lệ đúng n dòng, 0 dòng lỗi** thì mới bấm Thêm; khác đi thì huỷ, không lưu, báo lỗi.
4. Ghi chú mỗi phiếu = như file cuối tháng hiện nay, thêm mã sổ ở cuối (vd "x2 5,75 giờ ca Sáng 08/12, làm thay … · M123") để tìm đúng phiếu khi Hoàn lại và để biết phiếu do máy lập.
5. Mỗi phiếu ghi vào **sổ**: lúc lập, ai đồng ý, kết quả (đã lập / lỗi). Sáng hôm sau lấy file HRM về, thấy phiếu có mã sổ → sổ ghi thêm **"đã thấy trên HRM"**; không thấy → báo đỏ.
6. **Hoàn lại** (chỉ Chủ, từng phiếu): máy tìm phiếu theo mã sổ trên HRM, bấm Xoá › Đồng ý, sổ ghi "đã hoàn lại".
7. Chủ mở lại tuần, sửa duyệt rồi chốt lại → web so danh sách mới với sổ: phiếu đã lập mà không còn đúng → dòng "sẽ xoá"; phiếu mới → "sẽ lập". Luôn chờ Chủ Đồng ý lại.
8. Bảng lương theo ngày, cột "Lệch chỗ nào": phiếu của tuần đã chốt không còn ô "đồng ý lập" (tránh vào file cuối tháng thành hai lần) mà ghi "Máy sẽ lập khi anh đồng ý" / "✓ Máy đã lập trên HRM 16/12 08:41" / lỗi.

## Không làm ở phần 3
- **Phạt bỏ ca HRM đã tự phạt:** máy không lập thêm; khung tuần đếm "HRM đã tự phạt n ca ✓". **Xoá phạt HRM sai** (HRM phạt mà web không phạt) để phần 4: phải tìm hiểu trên HRM cách bỏ mức phạt tự động (sửa lịch hay giải trình) trước.
- Không đổi luật x2 / trừ / phạt của web (vùng khoá 2: chỉ đọc số đã duyệt).
- Không bấm Tính lại lương / Gửi phiếu lương / Thanh toán trên HRM.

## Giới hạn an toàn
- Một lượt quá 60 phiếu → dừng, chờ anh. Lỗi một bước → dừng cả lượt, các phiếu chưa làm giữ "chờ".
- Trước khi nạp, đọc file HRM mới nhất: phiếu HRM đã có y hệt (cùng người, ngày, tiền, quán) → không lập lại. Chạy lại cùng tuần không tạo trùng.
- Quyền: Chủ + Quản lý tổng xem; **Đồng ý và Hoàn lại chỉ Chủ**.

## Phần máy chủ (tệp mới, số lấy lúc chạy)
- Bảng sổ `hrm_sua_so` (tuần, khoá phiếu, loại, người, ngày, ca, quán, số tiền, ghi chú, mã sổ, trạng thái chờ / đã lập / đã thấy / lỗi / sẽ xoá / đã hoàn lại, lúc, ai đồng ý, lỗi). Không cấp quyền thẳng cho web; đọc / ghi qua hàm `app_hrm_so*`.
- `hrm_tuan` thêm cột ai / lúc Đồng ý. Hàm Đồng ý chỉ Chủ; tiện ích ghi sổ qua thẻ Milano đã đăng nhập.

## Cách đã cân nhắc
1. **Máy nạp phiếu bằng "Thêm từ Excel" trên trang HRM** (chọn): dùng đúng file web đã dựng, mỗi chi nhánh 1–2 lần nạp, HRM tự kiểm "Hợp lệ". Đã thử thật được.
2. Máy bấm "Thêm thủ công" từng phiếu: chậm, nhiều ô, dễ chọn nhầm người. Bỏ.
3. Gọi thẳng máy chủ HRM: bị chặn (mã đăng nhập ẩn). Bỏ.

## Còn cần thử thật trước khi đưa lên
- Nạp 1 phiếu **trừ** 1.000đ bằng "Thêm từ Excel" rồi xoá (như đã làm với phiếu cộng) — cần anh cho phép.
