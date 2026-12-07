# Ghi rõ ca cho mọi khoản tiền — thiết kế (07/12/2026)

## Ý anh Tiến và lý do
- Anh Tiến 07/12: "nếu dùng tiền ngoài ca thì mới có chữ ngoài ca, tiền trong ca phải hiện rõ ca tại tất cả các khoản tiền".
- Anh nói thêm: "Vẫn ghi chữ do quản lý ghi, QL tạo hoặc web tự sửa" — tức là giữ phần ai ghi.
- Lý do: khoản nợ khách 52.000đ (LHP) lấy từ két ca Chiều 14/11, nhưng ô Cho nợ ghi "quản lý ghi" (đọc ra là ngoài ca). Anh phải hỏi qua lại nhiều lượt mới biết tiền ra ở ca nào. Nhìn một khoản tiền phải biết ngay tiền ra / vào ở đâu.

## Luật hiển thị
Mỗi khoản tiền hiện **nơi tiền ra / vào** ở đầu, rồi tới **ai ghi** (giữ chữ đang có):

| Trường hợp | Chữ hiện |
|---|---|
| Tiền thuộc một ca | `Ca Chiều 14/11` (bấm được, mở ca đó) · chữ ai ghi đang có |
| Tiền thật sự ngoài ca | `Ngoài ca 03/11` · chữ ai ghi đang có |

Ví dụ:
- Nợ 83 (52k): `Ca Chiều 14/11 · quản lý ghi (thành nợ)` — trước là `quản lý ghi 14/11`.
- Nợ Kho tổng 555k ghi tay: `Ngoài ca 07/11 · Quản lý ghi, tiền đưa từ quỹ`.
- Phiếu chi chuyển khoản của ca: `Ca Sáng 05/11 · Phiếu chi chuyển khoản` — trước ca chỉ nằm trong câu ghi chú.
- Lương trả tay: `Ngoài ca 08/11 · Quản lý tạo`.
- Doanh thu, chênh lệch, khoản web tự ghi: `Ca … · Theo phiếu đã đối soát / Fabi`, `Ca … · Ca dư tiền`… (giữ chữ).

### Dòng ngay dưới mỗi phiếu (anh Tiến chọn 07/12: cách 1 + "thể hiện rõ ở ngay dưới phiếu", chọn đủ 4 ý)
Mỗi khoản thu / chi / nợ / thu nợ hiện ở mọi trang trên = dòng chính (nội dung + số tiền) và **một dòng nhỏ ngay dưới**:

```
Mua sting (khách nợ)                                       52.000
  Ca Chiều 14/11 · Chủ ghi (thành nợ) · 17:48 14/11 · Tiền mặt
Nợ TM: Kho tổng                                           555.000
  Ngoài ca 07/11 · Quản lý ghi (NV01), tiền đưa từ quỹ · 20:59 02/12 · Tiền mặt
```

Bốn ý, theo thứ tự:
1. **Nơi:** `Ca Chiều 14/11` (bấm mở ca) hoặc `Ngoài ca 03/11` — luật dưới.
2. **Ai ghi:** Nhân viên ghi / Quản lý ghi / Chủ ghi / Web tự ghi, kèm tên tài khoản khi có; giữ chữ đang có phía sau ("tiền đưa từ quỹ", "thành nợ", "Theo phiếu đã đối soát / Fabi"…).
3. **Giờ ghi:** giờ + ngày tạo; khoản đã sửa thì thêm "sửa 21:05 03/12".
4. **Loại tiền:** Tiền mặt / Chuyển khoản.

**Giới hạn dữ liệu (anh Tiến duyệt 07/12: "Duyệt, hiện giờ gửi phiếu"):** các dòng thu chi trong phiếu chốt ca KHÔNG lưu giờ / người cho từng dòng (chỉ lưu nội dung, số tiền, loại tiền). Với các dòng này:
- dòng nhân viên ghi → hiện người gửi phiếu và giờ gửi phiếu, ghi rõ `· gửi phiếu 17:48 14/11`;
- dòng quản lý thêm / sửa ở đối soát → lấy người và giờ từ nhật ký đối soát của ca nếu tìm đúng dòng; không tìm được thì chỉ ghi "Quản lý ghi ở đối soát", không bịa giờ;
- khoản web tự tính (doanh thu, chênh lệch) → "Web tự ghi", không có giờ.
Các bảng khác (khoản ngoài ca, nợ, thu nợ, luân chuyển quỹ, phiếu rút, quỹ kho, phiếu chi chuyển khoản, cho vay cũ, nộp bù) đã có người tạo + giờ tạo (một số có người sửa + giờ sửa) → hiện đủ. Không thêm cột lưu giờ cho từng dòng phiếu ca trong việc này.

