# Bảng lương theo nhân viên — kế hoạch làm (ngắn, tự làm inline)

**Goal:** thêm cách xem "Theo nhân viên" cho trang Bảng lương theo ngày (tổng tháng mỗi người, mở từng ca, hàng lọc).
**Spec:** `tai_lieu/superpowers/specs/2026-12-10-bang-luong-theo-nhan-vien-design.md`
**Ràng buộc:** không sửa máy chủ; không đổi cách tính / luật lệch — chỉ gom các dòng `bangLuongNgay()`; Chênh bỏ phụ cấp ca; ngưỡng chênh = `LUONG_LECH` (10.000đ).

## Task 1 — hàm thuần (`docs/js/bang_luong_ngay_tinh.js`)
- `theoNhanVien(B) → [{ g, e, code, name, nhan[], rows[], w: { ca, gio, luong, coLuong, phat, cong, tru }, h: { co, ca, gio, luong, phat, cong, tru, pc }, chenh: number|null, lech, phieu, chot, tt: 'lech'|'phieu'|'chot'|'khop' }]` — gom mọi dòng của tháng theo mã gọn; cộng như `tongDs` của trang (HRM gồm tiền mặt đã trả); `chenh = (h.luong + h.cong − h.tru − h.phat) − (w.luong + w.cong − w.tru − w.phat)`, null khi không có HRM hoặc lương web không nhân được (lương tháng).
- `locNhanVien(ds, L)` với `L = { q, wPhat, wCong, wTru, hPhat, hCong, hTru, pc: ''|'co'|'khong', chenh: ''|'lech'|'it'|'nhieu', viec: ''|'lech'|'phieu'|'chot'|'khop' }`.
- Thử: `kiem_tra/bang_luong_ngay_tinh.mjs` mục N (gom 2 ngày, chênh bỏ phụ cấp, lương tháng → chenh null, không có HRM → null, từng ô lọc, tìm không dấu).

## Task 2 — giao diện (`docs/js/pages/bang_luong_ngay.js`)
- Nút `#bln-xem-ngay` / `#bln-xem-nv`, nhớ `&xem=nv` trên địa chỉ; bảng `#bln-nv` 16 cột, hàng lọc `select[data-loc]`, ô tìm `#bln-nv-q`, chữ `#bln-nv-bo` (bỏ lọc), dòng người `tr[data-nvg]` bấm mở / gập, dòng ca `tr.nvca` có `a[data-den]` → sang bảng ngày.
- Thử: `flow_bln304` thêm mục 27 (chuyển tab, mở người, lọc, bỏ lọc, tìm, bấm ngày, không tràn 390px).

## Review Focus
- Người chỉ có trên HRM (không có trên web) — vẫn có dòng, cột web trống.
- Người lương tháng — ô lương "tháng", Chênh "—", lọc Chênh không bắt họ.
- Lọc ra 0 người — báo "Không có ai khớp bộ lọc", không vỡ bảng.
- Chưa có file HRM — cột HRM ghi "chưa có file HRM", Chênh "—".
- Gõ tìm có dấu / không dấu đều ra.
