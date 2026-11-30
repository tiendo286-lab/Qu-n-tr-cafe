# Đổi lịch giữa hai cơ sở, rồi nghỉ nhờ người thay (30/11/2026)

Trạng thái: ANH TIẾN DUYỆT 30/11/2026. Mẫu bấm thử anh đã "chốt" 30/11: https://claude.ai/artifact/XkPo5dJQWXcQ3nQ6ZwwAqf (bản 2). Mẫu là chuẩn về bố cục; luật thì theo bản này và `TINH_NANG_DA_CHOT.md`.

## Ý định
Có buổi ba người dính nhau: A nghỉ và nhờ B; quản lý điều C từ quán khác về thay A; B sang quán của C lấp chỗ. Ví dụ sáng 8/11: A (LHP) nghỉ nhờ B, C từ ĐK về LHP, B làm ở ĐK. Web hiện không ghi được: người thay phải làm cùng quán với người nghỉ, nên B bị ghi "quản lý không xếp đủ lịch" và A bị ghi người thay là C. Tháng 11 có khoảng 12 buổi như vậy.

## Anh đã chốt (30/11)
1. Tách thành hai việc: **đổi lịch A ⇄ C** giữa hai quán, ghi "Quản lý sửa lịch"; C ở quán mới là đi làm bình thường (không nghỉ, không trừ, không x2). Sau đó **A hiện nghỉ ở quán của C, nhờ B làm**, có ô x2 cho B ngay trong khung.
2. x2 của B: có ô, tự tích như mọi người làm thay. Không đổi quy tắc tiền nào.
3. Làm hai đợt: **đợt 1 (bản này)** sau ca, ở tab Duyệt theo buổi; đợt 2 đổi lịch nhanh trước ca, thiết kế riêng sau.
4. Ca cũ tháng 11: web liệt kê cả buổi đã duyệt để anh xem và ghi lại từng buổi (trước 5/12).

## Em tự quyết (anh thấy sai thì bảo)
- Lịch tuần của hai người cũng đổi theo (cả bản nhân viên xem), để trang lịch, bảng công, giờ trừ "Nhờ QL tìm" khớp nhau. Không gửi thông báo "lịch đổi" cho ca đã qua.
- Lý do nghỉ của A mặc định "Tự tìm người thay", đổi được sang ba lý do kia. Bỏ ca vẫn chọn được người nhận ca và x2 (quy định 12/11).
- Có hộp 💡 gợi ý khi web thấy đủ ba người; chỉ mở khung điền sẵn, không tự đổi.
- Ở cột quán cũ, người đã đổi lịch hiện một dòng mờ "Lịch đã đổi về X". Nhãn tím theo người sửa: "CHỦ SỬA LỊCH" / "QLT SỬA LỊCH", bấm thấy trước → sau.
- Chỉ Chủ / Quản lý tổng làm được (như cả tab này).

## Không làm
- Không đổi cách tính giờ, x2, trừ, phạt, quyền, vùng khoá tiền đối soát. Không đổi tab cũ, trang đối soát ca, phiếu chốt ca.
- Không tự sửa buổi cũ nào. Không làm phần trước ca (đợt 2).
- Nút Đổi cơ sở hiện có (người sang quán khác và CÓ đi làm) giữ nguyên đường lưu cũ.

## Cách làm đã cân nhắc
- **A (chọn): một hàm máy chủ mới làm trọn trong một giao dịch**: đổi lịch tuần, sửa danh sách người ở hai phiếu, ghi lý do nghỉ + người thay + x2, ghi lịch sử. Hỏng chỗ nào thì không đổi gì.
- B: làm ở giao diện bằng các lần lưu sẵn có (như Đổi cơ sở). Không cần tệp máy chủ, nhưng 3–4 lần lưu nối nhau, dễ dở dang, và không đổi được lịch tuần.
- C: không đổi lịch, chỉ ghi "mối nối" A–B khác quán rồi dạy các hàm nghỉ / chuyển quán hiểu. Đụng nhiều luật đang chạy (tệp 228). Không chọn.

