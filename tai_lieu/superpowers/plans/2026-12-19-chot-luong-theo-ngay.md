# Chốt lương theo ngày — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang Đối soát lương HRM chạy theo từng ngày: duyệt xong mới so → chọn ngay ở cột Xử lý → Chốt ngày khoá cứng → máy sửa HRM → Kiểm tra / báo đỏ khi HRM đổi. Thêm thẻ Cuối tháng 4 bước và thẻ Theo nhân viên xem từng người. Làm hết, thử hết trên Mac bằng bản sao số thật tháng 12, rồi lên web **một lần**.

**Architecture:**
- **Máy chủ:**
  - Khoá ngày gắn vào cửa khoá tháng đang có (`app__cv_open`). Cửa này đang chặn ~29 hàm sửa và các trigger trên bảng.
  - Thêm 3 bảng: ngày, số lúc chốt, lịch sử.
  - Sổ máy `hrm_sua_so` giao việc theo ngày đã chốt, không theo tuần nữa.
- **Web:**
  - Mọi phép so vẫn tính trong trình duyệt từ `bangLuongNgay`. Không đổi luật tính.
  - Thêm các mô-đun thuần (ngày / sau chốt / cuối tháng / từng người) và giao diện mới.
- **Tiện ích 0.5.0:** chỉ thêm việc "lấy lại số liệu khi có yêu cầu Kiểm tra".
- **Thử bằng số thật:** web thử chạy trên Mac, gọi bản sao Postgres qua một cầu nối. Máy giả và HRM giả thay cho tiện ích.

**Tech Stack:**
- JS thuần (ES modules) trong `docs/js`.
- plpgsql: Supabase, và bản sao Postgres 17 cổng 54317 (`~/Milano_tien_ich/ban_sao`).
- Tiện ích Chrome MV3 `cong_cu/hrm_chrome`.
- `node` cho bài thử thuần.
- Playwright (`~/Milano_tien_ich/venv_pw`, `channel='chrome'`).
- Trình duyệt giả lập `kiem_tra/trinh_duyet`.
- Python 3.9 cho cầu nối (chỉ dùng `psql`, không cài thêm gói).

**Spec:** `tai_lieu/superpowers/specs/2026-12-18-chot-luong-theo-ngay-design.md`.
- Anh chốt 18/12 khuya.
- Khi lên kế hoạch (19/12) anh chọn:
  - thử trên Mac bằng bản sao số thật;
  - máy giả làm, chưa đụng HRM;
  - chỉ bản máy tính;
  - làm hết, thử hết rồi mới lên web.

## Global Constraints

**Bảo mật**
- Kho công khai. Mã, bài thử, tài liệu và lời ghi commit **không** chứa: tên thật, mã nhân viên thật, số tiền thật, mã bí mật.
- Số thật chỉ nằm ở bản sao `milano_<tên>` và scratchpad. Ảnh có số thật chỉ gửi riêng anh.

**Vùng khoá**
- **Vùng khoá 2:** không đổi số web tính (giờ công, x2, trừ, phạt). `bangLuongNgay`, `phieuHrm`, `app_bang_cong`, `app__gio_*` giữ nguyên kết quả. Chỉ thêm: khoá, cách hiện, cách coi dòng nào là khớp. Bản thiết kế là phần "báo anh trước khi sửa".
- **Vùng khoá 1** (tiền đối soát ca): không sửa. Nhưng vì đổi `app__cv_open`, phải chạy cả bộ `~/Milano_tien_ich/ds_thu/vung_khoa_tien.txt`.

**Ngưỡng và số tiền**
- `LUONG_LECH = 10000`, `GIO_TINH_LECH = 0.5`.
- Mới: `GIO_HOI = 2` (giờ). Nếu |giờ HRM − giờ web| ≥ 2 thì phải chọn.
- `PHAT_HRM_CA = 200000`, `PHAT_QUEN_HRM = 20000`.
- Tiền ăn thông ca:
  - khác cơ sở: 2 cơ sở thì mỗi cơ sở 12.500đ; 3 ca ở 3 cơ sở thì mỗi ca 20.000đ;
  - cùng cơ sở: HRM tự cộng 25.000đ (không phải việc máy).
- Lela Box (`LLB`) chỉ xem, không so.

**Trạng thái ngày** (mã → chữ hiện)

| Mã | Chữ hiện |
|---|---|
| `cho_duyet` | ⚪ Chờ duyệt |
| `can_xu_ly` | 🟠 Cần xử lý · N |
| `san_sang` | 🔵 Sẵn sàng chốt |
| `da_chot` | 🔒 Đã chốt · máy đang sửa N |
| `khop` | ✅ Khớp |
| `doi` | 🔴 HRM đổi sau chốt · N |

**Chữ trên màn hình**
- Chấm công thiếu, chỉ dùng đúng 3 chữ:
  - "Thiếu check out": có giờ vào, không có giờ ra;
  - "Thiếu chấm công": không có cả giờ vào lẫn giờ ra;
  - "Thiếu check in": có giờ ra, không có giờ vào.
- Màn hình không còn các chữ: "thiếu giờ ra", "quên chấm công", "Bù giờ quên chấm", "Quên chấm vào / ra", "giữ phạt quên chấm". Ghi chú phiếu trên HRM (`gc`) giữ nguyên.
- Chữ nút, đúng như sau:
  - Theo ngày: "Chốt ngày", "Chốt mọi ngày sẵn sàng", "Mở lại ngày", "Kiểm tra", "Hoàn tác", "Cho máy sửa lại theo số đã chốt", "Anh tự sửa trên HRM".
  - Khi lệch giờ, có / không có ca: "Theo HRM (Duyệt)", "Bù vào web", "Thử việc, không lương", "Nghỉ việc, không lương", "HRM sai — anh tự sửa trên HRM", "Anh tự thêm trên HRM".
  - Định biên, trả ngoài: "Đồng ý thừa", "Đồng ý thiếu", "HRM sai — anh tự xoá công trên HRM", "Không phải trả ngoài", "Ghép phiếu chi / ghi tiền".
  - Phạt, phiếu, mã: "Giữ phạt HRM", "Máy gỡ lịch", "Phiếu đúng — giữ", "HRM sai — anh tự xoá trên HRM", "Ghép mã", "Anh tự làm trên HRM".
  - Cuối tháng: "Đẩy lên HRM", "Đẩy lên HRM luôn", "+ Thêm khoản", "Chốt tháng".
  - Lọc: "Tất cả", "Chỉ chỗ cần xử lý (N)".

**Quyền**

| Việc | Ai được làm | Kiểm bằng |
|---|---|---|
| Xem trang | Chủ, Quản lý tổng | `app__bc_hrm_can()` |
| Chốt ngày, "Anh tự sửa trên HRM", Kiểm tra | Chủ, Quản lý tổng | `app__cv_approve_can()` |
| Mở lại ngày, "Cho máy …" ở ngày đã chốt, Chốt tháng | Chỉ Chủ | `system_role = 'chu'`, tài khoản không khoá |
| Thêm / sửa / xoá / tích khoản | Chủ, Quản lý tổng | `app__bc_hrm_can()` |

**Máy không bao giờ:**
- bấm Gửi phiếu lương / Thanh toán / Huỷ gửi / Tính lương tháng 13 / Xóa công;
- xoá phiếu khoản trên HRM;
- gọi thẳng máy chủ HRM.

**Tệp SQL**
- Số tệp = số lớn nhất trong `app_migrations` + 1, xem ngay lúc chạy. Lúc viết, số lớn nhất là 324; kế hoạch gọi tạm là A / B / C.
- Chạy lại nhiều lần không lỗi. Dòng cuối ghi `app_migrations`.
- Bảng mới bật RLS và thu quyền `anon` / `authenticated`. Hàm `app__*` thu quyền.
- Không dùng `x in (a, null)` / `= null` trong kiểm quyền (dùng `coalesce`).
- Sửa hàm đang chạy: lấy thân hàm bằng `pg_get_functiondef` từ bản sao mới kéo, chỉ đổi đúng chỗ cần đổi.

**Khác**
- Chỉ làm bản máy tính. Ở khung 390px chỉ cần không tràn ngang (bảng cuộn trong khung).
- Commit:
  - tên `Tien Do <tiendo286@gmail.com>`;
  - dòng cuối `Co-Authored-By: Claude <noreply@anthropic.com>`;
  - commit theo đường dẫn từng tệp.
- Không đẩy lên `main` trước Task 15.
- Không chạy SQL nặng trên máy chủ thật trong giờ 15:00–16:30.

## Review Focus

1. **Khoá thủng.** Một đường ghi vào ngày đã chốt không đi qua `app__cv_open` hay trigger (ví dụ hàm ghi thẳng vào bảng, hoặc khoá `app_bc_hrm_xong` không có ngày).
   - Người dùng mong: mọi lần sửa nghỉ / x2 / giờ / nhân sự / dấu chọn của ngày đã chốt đều bị chặn, kèm câu "Ngày DD/MM đã chốt lương…".
   - Bài thử: dò mọi hàm (Task 2, nhóm K2 + bước dò người gọi).
2. **Báo đỏ giả.** File HRM mới về trước khi `thayMay` kịp đánh dấu việc "đã thấy".
   - Dòng còn việc máy ở trạng thái `cho` / `da_lam` / `loi` / `cho_xoa` phải hiện "máy đang sửa", không được đỏ.
   - Bài thử: `soSauChot` S3 (Task 5).
3. **File HRM chưa đủ mới cho ngày.** File lấy trước khi hết ngày, hoặc không có lần Tính lại sau ngày.
   - Ngày phải ở ⚪ với câu "Chờ file HRM được Tính lại lương sau ngày DD/MM". Không lên 🟠 / 🔵, và máy chủ cũng không cho chốt.
   - Bài thử: `trangNgay` N7 (Task 3) + K6 (Task 2).
4. **Tuần / tháng vắt nhau.**
   - Các trường hợp: 30/11–06/12 từng Chốt tuần (lên bản mới thì mở khoá — anh chốt 19/12); ngày 01 và ngày cuối tháng; khoản đặt ngày cuối tháng chưa chốt nhưng vẫn phải được máy lập; tháng đã Chốt tháng thì không chốt / mở ngày được.
   - Bài thử: K5, K8, M2, Q3, C5.
5. **Bấm hai lần, hai người cùng lúc.**
   - Các trường hợp: Chốt ngày hai lần; bỏ tích rồi tích lại khoản đã lên HRM; bấm Kiểm tra khi máy đang làm.
   - Không được lập hai phiếu, không được chốt hai lần.
   - Bài thử: K6, M3, Q1–Q2.

## Thứ tự làm

| Đợt | Phần việc | Nội dung |
|---|---|---|
| 0 | Task 1 | Web thử bằng số thật |
| 1 | Task 2–4 | Ngày + khoá ngày |
| 2 | Task 5–9 | Sau chốt + máy theo ngày |
| 3 | Task 10–13 | Cuối tháng + từng người |
| 4 | Task 14 | Thử toàn bộ, anh tự bấm thử |
| 5 | Task 15 | Lên web — chỉ khi anh bảo |

Không đợt nào lên web riêng.

## Dạng dữ liệu dùng chung

