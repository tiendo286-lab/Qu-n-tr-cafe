# Luật chốt tiền từ chốt ca tới chốt tháng — thiết kế

Anh Tiến nói 6 luật ngày 03/12/2026 và "đồng ý hết, thiết kế cho t" (kể cả ba câu em đề xuất cách A).
Mẫu giao diện anh đã xem: artifact "Mẫu luật chốt tiền — từ chốt ca tới chốt tháng" (đường dẫn anh có).
Đụng VÙNG KHOÁ 1 (tiền đối soát) và, qua trừ lương, VÙNG KHOÁ 2 — mỗi đợt chạy thử tự hoàn tác trên máy chủ thật, báo số trước – sau, anh duyệt rồi mới lên.

## 1. Vì sao làm

Sáng 03/12 soát thu khác tháng 11 ra nhiều khoản lệch khó hiểu (ca dư "mở ca sai số", ca thiếu chờ xử lý, phiếu nộp tiền nghi trùng). Anh muốn đường đi của tiền có mốc rõ: ai được sửa gì, tới lúc nào, và ai chịu trách nhiệm số tiền trước khi anh chốt tháng.

## 2. Sáu luật (lời anh, em ghi lại)

1. **Chốt ca:** nhân viên thêm / sửa / xoá khoản thu chi, thu nợ, trả nợ tới lúc gửi phiếu. *(web đang đúng — không đổi)*
2. **Đối soát ca:** quản lý có quyền như vậy ở trang đối soát, tới khi bấm Hoàn thành; sửa lại thì Mở lại. *(web đang đúng — không đổi)*
3. **Sổ thu chi:** ca **Hoàn thành đối soát thì tiền mới vào sổ**. Ca đã gửi phiếu, chưa Hoàn thành: hiện mờ "chờ đối soát", chưa cộng vào tồn quỹ. Khoản trong ca sai → mở lại ca để sửa. Khoản ngoài ca → sửa ở tab Thu chi. *(ý đầu là MỚI)*
4. **Chốt tiền (MỚI):** nút của quản lý ở tab Chốt tháng. Chỉ bấm được khi mọi khoản đã đối soát và xếp hạng mục. Bấm thì hiện lại toàn bộ thu chi của quán theo hạng mục để soát, rồi xác nhận. Chủ chốt tháng sau bước này. Quản lý tự mở lại được trước khi Chủ chốt.
5. **Sửa ở Chốt tháng (MỚI):** Chủ sửa thẳng được toàn bộ (cả số tiền khoản trong ca, không cần mở lại ca); quản lý cũng vậy trước khi Chốt tiền.
6. **Kế toán đổi tệp Fabi / số dư ngân hàng đổi (MỚI một phần):** chưa Chốt tiền → tự mở lại ca (đang có); đã Chốt tiền → tự mở lại ca **và bỏ dấu Chốt tiền**; Chủ đã chốt tháng → **chặn hẳn**. Mọi trường hợp nhận thay đổi: **có thông báo ngay tại ca đó**.

Ba câu anh đồng ý theo đề xuất:
- **Q1.** Sửa thẳng làm đổi dư / thiếu của ca: giữ nguyên phần đã xử lý (trừ lương, quán chịu, thu khác, ghép); phần chênh mới web tự ghi — dư thêm → thu khác, thiếu thêm → quán chịu.
- **Q2.** Ca đã Hoàn thành bị Mở lại → quay về "chờ đối soát", tiền rời tồn quỹ tới khi Hoàn thành lại.
- **Q3.** Quản lý đã Chốt tiền, Chủ sửa một khoản → dấu Chốt tiền GIỮ; web ghi "Chủ sửa sau khi quản lý chốt tiền" và báo quản lý.

## 3. Mục tiêu / không làm / tuyệt đối tránh

- Mục tiêu: tồn quỹ chỉ gồm tiền đã có người chịu trách nhiệm; trước khi Chủ chốt có một bước quản lý ký số; sửa ở Chốt tháng không phải chạy qua lại giữa các trang; kế toán đổi số thì quản lý biết ngay ở đúng ca.
- Không làm: đổi luật 1, 2; đổi cách tính dư / thiếu của ca; đổi cách tính doanh thu, lãi tạm tính (vẫn theo phiếu đã gửi — em tự quyết, vì lúc Chốt tiền mọi ca đã Hoàn thành nên hai số trùng nhau); đổi luật trừ lương.
- Tuyệt đối tránh: khoản trừ lương đã ghi bị tự đổi; số tiền đổi mà không có dấu vết ai / lúc nào / số cũ – mới; dòng "mồ côi" kiểu thu khác 12.000 ở LHP; tháng 11 đang chờ chốt bị kẹt lâu — đợt 1 + 2 làm trước, lên sớm nhất có thể.

