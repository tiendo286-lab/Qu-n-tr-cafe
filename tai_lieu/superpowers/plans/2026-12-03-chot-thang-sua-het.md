# Chốt tháng sửa hết thu chi (luật chốt tiền — tiếp đợt 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ở Chốt tháng, Chủ (tới khi chốt tháng) và quản lý (tới khi Chốt tiền) sửa thẳng được MỌI loại thu chi của tháng — trong ca đã Hoàn thành lẫn ngoài ca: đổi khoản thành nợ, đổi thành luân chuyển TM–CK, thêm thu nợ, thêm khoản mới vào ca, sửa / xoá nợ – thu nợ – luân chuyển, sửa / xoá / đổi loại phiếu chi chuyển khoản cũ — không phải Mở lại ca.

**Architecture:** Dùng lại đúng cách của tệp 279: một hàm bọc ở máy chủ kiểm quyền + lý do, đặt cờ `app.sua_thang`, gọi lại các lệnh của bước ② đối soát ca (không viết lại cách tính), rồi ghi dòng bù (`app__sua_thang_bu`), nhật ký, `app__tien_kiem`; có chế độ xem trước tự hoàn tác. Các lệnh bước ② đang chặn "ca đã Hoàn thành" chỉ cho qua khi có cờ. Giao diện: nút ngay trên từng dòng (anh Tiến chọn 03/12).

**Tech Stack:** Postgres plpgsql (Supabase), JS thuần ES modules, bài thử Playwright `kiem_tra/trinh_duyet`.

**Spec:** chat 03/12/2026 (anh Tiến bấm chọn): thêm cả 4 nút "Đổi thành nợ, Đổi thành luân chuyển, Thêm thu nợ vào ca, Thêm khoản mới vào ca — đầy đủ hết cả ngoài ca và trong ca"; nút ngay trên từng dòng; phiếu chi CK cũ cho sửa luôn ở Chốt tháng. Luật nền: `TINH_NANG_DA_CHOT.md` mục 5d3 (luật 5 + Q1 + Q3), thiết kế `tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md`.

## Global Constraints
- VÙNG KHOÁ 1 — đã báo anh trong chat 03/12 trước khi sửa.
- Tệp máy chủ mới `supabase/281_chot_thang_sua_het.sql` (280 đang dành cho phiên đợt 4 "kế toán đổi số"); ngay trước khi chạy thật xem lại `app_migrations` + `git fetch`, trùng thì đổi số.
- Chạy lại nhiều lần không lỗi; dòng cuối `insert into public.app_migrations(file) values ('281_chot_thang_sua_het.sql') on conflict (file) do nothing;`.
- Quyền y như `app_fin_ca_move_save` (tệp 279): Chủ mọi lúc trước chốt tháng; người có `app__stc_can` của cơ sở khi tháng chưa Chốt tiền; ca phải đã Hoàn thành đối soát; lý do bắt buộc (trừ xem trước).
- Không đổi cách tính tiền / tồn quỹ: chỉ gọi lệnh có sẵn; phần chênh tự ghi Quán chịu / Thu khác như đợt 3.
- Cờ `app.sua_thang`, `app.ds_moi`, `app.sua_thang_ly_do` phải bỏ ngay khi hàm bọc xong (bài học tệp 279).
- Chữ trên web tiếng Việt đơn giản; điện thoại 390px không tràn ngang.

## Review Focus
- Quản lý bấm sửa khi tháng đã Chốt tiền → máy chủ chặn, web không hiện nút (cả nút mới).
- Đổi khoản chi tiền mặt thành nợ: lệch của ca KHÔNG đổi (chi và nợ cùng trừ "phải nhận") → khung xem trước báo "số của ca không đổi", không sinh dòng bù.
- Thêm thu nợ vào ca đã Hoàn thành mà tiền thật không đổi → ca thiếu thêm → web tự ghi Quán chịu (Chủ thấy trước ở khung xem trước).
- Xem trước không được ghi gì (đếm dòng các bảng trước / sau bằng nhau).
- Lệnh đối soát ca bình thường (không cờ) vẫn chặn "ca đã Hoàn thành → Mở lại" như cũ.

