# Sổ thu chi gộp Công nợ + Chênh lệch tiền — bản thiết kế (anh Tiến chốt 04/12/2026)

Người đọc: phiên AI sẽ lập kế hoạch và làm; anh Tiến duyệt. Mẫu anh đã xem (chat 04/12, số giả): lần 1 "vẽ trên trang cũ" 4 tab; lần 2 tô màu; **lần 3 — bản chốt — 3 tab Tổng · Thu · Chi** (ảnh `m4_*`).

## 1. Mục tiêu và lý do

- Anh Tiến muốn **một chỗ** để quản lý quán làm hằng ngày mọi việc về tiền của quán: thu chi, quỹ, nợ, chênh lệch tiền ca. Hôm nay phải đi qua 3 trang (Sổ thu chi 4 tab · Công nợ · Chênh lệch tiền) và nhiều nút trùng nhau.
- Người dùng chính: **quản lý từng quán, mở hằng ngày** (anh chọn). Chủ / Quản lý tổng dùng thêm để duyệt.
- Thành công = quản lý mở Sổ thu chi là thấy và xử lý được hết việc tiền của quán (lệch ca, khách nợ, khoản chưa chọn mục) mà không phải sang trang khác; không ai mất nút nào đang dùng; tiền không đổi.

## 2. Anh đã chốt (04/12, bằng ô chọn)

1. Lúc đầu anh định làm "một trang như Chốt tháng"; sau khi xem mẫu, anh bảo **em tự gợi ý trên trang cũ** → em gợi ý giữ 4 tab; xem ảnh màu xong anh đổi: **chỉ còn 3 tab Tổng · Thu · Chi** — "thu tách riêng gồm doanh thu, thu khác, luân chuyển, khách trả nợ; chi cũng vậy; nợ, chênh lệch là bộ lọc thay cho các tab đang có; nợ lọc được nợ khách, nợ Kho tổng, nợ từng người". Bỏ tab Nợ.
8. **Việc của phần nợ và chênh lệch làm ở tab Tổng** (anh chọn): Ai còn nợ có đủ nút (Thu nợ, Trừ lương, Quán chịu, Thu một lần, Ghi nợ, sửa người nợ) và khung xử lý Chênh lệch từng ca. Tab Thu / Chi chỉ để xem, lọc và sửa từng khoản như Sổ thu / Sổ chi hôm nay.
2. **Bỏ 2 mục menu** "Công nợ" và "Chênh lệch tiền"; ai mở đường cũ thì web tự đưa tới đúng chỗ trong Sổ thu chi.
3. **Mỗi lần xem một quán** (không có chế độ "Tất cả cơ sở" như trang Chênh lệch cũ).
4. **Quyền xem không mở thêm**: phần nào hôm nay chỉ người được giao quán ở Chốt tháng › Cài đặt xem được thì giữ vậy. (Cùng ngày anh bảo em giao hộ quản lý ĐK + HS và quản lý LL ở Chốt tháng › Cài đặt cho khớp Bảng phân công — đã làm.)
5. **Giữ hết tính năng đang dùng** (không bỏ kiểm quỹ, Quỹ ngoài, lọc / tìm, phiếu trừ lương, khôi phục, trang từng người nợ…); chỉ bỏ nút không bao giờ bấm được.
7. **Màu**: thu xanh · chi đỏ · luân chuyển xám · cho nợ cam · thu nợ tím, tô ở nhãn loại và số tiền (§5.3).
6. **Sổ thu / Sổ chi "hiện cụ thể và đầy đủ" = MỞ SẴN TỪNG KHOẢN**: vào là thấy từng khoản, không phải bấm từng ngày; mỗi dòng ghi đủ ngày · ca · nội dung · hạng mục · TM/CK · số tiền · ai ghi; mỗi ngày có dòng cộng.

## 3. Không làm (non-goals) và điều cấm

