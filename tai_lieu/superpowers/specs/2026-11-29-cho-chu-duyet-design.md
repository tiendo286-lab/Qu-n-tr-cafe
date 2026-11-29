# Tab "Chờ Chủ duyệt" + Quản lý tổng duyệt nghỉ x2 — thiết kế (29/11/2026)

Hình mẫu anh Tiến đã xem (máy tính + điện thoại): https://claude.ai/artifact/1aGyXyNY7xvU86Z5bH7au8

## Vì sao
Việc chờ anh Tiến duyệt đang nằm rải ở 6–7 trang; anh phải mở từng nơi mới biết còn gì chờ mình. Ngày 29/11 đếm được 332 việc đang chờ mà phần lớn anh không biết (40 ca nghỉ & làm thay, 286 khoản phạt, 4 số sửa, 2 khoản xin Quán chịu). Ca nghỉ & làm thay chờ duyệt còn chặn đối soát ca, kéo theo chưa chốt được tháng.

## Anh Tiến đã chốt (29/11)
1. Làm **một tab riêng** gom mọi hạng mục cần Chủ duyệt — "gom cả 8 loại".
2. Phần Nghỉ & làm thay trong tab **giữ như cũ**: đúng "bảng theo ca" anh chốt 28/11 (mỗi lần một buổi = ngày + ca, đủ lịch 4 cơ sở, duyệt ngay tại cột). Không có ô tích / duyệt hàng loạt.
3. **Trang Nghỉ & làm thay cũ giữ nguyên** (quản lý vẫn phân loại ở đó).
4. Vị trí trên menu, tích nhiều khoản phạt, hiện cả ghép ca + khiếu nại: anh đồng ý theo hình mẫu.
5. **Duyệt nghỉ x2: Quản lý tổng và Chủ ngang quyền nhau.**

## Mục tiêu
- Mở một tab là thấy tổng số việc chờ và từng loại; duyệt / từ chối được ngay tại đó.
- Menu có chấm số việc đang chờ.
- Quản lý tổng duyệt được nghỉ x2 như Chủ, để việc này không dồn về một mình anh.

## Không làm
- Không đặt luật duyệt mới, không đổi cách tính tiền, lương, x2.
- Không sửa các hàm duyệt đang có (trừ đúng phần quyền x2 ở Phần B).
- Không bỏ, không đổi trang cũ nào: duyệt ở trang cũ vẫn được như hiện nay.
- Không đụng vùng khoá tiền đối soát. Nếu lúc làm thấy buộc phải sửa mã trong vùng khoá thì dừng, báo anh trước.
- Không gom các việc "chỉ Chủ làm được" nhưng không phải chờ duyệt (mở lại tháng, mở khoá mục tự đối soát, phân quyền).

## Phần A — Tab "Chờ Chủ duyệt"

### Tám loại việc
| # | Loại | Ai duyệt được | Nút ngay trong tab | Trang gốc (nút "Xem") |
|---|---|---|---|---|
| 1 | Nghỉ & làm thay | Chủ, Quản lý tổng (Phần B) | Nhúng nguyên bảng theo ca, thẻ "Chờ duyệt" | Nghỉ & làm thay |
| 2 | Phạt việc quá hạn | Chủ | Phạt / Bỏ qua; tích nhiều khoản | Quá hạn & phạt |
| 3 | Sửa số khác máy Fabi | Chủ | Duyệt số sửa / Từ chối | Trang đối soát của ca |
| 4 | Xin Quán chịu | Chủ | Đồng ý / Từ chối | Chênh lệch tiền |
| 5 | Xác nhận đã nhận tiền rút về | Chủ | Đã nhận | Sổ thu chi › Tổng |
| 6 | Tiền chờ về quá 3 ngày | Chủ (Quán chịu) | Chỉ có "Xem" (phải chọn trừ tiền hay quán chịu ở trang gốc) | Sổ thu chi |
| 7 | Ghép ca thừa với ca thiếu | Chủ, Quản lý tổng | Duyệt / Từ chối | Chênh lệch tiền |
| 8 | Khiếu nại nghỉ / làm thay | Chủ, Quản lý tổng | Chỉ có "Xem" (phải chọn x2 / giờ trừ ở trang gốc) | Nghỉ & làm thay › Đã duyệt |

