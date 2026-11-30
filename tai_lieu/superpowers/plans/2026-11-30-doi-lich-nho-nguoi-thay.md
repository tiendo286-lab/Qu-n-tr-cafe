# Đổi lịch giữa hai cơ sở rồi nghỉ nhờ người thay — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ở tab Duyệt theo buổi, một lần Lưu đổi lịch A ⇄ C giữa hai quán và ghi A nghỉ ở quán của C có người thay B + x2; kèm gợi ý và danh sách buổi tháng cần xem lại.

**Architecture:** Một tệp máy chủ mới (bảng nhật ký + hàm ghi trọn một giao dịch + hàm dò gợi ý + nhãn). Hàm ghi gọi lại các hàm đang chạy (`app_ca_recon_save` / `_direct`, `app_ca_check`, `app_cv_save_one` / `app_cv_approve`) chứ không ghi thẳng bảng nghỉ. Giao diện thêm một nhánh trong khung Sửa và một khối danh sách.

**Tech Stack:** Postgres (Supabase, hàm `app_*` SECURITY DEFINER), JavaScript thuần ES modules, bài thử `kiem_tra/*.sql` trên CSDL cục bộ và `kiem_tra/trinh_duyet` (Playwright + Supabase giả lập).

**Spec:** `tai_lieu/superpowers/specs/2026-11-30-doi-lich-nho-nguoi-thay-design.md`

## Global Constraints

- Trả lời / ghi chú / chữ trên web: tiếng Việt đơn giản. Kho công khai: không tên nhân viên thật, không mã bí mật, không số thật trong mã và bài thử.
- Tệp SQL mới chạy lại nhiều lần không lỗi; dòng cuối `insert into public.app_migrations(file) values ('231_doi_lich_nho_thay.sql') on conflict (file) do nothing;`. Ngay trước khi chạy thật: xem `select max(file) from app_migrations` và các nhánh khác; trùng số thì đổi số (tên tệp, dòng cuối, bài thử).
- Bảng mới: bật RLS, không cấp quyền `anon` / `authenticated`. Hàm mới: `revoke ... from public, anon`; hàm `app_*` cấp `authenticated`.
- Kiểm quyền: `perform public.app__need('doi_soat')` + `app__cv_approve_can()`; không dùng `= NULL` / `IN (.., NULL)`, dùng `coalesce`.
- Không sửa hàm vùng khoá, không đổi cách tính giờ / x2 / trừ / phạt. Nút Đổi cơ sở nhánh "Có đi làm" giữ nguyên đường lưu cũ (`doiCoSo` trong `duyet_buoi_sua.js`).
- Luật lấy từ `TINH_NANG_DA_CHOT.md` và hàm máy chủ, không lấy từ mẫu: bỏ ca VẪN có người nhận ca và x2; Nhờ QL tìm trừ cả ca theo lịch; người chuyển quán không x2.
- Chỉ Chủ / Quản lý tổng. Điện thoại 390px không tràn ngang.
- Không chạy SQL lên Supabase thật, không đẩy `main`, không tăng `docs/version.json` trong kế hoạch này — làm sau khi anh Tiến bảo (Task 6).
- Commit: `Tien Do <tiendo286@gmail.com>`, cuối thông điệp `Co-Authored-By: Claude <noreply@anthropic.com>`. `git add` từng tệp.

## Review Focus

1. Hỏng giữa chừng (vd người thay không có trong phiếu C) → lịch tuần, hai phiếu, dòng nghỉ đều y như trước. (Task 1, ý "hoàn tác")
2. Phiếu A đã duyệt và / hoặc đã Hoàn thành đối soát → sau khi đổi: dòng nghỉ cũ của A mất, dòng người khác giữ nguyên số (x2, giờ trừ, phạt), ca vẫn Hoàn thành. (Task 1)
3. Người có ca FULL TIME (lịch nằm ở dòng ca khác) hoặc không có dòng lịch tuần → báo lỗi rõ, không đổi gì. (Task 1)
4. Gọi hai lần liền (bấm đúp) → lần hai bị từ chối vì A không còn trong phiếu A; không sinh hai dòng nhật ký. (Task 1; giao diện khoá nút khi đang gửi — Task 3)
5. Buổi có hai dây chuyền chung một người B (như 26/11 Tối) → gợi ý không gán B cho hai người nghỉ; đã ghi lại một dây thì dây kia vẫn hiện đúng. (Task 2)

