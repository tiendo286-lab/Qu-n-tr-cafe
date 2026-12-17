# Hàng hoá theo phiếu IVT — đợt 2 + 3 (làm thật, lên web) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến trang mẫu `#/hang-hoa/ivt` thành trang Hàng hoá chính (thay 3 thẻ Nhận hàng · Tổng báo cáo · Thanh toán kho), có máy chủ thật cho kế toán chốt số cuối, tích "Đã nhập kho IVT", mở lại theo bước có lý do, và luật trả kho mới.

**Architecture:** Giữ máy bên dưới (bảng `delivery_*`, hàng thiếu = `delivery_followups` kind `bu`, hàng thừa = phiếu tách `split_from`, trả kho = `kho_quy` + `kho_quy_phieu`, tích = `hh_ticks`). Thêm cột + hàm `app_ivt_*` / `app_hh_mo_lai` (tệp 317), luật trả mới (tệp 318). Web: `pages/hang_ivt.js` (đang có trên nhánh, gọi hàm giả) nối hàm thật, thêm phần trả kho chuyển từ `hang_thanh_toan.js`; `hang_hoa.js` mở trang mới thay danh sách cũ.

**Tech Stack:** Postgres (Supabase, hàm SECURITY DEFINER `app_*`), JS thuần ES modules, `html\`\`` của `ui.js`; bài thử Playwright `kiem_tra/trinh_duyet` qua `~/Milano_tien_ich/chay_thu.sh`, hàm thuần qua `jsc -m`, SQL qua bản sao máy chủ `~/Milano_tien_ich/ban_sao/`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md` — mục "Bổ sung 17/12" và "Chốt 17/12 tối" là bản chốt; chỗ nào mâu thuẫn với mục 1–11 cũ thì theo hai mục này.

Worktree: `~/wt_hang_hoa_ivt`, nhánh `hang-hoa-ivt-dot-2` (đã ghép lên origin/main 2026.12.17.8).

## Global Constraints

- Kho mã công khai: không mã bí mật, không tên nhân viên thật, không số tiền thật trong mã / bài thử / commit / tài liệu trong `docs/`.
- Tệp SQL mới chạy lại nhiều lần không lỗi; dòng cuối `insert into public.app_migrations(file) values ('NNN_....sql') on conflict (file) do nothing;`. Số tệp: xem lại `app_migrations` + `git fetch` NGAY trước khi chạy thật (hiện cao nhất 316).
- Hàm web gọi: `app_*`, SECURITY DEFINER, `set search_path to 'public'`, `revoke ... from public, anon; grant execute ... to authenticated`. Không dùng `x IN (a, NULL)` cho quyền.
- Quyền: `app_can('ke_toan')` = kế toán + Chủ (Chủ luôn true). Kế toán KHÔNG có `doi_soat`. Chủ: `app__hh_is_chu()`.
- Mọi lần mở lại / bỏ / chọn số khác ghi lịch sử bằng `app__gh_ev(invoice, kind, data)`.
- Chữ trên giao diện: tiếng Việt đơn giản, như trang mẫu anh đã duyệt.
- Bài thử giao diện: 5 vai chu / qlt / kt / ql / nv × máy tính + `--phone` (390px, không tràn ngang).
- Commit `Tien Do <tiendo286@gmail.com>`, cuối thông điệp `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Không `git add -A`.
- Đụng tiền (tệp 318): gửi anh số trước – sau, chờ anh "ok" mới chạy thật.

## Luật chốt cần làm đúng (trích spec, để khỏi lật lại)

- Bước: ① Lên phiếu → ② Nhận + ảnh → ③ Quản lý soát → ④ Kế toán soát (chọn số cuối) → ⑤ Kế toán tích "Đã nhập kho IVT" → ⑥ Chủ tích + trả kho.
- **Quyền theo bước:** mỗi người sửa bước mình tới khi bước sau bắt đầu; bước sau đã làm thì chỉ Kế toán / Chủ mở lại, có lý do.
  - ② Nhân viên (không có `doi_soat`) sửa số / ảnh tới khi có món đầu tiên được quản lý soát (`checked_at`); bỏ luật "chỉ sửa trong ngày nhận".
  - ③ Quản lý Đúng / Sai / Bỏ / Xác nhận xong / mở lại tới khi kế toán soát món đầu tiên (`kt_checked_at`) hoặc `kt_at`.
  - ④ Kế toán chọn số cuối; ⑤ tích / bỏ tích tới khi Chủ tích trả (`hh_ticks`) hoặc phiếu đã trả.
  - ① Phiếu giao không hoá đơn: **giữ như nay** (sửa / huỷ tới khi nhân viên bắt đầu nhận). Xoá phiếu nhận nhầm, chọn lại món đúng: giữ như nay.