- **Khoá dòng** `dong`: `` `${e||0}|${ma||''}|${cs}|${ca||'-'}|${kieu}` ``, do hàm `dongKhoa(r)` dựng.
  - Một ngày có hai dòng trùng khoá thì thêm `#2`, `#3`… theo thứ tự `nhomNgay`.
- **Số lúc chốt** (bảng `bln_ngay_so`, `p_so` gửi lên):
  ```
  { dong, emp, ma, cs, ca, kieu,
    web: { gio, luong, cong, tru, phat, tc },
    hrm: { gio, luong, cong, tru, phat, tc, vao, ra, tu },
    dich: { gio, cong, tru, phat, tc },
    cach, viec: [k], cho }
  ```
  - `cho = true`: dòng nhóm B chưa chọn.
  - `cach` là một trong: `khop`, `tu_hrm`, `duyet`, `bu`, `thu`, `nghi_viec`, `thua`, `giu_phat`, `go_lich`, `tu_sua`, `phieu_giu`, `khong_tm`, `ghep`, `may`.
- **Dòng lịch sử** (bảng `bln_ngay_ls`):
  ```
  { id, luc, loai, boi_ten, dong, ghi, so }
  ```
  - `loai` là một trong: `chot`, `chot_lai`, `chon`, `bo_tich`, `may`, `kiem`, `doi`, `khop_lai`, `so`, `mo`, `thong_bao`, `tu_sua`, `sua_lai`.
  - `so` là số HRM của dòng đổi do máy sửa, chưa phải đỏ. Bản thiết kế mục 8: lịch sử dòng ghi "kể cả do máy sửa".
- **Mục ngày** (`app__bln_ngay_j(d)`):
  ```
  { d, buoi, chua_duyet,
    chot: null | { luc, boi, nguon: 'nut' },
    mo: null | { luc, boi, ly_do },
    trang: null | 'dang_sua' | 'khop' | 'doi',
    do_n,
    may: { tong, cho, xong, loi },
    kiem_yc, kiem_luc, so_n,
    dong_ls: [dong] }
  ```
  - `dong_ls`: các dòng có lịch sử `doi` / `khop_lai` / `so`.

---

### Task 1: Web thử trên Mac chạy bằng bản sao số thật

**Files:**
- Create:
  - `kiem_tra/that/README.md`
  - `kiem_tra/that/cau.sql` — chỉ cài vào bản sao, **không** phải tệp `supabase/`
  - `kiem_tra/that/cau_bs.py`
  - `kiem_tra/that/sb_that.js`
  - `kiem_tra/that/dung_web.sh`
  - `kiem_tra/that/thu_cau.py`

**Interfaces:**
- Produces:
  - Lệnh `kiem_tra/that/dung_web.sh <thư mục web> <tên bản sao> [cổng=8942]`.
    - Web thử ở `http://127.0.0.1:<cổng>/index.html?vai=chu|qlt|ql`.
    - Cầu nối ở `POST http://127.0.0.1:<cổng+1>/rpc/<hàm>`, nhận `{ "args": {...}, "vai": "chu" }`.
    - Đúng: trả JSON kết quả. Lỗi: HTTP 400 với `{ message, code, details, hint }`.
    - Chỉ nhận hàm tên `app_*`.
    - Chỉ nối `127.0.0.1:54317`, CSDL `milano_<tên>`. Từ chối khởi động khi `<tên>` là `goc`.
  - Hàm `public.app__cau_goi(p_fn text, p_args jsonb) returns jsonb` (chỉ có trong bản sao).

- [ ] **Step 1: Viết `thu_cau.py`.** Bài dựng bản sao `bln` (`~/Milano_tien_ich/ban_sao/lay.sh bln --moi`), chạy `dung_web.sh`, rồi kiểm 5 ý:
  - C1: vai chu, mở `#/quan-ly/chot-thang/luong-ngay?thang=<tháng này>` → bảng lương có ≥ 1 dòng và `window.__ERR` rỗng.
  - C2: `app_me` gọi với vai qlt trả về đúng vai quản lý tổng.
  - C3: bật khoá giả `blz:thu` bằng `app_bc_hrm_xong`, đọc `app_bc_hrm` thấy khoá, tắt đi, đọc lại không còn.
  - C4: gọi `app_khong_co` → HTTP 400 có `message`.
  - C5: chạy `dung_web.sh <thư mục> goc` → thoát mã khác 0.
- [ ] **Step 2:** Chạy `~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/thu_cau.py` → mong đợi: lỗi vì chưa có các tệp.
- [ ] **Step 3: Làm.**
  - `cau.sql`:
    - tìm hàm `public.<p_fn>` trong `pg_proc`; trùng tên thì chọn bản có bộ tên tham số khớp khoá của `p_args`;
    - dựng lời gọi có tên tham số (`p_x => …`), ép kiểu:
      - `json` / `jsonb`: `(p_args->'p_x')`;
      - mảng: `array(select jsonb_array_elements_text(p_args->'p_x'))::<kiểu>`;
      - còn lại: `(p_args->>'p_x')::<kiểu>`;
    - hàm trả tập (`proretset`) thì gộp bằng `jsonb_agg`;
    - cuối cùng `to_jsonb`.
  - `cau_bs.py`:
    - dùng `http.server`;
    - mỗi lời gọi chạy một lần `~/Milano_tien_ich/pg17/bin/psql -X -At -1 -v cl=… -v fn=… -v args=…` với câu: `select set_config('request.jwt.claims', :'cl', true); select public.app__cau_goi(:'fn', :'args'::jsonb);`;
    - `cl` = `{"sub": <auth_user_id>, "role": "authenticated"}`, lấy tài khoản như sau:
      - chu: Chủ không khoá, đăng nhập gần nhất;
      - qlt / ql: tài khoản không khoá đầu tiên có vai đó (tên vai đọc bằng `select distinct system_role from accounts`);
    - lỗi psql thì tách dòng `ERROR:` làm `message`.
  - `sb_that.js`: chép `docs/js/sb.js`, sửa `rpc1` cho gửi tới cầu nối. Phần đăng nhập giả làm như `kiem_tra/trinh_duyet/sb_gia.js`, lấy vai từ `?vai=`.
  - `dung_web.sh`:
    - rsync `docs/` sang thư mục web;
    - chép `sb_that.js` thành `js/sb.js`;
    - cài `cau.sql` vào `milano_<tên>`;
    - chạy cầu nối và `python3 -m http.server` trên 127.0.0.1.
  - `README.md`: cách dùng; cảnh báo dữ liệu thật; cách làm mới bản sao (`chep.sh` từ chối chạy giờ giao ca).
- [ ] **Step 4:** Chạy lại `thu_cau.py` → mong đợi: `ĐẠT 5/5`.
- [ ] **Step 5:** Commit 6 tệp `kiem_tra/that/*`.

### Task 2: Máy chủ tệp A — khoá ngày, số lúc chốt, lịch sử, Chốt / Mở lại ngày

**Files:**
- Create: `supabase/327_bln_ngay_khoa.sql` (đổi sang số thật ở Task 15)
- Create: `kiem_tra/bln_ngay_cuc_bo.sql`

**Interfaces:**

*Bảng mới*
- `bln_ngay`:
  - `ngay text primary key`, kiểm dạng `^\d{4}-\d{2}-\d{2}$`;
  - `dang_chot bool not null default false`;
  - `nguon text` ∈ (`nut`, `tuan`);
  - `chot_luc`, `chot_boi`, `mo_lai_luc`, `mo_lai_boi`, `mo_ly_do`;
  - `kiem_yc_luc`, `kiem_yc_boi`, `kiem_luc`;
  - `trang text` ∈ (`dang_sua`, `khop`, `doi`) hoặc null;
  - `do_n int not null default 0`.
- `bln_ngay_so`:
  - `id` tự tăng; các cột theo "Số lúc chốt" ở mục Dạng dữ liệu (trừ `cho`);
  - thêm `tu_sua_luc`, `tu_sua_boi`;
  - `unique (ngay, dong)`.
- `bln_ngay_ls`:
  - các cột theo "Dòng lịch sử", `boi bigint`;
  - có trigger chặn `update` / `delete` với câu "Lịch sử sửa HRM không sửa / xoá được."

*Hàm nội bộ*
- `app__thang_open(p_date text) → boolean`: thân của `app__cv_open` ở tệp 302 (chỉ xét khoá tháng).
- `app__bln_ngay_khoa(p_ngay text) → boolean`: ngày có `dang_chot`.
- `app__cv_open(p_date)` viết lại = `app__thang_open(p_date) and not app__bln_ngay_khoa(p_date)`.
- `app__luong_chan(p_date)`:
  - ngày đã chốt → báo "Ngày DD/MM đã chốt lương. Chủ bấm Mở lại ngày ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.";
  - tháng đã chốt → giữ câu cũ.
- `app__hrm_tuan_khoa(p_ngay)` = `app__bln_ngay_khoa(p_ngay)`. Trigger `hrm_tuan_chan` của tệp 310 nhờ vậy thành khoá ngày; câu báo lỗi trong `app__hrm_tuan_chan` đổi sang "Ngày DD/MM đã chốt lương…".
- `app__bln_ngay_chan(p_ngay text) → void`: báo cùng câu "Ngày DD/MM đã chốt lương…".
- `app__bln_file_moi(p_ngay text) → boolean`: như `fileCu` nhưng mốc là hết ngày. Đúng khi nhật ký `hrm_may_nk` của tháng có `tinh_lai` lúc ≥ `<ngày+1> 00:00:00` **và** `lay_file` lúc ≥ lần `tinh_lai` đó.
- `app__bln_ngay_tt(p_ngay text) → jsonb {buoi, chua_duyet}`: như `app__hrm_tuan_tt` nhưng cho một ngày.
- `app__bln_ls(p_ngay, p_loai, p_ghi, p_so jsonb default null, p_dong text default null)`: ghi một dòng lịch sử, `boi` = tài khoản đang gọi.
- `app__bln_ngay_j(p_ngay) → jsonb`: dựng "Mục ngày".
- `app__bln_so_them(p_ngay text, p_moi jsonb, p_xoa bigint[], p_acc bigint, p_lai bigint[] default null) → int`:
  - `p_lai` = id các việc lỗi cần làm lại (nút "Thử lại"). **Khác** `app_hrm_so_dong_y`: ở đó `p_lai` để trống nghĩa là làm lại mọi việc lỗi của tuần. Ở đây để trống nghĩa là **không làm lại việc nào**, và chỉ xét việc của ngày `p_ngay`. Cách này an toàn hơn: Chốt ngày không tự đẩy lại việc lỗi.
  - chép thân `app_hrm_so_dong_y` đang chạy (bản tệp 317, lấy bằng `pg_get_functiondef`), **giữ nguyên mọi phép kiểm từng việc**;
  - chỉ đổi:
    - tuần = thứ Hai của `p_ngay`;
    - bỏ điều kiện tuần đang Chốt tuần;
    - mỗi việc `p_moi` phải có `d = p_ngay` (trừ nguồn `kh`);
    - nhận thêm nguồn `tc`: `loai 'cong'`, `k ~ '^tc:'`, `0 < tien ≤ 50000`;
    - nhận thêm nguồn `kh` (Task 10 dùng): kiểm theo dòng `bc_hrm_khoan`;
    - `p_xoa` và `p_lai` chỉ nhận id việc có `ngay = p_ngay` (riêng việc `kh` thì theo id khoản).
  - Ràng buộc `hrm_sua_so_nguon_check` thêm `'tc'`, `'kh'`.

