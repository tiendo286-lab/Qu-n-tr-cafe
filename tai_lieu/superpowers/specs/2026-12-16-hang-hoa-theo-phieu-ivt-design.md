# Hàng hoá làm lại màn hình — lấy cặp phiếu IVT làm gốc

Ngày: 16/12/2026 · Người yêu cầu: anh Tiến · Trạng thái: **chờ anh duyệt**
Mẫu bấm thử: trang claude.ai "Hàng hoá Milano — mẫu màn hình theo phiếu IVT" (số liệu ví dụ).

## 1. Vì sao làm

Anh Tiến: phần đối soát hàng hoá "đang rất khó kiểm soát". Cuối tháng, lúc tổng tiền trả kho, anh cần biết với từng phiếu: **hàng đã về chưa, đã có ảnh chưa** — hiện không có chỗ nào cho xem một lượt.

Nguyên nhân (đã dò): quy trình ngoài đời không sai, nhưng web bày ra quá nhiều loại phiếu, trạng thái và chỗ xem (lần nhận có / không hoá đơn, phiếu con hàng thừa, giao bù, mang trước, phiếu cũ nhập bù, thẻ Thanh toán kho riêng…). Thêm nữa, web và IVT đang lệch nhau: ngày 16/12 trong IVT có 34 phiếu nhập "Chờ nhập" dù nhiều phiếu trong đó quán đã nhận và chụp ảnh trên web.

## 2. IVT đang làm thế nào (em tự vào xem 16/12, chỉ xem)

- IVT = mục "Kho & Cung ứng" của Fabi, phần **Điều chuyển**.
- Mỗi lần kho giao là **một cặp phiếu cùng số**: phiếu xuất của kho `XNB…` và phiếu nhập của quán `NNB…` (IVT tự sinh phiếu nhập khi kho làm phiếu xuất; ô Tham chiếu ghi số phiếu kia, có khi kèm số đơn đặt `PO…`).
- Phiếu nhập có: từng món với cột **Xuất** và **Nhập**, đơn giá, tổng tiền; chỗ đính ảnh; nút **Nhập kho**; nút Xuất Excel.
- Trạng thái phiếu nhập: **Chờ nhập** (IVT coi hàng đang đi đường) → **Hoàn thành**; ngoài ra có Đã huỷ.

## 3. Anh Tiến đã chốt (16/12)

1. **IVT là chuẩn** cho số lượng và tiền. Web Milano giữ ảnh và các lượt soát.
2. Quy trình ở quán **giữ nguyên**: nhân viên nhận + chụp ảnh trên web → quản lý soát ảnh → kế toán soát ảnh (giữ cả 2 lượt soát).
3. **Bước kế toán thêm một việc:** soát ảnh xong trên web thì sang IVT bấm **Nhập kho** cho phiếu NNB cùng số.
4. **Hàng thiếu:** kho giữ phiếu, mang sang sau (như đang làm). Phiếu để **Chờ nhập** trên IVT; đủ hàng và có ảnh rồi kế toán mới bấm Nhập kho.
5. **Hàng thừa:** kho làm thêm một cặp phiếu IVT cho phần dư.
6. **Hàng đi trước phiếu IVT:** quản lý tạo phiếu trên web trước rồi mới mang sang; kho làm phiếu IVT sau, kế toán ghép (như đang làm).
7. **Thanh toán:**
   - Chỉ ghi trên web Milano (mục Công nợ của IVT để yên).
   - Chỉ trả phiếu **IVT đã Hoàn thành** (và đủ ảnh, đã qua 2 lượt soát). Phiếu còn thiếu hàng chưa trả được — **khác web đang chạy**.
   - Anh tích phiếu nào trả phiếu đó; tổng tiền = tổng phiếu đã tích; **gộp chung mọi quán** trong một lần trả (web tự chia theo quán ở phía sau như hiện nay).
   - **Mỗi tháng một lần trả.**
   - Phiếu xuất tháng trước mà phiếu nhập sang tháng sau mới xong ("sẽ xảy ra") → vào lần trả tháng sau.
8. **Tiền hàng tính vào chi phí tháng nào:** theo **ngày phiếu xuất** — như web đang tính, không đổi.
9. **Cách làm:** làm lại phần màn hình, giữ máy bên dưới.

## 4. Các cách đã cân nhắc