- **Số cuối** = số kế toán chọn → quyết định hàng thiếu / thừa. Ba số hiển thị: nhân viên ghi (`qty_received`) · quản lý thấy · kế toán chốt.
- **Bước ⑤:** chỉ kế toán; được tích khi có phiếu kho (`doc_no`) và (kế toán soát xong `kt_at` HOẶC phiếu cũ `cu_at` HOẶC phiếu hàng thừa `split_from` đã ghép) và không còn món thiếu chờ kho mang (`delivery_followups` kind `bu` status `cho`). Bỏ tích khi Chủ chưa tích trả và chưa trả.
- **Lúc lên web:** phiếu đã nằm trong lần trả (chưa huỷ) hoặc Chủ đã tích → tự coi là đã nhập kho IVT; còn lại kế toán tích dần. (17/12: 0 phiếu đã tích, 0 lần trả.)
- **Luật trả mới (tệp 318):** chỉ trả phiếu đã tích bước ⑤; mỗi tháng một lần trả kho (theo ngày trả; lần đã huỷ không tính; bù trừ không tính); gộp mọi quán; tiền vẫn theo ngày xuất.
- **Trang mới thay hẳn 3 thẻ cũ**; trả kho chỉ ở trang mới, chọn nhiều phiếu (ô tích từng phiếu + "Tích hết" + "Bỏ tích hết"). Không làm nhóm "Phiếu tháng trước dồn sang". Màn nhân viên nhận hàng, trang một phiếu (`#/hang-hoa?id=`), phiếu xuất, giao bù, kiểm soát, phiếu giao không hoá đơn giữ nguyên.

## Review Focus

1. Kế toán chọn số khác khi phiếu đã có hàng thừa tách ra và kế toán đã ghép phiếu IVT cho phần thừa, hoặc đã có giao bù / món lệch đã xử lý → phải báo rõ, không làm hỏng phiếu tách. (Bài SQL Task 1: ca "chọn số khác bị chặn".)
2. Hai người cùng thao tác: quản lý bấm Mở lại đúng lúc kế toán bấm soát món đầu → khoá dòng `for update` trên phiếu, người sau nhận câu báo. (Bài SQL Task 1: gọi mở lại sau khi đã có `kt_checked_at` → bị chặn.)
3. Nhân viên đang mở màn nhận hàng từ trước, quản lý soát xong món đầu, nhân viên bấm Lưu → máy chủ chặn với câu dễ hiểu; màn nhân viên hiện câu đó. (SQL Task 1 + flow_ivt2 vai nv.)
4. Huỷ lần trả kho rồi trả lại trong cùng tháng → phải được (lần đã huỷ không tính). (Bài SQL Task 2.)
5. Đường dẫn cũ trong thông báo đã gửi (`/hang-hoa/doi-soat?ds=`, `/hang-hoa?tab=tt`, `/hang-hoa/ivt`, `/hang-hoa/nhan?cn=`) vẫn mở được đúng chỗ. (flow_ivt2 ý "đường cũ".)

---

### Task 1: Máy chủ đợt 2 — tệp `supabase/317_hang_hoa_ivt_buoc.sql`

**Files:**
- Create: `supabase/317_hang_hoa_ivt_buoc.sql`
- Test: `kiem_tra/hang_ivt_317_ban_sao.sql` (một khối `DO $$ ... RAISE EXCEPTION 'REPORT>> %' $$`, chạy trên bản sao máy chủ)

**Interfaces:**
- Produces (cột): `delivery_lines.kt_qty numeric, kt_note text, ql_qty numeric, ql_note text`; `delivery_invoices.ivt_at text, ivt_by bigint`.
- Produces (hàm web gọi):
  - `app_ivt_kt_chon(p_line bigint, p_qty numeric, p_note text, p_bo boolean default false) returns jsonb` → `{ok, left, thieu, tach}`.
  - `app_ivt_nhap(p_id bigint, p_bo boolean default false) returns jsonb` → `{ok, ivt_at}`.
  - `app_hh_mo_lai(p_id bigint, p_buoc text, p_reason text) returns jsonb` — `p_buoc` ∈ `'kt' | 'ql' | 'nv'`.
  - `app_gh_recon_reopen(p_id bigint, p_reason text default null)` (thay bản 1 tham số).
- Produces (dữ liệu `app__nh_json`, đọc qua `app_nh_list`): mỗi món thêm `kt_qty, kt_note, ql_qty, ql_note`; phiếu thêm `ivt_at, ivt_by` (tên), `ivt_tu_dong` (boolean: đánh dấu lúc lên web), `kt_bat_dau` (boolean: có món kế toán đã soát), `staff_edit` theo luật mới, `thieu` = mảng món thiếu `{name, unit, qty, got, cho_ql}` (`got` = `app__gh_bu_got`, `cho_ql` = số lần giao bù nhân viên đã nhận mà quản lý chưa xác nhận) để dòng con Hàng thiếu biết bước giữa (Kho mang sang → Nhận + ảnh → Quản lý xác nhận).

