# Kịch bản thử "Chốt lương theo ngày" bằng số thật tháng 12 (trên Mac)

Dùng cho phần việc 14 của kế hoạch `tai_lieu/superpowers/plans/2026-12-19-chot-luong-theo-ngay.md`: em đi hết các bước dưới,
rồi anh Tiến tự bấm thử lại trên Chrome của Mac mini. **Tệp này không ghi số tiền thật, tên thật, mã nhân viên thật** — chỉ ghi
làm gì, phải thấy gì, và kết quả đạt / chưa đạt.

## Bật web thử (em làm)

1. Chép bản sao mới từ máy chủ thật (chỉ đọc, ngoài giờ giao ca): `~/Milano_tien_ich/ban_sao/chep.sh` → phải thấy "KHỚP".
2. Lấy bản riêng và chạy 3 tệp máy chủ mới lên bản riêng (không đụng máy chủ thật):
   `~/Milano_tien_ich/ban_sao/lay.sh bln --moi`, rồi `sql_bs.sh bln` lần lượt `supabase/327_bln_ngay_khoa.sql`, `328_bln_ngay_may.sql`, `329_bln_khoan_day.sql`.
3. So bảng công từng người trước – sau 3 tệp (`kiem_tra/that/so_bang_cong.sh <bản trước> bln 2026-11 2026-12`) → mọi người khớp
   (giờ công, x2, trừ, phạt, số ca nghỉ, số ca).
4. Bật web thử: `kiem_tra/that/dung_web.sh <thư mục mới> bln` rồi mở
   `http://127.0.0.1:8942/index.html?vai=chu#/quan-ly/chot-thang/luong-ngay?thang=2026-12`.
   Đổi vai: thay `vai=chu` bằng `vai=qlt` (Quản lý tổng) hoặc `vai=ql` (Quản lý cơ sở).
5. Máy giả thay tiện ích HRM (không đụng HRM thật) — chạy ở các bước có ghi "máy giả":
   - lấy file như lượt 08:30: `may_gia.py --web http://127.0.0.1:8942 --chi-lay` (bản sao mới phải chạy lần này trước);
   - một lượt việc máy: `may_gia.py --web http://127.0.0.1:8942 [--loi <mã việc>]`;
   - HRM đổi số sau chốt: `may_gia.py --web http://127.0.0.1:8942 --chi-lay --doi <mã>:<ngày>:<cơ sở>:<tiền>`.

## Các bước — làm gì, phải thấy gì

