# Thanh chọn ngày gọn ở Duyệt theo buổi — kế hoạch

> **Người làm:** làm thẳng trong phiên (superpowers:executing-plans), anh Tiến đã dặn tự làm, duyệt một lần cuối.

**Mục tiêu:** thay ô chọn buổi dài + ô Xem ngày bằng một dòng ngày và ba nút ca, bấm ngày bật lịch tháng; hỏi lại khi đang chọn dở.

**Cách làm:** hàm thuần gộp trạng thái ở `docs/js/chon_ngay_tinh.js`; thanh + lịch + câu hỏi ở `docs/js/pages/duyet_buoi_ngay.js` (`taoNgay`); `duyet_buoi_bang.js` chỉ nối vào. Không thêm hàm máy chủ; `app_cv_thang` chỉ đọc khi mở lịch tháng (trang Duyệt theo buổi đã đọc sẵn tháng hiện tại thì dùng lại).

**Thiết kế:** `tai_lieu/superpowers/specs/2026-11-30-chon-ngay-gon-design.md` (anh duyệt 30/11: "duyệt", cả hai đề xuất).

## Ràng buộc chung
- Vùng khoá 2: không sửa hàm lưu / duyệt, không đổi dữ liệu gửi lên máy chủ; không SQL.
- Giữ `?ca=YYYY-MM-DD|Ca`, chú thích màu, bảng các cột, khung Sửa.
- 390px không tràn ngang; nút cao từ 44px trên điện thoại. Khung ẩn không dùng `hidden` trên lớp có `display`.
- Không tên thật trong mã / bài thử. Bài thử cũ chỉ đổi cách chọn buổi, không bỏ ý kiểm tra nào.

## Cần để ý (không nằm thẳng trong thiết kế)
1. Bấm nhanh hai lần khi mạng chậm → hiện buổi bấm sau cùng.
2. Đọc lịch tháng lỗi → báo một dòng, thanh vẫn dùng được, ngày vẫn bấm được.
3. Đang chọn dở mà bấm đúng ca đang xem → không hỏi, không vẽ lại (không mất lựa chọn).
4. Chọn rồi bỏ chọn về như cũ → không coi là chọn dở.
5. Lịch mở trên máy tính không bị cắt bởi khung cuộn của bảng (`#db-x2`, `#cd-x2` có overflow-x:auto).

## Việc 1: hàm thuần
**Tệp:** tạo `docs/js/chon_ngay_tinh.js`, thử `kiem_tra/chon_ngay_tinh.mjs`.
**Đưa ra:**
- `gomCa({ cho, xong, thang, ngay, cs }) → Map('YYYY-MM-DD|Ca' → { c, n })`, `c` ∈ `d c x k`. `cho` / `xong`: dòng `{ id, date, shift, branch_id }`; `thang`: dòng app_cv_thang; `ngay`: `{ date, ros, gio }` của ngày đang xem (đã có sẵn) hoặc null. Chờ + không giờ sai = `c`; giờ sai = `d` (vẫn đếm n nếu chờ); xong = `x`; còn lại `k`. `thang` ghi còn chờ nhưng không nằm trong `cho` (vừa duyệt) → `x` nếu ở `xong`, không thì `k`. Ngày đang xem: giờ sai lấy theo `ngay.gio`, không theo `thang`.
- `caCua(M, d, s) → { c, n }` (không có thì `{ c: 't', n: 0 }`), `ngayCua(M, d)`, `ngayCho(M) → [d…]`, `gan(M, d) → { truoc, sau }`, `vaoCa(M, d, s0) → s`, `thangKhac(M, th) → [['YYYY-MM', n]…]`, `oLich(th) → { dau, cuoi }` (dau = số ô trống, tuần bắt đầu T2), `thuNgay(d, nay) → 'T2, 30/11'` (khác năm thì thêm năm).
- [ ] Viết bài thử, chạy `jsc -m` thấy hỏng → viết hàm → đạt → lưu.

