# Đối soát HRM tuần — phần 3: máy sửa HRM cho tuần đã chốt — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tuần đã Chốt tuần → web tính danh sách việc (phiếu cộng x2, phiếu trừ / cộng phần chênh, thêm lịch bỏ ca), Chủ bấm Đồng ý, tiện ích Chrome làm trên HRM, bấm Tính lại lương, lấy file về, ghi sổ; Chủ Hoàn lại từng việc.

**Architecture:** Phép tính thuần ở web (`hrm_tuan_tinh.js`, thử bằng `jsc`); sổ + quyền ở máy chủ (tệp mới, hàm `app_hrm_so_*` cho trang, `app_hrm_may_*` cho tiện ích); tiện ích chỉ bấm trên trang HRM (không gọi API HRM) và hỏi / báo kết quả qua mô-đun web `hrm_may.js` chạy trong thẻ Milano (như `hrm_nap.js` của phần 2) để đổi cách tính không phải cài lại tiện ích.

**Tech Stack:** JS thuần (ES modules), Chrome MV3, Supabase SQL (`app_*` SECURITY DEFINER), bài thử `jsc` + `kiem_tra/trinh_duyet` (`~/Milano_tien_ich/chay_thu.sh`).

**Spec:** `tai_lieu/superpowers/specs/2026-12-15-hrm-tuan-phan3-lap-phieu-design.md` (anh chốt 15/12 23:49) · ảnh mẫu đã gửi anh (khung "Máy sửa trên HRM", sổ, cột "Lệch chỗ nào").

## Global Constraints
- Máy chỉ làm việc Chủ đã Đồng ý, hoặc khi anh đã tích "Từ nay tự lập không cần hỏi". **Đồng ý, Hoàn lại, bật tự lập: chỉ Chủ.** Chủ + Quản lý tổng xem.
- Hằng tuần chỉ: phiếu cộng x2, phiếu trừ "nhờ quản lý tìm", thêm lịch bỏ ca. Âm tiền / thông ca / nhập tay vẫn ở Cuối tháng.
- Nhờ quản lý tìm mà HRM đã tự phạt ca đó: giữ phạt HRM, không lập phiếu trừ; **chênh = phạt HRM ca đó − tiền trừ web**: > 0 → phiếu cộng chênh; < 0 → phiếu trừ phần thiếu; = 0 → không lập.
- Bỏ ca: HRM đã tự phạt → không làm gì; HRM chưa có lịch → thêm lịch hàng ca thường (Ca Sáng 06:45 - 12:30 · Ca chiều 12:30 - 17:30 · Ca tối 17:30 - 23:00) đúng chi nhánh; HRM có chấm công ca đó → bỏ qua, báo đỏ.
- `PHAT_HRM_CA = 200000` (mức HRM tự phạt một ca có lịch không chấm công). `MAX_VIEC = 60` một lượt; quá → dừng chờ anh. Lỗi một bước → dừng cả lượt, việc chưa làm giữ "chờ".
- Phiếu nạp bằng "Thêm từ Excel": HRM báo hợp lệ đúng n dòng, 0 lỗi mới bấm Thêm. Ghi chú phiếu kết thúc bằng ` · M<id sổ>`. Loại phiếu: "Phiếu cộng tiền khác" / "Phiếu trừ tiền khác".
- Thêm / gỡ lịch: giữ nguyên người đang tích, kiểm số người tích trước / sau (±1), khác → Quay lại, không lưu.
- Tính lại lương (trước mỗi lần lấy file và sau khi sửa) chỉ khi tháng chưa Chốt tháng trên web và các dòng bảng lương HRM đang hiện đều "Chưa gửi phiếu lương". Không bấm Gửi phiếu lương / Thanh toán / Huỷ gửi / Tính lương tháng 13.
- Không đổi luật x2 / trừ / phạt của web (vùng khoá 2): chỉ đọc `phieuHrm` / `phieuTrangThai` / `bangLuongNgay`.
- Kho công khai: không tên thật / dữ liệu thật trong mã, bài thử. Tệp SQL mới = số lớn nhất ở `app_migrations` + 1 (hiện 312), dòng cuối ghi `app_migrations`; bảng mới thu hồi quyền `anon` / `authenticated`.

