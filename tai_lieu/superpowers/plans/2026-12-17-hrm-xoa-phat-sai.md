# Phần 4 — Máy gỡ lịch HRM khi HRM phạt mà web không phạt: kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Máy (tiện ích HRM) gỡ lịch HRM của người nghỉ đã duyệt / đổi quán / nhờ QL tìm khi HRM tự phạt 200.000đ mà web không phạt, rồi Tính lại lương; nhờ QL tìm luôn có phiếu trừ đúng số web trừ (bỏ việc `bu`).

**Architecture:** Hàm thuần `viecTuan` (docs/js/hrm_tuan_tinh.js) sinh thêm việc `go:<dòng nghỉ>` (gỡ một ca biết trước) và `gq:<người>:<ngày>:<quán>` (gỡ mọi lịch ở quán) từ quỹ phạt ngày còn lại sau ca bỏ; sổ máy (bảng `hrm_sua_so`, tệp SQL 317) nhận hai nguồn mới; `viecMay` (hrm_may.js) trả hướng gỡ / thêm lại; tiện ích 0.4.0 bỏ tích người trong khung Xếp lịch (lệnh `lich` sẵn có, `them:false`) và lệnh đọc hàng ca mới `hanglich`.

**Tech Stack:** JS thuần (ES modules), Supabase SQL (plpgsql), tiện ích Chrome MV3, bài thử node + trình duyệt giả lập (kiem_tra/trinh_duyet).

**Spec:** tai_lieu/superpowers/specs/2026-12-17-hrm-xoa-phat-sai-design.md

## Global Constraints

- `PHAT_HRM_CA` = 200000; lý do nghỉ được gỡ: `tu_tim`, `ma_chay`, `doi_ca`, `nho_ql` (đã duyệt, `fine` = 0).
- Vùng khoá 2: KHÔNG đổi luật tính x2 / trừ / phạt — chỉ đọc số của phieuHrm / phieuTrangThai / bangLuongNgay.
- Kho công khai: bài thử và tài liệu dùng mã / tên giả; không đưa `.playwright-mcp/` lên git.
- Tiện ích: không bấm "Xóa công", không đụng giờ chấm công; mỗi lệnh trang HRM xong trong ~20 giây.
- Tệp SQL mới chạy lại nhiều lần không sao, dòng cuối ghi `app_migrations`; chạy thật TRƯỚC khi đưa web; số tệp xem lại ngay trước khi chạy (hiện 317).
- Không đưa lên web trước khi gửi anh danh sách từng người trước → sau và anh đồng ý.

## Review Focus

1. Nhờ QL tìm: phiếu trừ không lập được (bỏ qua) mà máy vẫn gỡ lịch → người nghỉ không bị trừ gì — gỡ phải đi cùng phiếu trừ (Task 2 test N5).
2. Hoàn lại việc gỡ: máy phải THÊM lại đúng hàng đã gỡ; việc "HRM không có lịch" thì không thêm (Task 3/5 tests).
3. Tiện ích cũ 0.3.1 gặp việc gỡ: không được bỏ qua lặng lẽ / làm ngược chiều (Task 3 test: viecMay không đưa việc gỡ khi thiếu `go:true`).
4. Dòng nghỉ đổi ca (sửa ca sau khi Đồng ý): việc chờ không còn cùng số → máy không gỡ nhầm ca cũ (Task 2 test cungViec so `ca` của việc lịch).
5. File HRM mới sau khi gỡ (hết quỹ phạt): việc đã gỡ giữ nguyên, không đề nghị thêm lại (Task 2 test soVoiSo).

---

### Task 1: dòng nghỉ mang lý do / duyệt / phạt

**Files:** Modify `docs/js/bang_luong_ngay_tinh.js` (khối "3. người nghỉ") · Test `kiem_tra/hrm_tuan_tinh.mjs` (nhóm N)

**Interfaces — Produces:** dòng B `kieu:'nghi'` thêm `ly` (= cover.reason), `nghiDuyet` (= !!approved), `nghiPhat` (= Number(fine) || 0).

- [ ] Test N0: dòng nghỉ tu_tim đã duyệt → `ly === 'tu_tim' && nghiDuyet && nghiPhat === 0`; bỏ ca → `nghiPhat === 200000`; chưa duyệt → `nghiDuyet === false`. Chạy `node kiem_tra/hrm_tuan_tinh.mjs` → HỎNG N0.
- [ ] Thêm 3 trường vào `Object.assign(r, { kieu: 'nghi', … })`. Chạy lại → N0 ĐẠT.

### Task 2: viecTuan — gỡ lịch, nhờ QL tìm luôn phiếu trừ

**Files:** Modify `docs/js/hrm_tuan_tinh.js` · Test `kiem_tra/hrm_tuan_tinh.mjs`

