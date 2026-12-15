# Mở ca đầu giờ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (anh Tiến: làm inline, tiết kiệm). Steps use checkbox (`- [ ]`).

**Goal:** Màn Mở ca: chờ ca trước gửi phiếu → xem việc tồn đọng + kiểm từng khách nợ (Khách còn ngồi / Không thấy khách) → Mở ca → trang Mở ca thành công để chụp nộp HRM; quản lý thấy nhãn ở trang Chốt ca.

**Architecture:** Hai bảng mới (`ca_mo`, `ca_no_nhan`) + 3 hàm `app_ca_mo_*` trong tệp SQL mới; không sửa hàm đang chạy. Trang web mới `pages/mo_ca.js` (`#/ca/mo?id=`), cửa vào ở `phieu_ca.js`, nhãn ở `pages/chot_ca.js`. Máy chủ giả trong `ca_gia.js`.

**Tech Stack:** PL/pgSQL (Supabase), JS thuần, Playwright bài thử.

**Spec:** `tai_lieu/superpowers/specs/2026-12-15-mo-ca-dau-gio-design.md`

## Global Constraints
- Không sửa `app_ca_get`, phần tiền phiếu chốt ca, `app_ca_save`; không thông báo.
- Khách nợ = `shift_debts` của cơ sở, `coalesce(grp,'khach') = 'khach'`, `closed_at is null`, ghi trước ca này (hoặc quản lý ghi ngoài ca).
- Ca đang chịu một khoản = lần tích `ngoi` của phiếu xếp sau cùng; không có thì phiếu ghi nợ (`report_id`); null = "Quản lý ghi ngoài ca".
- Ca trước = ca chuỗi (`app__ca_chain`) bật ở cơ sở (`app__bs_ngay`) liền trước cùng ngày; ca đầu → ca chuỗi cuối hôm trước. Chưa `hoan_thanh` → chờ. Không có phiếu → mở được, ghi "Ca trước không có phiếu".
- Bắt buộc mở ca (cửa phiếu): phiếu `dang_chot`, `work_date >= '2026-12-16'` và `>= hôm qua`, chưa mở, ca trước đã gửi. Ca trước chưa gửi thì vẫn vào phiếu được (tránh kẹt — em tự quyết).
- "Mở muộn" = mở sau `greatest(giờ bắt đầu ca, giờ ca trước gửi phiếu) + 30 phút` (em tự quyết).
- Bắt buộc tên / bàn khi ghi nợ: web đã có (`chot_ca_moi.js:511`) — không làm thêm.
- Bảng mới không cấp quyền anon / authenticated; tệp cuối ghi `app_migrations`; số tệp xem sổ ngay trước khi chạy.

## Review Focus
- Hai người cùng bấm Mở ca: chỉ một bản ghi, người sau thấy trang thành công của người trước.
- Khoản nợ được thu / xoá giữa lúc xem và bấm: máy chủ báo "Danh sách khách nợ đã đổi, tải lại".
- Ca Sáng: ca trước là ca Tối hôm trước (không phải null).
- Bài thử cũ mở `/ca/phieu` không bị chuyển sang Mở ca (máy giả chỉ bật khi `window.__MOCA`).
- 390px không tràn ngang ở màn Mở ca và trang thành công.

---

