# Sổ thu chi gộp Công nợ + Chênh lệch (3 tab Tổng · Thu · Chi) — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sổ thu chi chỉ còn 3 tab Tổng · Thu · Chi. Tab Tổng gánh luôn trang Chênh lệch tiền và trang Công nợ. Tab Thu và tab Chi mở sẵn từng khoản, tô màu theo loại, có bộ lọc "Nợ của ai" và "Chênh lệch". Bỏ 2 mục menu, đường cũ tự chuyển.

**Architecture:** Giữ khung trang `docs/js/pages/so_thu_chi.js` và chỉ sửa phần chế độ trang. Phần thân trang Chênh lệch và trang Công nợ tách thành 2 tệp khối dùng chung, gắn vào tab Tổng. Các phép lọc / màu mới là hàm thuần trong `so_thu_chi_tinh.js`. Máy chủ chỉ thêm 2 trường đọc vào `app_stc_month` (tệp 283).

**Tech Stack:** JavaScript thuần (ES modules, `html\`\`` của `docs/js/ui.js`), Supabase Postgres (hàm `app_*`), bài thử Chrome `kiem_tra/trinh_duyet` (máy chủ giả `sb_gia.js` gộp `stc_gia.js` + `fin_gia.js` + `p5_gia.js`), bài thử thuần `jsc -m kiem_tra/*.mjs`.

**Spec:** `tai_lieu/superpowers/specs/2026-12-04-so-thu-chi-gop-design.md` (đọc cả §2, §3, §5, §7 trước khi làm).

## Global Constraints

- Không đổi cách tính tiền, không đổi luật đối soát, không mở thêm quyền cho ai (spec §3).
- Mỗi lần xem một quán; Quỹ ngoài (`cn=ngoai`, chỉ Chủ) cũng 3 tab nhưng không có khung Chênh lệch / Ai còn nợ.
- Màu: thu (Doanh thu, Thu khác) xanh lá `var(--ok-*)` · chi (Các khoản chi) đỏ `var(--off-*)` · Luân chuyển xám · Cho nợ cam (`#fde7cf` / `#b45309`) · Thu nợ tím `var(--plum-*)` · Chênh lệch vàng như cũ. Tô ở nhãn loại đầu dòng, số tiền, ô tổng đầu tab. Nền dòng vẫn trắng. Cột `no` của Sổ thu = Thu nợ (tím), của Sổ chi = Cho nợ (cam).
- Thu nợ một khoản = `app_stc_collect` (ngoài ca, như Sổ thu chi hôm nay); trang một người có thêm "Thu một lần nhiều khoản" = `app_cn_collect_many`. Không gọi `app_cn_debt_collect`, không gọi `app_fin_ca_sua` từ Sổ thu chi.
- Quán chịu: chỉ Chủ (`me.role === 'chu'`), `app_cn_quan_chiu` / `app_cn_quan_chiu_huy`, như `chot_thang_no.js`.
- Không sửa các hàm vùng khoá trong `so_thu_chi.js` (`ONE`, `HOOK`, `stcMoi`, `stcBind`/`bindPage` phần chế độ một ca, `addPanel`/`caFix`, `addBtn`, `traUi`, `sortUi`, `partA`, `dsAct`). Tên export phải giữ: `stcBind, stcCatSelect, stcGap, stcMoi, stcPart, stcStyle, stcDuBind, stcDuBox, stcDuList, stcTlRow, stcGapOpen, stcLoadFor, tlPick, bindTlPick, tlPicked, stcSuaNgoai, nhomKho, perm`. Lớp CSS `.stc-*` giữ.
- Không ghi tên thật người nợ / nhân viên vào mã, bài thử, tài liệu (dùng tên trong `stc_fixture.js`).
- Tệp SQL: chạy lại nhiều lần không lỗi, vá bằng thay chữ như tệp 282, dòng cuối `insert into public.app_migrations(file) values ('283_so_thu_chi_gop.sql') on conflict (file) do nothing;`. Số tệp kiểm lại ngay trước khi chạy thật.
- Commit: tên `Tien Do <tiendo286@gmail.com>`, cuối thông điệp `Co-Authored-By: Claude <noreply@anthropic.com>`. `git add` từng tệp. Không đẩy `main`, không chạy SQL thật khi anh Tiến chưa bảo.
- Mọi bài thử Chrome chạy `role=chu`, `role=qlt`, `role=ql`, cả máy tính và `--phone` (390px), không tràn ngang.

## Review Focus

