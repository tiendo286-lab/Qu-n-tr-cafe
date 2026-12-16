# Hướng dẫn cho Claude — web quản lý Milano & Lela

## Người dùng
- Chủ hệ thống: anh Tiến, chủ quán cafe ở Hải Phòng (Milano Coffee: LHP, ĐK, HS; Lela: LL, LLB). **Không phải lập trình viên.**
- Luôn trả lời bằng **tiếng Việt đơn giản**, tránh thuật ngữ; nói rõ đã làm gì, đã kiểm tra gì, anh cần làm gì tiếp.

## Kiến trúc
- Web tĩnh trong `docs/` chạy trên GitHub Pages: https://tiendo286-lab.github.io/Qu-n-tr-cafe/ (đẩy lên `main` là tự triển khai, mất ~5–7 phút).
- JavaScript thuần (ES modules, định tuyến bằng `#/...`), mẫu HTML qua `html\`\`` trong `docs/js/ui.js` (tự thoát ký tự). Menu ở `HUBS` và trang ở `PAGES` trong `docs/js/app.js`.
- Máy chủ: Supabase (dự án `krndtaskjhjpnqauoqiw`, vùng Singapore). Mọi bảng bật RLS và thu hồi quyền; web chỉ gọi hàm `app_*` (SECURITY DEFINER). Hàm nội bộ `app__*` không cho gọi từ web. Quyền kiểm tra bằng `app_can('<quyền>')`.
- Thay đổi CSDL = **thêm tệp mới có số thứ tự** trong `supabase/` (vd `15_....sql`), viết để chạy lại nhiều lần không sao. Tệp đã chạy thì không sửa lại.
- Tính năng đã chốt và việc còn để ngỏ: `tai_lieu/TINH_NANG_DA_CHOT.md` — tệp rất dài, **KHÔNG đọc cả tệp**: đọc **Mục lục** ở đầu tệp (ngay sau tiêu đề, chia theo nhóm Tiền · Lương · Hàng hoá …), rồi `grep -n "^## <mã mục>" tai_lieu/TINH_NANG_DA_CHOT.md` và chỉ đọc mục đó. Thêm mục mới thì thêm một dòng vào Mục lục. Giả định tạm: `tai_lieu/GIA_DINH_CHO_CHOT.md`.
- Bàn giao trạng thái giữa các phiên AI (tình trạng hiện tại, việc còn mở, bài học tốc độ): `tai_lieu/BAN_GIAO.md` — phiên mới đọc tệp này thay cho lịch sử hội thoại cũ; cuối phiên cập nhật lại. Sổ chỉ giữ ghi chép ~1 tuần gần nhất + việc còn mở + bài học; dài quá ~120 KB thì chuyển nguyên văn phần cũ hơn 1 tuần sang `tai_lieu/luu_tru/BAN_GIAO_den_<ngày>.md` (ghi chép trước 09/12/2026 ở `tai_lieu/luu_tru/BAN_GIAO_den_2026-12-08.md`).
- Kế hoạch / thiết kế superpowers lưu ở `tai_lieu/superpowers/` (plans, specs) — **không** để trong `docs/` vì mọi tệp trong `docs/` đều công khai trên web.

