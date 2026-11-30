# Ghép phiếu chi trả lương tiền mặt — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (anh Tiến dặn làm inline, không trợ lý phụ). Steps use checkbox syntax.

**Goal:** Ở tab Duyệt theo buổi, nối người ngoài / nhân viên cũ làm ca nào với phiếu chi đã trả ca đó, chia số tiền; Bảng công tách Trả tiền mặt / Trả qua HRM.

**Architecture:** Một tệp SQL mới (233 tạm) thêm hai bảng ghép riêng, hàm đọc / ghi, và thêm trường cho `app_bang_cong`. Phần tính gợi ý / chia tiền là hàm thuần ở `docs/js/tien_mat_tinh.js`. Giao diện ở `docs/js/pages/duyet_buoi_tien.js`. Không đụng thu chi, két, đối soát.

**Tech Stack:** PL/pgSQL, ES modules, bài thử SQL cục bộ, jsc, Playwright.

**Spec:** `tai_lieu/superpowers/specs/2026-11-30-ghep-phieu-chi-luong-design.md`. Làm trên nhánh xếp sau `doi-co-so-giu-trang-thai`, lên web riêng.

## Global Constraints
- Ghép KHÔNG thêm / sửa / xoá khoản thu chi, không đổi két, đối soát, quyền, x2, trừ, phạt đã duyệt. Mọi trường cũ của `app_bang_cong` giữ nguyên từng số.
- Chỉ Chủ / Quản lý tổng. Tháng đã khoá chỉ Chủ (`app__cv_open`).
- Tổng chia ≤ số tiền phiếu; số nguyên dương. Luôn phải bấm Ghép, web không tự ghép.
- Ca tiền mặt chỉ tính từ 01/11/2026 (tháng trước đã chốt lương, không đổi cách đọc).
- Kho công khai: không tên thật, không số tiền thật trong bài thử / tài liệu.

## Review Focus
1. Phiếu chi bị sửa / xoá sau khi ghép → "Phiếu đã đổi, ghép lại", tiền cũ không được tính nữa ở bất kỳ đâu.
2. Một người nhận hai phiếu cho một ca, hoặc một phiếu ghép hai lần từ hai máy → không vượt số tiền phiếu, không mất dòng của người kia mà không báo.
3. Người ngừng làm giữa tháng: ca trước ngày ngừng vẫn tính HRM; đi làm lại thì hết diện.
4. Bỏ người khỏi ca / đổi thành nghỉ sau khi đã ghép → dòng ghép không còn được tính, phiếu hiện lại là chưa có người.
5. Phiếu trùng nội dung và số tiền trong một ca (khoá `#1`, `#2`) → ghép đúng phiếu, không nhầm.

---

### Task 1: Máy chủ — tệp 233
**Files:** Create `supabase/233_ghep_phieu_chi_luong.sql`, `kiem_tra/ghep_phieu_chi_233_cuc_bo.sql`.
**Interfaces (Produces):**
- `employees.stopped_at text` + trigger `emp_stopped`.
- `app__tm_dien(p_from, p_to) → (report_id, branch_id, work_date, shift, employee_id, gio, cash, hrm)`; `app__tm_ct(p_from, p_to) → (id, report_id, employee_id, pay_report_id, mkey, amount, pay_amount, pay_note, by_account, at, con, pay_date, pay_shift, pay_branch_id)`.
- `app_tm_ngay(p_date) → [{report_id, employee_id, gio, st, tien, phieu:[…]}]`, `st` ∈ chua | da | doi | cu | hrm.
- `app_tm_thang(p_month) → {open, nguoi:[…], phieu:[…]}`; `app_tm_khung(p_report, p_emp, p_pay_report, p_mkey) → {open, nguoi, phieu}`. Mỗi `nguoi`: `report_id, date, shift, branch_id, branch, employee_id, code, name, ngoai, gio, st, tien, phieu`; mỗi `phieu`: `pay_report_id, mkey, date, shift, branch_id, branch, kind, amount, note, da_chia, khong_phai, dong:[{report_id, employee_id, amount}]`.
- `app_tm_ghep(p_pay_report, p_mkey, p_dong jsonb, p_da_thay jsonb) → jsonb`: thay trọn các dòng của phiếu; `p_da_thay` = các dòng đang thấy lúc mở khung, khác máy chủ thì dừng ("Phiếu này vừa được ghép ở máy khác. Tải lại trang.").
- `app_tm_bo(p_kind, p_report, p_emp, p_pay_report, p_mkey, p_on) → void`.
- `app_bang_cong`: mỗi dòng thêm `tm_ca, tm_hours, tm_paid, tm_thieu_ca, tm_thieu_hours, tm_x2_hours`.
- [ ] Bài thử hỏng trước → viết tệp → chạy 2 lần → đạt; đột biến; bài cũ 227–232 vẫn đạt. Lưu git.

### Task 2: Hàm tính thuần
**Files:** Create `docs/js/tien_mat_tinh.js`, `kiem_tra/tien_mat_tinh.mjs`.
- `khongDau(s)`, `khopTen(note, name)`; `goiYPhieu(nguoi, phieu) → phiếu | null` (cùng ca + khớp tên → trong 7 ngày + khớp tên; bỏ phiếu đã chia hết, phiếu `khong_phai`); `dongMacDinh(nguoi, phieu, ds) → [{report_id, employee_id}]`; `chia(tong, gio[]) → số[]` (theo giờ, tròn nghìn, phần lẻ cho dòng đầu, tổng đúng bằng `tong`).

### Task 3: Giao diện
**Files:** Create `docs/js/pages/duyet_buoi_tien.js`; Modify `duyet_buoi_bang.js`, `duyet_buoi.js`, `bang_cong.js`, `cv_gia.js`, `chuan_bi.sh`, `README.md`; Create `kiem_tra/trinh_duyet/flow_tm233.js`.
- Nhãn `[data-tm]` ở dòng người; khung `.dbs[data-tmk]`; nút thứ tư "Trả tiền mặt N"; Bảng công + Excel.
- [ ] Bài mới hỏng → viết → đạt (chu, qlt, ql; máy tính + 390px). Lưu git.

### Task 4: Sổ, toàn bộ bài thử, REPORT máy chủ thật → dừng, báo anh