1. **Đường cũ còn trong thông báo / dấu trang** (`#/quan-ly/cong-no?p=…`, `#/quan-ly/chenh-lech` trơn, `so-thu-chi?tab=no`, `cot=lech`, `/cai-dat/nguoi-vay`): phải tới đúng khung, đúng quán, đúng tháng; không trang trắng. → bài ở Task 4, 5.
2. **Quản lý chỉ có quyền Đối soát mà chưa được giao quán ở Bảng phân công**: `app_stc_month` từ chối nhưng `app_cn_book` cho → tab Tổng vẫn hiện khung Ai còn nợ, các phần khác báo một dòng, không lỗi cả trang. → bài ở Task 5.
3. **Tháng nhiều khoản** (LHP tháng 11 ~350 dòng) khi mở sẵn: trang không treo, không tràn 390px. → bài ở Task 3 (dựng thêm 300 khoản giả).
4. **Lọc chồng nhau** (ô Loại `cot=` + Nợ của ai + Chênh lệch + tìm + TM/CK): kết quả là giao các điều kiện, dòng "Đang lọc" có nút ✕ cho từng cái, Bỏ lọc xoá hết. → bài ở Task 1 (hàm thuần) và Task 3.
5. **Bấm nút rồi trang vẽ lại** (Thu nợ, Duyệt chênh lệch, Trừ lương ở tab Tổng): sau khi lưu vẫn đứng đúng khung đang làm (không nhảy về đầu trang), khung người nợ đang mở vẫn mở. → bài ở Task 4, 5.

---

### Task 1: Hàm thuần — lọc Nợ của ai / Chênh lệch, nhóm người nợ, lớp màu

**Files:**
- Modify: `docs/js/so_thu_chi_tinh.js` (gần `LOC_EMPTY` dòng 332, `filterItems` dòng 350)
- Test: `kiem_tra/so_thu_chi_gop_tinh.mjs` (mới)

**Interfaces:**
- Produces:
  - `LOC_EMPTY` thêm 2 khoá: `{ q, src, type, cat, st, no: '', cl: '' }` (`parseLoc` / `locStr` tự nhận).
  - `noGroupOf(x, people) -> { g: 'khach'|'kho'|'chu'|'khac', who: string }` — `who` lấy như `noWho` (đã có), `g` = `people` cùng tên (so `trim().toLowerCase()`) có `grp`; không thấy → `'kho'` nếu who là "Kho tổng", còn lại `'khach'`.
  - `filterItems(items, f, ctx)` nhận thêm `ctx.people`: `f.no` = `'g:khach'|'g:kho'|'g:chu'|'g:khac'|'p:<tên>'` → chỉ giữ khoản `col === 'no'` khớp nhóm / tên; `f.cl` = `'con'` (col `lech` và status có "Chờ") | `'xong'` (col `lech`, status không có "Chờ").
  - `kindCls(book, col) -> 'k-thu'|'k-chi'|'k-lc'|'k-cho'|'k-tra'|'k-lech'` — thu: `dt`/`khac` → `k-thu`, `no` → `k-tra`; chi: `chi` → `k-chi`, `no` → `k-cho`; `lc` → `k-lc`; `lech` → `k-lech`.

- [ ] **Step 1: Viết bài thử `kiem_tra/so_thu_chi_gop_tinh.mjs`** (khuôn như `kiem_tra/chenh_lech_tinh.mjs`: `ok(c, m)` ném lỗi, in số ý đạt)

```js
import { filterItems, noGroupOf, kindCls, parseLoc, locStr } from '../docs/js/so_thu_chi_tinh.js';
const people = [{ name: 'Kho Tổng', grp: 'kho' }, { name: 'Anh Dũng', grp: 'khac' }, { name: 'Bàn 5', grp: 'khach' }];
const it = (o) => ({ void: false, book: 'chi', col: 'no', amount: 1000, title: '', ...o });
ok(noGroupOf(it({ who: 'anh dũng ' }), people).g === 'khac', 'nhóm theo tên, bỏ hoa / khoảng trắng');
ok(noGroupOf(it({ who: 'Khách lạ' }), people).g === 'khach', 'không có trong danh sách → khách');
ok(noGroupOf(it({ title: 'Trả hộ Kho tổng 01/11' }), people).g === 'kho', 'Trả hộ Kho tổng → kho');
const xs = [it({ who: 'Anh Dũng' }), it({ who: 'Bàn 5' }), it({ col: 'chi', who: 'Anh Dũng' }), it({ col: 'lech', status: 'Chờ xử lý' }), it({ col: 'lech', status: 'Đã trừ lương' })];
ok(filterItems(xs, { ...parseLoc(''), no: 'g:khac' }, { people }).length === 1, 'lọc nhóm chỉ lấy cột no');
ok(filterItems(xs, { ...parseLoc(''), no: 'p:anh dũng' }, { people }).length === 1, 'lọc theo tên');
ok(filterItems(xs, { ...parseLoc(''), cl: 'con' }, { people }).length === 1 && filterItems(xs, { ...parseLoc(''), cl: 'xong' }, { people }).length === 1, 'lọc chênh lệch còn / xong');
ok(filterItems(xs, { ...parseLoc(''), no: 'g:khac', q: 'zzz' }, { people }).length === 0, 'lọc chồng = giao điều kiện');
ok(parseLoc(locStr({ ...parseLoc(''), no: 'p:Anh Dũng', cl: 'con' })).no === 'p:Anh Dũng', 'no / cl đi qua đường dẫn');
ok(kindCls('thu', 'no') === 'k-tra' && kindCls('chi', 'no') === 'k-cho' && kindCls('thu', 'dt') === 'k-thu' && kindCls('chi', 'lc') === 'k-lc' && kindCls('chi', 'lech') === 'k-lech', 'lớp màu theo sổ + cột');
```

