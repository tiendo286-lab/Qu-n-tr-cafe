# Hàng hoá: nhận hàng giao bù + hàng thừa tách thành phiếu nhận không hoá đơn

Anh Tiến chốt trong buổi rà soát thao tác Hàng hoá 29/11/2026. Nhánh `giao-bu-hang-thua` (nối tiếp `sua-nhan-hang-4-loi`).

## Vì sao làm

- **Giao bù:** kho giao thiếu thì giao bù ở chuyến sau, **viết tay** thêm một dòng lên tờ phiếu giấy; phiếu xuất trên web không có dòng đó. Hiện nhân viên chỉ ghi được thành "món ngoài phiếu" → web coi là hàng thừa ("Chờ hoá đơn bổ sung", tính thêm tiền), còn món "Chờ giao bù" cũ treo mãi vì kế toán chỉ ghép được với dòng có trong phiếu xuất trên web.
- **Hàng thừa:** quán giữ lại và trả thêm tiền; **kho xuất một phiếu xuất riêng cho phần thừa**. Anh muốn hàng thừa "nhảy luôn thành một phiếu nhận hàng không có hoá đơn" để kế toán ghép phiếu xuất thật của kho — tiền theo phiếu thật, không gõ tay.

## Mục tiêu

1. Nhân viên nhận hàng giao bù ở một tab riêng, nhận như hàng thường (chụp ảnh, tick món, ghi số).
2. Hàng giao bù **gắn vào phiếu giao gốc** — quản lý mở phiếu gốc là thấy món nào thiếu, đã bù chưa, ảnh bù.
3. Quản lý đối soát phần giao bù rồi món nợ mới đóng.
4. Hàng thừa (thừa món trong phiếu + món ngoài phiếu) tự tách thành phiếu nhận không hoá đơn khi quản lý Xác nhận xong.

## Không làm

- Không đổi cách Chốt tháng lấy tiền hàng (vẫn để ngỏ từ 15/11).
- Không làm "trả hàng thừa về kho" (anh chốt: giữ lại, trả thêm tiền).
- Không chặn nhận hàng theo cơ sở ở máy chủ; không sửa lỗi "nhân viên sửa số sau khi quản lý đã soát" (việc riêng, chờ anh).
- Không đụng vùng khoá tiền đối soát ca.

## Điều tuyệt đối tránh

- Giao bù làm đổi tiền phải trả kho (hoá đơn gốc giữ nguyên, hàng bù không tính tiền).
- Mở lại phần đã đối soát của phiếu gốc khi xác nhận giao bù.
- Hàng thừa bị tính tiền hai lần (vừa "Chờ hoá đơn bổ sung" vừa phiếu tách).

## Các cách đã cân nhắc

- **A. Khung giao bù nằm trong lúc nhận chuyến hàng mới** — ít thao tác, nhưng anh muốn tab riêng. Bỏ.
- **B. Tab riêng, mỗi lần nhận giao bù là một "lần giao" riêng** — dễ làm nhất (dùng lại nguyên phần nhận + đối soát), nhưng quản lý không thấy bù của đơn nào. Bỏ theo ý anh.
- **C. Tab riêng để nhận, dữ liệu gắn vào phiếu gốc (ĐÃ CHỌN)** — anh chốt: "nằm cùng phiếu giao hôm trước, quản lý dễ kiểm soát và biết giao bù của đơn nào".
- Hàng thừa: giữ "Chờ hoá đơn bổ sung" (kế toán gõ tay số hoá đơn + tiền) so với **tách thành phiếu nhận không hoá đơn (ĐÃ CHỌN, anh đề xuất)**.

## Phần 1 — Giao bù

### Nhân viên: tab "Giao bù" (`#/hang-hoa/giao-bu`, quyền chot_ca / doi_soat / ke_toan; nhân viên chỉ thấy cơ sở mình, giống tab Nhận hàng)
- Danh sách **Kho còn nợ** của cơ sở, xếp theo phiếu gốc (số phiếu, ngày), mỗi món: tên, còn thiếu bao nhiêu, đơn vị; chờ từ 7 ngày tô đỏ. Nguồn: `delivery_followups` loại `bu` đang `cho`; **số còn nợ** = số thiếu − tổng số đã nhận bù (kể cả lần chưa được quản lý xác nhận).
- Nút **Nhận hàng giao bù**: chụp 1 nhóm → tick món có trong ảnh (số tự điền = số còn nợ, sửa được, > 0, **không quá số còn nợ**) → Lưu ảnh. Mỗi ảnh tối đa 4 món; một ảnh được chứa món của nhiều phiếu gốc. Không có bước chụp hoá đơn giao, không có "món ngoài phiếu" (kho giao dư thì ghi ở chuyến hàng mới).
- Lần nhận bù của hôm nay, quản lý chưa xác nhận: nhân viên xoá được (xoá ảnh = xoá các món nhận bù của ảnh đó). Số gõ theo luật `numOf` mới (29/11).
- Lưu ảnh xong: báo quản lý cơ sở "Đã nhận hàng giao bù … — chờ xác nhận" (dẫn tới phiếu gốc).
- Menu: số đếm ở tab Giao bù = số món kho còn nợ của cơ sở (nhân viên: cơ sở mình).

