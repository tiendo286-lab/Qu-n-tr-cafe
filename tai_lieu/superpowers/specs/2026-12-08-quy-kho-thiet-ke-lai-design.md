# Quỹ kho — thiết kế lại (anh Tiến CHỐT 08/12/2026, trừ ô Tồn kho)

Trạng thái: anh chọn "làm trước phần lớn". Làm hết các điểm dưới, **trừ điểm 17 (Tồn kho hiện tại) — chờ anh gửi file tồn kho Fabi, làm đợt sau**. Mẫu giao diện: `giao-dien-web.html` (trang mẫu trên Mac anh, không đưa lên web).

## 1. Vì sao làm lại

- Trang Quỹ kho bây giờ **quá nhiều nút, trông rối** (6 nút một hàng).
- Cách ghi **không khớp ngoài đời**. LHP trả hộ kho được ghi ở trang đối soát ca (nút "Trả hộ Kho tổng", lưu thành nợ "Kho tổng" ở Công nợ): 36 khoản, 126.087.000đ từ 01/11. Quỹ kho không đếm các khoản này, nên ô "Kho nợ LHP" chỉ hiện 925.000đ. Bốn nút ghi tay ở Quỹ kho chưa ai dùng lần nào.
- Anh muốn kế toán **xác nhận từng khoản tiền trả nhà cung cấp đã lên phiếu nhập hàng**.

## 2. Anh đã chốt

1. Quỹ kho thành **thẻ trong mục Kế toán** (sau "Chuyển khoản thực nhận", "File ca Fabi"). Bỏ mục Quỹ kho riêng. Địa chỉ `#/quan-ly/quy-kho` giữ nguyên.
2. **Ai dùng:** Chủ và Kế toán ghi + xác nhận. Quản lý tổng chỉ xem, không có nút. Quản lý cơ sở không thấy thẻ này (tab Hàng hoá đã có số quán mình nợ kho).
3. **Hai thẻ:**
   - **Tổng quan:**
     - Trên cùng là khung vàng **"Chờ kế toán"**, chỉ hiện khi còn việc. Gồm khoản trả nhà cung cấp chờ "Đã lên phiếu nhập hàng" và lần quán trả kho chờ "Đã nhận".
     - Dưới là 3 số: **Tồn tài khoản kho** · **Kho nợ LHP** · **Quán còn nợ kho** (chia theo quán, có dòng dẫn sang Hàng hoá › Thanh toán kho).
     - Ngoài khung vàng thì không có nút nào.
   - **Sổ giao dịch:**
     - Một nút **"+ Ghi giao dịch"**.
     - Sổ theo tháng, mỗi dòng có nhãn trạng thái (chờ phiếu nhập / đã lên phiếu nhập / chờ nhận). Bấm vào dòng để xem chi tiết, mở ca, Huỷ.
     - Số dư đầu để nhỏ ở cuối.
4. **Kho có tài khoản ngân hàng riêng.** "+ Ghi giao dịch" có 4 loại (Kho trả lại LHP KHÔNG ghi ở đây — xem điểm 11):
   - Kho chi trả nhà cung cấp (trừ tài khoản kho)
   - LHP chuyển vào tài khoản kho (tài khoản kho thêm; web tự tạo khoản nợ Kho tổng ở Công nợ của LHP)
   - Kho chi khác · Kho thu khác (điểm 18)
5. **Quán trả kho** giữ như bây giờ: Chủ chọn phiếu ở Hàng hoá › Thanh toán kho, tiền lấy từ tiền đã thu về của quán, kế toán bấm "Đã nhận" thì tài khoản kho cộng. **Bù trừ giữ nguyên** (Hàng hoá › Thanh toán kho, Chủ + Kế toán).
   - Anh xác nhận 08/12: ngoài đời các quán khác **chỉ trả kho theo đường này** (anh trả từ tiền đã thu về của quán). Quán không tự chuyển trong ca, không trả hộ nhà cung cấp như LHP, không trả tiền mặt cho kho. Không cần thêm nút nào.
6. **Mọi khoản trả nhà cung cấp** (LHP trả hộ trong ca, hoặc kho chi từ tài khoản kho) đều chờ kế toán bấm **"Đã lên phiếu nhập hàng"**.
7. Khoản LHP trả hộ **cộng vào "Kho nợ LHP" ngay** lúc ghi, không chờ kế toán xác nhận. Chưa xác nhận thì hiện màu vàng.
8. **Mọi khoản đang ở Công nợ tên "Kho tổng" là tiền kho còn nợ LHP.** Hiện chưa khoản nào đã trả. **"Kho nợ LHP" = tổng các khoản nợ Kho tổng chưa thu** — Quỹ kho và Công nợ luôn ra cùng một số.
9. Quỹ kho **tính lại từ 01/11/2026**. 36 khoản cũ hiện ở Quỹ kho, trạng thái "Chờ kế toán", để kế toán xác nhận dần. Kho nợ LHP lúc bắt đầu: **127.012.000đ** (36 khoản nợ Kho tổng, 126.087.000đ, cộng khoản chi 06/12 "nhập sữa chua" 925.000đ). Số dư tài khoản kho ngày 01/11 do Chủ nhập trên trang.

