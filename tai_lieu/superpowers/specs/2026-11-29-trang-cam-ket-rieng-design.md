# Thiết kế: Cam kết ký trên web, gộp với Nội quy, có trang quản lý riêng (anh Tiến 29/11/2026)

## Vì sao làm
- Phần quản lý cam kết đang nằm chung trang theo dõi đọc nội quy, mỗi người một ô chọn nhỏ, khó nhìn. Anh Tiến muốn **một mục riêng để dễ quản lý**.
- Cam kết đang ký giấy, Kế toán phải nhận giấy rồi đánh dấu tay. Anh Tiến muốn **ký luôn trên web**.

## Anh Tiến đã chốt (29/11)
1. Menu có mục **Cam kết** riêng (cách 1), trang theo dõi cũ chỉ còn đọc nội quy.
2. **Không còn bản cam kết riêng.** Cam kết = "đã đọc và cam kết thực hiện Nội quy". Nhân viên đọc đủ các bài nội quy rồi ký **một lần**, ngay trong phần Nội quy.
3. Ký bằng **chữ ký tay vẽ bằng ngón tay** trên màn hình.
4. Nội quy có bản mới: chỉ đọc bài mới, **không ký lại**; màn hình ký ghi rõ chữ ký tính cho cả các lần cập nhật sau.
5. Người đã "Đã ký và nộp" bản giấy: coi như xong, không ký lại. Trang quản lý ghi rõ **ký giấy** hay **ký trên web**. Kế toán vẫn đánh dấu tay được cho người ký giấy. Bỏ trạng thái "Đã ký, chưa nộp", chỉ còn **Chưa ký / Đã ký**.
6. Hạn ký: **12 ngày từ ngày vào làm**; người đang làm mà chưa ký: 12 ngày từ ngày tính năng lên web. Phải đọc đủ các bài mới ký được.

## Không làm
- Không đổi quyền xem / sửa của quản lý (vẫn Kế toán hoặc Quản lý nhân viên). Quyền mới duy nhất: nhân viên tự ký cho chính mình.
- Không đụng tiền, đối soát, vùng khoá.
- Không soạn nội dung cam kết riêng, không ký lại theo từng bản nội quy.
- Không khẳng định giá trị pháp lý; đây là bằng chứng nội bộ (ai ký, lúc nào, lúc đó nội quy gồm những bài / bản nào).

## Các cách đã cân nhắc
- **Chỗ quản lý:** mục riêng trên menu (chọn) · một trang chia 2 thẻ (phải bấm thêm).
- **Cách ký:** bấm nút xác nhận (nhanh, yếu) · gõ lại họ tên · **ký tay bằng ngón tay (chọn)**.
- **Nội dung:** **gộp vào Nội quy, cách A (chọn)** · bản cam kết là một bài riêng có nút ký (phải soạn nội dung).

## Nhân viên: ký ở đâu, thế nào
- Trang **Nội quy** (`#/noi-quy`, danh sách bài): thêm khung **Cam kết thực hiện nội quy** ở cuối danh sách.
  - Chưa đọc đủ: "Đã đọc x/y bài. Đọc đủ các bài rồi ký ở đây." Nút Ký bị khoá.
  - Đọc đủ, chưa ký: nút **Ký cam kết** → mở màn hình ký.
  - Đã ký: "Đã ký ngày …" (ký trên web thì có nút **Xem bản đã ký**; ký giấy thì ghi "ký bản giấy").
- **Màn hình ký** (hộp nổi, vừa điện thoại 390px):
  - Câu cam kết (chữ cố định, *em tự soạn, anh sửa được*): "Tôi đã đọc, hiểu và cam kết thực hiện đúng Nội quy. Chữ ký này áp dụng cho các bài nội quy dưới đây và cả các lần cập nhật sau mà tôi xác nhận đã đọc."
  - Danh sách bài đang áp dụng kèm số bản.
  - Ô ký tay (nền trắng, mực đậm), nút **Xoá, ký lại**. Dưới ô in sẵn mã – họ tên trên hồ sơ và ngày giờ (*em tự quyết: không bắt gõ lại họ tên*).
  - Nút **Ký** chỉ bật khi đã có nét vẽ. Ký xong báo "Đã ký cam kết."