---

### Task 1: Máy chủ — bảng nhật ký và hàm `app_cv_doi_lich`

**Files:**
- Create: `supabase/231_doi_lich_nho_thay.sql`
- Test: `kiem_tra/doi_lich_231_cuc_bo.sql` (theo mẫu `kiem_tra/duyet_buoi_229_cuc_bo.sql`: một khối `DO $test$`, dựng 2 quán + nhân viên thử + tuần + lịch, gom `ok` / `bad`, cuối `raise exception 'REPORT>> ...'` để tự hoàn tác)

**Interfaces:**
- Produces: bảng `cv_doi_lich(id, work_date text, shift text, a_emp bigint, a_from_report bigint, c_emp bigint, c_from_report bigint, by_account bigint, at text, reason text, before jsonb)`; hàm `app_cv_doi_lich(p_report_a bigint, p_a bigint, p_report_c bigint, p_c bigint, p_nghi jsonb, p_reason text) returns jsonb` → `{"state_a": text, "state_c": text}` (giá trị `app__cv_state`). `p_nghi` = `null` (chỉ đổi lịch) hoặc `{"reason": "tu_tim|nho_ql|ma_chay|bo_ca", "helpers": [{"helper_id": bigint, "x2": boolean}]}` (`helpers` có thể rỗng).

- [ ] **Step 1: Viết bài thử (chưa có hàm → hỏng).** Dựng: quán X, Y; ca Sáng 06:45–12:30; tuần chứa ngày thử; lịch tuần (`weekly_schedule_entries` state 'ĐÃ XẾP' + `schedule_published`): A ở Y, C ở X. Phiếu Y: A lich nghỉ, C ho_tro làm, 1 người lich làm. Phiếu X: C lich nghỉ, B ho_tro làm, 1 người lich làm. Các ý phải có:
  - gọi với `tu_tim` + helper B x2=true → phiếu Y: không còn A, C là `lich` làm; phiếu X: không còn C, A `lich` không làm; `shift_covers` phiếu X có đúng một dòng `absent_id = A, reason = 'tu_tim', helper_id = B, x2 = true, deduct_hours = 0`; lịch tuần + `schedule_published`: A ở X, C ở Y; `cv_doi_lich` một dòng có `before`; kết quả `state_a = 'khong_can'`, `state_c = 'cho_duyet'`.
  - `app_bang_cong(tháng)`: A 1 ca nghỉ, giờ trừ 0; C không nghỉ; B có giờ x2 = 5,75.
  - `nho_ql`, không helper → `deduct_hours = 5.75` (giờ ca ở quán X).
  - `bo_ca` + helper B x2 → dòng có `fine > 0` và `x2 = true`.
  - phiếu Y đã duyệt trước (A `tu_tim` ← C) và `recon_status = 'hoan_thanh'`, có thêm một người nghỉ khác đã duyệt x2 → sau khi đổi: dòng người kia y nguyên, `recon_status` vẫn `hoan_thanh`.
  - hoàn tác: helper không có trong phiếu X → lỗi, và lịch / hai phiếu / covers y như trước.
  - bị chặn, thông điệp rõ: không phải Chủ / QLT; hai phiếu khác ngày hoặc khác ca hoặc cùng quán; A đang có làm; C không làm ở phiếu Y; A hoặc C có `cash_paid > 0`; tháng khoá (`app__cv_open` false); `p_reason` rỗng; không có dòng lịch tuần của A (ca FULL TIME); gọi lần hai.
  - chạy tệp 231 hai lần không lỗi.
