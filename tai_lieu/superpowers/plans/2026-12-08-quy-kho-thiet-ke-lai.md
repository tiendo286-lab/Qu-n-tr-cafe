# Quỹ kho thiết kế lại — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quỹ kho thành thẻ trong mục Kế toán. Trang gọn, 2 thẻ. "Kho nợ LHP" lấy từ nợ Kho tổng ở Công nợ. Kế toán xác nhận "Đã lên phiếu nhập hàng". Kho trả LHP = thu nợ ở Công nợ.

**Architecture:**
- Một tệp máy chủ `supabase/294_quy_kho_thiet_ke_lai.sql`, chạy lại nhiều lần không sao. Vá tại chỗ theo mẫu `pg_temp.va29x` (tệp 290/291) hoặc `create or replace` cả hàm kho.
- Web: viết lại `docs/js/pages/quy_kho.js`, sửa nhỏ ở 4 tệp.
- Nguồn sự thật của "Kho nợ LHP" là `shift_debts` (`grp = 'kho'`, chưa đóng). `kho_quy` chỉ còn giữ tiền ra vào tài khoản kho.

**Tech Stack:** Postgres (Supabase, hàm `app_*` SECURITY DEFINER) · JS thuần ES modules · bài thử trình duyệt `kiem_tra/trinh_duyet` (Supabase giả `p5_gia.js`) · bản sao máy chủ `~/Milano_tien_ich/ban_sao`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-08-quy-kho-thiet-ke-lai-design.md` (đọc kèm). Mẫu giao diện anh đã xem: `~/Milano_wt/mau_quy_kho/.superpowers/brainstorm/38783-1796725228/content/giao-dien-web.html`.

## Global Constraints

- **Làm hết, trừ điểm 17 (ô Tồn kho)** — đợt sau, chờ file Fabi.
- **Vùng khoá 1:**
  - Không đổi tiền của ca: két, CK, lệch, đối soát.
  - Lãi T11 và T12 của 5 cơ sở phải giữ nguyên.
  - Tồn quỹ TM / CK của LHP giữ nguyên, trừ khi có giao dịch mới.
- Ngày bắt đầu Quỹ kho: **2026-11-01**.
- Kho nợ LHP sau khi chạy tệp, số thật 08/12: **127.012.000** (37 khoản nợ Kho tổng chưa thu, gồm khoản 925.000 chuyển từ "Cho kho tổng mượn").
- **Quyền:**
  - Chủ, Kế toán: ghi + xác nhận.
  - Quản lý tổng: chỉ xem.
  - Quản lý cơ sở: không thấy thẻ; máy chủ từ chối "Bạn không có quyền xem Quỹ kho."
- **Chữ cố định:**
  - Nút "Đã lên phiếu nhập hàng" · khung "Chờ kế toán" · thẻ "Tổng quan" / "Sổ giao dịch" · nút "+ Ghi giao dịch".
  - 4 loại ghi: "Kho chi trả nhà cung cấp", "LHP chuyển vào tài khoản kho", "Kho chi khác", "Kho thu khác".
  - Dòng tự sinh: "Kho trả lại LHP".
- Tiền từ quán về gọi là "tiền đã thu về của quán", không gọi là tiền của anh.
- Ngay trước khi chạy SQL thật: `git fetch` và xem `select file from app_migrations order by 1 desc`. Số 294 đã có người dùng thì đổi số.
- Ngay trước khi đẩy: ghép lên `origin/main`, số bản = `version.json` của `origin/main` + 1, chạy lại bài thử.

## Review Focus

1. **Kho trả ít hơn khoản nợ (thu nợ một phần ở Công nợ):** phần còn lại vẫn là nợ Kho tổng. Tài khoản kho chỉ trừ đúng số đã thu. → bài SQL Task 3.
2. **Bỏ thu nợ (`app_cn_debt_uncollect`) hoặc huỷ bù trừ:** Kho nợ LHP và tài khoản kho tự về như cũ, không lệch một đồng. → bài SQL Task 3.
3. **Khoản nợ Kho tổng bị sửa số / xoá ở ca sau khi kế toán đã xác nhận:** dấu xác nhận mất, khoản quay lại "Chờ kế toán". → bài SQL Task 2.
4. **Bù trừ phủ một phần khoản nợ:** khoản đó tách phần còn lại như thu nợ một phần. Huỷ bù trừ khi phần còn lại đã thu thì chặn, câu báo rõ. → bài SQL Task 3.
5. **Hai người bấm "Đã lên phiếu nhập hàng" cùng lúc, hoặc bấm hai lần:** chỉ một dấu, không lỗi. → bài SQL Task 2 + bài trình duyệt Task 6 (`__CHAM`).

---

### Task 1: Kho nợ LHP = nợ Kho tổng chưa thu · bỏ "Cho kho tổng mượn" · bắt đầu 01/11

**Files:**
- Create: `supabase/294_quy_kho_thiet_ke_lai.sql` (phần 1)
- Create: `kiem_tra/quy_kho_294_ban_sao.sql`: bài thử chạy trên bản sao, dạng `do $$ … raise exception 'REPORT>> %' … $$` hoặc `assert`, in ĐẠT / HỎNG từng ý.

**Interfaces:**
- Produces:
  - `app__kho_no_lhp() returns bigint` = `sum(amount)` của `shift_debts` có `grp = 'kho'`, `closed_at is null`, `branch_id = app__kho_lhp()`.
  - `app__kho_no_quan() returns table(branch_id bigint, so bigint)`: cùng cách tính, theo từng cơ sở (dùng nếu quán khác có nợ Kho tổng).

- [ ] **Step 1:** `~/Milano_tien_ich/ban_sao/lay.sh qk294` (bản riêng). Ghi lại "số trước": `app__fin_full(b, m)->totals->profit` của 5 cơ sở × 2026-11, 2026-12; `app__fund_balance(LHP, 'tien_mat'|'chuyen_khoan', today)`; số khoản và tổng nợ `grp='kho'` chưa đóng.
- [ ] **Step 2:** Viết các ý thử của phần 1 vào `quy_kho_294_ban_sao.sql`:
  - `app__kho_no_lhp() = 127012000`.
  - Không còn dòng `fin_move_cats.kho_so is not null`.
  - Có nợ Kho tổng 925000 của ca 611 (06/12 Tối, ghi chú "nhập sữa chua").
  - `app__kho_start() = '2026-11-01'`.
  - Lãi 5 cơ sở × 2 tháng và tồn quỹ LHP đúng bằng số trước.
  - `app_kho_ca_muon(611, …)` báo lỗi chứa "Cho kho tổng mượn đã bỏ".
- [ ] **Step 3:** Chạy bài trên bản sao chưa có tệp → HỎNG (127012000 ≠ 925000).
- [ ] **Step 4:** Viết phần 1 của tệp 294:
  - (a) Chuyển các dòng `kho_so` sang nợ Kho tổng bằng `app_tc_move_to_debt(report_id, mkey, 'kho', 'Kho tổng', null, note)`, đặt `request.jwt.claims` của Chủ như tệp 290. Sau đó xoá `kho_so`, `ly_do`.
  - (b) `app__kho_no_lhp` theo công thức mới.
  - (c) `app_kho_ca_muon`: `raise exception 'Cho kho tổng mượn đã bỏ (08/12) — khoản chi này bấm Thành nợ, chọn Kho tổng.'`.
  - (d) `insert into kho_quy_dau(ngay, so_du, ly_do)` dòng `('2026-11-01', <số dư dòng cuối>, 'Tệp 294: lùi ngày bắt đầu về 01/11 (anh Tiến 08/12)')`, chỉ khi chưa có.
- [ ] **Step 5:** `sql_bs.sh qk294 supabase/294_…sql` rồi chạy bài → ĐẠT. Chạy tệp lần 2 → không lỗi, số không đổi.
- [ ] **Step 6:** Commit `"Tệp 294 phần 1: Kho nợ LHP từ nợ Kho tổng, bỏ Cho kho tổng mượn, bắt đầu 01/11"`.

### Task 2: Dấu "Đã lên phiếu nhập hàng"

**Files:** Modify `supabase/294_…sql` (phần 2), `kiem_tra/quy_kho_294_ban_sao.sql`.

**Interfaces:**
- Produces:
  - Bảng `kho_xac_nhan(nguon text check (nguon in ('debt','kho')), ref_id bigint, so_tien bigint, by_account bigint, at text, primary key(nguon, ref_id))`. Thu hồi quyền `anon` / `authenticated`.
  - `app_kho_xac_nhan(p_nguon text, p_id bigint, p_bo boolean default false) returns void`. Chỉ Chủ / Kế toán, dùng `app__kho_need(array['chu','kt'])`. Ghi `app_log('kho_quy_xac_nhan', …)`.
  - `app__kho_cho_xn() returns table(nguon text, ref_id bigint, ngay text, report_id bigint, shift text, noi_dung text, so_tien bigint, hinh_thuc text)`. Danh sách khoản chờ: nợ `grp='kho'` có `rest_of is null`, `kho_quy` loại `chi`, chưa có dấu xác nhận khớp `so_tien`. Dấu lưu `so_tien`; số khoản đổi thì dấu coi như mất.
- Khoản cần xác nhận:
  - nợ `grp='kho'` (`nguon='debt'`, kể cả đã thu) có `rest_of is null`;
  - `kho_quy` loại `chi` chưa huỷ (`nguon='kho'`).

- [ ] **Step 1:** Ý thử:
  - Kế toán xác nhận một nợ → biến khỏi `app__kho_cho_xn()`.
  - Gọi lần 2 → không lỗi, vẫn 1 dòng.
  - Sửa số khoản nợ đó bằng `app_stc_ca_debt_save` → khoản quay lại danh sách chờ.
  - `p_bo=true` → quay lại chờ.
  - QLT / QL gọi → lỗi quyền.
  - Nguồn sai / id không có → lỗi "Không tìm thấy khoản".
- [ ] **Step 2:** Chạy → HỎNG (hàm chưa có).
- [ ] **Step 3:** Viết phần 2. Gọi hai lần dùng `insert … on conflict (nguon, ref_id) do update set so_tien = excluded.so_tien, …`.
- [ ] **Step 4:** Chạy → ĐẠT.
- [ ] **Step 5:** Commit.

### Task 3: Ghi giao dịch mới · tồn tài khoản kho · kho trả LHP = thu nợ · bù trừ đóng nợ

**Files:** Modify `supabase/294_…sql` (phần 3), `kiem_tra/quy_kho_294_ban_sao.sql`.

**Interfaces:**
- Consumes: `app__kho_no_lhp()` (Task 1).
- Produces:
  - `app_kho_ghi(p jsonb) returns bigint`:
    - loại hợp lệ: `chi`, `muon_ck`, `chi_khac`, `thu_khac`. `muon_tra_ho` và `tra_lhp` báo "Loại này không ghi tay nữa".
    - Chỉ Chủ / Kế toán. Nội dung bắt buộc với `chi`, `chi_khac`, `thu_khac`.
    - `chi` và `chi_khac` không vượt tồn.
  - `muon_ck`: thêm `kho_quy` như cũ (tồn quỹ CK của LHP giảm qua `app__fund_rows_goc`) và tạo kèm một `shift_debts`:
    - `branch_id` LHP, `report_id` null, `kind 'ck'`, `grp 'kho'`, `table_name 'Kho tổng'`, `fund_out 0`, `note 'LHP chuyển vào tài khoản kho #<id>'`.
    - Lưu liên kết ở cột mới `kho_quy.debt_id`.
  - `app_kho_huy`: với dòng `muon_ck` thì xoá khoản nợ kèm. Chặn nếu nợ đã đóng: "Kho đã trả khoản này — bỏ thu nợ ở Công nợ trước".
  - `app__kho_ton() returns bigint`:
    - số dư đầu mới nhất
    - \+ Σ `kho_quy` chưa huỷ, `trang_thai='xong'`: `muon_ck`, `tra_kho`, `thu_khac` cộng; `chi`, `chi_khac` trừ
    - − Σ tiền kho đã trả LHP.
  - `app__kho_da_tra() returns table(debt_id bigint, ngay text, so_tien bigint, kind text)`:
    - nợ `grp='kho'` có `collect_kind in ('tien_mat','chuyen_khoan')`, ngày đóng ≥ start;
    - `so_tien = amount − coalesce(amount của khoản rest_of = id, 0)`.
  - `app_kho_bu_tru`:
    - Giữ phần Hàng hoá như cũ. Thêm phần đóng nợ `grp='kho'` của LHP, cũ nhất trước, `collect_kind = 'bu_tru'`, `close_note 'Bù trừ Quỹ kho #<id>'`.
    - Khoản cuối dư thì tách phần còn lại như `app_cn_debt_collect` (`rest_of`, cùng `kind`, `grp 'kho'`).
    - Lưu các id đã đóng ở bảng mới `kho_bu_no(kho_id, debt_id, rest_id)`.
  - `app_kho_huy` cho dòng `bu_tru`: mở lại các nợ trong `kho_bu_no` và xoá `rest_id`. Chặn nếu `rest_id` đã đóng: "Phần còn lại đã thu — bỏ thu trước".
- Không đổi:
  - `app_cn_debt_uncollect` đã từ chối `collect_kind` khác TM / CK (kể cả `bu_tru`).
  - Thu nợ ở Công nợ (`app_cn_debt_collect`) giữ nguyên.

- [ ] **Step 1:** Ý thử, mỗi ý so cả `app__kho_ton()` và `app__kho_no_lhp()`:
  - **Đủ loại ghi:** `muon_ck` 200.000 → tồn +200.000, nợ +200.000, quỹ CK LHP −200.000. Huỷ → về như cũ. `chi` 50.000 → tồn −50.000. `chi_khac` / `thu_khac` ±.
  - **Thu nợ đủ** khoản 925.000 bằng `app_cn_debt_collect(id, ngày, 'chuyen_khoan', 925000, null)` → nợ −925.000, tồn −925.000.
  - **Thu một phần** 2.798.000 thu 1.000.000 → nợ −1.000.000, tồn −1.000.000.
  - **Bỏ thu** → về như cũ.
  - **Bù trừ** phiếu LHP 3.000.000 → nợ −3.000.000, tồn không đổi, khoản cuối tách đúng. Huỷ bù trừ → nợ về như cũ.
  - **Huỷ bù trừ bị chặn** khi phần còn lại đã thu.
  - Ghi `tra_lhp` / `muon_tra_ho` → lỗi.
  - Lãi 5 cơ sở × 2 tháng không đổi sau mọi ý trên.
- [ ] **Step 2:** Chạy → HỎNG.
- [ ] **Step 3:** Viết phần 3.
  - Dò `collect_kind` ở 35 hàm (`app_stc_month` có `else 'tm'`; `app_cn_debts`, `app_cn_book` hiện nhãn).
  - `'bu_tru'` không được tính là tiền ở chỗ nào. Thêm nhãn "Bù trừ Quỹ kho" ở `app_cn_debts` nếu hàm đó hiện `collect_kind` ra web.
- [ ] **Step 4:** Chạy → ĐẠT. Chạy tệp lần 2 → ĐẠT.
- [ ] **Step 5:** Commit.

### Task 4: `app_kho_quy` trả dữ liệu cho trang mới

**Files:** Modify `supabase/294_…sql` (phần 4), `kiem_tra/quy_kho_294_ban_sao.sql`.

**Interfaces:**
- Produces: `app_kho_quy(p_month text default null) returns jsonb`.
  - Vai `ql` / không có vai → `raise 'Bạn không có quyền xem Quỹ kho.'`.
  - Khoá của kết quả: `role` ('chu'|'kt'|'qlt'), `start`, `month`, `today`, `lhp {id, code}`, `ton`, `no_lhp`, `no_quan [{branch_id, code, so}]` (chỉ cơ sở khác LHP có nợ Kho tổng).
  - `no` như cũ (quán nợ kho theo tháng).
  - `cho_xn`: các dòng của `app__kho_cho_xn()`, cũ nhất trước, kèm `code`, `shift`, `report_id`.
  - `cho_nhan`: như `cho` cũ (lần trả kho chờ nhận).
  - `so`: dòng của tháng, mới nhất trước. Mỗi dòng có `{loai, ten, ngay, so_tien, quy (+/−/0 với tài khoản kho), no (+/−/0 với kho nợ LHP), noi_dung, report_id, shift, xn ('cho'|'da'|null), xn_by, xn_at, trang_thai, can_huy, id, nguon}`. Gồm:
    - `kho_quy` (có `bu_tru`, `tra_kho`);
    - nợ `grp='kho'` tạo trong tháng: `loai 'tra_ho'`, `ten 'LHP trả hộ'`, `no +`, `quy 0`, tiền mặt / CK từ `kind`;
    - `app__kho_da_tra()` trong tháng: `loai 'tra_lhp'`, `ten 'Kho trả lại LHP'`, `quy −`, `no −`, `can_huy false`, ghi chú "thu nợ ở Công nợ".
  - `dau`: như cũ.
  - `can_huy`:
    - Chủ: mọi dòng `kho_quy`.
    - Kế toán: trừ `tra_kho`.
    - QLT: không dòng nào.

- [ ] **Step 1:** Ý thử:
  - Vai ql → lỗi.
  - Vai qlt → `can_huy` toàn false.
  - Tháng 2026-11 có đủ 31 dòng "LHP trả hộ".
  - `no_lhp = 127012000`.
  - Sau thu nợ (Task 3) tháng 12 có dòng "Kho trả lại LHP".
  - `cho_xn` có đủ 37 khoản khi chưa ai xác nhận.
- [ ] **Step 2–4:** HỎNG → viết → ĐẠT.
- [ ] **Step 5:** Commit.

### Task 5: Menu — thẻ Quỹ kho trong Kế toán

**Files:**
- Modify `docs/js/app.js`. Phần sửa có sẵn trong worktree, chưa lưu bản; giữ và thêm quyền vai.
- Test: `kiem_tra/trinh_duyet/menu_qk.js` (đã viết; lần đầu HỎNG cả 8 lượt — đọc `out/` xem lý do trước).

**Interfaces:** Produces quyền thẻ `'vai:quy_kho'`. `allowedTab` nhận `'vai:quy_kho'` → vai `['chu','ql_tong','ke_toan']`.

- [ ] **Step 1:** Sửa `menu_qk.js`:
  - role=ql: không có thẻ Quỹ kho trong thanh Kế toán.
  - Mở `#/quan-ly/quy-kho` → thấy câu "Bạn không có quyền xem Quỹ kho." hoặc bị chuyển trang, theo cách web đang làm với trang không có quyền.
