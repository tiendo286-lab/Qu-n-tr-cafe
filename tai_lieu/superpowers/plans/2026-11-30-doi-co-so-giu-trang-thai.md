# Đổi cơ sở giữ nguyên trạng thái — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (anh Tiến dặn làm inline, không trợ lý phụ). Steps use checkbox syntax.

**Goal:** Đổi cơ sở chỉ đổi chỗ, giữ nguyên nghỉ / đi làm; ghi được "đổi sang quán kia, nghỉ, nhờ người" cho từng người; không mất x2 của người làm hộ; đổi chữ "làm hộ do quản lý yêu cầu"; bỏ trang Nghỉ & làm thay cũ.

**Architecture:** Một tệp SQL mới (232 tạm; xem sổ tệp trước khi chạy) thêm `app_cv_doi_co_so` và vá ba chỗ giữ x2. Giao diện chỉ sửa khung Sửa, bảng, vài chữ. Không sửa hàm vùng khoá tiền.

**Tech Stack:** PL/pgSQL, ES modules, bài thử SQL cục bộ (pgserver) + Playwright (`chay_pw.py`).

**Spec:** `tai_lieu/superpowers/specs/2026-11-30-doi-co-so-giu-trang-thai-design.md`

## Global Constraints
- Chỉ Chủ / Quản lý tổng. Không đổi cách tính giờ, trừ, phạt, x2, tiền đối soát.
- Kho công khai: không tên nhân viên thật trong mã, bài thử, tài liệu.
- Tệp SQL chạy lại nhiều lần không lỗi; dòng cuối ghi `app_migrations`.
- Không chạy máy chủ thật, không đẩy `main` trước khi anh Tiến duyệt số REPORT.
- Đổi trên máy tính + 390px, không tràn ngang. Phần tử có `hidden` phải ẩn thật.

## Review Focus
1. Người làm hộ cũ là người TRONG LỊCH có x2 → giữ dòng, và dòng đó không được mất khi bấm Duyệt ca này / Duyệt lại / Lưu ở trang đối soát ca (bảng chỉ vẽ người ngoài lịch).
2. Chuyển đi rồi chuyển về → nhãn "Lịch đã đổi về" lấy lần đổi SAU CÙNG.
3. Lưu giữa chừng hỏng → không đổi gì, khung ở lại, báo rõ.
4. Người chuyển đang được ghi là người làm hộ của ai đó → chặn, báo tên, không âm thầm bỏ.
5. Bấm đúp Lưu → lần hai bị từ chối, không thêm nhật ký.

---

### Task 1: Máy chủ — tệp 232
**Files:** Create `supabase/232_doi_co_so_giu_trang_thai.sql`, `kiem_tra/doi_co_so_232_cuc_bo.sql`.
**Interfaces (Produces):**
- `app__cv_con_thay(p_id bigint, p_emp bigint, p_x2 boolean) returns boolean`: người này còn phải giữ dòng ở ca: là `ho_tro`, hoặc (`p_x2` và có làm ở ca).
- `app_cv_doi_co_so(p_report_a bigint, p_a bigint, p_report_c bigint, p_nghi jsonb, p_reason text) returns jsonb {state_a, state_c, canh}`; `p_nghi = {reason, helpers:[{helper_id, x2}]}` hoặc null (vẫn nghỉ, chưa có lý do).
- `app_cv_doi_lich_ngay(p_date)` thêm `thay_cu: [helper_id]` (người làm hộ cũ của A); `c_emp` có thể null.
- `cv_doi_lich.c_emp` cho phép null.
Lời báo chính xác: `Người này đang ghi làm ở cả hai cơ sở. Sửa giờ ở một bên trước.` · `Người này đã có trong lịch của phiếu cơ sở kia — sửa ở phiếu đó.` · `Người này phải có trong lịch của ca (có thể vừa được đổi) — tải lại trang.` · `Người này đang ghi làm thay cho <mã – tên> ở <ca>. Sửa dòng nghỉ của người đó trước.`; còn lại dùng đúng lời của `app_cv_doi_lich`.
- [ ] Viết bài thử (các ý): từ phiếu gốc (A nghỉ chưa có tên ở phiếu đến); từ trạng thái sai (A đang là ngoài lịch có làm ở phiếu đến) → giờ công A = 0; hai người A1 ⇄ A2 lưu hai lần, A2 nhờ QL tìm trừ cả ca ở quán mới, B2 x2; chưa có lý do → không dòng, `chua_phan_loai`; A đang đi làm → nghỉ ở quán kia; giữ lý do + đúng `deduct_hours` cũ khi quán đến đã duyệt; hai người làm hộ cũ đều giữ; B ngoài lịch / trong lịch có x2 / trong lịch không x2 (bỏ) / người ngoài; chuyển đi rồi về; `app_cv_doi_lich` và `app_cv_bo_dong_chuyen` giữ x2 người trong lịch; từng lời chặn; bấm đúp; hỏng giữa chừng s0 = s1; quyền; tháng khoá; nhật ký; `thay_cu`; bảng công trước – sau.
- [ ] Chạy bài thử khi chưa có tệp → hỏng "does not exist". Viết tệp. Chạy tệp hai lần, bài thử ĐẠT, bài 227 / 228 / 229 / 231 vẫn ĐẠT. Lưu git.

