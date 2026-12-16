# Hàng hoá theo phiếu IVT — Đợt 1 (trang mới, chỉ xem) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm trang `#/hang-hoa/ivt` — mỗi dòng một phiếu kho (cặp XNB · NNB), 6 ô trạng thái, "Đang chờ ai", bấm ra từng món + ảnh, 4 ô tổng — **chỉ xem**, chạy song song trang Hàng hoá hiện tại.

**Architecture:** Chỉ giao diện, không tệp SQL. Trang mới đọc hai hàm sẵn có `app_nh_list(p_month, p_branch)` (lần nhận + món + ảnh + các mốc soát) và `app_hh_tt(p_month, p_branch)` (tích / trả kho / lý do chưa tích), ghép theo `id` bằng một tệp hàm thuần rồi vẽ. Mọi thao tác (nhận, soát, tạo phiếu giao, tích, trả) vẫn làm ở các màn cũ; trang mới chỉ dẫn link sang.

**Tech Stack:** JavaScript thuần ES modules trong `docs/js`, mẫu `html\`\`` của `docs/js/ui.js`, `rpc()` của `docs/js/sb.js`; bài thử hàm thuần chạy `jsc -m`, bài trình duyệt chạy `~/Milano_tien_ich/chay_thu.sh` với máy chủ giả `kiem_tra/trinh_duyet/nh_gia.js`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md` (mục 5, 10).

## Global Constraints

- Không tệp SQL, không đổi quyền, không đổi cách tính tiền, không đụng vùng khoá 1 / 2.
- Không sửa `hang_hoa.js`, `giao_hang.js`, `hang_thanh_toan.js` ngoài việc thêm **một** link sang trang mới ở đầu `hang_hoa.js`.
- Ai thấy trang: người có `doi_soat` hoặc `ke_toan` (như thẻ Thanh toán kho). Nhân viên (`chot_ca` đơn thuần) gõ địa chỉ → chuyển về `#/hang-hoa`.
- Nhân viên không thấy giá: trang này không dành cho nhân viên nên luôn hiện tiền; không thêm đường nào cho nhân viên vào.
- Ô **IVT nhập kho** đợt 1 luôn hiện "Chưa có số liệu IVT" (xám) — IVT không có nút xuất danh sách phiếu nhập, nguồn số liệu IVT làm ở đợt 2. Không bịa trạng thái.
- "Trả được" đợt 1 = đúng điều kiện máy chủ đang dùng (`ly_do` rỗng và chưa trả) — **chưa** áp luật "IVT Hoàn thành" (đợt 3, cần anh duyệt số).
- Chữ tiếng Việt, không biểu tượng cảm xúc mới; màu lấy biến sẵn có trong `docs/assets/style.css` (`--ok-*`, `--warn-*`, `--off-*`, `--line-soft`).
- 390px không tràn ngang. Tăng `docs/version.json` = bản của `origin/main` + 1 lúc đưa lên; ghi `app_releases` (`on conflict do nothing`).
- Không tên nhân viên thật, không số tiền thật trong mã / bài thử.

## Review Focus

1. Lần nhận **chưa có phiếu kho** (`doc_no` trống, `total` null): dòng ghi "Chưa có phiếu IVT", tiền "—", không cộng vào tổng nào.
2. Phiếu **cũ nhập bù** (`cu` = true) và phiếu **hàng thừa tách** (`tach` = true / `split_from`): phiếu cũ hiện "Phiếu cũ, nhập bù" với cả các ô xanh; phiếu tách **không** thành dòng riêng — gộp vào dòng phiếu gốc (ghi "thừa … chờ / đã có phiếu").
3. Phiếu có trong `app_hh_tt` mà không có trong `app_nh_list` (hoặc ngược lại — hai hàm lọc quyền khác nhau): vẫn hiện, ô thiếu dữ liệu để "—", không văng lỗi.
4. Tháng không có phiếu nào / máy chủ lỗi một trong hai hàm: hiện khung "Chưa có phiếu" hoặc lời báo lỗi + nút Thử lại, 4 ô tổng là 0.
5. Phiếu xuất tháng trước chưa trả: xuất hiện ở nhóm "Phiếu tháng trước dồn sang" khi xem tháng sau, và không bị cộng vào "Tổng tiền theo IVT" của tháng đang xem.

---

### Task 1: Hàm thuần ghép phiếu và tính trạng thái

**Files:**
- Create: `docs/js/hang_ivt_tinh.js`
- Test: `kiem_tra/hang_ivt_tinh.mjs`