## Quy tắc bắt buộc
- Kho mã này **công khai**. **Không bao giờ** đưa lên GitHub: mã `sbp_`, khóa `service_role`/`sb_secret`, mật khẩu CSDL, token GitHub; dữ liệu thật (`du_lieu/`, `*.sqlite3`), tên nhân viên thật.
- Cập nhật Supabase: dùng Management API (`https://api.supabase.com/v1/projects/krndtaskjhjpnqauoqiw/database/query`) với mã `sbp_` anh Tiến cấp. **Chạy thử trước** trong khối `DO $$ ... RAISE EXCEPTION 'REPORT>> %' ... $$` (tự hoàn tác), xem kết quả rồi mới chạy thật. Dùng xong nhắc anh **Revoke** mã ở https://supabase.com/dashboard/account/tokens.
- Không dùng `x IN (a, NULL)` / `= NULL` trong kiểm tra quyền (ra NULL → bỏ qua kiểm tra); dùng `coalesce`.
- **Mỗi lần cập nhật web** (đẩy lên `main`), ghi/cập nhật một dòng trong bảng `app_releases` trên Supabase: `version` = ngày phát hành `YYYY.MM.DD` (nhiều lần trong ngày thì gộp vào dòng của ngày, hoặc `.2`, `.3`), các mảng `added` / `changed` / `fixed` / `removed` viết tiếng Việt dễ hiểu, `released_by`. Trang LOG hệ thống đọc bảng này.
- Commit với tên `Tien Do <tiendo286@gmail.com>`, cuối thông điệp có dòng `Co-Authored-By: Claude <noreply@anthropic.com>`.
- Khi làm trên đám mây: làm trên nhánh riêng và mở PR; anh Tiến gộp (merge) vào `main` để lên web. Đổi CSDL thì phải cập nhật Supabase **trước** khi gộp giao diện cần nó.
- **Sổ tệp đã chạy** (từ bước 59): mỗi tệp SQL mới, dòng cuối cùng là `insert into public.app_migrations(file) values ('NN_ten_tep.sql') on conflict (file) do nothing;`. Trước khi đặt số thứ tự mới, xem `select max(file) from app_migrations` (trang LOG › Tệp máy chủ đã chạy) để không trùng số.
- **Mỗi lần đẩy giao diện lên `main`**: tăng số trong `docs/version.json` (vd `2026.11.13.2`) — web đang mở sẽ hiện "Có bản mới — Tải lại".
- Bảng mới: mặc định không cấp quyền cho `anon` / `authenticated` (bước 59); web đọc / ghi qua hàm `app_*`. Sao lưu tự lấy mọi bảng (`app__backup_tables`), không cần thêm tay.
- **Nhiều phiên AI được làm cùng lúc, theo luật tránh đụng nhau (anh Tiến chốt 27/11/2026, thay luật "chỉ một phiên"):**
  - Mỗi phiên một việc, làm trong **thư mục riêng** (`git worktree` từ `origin/main`), không sửa trong thư mục chính `Milano App` (thư mục chính có thể đang đứng ở nhánh cũ — đừng tin `BAN_GIAO.md` ở đó, đọc bản của `origin/main`).
  - **Ngay trước khi chạy tệp SQL thật:** xem lại sổ tệp trên máy chủ (`select file from app_migrations order by 1 desc`) và `git fetch`; số đã có người dùng thì đổi số của mình (27/11 hai phiên cùng lấy số 186).
  - **Ngay trước khi đẩy lên `main`:** `git fetch`, ghép lên `origin/main` mới nhất, số bản = `version.json` của `origin/main` + 1, chạy lại bài thử trên bản đã ghép. `app_releases` ghi `on conflict do nothing`.
  - Hai phiên cùng ghi `tai_lieu/BAN_GIAO.md` / `TINH_NANG_DA_CHOT.md` thì khi ghép **giữ cả hai đoạn**.
  - Bắt đầu phiên: `git fetch`, xem `git log -5 origin/main`, sổ tệp đã chạy và bảng việc.

