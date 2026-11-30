# Tab Duyệt theo buổi: Cần duyệt · Tổng quan · Lịch sử (30/11/2026)

Trạng thái: ANH TIẾN DUYỆT 30/11/2026 ("duyệt, 1 tab mới, 2 được"). Đổi nhỏ khi làm: số Theo người lấy từ `app_bang_cong` (không cần hàm mới); nhãn + định biên của ngày chung một hàm `app_cv_buoi`; người TRONG lịch không có nút Bỏ khỏi ca; Lý do sửa chỉ bắt buộc khi đổi nhân sự. Mẫu bấm thử đã duyệt từng phần: https://claude.ai/artifact/8ncUPsAewn8iJMtjrubZs4 (bản 11). Mẫu là chuẩn về bố cục; chỗ nào bản này nói khác thì theo bản này.

## Ý định
Chủ và Quản lý tổng làm hết việc nghỉ / làm thay ở một tab: thấy ngay còn gì phải duyệt, xem được cả tháng, biết ai đã đụng vào ca sau khi chốt, tra lại đã duyệt gì, và biết ca nào thiếu / thừa người.

## Anh đã chốt
1. Ba nút đầu tab: **Cần duyệt · Tổng quan · Lịch sử đã duyệt**; hàng chọn quán (Cả bốn cơ sở · LHP · ĐK · HS · LL · LLB nếu có ca) kèm số ca chờ, áp cho cả ba phần.
2. **Giống giao diện cũ:** bảng theo ca, mỗi quán một cột, màu theo người, nút lý do dưới tên, Sửa, + Thêm người, Duyệt ca này, Duyệt cả buổi, Sửa lại.
3. Tổng quan đủ ba cách xem (Cả tháng · Theo ngày · Theo người) và thêm **Định biên**.
4. **Nhãn theo người sửa** (viền tím): CHỦ / QLT / QL + THÊM / SỬA / BỎ cho mọi lần sửa nhân sự sau khi chốt ca; **NGOÀI LỊCH** (viền xanh ngọc) cho người ghi từ phiếu chốt ca. Bấm nhãn thấy trước → sau, ai, lúc nào, lý do.
5. **Khung Sửa đủ tính năng**, mở ngay dưới tên: Đi làm / Nghỉ làm / Đổi cơ sở, giờ, bốn lý do, nhiều người thay, x2, Bỏ khỏi ca, Lưu, Lưu và duyệt. Lý do sửa bắt buộc.
6. **Định biên tổng** (không chia Pha chế / Chạy bàn). Chỉ để nhìn, không chặn gì.
7. **Quản lý cơ sở không cần xem** → tab vẫn chỉ Chủ / Quản lý tổng; trang đối soát ca của quản lý không đổi.
8. **Bỏ Đổi ca, thay bằng Đổi cơ sở** (anh Tiến 30/11; 39 / 40 lần Đổi ca tháng 11 thật ra là hai quán cùng buổi). Chọn cơ sở, giờ, tuỳ chọn đổi với ai. Không tính nghỉ, không trừ, không x2, khỏi duyệt; lưu một lần ở cả hai quán. Dòng Đổi ca cũ giữ nguyên, hiện "Đổi ca (cũ)". Chỉ đổi ở tab này; lý do `doi_ca` trên máy chủ, tab cũ và trang đối soát ca chưa đụng.
9. Sửa nhân sự ca đã Hoàn thành đối soát → ca vẫn Hoàn thành (chốt 30/11, tệp 226 — giữ nguyên).

## Không làm
- Không đổi cách tính giờ, x2, trừ, phạt, bảng công, quyền, vùng khoá tiền đối soát.
- Không sửa hàm `app_cv_*`, `app_ca_recon_*` đang chạy. Không bỏ tab cũ Nghỉ & làm thay (chờ anh quyết sau).
- Không đổi trang đối soát ca, trang Giờ cần sửa, trang Cài đặt › Định biên.

