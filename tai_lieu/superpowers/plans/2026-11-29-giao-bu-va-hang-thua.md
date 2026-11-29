# Hàng hoá: giao bù · hàng thừa tách phiếu · lịch sử · bỏ ghép · quản lý xoá — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (anh Tiến chọn làm inline, 29/11). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhân viên nhận hàng giao bù ở tab riêng gắn vào phiếu gốc; hàng thừa tự tách thành phiếu nhận không hoá đơn; mỗi phiếu có lịch sử; kế toán bỏ ghép; quản lý xoá phiếu nhận nhầm.

**Architecture:** Bốn đợt, mỗi đợt một tệp SQL riêng + giao diện + giả lập + bài thử, đợt nào xong cũng chạy được một mình. Lịch sử ghi bằng **trigger** trên các bảng `delivery_*` (không sửa thân các hàm cũ → không thể làm mà không để dấu, không lo chép nhầm bản hàm cũ). Giao bù dùng bảng riêng, không sửa `app_gh_inbox`.

**Tech Stack:** Postgres (Supabase) plpgsql; web JS thuần ES modules (`docs/js`); giả lập `kiem_tra/trinh_duyet/nh_gia.js`; Playwright `chay_pw.py`; Postgres cục bộ `kiem_tra/may_chu_cuc_bo`.

**Spec:** `tai_lieu/superpowers/specs/2026-11-29-giao-bu-va-hang-thua-design.md`

## Global Constraints

- Nhánh `giao-bu-hang-thua` (trên `sua-nhan-hang-4-loi`), worktree `work/wt-nhan-hang`. Không đẩy `main`, không chạy SQL máy chủ thật khi anh Tiến chưa bảo.
- Tệp SQL: chạy lại nhiều lần không lỗi; bảng mới bật RLS, `revoke all … from anon, authenticated`; hàm web `app_*` security definer, `revoke … from public, anon` + `grant execute … to authenticated`; kiểm quyền `app_can` / `app__need`, không `= NULL` / `IN (…, NULL)`; dòng cuối ghi `app_migrations`. Số tệp tạm 207–210 — **xem lại sổ tệp + `git fetch` ngay trước khi chạy thật**.
- Giao bù không đổi tiền phải trả kho. Xác nhận giao bù không mở lại đối soát phiếu gốc. Hàng thừa không bị tính hai lần.
- Chữ / nút theo trang Hàng hoá đang có; 390px không tràn ngang. Số lượng đọc bằng `numOf` (29/11).
- Sửa giả lập `nh_gia.js` song song với SQL, cùng luật. Không tắt / nới bài thử cũ; `flow_hh106` đổi theo luật mới (thừa → phiếu tách) và ghi rõ trong bàn giao.
- Commit `Tien Do <tiendo286@gmail.com>` + `Co-Authored-By: Claude <noreply@anthropic.com>`; add từng tệp.

## Review Focus

1. Xoá phiếu (Chủ / quản lý) khi tệp ảnh còn được phiếu khác dùng (phiếu tách dùng chung ảnh với phiếu gốc) → không được trả đường dẫn tệp còn dùng. (Đợt 3, bài SQL.)
2. Hai nhân viên cùng nhận bù một món → tổng không vượt số còn nợ (khoá dòng món nợ). (Đợt 2, bài SQL.)
3. Trigger lịch sử chạy trong lúc xoá phiếu theo dây chuyền → không lỗi khoá ngoại. (Đợt 1, bài SQL: Chủ xoá phiếu có đủ ảnh / món / món chờ.)
4. Mở lại đối soát sau khi đã tách hàng thừa rồi xác nhận lại → không có hai phiếu tách. (Đợt 3.)
5. Người không có quyền xem tiền hàng đọc lịch sử → không thấy số tiền. (Đợt 1.)

---

### Task 1 (Đợt 1): Lịch sử trên phiếu — `supabase/207_hang_hoa_lich_su.sql`