*Hàm web gọi*
- `app_bln_thang` và `app_bln_ngay_doc` chỉ cho người qua `app__bc_hrm_can()` xem (Chủ, Quản lý tổng).
- `app_bln_thang(p_month text) → jsonb`:
  ```
  { la_chu, hom_nay, nk_thang, thang_chot, ngay: [mục ngày × mọi ngày của tháng] }
  ```
  Thay cho `app_hrm_tuan_ds` khi trang mở. Mức nặng ngang bây giờ: 31 ngày, so với 42 ngày của 6 tuần.
- `app_bln_ngay_doc(p_ngay text) → jsonb`:
  ```
  { d, so: [...], ls: [...], may: [app__hrm_so_j(s) where s.ngay = d] }
  ```
- `app_bln_ngay_chot(p_ngay text, p_so jsonb, p_chon jsonb, p_moi jsonb, p_xoa bigint[], p_bo jsonb) → jsonb` (trả mục ngày).
  - Kiểm theo đúng thứ tự, sai thì báo câu tương ứng:
    1. Không có quyền → "Chỉ Chủ / Quản lý tổng chốt ngày."
    2. Ngày sai dạng → "Ngày không hợp lệ."
    3. `p_ngay` ≥ hôm nay (giờ VN) → "Ngày chưa qua."
    4. `not app__thang_open` → "Tháng MM/YYYY đã Chốt tháng."
    5. Ngày đang chốt → "Ngày DD/MM đã chốt — tải lại trang."
    6. `chua_duyet > 0` → "Còn N buổi chưa duyệt xong."
    7. `not app__bln_file_moi` → "Chờ file HRM được Tính lại lương sau ngày DD/MM."
    8. Còn dòng `p_so` có `cho = true` → "Còn N chỗ chưa chọn cách xử lý."
  - Qua hết thì làm:
    - ghi (thêm hoặc sửa) `bln_ngay`: `dang_chot`, `nguon 'nut'`, `chot_luc`, `chot_boi`; `trang` = `dang_sua` nếu có việc, `khop` nếu không;
    - xoá rồi chèn lại `bln_ngay_so` của ngày;
    - gọi `app__bln_so_them`;
    - ghi lịch sử:
      - một dòng `chot`, hoặc `chot_lai` nếu ngày đã từng chốt: "N chỗ đã chọn · N việc máy · N việc bỏ tích";
      - mỗi mục `p_chon` một dòng `chon`;
      - mỗi mục `p_bo` một dòng `bo_tich`: "anh bỏ tích, máy không làm".
- `app_bln_ngay_mo(p_ngay text, p_ly_do text) → jsonb`:
  - chỉ Chủ; lý do bắt buộc, tối đa 500 ký tự; tháng chưa Chốt tháng;
  - làm: `dang_chot = false`, ghi `mo_lai_*`, lịch sử `mo` "<tên> mở lại: <lý do>".
- *(bỏ 19/12)* `app_bln_ngay_so_bu`: không còn ngày nào chốt mà thiếu số lúc chốt (tuần Chốt tuần cũ mở khoá, không đổi thành ngày đã chốt).

*Cửa khoá mới* (gọi `app__bln_ngay_chan`)
- `app_bc_hrm_xong`: lấy cụm 8 số đầu tiên trong khoá làm ngày. Áp cho `bln:`, `blt:`, `blv:`, `blc:`, `blh:`, `bld:` và các khoá mới của Task 3: `bla:`, `blg:`, `blp:`, `blk:`, `blb:`.
- `app_bc_ma_ghep_luu` / `app_bc_ma_ghep_bo`: chặn khi mã HRM hoặc người đó có dòng `bln_ngay_so` ở một ngày đang chốt của tháng.
- `app_bc_hrm_bu` / `app_bc_hrm_bo_bu`: chặn theo ngày, nếu hàm chưa đi qua `app__cv_open`.
- **Không** khoá `bc_hrm_khoan`: bảng không có cột ca, nên mọi khoản đều là khoản ngoài ca cuối tháng (R1 — anh xác nhận 19/12).

*Tuần đang Chốt tuần → mở khoá* (anh chốt 19/12: "Mở khoá, chốt từng ngày" — thay cách đổi tuần thành 7 ngày đã chốt)
- `update hrm_tuan set dang_chot = false, mo_lai_luc = lúc chạy tệp, mo_lai_boi = null where dang_chot` (không gọi `app_log` — chạy tệp không có người đăng nhập); `chot_luc` / `chot_boi` giữ nguyên.
- 7 ngày thành ngày chưa chốt như mọi ngày; `bln_ngay.nguon` chỉ còn `'nut'`.

*Dò người gọi*
- Liệt kê mọi hàm có `app__cv_open(` hoặc `app__luong_chan(` trong `prosrc` (dò trên bản sao).
- Chia hai nhóm:
  - nhóm sửa theo ngày: giữ nguyên;
  - nhóm theo tháng / của máy: đổi sang `app__thang_open`. Tối thiểu gồm `app_luong_khoa`, `app_luong_mo`, `app_hrm_so_dong_y`, `app_hrm_so_hoan`, `app_hrm_may_ket`, `app_hrm_may_thay`, và hàm có `luong_chot_tra` (tệp 237).
- Ghi danh sách hai nhóm vào đầu tệp A. `app_hrm_may_viec` để Task 6 viết lại.

- [ ] **Step 1: Viết `kiem_tra/bln_ngay_cuc_bo.sql`.**
  - Là một khối DO. Mỗi nhóm nối "ĐẠT/LỖI Kx …" vào biến `o`, cuối khối `raise exception 'REPORT>> %', o` (tự hoàn tác).
  - Đổi vai bằng `set_config('request.jwt.claims', …)`.
  - Dữ liệu ngày và nhật ký `hrm_may_nk` giả tạo ngay trong khối.
  - Các nhóm kiểm:
    - **K1:** chốt được ngày đủ điều kiện; `app_bln_thang` thấy `chot.nguon = 'nut'`.
    - **K2:** ở ngày đã chốt, mỗi đường sau đều lỗi, câu lỗi có "đã chốt lương":
      - `app_cv_save`, `app_cv_save_one`, `app_cv_approve`, `app_cv_approve_buoi`, `app_cv_doi_lich`, `app_cv_bo_dong_chuyen`;
      - `app_ca_recon_direct` (mục `nhan_su`);
      - `app_bc_hrm_bu`, `app_bc_hrm_bo_bu`;
      - `app_bc_hrm_xong` với từng tiền tố khoá;
      - `app_bc_ma_ghep_luu`;
      - hàm ghép trả tiền mặt `app_tm_*`;
      - `insert` thẳng vào `shift_covers` và `shift_report_staff`.
    - **K3:** máy vẫn làm được ở ngày đã chốt: `app_hrm_so_hoan`, `app_hrm_may_bat`, `app_hrm_may_ket`, `app_hrm_may_thay`.
    - **K4:** Chủ Mở lại → các đường K2 chạy lại được; Quản lý tổng Mở lại → "Chỉ Chủ"; QL cơ sở chốt → "Chỉ Chủ / Quản lý tổng".
    - **K5:** `app_luong_khoa` / `app_luong_mo` vẫn chạy được khi ngày 01 của tháng đang chốt.
    - **K6:** chốt khi còn buổi chưa duyệt / ngày chưa qua / file cũ / còn chỗ chưa chọn → đúng câu lỗi từng trường hợp; chốt lần hai → "đã chốt".
    - **K7:** `update` / `delete` vào `bln_ngay_ls` → lỗi.
    - **K8:** tuần đang Chốt tuần → mở khoá: không còn `hrm_tuan.dang_chot`, không có `bln_ngay` ngoài nguồn `nut`, không còn hàm đổi tuần / lấy số bù; sửa nghỉ ở tuần đó được; Chốt tuần / Mở lại tuần cũ báo "đổi sang Chốt ngày".
    - **K9:** `app_bang_cong(tháng)` của **từng người** giống hệt trước khi chạy tệp: giờ công, x2, trừ, phạt, số ca nghỉ (chụp trước khi chạy tệp, so sau khi chạy).
- [ ] **Step 2:** Chạy `~/Milano_tien_ich/ban_sao/lay.sh bla --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla kiem_tra/bln_ngay_cuc_bo.sql` → mong đợi: lỗi `function app_bln_ngay_chot … does not exist`.
- [ ] **Step 3:** Viết tệp A theo Interfaces. Chạy `sql_bs.sh bla supabase/327_bln_ngay_khoa.sql` **hai lần** → cả hai lần không lỗi.
- [ ] **Step 4:** Chạy lại bài → mong đợi: `REPORT>> … ĐẠT 9/9 nhóm`.
- [ ] **Step 5:** Commit tệp A và bài SQL.

### Task 3: Phép tính trang ngày (hàm thuần) + đổi chữ chấm công thiếu

**Files:**
- Create: `docs/js/bln_ngay_tinh.js`, `kiem_tra/bln_ngay_tinh.mjs`
- Modify (chỉ đổi chữ hiện, **không** đổi `gc`): `docs/js/bang_luong_ngay_tinh.js`, `docs/js/bln_may.js`, `docs/js/hrm_tuan_tinh.js`
- Modify bài thử theo chữ mới: `kiem_tra/bang_luong_ngay_tinh.mjs`, `kiem_tra/hrm_tuan_tinh.mjs`

**Interfaces:**
- Consumes:
  - dòng của `bangLuongNgay` (dạng ghi ở đầu `bang_luong_ngay_tinh.js`);
  - `viecTuan(...)` → `{ viec, bo, khop }`;
  - mục ngày của Task 2.