## Khi làm một mình (anh Tiến không có mặt)
- Bắt đầu: `git pull`, `git log -5`, đọc `CLAUDE.md`, `tai_lieu/BAN_GIAO.md`. `TINH_NANG_DA_CHOT.md` chỉ tìm đọc mục liên quan.
- Không dùng quy trình brainstorm / hỏi từng câu. Không dừng lại chờ.
- Không đẩy lên `main` (trừ việc **chỉ giao diện, không đụng tiền** — mục "Thử trên Mac rồi tự đưa lên web" bên dưới). Không chạy SQL lên Supabase thật, không cần mã `sbp_`, không đụng dữ liệu thật. Chạy thử bằng Supabase giả lập. Mỗi phần việc một nhánh riêng từ `main` + một PR riêng.
- Tệp SQL mới: viết chạy lại nhiều lần không lỗi; dòng cuối ghi `app_migrations` như quy định.
- Bài thử trong `kiem_tra/trinh_duyet`: máy tính + điện thoại 390px. Hỏng thì sửa đến khi đạt; không tắt / sửa bài thử cho qua.
- Cập nhật `TINH_NANG_DA_CHOT.md` (đúng mục) theo quy tắc mới.
- Khi không hiểu / cần hỏi:
  - **A.** Chuyện nhỏ (chữ, nút, bố cục): theo cách web đang làm, ghi vào "Em đã tự quyết".
  - **B.** Nghiệp vụ có 2 cách hiểu: chọn cách an toàn hơn (ít đổi, không đổi tiền, không mở thêm quyền), ghi vào "Cần anh quyết" kèm 2 lựa chọn.
  - **C.** Đụng vùng khoá tiền đối soát, cách tính tiền, quyền, xoá dữ liệu mà việc được giao chưa nói rõ: KHÔNG làm, ghi vào "Chưa làm, chờ anh".
  - **D.** Kẹt quá 3 lần thử: dừng phần đó, ghi đã thử gì, sang phần sau.
- Mỗi PR bàn giao bằng tiếng Việt đơn giản, đủ 5 mục: **Đã làm gì & đã kiểm tra gì** · **Em đã tự quyết** · **Cần anh quyết** · **Chưa làm, chờ anh** · **Anh cần làm gì tiếp** (tệp SQL nào cần chạy, thứ tự gộp). Cuối buổi cập nhật `tai_lieu/BAN_GIAO.md` và viết 1 bảng tổng: phần nào xong / dở / chưa làm.