## Cách làm đã cân nhắc
- **A (chọn): giữ bảng `duyet_buoi_bang.js`, thêm lớp điều hướng quanh nó + một tệp máy chủ chỉ đọc và ghi lịch sử.** Ít rủi ro nhất: đường lưu / duyệt cũ dùng lại nguyên.
- B: viết lại bảng theo mã của trang mẫu. Gọn hơn nhưng phải kiểm lại toàn bộ luật chặn, dễ lệch tab cũ. Không chọn.
- C: hàm máy chủ mới gộp "sửa nhân sự + phân loại + duyệt" một lần. Trọn vẹn hơn nhưng đụng vùng khoá và nhân đôi luật. Không chọn.

## Máy chủ — tệp `229_duyet_buoi_xem.sql` (xem sổ tệp trước khi đặt số)
1. Bảng `cv_duyet_log(id, report_id, at, by_account, kind, before jsonb, after jsonb)`; RLS bật, không cấp quyền. Trigger `after insert or update of ok_at` trên `shift_cover_reviews` (khi ok_at đổi và khác null): `after` = các dòng `shift_covers` của ca lúc đó, `before` = `after` gần nhất của ca. `kind` = duyet | duyet_lai | doi_ca. Trigger lỗi thì chỉ ghi notice, KHÔNG làm hỏng lần duyệt.
   `app_cv_bo_dong_chuyen` xoá / đổi dòng mà không đổi ok_at → trigger riêng trên `shift_covers` (after update / delete, ca đang có ok_at, thay đổi ngoài lần duyệt) ghi kind = chuyen_quan. Hai nguồn không được ghi trùng một lần bấm (so `after` với bản gần nhất, giống thì bỏ).
   Nạp gốc: mỗi ca đang duyệt một dòng kind = goc (by / at lấy từ review) → **lần sửa lại đầu tiên của ca cũ cũng có trước → sau**. Lần duyệt cũ trong `audit_log` (action `duyet_nghi_lam_thay`) chỉ hiện người + giờ, không có nội dung.
2. `app_cv_thang(p_month)` (chỉ Chủ / Quản lý tổng): mỗi ca đã chốt một dòng: ngày, ca, quán, trạng thái nghỉ, có giờ sai không, danh sách [người, đến, về] có mặt, số định biên cần.
   **Định biên cần** = tổng `required_count` của quán + thứ + ca; tuần đã chốt lịch dùng `schedule_closures.staffing_snapshot_json` (đọc được cả hai dạng như `requirements()` trong `data.js`).
   **Người có mặt** = người có làm trên phiếu ca đó, cộng người cùng quán cùng ngày ở phiếu ca khác mà giờ làm phủ từ nửa ca này trở lên (FULL TIME chỉ ghi một phiếu); mỗi người đếm một lần.
3. `app_cv_nhan(p_date)`: theo từng ca, từng người: lần đầu → cuối từ `shift_recon_log` (field `staff`), người sửa cuối, vai, giờ, lý do, đủ các lần. Đã sửa về đúng như phiếu chốt ca thì không trả nhãn. NGOÀI LỊCH = `source = ho_tro` có trong `shift_report_staff`. Một người một nhãn, tím thắng xanh ngọc.
4. `app_cv_nguoi(p_month)` và `app_cv_lich_su(p_month)`: theo người (nghỉ theo từng lý do, giờ trừ, phạt, làm thay, x2, còn chờ — chỉ ca đã duyệt, trừ cột còn chờ) và lịch sử theo lần duyệt. Số theo người phải khớp `app_bang_cong` cùng tháng (bài thử so).
Mọi hàm mới: chỉ đọc, kiểm `app__cv_approve_can()`, thu hồi `anon`.

