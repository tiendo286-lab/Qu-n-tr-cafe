# Hàng hoá một trang: Nhận hàng · Tổng báo cáo · Chốt tháng — thiết kế

Anh Tiến duyệt mẫu bấm thử ngày 30/11/2026 ("duyệt, làm vào web thật").
Mẫu: https://claude.ai/artifact/CQYJqJGEVtxKHrHsU3WD9N (bản 12).

## Vì sao làm

Mục Hàng hoá hiện có 5 trang rời (Nhận hàng, Giao bù, Đối soát, Phiếu xuất, Kiểm soát). Một lần giao bị
xé ra nhiều nơi: món thiếu ở Kiểm soát, giao bù ở tab riêng, hàng thừa thành phiếu riêng. Anh muốn:
mọi thứ của một lần nhận nằm một chỗ, xếp theo ngày, nhìn là biết đang kẹt ở ai, và chốt tiền hàng một lần mỗi tháng.

## Những điều anh đã chốt (30/11)

1. **Một trang "Nhận hàng hoá", 3 thẻ:** Nhận hàng · Tổng báo cáo · Chốt tháng.
2. **Thẻ Nhận hàng:** mọi lần nhận xếp **theo ngày**, có hoá đơn và không có hoá đơn **nằm chung** (chỉ khác nhãn).
   Lọc nhanh: Tất cả · Việc của tôi · Còn hàng lệch.
3. **Các bước của một lần nhận:**
   - Có hoá đơn (4 bước): ① Hoá đơn kho (kế toán tải) → ② Nhận hàng (nhân viên) → ③ Quản lý đối soát → ④ Kế toán đối soát.
   - Không có hoá đơn (3 bước): ① Nhận hàng → ② Quản lý đối soát → ③ Kế toán ghép hoá đơn và đối soát.
   - Hàng **có thể tới trước hoá đơn** → vẫn giữ "Nhận hàng không có hoá đơn".
4. **Quản lý đối soát:** xem ảnh, bấm khớp từng món (như web cũ); **sửa thẳng số** khi nhân viên ghi nhầm, có sửa thì bắt buộc lý do; lịch sử lưu số cũ → số mới.
5. **Kế toán đối soát:** kiểm ảnh, bấm khớp từng món **giống quản lý**. Xong bước này lần nhận mới thành Xong.
6. **Hàng lệch gộp trong lần nhận gốc** (khung "Hàng lệch của lần nhận này"):
   - Thiếu → "kho còn nợ", chờ giao bù. **Kho luôn giao bù** → không có nút bỏ theo dõi, không trừ tiền.
   - Thừa → "chờ hoá đơn kho xuất thêm"; kế toán ghép hoá đơn hàng thừa ngay trong lần nhận gốc.
7. **Hàng bù nhân viên không biết:** món kho đang nợ thì lúc nhận hiện dòng nhắc. Quản lý đối soát thấy thừa mà cùng cơ sở
   đang có nợ món đó → khung "có thể là hàng giao bù", ô **Số tính là giao bù** (quản lý sửa được, 0 = không phải hàng bù,
   tối đa = min(số thừa, số nợ)). Bấm xong: món nợ cũ đóng ("đã nhận bù trong lần nhận ngày …"), phần thừa còn lại vẫn chờ hoá đơn.
8. **Hoá đơn kho có giá:** trong lần nhận có tệp gốc kho gửi (mở xem) + bảng món · số lượng · đơn giá · thành tiền · tổng.
   Quản lý, kế toán, chủ thấy giá; **nhân viên không thấy giá**. Món lệch ghi kèm giá trị (≈).
9. **Tính tiền (không đổi luật):** lần nhận = tổng hoá đơn kho; thiếu không trừ; hàng bù không cộng; thừa cộng tiền hoá đơn kho
   xuất thêm; tiền tháng của cơ sở = tổng mọi hoá đơn kho có ngày giao trong tháng (Chốt tháng tài chính vẫn lấy số này,
   mục chi "Nguyên liệu (kho tổng)").