## Vùng khoá: quyền sửa phần tiền đối soát (anh Tiến chốt 18/11/2026, cập nhật 19/11 bước 152, 23/11 chặng 5)
- **Từ 24/11 (đợt 4): `#/ca/doi-soat?id=` là trang đối soát ca MỚI** (`pages/doi_soat_moi.js`, 3 trang Phần việc · Tiền · Hoàn thành, luật mới máy chủ tệp 173 — sửa tự do tới khi Hoàn thành, Hoàn thành gộp); trang cũ dưới đây chỉ còn ở `#/ca/doi-soat-cu?id=` (dự phòng, sẽ bỏ).
- **Từ 23/11 (chặng 5), phần tiền đối soát làm ở trang đối soát của ca trong Chốt ca** (`#/ca/doi-soat?id=`): tab ② Phần tiền (5 bước, khối tiền của Sổ thu chi ở chế độ một ca — `caMoney` trong `so_thu_chi.js`), tab ③ Hoàn thành (nút Hoàn thành đối soát ca, Mở lại). Sổ thu chi không còn tab Đối soát Fabi; đường cũ `?tab=doi-soat` tự chuyển sang. Trang Đối soát ca cũ (`doi_soat.js`) chỉ còn dẫn đường.
- **Từ 29/11/2026 (anh Tiến: "xoá đối soát cũ") chỉ còn MỘT trang đối soát ca: trang mới** `docs/js/pages/doi_soat_moi.js` (`#/ca/doi-soat?id=`, 3 bước ① Phần việc · ② Tiền · ③ Hoàn thành; luật sửa tự do tới khi Hoàn thành — máy chủ tệp 173, tên hàm `app_ds2_*` qua `ds2.js`). Trang cũ đã bỏ: đường `#/ca/doi-soat-cu`, `#/quan-ly/doi-soat/ca`, `#/ca/phieu?..&__ds=1` tự chuyển sang trang mới; `caMoney` đã cắt; chế độ `isDs` trong `phieu_ca.js` đã tắt (`wantDs = false`) — các nhánh `isDs`, `tickAll`, `doneStep`, khung Xác nhận Fabi còn nằm trong mã nhưng KHÔNG chạy nữa (cắt dần; đừng sửa chúng như mã sống). Vùng khoá của trang mới gồm thêm: cửa chặn cả trang trong `loadShift` (`gate` khi `!can_recon` hoặc phiếu chưa `hoan_thanh` → `#dsm-gate`, anh chốt 28/11), `canEd`, `canStep` / `stepOf` (đi lần lượt 3 bước), nút `#dsm-done` / `#dsm-reopen`, `ONE.moi` trong `so_thu_chi.js`. Bài thử bắt buộc nay chạy trên trang mới: `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, thêm `flow_dsgate` (cả `role=ql&noassign=1` = người không được giao).
- Vùng khoá là mã quyết định **ai sửa / xác nhận / chốt được phần tiền của ca, mục nào bị khoá** (cả web lẫn máy chủ). Gồm:
  - Ở `docs/js`: các chỗ dùng `can_recon`, `recon_note`, `is_chu`, `can_unlock`, `can_direct`, `mEdit`, `MONEY_EDIT`, `LKF`, `lkItem`, `ds-money-open`, `ds-money-save`, `app_ca_auto_locks` (mã cũ còn sót trong `phieu_ca.js`, không còn nút gọi); chặng 5: `caMoney` / `ONE` (chế độ một ca) và khoá nút Hoàn thành theo phần việc (`ONE.workLeft` trong `doneStep`); chặng 6.3: nút tích hết mỗi bước (`tickAll`, `data-tickall` — ĐÃ GỠ 29/11 web 2026.11.29.12, anh Tiến bảo dọn; trang mới dùng Hoàn thành gộp) và Xoá lần trả (`traUi`, `traDelDialog`, `data-traxoa`); chặng 6.3c: Khách trả nợ cũ trong ca (`traAddDialog`, `data-traadd`); chặng 6.3d: `addPanel` (`caFix` — phiếu trang ca luôn trong ca, Thu nợ tự Mở lại) và `addBtn` (Sổ thu chi luôn ngoài ca); tệp 170: nút Xoá luân chuyển của ca (`stc-lcdel`, hộp xoá trong `editDialog`); chặng 6.4: `sortUi` ở bước 1 (nợ khách không cần Xếp, Đổi nhóm) và mục `phanloai` trong `so_thu_chi_tinh.js` (chỉ đếm nợ khác); trang đối soát ca mới (đợt 2–3, `#/ca/doi-soat-moi`): `docs/js/ds2.js` (`DS2`, `ds2Name` — `rpc()` của `sb.js` đổi sang `app_ds2_*`), `HOOK` / `ONE.moi` / `stcMoi` / `stcBind` trong `so_thu_chi.js`, `canEd` / `gapOpen` / `workOk` / `finish` / `reopen` trong `pages/doi_soat_moi.js`, `workParts` / `confirmKeys` trong `doi_soat_moi_tinh.js`.
  - Ở máy chủ: các hàm `app__ca_auto_ok`, `app_ca_recon_apply`, `app_ca_auto_locks`, `app__ca_locked_items`, `app__ca_locked_fields`; phần `can_recon` / `recon_note` của `app_ca_get`; `app_can`; bảng `role_permissions`; khoá Chốt ca `app__stc_final_guard` (tệp 135); quyền Sổ thu chi `app__stc_can` / `app__stc_need` (tệp 136); phần đếm "nợ chưa xếp" của `app__stc_ds_missing` (tệp 166 — bỏ qua nợ khách hàng); xoá phiếu Luân chuyển TM – CK của ca `app_stc_move_exchange_delete` (tệp 170 — cùng điều kiện với `app_stc_move_exchange`); điều kiện "đã Xác nhận Fabi" = đủ dấu 4 mục tiền ở `app__stc_ds_state` / `app_stc_month` (`mdone`) và phần tự Hoàn thành trong `app_stc_ds_close` (tệp 167); số dư cuối ca trước đổi thì tự mở lại Chuyển khoản của ca sau: `app__kt_bank_open_sync` / `app__kt_bank_next_sync` (tệp 217); sửa / xoá phiếu "cho vay" cũ kèm dòng nợ: `app_ct_vay_cu_sua` (tệp 284 — đổi sổ quỹ ngày vay); mục web tự duyệt nay lệch quá 5.000đ thì tự bỏ dấu lúc Xác nhận / Hoàn thành: `app__ca_bo_dau_tu_duyet` (tệp 252); **tệp 173 (trang đối soát ca mới, luật mới)**: cờ giao dịch `app.ds_moi` (`app__ds_moi`, `app__ds2_no_gap`) trong `app__stc_ds_need`, `app_stc_move_save`, `app_stc_move_exchange` / `_delete`, `app_ca_recon_debt_collect` / `_uncollect`; các hàm `app_ds2_*` (bọc hàm cũ + `app_ds2_confirm`, `app_ds2_work_ok`, `app_ds2_finish`, `app_ds2_reopen`).
