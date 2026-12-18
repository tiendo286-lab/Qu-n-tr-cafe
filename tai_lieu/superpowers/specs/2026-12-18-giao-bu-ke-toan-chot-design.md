# Hàng giao bù: kế toán chốt số cuối — thiết kế ngắn (18/12/2026)

## Vì sao
Anh Tiến 18/12: hàng giao bù "kế toán duyệt lại giống hàng thường". Hiện quản lý bấm Đúng / ghi số khác là web trừ nợ kho luôn (`app_gh_bu_check` → `app__gh_bu_sync`), kế toán không xem lại — khác hàng về bình thường (quản lý chỉ đề xuất, kế toán chọn số cuối ở bước ④, tệp 318).
Số thật 18/12: chưa có lần nhận bù nào trên web (`delivery_bu_items` = 0); 15 lần "chờ giao bù" thì 14 huỷ, 1 kế toán tự xử lý → không có dữ liệu cũ phải chuyển.

## Anh đã chọn (18/12, ô bấm)
- Kế toán duyệt lại số giao bù: **làm ngay** (đã biết chưa từng dùng).
- **Duyệt hết** — kể cả món quản lý bấm Đúng (giống hàng thường).
- Duyệt ở **trang Hàng hoá**, dòng "Hàng thiếu" dưới phiếu gốc.

## Luồng mới
1. Nhân viên nhận bù — như cũ (ảnh + số).
2. Quản lý xem ảnh — như cũ ("✓ Đúng" / "Sai — tôi thấy là…"), nhưng số quản lý **chỉ là đề xuất, chưa trừ nợ kho**.
3. **Kế toán chốt** (mới): dòng "Hàng thiếu" hiện từng lần nhận bù — kho còn nợ · nhân viên ghi · quản lý thấy (+ ghi chú) · ảnh; nút "Theo nhân viên" / "Theo quản lý" / "Số khác…" (khác số hiện tại thì bắt buộc ghi chú). Chỉ số kế toán chốt mới trừ vào phần kho còn nợ; đủ thì món thiếu xong → phiếu sang ⑤ Nhập kho IVT (`app_ivt_nhap` vẫn chặn khi còn món thiếu chờ).
4. Dòng "Hàng thiếu" 4 bước: Kho mang sang → Nhận + ảnh → Quản lý xác nhận → **Kế toán chốt**. "Đang chờ Kế toán: chốt số hàng giao bù" → vào "Việc của tôi" của kế toán.
5. Quyền theo bước (giống tệp 318): nhân viên sửa / xoá lần nhận bù tới khi quản lý xác nhận; quản lý bỏ xác nhận tới khi kế toán chốt; kế toán bỏ chốt tới khi tích "Đã nhập kho IVT" (đã tích thì bỏ tích trước).
6. Nhân viên được báo khi **số kế toán chốt** khác số mình ghi (thay cho lúc quản lý đếm khác).
7. Lịch sử phiếu thêm "Kế toán chốt giao bù …"; hộp giao bù của quản lý đổi câu "số này dùng luôn…" thành "kế toán xem rồi chọn số cuối".

## Máy chủ (tệp mới)
- `delivery_bu_items` thêm `kt_qty`, `kt_note`, `kt_by`, `kt_at`.
- `app__gh_bu_sync`: cộng `kt_qty` của lần đã kế toán chốt (thay `qty_checked` của lần quản lý xác nhận).
- `app__gh_bu_got` (chặn nhận quá số nợ): `coalesce(kt_qty, qty_checked, qty)`.
- `app_gh_bu_check` / `app_gh_bu_uncheck`: chặn khi kế toán đã chốt; bỏ báo nhân viên ở đây.
- Hàm mới `app_gh_bu_kt_chon(p_item, p_qty, p_note, p_bo)` — quyền kế toán; cần quản lý đã xác nhận; chặn khi phiếu gốc đã tích "Đã nhập kho IVT".
- `app__nh_json` mục `thieu`: thêm từng lần nhận bù (số nhân viên, số quản lý + ghi chú, số kế toán, ảnh, ai / lúc) và `cho_kt`.
- Các hàm khác đọc `delivery_bu_items` (khoá phiếu, Kiểm soát, xoá, ghép tên…) dò lại một lượt.

## Không làm / để ngỏ
- Không đổi phần Kiểm soát (kế toán huỷ / xử lý khác) — giữ như cũ.
- Không đổi tiền, không đổi trả kho; chỉ đổi thời điểm "kho hết nợ món thiếu".
- Bài thử: SQL bản sao (luồng + quyền + chặn), trình duyệt (kế toán chốt trên trang Hàng hoá; quản lý / nhân viên không thấy nút), máy tính + 390px.