### Anh thêm sau khi xem mẫu (08/12)

16. Bấm "Trả kho X đ" ở Hàng hoá xong thì vẫn ở lại Hàng hoá. Câu báo có thêm "Xem ở Quỹ kho ›". Chỉ tích phiếu thì chưa hiện ở Quỹ kho (anh xác nhận; phần "ở lại Hàng hoá" là em đề xuất).
17. **Tổng quan thêm ô "Tồn kho hiện tại"**: giá trị nguyên vật liệu hiện có của kho tổng, lấy từ **file tồn kho Fabi** của kho.
    - **Kế toán tải lên cuối tháng.** Ô hiện số của lần tải mới nhất, kèm ngày của file. Giữ số tồn từng tháng để so.
    - Bấm vào ô: ra danh sách từng món (số lượng, giá, thành tiền), xếp theo nhóm hàng.
    - **Chờ anh gửi một file mẫu** để xem cột. File "Danh sách hàng hoá" của Fabi không có số lượng hay giá trị nên không dùng được.
18. **Sổ giao dịch thêm "Kho chi khác" và "Kho thu khác"** cho các khoản ngoài những loại đã có. Bắt buộc ghi nội dung. Không chờ kế toán xác nhận phiếu nhập (em đề xuất). Chủ và Kế toán ghi.

### Anh chốt thêm (08/12, sau khi hỏi riêng)

10. **LHP trả hộ kho chỉ ghi một kiểu: thành nợ Kho tổng của ca**, đúng như nhân viên đang làm.
    - Chuyển khoản: nút "Trả hộ Kho tổng" ở trang đối soát ca (24 khoản).
    - Tiền mặt: khoản chi bấm "Thành nợ", chọn Kho tổng (12 khoản).
    - Bỏ lựa chọn "Cho kho tổng mượn" trên khoản chi (kiểu thứ ba, mới dùng 1 lần). Khoản 925.000đ đó chuyển thành nợ Kho tổng của ca.
    - Bỏ loại ghi tay "LHP trả hộ nhà cung cấp" ở Quỹ kho (chưa dùng lần nào).
    - Nợ Kho tổng **vẫn ở trang Công nợ** (để thu nợ, điểm 11), đồng thời hiện ở Quỹ kho.
11. **Kho trả lại LHP = THU NỢ NHƯ BÌNH THƯỜNG, ở Công nợ lúc chốt tháng** (anh: "thu nợ như bt"):
    - Kho chuyển tiền từ tài khoản kho vào tài khoản LHP → lúc chốt tháng, người thu nợ ở Công nợ chọn khoản nợ Kho tổng, bấm Thu nợ như nợ thường (ngày trong tháng đang chốt; tiền vào "Phải rút về" của tháng rồi theo phiếu rút về Quỹ ngoài).
    - Quỹ kho **tự ghi** dòng "Kho trả lại LHP": tài khoản kho trừ đúng số, Kho nợ LHP trừ đúng số. Không có nút ghi tay "Kho trả lại LHP" nữa.
    - Bù trừ đóng các khoản nợ Kho tổng, cũ nhất trước, như đã thu nhưng không có tiền đi (không vào "Phải rút về").

## 4. Không làm / không đổi

- Không đổi tiền của ca LHP: két, chuyển khoản, lệch, đối soát giữ nguyên. Khoản nợ Kho tổng vẫn nằm ở dữ liệu ca như cũ; Quỹ kho đọc, thêm dấu xác nhận; thu nợ theo đường Công nợ hiện có.
- Không đổi cách tính tiền hàng quán nợ kho (tổng hoá đơn kho theo tháng), không đổi Thanh toán kho theo phiếu.
- Không tính lãi kho. Tiền kho không phải chi phí hay lãi của quán nào.
- Chưa tách "tiền quán chờ chốt" khỏi "lợi nhuận" ở Quỹ ngoài (việc riêng sau).

## 5. Phải cẩn thận

- **Vùng khoá 1** (nợ của ca LHP, khoản chi của ca). Trước khi đưa lên phải gửi anh số trước–sau: lãi tháng 11, 12 từng quán · tồn quỹ LHP · Kho nợ LHP · số nợ ở Công nợ.
- Sau khi bỏ "Cho kho tổng mượn": khoản 925.000đ đổi từ "khoản chi không tính" sang "nợ Kho tổng". Lãi LHP T12 không được đổi (cả hai đều không tính lãi). Phải kiểm số.

