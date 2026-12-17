# Hàng hoá làm lại màn hình — lấy cặp phiếu IVT làm gốc

Ngày: 16/12/2026 · Người yêu cầu: anh Tiến · Trạng thái: anh duyệt 16/12; đợt 1 lên web 16/12 (2026.12.16.5); **đợt 2 + 3 làm xong 18/12** trên nhánh `hang-hoa-ivt-dot-2` (tệp 317 + 318, kế hoạch `tai_lieu/superpowers/plans/2026-12-17-hang-hoa-ivt-dot-2-3.md`) — chờ anh "ok" danh sách trước – sau rồi mới chạy máy chủ thật + lên web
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

- **Thanh "Việc cần làm" đầu trang:** + Tạo phiếu giao không hoá đơn · Nhận hàng (màn nhân viên) · Tải phiếu từ IVT lên · Danh sách hàng hoá (hiện theo quyền). Trong mỗi dòng còn vướng có đúng một nút cho bước đang chờ (Nhận hàng, Chụp bù ảnh, Soát ảnh, Ghép phiếu IVT, Nhận hàng bù…).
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

## 7. Sửa và xoá — anh Tiến chốt 16/12: "chỉ t và kế toán được sửa xoá", rồi quyết từng quyền

**Nguyên tắc chung:** chưa gửi thì là bản nháp của người làm, sửa được; gửi rồi là bằng chứng, chỉ Chủ và Kế toán được đụng. Mọi lần sửa / huỷ / mở lại đều ghi lịch sử (ai, lúc nào, số cũ → số mới, lý do).

1. **Nhân viên (quyền 1):** sửa số đếm, chụp lại / xoá ảnh của mình **tới lúc bấm "Xác nhận đã nhận"**. Gửi rồi là khoá; muốn sửa thì Kế toán hoặc Chủ mở lại, ghi lý do. **Bỏ** luật "sửa được tới hết ngày nhận".
2. **Quản lý soát ảnh (quyền 2):** **không sửa thẳng số nữa.** Chỉ bấm Đúng, hoặc "Sai — tôi thấy là …" kèm ghi chú (số quản lý ghi là đề xuất). Kế toán thấy ba số cạnh nhau — IVT xuất · nhân viên ghi · quản lý thấy — cùng ảnh, và **quyết số cuối** (số này cũng là số bấm Nhập kho trên IVT).
3. **Phiếu giao không hoá đơn (quyền 3):** người tạo (kể cả quản lý quán) sửa / huỷ phiếu **của chính mình** khi nhân viên chưa chụp ảnh nào; huỷ phải ghi lý do; mỗi lần sửa ghi lịch sử. Có ảnh rồi: chỉ Chủ và Kế toán.
4. **Mở lại lượt soát của quản lý (quyền 4):** quản lý **không tự mở lại** sau khi bấm "Xác nhận xong" (đang soát dở thì vẫn bấm "Bỏ" từng món). Chỉ Kế toán hoặc Chủ bấm "Trả lại cho quản lý soát lại", bắt buộc lý do.

**Hệ quả của luật chung (em suy ra, anh xem lại):** các việc sau trước đây quản lý làm được, nay chỉ Chủ và Kế toán: xoá phiếu nhận nhầm; gộp món gõ sai tên / chọn lại món đúng; mở lại đối soát.

**Phần thuộc IVT (món, số lượng, tiền)** *(em đề nghị, anh chưa xác nhận riêng)*: web không có nút sửa. Sai thì sửa trong IVT, tải lại file. IVT đổi số sau khi quán đã nhận → món đó mất dấu đã soát, soát lại riêng món đó. IVT huỷ phiếu → web ghi "IVT đã huỷ", không tính tiền, giữ ảnh và lịch sử.

**Khoá tiếp theo:** Kế toán mở lại lượt của mình (ghi lý do) tới khi IVT Hoàn thành → **IVT Hoàn thành: khoá hết** → đã tích / đã trả: Chủ bỏ tích / huỷ lần trả trước.

**Không xoá hẳn**, chỉ Huỷ có lý do, giữ bản cũ gạch ngang.

## 8. Đụng tới tiền — phải báo anh số trước khi đưa lên

