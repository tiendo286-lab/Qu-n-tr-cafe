# Phần 4 — Máy xoá lịch HRM khi HRM tự phạt mà web không phạt (thiết kế 17/12/2026)

Nối tiếp đối soát chấm công HRM hằng tuần (5l10): phần 3 (máy lập phiếu x2 / trừ, thêm lịch ca bỏ), bước 2 (bù giờ quên chấm công).
Vùng khoá 2 (phạt) — anh Tiến đã được báo trước và chốt bằng nút bấm 17/12 khuya, trên ví dụ thật (mã nhân viên chỉ nói trong chat, ở đây dùng NV-A, NV-B…).

## Vì sao

HRM tự phạt `PHAT_HRM_CA` = 200.000đ mỗi ca **có lịch mà không chấm công**. Web là gốc: ai bị trừ / phạt do Chủ / Quản lý tổng chọn sau ca.
Khi web không phạt mà lịch HRM vẫn còn người đó, HRM phạt oan. Ví dụ thật: NV-A xin nghỉ ca Tối 11/12 ở LHP, tự tìm người thay, quản lý duyệt —
web không trừ, không phạt; lịch HRM vẫn ghi NV-A → HRM tự phạt 200.000đ. NV-B ngày 10/12: web ghi làm ca Chiều ở ĐK và ca Tối ở HS,
HRM còn lịch ở LHP → phạt 200.000đ ở LHP.

## Anh đã chốt (17/12 khuya)

1. **Cách gỡ: XOÁ CA** — máy gỡ lịch ca đó của người nghỉ trên HRM rồi Tính lại lương; HRM tự bỏ 200.000đ
   (anh: "khi xoá ca nghỉ trên hrm sẽ tự mất phiếu 200"; đã thử thật 16/12: gỡ lịch + tính lại → bớt đúng 200.000đ). **Không** lập phiếu cộng bù.
2. **Áp cho:**
   - **Nghỉ đã duyệt mà web không trừ, không phạt:** Tự tìm người thay (`tu_tim`), Quản lý đồng ý cho nghỉ (`ma_chay`), Đổi ca cũ (`doi_ca`).
   - **Đổi quán:** web không có dòng nào của người đó ở quán bị phạt ngày đó, nhưng có ca (làm hoặc nghỉ) ở quán khác cùng ngày.
3. **Nhờ quản lý tìm người (`nho_ql`) đổi cho giống:** gỡ lịch ca đó (HRM mất 200.000đ) + phiếu trừ đúng số web trừ.
   Bỏ cách 15/12 "giữ phạt HRM + phiếu cộng phần chênh" (việc `bu`). Chưa tuần nào Chốt tuần, sổ máy trống → không phải dọn gì trên HRM.
4. **Web không có gì của người đó cả ngày** (vd NV-C 16/12: không ca làm, không dòng nghỉ, HRM có lịch): anh "chưa rõ" →
   máy **không làm**, bảng vẫn báo đỏ như cũ, việc nằm ở "máy bỏ qua — anh xem". Hỏi lại sau.
5. Như mọi việc máy: chờ anh tích ở dòng "└ Máy sửa HRM" (tự lập đang tắt); tuần phải Chốt tuần; tháng đã Chốt tháng thì không sửa.

## Cách đã cân nhắc

| Cách | Được | Mất | Kết quả |
|---|---|---|---|
| Phiếu cộng bù đúng số phạt, giữ phạt HRM | không đụng lịch HRM; máy đã biết lập phiếu | phiếu lương có cả dòng phạt lẫn dòng cộng; lịch HRM vẫn sai | anh chọn lúc đầu rồi đổi |
| **Xoá ca (gỡ lịch) + Tính lại lương** | HRM khớp web, phiếu lương sạch; một luật cho cả nhờ QL tìm | đổi quán phải tìm lịch trên HRM (tiện ích thêm lệnh) | **anh chốt** |
| Chỉ báo, kế toán tự sửa | không viết gì | việc tay mỗi tuần | bỏ |

## Máy không làm (giữ như cũ, báo đỏ / bỏ qua có lý do)

- Bỏ ca web phạt 200.000đ: HRM phạt đúng (phần 3 thêm lịch nếu HRM chưa có).
- Ca đi làm mà HRM không có giờ nào (bị phạt + không lương ca đó): quên chấm công, không phải phạt sai — xử lý riêng.
- Cùng người · ngày · quán có ca web đi làm mà HRM không chấm công: máy vẫn gỡ lịch các ca **nghỉ** ở đó (vô hại), còn phạt của ca đi làm thì vẫn báo đỏ (quên chấm công).
- Cùng quán khác ca: người làm một ca ở quán đó, HRM phạt thêm một lịch khác ở cùng quán, web không ghi nghỉ → như mục 4 (anh xem).
- Dòng nghỉ chưa duyệt; dòng anh đã Chốt theo HRM; người chấm thẳng trên HRM (`CHI_XEM`); việc kế toán; người trả ngoài; quỹ phạt lẻ không tròn 200.000đ.

## Cách máy làm

