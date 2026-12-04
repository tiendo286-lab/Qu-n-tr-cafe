# Chốt tháng một trang — bản thiết kế (anh Tiến duyệt mẫu 03–04/12/2026)

Mẫu anh đã xem và chọn từng điểm: trang "Mẫu Chốt tháng — gộp danh sách việc" (trang riêng tư của anh, bản 34). Bản này ghi lại **những gì anh đã chọn**, đối chiếu với web đang chạy (bản 2026.12.03.13, máy chủ tới tệp 281) để biết cái gì có sẵn, cái gì phải làm mới.

Trạng thái: **đã làm thử trong nhánh `chot-thang-moi`, CHƯA đưa lên web, CHƯA chạy máy chủ thật** (anh dặn 04/12: "Viết thiết kế, chạy thử test toàn bộ, chưa đưa lên web").

## 1. Mục tiêu

Một trang Chốt tháng đọc từ trên xuống là làm được hết việc của tháng, không phải chạy sang Sổ thu chi / Công nợ:

1. Đầu trang: trạng thái chốt, hạn Chốt tiền, 4 ô số.
2. **Việc trước khi chốt** (danh sách việc — đã có từ tệp 277).
3. Tiền rút về (rút cuối tháng + phép tính "phải rút về").
4. **Khách nợ** (khung mới, gộp).
5. **Nợ nội bộ** (Kho tổng, Chủ, người quen — chỉ để biết).
6. **Luân chuyển tiền mặt ↔ tài khoản**.
7. **Bảng chi phí theo hạng mục** (riêng).
8. **Bảng thu theo ngày** (riêng) + Thu khác theo hạng mục.
9. **Khoản không tính vào thu chi** (xem được từng khoản).
10. Lãi tạm tính.
11. **Chốt** (nút Chốt tiền, Chốt tháng) — ở CUỐI trang.
12. Lịch sử chốt, số liệu chi tiết (doanh thu, tiền mặt, chuyển khoản, khoản âm) gập lại.

Quay về MỘT bước (anh: "Cho t về 1 bước như cũ"): không chia Bước 1 / Bước 2; mọi luật của bản chia 2 bước bỏ.

## 2. Luật anh đã chọn