### Quản lý: xác nhận trên phiếu gốc
- Tab Đối soát › Chờ đối soát: phiếu gốc có lần nhận bù chưa xác nhận **hiện lại** với nhãn "Có hàng giao bù chờ xác nhận" (không tính vào các số khớp / lệch cũ).
- Trang phiếu gốc (đã đối soát xong): dưới mỗi món thiếu có dòng giao bù — ngày, số, người nhận, ảnh — và nút **✓ Đúng** / **Sửa số…** (sửa bắt buộc ghi chú, báo nhân viên, không quá số còn nợ) / **Bỏ**. Món chưa bù ghi "chưa giao bù". Phần đối soát lần đầu **không mở lại**.
- Khi tổng số bù **đã xác nhận** ≥ số thiếu → món nợ đóng (`xong`, ghi cách đóng = nhận giao bù, người + giờ xác nhận, tiền 0). Chưa đủ → vẫn `cho`, phần còn lại tiếp tục hiện ở tab Giao bù. Bỏ xác nhận → món nợ mở lại.
- Phiếu gốc ở tháng đã chốt vẫn nhận / xác nhận giao bù được (không đổi tiền).

### Kế toán: Kiểm soát
- Món chờ giao bù: thêm dòng "đã nhận bù N (chờ quản lý xác nhận)" / món đã đóng: "đã nhận giao bù ngày…, ai nhận", bấm mở phiếu gốc.
- Nút "Đã giao bù ›" bằng tay (ghép dòng trong phiếu xuất sau) **giữ**, chỉ dùng khi món đó chưa có lần nhận bù nào. Tiền tháng không đổi công thức: nhận giao bù không tạo dòng trừ tiền.
- **Mở lại đối soát phiếu gốc**: chặn khi phiếu đã có lần nhận bù (báo rõ: xoá / bỏ xác nhận giao bù trước).

## Phần 2 — Hàng thừa tách thành phiếu nhận không hoá đơn

- **Lúc tách:** khi quản lý bấm Xác nhận xong một lần giao **có phiếu xuất** (`app_gh_recon_done` → `app__nh_followups`), theo số quản lý đã soát.
- **Tách gì:** món trong phiếu mà nhận nhiều hơn phiếu → phần chênh; món ngoài phiếu (số > 0) → cả món. Tất cả hàng thừa của một lần giao vào **một** phiếu mới.
- **Phiếu mới:** loại nhận không hoá đơn (`khong_hd` / `cho_hoa_don`), cùng cơ sở, ngày = ngày nhận của phiếu gốc, người nhận + giờ nhận chép từ phiếu gốc, ghi "tách từ phiếu … ngày …" và trỏ về phiếu gốc; mang ảnh của các món thừa (dùng lại ảnh đã chụp, không tải lại) + ảnh hoá đơn giao của phiếu gốc; **đã đối soát sẵn** (người + giờ = lần Xác nhận xong của phiếu gốc), không vào Chờ đối soát. Báo kế toán "Hàng thừa — cần ghép phiếu xuất".
- **Phiếu gốc:** món thừa hiện "phiếu 5 · nhận 6 · thừa 1 → đã chuyển sang phiếu nhận không hoá đơn" (bấm mở phiếu mới), **tính là khớp** ở mọi số đếm lệch; món ngoài phiếu hiện "→ đã chuyển". Không sinh mục "Chờ hoá đơn bổ sung".
- **Kế toán:** phiếu mới nằm ở khung "Cần ghép phiếu xuất" (Phiếu xuất) như phiếu nhận không hoá đơn thường; ghép phiếu xuất riêng của kho. Ghép xong mà số kho ghi khác số đã nhận → theo luật cũ (thiếu → chờ giao bù; thừa trên **phiếu tách** → vẫn "Chờ hoá đơn bổ sung", không tách tiếp).
- **Mở lại đối soát phiếu gốc:** được khi phiếu tách **chưa ghép** (phiếu tách bị xoá, Xác nhận xong lại thì tách lại); đã ghép thì chặn, báo rõ.
- **Mục "Chờ hoá đơn bổ sung" cũ đang treo:** giữ nguyên để kế toán xử lý nốt; nút "Đã có hoá đơn ›" vẫn chạy cho chúng.
- Lần nhận **không có phiếu xuất** ngay từ đầu: không đổi gì.
- Tiền phải trả kho: phần thừa đi vào tổng qua phiếu xuất thật sau khi ghép (như mọi phiếu), không còn qua số gõ tay.