- **Cách 1 — làm lại màn hình, giữ máy bên dưới (anh chọn).** Nhanh, không đổi cách tính tiền, không chuyển dữ liệu cũ.
- Cách 2 — dựng lại cả cách lưu dữ liệu với phiếu IVT làm gốc: sạch nhất nhưng lâu, phải so lại từng đồng tiền kho, quán vẫn nhận hàng hằng ngày trong lúc làm nên dễ lệch.
- Cách 3 — làm cách 1 rồi dọn dần bên dưới: để mở, làm sau nếu cần.

## 5. Màn hình mới

**Một trang duy nhất** thay ba thẻ Nhận hàng · Tổng báo cáo · Thanh toán kho của Chủ / Quản lý tổng / Kế toán / Quản lý quán. Màn nhân viên nhận hàng + chụp ảnh, màn soát ảnh của quản lý và kế toán **giữ như cũ**, mở từ trang mới.

- **Lọc:** tháng (theo ngày xuất) + cơ sở. Nút lọc: Tất cả · Còn vướng · Trả được.
- **Mỗi dòng = một cặp phiếu IVT** (XNB · NNB): ngày xuất, cơ sở, tiền theo IVT, dòng "Nhận trên web: ai, lúc nào", và 6 ô trạng thái: **Hàng về · Ảnh · Quản lý · Kế toán · IVT nhập kho · Trả kho** (xanh xong / vàng dở / đỏ chưa).
- **Dòng còn vướng** ghi rõ "Đang chờ <ai>: <việc gì>". Thứ tự xét người đang chờ: kế toán tải phiếu → nhân viên nhận / chụp bù ảnh → quản lý soát → kế toán soát → kho mang hàng thiếu → kế toán bấm Nhập kho IVT → kho làm phiếu cho hàng thừa.
- **Hàng thiếu, hàng thừa, mang trước một phần, phiếu quản lý tạo trước** nằm bên trong dòng của phiếu đó, không thành dòng riêng. Phiếu quản lý tạo trước chưa ghép phiếu IVT: hiện một dòng "Chưa có phiếu IVT", tiền "—", không cộng vào tổng *(em tự quyết)*.
- **Bấm vào dòng:** phiếu nhập IVT + trạng thái; các lần nhận trên web (kể cả nhận bù, nhận 2 lần); từng món: số Xuất (IVT) · số nhân viên nhận · số Nhập (IVT, nếu có) · ảnh · ghi chú lệch.
- **Báo lệch web ↔ IVT (đỏ):** web đã soát xong mà IVT còn Chờ nhập; IVT đã Hoàn thành mà web chưa soát xong; số Nhập trên IVT khác số quản lý chốt trên web; IVT đổi số / huỷ phiếu sau khi quán đã nhận.
- **Kiểm đủ phiếu:** khung đỏ "IVT tháng … có N phiếu, web có M, thiếu: …" — liệt kê phiếu IVT có mà web chưa có.
- **Bốn ô tổng:** Tổng tiền theo IVT · Trả được · Còn vướng · Đã trả kho. Lọc cơ sở thì tổng đổi theo.
- **Nhóm "Phiếu tháng trước dồn sang"** ở đầu trang tháng đang xem: phiếu xuất các tháng trước chưa trả. Ở tháng gốc, phiếu đó mang nhãn "nhập kho sang tháng …".
- **Thanh toán ngay trên trang (chỉ Chủ):** ô tích đầu mỗi dòng (mờ + lý do khi chưa đủ điều kiện), nút **"Trả kho X đ"** ở ô Trả được. Sau khi bấm: đường tiền như cũ (Quỹ ngoài → kế toán "Đã nhận" → Quỹ kho), bù trừ với khoản kho nợ LHP như cũ.
- Điện thoại 390px: mỗi dòng là một thẻ, các ô trạng thái tự xuống hàng, không tràn ngang.

## 6. Web biết trạng thái IVT bằng cách nào *(em đề nghị, anh chưa xác nhận)*