- Produces:
  - Hằng `GIO_HOI = 2`.
  - Hàm `dongKhoa(r)`.
  - Khoá chọn mới. Lưu bằng `app_bc_hrm_xong`, cùng cách dựng `soMa` / `viTri` với `khoaChot`:
    - `khoaTuSua(r, loai)` = `bla:<soMa>:<YYYYMMDD>:<viTri>:<loai>`, với `loai` ∈ `gio | khongca | them | thieu | tm | phieu | ma | bo`;
    - `khoaGiuPhat(r)` = `blg:…`;
    - `khoaPhieuGiu(r, i)` = `blp:…:<i>`;
    - `khoaKhongTm(r)` = `blk:…`;
    - `khoaBoTich(d, k)` = `blb:<YYYYMMDD>:<k>`.
    - Khoá `blc:` cũ vẫn đọc được (coi như "Anh tự sửa trên HRM"); giao diện mới không tạo `blc` nữa.
  - `chuThieu(hrm, coLich) → 'Thiếu check out' | 'Thiếu chấm công' | 'Thiếu check in' | ''`.
  - `viecNgay(V, d)`: lọc kết quả `viecTuan` theo ngày `d`.
  - `xuLy(r, ctx) → { nhom: 'khop'|'c'|'b'|'a', ly, nut: [{k, chu, cach}], tich: [{k, chu, bat}], chon: {k, chu}|null, cach, dich }`.
    - `ctx = { duyet: Set, viec: [việc máy của dòng], boTich: Set, buDs, ghep, d }`.
    - Một dòng có cả việc B lẫn việc A thì `nhom = 'b'` và vẫn kèm `tich`.
    - Nút B theo đúng bảng mục 6B của bản thiết kế:

      | Chỗ bất thường | Nút (khoá / cách xử lý) |
      |---|---|
      | Lệch từ `GIO_HOI` | Theo HRM (Duyệt) = `khoaDuyet` · Anh tự sửa trên HRM = `bla gio` |
      | Không có ca trên web | Bù vào web (hàm Bù) · Thử việc, không lương = `blt` · HRM sai — anh tự sửa trên HRM = `bla khongca` |
      | Web có ca mà HRM không có | Thử việc, không lương = `blt` · Nghỉ việc, không lương = `blv` · Anh tự thêm trên HRM = `bla them` |
      | Thiếu chấm công | Anh tự sửa trên HRM = `bla thieu` |
      | Thừa / thiếu định biên (dòng đầu cơ sở) | Đồng ý thừa / Đồng ý thiếu = `bld` |
      | Trả ngoài mà HRM có công | HRM sai — anh tự xoá công trên HRM = `bla tm` · Không phải trả ngoài = `blk` |
      | Trả ngoài chưa ghi tiền | Ghép phiếu chi / ghi tiền (chỉ là đường sang Trả tiền mặt) |
      | Kiểu B (web không ghi gì mà HRM phạt) | Giữ phạt HRM = `blg` · Máy gỡ lịch (việc `gq`) |
      | Phiếu HRM mà web không lập | Phiếu đúng — giữ = `blp` · HRM sai — anh tự xoá trên HRM = `bla phieu` |
      | Mã chỉ có trên HRM | Ghép mã · HRM sai — anh tự sửa trên HRM = `bla ma` |
      | Việc máy bỏ qua | Anh tự làm trên HRM = `bla bo` |

    - Nhóm C: đủ giờ vào và giờ ra; `GIO_TINH_LECH ≤ |Δgiờ| < GIO_HOI`; không có việc A; không phải `ft` (lương tháng) hay `tm` (trả ngoài). Chữ: "Theo HRM · web ghi X giờ".
    - `dich` (số đích):
      - lấy số HRM khi: khớp, nhóm C, Duyệt, Phiếu đúng, Giữ phạt, Không phải trả ngoài;
      - Bù vào web: số web mới;
      - Thử việc / Nghỉ việc: giờ HRM, lương 0;
      - việc máy / anh tự sửa: số web.
  - `ghiChu(r) → { chu, do }`:
    - `do = true` khi bị phạt bỏ ca, hoặc nghỉ nhờ quản lý tìm có trừ x2;
    - giữ nguyên chữ `r.ghi` đang có;
    - đổi ca ghi "Nghỉ: Đổi ca".
  - `tienTc(r, rowsNgay) → { tien, nguon: 'hrm'|'phieu'|'', hrmKhac }`.
  - `tienDong(r) → { web, hrm, chenh }`:
    - lương theo giờ + cộng − trừ − phạt, **không tính tiền ăn thông ca** ở cả hai bên (mục 7.4 bản thiết kế);
    - bên web trừ phiếu `tc` ra khỏi cộng; bên HRM không tính phụ cấp ca;
    - chỉ đổi cách chia cột để so, không đổi tiền lương.
  - Phần định biên (`db` trong `nhomNgay`, dòng nhỏ dưới tên cơ sở) phải tính đúng như trang bây giờ: dò chỗ dùng `khoaThua` trong `pages/bang_luong_ngay.js`, chuyển nguyên phép tính đó vào `nhomNgay`, không đặt luật mới.
  - `nhomNgay(rows, ctx) → [{ ca, dau: { nguoi, web, hrm, chenh, chon, may }, cs: [{ cs, rows, gap, trong, db }] }]`.
    - Luôn đủ 3 ca × 4 cơ sở LHP · ĐK · HS · LL.
    - Lela Box và "Khoản cộng / trừ không theo ca" là hai khối cuối.
  - `trangNgay({ d, homNay, tt, fileMoi, rows, ctx }) → { trang, vi, n: { chon, may, do, dang } }`.
  - `congNgay(rows, ctx) → { web, hrm, theoHrm, choXuLy, cs }` (không tính LLB).
  - `soChot(rows, ctx) → [số lúc chốt]`.

- [ ] **Step 1: Viết `kiem_tra/bln_ngay_tinh.mjs`.** Mỗi ý có tên và assert. Dùng dòng mẫu dựng tay, mã và tên giả.
  ```js
  // N1
  eq(chuThieu({ vao: '06:55', ra: '' }, true), 'Thiếu check out');
  eq(chuThieu({ vao: '', ra: '' }, true), 'Thiếu chấm công');
  eq(chuThieu({ vao: '', ra: '22:00' }, true), 'Thiếu check in');
  // N2: Δ0,4 giờ, tiền lệch 9.000 → 'khop'
  //     Δ1,5 giờ → 'c', ly = 'Theo HRM · web ghi 6 giờ'
  //     Δ2,0 giờ → 'b', nut.map(chu) = ['Theo HRM (Duyệt)', 'Anh tự sửa trên HRM']
  //     Δ2,0 giờ và khoaDuyet có trong duyet → chon.chu = '✓ Theo HRM (Duyệt)'
  // N3: việc x2 99.000 → nhom 'a', tich[0] = { chu: 'Máy lập phiếu cộng 99.000đ', bat: true }
  //     có khoaBoTich(d, k) → bat false
  // N4: kiểu B → nut = ['Giữ phạt HRM', 'Máy gỡ lịch']
  // N5: phiếu HRM web không lập → nut = ['Phiếu đúng — giữ', 'HRM sai — anh tự xoá trên HRM']
  // N6: HS không ai làm Ca Sáng → có mục cs 'HS' với trong = true; cơ sở khớp hết → gap = true
  // N7 (trangNgay):
  //     ngày mai → { trang: 'cho_duyet', vi: 'Ngày chưa qua' }
  //     chua_duyet 2 → vi 'còn 2 buổi'
  //     fileMoi false → vi 'Chờ file HRM được Tính lại lương sau ngày 07/12'
  //     một dòng b chưa chọn → 'can_xu_ly', n.chon 1
  //     chọn hết → 'san_sang'
  //     chot + trang 'doi', do_n 2 → 'doi'
  // N8 (ghiChu): bỏ ca → do true; nhờ quản lý tìm có trừ x2 → do true, chu có 'trừ x2 lương';
  //     tự tìm → do false; đổi ca → chu có 'Nghỉ: Đổi ca'
  // N9 (tienTc): 2 ca đủ giờ cùng cơ sở → { tien: 25000, nguon: 'hrm' }
  //     2 cơ sở → mỗi dòng { tien: 12500, nguon: 'phieu' }
  // N10 (soChot): mọi dong khác nhau; dòng b chưa chọn → cho === true
  // N11 (tienDong): web có phiếu tc 12.500 → tienDong(r).web không gồm 12.500; HRM có pc 25.000 → tienDong(r).hrm không gồm 25.000
  ```
  Ở `kiem_tra/bang_luong_ngay_tinh.mjs`, sửa các ý đang chờ chữ "HRM thiếu giờ ra" thành chờ "Thiếu check out".
- [ ] **Step 2:** Chạy `node kiem_tra/bln_ngay_tinh.mjs` → mong đợi: lỗi nạp mô-đun (chưa có tệp).
- [ ] **Step 3:** Viết `bln_ngay_tinh.js` theo Interfaces. Đổi chữ ở 3 tệp sửa, chỉ đổi chữ hiện ra màn hình.
- [ ] **Step 4:** Chạy cả 3 lệnh → mỗi lệnh in `ĐẠT n/n ý`:
  - `node kiem_tra/bln_ngay_tinh.mjs`
  - `node kiem_tra/bang_luong_ngay_tinh.mjs`
  - `node kiem_tra/hrm_tuan_tinh.mjs`

  Thêm lệnh `grep -rn "thiếu giờ ra\|quên chấm công\|Bù giờ quên chấm\|Quên chấm vào\|giữ phạt quên chấm" docs/js` → mong đợi: chỉ còn trong chú thích hoặc `gc`.
- [ ] **Step 5:** Commit.

### Task 4: Trang ngày (giao diện)

**Files:**
- Create: `docs/js/bln_ngay.js`
- Modify:
  - `docs/js/pages/bang_luong_ngay.js`:
    - nạp `app_bln_thang` thay cho `app_hrm_tuan_ds`;
    - thêm đầu trang, dải ngày, 3 thẻ Ngày / Theo nhân viên / Cuối tháng.
  - `docs/js/bln_may.js`:
    - tích việc ngay ở từng dòng;
    - giữ `napMay`, `ganViec`;
    - bỏ `thanhTuan`, `tichBar`, `goiGui` và tập `TICH` giữ trong bộ nhớ; thay bằng khoá `blb:`.
- Delete: `docs/js/bln_tuan.js` (dùng `git rm`).
- Test, tạo mới:
  - `kiem_tra/trinh_duyet/bln_gia.js` — máy chủ giả mọi hàm `app_bln_*`, giữ trạng thái ở `window.__BLN`;
  - `kiem_tra/trinh_duyet/flow_bln_ngay.js`.
- Test, sửa: `kiem_tra/trinh_duyet/chuan_bi.sh` (chép 2 tệp mới; `sb_gia.js` nạp `bln_gia.js`).
- Bỏ bài `flow_bln304` và `flow_ct310`, vì khung Chốt tuần không còn (ruling R8). Ý nào còn đúng (Bù vào web, Ghép mã) chuyển sang `flow_bln_ngay`. Danh sách `~/Milano_tien_ich/ds_thu/hrm_may.txt` (ngoài kho) thay 2 bài này bằng bài mới.

**Interfaces:**
- Consumes: Task 2 (dạng trả về), Task 3 (hàm thuần).
- Produces — chỗ móc cho bài thử:
  - `#bln-viec-nay`
  - `.bln-dai [data-d][data-trang]`
  - `#bln-ngay[data-d][data-trang]`
  - `#bln-thanh`
  - `.bln-ca[data-ca]`
  - `tr.bln-dong[data-dong]`
  - `td.bln-xl` chứa `button[data-chon]`, `input[data-tich]`, `button[data-hoan]`
  - `#bln-loc-tat`, `#bln-loc-can`
  - `#bln-chot` (nút ở cuối trang ngày), `#bln-chot-het`, `#bln-mo`
  - `.bln-ct` (chi tiết khi bấm vào dòng)
