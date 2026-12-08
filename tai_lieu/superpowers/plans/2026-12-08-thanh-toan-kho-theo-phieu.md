# Thanh toán kho theo phiếu + phiếu cũ 1–14/11 — Kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phiếu xuất có ngày xuất trước 15/11/2026 tải lên thành "phiếu cũ" (không qua nhận / đối soát). Chủ tích từng phiếu đã đủ bước. Trả kho bằng đúng tổng các phiếu đã tích, qua Quỹ ngoài → kế toán Đã nhận. Bỏ chốt tháng hàng hoá.

**Architecture:** Một tệp máy chủ mới (`supabase/289_thanh_toan_kho_theo_phieu.sql`; số lấy lại ngay trước khi chạy thật) thêm 2 bảng (dấu tích, nối lần trả ↔ phiếu). Tệp này vá các hàm Quỹ kho đang có (`app_kho_tra`, `app_kho_bu_tru`, `app__kho_quan_no`, `app__kho_bu_toi_da`, `app_hh_month_pay`) và vá `app_nh_create` cho phiếu cũ. Khoá theo phiếu dùng một trigger chung. Web có thẻ mới `pages/hang_thanh_toan.js` thay `chotPage`, nhãn phiếu cũ, ghi chú ở hộp tải phiếu, và nút Quỹ kho dẫn sang thẻ mới.

