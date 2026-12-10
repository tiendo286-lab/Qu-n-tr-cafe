# Thiết kế lại trang Đối soát lương HRM

Trang: Chốt tháng › Đối soát lương HRM (`#/quan-ly/chot-thang/hrm`, hiện vẽ bằng `renderBangCong(params, '', { hrm: true })`
trong `docs/js/bang_cong.js` + `bang_cong_hrm*.js`). Anh Tiến cùng thiết kế 10/12/2026 và **chốt** cùng ngày.
Bản mẫu bấm được: artifact riêng tư của anh "Đối soát lương HRM — mẫu cách A (bù ca từ HRM)" (3 màn: bước 3, 4, 5).
Nhật ký từng ý anh nói (lời gốc, câu hỏi, lựa chọn): phần **Phụ lục** cuối tệp.

## 1. Vì sao làm

Lương chấm và trả ở iPOS HRM; web chỉ là công cụ đối soát cho HRM (xem `TINH_NANG_DA_CHOT.md` mục 5l9 và ghi nhớ
"Bảng công để đối soát HRM"). Trang hiện nay được thêm dần trong ngày 09/12 nên rối: phiếu đang có trên HRM không thấy,
dòng "HRM có, web không" chỉ để "kiểm tra" mà không sửa được web, không biết người nào đã xong, không có bảng công
cuối cùng được chốt. Anh muốn một trang đi lần lượt từ tải file → xem phiếu HRM → so từng người → xem bảng công
từng ngày → xuất phiếu, kiểm tra, chốt khoá tháng; xong trang này là số trên HRM đúng và bảng công web là bảng chuẩn.

## 2. Mục tiêu / không làm / thất bại nếu

**Mục tiêu**
- Trang 5 bước: ① Tải file HRM · ② Phiếu trên HRM · ③ So ca web ↔ HRM · ④ Bảng công theo ngày · ⑤ Xuất phiếu & chốt.
- Mọi phần đối soát đã chốt 09/12 **giữ nguyên**, gom hết vào bước 3.
- Dòng "HRM có, web không" sửa được ngay trên web bằng một cú bấm (bù ca), người bù tô màu riêng ở bảng ngày.
- Mỗi người đối soát xong thì xanh, thu gọn; chỉ xanh khi file HRM xác nhận với các dòng phải sửa trên HRM.
- Phiếu cộng / trừ nằm ngay ở dòng cần phiếu; chỉ phiếu anh tích mới vào file nhập HRM.
- Chốt bảng công tháng → khoá mọi chỗ sửa người làm / nghỉ / x2 của tháng đó.

**Không làm**
- Không tính lương trên web, không lưu lương giờ / email (lương giờ vẫn đọc từ file HRM).
- Không đổi luật x2 / trừ / phạt / giờ công (5q, 5r); không đổi phần tiền của ca (vùng khoá tiền đối soát).
- Không đẩy dữ liệu thẳng lên HRM (anh vẫn tự nhập file).

**Thất bại nếu** (dù chạy được)
- Mất một thông tin nào của bước "So ca với HRM" hiện nay (anh nhắc 10/12: "bước 3 này vẫn phải hiện các thông tin mà t đã chốt").
- Bù ca làm đổi giờ công / x2 / trừ / phạt của người KHÁC, hoặc đụng tiền của ca.
- Khoá tháng chặn nhầm phần tiền của ca, hoặc để lọt một đường sửa nhân sự của tháng đã khoá.
- File nhập HRM có phiếu anh chưa tích, hoặc xuất lại phiếu HRM đã có.

## 3. Ràng buộc

- **Vùng khoá 2 (phần lương)**: bù ca (ghi người đi làm, giờ công, nhân sự ca đã Hoàn thành đối soát) và khoá tháng
  (chặn `app_cv_*`, sửa nhân sự ca) đều thuộc vùng này — đã báo anh 10/12 trong chat. Sửa xong chạy đủ bài thử vùng khoá 2
  (`flow_db229`, `flow_dl231`, `flow_x2p`, `flow_ccd*`, `flow_qt227` — chu / qlt / ql, máy tính + 390px), bài SQL cục bộ liên quan,
  và **so giờ công / x2 / trừ / phạt / số ca nghỉ của TỪNG người trước – sau** (chạy thử tự hoàn tác trên máy chủ thật) rồi báo anh.