**Interfaces — Produces:**
- việc gỡ một ca: `{ k:'go:<cover>', loai:'lich', nguon:'go', e, ma, ten, d, ca, cs, tien: 200000, gc }`
- việc gỡ ở quán: `{ k:'gq:<e>:<YYYYMMDD>:<cs>', loai:'lich', nguon:'gq', e, ma, ten, d, ca:'', cs, tien: quỹ (bội 200000), gc }`
- `export const laGo = (x) => /^g[oq]:/.test(String(x?.k ?? ''))`; `export const banViec = (k) => 'go:N' ↔ 'tru:N'` (khác → null)
- `cungViec` thêm: việc `loai:'lich'` phải cùng `ca`.
- `thayTren`: việc gỡ (không `co_san`, có `truoc`) đã thấy khi phạt ngày người · quán trong file mới ≤ `truoc.phat − (gq ? tien : 200000)`.
- `soVoiSo`: việc gỡ đã làm / đã thấy / lỗi → giữ (như bù giờ).

Luật (spec "Cách máy làm"): quỹ ngày trước hết cho ca bỏ (giữ phần 3); phần còn > 0 → mọi dòng nghỉ đủ điều kiện ở quán đó → `go`; nhờ QL tìm chỉ `go` khi phiếu trừ của nó vào viec / khop (Ruling R1); không có dòng web ở quán, có ở quán khác → `gq` (quỹ không tròn 200.000đ → bỏ qua); có dòng HRM-có-công-web-không-ghi ở quán → bỏ qua (R6); Chốt theo HRM → bỏ qua (R7); dòng nghỉ chưa duyệt → bỏ qua; không dòng web cả ngày → bỏ qua "anh chưa chốt"; quán có dòng web đều chấm công, không ứng viên → bỏ qua "cùng quán khác ca"; chỉ có ca đi làm không chấm công → lặng.

- [ ] Viết test (HỎNG trước): N1 tu_tim + quỹ 200k → `go:` đúng ca / quán / tiền / gc; N2 ma_chay, doi_ca; N3 không quỹ → không việc; N4 quỹ dành ca bỏ trước (bỏ ca + tu_tim, quỹ 200k → chỉ khop lịch, không go; quỹ 400k → go); N5 nho_ql + quỹ → `tru:` (đúng web trừ) + `go:`; nho_ql chưa tính được tiền → bỏ qua cả `go`; N6 đổi quán → một `gq:` tiền = quỹ, gc kể ca ở quán khác; quỹ 300k → bỏ qua; N7 kiểu B (không dòng web) → bỏ qua có chữ "chưa chốt"; N8 cùng quán khác ca → bỏ qua; N9 chưa duyệt / Chốt theo HRM / CHI_XEM; N10 ca đi làm không chấm công cùng quán → vẫn `go` ca nghỉ; N11 cungViec lịch khác ca; N12 soVoiSo giữ việc gỡ đã làm khi hết quỹ, chờ thì huỷ; N13 thayTren việc gỡ; N14 laGo / banViec. Sửa B3–B6, D1–D2, D4, D6–D7, F1, J4–J5 theo luật mới (không còn `bu`).
- [ ] Làm `viecTuan` / `cungViec` / `soVoiSo` / `thayTren` / `laGo` / `banViec`; THU_NGUON thêm go, gq.
- [ ] `node kiem_tra/hrm_tuan_tinh.mjs` → ĐẠT hết. Commit.

### Task 3: hrm_may.js — hướng gỡ / thêm lại, lưu hàng đã gỡ

**Files:** Modify `docs/js/hrm_may.js` · Test `kiem_tra/trinh_duyet/flow_hrm_go.js` (Task 6)

**Interfaces — Produces:** `viecMay({ soLai, may, go })` → `{ tu, lich, golich, gio, phieu, xoaPhieu, thang, bao }`; `lich[i]` thêm `lam` (true = việc mới, false = Hoàn lại); `golich[i] = { id, them, lam, cs, ngay, ma, ten, hang: [{ ca, caGio }] | null }` (gq; Hoàn lại: `them:true`, `hang` = sổ `go`). Thiếu `go:true` (tiện ích cũ): bỏ việc gỡ khỏi lượt, `bao` "cần tiện ích HRM bản 0.4.0" (R4). `ketMay({ id, ok, loi, may, hang })` → rpc `p_hang`. `thayMay` chỉ nạp tuần có lịch nguồn `phat`.

- [ ] Sửa `lichJ` / `viecMay` / `ketMay` / `thayMay` theo trên (go: việc mới `them:false`, Hoàn lại `them:true`; phat như cũ).

### Task 4: tiện ích 0.4.0

**Files:** Modify `cong_cu/hrm_chrome/hrm_page.js`, `core.mjs`, `worker.js`, `manifest.json` · Test `cong_cu/hrm_chrome/test.mjs`, `test_worker.mjs`

**Interfaces:** lệnh trang `'hanglich' {cs, ngay}` → `{ hang: [{ca, caGio}], khac: [chữ hàng không đọc được giờ] }` (chỉ đọc). `buocMay`: bước `lich` thêm `lam` (= `l.lam ?? !!l.them`); bước mới `golich` `{ lenh:'golich', url: …work-schedule?view=SHIFT, ids:[id], lam, args:{ cs, ngay, ma, them, hang } }` xếp sau `lich`, trước `xoaphieu`. Worker: `batMay` khi `b.lam` (và bù giờ); `lich` → co_san khi việc mới mà `them ? da_co : khong_co`; `golich` → `hanglich` (việc mới) rồi `lich` từng hàng, `ket(id, true, doi.length ? null : 'co_san', doi)`; lỗi giữa chừng → `ket(id, false, loi, doi)`. Gọi `viecMay` với `go: true`.

