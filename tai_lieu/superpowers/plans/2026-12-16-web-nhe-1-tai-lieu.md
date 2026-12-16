# Web nhẹ khi sửa — Phần 1: gọn tài liệu bàn giao — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sổ bàn giao và sổ luật đọc nhanh hơn ở đầu mỗi phiên mà không mất một dòng ghi chép nào.

**Architecture:** Chuyển NGUYÊN VĂN phần cũ sang `tai_lieu/luu_tru/` (không xoá, không viết lại); sổ chính giữ phần mới + chỉ dẫn tìm lưu trữ. Một bài kiểm "không mất dòng" so tệp cũ với (tệp mới + lưu trữ) theo đa tập dòng.

**Tech Stack:** Markdown, Python 3 (script tách + kiểm, để ở scratchpad — không vào kho).

**Spec:** `tai_lieu/superpowers/specs/2026-12-16-web-nhe-khi-sua-design.md` (mục 1).

## Global Constraints
- Không xoá ghi chép nào: mọi dòng của tệp cũ phải có trong (tệp mới ∪ lưu trữ) đúng số lần (trừ dòng trống và các dòng tiêu đề / chỉ dẫn mới thêm).
- Không viết lại nội dung cũ; chỉ thêm dòng chỉ dẫn mới.
- Không đụng `docs/` (không tăng số bản, không ghi `app_releases`).
- Kho công khai: không đưa tên nhân viên thật, mã bí mật vào dòng mới.
- Nhiều phiên AI cùng ghi sổ: `git fetch` + ghép lên `origin/main` ngay trước khi đẩy; xung đột thì giữ cả hai đoạn.

## Review Focus
1. Phiên khác thêm mục bàn giao trong lúc làm → khi ghép phải còn mục đó ở sổ mới (bài kiểm chạy lại sau khi ghép).
2. Dòng lặp (cùng chữ xuất hiện nhiều lần) → kiểm theo đa tập, không theo tập.
3. Mục có ngày mơ hồ ("09/12 (tiếp)", không ghi ngày) → xếp theo ngày gần nhất phía trên; không chắc thì giữ ở sổ chính.
4. Chỗ khác trỏ "xem BAN_GIAO mục …" tới mục đã chuyển → đầu sổ chính ghi rõ tìm ở lưu trữ.
5. Mục luật đã chuyển lưu trữ mà luật vẫn còn dùng → chỉ chuyển khi trang đã bỏ hẳn VÀ có mục mới thay; để lại dòng trỏ ở chỗ cũ.

---

### Task 1: Tách sổ bàn giao

**Files:**
- Create: `tai_lieu/luu_tru/BAN_GIAO_den_2026-12-08.md`
- Modify: `tai_lieu/BAN_GIAO.md`
- Test: scratchpad `kiem_luu_tru.py <cũ> <mới> <lưu trữ…>` (in "ĐẠT" / danh sách dòng thiếu; mã thoát 1 khi thiếu)

- [ ] **Step 1:** Viết `kiem_luu_tru.py`: đếm đa tập các dòng không trống của tệp cũ; trừ các dòng của tệp mới và các tệp lưu trữ; còn dòng nào (số lần > 0) → in ra và thoát 1.
- [ ] **Step 2:** Chạy trên tệp cũ với sổ hiện tại + tệp lưu trữ rỗng (chưa có) sau khi cắt thử → Expected: HỎNG (thiếu dòng) — chứng minh bài kiểm bắt được mất dòng.
- [ ] **Step 3:** Tách (ngưỡng **09/12/2026** — em tự quyết, xem dưới): giữ ở sổ chính dòng tiêu đề, khối chỉ dẫn mới (3 dòng: sổ ghi mới nhất trước; ghi chép trước 09/12 ở tệp lưu trữ; dài quá ~120 KB thì chuyển phần cũ hơn 1 tuần), các đoạn in đậm đầu sổ ngày ≥ 09/12, các mục `## dd/mm/yyyy` ngày ≥ 09/12 (giữ thứ tự cũ), và ba mục cuối "Việc còn mở" (thêm một dòng "ghi ~22/11 — kiểm lại trước khi làm"), "Tốc độ: công cụ và bài học", "Gợi ý chia việc". Mọi phần còn lại → tệp lưu trữ, giữ thứ tự, đầu tệp một dòng tiêu đề.
- [ ] **Step 4:** Chạy `kiem_luu_tru.py` → Expected: ĐẠT; sổ chính ≤ 120 KB.
- [ ] **Step 5:** Commit hai tệp.

