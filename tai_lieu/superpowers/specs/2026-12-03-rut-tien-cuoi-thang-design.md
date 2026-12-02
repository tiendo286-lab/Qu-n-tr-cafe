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
- Không tự sửa khoản ghi trùng; không làm phần dò khoản CHƯA ghi.
- Không thêm ô "Trả hộ kho tổng" trên phiếu ca: nhân viên vẫn ghi là chi, quản lý đổi khoản chi thành nợ ở Sổ thu chi như đang có (anh chốt 03/12).
- Không sửa hộ số tháng 11: anh Tiến và quản lý tự sửa trên web theo danh sách đã đưa (13 khoản kho tổng ghi trùng, 2 lần rút tài khoản chưa ghi, 1 lần nộp tiền mặt vào tài khoản không có thật).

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
- **Thực tế**: quản lý được giao quán (hoặc Chủ / Quản lý tổng) nhập. Lưu thành phiếu "Chuyển về Quỹ ngoài" loại cuối tháng như đang có, ngày = ngày cuối tháng. **Chủ bấm Đã nhận** (sửa được số nếu đếm khác) thì mới tính là rút xong; chưa bấm thì chưa chốt tháng được. Mỗi quán mỗi tháng mỗi loại tiền chỉ một phiếu cuối tháng (sửa được tới khi Chủ nhận).
- **Tài khoản**: phải rút lấy **theo sổ**; bên cạnh hiện số dư ngân hàng thật cuối ngày cuối tháng (kế toán nhập) và báo nếu hai số khác nhau.
- **Khi nào làm được**: từ ngày 1 tháng sau, kể cả khi còn ca chưa đối soát xong; web nhắc còn bao nhiêu ca dở, số theo sổ và dòng lệch tự cập nhật khi đối soát tiếp.
- **Cảnh báo khoản nghi ghi trùng** (chỉ báo, không tự sửa): liệt kê các cặp cùng quán, cùng ngày, cùng số tiền, cùng loại tiền mà một bên là khoản chi (phiếu ca / phiếu chi) và một bên là khoản nợ ghi "tiền đưa từ quỹ"; kèm đường mở tới từng khoản.
- **Tháng 11/2026 chốt theo cách mới** (anh chốt 03/12): phiếu cuối tháng tiền mặt đã có sẵn → hiện luôn là "thực tế"; tài khoản chưa có → quản lý nhập. Tồn đầu tài khoản 01/11 đã ghi bằng số dư ngân hàng (tệp 264).

### Dòng Lệch quỹ cuối tháng

- Lệch = theo sổ − thực tế, tính riêng tiền mặt và tài khoản. Chỉ có khi đã nhập thực tế.
- Trong Sổ thu chi, dòng lệch hiện như một khoản của ngày cuối tháng (thiếu = ra khỏi quỹ, thừa = vào quỹ) nên tồn cuối tháng = 0 và tồn đầu tháng sau = 0.
- Trước khi chốt tháng dòng này là số tính ra (chưa lưu cứng). Khi chốt tháng thì lưu cứng kèm cách xử lý.

### Bấm Chốt tháng

- Chưa nhập thực tế cho cả hai loại tiền (kể cả nhập 0) → chưa chốt được, mục "Còn thiếu để chốt" ghi rõ.
- Còn lệch khác 0 → hộp chốt hiện từng dòng lệch, Chủ phải chọn:
  - **Quán chịu**: bắt buộc lý do. Thiếu → tính vào chi phí của quán tháng đó (nhóm "Lệch quỹ cuối tháng"); thừa → thu khác.
  - **Quản lý chịu** (chỉ khi thiếu): hộp liệt kê quản lý của quán, Chủ gõ số tiền từng người chịu; phần còn lại (nếu có) quán chịu, bắt buộc lý do. Mỗi người thành một khoản âm chờ trừ lương, cùng đường với khoản âm của ca. Phần quản lý chịu không tính vào chi phí quán.
- Mở lại tháng (Chủ) thì cách xử lý lệch bị gỡ, khoản âm đã tạo từ đây bị huỷ nếu chưa trừ; đã trừ rồi thì chặn mở lại và báo rõ.

