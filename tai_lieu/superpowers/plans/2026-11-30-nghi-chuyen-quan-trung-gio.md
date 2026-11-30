# Nghỉ, chuyển quán, trùng giờ — kế hoạch làm

> Làm lần lượt trong một phiên (superpowers:executing-plans). Anh Tiến 30/11: "làm thành nhánh riêng cả 2 đợt, test xong mới đưa lên".

**Goal:** bảng công đúng giờ, chặn duyệt khi giờ sai, người chuyển quán không phải duyệt, duyệt cả buổi.
**Architecture:** hai tệp SQL (227 giờ công, 228 chuyển quán — số chốt lại ngay trước khi chạy thật), giao diện trong `duyet_x2.js`, `cho_duyet.js`, `bang_cong.js`, `cong_toi.js` và tệp mới `gio_sua.js`.
**Tech Stack:** Postgres (pgserver cục bộ), ES modules thuần, Playwright.
**Spec:** `tai_lieu/superpowers/specs/2026-11-30-nghi-chuyen-quan-trung-gio-design.md`

## Global Constraints
- Nhánh `nghi-chuyen-quan`. Không đẩy `main`, không chạy SQL thật tới khi anh bảo. Đọc máy chủ thật chỉ bằng `read_only`.
- SQL chạy lại nhiều lần; dòng cuối ghi `app_migrations`; hàm `app__*` thu hồi quyền. Vá hàm đang chạy bằng thay chuỗi, không thấy đúng câu thì dừng.
- Ca đã duyệt: x2, giờ trừ, phạt, số ca nghỉ không đổi. Ca Hoàn thành không bị mở lại.
- Không tên nhân viên trong kho mã. Máy tính + 390px.

## Review Focus
- FULL TIME mà một phiếu gõ nhầm giờ (về 22:00) không được núp dưới "FULL TIME" → vẫn đỏ.
- Người chuyển quán ở ca đã duyệt: duyệt lại vì chuyện khác không làm mất dòng cũ.
- Trình duyệt còn mã cũ gửi dòng của người chuyển quán: không hỏng, không ghi nghỉ.
- Hai cơ sở lưu nhân sự gần như cùng lúc / quay ngược (bỏ người ở nơi đến): nơi đi phải hiện lại trong danh sách chờ.
- Duyệt cả buổi có một ca lỗi: không ca nào được lưu.

### Task 1: Máy chủ giờ công (`supabase/227_gio_cong.sql`, thử `kiem_tra/gio_cong_227_cuc_bo.sql`)
Produces: `app__gio_ngay(p_from text, p_to text)` → (report_id, work_date, shift, branch_id, employee_id, source, time_in, time_out, gio_ghi, gio_tinh, ft, ft_phu, loi jsonb, da_duyet) · `app__gio_do(p_id bigint) → text` (null = sạch) · `app_gio_buoi(p_date) → jsonb [{report_id, employee_id, loi, text}]` · `app_gio_sua(p_month) → jsonb {month, open, rows[]}`. `app_bang_cong.rows[]` thêm `red_hours`; `app_cong_mine.shifts[]` thêm `ft`, `ft_phu`, `loi`.
- [ ] Thử hỏng trước: FULL TIME 8 / 8,25 / một phiếu đã cắt / gõ nhầm vẫn đỏ; trùng khác ca, khác cơ sở, 1 phút, nối giờ; về ≤ đến; 23:30–00:30 ca Tối; thiếu giờ; ngoài ca; chặn approve / auto_ok / nhan_su / sửa thẳng; tự chốt bỏ qua dấu Nhân sự; ca Hoàn thành giữ nguyên.
- [ ] Viết tệp, chạy 2 lần, đạt, commit.

### Task 2: Giao diện giờ công (`docs/js/pages/gio_sua.js` mới, `cho_duyet.js`, `duyet_x2.js`, `bang_cong.js`, `cong_toi.js`, giả lập `cv_gia.js`, thử `flow_gio227.js`)
- [ ] Thử hỏng trước; thẻ Giờ cần sửa (2 phần), nhãn đỏ ở bảng theo ca + nút Duyệt tắt, cột Giờ đang đỏ, Công của tôi ghi FULL TIME. commit.

### Task 3: Máy chủ chuyển quán (`supabase/228_chuyen_quan.sql`, thử `kiem_tra/chuyen_quan_228_cuc_bo.sql`)
Produces: `app__cv_chuyen(p_id) → bigint[]` · `app__ca_gio_lich(p_id, p_emp) → numeric` · `app_cv_approve_buoi(p_date, p_shift, p_items jsonb) → jsonb` (p_items = `[{id, items}]`) · `app_cv_bo_dong_chuyen(p_cover)` · `app_cv_get` thêm `moved[]`, `gio_lich{}`, `goi_y[]`, `ba_ca[]`, `lich_doi`, `gio_do`. `app_cv_save_one.p_item` nhận cả mảng dòng cùng người nghỉ.
- [ ] Thử hỏng trước: vòng ba cơ sở; ca toàn chuyển quán tự xong; trừ cả ca (0 / một phần / quá / hai người / FULL TIME cả, nửa); x2 bị bỏ; ca đã duyệt giữ nguyên; quay ngược; duyệt cả buổi nguyên khối; tháng khoá; chỉ báo người đổi. commit.

### Task 4: Giao diện chuyển quán (`duyet_x2.js`, `nghi_thay.js`, `gio_sua.js`, thử `flow_cq228.js`)
- [ ] Dòng chuyển quán, + Thêm người thay, gợi ý đổi ca, cảnh báo 3 ca, lịch đã đổi, Duyệt cả buổi, danh sách "ghi nghỉ nhưng có làm nơi khác". commit.

### Task 5: Kiểm tra chung
- [ ] Bài cũ (x2p, ccd*, cv, ql_tu_ds, stc6, stc7, dsca, dsm*, cm, cm84, hn142) hai khung; so với mốc trước khi sửa.
- [ ] Đối chiếu số thật (đọc): nạp bản sao tạm vào Postgres cục bộ, so bảng công cũ – mới từng người; xoá bản sao sau khi xong.
- [ ] Cập nhật tài liệu, BAN_GIAO, PR, ảnh màn hình cho anh.
