# Rà soát giao hàng — đợt 2 (máy chủ: huỷ món thiếu, khoá Kiểm soát, giao bù bấm tay, ba nút cũ, quyền theo cơ sở) Implementation Plan

> **Đổi số 22/12/2026:** phiên khác đã dùng 325, 326 (19/12) và 327–329 (22/12 20:51), nên tệp máy chủ của đợt này thành `supabase/330_giao_hang_dot2.sql`, bài thử thành `kiem_tra/giao_hang_dot2_330_ban_sao.sql` (tên `flow_ks325`, mã phiếu thử `XNBTHU325…` giữ nguyên). Chỗ nào dưới đây ghi "325" của đợt này là 330.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đóng 5 lỗ ở phần Hàng hoá mà đợt 1 (web 2026.12.19.1, chỉ hiển thị) chưa sửa: huỷ món thiếu lưu đủ lịch sử, Kiểm soát khoá sau IVT / Chủ tích / đã trả, nút "Đã giao bù" bấm tay chỉ nhận hàng dư cùng món đủ số, ba nút cũ không làm mất hàng giao bù, quản lý chỉ làm ở cơ sở được giao.

**Architecture:** Một tệp máy chủ `supabase/325_giao_hang_dot2.sql` (chỉ `create or replace function`, không đổi dữ liệu, không đổi công thức tiền `app__nh_month_total` / Trả kho). Web sửa trang Kiểm soát (`hang_kiem_soat.js`) và chữ Lịch sử phiếu (`hang_lich_su.js`); giả lập `nh_gia.js` theo luật mới. Thử máy chủ bằng bài SQL tự hoàn tác trên bản sao số thật `milano_dot2`.

**Tech Stack:** PostgreSQL / Supabase (plpgsql SECURITY DEFINER `app_*`), JS thuần ES modules, Playwright (`~/Milano_tien_ich/chay_thu.sh`).

**Spec:** quyết định anh Tiến 19/12 trong chat (chép ở mục "Luật đã chốt" dưới đây) + mục 2, 3, 4, A1, A2, A3, A5 của báo cáo rà soát 19/12 (bản có số thật để ngoài kho mã, không đưa lên GitHub).

### Luật đã chốt (anh Tiến 19/12)
- "Làm ngay": sửa + thử trên bản sao số thật; trước khi chạy thật gửi anh số tiền từng phiếu trước – sau; anh đồng ý mới chạy và đưa lên web; xong trước lần anh bấm Trả kho đầu tiên.
- "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy": kế toán vẫn huỷ được "kho còn nợ", không cần Chủ duyệt; mỗi lần huỷ lưu mãi: ai, giờ, món, số, tiền, lý do (bắt buộc, phải rõ — không cho 1–2 chữ); dòng huỷ vẫn hiện trên phiếu (đỏ — đã có từ đợt 1), Lịch sử phiếu, hộp Trả kho; phiếu đã tích "Đã nhập kho IVT" hoặc đã trả thì không huỷ / hoàn tác được nữa.
- Đợt 2 gồm: (1) huỷ như trên; (2) "Đã giao bù" bấm tay chỉ cùng món, đủ số, chỉ phần nhận dư ngoài hoá đơn; (3) ghép tên / mở lại đối soát / bỏ ghép không làm mất hàng giao bù; (4) chặn theo cơ sở ở các hàm cũ cho quản lý; (5) khoá Kiểm soát (huỷ / hoàn tác / xử lý) sau IVT / Chủ tích / đã trả.

## Global Constraints
- Tệp SQL số = `max(app_migrations)` + 1 (lúc viết: 325); xem lại sổ + `git fetch` ngay trước khi chạy thật. Viết chạy lại nhiều lần không lỗi; dòng cuối `insert into public.app_migrations(file) values ('325_giao_hang_dot2.sql') on conflict (file) do nothing;`.
- Không đổi dữ liệu, không đổi công thức tiền (`app__nh_month_total`, `app_hh_tt*`, Quỹ kho). Hàm mới / sửa giữ `security definer set search_path = public`; hàm nội bộ `app__*` thu hồi quyền `public, anon, authenticated`.
- Không đụng vùng khoá tiền đối soát ca / vùng khoá lương (chỉ gọi `app__hh_cs_ok`, `app_can`, không sửa).
- Không đưa tên nhân viên thật, số phiếu thật, số tiền thật vào kho mã (bài thử dùng món "… thử", phiếu `XNBTHU325…`).
- Lý do huỷ: "rõ" = ít nhất **3 chữ** (3 cụm cách nhau bởi khoảng trắng, mỗi cụm có ít nhất một ký tự không phải dấu câu). Câu báo: `Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").`
- Câu khoá dùng lại đúng câu cũ: `Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.` · `Chủ đã tích phiếu % để trả kho — Chủ bỏ tích trước.` · `Kế toán đã tích "Đã nhập kho IVT" cho phiếu % — kế toán bỏ tích trước.` (% = số phiếu, không có thì `#id`), xét theo thứ tự đó.
- Web: thử máy tính + điện thoại 390px không tràn ngang; đưa lên bằng `~/Milano_tien_ich/dua_len.sh` (tăng `version.json`, `?v=`, ghi `app_releases`).

