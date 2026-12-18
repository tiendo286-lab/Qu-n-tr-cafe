#!/bin/bash
# So bảng công TỪNG NGƯỜI giữa hai bản sao (vd trước / sau khi chạy một tệp SQL):
# giờ công, x2, trừ giờ, phạt, số ca nghỉ, số ca — và cả dòng của người đó.
# Chỉ in số người khớp / lệch, không in tên hay số tiền.
#   kiem_tra/that/so_bang_cong.sh blb bla 2026-11 2026-12
# Trả mã 0 khi mọi người khớp, 1 khi có lệch, 2 khi chạy lỗi.
set -u
[ $# -ge 3 ] || { echo "Cách dùng: $0 <bản sao trước> <bản sao sau> <tháng YYYY-MM>..." >&2; exit 2; }
TRUOC=$1; SAU=$2; shift 2
for x in "$TRUOC" "$SAU"; do
  [ "$x" = goc ] && { echo "Không dùng bản gốc (milano_goc)." >&2; exit 2; }
done
for t in "$@"; do [[ "$t" =~ ^[0-9]{4}-[0-9]{2}$ ]] || { echo "Tháng không hợp lệ: $t" >&2; exit 2; }; done
P="$HOME/Milano_tien_ich/pg17/bin/psql"
TAM=$(mktemp -d "${TMPDIR:-/tmp}/so_bc.XXXXXX")
THANG=$(printf "'%s'," "$@"); THANG=${THANG%,}
for db in "$TRUOC" "$SAU"; do
  "$P" -h localhost -p 54317 -U postgres -d "milano_$db" -X -q -At -v ON_ERROR_STOP=1 > "$TAM/$db.txt" 2> "$TAM/$db.err" <<SQL
select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts
  where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by last_login_at desc nulls last limit 1))::text, false) \g /dev/null
set role authenticated;
select m || '|' || (r ->> 'employee_id') || '|'
    || md5(concat_ws('/', r ->> 'hours', r ->> 'x2_hours', r ->> 'deduct_hours', r ->> 'fine', r ->> 'absent', r ->> 'shifts')) || '|' || md5(r::text)
  from unnest(array[$THANG]) m, jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r order by 1;
SQL
  if [ $? -ne 0 ]; then echo "Lỗi khi đọc milano_$db:"; head -c 400 "$TAM/$db.err"; exit 2; fi
done
python3 -I - "$TAM/$TRUOC.txt" "$TAM/$SAU.txt" "$@" <<'PY'
import sys
def doc(p):
    d = {}
    for l in open(p, encoding='utf-8'):
        m, e, a, b = l.strip().split('|'); d[(m, e)] = (a, b)
    return d
x, y = doc(sys.argv[1]), doc(sys.argv[2]); hong = 0
for th in sys.argv[3:]:
    ks = {k for k in x if k[0] == th} | {k for k in y if k[0] == th}
    thieu = sum(1 for k in ks if k not in x or k not in y)
    so = sum(1 for k in ks if k in x and k in y and x[k][0] != y[k][0])
    dong = sum(1 for k in ks if k in x and k in y and x[k][1] != y[k][1])
    hong += thieu + so + dong
    print(f'{th}: {len(ks)} người · thiếu một bên {thieu} · lệch giờ/x2/trừ/phạt/nghỉ/ca {so} · lệch cả dòng {dong}')
print('KHỚP hết' if hong == 0 else 'CÓ LỆCH')
sys.exit(0 if hong == 0 else 1)
PY