## Giao diện
- `duyet_buoi.js`: ba nút, chọn quán, nhớ ở địa chỉ (`?xem=can|tong|lichsu&kieu=&cs=&ngay=&nv=`); `?ca=` cũ vẫn mở thẳng buổi.
- `duyet_buoi_bang.js`: bảng giữ nguyên, thêm ô định biên đầu cột, nhãn, khung Sửa tại chỗ thay hộp thoại, lọc quán. Theo ngày = ba bảng của ngày, ca chờ có nút Mở để duyệt.
- `duyet_buoi_tong.js` (mới): Cả tháng, Theo người, Định biên. `duyet_buoi_ls.js` (mới): Lịch sử. `dinh_bien_tinh.js` (mới, thuần tính): khoảng giờ thiếu / thừa; dùng lại `segText` của `data.js`.
- **Khung Sửa** nối đúng ba đường sẵn có, theo thứ tự: lưu nhân sự (`saveStaff`) → lưu lý do nghỉ của người đó (`app_cv_save_one`; ca đã duyệt thì `app_cv_approve` đủ dòng) → nếu bấm Lưu và duyệt thì duyệt ca khi cả ca đã đủ lý do, chưa đủ thì báo còn ai. Bước sau hỏng thì khung ở lại và ghi rõ **phần nào đã lưu, phần nào chưa**. Chỉ đổi lý do / người thay / x2 thì không gọi bước lưu nhân sự. Chưa đổi gì thì nút Lưu tắt. Người chuyển quán không hiện lý do. Giữ các chặn cũ (đã nhận tiền mặt, giờ sai, tháng khoá, Quản lý tổng không có quyền thì ẩn nút).
- **Đổi cơ sở** = hai lần `saveStaff` đã có, không cần hàm mới: phiếu quán đi ghi người đó không làm (`absent_reason` = "Đổi cơ sở sang X"), phiếu quán đến thêm người đó `ho_tro` với giờ đã chọn; máy chủ tự nhận là chuyển quán (tệp 228). Đổi với ai thì cả hai người trong cùng hai lần lưu. Lưu quán ĐẾN trước (hỏng thì chưa có gì đổi); quán đi hỏng thì báo rõ và cho bấm lưu lại riêng phần đó. Quán đến chưa có phiếu đã chốt → không cho chọn. Người đã có sẵn ở phiếu quán đến → chỉ lưu quán đi. Kiểm trùng giờ cả ngày trước khi lưu.
- **Gợi ý đổi cơ sở** (anh hỏi 30/11), chỉ nhắc, không tự đổi; nguồn `app_cv_ngay` + `app_gio_buoi` sẵn có: (0) nghỉ nơi này + làm nơi khác cùng buổi → máy chủ TỰ NHẬN, không cần gợi ý (tệp 228); (1) có làm ở hai quán cùng buổi, giờ trùng → "Có phải đổi cơ sở sang X?", bấm thì mở khung Đổi cơ sở điền sẵn (người vẫn phải Lưu), hoặc "Không phải, sửa giờ"; X = quán người đó là người ngoài lịch; ca đã duyệt / tháng khoá thì chỉ nhắc, không có nút; (2) nghỉ nhưng làm ngoài lịch buổi khác cùng ngày (cùng / khác quán) → gợi ý "Tự tìm người thay", thay câu cũ "bấm Đổi ca"; (3) còn quán chưa chốt buổi đó → nhắc chờ. Bấm "Không phải" chỉ ẩn trong lần mở trang đó.
- Người thay chưa có trong ca: lưu nhân sự thêm người đó (`ho_tro`) trước rồi mới lưu lý do.
- Điện thoại 390px không tràn ngang; Cả tháng chọn một quán thì ô to.

## Em tự quyết (anh thấy sai thì bảo)
- Sửa nhiều lần: nhãn ghi người sửa cuối. Sửa về như cũ: không nhãn.
- Người bị bỏ khỏi ca: tên gạch ngang, không tính giờ, không tính định biên.
- Thiếu người (đỏ) · đủ người nhưng thiếu một khoảng giờ từ 15 phút (vàng) · thừa (cam) · đủ (xanh). Lệch dưới 15 phút coi như đủ.
- Ca đang chốt dở không vào Định biên. Lịch sử và Tổng quan xem được tháng trước.

## Kiểm tra trước khi đưa lên
Máy thử: tệp 229 chạy lại hai lần; duyệt, duyệt lại, đổi cơ sở, chuyển quán ghi đúng một dòng lịch sử; trigger hỏng không làm hỏng duyệt; `shift_covers`, bảng công trước – sau không đổi. Trình duyệt: bài mới `flow_db229` (chu, qlt, ql bị chặn; máy tính + 390px) + `flow_qt227`, `flow_x2p`, `flow_ccd*` + bộ vùng khoá (`flow_ql_tu_ds`, stc6, stc7, dsca, dsgate, dsm1–4). Máy chủ thật: REPORT>> tự hoàn tác, so số người / giờ / ca chờ trước – sau, rồi hỏi anh mới chạy thật.
