# Đổi cơ sở giữ nguyên trạng thái (30/11/2026)

Trạng thái: ANH TIẾN DUYỆT 30/11/2026 ("duyệt ý 1"). Chưa code: anh đang trao đổi nốt các ý còn lại, bảo làm mới viết kế hoạch. Thay cho bản `2026-11-30-bo-nguoi-doi-co-so-design.md` (nhánh `sua-gio-nguoc`, không dùng nữa). Tài liệu không ghi tên nhân viên thật.

## Vì sao
Ca thật Tối 06/11: A1 có lịch LHP, A2 có lịch ĐK, cả hai nghỉ. Ý anh: lịch A1 về ĐK, B1 làm hộ ở ĐK; lịch A2 về LHP, nhờ quản lý tìm (trừ cả ca), B2 làm hộ ở LHP và được x2. Nút Đổi cơ sở tự đổi người đang nghỉ thành ĐI LÀM nên A1, A2 mỗi người bị cộng 5,5 giờ, A2 không bị trừ, không thấy ai làm hộ ai. Chọn Nghỉ ở quán đến thì web chỉ bảo Bỏ khỏi ca, bỏ xong mất dòng nghỉ đã duyệt. Kiểu đổi lịch của tệp 231 không ghi được vì bắt có người đổi ngược lại và người đó phải đang đi làm.

## Anh đã chốt
1. Ghi từng người một, không bắt có người đổi ngược lại.
2. Đổi cơ sở (quán khác, cùng buổi) chỉ đổi chỗ, GIỮ NGUYÊN trạng thái: đang nghỉ thì vẫn nghỉ (giữ lý do, giờ trừ, phạt, không cộng giờ); đang đi làm thì vẫn đi làm (giữ giờ).
3. Người làm hộ ở quán cũ ("B") giữ x2, thành "làm thêm" ở quán cũ.
4. Trừ giờ và x2 nằm ở quán mà lịch được đổi tới; bảng hiện rõ ai nghỉ, ai nhận ca của ai.

5. (Ý 3, anh: "là 1") "Quản lý không xếp đủ lịch" và "làm hộ do quản lý yêu cầu" là MỘT: chỉ đổi chữ ở mọi chỗ hiện (bảng, khung Sửa, lịch sử, Công của tôi, nhãn máy chủ `app__cv_label`), mã `thieu_lich` và số đã duyệt giữ nguyên. Người ngoài lịch không gắn người nghỉ nào hiện "làm hộ do quản lý yêu cầu" thay cho "làm ngoài lịch". Riêng B ở mục 3 hiện "x2 · làm hộ · trước nhận ca từ A".

## Em tự chọn (anh thấy sai thì bảo)
- Lịch tuần của người nghỉ đổi theo (cả bản nhân viên xem); ca đã qua không báo nhân viên. Người vẫn đi làm: đường cũ, lịch tuần không đổi.
- Quán mới chưa duyệt: chờ bấm Duyệt. Quán mới đã duyệt: lưu xong duyệt lại luôn với đủ dòng.
- Lý do không đổi thì giữ ĐÚNG số giờ trừ đã duyệt; đổi lý do mới tính lại theo luật hiện hành.
- Ô "Đổi với ai" không cho chọn người đang nghỉ thật (đổi riêng từng người). Người đang nghỉ nhưng làm ở quán này (tệp 231) vẫn chọn được.
- Bỏ khỏi ca một người đã đổi cơ sở: web hỏi lại, KHÔNG tự trả dòng cũ.
- Chuyển ngược về quán cũ: người nghỉ giữ lý do, trừ, phạt; người làm hộ không tự nối lại, phải chọn.
- Chỉ Chủ / Quản lý tổng.

## Không làm
- Không đổi cách tính giờ, trừ, phạt, x2, quyền, tiền đối soát. Không sửa hàm vùng khoá.
- Không đổi người sang buổi khác / ngày khác (vẫn Tự tìm người thay). Không làm phần trước ca.
- Không tự sửa ca 06/11 hay buổi cũ nào: anh ghi bằng khung mới.
- Ca FULL TIME / không có dòng lịch đúng ca: báo rõ, không đoán (như tệp 231).

## Cách làm đã cân nhắc
- **Cách 1 (anh chọn): từng người.** Một hàm máy chủ mới, một giao dịch. Ca hai người thì lưu hai lần.
- Cách 2: ghi cả hai người trong một khung. Lưu một lần nhưng khung dài gấp đôi, khó bấm trên điện thoại, buổi một người vẫn cần cách 1.
- Cách 3: không đổi lịch, chọn người làm hộ ở quán khác. Giờ trừ nằm ở quán cũ, trái điểm 4; đụng nhiều luật tệp 228. Loại.