**Files:** Create `supabase/207_hang_hoa_lich_su.sql`, `kiem_tra/hang_hoa_lich_su_207_cuc_bo.sql`, `kiem_tra/trinh_duyet/flow_ls.js`, `docs/js/hang_lich_su.js`. Modify `docs/js/pages/giao_hang.js` (reconPage), `docs/js/pages/ke_toan_hoa_don.js` (Xem phiếu), `kiem_tra/trinh_duyet/nh_gia.js`, `chuan_bi.sh`.

**Interfaces — Produces:**
- Bảng `delivery_events(id bigserial, invoice_id bigint fk → delivery_invoices on delete cascade, at text default vn_now_text(), account_id bigint, kind text, data jsonb)`.
- `app__gh_ev(p_invoice bigint, p_kind text, p_data jsonb) returns void` — bỏ qua khi phiếu không còn; tự gắn `reason` từ `current_setting('app.gh_reason', true)` nếu có.
- Trigger (after, for each row) — `kind` và `data`:
  - `delivery_invoices` insert: `tao {loai, doc_no}`; update: `nhan` (state `dang_chuyen` → khác), `gui_lai` (`received_at` đổi, state không đổi, đã nhận), `ds_xong` / `ds_mo_lai` (`recon_at`), `hd_giao {co_anh, note}` (`deliv_path` / `deliv_note` đổi), `hd_bu {name}` (`bu_path` đổi), `ghep {doc_no}` (`doc_no` null → có), `bo_ghep {doc_no}` (có → null), `tai_lai {cu, moi}` (`doc_no` đổi).
  - `delivery_lines` update: `sl {name, unit, cu, moi}` (`qty_received` cũ không null và đổi), `nhan_lech {name, unit, phieu, nhan}` (cũ null → mới khác `qty_invoice`, `qty_invoice` không null), `soat {name, unit, nv, ql, note}` (`checked_at` null → có), `bo_soat {name}` (có → null); insert với `qty_invoice` null: `them_mon {name, unit, sl}`; delete với `qty_invoice` null: `xoa_mon {name, unit, sl}`.
  - `delivery_receipt_photos` insert `them_anh`, delete `xoa_anh`.
  - `delivery_followups` insert `fu_tao {loai, name, unit, sl}`; update status: `fu_xong {loai, name, ref, tien}`, `fu_huy {loai, name, note}`, `fu_hoan_tac {loai, name}`.
- `app_gh_history(p_id bigint) returns jsonb` — quyền `doi_soat` hoặc `ke_toan`; `[{at, by, kind, data}]` cũ → mới; không có `app__nh_money()` thì bỏ khoá `tien`.
- Web: `hang_lich_su.js` xuất `historyBox(id)` (trả HTML khung `<details class="gh-his" id="gh-his">` + tự gọi `app_gh_history`) và `hisText(ev)` (câu tiếng Việt cho từng `kind`). Chỉ hiện khi `can('doi_soat') || can('ke_toan')`.

- [ ] Viết `kiem_tra/hang_hoa_lich_su_207_cuc_bo.sql` (theo mẫu các bài `*_cuc_bo.sql`): chuỗi tạo phiếu → nhận lệch → gửi lại đổi số → quản lý sửa số → xác nhận xong → mở lại → kế toán xử lý / huỷ / hoàn tác → Chủ xoá phiếu; kiểm đúng thứ tự `kind`, `sl` có cũ → mới, nhân viên gọi `app_gh_history` bị chặn, người không xem tiền không có `tien`, xoá phiếu không lỗi.
- [ ] Chạy trên Postgres cục bộ: hỏng vì chưa có bảng / hàm.
- [ ] Viết tệp 207; chạy lại: đạt. Chạy lại lần hai (idempotent): đạt.
- [ ] `flow_ls.js` (role chu: có khung, có dòng "sửa số … → …"; role nv: không có khung) — hỏng trước, rồi sửa `nh_gia.js` (ghi sự kiện ở cùng các điểm) + web; đạt 2 khung.
- [ ] Commit.

### Task 2 (Đợt 2): Giao bù — `supabase/208_hang_hoa_giao_bu.sql`

