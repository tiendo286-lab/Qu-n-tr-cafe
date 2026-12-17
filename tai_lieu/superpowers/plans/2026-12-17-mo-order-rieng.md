# Mở order lại cho người được chọn — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người có quyền "Sửa order sau hạn" tích nhân viên ngay trong bảng Order lịch làm rồi mở order riêng cho họ tới một giờ đã chọn; người được mở tự order lại, người khác vẫn khoá.

**Architecture:** Một bảng `order_mo_rieng` (mỗi tuần × nhân viên một dòng, có hạn). Máy chủ là nơi quyết định: `app_submit_order` bỏ qua 3 cửa chặn khi người gọi có dòng còn hiệu lực; `app_order_window` trả thêm trường `rieng` cho chính người gọi. Web chỉ hiển thị theo đó.

**Tech Stack:** PL/pgSQL (Supabase), JavaScript thuần trong `docs/js`, bài thử `kiem_tra/trinh_duyet` (Supabase giả lập `sb_gia.js`), bản sao máy chủ trên Mac (`~/Milano_tien_ich/ban_sao`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-17-mo-order-rieng-design.md` · mẫu anh Tiến duyệt 17/12: bản 2 (ô tích trong bảng).

## Global Constraints

- Quyền: chỉ `sua_order_sau_han`; không thêm quyền mới. Bảng mới không cấp quyền cho `anon` / `authenticated`.
- Trạng thái tuần `ĐÃ CHỐT` → không mở được, dòng mở riêng hết hiệu lực. `ĐANG XẾP`, `ĐANG CHỈNH SỬA`, chưa xếp → mở được.
- Hạn: sau giờ hiện tại (giờ VN) và trước 00:00 Thứ Hai của tuần được order.
- Tệp SQL chạy lại nhiều lần không lỗi; dòng cuối ghi `app_migrations`. Số tệp lấy ngay trước khi chạy thật.
- Không tên nhân viên thật trong mã / bài thử. Không đụng vùng khoá tiền / lương.
- Chữ trên web: nút `Mở order cho N người đã tích`, nhãn `Mở riêng tới <giờ>`, nút `Đóng`, dòng nhân viên `Bạn được mở lại order tới <giờ>`, thông báo `Bạn được mở lại order tuần <tuần> tới <giờ>. Vào Order lịch làm để chọn ca.`

## Review Focus

1. Người được mở nhưng tuần vừa bị chốt lịch trong lúc họ đang sửa → gửi phải bị từ chối với lời rõ ràng (Task 1, bài SQL).
2. Hạn riêng hết đúng lúc trang nhân viên đang mở → gửi bị từ chối, trang không mất các ô đã chọn (đường lỗi sẵn có UI-09; Task 3 kiểm).
3. Quản lý là nhân viên, tự được mở riêng → trang quản lý không đổi trạng thái "Đã hết hạn" (trường `rieng` tách riêng; Task 2 kiểm).
4. Mở lại cho người đang được mở → đổi hạn, không sinh dòng thứ hai (Task 1).
5. Tích người rồi đổi bộ lọc → người bị ẩn vẫn nằm trong danh sách đã tích, số trên nút đúng (Task 2).

---

### Task 1: Máy chủ — tệp `supabase/NNN_mo_order_rieng.sql`

**Files:** Create `supabase/NNN_mo_order_rieng.sql`, `kiem_tra/mo_order_rieng_cuc_bo.sql`.

**Interfaces (Produces):**
- Bảng `order_mo_rieng(week_id bigint, employee_id bigint, close_at timestamp, opened_by bigint, opened_at timestamp, closed_at timestamp, primary key (week_id, employee_id))` — giờ VN như `vn_now()`.
- `app__order_rieng(p_week bigint, p_emp bigint) returns timestamp` — hạn còn hiệu lực (chưa đóng, chưa hết giờ, tuần chưa `ĐÃ CHỐT`), không thì NULL.
- `app_order_mo_rieng(p_week bigint, p_emps bigint[], p_close text) returns jsonb` → `{n, close_text}`; upsert, gửi thông báo, `app_log('mo_order_rieng', …)`.
- `app_order_dong_rieng(p_week bigint, p_emp bigint) returns boolean`.
- `app_order_mo_rieng_ds(p_week bigint) returns jsonb` → mảng `{employee_id, close, close_text}` còn hiệu lực; quyền `xem_tat_ca`.
- `app_order_window` thêm khoá `rieng`: `{close, close_text}` hoặc không có.
- `app_submit_order`: có `app__order_rieng` → bỏ qua chặn giờ, chặn đã xếp lịch, chặn đã gửi; tuần đã xếp thì mỗi ô ĐỔI gọi `app__sync_order_change(p_week, emp, weekday, shift, status)`; `close_text` trả về là hạn riêng.

- [ ] Viết `kiem_tra/mo_order_rieng_cuc_bo.sql` (khối DO tự hoàn tác, in `REPORT>>`): (a) không quyền → mở bị từ chối; (b) hạn quá khứ / sau đầu tuần → từ chối; (c) người được mở gửi được sau hạn chung; (d) người khác vẫn bị chặn; (e) tuần `ĐANG XẾP` người được mở vẫn gửi được; (f) tuần `ĐÃ CHỐT` → mở bị từ chối và người đang mở bị chặn; (g) sau `app_order_dong_rieng` bị chặn; (h) mở lần hai → vẫn 1 dòng, hạn mới; (i) `app_order_window` của người được mở có `rieng`, của người khác không.
- [ ] Chạy trên bản sao máy chủ: hỏng vì chưa có hàm.
- [ ] Viết tệp SQL: lấy thân `app_submit_order`, `app_order_window` bằng `pg_get_functiondef` rồi sửa; cách gửi thông báo chép theo hàm đang gửi thông báo cho một nhân viên.
- [ ] Chạy tệp + bài thử trên bản sao: 9 ý đạt. Chạy tệp lần hai: không lỗi.
- [ ] Commit.

### Task 2: Trang quản lý — `docs/js/pages/order_ql.js`

**Files:** Modify `docs/js/pages/order_ql.js`, `kiem_tra/trinh_duyet/sb_gia.js`; Create `kiem_tra/trinh_duyet/flow_morieng.js`.

**Interfaces:** Consumes các hàm Task 1. Produces các móc cho bài thử: ô tích `.mr-ck[data-e]`, ô tích tất cả `#mr-all`, nút `#mr-open`, hộp `#mr-dlg` (nút chọn hạn `[data-han="2h"|"today"|"other"]`, ô `#mr-at` kiểu datetime-local, nút `#mr-ok`), nhãn `.mr-pill[data-e]`, nút đóng `.mr-close[data-e]`.

- [ ] Giả lập `sb_gia.js`: bộ nhớ `MR` (Map employee_id → close); `app_order_mo_rieng` / `_dong_rieng` / `_ds`; `app_order_window` trả `rieng` khi URL có `morieng=1` (vai nhân viên).
- [ ] Viết `flow_morieng.js` vai `chu`: tuần đã hết hạn → có cột ô tích và nút mờ; tích 2 người → nút ghi "2 người"; đổi bộ lọc → số vẫn 2; bấm → hộp chỉ hỏi giờ; chọn "thêm 2 giờ" → gọi `app_order_mo_rieng` với 2 mã + hạn; sau đó 2 nhãn `.mr-pill`; bấm `.mr-close` → gọi `app_order_dong_rieng`, nhãn mất; không tràn ngang. Vai không có quyền sửa: không có cột tích, không có nút.
- [ ] Chạy: hỏng.
- [ ] Làm giao diện: cột tích dính đầu bảng (máy tính), ô tích trong mỗi dòng `mo-row` (điện thoại), cùng một tập `picked`; hiện khi `canEdit` và (`win.state === 'da_dong'` hoặc tuần đã bắt đầu xếp) và tuần chưa `ST_CHOT`. Hạn "thêm 2 giờ" = giờ VN hiện tại + 2 giờ; "hết hôm nay" = 23:59 hôm nay; cả hai cắt về trước 00:00 Thứ Hai đầu tuần.
- [ ] Chạy máy tính + 390px: đạt. Commit.

### Task 3: Trang nhân viên — `docs/js/pages/order_nv.js`

**Interfaces:** Consumes `win.rieng`. Produces dòng `#od-rieng`.

- [ ] Thêm vào `flow_morieng.js` vai nhân viên: `morieng=1` → có `#od-rieng`, ô bấm được, bấm gửi gọi `app_submit_order`; không có `morieng` → "Đã hết hạn", ô khoá.
- [ ] Chạy: hỏng.
- [ ] Trong `render`: có `win0.rieng` → `win = { ...win0, state: 'dang_mo', close: rieng.close, close_text: rieng.close_text, rieng: true }` (bỏ qua nhánh `cl`); `orderView` / `orderMount`: `rieng` thì không `locked`, hiện `#od-rieng`.
- [ ] Chạy 2 khung: đạt. Chạy lại `flow_orderme`, `flow_ocfg`, `flow2`: đạt. Commit.

### Task 4: Đưa lên

- [ ] `git fetch`, ghép `origin/main`, xem sổ tệp → chốt số tệp; `thu_sql.sh` trên máy chủ thật (tự hoàn tác) → chạy thật.
- [ ] Cập nhật `TINH_NANG_DA_CHOT.md` (mục Order), `BAN_GIAO.md`; soát tên thật; `dua_len.sh` (số bản, `app_releases`); mở web thật kiểm tra.