### Trang trông thế nào (theo hình mẫu)
- Đầu trang: tên trang + tổng số việc chờ.
- Hàng 8 ô số đếm (điện thoại: 2 cột). Ô có việc thì sáng, ô bằng 0 thì mờ; bấm ô nhảy xuống nhóm.
- Nhóm Nghỉ & làm thay đứng đầu, là đúng khối bảng theo ca đang chạy ở trang Nghỉ & làm thay (dùng chung một khối mã, không viết lại).
- Các nhóm còn lại: mỗi việc một dòng (cơ sở · ca · ngày · nội dung · ai gửi) + nút quyết + "Xem". Mỗi nhóm hiện 3 việc đầu, còn lại bấm "Xem tất cả N việc" để mở đủ ngay tại chỗ.
- Nhóm bằng 0 không vẽ; cuối trang một dòng liệt kê các loại đang không có việc.
- Sau mỗi lần duyệt: dòng đó biến mất, số đếm ở ô, ở đầu trang và ở menu giảm theo; không tải lại cả trang.
- Từ chối / Bỏ qua luôn hỏi lý do (các hàm hiện có đã bắt buộc lý do).
- Chống bấm trùng: đang gửi thì khoá nút (bài học tệp 208, 213).

### Menu
- Mục mới "Chờ Chủ duyệt" ngay dưới "Việc hôm nay", nhóm Vận hành, kèm chấm số.
- Tài khoản Chủ thấy đủ 8 loại. Quản lý tổng cũng thấy mục này nhưng chỉ gồm 3 loại mình duyệt được (1, 7, 8). Các vai trò khác không thấy mục và không mở được đường dẫn.

### Máy chủ
- Thêm **một hàm chỉ đọc** trả về số đếm + danh sách việc chờ của cả 8 loại trong một lần gọi; chỉ Chủ và Quản lý tổng gọi được, Quản lý tổng chỉ nhận 3 loại của mình. Thêm một hàm đếm thật nhẹ cho chấm số ở menu.
- Hàm chỉ đọc bảng sẵn có, không ghi gì, không tạo bảng mới. Phải mở nhanh (mục tiêu dưới 1 giây trên máy chủ thật); không gọi lại các hàm nặng của Sổ thu chi.
- Bấm duyệt gọi đúng hàm duyệt sẵn có của từng loại: nghỉ x2 (`app_cv_approve`), phạt (`app_pc_penalty_set`), số sửa (`app_ds2_fix_decide`), Quán chịu (`app_stc_gap_approve`), tiền rút (`app_fund_withdraw_confirm`), ghép ca (`app_gap_match_approve`).
- Tệp SQL mới, số thứ tự lấy ngay trước khi chạy (xem sổ tệp + `origin/main`), chạy lại được, dòng cuối ghi sổ tệp.

## Phần B — Quản lý tổng duyệt nghỉ x2 như Chủ
- Máy chủ: mọi chỗ của nghỉ & làm thay đang chỉ cho Chủ (duyệt, sửa ca đã duyệt rồi duyệt lại, huỷ duyệt) đổi thành Chủ **hoặc** Quản lý tổng. Không đổi cách tính x2 / trừ giờ. Quản lý cơ sở vẫn không duyệt được.
- Giao diện: dò mọi nơi đang ẩn nút hoặc ghi chữ theo "chỉ Chủ" của phần này (trang Nghỉ & làm thay, khung Nghỉ & làm thay trong trang đối soát ca, bảng tuần Chốt ca, lời nhắc) và sửa cho khớp — bài học lỗi bước 129: đổi quyền ở máy chủ phải dò cả giao diện.
- Chữ "Chờ Chủ duyệt x2" ở các trang đổi thành "Chờ duyệt x2".
- Đây là thay đổi quyền, làm thành **một tệp SQL riêng + một bản web riêng**, lên trước Phần A, để có lỗi thì hoàn lại gọn.

