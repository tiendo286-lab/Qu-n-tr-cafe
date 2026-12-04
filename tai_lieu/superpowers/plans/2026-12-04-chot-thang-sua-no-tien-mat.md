# Chốt tháng: sửa được khoản mượn tiền mặt — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (anh Tiến dặn tự làm inline, duyệt 1 lần cuối).

**Goal:** Khoản mượn tiền mặt của ca và khoản ghi ngoài ca không lấy tiền quỹ có nút sửa ở Chốt tháng; khoản không sửa được ghi chữ vì sao.
**Architecture:** Chỉ web. `nhomNo` ghép dòng "Khách mượn – <tên>" (`m:`) với khoản nợ TM → dòng ghi `no_ca` giả (id `tm:<debt>`); `mountSua` nhận thêm `TX` để tra dòng giả; ngoài ca dùng `app_cn_debt_fix`.
**Tech Stack:** JS thuần (ES modules), bài thử node `.mjs`, Playwright `kiem_tra/trinh_duyet`.
**Spec:** `tai_lieu/superpowers/specs/2026-12-04-chot-thang-sua-no-tien-mat-design.md`

## Global Constraints
- Không tệp SQL, không đổi quyền / cách tính; vùng khoá 1 — chạy bộ bài thử vùng khoá trước khi đẩy.
- Tăng `docs/version.json` = bản của `origin/main` + 1; đổi `?v=` theo cách web đang làm.

## Review Focus
- Hai khoản TM cùng ca, cùng số, cùng tên → ghép mỗi dòng `m:` một lần (không gán hai khoản vào một dòng).
- Khoản TM đã thu → không có Sửa (máy chủ chặn), dòng `m:` vẫn được ghép (không hiện lặp ở "Dòng khác").
- Ca đang chờ đối soát → nút "Mở ca để sửa" như nợ CK.
- Trang chỉ xem (`ro`) → không nút, không chữ gợi ý sửa.
- Máy chủ cũ không trả `TX.no` → vẽ kiểu cũ, không lỗi.

### Task 1: `nhomNo` ghép nợ TM của ca
**Files:** Modify `docs/js/chot_thang_tinh.js` (`nhomNo`); Test `kiem_tra/chot_thang_mot_trang.mjs` (thêm mục 2b).
**Produces:** `nhomNo(ds, rows)` — khoản `kind='muon'` có `report_id`, khớp dòng `{loai:'khac', id:'m:…', ca_id:report_id, amount, title:'Khách mượn – '+name.trim()}` chưa dùng → `ghi = {id:'tm:'+d.id, loai:'no_ca', ca_id, date, pm:'tm', book:'chi', amount, title:'Nợ TM – '+name, meta:'', ref:d.id}`; dòng `m:` đã ghép bỏ khỏi `khac`. Thêm trường kết quả `ghiThem: [ghi…]` (các dòng giả, để `mountSua` tra).
- [ ] Test 2b: ghép đúng; hai khoản trùng → hai dòng; khác số / khác ca / khác tên → không ghép, dòng `m:` ở `khac`; khoản đã thu vẫn ghép; `ghiThem` đủ.
- [ ] Chạy `node kiem_tra/chot_thang_mot_trang.mjs` → HỎNG; làm; chạy lại → đạt hết.

### Task 2: nút + chữ ở trang
**Files:** `docs/js/chot_thang_no.js` (`dongNo`, `mountNo`), `docs/js/chot_thang_sua.js` (`mountSua` nhận `TX`, `R` gộp `ghiThem`), `docs/js/pages/chot_thang.js` (truyền `TX`).
- Ngoài ca, `fund_out=0`, `tt='con'`, không `ghi`, `!ro` → `Sửa` (`ctn-cnsua`) · `×` (`ctn-cnxoa`) → `hopNgoai` gọi `app_cn_debt_fix({p_id, p_amount|null, p_reason})`.
- Chữ nhỏ (chỉ khi `!ro`): `da_thu` có `thu` → "muốn sửa số: Bỏ thu nợ trước"; `con` không nút sửa: `kind='bill'` → "số theo ô Nợ bill của ca", có `report_id` → "sửa ở trang đối soát của ca".
- [ ] Thêm bài thử trình duyệt vào `flow_ct282.js` (hoặc tệp mới `flow_ct283.js`) cho dữ liệu giả có nợ TM của ca + nợ ngoài ca `fund_out=0`: thấy `.ct4-nosua` ở dòng TM, `.ctn-cnsua` ở dòng ngoài ca; mở hộp Sửa TM gửi `app_fin_ca_sua` op `no_sua` với `debt` đúng.
- [ ] Chạy bài thử chu / qlt / ql × máy tính + 390px.

### Task 3: kiểm trên máy chủ thật + đưa lên
- [ ] Chạy thử tự hoàn tác `app_fin_ca_sua(p_xem=true, op no_sua)` trên một khoản TM của ca đã Hoàn thành → xem `lech_cu` / `lech_moi`.
- [ ] Bộ vùng khoá 1 (`flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate`) + `flow_ct281`, `flow_ct282`.
- [ ] Báo anh kết quả, chờ anh bảo đưa lên.
