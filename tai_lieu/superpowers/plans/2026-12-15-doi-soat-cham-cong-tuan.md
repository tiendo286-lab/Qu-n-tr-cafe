# Đối soát chấm công hằng tuần với HRM — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi tuần sau khi Quản lý tổng Chốt tuần, tiện ích Chrome tự sửa HRM (phiếu cộng x2, phiếu trừ, xoá phạt sai), ghi sổ từng dòng, tự lấy số liệu HRM về và web hiện Báo cáo tuần.

**Architecture:** Tiện ích Chrome riêng `cong_cu/hrm_chrome` (Manifest V3, cùng khuôn tiện ích Fabi: chạy trong hồ sơ Chrome đã đăng nhập HRM + Milano; thao tác trên trang HRM như người dùng (bấm Xuất Excel rồi bắt file; Thêm từ Excel để nạp phiếu) — gọi thẳng `/api/v2` bị chặn vì mã đăng nhập ẩn (thử 15/12), đưa dữ liệu cho thẻ Milano gọi hàm `app_*`). Web: hàm tính thuần lập danh sách việc + so tuần; máy chủ: bảng chốt tuần, sổ sửa, số liệu HRM theo tuần.

**Tech Stack:** JS thuần (ES modules), Chrome MV3, Supabase SQL (`app_*` SECURITY DEFINER), bài thử `node`/`jsc` + `kiem_tra/trinh_duyet`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-15-doi-soat-cham-cong-tuan-design.md`

## Global Constraints
- Không lưu lương giờ, email, mã đăng nhập / token HRM trên web hay trong kho; tiện ích không cất token, chỉ đọc cookie `token` lúc gọi, trong thẻ HRM.
- Không đổi luật duyệt x2 / trừ / phạt của web (vùng khoá 2). Phần Chốt tuần chỉ thêm khoá sửa sau chốt; báo anh Tiến trước khi sửa.
- x2 người làm hộ = phiếu cộng tiền = giờ x2 × lương giờ từ file HRM, chi nhánh ca đó (anh đổi 15/12, bỏ hệ số 200%). Trừ x2 người nghỉ = phiếu trừ = đúng tiền x2 người làm hộ, chi nhánh ca đó. Phạt bỏ ca = để HRM tự phạt; HRM phạt mà web không phạt → xoá phạt.
- Hai tuần đầu: chế độ **Xem trước** — chỉ sửa thật khi anh bấm Đồng ý. Một lượt > 60 dòng thì dừng chờ anh. Lỗi một dòng → dừng cả lượt.
- Báo cáo chỉ trên web. Tệp SQL mới bắt đầu từ số tự do lớn nhất lúc chạy (hiện 309), dòng cuối ghi `app_migrations`. Bảng mới không cấp quyền `anon` / `authenticated`.
- Không đưa dữ liệu thật / tên thật vào kho hay bài thử.

## Review Focus
1. Tuần vắt qua 2 tháng (vd 29/12–04/01): danh sách việc và so phải theo ngày, không theo tháng.
2. Chạy lại cùng tuần lần hai: không tạo hệ số / phiếu trừ trùng (khoá theo `viec_key`).
3. Chủ mở lại tuần đã sửa HRM rồi đổi duyệt: danh sách mới phải sinh dòng **hoàn lại** cho việc cũ không còn đúng.
4. Phiên HRM hết hạn giữa lượt: dừng, ghi lỗi, không ghi sổ "được" cho dòng chưa chắc.
5. Người làm 2 chi nhánh trong tuần: phiếu trừ và hệ số đặt đúng chi nhánh của ca.

---

### Task 0: Thử thật trên HRM (cần anh Tiến cho từng bước, không code)
- [ ] Đọc thử (chỉ GET) trên thẻ HRM đã đăng nhập: `timesheet/list-sum`, `salary/report/store-by-date`, `salary/custom-plus-minus/list`, `salary/coefficient/list` cho 1 tuần; ghi lại tham số và dạng kết quả (bỏ số tiền / tên) vào `cong_cu/hrm_chrome/API.md`.
- [ ] Ghi lại dạng gửi của `salary/coefficient/create`, `salary/custom-minus/create`, xoá tương ứng, xoá phạt, `salary/tool/store-calculate` bằng cách xem trang HRM gửi khi anh / em bấm trên 1 ca thử.
- [x] 15/12: Xuất Excel Bảng chấm công bắt được file đúng dạng. Bỏ thử hệ số (anh đổi sang phiếu cộng).
- [ ] Thử nạp 1 file phiếu cộng nhỏ bằng "Thêm từ Excel" (hỏi anh trước), xoá lại.
- Ra: `API.md` (đủ cho Task 3, 5). Không đạt → dừng, báo anh chọn lại cách ghi x2.

### Task 1: Máy chủ — chốt tuần, sổ sửa, số liệu tuần (tệp `309_hrm_tuan.sql`)
**Files:** Create `supabase/309_hrm_tuan.sql`, `kiem_tra/hrm_tuan_309_cuc_bo.sql`
**Interfaces — Produces:**
- Bảng `hrm_tuan(tu date pk, den date, chot_luc, chot_boi, mo_lai_luc, mo_lai_boi, che_do text 'xem_truoc'|'tu_sua', dong_y_luc)`.
- Bảng `hrm_sua_so(id, tu date, viec_key text, loai text 'phieu_cong'|'phieu_tru'|'xoa_phat'|'hoan_lai', ma_nv, ngay, ca, co_so, noi_dung jsonb, hrm_id text, ket_qua 'cho'|'duoc'|'loi'|'da_hoan', loi text, luc, unique(tu, viec_key, loai))`.
- Bảng `hrm_tuan_file(tu date, loai text, du_lieu jsonb, lay_luc, pk(tu, loai))`.
- Hàm: `app_hrm_tuan_chot(p_tu, p_den)` (quyền như duyệt buổi của Quản lý tổng / Chủ), `app_hrm_tuan_mo(p_tu)` (chỉ Chủ), `app_hrm_tuan_dong_y(p_tu)` (chỉ Chủ), `app_hrm_tuan_ds()`, `app_hrm_so_ghi(p_tu, p_dong jsonb)`, `app_hrm_so(p_tu)`, `app_hrm_tuan_nap(p_tu, p_loai, p_du_lieu jsonb)`, `app_hrm_tuan_file(p_tu)`. Quyền mới: `hrm_tuan_chay` (cho tài khoản chạy tiện ích).
- Khoá sau chốt: các hàm ghi nghỉ / làm hộ / duyệt (`app_cv_save*`, `app_cv_approve*`) báo lỗi "Tuần đã chốt" khi ngày nằm trong tuần chốt chưa mở lại — thêm qua một hàm kiểm `app__hrm_tuan_khoa(p_ngay date) returns boolean` gọi ở đầu, không đổi phần còn lại (vùng khoá 2: báo anh trước).
- [ ] Viết bài SQL cục bộ: chốt → sửa nghỉ tuần đó lỗi; mở lại → sửa được; ghi sổ trùng `viec_key` không tạo dòng thứ hai; người không quyền gọi bị chặn. Chạy → đỏ.
- [ ] Viết tệp 309 (chạy lại nhiều lần được). Chạy bài cục bộ → xanh. Chạy `duyet_buoi_229_cuc_bo.sql`, `flow_db229`, `flow_dl231`, `flow_x2p` → xanh.
- [ ] Commit.

### Task 2: Hàm tính thuần — danh sách việc sửa HRM
**Files:** Create `docs/js/hrm_tuan_viec_tinh.js`, `kiem_tra/hrm_tuan_viec_tinh.mjs`
**Interfaces — Produces:** `lapViec({duyet, hrmPhat, soCu}) -> [{viec_key, loai, ma_nv, ngay, ca, co_so, noi_dung}]`
- `duyet`: các dòng đã duyệt trong tuần (từ hàm đọc của Duyệt theo buổi, theo khoảng ngày); `hrmPhat`: phạt HRM tự tính đọc từ số liệu tuần; `soCu`: sổ sửa của tuần.
- `viec_key` = `${loai}:${ma_nv}:${ngay}:${ca}:${co_so}`.
- [ ] Bài thử (đỏ trước): làm hộ x2 → 1 `phieu_cong` số tiền = giờ x2 × lương giờ, đúng người / ngày / cơ sở; người nghỉ bị trừ x2 → 1 `phieu_tru` số tiền = tiền x2 người làm hộ (tiền lấy từ số liệu HRM, `noi_dung.so_tien`); HRM phạt mà web không phạt → `xoa_phat`; web phạt, HRM có phạt → không việc; việc đã `duoc` trong `soCu` → không lặp; việc `duoc` cũ không còn trong duyệt mới → `hoan_lai`; tuần 29/12–04/01 đủ dòng; người 2 chi nhánh đúng cơ sở.
- [ ] Viết hàm → xanh. Commit.

### Task 3: Tiện ích `cong_cu/hrm_chrome` — lấy số liệu tuần
**Files:** Create `manifest.json` (host: `https://hrm.ipos.vn/*`, Milano), `worker.js`, `hrm_page.js` (chạy trong thẻ HRM: gọi `/api/v2/...` kèm `Authorization: Bearer <cookie token>`), `milano_page.js` (gọi `app_hrm_*`), `core.mjs`, `test.mjs`, `README.md`. Modify `docs/js/fabi_sync.js` → tách phần cầu nối dùng chung hoặc thêm `docs/js/hrm_sync.js` cùng khuôn (danh sách mã tiện ích Mac mini).
**Interfaces — Produces:** lệnh `lay(tu, den)` → nạp 3 loại (`cham_cong`, `luong`, `phieu`) qua `app_hrm_tuan_nap`.
- [ ] `test.mjs` với HRM giả (trả JSON theo `API.md`): đủ trang; hết phiên → lỗi rõ, không nạp; tuần qua 2 tháng. Đỏ → viết → xanh.
- [ ] Commit.