## Hệ quả anh cần biết
- Quản lý tổng vừa phân loại vừa tự duyệt được cùng một ca: bước kiểm tra chéo của Chủ ở nghỉ x2 không còn bắt buộc. Nhật ký vẫn ghi ai duyệt.
- 286 khoản phạt: tích nhiều khoản rồi bấm "Phạt" thì web hỏi **một số tiền áp cho mọi khoản đã tích**; muốn mỗi khoản một số khác thì phạt riêng từng khoản.

## Em tự quyết (anh sửa được)
1. Thứ tự nhóm cố định như bảng trên; mỗi nhóm hiện trước 3 việc.
2. Loại 6 và 8 chỉ có nút "Xem" vì phải chọn thêm thông tin ở trang gốc.
3. Quản lý tổng thấy tab với 3 loại của mình; tên mục trên menu của Quản lý tổng là "Chờ duyệt".
4. Không lọc theo cơ sở ở bản đầu; thêm sau nếu anh cần.
5. Thứ tự làm: Phần B trước, Phần A sau.
6. Ngang quyền ở Phần B gồm: duyệt, sửa ca đã duyệt rồi duyệt lại (`app_cv_approve`, phần `is_owner` của `app_cv_get`, điều kiện trong `app_cv_save` / `app_cv_save_one`, người nhận thông báo "có ca chờ duyệt"). **Không gồm** quyền sửa tháng đã khoá (quá ngày 5 tháng sau, `app__cv_open`): vẫn chỉ Chủ, vì đó là khoá tháng chứ không phải việc duyệt.

## Các cách đã cân nhắc
- **Một hàm đọc gom ở máy chủ + nút gọi hàm duyệt sẵn có (chọn).** Mở nhanh, không đặt luật mới; cần một tệp SQL chỉ đọc.
- Tab tự gọi lần lượt hàm của 6–7 trang cũ rồi gom số: không cần SQL nhưng mở rất chậm (Sổ thu chi phải tải theo từng cơ sở, từng tháng) và chấm số ở menu không làm nổi.
- Chỉ làm trang dẫn đường (số đếm + đường dẫn sang trang cũ): rẻ nhất nhưng anh vẫn phải đi 6–7 nơi để bấm duyệt, không đạt mục tiêu.

## Kiểm tra
- Bài thử trình duyệt mới cho tab (Supabase giả lập), máy tính + điện thoại 390px không tràn ngang: Chủ thấy 8 loại, duyệt / từ chối thì số giảm, bấm trùng chỉ gửi một lần; Quản lý tổng chỉ thấy 3 loại; quản lý cơ sở / nhân viên không thấy mục, mở thẳng đường dẫn bị chặn.
- Bài thử máy chủ cục bộ: hàm đọc trả đúng số theo vai trò, người khác gọi bị từ chối; Quản lý tổng duyệt được x2, quản lý cơ sở vẫn bị chặn.
- Chạy lại bài sẵn có của Nghỉ & làm thay (`flow_x2p`, `flow_cv`, `flow_cv50`) và của trang đối soát ca (`flow_ql_tu_ds`, `flow_dsca`) — phải đạt như trước.
- SQL chạy thử tự hoàn tác trên máy chủ thật trước khi chạy thật; không chạy giờ giao ca.

## Để người làm tự quyết
Tên hàm, tên đường dẫn, cách tách khối bảng theo ca ra dùng chung, cách vẽ chi tiết từng dòng (theo kiểu web đang có).