- **Điều kiện trả kho chặt hơn** (thêm "IVT Hoàn thành", bỏ ngoại lệ "còn thiếu chờ giao bù vẫn trả được"): trước khi đưa lên, gửi anh danh sách phiếu đang "trả được" sẽ thành "chưa trả được".
- **Mỗi tháng một lần trả:** máy chủ chặn lần trả thứ hai trong cùng tháng lịch; muốn trả lại thì Chủ huỷ lần trả cũ *(em tự quyết cách chặn)*.
- **Không đổi:** tiền hàng theo ngày xuất, cách chia theo quán, Quỹ kho, bù trừ, Công nợ, Chốt tháng tài chính. Phiếu đã trả trước ngày đổi luật giữ nguyên là đã trả.

## 9. Không làm lần này

- Màn nhân viên nhận hàng và màn soát ảnh chỉ đổi đúng phần quyền ở mục 7 (nút "Sửa số…" của quản lý thành "Sai — tôi thấy là …", kế toán quyết số cuối, khoá sau khi gửi); còn lại giữ.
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


## Bổ sung 16/12 (sau khi vào IVT xem)
Mục 6 không làm được như viết: IVT không có nút xuất danh sách phiếu nhập điều chuyển (chỉ xuất từng phiếu), gọi API từ ngoài bị từ chối. Đề nghị cho đợt 2: tiện ích Chrome đọc danh sách ngay trong trang IVT đang đăng nhập (như tiện ích HRM) — chờ anh Tiến đồng ý.

## Bổ sung 17/12 — anh Tiến duyệt qua trang mẫu số thật tháng 12 (đợt 2, chưa lên web)
- **6 bước theo việc anh đang làm:** ① Lên phiếu (ghi loại: kho xuất thẳng / phiếu đặt PO… / giao chưa có hoá đơn, nhãn "Giao trước" trên tiêu đề) → ② Nhận hàng + ảnh → ③ Quản lý soát → ④ Kế toán soát → ⑤ Nhập kho IVT → ⑥ Trả kho. Bấm vòng tròn bước nào thì hiện thông tin bước đó.
- **Bước ① Lên phiếu chỉ hiện số lượng, không hiện tiền** (anh chốt 17/12). Tiền vẫn ở tiêu đề dòng phiếu, bước ⑤ (so tiền web – IVT) và bước ⑥ (tiền phải trả kho).
- **Bước ②:** hiện ảnh ngay, dưới ảnh có số nhận / số phiếu từng món; khung Giao thiếu / Giao thừa. Giao thiếu / thừa vẫn cho sang bước ③ để quản lý soát luôn.
- **Bước ③ — khung quản lý soát nằm ngay trong trang:** ✓ Đúng như NV / Sai… (ghi số mình thấy + ghi chú bắt buộc) / Đúng cả ảnh / Xác nhận soát xong.
- **Bước ④ — kế toán thấy 3 số:** phiếu kho · nhân viên ghi · quản lý thấy → kế toán chọn **số cuối** (Theo nhân viên / Theo quản lý / Số khác… có ghi chú). Món lệch hoặc quản lý thấy khác đứng đầu; món khớp soát theo ảnh. Số cuối quyết định hàng thiếu / thừa.
  - Máy chủ chưa có chỗ lưu số kế toán chọn (`app_ivt_kt_chon` chỉ có ở trang mẫu) — cần tệp SQL mới; đụng quyền → báo anh trước.
- **Thiếu / thừa sau khi soát — dòng con ngay dưới phiếu** (anh: "tách thêm 1 hàng bên dưới nếu xảy ra 1 trong 2 trường hợp"):
  - Hàng thiếu: Kho mang sang → Nhận + ảnh → Quản lý xác nhận. Còn nợ thì bước ⑤ ghi "Chờ hàng thiếu", IVT chưa bấm Nhập kho; bước ⑥ "chưa trả được — IVT chưa Hoàn thành".
  - Hàng thừa: Kho làm phiếu IVT → Kế toán ghép → Nhập kho IVT → Trả kho (trả riêng theo phiếu thừa).
  - **Hiện ngay khi nhân viên nhận** (anh chọn 17/12), số theo số mới nhất: kế toán chốt → quản lý thấy → nhân viên ghi.
  - Máy chủ hiện chỉ biết "còn chờ / xong hết", chưa biết bước giữa (kho mang tới nhưng chưa chụp ảnh…) — đợt 2.