## Review Focus
1. Tuần vắt qua hai tháng (29/12 – 04/01): việc gộp đủ ngày của cả hai tháng; tính lại cả hai tháng (tháng nào đủ điều kiện). — Task 1 (`viecTuan` theo ngày, `thangCua`).
2. Cùng ngày cùng quán người đó có ca làm mà HRM không có chấm công (quên chấm công) và ca nghỉ "nhờ quản lý tìm": phạt HRM không rõ của ca nào → bỏ qua, báo đỏ, không lập chênh. — Task 1.
3. Mã HRM trùng đuôi ("12" và "112", "002" và "2") khi tìm người trong khung Xếp lịch: khớp đúng mã. — Task 6 (`khopMa`).
4. Phiếu tuần đã chốt mà trước đó anh đã tích "đồng ý lập": không vào file Cuối tháng nữa. — Task 5.
5. Lượt lỗi giữa chừng (phiếu đã lên HRM nhưng sổ ghi "lỗi"): lần lấy file sau thấy mã sổ → sổ "đã thấy", lần Đồng ý sau không lập lại. — Task 1 (`thayTren`) + Task 2 (`app_hrm_may_thay` nhận cả "loi").

---

### Task 1: Phép tính thuần — danh sách việc tuần, so với sổ, file nạp
**Files:** Create `docs/js/hrm_tuan_tinh.js`, `kiem_tra/hrm_tuan_tinh.mjs`
**Interfaces — Consumes:** `phieuHrm`, `phieuTrangThai` (→ `{ T, hrmLe }`), `maGon`, `HRM_CS` (`bang_cong_hrm_tinh.js`); `phuCa` (`bang_cong_hrm_ca_tinh.js`); `B.ngay[d].rows` của `bangLuongNgay` (`r.e, r.code, r.d, r.cs, r.ca, r.kieu, r.hrm?.vao`).
**Produces:**
- `PHAT_HRM_CA = 200000`, `MAX_VIEC = 60`, `maSo(id) → 'M'+id`, `timMaSo(ghi) → id | null` (đuôi `· M<số>`).
- `viecTuan({ P, T, hrmLe, L, B, tu }) → { viec, bo, khop }` — chỉ ngày `tu`…`tu+6`; bỏ người / ca trả ngoài.
  - `viec[]: { k, loai: 'cong'|'tru'|'lich', nguon: 'x2'|'tru'|'bu'|'phat', e, ma, ten, d, ca, cs, tien, gc }` — `k`: x2 → `x2:<id>`, trừ → `tru:<id>`, chênh → `bu:<id>`, lịch → `lich:<id>`; `ma` = mã HRM gốc (`L.nv[maGon].ma`).
  - `bo[]: { k, nguon, e, ma, ten, d, ca, cs, vi }` (máy bỏ qua, anh tự làm) · `khop[]: { k, nguon, …, vi }` (không cần làm: "HRM đã có phiếu", "HRM đã tự phạt", "HRM phạt đúng bằng tiền trừ").
  - Phạt HRM theo ca: quỹ `L.phatQuen['mã|ngày|chi nhánh']`, chia lần lượt cho các ca bỏ (mỗi ca tối đa `PHAT_HRM_CA`) rồi tới ca nghỉ nhờ quản lý tìm.
- `soVoiSo(viec, so) → { moi, giu, xoa }` — `so` = dòng sổ còn hiệu lực (`cho|da_lam|da_thay|loi|cho_xoa|loi_xoa`); trùng `k` + `loai` + `tien` + `d` + `cs` → giu; sổ có mà danh sách mới không có / khác → xoa (dòng `cho`, `loi` → huỷ; `da_lam`, `da_thay` → chờ xoá).
- `fileMay(rows) → [{ loai: 'cong'|'tru', cs, ten, ids, n, bang: [[tiêu đề…], …] }]` — cột như `fileHrm`: Mã NV, Email NV, Họ tên NV, Cộng/Trừ tiền cho = 'Ngày cụ thể', Ngày, Kỳ lương từ, đến, Loại giá trị, Giá trị, Ghi chú = `gc + ' · M' + id`.
- `thayTren(L, so) → ids` — dòng `da_lam`/`loi`: phiếu thấy mã sổ trong `L.phieu[].ghi`; lịch thấy quỹ phạt ngày · chi nhánh > 0.
- `thangCua(tu) → ['YYYY-MM', …]` (1 hoặc 2 tháng) · `hangCa(ca) → { ten, gio }` ('Sáng' → { ten: 'Ca Sáng', gio: '06:45 - 12:30' }, 'Chiều' → 'Ca chiều' 12:30 - 17:30, 'Tối' → 'Ca tối' 17:30 - 23:00).

