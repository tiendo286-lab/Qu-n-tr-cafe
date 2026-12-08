# Thanh toán kho tổng theo từng phiếu + đưa phiếu xuất 1–14/11 lên — thiết kế

Ngày: 08/12/2026 · Người chốt: anh Tiến (Chủ) · Vùng: Hàng hoá + Quỹ kho tổng (vùng tiền: đã báo anh trước khi sửa)

## 1. Vì sao làm

- Phần Hàng hoá có đối soát mới chỉ chạy từ **15/11/2026**. Phiếu xuất kho tổng từ **01 đến 14/11** gần như chưa có trên web: máy chủ chỉ có 1 phiếu trước 15/11.
  Vì vậy tiền hàng tháng 11 (ở Hàng hoá và ở Chốt tháng tài chính) đang thiếu nửa đầu tháng.
- Anh muốn đưa **toàn bộ phiếu xuất từ đầu tháng** lên. Sau đó **Chủ tích từng phiếu đã xong**, web cộng tiền các phiếu đã tích để **trả kho**.

## 2. Anh đã chốt (08/12/2026)

1. **Phiếu cũ không qua bước nhận và đối soát.** Phiếu có ngày xuất trước 15/11 khi tải lên tự thành "phiếu cũ". Nhân viên không chụp ảnh nhận, quản lý và kế toán không đối soát. Chủ chỉ cần tích.
2. **Tích từng phiếu áp dụng cho MỌI phiếu** (cũ, mới, tháng 11 và các tháng sau), **thay cho cách cũ** (chốt tháng hàng hoá rồi trả theo cơ sở).
3. **Trả đúng các phiếu đã tích.** Số tiền trả bằng đúng tổng các phiếu đã tích. Tiền vẫn đi đường cũ: Quỹ ngoài → kế toán bấm "Đã nhận" → Quỹ kho. Web nhớ phiếu nào đã trả.
4. **Phiếu mới (từ 15/11) phải xong đủ bước mới tích được.** Đủ bước là: có số hoá đơn kho, nhân viên đã nhận, quản lý đã đối soát, kế toán đã đối soát. Phiếu chưa xong hiện mờ, kèm lý do.
5. Phiếu 01–14/11 đã có **file Excel phiếu xuất** từ kho. Kế toán tải lên bằng nút "Tải phiếu xuất (chọn nhiều file)" đang có.

## 3. Không làm / không được xảy ra

- Không đổi cách tính tiền hàng: tiền hàng của tháng vẫn là tổng hoá đơn kho theo ngày giao. Phiếu cũ cộng vào tháng 11 như phiếu thường.
  **Hệ quả anh cần biết:** chi phí "Hàng kho tổng" tháng 11 ở Chốt tháng tài chính sẽ tăng đúng bằng tiền các phiếu 01–14/11, nên lãi tạm tính từng quán tháng 11 giảm theo. Tháng 11 chưa quán nào chốt.
- Không cho trả lẻ một phần của một phiếu. Một phiếu nằm trọn trong một lần trả.
- Không có đường nào làm phiếu "đã trả" mà không qua Quỹ ngoài / Quỹ kho (hoặc bù trừ). Nếu có thì quỹ sẽ lệch.
- Phiếu cũ không được sinh "hàng thiếu chờ giao bù" hay "hàng thừa chờ hoá đơn".
- Không đụng các phần sau: đối soát ca, lương, nhận hàng của phiếu mới, giao bù.

## 4. Các cách đã cân nhắc

| Cách | Được | Mất | Kết quả |
|---|---|---|---|
| **A. Tích rồi trả đúng phiếu đã tích** | Biết chính xác phiếu nào đã trả. Khoá được từng phiếu. Bỏ được bước chốt tháng hàng hoá. | Phải sửa phần trả và bù trừ của Quỹ kho. | **Anh chọn** |
| B. Tích chỉ để đánh dấu "được trả", trả theo số tiền tự do (không quá tổng phiếu đã tích) | Ít sửa hơn. | Trả lẻ thì không biết phiếu nào đã trả. | Không chọn |
| C. Tích là coi như đã trả | Đơn giản nhất. | Không qua Quỹ ngoài / Quỹ kho nên quỹ lệch. | Bỏ |