### Task 2: Giả lập + khung Sửa
**Files:** Modify `kiem_tra/trinh_duyet/cv_gia.js`, `docs/js/pages/duyet_buoi_sua.js`, `docs/js/pages/duyet_buoi_bang.js` (ctx `moSua`), `chuan_bi.sh`, `README.md`; Create `kiem_tra/trinh_duyet/flow_dcs232.js`; sửa `flow_db229.js`, `flow_dl231.js` đúng các ý trái luật mới (Đổi cơ sở của người đang nghỉ chọn sẵn Vẫn nghỉ).
- Đổi cơ sở: sau khi chọn quán luôn có hai nút `data-o="lam"` / `data-o="nghi"`; chọn sẵn theo `isW(z)`; chữ: đang nghỉ → "✓ Có đi làm" / "✗ Vẫn nghỉ"; đang làm → "✓ Vẫn đi làm" / "✗ Nghỉ, nhờ người làm thay". `data-k="voi"` chỉ liệt kê người quán kia đang làm (nhánh lam) và người kiểu C của tệp 231.
- Người `mv.dir === 'vao'` chọn Nghỉ làm → cùng khung lý do + người làm thay + x2 (quán đến = quán đang mở).
- Bỏ khỏi ca người `vao`: hộp hỏi `data-hoi` ba nút `data-hoi-thoi` / `data-hoi-bo` / `data-hoi-nghi`.
- "Lưu và duyệt": `app_cv_approve(p_items: null)`.
- `doiCoSo` (có đi làm): bỏ ĐỦ các dòng nghỉ đã duyệt của người đó.
- [ ] Bài mới hỏng → viết → đạt (chu, qlt, ql; máy tính + 390px). Lưu git.

### Task 3: Bảng không làm mất dòng + nhãn + chữ ý 3
**Files:** Modify `duyet_buoi_bang.js`, `nghi_thay.js`, `duyet_buoi_sua.js`, `duyet_buoi_ls.js`, `cong_toi.js`; SQL: `app__cv_label('thieu_lich')` = `Làm hộ do quản lý yêu cầu`.
- Người trong lịch có dòng `absent_id null` đã lưu → vẽ `.cv-e` như người hỗ trợ (bảng và `mountCover`).
- `dlOf` lấy lần đổi có `id` lớn nhất. Dòng B: `x2 · làm hộ · trước nhận ca từ <A>` + hộp 💡.
- Chữ: "Quản lý không xếp đủ lịch" → "làm hộ do quản lý yêu cầu" ở mọi chỗ hiện; ca đã duyệt, người ngoài lịch có dòng không gắn ai hiện "làm hộ do quản lý yêu cầu · N giờ".
- [ ] Bài `flow_dcs232` thêm ý Review Focus 1, 2 và chữ. Lưu git.

### Task 4: Bỏ trang cũ (lần lưu riêng)
**Files:** `docs/js/app.js`, xoá `docs/js/pages/duyet_x2.js` nếu không còn nơi nhập (không xoá được thì để rỗng phần gọi), `flow_x2p.js` (phần quản lý cơ sở), `flow_ccd*.js`.
- `#/quan-ly/nghi-lam-thay` vai khác Chủ / QLT → `#/ca` kèm thông báo "Trang Nghỉ & làm thay đã bỏ. Xem từng ca ở trang đối soát của ca."
- [ ] Bài thử, lưu git.

### Task 5: Tài liệu + toàn bộ bài thử + REPORT máy chủ thật (dừng hỏi anh)
- `TINH_NANG_DA_CHOT.md` 5q, `BAN_GIAO.md`; chạy `flow_dcs232`, `flow_db229`, `flow_dl231`, `flow_x2p`, `flow_ccd*`, `flow_qt227`, `flow_gdnv`, `flow_ql_tu_ds` (ql, chu), `flow_stc6`, `flow_stc7` (chu, qlt, ql), `flow_dsca`.
- REPORT>> tự hoàn tác trên máy thật: nạp tệp trong giao dịch, ca 06/11 Tối (hai người) và 7 buổi "Buổi cần xem lại"; so từng người giờ / x2 / trừ / phạt / số ca nghỉ. **Dừng, báo anh.**
