# Máy bù cả ca thiếu chấm công — thiết kế

Anh Tiến chốt 22/12/2026 (đêm), khi thử thật trang Đối soát lương HRM bản 2026.12.22.4–.8. **VÙNG KHOÁ 2 (phần lương)**: bản này là phần "báo anh trước khi sửa".

## 1. Vì sao

Ca của mã 132 tháng 12: web ghi đi làm 9 ca (phiếu ca đủ giờ vào – ra, nhiều quản lý ở 4 quán chốt). HRM có lịch nhưng **không có giờ vào lẫn giờ ra** → HRM tính 0 giờ và **tự phạt 200.000đ mỗi ca** (đang trừ 1.800.000đ, chưa có đồng lương nào). Tháng 11 người này chấm đủ 20 ca. Máy sửa HRM bây giờ chỉ bù ca **quên một bên** (bước 2, tệp 316), gặp ca thiếu cả hai giờ thì bỏ qua. Anh muốn: **"mã 132 cho máy tự bổ sung ca"**.

## 2. Anh đã chốt (22/12, chọn bằng nút + câu tự gõ)

1. **Anh bấm nút từng dòng**, máy không tự tích (thiếu cả ca có thể là người đó không đi làm thật).
2. **Hai nút**, anh chọn từng ca (anh gõ: "hiện k phạt và có phạt"):
   - **"Máy bù cả ca · không phạt"**
   - **"Máy bù cả ca · phạt quên 40.000đ"**: tích phạt quên check-in + quên check-out trên HRM, mỗi bên 20.000đ, như luật bù giờ 16/12 ("Giữ phạt 20.000đ").
3. 9 ca của 132: **chờ máy làm**. Lần chạy thật đầu: anh ngồi ở Mac mini, máy bù thử 1 ca, đúng thì mới làm tiếp.
4. "chốt, làm thiết kế trước cho t".

## 3. Anh sẽ thấy gì

**Trang Đối soát lương HRM › Theo ngày › bảng ngày chưa chốt**, dòng người có ca web đi làm mà HRM có lịch không chấm công. Bây giờ dòng đó hiện "HRM không có ca · Thiếu chấm công" với các nút Thử việc / Nghỉ việc / Anh tự thêm trên HRM / Anh tự sửa trên HRM.

- Thêm hai nút ở đầu nhóm: **Máy bù cả ca · không phạt** · **Máy bù cả ca · phạt quên 40.000đ**. Một lần chọn là xong cả chỗ "HRM không có ca" lẫn "Thiếu chấm công" của dòng đó (hai nhóm dùng chung khoá nút).
- Chọn xong: ô ghi "✓ Máy bù cả ca · không phạt" (hoặc "· phạt quên 40.000đ") + Hoàn tác, như các nút khác.
- Máy không bù được ca đó (xem mục 5) thì **không có hai nút**, mà ghi rõ lý do bằng chữ xám ngay dưới, ví dụ "Máy không bù: HRM để lịch ở LL, web ghi ĐK — anh sửa tay trên HRM". Các nút cũ vẫn còn.
- **Chốt ngày:** việc bù cả ca vào sổ máy như việc "Máy gỡ lịch" (kiểu B). Lịch sử sửa HRM của ngày ghi từng việc: chờ / đang làm / xong / lỗi + lý do.
- **Số đã chốt** của dòng (số anh muốn HRM có sau khi máy sửa): giờ = giờ phiếu ca web; bỏ phạt 200.000đ HRM tự phạt; phạt = 0 hoặc 40.000đ theo nút đã chọn.
- **Kiểm tra sau khi máy làm** (lấy lại file HRM): dòng khớp khi file HRM có ca của người đó đúng ngày · chi nhánh · ca, giờ vào – ra = giờ phiếu ca web, hết phạt 200.000đ, phạt quên đúng như nút đã chọn. Lệch thì đỏ như các việc khác.
- Ngày đã chốt muốn bù thêm: Chủ Mở lại ngày, chọn, Chốt lại (không thêm đường riêng).

Ai chọn được: Chủ + Quản lý tổng (như mọi nút ở cột Xử lý). Quản lý cơ sở không vào trang này.

## 4. Máy làm gì trên HRM (tiện ích "Milano — Lấy số liệu HRM", bản mới 0.6.0)

1. Mở **Bảng chấm công** › chi nhánh của ca (theo bảng đổi tên chi nhánh `HRM_CS` đang dùng) › Tất cả bộ phận › tuần có ngày đó › Lọc › chờ bảng đứng yên.
2. Tìm **đúng một hàng** theo mã nhân viên HRM. Không thấy / nhiều hàng → lỗi, không làm.
3. Ô ngày đó phải có **đúng một ca có lịch mà chưa có công**, giờ ca khớp ca web (Sáng / Chiều / Tối, theo cách ghép tên ca HRM ↔ ca web `phuCa` đang dùng). Không có, nhiều hơn một, hay ô đã có công → lỗi / "HRM đã có công sẵn" (như bù giờ), không làm.
4. Mở hộp nhập công của ô đó → điền **giờ vào = giờ vào phiếu ca web**, **giờ ra = giờ ra phiếu ca web**, lý do "Bù cả ca theo phiếu ca web — anh Tiến chọn", tích "Phạt quên check-in" + "Phạt quên check-out" nếu nút có phạt, không tích nếu không phạt → **Lưu lại**.
5. Nạp lại bảng, kiểm ô = "vào - ra". Báo web xong / lỗi.
6. **Không bao giờ** bấm "Xóa công", không đụng ô khác, không gửi phiếu lương. Bù rồi **không Hoàn lại được** (như bù giờ) — sai thì anh sửa tay trên HRM (Bảng chấm công › Sửa công).