## 4. Web đang chạy thế nào (đã dò 03/12)

- Tồn quỹ = `fund_openings` + `app__fund_rows` → `app__fund_rows_goc` (tệp 242 / 267). Tiền của ca lấy từ `app__fund_ca`: mọi phiếu `status = 'hoan_thanh'` (đã GỬI), không cần `stc_ca_done`.
- Dấu Hoàn thành đối soát = dòng trong `stc_ca_done` (ghi ở `app_stc_ds_done`, gỡ ở `app_stc_ds_undone` / `app__stc_undone_sys`).
- Chặn sửa ca đã Hoàn thành: `app__stc_ds_need(p_report, p_open)`. Chặn sửa làm đổi lệch đã xử lý: trigger `a0_gap238` / `z_gap238` (tệp 238), hàm `app__gap238_tien`, `_xl`, `_kiem`, `_du`.
- Khoá tháng đã chốt: `app__fin_locked` + trigger `z_fin_khoa` (tệp 268). `fabi_shifts` CHƯA có `z_fin_khoa`.
- Kế toán đổi số → tự mở lại: trigger `ca_auto_fabi`, `ca_auto_bank`, `trg_kt_bank_next_sync` (tệp 217), `app__kt_late_mo_lai`.
- Chốt tháng: `app_fin_month`, `app_fin_close` (tệp 267–269), trang `docs/js/pages/chot_thang.js` + `chot_thang_tinh.js`.
- Lúc dò: tháng 11 còn 5 ca đã gửi chưa Hoàn thành + 1 ca chưa gửi; tháng 12 có 18 ca chờ.

## 5. Các cách đã cân nhắc

- **A (chọn) — một dấu, một cửa.** "Vào sổ" = có `stc_ca_done`, lọc ngay trong `app__fund_ca`, mọi nơi dùng tồn quỹ tự theo. "Chốt tiền" = một bảng nhỏ + mở rộng đúng trigger khoá tháng đang có. Sửa thẳng = bọc các hàm sửa đang có bằng một cờ phiên. Ít chỗ đổi, mỗi luật một điểm chặn.
- **B — sổ riêng.** Chép tiền ca vào bảng sổ lúc Hoàn thành. Số "đóng băng" rõ ràng nhưng phải đồng bộ hai nơi, đúng loại lỗi dòng mồ côi đang muốn tránh. Bỏ.
- **C — chỉ đổi giao diện** (web ẩn ca chờ, máy chủ giữ nguyên). Nhanh nhưng tồn quỹ ở Chốt tháng, cảnh báo quỹ, rút tiền vẫn tính ca chưa đối soát → hai nơi hai số. Bỏ.

## 6. Thiết kế

Làm 4 đợt, mỗi đợt một nhánh, một lần anh duyệt. Số tệp SQL lấy lúc làm (`select max(file) from app_migrations`).

### Đợt 1 — Luật 3 + Q2: Hoàn thành thì tiền mới vào sổ

- `app__fund_ca`: thêm điều kiện ca có dòng `stc_ca_done`. Không đổi công thức.
- `app_stc_month`: dòng của ca chưa có `stc_ca_done` mang `cho: true`; tồn đầu, tổng, tồn cuối không tính dòng `cho`. Trả thêm `cho_sum: {n, tm, ck}` cho dòng nhắc "Còn N ca chờ đối soát, chưa tính vào tồn quỹ".
- Web: `so_thu_chi.js` vẽ dòng `cho` mờ + nhãn "Chờ đối soát — chưa tính" + nút "Đối soát ca này"; `chot_thang_tinh.js` (`phepTinh`) bỏ qua dòng `cho`; khoản trong ca ở tab Thu chi: nút "Mở lại ca để sửa" dẫn sang `#/ca/doi-soat?id=`.
- Soát mọi nơi gọi tồn quỹ (`app__fin_rut`, `app__fund_alert`, `app__fund_sum`, `app_fund_balance`, `app_fund_count_save`, lưu phiếu rút): tồn thấp hơn tiền thật khi còn ca chờ **không được** thành lỗi chặn rút giữa tháng — chỉ cảnh báo kèm số ca chờ.
- Hệ quả phải báo anh lúc chạy thử: tồn quỹ từng quán giảm đúng bằng tiền các ca đang chờ (tháng 11: 5 ca; tháng 12: các ca chưa đối soát). Số "theo sổ" rút cuối tháng 11 đổi nếu 5 ca đó chưa Hoàn thành.