- **Bỏ mật khẩu (anh Tiến chốt 19/11/2026):** không còn hook / mật khẩu. Trước khi sửa vùng này chỉ cần nói cho anh Tiến biết định sửa gì và vì sao (trong thiết kế hoặc trong chat).
- Sửa xong phải chạy bài thử `kiem_tra/trinh_duyet/flow_ql_tu_ds.js` (role=ql và role=chu, ở `index.html` và `test/phone.html`) và thấy đạt, trước khi đẩy lên web. Từ chặng 5 bài này kiểm tra trang đối soát ca 3 thẻ: thẻ ① không có ô sửa tiền, thẻ ② là khối tiền của đúng ca (`#stc-page.stc-one[data-ds]`); chạy thêm `flow_stc6` + `flow_stc7` (role chu / qlt / ql) và `flow_dsca` cho phần tiền; trang đối soát ca mới: `flow_dsm1`, `flow_dsm2`, `flow_dsm3` (chu / qlt / ql × 2 khung) và `kiem_tra/doi_soat_moi_173_cuc_bo.sql` (CSDL cục bộ). Đổi quyền ở máy chủ thì phải dò cả giao diện (bài học lỗi bước 129, xem `tai_lieu/BAN_GIAO.md`).

## Vùng khoá 2: phần lương — nghỉ, làm hộ, x2, trừ, phạt, giờ công (anh Tiến chốt 30/11/2026: "Ghi")
- Như vùng khoá tiền đối soát: **trước khi sửa phải báo anh Tiến định sửa gì và vì sao** (trong thiết kế hoặc trong chat), sửa xong chạy đủ bài thử mới đưa lên web. Gồm 5 phần:
  1. **Ghi và duyệt nghỉ / làm hộ** (lý do, x2, giờ trừ, phạt 200.000đ): máy chủ `app_cv_save`, `app_cv_save_one`, `app_cv_approve`, `app_cv_approve_buoi`, `app__cv_write`, `app__cv_state`, `app__cv_auto_ok`, `app__cv_people*`, `app__ca_gio_lich`, `app__cv_fine`, `app__cv_approve_can`, `app__cv_classify_can`; bảng `shift_covers`, `shift_cover_reviews`; web `nghi_thay.js`, `duyet_buoi_bang.js`, `duyet_buoi_sua.js`.
  2. **Đổi cơ sở, đổi lịch:** `app__cv_moved`, `app__cv_chuyen`, `app_cv_bo_dong_chuyen`, `app_cv_doi_lich` (tệp 231) và hàm đổi cơ sở giữ trạng thái (thiết kế 30/11); `doiCoSo`, `nghiKia` trong `duyet_buoi_sua.js`.
  3. **Sửa thẳng nhân sự ca đã Hoàn thành đối soát:** `R.direct` / `saveStaff` trong `sua_nhan_su.js`, `app_ca_recon_direct` (mục `nhan_su`), phần tệp 226 của `app_cv_*`.
  4. **Cách tính giờ công:** `app_bang_cong`, `app_cong_mine`, `app__gio_ngay`, `app__gio_do`, `app__gio_chan`, `app__hours`; chặn / hỏi lại giờ lúc chốt ca (tệp 235): phần nhân sự của `app__ca_part_check`, `app_ca_gio_khac`, `gio_ca_tinh.js`, `loiGio` / `daXem` trong `chot_ca_moi.js` — bài thử `flow_gio235`, `flow_cm`.
  5. **Trả lương tiền mặt (tệp 233):** bảng `cv_tra_tien`, `cv_tra_tien_bo`, cột `employees.stopped_at` + trigger `emp_stopped`, `app_tm_*`, `app__tm_*`, phần `tm_*` của `app_bang_cong` (tệp 285: `app__tm_nguoi` thêm `x2` / `x2_gio` / `ho` / `duyet` chỉ để hiện nhãn, không dùng chia tiền); web `duyet_buoi_tien.js`, `tien_mat_tinh.js`, phần Trả tiền mặt của `bang_cong.js`. Ghép không được thêm / sửa / xoá thu chi. Bài thử: `flow_tm233`, `kiem_tra/ghep_phieu_chi_233_cuc_bo.sql`, `kiem_tra/tien_mat_tinh.mjs`.
