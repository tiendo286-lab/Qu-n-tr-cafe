# Đối soát lương HRM — đợt 2 (Bù vào web + ④ bảng ngày) và đợt 3 (Chốt bảng công tháng) — kế hoạch

> Làm inline (anh Tiến: "Làm nốt luôn", 10/12/2026). Vùng khoá 2 — đã báo anh trong thiết kế + chat.

**Spec:** `tai_lieu/superpowers/specs/2026-12-10-doi-soat-hrm-thiet-ke-lai-design.md` (mục 5 ④ ⑤, mục 6.1, 6.2) + điểm anh chốt 10/12 trưa:
**khoá tháng dùng lại khoá lương có sẵn (tệp 237), BỎ tự khoá sau ngày 5 tháng sau; tháng chỉ khoá khi Chủ bấm "Chốt bảng công tháng"
ở bước ⑤ trang Đối soát lương HRM; "Mở lại" cũng ở đó (chỉ Chủ, ghi lý do); trang Bảng công chỉ còn dòng báo.**

## Global Constraints
- Không đổi giờ công / x2 / trừ / phạt / số ca nghỉ của bất kỳ ai khi chưa bấm Bù; bù chỉ thêm đúng người đó (làm thêm, không x2, giờ theo HRM).
- Trạng thái khoá hiện có giữ y nguyên lúc chạy tệp: 10/2026 khoá, 11/2026 đang mở (Chủ mở 08/12), 12/2026 mở.
- Không chặn tiền của ca. Bảng mới: RLS + revoke anon/authenticated. Tệp SQL chạy lại không lỗi, dòng cuối ghi `app_migrations`.
- Bù / Bỏ bù: Chủ + Quản lý tổng (`app__cv_approve_can`). Chốt / Mở lại: chỉ Chủ. Chỉ chốt được tháng đã qua.

## Task 1 — tệp `301_chot_bang_cong_thang.sql` (đợt 3, máy chủ)
- `app__luong_chot()` → không làm gì (bỏ tự chụp theo ngày). `app__cv_open(d)` = tháng chưa có trong `luong_chot` HOẶC đang có `luong_mo_khoa`.
- `app_luong_khoa(m)` = Chốt: chỉ Chủ, tháng đã qua, đang mở; lần đầu → chụp `app__luong_chot_ca(null,m,false)` + `luong_chot`; đã từng chốt → chụp lại (`true`) + xoá `luong_mo_khoa`. LOG `bang_cong_chot` / `luong_khoa_lai`.
- `app_luong_mo(m, lý do)` = Mở lại: bỏ gọi `app__luong_chot()`, câu báo mới.
- `app__luong_chan` câu báo mới (Mở lại ở Đối soát lương HRM). `app_bang_cong`: `khoa.qua_han` = đã chốt (vá tại chỗ kiểu tệp 294).
- Thử: bản sao — trạng thái 3 tháng y nguyên; Chốt/Mở lại đúng quyền; giờ công từng người trước = sau.

## Task 2 — tệp `302_hrm_bu_vao_web.sql` (đợt 2, máy chủ)
- Bảng `bc_hrm_bu(report_id, employee_id, month, k, time_in, time_out, by_account, at)`, PK (report_id, employee_id), unique (month, k).
- `app_bc_hrm_bu(p_month, p_k, p_emp, p_date, p_branch, p_shift, p_in, p_out)`: kiểm quyền, khoá tháng, ca phải `hoan_thanh`, người chưa có trong ca;
  danh sách mới = `app__ca_staff` + người bù (`ho_tro`, có làm, giờ HRM, ghi chú "Bù từ HRM");
  ca đã Hoàn thành đối soát → `app_ca_recon_direct(..., ['nhan_su'])`, chưa → (bỏ duyệt Nhân sự nếu có) `app_ca_recon_save` (duyệt lại);
  phân loại: ca trước đó `da_duyet` / `khong_can` → `app_cv_approve` (dòng cũ + dòng `thieu_lich` không x2); còn lại → `app_cv_save_one`. Ghi dấu, LOG.
- `app_bc_hrm_bo_bu(p_month, p_k)`: gỡ đúng người đó khỏi nhân sự ca (cùng đường), xoá dấu. `app_bc_hrm_bu_ds(p_month)`.
- Thử: bản sao — bù 1 dòng thật: chỉ người đó đổi (giờ, số ca); người khác + tiền ca y nguyên; Bỏ bù trả về y nguyên.

## Task 3 — web đợt 2: nút Bù vào web / Bỏ bù (bước ③) + ④ bảng ngày
- Dòng `thua_hrm`: nút "Bù vào web" (Chủ / QLT), hỏi xác nhận, gọi `app_bc_hrm_bu`, đọc lại ca web + vẽ lại; dòng đã bù hiện xanh "Đã bù vào web" + "Bỏ bù".
- ④: chọn ngày → `mountX2Board(host, { tab:'duyet', all:true, ngay, bu })`; người có dấu bù: viền xanh đậm + chữ "Bù từ HRM"; nút "Ngày này đã đủ người" (khoá `ngay:<yyyymmdd>`).
- Bài thử: `flow_bch296` thêm ý bù / bỏ bù / bảng ngày (giả lập `cv_gia.js`).

## Task 4 — web đợt 3: 5c Chốt bảng công tháng
- Bảng kiểm (chỉ nhắc): HRM có web không còn n · đã bù n ca / n người · ngày đã xem · phiếu còn thiếu (5b) · nghỉ / làm thay chưa duyệt.
- Nút "Chốt bảng công tháng" (Chủ, xác nhận) → `app_luong_khoa`; đã chốt → dòng báo + "Mở lại" (Chủ, lý do) → `app_luong_mo`.
- Bảng công + Duyệt theo buổi + Chốt tháng: bỏ nút Mở khoá / Khoá lại, đổi câu "quá ngày 5" / "Chủ mở khoá ở Bảng công" → "Chủ mở lại ở Chốt tháng › Đối soát lương HRM".
- Bài thử: `flow_bch296` ý 5c (chu / qlt / ql), bộ vùng khoá 2 + vùng khoá tiền.

## Review Focus
- Bù vào ca có người tiền mặt đã nhận / ca đã Hoàn thành đối soát: tiền ca không đổi (so `app_stc_month` trước – sau).
- Bù trùng giờ với ca khác của chính người đó: máy chủ từ chối (kiểm giờ của `app_ca_recon_direct`).
- Tháng đang khoá: Bù báo rõ "Chủ mở lại trước", không ghi nửa chừng (một giao dịch).
- Sau khi bỏ tự khoá: tháng 10 vẫn khoá, tháng 11 vẫn mở, không trang nào còn câu "quá ngày 5".
- Bỏ bù khi người đó đã bị sửa tay sau khi bù (đổi giờ / thêm x2): vẫn gỡ đúng người, báo rõ.