| # | Làm | Phải thấy | Kết quả |
|---|---|---|---|
| a | Mở thẻ **Theo ngày** | Dải ngày tháng 12 có các trạng thái ⚪ Chờ duyệt · 🟠 Cần xử lý · 🔵 Sẵn sàng chốt · 🔒 Đã chốt · ✅ Khớp · 🔴 HRM đổi sau chốt. Trạng thái nào chưa có thì ghi vì sao. | Đạt (19/12, bản sao riêng của em). Có 🔒 · 🔴 · 🟠 · ✅ · ⚪ trên dải; ⚪ ở các ngày còn buổi chưa duyệt / chưa qua; 🔵 thấy ở một ngày lúc đã chọn hết, trước khi bấm Chốt. |
| b | Mở một ngày 🟠. Chọn mỗi loại nút cam có trên số thật; bỏ tích một việc tím; bấm **Chốt ngày** | Chọn xong hiện "✓ cách đã chọn" + Hoàn tác; ô tím bỏ tích được; hết chỗ cam thì nút Chốt ngày sáng; chốt xong ngày thành 🔒, mọi nút chọn khoá. | Đạt ở 2 ngày. Mọi loại nút cam có trên số thật đều chọn được, hiện ✓ + Hoàn tác; bỏ tích một việc máy được; chốt xong 🔒, nút khoá. Tìm ra 4 lỗi, đã sửa (xem mục dưới). |
| c | Máy giả chạy một lượt, cho một việc báo lỗi; Chủ bấm **Thử lại**, máy giả chạy lại | Lịch sử sửa HRM của ngày có dòng "xong" và dòng "lỗi"; sau Thử lại việc đó xong; có nút **Kiểm tra**. | Đạt. Một việc lỗi → "Việc máy lỗi (1) · Thử lại"; Thử lại → việc về hàng chờ, máy làm xong; lịch sử có dòng xong và dòng lỗi. |
| d | Bấm **Kiểm tra**; máy giả chỉ lấy file | Ngày thành ✅ Khớp. | Đạt. Kiểm tra + máy lấy file → ngày ✅ Khớp (sau khi giả anh tự sửa dòng "Anh tự làm trên HRM"). |
| e | Máy giả giả HRM phạt lại một dòng của ngày đã khớp | Ngày thành 🔴; Chủ có thông báo; khối đỏ "HRM đổi sau chốt" có **Cho máy sửa lại theo số đã chốt**. Bấm nút đó, máy giả chạy → dòng "✓ Khớp lại", có Lịch sử HRM ca này. | Đạt. HRM phạt lại dòng máy đã gỡ → 🔴, lịch sử ghi "Đã báo 2 Chủ" (bản sao chỉ ghi, không gửi ra ngoài); Cho máy sửa lại → máy gỡ lại → "✓ Khớp lại", có Lịch sử HRM ca này. |
| f | Chủ bấm **Mở lại ngày** (ghi lý do) → sửa nghỉ của một người ở Duyệt buổi → quay lại **Chốt ngày** | Mở lại được, sửa được; chưa mở thì sửa bị chặn với câu "Ngày DD/MM đã chốt lương…"; chốt lại xong ngày về 🔒. | Đạt (thử bằng lệnh sửa thẳng dòng nghỉ trên bản sao, tự hoàn tác — chưa bấm qua màn Duyệt buổi). Đang chốt: bị chặn đúng câu "Ngày DD/MM đã chốt lương…"; Mở lại (có lý do): sửa được, lựa chọn cũ giữ nguyên; Chốt lại → ✅, không sinh việc máy trùng. |
| g | Mở các ngày 30/11 – 06/12 | Anh chốt 19/12 "Mở khoá, chốt từng ngày": tuần Chốt tuần cũ đã mở khoá — ngày chưa chốt như mọi ngày, sửa nghỉ được; chọn từng dòng rồi Chốt ngày như ngày thường. | Đạt (19/12, thử lại sau khi đổi cách, bản sao dựng lại bằng tệp mới). Dải ngày: 01–06/12 là 🟠 Cần xử lý như mọi ngày, không còn 🔒; sửa nghỉ ở tuần đó được (bài thử máy chủ K8); ngày 06/12 dòng đã được máy gỡ lịch ở lượt thử máy thật không hiện việc mới (không làm lại); phiếu thông ca của tuần đó hiện ô tích máy lập như ngày thường (HRM chưa có phiếu nào). |
| h | Thẻ **Cuối tháng**: + Thêm khoản (tích "Đẩy lên HRM luôn") và một khoản không tích; máy giả chạy; xem bước 7; bấm **Chốt tháng** (chỉ trên bản sao) | Khoản tích: "máy sẽ lập" → "✓ đã có trên HRM"; khoản không tích: "chưa tích — chỉ nằm trên web"; bước 7 so giờ + phiếu cộng / trừ / phạt theo quán; Chốt tháng xong cả tháng khoá. | Đạt. Khoản tích: "máy sẽ lập" → "✓ đã có trên HRM"; khoản bỏ tích: việc máy tự huỷ, "chưa tích — chỉ nằm trên web" (ô "Đẩy lên HRM luôn" tích sẵn khi thêm); bước 7 so 4 thứ theo quán, đã tính khoản mới. Tháng 12 chưa Chốt được (máy chủ chỉ cho chốt tháng đã qua) → thử trên tháng 11 của bản sao: hộp hỏi liệt kê việc còn dở, chốt xong sửa nghỉ bị chặn, Mở lại (có lý do) sửa lại được. |
| i | Thẻ **Theo nhân viên** | Mở ra người còn việc đầu tiên; Còn việc có ngày bấm sang trang ngày; "Người còn việc kế tiếp ›" chạy; bảng cả tháng Web / HRM / Chênh; dải ngày; từng ca. | Đạt. Mở ra người còn việc đầu tiên; "Người còn việc kế tiếp ›", ‹ Người trước, Người sau › chạy; bảng tháng Web / HRM / Chênh, dải ngày, từng ca; bấm ngày còn việc sang đúng trang ngày; không tràn ngang. |
| j | Lặp lại với vai `qlt` và `ql` | Quản lý tổng làm được như Chủ trừ Mở lại ngày, Cho máy sửa lại ở ngày đã chốt, Chốt tháng; Quản lý cơ sở không vào được trang. | Đạt. Quản lý tổng: chọn, Chốt ngày, Anh tự sửa trên HRM như Chủ; không có Mở lại ngày, Cho máy sửa lại, Chốt tháng ("Chỉ Chủ chốt tháng"). Quản lý cơ sở: "Bạn không có quyền vào trang này". |

## Lỗi tìm ra khi thử số thật (đã sửa, có bài thử)

1. Dòng có nhiều chỗ, một chỗ chọn "Anh tự sửa trên HRM": trước lấy cách của chỗ đầu tiên nên vừa chốt đã báo đỏ — nay cả dòng là "chờ anh sửa".
2. Người đã chọn Thử việc / Nghỉ việc (không lương) mà chỗ Thiếu chấm công chọn "Anh tự sửa": trước đích ghi đủ giờ web — nay giờ = 0, chỉ bỏ phạt.
3. Dòng nghỉ có việc máy bỏ qua: trước phạt web bị cộng hai lần vào đích — nay đúng một lần.
4. Người thử việc đã ghép mã HRM: dòng nghỉ còn mã thử việc nên máy định "gỡ mọi lịch" và máy chủ từ chối Chốt ngày — nay dòng nghỉ theo mã HRM, máy gỡ đúng lịch ca nghỉ.
5. (Công cụ thử) cầu nối web thử từ chối khi trang gọi dồn lúc mở → đã nới hàng chờ.

## Ghi chú khi thử

- Chữ chấm công thiếu chỉ có 3 chữ: "Thiếu check out", "Thiếu chấm công", "Thiếu check in".
- Lela Box chỉ xem, không so.
- Việc chạy theo giờ của máy chủ và thông báo gửi ra ngoài: bản sao chỉ ghi lại, không gửi.