- Hành vi:
  - **Ngày mở khi vào trang:** ngày cũ nhất theo thứ tự ưu tiên `can_xu_ly` → `doi` → `san_sang` → `da_chot`; không có ngày nào thì mở hôm qua.
  - **`tcNgay` khi tính việc máy:** ngày chốt bằng nút, cộng ngày đang xem nếu ngày đó chưa chốt.
  - **Nút Chốt ngày (`#bln-chot`):** chỉ sáng khi trạng thái là `san_sang`.
  - **"Chốt mọi ngày sẵn sàng":** chốt lần lượt từng ngày `san_sang`, mỗi ngày một lời gọi; gặp lỗi đầu tiên thì dừng và báo những ngày đã chốt.
  - **Bấm nút chọn:**
    - gọi `app_bc_hrm_xong(tháng, khoá, true)`; Bù vào web / Ghép mã / Máy gỡ lịch thì gọi hàm sẵn có;
    - vẽ lại đúng ngày đó;
    - Hoàn tác = tắt khoá;
    - bỏ tích một việc máy = bật khoá `blb:`.
  - **Chốt ngày gửi:**
    - `p_so` = kết quả `soChot`;
    - `p_chon` = `[{ dong, cach, chu }]`;
    - `p_moi` = việc đang tích của ngày, đã chạy `soVoiSo` với sổ của ngày;
    - `p_xoa` = id sổ cần huỷ / Hoàn lại;
    - `p_bo` = việc bỏ tích.
  - **Mở lại ngày:** chỉ hiện với Chủ; hỏi lý do bằng `dialog`.
  - **Bỏ khỏi trang:** lịch 31 ô kiểu cũ (dải ngày thay chỗ). Các khung giải thích không còn luôn mở; để gập lại (`details`).

- [ ] **Step 1: Viết `flow_bln_ngay.js`.** Chạy với role chu / qlt / ql, trên máy tính và `--phone`:
  - F1: dải ngày đủ 6 trạng thái của bộ giả (`data-trang`).
  - F2: mở trang thì vào ngày `can_xu_ly` cũ nhất.
  - F3: có 3 khối ca, mỗi khối đủ 4 cơ sở; cơ sở trống có dòng "không có ai".
  - F4: dòng lệch 1,5 giờ ghi "Theo HRM · web ghi …" màu xám, không có nút.
  - F5: dòng lệch 2 giờ có 2 nút. Bấm "Theo HRM (Duyệt)" → ô hiện "✓ Theo HRM (Duyệt)" + Hoàn tác, và `app_bc_hrm_xong` nhận đúng khoá.
  - F6: ô "Máy lập phiếu cộng 99.000đ" đã tích sẵn; bỏ tích → khoá `blb:` được bật.
  - F7: bấm "Chỉ chỗ cần xử lý (N)" → chỉ còn dòng cam và dòng tím.
  - F8: `#bln-chot` mờ khi còn chỗ cam, sáng khi hết. Bấm → `app_bln_ngay_chot` nhận `p_so` đủ dòng, `p_moi` đúng việc đang tích, `p_bo` đúng việc bỏ tích; ngày chuyển 🔒.
  - F9: ghi chú bỏ ca / trừ x2 chữ đỏ; ghi chú đổi ca chữ xám.
  - F10: cột Tiền ăn thông ca ghi "12.500 · phiếu cộng".
  - F11: role chu thấy `#bln-mo`; role qlt không thấy; role ql không vào được trang.
  - F12: không còn khung Chốt tuần.
  - F13: khung điện thoại không tràn ngang.
- [ ] **Step 2:** Chạy `~/Milano_tien_ich/chay_thu.sh /Users/tiendo/Milano_wt/bai-thu <ds tạm: flow_bln_ngay × 3 vai>` → mong đợi: LỖI (chưa có giao diện).
- [ ] **Step 3:** Làm giao diện theo Interfaces và mục 7 của bản thiết kế:
  - bảng 8 cột;
  - dòng khớp mỏng, số 0 ẩn;
  - bấm vào dòng mở chi tiết Mục · Web · HRM;
  - dòng "Cộng cả ngày";
  - thanh Chốt ngày ở cuối trang ngày.
- [ ] **Step 4:** Chạy lại bài → đạt hết, cả 2 khung. Chạy `~/Milano_tien_ich/ma_chet.py /Users/tiendo/Milano_wt/bai-thu bln` → không có tên nạp mà tệp nguồn không xuất.
- [ ] **Step 5:** Commit.

### Task 5: So sau chốt (hàm thuần)

**Files:**
- Create: `docs/js/bln_sau_tinh.js`, `kiem_tra/bln_sau_tinh.mjs`

**Interfaces:**
- Consumes:
  - số lúc chốt (Task 2);
  - `soChot(rowsBayGio, ctx)` của Task 3 — để có số HRM bây giờ theo cùng `dong`;
  - sổ máy của ngày (`app__hrm_so_j`).
- Produces:
  - `soSauChot({ so, nay, may }) → [{ dong, trang: 'khop'|'dang_sua'|'cho_anh'|'doi', truoc, dich, bay, doi: [tên trường] }]`. Luật:
    - `bay` khớp `dich` → `khop`. Khớp nghĩa là: giờ lệch < 0,5; `cong` / `tru` / `phat` / `tc` khớp từng đồng.
    - Không khớp, và dòng còn việc máy ở `cho` / `da_lam` / `loi` / `cho_xoa` → `dang_sua`.
    - Không khớp, dòng có `tu_sua_luc` hoặc `cach = 'tu_sua'` (anh nhận việc ngay lúc chốt) → `cho_anh`.
    - Còn lại → `doi`.
    - Dòng có trong `nay` mà không có trong `so` → `doi`, `truoc = null`.
    - Dòng có trong `so` mà không còn trong `nay` → coi số bây giờ là 0.
  - `trangSau(list) → 'khop'|'dang_sua'|'doi'`.
  - `khopLai(ls, list) → [dong]`.
  - `lsDong(ls, dong) → [{ luc, chu }]`.
  - `kiemTom({ list, may, fileAt }) → { ghi, so }`.
  - `doiSo({ so, ls, list, may }) → [{ dong, loai: 'doi'|'khop_lai'|'so', so, ghi }]`. Đây là các dòng lịch sử cần ghi sau một lần lấy file.
    - Chỉ ghi dòng có số HRM bây giờ khác số ghi gần nhất của chính dòng đó (số lúc chốt, hoặc dòng `ls` mới nhất có `so`).
    - `loai`:
      - trạng thái `doi` → `doi`;
      - về khớp mà lần trước là `doi` → `khop_lai`;
      - còn lại → `so`.
    - `ghi`:
      - việc máy của dòng đã `da_lam` / `da_thay` → "máy <việc>" (vd "máy bù giờ ra 22:00", "máy gỡ lịch lại");
      - loại `doi` → "HRM <các trường đổi>" (vd "HRM phạt lại");
      - về như lúc chốt → "về như lúc chốt".

- [ ] **Step 1: Viết bài thử.**
  ```js
  // S1: bay = dich → trang 'khop'
  // S2: phạt 200.000 quay lại, không có việc → 'doi', doi = ['phạt']
  // S3: như S2 nhưng có việc gỡ lịch trạng thái 'da_lam' (chưa 'da_thay') → 'dang_sua'   (Review Focus 2)
  // S4: tu_sua_luc có giá trị → 'cho_anh'
  // S5: dòng mới chỉ có trên HRM → 'doi', truoc === null
  // S6: lịch sử có 'doi' của dòng, bây giờ khớp → khopLai chứa dòng đó
  // S7: lsDong ra đúng ví dụ của anh: '09/12 chốt: 0' · '15/12: −200.000 · HRM phạt lại' · '16/12: 0 · máy gỡ lịch lại'
  // S8: dòng có việc bù giờ 'da_thay', giờ HRM 4,5 → 15 → doiSo cho { loai: 'so', ghi chứa 'máy bù giờ' }
  //     gọi lại với ls đã có số 15 → không ra dòng nào (chạy lại an toàn)
  ```
- [ ] **Step 2:** Chạy `node kiem_tra/bln_sau_tinh.mjs` → mong đợi: lỗi.
- [ ] **Step 3:** Viết `bln_sau_tinh.js`.
- [ ] **Step 4:** Chạy lại → `ĐẠT 8/8 ý`.
- [ ] **Step 5:** Commit.

### Task 6: Máy chủ tệp B — máy theo ngày, Kiểm tra, ghi kết quả so, báo Chủ

**Files:**
- Create: `supabase/328_bln_ngay_may.sql`
- Modify: `kiem_tra/bln_ngay_cuc_bo.sql` (thêm nhóm M)

**Interfaces:**
- `app_hrm_may_viec(p_may text)`: chép bản đang chạy rồi đổi:
  - `lam` = việc `cho` mà (`nguon = 'kh'` **hoặc** `app__bln_ngay_khoa(ngay)`) **và** `app__thang_open(ngay)`;
  - `xoa` và `cho_thay` dùng `app__thang_open`;
  - trả thêm:
    - `lay_lai`: các tháng có ngày `kiem_yc_luc` mới hơn lần `lay_file` cuối của tháng đó;
    - `ngay_nut`: các ngày chốt bằng nút trong 70 ngày gần nhất;
  - `tuan_tu_lap = []`: bỏ tự lập, vì Chốt ngày đã là Đồng ý (ruling R5).
- `app_bln_kiem_yc(p_ngay text) → jsonb`:
  - Chủ và Quản lý tổng; ngày phải đang chốt;
  - còn việc `cho` của ngày → báo "Máy đang làm k/N việc — chờ máy làm xong.";
  - làm: ghi `kiem_yc_luc` / `kiem_yc_boi`, lịch sử `kiem` "<tên> bấm Kiểm tra".
- `app_bln_kiem_ghi(p_month text, p_file_at text, p_ket jsonb) → int`:
  - quyền `app__bc_hrm_can()`;
  - `p_ket = [{ d, trang, do_n, dong: [kết quả doiSo], kiem: {ghi, so} }]`;
  - với mỗi ngày đang chốt:
    - cập nhật `trang`, `do_n`, `kiem_luc`;
    - xoá `kiem_yc_*` khi `p_file_at > kiem_yc_luc`;
    - lịch sử:
      - một dòng `kiem`;
      - mỗi mục `dong` một dòng theo `loai` của nó, **bỏ qua** nếu dòng lịch sử mới nhất của cùng `(ngay, dong)` đã có `so` giống hệt;
    - ngày vừa có dòng `doi` mới thì gửi thông báo cho mọi Chủ, theo đúng cách `app__ca_auto_notify` gửi (đọc thân hàm), rồi ghi lịch sử `thong_bao`;
  - gọi lại với cùng `p_file_at` thì không ghi gì thêm.
- `app_bln_viec(p_ngay text, p_moi jsonb, p_xoa bigint[], p_lai bigint[] default null) → jsonb`:
  - chỉ Chủ; ngày phải đang chốt;
  - làm: gọi `app__bln_so_them`; lịch sử `sua_lai`;
  - `p_lai` dùng cho nút "Thử lại" của việc máy lỗi.
- `app_bln_dong_tu_sua(p_ngay text, p_dong text, p_bat boolean) → jsonb`:
  - Chủ và Quản lý tổng; ngày phải đang chốt;
  - làm: đặt / bỏ `tu_sua_luc`; lịch sử `tu_sua`.
- `app_hrm_may_ket`: chép bản đang chạy, thêm:
  - lịch sử `may` cho ngày của việc: "<giờ> · <việc> · <người> · <ca> · <tiền> · xong" hoặc "… · lỗi: <lý do>";
  - khi ngày hết việc `cho` thì thêm "Máy làm xong N/N việc".

