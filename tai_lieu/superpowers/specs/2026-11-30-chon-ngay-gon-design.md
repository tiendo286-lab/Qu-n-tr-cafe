# Duyệt theo buổi: thanh chọn ngày gọn (30/11/2026)

Trạng thái: ANH TIẾN DUYỆT 30/11/2026 ("duyệt", cả hai đề xuất), ĐÃ LÊN WEB 2026.12.01.3. Mẫu bấm thử: artifact 3ezrH3iKQoaXsRPAUEQZUk (số và tên giả).

## Vì sao
Anh Tiến: "thay đổi lại giao diện của duyệt theo buổi" → "sắp xếp ca" → "bảng chọn ngày đang bị quá dài". Ô chọn buổi (`#x2p-g`) gom buổi còn chờ, buổi đã duyệt trong tháng và buổi khác của ngày vào một danh sách, cuối tháng tới gần 90 dòng.

## Các cách đã cân nhắc
1. **Một dòng ngày + ba ca (anh chọn 30/11).** Gọn nhất, vừa điện thoại, thay luôn ô Xem ngày. Nhảy xa phải mở lịch.
2. Dải ngày còn chờ, vuốt ngang. Nhanh khi duyệt lần lượt; nhiều ngày chờ thì phải vuốt, ngày đã xong vẫn cần ô ngày riêng.
3. Giữ ô xổ, chỉ còn buổi chờ. Đổi ít nhất; tháng chờ nhiều vẫn dài.

## Anh đã chốt
- Cách 1.

## Nội dung (anh duyệt 30/11)
1. **Dòng ngày:** ◀ · nút ngày ("T2, 30/11 ▾") · ▶. ◀ ▶ nhảy tới NGÀY còn chờ trước / sau (nay nhảy từng buổi), vào ca chờ đầu tiên của ngày đó; không còn ngày nào thì mờ.
2. **Ba nút Sáng · Chiều · Tối:** số ca chờ, ✓ đã duyệt xong, – không ai nghỉ, viền đứt = chưa chốt ca. Màu như Tổng quan › Cả tháng: đỏ có giờ sai, vàng còn chờ, xanh đã duyệt xong, xám không ai nghỉ. Nút nào cũng bấm xem được.
3. **Lịch tháng** bật khi bấm nút ngày: mỗi ngày một ô, màu nặng nhất trong ba ca (đỏ, vàng, xanh, xám), ghi số ca chờ. Đổi tháng bằng ◀ ▶; ngày chưa tới không bấm được; ngày đã qua bấm được hết. Tháng khác còn ca chờ thì có dòng "Tháng 10 còn 2 ca chờ". Bấm ra ngoài hoặc Esc thì đóng. Máy tính: khung nổi; điện thoại: mở ngay dưới dòng ngày.
4. **Bên phải:** "Còn N ca chờ, ở M ngày".
5. **Bỏ** ô chọn buổi và ô Xem ngày. Chọn quán thì số và màu chỉ tính quán đó.
6. **Duyệt xong một buổi** thì tự sang buổi chờ kế tiếp như nay.
7. **Hỏi trước khi bỏ lựa chọn chưa lưu.** Đo 30/11 trên bản .24: chọn "Tự tìm người thay", đổi sang buổi khác rồi quay lại thì mất, không báo. Ba nút ca dễ bấm hơn nên dễ mất hơn → chỉ khi người dùng đã tự chọn / gõ mà chưa lưu thì hiện trong trang: "Ca này đang chọn dở, chưa lưu. Ở lại · Bỏ và chuyển". Áp cho ba nút ca, ◀ ▶, ngày trong lịch, và khung Sửa đang mở dở.
8. **Trang Yêu cầu duyệt** nhúng cùng bảng nên đổi theo.

## Không làm
- Không đổi bảng các cột, khung Sửa, chú thích màu, nút Duyệt, Tổng quan, Lịch sử, Trả tiền mặt.
- Không đổi cách tính x2, trừ, phạt, giờ công, quyền. Không có tệp SQL, không thêm hàm máy chủ.
- Không đổi đường dẫn `?ca=YYYY-MM-DD|Ca` (thông báo và trang khác đang dùng).

## Phần kỹ thuật (giao cho người làm)
- Vùng khoá 2: tệp `duyet_buoi_bang.js` nằm trong vùng; chỉ sửa phần `x2p-gnav` và nơi đổi `gcur`. Đã báo anh trong chat 30/11.
- Số liệu: `app_cv_todo` (chờ, mọi tháng) + `app_cv_done` (tháng) + `app_cv_thang` (trạng thái, giờ sai). `app_cv_thang` lỗi / không có thì chỉ dùng hai hàm đầu. Đọc tháng khác khi mở lịch tháng đó, nhớ lại trong trang; duyệt / sửa xong thì cập nhật ca đó.
- Hàm thuần (gộp trạng thái ca → ngày → tháng, ngày chờ trước / sau) để ở tệp riêng `docs/js/chon_ngay_tinh.js`, thử bằng `jsc -m`.
- Bài thử đang chọn buổi qua `#x2p-g` / `#x2p-d` (`flow_ccd4`, `flow_db229`, `flow_qt227`) đổi sang bấm thanh mới, giữ nguyên các ý kiểm tra. Bài mới `flow_cn` cho thanh này.
- Chạy đủ bộ vùng khoá 2 (chu / qlt / ql, máy tính + 390px). Nhánh `chan-gio-chot-ca` (web .25) đang lên, sửa cùng tệp ở dòng số bản → ghép lại trước khi đẩy.
- Đưa lên web: chỉ khi anh xem ảnh trang thật rồi bảo.