**Phần chưa biết — cần ảnh anh chụp:** hộp HRM hiện ra khi bấm ô có lịch mà **không có công** (máy mới chỉ quen ô "quên một bên": hộp *Thông tin công* › *Sửa công* có hai ô giờ). Chưa có ảnh thì làm theo đoán giống hộp Sửa công, và **bắt buộc chạy thử chế độ "thử" trước** (đi hết bước, dừng trước nút Lưu, không đổi gì trên HRM) trên ca 01/12 của 132 khi anh ngồi xem.

## 5. Máy không bù (chỉ ghi lý do, không có hai nút)

- HRM để lịch **khác chi nhánh** hoặc **khác ca** với web (vd 06/12 của 132: HRM lịch ở LL, web ghi nghỉ LL + làm ĐK Tối).
- Phiếu ca web **thiếu giờ vào hoặc giờ ra**.
- **Ca trả tiền mặt ngoài HRM** (bù thì HRM trả lương lần nữa).
- Người anh **chấm trực tiếp trên HRM** (`CHI_XEM`) / **việc kế toán** (`kdb`).
- **Ca dài** (một lịch HRM phủ nhiều ca web) — lần này không làm, anh sửa tay.
- Đã chọn **Thử việc / Nghỉ việc, không lương** cho dòng đó (không cần có trên HRM).
- Không biết mã HRM của người đó (mã chỉ có trên web) → như bây giờ: Ghép mã trước.

## 6. Máy chủ (tệp SQL mới, số lấy lúc chạy — xem sổ `app_migrations` ngay trước)

- `hrm_sua_so`: thêm nguồn **`ca`** cho loại `gio` (giữ loại `gio` để tiện ích / sổ / Lịch sử dùng lại đường bù giờ); khoá **`ca:<phiếu ca>:<người>`**; cột `gio` = `{ ben: 'ca', vao, ra, phat: true|false, ca_hrm, tg }`.
- Hàm nhận việc lúc Chốt ngày: nhận việc `ca:` **chỉ khi** phiếu ca web của đúng người · ngày · ca · cơ sở có `worked`, giờ vào – ra đúng `vao` / `ra` gửi lên; người gọi là Chủ / Quản lý tổng (như việc kiểu B). Sai một điều → từ chối cả gói, báo lý do.
- Hàm tiện ích báo kết quả: `ben = 'ca'` đi chung đường `gio` (đang làm / xong / lỗi / "HRM đã có công sẵn").
- Viết lại các hàm này **nguyên văn như bản đang chạy** (`pg_get_functiondef`), chỉ thêm nhánh `ca`. Chạy thử tự hoàn tác trên máy thật trước, chạy được nhiều lần.

## 7. Không đổi

- Cách web tính giờ / lương / x2 / trừ / phạt của mọi người: **không đổi**. Chỉ "Số đã chốt" của dòng anh chọn bù cả ca đổi (giờ web, bỏ phạt 200.000đ, phạt 0 hoặc 40.000đ).
- Bù giờ quên một bên, gỡ lịch, phiếu x2 / trừ / thông ca: giữ nguyên.
- Máy không tự tích bù cả ca ở bất kỳ dòng nào.

## 8. Thử trước khi lên web

- Bài thử thuần: nút hiện / không hiện đúng từng trường hợp mục 5; khoá nút chung hai nhóm; số đã chốt (giờ, phạt 0 / 40.000đ, bỏ 200.000đ); việc `ca:` sinh ra lúc Chốt ngày; so khớp sau khi máy làm (khớp / lệch phạt / lệch giờ).
- Bài thử trình duyệt (máy tính + 390px, Chủ / Quản lý tổng / Quản lý cơ sở): bấm nút → ✓ + Hoàn tác; Chốt ngày gửi đúng việc; Lịch sử ghi việc.
- Tiện ích: bài thử `test.mjs` / `test_worker.mjs` cho lệnh mới; chạy **chế độ thử** trên HRM thật khi anh ngồi xem.
- Máy chủ: bài SQL cục bộ trên bản sao (nhận đúng / từ chối sai giờ, sai người, sai ca); chạy thử tự hoàn tác trên máy thật.
- Bộ vùng khoá 2 + bộ trang lương đang dùng (`flow_bln_*`, `flow_hrm_may`, `flow_hrm_nap`) đạt hết.
- Lần thật đầu: 1 ca của 132 (01/12 HS Chiều 12:30–17:30) → Lấy lại số liệu HRM → dòng khớp → anh xem → mới làm 7 ca còn lại (06/12 anh sửa tay).

## 9. Để người làm tự quyết

- Chữ lý do cụ thể ở mục 5, tên trường trong mã, thứ tự nút trong nhóm (hai nút mới đứng đầu).
- Tách bài thử vào tệp có sẵn hay tệp mới.
