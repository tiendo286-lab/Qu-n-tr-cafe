#!/bin/sh
# So số tiền trước – sau tệp 287 trên máy chủ thật, TỰ HOÀN TÁC: sh kiem_tra/ghi_ro_ca_287_so.sh
cd "$(dirname "$0")/.." || exit 1
T="$(mktemp /tmp/so287.XXXXXX)"
cat kiem_tra/ghi_ro_ca_287_so_truoc.sql supabase/287_ghi_ro_ca.sql > "$T"
~/Milano_tien_ich/thu_sql.sh "$T" kiem_tra/ghi_ro_ca_287_so_sau.sql
