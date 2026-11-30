# Ghép phiếu chi trả lương tiền mặt ở tab Duyệt theo buổi (30/11/2026)

Trạng thái: ANH TIẾN DUYỆT 30/11/2026 ("làm cả 3"), xem số chạy thử rồi "duyệt" → ĐÃ LÊN WEB 2026.11.30.24, tệp 233. Anh chốt ý và xem ảnh mẫu 8–12 cùng ngày ("chốt ý 7"). Làm SAU bản "đổi cơ sở giữ nguyên trạng thái", lên web riêng. Tài liệu không ghi tên nhân viên thật.

## Vì sao
Người ngoài và nhân viên cũ làm ca nào được trả tiền mặt ngay bằng phiếu chi trong thu chi của ca. Hiện không nối được phiếu với người và ca: nút "Gán cho nhân viên" (bước 90) không còn chỗ bấm thuận tiện, một phiếu chỉ gán một người, cả tháng 11 không phiếu nào được gán. Hệ quả: Bảng công xếp ba nhân viên cũ vào nhóm HRM (khoảng 145 giờ, 4,75 giờ x2), tiền mặt đã trả = 0 → nguy cơ trả hai lần.

## Anh đã chốt
1. **Chia số tiền**: một phiếu chia cho nhiều ca / nhiều người, tổng chia không quá số tiền phiếu.
2. **Theo từng ca**: người ngoài luôn là ca tiền mặt; nhân viên cũ làm ngoài lịch là ca tiền mặt, làm trong lịch tính HRM; ngoại lệ bấm "Ca này tính lương HRM".
3. **Bảng công tách hai phần**: ca tiền mặt không bao giờ nằm trong "Trả qua HRM", kể cả x2 (tiền mặt là trọn gói). Tổng giờ, giờ trừ, phạt giữ nguyên. Chưa ghép thì cảnh báo, không chuyển sang HRM, không chặn duyệt ca.
4. **Không có trả ngoài phiếu chi**: thiếu phiếu là sót thật; không làm nút "Đã trả ngoài ca".

## Em tự chọn (anh thấy sai thì bảo)
- "Nhân viên cũ" = đã Ngừng làm TRƯỚC ngày của ca (ngày lấy từ nhật ký `ngung_lam`; không có nhật ký thì lấy ngày sửa hồ sơ). Người mới nghỉ trong tháng: các ca trước ngày nghỉ vẫn tính HRM. Hồ sơ đánh dấu "trả lương tiền mặt" thì luôn là ca tiền mặt. Tháng 11 (chạy thử trên máy chủ thật 30/11): 32 lượt (28 có gợi ý, 4 không thấy phiếu) thay cho 39; số cũ 29 / 3 sai vì một phiếu bị đếm cho hai ca.
- Phiếu chi chọn được: khoản chi (tiền mặt hoặc chuyển khoản) của ca **và khoản chi NGOÀI CA ở Sổ thu chi** (dò số thật 30/11: hai lượt tưởng thiếu phiếu thật ra ghi ngoài ca), bất kỳ quán nào, từ ngày của ca tới 7 ngày sau. Gợi ý theo tên trong nội dung, cùng ca trước; luôn phải bấm Ghép, web không tự ghép.
- Phiếu nhiều ca / nhiều người: nội dung ghi rõ từng khoản và các số cộng lại đúng bằng số tiền phiếu thì điền sẵn số ghi (đúng Ảnh 9); không thì chia sẵn theo giờ làm, tròn nghìn, phần lẻ cho dòng đầu. Sửa được. Phần không chia hết hiện "Còn … không phải lương".
- Ca đã có ô "Đã trả lương tiền mặt" (kiểu cũ) coi như đã trả đúng số đó; khoản chi web tự sinh không vào danh sách phiếu.
- Phiếu bị sửa / xoá sau khi ghép: hiện "Phiếu đã đổi, ghép lại", số đã ghép không được tính nữa.
- Ô lương tiền mặt kiểu cũ luôn thắng dấu "tính lương HRM" (đã đưa tiền thì không trả lại qua HRM). Số tiền ở Bảng công chỉ Chủ / Quản lý tổng thấy. Cột "Lương tiền mặt đã trả" ghi số đã ghép phiếu.
- Người ngoài không có nút "Ca này tính lương HRM". Tháng đã khoá chỉ xem, trừ Chủ (`app__cv_open`). Chỉ Chủ / Quản lý tổng.

