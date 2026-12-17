# Bước 2 đối soát HRM tuần — máy bù giờ quên chấm công trên HRM (thiết kế, anh Tiến chốt 17/12/2026 tối)

## Ý định
Nhân viên quên chấm ra (hoặc quên chấm vào) trên app HRM thì HRM tính **0 giờ** cho ca đó (thấy trên Bảng chấm công: ô "06:55 - QCO",
"Số giờ tính công 0") — không ai sửa là mất trọn lương ca. Anh muốn máy tự điền giờ còn thiếu theo phiếu ca web, **vẫn giữ phạt 20.000đ**,
để kế toán khỏi sửa tay. Đi chung đường "└ Máy sửa HRM" của phần 3 (x2 / trừ / thêm lịch): sau Chốt tuần, Chủ tích, máy làm, web kiểm lại.

Anh đã chốt (16/12): "nếu đã có sẵn giờ check in hoặc out thì bổ sung giờ còn lại", "Giữ phạt 20.000đ", "Máy chỉ bù ca thiếu 1 giờ",
"Mọi việc máy làm". 17/12 tối anh chọn "Chốt, làm đi" cho thiết kế dưới đây và "Cho thử 1 ca" thật trên HRM.

## Mục tiêu / không làm / chống chỉ định
- Làm: ca **có lịch trên HRM** (không phải ca phát sinh), HRM có **đúng một** trong hai giờ, web ghi người đó đi làm ca đó và phiếu ca có giờ còn thiếu.
  Máy giữ nguyên giờ HRM đang có, điền giờ còn thiếu = giờ phiếu ca web, **tích "Phạt quên check-out" (hoặc check-in)** — HRM mặc định KHÔNG tích,
  không tích thì HRM bỏ phạt.
- Không làm: ca thiếu cả hai giờ (để đỏ cho kế toán) · người anh chấm trực tiếp trên HRM (`CHI_XEM`) và việc kế toán (`kdb`) · ca trả tiền mặt
  ngoài HRM (bù giờ thì HRM trả lương ca đó lần nữa) · ca không có lịch / ca phát sinh trên HRM · giờ web không hợp lệ (thiếu, giờ ra không sau giờ vào).
- **Không có "Hoàn lại"** cho việc bù giờ: HRM không cho xoá riêng một giờ ("Xóa công" xoá cả công của ca, mất luôn giờ vào). Sai thì sửa phiếu ca web;
  web sẽ báo lệch giờ để sửa tay. Việc còn "chờ" thì vẫn huỷ được (máy chưa đụng HRM).
- Chống chỉ định: không đổi cách web tính giờ công / x2 / trừ / phạt (vùng khoá 2) — chỉ thêm loại việc vào sổ máy và lệnh bấm trên HRM.
  Không gọi thẳng máy chủ HRM, chỉ bấm trên trang; không bấm "Xóa công", Gửi phiếu lương, Thanh toán.

## Cách làm đã cân nhắc
1. **Máy bấm "Sửa công" ở Bảng chấm công HRM (chọn).** Đúng màn hình quản lý vẫn dùng; có sẵn ô giờ, ô lý do bắt buộc, ô tích phạt quên chấm.
2. Duyệt "yêu cầu sửa giờ" của nhân viên: không dùng được — nhân viên quên chấm thường không gửi yêu cầu.
3. Giữ như cũ: web chỉ báo đỏ, kế toán sửa tay — chậm, dễ sót (tháng 12 tới 17/12: ~16 ca của 12 nhân viên).

## Màn hình HRM (xem thật 17/12, không lưu gì)
- `/timesheet` (Bảng chấm công): ô lọc "Chọn chi nhánh", "Chọn bộ phận", nút chọn tuần `button.period-picker` (bảng nhỏ: Tuần / Tháng…,
  mũi tên tháng, nút "Tuần 51/2026 14/12 – 20/12"), nút Lọc. Bảng: hàng = nhân viên (`.employee-name-code`: họ tên + mã nhân viên ở dòng dưới),
  cột "T5 - 17/12". **Bảng nạp dần** — phải chờ số hàng đứng yên. Ô quên: `div.timekeeping-forgot-status`, chữ "06:55 - QCO" (quên vào: "QCI").
  Ngày tương lai ô hiện giờ lịch.
- Bấm ô → hộp "Thông tin công": Chi nhánh, Ngày tính công dd/mm/yyyy, Ca làm việc "Ca Sáng [06:45-12:30]", Giờ check-in tính công,
  Trạng thái "Quên chấm công - Quên checkout", nút "Xóa công" (KHÔNG BẤM), "Sửa công".
