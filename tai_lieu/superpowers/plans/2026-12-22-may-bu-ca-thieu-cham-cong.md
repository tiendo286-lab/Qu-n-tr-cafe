# Máy bù cả ca thiếu chấm công — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ở dòng web đi làm mà HRM có lịch nhưng không chấm công cả ca, anh bấm "Máy bù cả ca · không phạt / · phạt quên 40.000đ"; Chốt ngày gửi việc; tiện ích điền giờ vào – ra theo phiếu ca web trên Bảng chấm công HRM.

**Architecture:** Đi đúng đường "Máy gỡ lịch kiểu B" (anh chọn → `goi` lúc Chốt ngày) và đường bù giờ (loại việc `gio`). Máy tính việc (`viecTuan`) sinh mục "bỏ qua" nguồn `ca` (mời chọn hoặc ghi lý do); `xuLy` hiện hai nút, chọn thì thành việc `ca:<phiếu ca>:<người>` (loại `gio`, `gio.ben = 'ca'`); máy chủ nhận / kiểm như việc bù giờ; tiện ích chạy nhánh mới của lệnh `gio`.

**Tech Stack:** JS thuần (ES modules) trong `docs/js`, PL/pgSQL Supabase, tiện ích Chrome MV3 `cong_cu/hrm_chrome`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-22-may-bu-ca-thieu-cham-cong-design.md`

## Global Constraints

- VÙNG KHOÁ 2: không đổi cách web tính giờ / lương / x2 / trừ / phạt; chỉ "Số đã chốt" của dòng anh chọn bù cả ca đổi.
- Nút đúng chữ: `Máy bù cả ca · không phạt` · `Máy bù cả ca · phạt quên 40.000đ`; chọn xong ô ghi `✓ <chữ nút>` + Hoàn tác.
- Phạt quên = `2 × PHAT_QUEN_HRM` = 40.000đ; tiền của việc = `PHAT_HRM_CA` = 200.000đ (phạt HRM sẽ bỏ — máy chủ bắt tiền > 0).
- Máy không tự tích; không bấm "Xóa công"; bù rồi không Hoàn lại (như bù giờ); tiện ích có chế độ thử (`thu: true`) dừng trước Lưu.
- Tệp SQL mới: số = lớn nhất trong `app_migrations` + 1 lúc chạy; viết lại hàm NGUYÊN VĂN bản đang chạy (`pg_get_functiondef`) chỉ thêm nhánh; chạy nhiều lần không lỗi; dòng cuối ghi `app_migrations`.
- Không tên nhân viên thật trong mã / bài thử / tài liệu.

## Review Focus

1. Một ngày có HAI ca thiếu ở cùng quán (HRM phạt 400.000đ) → hai việc riêng, mỗi việc 200.000đ; phạt quán không khớp số ca thiếu (vd lịch dài phủ 2 ca web, phạt 200.000đ) → không mời, ghi lý do. — bài BC3, BC4 (Task 1).
2. Anh chọn rồi Hoàn tác, hoặc đổi từ "không phạt" sang "có phạt" trước khi chốt → gói chốt chỉ có đúng một việc, `gio.phat` theo nút cuối. — bài X5 (Task 2).
3. Phiếu ca web đổi giờ sau khi trang tải → máy chủ từ chối việc (giờ không khớp phiếu ca). — bài SQL C3 (Task 3).
4. Ngày đã chốt: bấm nút bù cả ca (khoá `blq:`) phải bị chặn như các khoá `bl*` khác. — bài SQL C5 (Task 3).
5. Tiện ích gặp ô đã có công / không có ca lịch / nhiều ca → báo lỗi hoặc `da_co`, không lưu. — bài T-ca (Task 4).

---

### Task 1: Máy tính việc bù cả ca (`hrm_tuan_tinh.js`)

**Files:** Modify `docs/js/hrm_tuan_tinh.js` · Test `kiem_tra/hrm_tuan_tinh.mjs`

**Interfaces — Produces:**
- `export const PHAT_BU_CA = 2 * PHAT_QUEN_HRM` (40000)
- mục bỏ qua mời chọn: `{ k: 'ca:<r.r>:<e>', nguon: 'ca', e, ma, ten, d, ca, cs, tien: PHAT_HRM_CA, gio: { ben: 'ca', vao, ra, ca_hrm, tg }, vi }` (`vao` / `ra` = giờ phiếu ca web HH:mm, `ca_hrm` / `tg` = `hangCa(ca).ten` / `.gio`)
- mục bỏ qua lý do: cùng khoá, `nguon: 'ca'`, KHÔNG có `gio`, `vi` = lý do
- `export const laBuCa = (b) => b?.nguon === 'ca' && b?.gio?.ben === 'ca'`
- `export const viecBuCa = (b, phat) => ({ k, loai: 'gio', nguon: 'ca', e, ma, ten, d, ca, cs, tien: PHAT_HRM_CA, gio: { ...b.gio, phat: !!phat }, gc })`, `gc` = `Bù cả ca <ca> dd/mm <cs> <vao>–<ra> theo phiếu ca web, <không phạt | phạt quên 40.000đ>`
- `cungViec`: việc `gio` có `ben === 'ca'` so thêm `vao`, `ra`, `phat`; hàm "máy đã thấy" (`daBu`): `ben === 'ca'` → file có ca HRM cùng mã · ngày · quán với `vao` = `gio.vao`, `ra` = `gio.ra`.
- `THU_NGUON.ca = 3`

- [ ] **Step 1: Bài thử đỏ** — thêm mục `BC` vào `kiem_tra/hrm_tuan_tinh.mjs` (dựng P / L / B như mục bù giờ có sẵn):
  - BC1: người đi làm Chiều HS 12:30–17:30, file HRM không có ca nào của người đó ngày đó, `phatQuen` 200.000 ở HS → `bo` có đúng 1 mục `laBuCa`, `k === 'ca:<phiếu>:<người>'`, `gio = { ben: 'ca', vao: '12:30', ra: '17:30', ... }`; `viec` không có việc `ca:`.
  - BC2: `viecBuCa(b, true)` → `loai 'gio'`, `nguon 'ca'`, `tien 200000`, `gio.phat === true`, `gc` có "phạt quên 40.000đ"; `false` → "không phạt".
  - BC3: hai ca thiếu cùng quán, phạt 400.000 → 2 mục mời; BC4: hai ca thiếu, phạt 200.000 → 2 mục lý do (không `gio`), `vi` có "không khớp".
  - BC5: ca trả tiền mặt (`nhan` có `tm`) → lý do; phiếu web thiếu giờ ra → lý do; anh đã tích Thử việc (`thu.duyet`) → không có mục `ca:` nào.
  - BC6: phạt ở LL mà web ghi làm ĐK (không phạt ở ĐK) → mục lý do cho dòng ĐK, `vi` có "LL".
  - BC7: `cungViec` khác `phat` → false; "máy đã thấy" nhận khi file có ca đủ hai giờ đúng `vao` / `ra`, không nhận khi giờ ra khác.
- [ ] **Step 2:** `node kiem_tra/hrm_tuan_tinh.mjs` → HỎNG ở BC1–BC7.
- [ ] **Step 3: Làm** — trong `viecTuan` phần 4, nhánh `!ung.length` thay dòng `continue` "còn ca đi làm HRM không chấm công" bằng: gom các dòng `kieu === 'lam'` ở quán đó không có giờ vào lẫn giờ ra (bỏ `hrmVi === 'chung'`), n = số dòng; mỗi dòng: lý do theo thứ tự (Thử việc / Nghỉ việc đã chọn → bỏ, không mục) · `F !== n × PHAT_HRM_CA` · `tm` · `chot.theo === 'hrm'` · thiếu giờ web · không có `hangCa` · không có mã HRM; còn lại → mục mời. Sau vòng phần 4: lượt hai cho các dòng đi làm không giờ HRM, có trong file HRM, chưa có mục `ca:` → lý do "HRM để lịch ở <quán phạt>, web ghi <quán> — máy không bù, anh sửa tay trên HRM" nếu người đó bị phạt ở quán khác ngày đó, không thì "HRM không tự phạt ca này (không có lịch?) — máy chỉ bù ca có lịch". Bỏ người `xem` / `kdb`, Lela Box.
- [ ] **Step 4:** chạy lại → ĐẠT toàn bộ (cũ + BC).
- [ ] **Step 5:** commit `hrm_tuan_tinh.js` + bài thử.

### Task 2: Nút chọn, số đã chốt, gói chốt (`bln_ngay_tinh.js`, `bln_ngay.js`)

**Files:** Modify `docs/js/bln_ngay_tinh.js`, `docs/js/bln_ngay.js` · Test `kiem_tra/bln_ngay_tinh.mjs`

**Interfaces — Consumes:** `laBuCa`, `viecBuCa`, `PHAT_BU_CA` (Task 1). **Produces:** `export const khoaBuCa = (r, phat) => \`blq:${goc(r)}:${phat ? 2 : 1}\``; `cach` `'bu_ca'` / `'bu_ca_p'`.