- Bù ca ghi vào ca đã Hoàn thành đối soát → đụng nhân sự của ca → chạy thêm bộ vùng khoá tiền (`flow_ql_tu_ds`, `flow_dsm*` …)
  dù phần tiền không đổi.
- Kho mã công khai: bài thử / mẫu chỉ dùng mã giả, không tên thật; soát tên thật trước khi đẩy.
- Tệp SQL mới: số kế tiếp sau khi xem `app_migrations` + `git fetch` ngay trước khi chạy (đến 10/12 đã có tới 300); chạy lại nhiều
  lần không lỗi; dòng cuối ghi `app_migrations`; bảng mới không cấp quyền `anon` / `authenticated`.
- Luật nghiệp vụ tra ở `TINH_NANG_DA_CHOT.md` và `pg_get_functiondef` của hàm đang chạy, không lấy từ trang mẫu.
- Quyền: như trang hiện nay (`app__bc_hrm_can`: quyền `bao_cao` hoặc người phân loại nghỉ). Nút bù / thêm phiếu: Chủ +
  Quản lý tổng (như khoản nhập tay tệp 299). Mở lại tháng đã khoá: chỉ Chủ.

## 4. Cách làm đã cân nhắc

**Ghi người bù từ HRM ở đâu**
- **A — ghi thẳng vào ca thật + dấu "bù từ HRM"** (em đề xuất; anh xem mẫu "vẽ thiết kế chi tiết cách 1" rồi chốt theo mẫu này):
  một nguồn số duy nhất — Bảng công, Duyệt theo buổi, trang đối soát ca đều thấy giống nhau; bảng ngày dùng lại bảng của
  Duyệt theo buổi, chỉ tô màu người có dấu; bỏ nhầm thì gỡ đúng người đó.
- B — danh sách bù riêng, không đụng ca: an toàn cho ca nhưng Bảng công và Duyệt theo buổi lệch nhau → trái ý "bảng chuẩn cuối cùng". Bỏ.

**Khoá tháng ở đâu**
- **Khoá ở máy chủ** (em đề xuất, anh chọn "Khoá cả tháng"): mọi hàm ghi nhân sự / nghỉ / x2 kiểm khoá → không lọt từ trang cũ. Chọn.
- Chỉ ẩn nút trên web: nhanh nhưng lọt. Bỏ.

**Chia đợt** (em đề xuất, anh chưa nói khác): mỗi đợt anh xem được ngay — xem mục 7.

## 5. Thiết kế từng bước

Thanh 5 bước trên đầu trang (bước xong có dấu ✓, bấm được để nhảy tới). Dòng chữ, cách sắp xếp theo mẫu.

### ① Tải file HRM
Giữ nguyên phần chọn file hiện nay (Báo cáo lương bắt buộc, Bảng chấm công không bắt buộc, lưu trên web `bc_hrm_file`,
file mới thay file cũ, dòng "Đang dùng file đã lưu…").

### ② Phiếu trên HRM (mới, chỉ đọc file)
- Đọc trang **"Phiếu cộng tiền, trừ tiền"** của Báo cáo lương (cột Mã nhân viên, Nhân viên, Loại phiếu, Tên phiếu, Loại,
  Phạm vi, Ngày áp dụng, Giá trị, Ghi chú) — hiện `docLuongHrm` mới đọc mã / loại / ngày / giá trị / phạm vi, phải đọc thêm
  **Tên phiếu + Ghi chú**.
- Đọc cột **"Phạt Không hoàn thành giao việc"** của trang "Lương theo ca" (từng ca có tiền > 0).
- Hiện theo **từng người, từng ngày**, kèm nội dung. KHÔNG đưa: phạt đi muộn / về sớm / quên chấm, phụ cấp ca, phiếu web tính.
- Có bộ lọc nhân viên (em đề xuất dùng chung bộ lọc với bước 3 — chưa xác nhận).
- Số tháng 11 (file trước khi nhập phiếu web): 15 phiếu trừ "Phiếu phạt"; 23 ca phạt Không hoàn thành giao việc = 2.200.000đ.