| # | Luật | Web đang chạy | Phải làm |
|---|------|---------------|----------|
| L1 | Bảng Thu và bảng Chi riêng, mỗi bảng có nút thêm riêng | chung một khung ③ | giao diện |
| L2 | Bảng thu theo ngày: mỗi ngày Doanh thu + Thu khác + Tổng; bấm ngày xem từng ca và từng khoản thu khác | chưa có | giao diện |
| L3 | Khoản thu / chi ghi trong ca **chưa ai chọn mục** phải hiện ở việc "Xếp hạng mục" (chặn Chốt tiền), không nằm lẫn trong "Không tính". Khách mượn / cho nợ vẫn tự Không tính | máy chủ CÓ đếm (chặn) nhưng không liệt kê, trang xếp khoản thu đó vào "Không tính" nên không ai tìm ra | máy chủ (liệt kê) + giao diện |
| L4 | Thu chi: Chủ và Quản lý đều sửa / xoá / thêm; Chủ tới khi Chốt tháng, Quản lý tới khi Chốt tiền; lý do bắt buộc | đã có (tệp 279, 281) | không |
| L5 | Công nợ cùng luật L4 (cả khoản trong ca) | đã có (tệp 281) | không |
| L6 | Khoản chi / thu lấy tiền quỹ quán (tiền mặt lẫn tài khoản) ghi được NGOÀI CA; chọn ca là tuỳ, mặc định Ngoài ca | máy chủ đã cho; giao diện tách hai nút | giao diện (một hộp, ô Ca tuỳ chọn) |
| L7 | Nợ / thu nợ lấy tiền quỹ: chọn ca là tuỳ (như L6) | máy chủ đã cho | giao diện |
| L8 | Ghi ngoài ca từ quỹ: **hỏi lại nếu nghi trùng** — thu chi: cùng ngày + cùng số tiền với bất kỳ khoản nào của tháng (mọi mục, cả trong ca); nợ: cùng người + cùng ngày + cùng số | chỉ hỏi khi có phiếu GIỐNG HỆT trong 5 phút | máy chủ + giao diện |
| L9 | Hỏi trùng ở mọi chỗ ghi: Chốt tháng, Sổ thu chi, Công nợ | — | máy chủ (đặt ở lệnh lưu nên mọi trang đều được) · riêng phiếu chốt ca của nhân viên: xem mục 7 |
| L10 | Việc "Khoản nghi ghi trùng" dò thêm **nợ ngoài ca trùng nợ trong ca** (cùng người, ngày, số) | chỉ dò chi ↔ nợ ngoài ca | máy chủ |
| L11 | Gộp MỘT khung Khách nợ: mỗi khoản một dòng, nút Đã thu / Trừ lương; còn nợ thì chặn Chốt tiền | chặn đã có; xử lý phải sang trang Công nợ | giao diện |
| L12 | Đã thu nợ khách phải chọn ngày + loại tiền, ca là tuỳ | lệnh đã có | giao diện |
| L13 | Khách nợ không đòi được: thêm nút **Quán chịu**, chỉ Chủ bấm, ghi lý do, tính vào chi phí của tháng | chưa có | máy chủ + giao diện |
| L14 | Người quen được nợ lâu để ở Nợ nội bộ (nhóm "Nợ khác" / người nhà), không chặn chốt | đã đúng (web chỉ chặn nhóm Khách hàng) | giao diện (khung riêng) |
| L15 | **Thêm khoản vào ca đã Hoàn thành → ca TỰ MỞ LẠI**, quản lý vào Hoàn thành lại. Sửa / Xoá khoản đã có trong ca thì ca vẫn giữ Hoàn thành như cũ | thêm cũng giữ Hoàn thành, web tự ghi dòng bù (tệp 281) | **máy chủ — vùng khoá 1** |
| L16 | Khung Luân chuyển: xem từng lần, thêm, xoá | nằm chung khung ④ | giao diện |
| L17 | Đổi loại: khoản chi → Thành nợ; khoản nợ → Thành khoản chi | đã có | không |
| L18 | Xem được danh sách "Không tính"; chuyển một khoản vào chi phí / thu khác được | có, một khối | giao diện (tách nhóm) |
| L19 | Nút Chốt tiền / Chốt tháng xuống cuối trang; dòng hạn Chốt tiền (ngày 05 tháng sau) ở đầu trang | nút ở đầu trang; hạn đã có | giao diện |
| L20 | Xoá lần rút tiền phải ghi lý do; Quản lý không thêm / xoá lần rút sau Chốt tiền | lý do chưa bắt buộc; khoá sau Chốt tiền đã có | máy chủ + giao diện |
| L21 | **Chủ xoá được lần rút đã nhận** (lý do + nhật ký + báo người đưa tiền) | đang khoá cứng | **máy chủ — vùng khoá 1** |
| L22 | Rút về NHIỀU hơn sổ: Chủ ghi lý do rồi mới Chốt tháng được | **đã đúng như vậy** (hộp Chốt tháng bắt ghi lý do, phần thừa tự ghi Thu khác) | không |
| L23 | **Ghép lương tiền mặt chưa xong thì chặn Chốt tháng** (anh chọn 03/12) | chưa chặn | **máy chủ — vùng khoá 2** |

Ghi chú L22: lúc hỏi anh em nói "chưa có luật" là SAI — web đang chạy đã bắt Chủ ghi lý do cho cả thiếu lẫn thừa. Câu trả lời của anh trùng với web nên không phải đổi gì.

## 3. Thay đổi máy chủ — tệp `282_chot_thang_mot_trang.sql`

Viết để chạy lại nhiều lần được; không xoá dữ liệu; không đổi cách tính tồn quỹ / lãi.

### 3.1 Vùng khoá 1 (tiền đối soát) — báo anh trước khi chạy thật

- **L15 — `app_fin_ca_sua`**: bốn việc THÊM (thêm khoản thu chi, thêm cho nợ, thêm thu nợ, thêm luân chuyển) đi đường mới:
  1. kiểm quyền / Chốt tháng / Chốt tiền như cũ (Quản lý đã Chốt tiền thì bị chặn; Chủ thì được);
  2. tháng đã có dấu Chốt tiền (chỉ Chủ tới được đây) → dấu Chốt tiền tự bỏ, ghi nhật ký "tự mở lại", báo người đã chốt — giống luật 6 khi kế toán đổi số (tệp 280);
  3. bỏ dấu Hoàn thành đối soát của ca (như "ca tự mở lại" của tệp 280: phần xử lý chênh lệch đã làm giữ nguyên), ghi lịch sử ca;
  4. thêm khoản như một ca đang mở — KHÔNG ghi dòng bù.
  Xem trước (chưa lưu) trả thêm cờ `mo_lai` để hộp nói rõ "ca sẽ tự Mở lại". Các việc Sửa / Xoá / đổi loại giữ nguyên đường cũ (ca giữ Hoàn thành, dòng bù).
  Hệ quả anh đã biết: ca đang mở chưa vào sổ (luật 3, tệp 270) nên số "phải rút về" tạm thiếu ca đó, và việc "Đối soát ca" chặn Chốt tiền tới khi Hoàn thành lại.
