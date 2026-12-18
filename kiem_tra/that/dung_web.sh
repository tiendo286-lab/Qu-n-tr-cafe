#!/bin/bash
# Web thử trên Mac chạy bằng BẢN SAO số thật (không đụng máy chủ thật):
#   kiem_tra/that/dung_web.sh <thư mục web MỚI> <tên bản sao> [cổng=8942]
#   → web  http://127.0.0.1:<cổng>/index.html?vai=chu   (vai = chu | qlt | ql)
#   → cầu nối http://127.0.0.1:<cổng+1>/rpc/<app_*>   (cau_bs.py → milano_<tên>)
# Bản sao lấy bằng ~/Milano_tien_ich/ban_sao/lay.sh <tên>. Không bao giờ dùng bản gốc milano_goc.
set -u
W="${1:?cần thư mục web (thư mục mới hoặc thư mục web thử cũ)}"; T="${2:?cần tên bản sao, vd bln}"; C="${3:-8942}"
if [ "$T" = goc ]; then echo "Không chạy trên bản gốc milano_goc — lấy bản riêng: ~/Milano_tien_ich/ban_sao/lay.sh <tên>"; exit 2; fi
DB="milano_${T//[^a-zA-Z0-9_]/_}"
H="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$H/../.." && pwd)"
TI="$HOME/Milano_tien_ich"; B="$TI/pg17/bin"
PSQL=("$B/psql" -h 127.0.0.1 -p 54317 -U postgres -X -q -v ON_ERROR_STOP=1)
"$B/pg_ctl" -D "$TI/ban_sao/pgdata" status > /dev/null 2>&1 || "$B/pg_ctl" -D "$TI/ban_sao/pgdata" -l "$TI/ban_sao/pg.log" -w start > /dev/null
[ "$("${PSQL[@]}" -At -d postgres -c "select 1 from pg_database where datname = '$DB'")" = 1 ] || { echo "Chưa có $DB — chạy ~/Milano_tien_ich/ban_sao/lay.sh $T"; exit 1; }
if [ -e "$W" ] && [ -n "$(ls -A "$W" 2>/dev/null)" ] && [ ! -e "$W/.web_thu" ]; then echo "Thư mục $W có tệp lạ — dùng thư mục mới"; exit 1; fi
mkdir -p "$W" && touch "$W/.web_thu"
rsync -a "$R/docs/" "$W/" || exit 1
V=$(grep -o "ds2.js?v=[0-9.]*" "$R/docs/js/sb.js" | head -1 | sed 's/.*?v=//')   # cùng số bản với các tệp khác → cùng một mô-đun
sed -E "s#\./(ds2|hoi_trung|het_phien)\.js'#./\1.js?v=$V'#g" "$H/sb_that.js" > "$W/js/sb.js" || exit 1
"${PSQL[@]}" -d "$DB" -f "$H/cau.sql" > /dev/null || { echo "Không cài được cầu nối vào $DB"; exit 1; }
python3 "$H/cau_bs.py" --db "$DB" --cong "$((C + 1))" --web "http://127.0.0.1:$C" --tinh "$W" --cong-tinh "$C" & CB=$!
trap 'kill $CB 2>/dev/null' EXIT
trap 'exit 0' INT TERM
echo "Web thử: http://127.0.0.1:$C/index.html?vai=chu   (bản sao $DB — số thật, chỉ trên máy này; Ctrl+C để tắt)"
wait
