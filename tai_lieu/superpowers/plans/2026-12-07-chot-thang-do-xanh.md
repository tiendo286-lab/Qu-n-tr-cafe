# Chốt tháng xếp theo màu — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang Chốt tháng (một quán + Tổng hợp) xếp việc và tô khung theo màu: đỏ cần xử lý, vàng chờ kế toán / Chủ, xanh đã xong, xám để biết — đúng mẫu anh Tiến duyệt 07/12.

**Architecture:** Chỉ giao diện. Phần quyết định màu / thứ tự viết thành hàm thuần trong `docs/js/chot_thang_tinh.js` (có bài thử node); `pages/chot_thang.js` và `chot_thang_no.js` chỉ vẽ theo kết quả. Mọi nút giữ lớp / mã / lệnh cũ.

**Tech Stack:** JavaScript thuần (ES modules), mẫu `html\`\`` của `ui.js`, CSS trong hằng `STYLE` của `pages/chot_thang.js`; bài thử node `.mjs` + Playwright (`~/Milano_tien_ich/chay_thu.sh`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-07-chot-thang-do-xanh-design.md` (mẫu: trang riêng tư "Mẫu Chốt tháng — đỏ cần xử lý, xanh đã xong").

## Global Constraints

- Không tệp SQL; không đổi `rpc(...)` nào, không đổi điều kiện chặn Chốt tiền / Chốt tháng, không đổi số.
- Giữ nguyên mọi `id` / lớp nút đang có (`#ct-close`, `#ct-tien-go`, `.ct-tpc`, `[data-tp]`, `#ct-tp-all`, `#ct-chuamo`, `.ctn-thu`, `.ctn-tl`, `.ctn-qc`, `.ct-rok`, `.ct-khook`, `#ct-lq`, `#ct-han`, `#ct-tg`…). Không sửa thân hàm của nút Đã thu / Trừ lương (vùng khoá 1, 2).
- Màu lấy biến web: đỏ `--off-bg #fbe2df / --off-line #dc2626 / --off-ink #7f1d1d`; vàng `--warn-*`; xanh `--ok-*`; xám `#efe9e1` / chữ `#5c4d42`. Luôn kèm chữ / số / ✓, không chỉ màu.
- Chữ: "Quản lý: Chốt tiền", "Chủ: Chốt tháng" — KHÔNG "Bước 1 / Bước 2". Nhãn việc: "chặn Chốt tiền", "chặn Chốt tháng".
- Thứ tự các khung tiền giữ như nay; chỉ danh sách việc xếp lại.
- Máy chủ cũ (không có `TX` = `app_fin_tien_xem`): trang vẽ khung "Còn thiếu để chốt tháng" kiểu cũ như nay.
- 390px không tràn ngang. Số bản: `version.json` của `origin/main` + 1 lúc đưa lên.

## Review Focus

- Dòng "Còn thiếu để chốt tháng" mà danh sách việc báo đã xong nhưng máy chủ vẫn chặn Chốt tháng → dòng đó PHẢI hiện (đỏ, "chặn Chốt tháng"), không bị coi là trùng mà mất.
- Đã Chốt tiền (danh sách việc gập) mà Chủ còn việc chặn Chốt tháng (Quỹ ngoài chưa chia, phiếu rút chờ nhận, ghép lương) → vẫn thấy các dòng đó.
- Quản lý (role ql) sau Chốt tiền: không thấy nút sửa nào mới hiện ra vì đổi bố cục.
- Tháng chưa kết thúc / tháng không có ca nào: khung không có số không được tô đỏ giả (xám "Hết tháng mới rút" / "Chưa có").
- Điện thoại 390px: bảng Phải rút về 3 cột và bảng Tổng hợp cuộn ngang trong khung, không đẩy cả trang.

---

### Task 1: Hàm thuần quyết định màu và thứ tự

**Files:**
- Modify: `docs/js/chot_thang_tinh.js` (thêm ba hàm xuất)
- Test: `kiem_tra/chot_thang_mau.mjs` (mới)

**Interfaces:**
- Produces:
  - `xepMau(DS) -> { do: Item[], vang: Item[], xanh: Item[], chanTien: number }` — `DS` là kết quả `danhSachViec`; `Item` giữ nguyên đối tượng việc. `do` = việc `!ok` có `cls` `todo` hoặc `nhac` (todo trước, giữ thứ tự gốc trong từng loại); `vang` = `cls === 'cho'` chưa ok; `xanh` = `ok`. `chanTien` = số việc `chan && !ok`.
  - `MISS_VIEC` = `{ in_progress: 'phieu', ca_left: 'ca', uncat: 'xep', gap: 'lech', no_khach: 'no_khach', thieu_phieu: 'phieu', ca_du: 'lech', rut_cho: 'rut_cho', ext: null }`
  - `missHien({ DS, hienDS }) -> (key) => boolean` — dòng "Còn thiếu để chốt tháng" có khoá `key` hiện khi: `!hienDS`, hoặc `MISS_VIEC[key] == null`, hoặc việc tương ứng không có trong `DS`, hoặc việc đó `ok`. (Việc tương ứng còn đỏ / vàng trong danh sách đang hiện → ẩn để khỏi trùng.)
  - `mauKhung({ RT, TC, conKhach, HM, khoXong, conThieu, TN, KT }) -> { rut, kn, chi, thu, khong, nb, lc }`, mỗi phần `{ mau: 'do'|'vang'|'xanh'|'xam', chu: string }`. Luật:
    - `rut`: `!RT` hoặc `!RT.ready` → xám "Hết tháng mới rút"; `TC` → xanh "✓ Đã Chốt tiền"; thiếu phiếu tiền mặt hoặc tài khoản (`phieu(RT,p).length===0`) → đỏ "Cần xử lý · chưa nhập <tiền mặt / tài khoản>"; có phiếu `status !== 'da_nhan'` → vàng "Chờ Chủ nhận tiền"; còn lại xanh "✓ Đã nhập đủ".
    - `kn`: `conKhach.n` → đỏ "Cần xử lý · {n} khoản · {vnd(tong)}"; không → xanh "✓ Không còn nợ khách".
    - `chi`: có dòng `todo` hoặc `traNcc` hoặc `conThieu.length` → đỏ (chữ liệt kê ngắn: "1 khoản chưa phân nhóm", "1 dòng xem lại", "thiếu mục …"); có dòng `kho` và `!khoXong` → vàng "Chờ Chủ xác nhận hàng kho tổng"; còn lại xanh.
    - `thu`: số ngày có ca `!done` trong `TN.rows[].cas` → đỏ "{k} ngày có ca chưa Hoàn thành"; không → xanh.
    - `khong`: `KT.can.length` → đỏ "Cần xử lý · {n} khoản chờ chọn mục"; không → xanh.
    - `nb`: luôn xám "Để biết · không chặn"; `lc`: xanh "✓ Không có việc phải làm".

- [ ] **Step 1: Viết bài thử `kiem_tra/chot_thang_mau.mjs`** (kiểu `dat(tên, điều kiện, x)` như `chot_thang_tinh.mjs`, cuối in số ĐẠT / HỎNG, `process.exit(bad ? 1 : 0)`), các ý:
  - `xepMau` với 1 việc todo chưa xong, 1 nhac n=2, 1 cho, 2 ok → `do.map(k)` = `['ca','trung']`, `vang` 1, `xanh` 2, `chanTien` 1.
  - `xepMau` khi một việc nhac đứng trước todo trong danh sách gốc → todo vẫn lên đầu.
  - `missHien({DS, hienDS:true})`: `'no_khach'` ẩn khi việc `no_khach` chưa ok; hiện khi việc đó ok; `'ext'` luôn hiện; mọi khoá hiện khi `hienDS:false`; khoá có việc không nằm trong DS → hiện.
  - `mauKhung`: `RT.ready=false` → `rut.mau==='xam'`; thiếu phiếu ck → đỏ, chữ có "tài khoản"; phiếu chờ nhận → vàng; `TC` → xanh; `conKhach.n=2` → `kn` đỏ; `HM.chi` có `todo` → `chi` đỏ; chỉ kho chưa xác nhận → vàng; `TN` có ca `done:false` ở 2 ngày → `thu` đỏ, chữ có "2 ngày"; `KT.can` rỗng → `khong` xanh.
- [ ] **Step 2: Chạy** `node kiem_tra/chot_thang_mau.mjs` → HỎNG (chưa có hàm).
- [ ] **Step 3: Viết ba hàm** trong `docs/js/chot_thang_tinh.js` theo Interfaces (dùng lại `phieu`, `N`, `vnd` có sẵn trong tệp hoặc nhập từ `tien.js` như các hàm khác của tệp).
- [ ] **Step 4: Chạy** `node kiem_tra/chot_thang_mau.mjs && node kiem_tra/chot_thang_tinh.mjs && node kiem_tra/chot_thang_mot_trang.mjs` → ĐẠT hết.
- [ ] **Step 5: Commit** "Chốt tháng màu: hàm xếp việc theo màu, dòng còn thiếu không trùng, màu từng khung".

### Task 2: Danh sách việc một cột theo màu + gộp khung Còn thiếu

**Files:**
- Modify: `docs/js/pages/chot_thang.js` — `missBox`, `viecBox`, `secTien`, phần ráp trang (dòng `html: html\`${STYLE}${head}${status}${kpi}${secTien}${miss}…`), `STYLE`
- Test: sửa `kiem_tra/trinh_duyet/flow_ct277.js`, `flow_ct242.js`, `flow_ct.js`, `flow_tl254.js` theo bố cục mới (chỉ đổi chỗ tìm, không bỏ ý kiểm)

**Interfaces:**
- Consumes: `xepMau`, `missHien` (Task 1).
- Produces: phần tử `#ct-dem` (ba ô đếm: `.ct-dem-do`, `.ct-dem-vang`, `.ct-dem-xanh`, mỗi ô có `<b>` là số); danh sách `#ct-tien ul.ct-vul` với `li.ct-vi[data-k]` giữ lớp `todo|nhac|cho|ok`; tiêu đề nhóm `.ct-vh3[data-m="do"|"vang"]`; `details.ct-vxong` gập các việc ok; `#ct-miss` nằm trong `#ct-tien` (khi có `TX`).

- [ ] **Step 1: Sửa bài thử trước** — `flow_ct277`: thay kiểm "nhóm tien,nl,khac" bằng: `#ct-dem` có 3 ô; việc `li[data-k=kho].todo` nằm trong nhóm đỏ và đứng trước mọi `li.nhac`; `li[data-k=kho_ok].cho` trong nhóm vàng; `details.ct-vxong` chứa mọi `li.ok`; bấm việc vẫn mở "Xong khi". `flow_ct242`: dòng nợ khách tìm ở `#ct-tien li[data-k=no_khach]` (chữ "nợ khách") thay cho `#ct-miss`; tích ca vẫn bằng `.ct-tpc` + `[data-tp=nghi]` (giờ nằm trong `li[data-k=phieu]`, mở `details` trước khi bấm). `flow_ct` (trang một quán): ô ca dẫn tới `#/ca/doi-soat?id=…&tab=tien` tìm trong `#ct-tien li[data-k=ca]`; các ý `#ct-miss` của trang Tất cả quán giữ nguyên. `flow_tl254`: đợi `#ct-tien` thay cho `#ct-miss` nếu bài chạy trang một quán.
- [ ] **Step 2: Chạy** 4 bài (chu / qlt / ql × máy tính + 390px, qua `chay_thu.sh` với danh sách tạm) → HỎNG ở ý mới.
- [ ] **Step 3: Vẽ lại** trong `chot_thang.js`:
  - Ba ô đếm `#ct-dem` ngay dưới 4 ô số (`kpi`): đỏ = `do.length` + số dòng còn thiếu đang hiện (dòng phụ "{chanTien} việc đang khoá nút Chốt tiền"), vàng = `vang.length`, xanh = `xanh.length`. Không có `TX` → không vẽ.
  - `secTien` khi chưa `TC`: bỏ vòng `DS.nhom`; vẽ "CẦN XỬ LÝ (n)" + `do.map(viecBox)`, các dòng "Còn thiếu" còn lại (Task 2 bước sau), "CHỜ KẾ TOÁN / CHỦ (n)" + `vang`, rồi `<details class="ct-vxong">` "Đã xong {n} việc — bấm để xem" + `xanh`. Việc `chan` có nhãn `.ct-chan` "chặn Chốt tiền". Thanh tiến độ và `#ct-han` giữ; `#ct-han` quá hạn thêm lớp `qua` (đỏ — đã có).
  - Việc `phieu`: khi mở, nếu `M.thieu_phieu` có ca → vẽ công cụ tích ca của `missBox` (`.ct-tpc`, `#ct-tp-all`, `[data-tp]`) trong `.ct-vd`; tách đoạn này thành hàm `tpTools(tp)` dùng chung cho `missBox`.
  - Việc `ca`: khi mở, nếu `M.recon` có nhóm (`MISS_GRP`) → vẽ các nhóm ca theo chỗ kẹt như `missBox` đang vẽ (ô ca dẫn đúng tab); không có thì giữ ô ca như nay. Tách thành hàm `caGroups(rc, href)` dùng chung.
  - `missBox(M, D, cn, month, cur, hien)` nhận thêm `hien = missHien(...)`; dòng nào `!hien(key)` thì bỏ; mỗi dòng còn lại vẽ như việc đỏ có nhãn `.ct-chan` "chặn Chốt tháng" (riêng `ext` là việc Chủ → vàng). Khi có `TX`: gọi với `hienDS = !TC`, đặt kết quả (vẫn `id="ct-miss"`, lớp `ok` khi rỗng: một dòng xanh "✓ Không còn việc nào chặn chốt tháng …") **bên trong** `#ct-tien`, không ra ngoài; khi không có `TX` → `hien = () => true`, vẽ chỗ cũ như nay. Đã chốt tháng (`locked`) → không vẽ như nay.
  - CSS: `.ct-vi.todo, .ct-vi.nhac` nền `#fdf0ee` viền `#f5c2bc`, ô số `#dc2626` chữ trắng; `.ct-vi.cho` nền `#fffbeb` viền `#fcd98a`; `.ct-vxong` nền `#f1f8ee`; `.ct-chan` nhãn đỏ nhạt; ba ô đếm như mẫu.
- [ ] **Step 4: Chạy** 4 bài sửa + `flow_ct281`, `flow_ct282`, `flow_ctnotm`, `flow_rct` (chu / qlt / ql × 2 khung) → ĐẠT. Nếu bài khác hỏng vì tìm `.ct-vg` / `data-g`: sửa chỗ tìm, không bỏ ý.
- [ ] **Step 5: Commit** "Chốt tháng màu: danh sách việc một cột đỏ / vàng / xanh, gộp khung Còn thiếu".

### Task 3: Dải màu đầu khung và màu từng dòng

**Files:**
- Modify: `docs/js/pages/chot_thang.js` (`secRut`/`rutBlock`, `hmRow`, `secChi`, `ngayRow`, `secThu`, `secKhong`, `STYLE`), `docs/js/chot_thang_no.js` (`secNo`: đầu ba khung, dòng `ct-no.con`)
- Test: thêm ý vào `kiem_tra/trinh_duyet/flow_ct282.js`

**Interfaces:**
- Consumes: `mauKhung` (Task 1).
- Produces: mỗi khung tiền có `.ct-mk[data-m="do|vang|xanh|xam"]` (dải đầu khung) chứa `h2` cũ + nhãn `.ct-mkn`. `secNo` nhận thêm tham số `mk` (= `mauKhung(...)`) từ trang.

- [ ] **Step 1: Thêm ý vào `flow_ct282`**: `#ct-s-kn .ct-mk[data-m=do]` khi còn nợ khách và nhãn có số khoản; `#ct-s4 .ct-mk` có `data-m`; dòng `Chưa phân nhóm` (`.ct-hm` có lớp `todo`) có màu nền đỏ (`getComputedStyle(...).backgroundColor` khác nền trắng); `#ct-s-thu .ct-ng.do` tồn tại khi mẫu có ca chưa Hoàn thành (nếu dữ liệu giả không có ca như vậy: kiểm `data-m=xanh`); không tràn ngang 390px (`document.documentElement.scrollWidth <= innerWidth + 1`).
- [ ] **Step 2: Chạy** `flow_ct282` → HỎNG.
- [ ] **Step 3: Vẽ**:
  - Bọc `h2` (và nút thêm đang có) của các khung `#ct-s-rut`, `#ct-s-kn`, `#ct-s-nb`, `#ct-s-lc`, `#ct-s4`, `#ct-s-thu`, `#ct-s-khong` trong `.ct-mk` theo `mauKhung`. `#ct-s-phep` dùng xám.
  - `rutBlock`: phần chưa có phiếu → lớp `thieu` (viền đỏ); dòng phiếu chưa nhận → lớp `cho` (nền vàng); nhãn lệch giữ `lechPill`, Thiếu / Thừa đổi sang đỏ, Khớp xanh.
  - `hmRow`: `r.todo || r.traNcc` → lớp `todo` (đỏ); `r.kho` → `cho` khi `!khoXong`, `ok` khi đã xác nhận; mục trong `conThieu` (dòng rỗng) → chữ đỏ. Khung `#ct-hm-thieu` đổi màu đỏ.
  - `ngayRow`: ngày có `c.done === false` → lớp `do`, ngày thêm " ●".
  - `secKhong`: `#ct-can-muc` + dòng `#ct-can-list` nền đỏ.
  - `secNo`: dòng `.ct-no.con` (khách) nền đỏ; `.ct-kn-xong` nền xanh.
- [ ] **Step 4: Chạy** `flow_ct282`, `flow_ct281`, `flow_ctnotm`, `flow_rct` × 3 vai × 2 khung → ĐẠT.
- [ ] **Step 5: Commit** "Chốt tháng màu: dải màu đầu khung và dòng còn việc".

### Task 4: Phải rút về 3 cột + ô Lệch quỹ màu

**Files:**
- Modify: `docs/js/pages/chot_thang.js` (`ptRow`, `secPhep`, `STYLE`)
- Test: thêm ý vào `kiem_tra/trinh_duyet/flow_rct.js`

**Interfaces:**
- Consumes: `PT = phepTinh(STC, RT)` (đã có: `rows[]{name,tm,ck,total,people?}`, `phai`, `giua`, `cuoi` (tm/ck có thể `null`), `thuc`, `du`, `lech`, `lechTong`).
- Produces: `#ct-s-phep .ct-pt` lưới 4 cột (Khoản · Tiền mặt · Tài khoản · Cộng) trong hộp `overflow-x:auto` (`min-width: 520px`).

- [ ] **Step 1: Thêm ý vào `flow_rct`**: `#ct-s-phep .ct-pt` có hàng tiêu đề 4 cột; dòng "= Phải rút về" có 3 số khớp `PT.phai` (đọc chữ ở trang, so với tổng cột Cộng = tm + ck); dòng "Rút cuối tháng (thực tế)" có chữ "chưa nhập" khi thiếu phiếu; `#ct-lq` có lớp `cho|ok|bad` như cũ; 390px không tràn trang.
- [ ] **Step 2: Chạy** `flow_rct` → HỎNG.
- [ ] **Step 3: Vẽ** bảng 4 cột: các `PT.rows` (dòng `people` vẫn bấm mở xem từng người, mở ra dưới dòng), "= Phải rút về" (đậm), "Đã rút giữa tháng" (chỉ khi `giua.total`), "Rút cuối tháng (thực tế)" (`null` → "chưa nhập", nền đỏ), "Thực tế rút về" (đậm). `#ct-lq` giữ id / lớp / chữ; CSS: `cho` và `bad` → viền + nền đỏ, `ok` → xanh.
- [ ] **Step 4: Chạy** `flow_rct`, `flow_ct282` × 3 vai × 2 khung + `node kiem_tra/chot_thang_tinh.mjs` → ĐẠT.
- [ ] **Step 5: Commit** "Chốt tháng màu: bảng Phải rút về 3 cột, ô Lệch quỹ đỏ / xanh".

### Task 5: Kết quả và chốt — hai ô; trạng thái sau chốt

**Files:**
- Modify: `docs/js/pages/chot_thang.js` (`nutTien`, `secEnd`, `status`, phần `TC` của `secTien`, `STYLE`)
- Test: thêm ý vào `kiem_tra/trinh_duyet/flow_ct281.js` (hoặc bài Chốt tiền đang kiểm `#ct-tien-go` / `#ct-close`)

**Interfaces:**
- Produces: `#ct-s6 .ct-o2[data-ai="ql"]` (ô "Quản lý: Chốt tiền", chứa `#ct-tien-go` / `#ct-vf` như cũ) và `#ct-s6 .ct-o2[data-ai="chu"]` (ô "Chủ: Chốt tháng", chứa `#ct-close` / `#ct-reopen` / `#ct-cho-ghep` / `#ct-chi-chu` như cũ), mỗi ô `data-m="do|vang|xanh"`.

- [ ] **Step 1: Thêm ý**: chưa Chốt tiền và còn việc chặn → ô ql `data-m=do`, ô chu `data-m=vang`; đã Chốt tiền → ô ql `xanh`, có chữ người + giờ; tháng đã chốt → `.ct-status` có lớp `done` (xanh) và `#ct-reopen` (Chủ); trang không có chữ "Bước 1" / "Bước 2".
- [ ] **Step 2: Chạy** → HỎNG.
- [ ] **Step 3: Vẽ**: tách `secEnd` thành 2 ô theo Interfaces. Màu ô ql: `TC` → xanh ("✓ {TC.by} đã Chốt tiền lúc {dt(TC.at)}"), `DK.ok` → vàng (nút sáng, chờ bấm), còn việc → đỏ. Ô chu: `locked` → xanh; chưa `TC` hoặc `chanGhep` → vàng (chờ) / đỏ khi `chanGhep`; đủ → nút sáng. Đổi chữ "Bước của quản lý: Chốt tiền" thành "Quản lý: Chốt tiền". `secTien` khi `TC`: khung xanh như nay (`.ct-tien.done`), thêm dòng "Đã xong {DS.tong}/{DS.tong} việc chặn Chốt tiền". `status` khi `locked`: nền xanh.
- [ ] **Step 4: Chạy** `flow_ct281`, `flow_ct`, `flow_ct242b`, `flow_ct282` × 3 vai × 2 khung → ĐẠT.
- [ ] **Step 5: Commit** "Chốt tháng màu: ô Quản lý Chốt tiền / Chủ Chốt tháng, trạng thái sau chốt xanh".

### Task 6: Trang Tổng hợp các quán

**Files:**
- Modify: `docs/js/pages/chot_thang.js` (`missOverview`, bảng `body` ở trang Tất cả, `STYLE`)
- Test: thêm ý vào `kiem_tra/trinh_duyet/flow_ct.js` (phần trang Tất cả)

**Interfaces:**
- Produces: `#ct-dem` ở trang Tất cả (quán còn việc / đủ điều kiện chờ chốt / đã chốt); `#ct-miss .ct-ml > li` thêm `data-m="do|vang|xanh"` và xếp đỏ → vàng → xanh; `tr` của bảng có lớp `ct-r-do|ct-r-vang|ct-r-xanh`.

- [ ] **Step 1: Thêm ý vào `flow_ct`**: các `li` của `#ct-miss .ct-ml` có `data-m` và không có `li[data-m=do]` nào đứng sau `li[data-m=vang|xanh]`; dòng quán đã chốt có `data-m=xanh`; bảng có `tr.ct-r-*`.
- [ ] **Step 2: Chạy** → HỎNG.
- [ ] **Step 3: Vẽ**: `missOverview` trả `li` kèm màu: `r.closed` → xanh; còn việc (`it.length`) → đỏ; còn lại (đủ điều kiện) → vàng; sắp xếp theo màu, giữ thứ tự gốc trong cùng màu. Ba ô đếm trên khung. Dòng bảng tô nền nhạt cùng màu; cột Trạng thái giữ pill. Hiện cả quán đã chốt trong danh sách (dòng xanh) — hôm nay khung chỉ hiện khi còn quán chưa chốt, giữ điều kiện đó.
- [ ] **Step 4: Chạy** `flow_ct` × 3 vai × 2 khung → ĐẠT.
- [ ] **Step 5: Commit** "Chốt tháng màu: trang Tổng hợp xếp quán theo màu".

### Task 7: Thử toàn bộ, so số, đưa lên (sau khi anh ok)

**Files:**
- Modify: `docs/version.json`, các `?v=` (theo cách `dua_len.sh` làm), `tai_lieu/TINH_NANG_DA_CHOT.md` (mục Chốt tháng), `tai_lieu/BAN_GIAO.md`

- [ ] **Step 1: Chạy toàn bộ**: `node kiem_tra/chot_thang_mau.mjs kiem_tra/chot_thang_tinh.mjs kiem_tra/chot_thang_mot_trang.mjs kiem_tra/chot_thang_sua_het.mjs` (từng tệp) → ĐẠT; `chay_thu.sh` với danh sách: 8 bài Chốt tháng (`flow_ct`, `flow_ct242`, `flow_ct242b`, `flow_ct277`, `flow_ct281`, `flow_ct282`, `flow_ctnotm`, `flow_rct`) × chu / qlt / ql, + `flow_tl254`, + `ds_thu/vung_khoa_tien.txt` → 0 HỎNG (so với số đạt ghi đầu tệp danh sách; bài hỏng SẴN trên `origin/main` thì chạy lại trên `origin/main` để chứng minh, ghi vào bàn giao).
- [ ] **Step 2: So số trước – sau**: mở trang thử (dữ liệu giả) bản `origin/main` và bản nhánh, chép 4 ô số, Phải rút về (tm/ck), Lệch quỹ, số việc chặn Chốt tiền của từng vai → giống hệt. Chụp ảnh máy tính + 390px trước / sau.
- [ ] **Step 3: Gửi anh Tiến** ảnh + bảng số giống nhau; chờ "ok".
- [ ] **Step 4: Đưa lên** bằng `~/Milano_tien_ich/dua_len.sh` (fetch, ghép `origin/main` mới nhất, số bản = `origin/main` + 1, chạy lại bài thử Chốt tháng trên bản ghép, ghi `app_releases` dòng "Chốt tháng: việc cần xử lý hiện đỏ, đã xong hiện xanh; mỗi khung tiền có dải màu; bảng Phải rút về 3 cột").
- [ ] **Step 5: Mở web thật** sau ~7 phút kiểm tra trang Chốt tháng (Chủ) máy tính + điện thoại; lỗi thì `git revert` và báo anh. Cập nhật `TINH_NANG_DA_CHOT.md` (mục Chốt tháng: luật màu) và `BAN_GIAO.md`.