## Máy chủ (một tệp SQL mới, số lấy theo sổ tệp ngay trước khi chạy; chạy lại nhiều lần không sao)

- Bảng mới cho lần nhận giao bù (ảnh + từng món: món nợ, phiếu gốc, số, người nhận, số / ghi chú / người / giờ xác nhận) — bật RLS, không cấp quyền; web chỉ qua hàm `app_gh_bu_*` (xem danh sách nợ, nhận, xoá, xác nhận, bỏ xác nhận). Kiểm tra quyền bằng `app_can`, so sánh có `coalesce`.
- Cột mới: phiếu tách trỏ về phiếu gốc; dòng gốc ghi số đã tách + phiếu tách; món nợ ghi cách đóng.
- Sửa `app__nh_followups` (bỏ sinh `hd_bs` cho lần giao có phiếu, thay bằng tách phiếu; phiếu tách thì giữ luật cũ), `app_gh_recon_reopen` (2 điều kiện chặn mới, xoá phiếu tách chưa ghép), `app__nh_json` (số lệch trừ phần đã tách; thêm phần giao bù + liên kết phiếu tách / phiếu gốc), `app_gh_inbox` (phiếu gốc có giao bù chờ xác nhận), `app_gh_control` / `app__gh_fu_json` (thông tin nhận bù), `app_gh_fu_resolve` (chặn ghép tay khi đã có lần nhận bù).
- Thứ tự: chạy SQL trên máy chủ **trước**, rồi mới đưa giao diện lên. Chạy thử trong khối tự hoàn tác trước khi chạy thật.

## Giao diện

- `app.js`: thêm tab Giao bù vào menu Hàng hoá + số đếm. Trang mới `pages/giao_bu.js` (dùng lại kiểu chụp / tick của Nhận hàng). `giao_hang.js`: danh sách Chờ đối soát + trang phiếu (khung giao bù, dòng "đã chuyển"). `hang_kiem_soat.js`, `ke_toan_hoa_don.js`: nhãn "tách từ phiếu…", thông tin nhận bù.
- Chữ, nút, bố cục theo cách trang Hàng hoá đang làm; điện thoại 390px không tràn ngang.

## Kiểm tra

- Bài SQL cục bộ (`kiem_tra/may_chu_cuc_bo`): nhận bù đủ / thiếu / quá số nợ bị chặn / xoá / xác nhận / bỏ xác nhận / mở lại bị chặn; tách hàng thừa (thừa trong phiếu, ngoài phiếu, cả hai), tiền tháng trước và sau ghép, mở lại trước / sau ghép, phiếu tách không tách tiếp.
- Giả lập `nh_gia.js` theo đúng hàm máy chủ mới. Bài trình duyệt mới: `flow_gb` (nhân viên nhận bù → quản lý xác nhận → kế toán thấy; role nv / ql / chu), `flow_thua` (thừa → phiếu tách → khung Cần ghép). Chạy lại: `flow_gh4`, `flow_gh5`, `flow_hh104`, `flow_hh106` (bài này đang kiểm "Chờ hoá đơn bổ sung" → sửa theo luật mới, ghi rõ trong bàn giao), `flow_hh_c4`, `flow_hhnv`, `flow_ghs`, `flow_nhw`, `flow_px105`, `flow_vt106`, `flow_vt107` — máy tính + điện thoại.

## Để người làm tự quyết

- Tên bảng / cột / hàm cụ thể, cách đưa phần giao bù vào dữ liệu trả về (thêm vào `app__nh_json` hay hàm riêng), cách chép ảnh sang phiếu tách (dòng ảnh mới trỏ cùng tệp — khi đó xoá ảnh không được xoá tệp còn dòng khác dùng).
