# Web nhẹ khi sửa — Phần 2: bài thử nhanh hơn — Kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Một lệnh tự chọn đúng các bài thử liên quan tới tệp vừa sửa (máy tính + 390px) để lúc đang sửa không phải chạy cả bộ lớn; bộ đầy đủ vùng khoá chạy một lần trước khi lên web.

**Architecture:** `kiem_tra/chon_bai_thu.py` tự dò từ chính mã (không có bảng tay phải giữ): đồ thị `import` trong `docs/js`, bảng đường → trang (`PAGES` trong `app.js`), và mỗi bài `flow_*.js` đi tới đường nào / nạp mô-đun nào / gọi hàm máy chủ nào / chạy vai nào (đầu tệp). Từ danh sách tệp đã sửa → các mô-đun bị ảnh hưởng (ngược chiều import) → trang → bài thử; bài `kiem_tra/*.mjs` chọn theo mô-đun chúng nạp. Tệp lõi (ui.js, sb.js, app.js, css…) chạm quá nhiều trang → báo "rộng", chọn bộ khói nhỏ + nhắc chạy bộ đầy đủ.

**Tech Stack:** Python 3 (thư viện chuẩn), `~/Milano_tien_ich/chay_thu.sh` có sẵn.

**Spec:** `tai_lieu/superpowers/specs/2026-12-16-web-nhe-khi-sua-design.md` (mục 2).

## Global Constraints
- Không đổi web người dùng thấy; không đổi máy chủ. Chỉ `kiem_tra/`, `CLAUDE.md`, `tai_lieu/`.
- Mỗi dòng danh sách đúng dạng `role=<vai>&confirm=1&script=<flow>` (như `~/Milano_tien_ich/ds_thu/*.txt`).
- Vai lấy từ đầu bài thử (8 dòng đầu, `role=a|b`, `(role=a, b)`); không ghi vai → `chu`. Chỉ nhận vai: chu, qlt, ql, nv, kt.
- Luật vùng khoá giữ nguyên: bộ đầy đủ (`ds_thu/vung_khoa_tien.txt`, `vung_khoa_luong.txt`) vẫn phải đạt MỘT lần trước khi lên web.

## Review Focus
1. Sửa mô-đun dùng chung vừa phải (vd `bln_may.js`) → phải chọn đủ mọi trang nạp nó, kể cả nạp gián tiếp.
2. Bài thử vào trang bằng đường có tham số (`#/x?thang=${m}`) → vẫn khớp trang.
3. Sửa giả lập máy chủ (`kiem_tra/trinh_duyet/*_gia.js`, `sb` giả) hoặc tệp SQL → chọn theo tên hàm `app_*` trong phần sửa.
4. Sửa chính một bài thử → bài đó phải được chọn.
5. Tệp lõi → không chọn cả 194 bài mà báo rộng + bộ khói.

---

### Task 1: Bộ chọn bài thử + bài kiểm của nó
**Files:** Create `kiem_tra/chon_bai_thu.py`, `kiem_tra/chon_bai_thu_test.py`
**Interfaces (Produces):**
- `do_import(goc: Path) -> dict[str, set[str]]` — mô-đun (đường tương đối từ gốc kho) → các mô-đun nó nạp (tĩnh + `import()` có chuỗi cố định; `pages/${mod}` của app.js bỏ qua).
- `trang_cua(goc) -> dict[str, str]` — đường (`/quan-ly/...`) → `docs/js/pages/<mod>.js`.
- `bai_thu(goc) -> dict[str, dict]` — tên flow → `{duong:set, mod:set, ham:set, vai:list}`.
- `chon(goc, sua: list[str], ham_sua: set[str] = set()) -> dict` — `{'dong': [str], 'node': [str], 'rong': bool, 'khoa': [str], 'ly_do': {flow: str}}`.
- Dòng lệnh: `python3 kiem_tra/chon_bai_thu.py [--tu <ref>] [--ghi <tệp>] [--chay] [tệp…]` — không nêu tệp thì lấy tệp khác `origin/main` (merge-base) + tệp đang sửa dở; `--chay` gọi `chay_thu.sh` với danh sách và chạy các bài node.
- [ ] Step 1: viết `chon_bai_thu_test.py` (kho giả nhỏ trong thư mục tạm: app.js có PAGES 2 trang, mô-đun dùng chung, 3 flow, 1 .mjs) — các ý: (a) sửa mô-đun chung → chọn flow của cả 2 trang, không chọn flow trang khác; (b) đường có `?thang=${m}` vẫn khớp; (c) vai `(role=qlt, ql)` → 3 dòng chu/qlt/ql; không ghi vai → chu; (d) sửa flow → chọn chính nó; (e) `ham_sua={'app_x'}` → chọn flow của trang gọi `app_x`; (f) tệp lõi → `rong=True`; (g) .mjs nạp mô-đun bị sửa → có trong `node`. Thêm 1 ý trên kho thật: sửa `docs/js/bln_tuan.js` → có `flow_ct310`, `flow_hrm_may`, không có `flow_stc6`.
- [ ] Step 2: chạy `python3 kiem_tra/chon_bai_thu_test.py` → HỎNG (chưa có mô-đun).
- [ ] Step 3: viết `chon_bai_thu.py`.
- [ ] Step 4: chạy lại → ĐẠT hết.
- [ ] Step 5: commit.

### Task 2: Bộ đầy đủ phải đạt hết
- [ ] Sửa / bỏ ý bài thử còn tìm trang đã xoá (vd `flow_ccd` ý 10 tìm trang Chênh lệch cũ) — chỉ sửa chỗ tìm trang, không nới điều kiện tiền / lương. Chạy `vung_khoa_luong.txt` + `vung_khoa_tien.txt` → đạt hết. Commit.

### Task 3: Luật + chỉ dẫn + đẩy lên
- [ ] CLAUDE.md (mục Kiểm tra + hai vùng khoá): lúc đang sửa chạy `python3 kiem_tra/chon_bai_thu.py --chay`; bộ đầy đủ vùng khoá chạy một lần trước khi lên web. Ghi `BAN_GIAO.md`, ghi nhớ công cụ. `git fetch`, ghép, đẩy main (chỉ kiểm tra + tài liệu, web không đổi).