### Thu chi theo hạng mục (anh Tiến bổ sung 03/12)

Thay mục "4. Chi phí và thu khác" bằng một khung dễ đọc:

- Dòng đầu là Doanh thu (100%). Mỗi nhóm chi một dòng: số tiền, **% trên doanh thu**, thanh dài ngắn theo %. Nhóm chưa có khoản nào vẫn hiện ("Chưa ghi") kèm nút **+ Thêm** để thấy ngay mục còn thiếu (tiền nhà, điện nước…). Dưới cùng: Tổng chi phí, Thu khác, Lãi tạm tính — đều có %.
- Bấm một dòng thì mở ngay tại chỗ danh sách các khoản của nhóm đó (anh Tiến 03/12: "tại tab này chỉnh sửa, thêm thu chi hoặc thay đổi mục chi được"):
  - Mọi khoản đều **đổi mục** được bằng ô chọn (gồm "Không tính"), chọn là lưu — dùng lại hàm đang có.
  - Khoản thêm ở Chốt tháng: **Sửa / Xoá** tại chỗ (xoá phải ghi lý do như đang có).
  - Khoản ghi ở phiếu ca: ở đây chỉ đổi mục; sửa số tiền thì có đường mở sang Sổ thu chi (em tự quyết — sửa tiền của ca thuộc vùng khoá đối soát, không mở thêm đường sửa mới).
  - Cuối danh sách có "+ Thêm khoản vào mục này" (điền sẵn mục).
- **Khoản thêm ở Chốt tháng là anh trả ngoài** (anh chốt 03/12): chỉ tính vào chi phí và lãi, không lấy tiền quỹ quán, nên quỹ đã rút về 0 không đổi.
- **Nguyên liệu kho tổng**: web tự cộng các phiếu xuất của kho tổng cho quán trong tháng (như đang có). Dòng này mang nhãn "Chưa chốt" cho tới khi Chủ bấm **Xác nhận đã đủ**; chưa xác nhận thì chưa chốt tháng được. Số đổi sau khi xác nhận (thêm / sửa phiếu xuất) thì nhãn tự quay lại "Chưa chốt".
- Còn khoản chưa phân nhóm thì dòng "Chưa phân nhóm" có nhãn "Cần chọn nhóm" (đang chặn chốt tháng như hiện nay).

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

Khối lãi tạm tính và các mục 1–3, 5 giữ nguyên bên dưới; mục 4 đổi thành khung "Thu chi theo hạng mục" ở trên.

## Rà soát phần tiền đang chạy (03/12/2026, chỉ đọc) — điều phải làm kèm

Đã đọc hàm đang chạy trên máy chủ: `app__fin_calc`, `app__fin_full`, `app_fin_close`, `app_fin_reopen`, `app__fin_missing`, `app__fin_chan`, `app__fin_guard`, `app__fund_rows`, `app__fund_sum`, `app_fund_withdraw_*`, `app_fin_entry_save`.

**Đã có sẵn, dùng lại:** chốt tháng đã chặn khi còn phiếu rút chờ Chủ nhận (`rut_cho`, tệp 254); phiếu Chủ đã nhận thì khoá; tháng đã chốt khoá phiếu ca, đối soát, `fin_entries`, `fund_withdrawals`, kiểm quỹ.

