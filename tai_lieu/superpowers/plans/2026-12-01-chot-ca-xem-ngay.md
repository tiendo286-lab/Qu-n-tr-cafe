# Chốt ca xem từng ngày — kế hoạch

> **Người làm:** làm thẳng trong phiên (superpowers:executing-plans), anh Tiến đã dặn tự làm, duyệt một lần cuối.

**Mục tiêu:** trang Chốt ca hiện một ngày (ba thẻ ca của một quán, hoặc bảng quán × ca), chọn ngày bằng thanh và lịch tháng; bỏ bảng tuần.

**Cách làm:** máy chủ thêm một hàm đọc `app_ca_lich`; hàm thuần ở `docs/js/chot_ca_ngay_tinh.js`; `pages/chot_ca.js` viết lại `render`, giữ các hàm trang khác nhập. Thẻ và ô vẫn là `.cw-c[data-b][data-s][data-d][data-id]` nên đường bấm không đổi.

**Thiết kế:** `tai_lieu/superpowers/specs/2026-12-01-chot-ca-xem-ngay-design.md` (anh: "duyệt a").

## Ràng buộc chung
- Không đổi luật chốt ca / đối soát / tiền / quyền; không sửa hàm máy chủ đang chạy. Tệp SQL chạy lại nhiều lần được, dòng cuối ghi `app_migrations`. Máy chủ trước, web sau; hỏi anh mới chạy thật.
- Máy chủ chưa có hàm thì trang vẫn chạy: không dòng nhắc, lịch không màu, ô thiếu phiếu đỏ như cũ.
- 390px không tràn ngang, nút cao từ 44px. Không tên thật.

## Cần để ý
1. 00:30: hôm qua còn ca dở → mở hôm qua; hôm qua xong hết → hôm nay; có `?ngay=` thì theo đường dẫn.
2. `?ngay=` ngày mai / sai dạng / trước 01/11/2026 → kẹp về khoảng hợp lệ, không trắng trang.
3. Quán không có ca nào bật, quán đã nhớ không còn → về quán đầu.
4. Đầu tháng: dòng nhắc và lịch vẫn thấy phiếu dở cuối tháng trước.
5. Mạng chậm, bấm ◀ liền hai lần → đúng ngày (đi bằng đường dẫn nên mỗi lần một ngày).

## Việc 1: hàm thuần `chot_ca_ngay_tinh.js` + `kiem_tra/chot_ca_ngay_tinh.mjs`
- `START = '2026-11-01'`, `kepNgay(d, today)`, `ngayMo({ ngay, tuan, today, gio, dang })` → `{ day, quaDem }` (`dang` = hôm qua quán đang xem còn ca dở).
- `khoang(day, today)` → `[[từ, đến]…]` cần đọc để biết quán chưa dùng và phiếu dở 7 ngày.
- `soPhieu(L)` → `{ coNgay: Map(quán → Set ngày), o: Map('quán|ngày|ca' → dòng) }`; `chuaDung(Set ngày, d, today)` → đúng khi `d` nằm trong khoảng ≥ 7 ngày liền không phiếu (chặn ở START và hôm nay).
- `loaiO(dòng | null, { d, today, chua })` → `miss | none | dang | ok | done | hold | wait | kt` (`done…` khi dòng có `q`); `mauNgay(loại[])`, `chuaXong(loại[])`.
- `phieuDo({ quan: [{ id, code, ca: [tên] }], S, today, boNgay })` → phiếu đang chốt / thiếu của 7 ngày trước hôm nay, mới nhất trước.
- [ ] Bài thử hỏng → viết → đạt → đột biến → lưu.

## Việc 2: máy chủ `236_chot_ca_lich.sql` + `kiem_tra/chot_ca_lich_236_cuc_bo.sql`
- `app_ca_lich(p_from text, p_to text, p_branch bigint default null) returns jsonb`: `app__need('chot_ca')`; sai dạng ngày, ngược, quá 93 ngày → báo lỗi; mỗi dòng `{ id, b, d, s, st, rc, q, ds }`; `q` = `app__stc_can(quán)`; `ds` = `app__ca_ds_row(id, true)` chỉ khi `q`, đã gửi, `rc` khác `hoan_thanh`.
- Bài thử: nhân viên không có `ds`, `q` sai; Chủ có; quản lý chỉ quán được giao; anon / người không quyền bị chặn; lọc quán; giới hạn khoảng; chạy tệp hai lần.
- [ ] Hỏng → viết → đạt → lưu.

## Việc 3: trang
- `pages/chot_ca.js`: thanh, ba thẻ, Tất cả, dòng nhắc, lịch, khách nợ trong ngày, Chú thích. Giả lập `app_ca_lich` ở `stc_gia.js`. Câu chữ ở `doi_soat_moi.js`.
- [ ] `flow_ccn` hỏng → viết → đạt (chu / qlt / ql / ql2 / kt / nv × 2 khung, các mốc giờ) → đột biến → lưu.

## Việc 4: bài thử cũ, vùng khoá, sổ
- [ ] Sửa `flow_cw76`, `flow_dsca`, `flow_stc1`, `flow_ds168`, `flow_gdnv`. So kết quả với bản cũ, bài nào hỏng sẵn thì ghi rõ.
- [ ] Chạy bộ vùng khoá tiền + `flow_cm`, `flow_gio235`, `flow_cm182`.
- [ ] TINH_NANG (5r12 và mục mới), BAN_GIAO, README; soát tên thật; ảnh; chạy thử tự hoàn tác trên máy chủ thật rồi hỏi anh.