- Không đổi cách tính tiền, không đổi luật đối soát, không đổi số liệu. Không mở thêm quyền cho ai.
- Không làm lại Sổ thu chi theo kiểu Chốt tháng (anh đã bỏ hướng đó). Không gộp vào trang Chốt tháng.
- Không sửa trang đối soát ca (`doi_soat_moi.js`) và các chỗ vùng khoá liệt kê ở CLAUDE.md; `so_thu_chi.js` là thư viện của trang đó — mọi tên đang được nơi khác dùng phải giữ nguyên hành vi (xem §7).
- Thất bại dù "chạy được": quản lý mất một nút đang dùng; một đường dẫn cũ (kể cả đường máy chủ gửi trong thông báo) dẫn tới trang trắng / sai chỗ; trang đối soát ca hỏng; Sổ chi mở sẵn làm trang chậm hoặc tràn ngang trên điện thoại.

## 4. Các cách đã cân nhắc

| Cách | Được | Mất | Kết quả |
|---|---|---|---|
| A. Một trang như Chốt tháng (bỏ 4 tab) | giống Chốt tháng, đọc từ trên xuống | viết lại phần lõi trang đối soát ca đang dùng; các khung Chốt tháng đọc bằng quyền Chốt tháng → người chỉ giao Đối soát bị mất khung hoặc phải mở thêm quyền; ~26 bài thử phải viết lại | anh xem mẫu rồi **bỏ** |
| **B. Giữ 4 tab, gộp Chênh lệch vào tab Tổng, Công nợ vào tab Nợ** | ít rủi ro, không đổi quyền, quản lý quen tay, dùng lại nút có sẵn | trang vẫn có tab | **anh chọn** ("Đúng ý, vẽ mẫu trên trang cũ" → "Được") |
| **B2. Như B nhưng 3 tab Tổng · Thu · Chi: bỏ tab Nợ, phần nợ + chênh lệch làm ở Tổng, tab Thu / Chi có bộ lọc Loại · Nợ của ai · Chênh lệch** | gọn hơn B, đúng cách anh nghĩ về sổ (tiền vào / tiền ra) | Tổng dài hơn (cần thanh nhảy nhanh) | **anh đổi sang, bản chốt** |
| C. Giữ 4 tab, thêm tab 5 "Chênh lệch" + tab 6 "Công nợ" | ít đổi nhất | vẫn rải rác, không gọn hơn | không chọn |

## 5. Thiết kế

### 5.1 Tab Tổng — thêm khung "Chênh lệch tiền từng ca"

- **Thứ tự tab Tổng (bản chốt):** thanh nhảy nhanh (Việc cần làm · Chênh lệch · Ai còn nợ · Tồn quỹ — em tự quyết, vì trên điện thoại Tổng dài ~7 màn hình) → Việc cần làm (+ hộp "Còn N ca chờ đối soát") → **Chênh lệch tiền từng ca** (`#stc-lech`) → **Ai còn nợ** (`#stc-no`, §5.2) → ô tồn quỹ, Tổng thu / Tổng chi, cách tính, Tồn quỹ theo ngày, Kiểm quỹ + Điều chỉnh, Chuyển về Quỹ ngoài + Đã nhận tiền, phiếu chi chuyển khoản của ca — như Tổng hôm nay. Khung nhỏ "Ai còn nợ" cạnh Việc cần làm bỏ (đã có khung lớn).
- Nội dung = phần thân trang Chênh lệch tiền hiện nay, **lọc đúng quán đang xem**, tháng đang xem:
  - 5 ô: Tổng thiếu · Tổng dư · Còn chênh lệch · Chờ Chủ duyệt · Đã xử lý xong (`summary`).
  - Lọc: trạng thái (Tất cả / Còn / Chờ Chủ / Đã xử lý / Số tạm / Lệch nhỏ) · thiếu / dư · TM / CK. Lệch nhỏ ≤ 5.000 ẩn mặc định như cũ. Lọc giữ trong phiên như trang cũ (không đưa vào đường dẫn), mặc định "Còn chênh lệch" khi có, không có thì "Tất cả".
  - Bảng / thẻ (điện thoại) từng dòng: ngày · ca, loại tiền, phải có, thực tế, lệch, người làm ca, đã xử lý bằng, còn lại, trạng thái; "xem ca"; nút **Xử lý / Xem · sửa** (mở `gapDialog` qua `stcGapOpen` như trang cũ); **Duyệt / Từ chối chỉ Chủ** (`app_stc_gap_approve`). Bỏ cột "Cơ sở" (một quán).
  - Hộp "đã xử lý nhiều hơn số lệch" + Huỷ (`stcDuBox` / `stcDuBind`) và dòng "N ca có lệch chưa Hoàn thành đối soát" (`#cl-chua`) giữ.
