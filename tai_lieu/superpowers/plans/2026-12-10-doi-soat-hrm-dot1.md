# Đối soát lương HRM — Đợt 1 (giao diện, không đụng luật lương) — Kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (anh Tiến đã chọn: em tự làm trong phiên, cuối cùng một lượt đọc soát).

**Goal:** Trang `#/quan-ly/chot-thang/hrm` thành 5 bước; bước ③ có bộ lọc nhân viên / việc, luật ô tích mới (tự tích · vàng chờ file · xanh), người xong thu gọn, phiếu nằm trên dòng, tích = đồng ý vào file; ⑤ xuất file chỉ phiếu đã tích + tải lại kiểm tra phiếu.

**Architecture:** Chỉ sửa web trong `docs/js`. Không tệp SQL: dấu tích vẫn ở `bc_hrm_xong` qua `app_bc_hrm_xong` (khoá phải khớp `^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$`). Phần tính toán thuần đặt trong tệp `_tinh.js` (thử bằng `jsc -m`), phần vẽ trong tệp giao diện.

**Spec:** `tai_lieu/superpowers/specs/2026-12-10-doi-soat-hrm-thiet-ke-lai-design.md` (mục 5, 6.3, 7, 8, 9).

## Global Constraints
- Không đổi cách tính giờ / x2 / trừ / phạt / tiền phiếu (vùng khoá 2) — chỉ bày lại số đang có.
- Dấu tích dòng phiếu đổi nghĩa: khoá mới tiền tố `d` + khoá phiếu (`dx2:`, `dtru:`, `dphat:`, `dam:`, `dtc:`, `dkt:`) = "đồng ý lập phiếu → vào file". Khoá cũ `x2:/tru:/phat:/am:/tc:/kt:` (nghĩa "đã làm trên HRM") **không** còn bỏ phiếu khỏi file và **không** tính là đồng ý — chỉ hiện chữ "đã tích 'đã làm' theo cách cũ".
- `thieu_hrm` không tích tay; dấu `lc:` cũ của `thieu_hrm` bị bỏ qua (spec 5③.3 "hệ quả").
- Dòng vàng vẫn tính là đã xử lý khi mở khoá xuất file (spec mục 9).
- Không tên nhân viên thật trong mã / bài thử. Mọi `?v=` đổi cùng một số bản khi lên web.
- Thử: máy tính + điện thoại 390px, không tràn ngang.

## Review Focus
1. Tháng 11 đã có dấu tích cũ: mở trang không được tự đưa phiếu vào file khi anh chưa tích lại (pin: `viec_tinh` ý "khoá cũ không là đồng ý").
2. File HRM lưu trên máy chủ từ trước (không có Tên phiếu / Ghi chú / phạt giao việc): bước ② báo "tải lại file", không lỗi (pin: flow ý ②-cũ).
3. Người chỉ có phiếu (trừ âm tiền / thông ca / khoản tay), không có dòng lệch: vẫn có khung người (pin: `viec_tinh` + flow).
4. Dòng lệch đã sửa trên HRM biến khỏi file mới: phải hiện xanh nhờ dấu đã nhớ, không mất người (pin: `nhoKhop` + flow tải lại).
5. Bỏ tích / lỗi máy chủ khi tích nhiều khoá (dòng nghỉ có cả trừ + phạt): trả ô về như cũ, báo lỗi (pin: flow).

---

### Task 1: Đọc thêm phiếu HRM + trạng thái từng phiếu web
**Files:** Modify `docs/js/bang_cong_hrm_tinh.js`; Test `kiem_tra/bang_cong_hrm_tinh.mjs`
**Produces:**
- `docLuongHrm` → mỗi `phieu` thêm `ten` (Tên phiếu), `ghi` (Ghi chú), `nv` (Nhân viên), `loai` (Loại phiếu gốc); thêm `phatGv: [{ ma, ten, d, cs, tenCa, tien }]` từ cột `Phạt Không hoàn thành giao việc` của "Lương theo ca" (tiền > 0).
- `phieuTrangThai(P, L, mau = {}) → { T: Map<k, { tien, gc, laCong, trang: 'co'|'chua'|'thieu', vi }>, hrmLe: [phiếu HRM không khớp phiếu web nào, kèm chỉ số] }` (tách từ `fileHrm`, cùng luật khớp mã · ngày · tiền · cộng/trừ · chi nhánh).
- `fileHrm(P, L, mau, dy = null)`: `dy` = Set khoá đồng ý (`d…`); chỉ phiếu có `dy.has('d' + i.k)` vào file (`dy` null = mọi phiếu, dùng cho bài thử / Excel). `bo = { daCo, chuaTich }`; bỏ đếm `bo.xong`.
- `dyK(k) = 'd' + k`.
- [ ] Sửa bài `.mjs`: ý 26/41 thành "chưa tích đồng ý thì không vào file", thêm ý đọc Tên phiếu / Ghi chú / phatGv, `phieuTrangThai` trả `co` cho phiếu HRM đã có và `hrmLe` đúng số.
- [ ] Chạy `jsc -m kiem_tra/bang_cong_hrm_tinh.mjs` → hỏng; sửa mã; chạy lại → đạt. Commit.