### Đợt 1b — Chuyển tiền đi khỏi tài khoản quán = phiếu "Chuyển tiền về quỹ" làm trong ca, rút luôn tồn quỹ tài khoản của tháng quản lý chọn (anh Tiến 03/12)

- Chạy thử đợt 1 lộ ra: Hồ Sen chuyển ~132 triệu tài khoản tháng 11 về Chủ ngày 02/12, kế toán nhập số dư ngân hàng ca Sáng 02/12 mà không có dòng "chuyển đi" → `app__kt_bank_sum` ra `received = −131.346.000`, tiền chuyển về Chủ bị tính như tiền của ca. Theo luật 3 ca chờ thì số âm đó chưa vào sổ → tồn tài khoản phồng giả.
- **Luật (anh Tiến đề xuất 03/12, thay cách "kế toán ghi chuyển đi" em nêu trước đó):** quản lý đối soát thấy ca có **khoản âm ở chuyển khoản** (ngân hàng nhận về số âm vì tiền đã chuyển đi) thì **vào chính ca đó làm phiếu "Chuyển tiền về quỹ"**. Kế toán chỉ nhập số dư ngân hàng như đang làm, không phải ghi gì thêm.
- Phiếu làm ở trang đối soát ca, bước ② Tiền: khi `app__kt_bank_sum(...).received < 0` hiện khung "Ngân hàng ca này nhận về −X — tiền đã chuyển về quỹ?" + nút **Làm phiếu chuyển tiền về quỹ**. Hộp phiếu: số tiền (mặc định = phần âm, sửa được), **tiền của tháng nào — quản lý chọn** (anh Tiến: "cho quản lý chọn tháng"), ghi chú.
- Lưu phiếu = một giao dịch: (1) ghi `fund_withdrawals` tài khoản, gắn `report_id` của ca; chọn tháng đã hết → `kind = 'cuoi_thang'`, `wdate` = ngày cuối tháng đó (trừ luôn tồn quỹ tài khoản của tháng đó); chọn tháng đang chạy → rút giữa tháng theo ngày của ca; (2) ghi phần chuyển đi của ca (`bank_account_balances.transfers_out`) đúng bằng số tiền phiếu để ca trở lại số nhận bình thường. Sửa / xoá phiếu thì cả hai đổi theo — một nguồn.
- Phiếu này là dòng quỹ, KHÔNG thuộc tiền của ca: trừ tồn quỹ ngay khi lưu, không chờ ca Hoàn thành. Trạng thái chờ Chủ nhận như phiếu rút thường; khung Rút tiền cuối tháng của tháng được chọn tự có số "Thực tế chuyển về".
- Ca còn nhận về số âm mà chưa có phiếu thì **không Hoàn thành được** (báo rõ lý do). *(em tự quyết)*
- **Một tháng có thể có NHIỀU phiếu rút tiền về quỹ (anh Tiến 03/12).** Bỏ luật "mỗi quán / tháng / loại tiền một phiếu rút cuối tháng" của tệp 267 (chỉ số duy nhất + chỗ `app_fund_withdraw_save` ghi đè phiếu cũ). Mỗi phiếu là một dòng riêng, Chủ bấm **Đã nhận tiền từng phiếu**; không cộng dồn vào phiếu khác. Áp dụng cho cả tiền mặt lẫn tài khoản.
  - Phiếu "của tháng M" = phiếu ghi trong tháng M + phiếu ghi sau ngày cuối tháng mà quản lý chọn "tiền của tháng M" (cột mới `for_month`; phiếu loại này tính vào quỹ ở ngày cuối tháng M).
  - Thực tế rút của tháng M = tổng mọi phiếu của tháng M. `app__fund_lech`, khối `rut` của `app_fin_month` (trả `slips[]` thay cho một `slip`), `phepTinh` ở web đổi theo.
  - Lệch quỹ cuối tháng (theo sổ − tổng thực tế rút) chỉ **chốt thành dòng lệch khi quản lý Chốt tiền** — lúc đó quản lý xác nhận "đã rút hết tiền tháng này" cho tiền mặt và tài khoản (kể cả rút 0). Trước lúc đó số chưa rút vẫn nằm trong tồn quỹ và mang sang tháng sau như tiền còn trong két / tài khoản. *(mốc này em tự quyết: nhiều phiếu thì web không tự biết phiếu nào là phiếu cuối)*
  - Tháng 11 đang có 4 phiếu tiền mặt cuối tháng + dòng lệch đã sinh từ sáng 03/12 (tệp 267): chuyển sang cách mới phải giữ nguyên tồn quỹ đã về 0 của tháng 11 cho tới khi anh quyết khác — chạy thử so trước – sau từng quán.