**Files:** Create `supabase/208_hang_hoa_giao_bu.sql`, `kiem_tra/hang_hoa_giao_bu_208_cuc_bo.sql`, `docs/js/pages/giao_bu.js`, `kiem_tra/trinh_duyet/flow_gb.js`. Modify `docs/js/app.js` (HUBS, PAGES, số đếm), `giao_hang.js` (danh sách Chờ đối soát + khung giao bù trên phiếu), `hang_kiem_soat.js`, `nh_gia.js`, `chuan_bi.sh`.

**Interfaces — Produces:**
- Bảng `delivery_bu_photos(id, branch_id, path, created_by, created_at)`; `delivery_bu_items(id, photo_id fk cascade, followup_id fk, invoice_id, line_id, qty numeric > 0, received_by, received_at, received_date, qty_checked, check_note, checked_by, checked_at)`. Cột `delivery_followups.resolved_how text` (`'nhan_bu'` khi đóng bằng nhận bù).
- Số đã bù của một món nợ = Σ `coalesce(qty_checked, qty)`; còn nợ = `f.qty` − số đó; **đã xác nhận** = Σ `qty_checked` các dòng có `checked_at`.
- `app_gh_bu_inbox(p_branch bigint) → {owed:[{followup_id, invoice_id, doc_no, received_date, branch_id, branch_code, name, unit, qty, got, left, days}], mine:[{photo_id, path, at, items:[{id, followup_id, name, unit, qty, doc_no, checked}]}], my_branches, today, can_recv}` — quyền chot_ca / doi_soat / ke_toan; `owed` = món `bu` đang `cho` có `left > 0`; `mine` = ảnh hôm nay.
- `app_gh_bu_receive(p_branch bigint, p_path text, p_items jsonb [{followup_id, qty}]) → bigint` — chot_ca; đường dẫn `^gb<branch>/[^/]+$`; 1–4 món; món nợ phải cùng cơ sở, đang `cho`; `0 < qty ≤ left` (khoá `for update` món nợ); báo quản lý cơ sở, link `/hang-hoa/doi-soat?xem=<phiếu gốc>`.
- `app_gh_bu_del(p_photo bigint) → text` (đường dẫn để web xoá tệp) — chỉ khi `received_date` = hôm nay và chưa món nào `checked_at`; người có chot_ca hoặc doi_soat.
- `app_gh_bu_check(p_item bigint, p_qty numeric, p_note text) → jsonb {qty, closed}` — doi_soat; `p_qty` null = đúng như nhân viên; khác số nhân viên thì bắt buộc ghi chú + báo nhân viên; `0 ≤ qty ≤` (còn nợ + phần của chính dòng này). `app_gh_bu_uncheck(p_item bigint)`.
- `app__gh_bu_sync(p_followup bigint)`: đã xác nhận ≥ `f.qty` → `xong`, `resolved_how = 'nhan_bu'`, `resolved_at/by`; ngược lại nếu đang `xong` bằng `nhan_bu` → `cho`.
- `app_gh_bu_of(p_invoice bigint) → [{followup_id, line_id, name, unit, qty, status, how, items:[{id, qty, qty_checked, check_note, checked_at, checked_by, received_by, received_at, path}]}]` — doi_soat / ke_toan / chot_ca.
- `app_gh_bu_pending() → [app__nh_json(phiếu gốc) + {bu_wait: n}]` — doi_soat; phiếu có dòng nhận bù chưa xác nhận.
- Sửa: `app_gh_recon_reopen` (chặn khi phiếu có dòng nhận bù: "Phiếu đã có hàng giao bù — xoá / bỏ xác nhận giao bù trước."), `app_gh_fu_resolve` + `app_gh_fu_cancel` (chặn khi món nợ đã có dòng nhận bù), `app__gh_fu_json` (thêm `bu_got`, `how`). Trigger lịch sử trên `delivery_bu_items`: `bu_nhan {name, unit, sl}`, `bu_xoa`, `bu_soat {name, nv, ql, note}`, `bu_bo_soat` (ghi vào phiếu gốc).
- Web: đường `'/hang-hoa/giao-bu': 'giao_bu'`; menu `['Giao bù', '/hang-hoa/giao-bu', ['chot_ca', 'doi_soat', 'ke_toan']]` sau Nhận hàng; số đếm `state.ghBu` = số dòng `owed` (cơ sở của mình với nhân viên). Tệp ảnh tải vào thư mục `gb<branch>/` — kiểm chính sách bucket trước (nếu bucket chặn theo tiền tố thì thêm chính sách trong tệp 208).

