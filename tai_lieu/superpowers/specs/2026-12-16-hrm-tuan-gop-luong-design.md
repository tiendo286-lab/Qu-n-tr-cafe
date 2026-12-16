# Gộp "Máy sửa trên HRM" vào Đối soát lương HRM — thiết kế ngắn (anh Tiến chốt 16/12/2026)

## Vì sao
Anh Tiến: "rất nhiều trang đang trùng t muốn riêng" · "Tách phần lương này thành trang riêng bỏ ở chốt tuần" · "chốt tháng đối soát lương gộp chung" → chọn "Gộp vào một bảng", rồi "Chốt, dòng con": mỗi việc máy là dòng xanh "└ Máy sửa HRM" ngay dưới người đó, thấy ngay không phải kéo ngang. Thử máy tính + điện thoại rồi đưa lên web.

## Cách đã cân nhắc
1. **Gộp vào bảng Theo ngày của Chốt tháng › Đối soát lương HRM, việc máy là dòng con** — anh chọn. Một bảng duy nhất, không trùng trang.
2. Việc máy ở cột cuối "Lệch chỗ nào" — bỏ: bảng rộng 1060px, cột cuối khuất ở màn 1280, phải kéo ngang (hình mẫu lần 1).
3. Trang riêng mới trong menu — bỏ: anh không muốn thêm trang trùng.

## Làm gì (như hình mẫu anh đã duyệt)
- **Lịch tháng:** ô ngày thuộc tuần đã Chốt tuần có gạch xanh dưới chân; thêm "N việc máy" (xanh) và "N quên giờ" (đỏ — HRM thiếu giờ vào / ra, `quenGio`).
- **Lọc mới** "Chỉ hiện dòng có việc máy" cạnh "Chỉ hiện dòng lệch" (bật cả hai = hiện dòng thuộc một trong hai loại). Chỉ hiện khi tháng có tuần đã chốt.
- **Thanh tuần** (khung xanh nét đứt, trên bảng ngày) khi ngày đang xem thuộc tuần đã chốt: "Tuần dd/mm – dd/mm · Máy sửa trên HRM" + nhãn trạng thái; "Tuần đã chốt … Việc máy của cả tuần: dd/mm: n · …" (bấm sang ngày đó); "Đã tích x / y việc" [Tích hết] [Cho máy làm các việc đã tích] (tối đa 60); "Từ nay tự lập không cần hỏi" (chỉ Chủ); nhắc máy chờ file HRM; tóm tắt bỏ ca; "Sổ các việc máy đã sửa trên HRM tuần này" (trước → sau).
- **Dòng con** ngay dưới người đó (sau dòng chi tiết HRM): "└ [Máy sửa HRM] việc ± tiền [trạng thái] [☐ Cho máy làm việc này] · ghi chú"; việc đã làm có "Lịch sử: máy làm … · thấy trên HRM … · trước → sau …" + nút Hoàn lại (Chủ); việc máy bỏ qua ghi lý do; việc không có dòng người thì thêm một dòng người tối giản.
- **Ngày thuộc tuần chưa chốt:** một dòng "Tuần … chưa chốt — máy chưa sửa HRM; chốt ở Duyệt theo buổi › Chốt tuần".
- **Duyệt theo buổi › Chốt tuần:** chỉ còn thẻ tuần (trạng thái, tóm tắt, Chốt tuần / Mở lại tuần). Tuần đã chốt có đường "Việc máy sửa HRM của tuần → Đối soát lương HRM" tới `#/quan-ly/chot-thang/luong-ngay?thang=<tháng của thứ Hai>&ngay=<thứ Hai>`.
- Chữ trạng thái máy ở cột "Lệch chỗ nào" (`mayLo`) bỏ "ở Chốt tuần", chỉ xuống dòng Máy sửa HRM.

## Không làm
Không đổi máy chủ, không đổi cách tính (x2 / trừ / phạt / giờ — vùng khoá 2: chỉ hiển thị), không đổi tiện ích (tiện ích mở sẵn trang này). Chủ tích / cho làm / Hoàn lại / tự lập; Quản lý tổng chỉ xem (máy chủ cũng chặn).

## Ràng buộc kỹ thuật (em tự quyết)
- Việc máy tính bằng `napTuan(tu)` (nạp chặt, lỗi là báo — như khung cũ), KHÔNG dùng số liệu nạp lỏng của trang cho việc gửi máy. Tính cả tuần (tuần vắt hai tháng vẫn đếm đủ cả tuần; mỗi trang tháng chỉ hiện ngày của tháng đó).
- Tuần của ngày đang xem nạp ngay; các tuần đã chốt khác của tháng nạp nền để ghi "N việc máy" ở lịch.
- Nút / ô của máy dùng thuộc tính riêng (`data-mtich`, `data-mdongy`, `data-mhoan`…) vì trang đã dùng `data-hoan` cho Hoàn tác.
- Khung cũ (`pages/duyet_buoi_tuan_may.js`) chuyển thành `docs/js/bln_may.js` (git mv).
