# Web thử trên Mac chạy bằng bản sao số thật

Dùng để bấm thử tính năng mới bằng số liệu thật **trên máy Mac**, trước khi đưa lên web thật.
Không đụng máy chủ thật, không đụng HRM.

> **Cảnh báo:** bản sao chứa dữ liệu thật (tên, lương…). Chỉ mở ở `127.0.0.1` trên máy này.
> Không chụp / gửi ảnh có số thật cho ai ngoài anh Tiến. Không đưa gì trong bản sao lên GitHub.

## Cách dùng

1. Lấy bản riêng từ bản gốc (bản gốc chép từ máy chủ thật bằng `~/Milano_tien_ich/ban_sao/chep.sh`):

   ```bash
   ~/Milano_tien_ich/ban_sao/lay.sh bln --moi
   ```

2. Bật web thử (một thư mục **mới**, hoặc thư mục web thử đã dùng trước đó):

   ```bash
   kiem_tra/that/dung_web.sh /đường/dẫn/thư_mục_mới bln        # cổng mặc định 8942
   ```

3. Mở `http://127.0.0.1:8942/index.html?vai=chu` — đổi `vai=qlt` (Quản lý tổng) hoặc `vai=ql` (Quản lý) để xem như vai đó.
   - `chu`: tài khoản Chủ đăng nhập gần nhất; `qlt` / `ql`: tài khoản đầu tiên có vai đó (không bị khoá).
4. Tắt: `Ctrl+C` ở cửa sổ đang chạy `dung_web.sh`.

## Bên trong

- `dung_web.sh` chép `docs/` sang thư mục web, thay `js/sb.js` bằng `sb_that.js`, cài `cau.sql` vào bản sao, rồi chạy `cau_bs.py`.
- `cau_bs.py` phục vụ trang web (cổng `C`, không cho trình duyệt giữ bản cũ) và cầu nối (cổng `C+1`):
  - `POST /rpc/<app_*>` với `{"args": {...}, "vai": "chu"}` → gọi hàm như PostgREST; lỗi trả HTTP 400 `{message, code, details, hint}`.
  - `POST /sel/<bảng>` → đọc bảng (chỉ đọc), thay cho `sb.from(bảng).select(...)`.
  - Mỗi lời gọi chạy với vai `authenticated` và tài khoản của vai, nên quyền và RLS giống máy chủ thật.
- `cau.sql` (`app__cau_goi`, `app__cau_sel`) **chỉ cài vào bản sao**, không phải tệp `supabase/`.
- Chỉ nối `127.0.0.1:54317`, CSDL `milano_<tên>`; từ chối chạy với bản gốc (`goc`).

## Máy giả + HRM giả (thay tiện ích HRM khi thử)

- `may_gia.py` làm một lượt như tiện ích: hỏi web việc máy của ngày đã chốt, báo xong / lỗi giả, rồi "HRM giả" (`hrm_gia.mjs`) sửa file HRM đang lưu,
  lưu lại với giờ mới, ghi nhật ký Tính lại lương + Lấy file, cho web so lại các ngày đã chốt. Không đụng HRM thật.
- Bản sao mới chưa có nhật ký máy: chạy `--chi-lay` trước (như lượt lấy file 08:30) thì ngày mới đủ điều kiện chốt / máy mới nhận việc.

  ```bash
  ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/may_gia.py --web http://127.0.0.1:8942 --chi-lay      # chỉ lấy file
  ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/may_gia.py --web http://127.0.0.1:8942 [--loi 12,15]  # một lượt việc
  ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/may_gia.py --web http://127.0.0.1:8942 --chi-lay --doi MA:2026-12-05:LHP:200000   # HRM đổi số sau chốt
  ```
- Bài thử HRM giả: `node kiem_tra/that/hrm_gia_thu.mjs` (mong đợi: ĐẠT).

## Không làm được trên web thử

- Ghi bảng trực tiếp, kho ảnh, hàm quản trị tài khoản (cấp mật khẩu, khoá…).
- Việc chạy theo giờ của máy chủ (cron) và lời gọi ra ngoài — bản sao chỉ ghi lại, không gửi.
- Thời gian chạy trên Mac khác máy chủ thật: không dùng để đo tốc độ.

## Làm mới số liệu

- `~/Milano_tien_ich/ban_sao/chep.sh` chép lại từ máy chủ thật (~2 phút); tự từ chối chạy trong giờ giao ca.
- Sau đó `lay.sh bln --moi` để lấy lại bản riêng từ bản gốc mới (mọi thứ đã thử trên bản riêng cũ sẽ mất).

## Bài thử

```bash
TMPDIR=<thư mục tạm> ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/thu_cau.py   # mong đợi: ĐẠT 5/5
```

Bài này dựng lại `milano_bln` từ bản gốc, bật web thử ở cổng 8952 và kiểm: trang lương theo ngày có dòng và không lỗi (C1),
vai Quản lý tổng (C2), bật / tắt một dấu (C3), hàm không có → HTTP 400 (C4), từ chối bản gốc (C5).
