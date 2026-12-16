# Máy sửa trên HRM — bảng theo ngày, tích từng việc, lịch sử trước → sau (bước 1)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Khung "Máy sửa trên HRM" (Duyệt theo buổi › Chốt tuần) thành bảng theo ngày như trang Đối soát lương HRM, có chi tiết HRM từng ca, ô tích từng việc máy và lịch sử trước → sau; trang Đối soát lương cũng có dòng chi tiết HRM.

**Architecture:** Đọc thêm các cột chi tiết của trang "Lương theo ca" (file Báo cáo lương HRM) vào `ct` của từng ca; `oHrm` mang `tg/ps/thuc/ct` sang dòng bảng lương ngày; một mô-đun vẽ chung `hrm_ct.js` cho hai trang. Sổ máy (`hrm_sua_so`) thêm cột `truoc` (số HRM của người · ngày · chi nhánh lúc anh cho máy làm); `app_hrm_so_dong_y` thêm `p_lai` để chỉ làm lại việc lỗi đã tích.

**Tech Stack:** JS thuần (ES modules, `html``` của ui.js), Supabase plpgsql, bài thử node `.mjs` + trình duyệt `kiem_tra/trinh_duyet`.

**Spec:** bản chốt của anh Tiến 16/12/2026 chiều (hình mẫu 4, "Chốt, làm cả 2 trang") — ghi ở `TINH_NANG_DA_CHOT.md` mục đối soát HRM tuần phần 3 (cập nhật ở Task 9) và ghi nhớ `doi-soat-hrm-tuan`.

## Global Constraints
- Không hiện lương cơ bản / lương giờ, không hiện wifi chấm công (anh Tiến 16/12).
- Ô đỏ ngày: "N quên giờ" (điện thoại "N quên") khi HRM có đúng một trong vào / ra, hoặc ca web đi làm mà HRM không chấm công (tự phạt / có ca không giờ).
- Mỗi việc máy (việc mới, xoá việc không còn đúng, làm lại việc lỗi) có ô tích riêng; máy chỉ làm việc đã tích; "Tích hết"; tối đa 60 việc một lần.
- Tự lập (tuLap) giữ cách cũ: gửi mọi việc, `p_lai` bỏ trống = làm lại mọi việc lỗi.
- Vùng khoá 2 (lương): chỉ đọc / hiện số, KHÔNG đổi luật x2 / trừ / phạt.
- Kho công khai: bài thử dùng tên giả.
- Đổi CSDL trước khi đưa giao diện cần nó (web mới gửi `p_lai`).

## Review Focus
1. File HRM cũ (lưu trước bản này, không có `ct`) — hai trang vẫn chạy, không có dòng chi tiết, không lỗi.
2. Việc đồng ý trước bản này (sổ không có `truoc`) — lịch sử chỉ ghi giờ máy làm, không vỡ.
3. Anh tích một phần rồi bấm — chỉ việc đã tích vào sổ; việc lỗi không tích vẫn lỗi.
4. Ngày không có phiếu ca nào / tuần vắt hai tháng — ô ngày xám, bảng báo rõ.
5. Điện thoại 390px — không tràn ngang ngoài khung cuộn của bảng.

---

### Task 1: Đọc chi tiết HRM từng ca (`ct`)
**Files:** Modify `docs/js/bang_cong_hrm_tinh.js` (docLuongHrm) · Test `kiem_tra/bang_cong_hrm_tinh.mjs`
- Produces: mỗi dòng `L.ca[i].ct` = `{ muon, som (phút), pMuon, pSom, pGv (đồng), nguon, suaBoi, suaNgay, bsBoi, bsNgay, vaoSua, raSua ('HH:MM'), lyDo, ghiChu }`, bỏ khoá rỗng / 0; chỉ có khi file có ít nhất một cột chi tiết (Nguồn, Số giờ đi muộn, Người sửa, Người bổ sung, Lý do chỉnh sửa).
- [ ] Test `ct`: đi muộn "0:16:00" → 16, "1:05:00" → 65; phạt từng loại; nguồn; người sửa / bổ sung; giờ sửa; lý do có xuống dòng giữ nguyên; KHÔNG có wifi / lương cơ bản; file không cột chi tiết → không có `ct`. Chạy → hỏng. Làm. Chạy → đạt. Commit.

### Task 2: `oHrm` mang chi tiết + đếm quên giờ
**Files:** Modify `docs/js/bang_luong_ngay_tinh.js` · Test `kiem_tra/bang_luong_ngay_tinh.mjs`
- Produces: `r.hrm.tg, r.hrm.ps, r.hrm.thuc, r.hrm.ct`; `export const quenGio = (r) => boolean`.
- [ ] Test: dòng có ca HRM giữ tg/ps/thuc/ct; quenGio đúng 4 trường hợp (thiếu ra, thiếu vào, tự phạt cả ca, có ca không giờ) và sai khi đủ giờ / không có HRM. Hỏng → làm → đạt → commit.