### ③ So ca web ↔ HRM
**Giữ nguyên toàn bộ** phần "Bước 1 — Đối soát chấm công" hiện nay (`bang_cong_hrm_ca.js`, `_ca_tinh.js`, `_nghi_tinh.js`):
các dòng tổng đầu (còn lệch, HRM ít giờ ≥ 1 tiếng, dòng đếm, HRM tự phạt 200.000đ, nghỉ / x2), khung từng người (mọi nhãn:
Thêm công, Quên chấm công, Đổi quán, Thiếu giờ ra, Khác chi nhánh / ca, HRM có web không, Tiền mặt + HRM, HRM ít / nhiều giờ,
HRM đang phạt, Nghỉ có trừ / phạt, Nghỉ chưa duyệt, Nghỉ mà HRM có công, Được x2, khoản nhập tay), ca nghỉ không trừ gập,
"Ngoài danh sách trên", lệch giờ nhỏ gập, "Không tính là lệch". Thêm / đổi:

1. **Bộ lọc** thêm: **nhân viên** (ô chọn gõ mã / tên, kèm số dòng) và **việc cần làm**: Sửa trên HRM (thêm công, giờ ra,
   chi nhánh / ca, ít giờ, quên chấm / HRM đang phạt / đổi quán) · Bù vào web · Lập phiếu trên HRM (dòng cần phiếu) ·
   Duyệt trên web (nghỉ / x2 chưa duyệt). Mỗi dòng ghi "→ <việc>" đầu cột Lệch · việc cần làm. Dòng chỉ để xem
   (nghỉ / x2 đã khớp) không vào nhóm nào (em xếp, chưa xác nhận).
2. **Nút "Bù vào web"** ở dòng "HRM có, web không" (`thua_hrm`) — xem mục 6.1. Ca web chưa chốt → nút mờ + "chốt ca trước".
3. **Luật ô tích đầu dòng** (anh chốt từng hạng mục):
   | Loại dòng | Tích tay | Khi nào xanh |
   |---|---|---|
   | HRM không có ca (Thêm công) | Không — ô mờ | File HRM mới có ca → web **tự tích**, xanh |
   | Thiếu giờ ra | Có (= đã sửa trên HRM) → **vàng "chờ file"** | File mới có giờ ra |
   | HRM đang phạt / quên chấm công / đổi quán | Có → vàng | File mới hết phạt / đã chấm công |
   | Khác chi nhánh / khác ca | Có → vàng | File mới khớp |
   | Cần phiếu (nghỉ trừ, x2, phạt bỏ ca, phiếu thêm tay, tiền ăn thông ca) | Có = **đồng ý lập phiếu → vào file nhập HRM**; chưa tích chưa vào file | File mới (bước 5b) có phiếu đúng |
   | HRM có, web không | Bấm Bù vào web | Bù xong là khớp |
   | HRM ít / nhiều giờ, Tiền mặt + HRM | Có = để nguyên (như cũ) | Tích là xong |
   | Nghỉ / x2 đã khớp | Chỉ xem | — |
   Hệ quả đã báo anh: dòng "HRM không có ca" không "để nguyên" được nữa → chưa sửa trên HRM thì còn lệch.
   Em giữ (chưa xác nhận): dòng vàng "chờ file" vẫn tính là đã xử lý cho việc mở khoá xuất file như hiện nay.
4. **Người xong → xanh và thu gọn** thành dải "✓ <mã – tên> · xong n/n dòng", bấm để mở. "Xong" = mọi dòng đã xanh theo bảng
   trên. Đang có dòng vàng: khung viền vàng "đã làm · chờ tải file HRM". Người xong giữ chỗ cũ (chưa hỏi có dồn xuống cuối không).
