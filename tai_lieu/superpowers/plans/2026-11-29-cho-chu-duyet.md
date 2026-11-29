# Tab "Chờ Chủ duyệt" + Quản lý tổng duyệt nghỉ x2 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quản lý tổng duyệt nghỉ x2 ngang Chủ (Phần B, lên trước), rồi một tab gom 8 loại việc chờ duyệt (Phần A).

**Architecture:** Phần B chỉ đổi điều kiện quyền ở 5 hàm `app_cv_*` trên máy chủ (vá bằng thay chuỗi trên bản đang chạy) — giao diện đã vẽ theo cờ `is_owner` máy chủ trả về nên chỉ phải sửa chữ. Phần A thêm 2 hàm chỉ đọc + 1 trang mới gọi các hàm duyệt sẵn có; bảng theo ca của `duyet_x2.js` được tách thành khối dùng chung.

**Tech Stack:** JS thuần ES modules (`docs/js`), Supabase Postgres (hàm `app_*` SECURITY DEFINER), bài thử Playwright + Supabase giả lập (`kiem_tra/trinh_duyet`), Postgres cục bộ `pgserver` (`kiem_tra/may_chu_cuc_bo`).

**Spec:** `tai_lieu/superpowers/specs/2026-11-29-cho-chu-duyet-design.md`

## Global Constraints

- Không sửa hàm duyệt nào ngoài phần quyền x2; không đổi cách tính x2 / trừ giờ / tiền.
- Không đụng vùng khoá tiền đối soát (danh sách trong `CLAUDE.md`). Buộc phải đụng → dừng, báo anh Tiến.
- Không bỏ / đổi trang cũ; `app__cv_open` (sửa tháng đã khoá) và `app__cv_can_as` giữ chỉ Chủ.
- Tệp SQL: số thứ tự lấy NGAY trước khi chạy (`select max(substring(file from '^\d+')::int) from app_migrations` + `git ls-tree origin/main supabase/`), chạy lại được, dòng cuối ghi `app_migrations`. Trong kế hoạch ghi `NNN` (Phần B) và `MMM` (Phần A).
- Vá hàm bằng `pg_get_functiondef` + `replace` như tệp 208 / 213: đã vá thì bỏ qua, không thấy câu cũ thì `raise exception`.
- Máy chủ thật: chạy thử `DO $$ … RAISE EXCEPTION 'REPORT>> %'` trước; không chạy 15:00–16:30; chỉ chạy / đẩy `main` khi anh Tiến bảo.
- Mỗi lần lên web: fetch, `docs/version.json` = bản `origin/main` + 1, đổi mọi tem `?v=` + `ASSET_VERSION`, ghi `app_releases`.
- Mọi trang đạt ở máy tính và điện thoại 390px, không tràn ngang.
- Commit: `Tien Do <tiendo286@gmail.com>` + `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`; add từng tệp.
- Chữ trên web: "Chờ duyệt x2" (thay "Chờ Chủ duyệt x2"); mục menu "Chờ Chủ duyệt" (Chủ) / "Chờ duyệt" (Quản lý tổng).

## Review Focus

1. Việc đã được người khác duyệt trong lúc tab đang mở → bấm duyệt: hiện đúng câu máy chủ trả, gỡ dòng, tải lại số đếm; không báo "thành công".
2. Phạt nhiều khoản, một số khoản lỗi giữa chừng → báo "đã phạt X, lỗi Y", giữ lại đúng các khoản lỗi.
3. Bấm nút duyệt 2–3 lần liên tiếp → chỉ gửi một lần.
4. Quản lý cơ sở / nhân viên gọi thẳng hàm đọc hoặc mở thẳng đường dẫn → bị từ chối, không lộ danh sách.
5. Nhóm 286 dòng bấm "Xem tất cả" → không đứng trang (vẽ từng đợt 50 dòng), điện thoại 390px không tràn.

---

## PHẦN B — Quản lý tổng duyệt nghỉ x2

### Task 1: Máy chủ — quyền duyệt x2 cho Quản lý tổng

**Files:**
- Create: `supabase/NNN_x2_qlt_ngang_chu.sql`
- Test: `kiem_tra/x2_qlt_NNN.sql` (khối DO, `REPORT>>` tự hoàn tác, chạy trên CSDL cục bộ có `seed.sql`)