- **L21 — `app_fund_withdraw_delete`**: phiếu đã nhận → chỉ Chủ xoá, bắt buộc lý do, tháng đã Chốt tháng thì chặn; ghi nhật ký và báo người tạo phiếu. **L20**: phiếu chưa nhận cũng bắt buộc lý do khi là phiếu rút cuối tháng xoá từ Chốt tháng.
- **L8 / L9 — hỏi trùng theo tháng**: hàm mới `app__trung_thang`, gọi trong các lệnh ghi ngoài ca: `app_fin_entry_save` (khoản lấy quỹ, chỉ khi thêm mới), `app_cn_debt_save` (nợ lấy quỹ ngoài ca, thêm mới), và bốn việc THÊM của `app_fin_ca_sua`. Thấy trùng → báo "Ngày … đã có khoản … — vẫn ghi?" bằng đúng cơ chế hỏi lại đang có (tệp 242: người dùng đồng ý thì gửi lại kèm dấu xác nhận). Không chặn cứng.

### 3.2 Vùng khoá 2 (lương) — báo anh trước khi chạy thật

- **L23 — `app_fin_close`**: còn lượt trả lương tiền mặt của quán trong tháng ở trạng thái "chưa ghép" / "phiếu đã đổi" thì báo lỗi, không cho Chốt tháng. Hàm đếm mới `app__fin_tm_con` chỉ ĐỌC kết quả của phần ghép (tệp 233), không đổi cách ghép, không đổi giờ công / lương. Người chưa tới hạn (ô lương cũ, tính HRM) không tính là thiếu.

### 3.3 Ngoài vùng khoá

- **L3 — `app__tien_dk`**: việc "Xếp hạng mục" trả thêm danh sách khoản TRONG CA chưa xếp (ca, nội dung, số tiền). Cách đếm không đổi.
- **L10 — `app__fin_rut`**: `dups` thêm cặp nợ ngoài ca ↔ nợ trong ca.
- **L13 — `app_cn_quan_chiu` / `app_cn_quan_chiu_huy`** (mới): chỉ Chủ; nợ nhóm Khách hàng phát sinh trong ca, còn mở; lý do và hạng mục chi bắt buộc; đóng khoản nợ (kiểu `quan_chiu`) và ghi MỘT khoản chi "không lấy tiền quỹ" cùng số vào tháng của ca gốc. Huỷ được tới khi Chốt tháng (xoá khoản chi, mở lại nợ).
- `app_fin_tien_xem` trả thêm `tm_con` (số lượt ghép lương còn thiếu) để trang hiện việc.

## 4. Thay đổi giao diện

- `docs/js/pages/chot_thang.js`: xếp lại thứ tự khung như mục 1; nút chốt xuống cuối; khung ③ tách thành Bảng chi / Bảng thu theo ngày; khung "Không tính" tách nhóm; việc mới (ghép lương, ca tự mở lại, danh sách khoản chưa xếp).
- `docs/js/chot_thang_no.js` (mới): khung Khách nợ, Nợ nội bộ, Luân chuyển (lấy từ khung ④ cũ, dùng lại đúng các lệnh và hộp của `chot_thang_sua.js`).
- `docs/js/chot_thang_tinh.js`: thêm phần tính thuần — `thuTheoNgay`, `nhomNo`, `khongTinh`, `trungNo` (có bài thử `kiem_tra/chot_thang_mot_trang.mjs`).
- `docs/js/chot_thang_sua.js`: hộp thêm khoản dùng chung một ô "Ca (không chọn = ngoài ca)"; hộp thêm vào ca nói rõ "ca sẽ tự Mở lại".
- Khung Khách nợ / Nợ nội bộ cần danh sách khoản nợ của tháng kèm trạng thái: `app_fin_tien_xem` trả thêm `no` (chỉ đọc, ngày tính như luật chặn nợ khách đang chạy). Máy chủ chưa có tệp 282 thì trang tự vẽ kiểu cũ (một danh sách), không mất dòng nào.
- Chốt tiền vẫn mở màn soát đang có (`#/quan-ly/chot-thang/tien`): màn đó đã có bước tích "đã rút hết" như mẫu.

## 5. Bài thử