- [ ] **Step 1: Bài thử đỏ** (`bln_ngay_tinh.mjs`, mục X):
  - X1: dòng thiếu chấm công cả ca + `bo` có mục `laBuCa` → nhóm `them` và `thieu_cc` đều có hai nút đầu tiên đúng chữ, cùng khoá `khoaBuCa(r, false/true)`.
  - X2: chọn khoá không phạt → cả hai nhóm xong, `chon.chu === '✓ Máy bù cả ca · không phạt'`, `goi` = 1 việc `ca:` `gio.phat === false`, `dich.gio === giờ web`, `dich.phat` = phạt HRM − 200.000 (không âm).
  - X3: chọn khoá có phạt → `gio.phat === true`, `dich.phat` = (phạt HRM − 200.000) + 40.000.
  - X4: mục lý do (không `gio`) → không có hai nút; lý do nằm trong nhóm `bo` (máy bỏ qua); mục mời KHÔNG vào nhóm `bo`.
  - X5: cả hai khoá trong `duyet` (bấm cả hai) → chỉ một việc trong `goi`, ưu tiên khoá có phạt; `goiChot` (gói Chốt ngày) có đúng 1 việc `ca:` trong `p_moi`.
- [ ] **Step 2:** `node kiem_tra/bln_ngay_tinh.mjs` → HỎNG X1–X5.
- [ ] **Step 3: Làm** — `xuLy`: `boCa = bo.find(laBuCa)`; thêm hai nút vào đầu nhóm `them` và `thieu_cc` khi có `boCa`; `dung.add(boCa)`; số đích: chọn `bu_ca*` → `dich.gio = Wv.gio`, `boTu()`, `bu_ca_p` → `dich.phat += PHAT_BU_CA`; `goi` thêm `viecBuCa(boCa, phat)`. `bln_ngay.js`: `CACH_KHOA.bu_ca = 'máy bù cả ca'`, `bu_ca_p = 'máy bù cả ca, phạt quên'`; tên việc trong ô tích / Lịch sử dùng `gc`.
- [ ] **Step 4:** chạy lại → ĐẠT; `node kiem_tra/bln_sau_tinh.mjs`, `node kiem_tra/bang_luong_ngay_tinh.mjs` vẫn ĐẠT.
- [ ] **Step 5:** commit.

