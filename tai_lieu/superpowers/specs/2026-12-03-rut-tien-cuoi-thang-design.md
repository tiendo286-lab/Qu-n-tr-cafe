# Rút tiền cuối tháng trong Chốt tháng — thiết kế (anh Tiến 03/12/2026)

## Vì sao làm

Cuối mỗi tháng anh Tiến thu hết tiền mặt trong quỹ từng quán (đến hết ngày cuối tháng) và rút hết tiền tài khoản. Anh kiểm bằng phép tính:

**Doanh thu − phiếu chi − nợ (từng người) = tiền mặt + chuyển khoản rút về.**

Chốt tháng làm sau đó 1–2 ngày, khi anh kiểm xong tiền nguyên liệu.

Tháng 11/2026 làm tay ở Sổ thu chi thì gặp: nhân viên tự gõ số vào phiếu rút nên lệch với sổ; không quán nào làm phiếu rút tài khoản; khoản chi chưa ghi và khoản ghi trùng chỉ lộ ra khi dò tay; trang Chốt tháng tính từ "lãi tạm tính" nên anh không đối chiếu được với cách anh tính.

## Mục tiêu

1. Chốt tháng của từng quán có bước đầu tiên **① Rút tiền cuối tháng**: web tự tính số phải rút, quản lý nhập số thực tế.
2. Rút xong, quỹ quán về **0**; tháng sau bắt đầu từ 0 (két chỉ còn tiền gối đầu, không tính vào quỹ).
3. Thực tế khác sổ thì phần chênh hiện thành dòng **Lệch quỹ cuối tháng**, thấy rõ ở Chốt tháng.
4. Bấm **Chốt tháng** mà còn dòng lệch thì phải xử lý ngay lúc đó: **Quán chịu** (ghi lý do) hoặc **Quản lý chịu** (thành khoản trừ lương). Tiền thừa ghi là thu khác.
5. Phần kết quả ở Chốt tháng trình bày theo phép tính của anh: doanh thu − phiếu chi − nợ từng người = phải rút về, tách tiền mặt / tài khoản.

## Không làm

- Không đổi cách tính lãi tạm tính, không đổi luật đối soát ca.
- Không đổi phiếu rút giữa tháng (giữ hộ) ở Sổ thu chi.
- Không tự biến khoản kế toán ghi "chuyển đi" thành phiếu rút.
- Không làm bảng rút tiền chung cho nhiều quán (anh chọn làm trong từng quán).
- Chưa làm phần tự dò khoản ghi trùng / khoản chưa ghi (để sau).

## Điều không được xảy ra

- Quỹ về 0 bằng cách sửa ngầm số nào đó mà không để lại dòng lệch nhìn thấy được.
- Chốt được tháng khi còn dòng lệch chưa có người chịu.
- Khoản trừ lương quản lý được tạo mà Chủ không bấm chọn.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| Một bảng rút tiền chung cho mọi quán | Nhanh khi thu cả đợt, khó sót | Thêm một màn hình mới ngoài Chốt tháng |
| **Làm trong Chốt tháng từng quán (anh chọn)** | Mọi thứ của một quán ở một chỗ, đúng trình tự rút → kiểm nguyên liệu → chốt | Phải mở lần lượt từng quán |
| Chỉ sắp lại phép tính | Ít việc nhất | Không ép quỹ về 0, vẫn có thể sót phiếu |

## Cách hoạt động

### Bước ① Rút tiền cuối tháng (đầu trang Chốt tháng của quán, hiện khi đã hết tháng)

Mỗi loại tiền (tiền mặt, tài khoản) có ba dòng:

```
Tiền mặt
  Theo sổ (phải rút)      <web tính>      ← không sửa được
  Thực tế quản lý đưa     [ ô nhập ]
  Thiếu / Thừa / Khớp     <web tính>
```

- **Theo sổ** = tồn quỹ của Sổ thu chi đến hết ngày cuối tháng (gồm tồn đầu), chưa trừ phiếu rút cuối tháng. Vì tính trực tiếp từ sổ nên ai ghi bổ sung khoản của tháng đó thì số này và dòng lệch tự đổi theo, cho tới khi chốt tháng.
- **Thực tế**: quản lý được giao quán (hoặc Chủ / Quản lý tổng) nhập. Lưu thành phiếu "Chuyển về Quỹ ngoài" loại cuối tháng như đang có, ngày = ngày cuối tháng; Chủ bấm Đã nhận như bây giờ. Mỗi quán mỗi tháng mỗi loại tiền chỉ một phiếu cuối tháng (sửa được tới khi Chủ nhận).
- Tháng 11/2026: phiếu cuối tháng tiền mặt đã có sẵn → hiện luôn là "thực tế"; tài khoản chưa có → quản lý nhập.