- [ ] Viết `kiem_tra/hrm_tuan_tinh.mjs` (mẫu `tien_mat_tinh.mjs`, dữ liệu giả, tên giả), các ý: x2 `chua` → cong đúng tiền / ghi chú; x2 `co` → khop; `thieu` → bo; trừ không phạt HRM → tru; trừ có phạt HRM 200.000 và tiền trừ 115.000 → cong `bu:` 85.000; tiền trừ 250.000 → tru `bu:` 50.000; bằng nhau → khop; bỏ ca có quỹ phạt → khop "HRM đã tự phạt"; bỏ ca không quỹ → lich; bỏ ca mà HRM có chấm công ca đó → bo; quỹ 200.000 mà có cả ca bỏ và ca nhờ quản lý tìm cùng ngày → ca bỏ nhận, ca nhờ → tru; Review Focus 2 → bo; ngoài tuần / trả ngoài → không có; tuần 29/12–04/01 lấy đủ ngày; `soVoiSo` giu / moi / xoa; `fileMay` gom theo (loai, cs), ghi chú có `· M7`; `thayTren` (cả dòng `loi`); `timMaSo('… · M12')===12`, `timMaSo('M12x')===null`; `thangCua('2026-12-28')` = ['2026-12', '2027-01']; `hangCa('Tối')` = { ten: 'Ca tối', gio: '17:30 - 23:00' }.
- [ ] Chạy `jsc -m kiem_tra/hrm_tuan_tinh.mjs` → hỏng (chưa có tệp).
- [ ] Viết `docs/js/hrm_tuan_tinh.js` (thuần, import `?v=` như các tệp bên cạnh).
- [ ] Chạy lại → mọi ý đạt; chạy `jsc -m kiem_tra/bang_cong_hrm_tinh.mjs`, `bang_luong_ngay_tinh.mjs` vẫn đạt.
- [ ] Commit.

### Task 2: Máy chủ — sổ, Đồng ý, Hoàn lại, việc cho máy (tệp `312_hrm_sua_so.sql`)
**Files:** Create `supabase/312_hrm_sua_so.sql`, `kiem_tra/hrm_sua_so_312_cuc_bo.sql`
**Produces:**
- Bảng `hrm_sua_so(id bigserial pk, tu date, k text, loai text check ('cong','tru','lich'), nguon text, emp bigint, ma text, ten text, ngay text, ca text, cs text, tien bigint, gc text, trang text check ('cho','da_lam','da_thay','loi','cho_xoa','da_hoan','loi_xoa','huy') default 'cho', loi text, dong_y_luc, dong_y_boi, lam_luc, thay_luc, xoa_yc_luc, xoa_yc_boi, xoa_luc)`; chỉ mục duy nhất `k` khi `trang in ('cho','da_lam','da_thay','cho_xoa','loi_xoa')`. Bảng `hrm_may_nk(id, luc, loai check ('tinh_lai','lay_file','loi'), thang, tu, ghi)`. Cài đặt `settings.key = 'hrm_tu_lap'`.
- Trang: `app_hrm_so_ds(p_tu text) → { so, nk, tu_lap, la_chu }` (Chủ / QLT); `app_hrm_so_dong_y(p_tu text, p_moi jsonb, p_xoa bigint[], p_may boolean) → app_hrm_so_ds` (p_may=false: chỉ Chủ; p_may=true: cần `tu_lap` bật + `app__bc_hrm_can()`; tuần phải đang chốt; mỗi việc đủ trường, ngày trong tuần, `loai` hợp lệ, `tien` > 0 với cong / tru; tổng ≤ 60); `app_hrm_so_hoan(p_id) ` (Chủ); `app_hrm_tu_lap(p_bat boolean)` (Chủ); `app_hrm_so_thang(p_month) → { tuan_chot: [tu…], so: [dòng sổ của tháng] }` (`app__bc_hrm_can()`).
- Máy: `app_hrm_may_viec() → { lam, xoa, cho_thay, tuan_tu_lap, tu_lap }` (lam = `cho` của tuần đang chốt; cho_thay = `da_lam`/`loi`); `app_hrm_may_ket(p_id, p_ok boolean, p_loi text)` (`cho`→`da_lam`|`loi`, `cho_xoa`→`da_hoan`|`loi_xoa`); `app_hrm_may_thay(p_ids bigint[])` (`da_lam`|`loi` → `da_thay`); `app_hrm_may_nk(p_loai, p_thang, p_tu, p_ghi)`. Đều `app__bc_hrm_can()`.
- [ ] Viết `kiem_tra/hrm_sua_so_312_cuc_bo.sql` (khối `DO … RAISE EXCEPTION 'REPORT>> %'`, tự hoàn tác) kiểm: QLT gọi Đồng ý / Hoàn lại / tự lập → bị chặn; Chủ Đồng ý tuần chưa chốt → bị chặn; 61 việc → bị chặn; ngày ngoài tuần → bị chặn; Đồng ý 2 lần cùng việc → 1 dòng; p_xoa dòng `cho` → `huy`, dòng `da_lam` → `cho_xoa`; `app_hrm_may_ket` đủ 4 hướng; `app_hrm_may_thay` nhận `loi`; p_may=true khi tự lập tắt → bị chặn.
- [ ] Viết tệp 312 (chạy lại nhiều lần không lỗi; dòng cuối ghi `app_migrations`).
- [ ] Chạy trên bản sao máy chủ: `~/Milano_tien_ich/ban_sao/sql_bs.sh supabase/312_hrm_sua_so.sql` rồi tệp kiểm → mọi ý đạt. (Máy chủ thật: Task 8, cần anh.)
- [ ] Commit.