- [ ] **Step 2: Chạy bài thử trên CSDL cục bộ** (`kiem_tra/may_chu_cuc_bo/`, xem README ở đó) — mong đợi: hỏng vì chưa có hàm.
- [ ] **Step 3: Viết `supabase/231_doi_lich_nho_thay.sql`:** bảng + `app_cv_doi_lich` theo thứ tự: kiểm → chép `before` → đổi `branch_id` hai dòng lịch (cả hai bảng; `updated_at` / `changed_at` giờ hiện tại) → danh sách người mới của hai phiếu → ghi mỗi phiếu qua `app_ca_recon_direct(id, {staff}, p_reason, array['nhan_su'])` nếu `recon_status = 'hoan_thanh'`, ngược lại bỏ dấu `nhan_su` (nếu đang có) bằng `app_ca_check`, `app_ca_recon_save`, rồi tích lại → phiếu A: xoá dòng `shift_covers` có `absent_id = A`, và dòng `absent_id is null and helper_id = C` → phiếu X: nếu `p_nghi` khác null, ghi dòng của A (không helper thì một dòng helper null) qua `app_cv_save_one` khi ca chưa duyệt, qua `app_cv_approve(id, dòng cũ + dòng mới, ghi chú cũ)` khi ca đã duyệt → ghi `cv_doi_lich`. `absent_reason` của A ở phiếu X = nhãn lý do (`app__cv_label`), không lý do thì 'Đổi lịch'.
- [ ] **Step 4: Chạy lại bài thử** — mong đợi: `REPORT>>` liệt kê mọi ý ĐẠT, `bad` rỗng.
- [ ] **Step 5: Commit** hai tệp.

### Task 2: Máy chủ — gợi ý và nhãn

**Files:**
- Modify: `supabase/231_doi_lich_nho_thay.sql` (thêm trước dòng `app_migrations`)
- Test: `kiem_tra/doi_lich_231_cuc_bo.sql` (thêm ý)

**Interfaces:**
- Consumes: bảng `cv_doi_lich` (Task 1).
- Produces: `app_cv_goi_y_doi_lich(p_month text) returns jsonb` → mảng `{date, shift, report_a, branch_a, report_c, branch_c, a: {id, code, name}, c: {id, code, name}, b: [{id, code, name}], da_duyet: boolean}` xếp theo ngày, ca; `da_duyet` = một trong hai phiếu có `ok_at`. `app_cv_nhan(p_date)` trả thêm cho A và C nhãn `{kind: 'sua_lich', vai: 'CHỦ'|'QLT', truoc: text, sau: text, at, reason}`.

- [ ] **Step 1: Thêm ý vào bài thử:** trước khi đổi, gợi ý trả đúng một dòng (A, C, b = [B]); buổi có cặp đổi thẳng hai người không vào gợi ý; A có làm ở phiếu thứ ba cùng buổi không vào; hai người nghỉ cùng trỏ một B → B chỉ gắn với dòng đầu, dòng sau `b` rỗng thì không trả; sau khi gọi `app_cv_doi_lich` dòng đó biến mất; `app_cv_nhan` có nhãn `sua_lich` cho A và C; tài khoản quản lý cơ sở gọi bị từ chối.
- [ ] **Step 2: Chạy** — hỏng ở các ý mới.
- [ ] **Step 3: Viết hàm.** Điều kiện gợi ý: phiếu `hoan_thanh` trong tháng; A = `lich` không làm ở phiếu Y và không làm ở phiếu nào cùng ngày + ca; C = `ho_tro` làm ở Y, `lich` không làm ở X; B = `ho_tro` làm ở X, không là `lich` ở phiếu nào cùng buổi; C không thuộc cặp đổi thẳng (không có D lịch Y làm ngoài lịch ở X). Nhãn: vá `app_cv_nhan` bằng `app__va_ham` như tệp 228 / 229, nhãn `sua_lich` thắng nhãn sửa nhân sự thường của cùng người.
- [ ] **Step 4: Chạy** — mọi ý ĐẠT; chạy thêm `kiem_tra/duyet_buoi_229_cuc_bo.sql` vẫn ĐẠT.
- [ ] **Step 5: Commit.**