- [ ] **Step 1: Thêm nhóm M vào `kiem_tra/bln_ngay_cuc_bo.sql`.**
  - M1: việc của ngày chưa chốt không giao cho máy; ngày đã chốt thì giao.
  - M2: việc `kh` được giao dù ngày chưa chốt.
  - M3: `app_bln_kiem_yc` khi còn việc `cho` → lỗi; hết việc → chạy được, và `app_hrm_may_viec` có `lay_lai`.
  - M4: `app_bln_kiem_ghi` với một mục `doi` và một mục `so` → ghi 2 dòng lịch sử và đúng 1 thông báo; gọi lại cùng `p_file_at` và cùng số → không ghi thêm.
  - M7: việc `loi` được `app_bln_viec(…, p_lai => [id])` → trở lại `cho`.
  - M5: Quản lý tổng gọi `app_bln_viec` → "Chỉ Chủ".
  - M6: `app_hrm_may_ket` ghi lịch sử `may` và dòng "Máy làm xong 1/1 việc".
- [ ] **Step 2:** Chạy trên bản sao `bla` đã có tệp A → mong đợi: các nhóm M lỗi.
- [ ] **Step 3:** Viết tệp B. Chạy 2 lần trên `bla`.
- [ ] **Step 4:** Chạy bài → `ĐẠT 16/16 nhóm`.
- [ ] **Step 5:** Commit.

### Task 7: Máy theo ngày ở web + tiện ích 0.5.0

**Files:**
- Modify:
  - `docs/js/hrm_tuan_tinh.js`: thêm `fileCuNgay`; việc `tc` trong `viecTuan`.
  - `docs/js/hrm_may.js`:
    - `choFile` xét theo ngày;
    - `viecMay` bỏ `tuLap`, trả thêm `layLai`, truyền `tcNgay` = `V.ngay_nut`;
    - `thayMay` gọi `kiemThang`.
  - `cong_cu/hrm_chrome/worker.js`
  - `cong_cu/hrm_chrome/manifest.json`: đổi số bản thành `"0.5.0"`.
  - `cong_cu/hrm_chrome/README.md`: thêm mục bản 0.5.
- Create: `docs/js/bln_kiem.js`, `kiem_tra/bln_kiem.mjs`
- Test, sửa: `kiem_tra/hrm_tuan_tinh.mjs`, `cong_cu/hrm_chrome/test_worker.mjs`

**Interfaces:**
- `fileCuNgay(nk, d, ms) → [tháng chưa đủ mới]`, mốc `<d+1> 00:00:00`.
- `viecTuan({ …, tcNgay: Set })`: thêm việc `{ k: <khoá tc sẵn có>, loai: 'cong', nguon: 'tc', e, ma, ten, d, ca, cs, tien, gc }` cho các ngày trong `tcNgay`.
- `napTuan(tu, { tcNgay } = {})`.
- `kiemThang(month, deps = { rpc, napThang }) → Promise<{ ngay, do }>`:
  - nạp `app_bln_thang`, rồi `app_bln_ngay_doc` của mỗi ngày đang chốt — chỉ chạy sau khi lấy file, không chạy lúc mở trang;
  - chạy `soSauChot` cho từng ngày;
  - gọi `app_bln_kiem_ghi` một lần.
- Tiện ích, trong `luotMay`:
  ```js
  if (!buoc.length && (V?.layLai || []).length) {
    for (const m of V.layLai) await motThang(m, true, the, baoTien, null);
    ketQua = 'Đã lấy lại số liệu HRM để Kiểm tra.';
    return true;
  }
  ```

- [ ] **Step 1: Viết bài thử.**
  - T1 `fileCuNgay`: `tinh` 08/12 08:31, `lay` 08:40. Ngày 07/12 → `[]`. Ngày 08/12 → `['2026-12']`.
  - T2: `tcNgay` có 07/12 → mỗi dòng làm 2 cơ sở có việc `tc` 12.500; `tcNgay` rỗng → không có việc `tc`.
  - W1 `test_worker`: V có `{ layLai: ['2026-12'] }` và không có bước → gọi `motThang('2026-12')` đúng một lần, kết quả "Đã lấy lại số liệu HRM để Kiểm tra."
  - K1 `kiemThang` với `rpc` giả: một ngày bị phạt quay lại → `app_bln_kiem_ghi` nhận `do_n` = 1.
- [ ] **Step 2:** Chạy 3 lệnh → mong đợi: LỖI.
  - `node kiem_tra/hrm_tuan_tinh.mjs`
  - `node cong_cu/hrm_chrome/test_worker.mjs`
  - `node kiem_tra/bln_kiem.mjs`
- [ ] **Step 3:** Làm theo Interfaces.
- [ ] **Step 4:** Chạy lại 3 lệnh, thêm `node cong_cu/hrm_chrome/test.mjs` → tất cả ĐẠT.
- [ ] **Step 5:** Commit.

### Task 8: Ngày đã chốt (giao diện) — báo đỏ, Lịch sử sửa HRM, Kiểm tra

**Files:**
- Modify:
  - `docs/js/bln_ngay.js`
  - `docs/js/pages/bang_luong_ngay.js` (chạy `kiemThang` sau khi chọn file tay hoặc bấm "Lấy lại số liệu HRM")
  - `kiem_tra/trinh_duyet/bln_gia.js`
- Create: `kiem_tra/trinh_duyet/flow_bln_sau.js`

**Interfaces:**
- Hành vi theo mục 8 của bản thiết kế:
  - **Thanh ngày:** "Đã chốt lúc … bởi …" + nút Mở lại ngày (chỉ Chủ).
  - **Khối đỏ "HRM đổi sau chốt (N)"** ở trên bảng. Mỗi dòng ghi "lúc chốt → bây giờ", kèm 3 nút:
    - "Cho máy sửa lại theo số đã chốt": chỉ Chủ; chỉ hiện với loại máy sửa được (phạt quay lại → gỡ lịch lại; phiếu mất → lập lại);
    - "Anh tự sửa trên HRM": Chủ và Quản lý tổng;
    - "Mở lại ngày".
  - **Dòng đã về:** màu xanh "Đã về như lúc chốt", kèm lịch sử.
  - **Khung "Lịch sử sửa HRM"** (`#bln-ls`): ngay dưới khối đỏ, xếp cũ → mới, không có nút sửa.
  - **Ô Xử lý** của dòng có trong `dong_ls`: chữ "Lịch sử HRM ca này", bấm mở `lsDong`.
  - **Nút Kiểm tra** (`#bln-kiem`):
    - mờ, kèm "Máy đang làm k/N việc", khi còn việc `cho`;
    - bấm → gọi `app_bln_kiem_yc`, hiện "Đã gửi — máy lấy số ở lượt kế tiếp (15 phút một lần)".
  - **Ngày đã chốt chưa có số** (phòng hờ): chỉ báo "Chưa có số lúc chốt để so." *(19/12 bỏ phần tự gọi `app_bln_ngay_so_bu`)*.
  - **Việc máy lỗi:** dòng đỏ ghi lý do lỗi, kèm nút "Thử lại" (chỉ Chủ) → gọi `app_bln_viec(d, [], [], [id])`.

- [ ] **Step 1: Viết `flow_bln_sau.js`.** Chạy với role chu / qlt / ql, 2 khung:
  - A1: ngày 🔴 có khối đỏ 2 dòng, có chữ "lúc chốt".
  - A2: Chủ bấm "Cho máy sửa lại …" → `app_bln_viec` nhận đúng việc. Quản lý tổng không có nút này nhưng có "Anh tự sửa trên HRM".
  - A3: `#bln-ls` xếp theo giờ, có dòng chốt, dòng máy, dòng kiểm tra.
  - A4: `#bln-kiem` mờ khi còn việc `cho`, sáng khi hết; bấm → `app_bln_kiem_yc`.
  - A5: dòng khớp lại màu xanh; "Lịch sử HRM ca này" ra chuỗi 0 → −200.000 → 0.
  - A6: Chủ Mở lại ngày → được hỏi lý do → `app_bln_ngay_mo`.
  - A7: ngày đã chốt chưa có số → báo "Chưa có số lúc chốt để so.", không gửi số (cả hai vai).
  - A8: khung điện thoại không tràn ngang.
- [ ] **Step 2:** Chạy `chay_thu.sh` → LỖI.
- [ ] **Step 3:** Làm giao diện.
- [ ] **Step 4:** Chạy `flow_bln_sau` và `flow_bln_ngay` → đạt hết.
- [ ] **Step 5:** Commit.

### Task 9: Máy giả + HRM giả cho buổi thử trên Mac

**Files:**
- Create: `kiem_tra/that/hrm_gia.mjs`, `kiem_tra/that/hrm_gia_thu.mjs`, `kiem_tra/that/may_gia.py`

**Interfaces:**
- `apDungViec(L, viec) → L'`. Không đổi `L` gốc. Mỗi việc đã làm thì:
  - `x2` / `tc` / `kh` cộng: thêm phiếu cộng, ghi chú kết thúc bằng `· M<id>`, đúng người · ngày · chi nhánh;
  - `tru` / `kh` trừ: thêm phiếu trừ;
  - `lich` (thêm lịch, nguồn `phat`): thêm phạt 200.000 (`tu`);
  - `go` / `gq`: bỏ phạt `tu` của người · ngày · chi nhánh đó;
  - `gio` (nguồn `quen`): điền giờ còn thiếu, tính lại giờ tính lương đúng như `docLuongHrm` tính từ giờ vào / ra, giữ phạt 20.000.
- `doiGia(L, { ma, d, cs, phat }) → L'`: giả lập HRM đổi số sau chốt.
- `may_gia.py --web <url> [--loi id,…] [--doi ma:d:cs:phat] [--chi-lay]`:
  - mở web thử bằng vai chu;
  - trong trang, nạp `js/hrm_may.js` rồi gọi đúng các hàm tiện ích gọi: `viecMay`, `batMay`, `ketMay`;
  - việc nào có id trong `--loi` thì báo lỗi "Lỗi giả để thử"; còn lại báo xong;
  - rồi giả HRM:
    1. đọc `app_bc_hrm_file(tháng)`;
    2. chạy `apDungViec`, thêm `doiGia` nếu có `--doi`;
    3. lưu như trang vẫn lưu file (đọc `nhoGhi` trong `bang_cong_hrm_nho.js`), với giờ file mới;
    4. gọi `nkMay` `tinh_lai`, rồi `nkMay` `lay_file`;
    5. gọi `thayMay(tháng)`.
  - `--chi-lay`: bỏ phần làm việc, chỉ chạy phần giả HRM (thay cho bấm Kiểm tra / lượt 08:30).

- [ ] **Step 1: Viết `hrm_gia_thu.mjs`.**
  - G1: việc x2 99.000 id 12 → `L'` có phiếu cộng 99.000, ghi chú có "· M12".
  - G2: việc gỡ lịch → phạt `tu` của dòng về 0.
  - G3: bù giờ ra 22:00 cho ca vào 06:55 → giờ ra 22:00, giờ tính lương bằng kết quả `docLuongHrm`, vẫn phạt 20.000.
  - G4: `L` gốc không đổi.
- [ ] **Step 2:** Chạy `node kiem_tra/that/hrm_gia_thu.mjs` → mong đợi: LỖI.
- [ ] **Step 3:** Viết `hrm_gia.mjs` và `may_gia.py`.
- [ ] **Step 4:** Chạy lại → `ĐẠT 4/4`. Chạy thêm `may_gia.py` một lượt trên web thử `bln`, ở một ngày đã chốt có việc → lịch sử của ngày có dòng "xong".
- [ ] **Step 5:** Commit.

### Task 10: Máy chủ tệp C — khoản ngoài ca đẩy lên HRM