### Task 3: Máy chủ nhận việc bù cả ca (tệp SQL mới)

**Files:** Create `supabase/<số>_bln_may_bu_ca.sql` · Test `kiem_tra/may_bu_ca_cuc_bo.sql`

- [ ] **Step 1:** lấy bản đang chạy: `pg_get_functiondef` của `app__bln_so_them`, `app__bln_viec_ten`, `app_bc_hrm_xong`, `app_hrm_may_ket` (xem nhánh `gio`), ràng buộc `hrm_sua_so_nguon_check`; lấy bản sao mới (`ban_sao/chep.sh`, `lay.sh mbc`).
- [ ] **Step 2: Bài SQL đỏ** (`kiem_tra/may_bu_ca_cuc_bo.sql`, khối `DO` tự hoàn tác, đếm ĐẠT n/n): C1 nhận việc `ca:` đúng phiếu ca / người / ca / quán / giờ, `gio` lưu `{ben:'ca', vao, ra, phat, ca_hrm, tg}`, `tien 200000`; C2 từ chối `nguon 'ca'` với `loai` khác `gio`, `ben` khác `ca`, `phat` không phải true/false; C3 từ chối khi `vao` / `ra` khác giờ phiếu ca; C4 từ chối người trong khoá khác `e`; C5 ngày đã chốt: `app_bc_hrm_xong(…, 'blq:…', true)` bị chặn; C6 `app__bln_viec_ten` có chữ "Bù cả ca". Chạy trên bản sao trước khi có tệp → HỎNG.
- [ ] **Step 3: Viết tệp** — nguồn `ca` vào ràng buộc; `app__bln_so_them`: khoá `ca:[0-9]+:[0-9]+`, `nguon 'ca'` ↔ `loai 'gio'`, `split_part(k,':',1) = 'ca'`, `tien = 200000`, kiểm `gio` + phiếu ca (`app__gio_ngay`: đúng `report_id`, người, ngày, ca, quán, `time_in` = `vao`, `time_out` = `ra`), `gj` như trên; `app_bc_hrm_xong`: thêm `'blq'` vào danh sách khoá chặn ngày đã chốt; `app__bln_viec_ten`: nhánh `ca`. Dòng cuối ghi `app_migrations`.
- [ ] **Step 4:** chạy tệp lên bản sao, chạy bài → ĐẠT n/n; chạy lại tệp lần hai không lỗi; bài cũ `kiem_tra/bln_ngay_cuc_bo.sql` vẫn ĐẠT.
- [ ] **Step 5:** chạy thử tự hoàn tác trên máy thật (`thu_sql.sh`) → không lỗi. Commit (CHƯA chạy thật).