### Task 1: Máy chủ — tệp `309_mo_ca_dau_gio.sql`
**Files:** Create `supabase/309_mo_ca_dau_gio.sql`, `kiem_tra/mo_ca_309_ban_sao.sql`
**Produces:**
- `app_ca_mo_xem(p_report bigint) → jsonb` `{report:{id,branch_id,branch_code,work_date,shift,start_time,end_time,status}, truoc:{id,shift,work_date,status,completed_at}|null, cho:bool, bat_buoc:bool, viec:[{id,content,from_date,from_shift,created_by_name}], no:[{id,table_name,amount,kind,from_date,from_shift,chiu_report,chiu_label,truoc_kind}], mo:{opened_by_name,opened_at,muon,truoc_note}|null, nhan:[{debt_id,kind,table_name,amount,chiu_label,closed}]}`
- `app_ca_mo(p_report bigint, p_nhan jsonb) → jsonb` (= `app_ca_mo_xem` sau khi ghi). `p_nhan` = `[{debt_id, kind:'ngoi'|'khong'}]`.
- `app_ca_mo_ngay(p_date text, p_branch bigint default null) → jsonb` `{tu:'2026-12-16', ds:[{report_id,branch_id,shift,opened_at,opened_by_name,muon,n_khong,cho}]}`.
- [ ] Viết bài thử `kiem_tra/mo_ca_309_ban_sao.sql` (đóng vai nhân viên trên bản sao): chờ khi ca trước `dang_chot`; mở được khi ca trước `hoan_thanh`; thiếu tích → lỗi; tích sai khoản → lỗi; mở lần 2 không đổi giờ; ca Sáng lấy ca Tối hôm trước; `chiu_label` đổi sau tích `ngoi`; `app_ca_mo_ngay` trả `n_khong`.
- [ ] Chạy trên bản sao trước khi có tệp → lỗi "function does not exist".
- [ ] Viết tệp 309, chạy trên bản sao, chạy bài thử → ĐẠT.
- [ ] Commit.

### Task 2: Máy giả + trang `#/ca/mo`
**Files:** Modify `kiem_tra/trinh_duyet/ca_gia.js`, `docs/js/app.js` (PAGES `'/ca/mo': 'mo_ca'`); Create `docs/js/pages/mo_ca.js`, `kiem_tra/trinh_duyet/flow_mo309.js`; Modify `kiem_tra/trinh_duyet/chuan_bi.sh` (chép bài).
- Máy giả: 3 hàm như Task 1; `bat_buoc` / `tu` chỉ bật khi `window.__MOCA`.
- Trang: theo ảnh mẫu 15/12 (chờ · kiểm · thành công); chờ thì tự đọc lại mỗi 20 giây; nút Mở ca khoá tới khi chọn hết; thành công ẩn `.tabbar`, nút "Vào phiếu chốt ca".
- [ ] Bài `flow_mo309` (nv / ql / chu, máy tính + `--phone`): chờ → ca trước gửi → hiện danh sách; nút khoá khi thiếu; mở → trang thành công có tên + nhãn chịu; mở lại trang vẫn thành công; không tràn ngang.
- [ ] Chạy → hỏng (chưa có trang). Viết mã. Chạy → ĐẠT. Commit.

### Task 3: Cửa vào phiếu + nhãn trang Chốt ca
**Files:** Modify `docs/js/pages/phieu_ca.js` (trước `renderNew`: gọi `app_ca_mo_xem`, `bat_buoc && !mo && !cho` → `go('/ca/mo?id=')`; lỗi gọi hàm thì bỏ qua), `docs/js/pages/chot_ca.js` (`app_ca_mo_ngay` → nhãn trên thẻ: "Mở ca HH:MM · tên", "Mở muộn …", "N khoản không thấy khách", "Chưa mở ca" / "Chờ ca trước gửi phiếu"; nút thẻ "Mở ca" khi bắt buộc mà chưa mở).
- [ ] Thêm ý vào `flow_mo309`: vào phiếu khi chưa mở → chuyển sang Mở ca; nhãn thẻ đúng cho nv và ql.
- [ ] Chạy → hỏng; viết; chạy → ĐẠT; chạy lại `flow_cc241`, `flow_ccn`, `flow_cm`, `flow_bg244`, bộ vùng khoá tiền (máy tính + 390px) → như trên main. Commit.

### Đợt 2 (sau khi anh duyệt cách nối): quản lý xử lý "Không thấy khách" / "Không đòi được"
Nối vào Xử lý lệch đang có (vùng khoá tiền + lương) — dò luồng, báo anh cách nối trước khi viết.
