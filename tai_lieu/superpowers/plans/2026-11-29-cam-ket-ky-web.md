# Cam kết ký tay trên web — Kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Làm trong một phiên (anh Tiến dặn tiết kiệm, không dùng trợ lý phụ).

**Goal:** Nhân viên đọc đủ nội quy rồi ký tay trên web; quản lý có trang Cam kết riêng (`#/cam-ket`) có tiến trình đọc.

**Architecture:** Thêm cột chữ ký vào `employee_commitments` + 2 hàm `app_tl_sign` / `app_tl_signed`; giữ nguyên giá trị trạng thái `da_ky_nop` để các chỗ khác không đổi. Giao diện: tệp nhỏ `ky_tay.js` (ô vẽ + hộp ký / xem), trang mới `cam_ket.js`, trang theo dõi cũ bỏ phần cam kết.

**Tech Stack:** JS thuần (ES modules), Supabase (plpgsql), bài thử `kiem_tra/trinh_duyet` (Playwright + Supabase giả lập).

**Spec:** `tai_lieu/superpowers/specs/2026-11-29-trang-cam-ket-rieng-design.md` (đọc cả mục "Bổ sung khi lên kế hoạch").

## Global Constraints
- Không đụng tiền / đối soát / vùng khoá. Quyền mới duy nhất: nhân viên tự ký cho mình.
- Kiểm quyền bằng `coalesce(app_can(...), false)` (dùng `app__ck_manage()` có sẵn). SQL chạy lại nhiều lần không lỗi, dòng cuối ghi `app_migrations`.
- Chữ ký: `data:image/png;base64,…`, dài ≤ 300000 ký tự. Câu cam kết cố định (hằng `CK_STMT` trong `ky_tay.js`).
- Hạn: `greatest(ngày vào làm, 2026-11-29) + 12`.
- Mọi trang không tràn ngang ở 390px. Tên giả trong bài thử. Chạy SQL trước, đẩy giao diện sau; tăng `docs/version.json`, ghi `app_releases`.

## Review Focus
1. Ký khi chưa đọc đủ / ký hộ / ký đè → máy chủ chặn (bài thử SQL + `flow_ck207` gọi thẳng `rpc`).
2. Ô ký trên điện thoại: vuốt trong ô không cuộn trang; nút Ký khoá khi chưa có nét (`flow_ck207` role nv, phone).
3. Web cũ còn mở gửi `da_ky_chua_nop` → máy chủ vẫn nhận (bài thử SQL).
4. Quản lý đổi người ký web về Chưa ký → chữ ký bị xoá, người đó ký lại được (SQL + `flow_ck207`).
5. Người không có quyền gọi `app_tl_signed` của người khác → chặn (SQL + `flow_ck207` role nv).

---

### Task 1: Máy chủ — `supabase/207_cam_ket_ky_web.sql`
**Files:** Create `supabase/207_cam_ket_ky_web.sql`, `kiem_tra/cam_ket_ky_web_207.sql` (kiểu `anh_cam_ket_189_cuc_bo.sql`, tự hoàn tác bằng `raise exception 'REPORT>> %'`).
**Produces:**
- cột `via text`, `signature text`, `signed_name text`, `signed_at text`, `signed_docs jsonb`; dòng `da_ky_nop` cũ → `via='giay'`.
- `app_tl_sign(p_signature text) returns jsonb` → `{signed_at}`; lỗi: "Tài khoản chưa gắn hồ sơ nhân viên." · "Bạn cần đọc đủ nội quy trước khi ký." · "Bạn đã ký cam kết rồi." · "Chữ ký không hợp lệ."
- `app_tl_signed(p_employee bigint) returns jsonb` → `{code,name,via,signed_at,signature,docs:[{id,title,version}]}`; người khác: "Bạn không có quyền xem bản cam kết này."
- `app_tl_set_commit`: nhận 3 trạng thái; `da_ky_nop` → `via` giữ `web` nếu đang ký web, không thì `giay`; trạng thái khác → xoá `via`, `signature`, `signed_*`.
- `app_tl_my_commit` thêm `via, signed_at, read, total, due`. `app_tl_follow` vá thêm `'commit_via', c.via`. `app__tl_commit_due` mốc `2026-11-29`.
- [ ] Viết bài thử SQL (5 ý Review Focus 1,3,4,5 + ký thành công) → viết tệp 207 → chạy thử tự hoàn tác trên máy chủ (207 ×2 + bài thử trong một khối) → đạt → commit.

### Task 2: Giả lập + `docs/js/ky_tay.js`
**Files:** Modify `kiem_tra/trinh_duyet/tl_gia.js`, `hn_gia.js` (thêm `app_tl_sign`, `app_tl_signed`, mở rộng `app_tl_my_commit`, `app_tl_follow.commit_via`, `app_tl_set_commit` xoá chữ ký). Create `docs/js/ky_tay.js`.
**Produces:** `CK_STMT`, `KY_CSS`, `kySign({ who, docs }) → Promise<dataURL|null>` (hộp có `canvas#ky-cv`, nút `#ky-xoa`, `#ky-luu` khoá khi chưa vẽ), `kyView(signed)` (hộp `dialog.ky-view` có `img.ky-img`).

### Task 3: Trang Nội quy — khung ký
**Files:** Modify `docs/js/pages/tai_lieu.js` (thẻ `#ck-mine`).
- Chưa ký: hai bước `.ck-steps`, chữ "Đã đọc x/y", nút `#ck-ky` (khoá khi chưa đọc đủ). Ký xong gọi `app_tl_sign`, báo "Đã ký cam kết.", vẽ lại.
- Đã ký web: nút `#ck-xem-ky`. Ký giấy: giữ nút xem ảnh như cũ.

### Task 4: Trang Cam kết + dọn trang cũ
**Files:** Create `docs/js/pages/cam_ket.js`. Modify `docs/js/app.js` (menu + `PAGES`), `docs/js/pages/nq_theo_doi.js` (bỏ cam kết; `?loc=chua_ky` → `location.replace('#/cam-ket')`), `docs/js/hom_nay_viec.js` (chữ + đường dẫn), `docs/js/pages/nhan_vien.js` + `docs/js/cam_ket_anh.js` (nhãn `da_ky_nop` = "Đã ký").
- Trang: `#ckq`, thẻ `.ckq-r[data-id]`, lọc `?loc=chua_ky|qua_han|da_ky|tat_ca`, dòng tổng `#ckq-sum`, tìm `#ckq-q`, nút `.ckq-giay`, `.ckq-xemky`, `.ckq-sua` → `.ckq-ve` → hộp hỏi lại trong trang `.ckq-ask` (`.ckq-yes`), thanh `.ckq-prog`, phần ảnh `.ck-ph` như cũ.

### Task 5: Bài thử trình duyệt
**Files:** Create `kiem_tra/trinh_duyet/flow_ck207.js` (role kt, chu, nv; máy tính + phone). Modify `flow_nq141.js`, `flow_ck189.js`, `flow_hn138.js` theo trang mới; README thêm một dòng.
- Chạy: `flow_ck207`, `flow_ck189`, `flow_nq141`, `flow_hn138`, `flow_tl`, `flow_hn142` trên máy tính + `--phone`; tất cả đạt.

### Task 6: Lên web
- Cập nhật `TINH_NANG_DA_CHOT.md` (mục Nội quy & Cam kết), `BAN_GIAO.md`, `docs/version.json` (= origin/main + 1, fetch trước).
- Chạy thật tệp 207 trên máy chủ → kiểm lại → gộp vào `main`, đẩy → ghi `app_releases` → ~7 phút sau mở web thật kiểm.