## Review Focus
1. 14 lần huỷ cũ trong Lịch sử phiếu không có số / tiền → chữ phải tự lùi về kiểu cũ, không hiện "undefined" / "NaN" / "0đ" (Task 6: thử `hisText` với dữ liệu cũ).
2. Lý do tiếng Việt có dấu / dấu câu: máy chủ (regex theo locale CSDL) và web (`\p{L}`) phải ra cùng kết quả (Task 1: thử cả trên bản sao lẫn câu `select` đọc trên máy thật; Task 6: cùng bộ câu).
3. Quản lý được giao việc hàng ở Bảng phân công nhưng không gán cơ sở vẫn nhận hàng / chụp ảnh / bỏ soát được ở cơ sở đó; Chủ, QL tổng, kế toán không đổi (Task 5: Q2, Q3).
4. Hoàn tác "Đã giao bù" khi phiếu CHỨA dòng hàng bù (không phải phiếu thiếu) đã tích / đã trả cũng phải bị khoá (Task 2: K5).
5. Hộp Huỷ dài hơn + dòng "Đã khoá" ở 390px không tràn (Task 6: `flow_ks325` khung điện thoại).

---

### Task 1: Huỷ món thiếu — lý do rõ ràng + lịch sử đủ số / tiền

**Files:**
- Create: `supabase/325_giao_hang_dot2.sql` (phần 1)
- Create: `kiem_tra/giao_hang_dot2_325_ban_sao.sql` (khung + mục C)

**Interfaces:**
- Produces: `public.app__hh_ly_do_ro(p text) returns boolean` (immutable); sự kiện `fu_huy` data `{loai, name, unit, sl, tien, note}`, `fu_hoan_tac` data `{loai, name, unit, sl, tien, tu}` (`tu` = trạng thái cũ `huy` | `xong`).

- [ ] **Step 1: Viết bài thử mục C** (khung giống `hang_thua_bu_324_ban_sao.sql`: `pg_temp.dat`, `pg_temp.vai_id`, `pg_temp.dung`, khối tự hoàn tác `HOANTAC`):
  - C1 `app__hh_ly_do_ro`: false với `''`, `'.'`, `'đã giao'`, `'ok ok'`, `'. . .'`, `'  a  b  '`; true với `'kho đã giao'`, `'nhân viên đếm nhầm'`, `'kho báo hết hàng'`, `'a, b, c'`.
  - C2 kế toán huỷ món thiếu với lý do `'đã giao'` → lỗi chứa `ít nhất 3 chữ`; món vẫn `cho`.
  - C3 huỷ với `'kho đã trừ tiền'` → `status='huy'`, sự kiện `fu_huy` mới nhất của phiếu có `sl`, `unit`, `tien` = `f.amount`, `note`.
  - C4 hoàn tác → sự kiện `fu_hoan_tac` có `sl`, `tien`, `tu='huy'`.
- [ ] **Step 2: Chạy** `~/Milano_tien_ich/ban_sao/sql_bs.sh dot2 kiem_tra/giao_hang_dot2_325_ban_sao.sql` — mong: C1–C4 HỎNG (hàm chưa có / lý do ngắn vẫn qua / thiếu `sl`).
- [ ] **Step 3: Viết phần 1 của tệp 325:** `app__hh_ly_do_ro` (đếm cụm `regexp_split_to_table(trim(p), '\s+')` khớp `[^[:punct:]]`, ≥ 3); `app_gh_fu_cancel` dùng nó thay `trim(...) = ''`; trigger `app__gh_ev_fu` thêm `unit`, `sl`, `tien` cho `fu_huy` và `unit`, `sl`, `tien`, `tu` cho `fu_hoan_tac`. Kiểm `regexp` với chữ có dấu bằng một `select` đọc trên máy thật (không ghi).
- [ ] **Step 4: Nạp tệp 325 vào bản sao rồi chạy lại bài thử** — mong C1–C4 ĐẠT.
- [ ] **Step 5: Commit** `supabase/325_giao_hang_dot2.sql`, `kiem_tra/giao_hang_dot2_325_ban_sao.sql`.