- [ ] **Step 1: Chép bản sao máy chủ mới** — `~/Milano_tien_ich/ban_sao/chep.sh` (không chạy 15:00–16:30), rồi `~/Milano_tien_ich/ban_sao/lay.sh hh317`. Expected: in số bảng / hàm hai bên khớp.

- [ ] **Step 2: Viết bài thử `kiem_tra/hang_ivt_317_ban_sao.sql`** — dựng trong khối DO (đóng vai bằng `set_config('request.jwt.claims', ...)` như các bài `*_ban_sao.sql` có sẵn, vd `kiem_tra/quy_kho_294_ban_sao.sql`): 1 phiếu có `doc_no`, 3 món (A phiếu 12 nhận 10; B phiếu 5 nhận 7; C phiếu 3 nhận 3), đủ ảnh, hoá đơn giao. Các ý (mỗi ý ghi `o := o || ' | Nx ...'`, hỏng thì ghi `HỎNG`):
  1. NV sửa số (`app_gh_receive`) khi chưa ai soát → được; quản lý `app_nh_check` món C → NV sửa lại → **bị chặn** "Quản lý đã bắt đầu soát".
  2. `staff_edit` của `app__nh_json` = false sau khi có món soát.
  3. Quản lý soát hết + `app_gh_recon_done` → có followup `bu` cho A (2) và phiếu tách cho B (2).
  4. Kế toán `app_ivt_kt_chon(A, null, null)` → A `kt_checked_at` có, `kt_qty` null.
  5. Quản lý `app_gh_recon_reopen(id)` sau khi kế toán đã soát món → **bị chặn** "Kế toán đã bắt đầu soát".
  6. Kế toán `app_ivt_kt_chon(B, 5, 'ảnh chỉ thấy 5')` → `qty_checked`=5, `ql_qty`=7, `kt_qty`=5; phiếu tách bị xoá (không còn thừa); B `kt_checked_at` có.
  7. Kế toán `app_ivt_kt_chon(A, 11, null)` → **bị chặn** "ghi chú" (số khác bắt buộc ghi chú); với ghi chú → followup `bu` của A còn 1.
  8. `app_ivt_kt_chon(B, null, null, true)` (Bỏ) → B về `qty_checked`=7, `kt_qty`/`ql_qty` null, phiếu tách có lại, B `kt_checked_at` null.
  9. Có phiếu tách đã ghép `doc_no` → `app_ivt_kt_chon(B, 5, 'x')` **bị chặn** "Bỏ ghép trước".
  10. `app_ivt_nhap(id)` khi `kt_at` null → chặn; kế toán soát hết + `app_gh_kt_done` → còn thiếu A → `app_ivt_nhap` **bị chặn** "còn món thiếu"; huỷ followup thiếu (`app_gh_fu_cancel`) → `app_ivt_nhap` được, `ivt_at` có.
  11. Vai quản lý gọi `app_ivt_nhap` → chặn "Chỉ kế toán".
  12. `app_gh_kt_reopen(id)` khi `ivt_at` có → chặn "bỏ tích Đã nhập kho IVT trước"; `app_hh_mo_lai(id,'kt','')` → chặn "ghi lý do".
  13. Chủ tích trả (`app_hh_tick`) → `app_ivt_nhap(id, true)` chặn "Chủ đã tích"; Chủ bỏ tích → bỏ tích nhập kho được.
  14. Kế toán `app_hh_mo_lai(id,'ql','soát lại ảnh')` → `kt_at`, mọi `kt_checked_at` null, `recon_at` null, số kế toán chọn trả về số quản lý; lịch sử có `mo_lai` kèm lý do.
  15. Quản lý `app_hh_mo_lai(id,'nv', null)` khi kế toán chưa soát → được, mọi `checked_at` null → NV sửa lại được.
  16. Phiếu cũ (`cu_at`) chưa kế toán soát → `app_ivt_nhap` được.
  17. Chạy lại cả tệp 317 lần hai → không lỗi; phiếu có `hh_ticks` hoặc trong `kho_quy_phieu` (lần chưa huỷ) có `ivt_at` + `ivt_tu_dong`.
  Kết thúc `raise exception 'REPORT>> %', o;`.

- [ ] **Step 3: Chạy bài thử trên bản sao chưa có 317** — `~/Milano_tien_ich/ban_sao/sql_bs.sh hh317 kiem_tra/hang_ivt_317_ban_sao.sql`. Expected: lỗi "function app_ivt_kt_chon does not exist".