### Task 2: Trạng thái dòng, việc cần làm, dòng đã khớp (thuần)
**Files:** Create `docs/js/bang_cong_hrm_viec_tinh.js`; Test `kiem_tra/bang_cong_hrm_viec_tinh.mjs`
**Consumes:** SC (`soCaHrm` + `gopNghi`), P (`phieuHrm`), `phieuTrangThai().T`, `xong` Set.
**Produces:**
- `VIEC = { hrm, bu, phieu, duyet }` nhãn.
- `danhDau(SC, P, T, xong, nguoi) → SC` (sửa tại chỗ): mỗi dòng thêm `viec`, `tt` (`mo|vang|xanh`), `tich` (`tay|khong|xem`), `ph` (phiếu gắn dòng: nghỉ ↔ `tru:`/`phat:` cùng id; x2 ↔ `x2:` cùng id), `dy` (khoá đồng ý của dòng); mỗi người thêm `phLe` (phiếu không gắn dòng: `am`, `tay_*`, phiếu sót), `tc` (phiếu thông ca), `cu` (dòng đã khớp lấy từ dấu nhớ), `tt` người (`xong|vang|mo`), `n`/`nx`; người chỉ có phiếu cũng được thêm vào `SC.lech`. Tính lại `SC.conLech` = dòng `khoa` có `tt === 'mo'`; `SC.dem.viec`.
- Luật `tt` (spec 5③.3): `thieu_hrm` luôn `mo`, `tich:'khong'`; `thieu_ra|quen_cc|doi_quan|quen_phat|khac_cs|khac_ca` tích → `vang`; `gio_it|gio_nhieu|tm_trung|thua_hrm` tích → `xanh`; dòng có phiếu: mọi phiếu `co` → `xanh`, đủ khoá đồng ý → `vang`, còn lại `mo`; `nghi_cd|nghi_cong` (không phiếu) tích "đã xem" → `xanh`; nghỉ / x2 không cần phiếu và khớp → `xanh`, `tich:'xem'`.
- `giaiKhoa(k) → { e, d, cs, ca, nhom }` đọc ngược khoá `lc:`/`kh:` (CS_SO, CA_SO, KIEU_SO).
- `nhoKhop(scCu, scMoi) → string[]` khoá `kh:<e>:<ngày>:<số>` của dòng `khoa` có ở bản cũ, mất ở bản mới.
- [ ] Viết bài `.mjs` (mỗi luật một ý, khoá cũ không là đồng ý, người chỉ có phiếu, `nhoKhop`, `giaiKhoa`), chạy hỏng → viết mã → đạt. Commit.

### Task 3: Bước ③ vẽ lại
**Files:** Modify `docs/js/bang_cong_hrm_ca.js`
- Đầu cột lệch: "→ <việc>"; `data-viec`, `data-tt`; ô tích: `tich:'khong'` mờ + chữ "tự tích khi file HRM có ca"; dòng phiếu: ô tích `data-dy="<khoá cách nhau bởi dấu cách>"`, khung nét đứt (đỏ trừ / xanh cộng) số tiền · cơ sở · ngày · ghi chú, chữ trạng thái (chưa tích / đã vào file · chờ tải file HRM / HRM đã có — khớp).
- Khung người: `tt==='xong'` → `<details class="bch-p bch-pxong">` gập "✓ mã – tên · xong n/n dòng"; `vang` → viền vàng + "đã làm · chờ tải file HRM"; nút `+ Phiếu cộng` / `+ Phiếu trừ` (`data-kt-nv`, `data-kt-cong`); `phLe` thành dòng phiếu riêng (khoản tay có Sửa / Xoá); `tc` gập "Phiếu tiền ăn thông ca khác chi nhánh — n phiếu, tổng …đ (đã ẩn vì nhiều)" + "Tích cả n phiếu" (`data-dy` gộp); `cu` thành dòng xanh "đã khớp trên file HRM mới".
- Bộ lọc thêm `#bch-sc-viec` (Mọi việc · Sửa trên HRM · Bù vào web · Lập phiếu · Duyệt trên web, kèm số); "Chỉ hiện chưa xử lý" ẩn dòng không `mo`.
- Cuối bước: khung `#bch-tl` "Tải lại file HRM — kiểm tra ca / giờ đã sửa" (ô `#bch-fl2`).

