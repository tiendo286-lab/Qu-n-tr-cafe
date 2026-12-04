# Chốt tháng › Khách nợ / Nợ nội bộ: sửa được khoản mượn tiền mặt (thiết kế ngắn)

Anh Tiến duyệt 04/12/2026 ("cách 2", rồi "Duyệt, làm đi"). Vùng khoá 1 (tiền đối soát) — đã báo anh trước trong chat.

## Vì sao
Trang Chốt tháng: khoản mượn chuyển khoản có Sửa · Thành khoản chi · ×, khoản mượn tiền mặt của ca chỉ có Đã thu → anh hỏi "sao có khoản sửa được, có khoản không".
Gốc: web chỉ gắn nút khi tìm được dòng `dn:<id>` trong `app_stc_month.items`; máy chủ chỉ có dòng `dn:` cho nợ CK của ca và nợ ngoài ca `fund_out = 1`.
Nợ TM của ca được tính thẳng vào két (`app__ca_eff` sinh dòng `auto = 'muon'`, id `m:<ca>:<mkey>`, chữ "Khách mượn – <tên>") nên không có `dn:`.
Nợ ngoài ca `fund_out = 0` (chỉ ghi để nhớ) không có dòng nào trong Sổ thu chi.

## Cách làm (chỉ web, không tệp SQL)
1. **Nợ TM của ca còn nợ:** `nhomNo` ghép dòng `m:` "Khách mượn – <tên>" của ca với khoản nợ `kind = 'muon'` cùng ca, cùng số, cùng tên → tạo dòng ghi `loai = 'no_ca'` (id `tm:<debt>`, ref = id nợ). Nút Sửa · Thành khoản chi · × dùng đúng lệnh `app_fin_ca_sua` op `no_sua` / `no_chi` / `no_xoa` như nợ CK (máy chủ `app__stc_ca_debt_pick` đã nhận `muon`). Dòng `m:` đã ghép không còn hiện lặp ở "Dòng nợ / thu nợ khác". Không ghép được thì để như cũ (an toàn: không tự đoán khoản nợ).
2. **Nợ ngoài ca `fund_out = 0`, còn nợ:** thêm Sửa số · × gọi `app_cn_debt_fix` (lệnh của trang Công nợ). Khoản nào hiện nút do máy chủ nói: web gọi `app_cn_book` một lần, lấy `can_fix` (= `app__cn_fix_chan` trống) — vì T11 có 6 khoản kiểu này mà 5 khoản sinh từ cho vay cũ / khoản chi cũ (máy chủ không cho sửa) → các khoản đó hiện chữ "khoản sinh từ cho vay / khoản chi cũ — không sửa ở đây". (Em tự quyết, thay cho "hiện nút rồi để máy chủ báo lỗi".)
3. **Không sửa được thì ghi chữ nhỏ vì sao:** đã thu → "muốn sửa: Bỏ thu nợ trước"; nợ hoá đơn → "số theo ô Nợ bill của ca"; nợ của ca không ghép được → "sửa ở trang đối soát của ca".

Không đổi quyền, không đổi cách tính tiền; ai sửa được do máy chủ quyết như hiện nay.

## Kiểm tra
- `kiem_tra/` bài thử `nhomNo` (ghép TM, không ghép khi khác số / khác tên / khác ca).
- Chạy thử tự hoàn tác trên máy chủ thật: `app_fin_ca_sua` `no_sua` với một khoản TM của ca, so tiền két của ca trước – sau (`p_xem = true`).
- Bộ bài thử vùng khoá 1 + `flow_ct282` (chu / qlt / ql, máy tính + 390px).