- [ ] Test (HỎNG trước): test.mjs — thứ tự bước `lich, golich, xoaphieu, phieu, gio`; `golich` thiếu hàng khi Hoàn lại → loi; `lam` mặc định theo `them`. test_worker.mjs — gỡ một ca (khong_co → co_san), gq gỡ 2/3 hàng → ket hang 2 hàng; lỗi hàng thứ hai → ket(false) kèm hàng đã gỡ; Hoàn lại gq thêm đúng hàng; Hoàn lại go không gọi batMay.
- [ ] Làm; `node cong_cu/hrm_chrome/test.mjs && node cong_cu/hrm_chrome/test_worker.mjs` → ĐẠT. manifest 0.4.0. Commit.

### Task 5: máy chủ — tệp 317 + giả lập

**Files:** Create `supabase/317_hrm_go_lich.sql`, `kiem_tra/hrm_go_lich_317_cuc_bo.sql` · Modify `kiem_tra/trinh_duyet/cv_gia.js`

**Interfaces:** cột `hrm_sua_so.go jsonb` (hàng đã gỡ); nguồn thêm `go`, `gq`; `app_hrm_so_dong_y` nhận `go:<cover>` (dòng nghỉ đúng người · ngày · ca · quán, lý do trong 4 lý do, `fine` 0, đã duyệt) và `gq:<e>:<YYYYMMDD>:<cs>` (không ca web / dòng nghỉ ở quán đó, có ở quán khác, tiền bội 200.000đ, ca rỗng); không nhận `bu` mới; `app_hrm_so_hoan` / phần xoá của `dong_y`: việc gỡ `co_san` (hoặc gq chưa gỡ hàng nào) → đã hoàn lại "HRM không có lịch lúc gỡ — máy không thêm lại"; `app_hrm_may_ket(p_id, p_ok, p_loi, p_may, p_hang jsonb default null)` (bỏ bản 4 tham số) lưu `go` khi việc đang chờ / huỷ, co_san việc gỡ "HRM không có lịch này — máy không gỡ".

- [ ] Viết bài SQL cục bộ (tự hoàn tác) — HỎNG trên bản sao trước khi có 317; viết 317; chạy bài trên bản sao → ĐẠT; `thu_sql.sh` tệp 317 trên máy chủ thật (tự hoàn tác) → không lỗi.
- [ ] Giả lập `cv_gia.js` theo đúng luật trên. Commit.

### Task 6: giao diện Đối soát lương HRM

**Files:** Modify `docs/js/bln_may.js`, `docs/js/pages/bang_luong_ngay.js` · Create `kiem_tra/trinh_duyet/flow_hrm_go.js` · Modify `~/Milano_tien_ich/ds_thu/hrm_may.txt`

**Interfaces — Consumes:** `laGo`, `banViec` (Task 2), `viecMay` (Task 3).

Chữ: "Gỡ lịch Ca tối", "Gỡ mọi lịch ở LHP"; "→ HRM bỏ phạt 200.000đ sau khi tính lại"; trạng thái "HRM không có lịch này — máy không gỡ", "✓ Đã gỡ lịch … · HRM đã bỏ phạt", "Chờ máy thêm lại lịch trên HRM"; dòng đỏ "HRM tự phạt …" → xanh "HRM tự phạt — máy gỡ lịch ca này ↓" khi có việc gỡ chưa xong-không-có-lịch. Tích `m:go:N` ↔ `m:tru:N` đi cùng.

- [ ] flow_hrm_go.js (chu / qlt / ql, máy tính + 390px): napTuan có `go:` + `tru:` + `gq:`; viecMay(go:true) cho `lich` them:false lam:true và `golich`; viecMay không go → không việc gỡ + bao; ketMay co_san → Hoàn lại → đã hoàn lại không thêm; ketMay hang → Hoàn lại → golich them:true đúng hàng; dòng con chữ đúng; tích một ô thì ô kia cùng tích; không tràn 390px.
- [ ] Làm; `python3 kiem_tra/so_ban.py --sua`; `~/Milano_tien_ich/chay_thu.sh /Users/tiendo/Milano_wt/bai-thu hrm_may.txt` + vùng khoá lương → ĐẠT. Commit.

### Task 7: số trước → sau, tài liệu

- [ ] Chạy mã mới trên số thật (thẻ Milano Chủ, thay hai mô-đun bằng bản mới qua chặn yêu cầu) → danh sách từng người · ngày · quán: HRM đang phạt → sau khi gỡ; gửi anh, chờ đồng ý.
- [ ] TINH_NANG_DA_CHOT mục 5l10, BAN_GIAO. Commit.