## 6. Ghi chú cho người làm

- **Nguồn "kho nợ LHP":**
  - = phần còn lại chưa thu của `shift_debts` có `grp = 'kho'` (gồm khoản ghi ngoài ca, `report_id` null, như id 68). Không cộng riêng `kho_quy` nữa.
  - `muon_ck` (LHP chuyển vào tài khoản kho): tạo kèm một khoản nợ Kho tổng ngoài ca của LHP (như id 68), huỷ dòng `kho_quy` thì huỷ khoản nợ (chặn nếu đã thu).
  - Kho trả LHP = thu nợ khoản Kho tổng ở Công nợ (đường thu nợ lúc chốt tháng hiện có). Tài khoản kho trừ theo số đã thu của nợ Kho tổng (đọc từ dữ liệu thu nợ, hoặc dòng `kho_quy` loại `tra_lhp` tự sinh liên kết khoản thu — người làm chọn, miễn huỷ thu nợ thì Quỹ kho tự về).
  - Bù trừ: đóng nợ Kho tổng cũ nhất trước bằng cách đóng KHÔNG sinh tiền (không vào Phải rút về, không vào két / tài khoản ca); huỷ bù trừ thì mở lại.
  - Bỏ phần `app__kho_ca()` sau khi chuyển khoản `kho_so`.
  - Chỉ LHP cho kho mượn (anh xác nhận 08/12: quán khác không trả hộ). Nếu sau này quán khác có nợ Kho tổng thì cộng vào dòng "Kho nợ <quán đó>", không gộp vào LHP.
- **Dấu xác nhận "Đã lên phiếu nhập hàng":**
  - Bảng mới: nguồn `debt` (shift_debts.id) hoặc `kho_quy` (id loại `chi`), ai bấm, lúc nào.
  - Có "Bỏ xác nhận" (Chủ, Kế toán) — em tự quyết.
  - Khoản nợ bị sửa số / xoá ở ca thì dấu xác nhận tự bỏ (em tự quyết).
- **Ngày bắt đầu 01/11:**
  - `kho_quy_dau` thêm dòng ngày `2026-11-01`, số dư do Chủ nhập.
  - Kiểm `app__fund_rows_goc` / `app_stc_month` / `app__fin_full` (đang đọc `kho_quy` theo ngày): hiện không có dòng `kho_quy` nào, nên không đổi số.
- **Quyền:**
  - `app_kho_ghi`: chỉ Chủ, Kế toán. Loại hợp lệ: `chi`, `muon_ck`, `chi_khac`, `thu_khac`. `muon_tra_ho`, `tra_lhp` bị chặn khi ghi tay.
  - `app_kho_quy`: QLT chỉ đọc; QL cơ sở bị từ chối.
  - Menu: thẻ Quỹ kho quyền `ke_toan` + vai QLT.
- **Chuyển khoản 925.000đ** (`fin_move_cats.kho_so`, ca 611): sang nợ Kho tổng bằng `app_tc_move_to_debt(..., 'kho')`. Sau đó `app_kho_ca_muon` chặn, web bỏ lựa chọn.
- **Bài thử:**
  - `menu_qk` (đã viết ở worktree `quy-kho-ke-toan`).
  - `flow_ct242`, `flow_tt289`, `flow_hh243`.
  - Bộ vùng khoá tiền (`ds_thu/vung_khoa_tien.txt`).
  - Bài SQL cục bộ cho số Kho nợ LHP và dấu xác nhận.

## 7. Các cách đã cân nhắc

- **A. Một nút "+ Ghi"** · **B. Nút cạnh con số** · **C. Hai thẻ.** Anh chọn **A + C**.
- **Kho nợ LHP cộng ngay hay chờ kế toán xác nhận:** anh chọn **cộng ngay**, vì tiền đã ra khỏi LHP thật.
- **Ngày bắt đầu: giữ 01/12 (gộp tháng 11 thành số dư đầu) hay lùi 01/11:** anh chọn **01/11**, để xác nhận được từng khoản.
- **Việc chờ kế toán:** khung vàng trên Tổng quan · thẻ riêng · dòng vàng trong sổ. Anh chọn **khung vàng trên Tổng quan**.
- **Kho trả lại LHP:** nút ghi tay ở Quỹ kho (tiền vào tài khoản LHP) · thu nợ trong ca ngày tiền về · thu nợ ở Công nợ lúc chốt tháng. Anh chọn **thu nợ ở Công nợ lúc chốt tháng**.