- Bài thử: ca nhận −131.346.000 → làm phiếu 132.329.000 cho tháng 11 → tồn tài khoản 30/11 về 0, ca nhận 983.000, tồn hôm nay đúng dù ca chưa Hoàn thành; xoá phiếu → mọi số về như cũ; chưa làm phiếu thì Hoàn thành bị chặn.

### Đợt 2 — Luật 4: Chốt tiền

- Bảng `fin_money_closes(branch_id, month, by_account, at, note)` khoá chính (branch_id, month); nhật ký `fin_money_close_log(id, branch_id, month, action 'chot' | 'mo' | 'tu_mo' | 'chu_sua', by_account, at, detail jsonb)`.
- `app_fin_tien_xem(p_branch, p_month) → jsonb`: `dk` (từng điều kiện đạt / chưa, kèm số còn thiếu và danh sách ca / khoản), `thu[]`, `chi[]` theo hạng mục (tên, số khoản, tổng), `rut` (theo sổ / thực / lệch hai loại tiền), `chot` (ai, lúc nào) — dùng cho cả khung điều kiện lẫn màn soát.
- Điều kiện Chốt tiền: (1) mọi phiếu ca của tháng đã gửi và có `stc_ca_done`; (2) không còn khoản chưa xếp hạng mục (khoản trong ca `set = false`, `fin_entries` thiếu `category_id`); (3) không còn lệch ca chưa xử lý (`remain > 0`, đề nghị quán chịu / ghép đang chờ duyệt); (4) đã nhập số rút cuối tháng cả tiền mặt lẫn tài khoản.
- `app_fin_tien_chot(p_branch, p_month, p_note)`: người được `app__stc_can(p_branch)`; kiểm lại 4 điều kiện trong cùng giao dịch; ghi bảng + nhật ký; báo Chủ.
- `app_fin_tien_mo(p_branch, p_month, p_reason)`: quản lý của quán, Quản lý tổng, Chủ; lý do bắt buộc; không chạy được khi tháng đã chốt.
- **Khoá:** thêm `app__tien_locked(branch, date)`. Trigger `z_fin_khoa` và `app__stc_ds_need` coi tháng đã Chốt tiền như đã khoá với mọi người **trừ** (a) Chủ, (b) đường hệ thống của luật 6 (cờ phiên `app.tien_he_thong`). Chủ ghi vào tháng đã Chốt tiền → dấu giữ, nhật ký `chu_sua` (khoản, số cũ → mới), báo quản lý đã chốt (Q3).
- `app_fin_close`: thêm điều kiện "quản lý đã Chốt tiền". `app_fin_reopen` (Chủ mở lại chốt tháng): dấu Chốt tiền giữ nguyên.
- **Áp dụng từ tháng 11/2026 (anh Tiến chốt 03/12: "làm luôn từ tháng 11").** Tháng 11 của quán nào chưa chốt lúc đợt 2 lên thì phải qua Chốt tiền mới chốt tháng được. Mốc khoá lương tháng 11 (sau 5/12) không đổi: muốn "Quản lý chịu" trừ lương tháng 11 thì đợt 1 + 2 phải lên và quản lý Chốt tiền trước mốc đó, hoặc Chủ mở khoá lương.
- Web (`chot_thang.js`): đầu trang khung "Việc phải xong trước khi Chốt tiền" (4 dòng đạt / chưa, bấm dòng chưa đạt nhảy tới chỗ sửa) + nút **Chốt tiền tháng N**; màn soát `#/quan-ly/chot-thang/tien?cn=&thang=` (Thu, Chi theo hạng mục có số khoản, mở ra xem từng khoản; Tiền đưa cuối tháng; ô tích "Tôi đã soát…"; Xác nhận). Sau chốt: dải xanh "… đã Chốt tiền lúc …", nút **Mở lại Chốt tiền**; nút Chốt tháng của Chủ mờ kèm lý do khi chưa Chốt tiền.