**Interfaces:**
- Produces: `public.app__cv_approve_can() returns boolean` — STABLE SECURITY DEFINER; true khi tài khoản đang đăng nhập có `system_role in ('chu','ql_tong')` và `coalesce(locked,0)=0`. Không cấp quyền gọi cho `anon` / `authenticated`.
- Produces: trường `is_owner` của `app_cv_get` và `app_cv_done` = `app__cv_approve_can()` (giữ tên trường — web đang đọc tên này).

- [ ] **Step 1: Viết bài thử** `kiem_tra/x2_qlt_NNN.sql` — dựng 1 ca `hoan_thanh` có 1 người nghỉ + 1 người làm thay đã phân loại (trạng thái `cho_duyet`), rồi kiểm:
  - (a) đăng nhập `qlt`: `app_cv_approve(id, null, null)` → `app__cv_state(id) = 'da_duyet'`, `shift_cover_reviews.ok_by` = tài khoản qlt;
  - (b) đăng nhập `ql1`: `app_cv_approve` → lỗi chứa `Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.`;
  - (c) `qlt`: `(app_cv_get(id) ->> 'is_owner')::boolean = true`; `ql1`: false; `chu`: true;
  - (d) `qlt`: `app_cv_save` trên ca `da_duyet` không bị chặn bởi điều kiện "chỉ Chủ" (ca về `cho_duyet` hoặc giữ `da_duyet` đúng như khi Chủ làm — so với kết quả chạy cùng lệnh bằng `chu`);
  - (e) `qlt`: `app__cv_open('<ngày tháng đã khoá>')` vẫn false;
  - (f) quản lý phân loại xong → cả `chu` và `qlt` (trừ chính người bấm) nhận thông báo "chờ duyệt".
- [ ] **Step 2: Chạy, thấy hỏng** — `PG_DIR=<pg> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/x2_qlt_NNN.sql` → (a) báo "Chỉ Chủ duyệt nghỉ / làm thay."
- [ ] **Step 3: Viết tệp SQL** — tạo `app__cv_approve_can()`; vá bằng thay chuỗi:
  - `app_cv_approve`: `if a.system_role <> 'chu' then raise exception 'Chỉ Chủ duyệt nghỉ / làm thay.'` → `if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'`
  - `app_cv_get`, `app_cv_done`: `'is_owner', a.system_role = 'chu'` → `'is_owner', public.app__cv_approve_can()` (đọc bản đang chạy của `app_cv_done` trước, chuỗi có thể khác);
  - `app_cv_save`, `app_cv_save_one`: `a.system_role <> 'chu' and public.app__cv_state(p_id) <> 'da_duyet'` → `not public.app__cv_approve_can() and …`; vòng thông báo `where system_role = 'chu' and coalesce(locked, 0) = 0` → `where system_role in ('chu', 'ql_tong') and coalesce(locked, 0) = 0 and id <> a.id`.
  - Trước khi viết: lấy lại định nghĩa 5 hàm từ máy chủ thật (chỉ đọc) và dò `'chu'` trong mọi hàm `app_cv_*` / `app__cv_*` để không sót.
- [ ] **Step 4: Chạy tệp 2 lần trên CSDL cục bộ, chạy lại bài thử** → `REPORT>> ĐẠT` cả (a)–(f).
- [ ] **Step 5: Commit** tệp SQL + bài thử.

### Task 2: Web — chữ và giả lập theo quyền mới

**Files:**
- Modify: `docs/js/nghi_thay.js` (dòng 13, 36, 86, 88), `docs/js/pages/duyet_x2.js` (dòng 34, 206, 222, 280, 398, 411), `docs/js/pages/chot_ca.js` (dòng 147, 175), `docs/js/doi_soat_den.js:35`, `docs/js/doi_soat_moi_tinh.js` (chỉ chú thích), `docs/version.json` + tem `?v=`
- Modify: `kiem_tra/trinh_duyet/cv_gia.js` (`isOwner` = vai `chu` hoặc `qlt`)
- Test: `kiem_tra/trinh_duyet/flow_x2p.js` (thêm lượt `role=qlt`)