- [ ] **Step 2: Chạy, thấy hỏng** — `jsc -m kiem_tra/so_thu_chi_gop_tinh.mjs` → lỗi "noGroupOf" không có.
- [ ] **Step 3: Viết 3 hàm + 2 khoá lọc trong `docs/js/so_thu_chi_tinh.js`** (`noWho` đã có — dùng lại, không chép).
- [ ] **Step 4: Chạy lại đạt; chạy luôn các bài thuần cũ** `for f in kiem_tra/so_thu_chi_tinh*.mjs kiem_tra/no_theo_nguoi.mjs kiem_tra/chenh_lech_tinh.mjs; do jsc -m $f || echo HONG $f; done` → không có dòng HONG.
- [ ] **Step 5: Commit** — `Sổ thu chi gộp: hàm lọc Nợ của ai / Chênh lệch, lớp màu theo loại`.

### Task 2: Máy chủ — tệp 283 thêm `chot_tien`, `ct_can` vào `app_stc_month`

**Files:**
- Create: `supabase/283_so_thu_chi_gop.sql`
- Create: `kiem_tra/so_thu_chi_gop_283_cuc_bo.sql` (chạy trên CSDL cục bộ như các `*_cuc_bo.sql` khác)
- Modify: `kiem_tra/trinh_duyet/stc_gia.js` (hàm giả `app_stc_month` trả 2 trường; biến thử `window.__CHOT_TIEN`)

**Interfaces:**
- Produces: `app_stc_month(...)` trả thêm `chot_tien: { by: text, at: text } | null` (từ `fin_money_closes` đúng quán + tháng) và `ct_can: boolean` (= `app__fin_can(<quán>)` của người đang xem; Quỹ ngoài → `false`).

- [ ] **Step 1: Viết bài cục bộ** — 3 ý: chưa Chốt tiền → `chot_tien` null; có dòng `fin_money_closes` → `chot_tien.by` khác rỗng; quản lý không có trong `fin_branch_managers` → `ct_can = false`, Chủ → `true`; chạy tệp 283 hai lần không lỗi.
- [ ] **Step 2: Chạy bài cục bộ trước khi có tệp → hỏng** (thiếu khoá).
- [ ] **Step 3: Viết tệp 283** — lấy định nghĩa đang chạy bằng `pg_get_functiondef('public.app_stc_month'::regproc)`, chèn 2 khoá vào `jsonb_build_object` kết quả bằng `replace(...)`, bỏ qua nếu đã có `'chot_tien'`, `raise exception` nếu không thấy đoạn gốc (khuôn `pg_temp.va282` ở `supabase/282_chot_thang_mot_trang.sql`). Giữ `security definer`, quyền như cũ.
- [ ] **Step 4: Chạy bài cục bộ đạt.** Viết sẵn kịch bản chạy thử tự hoàn tác trên máy thật (khuôn `<scratchpad>/thu282.py`): đọc `app_stc_month` 5 quán tháng 11 với tư cách Chủ trước – sau, báo khoá nào khác. **Không chạy thật ở bước này.**
- [ ] **Step 5: Sửa `stc_gia.js`** cho trả `chot_tien` (theo `window.__CHOT_TIEN`) và `ct_can` (`role` chu / qlt → true, ql → `window.__CT_CAN === true`).
- [ ] **Step 6: Commit** — `Tệp 283: Sổ thu chi biết tháng đã Chốt tiền và người xem có được giao Chốt tháng`.

### Task 3: Tab Thu / Chi — 3 tab, mở sẵn, ai ghi, màu, lọc Nợ của ai / Chênh lệch, `ngay=`