### Đợt 3 — Luật 5 + Q1: sửa thẳng ở Chốt tháng

- Phạm vi: khoản thu chi trong ca (`shift_report_moves` bản đối soát), thu nợ / trả nợ / cho nợ trong ca (`shift_debts`), khoản ngoài ca, hạng mục. Sửa số tiền, nội dung, hạng mục; thêm; xoá. Lý do bắt buộc.
- Ai: Chủ tới khi chốt tháng; người `app__stc_can` tới khi Chốt tiền. Chỉ từ trang Chốt tháng (tab Thu chi vẫn theo luật 3).
- Máy chủ: các hàm `app_fin_ca_*` bọc hàm sửa đang có (`app_stc_move_save`, thu / bỏ thu nợ, cho nợ…), đặt cờ phiên `app.sua_thang = 1`:
  - `app__stc_ds_need`: có cờ thì không đòi "Mở lại trước"; ca GIỮ `stc_ca_done`.
  - `app__gap238_kiem`: có cờ thì không từ chối; với mỗi (ca, loại tiền) đổi số lệch, tính `chenh = lệch mới − lệch cũ` và ghi MỘT dòng `gap_decisions` đánh dấu `sua_thang = true` (cột mới): `chenh > 0` → `thu_khac`, `chenh < 0` → `quan_chiu`, kèm `fin_entries` như dòng thường (`no_fund`), lý do = lý do sửa. Sửa nhiều lần cùng ca / loại tiền → cộng dồn vào đúng dòng đó; về 0 thì xoá dòng.
  - Luôn đúng sau mỗi lần sửa: tổng đã xử lý phía dư − tổng đã xử lý phía thiếu = số lệch của ca. `app__gap238_du` tính theo số ròng này để không báo nhầm "xử lý thừa".
  - Không đụng `shift_shortfalls` (trừ lương), `gap_matches`, dòng `gap_decisions` người ghi tay.
  - Ca chưa xử lý lệch (dư / thiếu còn treo) thì không ghi dòng bù — số treo đổi theo, quản lý xử lý như thường.
- `p_xem = true` ở mỗi hàm: chạy tới hết rồi hoàn tác, trả `{lech_cu, lech_moi, bu: {kind, amount}}` → hộp sửa hiện "Sửa xong, số của ca này đổi…" TRƯỚC khi lưu.
- Web: trong khung ③ của Chốt tháng, mỗi khoản có nút Sửa mở hộp (nội dung, số tiền, hạng mục, lý do, khung vàng xem trước). Khoản trong ca ghi rõ ca nào.
- Nhật ký: `shift_recon_log` action `sua_thang_chot_thang` (số cũ → mới, lý do, ai).

### Đợt 4 — Luật 6: kế toán đổi Fabi / ngân hàng

- Bảng `ca_doi_so(id, report_id, nguon 'fabi' | 'ngan_hang' | 'tien_ve_muon', by_account, at, cu jsonb, moi jsonb, da_mo_lai boolean, bo_chot_tien boolean, xong_at)`.
- Trong đường tự mở lại đang có (`app__stc_undone_sys` và các trigger gọi nó): khi ca đang có `stc_ca_done` và số tiền của ca (`app__gap238_tien` + tiền vào quỹ của ca) thật sự đổi → ghi `ca_doi_so` (số cũ / mới từng mục đổi), gỡ `stc_ca_done` như hiện nay; nếu quán đã Chốt tiền tháng đó → xoá dòng `fin_money_closes`, nhật ký `tu_mo`, đánh dấu `bo_chot_tien`. Chạy dưới cờ `app.tien_he_thong` để qua khoá Chốt tiền.
- Số đổi nhưng ca chưa Hoàn thành: vẫn ghi `ca_doi_so` (thông báo tại ca), không có gì để mở lại.
- Tháng đã chốt: thêm `z_fin_khoa` cho `fabi_shifts` (và soát `bank_late_receipts`) → kế toán nhận lỗi "Tháng … của quán … đã CHỐT — Chủ mở lại chốt tháng trước". Nạp tệp Fabi nhiều ca: ca thuộc tháng đã chốt bị bỏ qua và liệt kê ra, các ca khác vẫn nạp.
- `xong_at` ghi khi ca Hoàn thành lại (`app_stc_ds_done`).
- Web: khung vàng đầu trang đối soát ca (`doi_soat_moi.js`) khi còn `ca_doi_so` chưa xong: ai, lúc nào, từng số cũ → mới, "Ca đã tự mở lại", "Dấu Chốt tiền tháng … đã bỏ" + ba việc cần làm; thẻ ca ở danh sách Chốt ca có nhãn "Kế toán đổi số"; quản lý của quán nhận thông báo chuông; sau khi xong chuyển vào lịch sử ca.