### Task 4: So tuần + trang Báo cáo tuần
**Files:** Create `docs/js/hrm_tuan_so_tinh.js`, `docs/js/pages/hrm_tuan.js`, `kiem_tra/hrm_tuan_so_tinh.mjs`, `kiem_tra/trinh_duyet/flow_hrm309.js`. Modify `docs/js/app.js` (trang `#/nhan-su/hrm-tuan` trong hub Nhân sự).
**Interfaces:** `soTuan({web, hrm}) -> {khop: n, lech: [{ma_nv, ngay, ca, co_so, web, hrm}]}` — dùng lại hàm so ca của `bang_cong_hrm_ca_tinh.js` theo khoảng ngày.
- Trang 3 thẻ: **Báo cáo tuần** (khớp hết → 1 dòng; lệch → bảng) · **Việc sửa HRM** (danh sách, Xem trước / Đồng ý, trạng thái tiện ích) · **Các ca đã sửa** (sổ, nút Hoàn lại từng dòng). Nút Chốt tuần ở trang Duyệt theo buổi.
- [ ] Bài thử thuần + `flow_hrm309` (chu / qlt / ql, máy tính + 390px không tràn): ql không thấy Đồng ý / Mở lại; chu thấy. Đỏ → viết → xanh. Commit.

### Task 5: Tiện ích — sửa HRM, ghi sổ, hoàn lại
**Files:** Modify `cong_cu/hrm_chrome/worker.js`, `hrm_page.js`, `test.mjs`.
**Interfaces:** lệnh `sua(tu)`: đọc `app_hrm_tuan_ds` + `lapViec`; `che_do='xem_truoc'` và chưa `dong_y_luc` → chỉ ghi sổ `cho`; ngược lại làm từng dòng theo `API.md`, ghi `duoc` + `hrm_id` hoặc `loi` rồi dừng; xong → `store-calculate` từng chi nhánh có việc → `lay(tu, den)`. Lệnh `hoan(id)`: xoá đúng `hrm_id`, ghi `da_hoan`.
- [ ] Bài thử HRM giả: > 60 dòng → dừng chờ; lỗi dòng 3 → dòng 4 không làm; chạy lại không gửi trùng; hết phiên giữa lượt → dòng đang làm `loi`. Đỏ → viết → xanh. Commit.

### Task 6: Chạy thật lần đầu (cần anh Tiến)
- [ ] Chạy tệp 309 (thử tự hoàn tác trước), đưa web lên, anh cài tiện ích một lần.
- [ ] Tuần đầu: Xem trước → anh xem danh sách → Đồng ý → sửa → xem Báo cáo tuần + sổ cùng anh.
- [ ] Ghi `app_releases`, `version.json`, cập nhật `TINH_NANG_DA_CHOT.md`, `BAN_GIAO.md`.
