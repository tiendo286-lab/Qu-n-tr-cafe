# Quản lý tổng trả ngoài — thẻ Trả tiền mặt (anh Tiến chốt 30/12/2026: "chốt", "làm đi")

VÙNG KHOÁ 2 phần 5 (trả lương tiền mặt) + cửa chặn chốt tháng / chốt bảng công. Anh đã được báo sửa gì, vì sao (chat 30/12).
Mẫu duyệt: ảnh vẽ trên trang thật bằng số thật tháng 12 (mẫu 1 nút ở từng dòng; mẫu A khung; mẫu B sau khi lưu).

## Vì sao
Ca trả ngoài (người ngoài, hồ sơ trả tiền mặt, nhân viên cũ làm ngoài lịch) có HAI nơi trả: quán chi (phiếu chi — Ghép như tệp 233)
và **Quản lý tổng trả ngoài**: Quản lý tổng chuyển khoản bằng TIỀN RIÊNG, anh tự trả lại bên ngoài. Trước đây (30/11) anh chốt
"không có trả ngoài phiếu chi" — ý mới thay luật đó.

## Anh đã chốt (từng ý)
1. Hai nơi trả: phiếu chi của quán (Ghép) hoặc Quản lý tổng trả ngoài.
2. Nút **Quản lý trả ngoài** ở TỪNG dòng "Người chưa có phiếu chi" (mẫu 1), kể cả ca không có phiếu.
3. Quản lý tổng tải **ảnh hoá đơn chuyển khoản** (bắt buộc) và **ghi số tiền từng ca**; một lần chuyển trả nhiều ca / nhiều người; web chia sẵn theo giờ, sửa được.
4. Tiền riêng của Quản lý tổng; **anh tự trả lại, web chỉ cần tổng** (theo ca, theo quán). Sổ thu chi / két / đối soát ca của quán KHÔNG đổi; không tính vào chi phí quán.
5. "Được chốt" = **mỗi ca đã có nơi trả** (ghép phiếu hoặc Quản lý tổng trả); không ai bấm xác nhận thêm.
6. Còn ca chưa có nơi trả → **chặn cả Chốt tháng của quán (như cũ) và Chốt bảng công tháng (mới)**.

## Em tự quyết (đã báo anh trong bản chốt, anh "chốt")
- Chủ và Quản lý tổng đều ghi được (như thẻ hiện nay); tiền luôn tính là Quản lý tổng ứng.
- Phải chia ĐỦ đúng số tiền chuyển mới Lưu (khác phiếu chi quán được để dư).
- Sửa / xoá lần chuyển tới khi Chốt bảng công tháng (và ngày chưa Chốt ngày) — cùng cửa khoá với Ghép.
- Tổng ứng tính theo tháng của CA; mỗi lần chuyển ghi ngày chuyển (không trước ngày ca sớm nhất, không sau hôm nay).
- Một ca nhận được nhiều lần trả (phiếu quán + Quản lý tổng), web cộng lại.
- Ảnh trong kho riêng `tra-luong`, chỉ Chủ / Quản lý tổng xem, tải, xoá.
- Ca chọn thêm vào một lần chuyển: các ca trả ngoài của tháng đang xem (chưa trả / đã trả một phần).

## Cách làm (một cách hợp lý)
Máy chủ ghi riêng lần chuyển (`tm_qlt`: ngày, số tiền, ảnh, ai ghi) và các dòng chia vào chính bảng ghép `cv_tra_tien`
với `pay_report_id = -1`, `mkey = 'qlt:<id>'`. Nhờ vậy mọi chỗ đang đọc "đã trả" (`app__tm_ct` → `app__tm_nguoi`, Bảng công,
Bảng lương theo ngày, rà soát lương, đếm chặn Chốt tháng `app__fin_tm_con`, ca mãi là ca tiền mặt `app__tm_dien`, khoá lương
trigger `a_luong_khoa`) tự hiểu, chỉ sửa `app__tm_ct` thêm một nhánh. Không đi qua sổ thu chi (anh muốn sổ quán không đổi).

## Không đổi
Ghép phiếu chi, Tính lương HRM, Không phải trả ca, sổ thu chi, két, đối soát ca, HRM, số đã trả của mọi người khi chưa có lần Quản lý tổng trả nào.
