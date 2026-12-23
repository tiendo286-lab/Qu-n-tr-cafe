#!/bin/bash
# SAO LƯU MỖI ĐÊM ra Mac mini (anh Tiến chốt 23/12/2026): dữ liệu web + ảnh → ~/Milano_sao_luu/
#   du_lieu/<ngày_giờ>/milano.dump   : toàn bộ dữ liệu + cấu trúc + hàm (schema public, auth) — pg_dump dạng nén
#   du_lieu/<ngày_giờ>/storage.dump  : danh mục ảnh (storage.objects);  cron.dump : lịch việc tự chạy
#   anh/<kho>/<đường dẫn>            : ảnh, chỉ thêm mới, không xoá
# Mỗi lần chép xong tự KIỂM: nạp bản vừa chép vào CSDL thử trên Mac (milano_kiem_dem) rồi so số bảng / hàm / dòng với máy thật.
# Không tự xoá bản cũ (mỗi bản ~6 MB). Lỗi → báo lên màn hình Mac + ghi TRANG_THAI.txt.
# Chỉ ĐỌC máy chủ thật (pg_dump chỉ đọc; tài khoản tạm read_only không SET ROLE postgres được nên xin loại thường), qua tài khoản tạm 5 phút do Management API cấp (mã ~/.milano_sbp).
# Bản chạy thật nằm ở ~/Milano_tien_ich/sao_luu_dem/ trên Mac mini (lịch ~/Library/LaunchAgents/vn.milano.sao-luu-dem.plist, mẫu ở thư mục này).
# Cần sẵn trên máy: ~/Milano_tien_ich/pg17 (Postgres 17), ~/Milano_tien_ich/ban_sao/nen.sql, ~/Milano_tien_ich/sql.sh, mã ~/.milano_sbp.
set -u
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
H="$(cd "$(dirname "$0")" && pwd)"; B="$HOME/Milano_tien_ich/pg17/bin"; REF=krndtaskjhjpnqauoqiw
NOI="${MILANO_SAO_LUU_NOI:-$HOME/Milano_sao_luu}"; LUC=$(TZ=Asia/Ho_Chi_Minh date +%Y-%m-%d_%H%M)
D="$NOI/du_lieu/$LUC"; PSQL="$B/psql -h 127.0.0.1 -p 54317 -U postgres -X -q"
mkdir -p "$NOI/du_lieu" "$NOI/anh"; chmod 700 "$NOI"
KHOA="$NOI/.dang_chay"
mkdir "$KHOA" 2>/dev/null || { echo "$LUC đang có lượt khác chạy — bỏ qua"; exit 0; }
trap 'rmdir "$KHOA" 2>/dev/null' EXIT

hong() {
  echo "$LUC HỎNG: $1" | tee "$NOI/TRANG_THAI.txt"
  /usr/bin/osascript -e 'on run argv' -e 'display notification (item 1 of argv) with title "Sao lưu Milano bị lỗi" sound name "Basso"' -e 'end run' "$1" >/dev/null 2>&1
  exit 1
}
echo "=== $LUC bắt đầu"
mkdir -p "$D" && chmod 700 "$D"

# 1. Dữ liệu: pg_dump qua tài khoản tạm
LR="$(/usr/bin/curl -s -m 60 -X POST "https://api.supabase.com/v1/projects/$REF/cli/login-role" -H "Authorization: Bearer $(cat "$HOME/.milano_sbp")" -H "Content-Type: application/json" -d '{"read_only":false}')"
ROLE="$(printf '%s' "$LR" | /usr/bin/python3 -c 'import json,sys;print(json.load(sys.stdin).get("role",""))' 2>/dev/null)"
PW="$(printf '%s' "$LR" | /usr/bin/python3 -c 'import json,sys;print(json.load(sys.stdin).get("password",""))' 2>/dev/null)"
[ -n "$ROLE" ] && [ -n "$PW" ] || hong "Không xin được tài khoản tạm (mã ~/.milano_sbp hỏng hoặc hết hạn?)"
export PGHOST=aws-0-ap-southeast-1.pooler.supabase.com PGPORT=5432 PGUSER="$ROLE.$REF" PGPASSWORD="$PW" PGDATABASE=postgres PGSSLMODE=require
"$B/pg_dump" --role postgres -Fc -n public -n auth -f "$D/milano.dump" 2> "$D/loi.txt" || hong "Tải dữ liệu hỏng: $(tail -1 "$D/loi.txt")"
"$B/pg_dump" --role postgres -Fc -t storage.objects -t storage.buckets -f "$D/storage.dump" 2>> "$D/loi.txt" || hong "Tải danh mục ảnh hỏng"
"$B/pg_dump" --role postgres -Fc -n cron -f "$D/cron.dump" 2>> "$D/loi.txt" || echo "(không chép được lịch việc tự chạy — bỏ qua)"
unset PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE
echo "Đã tải: $(du -h "$D/milano.dump" | cut -f1)"