**Files:**
- Modify: `docs/js/pages/so_thu_chi.js` — `TABS` (dòng 21), `render` (dòng 90–137), `OPEN_D`/`OPEN_C` (38), `bookCard` (1165), `bookFlat` (1139), `filterBar` (1095), `locRow`, `itemRow` gọi với `who: true` ở chế độ trang, `STYLE` (lớp `.k-*`)
- Create: `kiem_tra/trinh_duyet/flow_stc_gop.js` (bài mới, phần A); thêm vào dòng `cp` của `chuan_bi.sh`
- Modify (chỉ lại chỗ tìm, giữ nội dung kiểm): `flow_stc1.js`, `flow_stc2.js`, `flow_stc12.js`, `flow_tabno.js` và mọi bài `grep -l "stc-all\|Sổ thu\|Sổ chi\|tab=no" kiem_tra/trinh_duyet/flow_*.js` còn hỏng

**Interfaces:**
- Consumes: `kindCls`, `noGroupOf`, khoá lọc `no` / `cl` (Task 1).
- Produces: `TABS = [['tong','Tổng'],['thu','Thu'],['chi','Chi']]`; `params.tab === 'no'` → `go()` sang `tab=tong&xem=no` giữ `cn`, `thang`, `p`, `g`, `qua`; `params.cot === 'lech'` với `tab=thu|chi` vẫn chạy như cũ. `P.ngay` (từ `params.ngay`, dạng `YYYY-MM-DD`). Mỗi dòng ngày của sổ có `data-ngay="<YYYY-MM-DD>"`.

- [ ] **Step 1: Viết `flow_stc_gop.js` phần A** (khuôn `flow_tabno.js`: `ok(c, m)`, `go(h, sel)`, `fits()`), các ý:
  - `$$('.stc-tabs a').map(tx)` đúng `['Tổng','Thu','Chi']`; Quỹ ngoài (`role=chu`, `cn=ngoai`) cũng 3 tab.
  - `go(U+'&tab=no')` → hash có `tab=tong` và `xem=no`.
  - `tab=chi`: không bấm gì mà `$$('.stc-day.open').length === $$('.stc-day').length` và có `.stc-it`; mỗi `.stc-it:not(.void)` có `.stc-who`… chỉ với khoản `src === 'move'` (như `itemRow` hôm nay); nút "Thu gọn" bấm thì `.stc-day.open` = 0.
  - Màu: nhãn `.stc-tag` của khoản Cho nợ ở tab Chi có lớp `k-cho`, Thu nợ ở tab Thu có `k-tra`; `getComputedStyle` màu chữ `.stc-amt` của hai lớp khác nhau.
  - Lọc: chọn `select[data-lf="no"]` = `p:Anh Dũng` ở tab Chi → chỉ còn khoản Cho nợ của Anh Dũng (2 khoản trong `stc_fixture.js`), dòng "Đang lọc" có chip ✕; thêm `cl:con` → 0 khoản (giao điều kiện); Bỏ lọc → về sổ ngày mở sẵn.
  - `&ngay=2026-11-18&tab=chi` → `[data-ngay="2026-11-18"]` nằm trong khung nhìn (`getBoundingClientRect().top` trong `[0, innerHeight]`).
  - `&ngay=2026-11-18&pm=ck&tab=tong` (đường Chốt tháng › lệch ngân hàng gửi) → bảng "Tồn quỹ theo ngày" đang ở Chuyển khoản, dòng 18/11 có `.stc-hl` và nằm trong khung nhìn.
  - Tháng nhiều khoản: `window.__STC_NHIEU = 300` (bài tự bật trước khi vào trang; `stc_gia.js` sinh thêm 300 khoản ngoài ca) → trang vẽ xong dưới 3 giây, `fits()`.
  - `fits('thu')`, `fits('chi')`.
- [ ] **Step 2: Chạy, thấy hỏng** — `bash kiem_tra/trinh_duyet/chuan_bi.sh <dir>` rồi `/Users/tiendo/milano-pg/pwv/bin/python kiem_tra/trinh_duyet/chay_pw.py <dir> "role=chu&script=flow_stc_gop" --timeout 300`.
- [ ] **Step 3: Sửa `so_thu_chi.js`:** `TABS`; chuyển hướng `tab=no`; tên tab; chế độ trang mặc định mở hết (lần đầu vào một tháng/quán: điền `OPEN_D`/`OPEN_C` từ `dayTree` như nút `.stc-all` đang làm; "Thu gọn" ghi một cờ phiên để không tự mở lại); `itemRow(..., { who: true })` ở chế độ trang (không đụng chế độ một ca); thêm `kindCls` vào nhãn và số tiền; ô tổng đầu tab tô màu theo lớp; `filterBar` thêm 2 ô chọn `data-lf="no"` (Tất cả · Khách · Kho tổng · Chủ · Người nhà / quen · từng người trong `D.people` không phải khách) và `data-lf="cl"` (Tất cả · Còn chưa xử lý · Đã xử lý); `filterItems` gọi với `ctx.people = D.people`; `locRow` hiện tên cho `no`/`cl`; `data-ngay` + cuộn khi có `P.ngay` (cả dòng `.stc-dd` của Tồn quỹ theo ngày ở tab Tổng, tô `.stc-hl`).
- [ ] **Step 4: Chạy `flow_stc_gop` đạt** cả 3 vai × 2 khung; sửa chỗ tìm của các bài cũ còn hỏng (không đổi điều chúng kiểm) cho tới khi đạt.
- [ ] **Step 5: Commit** — `Sổ thu chi: 3 tab Tổng · Thu · Chi, sổ mở sẵn từng khoản, màu theo loại, lọc Nợ của ai / Chênh lệch`.