- [ ] **Step 1: Thêm ý vào `flow_x2p`** cho `role=qlt`: thẻ thứ hai tên `Chờ duyệt`; ở thẻ đó có nút `Duyệt ca này`; bấm → ca rời thẻ, giả lập ghi `app_cv_approve` đúng 1 lần; thẻ Đã duyệt có nút `Sửa`. Cho `role=ql`: không có nút `Duyệt ca này`.
- [ ] **Step 2: Chạy `flow_x2p` role=qlt → hỏng** (chưa có nút duyệt).
- [ ] **Step 3: Sửa** giả lập và chữ: "Chờ Chủ duyệt" → "Chờ duyệt"; "Chủ đã duyệt" → "Đã duyệt"; "Chủ duyệt thì phiếu mới hoàn thành đối soát." → "Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát."; "Chủ duyệt: <ai> <giờ>" → "Duyệt: <ai> <giờ>"; "Chỉ Chủ sửa / duyệt lại được." → "Chỉ Chủ / Quản lý tổng sửa / duyệt lại được."; "khỏi Chủ duyệt" / "không cần Chủ duyệt" → "không cần duyệt"; `X2 = 'Chờ duyệt x2'`.
- [ ] **Step 4: Chạy đạt** (máy tính + `test/phone.html`): `flow_x2p` chu / qlt / ql, `flow_cv`, `flow_cv50`, `flow_dsm4`, `flow_ql_tu_ds` (ql, chu), `flow_dsca`. Bài nào đang so chữ cũ thì sửa chuỗi mong đợi theo chữ mới (không nới điều kiện khác).
- [ ] **Step 5: Tài liệu + commit** — `TINH_NANG_DA_CHOT.md` mục Nghỉ & làm thay (dòng mới 29/11: Quản lý tổng duyệt ngang Chủ; tháng đã khoá vẫn chỉ Chủ), `BAN_GIAO.md`.
- [ ] **Step 6 (chờ anh Tiến bảo "đưa lên web"):** chạy thử tự hoàn tác rồi chạy thật tệp `NNN`; đẩy `main`; ghi `app_releases`; ~7 phút sau mở web thật kiểm.

---

## PHẦN A — Tab Chờ Chủ duyệt

### Task 3: Máy chủ — hai hàm chỉ đọc

**Files:**
- Create: `supabase/MMM_cho_duyet.sql`
- Test: `kiem_tra/cho_duyet_MMM.sql`

**Interfaces:**
- Produces: `public.app_duyet_cho() returns jsonb` (STABLE SECURITY DEFINER):
  ```
  { "role": "chu" | "ql_tong",
    "counts": { "nghi": int, "phat": int, "fabi": int, "qc": int, "rut": int, "treo": int, "ghep": int, "kn": int },
    "items":  { "phat": [Item], "fabi": [Item], "qc": [Item], "rut": [Item], "treo": [Item], "ghep": [Item], "kn": [Item] } }
  Item = { "id": bigint, "branch": "LHP", "date": "YYYY-MM-DD" | null, "shift": text | null,
           "text": text, "by": text | null, "amount": bigint | null, "link": "#/…" }
  ```
  Vai khác `chu` / `ql_tong` → `raise exception 'Trang này chỉ dành cho Chủ / Quản lý tổng.'`. `ql_tong` chỉ nhận khoá `nghi`, `ghep`, `kn` (các khoá khác không có trong `counts` / `items`). Không có `items.nghi` (bảng theo ca tự tải bằng `app_cv_todo`).
- Produces: `public.app_duyet_cho_count() returns int` — tổng `counts` theo vai; vai khác trả 0 (không báo lỗi, vì menu gọi cho mọi người).
- Nguồn từng loại: `nghi` = số ca `app__cv_state = 'cho_duyet'` (dùng lại đúng nguồn của `app_cv_todo`); `phat` = `pc_penalties.status = 'cho'`; `fabi` = `stc_fix_requests.status = 'cho'`; `qc` = `stc_gap_requests.status = 'cho_duyet'`; `rut` = `fund_withdrawals.status <> 'da_nhan'`; `treo` = `stc_treo.status = 'mo'`, `kind = 'tien'`, quá 3 ngày so với ngày ca; `ghep` = `gap_matches.status = 'cho_duyet'`; `kn` = `shift_covers` có `complaint_absent` hoặc `complaint_helper` mà `resolved_at is null`.
- `link` của từng loại: `fabi` → `#/ca/doi-soat?id=<report>`; `qc`, `ghep` → `#/quan-ly/chenh-lech`; `phat` → trang Quá hạn & phạt (lấy đường dẫn trong `HUBS`); `rut`, `treo` → `#/quan-ly/so-thu-chi?cn=<id>&thang=<YYYY-MM>`; `kn` → `#/quan-ly/nghi-lam-thay?tab=xong`.