- [ ] **Step 4: Viết `supabase/317_hang_hoa_ivt_buoc.sql`:**
  - `alter table ... add column if not exists` các cột trên (đặt ĐẦU tệp — máy chủ chạy cả tệp một giao dịch).
  - `app__gh_can_edit`: lấy bản đang chạy (`pg_get_functiondef`), thay luật ngày bằng: người không có `doi_soat` và phiếu có món `checked_at` → `'Quản lý đã bắt đầu soát lần nhận này — muốn sửa thì nhờ quản lý Bỏ soát, hoặc kế toán / Chủ mở lại.'`.
  - `app__nh_json`: `staff_edit` = `state in ('da_nhan','cho_hoa_don') and recon_at is null and not exists (món có checked_at)`; thêm các trường đã nêu. Sửa bằng `replace()` trên `pg_get_functiondef` có kiểm "đúng 1 chỗ" như tệp 292 làm (`if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 then raise ...`), có dấu "đã sửa thì bỏ qua".
  - `app__gh_mo_lai_ql(i delivery_invoices, a accounts)`: phần thân của `app_gh_recon_reopen` hiện tại (từ kiểm `split_from` tới `app_log`), cộng: món có `kt_qty` thì `qty_checked := ql_qty, check_note := ql_note` và xoá `kt_qty, kt_note, ql_qty, ql_note` (trước khi xoá `kt_checked_at`).
  - `app_gh_recon_reopen(p_id, p_reason default null)`: `drop function if exists public.app_gh_recon_reopen(bigint)` rồi tạo bản 2 tham số: giữ kiểm `doi_soat` + cơ sở + `recon_at` + `app__gh_fin_need`; thêm: có món `kt_checked_at` hoặc `kt_at` → `'Kế toán đã bắt đầu soát — nhờ kế toán hoặc Chủ mở lại (ghi lý do).'`; rồi gọi `app__gh_mo_lai_ql`.
  - `app_ivt_kt_chon`: `app__need('ke_toan')`; khoá phiếu `for update`; điều kiện như `app_gh_kt_check` (recon_at, doc_no, kt_at null, split_from null). Số hiện tại `cur = coalesce(qty_checked, qty_received, 0)`.
    - `p_bo`: nếu `kt_qty` có → trả số quản lý (`ql_qty`, `ql_note`) qua đường tính lại; rồi `kt_checked_at/by := null`, xoá `kt_qty..ql_note`.
    - `p_qty` null hoặc = `cur` → đặt `kt_checked_at/by`, `kt_note := nullif(p_note)`.
    - khác `cur` → bắt buộc `p_note`; chặn nếu phiếu có `delivery_bu_items`, followup status ≠ `cho`, phiếu tách đã có `doc_no` hoặc đã tích / trả; **đường tính lại**: xoá phiếu tách (`split_from = id`), xoá `split_qty/split_to` của các món, xoá followup `cho` của phiếu, cập nhật món (`ql_qty := coalesce(ql_qty, qty_checked)`, `ql_note := coalesce(ql_note, check_note)` khi `kt_qty` đang null; `qty_checked := p_qty`, `check_note := 'Kế toán chốt: ' || note`), gọi `app__nh_followups(id)`; SAU ĐÓ mới đặt `kt_checked_at/by, kt_qty, kt_note` (trigger `app__gh_soat_lai` xoá dấu kế toán khi số đổi).
    - Ghi `app__gh_ev(id, 'kt_chon', {name, tu, sang, note})` khi số đổi, `'kt_bo_chon'` khi bỏ.
  - `app_ivt_nhap`: `app__need('ke_toan')`; khoá phiếu; điều kiện tích / bỏ tích như mục Luật; câu báo: `'Kế toán chưa soát xong phiếu này.'`, `'Còn N món thiếu chờ kho mang — đủ hàng mới nhập kho IVT.'`, `'Chủ đã tích phiếu này để trả kho — Chủ bỏ tích trước.'`, `'Phiếu đã nằm trong lần trả kho.'`; ghi `ivt_at := vn_now_text(), ivt_by := a.id` (bỏ: null); `app__gh_ev(id, 'ivt_nhap' | 'ivt_bo', '{}')`.
  - Trigger `app__hh_ivt_khoa` trên `delivery_invoices` BEFORE UPDATE / DELETE: `old.ivt_at` có và (đổi `doc_no, total, branch_id, work_date, state`, `kt_at` có → null, `recon_at` có → null, hoặc DELETE) → `'Kế toán đã tích Đã nhập kho IVT cho phiếu này — bỏ tích trước.'`.
  - `app_gh_kt_reopen`: thêm kiểm `ivt_at` (câu như trigger) trước khi mở.
  - `app_hh_mo_lai(p_id, p_buoc, p_reason)`: lý do `nullif(trim)`; `'kt'`: chỉ `app_can('ke_toan')`, bắt lý do, gọi phần thân `app_gh_kt_reopen`; `'ql'` / `'nv'`: kế toán đã bắt đầu → chỉ `app_can('ke_toan')` + bắt lý do (nếu `kt_at` có thì mở cả bước kế toán trước); chưa bắt đầu → người có `doi_soat` + `app__hh_cs_need` (không bắt lý do) hoặc kế toán / Chủ; `recon_at` có → `app__gh_mo_lai_ql`; `'nv'` thêm xoá `qty_checked, check_note, checked_by, checked_at` mọi món (update thường). Ghi `app__gh_ev(id, 'mo_lai', {buoc, ly_do})` + `app__nh_notify` cho người làm bước bị mở lại.
  - Đánh dấu lúc lên web: `update delivery_invoices set ivt_at = vn_now_text(), ivt_by = null where ivt_at is null and (exists hh_ticks or exists kho_quy_phieu join kho_quy huy_at is null)`; `ivt_tu_dong` = `ivt_at is not null and ivt_by is null`.
  - Quyền: revoke / grant cho 4 hàm web; `app__gh_mo_lai_ql` revoke khỏi authenticated.
  - Dòng cuối ghi `app_migrations`.

