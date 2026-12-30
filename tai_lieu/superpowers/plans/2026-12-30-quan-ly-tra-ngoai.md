# Quản lý tổng trả ngoài Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (anh Tiến: "làm đi" — làm liền trong phiên).

**Goal:** Ca trả ngoài có thêm nơi trả "Quản lý tổng trả ngoài" (ảnh chuyển khoản + số tiền từng ca); chặn Chốt bảng công tháng khi còn ca chưa có nơi trả.
**Architecture:** Bảng `tm_qlt` + dòng chia trong `cv_tra_tien` (pay_report_id = -1, mkey 'qlt:<id>'); `app__tm_ct` thêm nhánh; hàm `app_tm_qlt_luu` / `app_tm_qlt_xoa`; `app_tm_thang` trả thêm `qlt`; `app_luong_khoa` chặn. Web: thẻ Trả tiền mặt (`duyet_buoi_tien.js`) + chữ chặn ở Chốt tháng / Bảng công.
**Spec:** `tai_lieu/superpowers/specs/2026-12-30-quan-ly-tra-ngoai-design.md`

## Global Constraints
- Tệp máy chủ `supabase/367_quan_ly_tra_ngoai.sql` (xem lại sổ tệp ngay trước khi chạy thật), chạy lại nhiều lần không lỗi, dòng cuối ghi `app_migrations`.
- Bảng mới không cấp quyền anon / authenticated; kho ảnh `tra-luong` riêng tư, chính sách theo `app__cv_approve_can()`.
- Chữ trên web: "Quản lý trả ngoài", "Quản lý tổng trả ngoài", "Quản lý tổng chuyển khoản <dd/mm>".

## Review Focus
- Lần chuyển chia lệch số tiền → máy chủ từ chối "Phải chia đủ đúng số tiền chuyển".
- Hai máy cùng sửa một lần chuyển → từ chối như Ghép ("vừa được sửa ở máy khác").
- Tháng đã chốt bảng công / ngày đã Chốt ngày → trigger khoá có sẵn chặn; nút ẩn khi tháng khoá.
- Khung Ghép (Xem ca đã trả) không được cho "Sửa / Bỏ ghép cả phiếu" trên dòng Quản lý tổng (khác hàm).
- Số đã trả của mọi người trước – sau tệp 367 (chưa có lần chuyển nào) phải y nguyên (so trên bản sao).

### Task 1: Máy chủ (tệp 367) + bài SQL cục bộ
**Files:** Create `supabase/367_quan_ly_tra_ngoai.sql`, `kiem_tra/quan_ly_tra_ngoai_367_cuc_bo.sql`
- `app_tm_qlt_luu(p_id bigint, p_ngay text, p_amount bigint, p_anh text, p_dong jsonb, p_da_thay jsonb) returns bigint`
- `app_tm_qlt_xoa(p_id bigint, p_da_thay jsonb) returns text` (trả đường dẫn ảnh để web xoá tệp)
- `app__tm_qlt(p_from text, p_to text) returns jsonb` — lần chuyển có dòng thuộc ca trong khoảng: `{id, ngay, amount, anh, by, at, dong:[{report_id, employee_id, amount}]}`
- `app_tm_thang` thêm khoá `qlt`; `app__tm_ct` nhánh -1; `app_luong_khoa` chặn khi `app__tm_nguoi` tháng còn `st in ('chua','doi')`.
- Thử: chạy tệp trên bản sao 2 lần; bài cục bộ đóng vai Chủ: lưu đúng → ca thành 'da', chia lệch / ca HRM / không diện / ngày sai bị từ chối, xoá → 'chua', `app__fin_tm_con` giảm, `app_luong_khoa` bị chặn; so `app__tm_nguoi` 11 + 12 trước – sau = y nguyên.

### Task 2: Web thẻ Trả tiền mặt + máy chủ giả + bài trình duyệt
**Files:** Modify `docs/js/pages/duyet_buoi_tien.js`, `docs/js/tien_mat_tinh.js` (hàm thuần `tongQlt`), `kiem_tra/trinh_duyet/cv_gia.js`, `kiem_tra/tien_mat_tinh.mjs`; Create `kiem_tra/trinh_duyet/flow_tmq367.js`
- Nút `[data-qlt]` ở mọi dòng Người chưa có phiếu chi (tháng mở); khung `.tmq` (ảnh bắt buộc, ngày, số tiền, dòng chia theo giờ, + thêm ca, Lưu / Xoá); khung "Quản lý tổng trả ngoài" (tổng, theo quán, Xem ảnh, Sửa); dòng Đã trả ghi "Quản lý tổng chuyển khoản dd/mm"; khung Ghép không cho Sửa / Bỏ ghép dòng -1.
- Thử: `flow_tmq367` chu / qlt / ql × máy tính + 390px; `flow_tm233` vẫn đạt.

### Task 3: Chữ chặn ở Chốt tháng / Bảng công + bộ thử vùng khoá lương
**Files:** Modify `docs/js/chot_thang_tinh.js`, `docs/js/pages/chot_thang.js`, `docs/js/bang_cong.js`
- "chưa ghép phiếu chi" → "chưa có nơi trả (chưa ghép phiếu chi, chưa có Quản lý tổng trả)".
- Chạy `~/Milano_tien_ich/ds_thu/vung_khoa_luong.txt` + `flow_ct282`.