## 7. Trường hợp dễ vấp (bài thử phải có)

1. Ca Hoàn thành → Mở lại → Hoàn thành lại: tồn quỹ đi xuống rồi về đúng số cũ (không lệch 1 đồng).
2. Ca sau đã Hoàn thành, ca trước còn chờ: tồn quỹ không âm giả vì tiền đầu ca; rút giữa tháng vẫn lưu được, có cảnh báo.
3. Sửa thẳng một khoản chi ở ca đã trừ lương vì thiếu, làm ca hết thiếu: khoản trừ lương y nguyên, sinh một dòng thu khác đúng bằng phần chênh, `app__gap238_du` không báo.
4. Sửa thẳng hai lần ngược nhau trên cùng ca: dòng bù về 0 và biến mất, không để dòng mồ côi.
5. Quản lý đã Chốt tiền rồi tự sửa: bị chặn, báo "Mở lại Chốt tiền trước". Chủ sửa: được, dấu giữ, quản lý nhận báo.
6. Kế toán nạp lại Fabi sau Chốt tiền: ca mở lại, dấu Chốt tiền mất, có thông báo tại ca, Chủ không chốt tháng được tới khi quản lý chốt lại.
7. Kế toán nạp tệp Fabi có ca của tháng đã chốt lẫn tháng chưa chốt: tháng đã chốt bị bỏ qua có báo, phần còn lại vào.
8. Hai người bấm Chốt tiền / Mở lại cùng lúc; quản lý Chốt tiền đúng lúc một ca vừa bị tự mở lại → kiểm điều kiện trong cùng giao dịch, người sau nhận lỗi rõ.

## 8. Kiểm tra trước khi lên (mỗi đợt)

- Bộ vùng khoá tiền: `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1–3` (chu / qlt / ql, máy tính + 390px); `flow_rct`, `flow_ct242`, `flow_ct242b`; đợt 3 thêm bộ vùng khoá lương có đụng trừ âm tiền. Bài mới: `flow_lct1` (sổ mờ), `flow_lct2` (Chốt tiền), `flow_lct3` (sửa thẳng), `flow_lct4` (kế toán đổi số) + bài SQL cục bộ từng đợt.
- Chạy thử tự hoàn tác trên máy chủ thật, ngoài giờ giao ca: tồn quỹ tiền mặt / tài khoản từng quán trước – sau, số theo sổ rút cuối tháng, lãi tạm tính (phải y nguyên), bảng công và trừ lương tháng đang mở (phải y nguyên). Báo anh, anh duyệt mới chạy thật.

## 9. Em đã tự quyết (anh sửa nếu khác ý)

- Doanh thu / lãi tạm tính không đổi cách tính.
- Điều kiện Chốt tiền gồm thêm "không còn lệch ca chưa xử lý" và "đã nhập số rút cuối tháng".
- Chủ mở lại chốt tháng thì dấu Chốt tiền của quản lý giữ nguyên.
- Thông báo tại ca nằm tới khi ca Hoàn thành lại; có thêm thông báo chuông.
- Thứ tự làm: đợt 1 → 2 → 3 → 4.

## 10. Để người làm tự quyết

Tên cột / hàm cụ thể ngoài các tên đã ghi; cách gom dòng ở màn soát; chữ trên nút theo cách web đang dùng; cách đánh dấu dòng mờ trên điện thoại.