- **Việc hôm nay:** dòng "Ký cam kết" đổi chữ phụ thành "Đọc đủ nội quy rồi ký trên web" (kèm "Đã đọc x/y"), bấm mở `#/noi-quy` và cuộn tới khung ký. Hết khi đã ký (web hoặc giấy).
- Tài khoản không gắn hồ sơ nhân viên: không hiện khung ký.

## Quản lý: trang Cam kết (`#/cam-ket`)
Mẫu bấm thử: https://claude.ai/artifact/5yiB1VcmzxTXyYLbHeef8n

- Menu **Nội quy & quy trình**: Nội quy · Quy trình · **Theo dõi đọc nội quy** (tên mới của trang cũ, bỏ phần cam kết) · **Cam kết**.
- Trang Nội quy của nhân viên: đầu danh sách có thanh tiến trình "Đã đọc x/y bài" và hai bước ① Đọc đủ · ② Ký cam kết.
- Dòng tổng: Đã đọc đủ nội quy n/tổng · Đọc đủ, chờ ký n · Đã ký n/tổng · Chưa ký n · Quá hạn n (đỏ khi > 0).
- Lọc `?loc=`: `chua_ky` (mặc định) · `qua_han` · `da_ky` · `tat_ca`, mỗi nút có số đếm. Tìm theo mã / tên không dấu.
- Thứ tự: quá hạn lên đầu, rồi hạn gần nhất, rồi mã.
- Mỗi người một thẻ: mã – tên, cấp bậc, ngày vào làm, nhãn trạng thái (đỏ quá hạn / vàng chưa ký / xanh đã ký).
  - Chưa ký: hạn, **tiến trình đọc nội quy** (anh Tiến thêm 29/11): thanh "Đã đọc x/y bài", hai bước "Đọc đủ nội quy → Ký cam kết" (đọc đủ thì ghi "đang chờ ký"), và tên các bài chưa đọc; nút **Đã ký bản giấy** (đánh dấu tay).
  - Đã ký trên web: "Ký trên web · ngày giờ", nút **Xem chữ ký** (mở bản đã ký: câu cam kết, các bài / bản lúc ký, hình chữ ký, tên, ngày giờ).
  - Đã ký giấy: "Ký giấy · người nhận · ngày nhận".
  - Nút nhỏ **Sửa** → **Về Chưa ký**, có hỏi lại trong trang. Về Chưa ký với người ký web: chữ ký cũ bị gỡ khỏi hồ sơ (vẫn còn dấu trong nhật ký hệ thống), người đó phải ký lại.
- Đường cũ `#/theo-doi-noi-quy?loc=chua_ky` tự chuyển sang `#/cam-ket`.

## Máy chủ (một tệp SQL mới, số = số lớn nhất trong sổ tệp đã chạy + 1)
- Bảng `employee_commitments` thêm cột: `via` (`giay` | `web`), `signature` (chữ, hình PNG dạng `data:image/png;base64,…`, tối đa ~200 KB), `signed_name`, `signed_docs` (jsonb: id, tên, số bản từng bài lúc ký). Dòng cũ `da_ky_nop` → `via = 'giay'`.
- **Giữ nguyên giá trị trạng thái** `chua_ky` / `da_ky_nop` (em tự quyết: để các chỗ khác đang dựa vào `da_ky_nop` — Việc hôm nay, việc tự sinh, trang Nhân viên — không phải đổi). Dòng cũ `da_ky_chua_nop` vẫn tính là chưa xong; giao diện hiện "Chưa ký" kèm ghi chú "đã ký giấy, chưa nộp".
- `app_tl_sign(p_signature text)`: nhân viên tự ký. Kiểm tra: tài khoản có hồ sơ nhân viên đang làm; đã đọc đủ bản đang áp dụng của mọi bài nội quy; chưa ký; hình đúng dạng và cỡ. Ghi `da_ky_nop`, `via = 'web'`, tên, giờ, danh sách bài / bản; ghi nhật ký.
- `app_tl_signed(p_employee bigint)`: trả bản đã ký (kèm hình). Chỉ chính người đó, hoặc Kế toán / Quản lý nhân viên.
- `app_tl_set_commit`: chỉ nhận `chua_ky` và `da_ky_nop` (ghi `via = 'giay'`); về `chua_ky` thì xoá hình chữ ký. Quyền như cũ.
- `app_tl_follow`: thêm `via`, `signed_at` (không kèm hình, để trang nhẹ).
- `app__tl_commit_due`: ngày vào làm + 12; người vào trước ngày phát hành tính năng → ngày phát hành + 12 (thay mốc 18/11 cũ).
- `app_today_me` (bản mới nhất, tìm trước khi sửa): phần `commit` thêm số bài đã đọc / tổng.
- Bảng không cấp quyền cho `anon` / `authenticated`; hàm kiểm tra quyền bằng `coalesce(app_can(...), false)`. Dòng cuối ghi `app_migrations`. Chạy thử trong khối tự hoàn tác trước.