### Task 3: Mô-đun vẽ chi tiết HRM dùng chung
**Files:** Create `docs/js/hrm_ct.js` · Test `kiem_tra/hrm_ct.mjs`
- Produces: `ctHrm(h)` → html (div.hct), `ctCss(scope)` → chuỗi CSS.
- [ ] Test: ca + lịch + "ca phát sinh"; đi muộn / về sớm theo phút ("1 giờ 5 phút"); từng loại phạt; phụ cấp; thực nhận; "tự chấm công" / nguồn quản lý bổ sung; nhãn "đã sửa" (người bổ sung, người sửa, ngày dd/mm, giờ sửa chỉ khi khác, lý do, ghi chú khi khác lý do); không có chữ wifi / lương cơ bản; thoát ký tự. Hỏng → làm → đạt → commit.

### Task 4: Số trước → sau + dữ liệu theo ngày cho khung máy
**Files:** Modify `docs/js/hrm_tuan_tinh.js`, `docs/js/hrm_may.js` · Test `kiem_tra/hrm_tuan_tinh.mjs`
- Produces: `anhHrm(ngayTien, x)` → `{ gio, luong, pc, cong, tru, phat, thuc }` | null; `doiHrm(a, b)` → `[{ t, a, b }]` (chỉ trường đổi: cộng, trừ, phạt, giờ, lương, thực nhận); `napTuan` trả thêm `ngay[d]` (dòng bảng lương ngày), `tien[month]` (ngayTien), mỗi việc có `truoc`.
- [ ] Test anhHrm (khoá mã gọn · ngày · tên chi nhánh HRM chữ thường; không có dòng → toàn 0; không có file → null) và doiHrm. Hỏng → làm → đạt → commit.

### Task 5: Máy chủ — cột `truoc`, `p_lai`
**Files:** Create `supabase/<số>_hrm_so_truoc.sql` (số = lớn nhất trong app_migrations + 1), `kiem_tra/hrm_so_truoc_<số>_cuc_bo.sql`
- Produces: `hrm_sua_so.truoc jsonb`; `app_hrm_so_dong_y(p_tu text, p_moi jsonb, p_xoa bigint[], p_may boolean default false, p_lai bigint[] default null)` — `p_lai` null = làm lại mọi việc lỗi (như cũ); mảng = chỉ id đó; lưu `truoc` khi là object ≤ 2000 byte.
- [ ] Bài SQL cục bộ (tự hoàn tác, bản sao máy chủ): lưu truoc; p_lai chỉ làm lại id đã chọn; p_lai null làm lại hết; đếm 60 theo p_lai. Hỏng (trước tệp) → chạy tệp trên bản sao → đạt. Commit.

### Task 6: Khung "Máy sửa trên HRM" mới
**Files:** Modify `docs/js/pages/duyet_buoi_tuan_may.js`, `kiem_tra/trinh_duyet/cv_gia.js` (giả lập p_lai / truoc), `kiem_tra/trinh_duyet/flow_hrm_may.js`
- Consumes: Task 1–5.
- [ ] Bài thử trình duyệt (chu / qlt / ql; máy tính + 390px): 7 ô ngày, ô đỏ quên giờ, mặc định ngày có việc, đổi ngày, "Chỉ hiện dòng có việc máy"; bảng WEB 8 | HRM 6 | Lệch · Máy; dòng chi tiết HRM; ô tích từng việc, đếm, Tích hết, nút chỉ gửi việc đã tích (kèm truoc, p_lai); việc lỗi không tích vẫn lỗi; lịch sử trước → sau ở việc đã làm; qlt chỉ xem; ql không thấy. Hỏng → làm → đạt → commit.

### Task 7: Trang Đối soát lương — dòng chi tiết HRM
**Files:** Modify `docs/js/pages/bang_luong_ngay.js`, `kiem_tra/trinh_duyet/flow_bln304.js` (thêm ý mới, không sửa ý cũ)
- [ ] Bài thử: file có cột chi tiết → ngay dưới dòng người có `tr.hct` (chi tiết HRM, nhãn đã sửa); file cũ → không có dòng chi tiết. Hỏng → làm → đạt → commit.

### Task 8: Chạy đủ bộ thử
- [ ] `node` các `.mjs` liên quan; `chay_thu.sh` flow_hrm_may, flow_bln304, flow_hrm_nap (máy tính + điện thoại, chu / qlt / ql).

### Task 9: Đưa lên
- [ ] Soát tên thật; `TINH_NANG_DA_CHOT.md`, `BAN_GIAO.md`; chạy thử tự hoàn tác rồi chạy thật tệp SQL; tăng bản; `dua_len.sh`; `app_releases`; báo anh lấy lại số liệu HRM tháng 11 + 12.