**Tech Stack:** Postgres (Supabase, hàm `SECURITY DEFINER`), JS thuần ES module, `html\`\`` của `docs/js/ui.js`, giả lập `kiem_tra/trinh_duyet/nh_gia.js` + `p5_gia.js`, Playwright `chay_pw.py`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-08-thanh-toan-kho-theo-phieu-design.md`

## Global Constraints

- Mốc phiếu cũ: ngày xuất (`left(ship_at,10)`) **< `'2026-11-15'`**, chỉ cho phiếu tạo mới (không phải ghép vào phiếu nhận không hoá đơn).
- Chỉ **Chủ** tích / bỏ tích / trả. Bù trừ: **Chủ + Kế toán**. Xem thẻ: Chủ, Kế toán, Quản lý tổng xem mọi cơ sở; quản lý cơ sở chỉ thấy cơ sở có `app__stc_can(branch)`.
- Tích được khi `app__hh_step_left(i) is null` và `doc_no is not null` và phiếu chưa nằm trong lần trả còn hiệu lực (`kho_quy.huy_at is null`).
- Tiền trả = đúng tổng `total` các phiếu gửi lên. Máy chủ kiểm lại tổng (`p.tong`) và báo `'Số vừa thay đổi — tải lại trang.'` khi lệch.
- Không đổi cách tính tiền hàng tháng (`app__fin_kho_tong`). Không tạo phiếu Sổ thu chi.
- Câu chữ: "Phiếu cũ, nhập bù"; "Hàng đã nhận trước khi dùng web, không đối soát"; thẻ "Thanh toán kho"; hộp trả ghi "Lấy từ tiền đã thu về của quán: LHP … · ĐK …".
- Tệp SQL chạy lại nhiều lần không lỗi; dòng cuối `insert into public.app_migrations(file) values ('289_thanh_toan_kho_theo_phieu.sql') on conflict (file) do nothing;`. Bảng mới bật RLS, thu hồi quyền `anon` / `authenticated`.
- Vùng tiền: chạy thử trên bản sao máy chủ (`~/Milano_tien_ich/ban_sao`) và `thu_sql.sh`. Gửi anh số trước – sau, **chờ anh "ok" mới đưa lên**.

## Review Focus

1. **Hai người cùng trả / tích một phiếu.** Lần trả thứ hai phải bị chặn với `'Phiếu … đã nằm trong lần trả kho khác'`, không ghi trùng. Giữ khoá chung `pg_advisory_xact_lock(hashtext('kho_quy'))`. Bài SQL ý 6.
2. **Phiếu đã tích bị sửa sau đó** (kế toán Mở lại đối soát, bỏ ghép, xoá, đổi tiền). Phải bị chặn kèm câu `'Chủ đã tích phiếu này để trả kho — Chủ bỏ tích trước.'`, hoặc `'… đã nằm trong lần trả kho — huỷ lần trả trước.'` khi đã trả. Bài SQL ý 7.
3. **Huỷ lần trả** (Quỹ kho, Chủ). Phiếu quay về "Đã tích", trả lại được. Quỹ ngoài / Quỹ kho về như cũ. Bài SQL ý 8.
4. **Tải lại cùng một file phiếu cũ.** Báo `'Hóa đơn … đã tải lên rồi.'` như cũ. Phiếu cũ không sinh hàng lệch, không vào "hàng đang tới", không thông báo nhân viên. Bài SQL ý 1–2.
5. **Điện thoại 390px:** thẻ phiếu, nút Trả không tràn ngang. Bài `flow_tt289` có `--phone`.

---

### Task 1: Máy chủ — tệp 289

**Files:**
- Create: `supabase/289_thanh_toan_kho_theo_phieu.sql`
- Test: `kiem_tra/thanh_toan_kho_289_thu.sql` (đoạn PL/pgSQL cho `thu_sql.sh`, nối kết quả vào biến `o`, đóng vai bằng `set_config('request.jwt.claims', …)`)

**Interfaces — Produces (web dùng):**
- Cột `delivery_invoices.cu_at text`, `cu_by bigint`.
- Bảng `hh_ticks(invoice_id bigint primary key references delivery_invoices on delete cascade, by_account bigint, at text default vn_now_text())`.
- Bảng `kho_quy_phieu(kho_id bigint references kho_quy(id), invoice_id bigint references delivery_invoices(id), amount bigint not null, primary key (kho_id, invoice_id))`.
- `app__hh_tra(p_inv bigint) returns jsonb` → `null` hoặc `{kho_id, trang_thai:'cho_nhan'|'xong', ngay, nhan_ngay}` (lần trả còn hiệu lực).
- `app_hh_tick(p_ids bigint[], p_on boolean) returns jsonb {ok, n}`.
- `app_hh_tt(p_month text, p_branch bigint) returns jsonb`:
  `{can_tick, can_bu, lhp_id, rows:[{id, branch_id, code, work_date, doc_no, total, cu, ly_do, tick, tra:{…}|null}], tong:[{branch_id, code, tien, da, cho, con}]}`.
  `p_month` null = mọi phiếu chưa trả (cũ nhất trước); có tháng = mọi phiếu theo `work_date` của tháng đó.
- `app_kho_tra(p jsonb)` đổi sang `p = {ids: bigint[], tong: bigint, ngay, hinh_thuc, noi_dung, xac_nhan?}` → `bigint` (id kho_quy).
- `app_kho_bu_tru(p jsonb)` đổi sang `p = {ids, tong, ngay?, noi_dung}`.
- `app_hh_cu_xoa(p_id bigint, p_reason text) returns void` (Kế toán; phiếu cũ chưa tích, chưa trả).

- [ ] **Step 1: Viết bài thử** `kiem_tra/thanh_toan_kho_289_thu.sql`. Các ý, mỗi ý in `ĐẠT` / `HỎNG <lý do>`:
  1. Kế toán gọi `app_nh_create` với `ship_at '2026-11-03 08:00'` → phiếu có `cu_at` not null, `state='da_nhan'`, `recon_at`, `kt_at` not null, mọi dòng `qty_received = qty_checked = qty_invoice`, không có `delivery_followups`, `app__hh_step_left` null.
  2. Cùng file `ship_at '2026-12-09'` → `cu_at` null, `state='dang_chuyen'`.
  3. Chủ `app_hh_tick([cũ], true)` đạt. Chủ tick phiếu `dang_chuyen` → lỗi chứa `'Chưa nhận hàng'`. Kế toán tick → lỗi `'Chỉ Chủ'`.
  4. `app_hh_tt(null, null)` có phiếu cũ với `cu=true, tick=true`, phiếu mới có `ly_do='Chưa nhận hàng'`.
  5. Chủ `app_kho_tra({ids:[cũ], tong:<total>})` → `kho_quy` `cho_nhan` + `kho_quy_phieu` 1 dòng. `tong` sai → `'Số vừa thay đổi'`. Phiếu chưa tích → lỗi `'chưa tích'`.
  6. Gọi `app_kho_tra` lần hai cùng phiếu → lỗi `'đã nằm trong lần trả kho'`.
  7. Phiếu đã trả: `delete from delivery_invoices where id = cũ` → lỗi `'huỷ lần trả trước'`. Bỏ tích → lỗi tương tự. Phiếu đã tích chưa trả, kế toán `app_hh_cu_xoa` → lỗi `'Chủ bỏ tích trước'`.
  8. Kế toán `app_kho_nhan` → `app__hh_tra(cũ)->>'trang_thai' = 'xong'`, `hh_month_payments` có dòng đúng tháng / cơ sở / số tiền. Chủ `app_kho_huy` → `app__hh_tra` null, tick còn.
  9. `app_hh_month_lock('2026-11')` → lỗi `'Đã bỏ chốt tháng hàng hoá'`. Gọi thẳng `app_hh_month_pay` → lỗi `'thẻ Thanh toán kho'`.
  10. Bù trừ: Chủ tích phiếu LHP, `app_kho_bu_tru({ids, tong})` khi `tong > app__kho_no_lhp()` → lỗi `'Bù trừ nhiều nhất'`. Khi đủ thì có `kho_quy` `bu_tru` + `kho_quy_phieu`.

- [ ] **Step 2: Chạy thử để thấy hỏng** — `~/Milano_tien_ich/thu_sql.sh /dev/null kiem_tra/thanh_toan_kho_289_thu.sql`, mong đợi: LỖI (hàm chưa có).

- [ ] **Step 3: Viết tệp 289.** Thứ tự trong tệp:
  - Cột, bảng, RLS / revoke.
  - `app__hh_cu_mark(p_id, p_by)`: đặt `app.gh_trong = '1'`, điền các bước như ý 1, ghi `deliv_note 'Phiếu cũ — hàng nhận trước khi dùng web'`, trả `app.gh_trong` về `''`.
  - Vá `app_nh_create` bằng khối `DO` thay chuỗi, theo kiểu tệp 269: chèn trước `perform public.app__nh_notify(br, 'Hàng kho tổng đang chuyển tới '` đoạn `if left(sa, 10) < '2026-11-15' then perform public.app__hh_cu_mark(nid, a.id); perform public.app_log('nhap_hang_phieu_cu', 'id=' || nid || ' ' || dn); return nid; end if;`. Đã vá rồi thì bỏ qua (dò chữ `app__hh_cu_mark`). Không thấy đoạn neo thì `raise`.
  - `app__hh_tra`; `app_hh_tick`; `app_hh_tt`.
  - Trigger `hh_tt_khoa` BEFORE UPDATE / DELETE trên `delivery_invoices`. Phiếu đang tích hoặc đã trả, khi xoá hoặc khi đổi `doc_no`, `total`, `branch_id`, `work_date`, `kt_at` (not null → null), `recon_at`, `state` thì `raise`. Câu khi đã trả: `'Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.'`. Câu khi đang tích: `'Chủ đã tích phiếu % để trả kho — Chủ bỏ tích trước.'`. Thêm trigger trên `delivery_lines` (UPDATE / DELETE, cùng điều kiện theo phiếu, trừ khi `app.gh_trong = '1'`).
  - `app_kho_tra` mới: các kiểm như cũ (`app__xac_nhan`, `app__kho_need(array['chu'])`, `app__kho_ngay`, Quỹ ngoài tháng chốt, hình thức). Từng id: đã tích, đủ bước, chưa trả. Cộng tổng, so `p.tong`. Ghi `kho_quy` (`tra_kho`, `cho_nhan`), `kho_quy_tra` gộp theo (cơ sở, tháng `left(work_date, 7)`), `kho_quy_phieu`. Báo kế toán như cũ. `noi_dung` trống thì tự ghi `'Trả kho ' || n || ' phiếu: ' || 'LHP …' ...`.
  - Vá `app_hh_month_pay`: bỏ điều kiện tháng đã chốt; đầu hàm `if coalesce(current_setting('app.kho_quy', true), '') <> '1' then raise exception 'Trả kho ở Hàng hoá › thẻ Thanh toán kho.'`. Vá `app_kho_nhan`: `set_config('app.kho_quy', '1', true)` trước vòng gọi `app_hh_month_pay`, trả `''` sau vòng.
  - `app_kho_bu_tru` mới theo ids (chỉ phiếu của `app__kho_lhp()`, tổng ≤ `app__kho_no_lhp()`). Ghi `hh_month_payments` theo tháng như cũ + `kho_quy_tra` + `kho_quy_phieu`.
  - `app__kho_bu_toi_da` = `app__kho_no_lhp()` (web chỉ còn hiện số kho nợ LHP). `app__kho_quan_no`: cột `chot` luôn `true`.
  - `app_hh_month_lock`, `app_hh_month_reopen`, `app_hh_month_pay_fix` → `raise exception 'Đã bỏ chốt tháng hàng hoá — trả kho theo từng phiếu ở thẻ Thanh toán kho.'`.
  - `app_hh_cu_xoa`: Kế toán, phiếu `cu_at` not null, chưa tích / trả, lý do bắt buộc, tháng tài chính chưa chốt. Đặt `app.gh_trong` và `app.gh_kt` rồi xoá, ghi `app_log`.
  - Lịch sử phiếu: `app_hh_tick`, `app_kho_tra`, `app_kho_huy` (qua trigger trên `kho_quy` khi `huy_at` đổi), `app_kho_nhan` ghi `delivery_events` loại `tt_tich` / `tt_bo` / `tt_tra` / `tt_huy` / `tt_xong` (kèm số tiền, mã lần trả).
  - Cấp `execute` cho `authenticated` với các hàm `app_*` mới. Thu hồi `app__*` khỏi `anon, authenticated, public`.
  - Dòng `app_migrations`.

- [ ] **Step 4: Chạy trên bản sao máy chủ** — `~/Milano_tien_ich/ban_sao/lay.sh tt --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh tt supabase/289_thanh_toan_kho_theo_phieu.sql` hai lần (lần hai không lỗi), rồi chạy bài thử bọc tự hoàn tác trên bản sao. Mong đợi: 10/10 ĐẠT.

- [ ] **Step 5: Commit** `supabase/289_…sql`, `kiem_tra/thanh_toan_kho_289_thu.sql`.

### Task 2: Web — thẻ Thanh toán kho

**Files:**
- Create: `docs/js/pages/hang_thanh_toan.js` — `export async function ttPage(params, can, { HH_CSS, head, tabsNav })` trả `{title, html, mount}`.
- Modify: `docs/js/pages/hang_hoa.js:81` (route `tab === 'tt'` → `ttPage`; `tab === 'chot'` cũng → `ttPage`), `:85` tabsNav đổi "Chốt tháng" thành "Thanh toán kho" (`tab: 'tt'`); xoá `chotPage` + `addMonth` nếu không còn dùng.
- Modify: `kiem_tra/trinh_duyet/nh_gia.js`: thêm `app_hh_tt`, `app_hh_tick`, `app_kho_tra` (giả lập gọn theo ids), trạng thái trả trên phiếu; bỏ `app_hh_month_*` (trả lỗi như máy chủ).
- Create test: `kiem_tra/trinh_duyet/flow_tt289.js`.

**Interfaces — Consumes:** `app_hh_tt`, `app_hh_tick`, `app_kho_tra` (Task 1).

- [ ] **Step 1: Viết bài thử `flow_tt289.js`** (theo mẫu `flow_hh243.js`):
  - `role=chu`: vào `#/hang-hoa?tab=tt`. Có `#tt-sum` với `/0 phiếu/`. Tích 2 phiếu → `#tt-sum` chứa đúng tổng (dạng `vnd`) và tên cơ sở. Phiếu chưa xong có `input[disabled]` và lý do. Bấm `#tt-tra` → hộp có `/Lấy từ tiền đã thu về của quán/`, không có ô nhập số tiền (`dlg().querySelector('[name=so]') == null`). Gửi → nhãn `/Chờ kế toán nhận tiền/`.
  - `role=kt`: thấy bảng, ô tích `disabled`, không có `#tt-tra`.
  - `role=ql`: chỉ thấy phiếu cơ sở được gán.
  - `--phone`: `document.documentElement.scrollWidth <= 390`.
- [ ] **Step 2: Chạy** `~/Milano_tien_ich/chay_thu.sh /Users/tiendo/wt_thanh_toan_kho <ds tạm có 3 dòng role=chu|kt|ql&script=flow_tt289>` → HỎNG.
- [ ] **Step 3: Viết `hang_thanh_toan.js`** theo mẫu đã duyệt (khung tổng `#tt-sum` + nút `#tt-tra` nâu caramel trên nền xanh rêu `var(--forest)`, bảng / thẻ phiếu `.tt-r[data-id]` với `input.tt-chk`, bảng tháng theo cơ sở `#tt-tong`). Lọc cơ sở (`cn`), tháng (`thang`, trống = Chưa trả). Tích gọi `app_hh_tick` từng phiếu rồi vẽ lại. Hộp trả dùng `dialog` của `ui.js`, gửi `app_kho_tra({p:{ids, tong, ngay, hinh_thuc, noi_dung}})`. Điện thoại (≤640px): bảng thành thẻ. Dùng biến màu của `style.css` (`--primary`, `--forest`, `--plum-bg`, `--plum-ink`, `.pill ok|warn|mute`).
- [ ] **Step 4: Chạy lại** → ĐẠT cả 3 vai × 2 khung.
- [ ] **Step 5: Commit.**

### Task 3: Web — phiếu cũ (nhãn + hộp tải)

**Files:**
- Modify: `docs/js/pages/hang_hoa.js` (thẻ trong danh sách + trang `?id=`: `d.cu_at` → nhãn `.pill` tím "Phiếu cũ, nhập bù", bỏ thanh bước, dòng "Hàng đã nhận trước khi dùng web, không đối soát").
- Modify: `docs/js/pages/ke_toan_hoa_don.js` (hộp "Tải phiếu xuất": đếm file có ngày xuất `< '2026-11-15'` → khung `alert` tím "N phiếu trước 15/11 sẽ thành Phiếu cũ, nhập bù…"; cột "Sẽ lưu thành").
- Modify: máy chủ trả `cu_at` trong JSON phiếu. Kiểm hàm dựng JSON (`app_gh_inbox`, `app_nh_list`): nếu dùng `to_jsonb(i)` thì có sẵn; nếu chọn cột thì vá trong Task 1.
- Modify: trang `?id=` phiếu cũ: Kế toán có nút "Xoá phiếu cũ…" (hỏi lý do, gọi `app_hh_cu_xoa`) khi chưa tích / chưa trả.
- Modify: `docs/js/hang_lich_su.js` thêm nhãn `tt_tich` "Chủ tích để trả kho", `tt_bo` "Chủ bỏ tích", `tt_tra` "Ghi trả kho", `tt_huy` "Huỷ lần trả kho", `tt_xong` "Kế toán đã nhận tiền trả kho", và loại phiếu cũ.
- Modify: `nh_gia.js` (`app_nh_create` giả lập đánh dấu `cu_at` theo mốc).
- Test: thêm ý vào `flow_tt289.js` (vai `kt`: tải 1 file ngày 03/11 → hộp có `/Phiếu cũ, nhập bù/`; sau lưu, `#/hang-hoa` có thẻ mang nhãn đó và không có nút ĐỐI SOÁT).

- [ ] Step 1: thêm ý thử → Step 2: chạy, HỎNG → Step 3: sửa → Step 4: ĐẠT → Step 5: commit.

### Task 4: Web — Quỹ kho dẫn sang Thanh toán kho

**Files:**
- Modify: `docs/js/pages/quy_kho.js:21` bỏ chữ "tháng hàng chưa chốt"; `:30` nút `#qk-tra` thành `<a class="btn sm" href="#/hang-hoa?tab=tt">Trả kho (chọn phiếu) ›</a>`; `#qk-bu` thành link `#/hang-hoa?tab=tt&cn=<lhp>`; bỏ hai hộp `:63-70`.
- Modify: `docs/js/pages/hang_thanh_toan.js`: nút `#tt-bu` "Bù trừ với tiền kho nợ <LHP>" (Chủ / Kế toán, khi mọi phiếu tích đều của LHP) → `app_kho_bu_tru`.
- Modify: `kiem_tra/trinh_duyet/p5_gia.js`, `flow_ct242.js` (ý trả / bù trừ: kiểm link thay cho hộp — đổi theo luật mới anh chốt 08/12, không tắt ý).
- [ ] Step 1: sửa bài `flow_ct242` theo luật mới → Step 2: HỎNG → Step 3: sửa web → Step 4: ĐẠT (chu / kt / qlt / ql × 2 khung) → Step 5: commit.

### Task 5: Bài thử cũ, tài liệu, số trước – sau, đưa lên

- [ ] **Step 1:** Sửa `flow_hh243.js` (phần Chốt tháng) theo luật mới: thẻ `tab=chot` mở Thanh toán kho. Ghi rõ trong bài là luật đổi ngày 08/12.
- [ ] **Step 2:** Chạy bộ Hàng hoá (`flow_hh*`, `flow_tt289`, `flow_ct242`, `flow_ct242b`) + `~/Milano_tien_ich/ds_thu/vung_khoa_tien.txt` → ĐẠT hết.
- [ ] **Step 3:** Số trước – sau trên bản sao máy chủ: tiền hàng tháng 11 từng quán (`app__fin_kho_tong`) và còn nợ kho (`app__kho_quan_no`), trước và sau tệp 289. Tệp 289 không tự thêm phiếu, nên số phải **không đổi**. Gửi anh, chờ "ok".
- [ ] **Step 4:** Cập nhật `tai_lieu/TINH_NANG_DA_CHOT.md` (mục mới 5r28g, sửa dòng "Chốt tháng" ở 5r28c thành đã bỏ) và `tai_lieu/BAN_GIAO.md`.
- [ ] **Step 5 (sau khi anh ok):** `git fetch`, ghép `origin/main`, xem lại số tệp trên máy chủ (đổi 289 nếu đã có người dùng). `thu_sql.sh` tệp thật. Chạy thật `sql.sh`. Rồi `~/Milano_tien_ich/dua_len.sh /Users/tiendo/wt_thanh_toan_kho <ghi_chu.json>` (ghi `app_releases`). Báo anh: kế toán tải file 1–14/11.