- [ ] **Step 1: Bài thử** `kiem_tra/cho_duyet_MMM.sql`: chèn 1 dòng chờ cho mỗi loại `phat`, `fabi`, `qc`, `rut`, `ghep`; `chu` → mỗi `counts` tăng đúng 1 so với trước khi chèn, `items.<loại>` chứa đúng `id`; `qlt` → `counts` chỉ có 3 khoá; `ql1` gọi `app_duyet_cho()` → lỗi "Trang này chỉ dành cho…"; `ql1` gọi `app_duyet_cho_count()` = 0; `chu`: `app_duyet_cho_count()` = tổng `counts`.
- [ ] **Step 2: Chạy → hỏng** ("function app_duyet_cho() does not exist").
- [ ] **Step 3: Viết tệp SQL** (hai hàm, `grant execute … to authenticated`).
- [ ] **Step 4: Chạy tệp 2 lần + bài thử → `REPORT>> ĐẠT`.** Chạy thử tự hoàn tác trên máy chủ thật: `counts` của `chu` khớp số đếm tay 29/11 cùng nguồn; đo thời gian < 1 giây.
- [ ] **Step 5: Commit.**

### Task 4: Tách bảng theo ca thành khối dùng chung

**Files:**
- Modify: `docs/js/pages/duyet_x2.js`
- Test: `kiem_tra/trinh_duyet/flow_x2p.js` (không đổi — phải đạt y như trước)

**Interfaces:**
- Produces: `export async function mountX2Board(host: HTMLElement, opts: { tab: 'cho' | 'duyet', onChange?: (left: number) => void }): Promise<void>` trong `duyet_x2.js` — vẽ bảng theo ca (đúng mã đang chạy) vào `host`, tự nối sự kiện; gọi `onChange(số ca còn chờ ở thẻ)` sau mỗi lần lưu / duyệt. `render()` của trang gọi lại hàm này cho hai thẻ chờ.

- [ ] **Step 1:** Ghi lại kết quả `flow_x2p` (chu, qlt; máy tính + điện thoại) trước khi sửa.
- [ ] **Step 2:** Tách mã, không đổi hành vi.
- [ ] **Step 3:** Chạy lại `flow_x2p`, `flow_cv` → số ý đạt y hệt Step 1.
- [ ] **Step 4:** Commit.

### Task 5: Trang "Chờ Chủ duyệt" + mục menu có chấm số

**Files:**
- Create: `docs/js/cho_duyet_tinh.js` (hàm thuần), `docs/js/pages/cho_duyet.js`
- Modify: `docs/js/app.js` (`HUBS`: mục mới ngay sau "Việc hôm nay"; `PAGES['/quan-ly/cho-duyet'] = 'cho_duyet'`; chấm số đọc `app_duyet_cho_count` cùng chỗ đang đọc `app_ka_mine`)
- Test: `kiem_tra/cho_duyet_tinh.mjs`, `kiem_tra/trinh_duyet/cd_gia.js` (giả lập 2 hàm đọc + ghi lại lời gọi các hàm duyệt), `kiem_tra/trinh_duyet/flow_ccd.js`, thêm dòng `cp` vào `chuan_bi.sh`, một dòng trong README

**Interfaces:**
- Consumes: `app_duyet_cho()`, `app_duyet_cho_count()` (Task 3); `mountX2Board` (Task 4); hàm duyệt sẵn có: `app_pc_penalty_set(p_id, p_status, p_amount, p_reason)`, `app_ds2_fix_decide(p_req, p_ok, p_note)`, `app_stc_gap_approve` và `app_gap_match_approve` (lấy chữ ký từ chỗ gọi hiện có trong `chenh_lech.js` / `so_thu_chi.js`), `app_fund_withdraw_confirm(p_id)`.
- Produces (`cho_duyet_tinh.js`):
  - `GROUPS`: mảng 8 phần tử theo thứ tự `nghi, phat, fabi, qc, rut, treo, ghep, kn`, mỗi phần tử `{ id, name, hint, yes, no, bulk, viewOnly }` — tên và chữ nút đúng như bản thiết kế; `bulk` chỉ `phat`; `viewOnly` chỉ `treo`, `kn`; `rut` có `yes = 'Đã nhận'`, không có `no`.
  - `visibleGroups(data) → [{ ...group, count, items }]` chỉ nhóm có trong `data.counts`;
  - `firstN(items, n = 3, all = false)`;
  - `afterAction(data, groupId, ids) → data mới` (gỡ các `id`, giảm `counts[groupId]`, không âm);
  - `total(data) → int`.

