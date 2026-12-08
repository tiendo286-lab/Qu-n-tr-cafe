#!/bin/bash
# Chạy THỬ tệp SQL + bài kiểm tra trên BẢN SAO máy chủ trên Mac (~/Milano_tien_ich/ban_sao), tự hoàn tác — giống thu_sql.sh nhưng không đụng máy thật.
# Dùng: kiem_tra/thu_bs.sh <tên bản sao> <tệp.sql> [tệp kiểm tra.sql]
set -u
T="${1:?tên bản sao}"; F="${2:?tệp .sql}"; K="${3:-}"
TMP="$(mktemp /tmp/thu_bs.XXXXXX)"
{ echo 'DO $T_BS$'; echo "declare o text := 'chạy hết tệp, không lỗi';"; echo 'begin'
  printf 'execute $M_BS$\n'; cat "$F"; printf '\n$M_BS$;\n'; [ -n "$K" ] && cat "$K"
  echo "raise exception 'REPORT>> %', o;"; echo 'end $T_BS$;'; } > "$TMP"
R="$("$HOME/Milano_tien_ich/ban_sao/sql_bs.sh" "$T" "$TMP" 2>&1)"
if printf '%s' "$R" | grep -q 'REPORT>>'; then printf '%s\n' "$R" | grep 'REPORT>>' | sed 's/^.*REPORT>> //' | awk '{gsub(/ \| /, "\n")} 1' | sed 's/^/  /'
else echo "LỖI:"; printf '%s\n' "$R" | sed 's/^/  /'; exit 1; fi
