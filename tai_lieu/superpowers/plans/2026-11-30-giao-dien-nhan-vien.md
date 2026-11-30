# Giao diện nhân viên cùng kiểu quản lý — kế hoạch

> Làm trực tiếp trong phiên (superpowers:executing-plans), anh Tiến bảo "làm thật đi".

**Goal:** Đổi khung màn nhân viên sang kiểu quản lý, thanh dưới 4 nút.
**Architecture:** Chỉ đổi nhánh nhân viên của `layout()` trong `docs/js/app.js`, tiêu đề ở các trang, CSS trong `docs/assets/them.css`. `isManager()` giữ nguyên.
**Tech Stack:** JavaScript thuần, bài thử Playwright `kiem_tra/trinh_duyet`.
**Spec:** `tai_lieu/superpowers/specs/2026-11-30-giao-dien-nhan-vien-design.md`

## Global Constraints
- Không SQL, không đổi quyền / tiền / đối soát. Khung ngoài nhân viên giữ lớp `mobile`, thêm `layout nvl`.
- Điện thoại ≤ 900px; không tràn ngang ở 390px và 320px.

## Review Focus
- Tài khoản phải đổi mật khẩu lần đầu: không menu, không thanh dưới, vẫn Đăng xuất.
- Nhân viên không có quyền Chốt ca: không có Chốt ca / Nhận hàng ở menu và thanh dưới.
- Nhân viên có quyền Kế toán: đổi màn qua lại được.
- Phiếu chốt ca: hàng nút bước không bị che; máy tính cũng vậy.
- Hỗ trợ chi tiết: ô gửi tin không bị thanh dưới che.

### Task 1: Khung + thanh dưới
**Files:** `docs/js/app.js`, `docs/assets/them.css`, `docs/js/pages/ho_tro_chi_tiet.js`; Test `kiem_tra/trinh_duyet/flow_gdnv.js`
**Produces:** `NV_MENU`, `nvBadges()`, `export weekStrip(path)`; lớp `nvl`, `nvl-phieu` (trang phiếu ca).
- [ ] Viết `flow_gdnv`, chạy thấy hỏng · [ ] Làm khung · [ ] Chạy đạt (nv, nvkt; máy tính + điện thoại) · [ ] Lưu
### Task 2: Tiêu đề trang, dải ngày ở Lịch
**Files:** `docs/js/pages/{lich,order_nv,chot_ca,thong_bao,doi_mat_khau,dao_tao_cua_toi,ho_tro,ho_tro_chi_tiet}.js`
- [ ] Mỗi trang nhân viên có đúng 1 `h1` (trong `flow_gdnv`) · [ ] Lưu
### Task 3: Bài thử cũ, hồi quy, sổ sách
**Files:** `flow_kt118`, `flow_hhnv`, `flow_pq`, `flow_hh1`, `flow_dt` (đổi chỗ bấm từ chân trang sang menu), README, `TINH_NANG_DA_CHOT.md`, `BAN_GIAO.md`
- [ ] So kết quả bản cũ / mới cùng bài thử · [ ] `flow_ql_tu_ds` ql + chu · [ ] Duyệt mã một lượt · [ ] Lưu