- [ ] **Step 1: Bài thử hàm thuần** `kiem_tra/cho_duyet_tinh.mjs` (chạy bằng `jsc` / `node` như các tệp `*_tinh.mjs` sẵn có): `visibleGroups` với dữ liệu vai `ql_tong` trả đúng 3 nhóm theo thứ tự; `afterAction` gỡ 2 trong 5 id → còn 3, count giảm 2; gỡ id không có → không đổi, count không âm; `total` cộng đúng; `firstN` trả 3, `all = true` trả hết.
- [ ] **Step 2: Chạy → hỏng** (chưa có tệp).
- [ ] **Step 3: Viết `cho_duyet_tinh.js`** → bài thử đạt.
- [ ] **Step 4: Bài thử trình duyệt `flow_ccd`** (giả lập `cd_gia.js`: 40 nghỉ, 286 phạt, 4 fabi, 2 qc, 0 còn lại), các ý:
  1. `role=chu`: menu có mục `Chờ Chủ duyệt` kèm số `332`; trang có 8 ô số đếm; 4 ô bằng 0 mang lớp mờ; dòng cuối liệt kê 4 loại đang trống.
  2. Nhóm phạt hiện 3 dòng + nút `Xem tất cả 286 việc`; bấm → hiện đủ 286 dòng (vẽ từng đợt 50), `document.documentElement.scrollWidth <= innerWidth`.
  3. Bấm `Duyệt số sửa` ở 1 dòng rồi bấm thêm 2 lần ngay → giả lập nhận `app_ds2_fix_decide` đúng 1 lần; dòng mất; ô `fabi` còn 3; số ở menu còn 331.
  4. Bấm `Từ chối` ở dòng Quán chịu → hộp hỏi lý do; để trống thì không gửi; có lý do thì gửi 1 lần.
  5. Giả lập trả lỗi "Yêu cầu này đã được xử lý." cho 1 dòng → trang hiện đúng câu đó, gỡ dòng, gọi lại `app_duyet_cho`.
  6. Phạt nhiều: tích 3 khoản, bấm `Phạt các khoản đã tích`, nhập 20000 → 3 lời gọi `app_pc_penalty_set` với `p_status = 'phat'`, `p_amount = 20000`; giả lập cho khoản thứ 2 lỗi → thông báo "Đã phạt 2, lỗi 1", khoản lỗi còn trong danh sách.
  7. Nhóm `treo` / `kn` (lượt giả lập có 1 dòng mỗi loại): chỉ có nút `Xem`, `href` đúng `link`.
  8. Nhóm Nghỉ & làm thay chứa bảng theo ca (`.x2p-…` của `mountX2Board`), không có ô tích hàng loạt.
  9. `role=qlt`: mục menu tên `Chờ duyệt`; trang chỉ có 3 ô / 3 nhóm.
  10. `role=ql` và `role=nv`: menu không có mục; mở thẳng `#/quan-ly/cho-duyet` → trang báo không có quyền, không gọi được danh sách.
- [ ] **Step 5: Chạy → hỏng** (chưa có trang).
- [ ] **Step 6: Viết `pages/cho_duyet.js` + sửa `app.js`** theo hình mẫu trong bản thiết kế, dùng lớp CSS sẵn có của web (`page-head`, `btn`, `pill`, `alert`), nút đang gửi thì `disabled` + cờ `busy`.
- [ ] **Step 7: Chạy đạt** `flow_ccd` (chu, qlt, ql, nv; máy tính + điện thoại), `cho_duyet_tinh.mjs`, và lại `flow_x2p`, `flow_cv`, `flow_ql_tu_ds`, `flow_dsca`, bài menu sẵn có (`menu_dt`).
- [ ] **Step 8: Tài liệu + commit** — mục mới "Chờ Chủ duyệt" trong `TINH_NANG_DA_CHOT.md`, `BAN_GIAO.md`.
- [ ] **Step 9 (chờ anh Tiến bảo "đưa lên web"):** chạy thật tệp `MMM` trước, rồi đẩy `main`, `app_releases`, kiểm web thật sau ~7 phút bằng tài khoản Chủ: số ở menu = tổng 8 ô.