- Thuần: `kiem_tra/chot_thang_tinh.mjs`, `chot_thang_sua_het.mjs`, bài mới `chot_thang_mot_trang.mjs`.
- Máy chủ thử trên máy (không đụng máy thật): `kiem_tra/chot_thang_282_cuc_bo.py` (71 ý, dùng chung bộ dựng ca của `lech_da_xu_ly_238_cuc_bo.py`; CSDL thử phải nạp các tệp theo ĐÚNG THỨ TỰ đã chạy trên máy thật, không theo số).
- Trình duyệt (Chủ / Quản lý tổng / Quản lý × máy tính + 390px): bài mới `flow_ct282`; bộ cũ của Chốt tháng `flow_ct`, `flow_ct242`, `flow_ct242b`, `flow_ct277`, `flow_ct281`, `flow_rct`; bộ vùng khoá tiền `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`, `flow_dsm1–3`; vùng khoá lương `flow_tm233`.
- Trước khi chạy máy chủ thật: chạy thử tự hoàn tác trên máy thật, so số "phải rút về", lãi, số việc chặn của TỪNG quán trước – sau rồi báo anh.

## 6. Em đã tự quyết — anh Tiến ĐỒNG Ý CẢ 7 (04/12 sáng, ô chọn)

1. **Màn soát Chốt tiền giữ trang riêng đang có**, không vẽ lại thành hộp trong trang — màn đó đã đủ bước tích xác nhận, đổi thì thêm rủi ro mà không thêm gì.
2. **L3 không đổi cách tính lãi**: khoản thu trong ca chưa chọn mục vẫn CHƯA cộng vào Thu khác cho tới khi có người chọn; chỉ đổi chỗ hiện (nhóm "Cần chọn mục") và liệt kê ở việc Xếp hạng mục.
3. **"Ca tự mở lại" = bỏ dấu Hoàn thành** đúng như khi kế toán đổi số (tệp 280); không gỡ phần xử lý chênh lệch đã làm.
4. Chủ thêm khoản vào ca sau khi Quản lý đã Chốt tiền → dấu Chốt tiền tự bỏ (như luật 6), Quản lý được báo.
5. Quán chịu nợ khách: Chủ phải **chọn hạng mục chi** ngay trong hộp (để khoản mới không rơi vào "Chưa phân nhóm" rồi lại chặn chốt).
6. Trừ lương ở khung Khách nợ dùng đúng hộp chọn người chịu đang có ở trang Công nợ.
7. Tiền rút về để thành khung riêng ngay dưới danh sách việc (mẫu vẽ nằm trong dòng việc) — để các bài thử và đường dẫn cũ còn dùng được.

## 7. Cần anh quyết — ĐÃ QUYẾT 04/12 sáng: KHÔNG hỏi nghi trùng ở phiếu chốt ca của nhân viên (cách a)

- **Hỏi trùng ở phiếu chốt ca của nhân viên (một phần của L9)**: em CHƯA làm. Nhân viên đang chốt ca mà bị hỏi "nghi trùng với khoản ngoài ca" thì dễ rối, và khoản ngoài ca thường ghi SAU ca. Hai lựa chọn: (a) không hỏi nhân viên; khoản ngoài ca ghi sau sẽ bị hỏi (đã làm) và việc "Khoản nghi ghi trùng" dò cả hai chiều — em khuyên cách này; (b) vẫn hỏi nhân viên lúc gửi phiếu.
- Tên dòng "Tài khoản khớp ngân hàng" (câu hỏi cũ, chưa trả lời) — giữ nguyên.

## 7b. Chạy thử tệp 282 trên máy chủ thật (04/12 ~08:00, tự hoàn tác)

- 5 quán, tháng 11: phải rút về (tiền mặt, tài khoản), lãi, chi, thu khác, chưa phân nhóm, danh sách việc còn chặn Chốt tiền — **trước = sau**.
- Khác: (1) việc "Khoản nghi ghi trùng" ở LHP 4 → 19 cặp: 15 cặp mới là nợ ngoài ca trùng nợ trong ca, 14 cặp là nợ Kho tổng (đúng 14 khoản ghi trùng tháng 11 anh đã biết) + 1 cặp 60.000 ngày 03/11; việc này không chặn. (2) Ghép lương tiền mặt tháng 11 còn chưa ghép: LHP 10 lượt (3 người), ĐK 4 lượt (2 người), HS 10 lượt (4 người), LL 10 lượt (4 người), LLB 0 → sau khi lên, Chủ chưa Chốt tháng 11 được tới khi ghép xong. Máy chủ đếm LƯỢT (mỗi ca làm), nên chữ trên trang đổi từ "người" thành "lượt".

## 8. Chưa làm, chờ anh

- Sửa số liệu tháng 11 (khoản ghi trùng, khoản thu trong ca chưa chọn mục, nợ khách còn mở): anh / quản lý tự làm trên web, em không sửa thay.
- Chạy tệp 282 trên máy chủ thật và đưa giao diện lên web: chờ anh xem số chạy thử rồi bảo.