1. **Khối "tiền phải rút về" hiện nay (`recon.must`) không khớp sổ quỹ.** Tháng 11: LHP lệch khoảng 98,4 triệu (công thức chỉ trừ nợ ghi trong ca, bỏ sót nợ quản lý ghi tay "tiền đưa từ quỹ"), ĐK 57.000, HS 723.000, Lela 202.000. → Bỏ công thức đi từ lãi. Khối ② dựng bằng cách **gom chính các dòng của sổ quỹ** (mỗi dòng thuộc đúng một nhóm: doanh thu, phiếu chi, nợ từng người, lệch ca, thu khác, tồn đầu) nên tổng luôn bằng "theo sổ"; không có dòng bù trừ tự tính. Bỏ luôn điều kiện "lệch thì ghi lý do" cũ trong `app_fin_close`, thay bằng xử lý lệch mới.
2. **Tháng đã chốt vẫn ghi lùi ngày được ở nhiều nơi** (không có khoá): luân chuyển tiền mặt – tài khoản (`fund_transfers`), nợ quản lý ghi tay và thu nợ ngoài ca (`shift_debts`), cho vay / trả vay (`branch_loans`, `branch_loan_payments`), quỹ kho tổng mượn / trả (`kho_quy`), nhân viên bù khoản âm (`shift_shortfalls.status_at`), khoản Quỹ ngoài (`ext_entries`), phiếu xuất kho tổng (`delivery_invoices`), tồn đầu (`fund_openings`), số ngân hàng kế toán nhập. Ghi vào đó sau khi chốt thì quỹ đầu tháng sau lệch khỏi 0. → Thêm khoá: mọi dòng làm đổi quỹ / chi phí có ngày thuộc tháng đã chốt đều bị chặn, báo "Chủ mở lại tháng trước".
3. **Nguyên liệu LHP đang tính hai lần** (anh chốt 03/12: các khoản LHP trả nhà cung cấp là **trả hộ kho tổng**). Tháng 11: 72,9 triệu trả nhà cung cấp đang xếp mục "Nguyên liệu (kho tổng)" + 65,1 triệu hàng kho tổng giao cho LHP. Đúng ra chi phí nguyên liệu LHP chỉ là hàng được giao (65,1 triệu ≈ 18%), phần trả hộ là kho tổng nợ LHP. → Khung ③ tách hai dòng: "Hàng kho tổng giao (phiếu xuất)" và "Quán trả nhà cung cấp — xếp mục Nguyên liệu (kho tổng)"; dòng sau có cảnh báo "nếu là trả hộ kho tổng thì đổi thành nợ kho tổng" kèm đường tới chỗ đổi. Không tự đổi.
4. **"Anh trả ngoài" dùng Quỹ ngoài có sẵn** (`ext_entries`, hiện chưa có khoản nào): nút Thêm ở Chốt tháng tạo một khoản Quỹ ngoài tính trọn cho quán đó; đã có sẵn dòng "chi phí chia từ Quỹ ngoài (không lấy tiền quán)". Không thêm cờ mới.
5. **Quản lý chịu → trừ lương** (vùng khoá 2, báo anh trước khi làm): khoản trừ lương hiện gắn với một ca và tính vào lương theo tháng của ca; lương đã khoá thì không thêm được. Anh chốt 03/12: **trừ vào lương của tháng vừa chốt** → thứ tự bắt buộc: Chốt tháng trước, khoá lương sau; lương tháng đó đã khoá thì hộp chốt báo "mở khoá lương trước". Người làm chọn cách gắn (gắn vào ca cuối cùng của tháng hay cho phép khoản không gắn ca) rồi báo anh.
6. **Chỉ Chủ được bấm Chốt tháng** (anh chốt 03/12; hiện Chủ, Quản lý tổng, Quản lý được giao quán đều bấm được). Quản lý / Quản lý tổng vẫn nhập số rút, thêm / sửa khoản, đổi mục. Đây là đổi quyền: dò cả máy chủ (`app__fin_need` trong `app_fin_close`) lẫn giao diện.
7. **Rút tài khoản: tiền thật đi sau ngày cuối tháng.** Phiếu đề ngày cuối tháng nhưng anh chuyển tiền ngày 1–3 tháng sau. Nếu kế toán không ghi lần chuyển đó vào ô "chuyển đi" của ngày chuyển thì sổ coi là ca hôm đó nhận âm (HS ca Sáng 02/12 đang hiện −131,3 triệu) và tiền bị trừ hai lần. → Khi có phiếu rút tài khoản cuối tháng đã nhận, màn kế toán nhập ngân hàng của những ngày đầu tháng sau nhắc "có phiếu rút cuối tháng … chưa thấy ghi chuyển đi"; bài thử phải có trường hợp này.
8. **Cả bốn phiếu rút tiền mặt cuối tháng 11 đang "chờ Chủ nhận"** — anh bấm Đã nhận tiền thì mới chốt được (luật đang có).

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