**Interfaces:**
- Consumes: dạng dữ liệu máy chủ — `app_nh_list` → `{ rows: [{ id, doc_no, branch_id, branch_code, work_date, total, state, received_at, received_by, recon_at, kt_at, n_lines, n_mismatch, n_unphoto, n_unchecked, has_doc, split_from, split_to, lines: [{ name, unit, qty_invoice, qty_received, qty_checked, checked_at, kt_checked_at, photos }] }] }`; `app_hh_tt` → `{ can_tick, rows: [{ id, total, cu, tach, ly_do, thieu, tick, tra: { trang_thai } }] }`. Trước khi viết, đối chiếu giá trị `state` và `tra.trang_thai` với cách `hang_hoa.js` (thanh bước) và `hang_thanh_toan.js` đang đọc — dùng đúng các giá trị đó.
- Produces:
  - `ghepPhieu(nh, tt) → Phieu[]` — `Phieu = { id, ngay, cs, branchId, xnb, nnb, tien, o: { hang, anh, ql, kt, ivt, tra }, cho: { ai, viec } | null, traDuoc, daTra, cu, thua: [{ ten, sl, coPhieu }], mon: [{ ten, dv, ivt, nv, ql, coAnh, ghi, kieu }], nhan: [{ ai, luc }] }`; mỗi ô là `{ kieu: 'ok' | 'warn' | 'off' | 'mute', chu }`.
  - `nnbCua(xnb) → string` — đổi tiền tố `XNB` thành `NNB`, chuỗi khác trả `''`.
  - `tongHop(phieus) → { tong: { so, tien }, traDuoc: { so, tien }, vuong: { so, tien }, daTra: { so, tien } }`.
  - `locPhieu(phieus, tab) → Phieu[]` với `tab ∈ 'all' | 'vuong' | 'tra'`.

- [ ] **Step 1: Viết bài thử hỏng** — `kiem_tra/hang_ivt_tinh.mjs`, kiểu các bài `kiem_tra/*.mjs` sẵn có (in `ĐẠT n/n`, thoát mã ≠ 0 khi hỏng). Dữ liệu mẫu 9 phiếu đúng 9 dòng của mẫu đã duyệt. Các ý phải có:

```js
eq(nnbCua('XNB00001106'), 'NNB00001106'); eq(nnbCua(''), '');
const P = ghepPhieu(NH, TT);
eq(P.length, 9);                                   // phiếu tách (split_from) không thành dòng
eq(by(1041).o.hang.kieu, 'ok'); eq(by(1041).daTra, true); eq(by(1041).cho, null);
eq(by(1047).o.hang.chu, 'Thiếu 2 món'); eq(by(1047).cho.ai, 'Kho tổng');
eq(by(1052).o.hang.kieu, 'off'); eq(by(1052).cho.ai, 'Nhân viên HS');
eq(by(1060).o.anh.chu, '6/9'); eq(by(1060).cho.viec.startsWith('chụp bù ảnh'), true);
eq(by(1066).cho.ai, 'Quản lý LHP');
eq(by(1071).thua.length, 1); eq(by(1071).cho.ai, 'Kế toán');
eq(khongPhieu.xnb, ''); eq(khongPhieu.tien, null); eq(khongPhieu.cho.ai, 'Kế toán');
P.forEach((p) => { eq(p.o.ivt.kieu, 'mute'); eq(p.o.ivt.chu, 'Chưa có số liệu IVT'); });
const T = tongHop(P);
eq(T.tong.so, 8);                                   // không đếm phiếu chưa có phiếu kho
eq(T.tong.tien, 2150000 + 3400000 + 1800000 + 2760000 + 4120000 + 1240000 + 2980000 + 3310000);
eq(T.daTra.so, 1); eq(T.traDuoc.so + T.vuong.so + T.daTra.so, 9);
eq(locPhieu(P, 'vuong').every((p) => p.cho), true);
eq(ghepPhieu({ rows: [] }, { rows: [] }).length, 0);
eq(ghepPhieu({ rows: [] }, { rows: [{ id: 7, total: 100, ly_do: null, tick: false, tra: null }] }).length, 1);   // có ở tt, không có ở nh
eq(ghepPhieu(null, null).length, 0);
```

- [ ] **Step 2: Chạy, thấy hỏng** — `jsc -m kiem_tra/hang_ivt_tinh.mjs` → lỗi không tìm thấy tệp / hàm.
- [ ] **Step 3: Viết `docs/js/hang_ivt_tinh.js`** theo Interfaces. Thứ tự xét "Đang chờ ai" (spec mục 5): chưa nhận → "Nhân viên <cs>: nhận hàng và chụp ảnh"; thiếu ảnh (`n_unphoto` > 0) → "Nhân viên <cs>: chụp bù ảnh N món"; `recon_at` trống → "Quản lý <cs>: soát ảnh N món"; chưa có phiếu kho → "Kế toán: ghép phiếu IVT"; `kt_at` trống → "Kế toán: soát ảnh"; còn món thiếu (`thieu` > 0) → "Kho tổng: mang sang N món còn thiếu"; còn hàng thừa chưa có phiếu → "Kho tổng: làm thêm phiếu IVT cho hàng thừa". `traDuoc` = có ở `tt`, `ly_do` rỗng, chưa trả, và `cho` trống hoặc chỉ chờ Kho tổng theo đúng điều kiện máy chủ (tức tin `ly_do`). Không import gì ngoài hàm định dạng sẵn có nếu cần; không đụng DOM.
- [ ] **Step 4: Chạy, thấy đạt** — `jsc -m kiem_tra/hang_ivt_tinh.mjs` → `ĐẠT`.
- [ ] **Step 5: Commit** — `git add docs/js/hang_ivt_tinh.js kiem_tra/hang_ivt_tinh.mjs`; thông điệp "Hàng hoá theo IVT đợt 1: hàm thuần ghép phiếu".