- Luật nghiệp vụ tra ở `TINH_NANG_DA_CHOT.md` (mục 5q, 5r) và hàm đang chạy (`pg_get_functiondef`), không lấy từ trang mẫu tự vẽ.
- Nguyên tắc (anh Tiến 30/11): **nhân viên chỉ ghi đi làm hay nghỉ; x2, trừ lương, làm hộ ai do Chủ / Quản lý tổng chọn sau ca.** Không làm phần đổi lịch trước ca.
- Sửa xong phải chạy: `flow_db229`, `flow_dl231`, `flow_x2p`, `flow_ccd*`, `flow_qt227` (chu / qlt / ql, máy tính + 390px), bài SQL cục bộ liên quan trong `kiem_tra/`, và bộ vùng khoá tiền nếu đụng nhân sự của ca. Đổi máy chủ: chạy thử tự hoàn tác trên máy chủ thật, so giờ công / x2 / trừ / phạt / số ca nghỉ của TỪNG người trước – sau rồi báo anh.

## Kiểm tra
- Giao diện chạy thử với Supabase giả lập: `kiem_tra/trinh_duyet/` (xem README ở đó). Không có dữ liệu thật thì bỏ qua bước dựng dữ liệu, chỉ kiểm tra cú pháp + logic.
- Sau khi đổi giao diện, kiểm tra cả khung điện thoại (390px) không bị tràn ngang.

