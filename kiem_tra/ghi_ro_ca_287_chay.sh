#!/bin/sh
# Chạy cả hai bài thử tệp 287 trên máy chủ thật (tự hoàn tác). Mã thoát 0 = đạt hết.
cd "$(dirname "$0")/.." || exit 1
a="$(~/Milano_tien_ich/thu_sql.sh supabase/287_ghi_ro_ca.sql kiem_tra/ghi_ro_ca_287_thu.sql 2>&1)"; b="$(sh kiem_tra/ghi_ro_ca_287_so.sh 2>&1)"
printf '%s\n%s\n' "$a" "$b" | grep -E 'ĐẠT|HỎNG|LỖI' | grep -v '^  ĐẠT' ; echo "ĐẠT: $(printf '%s\n%s\n' "$a" "$b" | grep -c '^  ĐẠT')"
printf '%s' "$a" | grep -q 'CHẠY ĐƯỢC' && printf '%s' "$b" | grep -q 'CHẠY ĐƯỢC' && ! printf '%s\n%s' "$a" "$b" | grep -q 'HỎNG'
