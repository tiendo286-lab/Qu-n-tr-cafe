# Quyền & bảo mật sau đợt kiểm tra 23/12 — thiết kế (hạng mục 5)

Ngày: 23/12/2026 · Nhánh `quyen-bao-mat-2312` · worktree `~/Milano_wt/quyen-bao-mat`
Nguồn lỗi: báo cáo kiểm tra toàn bộ 23/12 (phần 2 — quyền, lộ thông tin, web thật), đã soát lại trên bản sao máy chủ (dữ liệu chép 23/12 10:35, sổ tệp tới 342).

## 1. Vì sao làm

Mục tiêu của web: chủ, quản lý, nhân viên làm việc hằng ngày trên điện thoại sao cho tiền và lương không sai, không lọt. Đợt kiểm tra thấy ba nhóm hở:

1. Web ẩn tiền quán khác nhưng **máy chủ vẫn trả** — ai biết gọi thẳng hàm là xem được doanh thu, thiếu thừa, khách nợ của cả chuỗi.
2. Mật khẩu chỉ cần 6 ký tự; **đăng xuất rồi mã phiên cũ vẫn dùng được khoảng 1 giờ**.
3. **Quản lý tổng tự cộng khoản lương HRM cho chính mình**, kể cả tháng đã chốt, không có nhật ký.

## 2. Anh Tiến đã chốt (23/12, chọn bằng nút)

| Câu hỏi | Anh chọn |
|---|---|
| Nhân viên xem tiền quán nào | **Siết: chỉ quán có ca hôm đó** — có lịch hoặc có tên trong ca ngày đó |
| Quản lý cơ sở xem nghỉ / x2 / điểm, trừ điểm nhân viên quán khác | Giữ như bây giờ |
| Ai cấp lại mật khẩu tài khoản Quản lý cơ sở | Giữ như bây giờ (theo tệp 306) |
| Khoá "sai 5 lần" lách được | **Chưa làm.** Chỉ nâng mật khẩu mới lên 8 ký tự và cho đăng xuất hết hiệu lực ngay |

## 3. Phạm vi

**Làm (3 đợt, mỗi đợt một tệp máy chủ + một lần đưa lên web):**

- Đợt 1 — tiền quán khác ở Chốt ca, phiếu ca, khách nợ.
- Đợt 2 — mật khẩu mới từ 8 ký tự; đăng xuất hết hiệu lực ngay.
- Đợt 3 — khoản cộng / trừ HRM nhập tay: không tự nhập cho mình, chặn tháng đã chốt, ghi nhật ký. **Vùng khoá 2 (lương).**

**Không làm trong hạng mục này:**

- Khoá 5 lần sai, đổi tên đăng nhập quản trị, ô Cloudflare (anh chọn chưa làm).
- Quản lý cơ sở xem / trừ điểm quán khác; cấp lại mật khẩu quản lý (anh chọn giữ).
- Chặn nhân viên mở phiếu ca ở quán mình không thuộc: không chặn — luật 22/12 (tệp 335) đã chốt "không chặn theo lịch"; từ 01/11 chỉ 1 / 391 phiếu như vậy.
- Quản lý xem tiền hàng hoá quán khác qua các trang Hàng hoá cũ (`#/hang-hoa/kiem-soat`, `#/hang-hoa/cu`, `#/hang-hoa/phieu-xuat`): để **đợt 4 riêng**, cần dò thêm và tránh đụng phiên đang làm Hàng hoá.
- Việc không phải mã: mật khẩu tài khoản Fabi lưu trong Chrome, khoá cầu nối AI, tên thật trong lịch sử kho (thuộc hạng mục 8).

**Điều tuyệt đối tránh:** nhân viên đang làm ca mà không chốt được ca; phiếu mất dòng thu chi / lương vì lưu đè từ bản đã ẩn; kế toán, quản lý được giao quán mất số đang cần để đối soát.

## 4. Các cách đã cân nhắc

**Đợt 1 — ẩn tiền quán khác**