- Kế toán tải **file danh sách phiếu nhập điều chuyển** xuất từ IVT (theo tháng) lên web. Web đọc: số phiếu, tham chiếu, kho nhập, ngày, trạng thái, tổng tiền → dùng cho ô "IVT nhập kho", kiểm đủ phiếu, và phát hiện IVT đổi / huỷ.
- Trang ghi "Số liệu IVT tới lúc <giờ tải file gần nhất>"; quá 2 ngày chưa tải thì nhắc kế toán.
- Giai đoạn đầu kế toán bấm Nhập kho bằng tay trong IVT. Để máy tự bấm (kiểu tiện ích HRM) là việc riêng sau.
- **Chưa kiểm được:** file danh sách IVT xuất ra có đủ cột trạng thái và số Nhập từng món không (nút Tiện ích bị khung hướng dẫn của IVT che lúc xem). Phải xem file thật trước khi viết kế hoạch — nếu thiếu cột thì phương án dự phòng là kế toán tích tay "Đã nhập kho trên IVT" từng phiếu.

## 7. Sửa và xoá *(em đề nghị, anh chưa xác nhận)*

- **Thuộc IVT (món, số lượng, tiền):** web không có nút sửa. Sai thì sửa trong IVT, tải lại file. IVT đổi số sau khi quán đã nhận → món đó mất dấu đã soát, soát lại riêng món đó. IVT huỷ phiếu → web ghi "IVT đã huỷ", không tính tiền, giữ ảnh và lịch sử.
- **Thuộc web (nhận hàng, ảnh), khoá dần:** nhân viên sửa tới khi quản lý soát → quản lý mở lại tới khi kế toán soát → kế toán mở lại (ghi lý do) tới khi IVT Hoàn thành → **IVT Hoàn thành: khoá hết** → đã tích / đã trả: Chủ bỏ tích / huỷ lần trả trước.
- **Không xoá hẳn**, chỉ Huỷ có lý do, giữ bản cũ gạch ngang (ai, lúc nào). Lần nhận đã có ảnh: chỉ Chủ huỷ (như hiện nay). Phiếu quản lý tạo trước: sửa / huỷ tới lúc nhân viên bắt đầu chụp ảnh (như hiện nay).

## 8. Đụng tới tiền — phải báo anh số trước khi đưa lên

- **Điều kiện trả kho chặt hơn** (thêm "IVT Hoàn thành", bỏ ngoại lệ "còn thiếu chờ giao bù vẫn trả được"): trước khi đưa lên, gửi anh danh sách phiếu đang "trả được" sẽ thành "chưa trả được".
- **Mỗi tháng một lần trả:** máy chủ chặn lần trả thứ hai trong cùng tháng lịch; muốn trả lại thì Chủ huỷ lần trả cũ *(em tự quyết cách chặn)*.
- **Không đổi:** tiền hàng theo ngày xuất, cách chia theo quán, Quỹ kho, bù trừ, Công nợ, Chốt tháng tài chính. Phiếu đã trả trước ngày đổi luật giữ nguyên là đã trả.

## 9. Không làm lần này

- Không đổi màn nhân viên nhận hàng, màn soát ảnh.
- Không ghi gì vào IVT bằng máy (không tự bấm Nhập kho, không ghi Công nợ IVT).
- Không dựng lại bảng dữ liệu, không chuyển dữ liệu cũ. Phiếu cũ nhập bù trước 15/11 giữ nguyên cách xử lý.
- Không tính chi phí theo ngày nhập.

## 10. Điều sẽ coi là hỏng dù chạy được

- Anh vẫn phải mở từng phiếu mới biết hàng về chưa, có ảnh chưa.
- Tổng tiền trên trang khác tổng phiếu xuất IVT của tháng mà không nói rõ vì sao.
- Một lần giao hàng hiện thành nhiều dòng rời nhau.

## 11. Để người làm tự quyết

- Tách tệp, tên hàm; có giữ các trang cũ làm dự phòng trong đợt đầu hay không (nên giữ đường dẫn cũ tự chuyển sang trang mới).
- Chia đợt: (1) trang mới chỉ xem + tải file IVT + kiểm đủ phiếu; (2) báo lệch, khoá theo IVT; (3) thanh toán trên trang + luật trả mới (đợt có tiền, cần anh duyệt số).
- Bài thử: máy tính + 390px, các vai chu / qlt / kt / ql / nv; chạy lại các bài Hàng hoá cũ (`flow_hh*`, `flow_khd271`, `flow_cl272`, `flow_gh*`, `flow_nh`) và bài SQL cục bộ của phần thanh toán kho.
