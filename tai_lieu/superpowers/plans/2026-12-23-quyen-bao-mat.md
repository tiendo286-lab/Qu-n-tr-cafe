# Quyền & bảo mật (hạng mục 5) — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Máy chủ tự ẩn tiền của quán mà người xem không có ca hôm đó; mật khẩu mới từ 8 ký tự và đăng xuất hết hiệu lực ngay; khoản cộng / trừ HRM nhập tay không tự nhập cho mình, chặn tháng đã chốt, có nhật ký.

**Architecture:** Ba tệp SQL độc lập (mỗi đợt một tệp, chạy lại nhiều lần không sao), mỗi tệp `create or replace` đúng các hàm nêu dưới. Đợt 1 thêm hai hàm nội bộ làm gốc cho mọi chỗ trả tiền của ca. Web chỉ thêm dòng báo và câu chữ.

**Tech Stack:** Postgres (Supabase), JavaScript thuần trong `docs/`, bài thử: SQL trên bản sao (`~/Milano_tien_ich/ban_sao/sql_bs.sh quyen <tệp>`), trình duyệt giả lập (`~/Milano_tien_ich/chay_thu.sh`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-23-quyen-bao-mat-design.md`

## Global Constraints

- Làm trong worktree `~/Milano_wt/quyen-bao-mat` (nhánh `quyen-bao-mat-2312`), bản sao riêng `milano_quyen`.
- Số tệp 343 / 344 / 345 là **số tạm**: ngay trước khi chạy thật xem `select file from app_migrations order by 1 desc` + `git fetch`, trùng thì đổi số.
- Mỗi tệp SQL: dòng cuối `insert into public.app_migrations(file) values ('NN_….sql') on conflict (file) do nothing;`.
- Hàm sửa bằng `create or replace` cả thân → **ngay trước khi chạy thật**, lấy lại `pg_get_functiondef` của từng hàm sẽ sửa trên máy chủ thật, so với bản gốc đã lưu ở `<scratchpad>/goc/*.sql`; khác (phiên khác vừa sửa) thì ghép thay đổi của mình lên bản mới rồi thử lại.
- Không dùng `x in (a, null)` / `= null` trong kiểm tra quyền; dùng `coalesce`.
- Kho công khai: không tên thật, không số tiền thật, không mã bí mật trong tệp đưa lên git. Bài thử tự dựng dữ liệu, tự hoàn tác.
- Không chạy tệp thật, không đẩy `main` khi anh Tiến chưa xem kết quả trước – sau và bảo đưa lên. Làm xong cả ba đợt trên Mac rồi báo một lần.
- Tránh chạy tệp thật 15:00–16:30 (giờ giao ca).

## Review Focus

1. Nhân viên đi hỗ trợ đột xuất (không lịch, chưa có tên) mở phiếu đang chốt → nhận chốt ca → phải thấy đủ và lưu không mất dòng nào (Task 1, ý D1–D4).
2. Kế toán / quản lý được giao / Chủ: kết quả `app_ca_get`, `app_ca_overview`, `app_ca_debt_week` trước – sau phải giống hệt (Task 1, ý S1–S3).
3. Lời gọi không có `session_id` (việc tự chạy, hàm quản trị, vai `ai_doc`) và lỗi bất ngờ khi tra phiên → vẫn chạy (Task 3, ý P3–P5).
4. Sửa khoản HRM từ người khác sang chính mình, hoặc từ tháng mở sang tháng đã chốt → chặn (Task 5, ý K3, K6).
5. Ca qua nửa đêm / người có lịch ca không thuộc chuỗi ca chính (ca gãy, FULL TIME) ở quán đó ngày đó → vẫn tính "có lịch" (Task 1, ý L3).

---

### Task 1: Đợt 1 máy chủ — tiền quán có ca hôm đó

**Files:**
- Create: `supabase/343_tien_quan_co_ca.sql`
- Test: `kiem_tra/quyen_343_ban_sao.sql`

**Interfaces — Produces:**
- `public.app__nv_ca_ngay(a public.accounts, p_branch bigint, p_date text) returns boolean` — STABLE SECURITY DEFINER, không cấp cho `anon` / `authenticated`. Đúng khi: có `weekly_schedule_entries` `state = 'ĐÃ XẾP'` của `a.employee_id` ở `p_branch` đúng ngày (tra theo `weeks` như `app__tep_quan_minh`; mọi `shift`, không lọc chuỗi ca); hoặc `shift_report_staff.employee_id = a.employee_id` ở một phiếu `branch_id = p_branch and work_date = p_date`; hoặc `a.id` là `created_by` / `completed_by` của phiếu đó, hoặc `claimed_by` / `prev_by` / `done_by` một dòng `shift_report_parts` của phiếu đó.
- `public.app__xem_tien_quan(p_branch bigint, p_date text) returns boolean` — STABLE SECURITY DEFINER, không cấp cho web. Thứ tự: không có tài khoản → sai; `chu` / `ql_tong` → đúng; `app__stc_can(p_branch)` → đúng; vai `ke_toan` → đúng; vai khác `ql` mà `app_can` một trong `ke_toan`, `doi_soat`, `xem_tat_ca`, `bao_cao` → đúng; còn lại → `app__nv_ca_ngay(tài khoản, p_branch, p_date)`.
- `app_ca_overview(p_date)`: thêm ô `xem_tien boolean`; `revenue`, `cups`, `short_total`, `over_total` = null khi `xem_tien` sai. Các ô khác giữ nguyên.
- `app__ca_get_loc(o, a, r)`: như spec mục 5 Đợt 1 điểm 2; thêm ô `an_tien: true` khi ẩn.
- `app_ca_debt_week(p_branch, p_from, p_to)`: thêm điều kiện `public.app__xem_tien_quan(p_branch, r.work_date)`.

- [ ] **Step 1:** Lưu bản gốc 3 hàm sẽ sửa (`app_ca_overview`, `app__ca_get_loc`, `app_ca_debt_week`) từ bản sao vào `<scratchpad>/goc/`.
- [ ] **Step 2: Viết bài thử `kiem_tra/quyen_343_ban_sao.sql`** (mẫu `pg_temp.dat` / `pg_temp.vai_id` / `pg_temp.loi` như `kiem_tra/tra_kho_319_ban_sao.sql`; cả bài trong một khối tự hoàn tác). Dựng: quán X = quán đang hoạt động đầu tiên, ngày D = hôm nay; 4 tài khoản thử vai `nv` có hồ sơ nhân viên thử (A có lịch ở X ngày D; B có tên trong phiếu; C không liên quan nhưng **thuộc X theo `employee_branches`**; E không liên quan, sẽ nhận phần), 1 `ql` không được giao, 1 `ke_toan`; phiếu P1 của X ngày D `dang_chot` có 2 dòng `shift_report_moves` (một dòng ghi chú "lương"), 1 `shift_debts` có SĐT, 2 `shift_report_staff` có `cash_paid`; phiếu P2 của X ngày D−1 `hoan_thanh` có doanh thu + 1 kết quả `thieu`. Các ý:
  - L1 A: `app__nv_ca_ngay` đúng ở (X, D), sai ở (X, D−1), sai ở quán khác. L2 B đúng ở (X, D). L3 lịch ca không thuộc chuỗi chính ở X ngày D → đúng. L4 C sai dù thuộc X theo hồ sơ.
  - O1 C gọi `app_ca_overview(D−1)`: dòng của X có `xem_tien = false`, `revenue`, `cups`, `short_total`, `over_total` đều null, `status` vẫn có. O2 Chủ: `xem_tien = true`, `revenue` có số. O3 `ql` không giao: như C. O4 kế toán: như Chủ.
  - G1 C mở P1 (đang chốt): `an_tien = true`; `moves`, `debts`, `open_debts`, `recon_debts` rỗng; `total_revenue`, `cash_counted`, `opening_cash` null; `staff` còn đủ 2 tên, `cash_paid` / `time_in` / `time_out` trống. G2 B mở P1: không có `an_tien`, đủ 2 dòng `moves`. G3 A (có lịch, chưa có tên) mở P1: đủ. G4 C mở P2 (đã gửi): ẩn như G1. G5 `ql` không giao mở P1: ẩn. G6 kế toán mở P2: **giống hệt** kết quả trước khi chạy tệp (chụp trước trong bài bằng bảng tạm).
  - D1 E mở P1 → `an_tien`. D2 E `app_ca_part_claim(P1, 'tien', true)` + `'nhan_su'` → mở lại: đủ, không `an_tien`. D3 E `app_ca_save(P1, <đúng nội dung vừa đọc>)` không lỗi. D4 sau lưu: số dòng `shift_report_moves`, `shift_debts` (còn SĐT), `shift_report_staff` (còn `cash_paid`) của P1 bằng trước.
  - W1 C gọi `app_ca_debt_week(X, D, D)` → `[]`. W2 B → có dòng của P1. W3 Chủ → có.
- [ ] **Step 3:** Chạy bài trên bản sao chưa có tệp 343 → các ý L*, O1, O3, G1, G4, G5, D1, W1 phải HỎNG (hàm chưa có / chưa ẩn).
- [ ] **Step 4:** Viết `supabase/343_tien_quan_co_ca.sql` theo Interfaces. Thân ba hàm sửa lấy từ bản gốc Step 1, chỉ đổi đúng chỗ nêu.
- [ ] **Step 5:** `sql_bs.sh quyen supabase/343_tien_quan_co_ca.sql` (chạy hai lần — lần hai không lỗi) rồi chạy lại bài thử → mọi ý ĐẠT.
- [ ] **Step 6: So trước – sau bằng số thật** (bản sao `milano_quyen` đã có 343 so với bản mới `lay.sh quyen0 --moi` chưa có): với Chủ, một Quản lý tổng, từng quản lý được giao quán (phiếu quán mình), vai kế toán — `app_ca_get` của 50 phiếu mới nhất, `app_ca_overview` 7 ngày gần nhất, `app_ca_debt_week` từng quán 7 ngày: S1–S3 **0 khác** (trừ ô mới `xem_tien`). Với 5 nhân viên thật có ca hôm qua: phiếu ca mình làm S4 **0 khác**; đếm số (quán, ngày) trong 7 ngày bị ẩn với từng người (để báo anh).
- [ ] **Step 7:** Commit hai tệp.

### Task 2: Đợt 1 web — dòng báo "phần tiền được ẩn"

**Files:**
- Modify: `docs/js/pages/phieu_ca.js`, `docs/js/pages/chot_ca.js`
- Modify: `kiem_tra/trinh_duyet/ca_gia.js` (máy giả)
- Test: `kiem_tra/trinh_duyet/flow_quyen343.js`

**Interfaces — Consumes:** ô `an_tien` của `app_ca_get`, ô `xem_tien` của `app_ca_overview` (Task 1).

- [ ] **Step 1:** Máy giả: cờ `ngoaica=1` trên địa chỉ bài thử → `app_ca_overview` trả `xem_tien: false` + 4 ô tiền null cho mọi quán, `app_ca_get` trả `an_tien: true` + các ô tiền rỗng như Task 1 G1, `app_ca_debt_week` trả `[]`. Không cờ: `xem_tien: true`, không `an_tien`.
- [ ] **Step 2: Viết `flow_quyen343.js`** (`role=nv`): (a) `ngoaica=1`, mở `#/ca`, chọn quán: có đúng một dòng `[data-an-tien]` chữ "Bạn không có ca ở quán này ngày này nên phần tiền được ẩn.", không có thẻ "Khách nợ trong ngày"; (b) mở `#/ca/phieu?id=` phiếu đã gửi: có `[data-an-tien]`, không có khối thu chi / khách nợ trống gây hiểu nhầm; (c) không cờ: không có `[data-an-tien]`, thẻ khách nợ như cũ; (d) không tràn ngang ở 390px.
- [ ] **Step 3:** Chạy → hỏng ở (a), (b).
- [ ] **Step 4:** Sửa hai trang: thêm dòng `<div class="alert info" data-an-tien>…</div>`; `chot_ca.js` bỏ thẻ khách nợ khi mọi dòng của quán đang chọn có `xem_tien === false`.
- [ ] **Step 5:** Chạy `flow_quyen343` (nv, máy tính + 390px) → đạt. Chạy `~/Milano_tien_ich/chay_thu.sh ~/Milano_wt/quyen-bao-mat ~/Milano_tien_ich/ds_thu/vung_khoa_tien.txt` + `flow_cm`, `flow_gio235` → đạt như trước khi sửa (so với lượt chạy trên `origin/main` nếu có bài hỏng sẵn).
- [ ] **Step 6:** Commit.

### Task 3: Đợt 2 máy chủ — phiên đã đăng xuất hết hiệu lực ngay

**Files:**
- Create: `supabase/344_phien_con_song.sql`
- Test: `kiem_tra/phien_344_ban_sao.sql`

**Interfaces — Produces:**
- `public.app__phien_con_song() returns boolean` — STABLE SECURITY DEFINER, `search_path = pg_catalog, public, auth`. Đọc `current_setting('request.jwt.claims', true)::jsonb`; trả **sai chỉ khi** `role = 'authenticated'` **và** `session_id` khớp mẫu uuid **và** không có dòng `auth.sessions.id = session_id`. Mọi trường hợp khác, kể cả lỗi bất ngờ (bắt `when others`), trả đúng.
- `app__pre_request()`: thêm ở đầu `if not public.app__phien_con_song() then raise sqlstate 'PT401' using message = 'Phiên đăng nhập đã hết — hãy đăng nhập lại.'; end if;` — phần còn lại giữ nguyên.

- [ ] **Step 1:** Lưu bản gốc `app__pre_request` vào `<scratchpad>/goc/`.
- [ ] **Step 2: Viết bài thử:** P1 claims có `session_id` của một dòng `auth.sessions` thật → `app__pre_request()` không lỗi. P2 xoá dòng đó → lỗi, `sqlstate = 'PT401'`. P3 claims không có `session_id` → không lỗi. P4 `session_id = 'abc'` (không phải uuid) → không lỗi. P5 `role = 'service_role'` + `session_id` lạ → không lỗi. P6 không có claims (việc tự chạy) → không lỗi. P7 `app_kill_sessions(uid)` rồi gọi bằng claims cũ → lỗi PT401.
- [ ] **Step 3:** Chạy → P2, P7 hỏng. **Step 4:** viết tệp 344. **Step 5:** chạy tệp hai lần + bài thử → đạt.
- [ ] **Step 6:** Chạy thử tự hoàn tác trên máy chủ thật (`~/Milano_tien_ich/thu_sql.sh supabase/344_phien_con_song.sql <kiểm>`): với 20 phiên mới nhất trong `auth.sessions`, đặt claims đúng `sub` + `session_id` → `app__phien_con_song()` đúng cả 20; đo thời gian 1.000 lần gọi (< 50 ms tổng).
- [ ] **Step 7:** Commit.

### Task 4: Đợt 2 web + cài đặt — mật khẩu 8 ký tự, về trang đăng nhập khi phiên hết

**Files:**
- Modify: `docs/js/pages/doi_mat_khau.js` (hai `minlength="8"`, câu "Mật khẩu phải có ít nhất 8 ký tự."), `docs/js/sb.js` (lỗi HTTP 401 có chữ "Phiên đăng nhập đã hết" → xoá phiên trên máy, về `#/dang-nhap`, giữ chỗ đang đứng bằng `after_login` sẵn có)
- Modify: máy giả đăng nhập trong `kiem_tra/trinh_duyet/` (cờ `phienhet=1`: lời gọi thứ hai trả 401 như máy chủ)
- Test: `kiem_tra/trinh_duyet/flow_phien344.js`

- [ ] **Step 1: Bài thử** (`role=nv`): (a) trang Đổi mật khẩu gõ 7 ký tự → hiện "ít nhất 8 ký tự", không gọi máy chủ; 8 ký tự → gọi; (b) `phienhet=1`: đang ở `#/ca`, lời gọi tiếp theo → trang đăng nhập hiện, không vòng lặp tải lại; (c) 390px không tràn.
- [ ] **Step 2:** Chạy → hỏng. **Step 3:** sửa hai tệp web. **Step 4:** chạy lại + `flow` đăng nhập sẵn có → đạt. **Step 5:** Commit.
- [ ] **Step 6 (lúc đưa lên, sau khi anh bảo):** `PATCH https://api.supabase.com/v1/projects/krndtaskjhjpnqauoqiw/config/auth` với `{"password_min_length": 8}`; đọc lại thấy 8.

### Task 5: Đợt 3 — khoản cộng / trừ HRM nhập tay (vùng khoá 2)

**Files:**
- Create: `supabase/345_hrm_khoan_cua_minh.sql`
- Test: `kiem_tra/hrm_khoan_345_ban_sao.sql`

**Interfaces — Produces:** `app_bc_hrm_khoan_save(p_id, p_emp, p_ngay, p_cs, p_cong, p_tien, p_ly_do)` và `app_bc_hrm_khoan_del(p_id)` giữ nguyên chữ ký và kết quả; thêm theo thứ tự, sau kiểm quyền sẵn có:
1. Của mình (người gọi không phải vai `chu`): nhân viên của khoản (mới; và cũ khi sửa / xoá) trùng `employee_id` của người gọi → `'Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá.'`; nhân viên của khoản có tài khoản vai `ql_tong` → `'Khoản của Quản lý tổng — chỉ Chủ nhập, sửa, xoá.'`
2. Tháng: `not app__thang_open(ngày mới)` hoặc (sửa / xoá) `not app__thang_open(ngày cũ)` → `'Tháng MM/YYYY đã chốt bảng công — Chủ Mở lại rồi mới thêm, sửa, xoá khoản.'`
3. Nhật ký qua `app_log`: `hrm_khoan_them` / `hrm_khoan_sua` / `hrm_khoan_xoa`, chi tiết `id=… nv=… cs=… ngay=… cong|tru tien=<cũ>→<mới>` (chỉ mã số, không tên).

- [ ] **Step 1:** Lưu bản gốc hai hàm. Đọc trong `TINH_NANG_DA_CHOT.md` mục 5l (khoản cộng / trừ nhập tay, chốt lương theo ngày) xem có luật khoá theo ngày / tuần nào áp cho khoản không; có thì giữ nguyên, chỉ thêm ba kiểm tra trên.
- [ ] **Step 2: Bài thử:** K1 Quản lý tổng thêm khoản cho nhân viên khác, tháng mở → được, có 1 dòng `audit_log` `hrm_khoan_them`. K2 thêm cho chính mình → chặn, 0 dòng mới. K3 sửa khoản của người khác sang chính mình → chặn. K4 xoá khoản của chính mình (Chủ đã nhập) → chặn. K5 Chủ thêm cho Quản lý tổng → được. K5b Quản lý tổng thứ hai thêm cho Quản lý tổng kia → chặn. K6 sửa ngày khoản sang tháng đã chốt (dựng `luong_chot`, không `luong_mo_khoa`) → chặn; thêm / xoá trong tháng đã chốt → chặn, kể cả Chủ. K7 thêm dòng `luong_mo_khoa` → được lại. K8 sửa, xoá hợp lệ → mỗi lần 1 dòng nhật ký đúng tên. K9 khoản đã lên HRM vẫn báo câu cũ "Khoản đã lên HRM…".
- [ ] **Step 3:** Chạy → K2–K4, K5b, K6, nhật ký hỏng. **Step 4:** viết tệp 345. **Step 5:** chạy hai lần + bài thử → đạt.
- [ ] **Step 6:** Bản sao số thật trước – sau: số dòng và tổng `tien` của `bc_hrm_khoan` theo tháng không đổi; `app_bang_cong` tháng 11 và 12 với vai Chủ **giống hệt**. Chạy thử tự hoàn tác trên máy chủ thật (`thu_sql.sh`) cùng phép so.
- [ ] **Step 7:** Chạy `ds_thu/vung_khoa_luong.txt` → đạt như trước (ghi rõ bài hỏng sẵn). **Step 8:** Commit.

### Task 6: Báo anh, đưa lên, bàn giao

- [ ] **Step 1:** Soát tên thật / số thật trong mọi tệp sẽ đẩy (`git diff origin/main --stat`, so danh sách tên từ bản sao, không dấu).
- [ ] **Step 2:** Báo anh Tiến một lần: mỗi đợt đã thử gì, số trước – sau, ai sẽ thấy khác gì. Hỏi đưa lên.
- [ ] **Step 3 (sau khi anh bảo):** theo Global Constraints — xem sổ tệp + `git fetch`, so bản gốc các hàm trên máy thật, `thu_sql.sh` từng tệp, chạy thật lần lượt 343 → 344 → 345 (sau 344 đăng nhập thử ngay bằng tài khoản thử; hỏng thì chạy lại bản gốc `app__pre_request`), Task 4 Step 6, rồi `~/Milano_tien_ich/dua_len.sh` (ghép `origin/main`, số bản = `version.json` của `origin/main` + 1, chạy lại `flow_quyen343`, `flow_phien344` trên bản đã ghép, ghi `app_releases` `on conflict do nothing`). Khoảng 7 phút sau mở web thật kiểm ba điểm bằng tài khoản thử.
- [ ] **Step 4:** Cập nhật `tai_lieu/TINH_NANG_DA_CHOT.md` (mục quyền — luật "tiền quán có ca hôm đó", "Của mình" thêm khoản HRM; mục 5l khoản nhập tay) và `tai_lieu/BAN_GIAO.md` (mục mới trên cùng; việc còn lại: đợt 4 hàng hoá quán khác, khoá 5 lần sai chưa làm, 4 tài khoản thử còn trên máy thật).