- [ ] Bài SQL cục bộ: nhận đủ / một phần / quá số nợ bị chặn / 5 món một ảnh bị chặn / khác cơ sở bị chặn / xoá trong ngày / xoá sau khi đã xác nhận bị chặn / xác nhận đủ → món nợ `xong` + `nhan_bu` / sửa số bắt ghi chú / bỏ xác nhận → `cho` / mở lại đối soát bị chặn / ghép tay bị chặn / tiền tháng không đổi trước và sau / hai lần nhận liên tiếp không vượt số nợ. Hỏng → viết 208 → đạt → chạy lại lần hai.
- [ ] `flow_gb.js`: role nv (tab có số đếm, danh sách theo phiếu gốc, chụp → tick → lưu, số còn nợ giảm), role ql / chu (Chờ đối soát có nhãn "Có hàng giao bù chờ xác nhận", phiếu gốc có dòng giao bù + ✓ Đúng → món đóng, phần lần đầu không có nút sửa), Kiểm soát ghi "đã nhận giao bù". Hỏng → giả lập + web → đạt 2 khung.
- [ ] Commit.

### Task 3 (Đợt 3): Hàng thừa tách phiếu — `supabase/209_hang_hoa_tach_hang_thua.sql`

**Files:** Create tệp 209, `kiem_tra/hang_hoa_tach_thua_209_cuc_bo.sql`, `kiem_tra/trinh_duyet/flow_thua.js`. Modify `giao_hang.js`, `ke_toan_hoa_don.js`, `hang_kiem_soat.js`, `nh_gia.js`, `flow_hh106.js`, `chuan_bi.sh`.

**Interfaces — Produces:**
- Cột `delivery_invoices.split_from bigint` (phiếu gốc); `delivery_lines.split_qty numeric`, `split_to bigint` (phiếu tách).
- Số hiệu lực của một dòng = `coalesce(qty_checked, qty_received, 0) − coalesce(split_qty, 0)`; mọi phép đếm lệch dùng số hiệu lực (sửa `app__nh_json`: `n_mismatch`, `n_extra`; thêm vào từng dòng `split_qty`, `split_to`; thêm vào phiếu `split_from`, `split_from_doc`, `split_to`).
- `app__nh_followups(p_inv)`: phiếu có `doc_no`, `recon_at` có, `split_from` null → dòng thừa (trong phiếu: q > `qty_invoice`; ngoài phiếu: q > 0) **không** sinh `hd_bs` mà gọi `app__nh_split(p_inv)`; phiếu có `split_from` → luật cũ.
- `app__nh_split(p_inv) → bigint`: đã có phiếu tách của `p_inv` thì trả về luôn (không tạo hai); tạo phiếu `khong_hd` / `cho_hoa_don`, `work_date` = `received_date` gốc, chép `received_by/at/date`, `deliv_path/deliv_note`, `recon_by/at` = của gốc, `receive_note` = 'Tách từ phiếu <doc_no> ngày <dd/mm>: hàng thừa'; mỗi dòng thừa → một dòng mới (`qty_received` = `qty_checked` = phần thừa, đã soát), dòng gốc ghi `split_qty` / `split_to`; chép dòng ảnh (cùng `path`) của các món đó; báo kế toán "Hàng thừa — cần ghép phiếu xuất" link `/hang-hoa/phieu-xuat`; lịch sử `tach {sang, mon:[…]}` ở gốc và `tach_tu {tu}` ở phiếu tách.
- `app_gh_recon_reopen`: phiếu tách đã có `doc_no` → chặn "Hàng thừa của phiếu này đã được kế toán ghép phiếu xuất — kế toán Bỏ ghép trước."; chưa ghép → xoá phiếu tách, xoá `split_qty` / `split_to`.
- `app_nh_delete` (Chủ) và mọi hàm trả đường dẫn tệp để xoá: bỏ các `path` còn được dòng ảnh / `deliv_path` của phiếu khác dùng.

