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

## Đợt 3 (17/12 tối — anh Tiến: "bỏ luôn 2 phần tính lương cũ đi")

Phép tính của trang Đối soát lương HRM cũ, không trang nào dùng nữa (chỉ còn bài thử riêng gọi):
- `docs/js/bang_cong_hrm_nghi_tinh.js` — nghỉ có trừ lương / phạt, x2, khoản nhập tay gộp vào khung từng người (`soNghiHrm`, `gopNghi`, `gopKhoan`).
- `docs/js/bang_cong_hrm_viec_tinh.js` — trạng thái từng dòng, việc cần làm ở bước ③ (`danhDau`, `nhoKhop`, `giaiKhoa`, `hrmTuPhat`, `VIEC`, `NHOM`).
- Phép "So ca với HRM" (`soCaHrm`, `docChamCongHrm` và các hàm nhỏ chỉ hai hàm này dùng) cắt khỏi `docs/js/bang_cong_hrm_ca_tinh.js` —
  bản đầy đủ: `git show c7916da1:docs/js/bang_cong_hrm_ca_tinh.js`. Tệp đó nay chỉ còn phép ghép dòng HRM với ca
  (`phuCa`, `psNgan`, `khungThat`) và các hằng `GIO_LECH`, `PS_NGAN`, `CS_SO`, `CA_SO` mà Bảng lương theo ngày / Đối soát HRM tuần dùng.
- Bài node: `kiem_tra/bang_cong_hrm_nghi_tinh.mjs` (46 ý), `kiem_tra/bang_cong_hrm_viec_tinh.mjs` (28 ý), `kiem_tra/bang_cong_hrm_ca_tinh.mjs` (74 ý —
  phần kiểm `phuCa` / `psNgan` / `khungThat` đã chép sang bài mới cùng tên trong `kiem_tra/`, 21 ý).