### Task 2: Trang `#/hang-hoa/ivt`

**Files:**
- Create: `docs/js/pages/hang_ivt.js`
- Modify: `docs/js/app.js` (thêm `'/hang-hoa/ivt': 'hang_ivt'` vào `PAGES`, cạnh các dòng `/hang-hoa/...`; không thêm mục menu)
- Modify: `docs/js/pages/hang_hoa.js` (một link "Xem theo phiếu IVT (bản thử) ›" ở đầu trang quản lý, chỉ khi `can('doi_soat') || can('ke_toan')`)
- Modify: `kiem_tra/trinh_duyet/nh_gia.js` (dữ liệu giả cho bài thử: 9 phiếu như Task 1 + 1 phiếu tháng trước chưa trả; biến thử `window.__IVT = { loi: 'nh' | 'tt' | null, rong: bool }`)
- Test: `kiem_tra/trinh_duyet/flow_ivt1.js`

**Interfaces:**
- Consumes: `ghepPhieu`, `tongHop`, `locPhieu`, `nnbCua` (Task 1); `rpc`, `html`, `str`, `$`, `$$`; link màn cũ: nhận `#/hang-hoa/nhan?nhan=<id>`, soát `#/hang-hoa/doi-soat?ds=<id>`, lần nhận `#/hang-hoa?id=<id>`, tạo phiếu giao `#/hang-hoa/phieu-giao?tao=1`, danh sách hàng `#/hang-hoa/phieu-giao?ds=1`, phiếu xuất `#/hang-hoa/phieu-xuat`, thanh toán `#/hang-hoa?tab=chot` (đối chiếu lại với `hang_hoa.js` trước khi dùng).
- Produces: `export default async function page({ params, can })` trả `{ title, html, mount }` đúng dạng các trang khác trong `docs/js/pages/`. Tham số địa chỉ: `thang=YYYY-MM` (mặc định tháng này), `cn=<branch_id>`, `xem=all|vuong|tra`, `mo=<id>` (dòng đang mở). Phần tử cho bài thử: `#ivt-page`, `.ivt-row[data-id]`, `.ivt-o[data-o=hang|anh|ql|kt|ivt|tra]`, `.ivt-cho`, `#ivt-tong [data-k=tong|tra|vuong|datra]`, `#ivt-don` (nhóm tháng trước dồn sang), `.ivt-ct` (khung chi tiết), `#ivt-loi`, `#ivt-rong`.

- [ ] **Step 1: Viết bài thử hỏng** `flow_ivt1.js` theo khuôn `flow_tt289.js`. Các ý (mỗi vai `chu`, `qlt`, `kt`, `ql`; máy tính + `--phone`):
  1. Mở `#/hang-hoa/ivt` → `#ivt-page` có 9 `.ivt-row`; mỗi dòng đủ 6 `.ivt-o`; ô `ivt` chữ "Chưa có số liệu IVT".
  2. Dòng phiếu thiếu hàng có `.ivt-cho` chứa "Kho tổng"; dòng chưa nhận chứa "Nhân viên".
  3. `#ivt-tong [data-k=tong]` = tổng 8 phiếu có phiếu kho; đổi `cn` → 4 ô tổng đổi theo, số dòng giảm.
  4. `xem=vuong` chỉ còn dòng có `.ivt-cho`; `xem=tra` không dòng nào có `.ivt-cho`.
  5. Bấm một dòng → `.ivt-ct` hiện từng món (số IVT, số nhân viên, có / chưa có ảnh) và đúng một nút việc dẫn sang màn cũ (kiểm `href`).
  6. Dòng "Chưa có phiếu IVT": tiền "—".
  7. `#ivt-don` có đúng 1 phiếu tháng trước; tổng tháng đang xem không cộng phiếu đó.
  8. `__IVT.rong` → `#ivt-rong`, 4 ô tổng "0"; `__IVT.loi = 'nh'` → `#ivt-loi` có nút Thử lại, không văng lỗi.
  9. Trang không có ô nhập, không nút nào gọi hàm ghi (đếm lệnh `rpc` ngoài `app_nh_list`, `app_hh_tt`, `app_me` = 0).
  10. `document.documentElement.scrollWidth <= innerWidth` (cả 390px).
  11. `role=nv`: vào `#/hang-hoa/ivt` → địa chỉ thành `#/hang-hoa`.
  12. `role=ql`: chỉ thấy phiếu cơ sở mình (máy chủ giả lọc như `app_hh_tt`).
