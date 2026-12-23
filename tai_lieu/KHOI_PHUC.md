# Lấy lại dữ liệu từ gói sao lưu

Tài liệu cho anh Tiến. Phần A, B, C anh tự làm được. Phần D (dựng lại máy chủ thật) nhờ người làm web cùng làm.

## Trước hết, hiểu ba điều
1. **Từ 23/12/2026, mỗi đêm 03:15 Mac mini ở nhà tự chép toàn bộ dữ liệu + ảnh về máy** (Phần C). Đây là bản cứu quán khi mất máy chủ. Bản tự động 02:30 nằm cùng máy chủ: mất máy chủ là mất luôn. Gói ZIP tải từ web là bản dự phòng thứ hai.
2. **Công cụ khôi phục chỉ nạp vào một máy chủ TRỐNG.** Không xoá, không ghi đè. Có sẵn dù một dòng là nó từ chối. Vì vậy thử bao nhiêu lần cũng không hỏng dữ liệu đang chạy.
3. **Lỡ xoá một phiếu thì đừng khôi phục cả máy chủ** (sẽ mất mọi việc từ lúc chụp tới giờ). Làm Phần B để mở gói ra xem, tìm lại số cũ rồi nhập tay, hoặc nhờ người làm web.

## Thứ KHÔNG nằm trong gói
| Thứ | Cách xử lý khi mất máy chủ |
|---|---|
| Tài khoản đăng nhập và mật khẩu | Bản chép đêm của Mac mini CÓ (phần auth). Chỉ dùng gói ZIP thì làm bước D6: cấp mật khẩu tạm lại cho từng người |
| Ảnh phiếu ca, ảnh hoá đơn, ảnh tài liệu, ảnh cam kết (kho ảnh) | Gói ZIP chỉ giữ tên ảnh. Ảnh nằm ở bản chép đêm trên Mac mini: `~/Milano_sao_luu/anh/<kho>/…` (chỉ thêm, không bao giờ xoá) |
| Phần chạy riêng của Supabase (Edge Function) và khoá của nó | Mã nằm trong kho mã (`supabase/functions`), cài lại ở bước D5 và đặt lại khoá |
| Tệp và khoá của Công ty AI (`ai_tep`, `ai_cai_dat`), đăng ký thông báo (`ai_thong_bao`) | Cài đặt lại ở trang Công ty AI, bấm nhận thông báo lại |
| Dấu mật khẩu tạm (`account_temp_pw`) | Không cần, cấp mật khẩu mới là có |
| Các bản sao lưu tự động cũ | Không cần, máy chủ mới tự chụp lại từ đêm đầu |

## A. Mỗi tuần: tải gói
1. Vào web › Hệ thống › **Dữ liệu & sao lưu** › **Tải gói dữ liệu ZIP**.
2. Chờ dòng "Đã tạo gói ZIP: … đã đối chiếu từng bảng". Thấy "KHÔNG tạo được" thì chưa có gói: bấm lại, vẫn lỗi thì báo người làm web.
3. Cất gói ở nơi khác (ổ cứng ngoài hoặc Google Drive). Trong gói có lương và tiền của quán: đừng gửi vào nhóm chat.
4. Lỡ sửa sai từ hôm qua: ở bảng Sao lưu tự động hằng ngày, bấm **Tải về** ở bản đêm trước.

## B. Kiểm gói và diễn tập (mỗi tháng một lần nên làm)
Mở ứng dụng **Terminal** trên máy Mac, dán từng dòng rồi bấm Enter. Dòng 1 chỉ làm một lần.
1. `python3 -m venv ~/milano_dien_tap && ~/milano_dien_tap/bin/pip install pgserver psycopg2-binary`
2. `cd "$HOME/Milano App"` (thư mục này phải là bản mới nhất của web)
3. Kiểm gói: gõ `python3 cong_cu/khoi_phuc/goi_sao_luu.py ` (có dấu cách cuối), **kéo tệp ZIP thả vào cửa sổ**, Enter. Phải hiện **GÓI TỐT**.
4. Diễn tập: gõ `~/milano_dien_tap/bin/python cong_cu/khoi_phuc/dien_tap.py `, kéo tệp ZIP thả vào, Enter. Phải hiện **4/4 DIỄN TẬP ĐẠT**. Việc này chạy trên máy anh, không đụng web.
5. Hiện TỪ CHỐI / CHƯA ĐẠT / GÓI HỎNG: chụp màn hình gửi người làm web. "Cột khác gói" nghĩa là gói chụp lúc web ở phiên bản khác: cần lấy đúng phiên bản mã của ngày chụp.
6. Xong, bỏ thư mục tạm mà nó ghi ở dòng cuối vào Thùng rác (trong đó có dữ liệu thật).

