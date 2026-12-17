# Mã đã bỏ khỏi web — 17/12/2026

Năm tệp dưới đây không còn trang nào nạp (đã dò cả web, bài thử, tiện ích Chrome của quán).
Dời ra khỏi `docs/` để web gọn, người sửa sau khỏi đọc nhầm. Máy làm việc không được phép xoá tệp
nên để ở đây; muốn xoá hẳn thì xoá cả thư mục này — lịch sử git vẫn còn bản cũ.

- `docs/js/cho_vay.js` — khung Công nợ / Cho vay của trang Thu chi cũ.
- `docs/js/pages/cai_dat_nguoi_vay.js` — trang Cài đặt › Người vay cũ.
- `docs/js/pages/doi_soat_hrm.js` — trang Đối soát HRM cũ (đã gộp vào Chốt tháng › Đối soát lương HRM).
- `docs/js/pages/duyet_x2.js` — trang Duyệt x2 cũ (phần Sửa nhân sự tách sang `sua_nhan_su.js` 30/11).
- `docs/js/pages/giao_viec.js` — trang Giao việc cũ (đường `#/quan-ly/giao-viec` nay mở Tất cả công việc).

## Đợt 2 (17/12 chiều — anh Tiến chọn "Bỏ luôn" phần vẽ trang Đối soát lương HRM cũ và "Sửa / cất cho gọn" bài thử cũ)

- `docs/js/bang_cong_hrm_ca.js` — khung "So ca" của trang Đối soát lương HRM cũ (5 bước). Trong `bang_cong_hrm.js` cũng đã bỏ
  phần vẽ trang cũ (`hrmHtml`, `hrmMount`…) — bản đầy đủ xem lịch sử git trước bản 2026.12.17.2; tệp đó nay chỉ còn
  `docTrang` (trang Đối soát lương HRM mới đọc file) và `hrmXls` (trang VIEC_HRM trong file Excel của Bảng công).
- Bài thử của trang đã bỏ (`kiem_tra/trinh_duyet/`):
  - `flow_audit_bg.js`, `flow_audit_ck_box.js`, `flow_audit_ghi_chu.js` — bước Kiểm tra của trang đối soát ca cũ (bỏ 29/11).
  - `flow_ds168.js` — giao diện Đối soát Fabi kiểu cũ (thẻ ② Phần tiền 5 bước của trang đối soát ca cũ).
  - `flow_bch296.js` — trang Đối soát lương HRM cũ (đã thôi chạy từ 11/12).