## Việc 2: thanh, lịch, nối vào bảng
**Tệp:** tạo `docs/js/pages/duyet_buoi_ngay.js`; sửa `duyet_buoi_bang.js` (gnav trong `boardHtml`, nơi đổi `gcur`, `leave`, `refreshCa`), `duyet_buoi.js` (truyền `thang: { [V.thang]: V._thang }`); bài thử `kiem_tra/trinh_duyet/flow_cn.js`, giúp chọn buổi `chon_buoi.js`, `chuan_bi.sh`.
**Đưa ra:** `NGAY_CSS`, `taoNgay({ M, cs, owner, cur, docThang, di }) → { html(), bind(list), ve(), dong() }`. Dấu cho bài thử: `.cnb[data-ca]`, `[data-cnca]`, `[data-cndi]`, `[data-cnmo]`, `.cnb-lich`, `[data-cnd]`, `[data-cnth]`, `.cnb-hoi`, `[data-cnhoi="o|bo"]`, `.cnb-con`.
- [ ] `flow_cn` (chu / qlt / ql, máy tính + điện thoại), các ý: không còn `#x2p-g`, `#x2p-d`; ba nút đúng số / màu; bấm ca đổi bảng; lịch mở / đóng (nút, Esc, bấm ngoài), đúng ngày vàng / đỏ / xanh / xám, ngày chưa tới khoá, dòng tháng khác, đổi tháng đọc `app_cv_thang` đúng một lần; lỗi đọc tháng (ý 2); ◀ ▶ theo ngày chờ, mờ ở hai đầu; lọc quán; duyệt một ca → số nút + tổng đổi, duyệt hết → sang buổi kế; không tràn ngang; hàng cuối của lịch bấm tới được (`elementFromPoint`, ý 5); trang Yêu cầu duyệt có thanh; quản lý cơ sở không có.
- [ ] Chạy thấy hỏng → viết mã → đạt → lưu.

## Việc 3: hỏi khi đang chọn dở
**Tệp:** `duyet_buoi_bang.js` (ảnh chụp giá trị mỗi thẻ lúc gắn, `dangDo()`), `duyet_buoi_ngay.js` (khung hỏi).
- Thẻ: so giá trị hiện tại với lúc gắn (lý do, người thay, tên ngoài, giờ, x2, từng dòng); lưu xong thì chụp lại. Khung Sửa / Ghép phiếu chi: coi là dở khi khung còn mở và đã gõ / bấm gì trong khung ngoài nút Đóng.
- Câu: "Ca này đang chọn dở, chưa lưu." hai nút "Ở lại" / "Bỏ và chuyển".
- [ ] Thêm ý vào `flow_cn`: hỏi với nút ca / ▶ / ngày trong lịch; Ở lại giữ lựa chọn; Bỏ và chuyển sang đúng nơi; ý 3, ý 4; khung Sửa mở mà chưa gõ → không hỏi, gõ rồi → hỏi; lưu một người xong → không hỏi. Hỏng → làm → đạt → lưu.

## Việc 4: bài thử cũ, sổ, kiểm tra cả vùng khoá
- [ ] Đổi cách chọn buổi ở `flow_ccd2`, `flow_ccd3`, `flow_ccd4`, `flow_db229`, `flow_dl231`, `flow_qt227` sang `chon_buoi.js`.
- [ ] Thử đột biến: cố ý làm hỏng từng nhánh của hàm thuần và câu hỏi, bài thử phải bắt được.
- [ ] Chạy `flow_cn, db229, dl231, dcs232, tm233, x2p, ccd, ccd2–4, qt227` (chu / qlt / ql × 2 khung) và `jsc -m` các tệp thuần.
- [ ] Cập nhật `TINH_NANG_DA_CHOT.md` mục 5q, `BAN_GIAO.md`, README bài thử. Soát tên thật. Chụp ảnh trang thật gửi anh. Chưa đẩy, chưa đổi `version.json`.
