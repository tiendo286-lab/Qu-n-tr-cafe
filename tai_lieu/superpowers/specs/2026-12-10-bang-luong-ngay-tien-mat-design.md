# Bảng lương theo ngày — hiện ca trả tiền mặt ở phía HRM (anh Tiến 10/12/2026)

## Vì sao
Anh xem Bảng lương theo ngày (`#/quan-ly/chot-thang/luong-ngay`, trang thử chỉ Chủ). Với ca trả tiền mặt (ví dụ một nhân viên đã "Ngừng làm" nhưng vẫn làm ca, được trả bằng phiếu chi ghép ở Trả lương tiền mặt), phía HRM chỉ ghi "không qua HRM". Anh muốn phía HRM hiện luôn khoản đã trả, để tổng HRM của ca / ngày là **tổng thực trả**, và người trả tiền mặt vẫn được tính vào định biên.

## Anh đã chọn (10/12)
1. **Dòng ca trả tiền mặt, các cột phía HRM:** Vào – Ra và Giờ lấy theo phiếu ca web, Lương = số tiền mặt đã trả (phiếu chi đã ghép + ô tiền mặt cũ, như `app_bc_luong_ngay` đang trả `cash`). Phạt / Cộng / Trừ để "—". Có nhãn nhỏ "tiền mặt". Chưa ghi tiền → cột Lương ghi đỏ "chưa ghi".
2. **Tổng phía HRM** (dòng Cộng của từng ca, dòng tiêu đề ca "Web … | HRM …", bảng Tổng cả ngày theo cơ sở, số của ngày): cộng cả tiền mặt đã trả (và giờ của ca đó), ghi rõ "gồm … tiền mặt".
3. **Cột "Lệch chỗ nào":** giữ như cũ — báo đỏ khi chưa ghi tiền đã trả, phiếu chi ghép không còn khớp, hoặc HRM cũng có công ca đó (dễ trả hai lần); không so tiền với giờ.
4. **Định biên:** giữ cách đang chạy — số người có mặt = người có chấm công HRM + người trả tiền mặt web ghi đi làm (+ thử việc / nghỉ việc / đã chốt), dòng đầu khối ghi "HRM n người đi làm + m trả ngoài".

## Không làm
- Không đổi máy chủ, không đổi cách tính giờ / tiền, không đổi Trả lương tiền mặt (vùng khoá 2 phần 5 — chỉ đọc số đã có).
- Phía WEB giữ nguyên (vẫn hiện tiền đã trả ở cột Lương web).
- Ca trả tiền mặt mà HRM CŨNG có công: phía HRM vẫn hiện số của HRM (để thấy trả hai lần), không thay bằng tiền mặt.

## Cách làm (em tự quyết)
- Phần tính (`bang_luong_ngay_tinh.js`): dòng có nhãn `tm` và không có dòng HRM → gắn `r.tienMat = { vao, ra, gio, luong }`; cộng vào số HRM của ngày (`n.hrm.gio`, `n.hrm.tien`) và đếm riêng `n.hrm.tm`.
- Giao diện (`bang_luong_ngay.js`): `dong()` vẽ các cột HRM từ `r.tienMat`; `tongDs()` cộng thêm và ghi "gồm … tiền mặt".
- Bài thử: thêm ý vào bài thử của trang (số liệu giả có ca trả tiền mặt), máy tính + 390px.
- Bảng "Theo nhân viên" (đang vẽ ở tab khác) nên theo cùng luật: báo lại khi bàn giao.