**Khi nào gọi là "thuộc ca"** (máy chủ quyết, web không tự đoán) — một khoản thuộc ca nếu có một trong các liên kết:
- ghi ở phiếu ca (`report_id`), hoặc là lần thu nợ trong ca (`closed_report_id`);
- khoản chi của ca đã "Thành nợ" theo cách cũ (`shift_debts.mv_report`) → ca đó;
- phiếu cho vay cũ gắn ca (`branch_loans.report_id`, vd nợ 74 ← ca Tối 03/11) → ca đó;
- phiếu chi chuyển khoản của ca (`shift_bank_outs.report_id`) → ca đó;
- khoản sinh từ xử lý lệch của ca (`gap_report`) → ca đó;
- phần còn lại của một khoản (`split_from` / `rest_of`) → ca của khoản gốc.
Không có liên kết nào → ngoài ca. Người làm kiểm thêm: phiếu rút / chuyển về quỹ có ghi ca trong ghi chú (vd "ca Chiều 02/12") nhưng không có liên kết thật → vẫn là ngoài ca (không đoán từ chữ).

## Mục tiêu
- Mọi chỗ hiện khoản tiền dùng **một kiểu chữ** ở trên: Sổ thu chi (dòng khoản, ô Cho nợ / Người nợ, khung Ai còn nợ, trang một người nợ), Chốt tháng (nợ, sửa khoản, xếp hạng mục, khoản nghi trùng, thu khác), phiếu chốt ca của nhân viên (khách nợ cũ), lịch Chốt ca (chip nợ / thu nợ), trang đối soát ca (khách trả nợ cũ), trang trả lương tiền mặt (đã đúng — giữ).
- 3 khoản đang ghi sai thành ngoài ca hiện đúng ca: nợ 83 (khách 52k, ca Chiều 14/11), nợ 84 (671k, ca Sáng 12/11), nợ 74 (100k, ca Tối 03/11) — đều LHP.

## Không làm
- **Không chuyển khoản nào vào ca**, không đổi `report_id` / `ca_id` / số tiền (anh chọn "Chỉ hiện đúng ca"). 3 khoản cũ vẫn không sửa / xoá được ở web — việc đó để riêng.
- Không đổi cách tính tiền của ca / tháng, không đổi quyền.

## Điều tuyệt đối không được xảy ra
- Số tiền của bất kỳ ca, tháng, công nợ nào đổi. (Hàm sổ tháng cộng tiền từng ca theo `ca` của khoản — nơi hiện là **trường chữ riêng**, KHÔNG dùng `ca` / `ca_id` để chứa nó.)
- Ca đã Hoàn thành tự Mở lại.

## Các cách đã xét
1. **Máy chủ gửi kèm trường chữ "nơi" cho mọi khoản, web chỉ hiện** — anh chọn (em khuyên). Thống nhất mọi trang; máy chủ biết liên kết (vd nợ 83 → ca 202) mà web không biết.
2. Chỉ sửa chữ trên web — bỏ: web không biết nợ 83 / 84 / 74 thuộc ca nào (máy chủ chỉ gửi "quản lý ghi"), nên không đạt ý anh.

## Cách làm (đã chốt phần ý)
- Tệp máy chủ mới (số theo sổ tệp lúc chạy): hàm dùng chung trả nơi của một khoản nợ (`app__debt_from` mở rộng theo các liên kết trên, cả ngày dạng `DD/MM`), thêm trường `noi` (chữ) + `noi_ca` (mã ca để làm đường bấm, chỉ để hiện) + `ai` / `luc` / `sua_luc` (người ghi, giờ ghi, giờ sửa — chỉ để hiện) vào các hàm đọc: `app_stc_month` (các khoản + `open_debts` + phần trả nợ), `app_cn_book`, hàm đọc của Chốt tháng, hàm phiếu chốt ca / lịch Chốt ca trả khoản nợ cũ. Không sửa phần tính số.
- Web: một hàm nhỏ dùng chung vẽ `Ca … ·` (có đường bấm) hoặc `Ngoài ca DD/MM ·` + chữ ai ghi; thay các chỗ tự ghép chữ hiện nay ("QL ghi", "quản lý ghi …", "ngoài ca", `fromTxt`, `noiNo`, `caName`…).

## Vùng khoá
- Đụng **vùng khoá 1** ở phần chữ: `app_stc_month`, `app_ca_get` / phần nợ của phiếu ca nếu cần, trang đối soát ca mới (chỉ chữ hiện). Thiết kế này là lời báo anh trước khi sửa. Không đụng `can_recon`, `canEd`, khoá, luật Hoàn thành.

## Kiểm tra
- Trước khi chạy thật: chạy thử tự hoàn tác, so **mọi con số** (bỏ các trường chữ) của `app_stc_month` + `app_cn_book` + hàm Chốt tháng cho **mọi quán, tháng 11 và 12**, trước – sau phải giống hệt; in danh sách khoản đổi chữ "nơi" để soát (3 khoản 74 / 83 / 84 phải ra đúng ca).
- Bài thử hàm thuần cho hàm vẽ chữ nơi; bài trình duyệt các trang trên (máy tính + 390px, không tràn ngang); bộ bắt buộc vùng khoá tiền (`flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1–3`).

## Để người làm tự quyết
- Đặt tên trường, cách rút gọn chữ trên điện thoại (chữ dài thì xuống dòng, không cắt mất tên ca).
- Khoản đã xoá (dòng gạch ngang trong lịch sử) cũng ghi nơi theo cùng luật.