## Giao diện (`duyet_buoi_sua.js`, `duyet_buoi_bang.js`)
1. **Đổi cơ sở, người đang nghỉ** (Ảnh 5 trái): chọn quán → câu "Đang nghỉ, <lý do> ở <quán>. Chuyển sang <quán> giữ nguyên, không cộng giờ" → hai nút **Có đi làm** / **Vẫn nghỉ** (chọn sẵn Vẫn nghỉ) → lý do điền sẵn như cũ (chưa có thì để trống, được Lưu, không được Lưu và duyệt) → người làm thay đang làm ở quán mới, x2 → khung tóm tắt: ai nghỉ, trừ / phạt bao nhiêu ở quán nào, ai nhận ca, x2; B ở quán cũ thì có dòng "B thành làm thêm ở <quán cũ>, giữ x2".
2. **Đổi cơ sở, người đang đi làm** (Ảnh 5 phải): chọn sẵn **Vẫn đi làm**, giữ giờ; đường lưu cũ, không Lưu và duyệt. Bấm **Nghỉ, nhờ người làm thay** thì như mục 1, chưa có lý do.
3. **Người đã đổi sang quán này, bấm Nghỉ làm** (Ảnh 1): cùng khung lý do + người làm thay + x2, kèm câu "Lịch đang ở X. Chọn Nghỉ làm thì lịch đổi sang Y và nghỉ ở Y". Thay câu "không làm thì bấm Bỏ khỏi ca". Người ngoài lịch không phải đổi cơ sở: như cũ.
4. **Bỏ khỏi ca người đã đổi cơ sở** (Ảnh 3 phải): ba nút Thôi · Bỏ, rồi chọn lý do ở <quán cũ> (xong mở sẵn khung Sửa ở quán cũ) · Nghỉ làm, chọn người làm hộ.
5. **Bảng** (Ảnh 2, 6): nhãn "CHỦ / QLT SỬA LỊCH", dòng mờ "Lịch đã đổi về …" dùng lại của tệp 231. B hiện "x2 · làm thêm · trước nhận ca từ A" và hộp 💡 nhắc chọn lại.
6. Chọn sẵn x2 theo dòng đang lưu của người làm thay (như `x2Kia`), không mất x2 đã duyệt.

## Máy chủ (một tệp mới, số lấy lúc làm)
`app_cv_doi_co_so(p_report_from, p_emp, p_report_to, p_nghi jsonb, p_reason)` — một giao dịch:
- Kiểm như `app_cv_doi_lich`: quyền, lý do sửa, khoá hai phiếu theo thứ tự id, cùng ngày + ca, khác quán, đều đã chốt, tháng mở, không có lương tiền mặt, có dòng lịch đúng ca.
- Ở phiếu đi: người trong lịch (đang nghỉ, hoặc đang làm). Ở phiếu đến: chưa có tên, hoặc đang là người ngoài lịch có làm (đã đổi cơ sở từ trước). Trường hợp khác: dừng, báo rõ.
- Lịch tuần + bản nhân viên xem: đổi quán của người này.
- Phiếu đi: bỏ người này. Phiếu đến: người này thành trong lịch, không làm. Qua `app__cv_dl_staff`.
- Dòng nghỉ cũ ở phiếu đi: người làm thay còn làm ở ca, hoặc người ngoài quán, hoặc **đang được x2** → "làm thêm", giữ giờ và x2; còn lại bỏ dòng.
- Phiếu đến: ghi lý do + người làm thay + x2 (ca đã duyệt: `app_cv_approve` đủ dòng; chưa: `app_cv_save_one`); người làm thay đang có dòng "làm thêm" thì dòng đó được thay. Lý do không đổi thì đặt lại đúng giờ trừ cũ. Không có lý do thì không ghi dòng (ca thành Cần xử lý).
- Ghi `cv_doi_lich` (cho `c_emp` trống = đổi một người) kèm bản trước; `app_log`.
**Sửa kèm:** `app_cv_doi_lich` (tệp 231) đang bỏ luôn dòng khi người làm hộ cũ là người TRONG LỊCH có x2 → mất x2, trái điểm 3; đổi cùng điều kiện trên. Thu quyền dãy số `cv_doi_lich_id_seq`.

## Kiểm tra
- SQL cục bộ, chạy tệp hai lần: ca 06/11 đủ hai người (từ trạng thái đang sai và từ phiếu gốc); giữ từng lý do; giữ giờ trừ cũ; B ngoài lịch / trong lịch / ngoài quán giữ x2; chuyển đi rồi về; từng điều kiện từ chối so đúng lời báo; hỏng giữa chừng không đổi gì; bảng công trước – sau.
- Trình duyệt: bài mới (chu / qlt; ql bị chặn) ở máy tính + 390px; chạy lại `flow_db229`, `flow_dl231`, `flow_x2p`, `flow_ccd*`, `flow_qt227` và bộ vùng khoá (`flow_ql_tu_ds` ql + chu, `flow_stc6`, `flow_stc7`, `flow_dsca`).
- Máy chủ thật: REPORT>> tự hoàn tác cho ca 06/11 và 7 buổi "Buổi cần xem lại", so giờ công / x2 / trừ / phạt / số ca nghỉ từng người, rồi HỎI anh mới chạy thật và đẩy web.

## Làm cùng đợt, tách lần lưu riêng: bỏ trang Nghỉ & làm thay cũ (ý 4, anh Tiến 30/11: "chọn a")
- Quản lý cơ sở không còn mục Nghỉ & làm thay; vẫn xem từng ca (chỉ xem) ở khung Nghỉ & làm thay trong trang đối soát của ca. Đường cũ `#/quan-ly/nghi-lam-thay`: Chủ / Quản lý tổng sang Duyệt theo buổi như nay; vai khác báo trang đã bỏ, dẫn về Đối soát.
- Trước khi gỡ `duyet_x2.js`: dò mọi chỗ còn nhập / gọi; gỡ quyền thẻ `vai:xem_nghi`. Trang đối soát cũ (`doi_soat.js`) đang gọi `app_cv_todo`: giữ. Máy chủ không đổi quyền.