- [ ] Bài SQL cục bộ: thừa trong phiếu (5 → 6: gốc `n_mismatch` 0, phiếu tách 1 dòng số 1), ngoài phiếu, cả hai vào một phiếu, không sinh `hd_bs`, thiếu vẫn sinh `bu`, xác nhận lại sau mở lại không tạo phiếu thứ hai, mở lại sau khi ghép bị chặn, ghép phiếu kho vào phiếu tách → tiền tháng tăng đúng `total`, phiếu tách thừa tiếp → `hd_bs` (không tách), Chủ xoá phiếu tách không trả `path` gốc còn dùng. Hỏng → 209 → đạt → lần hai.
- [ ] `flow_thua.js` + sửa `flow_hh106.js` theo luật mới; web: phiếu gốc "→ đã chuyển sang phiếu nhận không hoá đơn" (link), khung Cần ghép có nhãn "tách từ phiếu …". Đạt 2 khung.
- [ ] Commit.

### Task 4 (Đợt 4): Bỏ ghép + quản lý xoá — `supabase/210_hang_hoa_bo_ghep_xoa.sql`

**Files:** Create tệp 210, `kiem_tra/hang_hoa_bo_ghep_210_cuc_bo.sql`. Modify `ke_toan_hoa_don.js`, `giao_hang.js`, `nh_gia.js`, `flow_thua.js` (thêm ý), `chuan_bi.sh`.

**Interfaces — Produces:**
- `app_gh_unmatch(p_id bigint, p_reason text) → void` — ke_toan; phiếu phải có `matched_at` + `doc_no`; lý do bắt buộc; chặn khi `app__fin_locked(branch, work_date)`, khi có món chờ đã xử lý (`status <> 'cho'`), khi có dòng nhận bù. Kết quả: `kind 'khong_hd'`, `state 'cho_hoa_don'`, gỡ `doc_no, total, ship_at, kho_code, kho_name, ref, src_creator, matched_by, matched_at`; dòng có `qty_received > 0` (hoặc có ảnh): `qty_invoice, price, amount` = null; dòng còn lại xoá; xoá món chờ `cho`; gỡ các tệp phiếu xuất (`delivery_invoice_files`) và trả đường dẫn để web xoá — đổi kiểu trả về thành `jsonb` (mảng đường dẫn). Đặt `app.gh_reason` để trigger ghi lý do.
- `app_gh_receipt_delete(p_id bigint, p_reason text) → jsonb` (đường dẫn tệp) — doi_soat; chỉ phiếu `state = 'cho_hoa_don'`, `split_from` null; lý do bắt buộc; `app_log('hang_hoa_xoa_phieu_nhan', …)` ghi cơ sở, ngày nhận, lý do, danh sách món + số.

- [ ] Bài SQL cục bộ (điều kiện chặn, trạng thái sau bỏ ghép = trước ghép về số + ảnh, tiền tháng trở lại, nhân viên / kế toán không xoá được, thiếu lý do bị chặn, nhật ký có dòng xoá). Hỏng → 210 → đạt → lần hai.
- [ ] Web: nút "Bỏ ghép…" (kế toán, trang Xem phiếu ở Phiếu xuất), nút "Xoá phiếu nhận nhầm…" (quản lý, trang phiếu ở Đối soát, hộp ghi rõ "xoá hẳn, không khôi phục được"). Bài trình duyệt đạt 2 khung.
- [ ] Commit.

### Task 5: Chạy lại toàn bộ + tài liệu

- [ ] Chạy lại 2 khung: `flow_gh4`, `flow_gh5`, `flow_hh104`, `flow_hh106`, `flow_hh_c4`, `flow_hhnv`, `flow_ghs`, `flow_nhw`, `flow_px105`, `flow_vt106`, `flow_vt107`, `flow_ls`, `flow_gb`, `flow_thua`; 4 bài SQL cục bộ.
- [ ] Cập nhật `TINH_NANG_DA_CHOT.md` (mục 5r28 trở đi), `BAN_GIAO.md`, README bài thử; commit; đẩy nhánh; báo anh Tiến thứ tự: chạy 207 → 208 → 209 → 210 trên máy chủ rồi mới gộp giao diện.