### Task 3: Giao diện — nhánh "Nghỉ, nhờ người làm thay" trong khung Sửa

**Files:**
- Modify: `docs/js/pages/duyet_buoi_sua.js` (nhánh `w === '2'` trong `ve()`, `bam()`, `luu()`)
- Modify: `kiem_tra/trinh_duyet/cv_gia.js` (giả lập `app_cv_doi_lich`, cùng kết quả và cùng lời từ chối như Task 1; đổi `DATA.shift_report_staff` / bản đối soát giả, `shift_covers`)
- Test: `kiem_tra/trinh_duyet/flow_dl231.js` (dựng ca như `flow_db229.js`: quán 0 = Y, quán 1 = X)

**Interfaces:**
- Consumes: `rpc('app_cv_doi_lich', { p_report_a, p_a, p_report_c, p_c, p_nghi, p_reason })`.
- Produces: `sua(rid, eid, date, btn, opt)` nhận thêm `opt = { w: '2', toi, voi, o: 'nghi', h }` để mở điền sẵn (Task 4 dùng).

- [ ] **Step 1: Viết `flow_dl231.js` (vai chu):** mở khung Sửa của A → Đổi cơ sở → chọn quán X → chọn "đổi lịch với" C → thấy hai nút `[data-o="lam"]`, `[data-o="nghi"]`; bấm nghỉ → bốn lý do, `tu_tim` đang chọn; ô người thay liệt kê người đang làm ở X, B (ngoài lịch) đứng đầu và được chọn sẵn; có ô x2; chọn Bỏ ca thì ô người thay và x2 VẪN hiện; khung kết quả có ba dòng A / C / B; thiếu Lý do sửa → báo đỏ, không gọi máy chủ; Lưu → cột Y: C không còn nhãn NGOÀI LỊCH, A hiện dòng mờ "Lịch đã đổi về X"; cột X: A nghỉ có lý do + tên B, B có dấu x2, C dòng mờ; ca X trạng thái chờ duyệt. Lượt hai với "Lưu và duyệt" → ca X đã duyệt. Nhánh "Có đi làm" vẫn gọi đường cũ (không gọi `app_cv_doi_lich`). Nút khoá trong lúc gửi. `tran('khung')` ở 390px. Vai `qlt` làm được; vai `ql` không vào được tab.
- [ ] **Step 2: Chạy** `index.html?auto=1&cd=1&role=chu&script=flow_dl231` — hỏng.
- [ ] **Step 3: Sửa `duyet_buoi_sua.js`:** trạng thái mới `D.o` ('' | 'lam' | 'nghi'), dùng lại `D.r`, `D.hs`; khi `D.voi` đã chọn mới hiện hai nút; `nghi` bắt buộc có `D.voi`; Lý do sửa điền sẵn "Quản lý sửa lịch" khi vào nhánh nghỉ; `luu()` nhánh nghỉ gọi một lần `app_cv_doi_lich`, "Lưu và duyệt" gọi tiếp `app_cv_approve` cho phiếu X khi `state_c = 'cho_duyet'` (chưa đủ thì báo "CHƯA duyệt: ca còn người chưa chọn lý do"). Người thay "người ngoài quán" và "thêm người vào ca" không có ở nhánh này (chỉ người đang làm ở X). Dòng mờ: vẽ ở `duyet_buoi_bang.js` từ nhãn `sua_lich` (Task 4 nối dữ liệu thật; ở đây giả lập trả sẵn).
- [ ] **Step 4: Chạy** vai chu, qlt, ql × `index.html` + `test/phone.html` — mọi dòng ĐẠT.
- [ ] **Step 5: Commit.**

### Task 4: Giao diện — gợi ý, nhãn, danh sách buổi cần xem lại