- Dữ liệu: **dùng luôn `D` của Sổ thu chi** (cùng `app_stc_month` mà trang Chênh lệch đang gọi qua `stcLoadFor`), dựng dòng bằng `gapRows` của `chenh_lech_tinh.js`. Không gọi thêm hàm máy chủ.
- **Việc cần làm**: mục loại `lech` đổi nút "Xử lý ›" (đang chuyển sang `tab=…&cot=lech`) thành "Xử lý ↓" — cuộn tới đúng dòng trong `#stc-lech` (đánh dấu dòng theo `ca_id` + `pm`, nháy nền 1–2 giây).
- Quỹ ngoài (`cn=ngoai`): không có khung này (như hôm nay không có Việc cần làm).
- Phần dựng khung tách thành hàm dùng chung (đề xuất tệp mới `docs/js/chenh_lech_khoi.js`: `lechKhoi(D, opts)` trả HTML + `lechBind(root, D, after)`), để `chenh_lech.js` cũ không còn cần (route chuyển hướng, §5.4).

### 5.2 Khung "Ai còn nợ" ở tab Tổng — nhận tab Nợ cũ + trang Công nợ

Thứ tự trong khung (từ trên xuống):

1. Đầu khung: tiêu đề + **+ Ghi nợ** (hộp `newDebt` của Công nợ: nhóm, người, loại Nợ HĐ / Nợ TM / Nợ CK, ngày, ghi chú, ô "lấy tiền quỹ") + **👥 Người nợ** (hộp `peopleDialog` đang có).
2. Dòng số như cũ (Cho nợ tháng này · Đã thu nợ tháng này · Còn nợ hiện tại) + "Đã thu tháng này (không tính trừ lương)" của Công nợ.
3. **Chip nhóm**: Tất cả · Khách · Kho tổng · Chủ · Người nhà / quen, kèm tổng còn nợ (đường dẫn `g=`).
4. Hộp **"⚠ N khách nợ quá 7 ngày"** + nút "Chỉ xem khách quá 7 ngày" (`qua=1`).
5. Ô **tìm tên / số điện thoại** (thay ô tìm tên hiện có; tìm cả trong "Đã trả").
6. **Khách nợ** (theo ý anh "cụ thể, đầy đủ": mở sẵn, **mỗi khoản một dòng**): tên, ngày · ca (bấm mở ca), loại, số ngày đã nợ (đỏ khi > 7), số tiền; nút **Thu nợ** · **Trừ lương** (`app_cn_tl_xem` / `app_cn_tl`, hộp chọn người chịu `tlPick` đang có) · **Quán chịu — chỉ Chủ** (`app_cn_quan_chiu`, ghi lý do + chọn hạng mục chi, như khung Khách nợ của Chốt tháng) · **Sửa số / Xoá** khi được (`app_cn_debt_fix`, cờ `can_fix`). Đã trừ lương / quán chịu: Huỷ (`app_cn_tl_huy` / `app_cn_quan_chiu_huy`).
7. **Nợ nội bộ** (Kho tổng, Chủ, người quen, người nhà): mỗi người một dòng (tổng còn nợ, số khoản, lâu nhất N ngày); bấm mở **trang của người đó ngay trong tab Tổng** (`p=<key>`): Còn nợ, **Thu một lần nhiều khoản** (`app_cn_collect_many`, cũ trước, hỏi khi trả thiếu), **+ Ghi thêm nợ**, **Sửa tên / SĐT / nhóm** (`app_cn_person_save`), lịch sử đã trả 180 ngày, từng khoản Cho nợ / Trả theo ca như tab Nợ cũ. Kho tổng vẫn "✓ không nhắc".
8. **Đã trả tháng này** (gập): Bỏ đã thu (`app_cn_debt_uncollect`) / Huỷ thu nợ (`app_stc_uncollect` cho khoản thu ở Sổ thu chi).

