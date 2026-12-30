# Thẻ "Theo loại việc" (Đối soát lương HRM) — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm thẻ "Theo loại việc" vào trang Chốt tháng › Đối soát lương HRM: gom việc của mọi ngày chưa chốt đã qua thành 8 nhóm, lọc theo nhân viên, bấm nút chọn như trang ngày, Chủ cho máy sửa cả loạt (hộp không tích sẵn).

**Architecture:** Hàm thuần mới `bln_loai_tinh.js` quét tháng bằng chính `nhomNgay` / `goiSuaSom` của trang ngày (không tính lại luật lương), chia dòng vào nhóm theo `cho.loai` của `xuLy`. Tệp vẽ mới `bln_loai.js` dùng lại nút `nutChon` / `nutHoan` của trang ngày. Trang `pages/bang_luong_ngay.js` thêm thẻ, trạng thái, địa chỉ, bộ bắt sự kiện, hộp gửi máy gọi `app_bln_sua_som` từng ngày.

**Tech Stack:** JavaScript thuần (ES modules, `html\`\`` của `ui.js`), Supabase RPC sẵn có, bài thử node/jsc + Playwright (`kiem_tra/trinh_duyet`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-30-loc-theo-loai-viec-design.md`

## Global Constraints
- KHÔNG đổi máy chủ, KHÔNG tệp SQL mới; chỉ gọi hàm có sẵn: `app_bc_hrm_xong` (lưu nút chọn), `app_bln_ngay_doc`, `app_bln_sua_som` (tệp 363).
- KHÔNG tính lại luật lương / phạt / giờ (vùng khoá 2): mọi cách xử lý, khoá, việc máy lấy từ `xuLy` / `nhomNgay` / `goiSuaSom` của `bln_ngay_tinh.js`.
- Phạm vi: ngày `< hom_nay` và chưa chốt (`!MUC.get(d)?.chot`). Tháng đã Chốt tháng: chỉ xem, không nút.
- 8 nhóm, thứ tự nút: Ghép mã với HRM · Ca thiếu trên HRM · Ca thiếu / sai trên web · Giờ · Nghỉ & x2 · Phạt & phiếu · Định biên · Trả ngoài.
- Chia nhóm theo `cho.loai`: `ma`→ghep · `them`,`thieu_cc`→ca_hrm · `khongca`,`nghi_cong`,`khac_cs`,`khac_ca`,`bu`→ca_web · `gio`,`thieu_ra`→gio · `tm_tien`,`tm_cong`→tra · còn lại (`phat2`,`phat_lech`,`phat_khac`,`phat_tu`,`phieu_hrm`,`bo`,`la`,`ft_sai`, loại lạ)→phat. Nghỉ & x2 = dòng `kieu === 'nghi'` hoặc có khoản `tru` / `phat` / `x2` (luôn trùng với nhóm khác). Định biên = ca × cơ sở có `db.xl`.
- Số trên nút = số dòng còn chỗ chưa chọn của nhóm (Ghép = mã web chưa ghép + dòng "mã chỉ có trên HRM" chưa chọn; Nghỉ & x2 = anh phải chọn + máy làm; Định biên = ca chưa Đồng ý; lọc người thì Định biên "— không theo người"). Hết việc: "0 — xong".
- Hộp "Cho máy sửa cả loạt": chỉ Chủ, chỉ nhóm Ca thiếu trên HRM · Nghỉ & x2 · Phạt & phiếu; dòng = dòng `goiSuaSom` của ngày Cần xử lý / Sẵn sàng thuộc nhóm (+ lọc người); KHÔNG tích sẵn; "Đã tích n / N dòng"; nút Gửi mờ khi 0; ngày nào tích quá 60 việc máy thì báo, không gửi; trước khi gửi tải lại số liệu, ngày nào số khác lúc mở hộp thì dừng; gửi lần lượt từng ngày, lỗi thì dừng, báo đã gửi ngày nào.
- Mã DOM mới dùng tiền tố `blo-` (`#blo`, `.blo-…`); khoá chọn giữ nguyên khoá của trang ngày.
- Mọi import trong `docs/js` có `?v=<số bản>` (chạy `python3 kiem_tra/so_ban.py --sua` sau khi thêm tệp).
- Bài thử chỉ dùng tên / mã / số tiền giả.

## Review Focus
1. Bấm nút chọn ở thẻ mới cho dòng của ngày khác ngày đang mở ở thẻ Theo ngày → khoá lưu đúng (khoá đã chứa ngày của dòng), dòng ở lại hiện ✓ + Hoàn tác — bài thử trình duyệt L3.
2. Số liệu đổi giữa lúc mở hộp và lúc gửi (người khác bấm, file HRM mới) → dừng ở ngày đó, không gửi — hàm `soSanh` thuần (Task 1) + bài thử L6.
3. Một ngày tích quá 60 việc máy → hộp báo ngày đó, nút Gửi mờ — `quaTai` (Task 1).
4. Lọc một người không có việc ở nhóm đang xem → nút "0 — xong", danh sách trống có chữ, không lỗi — Task 1 + L4.
5. Dòng máy đã nhận việc (Sửa các dòng đã chọn) → khoá, không nút, hộp không mời lại — Task 1 (doc.khoa / doc.may) + L5.

---

### Task 1: Hàm thuần `bln_loai_tinh.js`

**Files:**
- Create: `docs/js/bln_loai_tinh.js`
- Test: `kiem_tra/bln_loai_tinh.mjs`

**Interfaces:**
- Consumes: `nhomNgay`, `dongKhoa`, `goiSuaSom`, `soHrm` (`bln_ngay_tinh.js`); `maGon` (`bang_cong_hrm_tinh.js`).
- Produces:
  - `NHOM: [[k, ten]]` (8 nhóm theo thứ tự), `nhomCho(loai) → k`, `laNghiX2(r) → bool`, `MAY_NHOM = ['ca_hrm', 'nghi', 'phat']`.
  - `quetLoai({ B, ctx: (d)=>ctx, tt: Map|[], T: [{d,trang,vi}], ds, homNay, docs: Map }) → Q = { ngay: [{ d, t, san, vi, rows, c, doc, dong: [Dg], db: [Db] }] }` — `Dg = { r, x, dong, g, nhom: Set, mo: Set, nghi, may, buGio: [tich], khoa }`, `Db = { ca, cs, db }`.
  - `demLoai(Q, { ai, can }) → { ghep, ca_hrm, ca_web, gio, nghi, phat, dinh (null khi lọc người), tra, nghiSub: { chon, may, xong }, gioMay }`.
  - `dsLoai(Q, k, { ai, sub }) → [{ d, t, san, vi, dong: [Dg], db: [Db] }]` (chỉ ngày có dòng; `sub` cho Nghỉ & x2: 'chon' | 'may' | 'xong').
  - `gioMayDs(Q, { ai }) → [{ d, dg }]` (dòng có ô tím bù giờ đang tích).
  - `nguoiLoai(Q, { can }) → [{ g, ma, ten, n }]` (người còn việc, n = tổng số việc các nhóm trừ Nghỉ & x2).
  - `hopLoai(Q, k, { ai }) → { ngay: [{ d, ds: [{ dong, r, viec, khoa, chu }] }], n, xam: [{ d, r, ly }], chua }`.
  - `quaTai(chon) → [d]` (ngày có tổng việc máy đã tích > 60); `soSanh(ds) → chuỗi` (dấu của các dòng để so trước khi gửi).

- [ ] **Step 1: Viết bài thử** — dữ liệu giả 4 ngày (ngày 1 sẵn sàng: dòng HRM không có ca + bù cả ca, dòng lệch 2,5 giờ, dòng HRM tự phạt, dòng nghỉ có trừ + người làm hộ x2 (việc máy x2), dòng bù giờ (việc máy quên); ngày 2 còn buổi chưa duyệt: dòng nghỉ có việc máy; ngày 3 đã chốt; ngày 4 = hôm nay). Ý kiểm: số từng nhóm; ngày đã chốt / chưa qua không vào; dòng đã chọn vẫn ở danh sách, số giảm; lọc người; Định biên `null` khi lọc người; Nghỉ & x2 ba phần; dòng bù giờ chỉ ở `gioMayDs`; hộp Nghỉ & x2 = đúng dòng của `goiSuaSom` ngày 1, ngày 2 nằm ở `xam` kèm lý do; dòng khoá (`doc.khoa`) không vào hộp; `quaTai` với 61 việc; `soSanh` đổi khi việc đổi; mọi dòng còn chỗ chưa chọn nằm ở ít nhất một nhóm ≠ Nghỉ & x2.
- [ ] **Step 2: Chạy** `node kiem_tra/bln_loai_tinh.mjs` → LỖI (chưa có tệp).
- [ ] **Step 3: Viết `bln_loai_tinh.js`** theo Interfaces + Global Constraints. Khoá dòng như `soChot`: `dongKhoa`, trùng thì `#2`, `#3` theo thứ tự `nhomNgay` (mọi khối, kể cả Lela Box / khoản). `khoa` = `doc.khoa` có `dong`. `san` = trạng thái ngày `can_xu_ly` / `san_sang`.
- [ ] **Step 4: Chạy** `node kiem_tra/bln_loai_tinh.mjs` → ĐẠT; chạy lại `node kiem_tra/bln_ngay_tinh.mjs`, `node kiem_tra/bln_nguoi_tinh.mjs` → ĐẠT.
- [ ] **Step 5: Commit.**

### Task 2: Vẽ thẻ `bln_loai.js`

**Files:**
- Create: `docs/js/bln_loai.js`
- Modify: `docs/js/bln_ngay.js` (thêm `export` cho `nutChon`, `nutHoan`)

**Interfaces:**
- Consumes: Task 1 (`NHOM`, `demLoai`, `dsLoai`, `gioMayDs`, `nguoiLoai`, `hopLoai`), `nutChon` / `nutHoan` / `ghiChu`.
- Produces: `LOAI_CSS` (chuỗi CSS, tiền tố `#bln .blo-`), `loaiHtml({ Q, k, ai, sub, can, ghep, chu, khoaThang, ml }) → html`, `hopHtml(H, { k, ten }) → html` (form `#blo-hop-f`, ô `input[name=blo-dg]` không tích, `#blo-hop-dem`, nút `#blo-gui` mờ).
- Bố cục theo bản vẽ: ô "Nhân viên" (`select#blo-ai`, "Tất cả nhân viên", "mã – tên (n việc)", nút `#blo-bo` "Bỏ lọc") · hàng nút nhóm `button[data-loai]` · đầu nhóm "Tên · n dòng còn phải chọn · m ngày" + chữ giải thích + (Chủ, nhóm có máy) `#blo-may` "Cho máy sửa cả loạt (n)" · mỗi ngày: "Thứ … dd/mm" + chữ xám ngày chưa sẵn sàng + `a[data-den]` "Mở ngày dd/mm" · bảng Cơ sở · ca | Nhân viên | Giờ web / HRM | Lý do | Xử lý; Định biên: Ca · cơ sở | Định biên | Có mặt | Lệch | Xử lý · Giờ: thêm bảng chỉ xem "Quên check out / check in · n dòng · máy tự bù khi Chốt ngày" · Nghỉ & x2: ba nút `button[data-sub]` · Ghép: khung ghép (`ghep`) + bảng mã HRM có ca chưa thuộc ai + dòng "mã chỉ có trên HRM". Ô tím chỉ xem: "☑ Máy … · sau khi Chốt ngày dd/mm". Dòng khoá: "🔒 Máy đã nhận việc — dòng khoá · Muốn đổi: Mở ngày → Mở lại dòng".

- [ ] **Step 1:** export `nutChon`, `nutHoan` ở `bln_ngay.js`; viết `bln_loai.js`.
- [ ] **Step 2:** kiểm cú pháp `node --check` cả hai tệp; `node kiem_tra/bln_ngay_tinh.mjs` vẫn ĐẠT.
- [ ] **Step 3: Commit** (gộp với Task 3 nếu chưa vẽ được độc lập).

### Task 3: Gắn vào trang `pages/bang_luong_ngay.js`

**Files:**
- Modify: `docs/js/pages/bang_luong_ngay.js`

**Interfaces:**
- Consumes: Task 1, Task 2, `canGhep` / `ghepHtml` (`bln_cuoi.js`).
- Produces: thẻ `#bln-xem-loai` "Theo loại việc" (giữa Theo nhân viên và Cuối tháng); địa chỉ `&xem=loai&loai=<k>&ai=<người>`; vùng `#blo`.
- Việc: (a) `xem` nhận 'loai'; trạng thái `loaiK`, `loaiAi`, `loaiSub`; (b) `loaiTab()` + `veLoai()` (tính lại `TT` rồi vẽ, giữ chỗ cuộn) + `docLoai()` nạp `app_bln_ngay_doc` các ngày chưa chốt đã qua có `may.tong > 0` rồi vẽ lại; (c) `ghepW()` trả rỗng khi đang ở nhóm Ghép (khung vẽ trong nhóm, khỏi trùng ô chọn); (d) tách đoạn nút chọn / Hoàn tác của thẻ ngày thành `bamChon(bc, ve2)` dùng chung (giữ nguyên hành vi, kể cả giới hạn 2 ca thử việc); (e) bộ bắt sự kiện thẻ mới: nút nhóm, nút phần (Nghỉ & x2), ô Nhân viên, Bỏ lọc, nút chọn / Hoàn tác (`bamChon(bc, veLoai)`), link `ghep` (mở khung ghép đang có), link `tm`, `#blo-may` → hộp; (f) hộp: nạp sổ ngày, `hopLoai`, đếm "Đã tích n / N dòng", `quaTai` → mờ nút + chữ đỏ; gửi: `napThangLai()`, đọc lại sổ từng ngày, `soSanh` khác thì dừng; `rpc('app_bln_sua_som', { p_ngay, p_moi, p_khoa, p_lai: null })` từng ngày; xong vẽ lại + báo `#blo-gui-kq`.

- [ ] **Step 1:** sửa trang theo (a)–(f).
- [ ] **Step 2:** `node --check docs/js/pages/bang_luong_ngay.js`; `python3 kiem_tra/so_ban.py --sua`; `python3 kiem_tra/so_ban.py` → không lỗi.
- [ ] **Step 3: Commit.**

### Task 4: Bài thử trình duyệt `flow_bln_loai.js`

**Files:**
- Create: `kiem_tra/trinh_duyet/flow_bln_loai.js` (dòng đầu `// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_bln_loai`)
- Modify: `~/Milano_tien_ich/ds_thu/vung_khoa_luong.txt` (thêm role=chu + role=qlt + role=ql)

- Ý kiểm: L1 thẻ mở, 8 nút đúng số (dữ liệu giả); L2 bấm nhóm → danh sách theo ngày, có "Mở ngày"; L3 bấm nút chọn ở dòng ngày khác → `app_bc_hrm_xong` nhận đúng khoá, dòng ở lại ✓ + Hoàn tác, số trên nút giảm; Hoàn tác trả lại; L4 lọc một người → số đổi, Định biên "không theo người", Bỏ lọc; L5 (Chủ) hộp không tích sẵn, nút Gửi mờ tới khi tích, gửi → `app_bln_sua_som` đúng ngày + đúng việc, dòng khoá; (Quản lý tổng) không có nút hộp; (Quản lý cơ sở) không vào được; L6 số đổi giữa lúc mở hộp và gửi → dừng, không gọi máy chủ; L7 "Mở ngày dd/mm" sang thẻ Theo ngày đúng ngày; L8 không tràn ngang (máy tính + 390px).
- [ ] **Step 1:** viết bài thử; chạy `~/Milano_tien_ich/chay_thu.sh <worktree> <danh sách tạm>` (máy tính + 390px) → ĐẠT.
- [ ] **Step 2:** chạy `python3 kiem_tra/chon_bai_thu.py --chay` (bài liên quan tệp đã sửa) → ĐẠT.
- [ ] **Step 3: Commit.**

### Task 5: Soát trên bản sao số thật + bộ vùng khoá

- [ ] Lấy số tháng 12 từ bản sao (`dem/lay.sh` + `app_bln_thang`, `app_cv_nghi_han_ds`, sổ ngày có việc máy); chạy `quetLoai` / `demLoai` / `hopLoai` bằng node: (a) mọi dòng còn chỗ chưa chọn của ngày chưa chốt đã qua nằm ở ≥ 1 nhóm việc (không sót); (b) số từng nhóm so với số lúc thiết kế (83 · 11 · 15 · 34 · 165 · 24 · Nghỉ & x2 62 = 24 + 38) — khác thì giải thích; (c) mỗi ngày: việc của hộp = việc của "Sửa các dòng đã chọn" (goiSuaSom) cho cùng dòng.
- [ ] Chạy bộ vùng khoá lương đầy đủ + `bln_sau.txt`, `hrm_may.txt` trên bản đã ghép (máy tính + 390px) → ĐẠT.
- [ ] Gửi anh số trước – sau (số dòng từng nhóm, vài dòng ví dụ, việc máy hộp sẽ gửi) — chờ "ok".

### Task 6: Tài liệu + đưa lên (sau khi anh "ok")
- [ ] `TINH_NANG_DA_CHOT.md`: thêm mục con ở mục chốt lương theo ngày (grep tiêu đề, không đọc cả tệp) + dòng Mục lục; `BAN_GIAO.md`: ghi việc + bài học; bản thiết kế: trạng thái "đã làm".
- [ ] `git fetch`, ghép lên `origin/main`, chạy lại bài thử liên quan, `~/Milano_tien_ich/dua_len.sh <worktree> <ghi chú.json>` (số bản = origin/main + 1, ghi `app_releases`), mở web thật kiểm tra.
