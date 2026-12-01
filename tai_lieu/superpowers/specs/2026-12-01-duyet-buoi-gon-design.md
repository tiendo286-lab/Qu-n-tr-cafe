# Duyệt theo buổi: dọn ba chỗ rối + sửa hai lỗi (01/12/2026)

Trạng thái: ANH TIẾN DUYỆT 01/12/2026 (xem mô tả + 3 ảnh, trả lời "A, sửa cả hai lỗi"), ĐÃ LÊN WEB 2026.12.01.10. Vùng khoá 2: đã báo anh định sửa gì trước khi làm.

## Vì sao
Anh: "làm tiếp ba chỗ rối ở duyệt theo buổi". Số thật: 30/11 duyệt khoảng 120 ca trong 107 lần bấm (từng ca một); 01/12 còn 24 ca chờ ở 14 buổi, 7 buổi chỉ 1 ca.

## Hai lỗi đo được trên web 2026.12.01.8
1. Lưu ở khung Sửa vẽ lại cả bảng: mọi lựa chọn chưa lưu ở các ô khác mất, không báo.
2. Bấm lý do dưới tên rồi mở Sửa: khung không nhận.

## Các cách đã cân nhắc (phần nút)
- **A. Nút phụ vào ⋯ (anh chọn).** Không mất nút nào; thêm người bấm hai lần.
- B. Chỉ gập quán đã xong. Vẫn rối.
- C. Chỉ còn Duyệt cả buổi. Ngược cách anh đang duyệt.

## Nội dung
1. **Chú thích** gập vào "Chú thích màu và quy định" (quy định ở đầu trang và đường dẫn Giờ cần sửa cũng vào đây); mở rồi thì đổi ca vẫn mở. "Buổi này không có ca chờ" luôn hiện.
2. **Khung Sửa:** mở thì ô dưới tên của người đó ẩn, đóng thì hiện lại, lựa chọn còn nguyên. Khung điền sẵn giá trị ở ô dưới tên CHỈ khi ô đó đang chọn dở; không chọn dở thì khung như hôm nay (không tự điền người thay web ghép sẵn — phần lương, giữ an toàn).
3. **Lưu ở khung Sửa / Thêm người / Đổi cơ sở xong:** ô nào đang chọn dở mà bản lưu của người đó không đổi thì điền lại đúng phần đã chọn (lý do; người thay, giờ, tên ngoài, x2), vẫn tính là chưa lưu. Bản lưu đã đổi thì theo bản lưu. Đổi sang buổi khác (đã hỏi Bỏ và chuyển) thì không điền lại.
4. **Nút:** ⋯ ở góc mỗi quán gồm "+ Thêm người vào ca" và "Mở trang đối soát ca ›"; nhãn đầu quán ghi Chưa phân loại / Chờ duyệt / Nhân sự đã đổi (bỏ dòng nhãn + Mở ca ở giữa cột); "Đổi cơ sở" thành nút nhỏ cùng hàng lý do; "+ Thêm người thay" thành chữ; "Duyệt ca này" hết chiều ngang; "Duyệt cả buổi" dính đáy màn hình, chỉ khi còn từ 2 ca chờ.

## Không làm
- Không đổi hàm lưu / duyệt, giá trị gửi lên máy chủ, cách tính x2, trừ, phạt, giờ công, quyền. Không SQL.

## Phần giao cho người làm
- `duyet_buoi_bang.js` (`boardHtml`, `colHtml`, `caHtml`, `editor`, `chup` / `giaTri`, `drawBoard`, `buoiSync`), `duyet_buoi_sua.js` (`mo`, `dong`), `duyet_buoi.js` (dòng phụ đề). Trang Yêu cầu duyệt dùng chung nên đổi theo.
- Bài thử `flow_dbg` (chu / qlt / ql × 2 khung); sửa `flow_ccd2`, `flow_ccd3` (nhãn chuyển lên đầu cột). So từng lệnh gửi máy chủ của bộ vùng khoá 2 trước và sau: phải y hệt.