---

### Task 1: Máy chủ — mở cửa có cờ + hàm bọc `app_fin_ca_sua`

**Files:**
- Create: `supabase/281_chot_thang_sua_het.sql`
- Test: `kiem_tra/chot_thang_sua_het_281_cuc_bo.sql` (CSDL cục bộ), `kiem_tra/chay_thu_281.sql` (máy thật, tự hoàn tác `REPORT>>`)

**Interfaces:**
- Produces: `app_fin_ca_sua(p_report bigint, p_op text, p jsonb, p_reason text, p_xem boolean default false) returns jsonb` → `{xem, kq, lech_cu, lech_moi, bu}` (giống `app_fin_ca_move_save`).
  `p_op`: `move` (p như app_stc_move_save, kèm `mkey`) · `no_them` (p như app_stc_ca_debt_save) · `no_sua` (`debt`, kind, amount) · `no_xoa` (`debt`) · `mv_no` (`mkey`, `person_id`, `grp`, `note`) = xoá khoản + ghi nợ trong ca cùng số, kind `muon` nếu TM / `ck` nếu CK · `no_chi` (`debt`, `category_id`) = xoá nợ trong ca + ghi khoản chi cùng số · `mv_lc` (`mkey`) = app_stc_move_exchange · `lc_them` (`out`, `amount`, `note`) = app_stc_move_lc · `lc_xoa` (`mkey`) = app_stc_move_exchange_delete · `thu_no` (`debt`, `kind`, `amount`) = app_ca_recon_debt_collect · `bo_thu_no` (`debt`) = app_ca_recon_debt_uncollect · `ck_doi` (`out` + p của app_ca_bank_out_doi) · `ck_xoa` (`out`) = app_ca_bank_out_delete · `bo_no_cu` (`mkey`) = app_tc_move_undebt (nợ cách cũ kẹt).
- Produces: `app_fin_ngoai_doi(p_entry bigint, p_op text, p jsonb, p_reason text) returns bigint` — khoản ngoài ca (fin_entries không phải phiếu CK) → `no` (app_stc_debt_save, nợ ngoài ca "tiền đưa từ quỹ") hoặc `lc` (app_stc_transfer_save), xoá khoản cũ trong cùng giao dịch; cùng luật Chốt tiền.
- `app_fin_ca_move_save` giữ nguyên chữ ký, thân gọi `app_fin_ca_sua(p_report,'move',p||{mkey},…)`.

- [ ] Step 1: Viết bài cục bộ: với một ca Hoàn thành giả — (a) không cờ: `app_stc_move_exchange`, `app_stc_ca_debt_save`, `app_ca_recon_debt_collect`, `app_ca_bank_out_delete` vẫn báo "Mở lại"; (b) mỗi `p_op` chạy được qua `app_fin_ca_sua`, ca giữ `stc_ca_done`; (c) `mv_no` TM: `lech_moi = lech_cu`, `bu = []`; (d) `thu_no` → ca thiếu thêm đúng số, `bu` có Quán chịu; (e) `p_xem=true` đếm dòng shift_debts / shift_report_recon / fin_entries / gap_decisions trước = sau; (f) quản lý sau Chốt tiền bị chặn, Chủ được; (g) sau hàm `current_setting('app.sua_thang')` rỗng.
- [ ] Step 2: Chạy bài trên CSDL cục bộ → hỏng (hàm chưa có).
- [ ] Step 3: Viết tệp 281: chép định nghĩa đang chạy (`pg_get_functiondef`) của `app__stc_ds_need` (bỏ chặn Chốt tiền khi có cờ — hàm bọc tự kiểm), `app__stc_ca_debt_gate`, `app_stc_move_exchange`, `app_stc_move_exchange_delete`, `app_ca_recon_debt_collect`, hai bản `app_ca_recon_debt_uncollect`, `app_ca_bank_out_delete`, và lệnh nào khác lộ ra ở Step 4 — mỗi chỗ chặn `stc_ca_done` / `recon_status='hoan_thanh'` thêm `and not public.app__sua_thang()`; rồi hai hàm mới; quyền `revoke … from public, anon; grant … to authenticated`.
- [ ] Step 4: Chạy bài cục bộ 2 lần (chạy lại được) → đạt.
- [ ] Step 5: Commit.