- Dữ liệu: `app_cn_book` (Công nợ đang gọi; quyền `app__tc_need` — cùng người mở được Công nợ hôm nay) **cộng** dữ liệu tab Nợ đang có từ `app_stc_month`. Nút sửa theo `can_edit` / `can_fix` / `can_tl` của `app_cn_book` như trang Công nợ.
- **Hai quyền khác nhau (em tự quyết):** Công nợ hôm nay cho cả người có quyền Đối soát ở quán (`app__tc_can`), Sổ thu chi chỉ cho người được giao (`app__stc_can`). Khung Ai còn nợ nạp **riêng** bằng `app_cn_book`: ai mở được Công nợ hôm nay vẫn thấy khung này ở tab Tổng dù `app_stc_month` từ chối; khi đó các khung khác và tab Thu / Chi hiện dòng "Anh / chị chưa được giao quán này ở Bảng phân công" thay vì lỗi cả trang. Không ai được thêm, không ai mất.
- **Thu nợ (em tự quyết sau khi soát):** mỗi khoản nợ (khách hay nội bộ) chỉ **một nút "Thu nợ"** — hộp chọn ngày, TM / CK, thu một phần, lý do khi trả khác — gọi `app_stc_collect`, đúng đường mà tab Nợ cũ và khung Khách nợ của Chốt tháng (đã lên 04/12) đang dùng. Trang một người giữ thêm **"Thu một lần nhiều khoản"** (`app_cn_collect_many`, như Công nợ). Nút "Đã thu" của Công nợ cũ (`app_cn_debt_collect` trong `cho_vay.js`) không đưa vào để khỏi hai nút cùng việc; hàm máy chủ giữ nguyên. Không gộp / sửa hàm máy chủ nào.
- Phần dựng tách từ `cong_no.js` thành tệp dùng chung (đề xuất `docs/js/cong_no_khoi.js`), để tab Tổng gắn vào và `cong_no.js` chỉ còn chuyển hướng.

### 5.3 Tab Thu và tab Chi — mở sẵn từng khoản, có bộ lọc

- Đổi tên tab: "Sổ thu" → **Thu**, "Sổ chi" → **Chi** (giữ `tab=thu` / `tab=chi`). Thu = mọi tiền vào: Doanh thu, Thu nợ (khách trả nợ), Thu khác, Luân chuyển vào, Chênh lệch ca dư. Chi = mọi tiền ra: Các khoản chi, Cho nợ, Luân chuyển ra, Chênh lệch ca thiếu (đúng các cột sổ đang có — `COLS` của `so_thu_chi_tinh.js`).
- **Bộ lọc thay các tab cũ** (đầu danh sách, trên thanh tìm hiện có):
  - **Loại** = các ô tổng đầu tab đang có (Doanh thu / Thu nợ / … ; bấm một ô để chỉ xem loại đó — đã chạy hôm nay qua `cot=`), tô màu theo loại. **Em tự quyết:** không thêm hàng nút Loại thứ hai như trong ảnh mẫu, để khỏi hai chỗ cùng việc.
  - **Nợ của ai**: Khách · Kho tổng · từng người nội bộ (danh sách lấy từ dữ liệu người nợ, không ghi cứng tên). Ở tab Thu lọc khoản thu nợ, tab Chi lọc khoản cho nợ của người / nhóm đó. Đi vào đường dẫn (`no=khach|kho|<key>`) để bấm từ khung Ai còn nợ sang được.
  - **Chênh lệch**: Còn chưa xử lý · Đã xử lý (lọc dòng chênh lệch của tab).
  - Thanh lọc cũ giữ: tìm, Nguồn, Nhóm, Trạng thái (gồm phiếu trừ lương `loc=st:tl`, phiếu đã xoá), chip "Đang lọc" + Bỏ lọc, nút TM / CK.