| Cách | Được | Mất | Chọn |
|---|---|---|---|
| A. Một hàm gốc "người của quán ngày đó" trên máy chủ, mọi hàm trả tiền của ca đều hỏi hàm này | Sửa một chỗ, hết cả nhóm lỗi; sau này hàm mới dùng lại | Phải dò đủ các hàm đang trả tiền | **Chọn** |
| B. Chỉ ẩn thêm ở web | Nhanh | Chính là lỗ hổng hiện tại (gọi thẳng máy chủ vẫn thấy) | Bỏ |
| C. Giữ luật "thuộc quán theo hồ sơ", thu gọn hồ sơ từng người | Không đổi mã nhiều | 28 / 56 nhân viên thuộc cả 5 quán vì hồ sơ dùng để xếp lịch; anh đã chọn Siết | Bỏ |

**Đợt 2 — đăng xuất hết hiệu lực ngay**

| Cách | Được | Mất | Chọn |
|---|---|---|---|
| A. Mỗi lời gọi, máy chủ kiểm phiên của mã còn sống không (ở `app__pre_request`, đang chạy sẵn cho mọi lời gọi) | Hết hiệu lực ngay, kể cả "Đăng xuất mọi nơi" và khoá tài khoản | Thêm một lần tra theo khoá chính mỗi lời gọi (rất nhẹ) | **Chọn** |
| B. Rút thời hạn mã từ 60 phút xuống 10–15 phút | Chỉ đổi cài đặt | Vẫn còn 10–15 phút; điện thoại phải xin mã mới dày hơn | Bỏ |

**Đợt 3** chỉ có một cách hợp lý: thêm ba kiểm tra vào hai hàm lưu / xoá khoản.

## 5. Thiết kế

### Đợt 1 — tiền quán khác (tệp 343)

**Luật mới, một câu:** người không phải Chủ / Quản lý tổng / người có quyền tiền của quán đó chỉ thấy tiền của một quán trong một ngày khi **có lịch ở quán đó ngày đó, hoặc có tên / mở / nhận phần trong một phiếu ca của quán đó ngày đó.**

Hai hàm nội bộ mới:

- `app__nv_ca_ngay(a accounts, p_branch bigint, p_date text) → boolean` — "tham gia": có dòng `weekly_schedule_entries` trạng thái `ĐÃ XẾP` ở quán + ngày đó (cùng cách tra của `app__tep_quan_minh`), hoặc có trong `shift_report_staff` của một phiếu quán + ngày đó, hoặc là `created_by` / `completed_by` / người `claimed_by` / `prev_by` / `done_by` một phần của phiếu quán + ngày đó.
- `app__xem_tien_quan(p_branch bigint, p_date text) → boolean`:
  - Chủ, Quản lý tổng: được.
  - `app__stc_can(p_branch)` (quản lý được giao quán, quản lý tài chính của quán): được.
  - Vai Kế toán; vai nhân viên có quyền cộng thêm `ke_toan` / `doi_soat` / `xem_tat_ca` / `bao_cao`: được (giữ đúng như hôm nay — họ cần số để đối soát).
  - Còn lại (nhân viên thường, quản lý cơ sở không được giao quán đó): theo `app__nv_ca_ngay`.

Áp vào:

1. **`app_ca_overview`** (danh sách ca theo ngày): `revenue`, `cups`, `short_total`, `over_total` chỉ trả khi `app__xem_tien_quan(quán, ngày)`. Trạng thái ca, ai chốt, giờ ca vẫn trả cho mọi người (nhân viên cần để chọn ca mở phiếu). Thêm ô `xem_tien` (đúng / sai) cho web biết là "bị ẩn" chứ không phải "không có".
2. **`app__ca_get_loc`** (lọc phiếu ca):
   - Điều kiện "người của phiếu": bỏ vế `employee_branches`, thay bằng `app__nv_ca_ngay(a, r.branch_id, r.work_date)`. Các vế khác giữ nguyên (Chủ, Quản lý tổng, `app__stc_can`, người mở / hoàn thành / nhận phần, có tên trong phiếu).
   - Người ngoài phiếu: ẩn **toàn bộ phần tiền** — `moves`, `move_notes`, `debts`, `open_debts`, `recon_debts` thành mảng rỗng; `results` rỗng; doanh thu và các ô tiền đếm (`rev_start`, `rev_end`, `total_revenue`, `pos_*`, `reported_transfer`, `cash_counted`, `opening_cash`, `ipos_opening`, `cups`) thành trống; `staff` giữ tên và vai, bỏ lương tiền mặt và giờ vào / ra; `shortfalls` chỉ còn khoản của chính mình. Đặt `an_bot`, `an_doanh_thu` như cũ và thêm `an_tien: true`.
   - **Áp cả khi phiếu đang chốt** (trước đây chỉ ẩn khi đã gửi vì sợ lưu đè). An toàn vì: `app_ca_save` chỉ ghi phần mà người gọi đang giữ (`tien` / `nhan_su`), phần không giữ máy chủ tự lấy lại từ CSDL; người đã nhận phần thì là "người của phiếu" nên thấy đủ; web tải lại phiếu ngay sau khi nhận phần. Bài thử phải chứng minh đúng chuỗi này (mục 6).
