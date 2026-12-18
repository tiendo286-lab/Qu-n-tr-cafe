#!/bin/bash
# Bài thử thứ tự khoá khi kế toán chốt hàng giao bù (tệp 323) trên BẢN SAO máy chủ:
#   bash kiem_tra/giao_bu_khoa_323_ban_sao.sh <tên bản sao>      (vd bukt)
# Tạo CSDL tạm từ bản sao, dựng 1 món thiếu có lần nhận bù quản lý đã xác nhận, rồi chạy nhiều phiên song song:
#   K1 phiên khác giữ khoá khoá ngoại (FOR KEY SHARE) trên phiếu gốc — như nhân viên đang nhận bù món khác của cùng phiếu
#      → kế toán chốt vẫn chạy được, không phải chờ (trước tệp 323: chờ → dễ "deadlock").
#   K2 phiên khác giữ phiếu gốc (FOR UPDATE — như tích "Đã nhập kho IVT" / ghép tên món) → kế toán chốt chờ ở phiếu gốc,
#      CHƯA giữ món thiếu (cùng thứ tự tệp 318: phiếu gốc trước) → phiên thứ ba khoá được món thiếu ngay.
# Xong thì xoá CSDL tạm. Mỗi ý in "ĐẠT …" / "HỎNG …"; có ý hỏng thì mã thoát 1.
set -u
B="$HOME/Milano_tien_ich/pg17/bin"; SRC="milano_${1:?cần tên bản sao, vd bukt}"; DB="milano_khoa323_$$"
C=(-h 127.0.0.1 -p 54317 -U postgres)
P=("$B/psql" "${C[@]}" -X -At -q -d "$DB")
"$B/createdb" "${C[@]}" -T "$SRC" "$DB" || exit 1
trap '"$B/dropdb" "${C[@]}" "$DB"' EXIT
hong=0
dat() { if [ "$2" = 1 ]; then echo "ĐẠT $1"; else echo "HỎNG $1 — $3"; hong=1; fi; }

# dựng (ghi thật vào CSDL tạm): phiếu A phiếu 12 nhận 10 → thiếu 2; nhân viên nhận bù 2; quản lý ✓ — in: phiếu, món thiếu, lần nhận bù, mã đăng nhập kế toán
read -r INV FU IT KTU < <("${P[@]}" -F ' ' <<'SQL'
create function pg_temp.vai(p bigint) returns void language sql as $f$ select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false) $f$;
do $$
declare cs bigint := 1; homnay text := public.app__nh_today(); x bigint; la bigint; fu bigint; it bigint; ph bigint; kt bigint;
  ql bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'ql' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
begin
  insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử khoá 323') returning id into kt;
  insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
    values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBKHOA323', 120000, 'khoa323/hd.jpg', public.vn_now_text()) returning id into x;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'K323A', 'Món khoá thử', 'Hộp', 12, 10000, 120000) returning id into la;
  perform pg_temp.vai(nv); perform public.app_gh_receive(x, jsonb_build_array(jsonb_build_object('id', la, 'qty', 10)), null);
  insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'khoa323/a.jpg', nv);
  insert into public.delivery_photo_lines(photo_id, line_id) select p.id, la from public.delivery_receipt_photos p where p.invoice_id = x;
  perform pg_temp.vai(ql); perform public.app_nh_check(la, null, null); perform public.app_gh_recon_done(x);
  perform pg_temp.vai(kt); perform public.app_ivt_kt_chon(la, null, null); perform public.app_gh_kt_done(x);
  select id into fu from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho';
  perform pg_temp.vai(nv); ph := public.app_gh_bu_receive(cs, 'gb1/khoa323.jpg', jsonb_build_array(jsonb_build_object('followup_id', fu, 'qty', 2)));
  select id into it from public.delivery_bu_items where photo_id = ph;
  perform pg_temp.vai(ql); perform public.app_gh_bu_check(it, null, null);
  create temp table kq as select x, fu, it, (select auth_user_id from public.accounts where id = kt)::text as ktu;
end $$;
select x, fu, it, ktu from kq;
SQL
)
[ -n "${KTU:-}" ] || { echo "HỎNG dựng dữ liệu — không có lần nhận bù"; exit 1; }
VAI="select set_config('request.jwt.claims', '{\"sub\":\"$KTU\",\"role\":\"authenticated\"}', false);"

# K1: phiên 1 giữ FOR KEY SHARE trên phiếu gốc 4 giây; kế toán chốt (chờ tối đa 1,5 giây) phải chạy được ngay
"${P[@]}" -c "begin; select 1 from public.delivery_invoices where id = $INV for key share; select pg_sleep(4); commit;" > /dev/null 2>&1 &
s1=$!; sleep 1
r=$("${P[@]}" -c "set lock_timeout = '1500ms';" -c "$VAI" -c "begin; select public.app_gh_bu_kt_chon($IT, null, null); rollback;" 2>&1)
wait $s1
case "$r" in *"lock timeout"*|*ERROR*) dat 'K1 nhân viên đang giữ khoá phiếu gốc (khoá ngoại) → kế toán chốt không phải chờ' 0 "$r";; *) dat 'K1 nhân viên đang giữ khoá phiếu gốc (khoá ngoại) → kế toán chốt không phải chờ' 1;; esac

# K2: phiên 1 giữ FOR UPDATE phiếu gốc 4 giây; kế toán chốt chờ; phiên 3 khoá món thiếu (không chờ) phải được ngay
"${P[@]}" -c "begin; select 1 from public.delivery_invoices where id = $INV for update; select pg_sleep(4); commit;" > /dev/null 2>&1 &
s1=$!; sleep 1
"${P[@]}" -c "$VAI" -c "begin; select public.app_gh_bu_kt_chon($IT, null, null); rollback;" > /dev/null 2>&1 &
s2=$!; sleep 1
r=$("${P[@]}" -c "begin; select 1 from public.delivery_followups where id = $FU for update nowait; rollback;" 2>&1)
wait $s1 $s2
case "$r" in *ERROR*) dat 'K2 kế toán chốt chờ ở phiếu gốc trước, chưa giữ món thiếu (cùng thứ tự tệp 318)' 0 "$r";; *) dat 'K2 kế toán chốt chờ ở phiếu gốc trước, chưa giữ món thiếu (cùng thứ tự tệp 318)' 1;; esac

exit $hong