**Files:**
- Create: `supabase/329_bln_khoan_day.sql`
- Modify: `kiem_tra/bln_ngay_cuc_bo.sql` (thêm nhóm Q)

**Interfaces:**
- `app_bln_khoan_day(p_id bigint, p_bat boolean, p_viec jsonb) → jsonb`:
  - quyền `app__bc_hrm_can()`; tháng của khoản chưa Chốt tháng;
  - **bật:**
    - bật khoá `dkt:<id>`;
    - thêm việc sổ `kh:<id>` qua `app__bln_so_them`:
      - `nguon 'kh'`; `loai` theo cột `cong`; `tien`, `emp`, `cs`, `ngay` lấy từ khoản;
      - `ma` lấy từ `p_viec` (mã HRM gốc, web tính);
      - `gc` = `ly_do`, máy thêm `· M<id>` như việc x2;
    - đã có việc `kh:<id>` chưa huỷ thì không thêm việc nữa;
    - việc đó đang `loi` thì đưa về `cho` (nút "Thử lại");
  - **tắt:**
    - việc đang `cho` → chuyển `huy`, tắt khoá `dkt`;
    - việc đã `da_lam` / `da_thay` → báo "Khoản đã lên HRM — không bỏ tích được.";
  - trả `{ id, viec: app__hrm_so_j }`.
- `app_bc_hrm_khoan_save` (chép bản đang chạy, đổi):
  - **không tự bật** `dkt` khi thêm nữa (ruling R6);
  - khoản có việc `da_lam` / `da_thay` → báo "Khoản đã lên HRM — không sửa được. Muốn bỏ: anh tự xoá phiếu trên HRM rồi bấm Xoá."
- `app_bc_hrm_khoan_del` (thêm vào bản đang chạy):
  - việc `cho` → `huy`;
  - việc `da_lam` / `da_thay` → `da_hoan`, `loi = 'Anh xoá khoản — đã tự xoá phiếu trên HRM'`;
  - tắt `dkt:<id>`.

- [ ] **Step 1: Thêm nhóm Q.**
  - Q1: thêm khoản rồi đẩy → sổ có `kh:<id>` ở `cho`, `dkt` bật. Đẩy lần hai → không có việc thứ hai.
  - Q2: việc ở `da_lam` → bỏ tích lỗi, sửa lỗi, xoá thì việc thành `da_hoan`.
  - Q3: tháng đã Chốt tháng → lỗi.
  - Q4: QL cơ sở (không có quyền) → lỗi.
- [ ] **Step 2:** Chạy → nhóm Q lỗi.
- [ ] **Step 3:** Viết tệp C. Chạy 2 lần trên `bla`.
- [ ] **Step 4:** Chạy bài → `ĐẠT 20/20 nhóm`.
- [ ] **Step 5:** Commit.

### Task 11: Bước 7 và dải bước cuối tháng (hàm thuần)

**Files:**
- Create: `docs/js/bln_cuoi_tinh.js`, `kiem_tra/bln_cuoi_tinh.mjs`

**Interfaces:**
- `buoc7({ B, ctx, ngayChot: Set, khoan, xong, so, L, P, T }) → { quan: [{ cs, nguoi, gio, cong, tru, phat, vi: [chữ] }], cong, khopHet }`.
  - Mỗi ô có dạng `{ web, hrm, khop }`; ô phiếu có dạng `{ n, tien }`.
  - **Cả hai bên chỉ tính các ngày đã chốt**, cộng thêm khoản ngoài ca. Ngày chưa chốt ghi ở cột Vì sao (ruling R3).
  - Giờ: bên web = Σ `dich.gio`; bên HRM = Σ giờ quy đổi của HRM.
  - Phiếu cộng: web = `x2` + `tc` + `tay_c` + khoản cộng; HRM = phiếu cộng.
  - Phiếu trừ: web = `tru` + `am` + `tay_t` + khoản trừ; HRM = phiếu trừ.
  - Phiếu phạt: web = phạt bỏ ca + phạt HRM đã chọn Giữ phạt + 20.000 của các ca máy bù giờ; HRM = `tu` + `qi` + `qo`.
  - Ghép phiếu web ↔ HRM theo đúng cách trang đang ghép (`bang_luong_ngay_tinh.js` phần 5).
  - Không so: lương theo giờ, đi muộn / về sớm, phụ cấp ca, thông ca cùng cơ sở, trả ngoài, LLB.
  - Câu Vì sao, đúng mẫu:
    - "Giờ: 28/12 máy đang bù giờ ra 1 ca (Thiếu check out) · Mở ngày 28/12"
    - "Phiếu cộng: <nội dung> chưa có trên HRM — máy sẽ lập (bước 6)"
    - "Phiếu cộng: <nội dung> chưa tích đẩy lên HRM (bước 6)"
    - "Còn N ngày chưa chốt"
    - "Ngày DD/MM HRM đổi sau chốt"
  - `khopHet` = mọi quán (trừ LLB) khớp đủ cả 4 thứ.
- `buocCuoi({ tt, b7, khoan, so, thangChot }) → { con, dong, buoc: [{ so: 6|7|8|9, mau: 'tim'|'cam'|'xam'|'xanh', chu }] }`.
  - `dong` = "✓ Hằng ngày (bước 1 – 5): x / y ngày đã chốt · z ngày khớp · …".

- [ ] **Step 1: Viết bài thử.**
  - C1: 4 quán khớp → `khopHet` true; ô giờ LHP hiện "✓ 1.115,5".
  - C2: một khoản cộng chưa tích → quán đó lệch, vi có "chưa tích đẩy lên HRM (bước 6)", `khopHet` false.
  - C3: khoản đã tích, việc đang `cho` → vi có "máy sẽ lập (bước 6)".
  - C4: LLB không vào dòng Cộng, không làm `khopHet` false.
  - C5: còn 1 ngày chưa chốt → vi có "Còn 1 ngày chưa chốt".
  - C6: còn việc máy → bước 6 `tim`; còn chênh → bước 7 `cam`; tháng đã chốt → bước 6–8 `xanh`.
- [ ] **Step 2:** Chạy `node kiem_tra/bln_cuoi_tinh.mjs` → mong đợi: LỖI.
- [ ] **Step 3:** Viết `bln_cuoi_tinh.js`.
- [ ] **Step 4:** Chạy lại → `ĐẠT 6/6 ý`.
- [ ] **Step 5:** Commit.

### Task 12: Thẻ Cuối tháng 4 bước (giao diện)

**Files:**
- Modify:
  - `docs/js/bln_cuoi.js`:
    - `cuoiHtml` làm thành 4 khung;
    - giữ `dsPhieu` / `phieuTaiHtml` làm nút "Xuất file" dự phòng. File bỏ mọi phiếu thông ca / khoản đã có việc sổ (`tc:` / `kh:`) chưa huỷ, vì máy đang lập hoặc đã lập; phần còn lại xuất như cũ (ruling R10).
  - `docs/js/pages/bang_luong_ngay.js`
  - `kiem_tra/trinh_duyet/bln_gia.js`
- Create: `kiem_tra/trinh_duyet/flow_bln_cuoi.js`

**Interfaces:**
- Chỗ móc cho bài thử:
  - `#blc` (cả thẻ), `#blc-dai` (dải 4 ô bước), `#blc-b6`, `#blc-them`.
  - Khung thêm `#blc-f`, gồm:
    - `#blc-nv`: gõ tên hoặc mã để tìm;
    - `#blc-cs`: tự điền quán người đó chấm công HRM nhiều nhất trong tháng, đổi được;
    - `#blc-ngay`: mặc định ngày cuối tháng;
    - `#blc-cong`: Cộng / Trừ;
    - `#blc-tien`;
    - `#blc-nd`: Nội dung, bắt buộc;
    - `#blc-day`: ô Đẩy lên HRM luôn, tích sẵn.
  - `input[data-day="<id>"]`: ô Đẩy lên HRM của từng khoản; khoá khi khoản đã lên HRM.
  - `#blc-b7`, `#blc-kiem`, `#blc-chot` (Chốt tháng).
- Hành vi:
  - Thêm khoản: gọi `app_bc_hrm_khoan_save`; nếu ô `#blc-day` tích thì gọi tiếp `app_bln_khoan_day(id, true, viec)`.
  - Khoản đã lên HRM: ẩn Sửa. Bấm Xoá thì hỏi "Anh đã tự xoá phiếu trên HRM chưa?"
  - Cột "Trên HRM" ghi đúng một trong:
    - "✓ đã có trên HRM · máy lập DD/MM";
    - "máy sẽ lập ở lượt kế tiếp";
    - "chưa tích — chỉ nằm trên web".
  - Việc lỗi: dòng đỏ ghi lý do + nút "Thử lại" → gọi `app_bln_khoan_day(id, true, viec)`.
  - Chip trên bảng: "N khoản · cộng … · trừ …".
  - `#blc-chot`: chỉ Chủ thấy; mờ khi `!khopHet`.
  - Bước 9 ghi: "Anh tự bấm Gửi phiếu lương trên HRM — máy không bao giờ bấm."

- [ ] **Step 1: Viết `flow_bln_cuoi.js`.** Chạy 3 vai, 2 khung:
  - Q1: thêm khoản (ô đẩy tích sẵn) → gọi `app_bc_hrm_khoan_save`, rồi `app_bln_khoan_day(id, true)` với `ma` đúng.
  - Q2: khoản đã lên HRM → ô tích khoá, không có Sửa, Xoá có hỏi lại.
  - Q3: ô lệch ở bước 7 hiện hai dòng đỏ "web … / HRM …"; có cột Vì sao.
  - Q4: `#blc-chot` mờ khi lệch, sáng khi khớp (role chu); role qlt không có nút.
  - Q5: Xuất file chỉ gồm khoản chưa lên HRM.
  - Q6: khung điện thoại không tràn ngang.
- [ ] **Step 2:** Chạy → LỖI.
- [ ] **Step 3:** Làm giao diện.
- [ ] **Step 4:** Chạy → đạt hết.
- [ ] **Step 5:** Commit.

### Task 13: Thẻ Theo nhân viên — mỗi lần một người

**Files:**
- Create: `docs/js/bln_nguoi_tinh.js`, `docs/js/bln_nguoi.js`, `kiem_tra/bln_nguoi_tinh.mjs`, `kiem_tra/trinh_duyet/flow_bln_nguoi.js`
- Modify: `docs/js/pages/bang_luong_ngay.js` (thẻ dùng `bln_nguoi` thay cho bảng `theoNhanVien`; chỉ bỏ `theoNhanVien` / `locNhanVien` khi `ma_chet.py` cho thấy không còn chỗ nào dùng)

**Interfaces:**
- `dsNguoi({ B, ctx, tt }) → [{ e, ma, ten, viec: 'cam'|'tim'|'do'|'' }]`: người còn việc lên trước, sau đó xếp theo mã.
- `motNguoi({ B, ctx, tt, so, ls, e, homNay })` trả:
  ```
  { nhan,
    chot: { x, y, con },
    viec: [{ d, mau, chu }],
    thang: { web, hrm, chenh },
    dai: [{ d, o, sua }],
    ca: [{ d, ca, cs, ghi, do, gio, luong, hrm, tc, chenh, chot, viec, ls }] }
  ```
  - `thang` gồm: Số ca · Giờ · Lương · Phạt · Cộng · Trừ · Quên chấm công · Tiền ăn thông ca · Thực nhận.
  - Thực nhận = Lương + Cộng − Trừ − Phạt (không tính tiền ăn thông ca).
  - Người lương tháng: `chenh = 'lương tháng'`.
  - `dai[].o` ∈ `khop | trang | cam | tim | do | — | sau`.
  - Lịch sử ca (`ls`): chỉ nạp `app_bln_ngay_doc` của những ngày có dòng của người này trong `dong_ls`.