### Task 2: Khoá Kiểm soát sau IVT / Chủ tích / đã trả

**Files:** Modify: `supabase/325_giao_hang_dot2.sql` (phần 2), `kiem_tra/giao_hang_dot2_325_ban_sao.sql` (mục K)

**Interfaces:**
- Produces: `public.app__gh_fu_khoa(p_inv bigint) returns text` (null = không khoá); `app__gh_fu_json(f)` thêm khoá `'khoa'` = `coalesce(app__gh_fu_khoa(f.invoice_id), app__gh_fu_khoa(f.resolved_invoice_id))`.

- [ ] **Step 1: Bài thử mục K** (phiếu có món thừa → món `hd_bs` mở; phiếu có món thiếu đã huỷ):
  - K1 `app__gh_fu_khoa` null khi phiếu chưa tích; ra câu IVT khi `ivt_at` có; câu Chủ tích khi có `hh_ticks`.
  - K2 phiếu đã tích IVT → `app_gh_fu_undo` món thiếu đã huỷ báo lỗi câu IVT; món vẫn `huy`.
  - K3 phiếu đã tích IVT → `app_gh_fu_cancel` / `app_gh_fu_resolve` món `hd_bs` đang mở báo lỗi câu IVT.
  - K4 Chủ tích phiếu → hoàn tác báo câu "Chủ bỏ tích trước".
  - K5 món thiếu đóng bằng dòng của phiếu B (luật Task 3), phiếu B bị Chủ tích → hoàn tác báo câu khoá của phiếu B.
  - K6 `app__gh_fu_json` có `khoa` đúng câu; xoá dòng hàng bù của phiếu đã khoá → lỗi, món không tự mở lại.
- [ ] **Step 2: Chạy bài thử** — mong K HỎNG.
- [ ] **Step 3: Viết phần 2:** `app__gh_fu_khoa`; gọi trong `app_gh_fu_cancel`, `app_gh_fu_undo` (cả `resolved_invoice_id`), `app_gh_fu_resolve` (cả phiếu của dòng chọn); `app__gh_fu_json` thêm `khoa`; trigger `app__gh_bu_mat` báo lỗi khi phiếu của món thiếu đã khoá.
- [ ] **Step 4: Chạy lại** — mong C, K ĐẠT.
- [ ] **Step 5: Commit.**

### Task 3: "Đã giao bù" bấm tay — cùng món, đủ số, chỉ hàng dư ngoài hoá đơn

**Files:** Modify: `supabase/325_giao_hang_dot2.sql` (phần 3), bài thử (mục R)

**Interfaces:**
- Produces: `app_gh_bu_lines(p_followup)` trả mỗi dòng `{line_id, invoice_id, doc_no (null), split (bool), work_date, name, unit, qty (số nhận), du (số còn dư), amount, same: true}`; luật dòng hợp lệ dùng chung cho `app_gh_fu_resolve` kiểu `bu`.
- Luật: dòng ở lần nhận **chưa có phiếu xuất** (`doc_no is null`: phiếu hàng thừa tách ra hoặc phiếu nhận không hoá đơn) cùng cơ sở, khác phiếu thiếu, đã đối soát (`recon_at`, `checked_at`), `bu_followup_id is null`, không có món theo dõi riêng chưa huỷ, `app__gh_bu_same(f, l)`, `du = coalesce(qty_checked, qty_received, 0) − coalesce(qty_invoice, 0) − coalesce(split_qty, 0) − app__gh_bu_link_qty(id) ≥ f.qty`. Danh sách gợi ý: phiếu từ ngày giao của phiếu thiếu tới +45 ngày. `resolved_amount` giữ `l.amount` (= null với dòng chưa có phiếu xuất → không đổi tiền).
- Ghép phiếu xuất vào lần nhận có dòng đang là hàng bù (`app__nh_doc_trg`) → lỗi "Hoàn tác ở Kiểm soát trước".