# 2. Kiểm: nạp vào CSDL thử trên Mac rồi so với máy thật
"$B/pg_ctl" -D "$HOME/Milano_tien_ich/ban_sao/pgdata" status >/dev/null 2>&1 || \
  "$B/pg_ctl" -D "$HOME/Milano_tien_ich/ban_sao/pgdata" -l "$HOME/Milano_tien_ich/ban_sao/pg.log" -w start >/dev/null || hong "Không bật được Postgres trên Mac để kiểm"
K=milano_kiem_dem
$PSQL -d postgres -c "drop database if exists $K with (force)" -c "create database $K" || hong "Không tạo được CSDL thử"
$PSQL -v ON_ERROR_STOP=1 -d $K -f "$HOME/Milano_tien_ich/ban_sao/nen.sql" > "$D/nap.txt" 2>&1 || hong "Dựng nền CSDL thử hỏng"
"$B/pg_restore" -l "$D/milano.dump" | grep -v ' EXTENSION ' | grep -v ' SCHEMA - public ' > "$D/ds.list"
"$B/pg_restore" --no-owner --no-privileges -h 127.0.0.1 -p 54317 -U postgres -d $K -L "$D/ds.list" "$D/milano.dump" >> "$D/nap.txt" 2>&1
LOI=$(grep -c '^pg_restore: error' "$D/nap.txt")
Q="select (select count(*) from pg_tables where schemaname='public')||' bảng · '||(select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public')||' hàm'"
QR="select string_agg(t||'='||c, ' ' order by t) from (select table_name t, (xpath('/row/c/text()', query_to_xml(format('select count(*) c from public.%I', table_name), false, true, '')))[1]::text c from information_schema.tables where table_schema='public' and table_type='BASE TABLE') x"
THAT="$("$HOME/Milano_tien_ich/sql.sh" -c "$Q as x" | /usr/bin/python3 -c 'import json,sys;print(json.loads(sys.stdin.readline())["x"])')"
"$HOME/Milano_tien_ich/sql.sh" -c "select ($QR) as x" | /usr/bin/python3 -c 'import json,sys;print(json.loads(sys.stdin.readline())["x"])' | tr ' ' '\n' > "$D/dem_that.txt"
SAO="$($PSQL -d $K -Atc "$Q")"
$PSQL -d $K -Atc "$QR" | tr ' ' '\n' > "$D/dem_sao.txt"
$PSQL -d postgres -c "drop database if exists $K with (force)"
# bảng lệch số dòng: cho phép lệch nhỏ (≤ 50 dòng) vì máy thật vẫn ghi trong lúc chép
LECH="$(/usr/bin/python3 - "$D/dem_that.txt" "$D/dem_sao.txt" <<'PY'
import sys
def doc(p): return dict(l.strip().split('=',1) for l in open(p) if '=' in l)
a, b = doc(sys.argv[1]), doc(sys.argv[2])
x = [t for t in a if t not in b or abs(int(a[t]) - int(b[t])) > 50]
print(' '.join(x))
PY
)"
TONG=$(awk -F= '{s+=$2} END {print s}' "$D/dem_sao.txt")
[ "$LOI" = 0 ] || hong "Bản chép nạp lại có $LOI lỗi (xem $D/nap.txt)"
[ "$THAT" = "$SAO" ] || hong "Bản chép thiếu: máy thật $THAT, bản chép $SAO"
[ -z "$LECH" ] || hong "Bảng lệch nhiều dòng: $LECH"
(cd "$D" && /usr/bin/shasum -a 256 *.dump > sha256.txt)
echo "Dữ liệu ĐẠT: $SAO · $TONG dòng · nạp lại 0 lỗi"

# 3. Ảnh
/usr/bin/python3 "$H/anh.py" "$NOI/anh" > "$D/anh.txt" 2>&1; A=$?
tail -1 "$D/anh.txt"
[ $A = 0 ] || hong "Chép ảnh có lỗi: $(tail -1 "$D/anh.txt")"

echo "$LUC ĐẠT — dữ liệu $SAO, $TONG dòng · $(tail -1 "$D/anh.txt") · $(du -sh "$NOI" | cut -f1) trên Mac" | tee "$NOI/TRANG_THAI.txt"