**Files:**
- Modify: `docs/js/pages/duyet_buoi_bang.js` (hộp 💡 của buổi, nhãn tím "… SỬA LỊCH", dòng mờ), `docs/js/pages/duyet_buoi_tong.js` hoặc `duyet_buoi.js` (khối "Buổi cần xem lại" trong phần Cần duyệt, theo tháng đang xem)
- Modify: `kiem_tra/trinh_duyet/cv_gia.js` (`app_cv_goi_y_doi_lich`, nhãn `sua_lich` trong `app_cv_nhan` / `app_cv_buoi` giả)
- Test: `kiem_tra/trinh_duyet/flow_dl231.js` (thêm ý)

**Interfaces:**
- Consumes: `app_cv_goi_y_doi_lich` (Task 2), `sua(..., opt)` (Task 3).

- [ ] **Step 1: Thêm ý:** buổi có dây chuyền hiện hộp 💡 nêu tên A, C, B; "Đúng, mở khung điền sẵn" mở khung của A ở nhánh nghỉ với X, C, B đã chọn (chưa lưu gì); "Không phải" ẩn hộp trong lần mở trang đó; khối "Buổi cần xem lại" có hai nhóm Đã duyệt / Chưa duyệt với số đếm, nút Mở tới đúng `?ngay=` + ca; lưu xong buổi rời danh sách; bấm nhãn tím thấy trước → sau, người sửa, lý do; tháng khoá thì hộp gợi ý chỉ nhắc, không có nút; `tran` ở 390px.
- [ ] **Step 2: Chạy** — hỏng ở ý mới.
- [ ] **Step 3: Làm giao diện** theo mẫu https://claude.ai/artifact/XkPo5dJQWXcQ3nQ6ZwwAqf (bố cục), dùng lớp sẵn có `x2p-gy2`, nhãn tím của tệp 229.
- [ ] **Step 4: Chạy** `flow_dl231` (chu, qlt, ql × 2 khung) + `flow_db229`, `flow_qt227`, `flow_x2p` — ĐẠT.
- [ ] **Step 5: Commit.**

### Task 5: Bộ vùng khoá, tài liệu

**Files:**
- Modify: `tai_lieu/TINH_NANG_DA_CHOT.md` (đúng mục nghỉ / chuyển quán, thêm đoạn 30/11 đổi lịch nhờ người thay), `kiem_tra/trinh_duyet/README.md` (một dòng `flow_dl231`), `tai_lieu/BAN_GIAO.md`

- [ ] **Step 1:** chạy `flow_ql_tu_ds` (ql, chu × 2 khung), `flow_stc6`, `flow_stc7` (chu, qlt, ql; chạy riêng từng lượt, không song song), `flow_dsca` — ĐẠT.
- [ ] **Step 2:** `kiem_tra/chay_tinh.sh` — ĐẠT.
- [ ] **Step 3:** cập nhật ba tệp tài liệu; commit.

### Task 6: Thử trên máy chủ thật rồi hỏi anh Tiến (không tự chạy thật)

- [ ] **Step 1:** fetch `origin/main`, ghép, xem sổ tệp; số 231 bị lấy thì đổi số.
- [ ] **Step 2:** chạy tệp + gọi hàm cho buổi 8/11 Sáng trong khối `DO $$ ... RAISE EXCEPTION 'REPORT>> %' $$` (tự hoàn tác): so `app_bang_cong('2026-11')` trước – sau của ba người và tổng cả tháng (chỉ ba người đổi cách ghi, tổng giờ / x2 / trừ không đổi khi x2 không tích); đếm `app_cv_goi_y_doi_lich('2026-11')`.
- [ ] **Step 3:** báo anh Tiến kết quả bằng lời thường, chờ anh bảo mới chạy thật, tăng `docs/version.json` + `ASSET_VERSION` (= số của `origin/main` + 1), ghi `app_releases` (`on conflict do nothing`), đẩy.