- [ ] **Step 1: Bài thử mục R:** R1 dòng có trên phiếu xuất khác (kiểu cũ) → lỗi `hàng nhận dư ngoài hoá đơn`; R2 khác món → lỗi `không cùng món`; R3 phiếu hàng thừa cùng món dư 1 mà thiếu 2 → lỗi `không đủ`; R4 phiếu nhận không hoá đơn cùng món nhận 2 → được, món `xong`, `resolved_amount` null, tiền tháng Kiểm soát không đổi; R5 `app_gh_bu_lines` chỉ trả dòng R4; R6 ghép phiếu xuất vào lần nhận R4 → lỗi; hoàn tác rồi ghép được.
- [ ] **Step 2: Chạy** — mong R HỎNG.
- [ ] **Step 3: Viết phần 3:** `app_gh_fu_resolve` (nhánh `bu`), `app_gh_bu_lines`, `app__nh_doc_trg`.
- [ ] **Step 4: Chạy lại** — mong C, K, R ĐẠT.
- [ ] **Step 5: Commit.**

### Task 4: Ba nút cũ không làm mất hàng giao bù

**Files:** Modify: `supabase/325_giao_hang_dot2.sql` (phần 4), bài thử (mục G, M)

- [ ] **Step 1: Bài thử:**
  - G1 món thiếu của dòng đích đã có lần nhận bù → `app_gh_ghep_ten` lỗi, lần nhận bù còn nguyên.
  - G2 món thiếu của dòng đích đang được "tính là giao bù" từ lần nhận khác (liên kết chờ) → lỗi, liên kết còn.
  - G3 món thiếu dòng đích đã bị kế toán huỷ → lỗi (không tạo lại món thiếu).
  - G4 dòng đích có số kế toán chọn (`kt_qty`) → lỗi.
  - M1 phiếu A có món thiếu đang được tính là giao bù từ lần nhận B (chưa đối soát) → `app_gh_recon_reopen(A)` lỗi nêu lần nhận B; liên kết còn. M2 cùng cảnh → `app_gh_unmatch(A)` lỗi; liên kết còn. M3 lần nhận có dòng đang là hàng bù (Task 3) → mở lại / bỏ ghép lỗi "Hoàn tác ở Kiểm soát trước". M4 phiếu không dính giao bù → mở lại vẫn được (không chặn nhầm).
- [ ] **Step 2: Chạy** — mong G, M HỎNG (M4 ĐẠT).
- [ ] **Step 3: Viết phần 4:** `app_gh_ghep_ten` (thêm 3 chặn; đổi `status not in ('cho','huy')` → `<> 'cho'`; chặn cả dòng `klid` có `bu_followup_id`), `app__gh_mo_lai_ql`, `app_gh_unmatch` (chặn liên kết chờ tới món thiếu của phiếu; chặn dòng của phiếu hoặc phiếu hàng thừa tách ra đang là hàng bù).
- [ ] **Step 4: Chạy lại** — mong mọi mục ĐẠT.
- [ ] **Step 5: Commit.**

### Task 5: Quản lý chỉ làm ở cơ sở được giao (hàm cũ)

**Files:** Modify: `supabase/325_giao_hang_dot2.sql` (phần 5), bài thử (mục Q)

- [ ] **Step 1: Bài thử:** Q1 quản lý (`ql`) không gán / không lịch / không được giao việc hàng ở cơ sở X → `app__gh_branch_ok(X, hôm nay)` false, `app_gh_receive` / `app_nh_uncheck` / `app_nh_photo_del` / `app_nh_photo_tag` phiếu X lỗi; Q2 cùng quản lý được giao việc hàng (Bảng phân công việc 11) ở X → được; Q3 Chủ, QL tổng, kế toán vẫn true ở mọi cơ sở; Q4 quản lý có lịch làm ở X hôm nay → true.
- [ ] **Step 2: Chạy** — mong Q1 HỎNG.
- [ ] **Step 3: Viết phần 5:** `app__gh_branch_ok` (vế `doi_soat or ke_toan` thêm `and app__hh_cs_ok(p_branch)`), `app_nh_uncheck` (thêm `app__hh_cs_need`), `app_nh_photo_add` (2 bản), `app_nh_photo_del`, `app_nh_photo_tag` (vế bỏ qua bằng `doi_soat` thêm `and app__hh_cs_ok(i.branch_id)`); dòng cuối ghi `app_migrations`.
- [ ] **Step 4: Chạy lại cả bài + bài 324 cũ** (`kiem_tra/hang_thua_bu_324_ban_sao.sql`, `kiem_tra/tra_kho_319_ban_sao.sql`) — mong ĐẠT hết; chạy tệp 325 lần 2 không lỗi.
- [ ] **Step 5: Commit.**

