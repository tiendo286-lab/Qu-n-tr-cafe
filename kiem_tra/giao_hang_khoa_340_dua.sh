#!/bin/bash
# Bài thử tệp 340 (khoá phiếu khi kế toán bấm ở Kiểm soát) — HAI PHIÊN CÙNG LÚC trên BẢN SAO máy chủ (không đụng máy chủ thật):
#   bash kiem_tra/giao_hang_khoa_340_dua.sh <tên bản sao>
# Chỗ hở (trước tệp 340): nút Kiểm soát xét "phiếu đã tích IVT chưa" lúc phiên tích IVT đang chạy dở (chưa lưu) → thấy "chưa" → cả hai cùng lưu.
# Bài thử mở rộng chỗ hở cho dễ bắt: phiên B tích IVT rồi GIỮ giao dịch 3 giây; 1 giây sau phiên A bấm nút Kiểm soát của cùng phiếu.
#   Đúng: A phải chờ B lưu xong rồi mới xét → thấy đã tích IVT → bị chặn; dữ liệu nhất quán.
#   Sai: A lưu được → phiếu đã nhập kho IVT mà món thiếu lại "chờ giao bù" / dòng hàng của phiếu đã IVT bị đổi thành hàng bù.
# Cuối bài: bấm từng nút khi KHÔNG có ai tích IVT cùng lúc vẫn chạy bình thường. Dữ liệu dựng ghi vào bản sao, cuối bài xoá lại.
set -u
T="${1:?cần tên bản sao}"; ~/Milano_tien_ich/ban_sao/sql_bs.sh "$T" -c "select 1" > /dev/null || exit 1   # bật máy CSDL bản sao nếu đang tắt
P() { ~/Milano_tien_ich/pg17/bin/psql -h 127.0.0.1 -p 54317 -U postgres -X -At -d "milano_${T//[^a-zA-Z0-9_]/_}" "$@"; }
q() { P -c "$1" 2>&1; }
KT=$(q "select a.id from public.accounts a join public.account_perms x on x.account_id = a.id and x.perm = 'ke_toan' where coalesce(a.locked, 0) = 0 and a.system_role <> 'chu' order by a.id limit 1" | tail -1)   # tài khoản có quyền Kế toán cộng thêm
VAI="select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = $KT), 'role', 'authenticated')::text, false);"
dat=0; hong=0; kq() { if [ "$1" = 1 ]; then echo "ĐẠT $2"; dat=$((dat+1)); else echo "HỎNG $2 — $3"; hong=$((hong+1)); fi; }
now() { python3 -c 'import time; print(time.time())'; }
# phiên B: tích IVT phiếu $1 rồi giữ 3 giây · phiên A (1 giây sau): câu $2 → in "A: <lỗi | ok> | chờ <giây>"
dua() {
  P -c "begin; $VAI select public.app_ivt_nhap($1); select pg_sleep(3); commit;" > /tmp/dua340_b.txt 2>&1 &
  local pb=$!; sleep 1; local t0; t0=$(now)
  local ea; ea=$(P -c "$VAI $2" 2>&1 | grep -E '^ERROR' | tail -1)
  local t1; t1=$(now); wait $pb
  echo "A: ${ea:-ok} | chờ $(python3 -c "print(round($t1 - $t0, 1))") | B: $(grep -cE '^ERROR' /tmp/dua340_b.txt) lỗi"
}
CHON="i.doc_no is not null and i.kt_at is not null and i.ivt_at is null and i.split_from is null and not exists (select 1 from public.hh_ticks t where t.invoice_id = i.id)
  and public.app__hh_tra(i.id) is null and not public.app__fin_locked(i.branch_id, i.work_date)
  and not exists (select 1 from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho') and exists (select 1 from public.delivery_lines l where l.invoice_id = i.id)"

# ---------- dựng: phiếu I có món thiếu F (đã huỷ) + món chờ hoá đơn bổ sung H; lần nhận R (cùng cơ sở, KHÔNG có phiếu kho) có dòng hàng dư L cùng tên
I=$(q "select i.id from public.delivery_invoices i where $CHON order by i.id desc limit 1" | grep -E '^[0-9]+$')
[ -n "${I:-}" ] || { echo "Không tìm được phiếu hợp lệ trên bản sao"; exit 1; }
F=$(q "insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status, note, resolved_at, resolved_by)
  select i.branch_id, i.id, l.id, 'bu', l.name, l.unit, 1, l.price, l.price, 'huy', 'thử đua khoá 340', public.vn_now_text(), $KT
    from public.delivery_invoices i join lateral (select * from public.delivery_lines x where x.invoice_id = i.id order by x.id limit 1) l on true where i.id = $I returning id" | grep -E '^[0-9]+$')
H=$(q "insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status, note)
  select i.branch_id, i.id, l.id, 'hd_bs', l.name, l.unit, 1, l.price, l.price, 'cho', 'thử đua khoá 340'
    from public.delivery_invoices i join lateral (select * from public.delivery_lines x where x.invoice_id = i.id order by x.id desc limit 1) l on true where i.id = $I returning id" | grep -E '^[0-9]+$')
R=$(q "set session_replication_role = replica;   -- chỉ lúc dựng: thêm lần nhận thử không phiếu kho, đã đối soát
  insert into public.delivery_invoices(branch_id, work_date, kind, state, total, received_at, received_date, recon_at, created_at)
  select branch_id, work_date, kind, 'da_nhan', 0, received_at, received_date, public.vn_now_text(), public.vn_now_text() from public.delivery_invoices where id = $I returning id" | grep -E '^[0-9]+$')
L=$(q "set session_replication_role = replica;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received, qty_checked, checked_at)
  select ${R:-0}, 1, l.code, l.name, l.unit, null, 1, 1, public.vn_now_text() from public.delivery_followups f join public.delivery_lines l on l.id = f.line_id where f.id = ${F:-0} returning id" | grep -E '^[0-9]+$')
[ -n "${F:-}" ] && [ -n "${H:-}" ] && [ -n "${R:-}" ] && [ -n "${L:-}" ] || { echo "Không dựng được dữ liệu (F=${F:-} H=${H:-} R=${R:-} L=${L:-})"; exit 1; }
echo "(kế toán #$KT · phiếu #$I: món thiếu thử #$F, món chờ HĐ bổ sung #$H · lần nhận thử #$R dòng dư #$L)"
dat_lai() { q "update public.delivery_invoices set ivt_at = null, ivt_by = null where id = $I;   -- phiếu được chọn lúc chưa IVT
  update public.delivery_lines set bu_followup_id = null where id = $L;
  update public.delivery_followups set status = case when id = $H then 'cho' else '$1' end, resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null,
         resolved_how = null, resolved_at = case when id = $H or '$1' = 'cho' then null else public.vn_now_text() end,
         resolved_by = case when id = $H or '$1' = 'cho' then null else $KT end where id in ($F, $H);" > /dev/null; }
TT() { q "select case when ivt_at is null then 'chua_ivt' else 'da_ivt' end || ' ' || (select status from public.delivery_followups where id = $1) from public.delivery_invoices where id = $I" | tail -1; }

# ---------- bài 1: Hoàn tác món thiếu đã huỷ (A) giữa lúc tích IVT phiếu đó (B)
KQ=$(dua "$I" "select public.app_gh_fu_undo($F);"); S=$(TT "$F")
kq "$(echo "$KQ" | grep -q 'A: ERROR.*nhập kho IVT' && echo 1 || echo 0)" "1a Hoàn tác lúc phiếu đang được tích IVT → chờ rồi bị chặn \"đã tích IVT\"" "$KQ"
kq "$([ "$S" = 'da_ivt huy' ] && echo 1 || echo 0)" "1b nhất quán: phiếu đã IVT, món thiếu vẫn \"đã huỷ\" (không có món chờ giao bù trong phiếu đã IVT)" "$S"

# ---------- bài 2: món chờ hoá đơn bổ sung — bấm Xong (A) giữa lúc tích IVT (B)
dat_lai huy
KQ=$(dua "$I" "select public.app_gh_fu_resolve($H, null, 'HDBS-THU-340', 1000, 'thử đua khoá 340');"); S=$(TT "$H")
kq "$(echo "$KQ" | grep -q 'A: ERROR.*nhập kho IVT' && echo 1 || echo 0)" "2a ghi hoá đơn bổ sung lúc phiếu đang được tích IVT → chờ rồi bị chặn (giữ khoá HĐ bổ sung sau IVT)" "$KQ"
kq "$([ "$S" = 'da_ivt cho' ] && echo 1 || echo 0)" "2b nhất quán: phiếu đã IVT, món chờ HĐ bổ sung không bị đổi" "$S"

# ---------- bài 3: món chờ hoá đơn bổ sung — Huỷ (A) giữa lúc tích IVT (B)
dat_lai huy
KQ=$(dua "$I" "select public.app_gh_fu_cancel($H, 'thử huỷ món chờ hoá đơn đua khoá');"); S=$(TT "$H")
kq "$(echo "$KQ" | grep -q 'A: ERROR.*nhập kho IVT' && echo 1 || echo 0)" "3a Huỷ món lúc phiếu đang được tích IVT → chờ rồi bị chặn" "$KQ"
kq "$([ "$S" = 'da_ivt cho' ] && echo 1 || echo 0)" "3b nhất quán: phiếu đã IVT, món không bị huỷ" "$S"

# ---------- bài 4: KHÔNG ai tích IVT cùng lúc → các nút vẫn chạy như cũ
dat_lai cho
st() { q "select status from public.delivery_followups where id = $1" | tail -1; }
E=$(q "$VAI select public.app_gh_fu_resolve($F, $L, null, null, 'thử 340 bình thường');" | grep -E '^ERROR' | tail -1)
kq "$([ -z "$E" ] && [ "$(st "$F")" = xong ] && echo 1 || echo 0)" "4a \"Đã giao bù\" bấm tay (dòng dư của lần nhận không phiếu kho) vẫn lưu được" "${E:-trạng thái $(st "$F")}"
E=$(q "$VAI select public.app_gh_fu_undo($F);" | grep -E '^ERROR' | tail -1)
kq "$([ -z "$E" ] && [ "$(st "$F")" = cho ] && echo 1 || echo 0)" "4b Hoàn tác vẫn được" "${E:-trạng thái $(st "$F")}"
E=$(q "$VAI select public.app_gh_fu_cancel($F, 'thử huỷ món thiếu bình thường');" | grep -E '^ERROR' | tail -1)
kq "$([ -z "$E" ] && [ "$(st "$F")" = huy ] && echo 1 || echo 0)" "4c Huỷ món thiếu vẫn được" "${E:-trạng thái $(st "$F")}"
E=$(q "$VAI select public.app_gh_fu_resolve($H, null, 'HDBS-THU-340', 1000, 'thử 340 bình thường');" | grep -E '^ERROR' | tail -1)
kq "$([ -z "$E" ] && [ "$(st "$H")" = xong ] && echo 1 || echo 0)" "4d ghi hoá đơn bổ sung vẫn được" "${E:-trạng thái $(st "$H")}"
q "$VAI select public.app_gh_fu_undo($H);" > /dev/null
q "$VAI select public.app_ivt_nhap($I);" > /dev/null
E=$(q "$VAI select public.app_gh_fu_undo($F);" | grep -E '^ERROR' | tail -1)
kq "$(echo "$E" | grep -q 'nhập kho IVT' && echo 1 || echo 0)" "4e tích IVT xong rồi mới bấm Hoàn tác → bị chặn như cũ (tệp 330)" "${E:-không bị chặn}"

# ---------- dọn: trả bản sao như cũ
dat_lai huy
q "set session_replication_role = replica; delete from public.delivery_lines where id = $L; delete from public.delivery_followups where id in ($F, $H);
   delete from public.delivery_events where invoice_id = $R; delete from public.delivery_invoices where id = $R;" > /dev/null
echo "ĐẠT $dat · HỎNG $hong"
[ "$hong" = 0 ]
