# Web nhẹ khi sửa — thiết kế ngắn (anh Tiến chốt 16/12/2026 tối)

## Vì sao
Anh Tiến: "T muốn web nhẹ hơn" → "nhẹ khi sửa" → chọn "Em sửa web nhanh hơn": mỗi lần anh nhờ sửa / thêm tính năng thì AI làm xong nhanh hơn.
Đo 16/12: việc gộp "Máy sửa HRM" mất ~40 phút chỉ để chờ bài thử (5 lượt bộ lớn, mỗi lượt ~10 phút); mã web 165 tệp ~3 MB, Sổ thu chi > 2.100 dòng, Bảng lương theo ngày có dòng dài 3.000 chữ;
còn mã đã tắt / trang cũ chỉ để chuyển hướng; hai sổ ghi chép (bàn giao, luật đã chốt) gần 1 MB. (Mở web cho người dùng đã nhẹ: ~200 KB, ~1 giây — không phải việc này.)

## Mục tiêu / không làm
- Mục tiêu: bớt thời gian chờ bài thử, bớt thứ AI phải đọc mỗi phiên và mỗi lần sửa.
- Không làm: đổi cách tính tiền / lương, đổi quyền, xoá dữ liệu trên máy chủ, đổi giao diện người dùng thấy (trừ bỏ trang cũ / trùng anh đã tích). Không chia nhỏ trang lớn (anh không chọn — chỉ làm dần khi sửa tới).
- Phản mục tiêu: dọn xong mà mất luật đã chốt, mất ghi chép, hay web lỗi ở vùng tiền / lương.

## Cách làm (anh chọn 3 trong 4; thứ tự anh chốt "1 → 2 → 3")
Các cách đã cân nhắc: (a) bài thử nhanh hơn · (b) gọn tài liệu bàn giao · (c) dọn mã thừa, trang cũ · (d) chia nhỏ trang quá lớn — anh chọn a, b, c; bỏ d (việc lớn, dễ vỡ).

1. **Gọn tài liệu (không đụng web).** Sổ bàn giao chỉ giữ: tình trạng hiện tại, việc còn mở, bài học (tốc độ / công cụ), và ghi chép 2 tuần gần nhất; phần cũ hơn chuyển NGUYÊN VĂN sang tệp lưu trữ trong `tai_lieu/luu_tru/` (không xoá). Sổ luật đã chốt thêm mục lục ở đầu (mỗi mục một dòng); chỉ chuyển sang lưu trữ mục của trang đã bỏ hẳn — luật còn dùng giữ nguyên chỗ cũ. CLAUDE.md trỏ tới tệp lưu trữ.
2. **Bài thử nhanh hơn.** Bảng "phần web → bài thử liên quan" + một lệnh chạy nhanh tự chọn bài thử theo tệp đã sửa (máy tính + 390px). Lúc đang sửa chỉ chạy bộ nhanh; bộ đầy đủ (vùng khoá tiền, vùng khoá lương) chạy MỘT lần trước khi đưa lên web — sửa luật trong CLAUDE.md đúng như vậy. Sửa / bỏ bài thử còn tìm trang đã xoá (vd `flow_ccd` ý 10 tìm trang Chênh lệch cũ) để bộ đầy đủ đạt hết.
3. **Dọn mã thừa, trang cũ.** Bước 1 lập danh sách (cái gì, ở đâu, lớn bao nhiêu, rủi ro): mã đã tắt vẫn nằm trong tệp (vd chế độ đối soát cũ `isDs` trong Phiếu ca), trang cũ chỉ còn chuyển hướng, trang trùng, tệp / hàm không ai gọi. Gửi anh tích rồi mới xoá, từng đợt theo khu vực. Chỗ thuộc vùng khoá tiền / lương: báo anh trước (luật vùng khoá) và chạy đủ bộ thử vùng đó. Địa chỉ cũ vẫn tự chuyển sang trang mới; không xoá hàm máy chủ ở đợt này.

## Để người làm tự quyết
Ngưỡng "2 tuần", tên tệp lưu trữ, cách viết mục lục, cách chọn bài thử theo tệp (bảng tay hay dò import) — ghi vào phần "Em đã tự quyết" khi báo anh.
Nhiều phiên AI cùng ghi sổ bàn giao: làm nhanh, ghép lên `origin/main` mới nhất ngay trước khi đẩy, chỉ cắt phần cũ phía dưới để ít đụng đoạn phiên khác vừa thêm.