## Giao diện phải đổi
- Mới: `docs/js/pages/cam_ket.js`; khung ký + màn hình ký trong `docs/js/pages/tai_lieu.js` (trang Nội quy; phần vẽ chữ ký tách thành tệp nhỏ riêng để dễ thử).
- Sửa: `app.js` (menu, đăng ký trang), `nq_theo_doi.js` (bỏ cam kết, chuyển đường cũ), `hom_nay_viec.js` (chữ dòng Ký cam kết, đường dẫn việc Theo dõi cam kết), `nhan_vien.js` (cột Cam kết: Chưa ký / Đã ký, ghi giấy / web), các chỗ khác còn chữ "Đã ký, chưa nộp" / "nộp cho Kế toán" (dò `da_ky_chua_nop`, `cam kết` trong `docs/js`).
- Thứ tự lên web: chạy SQL trước, rồi mới đẩy giao diện. Tăng `docs/version.json`, ghi `app_releases`.

## Kiểm tra
- Bài thử máy chủ (theo kiểu `kiem_tra/noi_quy_cam_ket_123.sql`): chưa đọc đủ thì không ký được; ký hộ người khác không được; ký rồi không ký đè; người ngoài quyền không xem được chữ ký; Về Chưa ký xoá hình.
- Bài thử trình duyệt (máy tính + 390px): sửa `flow_nq141.js`, `flow_hn138.js`; thêm bài cho trang Cam kết (lọc, đếm, đánh dấu giấy, xem chữ ký, đường cũ tự chuyển) và cho màn hình ký (nút khoá khi chưa đọc đủ / chưa vẽ, vẽ rồi ký, không tràn ngang).
- Cập nhật `tai_lieu/TINH_NANG_DA_CHOT.md` mục Nội quy & Cam kết.

## Để người làm tự quyết
Màu, khoảng cách, chữ trên nút theo kiểu web đang dùng; cỡ ô ký; cách nén hình chữ ký.

## Bổ sung khi lên kế hoạch (29/11, sau khi đối chiếu bản web mới nhất 2026.11.29.12)
Bản thiết kế viết trên một nhánh cũ; bản web mới nhất đã có thêm **ảnh bản cam kết đã ký** (tệp 189, 27/11). Chỉnh cho khớp, không đổi điều anh Tiến đã chốt:
- Trang Cam kết mới **giữ nguyên phần ảnh bản giấy** (＋ Ảnh bản đã ký · Xem · Đổi · Xoá) cho người chưa ký và người ký giấy; chuyển từ trang theo dõi cũ sang. Người ký trên web thì thay bằng nút Xem chữ ký.
- Thẻ "Bản cam kết của tôi" ở trang Nội quy (đã có) được mở rộng thành khung ký; thanh "Tiến độ của tôi" đã có sẵn, chỉ thêm hai bước ① Đọc đủ · ② Ký cam kết vào khung ký.
- Máy chủ **vẫn nhận** trạng thái cũ `da_ky_chua_nop` ở `app_tl_set_commit` (để web cũ đang mở không lỗi); giao diện mới không còn nút chọn trạng thái này, dòng cũ hiện "Chưa ký · đã ký giấy, chưa nộp".
- **Không sửa `app_today_me`**: dòng Ký cam kết ở Việc hôm nay lấy số bài đã đọc từ phần `rules` đã có.
- `app_tl_my_commit` (tệp 189) trả thêm `via`, `signed_at`, `read`, `total`, `due`; `app_tl_follow` vá thêm `commit_via` (kiểu vá của tệp 189).
- Tệp máy chủ: `207_cam_ket_ky_web.sql`.