5. **Phiếu nằm ngay trên dòng cần phiếu**: khung nét đứt (đỏ = trừ, xanh = cộng) ghi số tiền · cơ sở · ngày · nội dung sẽ
   vào ghi chú phiếu HRM. **Phiếu tiền ăn thông ca khác chi nhánh gập** thành một dòng trong khung người ("n phiếu, tổng …đ —
   đã ẩn vì nhiều", mở ra có "Tích cả n").
6. **"+ Phiếu cộng" / "+ Phiếu trừ"** trong khung từng người → ô nhập ngay dưới khung (ngày, cơ sở, số tiền, nội dung) → lưu
   thành một dòng phiếu của người đó (dùng bảng `bc_hrm_khoan` tệp 299). Bỏ khối "Khoản cộng / trừ nhập tay" riêng và phần
   "Bước 2 — Phiếu cộng / trừ" gập ở cuối (danh sách phiếu đã nằm trong khung người; xuất file sang bước 5).
7. **Khung "Tải lại file HRM — kiểm tra ca / giờ đã sửa"** cuối bước 3: chọn Báo cáo lương mới → thay file, tính lại, báo
   tự tích n ca, xanh thêm n dòng, còn lệch / còn phạt. (Cùng một ô chọn file với bước 1, đặt lại ở đây cho tiện.)

### ④ Bảng công theo ngày
- Như Duyệt theo buổi (`duyet_buoi_bang.js` chế độ xem cả ngày `embed.ngay`): thanh chọn ngày + các ca, mỗi cơ sở một cột,
  ✓ có làm · ✗ có lịch nhưng nghỉ · + ngoài lịch, định biên / có (thiếu người thì đỏ).
- **Người bù từ HRM: khung xanh viền đậm + chữ "Bù từ HRM"**; bấm vào thấy ai bấm, lúc nào, giờ theo HRM, đường sửa ở
  Duyệt theo buổi / Bỏ bù ở bước 3.
- Đây là **bảng chuẩn cuối cùng** (lúc đối soát lương mọi ca đã chốt).
- Nút "Ngày này đã đủ người" (dấu đã xem tới đâu, không khoá) — em tự thêm, anh chưa nói bỏ; giữ, rẻ.

### ⑤ Xuất phiếu & chốt
- **5a Xuất file phiếu nhập HRM**: chỉ phiếu đã tích ở bước 3; phiếu HRM đã có thì không xuất lại; mỗi chi nhánh một file cộng +
  một file trừ (như `phieuHrm` / `hrmXls` hiện nay); bảng tóm tắt theo chi nhánh; nhắc "còn n phiếu chưa tích". Người trả lương
  tiền mặt / người ngoài để riêng như cũ.
- **5b Tải lại file HRM — kiểm tra phiếu**: phiếu đã có / tổng, còn thiếu (lọc được), phiếu HRM có mà web không có.
  Còn thiếu vẫn chốt được, chỉ nhắc (em tự quyết, chưa xác nhận).
- **5c Chốt bảng công tháng**: bảng kiểm (HRM có web không còn 0, người bù n ca / n người, ngày đã xem, phiếu còn thiếu ở 5b,
  nghỉ / làm thay chưa duyệt) → nút "Chốt bảng công tháng" → khoá (mục 6.2) → "Mở lại" chỉ Chủ.

## 6. Phần máy chủ

### 6.1 Bù vào web (đợt 2)
- Một hàm `app_bc_hrm_bu(p_month, p_k)` (tên do người làm chọn) nhận đúng một dòng `thua_hrm`: người, ngày, cơ sở, ca, giờ vào –
  ra theo HRM. Máy chủ tự tìm phiếu ca web cùng ngày / cơ sở / ca; không có hoặc chưa chốt → trả lỗi "ca chưa chốt" (không tạo).
- Ghi người vào nhân sự ca **bằng đúng đường web đang dùng để thêm người vào ca** ("+ Thêm người" ở Duyệt theo buổi →
  `app_ca_recon_save({staff})` có lý do; ca đã Hoàn thành đối soát → đường sửa thẳng nhân sự `app_ca_recon_direct` mục
  `nhan_su`) — người làm tra `pg_get_functiondef` bản đang chạy, không gọi thẳng bảng nếu đã có hàm. Tính là **làm thêm,
  không x2**, giờ theo HRM, lý do "Bù từ HRM". Không đụng tiền của ca.
- Dấu "bù từ HRM" (ai bấm, lúc nào, khoá dòng HRM) lưu ở bảng mới (vd `bc_hrm_bu`) để tô màu ở bảng ngày và để **Bỏ bù** gỡ
  đúng người đã thêm. Đổi sang làm thay / x2 vẫn làm ở Duyệt theo buổi như mọi người khác.
- Chỉ Chủ + Quản lý tổng. Tháng đã khoá → từ chối.

### 6.2 Khoá tháng (đợt 3)
- Bảng mới (vd `bc_thang_khoa(month, by, at)`) + hàm `app_bc_chot(p_month)` / `app_bc_mo_lai(p_month)` (Mở lại: chỉ Chủ).
- Một hàm nội bộ `app__bc_khoa(ngày)` gọi ở **mọi hàm ghi nhân sự / nghỉ / làm hộ / x2 / giờ của ca** trong tháng đã khoá:
  ít nhất `app_cv_save`, `app_cv_save_one`, `app_cv_approve`, `app_cv_approve_buoi`, `app_cv_doi_lich`, `app_cv_bo_dong_chuyen`,
  hàm đổi cơ sở, phần `staff` của `app_ca_recon_save`, mục `nhan_su` của `app_ca_recon_direct`, sửa giờ (`gio_sua`), và hàm bù 6.1.
  Người làm phải dò đủ (grep cả `supabase/` lẫn hàm đang chạy) — lọt một đường là thất bại.
- **Không** chặn phần tiền của ca (thu chi, đối soát tiền, Hoàn thành / Mở lại đối soát tiền).
- Web: các nút Thêm người / Sửa / Duyệt của ngày trong tháng khoá bị mờ + dòng "Tháng … đã chốt bảng công — Chủ mở lại ở
  Đối soát lương HRM" (Duyệt theo buổi, trang đối soát ca, Bảng công).

### 6.3 Đợt 1 (không đổi luật lương)
- Có thể không cần SQL: phiếu HRM đọc từ file; tích vẫn ở `bc_hrm_xong`. **Nhưng nghĩa của dấu tích dòng phiếu đổi**
  (trước: "đã làm trên HRM" → bỏ khỏi file; nay: "đồng ý lập" → vào file). Người làm phải xử lý dấu tích cũ của tháng 11
  (vd đổi khoá dấu tích để dấu cũ không bị hiểu sai) và nói rõ với anh trước khi lên web.
- "Vàng chờ file" cần nhớ dấu tích; "xanh" tính lại từ file mỗi lần — không lưu.

## 7. Đợt làm (em đề xuất)
1. **Đợt 1 — giao diện, không đụng luật lương:** khung 5 bước; ② Phiếu trên HRM; ③ bộ lọc nhân viên + việc cần làm, nhãn việc,
   luật ô tích (tự tích / vàng / xanh), người xong thu gọn, phiếu trên dòng + tiền ăn thông ca gập, tích = vào file,
   "+ Phiếu cộng / trừ" trong khung người, khung tải lại; ⑤ 5a + 5b. Bài thử trình duyệt mới cho từng phần.
2. **Đợt 2 — Bù vào web + ④ bảng công theo ngày** (vùng khoá 2, có SQL): gửi anh số giờ trước – sau từng người rồi mới lên web.
3. **Đợt 3 — 5c Chốt + khoá tháng** (vùng khoá 2, có SQL): dò đủ mọi đường sửa, thử chặn từng đường.

## 8. Để người làm tự quyết
Tên hàm / bảng, cách lưu dấu, bố cục chi tiết và chữ (theo mẫu và cách web đang làm), cách xử lý dấu tích cũ (6.3) — nhớ ghi lại.
- **Dòng đã sửa vẫn phải còn để hiện xanh:** hiện nay dòng lệch đã sửa trên HRM thì tự mất khỏi danh sách khi tải file mới. Muốn
  "xanh + thu gọn" thì web phải nhớ các dòng lệch đã từng có của tháng (vd lưu khoá dòng lần đầu thấy lệch, hoặc dựa vào dấu tích)
  để dòng đã khớp hiện xanh thay vì biến mất. Người làm chọn cách lưu, không làm mất số đếm hiện có.
- Bù ca trùng giờ với một ca web khác của chính người đó cùng ngày → từ chối, báo rõ.

## 9. Điều em tự quyết, anh chưa xác nhận (anh xem khi đọc)
- Ai bấm Bù / thêm phiếu: Chủ + Quản lý tổng; Mở lại tháng: chỉ Chủ.
- Ca web chưa chốt: không bù, báo chốt ca trước.
- Dòng vàng "chờ file" vẫn mở khoá xuất file; còn thiếu phiếu ở 5b vẫn chốt được (chỉ nhắc).
- Người xong giữ chỗ cũ; dòng chỉ để xem không vào nhóm việc nào; bộ lọc nhân viên dùng chung cho bước 2.
- Nút "Ngày này đã đủ người" ở bước 4; nút "Bỏ bù".
- Chia 3 đợt như mục 7.
- Bảng kiểm ở 5c chỉ nhắc, không chặn nút Chốt.

---

## Phụ lục — nhật ký các điểm anh nói (10/12/2026)


1. **(10/12) Tải file HRM lên → thấy toàn bộ phiếu cộng / trừ tiền kèm nội dung, của từng người, từng ngày.**
   Anh xác nhận phần này gồm (chọn "Đúng vậy"):
   - Mọi phiếu cộng / trừ **đã lập trên HRM**, kèm ghi chú — lấy từ trang "Phiếu cộng tiền, trừ tiền" của file Báo cáo lương
     (cột: Mã nhân viên, Nhân viên, Loại phiếu, Tên phiếu, Loại, Phạm vi, Ngày áp dụng, Giá trị, Ghi chú).
   - Các ca HRM phạt **"Không hoàn thành giao việc"** — cột "Phạt Không hoàn thành giao việc" của trang "Lương theo ca".
   - KHÔNG đưa vào phần này: phạt đi muộn / về sớm / quên chấm vào – ra, phụ cấp ca, phiếu web tính ra (x2, trừ nghỉ, thông ca, nhập tay).

   Số tháng 11 (file anh xuất trước khi nhập phiếu của web): 15 phiếu, đều là phiếu trừ "Phiếu phạt" có ghi chú lỗi cụ thể;
   23 ca phạt Không hoàn thành giao việc, tổng 2.200.000đ.

2. **(10/12) Dòng "HRM có, web không" → anh bấm là web tạo bù ca đó trên web, để hai bên giống nhau.**
   Dòng này hiện là `thua_hrm` (HRM có công, web không ghi đi làm; tháng 11 khoảng 41 ca), hiện chỉ để "kiểm tra".
   Web đã có sẵn chỗ thêm người vào ca: "Thêm người vào ca" ở Duyệt theo buổi, "Thêm người hỗ trợ" ở trang đối soát ca.
   Anh chọn **"Bấm là thêm luôn"**: một cú bấm, web ghi người đó đi làm ca đó, giờ theo HRM, tính là làm thêm (không x2);
   muốn đổi làm thay / x2 thì sửa sau ở Duyệt theo buổi.
   Em đề xuất (anh chưa xác nhận): ai bấm được = Chủ + Quản lý tổng (như khoản nhập tay).
   ⚠ Đụng **vùng khoá 2** (ghi đi làm / làm hộ, nhân sự ca đã Hoàn thành đối soát, giờ công) — đã báo anh 10/12; chưa sửa.

3. **(10/12) Bảng công theo ngày ở bước cuối, giống "Duyệt theo buổi" (menu Yêu cầu duyệt).**
   Lời anh: "tạo 1 bảng công mới giống tab yêu cầu duyệt nên tách riêng phần đã duyệt và phần bổ sung, khi đối soát bước cuối
   t sẽ xem lại để chốt xem đã đủ người chưa"; "bảng theo ngày giống duyệt theo buổi … nhân viên được bù từ hrm có thể sẽ có
   màu khác để t phân biệt".
   Em hiểu (đang hỏi lại anh): thanh chọn ngày + các ca, mỗi cơ sở một cột liệt kê người làm; người được bù từ HRM tô màu riêng;
   anh xem từng ngày để chốt ca đã đủ người chưa.

4. **(10/12) Lúc đối soát lương thì mọi ca đã chốt xong → bảng công theo ngày ở bước cuối là BẢNG CHUẨN CUỐI CÙNG.**
   Hệ quả em ghi: ca web chưa có phiếu chốt ca là trường hợp hiếm → em đề xuất bấm bù thì báo "ca chưa chốt — chốt ca trước",
   không tự tạo (cách an toàn; anh chưa xác nhận).

5. **(10/12) Chốt xong thì KHOÁ CẢ THÁNG** (anh chọn): nút "Chốt bảng công tháng" → không ai thêm / sửa người làm, nghỉ, x2
   của tháng đó nữa; muốn sửa thì Chủ bấm Mở lại. Mục đích: số đã nhập HRM không bị đổi ngầm.
   ⚠ Khoá mới ở máy chủ, đụng vùng khoá 2 (mọi hàm ghi nghỉ / làm hộ / nhân sự ca phải kiểm tra khoá tháng).

6. **(10/12) Giữ nguyên các phần cũ, xếp vào bước 3** (lệch giờ; nghỉ trừ / phạt, x2, HRM tự phạt 200.000đ; khoản nhập tay;
   xuất file phiếu nhập HRM).

7. **(10/12) Tải lại file HRM sau khi nhập phiếu để kiểm tra lần cuối — đặt Ở BƯỚC 3** (anh hỏi "bước 4 sẽ là bước tải lại
   phiếu để đối soát đúng k", em chưa có bước đó; anh chọn "thêm ở bước 3"). Mẫu: khung "Tải lại file HRM — kiểm tra lần cuối"
   cuối bước 3, sau Xuất file: chọn file mới → web thay file cũ, tính lại, chỉ báo còn thiếu gì (phiếu đã nhập đủ / còn thiếu,
   lệch ca còn, HRM còn phạt, phiếu HRM có mà web không). Bước 5 nhắc lại "phiếu còn thiếu" trước khi chốt.
   Em tự quyết (chưa xác nhận): còn thiếu vẫn sang bước 4 / chốt được, chỉ nhắc — không chặn.

8. **(10/12) Có bộ lọc theo nhân viên** ở bước 3 — ô chọn đầu thanh lọc (gõ mã / tên để tìm), cạnh lọc cơ sở / kiểu lệch /
   chỉ hiện chưa xử lý. Em đề xuất (chưa xác nhận): cùng bộ lọc này dùng cho bước 2 (Phiếu trên HRM, xem theo từng người).

9. **(10/12) Lọc theo việc cần làm** (anh chọn "Lọc theo việc cần làm", thêm vào cạnh lọc kiểu lệch): Sửa trên HRM (thêm công,
   giờ ra, chi nhánh, ít giờ, xoá ca xếp thừa / HRM đang phạt) · Bù vào web · Lập phiếu trên HRM (thiếu phiếu cộng / trừ, khoản
   nhập tay) · Duyệt trên web (nghỉ / x2 chưa duyệt). Mỗi dòng ghi rõ "→ <việc>" ở đầu cột Lệch · việc cần làm.
   Em xếp nhóm (chưa xác nhận): dòng chỉ để xem (nghỉ khớp, x2 khớp) không vào nhóm nào.

10. **(10/12) Người nào xong thì hiện màu xanh và thu gọn lại.** Mẫu: khung người thành một dải xanh "✓ NV … · xong n/n dòng",
    bấm "Mở ra xem" để xem lại. Em hiểu "xong" (chưa xác nhận) = mọi dòng của người đó đã tích (đã xem / để nguyên / đã làm)
    hoặc đã hết lệch sau khi tải lại file / đã bù. Em giữ chỗ cũ trong danh sách, không dời người xong xuống cuối (chưa hỏi).

11. **(10/12) Dòng "HRM không có ca" KHÔNG tích tay được** — phải đợi tải bản file HRM cuối cùng lên, file có ca thì web TỰ TÍCH.
    Hệ quả (đã báo anh): những dòng này không "để nguyên" được nữa → chưa sửa trên HRM thì vẫn khoá tải file phiếu.
    Mẫu: ô tích mờ + dòng chữ "thêm ca trên HRM rồi tải lại file, web tự tích"; khung tải lại báo "Tự tích n ca".

12. **(10/12) Hỏi từng hạng mục (anh: "hãy hỏi t từng hạng mục 1"):**
    - **Thiếu giờ ra:** "t sẽ cho tích nhưng k hiện xong vì phải tải hrm lên mới xanh được" → TÍCH TAY ĐƯỢC (ý: đã sửa trên HRM),
      nhưng dòng / người đó KHÔNG xanh cho tới khi file HRM mới có giờ ra. Em giữ (chưa xác nhận): ô tích vẫn mở khoá file phiếu như hiện nay.
    - **HRM đang phạt / quên chấm công / đổi quán:** tích được, xanh khi tải file (file mới hết phạt / đã chấm công).
    - **Khác chi nhánh / khác ca:** tích được, xanh khi tải file (file mới khớp cơ sở / ca).
    - **Thiếu phiếu cộng / trừ** (nghỉ trừ, x2, khoản nhập tay): "tích sẽ lên phiếu luôn cho t, xanh khi tải file đủ" →
      TÍCH = ĐỒNG Ý LẬP PHIẾU, phiếu vào ngay file nhập HRM; **chưa tích thì chưa vào file** (anh chọn — ĐỔI so với hiện nay,
      hiện web tự cho mọi phiếu vào file và tích nghĩa là "đã làm trên HRM" thì bỏ khỏi file). Xanh khi file HRM mới có đủ phiếu.
    - Chưa hỏi, giữ như cũ: HRM ít giờ hơn web, tiền mặt + HRM (tích = để nguyên = xong); nghỉ / x2 đã khớp (chỉ xem).
    - Nguyên tắc rút ra (chưa xác nhận): dòng phải sửa trên HRM chỉ XANH khi file HRM xác nhận; người xanh + thu gọn khi mọi dòng xanh.

13. **(10/12) Phiếu cộng / trừ nằm ngay ở từng người, từng dòng cần phiếu** ("thêm phiếu cộng phiếu trừ trực tiếp ở đây luôn";
    "phiếu sẽ hiện ở từng người, từng dòng mà cần phiếu, riêng phiếu tiền ăn thông ca sẽ ẩn đi vì nhiều").
    - Dòng nào cần phiếu (nghỉ trừ, x2, phạt bỏ ca, khoản thêm tay) thì phiếu hiện ngay trên dòng đó, kèm ô tích = lập phiếu.
    - **Phiếu tiền ăn thông ca khác chi nhánh: ẩn (gập) vì nhiều.**
    - Em đề xuất (chưa xác nhận): nút "+ Phiếu cộng" / "+ Phiếu trừ" trong khung từng người thay cho "+ Khoản" + khối nhập tay riêng.
14. **(10/12) Tải phiếu lên HRM sau cùng:** "khi chốt xong bước này sang bước 4 xong hết t mới tải lên hrm" → Xuất file nhập HRM
    dời ra sau bước 4 (không còn ở cuối bước 3). Anh chọn **"Bước 5 gộp: Xuất → kiểm tra → Chốt"**:
    5a Xuất file phiếu nhập HRM (chỉ phiếu đã tích) · 5b tải lại Báo cáo lương → phiếu đã có thì dòng phiếu ở bước 3 tự xanh,
    báo còn thiếu · 5c Chốt bảng công (khoá). Bước 3 vẫn giữ khung tải lại file để kiểm tra ca / giờ / chi nhánh đã sửa.
    Khối "Khoản cộng / trừ nhập tay" riêng và phần "Phiếu cộng / trừ" gập cuối bước 3 BỎ — thay bằng phiếu ngay trên dòng +
    nút "+ Phiếu cộng" / "+ Phiếu trừ" trong khung người (mở ô nhập ngay dưới khung: ngày, cơ sở, số tiền, nội dung).

### Thứ tự trang (ghép từ các điểm trên)
1. Tải file HRM lên · 2. Phiếu trên HRM (điểm 1) · 3. So ca web ↔ HRM + mọi phần cũ + nút bù (điểm 2, 6) ·
4. Bảng công theo ngày, người bù từ HRM tô màu (điểm 3, 4) · 5. Chốt bảng công tháng → khoá (điểm 5).

### Bản mẫu (artifact riêng tư của anh, "Đối soát lương HRM — mẫu cách A")
- 10/12 anh nhắc: **bước 3 phải hiện đủ thông tin đã chốt** (mẫu đầu chỉ vẽ vài dòng). Đã vẽ lại bước 3 theo đúng trang đang chạy
  (`bang_cong_hrm_ca.js`): dòng đầu còn lệch / HRM ít giờ / số đếm / HRM tự phạt / nghỉ – x2; bộ lọc; khung từng người (ô tích,
  Web | HRM | Lệch, các nhãn Thêm công, Thiếu giờ ra, HRM có web không, HRM đang phạt, Nghỉ trừ, HRM ít giờ, khoản nhập tay,
  x2, Khác chi nhánh); ca nghỉ không trừ gập; phần "ngoài danh sách"; lệch giờ nhỏ gập; "Không tính là lệch"; khoản nhập tay;
  phiếu cộng / trừ + xuất file (gập). Chỉ THÊM nút "Bù vào web".

### Còn để ngỏ lúc chốt
- Nút "Ngày này đã đủ người" (em tự thêm) — anh không nói bỏ; giữ (mục 9).
- (Đã giải quyết bằng các điểm 6–14 và bản mẫu; anh nói "chốt" 10/12.)
