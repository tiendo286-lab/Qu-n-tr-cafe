# Rút tiền cuối tháng trong Chốt tháng — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chốt tháng từng quán có bước Rút tiền cuối tháng đưa quỹ về 0, dòng Lệch quỹ cuối tháng phải có người chịu khi chốt, khung phép tính và khung hạng mục có %.

**Architecture:** Sổ quỹ máy chủ (`app__fund_rows`) tách thành phần gốc + dòng "Lệch quỹ cuối tháng" tự tính cho mỗi tháng có phiếu rút cuối tháng; Sổ thu chi (`app_stc_month`) thêm đúng dòng đó. `app_fin_month` trả thêm khối `rut` (theo sổ / thực tế / lệch, các nhóm của khung ②). `app_fin_close` nhận cách xử lý lệch. Web chỉ vẽ lại `chot_thang.js`.

**Tech Stack:** Postgres (Supabase, hàm `app_*` SECURITY DEFINER), JavaScript thuần trong `docs/js`, bài thử Postgres cục bộ (`kiem_tra/may_chu_cuc_bo`, CSDL ở `~/milano-pg/data`) và Playwright (`kiem_tra/trinh_duyet`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-03-rut-tien-cuoi-thang-design.md`

## Global Constraints

- Tệp SQL mới đánh số tiếp theo sổ `app_migrations` (xem lại ngay trước khi chạy thật), chạy lại nhiều lần không lỗi, dòng cuối ghi `app_migrations`.
- Hàm sửa phải lấy bản đang chạy trên máy chủ (`pg_get_functiondef`) làm gốc, không lấy từ tệp cũ trong kho.
- Không chạy SQL thật, không đẩy `main` trước khi anh Tiến xem kết quả chạy thử tự hoàn tác (so tồn quỹ từng quán trước – sau).
- Vùng khoá tiền đối soát và vùng khoá lương: chạy đủ bộ bài thử bắt buộc trong `CLAUDE.md`.
- Không tên nhân viên thật, không số thật trong mã / bài thử.
- Máy tính và điện thoại 390px không tràn ngang.
- Chỉ Chủ bấm Chốt tháng. Khoản thêm ở Chốt tháng là trả ngoài (Quỹ ngoài). Quản lý chịu → trừ lương tháng vừa chốt.

## Review Focus

- Ghi bổ sung một khoản của tháng sau khi đã nhập số rút: "theo sổ" và dòng lệch phải tự đổi, quỹ cuối tháng vẫn 0.
- Hai tháng liên tiếp đều có phiếu cuối tháng: lệch tháng sau không cộng dồn lệch tháng trước.
- Chỉ nhập một loại tiền (tiền mặt có, tài khoản chưa): loại chưa nhập không có dòng lệch, tồn chuyển sang tháng sau như cũ, và chưa chốt được.
- Thực tế nhiều hơn sổ (thừa): thành thu khác, không cho chọn Quản lý chịu.
- Mở lại tháng khi khoản trừ lương đã vào bảng lương đã khoá: chặn, báo rõ.

---

### Task 1 (chặng A): Sổ quỹ có dòng Lệch quỹ cuối tháng

**Files:** Create `supabase/265_rut_cuoi_thang.sql`, `kiem_tra/rut_cuoi_thang_265_cuc_bo.sql`.

**Interfaces — Produces:**
- `app__fund_rows_goc(p_branch bigint, p_from text, p_to text)` — thân hàm `app__fund_rows` hiện tại, cùng cột trả về.
- `app__fund_lech(p_branch bigint) returns table(month text, method text, d text, book bigint, actual bigint, gap bigint)` — mỗi (tháng, loại tiền) có phiếu `cuoi_thang`: `book` = tồn theo sổ hết ngày cuối tháng chưa trừ phiếu cuối tháng; `actual` = tổng phiếu cuối tháng; `gap = book − actual` (dương = thiếu).
- `app__fund_rows` = gốc ∪ dòng `typ = 'lech_thang'`, `amount = −gap`, ngày cuối tháng.
- `app_stc_month`: thêm item `src = 'lech_thang'`, `id = 'lt:<tháng>:<tm|ck>'`, `col = 'lech'`, thiếu → `book = 'chi'`, thừa → `book = 'thu'`.
- `app_fund_withdraw_save`: `kind = 'cuoi_thang'` ⇒ `wdate` phải là ngày cuối tháng, tháng đã hết, mỗi (quán, tháng, loại tiền) một phiếu.

- [ ] Bài thử cục bộ: (a) thiếu, (b) thừa, (c) khớp, (d) ghi bổ sung sau khi rút, (e) hai tháng liên tiếp, (f) chỉ một loại tiền, (g) Sổ thu chi và sổ quỹ cùng tồn; chạy thấy hỏng.
- [ ] Viết tệp 265 phần này; chạy 2 lần; bài thử đạt.
- [ ] Commit.

### Task 2 (chặng A): Chốt tháng đọc và xử lý lệch

**Files:** tiếp `supabase/265_…sql`, bài thử trên.

**Interfaces — Produces:**
- Bảng `fin_month_gaps(branch_id, month, method, book, actual, gap, quan_chiu, reason, by_account, at)`, `fin_month_gap_people(id, branch_id, month, method, employee_id, amount, shortfall_id)`.
- `app_fin_month(...)` thêm khoá `rut`: `{ ready, tm: {book, actual, gap, slip: {id, amount, status, by, at}|null}, ck: {… , bank_real}, groups: [{k, name, tm, ck, total, n}], dups: [...], managers: [{employee_id, name}], can_close }`; tổng `groups` = `book` từng loại tiền.
- `app_fin_close(p_branch, p_month, p_note, p_lech jsonb default null)`; `p_lech = [{method, quan_chiu, reason, people: [{employee_id, amount}]}]`.
- `app_fin_reopen`: gỡ `fin_month_gaps`, huỷ khoản trừ lương đã tạo; lương đã khoá → chặn.

- [ ] Bài thử: chưa nhập đủ hai loại → chặn; chờ Chủ nhận → chặn; lệch chưa xử lý → chặn; tổng người chịu + quán chịu ≠ lệch → chặn; thừa mà chọn người → chặn; ql / qlt bấm chốt → chặn; chốt đúng → tạo khoản trừ lương, phần quán chịu vào chi phí nhóm "Lệch quỹ cuối tháng"; mở lại → gỡ sạch.
- [ ] Viết; chạy 2 lần; đạt; chạy lại `chot_thang_242_cuc_bo.py`.
- [ ] Commit.

### Task 3 (chặng B): Khoá ghi lùi vào tháng đã chốt

**Files:** Create `supabase/266_khoa_thang_da_chot.sql`, `kiem_tra/khoa_thang_266_cuc_bo.sql`.

- `app__fin_guard_ngay()` (trigger, `TG_ARGV[0]` = cột ngày): `fund_transfers.tdate`, `kho_quy.ngay`, `branch_loans.loan_date`, `branch_loan_payments.pay_date`, `delivery_invoices.work_date`; riêng `shift_debts` (nợ quản lý ghi tay / thu nợ ngoài ca) và `shift_shortfalls` (bù khoản âm) chỉ chặn khi đổi số làm đổi quỹ của tháng đã chốt; `fund_openings` chặn khi quán đã có tháng chốt.
- [ ] Bài thử từng bảng: tháng chốt → chặn, tháng chưa chốt → được, thu nợ hôm nay của khoản nợ tháng đã chốt → được.
- [ ] Viết; đạt; commit.

### Task 4 (chặng C): Hạng mục, trả ngoài, kho tổng

**Files:** Create `supabase/267_chot_thang_hang_muc.sql`, bài thử cục bộ.

- `app_fin_month.by_cat`: nhóm "Nguyên liệu (kho tổng)" tách `kho_giao` (phiếu xuất) và `tra_ncc` (khoản quán trả); thêm `kho_ok: {total, by, at}|null`.
- `app_fin_kho_ok(p_branch, p_month, p_ok boolean)`; chưa xác nhận hoặc tổng đổi → `app_fin_close` chặn.
- `app_fin_entry_save`: `p.tra_ngoai = true` ⇒ ghi `ext_entries` tính trọn cho quán (`alloc_mode` một quán), không vào quỹ quán.
- [ ] Bài thử; viết; đạt; commit.

### Task 5 (chặng D): Giao diện

**Files:** Modify `docs/js/pages/chot_thang.js`, `docs/js/so_thu_chi_tinh.js` / `pages/so_thu_chi.js` (hiện dòng lệch), `kiem_tra/trinh_duyet/fin_gia.js`; Create `docs/js/chot_thang_tinh.js`, `kiem_tra/chot_thang_tinh.mjs`, `kiem_tra/trinh_duyet/flow_rct.js`.

- Khung ① ② ③ và hộp chốt như mẫu đã duyệt; nút Chốt tháng chỉ hiện với Chủ.
- [ ] `flow_rct` (chu / qlt / ql, máy tính + 390px) hỏng trước, đạt sau; chạy lại `flow_ct`, `flow_ct242`, `flow_ct242b`, `flow_stc7`, `flow_stc13`.
- [ ] Tăng `docs/version.json`; commit.

### Task 6 (chặng E): Chạy thử trên máy chủ thật, báo anh

- [ ] Chạy 265 → 267 trong khối tự hoàn tác; in tồn quỹ tiền mặt / tài khoản cuối 30/11 và đầu 01/12 của 4 quán trước – sau, lãi tạm tính trước – sau.
- [ ] Báo anh Tiến; anh đồng ý mới chạy thật, đẩy web, ghi `app_releases`, `BAN_GIAO.md`, `TINH_NANG_DA_CHOT.md`.
