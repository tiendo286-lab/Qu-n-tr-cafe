# Chốt ca xem từng ngày (01/12/2026)

Trạng thái: ANH TIẾN DUYỆT 01/12/2026 ("duyệt a"), ĐÃ LÊN WEB 2026.12.01.6, tệp 236. Hình: 5 ảnh gửi anh 01/12 (số và tên giả).

## Vì sao
Anh Tiến: "phần chốt ca t cũng muốn chọn ngày như vậy" (như Duyệt theo buổi, web 2026.12.01.3) → xem hình → "1 B 2 Đổi cả 3 lam luôn tab nay".

## Các cách đã cân nhắc
- A. Giữ bảng tuần, thêm lịch tháng. Ít đổi; điện thoại vẫn chật.
- **B. Xem từng ngày, bỏ bảng tuần (anh chọn, cho cả nhân viên lẫn quản lý).** Rõ từng ngày, dễ bấm; không còn thấy cả tuần.
- C. Chỉ thêm thanh ở trang đối soát một ca.

## Số thật đã tra (chỉ đọc, 20–30/11)
- 133 phiếu: 127 mở đúng ngày; ca Tối mở muộn nhất 23:32; không phiếu nào mở hay gửi trong 0 giờ – 5 giờ. 6 phiếu mở bù 1–3 ngày sau (4 của LL).
- 17/11: một phiếu ca Sáng mở nhầm từ chiều 16/11 (bấm nhầm dòng ngày mai ở bảng tuần).
- Đang dở: HS Chiều 29/11, LLB Chiều 25/11. LLB tháng 11 chỉ có 1 / 90 phiếu.
- Máy chủ: danh sách phiếu một tháng 0,4 ms; trạng thái đối soát một quán một tháng khoảng 100 ms.

## Nội dung
1. **Thanh trên:** hàng quán; dòng ◀ ngày ▶ (mỗi lần MỘT ngày, khác Duyệt theo buổi); bên phải "Còn N ca chưa đối soát · Làm ca cũ nhất ›" (người đối soát) như nay. ▶ dừng ở hôm nay: không mở được phiếu của ngày chưa tới (chặn lỗi mở nhầm như 16/11). Bấm ngày ra lịch tháng. Đang xem ngày khác thì có nút "Về hôm nay".
2. **Ba thẻ Sáng · Chiều · Tối** của quán đang chọn: giờ ca, trạng thái (chữ và màu y như ô bảng tuần nay: Xong / Đang chốt / Chưa mở / Thiếu phiếu; người đối soát: Đã đối soát xong / QL đã đối soát + lý do / QL chưa đối soát / Chờ kế toán, Việc · Tiền), TM / CK lệch, khoản nợ của ca, một nút việc cần làm. Bấm thẻ mở đúng nơi như nay (phiếu, trang đối soát của ca, hoặc hỏi rồi mở phiếu mới).
3. **Tất cả** (Chủ / Quản lý tổng / quản lý, có từ 2 quán): bảng quán × ca của ngày đang xem, bấm ô mở ca. Nhân viên không có nút này.
4. **Dòng nhắc phiếu chưa chốt xong** (thay việc nhìn cả tuần): 7 ngày trước hôm nay, quán đang chọn còn phiếu đang chốt dở hoặc thiếu thì liệt kê tối đa 3 phiếu, bấm vào mở thẳng; nhiều hơn thì ghi "còn N phiếu nữa, xem lịch".
5. **Sau nửa đêm (0 giờ – 5 giờ):** vào Chốt ca mà hôm qua quán đó còn ca chưa chốt xong thì mở hôm qua, kèm dòng "Đang xem hôm qua vì ca chưa chốt xong · Về hôm nay". Tránh mở nhầm phiếu ca Tối của ngày mới.
6. **Lịch tháng:** quản lý: đỏ thiếu phiếu, vàng QL chưa đối soát / đang chốt, tím chờ kế toán, xanh dương QL đã bấm Hoàn thành, xanh lá xong; ghi số ca chưa xong; tháng trước còn ca chưa đối soát có dòng nhắc. Nhân viên: đỏ thiếu phiếu, vàng đang chốt, xanh đã chốt. Màu ngày = màu nặng nhất theo thứ tự vừa kể. Không lùi trước 11/2026. Đọc khi mở lịch, nhớ lại trong trang; lỗi thì báo, vẫn chọn ngày được.
7. **Khách nợ trong ngày** thay Khách nợ trong tuần. Chú thích gom vào nút "Chú thích".
8. **Đường dẫn cũ** vẫn dùng: `?ngay=` mở đúng ngày; `?tuan=` mở hôm nay nếu cùng tuần, không thì ngày đầu tuần đó; ngày chưa tới thì về hôm nay; `?cn=` như nay.
9. **Quán chưa dùng phiếu (anh chọn a):** ngày nằm trong một khoảng từ 7 ngày liền quán đó không có phiếu nào (từ 01/11 tới hôm nay) thì ô ghi "Chưa mở" xám, không đỏ, không tính thiếu (thẻ, Tất cả, lịch, dòng nhắc). Chưa đọc được danh sách phiếu thì giữ đỏ như cũ.
10. Câu "về bảng tuần Chốt ca" ở trang đối soát ca đổi thành "về Chốt ca" (chỉ chữ, tệp vùng khoá tiền, đã báo anh trong chat).