Phiếu cũ: anh chọn **bỏ qua bước nhận và đối soát**, không chọn "đi đủ bước như phiếu mới".

## 5. Thiết kế

### 5.1 Phiếu cũ (ngày xuất trước 15/11/2026)
- Mốc **15/11/2026** ghi cứng ở máy chủ, là ngày phần Hàng hoá tách riêng và bắt đầu đối soát.
- Kế toán tải file như bình thường. Khi lưu, phiếu nào có ngày xuất trước mốc thì máy chủ tự làm như sau:
  - đánh dấu **phiếu cũ** và ghi rõ ai tải, lúc nào;
  - coi như đã nhận, số nhận bằng số trên phiếu;
  - coi như đã qua các bước, không sinh hàng lệch, không hiện ở "hàng đang tới" của nhân viên, không nhắc quá ngày giao.
- Hộp tải phiếu ghi rõ: "N phiếu trước 15/11 sẽ thành phiếu cũ, không cần nhận / đối soát".
- Khắp nơi phiếu cũ mang nhãn **"Phiếu cũ, nhập bù"**. Thanh bước được thay bằng dòng "Hàng đã nhận trước khi dùng web, không đối soát".
- Kế toán **xoá / thay được** phiếu cũ khi Chủ chưa tích. Đã tích thì khoá (Chủ bỏ tích trước). Đã trả thì khoá hẳn.
- Các điều kiện chốt tháng tài chính ("mọi lần hàng kho tổng giao trong tháng đã nhận và quản lý đã đối soát", "kế toán làm xong phần của mình") coi phiếu cũ là đã xong.

### 5.2 Thẻ "Thanh toán kho" (thay thẻ "Chốt tháng" ở Hàng hoá)
- Chủ, kế toán và quản lý tổng xem được tất cả cơ sở; quản lý cơ sở chỉ xem cơ sở mình. **Chỉ Chủ tích và trả.**
- Bộ lọc: cơ sở, tháng (mặc định: mọi phiếu chưa trả, cũ nhất trước).
- Mỗi dòng là một phiếu: ô tích · ngày xuất · số phiếu · cơ sở · tiền · trạng thái (Chưa xong bước … / Đã tích / Chờ kế toán nhận tiền / Đã trả ngày …). Bấm vào dòng thì mở trang phiếu đang có.
- Phiếu chưa đủ bước thì ô tích mờ, kèm lý do (vd "chờ kế toán đối soát").
- **Dấu tích được lưu ở máy chủ**, có ghi ai tích, lúc nào. Chủ có thể tích dần qua nhiều ngày. Phiếu chưa trả thì bỏ tích được.
- Dòng cộng luôn hiện ở trên: **Đã tích N phiếu · tổng X đ** (chia theo cơ sở), cùng nút **"Trả kho X đ"**.
- Thêm phần tổng theo tháng và cơ sở: Tiền hàng · Đã trả · Đang chờ nhận · Còn nợ. Phần này thay bảng của thẻ Chốt tháng cũ.

### 5.3 Trả kho (vẫn qua Quỹ ngoài → Quỹ kho)
- **Dòng tiền của anh Tiến (08/12):** cuối tháng anh thu hết tiền còn lại của các quán về. Tiền đó **vẫn là tiền của quán**. Chốt tháng tính tiền hàng, điện nước…, và trước khi chốt thêm được bất kỳ chi phí nào. Các chi phí này chi từ chính tiền đã thu về đó. Chốt xong, phần còn lại mới là lợi nhuận về Quỹ ngoài.
  → **Trả kho = chi bằng tiền đã thu về của chính quán có phiếu.** Anh chọn (08/12): **ghi theo từng quán, CHƯA tách quỹ**. Tiền vẫn đi như hiện nay (Quỹ ngoài là một chỗ chung), nhưng hộp trả và lịch sử ghi rõ "Lấy từ tiền đã thu về của quán: LHP … · ĐK …".
  Tách hẳn "tiền quán đã thu về, chờ chốt" khỏi "Lợi nhuận – Quỹ ngoài" là **việc riêng sau** (Chốt tháng + Quỹ ngoài, vùng khoá), không làm trong việc này.
