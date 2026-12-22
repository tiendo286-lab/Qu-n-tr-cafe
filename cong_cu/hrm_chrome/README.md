# Milano — Lấy số liệu HRM (tiện ích Chrome)

**Lấy file (bản 0.1, phần 2).** Mỗi sáng từ 08:30 tiện ích tự: mở iPOS HRM › Bảng lương theo công ty → chọn kỳ lương tháng này
→ (bản 0.2) bấm **Tính lại lương** khi được → Thao tác › **Xuất cho chu kỳ này** → chờ HRM xử lý xong (khoảng 1 phút) → lấy file
→ trang Milano: web đọc file và lưu (giống bấm "Chọn Báo cáo lương HRM"). Ngày 1–5 lấy thêm tháng trước. Lỗi thì 1 giờ sau tự thử lại.

**Dọn file tải tay (bản 0.4.1 — anh Tiến chốt 22/12/2026).** Mỗi 15 phút tiện ích xoá **hẳn** (Chrome không cho tiện ích bỏ vào Thùng rác)
những file anh tự bấm tải từ trang iPOS HRM / IVT / Fabi, nằm thẳng trong thư mục Tải về và đã tải xong quá 1 ngày. File lưu chỗ khác,
trong thư mục con, hoặc tải từ trang khác (Gmail, web Milano…) thì giữ nguyên. Cần lại thì vào trang đó tải lại. Luật ở `fileCanDon` (core.mjs).
Tiện ích lấy số HRM và Fabi vốn không lưu file ra máy (Fabi từ 0.3.10).

**Máy sửa HRM (bản 0.2, phần 3 — anh Tiến chốt 15/12/2026).** Mỗi 15 phút tiện ích hỏi web việc của tuần đã **Chốt tuần** mà Chủ đã
bấm **Đồng ý** (hoặc anh đã tích "Từ nay tự lập không cần hỏi"), rồi làm lần lượt trên HRM:
0. Kiểm Bảng lương theo công ty của các tháng có việc: mọi dòng còn **"Chưa gửi phiếu lương"** (chỉ đọc) — có dòng đã gửi thì không sửa gì, báo lỗi.
1. **Thêm / gỡ lịch** ca bỏ: Lịch làm việc › đúng chi nhánh, tuần, hàng ca (Ca Sáng / Ca chiều / Ca tối), ngày › "+" › tích / bỏ tích đúng
   một người theo mã, giữ nguyên người khác (số người tích phải đúng ±1) › Cập nhật › mở lại ô kiểm. Trước khi thêm, máy báo web "bắt đầu"
   (đếm lần thử: lượt trước thêm rồi đứt thì lần sau thấy "có sẵn" vẫn coi là máy thêm — Hoàn lại gỡ được).
2. **Xoá phiếu** Chủ bấm Hoàn lại / thay số: tìm phiếu mang mã sổ › Xoá › Đồng ý › kiểm đã hết (xoá trước khi lập, kẻo HRM có hai phiếu cùng lúc).
3. **Lập phiếu** x2 / trừ: Phiếu cộng / trừ tiền › Thêm mới › Thêm từ Excel › chi nhánh + loại "Phiếu cộng tiền khác" / "Phiếu trừ tiền khác"
   › nạp file web làm › chỉ bấm Thêm khi HRM báo **Hợp lệ đúng số dòng**, không dòng lỗi. HRM bắt buộc cột Email NV mà file lương HRM
   không có email → mỗi lượt máy đọc **Danh sách nhân viên** HRM (chỉ đọc: mã · email dưới tên · họ tên) cho các mã cần lập, web điền vào file;
   mã chưa có email trên HRM thì file đó báo lỗi, không lập. Ghi chú phiếu kết thúc bằng mã sổ `· M<số>`;
   trước khi lập máy tìm mã này (lượt trước đứt giữa chừng thì không lập lại), sau khi lập kiểm lại đủ từng phiếu.
4. Báo web kết quả từng việc (sổ "Máy sửa trên HRM" ở Duyệt theo buổi › Chốt tuần) → **Tính lại lương** → lấy file mới → web đánh dấu
   việc "đã thấy trên HRM".