### Task 4: Tab Tổng — khung Chênh lệch tiền từng ca; trang Chênh lệch chỉ còn chuyển hướng

**Files:**
- Create: `docs/js/chenh_lech_khoi.js`
- Modify: `docs/js/pages/chenh_lech.js` (chỉ còn `render` chuyển hướng), `docs/js/pages/so_thu_chi.js` (`tongPage` dòng 1284: chèn khung, đổi nút `lech` của Việc cần làm), `docs/js/pages/cho_duyet.js` (đường của mục `qc` / `ghep`)
- Test: `flow_stc_gop.js` phần B; chỉ lại `flow_cl.js`, `flow_tl238.js`, `flow_cl272.js` nếu đụng

**Interfaces:**
- Consumes: `gapRows, summary, filterRows, sortRows, CL_ST, waitingCas` (`chenh_lech_tinh.js`); `stcGapOpen`, `stcDuBox`, `stcDuBind` (`so_thu_chi.js`).
- Produces:
  - `lechKhoi(D, { owner: boolean }) -> html` — khung `<section id="stc-lech">`; mỗi dòng có `data-lech="<ca_id>|<pm>"`. Lọc giữ trong biến của tệp (như `F` của `chenh_lech.js`), mặc định "Còn chênh lệch" khi có, không có thì "Tất cả".
  - `lechBind(root, D, rerender: () => Promise<void>)` — gắn lọc, Xử lý / Xem · sửa (`stcGapOpen(D, id, P.thang, …)`), Duyệt / Từ chối (`app_stc_gap_approve`, chỉ khi `D.owner`), hộp dư (`stcDuBind`).
  - Đường `/quan-ly/chenh-lech?thang=&cn=` → `/quan-ly/so-thu-chi?tab=tong&thang=&cn=&xem=lech`; thiếu `cn` hoặc `cn=all` → bỏ `cn` (Sổ thu chi tự lấy quán nhớ `tcBranch`). Thêm `ca=<id>` nếu có → cuộn tới dòng đó.
  - `params.xem === 'lech'` (và `ca`) ở `so_thu_chi.js` → sau khi vẽ, cuộn tới `#stc-lech` / `[data-lech^="<ca>|"]` và nháy nền (`.stc-hl`, 1,5 giây).

- [ ] **Step 1: Viết phần B của `flow_stc_gop.js`**:
  - tab Tổng (`cn=1`, tháng 11) có `#stc-lech`, 5 ô số đúng như trang cũ (so con số với `summary(gapRows(D))` — lấy số mong đợi từ dữ liệu `stc_fixture.js`: chép từ kết quả trang cũ chạy trên bản `origin/main`), có ô "Tổng dư" và nút lọc "Chỉ dư".
  - Việc cần làm: mục `[data-kind="lech"]` có nút chữ "Xử lý ↓"; bấm → `#stc-lech` trong khung nhìn và một dòng `.stc-hl`.
  - `role=chu` có nút Duyệt / Từ chối trên dòng chờ Chủ (`window.__GAPWAIT` như `flow_tl238`); `role=ql` không có.
  - Bấm Xử lý → hộp `gapDialog` mở; đóng / lưu xong vẫn ở `#stc-lech` (`scrollY` không về 0).
  - Đường cũ: `#/quan-ly/chenh-lech?thang=2026-11&cn=1` → hash có `so-thu-chi`, `tab=tong`, `xem=lech`; `#/quan-ly/chenh-lech` trơn → vẫn vào Sổ thu chi, không lỗi.
  - Quỹ ngoài: không có `#stc-lech`.
  - `fits('tong')`.
