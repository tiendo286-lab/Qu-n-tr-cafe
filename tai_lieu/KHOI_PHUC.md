# Lấy lại dữ liệu từ gói sao lưu

Tài liệu cho anh Tiến. Phần A, B, C anh tự làm được. Phần D (dựng lại máy chủ thật) nhờ người làm web cùng làm.

## Trước hết, hiểu ba điều
1. **Gói ZIP tải từ web là thứ cứu được quán.** Bản tự động 02:30 nằm cùng máy chủ: mất máy chủ là mất luôn.
2. **Công cụ khôi phục chỉ nạp vào một máy chủ TRỐNG.** Không xoá, không ghi đè. Có sẵn dù một dòng là nó từ chối. Vì vậy thử bao nhiêu lần cũng không hỏng dữ liệu đang chạy.
3. **Lỡ xoá một phiếu thì đừng khôi phục cả máy chủ** (sẽ mất mọi việc từ lúc chụp tới giờ). Làm Phần B để mở gói ra xem, tìm lại số cũ rồi nhập tay, hoặc nhờ người làm web.

## Thứ KHÔNG nằm trong gói
| Thứ | Cách xử lý khi mất máy chủ |
|---|---|
| Tài khoản đăng nhập và mật khẩu | Làm bước D6: cấp mật khẩu tạm lại cho từng người |
| Ảnh phiếu ca, ảnh hoá đơn, ảnh tài liệu, ảnh cam kết (kho ảnh) | Gói chỉ giữ tên ảnh. Ảnh không có bản sao nào khác: muốn giữ phải tải riêng trong Supabase › Storage. Không có thì số liệu vẫn đủ, chỗ ảnh để trống |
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

## C. Tự chép ra nơi khác mỗi tuần (anh tự bật)
**Cách 1, không cần mật khẩu nào (nên dùng):** anh vẫn tự bấm tải gói mỗi tuần, máy Mac lo kiểm và chép sang ổ khác, giữ 12 bản. Quên tải quá 8 ngày thì máy báo.
1. Tạo thư mục: `mkdir -p ~/.milano_sao_luu ~/Library/LaunchAgents`
2. `cp "$HOME/Milano App/cong_cu/chep_sao_luu/cau_hinh.vi_du.json" ~/.milano_sao_luu/cau_hinh.json`, mở tệp đó và sửa `noi_luu` thành thư mục trên ổ ngoài (thư mục phải có sẵn).
3. Chạy thử một lần: `/usr/bin/python3 "$HOME/Milano App/cong_cu/chep_sao_luu/chep_sao_luu.py"`. Máy hỏi quyền đọc thư mục Tải về hoặc ổ ngoài thì bấm Cho phép. Phải hiện "đã chép … md5 khớp".
4. Cài lịch Thứ Hai 10:00: `sed -e "s#THU_MUC_CHUA_SCRIPT#$HOME/Milano App#" -e "s#THU_MUC_NHA#$HOME#" "$HOME/Milano App/cong_cu/chep_sao_luu/vn.milano.chep-sao-luu.plist.mau" > ~/Library/LaunchAgents/vn.milano.chep-sao-luu.plist`
5. Bật: `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/vn.milano.chep-sao-luu.plist`. Tắt: `launchctl bootout gui/$(id -u)/vn.milano.chep-sao-luu`.
6. Chạy theo lịch có thể bị Mac chặn đọc Tải về / ổ ngoài: khi đó có thông báo lỗi; vào Cài đặt hệ thống › Quyền riêng tư › Quyền truy cập toàn bộ ổ đĩa, thêm `/usr/bin/python3`. Nhật ký: `~/.milano_sao_luu/nhat_ky.txt`.

**Cách 2, máy tự đăng nhập và tải (chưa nên bật, chờ anh quyết):** máy chủ chỉ cho tài khoản Chủ tải gói, nên cách này phải cất mật khẩu Chủ trong Keychain của máy Mac. Nếu anh đồng ý: thêm vào cấu hình `"cach": "may_chu"`, `"url"`, `"khoa_cong_khai"` (khoá công khai web đang dùng), `"email"` (email đăng nhập nội bộ của Chủ); cất mật khẩu bằng `security add-generic-password -s milano-sao-luu -a <email> -w` (lệnh sẽ hỏi mật khẩu, không gõ mật khẩu vào dòng lệnh). Không dùng khoá quản trị `service_role` / `sbp_`.

Script chỉ dọn tệp do chính nó tạo (đúng mẫu tên, có trong sổ, chưa ai sửa), không đụng tệp khác.

## D. Dựng lại máy chủ thật khi mất hết (cùng người làm web, khoảng nửa ngày)
Chưa diễn tập trên Supabase thật, mới diễn tập trên Postgres của máy Mac. Làm thử trên một dự án Supabase mới trước khi trỏ web sang.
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
