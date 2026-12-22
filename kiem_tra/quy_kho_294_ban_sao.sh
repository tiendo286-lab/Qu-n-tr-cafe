#!/bin/bash
# Bài thử tệp 294 (Quỹ kho thiết kế lại, anh Tiến 08/12/2026) trên BẢN SAO máy chủ trên Mac — không đụng máy chủ thật.
# Dùng: kiem_tra/quy_kho_294_ban_sao.sh [tên bản, mặc định qk294]
#   1) lấy bản mới từ bản gốc · 2) chụp số trước (lãi, tồn quỹ) · 3) chạy tệp 294 HAI lần · 4) chạy các ý thử. Có dòng HỎNG → mã 1.
set -u
D="$(cd "$(dirname "$0")/.." && pwd)"; T="${1:-qk294}"; BS=~/Milano_tien_ich/ban_sao
"$BS/lay.sh" "$T" --moi > /dev/null || exit 1
"$BS/sql_bs.sh" "$T" "$D/kiem_tra/quy_kho_294_truoc.sql" > /dev/null || exit 1
F=$(ls "$D"/supabase/294_*.sql 2>/dev/null | head -1)
# 22/12: tệp 294 đã chạy thật (bản gốc chép từ máy thật đã có) → KHÔNG chạy lại: chạy lại sẽ đưa các hàm sửa sau (vd tệp 337) về bản 08/12, bài thử sai hàm
DA=$("$BS/sql_bs.sh" "$T" -c "select 'DA=' || count(*) from public.app_migrations where file = '$(basename "${F:-x}")'" 2>/dev/null | grep -o 'DA=[0-9]*' | cut -d= -f2)
if [ "${DA:-0}" != 0 ]; then echo "(tệp 294 đã chạy thật — thử trên hàm đang chạy)"
elif [ -n "$F" ]; then
  "$BS/sql_bs.sh" "$T" "$F" > /dev/null 2>&1 || { echo "HỎNG: chạy tệp 294 lần 1 lỗi"; "$BS/sql_bs.sh" "$T" "$F" 2>&1 | grep -m3 ERROR; exit 1; }
  "$BS/sql_bs.sh" "$T" "$F" > /dev/null 2>&1 || { echo "HỎNG: chạy tệp 294 lần 2 lỗi (không chạy lại được)"; exit 1; }
else echo "(chưa có tệp 294)"; fi
O=$("$BS/sql_bs.sh" "$T" "$D/kiem_tra/quy_kho_294_ban_sao.sql" 2>&1)
echo "$O" | grep -E 'ĐẠT|HỎNG|ERROR' | sed 's/^.*NOTICE: *//'
d=$(echo "$O" | grep -c 'ĐẠT'); h=$(echo "$O" | grep -c -E 'HỎNG|ERROR')
echo "== ĐẠT $d · HỎNG $h"; [ "$h" = 0 ]