### Task 6: Web — trang Kiểm soát, Lịch sử phiếu, giả lập, bài thử

**Files:**
- Modify: `docs/js/pages/hang_kiem_soat.js`, `docs/js/hang_lich_su.js`, `kiem_tra/trinh_duyet/nh_gia.js`, `kiem_tra/trinh_duyet/flow_hh104.js`, `kiem_tra/trinh_duyet/chuan_bi.sh`
- Create: `kiem_tra/trinh_duyet/flow_ks325.js`

**Interfaces:** Consumes `khoa` từ `app_gh_control` (Task 2), `du` / `split` / `doc_no` từ `app_gh_bu_lines` (Task 3), data sự kiện Task 1.

- [ ] **Step 1: Viết `flow_ks325.js`** (role `kt`, `chu`, `ql`; máy tính + 390px): hộp Huỷ hiện món · số · tiền + dòng "lưu vào Lịch sử phiếu"; lý do `'đã giao'` → báo `ít nhất 3 chữ`; lý do đủ → món sang "Đã huỷ"; Lịch sử phiếu có `Huỷ món thiếu … (… đ) — lý do: …` (sự kiện cũ không số vẫn ra chữ cũ, không `undefined`); phiếu đã tích IVT → món không còn nút Hoàn tác, có dòng `🔒`; hộp "Đã giao bù" chỉ liệt kê dòng hàng dư ngoài hoá đơn cùng món (hiện "dư …"); `ql` không thấy nút; không tràn ngang.
- [ ] **Step 2: Chạy** `~/Milano_tien_ich/chay_thu.sh <worktree> <danh sách flow_ks325>` — mong HỎNG.
- [ ] **Step 3: Sửa web + giả lập:** `hang_kiem_soat.js` (hộp Huỷ, kiểm lý do phía web cùng luật, ẩn nút + dòng khoá, hộp giao bù mới, chữ giải thích, bỏ hỏi "CẢ DÒNG không tính tiền"); `hang_lich_su.js` (`fu_huy`, `fu_hoan_tac`); `nh_gia.js` (khoá, lý do, luật dòng bù, data sự kiện); `flow_hh104.js` theo luật mới (Đường: hộp không có dòng hợp lệ; huỷ Khăn lý do ngắn bị chặn; hoàn tác món Khăn); `chuan_bi.sh` chép `flow_ks325.js`.
- [ ] **Step 4: Chạy lại** `flow_ks325` + bộ hàng hoá (`ds_hang_hoa.txt`, `ds_rs19.txt`) + `jsc -m kiem_tra/hang_ivt_tinh.mjs` — mong ĐẠT hết, máy tính + 390px.
- [ ] **Step 5: Commit.**

### Task 7: Số trước – sau trên máy chủ thật (tự hoàn tác) → gửi anh

- [ ] **Step 1:** `git fetch`; xem sổ `app_migrations` (đổi số nếu 325 đã có người dùng).
- [ ] **Step 2:** Khối tự hoàn tác trên máy thật: chụp trước (từng phiếu tháng 11–12: tổng tiền, `app__hh_tt_ly_do`, trạng thái món theo dõi; tiền tháng Kiểm soát từng cơ sở; bảng quản lý × cơ sở `app__gh_branch_ok`), nạp tệp 325, chụp sau, `RAISE 'REPORT>> …'` các chỗ khác.
- [ ] **Step 3:** Gửi anh bằng lời thường: tiền từng phiếu trước – sau (mong: không đổi), quản lý nào mất quyền làm ở cơ sở nào, bao nhiêu món đã xử lý sẽ bị khoá. **Chờ anh đồng ý.**

### Task 8: Chạy thật + đưa lên web (sau khi anh đồng ý)

- [ ] **Step 1:** `git fetch` + ghép lên `origin/main`; chạy lại bài thử trên bản đã ghép; xem lại sổ tệp.
- [ ] **Step 2:** Chạy thật tệp 325 (`~/Milano_tien_ich/sql.sh supabase/325_giao_hang_dot2.sql`); kiểm sổ có dòng 325.
- [ ] **Step 3:** Soát tên thật; `dua_len.sh --thu` rồi chạy thật (ghi `app_releases`).
- [ ] **Step 4:** ~7 phút sau kiểm web thật (`kiem_web_that.py <bản>`), máy tính + 390px.
- [ ] **Step 5:** Cập nhật `tai_lieu/BAN_GIAO.md`, `TINH_NANG_DA_CHOT.md` (mục 5r28i), ghi nhớ; báo anh.
