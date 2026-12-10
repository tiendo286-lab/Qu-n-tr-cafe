# Bảng lương theo ngày (trang thử) — thiết kế ngắn, anh Tiến chốt 10/12/2026

## Vì sao
Anh Tiến: "để chốt được lương t sẽ cần 1 bảng lương theo ngày, mỗi ngày cần đủ nhân viên bao gồm cả nhân viên trả ngoài", "theo ngày và của cả 5 cơ sở", "mỗi người ghi giờ vào ra, số giờ và tiền và số tiền bị phạt, được cộng", "ghi cả người đổi ca hoặc người nghỉ bị trừ tiền", "file trên hrm sẽ là file chuẩn để trả lương, còn file web để giúp t đối chiếu những gì mà nhân viên chấm công", "so sánh 2 file để t biết lệch chỗ nào và báo t để sửa trên hrm cho đúng".

## Anh đã chọn
- Chỉ xem trên web máy tính (không Excel, "k cần giao diện đt").
- Người trả ngoài: lấy số tiền đã trả trong ca (phiếu chi đã ghép).
- Báo lệch ca, lệch giờ, lệch tiền. Làm tháng 11 trước.
- "Làm ra 1 trang test riêng" = trang mới trên web thật, chỉ Chủ, chỉ xem; không đụng trang Đối soát lương HRM đang dùng.
- Mỗi ca hiện TẤT CẢ nhân viên của ca (không chỉ dòng lệch); chia Ca Sáng / Ca Chiều / Ca Tối của tất cả cơ sở (ca trước, cơ sở sau). Anh duyệt mẫu thứ 3: "ok làm đi".

## Các cách đã cân nhắc
1. Thêm một bước vào trang Đối soát lương HRM — bỏ: anh muốn trang riêng để thử, không làm rối trang đang dùng.
2. Xuất Excel — bỏ: anh chọn chỉ xem trên web.
3. **Trang riêng, chỉ đọc (đã chọn):** `#/quan-ly/chot-thang/luong-ngay?thang=&ngay=`, vào từ nút "Bảng lương theo ngày (thử)" ở Đối soát lương HRM.

## Cách làm
- Máy chủ: một hàm chỉ đọc `app_bc_luong_ngay(tháng)` (tệp 304, chỉ Chủ) trả từng người × ca thực tế: giờ vào / ra, giờ tính công (`app__gio_ngay`), diện trả ngoài (`app__tm_dien`) và tiền đã trả trong ca (`app__tm_ct`, phiếu còn hiệu lực). Không ghi gì, không đổi cách tính (vùng khoá 2 — đã báo anh).
- File HRM: đọc thêm tiền ở "Lương theo ca" (Lương, các cột Phạt, Phụ cấp ca, Thực nhận) và "Lương theo ngày" (phiếu cộng / trừ). File dùng chung chỗ lưu với trang Đối soát lương HRM; file đang lưu chưa có tiền thì trang bảo tải lại Báo cáo lương.
- Tiền bên web: giờ tính công × lương giờ lấy từ file HRM; cộng / trừ / phạt dùng nguyên luật của bước "Phiếu trên HRM" (`phieuHrm`). Web không lưu lương giờ.
- Ghép ca web với ca HRM như bước Đối chiếu (đúng quán + ca → khác quán → khác ca).

## Em tự quyết (anh sửa được)
- Lệch giờ = **giờ tính lương** hai bên chênh từ 0,5 giờ (không lấy giờ bấm vào / ra — bấm sớm muộn vài phút không đổi tiền). Lệch lương = chênh từ 10.000đ.
- Tách hai loại: **lệch chấm công** (đỏ — sửa trên HRM) và **thiếu phiếu cộng / trừ** (vàng — lập phiếu trên HRM).
- Chỉ hiện, không tính lệch: phụ cấp ca và phạt đi muộn / về sớm do HRM tự tính, phiếu anh tự lập trên HRM, ca Lela Box mà web không chấm.
- Người lương tháng: chỉ đối chiếu có ca, không so giờ / tiền.
- Trang chưa dùng dấu "đã xem, để nguyên" đã tích ở trang Đối soát lương HRM.

## Bổ sung 10/12 (anh chốt sau khi xem trang)
- Ba người anh chấm trực tiếp trên HRM (mã 12, 14, NV01): "vẫn để ở bảng này để xem ca" → vẫn hiện ca và số hai bên, không báo lệch, không báo thiếu phiếu, không đếm. Danh sách ghi cố định theo mã (`CHI_XEM`).
- Ca lệch giờ tính lương / lệch lương: anh không chọn bỏ theo ngưỡng mà chốt "làm nút duyệt ngay cạnh các trường hợp này, có thể hoàn tác được" → nút Duyệt / Hoàn tác trên từng dòng, lưu bằng `app_bc_hrm_xong` (khoá `bln:…` gắn số giờ hai bên — số đổi thì duyệt lại).
- So định biên: anh xem hình thử rồi chốt người đi làm đếm theo HRM (có chấm công vào), cộng người trả ngoài; định biên cần lấy từ `app_cv_thang`. Nhãn thiếu / thừa ở dòng cơ sở, ô ngày trên lịch và dòng đầu ngày. Tên cơ sở chữ to hơn.
- Kế toán (mã 22) không tính vào định biên ở LHP (`KHONG_DB` theo mã + cơ sở; ở cơ sở khác vẫn tính); ca ở LHP vẫn hiện giờ và lương HRM nhưng không báo lệch (việc kế toán chỉ chấm trên HRM), ở cơ sở khác vẫn so chấm công.
- Ngày thử việc không lương: nút "Thử việc, không lương" ở dòng "HRM chưa có ca" (khoá `blt:…`), lương web về 0, hoàn tác được; mỗi người tối đa 2 ca; ca đã tích tính là có mặt khi so định biên.
- Nút Chốt ở dòng đỏ / vàng (đã sửa trên HRM, chưa tải lại file) + Chốt cả ca: dấu tạm, khoá mang dấu giờ file đang lưu nên tải file mới là tự hết. Nút Đồng ý thừa / Đồng ý thiếu ở ca thừa / thiếu người so với định biên.
- Bấm Chốt mở bảng giờ hai bên (web cạnh HRM), chọn Chốt theo web (tạm tới lần tải file kế) hoặc Chốt theo HRM (HRM đúng, chỉ ghi dấu, không sửa web, giữ khi tải file mới).

## Bài thử
`kiem_tra/bang_luong_ngay_tinh.mjs` (85 ý), `kiem_tra/trinh_duyet/flow_bln304.js` (chu 72 ý; qlt / ql bị chặn 4 ý).