3. **`app_ca_debt_week`** (khách nợ theo ngày / tuần của một quán): chỉ trả các phiếu có `app__xem_tien_quan(quán, ngày của phiếu)`.

Web:

- `docs/js/pages/phieu_ca.js`: phiếu có `an_tien` → một dòng báo "Bạn không có ca ở quán này ngày này nên phần tiền được ẩn." thay cho các khối tiền trống.
- `docs/js/pages/chot_ca.js`: quán + ngày có `xem_tien = false` → không vẽ thẻ "Khách nợ trong ngày", ghi một dòng tương tự.
- Trang cũ `#/quan-ly/doi-soat` không sửa: nó gọi đúng các hàm trên nên tự hết lộ.

Không đổi: quyền mở phiếu, nhận phần, lưu, gửi; mọi thứ Chủ / Quản lý tổng / quản lý được giao / kế toán đang thấy; phần `can_recon` / `recon_note` của `app_ca_get` (vùng khoá) không đụng.

### Đợt 2 — mật khẩu và đăng xuất (tệp 344 + cài đặt đăng nhập)

1. **Mật khẩu mới từ 8 ký tự:** cài đặt đăng nhập trên Supabase `password_min_length` 6 → 8 (chỉ áp khi ĐẶT mật khẩu; mật khẩu đang dùng vẫn đăng nhập được); trang Đổi mật khẩu báo "ít nhất 8 ký tự". Mật khẩu tạm quản lý cấp đã dài 8 sẵn.
2. **Đăng xuất hết hiệu lực ngay:** `app__pre_request` thêm kiểm tra — lời gọi của người đã đăng nhập mà mã có `session_id` và phiên đó **không còn** trong `auth.sessions` → từ chối bằng lỗi 401 "Phiên đăng nhập đã hết — hãy đăng nhập lại." Mã không có `session_id` (việc tự chạy, hàm quản trị, cầu nối AI) bỏ qua như cũ. Web nhận lỗi này thì đưa về trang đăng nhập (dùng lại cửa "Phiên đăng nhập đã hết" sẵn có trong `sb.js`).

An toàn: chỉ từ chối khi chắc chắn (vai đã đăng nhập, `session_id` là mã hợp lệ, tra không thấy phiên). Mọi lỗi bất ngờ trong lúc tra thì **cho qua** — thà hở như hôm nay còn hơn khoá nhầm cả web. Chạy thử tự hoàn tác trên máy chủ thật trước; sau khi chạy thật, đăng nhập thử ngay bằng tài khoản thử, hỏng thì chạy lại bản hàm cũ.

Giới hạn còn lại (ghi rõ, không sửa): ảnh trong kho ảnh không đi qua cửa này nên mã cũ còn tải ảnh được tới khi hết hạn (≤ 1 giờ).

### Đợt 3 — khoản cộng / trừ HRM nhập tay (tệp 345, vùng khoá 2)

Sửa `app_bc_hrm_khoan_save` và `app_bc_hrm_khoan_del`:

1. **Của mình:** người không phải Chủ không thêm / sửa / xoá khoản của **chính mình**; khoản của một **Quản lý tổng** chỉ Chủ nhập (đúng luật "Của mình" đã chốt, mục quyền của `TINH_NANG_DA_CHOT.md`). Khi sửa: xét cả người cũ lẫn người mới của khoản.
2. **Tháng đã chốt bảng công:** `app__thang_open(ngày)` sai → từ chối "Tháng … đã chốt bảng công — Chủ Mở lại rồi mới thêm / sửa / xoá khoản." Khi sửa: xét cả ngày cũ lẫn ngày mới. Áp cho mọi vai, kể cả Chủ.
3. **Nhật ký:** mỗi lần thêm / sửa / xoá ghi một dòng `audit_log` (`hrm_khoan_them` / `_sua` / `_xoa`: mã khoản, mã nhân viên, cộng hay trừ, số tiền cũ → mới, ngày, cơ sở).

Số thật trên bản sao: 113 khoản, **0** khoản tự nhập cho mình → không khoản nào đang có bị ảnh hưởng. Không đổi cách tính lương, không đổi số nào.

Web (`bang_cong` — khối Khoản cộng / trừ nhập tay): chỉ hiện đúng câu báo lỗi của máy chủ; không đổi bố cục.

## 6. Kiểm tra

- **Bài SQL trên bản sao** `kiem_tra/quyen_343_ban_sao.sql` (đóng vai bằng `request.jwt.claims`): nhân viên có lịch / có tên / không liên quan × phiếu đang chốt / đã gửi; quản lý được giao / không được giao; kế toán; Chủ. Kiểm từng ô tiền bị ẩn hay còn. So **trước – sau** kết quả `app_ca_get` của 50 phiếu gần nhất với vai Chủ, Quản lý tổng, quản lý được giao, kế toán: phải **giống hệt**.
- **Chuỗi lưu đè** (bản sao): người ngoài mở phiếu đang chốt (bị ẩn) → nhận phần → đọc lại (đủ) → lưu → các dòng thu chi, lương tiền mặt, khách nợ trong CSDL không mất dòng nào.
- **Đợt 2:** bản sao — xoá phiên rồi gọi bằng mã cũ → bị từ chối; mã không có `session_id` → vẫn chạy. Trình duyệt — đăng xuất rồi dùng lại mã cũ; đổi mật khẩu 7 ký tự bị chặn.
- **Đợt 3:** `kiem_tra/hrm_khoan_345_ban_sao.sql` — Quản lý tổng tự nhập / sửa sang mình / xoá của mình bị chặn; nhập cho người khác được; tháng đã chốt bị chặn cả ba thao tác; mỗi thao tác có một dòng nhật ký. Chạy thử tự hoàn tác trên máy chủ thật, so số khoản và tổng tiền trước – sau.
- **Trình duyệt** (máy tính + 390px): bộ vùng khoá tiền (`ds_thu/vung_khoa_tien.txt`) vì đụng `app_ca_get`; `flow_cm`, `flow_gio235` (chốt ca); bộ vùng khoá lương cho đợt 3; bài mới `flow_quyen343` (dòng báo ẩn tiền ở phiếu ca và Chốt ca; 3 vai).
- Trước khi chạy tệp thật: xem lại sổ tệp và `git fetch` (số 343–345 có thể đã có phiên khác lấy).

## 7. Việc để người làm tự quyết

Tên biến, câu chữ dòng báo, cách chia bài thử; có gộp đợt 2 vào cùng lần đưa lên web với đợt 1 hay không (miễn mỗi tệp máy chủ chạy và thử riêng).

## 8. Cần anh biết

- Sau đợt 1, nhân viên **không có lịch và chưa có tên trong ca** mở phiếu quán đó sẽ thấy dòng "phần tiền được ẩn". Người đi hỗ trợ đột xuất bấm nhận chốt ca hoặc được thêm tên vào ca là thấy lại ngay.
- Sau đợt 2, ai đang dùng mật khẩu 6–7 ký tự vẫn vào bình thường; chỉ lần đổi mật khẩu sau mới phải đủ 8.
- Sau đợt 3, muốn thêm khoản vào tháng đã chốt bảng công thì Chủ bấm Mở lại trước.