- [ ] **Step 1: Viết bài thử.**
  - Bài thuần:
    - P1: người có dòng cam xếp trước.
    - P2: `chot` x / y đúng.
    - P3: ngày không có ca → `—`; ngày sau hôm nay → `sau`.
    - P4: Thực nhận đúng công thức, không có tiền ăn thông ca.
    - P5: người lương tháng → `chenh` = 'lương tháng'.
  - Bài trình duyệt:
    - N1: mở thẻ thì hiện người còn việc đầu tiên.
    - N2: gõ mã → hiện đúng người.
    - N3: nút "Người còn việc kế tiếp ›" chạy đúng.
    - N4: bấm ô ngày → sang trang ngày đó.
    - N5: không có nút chọn, không có nút Chốt.
    - N6: khung điện thoại không tràn ngang.
- [ ] **Step 2:** Chạy → LỖI.
- [ ] **Step 3:** Làm.
- [ ] **Step 4:** Chạy `node kiem_tra/bln_nguoi_tinh.mjs` và `flow_bln_nguoi` (3 vai × 2 khung) → đạt hết.
- [ ] **Step 5:** Commit.

### Task 14: Thử toàn bộ — bộ tự động + số thật tháng 12 trên Mac

**Files:**
- Create: `kiem_tra/that/KICH_BAN.md` (kịch bản thử — không ghi số thật)
- Sửa ngoài kho: `~/Milano_tien_ich/ds_thu/hrm_may.txt`

- [ ] **Step 1: Bộ tự động.** Ghép nhánh lên `origin/main` mới nhất, rồi chạy:
  - các bài thuần:
    - `for t in kiem_tra/bln_*_tinh.mjs kiem_tra/bln_kiem.mjs kiem_tra/bang_luong_ngay_tinh.mjs kiem_tra/hrm_tuan_tinh.mjs kiem_tra/bang_cong_hrm_tinh.mjs kiem_tra/that/hrm_gia_thu.mjs; do node "$t" || echo "HỎNG $t"; done`
    - `node cong_cu/hrm_chrome/test.mjs`
    - `node cong_cu/hrm_chrome/test_worker.mjs`
  - `chay_thu.sh` với 3 danh sách: `hrm_may.txt` (đã thay bài), `vung_khoa_luong.txt`, `vung_khoa_tien.txt`;
  - `kiem_tra/bln_ngay_cuc_bo.sql` trên một bản sao mới.

  Mong đợi: tất cả ĐẠT. Chỉ được còn lỗi đã biết từ trước: `flow_ccd` role chu ý 10.
- [ ] **Step 2: Bản sao số thật.**
  - Ngoài giờ giao ca, chạy `~/Milano_tien_ich/ban_sao/chep.sh` → mong đợi "KHỚP".
  - Chạy `lay.sh bln --moi`.
  - Chạy tệp A → B → C lên `milano_bln`.
  - So `app_bang_cong('2026-12')` của **từng người** giữa `milano_goc` và `milano_bln`: giờ công, x2, trừ, phạt, số ca nghỉ phải giống hệt.
- [ ] **Step 3: Đi hết kịch bản.** Chạy `kiem_tra/that/dung_web.sh <scratchpad>/web_bln bln`, rồi đi đủ các bước dưới (chép vào `KICH_BAN.md`, mỗi dòng ghi điều phải thấy):
  - (a) Dải ngày: có đủ 6 trạng thái, hoặc ghi rõ lý do trạng thái nào vắng.
  - (b) Ngày 🟠: chọn mỗi loại nhóm B có trên số thật; bỏ tích một việc A; Chốt ngày.
  - (c) Chạy `may_gia.py`, cho một việc báo lỗi → lịch sử có "xong" và "lỗi"; nút Kiểm tra hiện ra.
  - (d) Bấm Kiểm tra, chạy `may_gia.py --chi-lay` → ngày thành ✅.
  - (e) Chạy `--doi` (giả HRM phạt lại) → ngày 🔴; có thông báo cho Chủ (xem bảng thông báo / `net.goi_gia` của bản sao); bấm Cho máy sửa lại, chạy máy giả → dòng Khớp lại, có lịch sử dòng.
  - (f) Mở lại ngày → sửa nghỉ của một người → Chốt lại.
  - (g) Các ngày 30/11–06/12: tuần Chốt tuần cũ đã mở khoá — ngày chưa chốt như mọi ngày, sửa nghỉ được, chọn và Chốt ngày như ngày thường.
  - (h) Cuối tháng: thêm một khoản có tích và một khoản không tích; máy giả lập phiếu; xem bước 7; Chốt tháng (trên bản sao).
  - (i) Theo nhân viên: xem một người còn việc.
  - (j) Lặp lại với vai qlt và ql.
- [ ] **Step 4: Anh tự bấm thử.**
  - Anh bấm trên Chrome của Mac mini (vào bằng Chia sẻ màn hình). Web thử chỉ chạy ở 127.0.0.1.
  - Em gửi riêng ảnh có số thật.
  - Mỗi điều anh thấy chưa đúng: sửa ở đúng phần việc sở hữu nó (viết bài thử trước), rồi chạy lại Step 1 cho phần bị đụng.
- [ ] **Step 5:** Ghi kết quả thử vào `tai_lieu/BAN_GIAO.md` (không ghi số thật) và commit. Chỉ sang Task 15 khi anh nói lên web.

### Task 15: Lên web (chỉ khi anh bảo)

- [ ] **Step 1:** `git fetch`, ghép lên `origin/main`, chạy lại Task 14 Step 1 → đạt.
- [ ] **Step 2: Đặt số tệp.**
  - Xem `select file from app_migrations order by 1 desc limit 3`.
  - Đặt số thật cho A, B, C: đổi tên tệp, sửa dòng `app_migrations` cuối mỗi tệp.
  - Commit.
- [ ] **Step 3: Chạy thử trên máy chủ thật.**
  - Chạy `~/Milano_tien_ich/thu_sql.sh <tệp>` cho A, B, C theo thứ tự, kèm tệp kiểm tra so `app_bang_cong('2026-12')` của từng người trước – sau → mong đợi "CHẠY ĐƯỢC", không ai đổi số.
  - Báo anh đã so bao nhiêu người.
- [ ] **Step 4: Chạy thật.**
  - Ngoài 15:00–16:30, xem lại sổ tệp đã chạy, rồi chạy thật A → B → C bằng `~/Milano_tien_ich/sql.sh <tệp>`.
- [ ] **Step 5: Đưa web lên.**
  - Chạy `~/Milano_tien_ich/dua_len.sh /Users/tiendo/Milano_wt/bai-thu ghi_chu.json`. Trong JSON, các mục `added` / `changed` / `removed` viết tiếng Việt dễ hiểu.
  - Chép `cong_cu/hrm_chrome` sang `~/Milano_tien_ich/hrm_chrome`; tiện ích tự tải bản 0.5.0 trong vòng 15 phút.
- [ ] **Step 6: Mở web thật kiểm (~7 phút sau).**
  - Trang mở được, có dải ngày.
  - 30/11–06/12 hiện chưa chốt (tuần Chốt tuần cũ đã mở khoá), anh chốt từng ngày.
  - Có lỗi thì `git revert` và báo anh.
- [ ] **Step 7: Thử thật một việc máy** do anh chọn, như lần thử go:579. Theo dõi Lịch sử sửa HRM và nút Kiểm tra.
- [ ] **Step 8: Cập nhật tài liệu.**
  - `tai_lieu/TINH_NANG_DA_CHOT.md` (mục đối soát lương HRM).
  - `tai_lieu/BAN_GIAO.md`.
  - Ghi nhớ `chot-luong-theo-ngay`.

## Em đã tự quyết (ruling)

- **R1 (anh xác nhận bằng nút 19/12: "Không khoá, sửa tới Chốt tháng"):** Khoản cộng / trừ (`bc_hrm_khoan`) không khoá theo ngày. Bảng không có cột ca, nên mọi khoản đều là khoản ngoài ca cuối tháng.
  - Bản thiết kế mục 9 có nhắc "khoản theo ca", nhưng không có loại khoản nào như vậy.
  - Nếu sai: khoản ghi vào một ngày đã chốt vẫn sửa được; bước 7 vẫn bắt được chênh.
- **R2:** "Không phải trả ngoài" chỉ ghi nhận ngày đó lấy số HRM làm đích. Không đổi phần trả tiền mặt đã ghi (vùng khoá 2 phần 5).
- **R3:** Bước 7 so trên các ngày đã chốt ở **cả hai bên**; ngày chưa chốt ghi ở cột Vì sao. Cuối tháng khi đã chốt hết, kết quả giống hệt so cả tháng.
- **R4:** Chốt tháng không thêm điều kiện ở máy chủ. Nút chỉ sáng khi bước 7 khớp hết, việc này kiểm ở trang. Chọn vậy để ít đổi, không chặn anh khi có ca lạ.
- **R5:** Bỏ "Từ nay tự lập không cần hỏi". Chốt ngày (kèm các ô tích) đã là Đồng ý.
- **R6:** Thêm khoản không còn tự tích. Chỉ khi ô "Đẩy lên HRM luôn" tích thì máy mới lập; ô này tích sẵn, nên cách dùng như cũ.
- **R7:** Đổi chữ "Thiếu check out" / "Thiếu chấm công" / "Thiếu check in" chỉ trên màn hình. Ghi chú phiếu trên HRM giữ nguyên, để việc máy đang chờ không bị coi là "số đã đổi".
- **R8:** Bỏ 2 bài thử của khung Chốt tuần (`flow_ct310`, `flow_bln304`) vì Chốt tuần không còn. Ý nào còn đúng chuyển sang bài mới.
- **R9:** Kiểm tra từ máy khác: tiện ích chỉ hỏi web khi có thẻ Milano mở, hoặc mỗi giờ một lần (đã có từ bản 0.2). Vì vậy có thể chậm tới 1 giờ nếu máy ở quán không mở thẻ Milano. Ghi trong README tiện ích.
- **R10:** Để file dự phòng không xuất lại phiếu thông ca / khoản máy đã nhận, em xét theo trạng thái sổ máy (việc `tc:` / `kh:` chưa huỷ), không đặt thêm dấu "đã làm trên HRM" ở `bc_hrm_xong` như bản thiết kế mục 12 viết. Một nguồn sự thật, hai chỗ không lệch nhau; thấy trên màn hình như nhau.
- **R11:** Ở Chốt ngày, `p_lai` để trống nghĩa là **không** làm lại việc lỗi (ở `app_hrm_so_dong_y` cũ, để trống là làm lại mọi việc lỗi của tuần). Việc lỗi chỉ làm lại khi anh bấm "Thử lại". Chọn vậy cho ít đụng HRM.