## Máy chủ (một tệp, chỉ thêm một hàm đọc)
`app_ca_lich(p_from text, p_to text, p_branch bigint default null)`: cần quyền chốt ca; khoảng tối đa 93 ngày; trả phiếu có trong khoảng: mã, quán, ngày, ca, trạng thái phiếu, trạng thái đối soát; người đối soát được quán đó có thêm trạng thái nhẹ (`app__ca_ds_row(id, true)`) của ca đã gửi mà chưa đối soát xong. Không số tiền, không tên người. Không sửa hàm nào đang chạy. Máy chủ chưa có hàm thì trang vẫn chạy (không dòng nhắc, lịch không màu).

## Không làm
- Không đổi luật chốt ca, đối soát, tiền, quyền, khoá; không đổi phiếu chốt ca và trang đối soát một ca (trừ một câu chữ ở mục 10).
- Không đổi bảng tuần ở trang khác (Đối soát cũ, Xếp lịch, Sổ thu chi).

## Phần giao cho người làm
- Viết lại `render` trong `pages/chot_ca.js`; giữ các hàm đang cho trang khác dùng (`doi_soat.js`, `phieu_ca.js`). Giữ lớp `.cw-c`, `data-b/s/d/id/ds/tab`, `ds-*`, `.cw-con`, `.cw-dv`, `.cw-dt` cho thẻ và ô.
- Hàm thuần (màu ngày, phiếu chưa xong, ngày mặc định, giới hạn ngày) ở `docs/js/chot_ca_ngay_tinh.js`, thử bằng `jsc -m`. Dùng lại `chon_ngay_tinh.js` (`oLich`, `thuNgay`) và kiểu dáng lịch của `duyet_buoi_ngay.js`.
- Quán đang xem nhớ chung như nay (`tcBranch`); "Tất cả" nhớ riêng để không ảnh hưởng trang khác.
- Bài thử mới `flow_ccn` (chu / qlt / ql / kt / nv, máy tính + 390px, nhiều mốc ngày kể cả 00:30); sửa `flow_cw76`, `flow_dsca`, `flow_stc1`, `flow_ds168`, `flow_gdnv` theo trang mới, không bỏ ý nào còn nghĩa. Chạy bộ vùng khoá tiền (`flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1–3`).
- Máy chủ: bài SQL cục bộ, chạy thử tự hoàn tác trên máy chủ thật, anh duyệt rồi mới chạy thật; không chạy giờ giao ca. Máy chủ trước, web sau.