### Task 4: Trang 5 bước + nối sự kiện
**Files:** Modify `docs/js/bang_cong_hrm.js`
- Thanh bước `#bch-buoc` (① Tải file · ② Phiếu trên HRM · ③ So ca · ④ Bảng công theo ngày (đợt sau) · ⑤ Xuất phiếu), ✓ khi xong; mỗi bước một `<section id="bch-s1..5">`.
- Ô lọc nhân viên chung `#bch-nv` (gõ mã / tên, có danh sách gợi ý) lọc ② và ③.
- ② `#bch-hp`: phiếu HRM không khớp phiếu web + phạt Không hoàn thành giao việc, theo người → ngày; file cũ thiếu cột → `#bch-hp-cu` "chọn lại file".
- ③: tích → `tich()` từng khoá, lỗi thì trả ô về + báo; vẽ lại cả bước (giữ bộ lọc); chọn file mới (`#bch-fl`, `#bch-fl2`, `#bch-fl3`): trước khi thay, `nhoKhop(SC cũ, SC mới)` rồi ghi các khoá `kh:` (song song ≤ 6).
- Thêm phiếu: hộp nhập cũ (`ktMo`) mở từ khung người, chọn sẵn người + cộng/trừ; lưu xong tự tích `dkt:<id>`.
- Bỏ: danh sách phiếu `#bch-ds`, khối `#bch-kt`, `<details id="bch-b2">`, `#bch-dem`.
- ⑤ 5a: file mẫu + `#bch-xkq` (chỉ phiếu đã tích, "còn n phiếu chưa tích", khoá khi còn lệch như cũ); 5b `#bch-kt5`: ô `#bch-fl3` + "phiếu đã tích: HRM đã có m/n, còn thiếu …" + "phiếu HRM có mà web không có: n (xem ở ②)".
- `hrmXls`: cột "ĐÃ LÀM" → "ĐỒNG Ý LẬP".

### Task 5: Bài thử trình duyệt
**Files:** Modify `kiem_tra/trinh_duyet/flow_bch296.js`
- Giữ các ý so ca / nghỉ / x2 / lưu file / xuất file (đổi chữ "Bước 1/2", bỏ ý danh sách phiếu cũ và khối nhập tay cũ).
- Ý mới: thanh 5 bước; ② hiện phiếu HRM + phạt giao việc, file cũ báo chọn lại; lọc nhân viên + việc; `thieu_hrm` ô mờ; tích thiếu giờ ra → vàng; tải file mới khớp → xanh, người xong gập; tích dòng nghỉ → khoá `dtru:`/`dphat:` vào máy chủ, phiếu vào file 5a; chưa tích → không vào file; tích cả thông ca; + Phiếu cộng trong khung người tự tích; 5b đếm phiếu đã có; lỗi máy chủ trả ô về; 390px không tràn.
- [ ] Chạy `~/Milano_tien_ich/chay_thu.sh <worktree> <ds>` với `role=chu&confirm=1&script=flow_bch296` (+ qlt, ql) → đạt cả máy tính + điện thoại.

### Task 6: Lên web
- [ ] Báo anh về dấu tích cũ tháng 11 (khoá cũ không còn tác dụng; `thieu_hrm` "để nguyên" cũ bỏ).
- [ ] `git fetch`, ghép `origin/main`, bản = `version.json` của main + 1, đổi mọi `?v=`, chạy lại bài thử, đẩy, ghi `app_releases`, cập nhật `TINH_NANG_DA_CHOT.md` mục HRM + `BAN_GIAO.md`.