**Tính việc (`viecTuan`, mỗi tuần đã chốt).** Quỹ phạt ngày `L.phatQuen['mã|ngày|quán']` trước hết dành cho ca bỏ (`phat`, như phần 3: đủ thì "HRM đã tự phạt", thiếu thì thêm lịch).
Phần quỹ còn lại > 0 = HRM phạt mà web không phạt:
- **Gỡ lịch vô hại:** ô không có người đó thì HRM không đổi gì (máy ghi "HRM không có lịch"). Nên máy **không cần đoán 200.000đ của ca nào** —
  gỡ lịch MỌI ca web ghi nghỉ không phạt (`tu_tim` / `ma_chay` / `doi_ca`) và nhờ QL tìm (`nho_ql`) của người đó ở quán đó ngày đó, mỗi ca một việc **Gỡ lịch** (ca web).
- **Nhờ QL tìm:** việc **Phiếu trừ** đúng số web trừ luôn có (như khi HRM không phạt); khi còn quỹ thì thêm việc **Gỡ lịch** ca đó.
  Hai việc của cùng một ca **đi chung một ô tích** (không để HRM vừa phạt 200.000đ vừa trừ). Không còn việc `bu`.
- **Đổi quán:** quỹ ở quán không có dòng web nào của người đó, người đó có dòng ở quán khác cùng ngày → một việc **Gỡ mọi lịch của người đó ở quán đó ngày đó**
  (file HRM chỉ báo tổng phạt ngày theo quán, không biết ca). Quỹ phải tròn 200.000đ.
- Khoá việc ổn định (dòng nghỉ: theo id dòng nghỉ; đổi quán: người · ngày · quán) để sổ, Đồng ý, Hoàn lại, "số liệu đã đổi" chạy như các việc cũ.
- **Gỡ xong thì giữ:** file HRM mới không còn quỹ phạt → việc gỡ lịch đã làm KHÔNG bị coi là lệch, KHÔNG tự đề nghị thêm lại (giống bù giờ);
  chỉ khi anh bấm Hoàn lại máy mới thêm lại. Máy ghi "đã thấy trên HRM" khi phạt HRM của người · ngày · quán đó giảm so với số trước khi gỡ.

**Tiện ích HRM.** Gỡ lịch ca biết trước: lệnh `lich` sẵn có với `them: false` (mở ô ca · ngày · quán, bỏ tích đúng người, Cập nhật; không có người → "không có lịch", coi như xong, Hoàn lại không thêm).
Gỡ mọi lịch (đổi quán): lệnh mới đi qua từng hàng ca của quán ở cột ngày đó, ô nào có người đó thì bỏ tích; trả về các hàng đã gỡ (để Hoàn lại thêm lại đúng).
Có lượt `thu` (dừng trước Cập nhật). **Không bấm "Xóa công", không đụng giờ chấm công.** Thứ tự lượt máy giữ: lịch → xoá phiếu → lập phiếu → bù giờ → Tính lại lương.

**Hoàn lại** (anh bấm Hoàn tác ở việc đã làm): máy thêm lại đúng lịch đã gỡ; việc "HRM không có lịch để gỡ" thì Hoàn lại không thêm.

**Máy chủ (tệp SQL mới).** Sổ máy nhận loại việc gỡ lịch (nghỉ / đổi quán), kiểm khớp web trước khi vào sổ: dòng nghỉ đúng người · ngày · ca · quán, lý do `tu_tim` / `ma_chay` / `doi_ca` / `nho_ql`, không phạt;
đổi quán: người đó ngày đó không có ca web ở quán đó và có ca ở quán khác. Ghi lại hàng ca đã gỡ (cho Hoàn lại). Bỏ nhận việc `bu` mới.

**Giao diện (Đối soát lương HRM).** Dòng "└ Máy sửa HRM": "Gỡ lịch Tối 11/12 LHP — nghỉ tự tìm người thay, web không phạt"; "Gỡ lịch ở LHP 10/12 — hôm đó làm ca Chiều ĐK, ca Tối HS";
nhờ QL tìm: "Gỡ lịch …" + "Phiếu trừ 96.000đ …". Chữ đỏ "HRM tự phạt … mà web không phạt" đổi thành chữ xanh "máy gỡ lịch ca này ↓" khi có việc.

## Thử trước khi đưa lên

- Bài node: mỗi nhóm trên + mỗi trường hợp bỏ qua, thứ tự chia quỹ, nhờ QL tìm ra đủ hai việc, khoá ổn định, "khớp" sau khi gỡ.
- Tiện ích: bài `test.mjs` / `test_worker.mjs` (gỡ một lịch, gỡ mọi lịch, không có lịch, Hoàn lại). Bộ trình duyệt lương + vùng khoá lương (máy tính + 390px).
- Máy chủ: chạy thử tự hoàn tác. Gửi anh danh sách **từng người trước – sau** (HRM phạt bao nhiêu → sau gỡ còn bao nhiêu) trước khi đưa lên.
- Thử thật 1 ca trên HRM: xin anh lúc đó.

## Số hiện có (01/11 → 17/12, file HRM đang lưu)

Nghỉ đã duyệt: 9 người · ngày · quán (HRM phạt 2.000.000đ). Đổi quán: 4 (800.000đ). Nhờ QL tìm: 4 (đổi từ phiếu cộng chênh sang gỡ lịch + phiếu trừ).
Không làm: web không có gì cả ngày 14 · cùng quán khác ca 12 · ca đi làm mà HRM không có giờ (quên chấm công) 16 · anh đã chốt 3.
Danh sách từng người trước – sau tính lại bằng mã mới trước khi đưa lên.
