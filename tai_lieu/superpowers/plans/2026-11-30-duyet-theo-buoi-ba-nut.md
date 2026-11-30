# Kế hoạch: Duyệt theo buổi ba nút

> Làm thẳng trong phiên (executing-plans, không dùng trợ lý phụ). Spec: `../specs/2026-11-30-duyet-theo-buoi-ba-nut-design.md`.

**Goal:** tab Duyệt theo buổi có Cần duyệt · Tổng quan · Lịch sử, nhãn người sửa, khung Sửa đủ, Đổi cơ sở, gợi ý, định biên tổng.
**Architecture:** tệp 229 chỉ đọc + ghi lịch sử bằng trigger; `duyet_buoi_bang.js` giữ đường lưu / duyệt cũ; các phần mới ở tệp riêng.

## Ràng buộc
- Không sửa hàm máy chủ đang chạy; không đổi tiền, quyền, vùng khoá. Không tên nhân viên thật trong kho.
- Người trong LỊCH không có nút Bỏ khỏi ca (như web hiện nay); chỉ người ngoài lịch mới bỏ được.

## Review Focus
1. Trigger lịch sử lỗi → duyệt vẫn phải thành công. 2. Lưu khung Sửa hỏng giữa chừng → nói rõ phần đã lưu. 3. Đổi cơ sở khi quán kia đã Hoàn thành / người đã nhận tiền mặt / quán kia chưa chốt. 4. FULL TIME chỉ ghi một phiếu → định biên đếm cả hai ca, mỗi người một lần. 5. Máy chủ chưa có 229 → tab vẫn chạy như cũ (hàm mới lỗi thì bỏ qua).

## Task 1 — `supabase/229_duyet_buoi_xem.sql` + `kiem_tra/duyet_buoi_229_cuc_bo.sql`
Bảng `cv_duyet_log`; `app__cv_snap(id)`, trigger `cv_log` (shift_cover_reviews), constraint trigger hoãn `cv_log_dong` (shift_covers); `app__cv_dinh_bien(from, to)` → report_id, need, ca_in, ca_out, co; `app_cv_thang(month)`, `app_cv_buoi(date)`, `app_cv_lich_su(month)`.
Thử: duyệt → 1 dòng duyet; duyệt lại đổi lý do → duyet_lai có before / after; bỏ dòng chuyển quán → sua; trigger nổ lỗi vẫn duyệt được; chạy lại tệp hai lần không thêm dòng goc; định biên tuần chốt (2 dạng) và chưa chốt; FULL TIME một phiếu; ql / nv bị từ chối; nhãn THÊM / SỬA / BỎ / sửa về như cũ.
## Task 2 — `docs/js/dinh_bien_tinh.js` (`tinhDB(x)` → {need, have, diff, st: du|thieu|lech|thua, segs}, `dbHtml(x)`), thử trong `flow_db229`.
## Task 3 — `duyet_buoi_bang.js`: nhãn, ô định biên, gợi ý, lọc quán, chế độ xem ngày, bỏ Đổi ca; `duyet_buoi_sua.js` (khung Sửa, Thêm người, Đổi cơ sở).
## Task 4 — `duyet_buoi.js` (ba nút, quán, địa chỉ), `duyet_buoi_tong.js`, `duyet_buoi_ls.js`.
## Task 5 — `cv_gia.js` + `flow_db229.js`; chạy bộ cũ và vùng khoá; ghi TINH_NANG_DA_CHOT, BAN_GIAO.
## Task 6 — REPORT>> trên máy chủ thật, báo anh, chờ anh bảo mới chạy thật / đẩy.
