# Mở ca đầu giờ — nhận việc tồn đọng + kiểm khách nợ, chuyển trách nhiệm nợ theo ca (15/12/2026)

Trạng thái: ANH TIẾN "chốt" 15/12/2026 (hỏi từng câu bằng nút + câu tự gõ). Mẫu: 6 ảnh gửi anh 15/12 (giao diện thật, tên giả). CHƯA làm.
VÙNG KHOÁ 1 (tiền đối soát, khách nợ) + VÙNG KHOÁ 2 (trừ lương): khi làm phải báo anh từng chỗ sửa trước, gửi số trước – sau.

## Vì sao
Anh Tiến: "thêm 1 bước mở ca lúc đầu giờ", "tập trung vào việc nhận công việc bàn giao và nhận khách đang nợ", rồi
"thêm các bước xử lý phần tiền khách nợ vì đang xảy ra trường hợp khách nợ mà nhân viên đùn đẩy trách nhiệm" — đùn đẩy ở cả 3 chỗ: lúc ghi nợ, lúc giao ca, lúc đòi tiền.
Số thật 30 ngày (bản sao máy chủ 10/12): nhân viên mở phiếu chốt ca lúc cuối ca → cả ca không thấy việc bàn giao, khách nợ. LHP 46 dòng bàn giao thì 34 là nợ gõ tay ("bàn 14 nợ 28k") — không thành khoản nợ trên web. LHP 09/12: 68 khoản nợ mở, 6 của khách.

## Anh đã chốt
1. Ca trước **gửi phiếu chốt ca xong** thì ca sau mới mở ca được (nút khoá, trang tự cập nhật).
2. Màn Mở ca: **Việc tồn đọng** (việc bàn giao chưa xong của các ca trước) + **Khách đang nợ** (chỉ nợ nhóm khách; bỏ nợ Chủ, Kho tổng, nợ khác).
3. Quên mở ca: vào phiếu chốt ca thì web bắt làm trước, ghi "Nhận muộn". Không gửi thông báo.
4. **Khách nợ ở ca nào thì ca đó chịu.** Ghi nợ bắt buộc **tên khách hoặc số bàn**.
5. Lúc mở ca, người mở **kiểm từng khoản nợ**, chọn một trong hai: **Khách còn ngồi** → từ lúc tích ca này chịu; **Không thấy khách** → ca đang chịu trước đó vẫn chịu (anh: "Đúng").
6. Khoản khó đòi: **quản lý tự bấm "Không đòi được"**, quản lý đối soát chọn người chịu **như khoản tiền chênh lệch**.
7. **Một người mở ca**; mở xong có trang **"Mở ca thành công"**, **mọi nhân viên trong ca chụp trang đó nộp vào HRM**.

## Em đề xuất (anh chưa nói riêng, nằm trong mẫu anh đã xem)
- Phải chọn hết các khoản mới mở ca được; web ghi mỗi lần chuyển (ca giao, ca nhận, ai tích, giờ).
- "Không thấy khách" hiện ở bước ② Tiền của đối soát ca đang chịu, với lịch sử chuyển + nút Khách đã trả / Không đòi được.
- Khách quay lại trả sau khi đã trừ thì quản lý bỏ phần trừ.
- Trang Mở ca thành công gọn trong một lần chụp điện thoại, ẩn thanh menu dưới; mở lại được trong ca cho người đến muộn chụp.
- Ca trước không có phiếu (quán không mở / thiếu phiếu): cho mở ca, ghi rõ. Ca Sáng: ca trước = ca Tối hôm trước. Ai có quyền chốt ca đều mở được.
- Quản lý: thẻ ca có nhãn "Mở ca HH:MM · tên", "N khoản không thấy khách", "Nhận muộn", "Chưa mở · chờ ca trước gửi phiếu".

## Các cách đã cân nhắc
- **A. Màn Mở ca riêng trong mục Chốt ca + bảng ghi mở ca và từng lần chuyển nợ (chọn).**
- B. Thêm bước đầu vào phiếu chốt ca — bỏ: sửa sâu phiếu sát vùng khoá, mở sớm là tạo phiếu + nháp.
- C. Chỉ ghi LOG — bỏ: không tính được ca nào đang chịu.

## Máy chủ (phác, người làm chốt chi tiết)
- Bảng mở ca (một dòng / phiếu ca: người mở, giờ, nhận muộn) + bảng chuyển nợ (khoản nợ, phiếu ca nhận, loại còn ngồi / không thấy, người, giờ). Ca đang chịu = lần "còn ngồi" gần nhất, không có thì ca ghi nợ.
- Hàm đọc màn Mở ca, hàm mở ca (chặn khi ca trước chưa gửi phiếu, chặn khi còn khoản chưa chọn).
- "Không đòi được": nối vào luồng Xử lý lệch đang có (vùng khoá) — báo anh trước khi chọn cách nối.
- Bắt buộc tên / bàn khi ghi nợ: kiểm tra trong phiếu chốt ca + máy chủ (vùng khoá).

## Không làm
- Không gửi thông báo; không đếm két, kiểm hàng ở bước này; không đổi cách thu nợ ở phiếu chốt ca.

## Kiểm thử
- Bài thử mới (nv / ql / qlt / chu, máy tính + 390px); bộ vùng khoá tiền + lương; thử máy chủ trên bản sao, chạy thử tự hoàn tác trên máy thật; số trước – sau gửi anh. Máy chủ trước, web sau.
