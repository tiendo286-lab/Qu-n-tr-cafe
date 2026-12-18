# Hàng giao bù: kế toán chốt số cuối — kế hoạch làm (18/12/2026)

**Mục tiêu:** số hàng giao bù chỉ trừ nợ kho khi kế toán chốt; quản lý xác nhận chỉ là đề xuất.
**Thiết kế:** `tai_lieu/superpowers/specs/2026-12-18-giao-bu-ke-toan-chot-design.md` (anh Tiến chốt 18/12).
**Cách làm:** một tệp máy chủ mới (số = max app_migrations + 1, dự kiến 322) + sửa giao diện trang Hàng hoá, trang phiếu (khung giao bù của quản lý), lịch sử, máy chủ giả lập.

## Luật chung
- Tệp SQL chạy lại nhiều lần không lỗi; dòng cuối ghi `app_migrations`. Hàm thay thế lấy bản đang chạy (bản sao hh319 = máy chủ thật sau 321) — trước khi chạy thật so md5 `pg_get_functiondef` thật ↔ bản sao.
- Không đổi tiền, trả kho, Kiểm soát. Không đụng vùng khoá tiền đối soát ca / lương.
- Chữ hiện cho người dùng: tiếng Việt đơn giản.

## Việc 1 — máy chủ (tệp 322) + bài thử bản sao
Bài thử: `kiem_tra/giao_bu_kt_322_ban_sao.sql` (khối tự hoàn tác, in ĐẠT / HỎNG), chạy trên bản sao trước (RED) rồi sau khi áp tệp (GREEN).
Ý thử: K1 quản lý xác nhận → món thiếu vẫn chờ; K2 kế toán chốt khi quản lý chưa xác nhận → chặn; K3 không phải kế toán → chặn; K4 số khác không ghi chú → chặn; K5 quá số còn nợ → chặn; K6 kế toán chốt đủ → món thiếu xong; K7 quản lý Bỏ / sửa sau khi kế toán chốt → chặn; K8 xoá lần nhận đã chốt → chặn; K9 đã tích Nhập kho IVT → bỏ chốt bị chặn, bỏ tích rồi bỏ chốt được → món thiếu chờ lại; K10 nhân viên được báo khi số kế toán khác số mình ghi, quản lý đếm khác thì không báo nữa; K11 `app__nh_json` có `thieu[].items` + `cho_kt`; K12 `app_gh_bu_of` có số kế toán.
Máy chủ:
- `delivery_bu_items` + `kt_qty numeric, kt_note text, kt_by bigint, kt_at text`.
- `app__gh_bu_got` = tổng `coalesce(kt_qty, qty_checked, qty)`; `app__gh_bu_sync` cộng `kt_qty` của lần đã chốt.
- `app_gh_bu_check` / `app_gh_bu_uncheck`: chặn khi `kt_at`; bỏ báo nhân viên; `others` theo công thức mới.
- Mới `app_gh_bu_kt_chon(p_item bigint, p_qty numeric, p_note text, p_bo boolean default false) returns jsonb` — quyền `ke_toan`; cần quản lý xác nhận; số khác số quản lý thì bắt ghi chú; hàng bù tính từ hàng thừa chỉ chốt đúng số đó; không quá số còn nợ; bỏ chốt bị chặn khi phiếu gốc đã tích Nhập kho IVT; ghi lịch sử `bu_kt` / `bu_kt_bo`; báo nhân viên khi số chốt khác số nhân viên ghi.
- `app__gh_bu_link_guard`: chặn XOÁ lần nhận bù đã kế toán chốt (mọi đường: mở lại phiếu hàng thừa, gỡ phần bù, xoá ảnh).
- `app__nh_json` mục `thieu`: thêm `cho_kt` và `items[]` (id, nv, ql, ql_note, ql_by, ql_at, kt, kt_note, kt_by, kt_at, by, at, path, tu_thua).
- `app_gh_bu_of`: thêm `kt_qty, kt_note, kt_by, kt_at` từng lần nhận.

## Việc 2 — giao diện + máy chủ giả lập
- `kiem_tra/trinh_duyet/nh_gia.js`: cùng luật như trên.
- `docs/js/hang_ivt_tinh.js`: `dongCon` Hàng thiếu 4 bước (… → Kế toán chốt), chờ Kế toán "chốt số hàng giao bù"; dòng "Đang chờ" của phiếu: còn nợ → Kho tổng, có lần chờ quản lý → Quản lý, có lần chờ kế toán → Kế toán (vào Việc của tôi). Bài `kiem_tra/hang_ivt_tinh.mjs` thêm ca 4 bước.
- `docs/js/pages/hang_ivt.js` `con()`: từng lần nhận bù (ảnh, nhân viên ghi, quản lý thấy + ghi chú, số kế toán chốt); kế toán thấy nút Theo nhân viên / Theo quản lý / Số khác… / Bỏ chốt; vai khác chỉ xem.
- `docs/js/pages/giao_hang.js`: khung giao bù của quản lý — câu hộp "kế toán xem rồi chốt số cuối", hiện "Kế toán đã chốt N", ẩn nút Bỏ khi kế toán đã chốt, nhãn "chờ kế toán chốt".
- `docs/js/hang_lich_su.js`: dòng `bu_kt`, `bu_kt_bo`.
- Bài trình duyệt: `flow_gb` sửa theo luật mới; mới `flow_bukt` (kế toán chốt trên trang Hàng hoá; quản lý không thấy nút; 390px không tràn).

## Việc 3 — đưa lên
Chạy cả bộ bài thử → soát tên thật → chạy thử tự hoàn tác trên máy chủ thật → chạy thật tệp 322 → `dua_len.sh` → kiểm web thật → cập nhật TINH_NANG_DA_CHOT (5r28i), BAN_GIAO, ghi nhớ.