### Task 2: Web — nút trên từng dòng + khung ④ Nợ · Thu nợ · Luân chuyển

**Files:**
- Modify: `docs/js/chot_thang_tinh.js` (hàm thuần `nutDong(m, ctx)`, `noLc(STC, D)`), `docs/js/pages/chot_thang.js` (dòng, hộp, khung ④), `docs/css` nếu cần
- Test: `kiem_tra/chot_thang_sua_het.mjs` (jsc), `kiem_tra/trinh_duyet/flow_ct281.js`, máy giả `fin_gia.js` / `stc_gia.js` thêm `app_fin_ca_sua`, `app_fin_ngoai_doi`

**Interfaces:**
- Consumes: Task 1 hai hàm; dữ liệu `app_fin_month` (D.moves, D.entries, D.bank_ca), `app_stc_month` (STC.items cột `no` / `lc`, `ca_cho`).
- Produces: `nutDong(m, {ro, cho}) → ['sua','no','lc','xoa']` (khoản tự động / ca chờ / chỉ xem → ít nút hơn); `noLc(STC) → {trongCa:[…], ngoaiCa:[…]}` mỗi dòng `{id, loai:'cho_no'|'thu_no'|'lc', ca_id, date, pm, amount, title}`.

- [ ] Step 1: Bài `.mjs` cho `nutDong` / `noLc` (khoản ca chờ → chỉ "Mở ca để sửa"; khoản `auto` → không nút; tháng chỉ xem → không nút; cột `no` thu / chi tách đúng loại) → hỏng → viết → đạt.
- [ ] Step 2: Dòng khoản của ca: thêm "Thành nợ" (hộp chọn người nợ + nhóm như bước ②, mặc định Kho tổng khi đang ở mục "Quán trả nhà cung cấp") và "Luân chuyển"; dòng vàng "đổi ở Sổ thu chi" đổi thành chỉ dẫn bấm "Thành nợ". Dòng khoản ngoài ca: "Thành nợ", "Luân chuyển" qua `app_fin_ngoai_doi`. Dòng phiếu chi CK cũ: bỏ "🔒 Mở ca", thay "Sửa" (3 loại như bước ②) + "×" qua `ck_doi` / `ck_xoa`.
- [ ] Step 3: Khung ④ "Nợ · Thu nợ · Luân chuyển của tháng" sau ③: liệt kê từ `noLc`, mỗi dòng Sửa / × (+ "Thành khoản chi" cho nợ trong ca); nút "+ Thêm vào ca" (chọn ca Hoàn thành của tháng → loại Thu · Chi · Cho nợ · Thu nợ · Luân chuyển) và "+ Ngoài ca" (Cho nợ · Thu nợ · Luân chuyển qua lệnh Sổ thu chi có sẵn).
- [ ] Step 4: Mọi hộp sửa trong ca: ô lý do bắt buộc + khung vàng xem trước (`p_xem`) dùng lại `suaThangXem`.
- [ ] Step 5: `flow_ct281` (chu / qlt / ql, máy tính + `--phone`): đủ nút đúng vai; ql sau Chốt tiền không nút; mỗi hộp gửi đúng `p_op`; không tràn ngang 390px → đạt. Commit.

### Task 3: Thử máy thật, lên web, ghi sổ
- [ ] Step 1: `kiem_tra/chay_thu_281.sql` (vai Chủ + quản lý + Quản lý tổng, tháng 11): mỗi `p_op` trên một ca thật; so tồn TM / TK cuối tháng, tiền các ca vào quỹ, lãi T11 của 5 quán trước – sau; báo anh, chờ anh duyệt.
- [ ] Step 2: Bộ vùng khoá: `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1..3`, `flow_ct`, `flow_ct277`, `flow_ct281` (máy tính + 390px).
- [ ] Step 3: Anh duyệt → fetch, đổi số nếu trùng, chạy thật 281, ghép `origin/main`, `version.json` +1, đẩy, `app_releases`, `TINH_NANG_DA_CHOT` 5d3, `BAN_GIAO.md`.
