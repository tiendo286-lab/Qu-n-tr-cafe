#!/bin/bash
# Bài thử tệp 295 (Quỹ kho — 2 việc nhỏ sau soát cuối, anh Tiến 08/12/2026) trên BẢN SAO máy chủ trên Mac — không đụng máy chủ thật.
# Dùng: kiem_tra/quy_kho_295_ban_sao.sh [tên bản, mặc định qk295]
#   1) lấy bản mới · 2) chạy tệp 294 (nếu bản gốc chưa có) · 3) chạy tệp 295 HAI lần · 4) chạy các ý thử. Có dòng HỎNG → mã 1.
set -u
D="$(cd "$(dirname "$0")/.." && pwd)"; T="${1:-qk295}"; BS=~/Milano_tien_ich/ban_sao
"$BS/lay.sh" "$T" --moi > /dev/null || exit 1
"$BS/sql_bs.sh" "$T" "$D/kiem_tra/quy_kho_294_truoc.sql" > /dev/null || exit 1
for F in "$D"/supabase/294_*.sql "$D"/supabase/295_*.sql; do
  [ -f "$F" ] || { echo "(chưa có $(basename "$F"))"; continue; }
  "$BS/sql_bs.sh" "$T" "$F" > /dev/null 2>&1 || { echo "HỎNG: chạy $(basename "$F") lỗi"; "$BS/sql_bs.sh" "$T" "$F" 2>&1 | grep -m3 ERROR; exit 1; }
  "$BS/sql_bs.sh" "$T" "$F" > /dev/null 2>&1 || { echo "HỎNG: chạy lại $(basename "$F") lỗi"; exit 1; }
done
O=$("$BS/sql_bs.sh" "$T" "$D/kiem_tra/quy_kho_295_ban_sao.sql" 2>&1)
echo "$O" | grep -E 'ĐẠT|HỎNG|ERROR' | sed 's/^.*NOTICE: *//'
d=$(echo "$O" | grep -c 'ĐẠT'); h=$(echo "$O" | grep -c -E 'HỎNG|ERROR')
echo "== ĐẠT $d · HỎNG $h"; [ "$h" = 0 ]