**Bù giờ quên chấm công (bản 0.3, bước 2 — anh Tiến chốt 17/12/2026).** Ca có lịch HRM mà nhân viên quên chấm **ra** (hoặc **vào**),
web có giờ ở phiếu ca, Chủ tích ở "└ Máy sửa HRM" → máy (sau bước lịch, trước bước phiếu): Bảng chấm công › chi nhánh, Tất cả bộ phận,
tuần › Lọc › chờ bảng nạp xong › đúng một hàng theo mã › ô ngày "06:55 - QCO" (giờ đang có phải đúng giờ web ghi) › hộp Thông tin công
(kiểm chi nhánh, ngày, ca, trạng thái "Quên checkout") › **Sửa công** › điền giờ còn thiếu theo phiếu ca web, lý do "Bù giờ ra theo
phiếu ca web · M<số>", tích **Phạt quên check-out** (giữ phạt 20.000đ như anh chốt) › Lưu lại › nạp lại bảng, kiểm ô "06:55 - 12:35".
Trước khi bấm máy báo web "bắt đầu"; ô đã có đúng giờ (lượt trước lưu rồi đứt) thì báo "có sẵn", không sửa lại. Không bao giờ bấm
**Xóa công**. Giờ máy đã bù không Hoàn lại được — sai thì sửa tay trên HRM (Bảng chấm công › Sửa công).

**Gỡ lịch để HRM bỏ phạt sai (bản 0.4, phần 4 — anh Tiến chốt 17/12/2026).** HRM tự phạt 200.000đ ca có lịch mà không chấm công;
web không phạt (nghỉ tự tìm người thay / quản lý đồng ý / đổi ca đã duyệt, nhờ quản lý tìm thì web lập phiếu trừ) → máy **gỡ lịch**
người nghỉ ở đúng hàng ca đó (Lịch làm việc › "+" › bỏ tích đúng một người), rồi Tính lại lương: HRM tự bỏ phiếu phạt. Đổi quán (web ghi
người làm ở quán khác hôm đó, không ghi gì ở quán bị phạt) → máy đọc mọi hàng ca của quán bị phạt ngày đó rồi bỏ tích người ở từng hàng,
báo web các hàng đã gỡ; Hoàn lại thì tích lại đúng các hàng đó. Hàng ca không đọc được giờ, người đã chấm công ở ca cần gỡ → máy dừng, báo
lỗi, không đoán. Web chỉ đưa việc gỡ lịch cho tiện ích từ bản 0.4.0 (bản cũ: web báo "cài lại tiện ích", máy chưa làm).

**Chốt lương theo ngày (bản 0.5, anh Tiến chốt 18/12/2026).** Từ bản này web chỉ giao việc của **ngày đã chốt lương** ở trang Đối soát lương HRM
(Chốt ngày = Đồng ý, không còn Chốt tuần / "Từ nay tự lập"); việc của ngày chỉ làm khi file HRM đã được Tính lại lương sau khi hết ngày đó.
Thêm việc **tiền ăn thông ca khác cơ sở** (phiếu cộng, ngày chốt bằng nút) và **khoản ngoài ca** anh đẩy ở thẻ Cuối tháng. Mỗi lần lấy file,
web so lại các ngày đã chốt: HRM đổi sau chốt thì ngày đỏ, ghi Lịch sử sửa HRM và báo Chủ. Anh bấm **Kiểm tra** ở một ngày đã chốt (máy làm
xong việc của ngày) → lượt máy kế tiếp không có việc sửa thì chỉ **lấy lại số liệu** tháng đó ("Đã lấy lại số liệu HRM để Kiểm tra."). Tiện ích chỉ
thêm phần lấy lại số liệu — phần còn lại do web tính, không phải cài lại khi web đổi.

**Bù cả ca thiếu chấm công (bản 0.6, anh Tiến chốt 22/12/2026).** Nhân viên đi làm (phiếu ca web có giờ vào – ra) mà HRM có lịch không có
công, HRM tự phạt 200.000đ → ở trang ngày anh bấm một trong hai nút "Máy bù cả ca · không phạt" / "Máy bù cả ca · phạt quên 40.000đ" rồi Chốt ngày.
Máy (bước cuối, cùng chỗ bù giờ): Bảng chấm công › đúng một hàng theo mã › ô ngày › hộp **Thông tin công** (kiểm chi nhánh, ngày, ca; chưa có giờ
vào / ra — đã đúng giờ thì báo "có sẵn") › đúng **một** nút Sửa / Thêm / Bổ sung công (không bấm "Chấm công") › hộp có hai ô giờ **trống**: điền giờ vào – ra theo
phiếu ca web, lý do "Bù cả ca theo phiếu ca web — anh Tiến chọn · M<số>", hai ô **Phạt quên check-in / check-out** cùng tích (có phạt) hoặc cùng
bỏ (không phạt) › Lưu lại › nạp lại, mở Thông tin công kiểm giờ vào / ra. Ô có khối giờ khác, có quên chấm, hộp khác dự kiến → dừng, báo lỗi,
không đoán. Không bao giờ bấm **Xóa công**; không Hoàn lại được (sai thì sửa tay trên HRM).
**CHƯA thử trên HRM thật** (chưa thấy hộp HRM của ô có lịch mà chưa có công) → mặc định máy **chạy thử**: đi hết các bước, điền xong rồi
**dừng trước Lưu lại**, đóng hộp không lưu, việc ghi lỗi "Chế độ thử bù cả ca (chưa lưu gì trên HRM): <các hộp / nút máy thấy và đã điền>". Anh
Chạy thử chỉ bấm nút **Sửa công** (nút khác: dừng trước khi bấm, báo tên nút); ô đã có đúng giờ cũng chỉ báo, **không** đóng việc "có sẵn".
Bù cả ca là bước **cuối** của lượt (sau mọi bù giờ). Anh xem đúng thì tích **"Cho máy bù cả ca thật"** ở cửa sổ tiện ích rồi bấm **Thử lại** ở trang ngày. Web chỉ đưa việc bù cả ca cho tiện ích từ bản
0.6.0 (bản cũ: web báo "cài lại tiện ích", việc vẫn chờ).