- [ ] **Step 2: Chạy, thấy hỏng.**
- [ ] **Step 3: Tạo `chenh_lech_khoi.js`** bằng cách dời phần thân của `chenh_lech.js` (ô số, lọc, bảng / thẻ, hộp dư, dòng `#cl-chua`), bỏ cột "Cơ sở" và chọn cơ sở; giữ CSS `.cl-*` đi theo khung. `tongPage` chèn `lechKhoi` dưới Việc cần làm (không có ở Quỹ ngoài); `bindPage` (phần chế độ trang) gọi `lechBind`. Nút `lech` của Việc cần làm thành `<button data-golech="<ca_id>|<pm>">Xử lý ↓</button>`. `chenh_lech.js` còn `perm` + `render` gọi `go(...)`. `cho_duyet.js`: mục có `link === '#/quan-ly/chenh-lech'` → dựng `so-thu-chi?tab=tong&xem=lech&cn=<id theo mã quán từ catalog()>&thang=<date.slice(0,7)>`.
- [ ] **Step 4: Chạy phần B đạt** 3 vai × 2 khung; chạy lại `flow_cl`, `flow_tl238` (đã chỉ lại chỗ tìm) đạt.
- [ ] **Step 5: Commit** — `Sổ thu chi: khung Chênh lệch tiền từng ca ở tab Tổng, trang Chênh lệch chuyển hướng`.

### Task 5: Tab Tổng — khung "Ai còn nợ" nhận tab Nợ cũ + trang Công nợ

**Files:**
- Create: `docs/js/cong_no_khoi.js`
- Modify: `docs/js/pages/cong_no.js` (chỉ còn chuyển hướng; giữ export `GRP`, `GRP_SHORT`, `dispName` nếu tệp khác còn nhập — `grep -rn "from './pages/cong_no\|cong_no.js" docs/js`), `docs/js/pages/so_thu_chi.js` (`tongPage`: bỏ `debtBox2` nhỏ, chèn khung; `render`: nạp thêm `app_cn_book`; xoá `noPage` khi không còn ai gọi), `docs/js/app.js` (dòng 408 `/cai-dat/nguoi-vay`), `docs/js/pages/chot_thang.js:78`, `docs/js/cv_chung.js:49`
- Test: `flow_stc_gop.js` phần C; chỉ lại `flow_cn95.js`, `flow_nhom64.js`, `flow_ct242.js`, `flow_cvno.js`, `flow_cu152.js`, `flow_tabno.js`, `flow_cn.js`

**Interfaces:**
- Consumes: `tlPick`, `bindTlPick`, `tlPicked` (`so_thu_chi.js`); `noTheoNguoi(D.items, D.open_debts)` cho dòng "Cho nợ / Đã thu nợ tháng này".
- Produces:
  - `noKhoi(B, D, { p, g, qua, isChu }) -> html` — `<section id="stc-no">`. `B` = kết quả `app_cn_book` (có thể `null` → khung báo một dòng "Không xem được công nợ quán này"). `D` có thể `null` (khi `app_stc_month` từ chối) → bỏ dòng số tháng. `p` có → vẽ trang một người trong khung (nút "‹ Tất cả người nợ").
  - `noBind(root, B, D, { cn, rerender })` — gắn: Thu nợ (`app_stc_collect`, hộp ngày / TM–CK / số tiền / lý do khi khác số nợ — như `collectDialog` hôm nay), Trừ lương (`app_cn_tl_xem` → `tlPick` → `app_cn_tl`), Huỷ trừ lương (`app_cn_tl_huy`), Quán chịu / Huỷ (chỉ `isChu`), Sửa số / Xoá (`app_cn_debt_fix`, khi `can_fix`), Bỏ đã thu (`app_cn_debt_uncollect`, khi `can_unthu`), Thu một lần nhiều khoản (`app_cn_collect_many`), + Ghi nợ (`app_cn_debt_save`, đủ ô như `cong_no.js` hôm nay gồm "lấy tiền quỹ"), Sửa tên / SĐT / nhóm (`app_cn_person_save`), 👥 Người nợ (`peopleDialog` đang có). Nút sửa theo `B.can_edit` / `r.can_fix` / `r.can_tl` như `cong_no.js`.
  - Tham số `g`, `qua`, `p`, `xem=no` ở `so-thu-chi?tab=tong`; `/quan-ly/cong-no?…` → `/quan-ly/so-thu-chi?tab=tong&xem=no&…` (giữ `cn`, `g`, `qua`, `p`); `/cai-dat/nguoi-vay` → như trên.
  - Khi `app_stc_month` từ chối nhưng `app_cn_book` được: `render` vẫn trả trang (đầu trang + tab Tổng chỉ có khung Ai còn nợ + dòng "Anh / chị chưa được giao quán này ở Bảng phân công — chỉ xem được công nợ"); tab Thu / Chi hiện đúng dòng đó.