- Mặc định **mở hết** ngày và ca (như bấm "Mở hết" hôm nay); nút "Thu gọn" vẫn có, bấm thì nhớ trong phiên.
- Mỗi dòng khoản hiện đủ: ngày · ca (hoặc "ngoài ca"), nội dung, hạng mục (hoặc "⚠ chưa chọn mục"), TM / CK, số tiền, **ai ghi** (nhân viên / quản lý — `itemRow(..., { who: true })`), trạng thái. Mỗi ngày giữ dòng cộng như hiện nay.
- **Màu theo loại khoản (anh Tiến chốt 04/12 sau khi xem ảnh mẫu):** thu (Doanh thu, Thu khác) **xanh lá** · chi (Các khoản chi) **đỏ** · Luân chuyển **xám** · Cho nợ **cam** · Thu nợ **tím**; Chênh lệch giữ vàng như cũ. Tô ở **nhãn loại đầu dòng và số tiền** (nền dòng vẫn trắng); áp cho cả ô tổng đầu tab, tiêu đề cột và nhãn Cho nợ / Thu nợ ở tab Nợ. Lưu ý cột `no` của Sổ thu là Thu nợ (tím), của Sổ chi là Cho nợ (cam) → lớp màu phải theo cả sổ lẫn cột. Phiếu đã xoá vẫn xám gạch ngang.
- Trên điện thoại 390px: không tràn ngang; mỗi khoản xuống 2 dòng nếu cần.
- Các thứ khác của Sổ thu / Sổ chi giữ nguyên (chọn mục chi trên dòng, → Trừ lương, Xoá luân chuyển, Huỷ thu, Phiếu chênh lệch trên dòng, ô theo cột, lọc, tìm, Người nợ, + Thêm phiếu, chỉ xem một cột, ẩn cột 0, phiếu đã xoá + Khôi phục, phiếu trừ lương `loc=st:tl`).
- Nếu tháng nhiều khoản làm trang chậm (đo: LHP tháng 11 ~350 dòng), được phép vẽ dần theo ngày; không được bỏ mở sẵn.

### 5.4 Menu và đường dẫn cũ

- `HUBS` (`app.js`): nhóm "Quản lý ca" chỉ còn Chốt ca · Sổ thu chi.
- Chuyển hướng (giữ `thang`, `cn`):
  - `/quan-ly/chenh-lech?thang=&cn=` → `/quan-ly/so-thu-chi?tab=tong&thang=&cn=&xem=lech` (cuộn tới `#stc-lech`). `cn=all` hoặc thiếu → quán nhớ gần nhất (`tcBranch`) như Sổ thu chi.
  - `/quan-ly/cong-no?cn=&g=&qua=&p=` → `/quan-ly/so-thu-chi?tab=tong&cn=&g=&qua=&p=&xem=no` (cuộn tới `#stc-no`; có `p` thì mở trang người đó).
  - `/quan-ly/so-thu-chi?tab=no&…` (tab cũ, đường đã lưu / đã gửi) → `tab=tong&…&xem=no`.
  - Quỹ ngoài (`cn=ngoai`, Chủ): 3 tab Tổng · Thu · Chi, không có khung Chênh lệch / Ai còn nợ (như hôm nay không có tab Nợ).
  - `/cai-dat/nguoi-vay` → như trên (đang chuyển sang Công nợ).
- Đường máy chủ đang gửi (thông báo, Chờ duyệt — tệp 153, 221, 251) phải tới đúng chỗ qua các chuyển hướng trên; `tab=doi-soat` giữ nguyên chuyển sang trang ca. Tệp 221 gửi `#/quan-ly/chenh-lech` **trơn** (không quán, không tháng) cho mục `qc` / `ghep` → **em tự quyết:** trang Chờ duyệt ở web tự thêm `cn` + `thang` (+ `ca` để cuộn tới dòng) từ dữ liệu của mục khi dựng đường; không cần tệp máy chủ. Mục nào web không có quán / ngày thì rơi về quán nhớ gần nhất như chuyển hướng chung.
- Sửa đường trong web đang trỏ tới `cong-no` (`chot_thang.js`, `cv_chung.js`) sang `so-thu-chi?tab=tong&xem=no…`.

### 5.5 Sửa chỗ dẫn sai (em gợi ý, anh đã đồng ý)