- [ ] **Step 2:** `chay_thu.sh` với `menu_qk` role chu / qlt / kt / ql → HỎNG (chưa có `vai:quy_kho`).
- [ ] **Step 3:** Thêm `QUY_KHO_ROLES` và nhánh `vai:quy_kho` trong `allowedTab`. Thẻ: `['Quỹ kho', '/quan-ly/quy-kho', 'vai:quy_kho']`.
- [ ] **Step 4:** Chạy lại cả `menu_qk`, `menu_dt`, `flow_kt` → ĐẠT, máy tính + điện thoại.
- [ ] **Step 5:** Commit.

### Task 6: Trang Quỹ kho mới

**Files:**
- Rewrite `docs/js/pages/quy_kho.js`, theo đúng mẫu `giao-dien-web.html`. Lớp `.qk-*`; thẻ `?the=so` mở Sổ giao dịch.
- Modify `kiem_tra/trinh_duyet/p5_gia.js`: giả `app_kho_quy` theo dạng Task 4; giả `app_kho_xac_nhan`; `app_kho_ghi` theo 4 loại mới.
- Create `kiem_tra/trinh_duyet/flow_qk294.js`.
- Modify `kiem_tra/trinh_duyet/flow_ct242.js`: bỏ đoạn Quỹ kho cũ (dòng 51–66), ghi chú "chuyển sang flow_qk294".