- Nút "Trả kho X đ" mở hộp trả hiện có của Quỹ kho (ngày, hình thức, nội dung), **không có ô số tiền**: số tiền là tổng các phiếu đã tích, kèm danh sách phiếu và số tiền của từng quán.
- Máy chủ kiểm lại: mọi phiếu vẫn đủ điều kiện, chưa nằm trong lần trả nào khác, tổng tiền không đổi so với lúc Chủ mở hộp (đổi thì báo "Số vừa thay đổi, tải lại").
- Lần trả ghi rõ gồm những phiếu nào. Phiếu chuyển sang **"Chờ kế toán nhận tiền"** và bị khoá.
- Kế toán bấm **Đã nhận** (Chủ bấm thay được) thì phiếu thành **"Đã trả"**. Quỹ kho cộng tiền như hiện nay.
- **Huỷ lần trả** (chỉ Chủ, ghi lý do, ở Quỹ kho): các phiếu quay về "Đã tích, chưa trả".
- Nút "Quán trả kho" ở trang Quỹ kho dẫn sang Hàng hoá › Thanh toán kho. Ô nhập số tiền theo quán và theo tháng cũ được bỏ.

### 5.4 Bù trừ (kho nợ LHP ↔ LHP nợ kho)
- Vẫn do Chủ và kế toán bấm. Số bù trừ là **tổng các phiếu LHP đã tích**, không quá số kho đang nợ LHP. Nếu vượt thì web báo, bỏ bớt tích.
- Bù trừ ghi rõ gồm phiếu nào. Huỷ bù trừ thì các phiếu quay về "Đã tích".

### 5.5 Bỏ chốt tháng hàng hoá
- Bỏ thẻ Chốt tháng, nút Chốt / Mở lại tháng hàng hoá, và điều kiện "tháng hàng hoá đã chốt mới được trả".
- Thay khoá theo tháng bằng **khoá theo phiếu**: phiếu đã nằm trong lần trả thì không sửa, xoá, ghép hay bỏ ghép được.
- Khoá theo tháng tài chính đã chốt (C23) giữ nguyên.
- Máy chủ hiện chưa có tháng hàng hoá nào đã chốt và chưa có lần trả kho nào, nên không phải chuyển dữ liệu cũ.
- Lịch sử: giữ khung lịch sử. Từ nay ghi các việc tích / bỏ tích / trả / huỷ trả theo phiếu.

### 5.6 Còn nợ kho ở chỗ khác
- Chỗ nào đang hiện "quán còn nợ kho" (Quỹ kho, quản lý cơ sở) đổi sang cách tính mới: tổng phiếu có số hoá đơn − phiếu đã trả, chia theo tháng và cơ sở như cũ.

## 6. Thứ tự làm và đưa lên
1. Tệp máy chủ mới, số thứ tự lấy ngay trước khi chạy (hiện số lớn nhất là 288). Viết chạy lại nhiều lần không lỗi. Chạy thử tự hoàn tác trên máy chủ thật trước, rồi báo anh số trước – sau: tiền hàng tháng 11 từng quán, còn nợ kho.
2. Giao diện: thẻ Thanh toán kho, nhãn phiếu cũ, hộp tải phiếu, Quỹ kho.
3. Bài thử trình duyệt mới (chu / kt / ql, máy tính và điện thoại 390px) và bài SQL cục bộ cho phần trả và huỷ trả. Chạy lại các bài Hàng hoá và Quỹ kho đang có.
4. **Anh duyệt số trước – sau rồi mới đưa lên web** (vì đụng tiền).
5. Lên web xong: kế toán tải file phiếu xuất 01–14/11. Chủ tích dần rồi trả.

## 7. Để người làm tự quyết (ghi lại khi làm)
- Cách lưu trên máy chủ: bảng dấu tích theo phiếu, bảng nối lần trả ↔ phiếu, có giữ hay không các bảng chốt tháng cũ (không dùng nữa).
- Câu chữ, màu trạng thái, bố cục trên điện thoại.
- Phiếu con hàng thừa đã ghép hoá đơn được coi là đủ bước (giống luật hiện nay: không cần kế toán đối soát riêng).