- [ ] **Step 2: Chạy, thấy hỏng** — `~/Milano_tien_ich/chay_thu.sh ~/wt_hang_hoa_ivt "flow_ivt1&role=chu"` → hỏng ở ý 1 (chưa có trang).
- [ ] **Step 3: Viết `hang_ivt.js` + sửa `app.js`, `hang_hoa.js`, `nh_gia.js`.** Gọi song song `app_nh_list({ p_month, p_branch })` và `app_hh_tt({ p_month, p_branch })`; nhóm dồn sang lấy từ `app_hh_tt({ p_month: null, p_branch })` lọc `work_date` < tháng đang xem. Bố cục theo mẫu đã duyệt: thanh "Việc cần làm" (4 link theo quyền), nút cơ sở, ô Tháng, 4 ô tổng, nút lọc, danh sách thẻ. Kiểu chữ / thẻ / nút dùng lớp sẵn có (`card`, `btn`, `pill ok|warn|off|mute`); CSS riêng đặt trong hằng `IVT_CSS` của trang như các trang Hàng hoá khác. Không có ô tích / nút Trả kho (đợt 3) — ô "Trả kho" chỉ hiện trạng thái, kèm link "Sang Thanh toán kho ›".
- [ ] **Step 4: Chạy, thấy đạt** — danh sách: `flow_ivt1` × `chu qlt kt ql nv` × máy tính + `--phone`; rồi chạy lại bài cũ không được hỏng: `flow_tt289`, `flow_hh1`, `flow_hh104`, `flow_hh106`, `flow_khd271`, `flow_cl272`, `flow_nh` (vai `chu`, máy tính + `--phone`).
- [ ] **Step 5: Commit** — thông điệp "Hàng hoá theo IVT đợt 1: trang xem theo phiếu (bản thử)".

### Task 3: Tài liệu, số bản, đưa lên

**Files:**
- Modify: `tai_lieu/TINH_NANG_DA_CHOT.md` (thêm mục `5r28i. Hàng hoá theo phiếu IVT` ngay sau `5r28h`: 9 điểm anh chốt ở spec mục 3 + 4 quyền ở mục 7 + ghi rõ đợt 1 đã làm gì, đợt 2 / 3 chưa)
- Modify: `tai_lieu/BAN_GIAO.md` (một đoạn đầu tệp: đã làm, việc mở — nguồn số liệu IVT; bài học: IVT không xuất danh sách phiếu nhập, API cần phiên đăng nhập)
- Modify: `kiem_tra/trinh_duyet/README.md` (một dòng cho `flow_ivt1`)
- Modify: `docs/version.json`

- [ ] **Step 1:** Soát tên thật / số tiền thật trong diff (`git diff origin/main --stat` rồi đọc từng tệp mới).
- [ ] **Step 2:** `git fetch`, ghép lên `origin/main` mới nhất, số bản = bản `origin/main` + 1, chạy lại toàn bộ danh sách ở Task 2 Step 4 trên bản đã ghép.
- [ ] **Step 3:** Commit tài liệu + số bản; đưa lên theo `~/Milano_tien_ich/dua_len.sh` (không đụng tiền → thử Mac đạt là đưa lên, anh Tiến chốt 07/12); ghi `app_releases` (`added`: "Hàng hoá: trang xem theo phiếu kho IVT (bản thử) — mỗi phiếu một dòng, biết hàng về chưa, ảnh đủ chưa, đang chờ ai"), `on conflict do nothing`.
- [ ] **Step 4:** ~7 phút sau mở web thật `#/hang-hoa/ivt` bằng vai Chủ: có dòng, 4 ô tổng khớp thẻ Thanh toán kho cùng tháng; báo anh Tiến.

---

## Ngoài đợt 1 (kế hoạch riêng sau)

- **Đợt 2:** nguồn số liệu IVT (đề nghị: tiện ích Chrome đọc danh sách phiếu nhập khi kế toán đang mở IVT, như tiện ích HRM), ô "IVT nhập kho" thật, kiểm đủ phiếu, báo lệch, khoá theo IVT, 4 quyền mới ở spec mục 7 (cần SQL).
- **Đợt 3:** tích + Trả kho trên trang, luật trả mới (IVT Hoàn thành, mỗi tháng một lần) — đụng tiền, gửi anh danh sách phiếu đổi trạng thái trước; thay trang cũ bằng trang mới.