1. Việc cần làm "Phân loại ›" hôm nay đưa tới Sổ chi nơi khoản của ca đã Hoàn thành bị khoá (không chọn mục được). Đổi: khoản của ca → nút "Chọn mục ›" mở **Chốt tháng › Khoản không tính** của đúng tháng, quán (`#/quan-ly/chot-thang?cn=&thang=` + cuộn `#ct-s-khong`) cho người được giao ở Chốt tháng; người không được giao → mở trang đối soát của ca đó. Khoản ngoài ca giữ chọn mục ngay trên dòng như cũ.
2. Tham số `ngay=` (Chốt tháng › dòng lệch ngân hàng gửi `pm=ck&ngay=`) hôm nay bị bỏ qua → Sổ thu chi đọc `ngay`: tab Tổng mở "Tồn quỹ theo ngày" đúng loại tiền và tô dòng ngày đó; tab Sổ thu / Sổ chi cuộn tới ngày đó.
3. Tháng đã **Chốt tiền**: hiện dòng khoá rõ ở đầu trang ("Tháng đã Chốt tiền · người · lúc · chỉ Chủ sửa phần tiền của tháng này"). **Em tự quyết:** chỉ hiện dòng báo, **không tự ẩn nút** — máy chủ có khoá cứng / khoá mềm (`app__tien_kiem`, tệp 274) và các việc ở tab Nợ ghi vào ngày hôm nay chứ không vào tháng đang xem, nên ẩn nút ở web dễ ẩn nhầm việc máy chủ vẫn cho. Máy chủ vẫn là bên quyết; lỗi máy chủ trả về hiện như hiện nay.
4. Bỏ nút / nhánh không bao giờ chạy ở chế độ trang: "+ Thêm phiếu" luôn khoá ở Quỹ ngoài (giữ "+ Thêm khoản ngoài"), khoản treo (`treoAct`, `D.treo` luôn rỗng), lọc trạng thái `fin` / `open`. **Không** xoá hàm còn được tệp khác nhập (§7).

## 6. Máy chủ — tệp mới `283_so_thu_chi_gop.sql` (số lấy lúc làm: `select max(file) from app_migrations` + fetch)

- Chỉ **thêm 2 trường đọc** vào `app_stc_month`: `chot_tien` = `{by, at}` của `fin_money_closes` tháng đó (null nếu chưa) và `ct_can` = người đang xem có được giao quán này ở Chốt tháng không (`app__fin_can`, chỉ đọc — dùng cho nút "Chọn mục ›" §5.5.1; không đổi quyền ai). Vá bằng thay chữ như tệp 282 (bỏ qua nếu đã có, báo lỗi nếu không tìm thấy đoạn gốc), chạy lại nhiều lần không sao, dòng cuối ghi `app_migrations`.
- Không đổi quyền, không đổi hàm ghi. Chạy thử tự hoàn tác trên máy thật (so `app_stc_month` trước – sau 5 quán: chỉ thêm khoá `chot_tien`).

## 7. Vùng khoá và thứ phải giữ

- `so_thu_chi.js` chứa mã vùng khoá 1 (`ONE`, `HOOK`, `stcMoi`, `stcBind`, `addPanel` / `caFix`, `addBtn`, `traUi`, `sortUi`…). Việc này **chỉ sửa phần chế độ trang** (`tongPage`, `noPage`, `bookPage` / `bookCard` mặc định mở, `todoItems` nút, chuyển hướng) — không sửa các hàm vùng khoá. Báo anh trước khi làm (đã ghi ở đây).
- Tên phải giữ (nơi khác nhập): `stcBind, stcCatSelect, stcGap, stcMoi, stcPart, stcStyle, stcDuBind, stcDuBox, stcDuList, stcTlRow` (trang đối soát ca), `stcGapOpen, stcLoadFor` (bài thử `flow_tl238`, có thể bỏ khỏi `chenh_lech.js`), `tlPick, bindTlPick, tlPicked` (`chot_thang_no.js`, Công nợ), `stcSuaNgoai` (`chot_thang_sua.js`); `chenh_lech_tinh.js` (`gapRows, summary, filterRows, sortRows, CL_ST, waitingCas`); lớp CSS `.stc-*` (trang ca dùng `stcStyle`). Biến dùng chung `P / ONE / HOOK / CACHE`.
- Trừ lương / Quán chịu nợ khách dùng nguyên hàm máy chủ đang chạy (vùng khoá 2 chỉ là chỗ gọi, không đổi luật).