- Lỗi một bước: việc đó ghi "lỗi", dừng cả lượt (việc chưa làm vẫn chờ), 1 giờ sau mới thử lại. Việc Chủ vừa huỷ giữa lượt thì bỏ qua.
- **Chỉ một máy sửa HRM:** mỗi tiện ích có mã máy riêng; máy đang làm giữ lượt, máy thứ hai thấy "Máy khác đang sửa HRM" thì không làm
  (máy giữ lượt im quá 30 phút thì máy kia nhận). Nên chỉ bật "Cho máy sửa HRM" ở một máy.
- Máy chỉ làm việc của một ngày khi file HRM của tháng đã được **Tính lại lương rồi lấy về sau khi hết ngày đó** (lượt 08:30 —
  tháng trước chỉ tới ngày 5; hoặc bấm Kiểm tra): HRM chỉ tự phạt ca bỏ khi tính lại, file cũ hơn có thể thiếu. (Trước bản 0.5: theo tuần.)
- Lấy file theo thông báo chuông có giờ từ lúc máy bấm Xuất — bản xuất cũ (kể cả anh xuất tay trước đó) không nhận.
- **Tính lại lương** chỉ khi tháng chưa Chốt tháng trên web và mọi dòng bảng lương HRM đều "Chưa gửi phiếu lương".
- Không bao giờ bấm Gửi phiếu lương / Thanh toán / Huỷ gửi / Tính lương tháng 13. Không gọi thẳng máy chủ HRM, chỉ bấm trên trang.
- Không đọc, không lưu mật khẩu hay mã đăng nhập: dùng phiên HRM và Milano đang đăng nhập sẵn trên Chrome. Có thẻ Milano mở sẵn thì
  dùng thẻ đó (không đóng); không có thì mở thẻ nền rồi đóng, và khi không có việc thì 1 giờ mới hỏi lại.
- Số liệu HRM y hệt bản đang lưu thì không ghi lại. Tháng đã Chốt bảng công thì lượt tự chạy không ghi đè.
- Mỗi lần xuất, HRM tự gửi email báo đã xuất (của HRM, không tắt được từ đây).
- Cửa sổ tiện ích: "Lấy ngay tháng này", "Làm ngay việc đang chờ", bật / tắt từng phần.

## Cài trên máy Mac ở quán (một lần)
1. Chép thư mục này ra `~/Milano_tien_ich/hrm_chrome` (đúng đường dẫn này — trang web nhận mã tiện ích tính từ đường dẫn).
2. Chrome → `chrome://extensions` → bật **Chế độ dành cho nhà phát triển** → **Tải tiện ích đã giải nén** → chọn thư mục trên.
3. Trên Chrome đó đăng nhập sẵn **iPOS HRM** và **Milano** (tài khoản Chủ — máy tự Đồng ý thay Chủ chỉ khi thẻ Milano là Chủ).
4. Bấm biểu tượng tiện ích → **Lấy ngay tháng này** để thử. Hoặc mở Milano › Chốt tháng › Bảng lương theo ngày → **Lấy lại số liệu HRM**.

**Lên bản mới:** chép đè thư mục ở bước 1. Từ bản 0.2 tiện ích tự thấy bản mới trên đĩa và tự tải lại (trong vòng 15 phút);
riêng lần lên 0.1 → 0.2 phải bấm nút tải lại (↻) của tiện ích ở `chrome://extensions` một lần.

## Thử
`node cong_cu/hrm_chrome/test.mjs` (phần tính + kiểm `hrm_page.js` chép y hệt các hàm của `core.mjs`) ·
`node cong_cu/hrm_chrome/test_worker.mjs` (lượt máy với Chrome giả: thứ tự bấm, mã máy, kiểm chưa gửi phiếu lương, bù giờ, bù cả ca chạy thử / thật) · bài thử web
`kiem_tra/trinh_duyet/flow_hrm_nap.js`, `flow_hrm_may.js`.