- **Bỏ tiện ích Chrome — kế toán tự làm phần IVT** (anh chốt 17/12): kế toán tải phiếu kho lên web (bước ①, như đang làm); soát xong (bước ④) thì sang IVT bấm Nhập kho rồi **tích "✓ Đã nhập kho IVT" ở bước ⑤ trên web** (anh chọn cách tích). Còn thiếu hàng thì không có nút — chờ kho mang đủ. Đã tích ghi ai / lúc nào; "Bỏ tích" chỉ khi chưa tích trả kho. Trang có lọc "Chờ nhập kho IVT".
  - Mất theo: web không còn tự biết phiếu đặt (PO…) — bước ① ghi "Có phiếu kho"; không còn tự so tiền web – IVT, không tự báo phiếu IVT có mà web chưa có.
  - Máy chủ: cột `ivt_at` / `ivt_by` + hàm `app_ivt_nhap` (chỉ kế toán, sau khi kế toán soát xong, không còn thiếu) — tệp SQL mới ở đợt 2. Luật "chỉ trả phiếu đã nhập kho IVT" vẫn để đợt 3 (đụng tiền).
  - **Phiếu cũ, nhập bù** (nhãn tím, phiếu xuất trước 15/11): **cũng phải tích như phiếu thường** (anh chốt 17/12) — vẫn bỏ qua nhận / soát, chỉ thêm bước 5. Hàng giao bù (phần thiếu kho mang sau) nằm trong phiếu IVT cũ → kho mang đủ thì kế toán bấm Nhập kho một lần cho cả phiếu rồi tích.
  - Lúc lên web cần quyết: phiếu cũ (trước ngày lên) coi như đã nhập kho IVT hay kế toán tích dần.
- **Còn mở:** kho không mang được hàng thiếu nữa (hết hàng, bỏ luôn) thì xử lý trên IVT thế nào — anh để sau; trong lúc chờ phiếu đứng ở bước ⑤.

## Chốt 17/12 tối — anh Tiến: "làm toàn bộ tab này như những gì t với m đã chốt"
- **Làm hết đợt 2 + đợt 3** (lên web thật), theo mục "Bổ sung 17/12" ở trên.
- **Trang mới thay hẳn 3 thẻ cũ** Nhận hàng · Tổng báo cáo · Thanh toán kho: vào Hàng hoá là ra trang mới; trả kho chỉ làm ở trang mới; đường dẫn cũ tự chuyển sang trang mới. Màn nhân viên nhận hàng + chụp ảnh giữ như cũ. Trả kho trên trang mới chọn được nhiều phiếu (ô tích từng phiếu + "Tích hết", anh nhắc 17/12).
- **Phiếu có trước ngày lên web — bước ⑤:** phiếu đã trả kho hoặc Chủ đã tích trả coi như đã nhập kho IVT; còn lại **kế toán tích dần** (mở IVT xem phiếu đã Hoàn thành rồi tích).
- **Không làm nhóm "Phiếu tháng trước dồn sang"** — muốn trả phiếu tháng trước thì chọn lại tháng đó.
- **Quyền theo bước** (anh chọn, thay 4 quyền ghi ở mục 7): mỗi người sửa được bước của mình **cho tới khi bước sau bắt đầu**; bước sau đã làm thì **chỉ Kế toán / Chủ mở lại, có lý do** (ghi lịch sử).
  - ① Phiếu giao không hoá đơn: người tạo (kể cả quản lý quán) sửa / huỷ phiếu của mình tới khi nhân viên chụp ảnh.
  - ② Nhân viên sửa số / ảnh tới khi quản lý soát món đầu tiên (thay luật "sửa tới hết ngày nhận").
  - ③ Quản lý Đúng / Sai / Bỏ / mở lại lượt soát tới khi kế toán soát món đầu tiên.
  - ④ Kế toán chọn số cuối (theo nhân viên / theo quản lý / số khác có ghi chú); ⑤ kế toán tích / bỏ tích "Đã nhập kho IVT" tới khi Chủ tích trả.
  - ⑥ Chủ tích / bỏ tích tới khi trả; huỷ lần trả ở Quỹ kho như cũ.
  - Xoá phiếu nhận nhầm, chọn lại món đúng: **giữ như nay**.
- **Luật trả mới (đụng tiền — gửi anh danh sách phiếu đổi "trả được" → "chưa trả được" trước khi chạy thật):** chỉ trả phiếu đã tích "Đã nhập kho IVT"; bỏ ngoại lệ "còn thiếu chờ giao bù vẫn trả được"; mỗi tháng một lần trả (gộp mọi quán); tiền vẫn tính theo ngày xuất.