## Không làm
- Không thêm, sửa, xoá khoản thu chi; không đổi két, đối soát, quyền. Không sửa hàm vùng khoá tiền. Không đổi phiếu chốt ca của nhân viên.
- Không đổi x2, trừ, phạt đã duyệt; không đổi "Công của tôi". Không tự ghép phiếu cũ.

## Cách làm đã cân nhắc
- **A (anh đồng ý): bảng ghép riêng.** Không đụng thu chi; nhiều ca, nhiều người, chia tiền được.
- B: dùng "Gán cho nhân viên" (`fin_move_cats.employee_id`): một phiếu một người, không biết ca, không chia tiền.
- C: dùng ô "Đã trả lương tiền mặt" của người trong ca: web tự sinh thêm khoản chi, két bị trừ hai lần.

## Máy chủ (một tệp mới)
- `employees.stopped_at` (ngày ngừng làm): trigger ghi khi trạng thái đổi sang Ngừng làm, xoá khi đi làm lại; điền lại từ nhật ký.
- Bảng `cv_tra_tien(id, report_id, employee_id, pay_report_id, mkey, pay_amount, pay_note, amount, by_account, at)`: một dòng = một người, một ca, một phiếu; `pay_amount` / `pay_note` chụp lúc ghép để nhận ra phiếu đã đổi. Bảng `cv_tra_tien_bo(kind, report_id, employee_id, pay_report_id, mkey, by_account, at)`: `hrm` = ca tính lương HRM; `khong_phai` = phiếu không phải trả ca. RLS bật, không cấp quyền.
- `app__tm_dien(report, emp)` → ca tiền mặt hay không (theo mục Anh đã chốt 2 + Em tự chọn).
- Đọc: `app_tm_ngay(p_date)` (nhãn cho bảng), `app_tm_thang(p_month)` (hai danh sách + số đếm), `app_tm_phieu(report, emp)` (phiếu chọn được, số còn lại của từng phiếu). Nguồn phiếu: `app__tc_moves_x`, khoá phiếu = (pay_report_id, mkey).
- Ghi: `app_tm_ghep(p_phieu, p_dong jsonb, p_xem)`: thay trọn các dòng của một phiếu trong một giao dịch; khoá phiếu ca; kiểm người có làm ca đó, là ca tiền mặt, tổng ≤ số tiền phiếu, số nguyên dương, phiếu còn nguyên, tháng mở. `app_tm_bo(...)` đặt / gỡ ngoại lệ. Ghi `app_log`.
- `app_bang_cong`: chỉ THÊM trường `tm_hours`, `tm_paid`, `tm_thieu_hours`, `tm_thieu_ca`, `tm_x2_hours`, `hrm_hours`, `hrm_x2_hours`; mọi trường cũ giữ nguyên (vùng khoá 2, đã báo anh ở ý 7).

## Giao diện
- Bảng: nhãn "💵 CHƯA GHÉP PHIẾU" / "💵 ĐÃ TRẢ …" / "💵 PHIẾU ĐÃ ĐỔI, GHÉP LẠI" ở dòng người; bấm mở khung Ghép phiếu chi (Ảnh 8, 9, 12), tệp riêng `docs/js/pages/duyet_buoi_tien.js`.
- Nút thứ tư **Trả tiền mặt N** ở tab (Ảnh 10): Người chưa có phiếu · Phiếu lương chưa có người (khoản chi có chữ "lương", chưa ghép hết, chưa đánh dấu Không phải trả ca).
- Bảng công + Excel (Ảnh 11): cột Tổng giờ · Trả tiền mặt · Chưa ghép phiếu · Trả qua HRM · x2 qua HRM; cảnh báo đầu trang khi còn ca chưa ghép.

## Kiểm tra
- SQL cục bộ, chạy tệp hai lần: từng loại người; trước / sau ngày ngừng làm; một phiếu nhiều ca, nhiều người, lẫn khoản khác; quá số tiền; phiếu bị sửa / xoá; ngoại lệ; tháng khoá; quyền; trường cũ của Bảng công không đổi một số nào.
- Trình duyệt: bài mới (chu / qlt; ql bị chặn), máy tính + 390px; bộ vùng khoá 2; `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca` (chứng minh tiền không đổi).
- Máy chủ thật, tự hoàn tác: số lượt, số gợi ý, Bảng công trước – sau từng người; HỎI anh rồi mới chạy thật.