Ruling (ngưỡng): thiết kế ghi "2 tuần" nhưng đo thấy giữ 2 tuần vẫn ~280 KB (chỉ bớt 25%); giữ 1 tuần (≥ 09/12) còn ~110 KB — đúng mục đích "đọc nhanh". Báo anh ở mục "Em đã tự quyết".

### Task 2: Sổ luật — mục lục + chuyển mục của trang đã bỏ

**Files:**
- Modify: `tai_lieu/TINH_NANG_DA_CHOT.md`
- Create (nếu có mục chuyển): `tai_lieu/luu_tru/TINH_NANG_TRANG_DA_BO.md`

- [ ] **Step 1:** Thêm `## Mục lục (16/12/2026)` ngay dưới khối đầu tệp: nhóm theo khu vực (Tiền · Lương · Ca & phiếu ca · Hàng hoá · Công việc & đào tạo · Nhân sự & quyền · Hệ thống); mỗi dòng = mã mục (vd `5l10`) hoặc mấy chữ đầu tiêu đề + tên ngắn. Không ghi số dòng (đổi khi sửa).
- [ ] **Step 2:** Chuyển sang lưu trữ CHỈ mục thoả cả hai: trang / tab đã bỏ hẳn (đường cũ chỉ còn chuyển hướng trong `docs/js/app.js`) VÀ có mục mới hơn nói rõ thay thế. Chỗ cũ để một dòng `## <mã>. <tên> — ĐÃ CHUYỂN LƯU TRỮ (trang đã bỏ; thay bằng mục <mã mới>)`. Không chắc → giữ nguyên. Ghi từng mục đã chuyển vào phần báo anh.
- [ ] **Step 3:** `kiem_luu_tru.py <cũ> <mới> <lưu trữ>` → Expected: ĐẠT (trừ dòng tiêu đề mới / dòng trỏ).
- [ ] **Step 4:** Commit.

Ruling (Task 2, 16/12): KHÔNG chuyển mục nào sang lưu trữ — dò từng mục ứng viên (5f, 5z, 5r7, 5r8, 5r9, 5r31, 5r33 …) thấy mục nào cũng lẫn luật còn dùng (vd 5r33 áp cả trang chốt ca của nhân viên, 5r8 có luật ghép ca thiếu / dư), mà chuyển hết cũng chỉ bớt ~4% tệp. Thay vào đó Mục lục ghi riêng dòng "Trang cũ đã bỏ" để phiên sau bỏ qua. Nếu sai: tệp vẫn ~564 KB, nhưng đã đọc theo Mục lục nên không chậm thêm.

### Task 3: Chỉ dẫn trong CLAUDE.md + đẩy lên

**Files:**
- Modify: `CLAUDE.md` (mục Kiến trúc: dòng sổ bàn giao + dòng sổ luật)

- [ ] **Step 1:** Dòng `tai_lieu/BAN_GIAO.md` thêm: ghi chép cũ ở `tai_lieu/luu_tru/` (tìm bằng grep); sổ dài quá ~120 KB thì chuyển phần cũ hơn 1 tuần sang lưu trữ, nguyên văn. Dòng `TINH_NANG_DA_CHOT.md` thêm: đọc Mục lục ở đầu tệp trước.
- [ ] **Step 2:** `git fetch` → ghép lên `origin/main` → chạy lại `kiem_luu_tru.py` (tệp cũ = bản `origin/main` vừa lấy) → Expected: ĐẠT.
- [ ] **Step 3:** Đẩy lên `main` (chỉ tài liệu) và báo anh ngắn.