### Task 3: Mô-đun web cho máy (`hrm_may.js`) + nạp số liệu tuần
**Files:** Create `docs/js/hrm_may.js`; Test `kiem_tra/trinh_duyet/flow_hrm_may.js` (phần gọi thẳng mô-đun)
**Interfaces — Consumes:** Task 1, Task 2; `nhoDoc`, `docLuongHrm`, `bangLuongNgay`, `apDungGhep` (cùng cách nạp như `pages/bang_luong_ngay.js` dòng 201–227).
**Produces:**
- `napTuan(tu) → { viec, bo, khop, chuaFile: [tháng thiếu file HRM] }` (nhớ theo tháng trong lần mở trang).
- `viecMay() → { lich: [{ id, them, cs, tu, ngay, ca, caGio, ma, ten }], phieu: [{ loai, cs, ten, base64, n, ids }], xoaPhieu: [{ id, trang: 'plus'|'minus', maSo, ngay, ma }], thang: [...] }` — `cs` = tên chi nhánh HRM (`HRM_CS`), `ca` / `caGio` từ `hangCa`; file phiếu dựng từ `fileMay` bằng `excel.js` (xlsx → base64). Tự lập bật thì Đồng ý thay Chủ (`p_may=true`) cho tuần đang chốt có việc mới. Trước khi trả: tính lại `napTuan` của tuần có việc chờ; việc chờ không còn trong danh sách mới → `ketMay(id, false, 'Số liệu đã đổi — anh Đồng ý lại')`, không làm.
- `ketMay({ id, ok, loi })`, `nkMay({ loai, thang, tu, ghi })`, `choTinhLai(month) → { duoc, vi }` (tháng đã Chốt tháng → không), `thayMay(month) → { thay: n }`.
- [ ] Bài thử gọi mô-đun trong trang giả (`cv_gia.js` thêm `app_hrm_so_*`, `app_hrm_may_*` giả, sổ trong `T.hrm_so`): `viecMay` trả đúng 1 lịch + 2 file (cong / tru LHP) cho tuần giả; `choTinhLai` tháng đã chốt → `duoc:false`; `thayMay` chuyển `da_lam` có mã sổ → `da_thay`.
- [ ] Viết `hrm_may.js`; chạy bài thử → đạt.
- [ ] Commit.

