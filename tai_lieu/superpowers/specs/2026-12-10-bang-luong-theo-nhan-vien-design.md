# Bảng lương theo ngày — thêm cách xem "Theo nhân viên" (thiết kế ngắn, 10/12/2026)

## Vì sao
Anh Tiến: bảng hiện nay là bảng tổng theo ngày · ca · cơ sở; anh muốn **tổng hợp theo từng người cả tháng** để soát lương từng người (Web cạnh HRM).

## Mục tiêu / không làm
- Có: nút chuyển **Theo ngày | Theo nhân viên** trên trang `#/quan-ly/chot-thang/luong-ngay`; mỗi người một dòng tổng tháng; bấm tên mở các ca trong tháng của người đó; tìm theo tên / mã; **hàng lọc ngay dưới tiêu đề cột** (xem mục Lọc); dòng cộng cả tháng.
- Không: không sửa máy chủ, không đổi cách tính tiền / luật lệch — chỉ gom lại các dòng `bangLuongNgay()` đang tính. Không thêm nút sửa mới ở bảng này (Duyệt / Chốt / + phiếu vẫn làm ở bảng ngày).

## Cách làm (đã chọn)
- **Đã chọn:** một bảng cả tháng, mỗi người một dòng, bấm tên mở từng ca ngay bên dưới (hình mẫu `mau_nv.png` anh đã xem 10/12).
- Đã cân nhắc, không chọn: chọn một người rồi mới hiện bảng của người đó (phải chọn từng người, không thấy cả quán một lúc — cách đã chọn bao luôn cách này khi bấm mở).

## Cột
- Nhân viên (mã – tên, nhãn thử việc / nghỉ việc / lương tháng / trả ngoài nếu có).
- WEB: Số ca (ca đi làm), Giờ, Lương, Phạt, Cộng, Trừ.
- HRM: Số ca (ca có chấm công), Giờ, Lương, Phạt, Cộng (phiếu cộng), Trừ, **Phụ cấp ca** (cột riêng).
- **Chênh** = (Lương + Cộng − Trừ − Phạt của HRM, **không tính phụ cấp ca**) − (Lương + Cộng − Trừ − Phạt của web). Anh chọn 10/12: "Bỏ phụ cấp ca khi so".
- Còn việc: số dòng lệch (đỏ), số dòng thiếu phiếu (vàng), số dòng đã chốt; không còn gì thì "✓ khớp hết".
- Dòng mở ra (từng ca): ngày · ca · cơ sở, cùng các cột Web | HRM của dòng đó và chữ "Lệch chỗ nào" như bảng ngày; bấm ngày → sang bảng ngày đó (Theo ngày).

## Lọc (anh Tiến 10/12: "có bộ lọc tại đây" — hàng tiêu đề cột; "lọc phạt cộng trừ phụ cấp" → chọn "Chỉ người có khoản đó"; "thêm chênh và còn việc nữa")
- Một hàng ô chọn ngay dưới tiêu đề cột. Các ô lọc cùng lúc (người phải thoả hết).
- Phạt / Cộng / Trừ (cả cột web lẫn cột HRM) và Phụ cấp ca: **Tất cả · Có · Không có** — "Có" = tổng tháng của người đó ở cột đó lớn hơn 0.
- Chênh: **Tất cả · Chênh từ 10.000đ · HRM ít hơn web · HRM nhiều hơn web** (hai lựa chọn sau cũng tính từ 10.000đ — dưới mức đó là do HRM tính theo phút, như ngưỡng LUONG_LECH của bảng ngày).
- Còn việc: **Tất cả · Còn lệch · Thiếu phiếu · Đã chốt · Khớp hết** — thay cho ô tích "Chỉ người còn lệch / thiếu phiếu" (bỏ ô tích đó).
- Có chữ "bỏ lọc" ở đầu hàng lọc; dòng tiêu đề ghi "12 / 48 người (đang lọc: …)"; dòng Cộng chỉ cộng người đang hiện.
- Mở một người đang lọc: hiện đủ mọi ca của người đó (em tự quyết — để thấy cả tháng).

## Em tự quyết (anh sửa được)
- Người lương tháng / trả ngoài: lương web không nhân được → ô Lương ghi như bảng ngày ("tháng" / tiền đã trả); không đưa vào Chênh phần lương của họ.
- Người không có trong file HRM: cột HRM ghi "không có trong file HRM", không tính Chênh.
- Xếp người theo mã (như bảng ngày).
- Điện thoại: bảng cuộn ngang trong khung như bảng ngày.
- Nhớ đang xem kiểu nào trên địa chỉ trang (`&xem=nv`).

## Kiểm tra
Bài hàm thuần `kiem_tra/bang_luong_ngay_tinh.mjs` (gom theo người, Chênh bỏ phụ cấp ca, từng bộ lọc) + `flow_bln304` (chuyển tab, mở người, tìm, từng ô lọc + bỏ lọc, bấm ngày) máy tính + 390px.