- [ ] **Step 1: Viết phần C của `flow_stc_gop.js`**:
  - tab Tổng có `#stc-no`, không còn khung nhỏ `.stc-debts`; có nút "+ Ghi nợ", "👥 Người nợ"; chip nhóm (Tất cả · Khách · Kho tổng · Chủ · Người nhà / quen) với số còn nợ; hộp "khách nợ quá 7 ngày" khi có; ô tìm theo tên lẫn số điện thoại.
  - Khách: mỗi khoản một dòng có "Thu nợ", "Trừ lương" (khi `can_tl`), "Quán chịu" chỉ `role=chu`.
  - Bấm Thu nợ → hộp mở, lưu → máy chủ giả nhận `app_stc_collect` với `p_debt` đúng; trang vẽ lại vẫn ở `#stc-no` (không về đầu trang).
  - Người nội bộ: bấm tên → trang một người (`p=` trong hash) có "Thu một lần nhiều khoản", "Sửa tên / SĐT / nhóm", "Đã trả"; nút "‹ Tất cả người nợ" về danh sách.
  - Đường cũ: `#/quan-ly/cong-no?cn=1&p=<key>` → `so-thu-chi`, `tab=tong`, `p=<key>`, khung một người hiện; `#/cai-dat/nguoi-vay` → `#stc-no`.
  - Quyền: `role=ql&noassign=1` (máy chủ giả: `app_stc_month` từ chối, `app_cn_book` cho) → trang không lỗi, có `#stc-no`, có dòng "chưa được giao quán".
  - Menu không còn "Công nợ" (đã bỏ ở Task 6 — ý này kiểm ở Task 6).
  - `fits('tong')`.
- [ ] **Step 2: Chạy, thấy hỏng.**
- [ ] **Step 3: Tạo `cong_no_khoi.js`** bằng cách dời phần thân `cong_no.js` (danh sách người, `line`, trang một người, các hộp thoại) và đổi "Đã thu" (`app_cn_debt_collect` của `cho_vay.js`) thành "Thu nợ" (`app_stc_collect`). `render` của `so_thu_chi.js` (chế độ trang, tab Tổng, không Quỹ ngoài) nạp `app_cn_book` song song với `load()` (`Promise.allSettled`), giữ vị trí cuộn khi vẽ lại (lưu `scrollY` + id khung trước `rerender`).
- [ ] **Step 4: Chạy phần C đạt** 3 vai × 2 khung; các bài cũ đã chỉ lại đạt.
- [ ] **Step 5: Commit** — `Sổ thu chi: khung Ai còn nợ ở tab Tổng gộp tab Nợ + trang Công nợ, đường cũ chuyển hướng`.

### Task 6: Tab Tổng gọn — thanh nhảy nhanh, dòng Chốt tiền, "Chọn mục ›", bỏ menu, bỏ mã chết

**Files:**
- Modify: `docs/js/pages/so_thu_chi.js` (`tongPage`, `todoItems` chỗ gọi, `render` đầu trang), `docs/js/so_thu_chi_tinh.js` (`todoItems`: tách mục `cat` của khoản trong ca / ngoài ca), `docs/js/app.js:21` (`HUBS`), `docs/js/app.js:102-103` (route giữ để chuyển hướng)
- Test: `flow_stc_gop.js` phần D; `kiem_tra/so_thu_chi_gop_tinh.mjs` thêm ý `todoItems`

**Interfaces:**
- Consumes: `D.chot_tien`, `D.ct_can` (Task 2).
- Produces:
  - Thanh `<nav class="stc-jump">` đầu tab Tổng (không ở Quỹ ngoài): 4 nút `data-jump="stc-todo|stc-lech|stc-no|stc-tong"`, bấm cuộn tới khung.
  - Đầu trang khi `D.chot_tien`: `<div class="alert info stc-chottien">Tháng đã Chốt tiền · <by> · <at> · chỉ Chủ sửa phần tiền của tháng này</div>`. Không ẩn nút nào (spec §5.5.3).
  - `todoItems` trả mục `cat` có `ref.ca_id`; ở `tongPage`: khoản trong ca → `D.ct_can` ? `<a href="#/quan-ly/chot-thang?cn=<cn>&thang=<thang>#ct-s-khong">Chọn mục ›</a>` : `<a href="${caHref(ca_id)}">Mở ca ›</a>`; khoản ngoài ca → `tab=chi&loc=st:todo` (chọn mục ngay trên dòng như cũ). Nếu Chốt tháng không đọc `#ct-s-khong` trong hash thì thêm tham số `xem=khong` và cho `chot_thang.js` cuộn tới khung đó.
  - `HUBS` nhóm "Quản lý ca" chỉ còn Chốt ca · Sổ thu chi.
  - Bỏ ở chế độ trang: nút "+ Thêm phiếu" luôn khoá ở Quỹ ngoài (giữ "+ Thêm khoản ngoài"), lựa chọn lọc `fin` / `open`, đoạn vẽ khoản treo (`treoAct` và chỗ gọi). Không xoá hàm còn tệp khác nhập (`grep -rn "<tên>" docs/js` trước khi xoá).