### Task 4: Trang Chốt tuần — khung "Máy sửa trên HRM" + sổ
**Files:** Create `docs/js/pages/duyet_buoi_tuan_may.js`; Modify `docs/js/pages/duyet_buoi_tuan.js` (thẻ tuần đang chốt gọi `veMay(host, tu, laChu)`), `kiem_tra/trinh_duyet/flow_hrm_may.js`, `chuan_bi.sh`
**Interfaces — Consumes:** `napTuan`, `soVoiSo`, `app_hrm_so_ds`, `app_hrm_so_dong_y`, `app_hrm_so_hoan`, `app_hrm_tu_lap`.
- Chữ / bố cục theo ảnh mẫu: dòng việc (người, ngày · ca · quán, việc gì, số tiền ±, trạng thái), "Máy bỏ qua" đỏ kèm lý do, "Bỏ ca: HRM đã tự phạt n ca ✓ · m ca HRM chưa có lịch → máy thêm lịch", nút `#hm-dongy` "Đồng ý cho máy lập n phiếu + thêm m lịch[ + xoá k]" (chỉ Chủ, ẩn khi 0 việc hoặc > 60), `[data-hoan]` Hoàn lại ở dòng `da_lam`/`da_thay` (chỉ Chủ), ô `#hm-tulap` "Từ nay tự lập không cần hỏi" (chỉ Chủ), `<details>` Sổ các việc máy đã sửa (dòng sổ + nhật ký tính lại / lấy file), dòng `da_lam` cũ hơn lần lấy file gần nhất mà chưa thấy → đỏ "đã lập nhưng chưa thấy trên HRM".
- [ ] Bài thử `flow_hrm_may` (role chu / qlt / ql, máy tính + 390px): chu thấy khung + nút Đồng ý đúng số, bấm → gửi đúng `p_moi`; Hoàn lại → gọi `app_hrm_so_hoan`; tự lập; qlt thấy khung, không có nút; ql không vào được; > 60 việc → không có nút; không tràn ngang.
- [ ] Viết mã; chạy `~/Milano_tien_ich/chay_thu.sh /Users/tiendo/Milano_wt/hrm-tuan flow_hrm_may` → đạt; `flow_ct310` vẫn đạt.
- [ ] Commit.

### Task 5: Bảng lương theo ngày — tuần đã chốt do máy lo
**Files:** Modify `docs/js/pages/bang_luong_ngay.js`; Test `kiem_tra/trinh_duyet/flow_hrm_may.js` (phần Bảng lương), `flow_bln304`
- Nạp thêm `app_hrm_so_thang(month)`. Phiếu x2 / trừ / phạt của ngày thuộc tuần đang chốt: thay ô "đồng ý lập" bằng chữ trạng thái máy ("Máy sẽ lập khi anh Đồng ý ở Chốt tuần" · "✓ Máy đã lập trên HRM dd/mm hh:mm[ · đã thấy trên HRM]" · "Máy sẽ thêm lịch…" / "✓ Máy đã thêm lịch…" · "Máy lỗi: …"); `fileHrm` nhận dấu đồng ý đã bỏ các khoá đó (Review Focus 4).
- [ ] Bài thử: tuần đang chốt có phiếu đã tích đồng ý → khung Cuối tháng không còn phiếu đó trong file; ô hiện chữ máy, không có ô tích; tuần chưa chốt giữ như cũ.
- [ ] Viết mã; chạy `flow_hrm_may`, `flow_bln304` (chu / qlt × 2 khung) → đạt.
- [ ] Commit.