## C. Bản chép mỗi đêm trên Mac mini (đã bật 23/12/2026)
- **Lịch:** 03:15 mỗi đêm. Mac ngủ hoặc tắt lúc đó thì chạy ngay khi mở lại. Công cụ: `~/Milano_tien_ich/sao_luu_dem/chay.sh` (bản trong kho: `cong_cu/sao_luu_dem/`).
- **Chép gì:** toàn bộ dữ liệu, cấu trúc, hàm, tài khoản đăng nhập (`du_lieu/<ngày_giờ>/milano.dump`), danh mục ảnh, lịch việc tự chạy, và **ảnh** (`anh/`, chỉ tải ảnh mới). Nằm ở `~/Milano_sao_luu/`. Không tự xoá bản cũ (mỗi bản khoảng 6 MB).
- **Tự kiểm mỗi lần:** nạp bản vừa chép vào một CSDL thử trên Mac, so số bảng, số hàm, số dòng từng bảng với máy thật. Lệch hoặc lỗi thì **Mac hiện thông báo "Sao lưu Milano bị lỗi"** và ghi vào `~/Milano_sao_luu/TRANG_THAI.txt`.
- **Anh xem nhanh:** mở tệp `~/Milano_sao_luu/TRANG_THAI.txt`. Dòng đầu phải là "… ĐẠT — dữ liệu 214 bảng …" với ngày hôm nay. Nhật ký đủ: `~/Milano_sao_luu/nhat_ky.txt`.
- **Chạy tay ngay:** `launchctl kickstart gui/$(id -u)/vn.milano.sao-luu-dem`. Tắt lịch: `launchctl bootout gui/$(id -u)/vn.milano.sao-luu-dem`.
- **Cần:** mã máy chủ `~/.milano_sbp` còn dùng được. Mã hỏng → thông báo lỗi "Không xin được tài khoản tạm".
- **Nên làm thêm:** chép thư mục `~/Milano_sao_luu` sang ổ ngoài hoặc Google Drive mỗi tháng (Mac mini hỏng là mất bản chép).

Cách cũ (chép gói ZIP anh tự tải, `cong_cu/chep_sao_luu/`) không cần bật nữa.

## D. Dựng lại máy chủ thật khi mất hết (cùng người làm web, khoảng nửa ngày)
**Cách nhanh (từ bản chép đêm của Mac mini):** tạo dự án Supabase mới, trống; bật `pgcrypto`, `pg_cron`, `pg_net`; nạp `milano.dump` của đêm gần nhất bằng `pg_restore --no-owner` (đủ bảng, hàm, quyền, tài khoản đăng nhập); nạp `cron.dump` hoặc chạy lại các `cron.schedule`; tải ảnh trong `~/Milano_sao_luu/anh/` lên lại đúng kho; làm tiếp bước 7–8 bên dưới. Mỗi đêm Mac đã tự nạp thử bản này vào Postgres trên Mac và đạt, nhưng **chưa diễn tập trên Supabase thật**: làm thử trên dự án mới trước khi trỏ web sang.

**Cách từ gói ZIP** (khi không có bản chép đêm): chưa diễn tập trên Supabase thật, mới diễn tập trên Postgres của máy Mac. Làm thử trên một dự án Supabase mới trước khi trỏ web sang.
1. Làm Phần B với gói định dùng: phải ĐẠT.
2. Tạo **dự án Supabase mới, trống**. Không dùng lại dự án đang có dữ liệu.
3. Lấy khung: thư mục tạm của Phần B có `khung/khung.sql` và `khung/khung_sau.sql`. Bật phần mở rộng `pgcrypto`, `pg_cron` trong dự án mới rồi chạy `khung.sql` (**không** chạy các tệp `supabase/*.sql` vào đây: chúng tự tạo sẵn vài dòng và công cụ sẽ từ chối).
4. Chạy thử rồi chạy thật (địa chỉ lấy ở Supabase › Connect, mật khẩu đặt trong biến `PGPASSWORD`, không dán vào lệnh):
   `~/milano_dien_tap/bin/python cong_cu/khoi_phuc/khoi_phuc.py <gói.zip> "host=<máy> port=5432 user=postgres dbname=postgres sslmode=require" --thu --cho-phep-may-xa <máy>`
   Hiện CHẠY THỬ ĐẠT thì bỏ `--thu` chạy lại. Phải hiện **KHÔI PHỤC XONG … md5 khớp từng bảng**. Lệch một bảng là nó tự hoàn tác hết.
5. Chạy `khung_sau.sql` (kho ảnh + lịch tự chạy). Cài lại Edge Function trong `supabase/functions` và đặt khoá.
6. **Tài khoản đăng nhập:** người làm web chạy trên dự án mới: `update public.accounts set auth_user_id = null, has_password = 0 where auth_user_id is not null and not exists (select 1 from auth.users u where u.id = accounts.auth_user_id);` rồi tạo người dùng `admin@milano.invalid` ở Authentication › Users (tick Auto Confirm) và gắn vào tài khoản Chủ **đang có**: `update public.accounts a set auth_user_id = u.id, auth_email = u.email, has_password = 1, must_change = 0 from auth.users u where u.email = 'admin@milano.invalid' and a.id = (select min(id) from public.accounts where system_role = 'chu');` (không chạy tệp 03, nó tạo thêm tài khoản mới). Sau đó Chủ vào web cấp mật khẩu tạm cho từng người.
7. Đổi địa chỉ máy chủ và khoá công khai trong mã web (`docs/js/sb.js`), đẩy lên.
8. Kiểm: số nhân viên, phiếu chốt ca, sổ thu chi tháng này, bảng công tháng này so với bản in / ảnh chụp cũ. Thêm thử một phiếu chi nhỏ rồi xoá.