- [ ] **Step 1: Viết phần D của `flow_stc_gop.js`** — 4 nút nhảy, bấm "Ai còn nợ" → `#stc-no` trong khung nhìn; `window.__CHOT_TIEN = { by: 'Chủ', at: '01/12 08:00' }` → có `.stc-chottien`, nút Sửa / Xoá vẫn còn; menu (máy tính: thanh bên; điện thoại: MENU) không có chữ "Công nợ", "Chênh lệch tiền"; mục Chưa phân loại của khoản trong ca: `role=chu` có "Chọn mục ›" dẫn `chot-thang`, `role=ql` (không `__CT_CAN`) có "Mở ca ›"; Quỹ ngoài không có "+ Thêm phiếu" khoá; `fits()`.
- [ ] **Step 2: Thêm ý vào `so_thu_chi_gop_tinh.mjs`**: `todoItems` với một khoản chi trong ca chưa chọn mục và một khoản ngoài ca → hai mục `cat`, `ref.ca_id` đúng. Chạy → hỏng.
- [ ] **Step 3: Sửa mã** theo Interfaces.
- [ ] **Step 4: Chạy bài thuần + phần D đạt** 3 vai × 2 khung.
- [ ] **Step 5: Commit** — `Sổ thu chi: thanh nhảy nhanh, báo Chốt tiền, Chọn mục dẫn Chốt tháng, bỏ 2 mục menu và nút không bấm được`.

### Task 7: Chạy đủ bài thử, ghi tài liệu, chuẩn bị đưa lên

**Files:**
- Modify: `kiem_tra/trinh_duyet/README.md` (dòng đầu cho `flow_stc_gop`), `kiem_tra/trinh_duyet/chuan_bi.sh`, `tai_lieu/TINH_NANG_DA_CHOT.md` (mục Sổ thu chi / Công nợ / Chênh lệch — tìm bằng `grep -n "^#" tai_lieu/TINH_NANG_DA_CHOT.md`), `tai_lieu/BAN_GIAO.md`
- Create: `work/pr_so-thu-chi-gop.md` trong thư mục chính (không đưa git) — nội dung PR 5 mục

- [ ] **Step 1: Bộ vùng khoá** (đụng `so_thu_chi.js`): `flow_ql_tu_ds`, `flow_stc6`, `flow_stc7`, `flow_dsca`, `flow_dsgate` (cả `role=ql&noassign=1`), `flow_dsm1`, `flow_dsm2`, `flow_dsm3` — `role=chu|qlt|ql` × máy tính + `--phone`. Tất cả đạt.
- [ ] **Step 2: Mọi bài có đụng Sổ thu chi / Công nợ / Chênh lệch / Chốt tháng**: `grep -l "so-thu-chi\|cong-no\|chenh-lech\|stc-\|cn-wrap\|cl-page" kiem_tra/trinh_duyet/flow_*.js` — chạy hết, 3 vai × 2 khung. Bài nào hỏng thì dựng bản `origin/main` (`git archive origin/main docs | tar -x -C <goc>` + `chuan_bi.sh <goc>`) chạy cùng bài: hỏng giống nhau = hỏng sẵn (ghi vào BAN_GIAO), khác = sửa.
- [ ] **Step 3: Bài thuần**: `for f in kiem_tra/*.mjs; do jsc -m $f >/dev/null || echo HONG $f; done` — không có HONG mới so với `origin/main`.
- [ ] **Step 4: Soát tên thật** trong mọi tệp đổi và thông điệp commit (danh sách tên lấy từ máy chủ như bài học "Soát tên thật trước khi đẩy"); soát không có `sbp_`, khoá bí mật.
- [ ] **Step 5: Ghi tài liệu** (TINH_NANG_DA_CHOT đúng mục: 3 tab, khung Chênh lệch / Ai còn nợ ở Tổng, lọc, màu, đường cũ, tệp 283 "chưa chạy"; BAN_GIAO: việc đang ở đâu, bài hỏng sẵn), commit.
- [ ] **Step 6: Báo anh Tiến, chờ anh bảo đưa lên.** Khi anh bảo: `git fetch`; `select file from app_migrations order by 1 desc limit 3` (số 283 còn trống thì giữ, không thì đổi số + tên trong tệp); chạy thử tự hoàn tác tệp 283 trên máy thật → báo số trước – sau → anh duyệt → chạy thật (ngoài giờ đông); ghép lên `origin/main` mới nhất, chạy lại `flow_stc_gop` + bộ vùng khoá; tăng `docs/version.json` = bản của `origin/main` + 1 và mọi `?v=`; đẩy `main`; ghi `app_releases` (`on conflict do nothing`); ~7 phút sau mở web thật kiểm tab Tổng / Thu / Chi một quán.
