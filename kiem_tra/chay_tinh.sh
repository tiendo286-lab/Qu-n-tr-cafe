#!/bin/sh
# Chạy MỌI bài tính thuần kiem_tra/*.mjs (máy không có node → dùng jsc có sẵn của macOS). Có bài hỏng thì trả mã lỗi.
# 23/12/2026 (hạng mục 10): trước chỉ chạy 3 nhóm bài của Sổ thu chi; nay chạy hết, trừ bài cần thứ ngoài kho (BO_QUA).
# Bài viết kiểu node (console.log / process.exit): dòng import đầu tiên là './_dem_jsc.js' (tệp đệm dùng chung).
# Tính ĐẠT khi: jsc thoát mã 0, có chữ ĐẠT / đạt, và không in "HỎNG <số khác 0>" (vài bài in HỎNG mà không trả mã lỗi).
J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
cd "$(dirname "$0")/.." || exit 1
# Không chạy ở đây:
#   cong_viec_dao_tao_120 — cần node + thư viện PGlite (truyền đường dẫn khi chạy)
#   kiem_cong_viec_ui     — thư viện cho bài khác gọi, cần node + linkedom
#   doi_soat_moi_so_that  — cần dữ liệu thật ở kiem_tra/_tam (không vào git)
#   viec_dem_348          — cần số liệu lấy từ bản sao máy chủ ở kiem_tra/_tam (xem đầu viec_dem_348_lay.sql)
BO_QUA="cong_viec_dao_tao_120 kiem_cong_viec_ui doi_soat_moi_so_that viec_dem_348"
bad=0; n=0
for f in kiem_tra/*.mjs; do
  b=$(basename "$f" .mjs)
  case " $BO_QUA " in *" $b "*) echo "$f: BỎ QUA (lý do ở đầu chay_tinh.sh)"; continue ;; esac
  out=$("$J" -m "$f" 2>&1); rc=$?
  last=$(printf '%s\n' "$out" | tail -1)
  if [ "$rc" -eq 0 ] && printf '%s\n' "$out" | grep -Eq 'ĐẠT|đạt|Đạt' && ! printf '%s\n' "$out" | grep -Eq 'HỎNG [1-9]|[1-9][0-9]* HỎNG|KIỂM TRA THẤT BẠI'; then
    echo "$f: $last"; n=$((n + 1))
  else
    echo "$f: HỎNG — $last"; bad=1
  fi
done
if [ "$bad" = 1 ]; then echo "Bài tính: $n bài ĐẠT · CÓ BÀI HỎNG"; else echo "Bài tính: $n bài ĐẠT · 0 hỏng"; fi
exit $bad
