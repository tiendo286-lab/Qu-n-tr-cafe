# Gộp "Máy sửa trên HRM" vào Đối soát lương HRM — kế hoạch

> Làm ngay trong phiên (anh Tiến đã chốt hình mẫu "dòng con"). Spec: `tai_lieu/superpowers/specs/2026-12-16-hrm-tuan-gop-luong-design.md`.

**Goal:** việc máy sửa HRM nằm ở bảng Theo ngày của Đối soát lương HRM (dòng con + thanh tuần + dấu ở lịch); Chốt tuần chỉ còn thẻ tuần + đường dẫn.

**Architecture:** `docs/js/bln_may.js` (chuyển từ `pages/duyet_buoi_tuan_may.js`) giữ phần tính một tuần (`tuanMay`), vẽ thanh tuần (`thanhTuan`), vẽ dòng con (`dongCon`), gắn việc vào dòng người (`ganViec`), dấu tích (`TICH`). `pages/bang_luong_ngay.js` nạp tuần (`napMay`) rồi truyền ngữ cảnh máy vào `ngayHtml`. `pages/duyet_buoi_tuan.js` bỏ khung máy.

## Global Constraints
- Không đổi máy chủ / cách tính / tiện ích. Chủ tích, Quản lý tổng chỉ xem.
- Thuộc tính máy: `data-mtich`, `data-mtichhet`, `data-mdongy`, `data-mhoan`, `#hm-tulap`, `#bln-chimay`; dòng con `tr.mayr[data-k][data-mnv]`; thanh tuần `.hm[data-hm="<thứ Hai>"]`.
- Không tràn ngang ở 390px (bảng cuộn trong `.bln-cuon`).

## Review Focus
1. Tuần vắt hai tháng: đếm "việc của cả tuần" đủ 7 ngày, trang tháng chỉ hiện dòng con ngày của tháng đó.
2. Bật lọc: tiêu đề ca / dòng cơ sở vẫn đếm đủ người (bài học B2f2).
3. Đổi ngày sang tuần khác khi tuần cũ đang nạp: không vẽ đè sai tuần.
4. Lỗi nạp tuần (napTuan ném): thanh tuần báo lỗi, không có nút gửi.
5. Nút Hoàn tác cũ (`data-hoan`) vẫn chạy, không lẫn với Hoàn lại của máy.

## Task 1: Bài thử (RED)
- Sửa `kiem_tra/trinh_duyet/flow_hrm_may.js` phần B sang trang `#/quan-ly/chot-thang/luong-ngay?thang=&ngay=`: thanh tuần, dòng con đúng người, tích / Tích hết / gửi (`p_moi`, `p_lai`), Hoàn lại, tự lập, lọc việc máy, lịch (gạch xanh, "N việc máy", "N quên giờ"), tuần chưa chốt, Chốt tuần chỉ còn đường dẫn; phần C đổi chữ `mayLo`.
- Sửa `kiem_tra/hrm_tuan_tinh.mjs` theo chữ mới của `mayLo`.
- Chạy: thấy LỖI đúng chỗ.

## Task 2: Làm (GREEN)
- `git mv docs/js/pages/duyet_buoi_tuan_may.js docs/js/bln_may.js`, viết lại như trên.
- `bang_luong_ngay.js`: lịch, lọc, thanh tuần, dòng con, sự kiện.
- `duyet_buoi_tuan.js`: bỏ khung máy, thêm đường dẫn. `hrm_tuan_tinh.js`: chữ `mayLo` / `chuSo`. Chú thích `hrm_may.js`, `hrm_ct.js`.
- Chạy `flow_hrm_may` (chu / qlt / ql × máy tính + 390px), `flow_bln304`, bộ liên quan, bài node.

## Task 3: Xem số thật (riêng), soát tên thật, đưa lên web, ghi LOG + bàn giao.