- "Sửa công ngày dd/mm/yyyy": ô Giờ bắt đầu / Giờ kết thúc (`input[placeholder="HH:mm"]` trong `mx-datepicker`; HRM điền sẵn giờ đang có +
  giờ hết ca theo lịch), "Nhập lý do chỉnh sửa" (bắt buộc), ô tích `addTimekeeping.is_fine_forgot_checkin` / `…_checkout` (mặc định không tích),
  nút "Quay lại" / "Lưu lại". Điền giờ: gán giá trị + sự kiện input + change (+ Enter) — đã thử: mở lại bảng giờ thấy đúng giờ mới.
  Đóng khi đã sửa → hộp "Thay đổi chưa được lưu": bấm **"Đóng không lưu"**.

## Thiết kế
**Việc máy** (web tính trong `viecTuan`, từ bảng lương theo ngày B của tuần):
`{ k: 'gio:<report_id>:<emp>', loai: 'gio', nguon: 'quen', e, ma, ten, d, ca, cs, tien: 20000, gio: { ben: 'ra'|'vao', gio, cu, ca_hrm, tg }, gc }`
— `report_id`, `ca` là của ca web lấy giờ (ca dài phủ nhiều ca web: giờ ra = ca web cuối, giờ vào = ca web đầu); `cu` = giờ HRM đang có;
`tien` = mức phạt quên chấm HRM giữ (để hiện, không lập phiếu). Ca bỏ qua có lý do (trả tiền mặt, ca phát sinh, giờ web thiếu / sai) vào `bo`.
Hai việc cùng số khi cùng loại, tiền, ngày, quán **và cùng giờ, cùng bên** (`cungViec`).

**Máy chủ, tệp 315** (chạy lại được, vùng khoá 2 — chỉ sổ máy):
- `hrm_sua_so`: thêm `loai 'gio'`, `nguon 'quen'`, cột `gio jsonb`.
- `app_hrm_so_dong_y`: nhận `gio:<số>:<số>` — kiểm ca web có thật (`app__gio_ngay` của ngày đó: đúng phiếu, người, ngày, ca, quán) và giờ việc
  = giờ ra / vào của phiếu; `p_xoa` bỏ qua dòng bù giờ đã làm (không gỡ được).
- `app_hrm_so_hoan`: bù giờ "chờ" → huỷ; đã làm / lỗi → từ chối, ghi rõ sửa tay trên HRM.
- `app_hrm_may_ket`: `co_san` của bù giờ = HRM đã có đúng giờ đó (máy không sửa); Chủ huỷ đúng lúc máy đang làm mà máy đã lưu → giữ "đã làm".
**Web:** `soVoiSo` giữ dòng bù giờ đã làm / lỗi (không đề nghị gỡ), dòng chờ không còn đúng → huỷ; `thayTren`: file HRM mới có đủ hai giờ và
giờ bên đã bù = giờ việc → "đã thấy trên HRM"; `viecMay` trả thêm danh sách `gio`; khung "└ Máy sửa HRM": "Bù giờ ra 12:35 · giữ phạt quên chấm ra 20.000đ",
không có nút Hoàn lại.
**Tiện ích 0.3.0:** `buocMay` thêm bước `gio` (mở `/timesheet`); `motBuoc`: báo web bắt đầu (`batMay`) → lệnh `gio` → báo kết quả
(`co_san` khi HRM đã có đúng giờ). Lệnh `gio`: chọn chi nhánh + Tất cả bộ phận + tuần → Lọc → chờ bảng đứng yên → đúng MỘT hàng theo mã,
cột ngày → ô quên đúng bên mà giờ đang có = `cu` (không thấy mà có ô đủ giờ = `gio` → `da_co`) → hộp Thông tin công: kiểm chi nhánh, ngày,
ca HRM, trạng thái quên đúng bên, giờ đang có → Sửa công → kiểm ô giờ đang có = `cu`, điền giờ còn thiếu, lý do "Bù giờ ra theo phiếu ca web · M<id>",
tích phạt đúng bên → (thử: Đóng không lưu) → Lưu lại → nạp lại bảng, mở lại kiểm ô = "cu - gio". Mỗi lệnh ≤ ~20 giây.

## Để người làm tự quyết
Tên hàm phụ, cách chờ / thử lại khi HRM chậm, chữ nhỏ trên khung. Thử thật: theo từng bước, dừng trước Lưu (lệnh `thu`), rồi lưu đúng một ca
quên chấm ra có phiếu ca web (anh đã cho phép 17/12), báo anh trước → sau.