**Interfaces:** Consumes `app_kho_quy`, `app_kho_xac_nhan`, `app_kho_ghi`, `app_kho_nhan`, `app_kho_huy`, `app_kho_dau` (Task 2–4).

- [ ] **Step 1:** Viết `flow_qk294.js`, role chu / kt / qlt:
  - Hai thẻ; thẻ Tổng quan không có nút ngoài `#qk-cho`.
  - `#qk-cho` hiện đủ khoản chờ. Bấm "Đã lên phiếu nhập hàng" → gọi `app_kho_xac_nhan('debt', id)` đúng một lần dù bấm 2 lần (`__CHAM`), khoản biến khỏi khung.
  - Thẻ Sổ: "+ Ghi giao dịch" ra đúng 4 loại theo thứ tự ở Global Constraints. "Kho chi trả nhà cung cấp" thiếu nội dung → báo lỗi, không gửi.
  - Dòng "Kho trả lại LHP" không có nút Huỷ.
  - qlt: không có `#qk-add`, không có nút trong `#qk-cho`.
  - kt: không có nút Huỷ trên dòng `tra_kho`.
  - Không tràn ngang ở 390px.
- [ ] **Step 2:** Chạy → HỎNG.
- [ ] **Step 3:** Viết `quy_kho.js`:
  - Tổng quan: `#qk-cho` (chỉ khi `cho_xn` hoặc `cho_nhan` có dòng; `cho_xn` quá 10 dòng thì hiện 10 + "Xem hết" mở rộng tại chỗ); ô `#qk-ton`, `#qk-lhp`; bảng `#qk-no` + link `#/hang-hoa?tab=tt`.
  - Sổ: `#qk-add`, sổ tháng `#qk-so` (‹ ›), số dư đầu `#qk-dau`.
  - Hộp ghi: dùng lại `hop()` cũ.