### Task 4: Tiện ích + trang máy (`hrm_may.js`, `cong_cu/hrm_chrome`)

**Files:** Modify `docs/js/hrm_may.js`, `cong_cu/hrm_chrome/core.mjs`, `hrm_page.js`, `manifest.json` (0.6.0), `README.md` · Test `cong_cu/hrm_chrome/test.mjs`, `test_worker.mjs`, `kiem_tra/trinh_duyet/flow_hrm_may.js`

- [ ] **Step 1: Bài thử đỏ:** `gioJ` với `gio.ben === 'ca'` trả `{ id, cs, ngay, ma, ten, ben: 'ca', vao, ra, phat, caHrm, maSo }`; `core.mjs` kiểm hợp lệ nhận `ben 'ca'` (cần `vao`, `ra` HH:mm, `phat` boolean), từ chối thiếu giờ; `test_worker`: bước `gio` có `ben 'ca'` gọi `hrm('gio', …)` sau `batMay`, `da_co` → `ket(..., 'co_san')`.
- [ ] **Step 2:** `node cong_cu/hrm_chrome/test.mjs`, `node cong_cu/hrm_chrome/test_worker.mjs` → HỎNG phần mới.
- [ ] **Step 3: Làm:** `hrm_page.js` lệnh `gio`: `ben === 'ca'` → nhánh mới: lọc Bảng chấm công như bù giờ (chi nhánh, tuần, đúng một hàng theo mã) → ô ngày: đúng một ca có lịch chưa có công (khớp `caHrm` / giờ ca) → mở hộp nhập công → điền hai giờ, lý do `Bù cả ca theo phiếu ca web — anh Tiến chọn`, tích hai ô phạt quên khi `phat` → Lưu → nạp lại kiểm ô `vao - ra`; ô đã có đúng giờ → `{ da_co: true }`; `thu: true` dừng trước Lưu. Chọn phần tử theo ảnh HRM anh gửi; chưa có ảnh thì dựa hộp Sửa công đang dùng và ghi rõ trong README là CHƯA thử thật.
- [ ] **Step 4:** chạy lại hai bài → ĐẠT; `flow_hrm_may` (3 vai × 2 khung) ĐẠT.
- [ ] **Step 5:** commit.

### Task 5: Bài thử trình duyệt + tài liệu + lên web

**Files:** Modify `kiem_tra/trinh_duyet/flow_bln_ngay.js` (+ máy chủ giả nếu cần), `tai_lieu/TINH_NANG_DA_CHOT.md` (mục 5l11), `tai_lieu/BAN_GIAO.md`

- [ ] **Step 1: Bài đỏ** `flow_bln_ngay` F14: dựng một người đi làm không chấm công (file HRM không có ca, phạt 200.000) → ô Xử lý có hai nút đúng chữ; bấm "có phạt" → `app_bc_hrm_xong` nhận khoá `blq:…:2`, ô ghi ✓ + Hoàn tác; Chốt ngày → `p_moi` có việc `ca:` `gio.phat === true`. Chạy → HỎNG.
- [ ] **Step 2:** sửa máy chủ giả nhận việc `ca:` nếu cần → ĐẠT (Chủ / Quản lý tổng / Quản lý cơ sở × máy tính + 390px).
- [ ] **Step 3:** cả bộ: bài thuần (`bln_ngay_tinh`, `bln_sau_tinh`, `hrm_tuan_tinh`, `bang_luong_ngay_tinh`, tiện ích), bộ trình duyệt `len_web2.txt` (trang lương + máy + vùng khoá tiền) + `flow_db229`, `flow_x2p` (vùng khoá 2) → ĐẠT.
- [ ] **Step 4:** ghi 5l11 + BAN_GIAO; soát tên thật dòng thêm.
- [ ] **Step 5:** ngay trước khi chạy: `git fetch`, xem `app_migrations`, đổi số tệp nếu trùng; chạy tệp SQL thật; ghép `origin/main`, chạy lại bộ thử, `dua_len.sh` (ghi LOG). Chép tiện ích 0.6.0 sang `~/Milano_tien_ich/hrm_chrome` và nhắc anh tải lại tiện ích.
- [ ] **Step 6 (cùng anh):** chế độ thử trên ca 01/12 HS Chiều của 132 → anh xem → chạy thật 1 ca → Lấy lại số liệu HRM → dòng khớp → làm 7 ca còn lại.