- [ ] **Step 5: Chạy 317 trên bản sao rồi chạy bài thử** — `sql_bs.sh hh317 supabase/317_hang_hoa_ivt_buoc.sql` rồi `sql_bs.sh hh317 kiem_tra/hang_ivt_317_ban_sao.sql`. Expected: `REPORT>>` 17 ý, không có `HỎNG`. Chạy 317 lần hai → không lỗi.

- [ ] **Step 6: Chạy lại các bài SQL hàng hoá đang có trên bản sao** — `kiem_tra/thanh_toan_kho_289_thu.sql`, `kiem_tra/quy_kho_294_ban_sao.sql`, các `kiem_tra/*hang*` / `*gh*` / `*chon_lai_272*` / `*ghep_ten*` dùng được trên bản sao. Expected: kết quả như trước 317 (ghi lại nếu có ý đổi vì luật mới, ví dụ NV sửa ngày hôm sau nay được).

- [ ] **Step 7: Commit** — `git add supabase/317_hang_hoa_ivt_buoc.sql kiem_tra/hang_ivt_317_ban_sao.sql` → "Máy chủ 317: kế toán chốt số cuối, tích Đã nhập kho IVT, quyền theo bước, mở lại có lý do".

### Task 2: Máy chủ đợt 3 — tệp `supabase/318_tra_kho_theo_ivt.sql` (đụng tiền)

**Files:**
- Create: `supabase/318_tra_kho_theo_ivt.sql`, `kiem_tra/tra_kho_318_ban_sao.sql`
- Create (cho anh, không đưa lên GitHub): `$S/so_truoc_sau_318.txt`

**Interfaces:**
- Consumes: `delivery_invoices.ivt_at` (Task 1).
- Produces: `app__hh_tt_ly_do(i)` trả thêm `'Chưa tích Đã nhập kho IVT'`; `app_kho_tra` chặn lần trả thứ hai cùng tháng: `'Tháng MM/YYYY đã có một lần trả kho (ngày DD/MM) — mỗi tháng trả một lần. Muốn trả lại thì Chủ huỷ lần trả cũ ở Quỹ kho.'`.

- [ ] **Step 1: Bài thử `kiem_tra/tra_kho_318_ban_sao.sql`** — các ý: phiếu đủ bước chưa tích nhập kho → `app_hh_tt` `ly_do` = 'Chưa tích Đã nhập kho IVT', `app_hh_tick` chặn; tích nhập kho → tick được, trả được; lần trả thứ hai cùng tháng → chặn; huỷ lần 1 (`app_kho_huy`) → trả lại được; bù trừ cùng tháng sau lần trả → vẫn được; phiếu tách hàng thừa đã ghép + tích nhập kho → trả được.
- [ ] **Step 2: Chạy trên bản sao (đã có 317)** → Expected: lỗi / HỎNG vì chưa có 318.
- [ ] **Step 3: Viết 318** — sửa `app__hh_tt_ly_do` (thêm điều kiện sau `app__hh_step_left`: `when i.ivt_at is null then 'Chưa tích Đã nhập kho IVT'`); `app_kho_tra` thêm kiểm tháng (theo `d`, `loai = 'tra_kho'`, `huy_at is null`) bằng `replace()` có kiểm 1 chỗ. Dòng cuối `app_migrations`.
- [ ] **Step 4: Chạy 318 + bài thử trên bản sao** → Expected: REPORT đủ ý, không HỎNG; chạy 318 lần hai không lỗi.
- [ ] **Step 5: Số trước – sau cho anh** — trên bản sao (dữ liệu thật): đếm + liệt kê (số phiếu, cơ sở, ngày, tiền) phiếu `ly_do` null trước 318 và khác null sau 318, gộp theo tháng / quán; ghi `$S/so_truoc_sau_318.txt`. Không commit tệp này.
- [ ] **Step 6: Commit** 318 + bài thử.