## Thử trên Mac rồi tự đưa lên web (anh Tiến chốt 07/12/2026, thay ngoại lệ "lỗi nhỏ giao diện" 25/11)
Mọi việc: làm trên máy (worktree riêng) → dò / thử SQL trên **bản sao máy chủ trên Mac** (`~/Milano_tien_ich/ban_sao/`: `chep.sh`, `lay.sh`, `sql_bs.sh`) → bài thử `kiem_tra/trinh_duyet` (máy tính + 390px; `~/Milano_tien_ich/chay_thu.sh` + danh sách `ds_thu/`) → đưa lên bằng `~/Milano_tien_ich/dua_len.sh`. Trước khi chạy SQL THẬT vẫn chạy thử tự hoàn tác một lần (`thu_sql.sh`) vì bản sao có thể cũ.
- **Việc KHÔNG đụng tiền, lương, quyền, đăng nhập, xoá dữ liệu:** thử đạt hết là **tự đưa lên** (kể cả tệp SQL kèm theo), không chờ anh nói "đưa lên"; xong báo anh ngay (sửa gì, ở trang nào).
- **Việc ĐỤNG tiền, lương, quyền, đăng nhập, xoá dữ liệu** (gồm hai vùng khoá dưới): báo anh định sửa gì trước khi sửa (như cũ); thử đạt thì gửi anh **số trước – sau của từng người** (vài dòng, lấy từ bản sao); anh trả lời "ok" mới đưa lên.
- Không chắc thuộc loại nào → coi là đụng tiền.
- Sau khi đưa lên: mở web thật kiểm tra lại; có lỗi thì hoàn lại ngay bằng `git revert` và báo anh.
- Khi làm một mình (anh không có mặt): chỉ tự đưa lên việc **chỉ có giao diện** thuộc loại không đụng tiền; không chạy SQL thật (như mục "Khi làm một mình").

## Bảng việc (anh Tiến chốt 26/11/2026; 27/11 bỏ bảng `VIEC.md`, chỉ dùng trang Công ty AI)
- Phiên VS Code này là phòng **Kỹ sư web** (mã phòng `web`) của Công ty AI. **Bảng việc duy nhất** là trang "Công ty AI Milano" (địa chỉ ở `CLAUDE.local.md` trên máy anh, không đưa lên GitHub) — đọc / ghi bằng công cụ `ArtifactData` (nhóm `tasks`: `title`, `room`, `status` = `giao` | `lam` | `cho` | `ket` | `xong` | `huy`, `note`, `created`, `updated`, `source`).
- Tệp `VIEC.md` cũ **không ghi thêm nữa** (giữ lại để tra việc trước 27/11, không xoá, không đưa lên GitHub).
- **Việc anh giao trực tiếp ở phiên VS Code thì KHÔNG ghi bảng, không nhắc chuyện chưa ghi (anh Tiến 27/11/2026).** Các dòng dưới chỉ dùng cho việc giao qua trang Công ty AI.
- Bắt đầu phiên: xem việc đang mở của phòng `web` trên bảng (`room` = `web`).
- Khi anh giao một việc: nếu đã có trên bảng (hoặc phiếu có "Mã việc" — mã đó là mã dòng trên bảng) thì đổi dòng đó thành `lam`; chưa có thì thêm dòng mới (`room` = `web`, `status` = `lam`, `source` = `Kỹ sư web`).
- Khi xong / lên web: đổi thành `xong`, `note` ghi 1–2 câu kết quả (kèm số bản web hoặc PR nếu có). Cần anh duyệt hoặc quyết: `cho`. Không làm tiếp được: `ket` và ghi lý do vào `note`. Luôn điền `updated` (giờ hiện tại, dạng ISO).
- Cuối câu trả lời ghi "Đã ghi bảng: <tên việc> — <trạng thái>". Không ghi được thì nói rõ, không im lặng bỏ qua.
- Câu hỏi ngắn, trả lời ngay thì không cần ghi.
- Không ghi mật khẩu, mã bí mật, số tiền thật, tên nhân viên thật vào bảng.
- Khi anh nói "cho xem bảng việc": đọc việc phòng `web` trên bảng và trả lời gọn — việc `lam` / `cho` / `ket` trước, rồi 5 việc `xong` gần nhất.
- **Bài học sau mỗi việc:** xong một việc, ghi vào `tai_lieu/BAN_GIAO.md` những điều đáng nhớ lâu dài: điều anh đã chốt hoặc đã sửa, kết quả anh đã duyệt, lỗi đã gặp và cách xử lý. Điều tự suy ra mà anh chưa xác nhận thì ghi rõ "chưa xác nhận". Không có gì đáng nhớ thì không ghi; không ghi lại điều đã có.