## Máy chủ — tệp `231_doi_lich_nho_thay.sql` (xem sổ tệp trước khi đặt số; chạy lại nhiều lần không sao)
1. Bảng `cv_doi_lich(id, work_date, shift, a_emp, a_from_report, c_emp, c_from_report, by_account, at, reason, before jsonb)`; RLS bật, không cấp quyền. `before` = lịch và danh sách người hai phiếu trước khi đổi (để hoàn lại bằng tay nếu cần).
2. `app_cv_doi_lich(p_report_a bigint, p_a bigint, p_report_c bigint, p_c bigint, p_nghi jsonb, p_reason text)`:
   - Kiểm: `app__need('doi_soat')` + `app__cv_approve_can()`; hai phiếu cùng ngày, cùng ca, khác quán, đều `hoan_thanh`; tháng còn mở (`app__cv_open`); A là người trong lịch của phiếu A và không làm; C là người trong lịch của phiếu C, không làm ở đó, và có làm ngoài lịch ở phiếu A; không ai đã nhận lương tiền mặt trong ca (`cash_paid`); lý do sửa bắt buộc.
   - Lịch tuần: dòng của A (đúng tuần, thứ, ca) đổi `branch_id` sang quán C và ngược lại, cả `weekly_schedule_entries` lẫn `schedule_published`; không có dòng (ca FULL TIME nằm phiếu khác, lịch đã sửa tay) thì báo lỗi rõ, không đoán.
   - Phiếu A: bỏ A; C thành `source = lich`, giữ giờ. Phiếu C: bỏ C; thêm A `source = lich`, không làm, `absent_reason` theo lý do. Ghi qua đúng đường sửa nhân sự đang có (để nhật ký `shift_recon_log`, kiểm trùng giờ tệp 227, và ca đã Hoàn thành vẫn Hoàn thành như tệp 226) — không viết đường ghi riêng.
   - Dòng nghỉ đã có của A ở phiếu A (kể cả đã duyệt) được bỏ; dòng khác của phiếu A giữ nguyên. Ở phiếu C ghi lý do của A qua `app__cv_write` kiểu từng người: `p_nghi` = `{reason, helpers: [{helper_id, x2}]}`; người thay phải đang làm ở phiếu C. `p_nghi` rỗng = chỉ đổi lịch.
   - Không tự duyệt. Giao diện gọi duyệt ca như cũ khi bấm "Lưu và duyệt".
3. `app_cv_goi_y_doi_lich(p_month text)` (chỉ đọc): các buổi có A nghỉ thật ở quán Y (không làm đâu buổi đó), C lịch quán X làm ngoài lịch ở Y, và X có người ngoài lịch B không có lịch nơi khác buổi đó. Trả ngày, ca, hai phiếu, A, C, danh sách B, và phiếu nào đã duyệt.
4. `app_cv_nhan` (tệp 229): thêm nhãn "sửa lịch" lấy từ `cv_doi_lich`. Dòng cuối ghi `app_migrations`.

## Giao diện (tab Duyệt theo buổi)
- Khung Sửa, nút **Đổi cơ sở**: sau khi chọn quán và "đổi lịch với ai", thêm lựa chọn **Có đi làm** (đường cũ) / **Nghỉ, nhờ người làm thay** (mới). Nhánh mới hiện bốn lý do, ô chọn người thay trong số người đang làm ở quán kia (ưu tiên người ngoài lịch), ô x2, khung kết quả ba dòng, Lý do sửa (điền sẵn "Quản lý sửa lịch"), Lưu, Lưu và duyệt.
- Hộp 💡 gợi ý ở buổi đang mở; nút "Đúng, mở khung điền sẵn" / "Không phải".
- Mục **Buổi cần xem lại** (tháng đang xem): hai nhóm Đã duyệt / Chưa duyệt từ `app_cv_goi_y_doi_lich`, nút Mở tới đúng buổi. Buổi đã ghi lại thì tự rời danh sách.
- Dòng mờ và nhãn tím như mục "Em tự quyết". Điện thoại 390px không tràn ngang.

## Vùng khoá
Không sửa hàm vùng khoá. Có đi qua đường sửa nhân sự của ca (đã có) nên vẫn chạy bộ bài vùng khoá trước khi đưa lên.

## Kiểm tra trước khi đưa lên
- Máy thử: tệp 231 chạy hai lần; ca 8/11 dựng lại → sau khi gọi hàm: LHP không còn ai nghỉ, ĐK có A nghỉ + B thay, bảng công ba người đúng (A một ca nghỉ không trừ; C giờ thường; B giờ thường hoặc x2); lỗi giữa chừng không đổi gì; tháng khoá / đã nhận tiền mặt bị chặn; Nhờ QL tìm trừ đúng giờ ca ở quán mới.
- Trình duyệt: bài mới `flow_dl231` (chu, qlt, ql bị chặn; máy tính + 390px) + `flow_db229`, `flow_qt227`, `flow_x2p` + bộ vùng khoá (`flow_ql_tu_ds`, stc6, stc7, dsca).
- Máy chủ thật: chạy thử REPORT>> tự hoàn tác trên ca 8/11, so bảng công trước – sau, rồi hỏi anh mới chạy thật và đẩy web.