### Task 3: Máy chủ giả cho bài thử giao diện

**Files:**
- Modify: `kiem_tra/trinh_duyet/nh_gia.js` (hàm `app_nh_list` / `app__nh_json` giả, `app_gh_*`, `app_hh_tt`, `ttLy`), `kiem_tra/trinh_duyet/p5_gia.js` nếu `app_kho_tra` giả nằm ở đó.

**Interfaces:**
- Consumes: hợp đồng hàm Task 1–2 (tên, tham số, câu báo, trường dữ liệu).
- Produces: `app_ivt_kt_chon`, `app_ivt_nhap`, `app_hh_mo_lai`, `app_gh_recon_reopen` 2 tham số; trường mới trong dữ liệu phiếu; `ttLy` thêm luật ivt; `app_kho_tra` một lần / tháng; chặn NV sửa khi đã có món soát.

- [ ] **Step 1:** Viết giả lập theo đúng luật Task 1–2 (giả lập gọn: chọn số khác → cập nhật `qty_checked`, tính lại thiếu / thừa bằng hàm giả đang có cho `app_gh_recon_done`).
- [ ] **Step 2:** Chạy `flow_ivt1` + `flow_tt289` cả 5 vai × 2 khung → Expected: vẫn đạt (chưa đổi giao diện). `flow_tt289` có thể hỏng ở ý "tích được" vì luật ivt — sửa dữ liệu dựng của bài (thêm `ivt_at`) chứ không bỏ ý.
- [ ] **Step 3: Commit.**

### Task 4: Hàm thuần `docs/js/hang_ivt_tinh.js`

**Files:**
- Modify: `docs/js/hang_ivt_tinh.js`
- Test: `kiem_tra/hang_ivt_tinh.mjs`

**Interfaces:**
- Produces: `mon(l)` → `nv = qty_received`, `ql` = `kt_qty != null ? ql_qty : qty_checked` (số quản lý thấy), `kt = kt_qty`, `ktGhi = kt_note`; `motPhieu` thêm `choAi ∈ 'kt'|'nv'|'ql'|'kho'|'chu'|null`, `ivtTuDong`; `dongCon` dòng Hàng thiếu lấy bước từ `thieu[]` (chưa `got` → đang ở "Kho mang sang"; có `cho_ql` → "Quản lý xác nhận"; hết nợ → xong); `locPhieu(…, 'toi', vai)` lọc "Việc của tôi" (kt → `choAi==='kt'`, ql/qlt → `'ql'`, chu → `'chu'`); "Trả được" = đủ bước + `ivt_at` + chưa tích / trả; bỏ mọi chỗ còn dùng dữ liệu chỉ có ở trang mẫu.

- [ ] **Step 1:** Thêm ca thử vào `hang_ivt_tinh.mjs`: món kế toán đã chọn số khác (ql_qty 7, kt_qty 5 → ql 7, kt 5); `choAi` cho 6 trạng thái; lọc `toi` theo vai; phiếu đủ bước chưa ivt không thuộc "Trả được"; `ivtTuDong`.
- [ ] **Step 2:** `jsc -m kiem_tra/hang_ivt_tinh.mjs` → Expected: hỏng đúng các ca mới.
- [ ] **Step 3:** Sửa `hang_ivt_tinh.js`.
- [ ] **Step 4:** Chạy lại → Expected: `ĐẠT N/N`.
- [ ] **Step 5: Commit.**

### Task 5: Trang mới nối máy chủ thật + trả kho trên trang

**Files:**
- Modify: `docs/js/pages/hang_ivt.js`, `docs/js/pages/hang_thanh_toan.js` (bỏ `ttPage`, giữ + export hộp Trả kho / Bù trừ / CSS)
- Test: `kiem_tra/trinh_duyet/flow_ivt1.js` (sửa), Create `kiem_tra/trinh_duyet/flow_ivt2.js`

