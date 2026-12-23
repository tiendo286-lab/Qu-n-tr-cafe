# Trang "Chốt ca thành công" — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sau khi gửi phiếu chốt ca, hiện trang "Chốt ca thành công" đủ cả phiếu + nút tải ảnh; mở lại được từ phiếu đã gửi.

**Architecture:** Một hàm thuần `xongModel(R, opts)` dựng mô hình phiếu từ `app_ca_get`; trang HTML và ảnh canvas cùng vẽ từ mô hình đó.
Máy chủ thêm ô `ket_qua` (khớp / lệch TM, CK của `app__ca_money`) cho người có tên trong ca — không đụng ô `money` cũ để phiếu cũ không đổi.

**Tech Stack:** JS thuần ES modules (`docs/js`), mẫu `html\`\`` của `ui.js`, canvas 2D, Supabase SQL (plpgsql), Playwright + máy chủ giả (`kiem_tra/trinh_duyet`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-23-chot-ca-thanh-cong-design.md` (+ anh chốt thêm 23/12: "Cho cả ca xem" kết quả tiền).

## Global Constraints
- Không đổi cách tính tiền, đối soát, quyền sửa; ô `money` cũ của `app_ca_get` giữ nguyên điều kiện.
- `ket_qua` chỉ cho: người có `employee_id` trong danh sách nhân viên của phiếu, hoặc `completed_by` của phiếu; Chủ / ai đã nhận `money` thì trang dùng `money`.
- Người ngoài ca (`an_tien`, tệp 345): trang không hiện phần tiền nào (giống phiếu).
- Tệp SQL mới `356_ket_qua_tien_ca.sql` (kiểm lại số ngay trước khi chạy thật), thân `app_ca_get` lấy từ bản đang chạy, chỉ thêm 1 dòng; dòng cuối ghi `app_migrations`.
- Tên tệp ảnh: `<mã quán không dấu>_<ca không dấu>_<dd-mm>.png`, vd `LHP_Sang_23-12.png`, `DK_Toi_22-12.png`.
- Mọi trang thử máy tính + điện thoại 390px, không tràn ngang. Không tên nhân viên thật trong mã / bài thử.

## Review Focus
1. Phiếu chưa gửi (`dang_chot`) mở `#/ca/xong?id=` → báo "Phiếu chưa gửi", có nút vào phiếu, không vẽ trang thành công.
2. Máy chủ chưa chạy tệp 356 (không có `ket_qua`, không có `money`) → khung Kết quả tiền ghi "Quản lý sẽ đối soát", không có số, không lỗi.
3. Phiếu không có thu chi / nợ / bàn giao → mỗi khung ghi "Không có…", ảnh vẫn vẽ đủ.
4. Chữ dài (nội dung bàn giao / thu chi rất dài) → trang xuống dòng, ảnh tự xuống dòng không tràn mép.
5. Điện thoại không hỗ trợ chia sẻ tệp → tải tệp thường; người dùng bấm Huỷ ở bảng chia sẻ → không báo lỗi.

---

### Task 1: Máy chủ gửi `ket_qua` cho người trong ca (tệp 356)

**Files:**
- Create: `supabase/356_ket_qua_tien_ca.sql`
- Test: `kiem_tra/chay_thu_356.sql` (đoạn kiểm cho `~/Milano_tien_ich/thu_sql.sh`)

**Interfaces:**
- Produces: `app_ca_get(p_id).ket_qua` = `{tm_left, ck_left, bank_ok, bank_received}` (số nguyên / bool) khi phiếu `hoan_thanh` và người gọi trong ca hoặc là người gửi; ngược lại không có ô này (null).

- [ ] **Step 1: Viết đoạn kiểm** `kiem_tra/chay_thu_356.sql`: chọn một phiếu `hoan_thanh` gần đây có ≥1 nhân viên có tài khoản; đóng vai (a) tài khoản của một nhân viên trong phiếu, (b) một nhân viên không có ca quán đó ngày đó, (c) Chủ. Ghi vào `o`: `ket_qua` có / không, `ket_qua.tm_left = money.tm_left` (so với `app__ca_money`), `money` của (a) vẫn null.
- [ ] **Step 2: Chạy kiểm trên máy chủ thật khi CHƯA có tệp** — `thu_sql.sh` với tệp rỗng `select 1;` + đoạn kiểm. Mong đợi: (a) không có `ket_qua`.
- [ ] **Step 3: Viết tệp 356**: `pg_get_functiondef('app_ca_get')` bản đang chạy, thêm sau dòng `'money', …`:
  `'ket_qua', case when r.status = 'hoan_thanh' and (a.id = coalesce(r.completed_by, -1) or exists (select 1 from public.shift_report_staff s where s.report_id = r.id and s.employee_id = a.employee_id)) then (select jsonb_build_object('tm_left', m->'tm_left', 'ck_left', m->'ck_left', 'bank_ok', m->'bank_ok', 'bank_received', m->'bank_received') from public.app__ca_money(r.id) m) end,`
  (dùng tên biến / bảng đúng như thân hàm đang chạy; dòng cuối `insert into public.app_migrations(file) values ('356_ket_qua_tien_ca.sql') on conflict (file) do nothing;`).
- [ ] **Step 4: Chạy thử tự hoàn tác** `thu_sql.sh supabase/356_ket_qua_tien_ca.sql kiem_tra/chay_thu_356.sql`. Mong đợi: (a) có `ket_qua`, số = `app__ca_money`; (b) không có; (c) có; `money` của (a) null.
- [ ] **Step 5: Commit** (chưa chạy thật — chạy thật ở Task 6).

### Task 2: Hàm thuần dựng mô hình phiếu

**Files:**
- Create: `docs/js/chot_ca_xong_tinh.js`
- Test: `kiem_tra/chot_ca_xong_tinh.mjs` (chạy `node`)

**Interfaces:**
- Produces:
  - `xongModel(R, { gio = null, now = null } = {}) → M` với
    `M.dau = { quan, ca, ngay /*dd/mm*/, gio /*'07:00–12:30'|''*/, guiLuc /*'HH:MM'*/, nguoiGui }`,
    `M.anTien` (bool), `M.ketQua = null | { tm: {left}|null, ck: {left}|null, coSo: bool }` (coSo = có số từ `money`/`ket_qua`),
    `M.tien = null | { tm: Row[], ck: Row[], tongFabi }`, `M.thuChi: {nd, pm, amount}[]`, `M.luanChuyen` (số, 0 nếu không),
    `M.noMoi: {ten, amount, loai, daTra}[]`, `M.traNo: {ten, amount, pm, tu}[]`,
    `M.nguoi: {ten, gio|null, nghi|null}[]`, `M.banGiao: string[]`, `M.hang: string`, `M.soPhieu`.
    `Row = { k: string, v: number|null, dam?: true }`.
  - `tenTep(R) → string` (tên ảnh theo Global Constraints).
- Tiền: nguồn kết quả = `R.money || R.ket_qua`; dòng TM: Đầu ca (`opening_cash ?? ipos_opening`), Bán (Fabi) `pos_cash`, Thu nợ, Thu, Chi, Cho nợ / mượn (−), Luân chuyển, Lương tiền mặt (−), Khác (= phải có − tổng các dòng, chỉ hiện khi ≠ 0), Phải có (`cash_counted − tm_left`), Đếm được (`cash_counted`, đậm); CK tương tự với Bán `pos_transfer`, thực nhận = `bank_ok ? bank_received : reported_transfer` (nhãn "Ngân hàng nhận" / "Hotline báo"). Đúng công thức `moneyTable` trong `pages/phieu_ca.js` (dòng ~391–407); không có nguồn kết quả thì bỏ dòng Khác / Phải có.

- [ ] **Step 1: Viết bài thử** `kiem_tra/chot_ca_xong_tinh.mjs` với phiếu mẫu (tên giả) dựng theo hình dạng `app_ca_get` (moves có/không `exchange_key`, `debts` muon + bill đã trả, `open_debts` có `closed_report_id = R.id`, staff 2 làm + 1 nghỉ, handover 2, `goods_status:'khong'`). Khẳng định:
  `tenTep({branch_code:'ĐK',shift:'Tối',work_date:'2026-12-22'}) === 'DK_Toi_22-12.png'`; `tenTep(LHP Sáng 23/12) === 'LHP_Sang_23-12.png'`;
  `M.dau.guiLuc === '12:31'`; `M.ketQua.tm.left === 0 && M.ketQua.ck.left === -20000` khi `ket_qua = {tm_left:0, ck_left:-20000}`;
  dòng "Đếm được" = `cash_counted`; tổng các dòng TM trước "Phải có" = Phải có; `M.thuChi` không chứa khoản có `exchange_key`, `M.luanChuyen` = tổng CK của các khoản đó;
  `M.noMoi.length === 2` và khoản đã trả có `daTra:true`; `M.traNo.length === 1`; `M.nguoi[2].nghi === 'ốm'`;
  `an_tien:true` → `M.anTien && M.tien === null && M.ketQua === null && M.thuChi.length === 0`;
  không `money`, không `ket_qua` → `M.ketQua.coSo === false`, không dòng "Phải có".
- [ ] **Step 2: Chạy, thấy hỏng** — `node kiem_tra/chot_ca_xong_tinh.mjs` → lỗi không tìm thấy tệp.
- [ ] **Step 3: Viết `docs/js/chot_ca_xong_tinh.js`** (không import gì, để `node` chạy được; bỏ dấu bằng `normalize('NFD')` + thay `đ/Đ`).
- [ ] **Step 4: Chạy, thấy đạt.**
- [ ] **Step 5: Commit.**

### Task 3: Vẽ ảnh + tải / chia sẻ

**Files:**
- Create: `docs/js/chot_ca_xong_anh.js`

**Interfaces:**
- Consumes: `M` của Task 2.
- Produces: `veAnh(M, { taiLuc }) → Promise<Blob>` (PNG, rộng 390 css × tỉ lệ 2, nền trắng, cùng thứ tự khung như trang, cuối ảnh "Milano · phiếu chốt ca #<id>" + "Tải lúc HH:MM dd/mm"); `taiAnh(blob, ten) → Promise<'share'|'tai'|'huy'>`.
- Vẽ: chờ `document.fonts.ready`, font `'Be Vietnam Pro', system-ui`; hàm xuống dòng theo `measureText`; đo chiều cao lượt 1 rồi vẽ lượt 2 (canvas đúng chiều cao). Màu lấy theo bản vẽ (xanh ✓ `#2f7d46`, khớp `#d6ecce/#24502a`, lệch `#ffedd5/#9a3412`, viền `#e9dfd2`).
- `taiAnh`: có `navigator.canShare?.({ files: [file] })` → `navigator.share({ files, title })`; `AbortError` → `'huy'`; còn lại → `taiVe(blob, ten)` của `bln_cuoi.js`.
- Kiểm ở Task 5 (bài thử trình duyệt bắt blob + tên tệp).

- [ ] **Step 1: Viết tệp.**  - [ ] **Step 2: Commit.**

### Task 4: Trang `#/ca/xong?id=` + nối vào luồng gửi phiếu

**Files:**
- Create: `docs/js/pages/chot_ca_xong.js` (`perm = 'chot_ca'`, `render({ params })`)
- Modify: `docs/js/app.js` (`PAGES`: `'/ca/xong': 'chot_ca_xong'`), `docs/js/chot_ca_moi.js` (sau `app_ca_submit_unified` khi `r.completed` → `go('/ca/xong?id=' + R.id)` thay `flash+rerender`; nút xong phần nhận hàng khi `r.completed` cũng vậy), `docs/js/pages/phieu_ca.js` (phiếu `status !== 'dang_chot'`: dòng đầu `<a class="alert ok cx-vao" href="#/ca/xong?id=…">✓ Đã gửi phiếu lúc HH:MM. <b>Xem trang Chốt ca thành công ›</b></a>`).

**Interfaces:**
- Consumes: `xongModel`, `tenTep` (Task 2); `veAnh`, `taiAnh` (Task 3); khung giờ ca từ `catalog().branchShifts(branch_id)` như `phieu_ca.js`.
- Produces: phần tử cho bài thử: `#cx` (gốc), `#cx-ok`, `#cx-tai` (nút tải), `#cx-kq` (Kết quả tiền), `#cx-tien`, `#cx-tc`, `#cx-no`, `#cx-nguoi`, `#cx-bg`, `#cx-hang`, `#cx-chua` (phiếu chưa gửi), `[data-an-tien]`.
- Giao diện đúng bản vẽ duyệt 23/12 (CSS theo `mo_ca.js`), ẩn thanh tab như `mc-chup`.

- [ ] **Step 1: Viết trang + sửa 3 tệp.**
- [ ] **Step 2: Mở thử tay trên web giả** (`chuan_bi.sh`) một phiếu đã gửi, máy tính + 390px.
- [ ] **Step 3: Commit.**

### Task 5: Bài thử trình duyệt + máy chủ giả

**Files:**
- Modify: `kiem_tra/trinh_duyet/ca_gia.js` (`app_ca_get` trả `ket_qua` theo luật Task 1 khi `hoan_thanh`; `window.__CU356` = không trả, để thử Review Focus 2)
- Create: `kiem_tra/trinh_duyet/flow_ccx356.js`; Modify: `kiem_tra/trinh_duyet/README.md` (1 dòng)

- [ ] **Step 1: Viết bài thử** (mẫu `flow_mo309.js`), các ý:
  gửi phiếu (theo cách `flow_cm` gửi) → tới `#/ca/xong?id=` và `#cx-ok` có "Chốt ca thành công"; đủ các khung `#cx-kq … #cx-hang`;
  `#cx-kq` có "khớp" hoặc "lệch" (role nv nhận `ket_qua`, role ql/chu nhận `money`); bấm `#cx-tai` với `navigator.share` giả bắt tệp → tên đúng `tenTep`, loại `image/png`, kích thước > 10KB; không có share → bắt `a.download`;
  mở phiếu đã gửi → có `.cx-vao`, bấm tới trang; `__CU356` → "Quản lý sẽ đối soát", không số; phiếu `dang_chot` → `#cx-chua`;
  `role=nv&ngoaica=1` → `[data-an-tien]`, không `#cx-tien`; không tràn ngang mọi bước.
- [ ] **Step 2: Chạy** `~/Milano_tien_ich/chay_thu.sh /Users/tiendo/wt-chot-ca-thanh-cong <ds>` với `role=nv|ql|chu &script=flow_ccx356`, `role=nv&ngoaica=1&script=flow_ccx356`. Mong đợi: tất cả ĐẠT (máy tính + phone).
- [ ] **Step 3: Chạy bộ liên quan** `flow_cm`, `flow_mo309`, `flow_quyen345`, `flow_cc241`, bộ vùng khoá tiền (`ds_thu/vung_khoa_*.txt`) vì đụng `phieu_ca.js` / `chot_ca_moi.js`. Mong đợi: ĐẠT như trước.
- [ ] **Step 4: Commit.**

### Task 6: Đưa lên

- [ ] Ngay trước khi chạy thật: `git fetch`; `select file from app_migrations` (đổi số nếu 356 đã có) → chạy thật tệp 356 bằng `sql.sh` (tránh 15:00–16:30) → kiểm lại đoạn kiểm Task 1 trên máy thật (đọc, không ghi).
- [ ] Ghép lên `origin/main` mới nhất; `docs/version.json` = bản của `origin/main` + 1; chạy lại Task 5 bước 2–3 trên bản đã ghép.
- [ ] Ghi `TINH_NANG_DA_CHOT.md` (mục Chốt ca / Mở ca), `BAN_GIAO.md`, `app_releases` (`on conflict do nothing`); đẩy `main`; ~7 phút sau mở web thật xem trang ở một ca đã gửi.