### Task 6: Tiện ích 0.2.0 — bấm trên HRM
**Files:** Modify `cong_cu/hrm_chrome/{manifest.json, core.mjs, hrm_page.js, worker.js, milano_page.js, README.md, test.mjs}`
**Interfaces — Consumes:** `viecMay`, `ketMay`, `nkMay`, `choTinhLai`, `thayMay`, `napLuong` (qua `milanoPage({ lenh, … })`; không có `lenh` = `napLuong` như cũ).
**Produces (hrm_page):** `'tinhlai' {nhan}` (chọn kỳ, kiểm dòng đang hiện đều "Chưa gửi phiếu lương", bấm "Tính lại lương") · `'cho_tinh'` (khung "Tiến độ tính lại lương" tắt, ≤ 20 giây một lần hỏi) · `'lich' { cs, tu, ngay, ca, caGio, ma, them }` → `{ ok | da_co | khong_co }` (chọn chi nhánh "Chọn chi nhánh", chọn tuần ở ô `input.mx-input` bằng ô lịch `td.cell[title=YYYY-MM-DD]`, hàng ca theo tên + giờ, cột theo `T2 - dd/mm`, `.quick-add`, người theo mã ở `.employee-pick-row-meta`, hàng `is-disabled` → lỗi, kiểm ±1, "Cập nhật" / "Thêm nhân viên vào ca", mở lại kiểm) · `'phieu' { trang, cs, loaiPhieu, base64, ten, n }` (Thêm mới › Thêm từ Excel › chi nhánh + loại › nạp file › hợp lệ đúng n, 0 lỗi › Thêm) · `'xoaphieu' { trang, maSo }` (dòng có ghi chú đuôi `· M<id>` › Xoá › Đồng ý › kiểm hết).
**Produces (core):** `khopMa(meta, ma)` (đoạn trước `·` đầu tiên, so đúng chuỗi; cùng số khi bỏ số 0 đầu), `thuCot(d) → 'T2 - 14/12'`, `canTaiLai(dia, dang)`.
- Worker: lượt máy mỗi 15 phút (không trùng lượt 08:30): thẻ Milano `viecMay` → không có việc thì thôi → thẻ HRM làm lần lượt lịch, phiếu, xoá; báo `ketMay` từng việc; lỗi → dừng lượt; xong → mỗi tháng `choTinhLai` → `tinhlai` + `nkMay` → lấy file như phần 2 → `thayMay`. Lượt 08:30: `tinhlai` trước `xuat` khi được. Tự tải lại khi `manifest.json` trên đĩa khác bản đang chạy.
- [ ] `test.mjs` thêm: `khopMa('NV01', 'NV01')`, `!khopMa('112', '12')`, `khopMa('002', '2')`, `!khopMa('12', '112')`; `thuCot('2026-12-14') === 'T2 - 14/12'`, `thuCot('2026-12-20') === 'CN - 20/12'`; `canTaiLai`. Chạy `node cong_cu/hrm_chrome/test.mjs` → hỏng → viết → đạt.
- [ ] Viết các lệnh trang HRM; xem trang bằng trình duyệt thử (chỉ xem) để chốt bộ chọn của khung Thêm từ Excel và trang phiếu.
- [ ] Commit.

### Task 7: Thử thật trên HRM (anh đã cho phiếu trừ 1.000đ; lịch hỏi anh lại)
- [ ] Chạy `'phieu'` nạp 1 phiếu trừ 1.000đ (file từ `fileMay`, ghi chú `… · M0`, người thử anh chỉ định / NV01), kiểm hợp lệ 1/0, Thêm; lấy file → thấy; `'xoaphieu'` M0 → hết; lấy file → không còn. Ghi kết quả vào spec mục "Đã thử thật".
- [ ] Hỏi anh cho thử `'lich'` thêm + gỡ (như 15/12) qua lệnh máy; kiểm ô về như cũ.
- [ ] `'tinhlai'` + `'cho_tinh'` một lần (anh đã cho máy bấm).

### Task 8: Ghép, thử đủ, đưa lên (chờ anh)
- [ ] `git fetch`, ghép `origin/main`; số tệp SQL theo sổ máy chủ lúc đó; số bản = `version.json` của `origin/main` + 1.
- [ ] Bài thử: `flow_hrm_may`, `flow_ct310`, `flow_hrm_nap`, `flow_bln304`, bộ `~/Milano_tien_ich/ds_thu/vung_khoa_luong.txt`; `jsc` các bài thuần; `node cong_cu/hrm_chrome/test.mjs`. Soát tên thật trong diff.
- [ ] Chạy thử tự hoàn tác tệp 312 trên máy chủ thật (`thu_sql.sh`) → gửi anh kết quả + danh sách việc tuần gần nhất máy sẽ làm (số tiền trước – sau từng người) → anh "ok" → chạy thật, đẩy web (`dua_len.sh`), chép tiện ích sang `~/Milano_tien_ich/hrm_chrome`, nhờ anh tải lại tiện ích một lần.
- [ ] Cập nhật `TINH_NANG_DA_CHOT.md` mục 5l10 (phần 3), `tai_lieu/BAN_GIAO.md`.