**Interfaces:**
- Consumes: Task 1–4.
- Produces: `export function traKhoHop(da, D, sau)`, `export function buTruHop(da, D, sau)`, `export const TT_CSS` trong `hang_thanh_toan.js`; trang mới giữ id cũ cho phần trả: `#tt-sum`, `#tt-tra`, `#tt-bu`, `#tt-bu-ly`, `#tt-het`, `#tt-bohet`, ô `input.tt-chk` trong `.ivt-row[data-id]`.

- [ ] **Step 1: Viết `flow_ivt2.js` (hỏng trước)** — dựng phiếu như flow_ivt1; các ý theo vai:
  - kt: bước ④ "Theo nhân viên" khi quản lý ghi khác → số cuối đổi, dòng con thiếu / thừa đổi theo; "Bỏ" → về số quản lý; "Xác nhận soát xong" → bước ⑤ có nút "✓ Đã nhập kho IVT" → bấm → "Đã nhập dd/mm · tên"; "Bỏ tích" được; nút "Mở lại (ghi lý do)" ở bước ③ / ④ hỏi lý do, không ghi thì không gửi.
  - ql: bước ③ Đúng / Sai… / Xác nhận soát xong gọi hàm thật; khi kế toán đã soát món → không còn nút Mở lại, có câu "Kế toán đã bắt đầu soát — nhờ kế toán hoặc Chủ mở lại"; không có nút bước ④ / ⑤ / trả.
  - nv: màn nhận hàng của phiếu đã có món quản lý soát → không có nút sửa, có câu báo.
  - chu: ô tích ở dòng phiếu đã nhập kho IVT; phiếu chưa nhập kho: ô mờ + lý do "Chưa tích Đã nhập kho IVT"; "Tích hết" / "Bỏ tích hết" / "Trả kho X đ" (hộp như cũ, không ô số tiền); lần trả thứ hai cùng tháng → câu báo của máy chủ; Bù trừ như cũ.
  - qlt: xem mọi cơ sở, không tích / trả.
  - mọi vai: thanh "Việc cần làm" có đúng các nút / đường dẫn của danh sách cũ theo quyền (tải phiếu kho, phiếu giao không hoá đơn, danh sách hàng hoá, kiểm soát, còn hàng lệch); lọc "Việc của tôi"; 390px không tràn ngang.
- [ ] **Step 2:** Chạy `flow_ivt2` 5 vai × 2 khung → Expected: hỏng (chưa làm).
- [ ] **Step 3: Sửa `hang_ivt.js`:** bỏ chữ "(bản thử)", tiêu đề "Hàng hoá"; gọi hàm thật (`app_ivt_kt_chon` thay cho `app_gh_kt_check` / `app_gh_kt_uncheck` ở bước ④, `app_ivt_nhap`, `app_hh_mo_lai`); nút "Mở lại…" theo quyền bước (quản lý: chỉ khi `!kt_bat_dau`; kế toán / Chủ: luôn, hộp bắt lý do); ba số bước ④ lấy `ql` từ `mon()`; thanh "Việc cần làm" lấy đúng các nút của `listPage` cũ (đọc `hang_hoa.js` dòng `kt ? ... '+ Tải hoá đơn của kho'`, `nohd`, `owe`, `xem === 'lech'`); phần trả kho của Chủ: ô tích trong dòng, thanh tổng + Tích hết / Bỏ tích hết / Trả kho / Bù trừ dùng hàm export từ `hang_thanh_toan.js`; bảng "Tháng … theo cơ sở" (`D.tong`) đặt cuối trang.
- [ ] **Step 4: Sửa `hang_thanh_toan.js`:** bỏ `ttPage`; export hộp + CSS; `flow_tt289` chuyển sang trang mới (Task 7).
- [ ] **Step 5:** Chạy `flow_ivt1`, `flow_ivt2` 5 vai × 2 khung → Expected: ĐẠT hết.
- [ ] **Step 6: Commit.**

### Task 6: Trang Hàng hoá mở trang mới; đường cũ; màn nhân viên; trang một phiếu

**Files:**
- Modify: `docs/js/pages/hang_hoa.js` (`render`, `tabsNav`, `listPage` → đường dự phòng), `docs/js/app.js` (bảng đường `/hang-hoa/ivt`, `/hang-hoa/cu`, chuyển hướng dòng ~421–429), phần màn nhân viên / trang một phiếu trong `hang_hoa.js` / `giao_hang.js` (câu khoá mới, nút Mở lại của quản lý).
- Test: `flow_ivt2.js` ý "đường cũ".