- [ ] **Step 4:** Chạy `flow_qk294` + `flow_ct242` + `flow_tt289` + `flow_hh243` → ĐẠT, máy tính + điện thoại.
- [ ] **Step 5:** Commit.

### Task 7: Các chỗ khác trên web

**Files:**
- `docs/js/pages/so_thu_chi.js:976-986`: bỏ lựa chọn `kho` và nhánh `app_kho_ca_muon` trong `catSelect` / `setCat`; bỏ `D.kho_ca` nếu không còn ai dùng.
- `docs/js/pages/hang_thanh_toan.js:110`: câu báo thành `Đã ghi trả kho — chờ kế toán nhận tiền. <a href="#/quan-ly/quy-kho">Xem ở Quỹ kho ›</a>` (dùng cách `flash` / `showSaved` nhận HTML đang có), vẫn ở lại trang.
- `docs/js/pages/doi_soat_moi.js:589`: câu giải thích "Kho tổng trả lại quán ở Quỹ kho" → "Kho trả lại thì thu nợ ở Công nợ lúc chốt tháng".
- Test: `stc_gia.js` / `p5_gia.js` (bỏ giả `app_kho_ca_muon`); bài có thử "Cho kho tổng mượn" (`grep -rn "kho_ca\|Cho kho tổng mượn" kiem_tra/trinh_duyet`) sửa thành kiểm "không còn lựa chọn".