### Dòng Lệch quỹ cuối tháng

- Lệch = theo sổ − thực tế, tính riêng tiền mặt và tài khoản. Chỉ có khi đã nhập thực tế.
- Trong Sổ thu chi, dòng lệch hiện như một khoản của ngày cuối tháng (thiếu = ra khỏi quỹ, thừa = vào quỹ) nên tồn cuối tháng = 0 và tồn đầu tháng sau = 0.
- Trước khi chốt tháng dòng này là số tính ra (chưa lưu cứng). Khi chốt tháng thì lưu cứng kèm cách xử lý.

### Bấm Chốt tháng

- Chưa nhập thực tế cho cả hai loại tiền (kể cả nhập 0) → chưa chốt được, mục "Còn thiếu để chốt" ghi rõ.
- Còn lệch khác 0 → hộp chốt hiện từng dòng lệch, Chủ phải chọn:
  - **Quán chịu**: bắt buộc lý do. Thiếu → tính vào chi phí của quán tháng đó (nhóm "Lệch quỹ cuối tháng"); thừa → thu khác.
  - **Quản lý chịu** (chỉ khi thiếu): chọn quản lý của quán → tạo khoản âm chờ trừ lương cho người đó, cùng đường với khoản âm của ca. Không tính vào chi phí quán.
- Mở lại tháng (Chủ) thì cách xử lý lệch bị gỡ, khoản âm đã tạo từ đây bị huỷ nếu chưa trừ; đã trừ rồi thì chặn mở lại và báo rõ.

### Phần kết quả ở Chốt tháng (thay khối "Lãi tạm tính → tiền phải rút về")

```
Doanh thu (khách đã trả)
− Phiếu chi
− Nợ <tên 1>            ← mỗi người nợ một dòng: phát sinh − đã trả trong tháng
− Nợ <tên 2>
− Nợ lẻ khác            ← gộp các khoản nhỏ, bấm để xem
± Lệch ca, thu khác     ← gộp, bấm để xem
+ Tồn đầu tháng
= Phải rút về            (tiền mặt … · tài khoản …)
  Thực tế rút về         (tiền mặt … · tài khoản …)
  Lệch quỹ cuối tháng    → Khớp / Thiếu … / Thừa …
```

Khối lãi tạm tính và các mục 1–5 giữ nguyên bên dưới.

## Ràng buộc

- Đụng tiền và (qua "Quản lý chịu") đụng trừ lương: làm nhánh riêng, chạy thử tự hoàn tác trên máy chủ thật, so tồn quỹ từng quán trước – sau, anh Tiến duyệt mới lên web.
- Máy chủ: tệp SQL mới có số thứ tự; mọi đọc / ghi qua hàm `app_*`; bảng mới không cấp quyền cho web.
- Sổ thu chi (`app_stc_month`) và Chốt tháng (`app_fin_month`, `app_fin_close`, `app_fin_reopen`, `app__fin_missing`) phải cho cùng một số "theo sổ".
- Giao diện: máy tính và điện thoại 390px không tràn ngang.

## Em tự quyết (anh sửa nếu khác ý)

- Dùng lại phiếu "Chuyển về Quỹ ngoài" loại cuối tháng để lưu số thực tế, không tạo loại phiếu mới.
- Nợ dưới một mức nhỏ gộp vào "Nợ lẻ khác"; mức gộp do người làm chọn khi dựng (đề xuất: người có tổng nợ trong tháng dưới 500.000đ).
- Nhóm chi "Lệch quỹ cuối tháng" tạo sẵn, không cho xoá.

## Để người làm quyết

- Tên bảng / cột lưu cách xử lý lệch; cách gắn khoản âm của quản lý vào đường trừ lương sẵn có (khoản âm hiện gắn theo ca — cần xem `shift_shortfalls` và phần trừ lương rồi báo anh Tiến trước khi sửa, vì thuộc vùng lương).
- Bài thử: một bài trình duyệt mới cho bước ① + hộp chốt (vai Chủ, Quản lý tổng, Quản lý; máy tính + 390px), một bài SQL cục bộ cho các trường hợp khớp / thiếu / thừa / ghi bổ sung sau khi rút / mở lại tháng; chạy lại các bài Sổ thu chi và Chốt tháng đang có.