## 8. Bài thử

- Mới: `flow_stc_gop` (chu / qlt / ql × máy tính + 390px): chỉ 3 tab Tổng · Thu · Chi; thanh nhảy nhanh; tab Tổng có `#stc-lech` và `#stc-no` đúng quán; lọc Nợ của ai / Chênh lệch ở Thu / Chi; `tab=no` cũ về Tổng; Việc cần làm "Xử lý ↓" cuộn đúng dòng, Chủ có Duyệt / Từ chối, quản lý không; tab Nợ có chip nhóm, hộp quá 7 ngày, tìm, khách từng khoản với Đã thu / Trừ lương / Quán chịu (chỉ Chủ), trang một người (Thu một lần, Sửa tên); Sổ thu / Sổ chi mở sẵn, có "ai ghi"; đường cũ `chenh-lech`, `cong-no`, `cai-dat/nguoi-vay` tới đúng chỗ; menu không còn 2 mục; không tràn ngang.
- Chỉ lại chỗ tìm (giữ nội dung kiểm): `flow_cl`, `flow_tl238`, `flow_cn95`, `flow_ct242`, `flow_nhom64`, `flow_cvno`, `flow_cu152`, `flow_tabno`, `flow_stc1`, `flow_stc12` (sổ gọn → mở sẵn), các bài dựa vào `.stc-all` / mặc định gập. Máy chủ giả `stc_gia.js` thêm `app_cn_book` / `app_cn_*` nếu cần (đang ở `cd_gia.js` / fixture Công nợ).
- Bộ vùng khoá bắt buộc (đụng `so_thu_chi.js`): `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1`–`3` (chu / qlt / ql × 2 khung).
- Phần tính: `kiem_tra/chenh_lech_tinh.mjs`, các `so_thu_chi_tinh*.mjs` vẫn đạt.
- Bài hỏng sẵn (`flow_ct`) so với bản `origin/main` trước khi kết luận.

## 9. Em đã tự quyết (anh xem, không đồng ý thì nói)

1. Khung Chênh lệch đặt dưới Việc cần làm + Ai còn nợ, trên tồn quỹ (theo mẫu anh đã xem).
2. Khách nợ trong khung Ai còn nợ mở sẵn từng khoản (theo ý "cụ thể, đầy đủ"); nợ nội bộ vẫn gom theo người, bấm mới mở.
3. Giữ hai đường thu nợ máy chủ như đang chạy (không gộp hàm) — tránh đổi tiền.
4. Lọc của khung Chênh lệch không ghi vào đường dẫn (như trang cũ).
5. "Chọn mục ›" dẫn sang Chốt tháng › Khoản không tính (nơi chọn mục được hôm nay), không mở thêm quyền chọn mục ở Sổ chi.
6. Thêm cờ Chốt tiền + cờ "được giao ở Chốt tháng" vào `app_stc_month` (tệp 283, chỉ đọc).
7. Mỗi khoản nợ một nút "Thu nợ" (đường của Chốt tháng / tab Nợ cũ); trang một người giữ "Thu một lần nhiều khoản".
8. Khung Ai còn nợ vẫn mở cho người xem được Công nợ hôm nay dù chưa được giao quán ở Bảng phân công (không thêm, không bớt người).
9. Chốt tiền: chỉ hiện dòng báo khoá, không tự ẩn nút — máy chủ quyết.
10. Đường từ trang Chờ duyệt được sửa ở web cho đủ quán + tháng.
11. Tab Tổng có thanh nhảy nhanh (Việc · Chênh lệch · Ai còn nợ · Tồn quỹ); bỏ khung nhỏ "Ai còn nợ" trùng.
12. Lọc Loại dùng chính các ô tổng đầu tab (không thêm hàng nút thứ hai).
13. Đường cũ `tab=no` và trang Công nợ về tab Tổng, cuộn tới khung Ai còn nợ.

## 10. Để người làm tự quyết

Tên hàm / tệp mới, cách tách mã từ `cong_no.js` / `chenh_lech.js`, chữ nhỏ trên nút, kiểu tô dòng khi cuộn tới, vẽ dần khi nhiều dòng — miễn giữ đúng §2, §3, §7.