- [ ] **Step 1:** Sửa bài thử theo trên → chạy → HỎNG.
- [ ] **Step 2:** Sửa web.
- [ ] **Step 3:** Chạy các bài đó + bộ `ds_thu/vung_khoa_tien.txt` (đụng `so_thu_chi.js` / `doi_soat_moi.js` = vùng khoá 1) → ĐẠT.
- [ ] **Step 4:** Commit.

### Task 8: Số trước – sau trên máy chủ thật · chờ anh ok · đưa lên

**Files:** `tai_lieu/TINH_NANG_DA_CHOT.md` (mục mới "5r28h. Quỹ kho thiết kế lại"), `tai_lieu/BAN_GIAO.md`, `docs/version.json` (do `dua_len.sh`), ghi chú `app_releases`.

- [ ] **Step 1:** `git fetch`, xem sổ `app_migrations`; số 294 đã có người dùng thì đổi số tệp + mọi chỗ nhắc.
- [ ] **Step 2:** `~/Milano_tien_ich/thu_sql.sh` tệp 294 + câu so số (tự hoàn tác) trên máy chủ thật. Lấy trước / sau:
  - lãi 5 cơ sở × T11 / T12
  - tồn TM / CK LHP
  - Kho nợ LHP
  - số nợ Kho tổng ở Công nợ
  - số khoản chờ xác nhận
- [ ] **Step 3:** Gửi anh bảng số bằng lời thường. **Dừng, chờ anh "ok"**.
- [ ] **Step 4:** `sql.sh` chạy thật tệp 294, rồi chạy lại câu so số.
- [ ] **Step 5:** Cập nhật hai tài liệu (giữ đoạn của phiên khác khi ghép). Đưa lên bằng `~/Milano_tien_ich/dua_len.sh <worktree> <ghi_chu.json>` (added / changed / removed bằng tiếng Việt dễ hiểu).
- [ ] **Step 6:** ~7 phút sau mở web thật: thẻ Kế toán › Quỹ kho, số Kho nợ LHP = số sau. Báo anh, nhắc kế toán bắt đầu xác nhận 37 khoản cũ.