10. **Chốt tháng hàng hoá — một lần mỗi tháng cho cả 4 cơ sở:**
    - Kiểm tra trước khi chốt: ✗ lần nhận chưa xong các bước, ✗ hàng thừa chưa có hoá đơn → **chặn chốt**;
      hàng thiếu chờ giao bù chỉ nhắc, **không chặn**.
    - Bảng theo cơ sở: Hoá đơn kho · Hoá đơn hàng thừa · Tổng tiền hàng · Đã trả · Còn nợ · dòng Cộng.
    - Chốt xong: tiền đứng yên, lần nhận của tháng không sửa được (nhận hàng giao bù vẫn được).
    - Thanh toán (sau khi chốt): ghi số đã trả kho theo cơ sở, nhiều lần, không quá số còn nợ.
    - Mở lại: **chỉ Chủ**, bắt buộc lý do. Chốt & Thanh toán: **Chủ và Kế toán**. Quản lý, nhân viên chỉ xem.
    - Lịch sử chốt / trả / mở lại.

## Cách làm (đã chọn)

Ba cách đã cân nhắc:
- **A. Viết lại cả mục từ đầu** (giao diện + máy chủ mới): sạch nhưng rủi ro rất lớn, bỏ đi luồng chụp ảnh nhận hàng đang chạy tốt.
- **B. Trang tổng mới bọc các màn đang chạy, thêm máy chủ từng phần (chọn):** trang mới gom danh sách, thanh bước, hàng lệch,
  hoá đơn có giá, lịch sử; các màn thao tác đã kiểm kỹ (chụp ảnh nhận hàng, đối soát theo ảnh, ghép phiếu xuất) giữ nguyên
  và mở từ trang mới. Phần máy chủ thêm theo từng tệp mới. Ít rủi ro, làm và kiểm từng đợt.
- **C. Chỉ đổi giao diện, không thêm máy chủ:** không làm được bước Kế toán đối soát, tính giao bù trong lần nhận sau, Chốt tháng.

**Hàng thừa:** máy chủ vẫn tách phần thừa thành phiếu con (tệp 211, cột `split_from`) để ghép phiếu xuất riêng của kho
(tiền tự vào tổng phiếu xuất). Giao diện **không hiện phiếu con thành một lần nhận riêng** mà hiện ở khung Hàng lệch của
lần nhận gốc ("Thừa … — chờ hoá đơn kho xuất thêm" / "đã ghép hoá đơn …"). Không phải sửa lại tệp 211.

## Các đợt

| Đợt | Nội dung | Máy chủ |
|---|---|---|
| 1 | Trang một chỗ: thẻ Nhận hàng (theo ngày, lọc, thanh bước, hàng lệch, giao bù, hàng thừa trong lần nhận gốc), trang một lần nhận (hoá đơn kho có giá + tệp gốc, lịch sử, nút sang các màn thao tác), thẻ Tổng báo cáo; menu Hàng hoá còn một mục; đường cũ tự chuyển | không |
| 2 | Bước ④ Kế toán đối soát: bấm khớp ảnh từng món, Xong / Mở lại | tệp mới |
| 3 | Nhắc hàng bù lúc nhận + "Số tính là giao bù" khi quản lý đối soát | tệp mới |
| 4 | Thẻ Chốt tháng: chốt, thanh toán, mở lại, khoá sửa tháng đã chốt | tệp mới |
| 5 | Quản lý sửa thẳng số trên danh sách (thay hộp sửa từng món) | không |

Tất cả trên một nhánh, kiểm trên giả lập; chạy máy chủ thật và đưa lên web khi anh bảo.

## Ràng buộc

- Không đổi cách tính tiền hàng tháng (tổng phiếu xuất theo ngày giao), không đụng vùng khoá đối soát ca.
- Quyền: nhân viên không thấy giá; Chốt / Thanh toán: Chủ + Kế toán; Mở lại tháng: chỉ Chủ (máy chủ kiểm, không chỉ ẩn nút).
- Tệp SQL mới chạy lại nhiều lần không lỗi, dòng cuối ghi `app_migrations`; số tệp lấy sau khi xem sổ máy chủ.
- Điện thoại 390px không tràn ngang.

## Để người làm tự quyết

Bố cục chi tiết, chữ trên nút theo mẫu đã duyệt; tên hàm / cột mới; cách gom dữ liệu từ các hàm đang có.