**Interfaces:**
- Produces: `#/hang-hoa` (không `id`, không phải nhân viên) → trang mới; `?tab=bc|tt|chot` → trang mới giữ `cn`, `thang`; `#/hang-hoa/ivt?...` → `#/hang-hoa?...`; `#/hang-hoa/doi-soat` / `#/hang-hoa/nhan` không `ds` / `nhan` → trang mới với lọc tương ứng (`xem=toi` → lọc "Việc của tôi"; `cho` / `nhan` → "Còn vướng"; `ds` → "Tất cả"); danh sách cũ (Nhận hàng + Tổng báo cáo, KHÔNG có Thanh toán kho) ở `#/hang-hoa/cu` — dự phòng, không có trong menu, đầu trang ghi "Danh sách cũ (dự phòng) — trả kho làm ở trang Hàng hoá".

- [ ] **Step 1:** Thêm ý "đường cũ" vào `flow_ivt2` (5 đường ở Review Focus #5 mở đúng trang / lọc) → chạy → hỏng.
- [ ] **Step 2:** Sửa định tuyến + màn nhân viên (đọc `staff_edit` mới; câu "Quản lý đã bắt đầu soát…") + trang một phiếu (nút "Mở lại đối soát" của quản lý ẩn khi `kt_bat_dau`, kế toán / Chủ có "Mở lại… (ghi lý do)" gọi `app_hh_mo_lai`; hiện dòng "Đã nhập kho IVT dd/mm · tên").
- [ ] **Step 3:** Chạy `flow_ivt1`, `flow_ivt2` → ĐẠT.
- [ ] **Step 4: Commit.**

### Task 7: Chuyển các bài thử cũ

**Files:**
- Modify: `flow_bg212, flow_ct277, flow_gb, flow_gdnv, flow_ghs, flow_hh1, flow_hh104, flow_hh106, flow_hh243, flow_hh301, flow_hh4, flow_hh_c4, flow_khd271, flow_ln167, flow_ls, flow_qk294, flow_thua, flow_tt289` (trong `kiem_tra/trinh_duyet/`).

- [ ] **Step 1:** Chạy cả bộ trên (mỗi bài các vai ghi ở dòng đầu bài) → ghi danh sách hỏng.
- [ ] **Step 2:** Bài kiểm danh sách cũ → đổi đường sang `#/hang-hoa/cu` (giữ nguyên ý thử). Bài kiểm chuyển hướng (`flow_ls`, `flow_ln167`, `flow_hh1` …) → đổi kỳ vọng sang trang mới + lọc tương ứng. `flow_tt289`, `flow_qk294`, phần trả của `flow_hh4` / `flow_hh243` → chạy trên trang mới (`.ivt-row[data-id]` thay `.tt-r[data-id]`, dữ liệu dựng thêm `ivt_at`). Không bỏ ý thử nào trừ ý kiểm chính thẻ Thanh toán kho cũ (đã thay bằng ý tương đương trên trang mới — ghi rõ trong commit).
- [ ] **Step 3:** Chạy lại cả bộ + `flow_ivt1`, `flow_ivt2`, `flow_nh`, `flow_gh*`, `flow_khd271`, `flow_cl272` → Expected: ĐẠT hết.
- [ ] **Step 4:** `python3 ~/Milano_tien_ich/ma_chet.py` (dò mã chết + import hỏng) → Expected: không có mục mới từ nhánh.
- [ ] **Step 5: Commit.**

### Task 8: Tài liệu

**Files:** `tai_lieu/TINH_NANG_DA_CHOT.md` (mục 5r28i + ghi "thay" ở 5r28g), `tai_lieu/BAN_GIAO.md`, spec (Trạng thái).

- [ ] **Step 1:** Ghi luật đã làm (quyền theo bước, số cuối, bước ⑤, luật trả, đường cũ, danh sách dự phòng) + "Em đã tự quyết": giữ danh sách cũ ở `#/hang-hoa/cu` làm dự phòng; phiếu giao không hoá đơn giữ luật cũ; Bỏ ở bước ④ trả về số quản lý.
- [ ] **Step 2: Commit** (add từng tệp).

## Lên web (sau Task 1–8, cần anh)

1. Báo anh: tóm tắt + `so_truoc_sau_318.txt` (bao nhiêu phiếu đang "trả được" sẽ thành "chờ kế toán tích nhập kho IVT"). Chờ anh "ok".
2. Ngay trước khi chạy: `select file from app_migrations order by 1 desc` + `git fetch`; trùng số thì đổi số tệp + chạy lại bài thử.
3. Chạy thử tự hoàn tác 317 + 318 trên máy chủ thật (`~/Milano_tien_ich/thu_sql.sh`), rồi chạy thật 317 → 318 (tránh 15:00–16:30).
4. Ghép origin/main mới nhất, chạy lại bộ bài thử Task 7, `~/Milano_tien_ich/dua_len.sh ~/wt_hang_hoa_ivt <ghi chú.json>` (tăng số bản, ghi `app_releases`, chờ web nhận).
5. Mở web thật kiểm (vai Chủ), báo anh.
