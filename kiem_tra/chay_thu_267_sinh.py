#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_267.sql từ ba tệp 267, 268, 269 (rút tiền cuối tháng). Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_267_sinh.py"""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TEP = ['267_rut_cuoi_thang.sql', '268_khoa_thang_da_chot.sql', '269_chot_thang_hang_muc.sql']
nap = ''
for i, t in enumerate(TEP):
    s = open(os.path.join(G, 'supabase', t), encoding='utf-8').read(); the = f'$nap{i}$'
    assert the not in s
    nap += f'  execute {the}\n{s}\n{the};\n'
DAU = r"""-- CHẠY THỬ tệp 267 + 268 + 269 trên máy chủ thật: đọc số trước, nạp nguyên ba tệp, đọc số sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- So từng quán: tồn quỹ tiền mặt / tài khoản cuối 30/11 và hôm nay, lãi tạm tính tháng 11 và 12, dấu vân bảng công tháng 11 (phải y nguyên).
-- Sau khi nạp: số theo sổ / thực tế / lệch của Rút tiền cuối tháng 11, số khoản nghi ghi trùng, số quản lý chọn được, "khớp ②" (phép tính của web so với số theo sổ — phải 0).
-- Sinh bằng kiem_tra/chay_thu_267_sinh.py — sửa tệp SQL thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '120s';
do $thu267$
declare u text; b record; kq text := ''; j jsonb; s jsonb; bc1 text; bc2 text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); p text; k1 bigint; k2 bigint; x record;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s267(lan int, noi text, muc text, so bigint) on commit drop;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s267 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  bc1 := md5((public.app_bang_cong('2026-11') - 'at')::text);
"""
CUOI = r"""
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s267 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  bc2 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s267 a join _s267 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
    j := public.app_fin_month(b.id, '2026-11'); s := public.app_stc_month(b.id, '2026-11');
    kq := kq || chr(10) || '   rút T11: ';
    foreach p in array array['tm', 'ck'] loop
      -- phép tính của web (chot_thang_tinh.js): tồn đầu + mọi dòng không phải rút về − rút giữa tháng = số theo sổ
      select coalesce((s #>> array['opening', p])::bigint, 0) + coalesce(sum(case when coalesce((i ->> 'to_qn')::boolean, false) then 0 when i ->> 'book' = 'thu' then (i ->> 'amount')::bigint else -(i ->> 'amount')::bigint end), 0)
             - coalesce(sum(case when coalesce((i ->> 'to_qn')::boolean, false) and i ->> 'id' is distinct from 'w:' || coalesce(j #>> array['rut', p, 'slip', 'id'], '') then (i ->> 'amount')::bigint else 0 end), 0)
        into k1 from jsonb_array_elements(s -> 'items') i where i ->> 'pm' = p and not coalesce((i ->> 'void')::boolean, false) and coalesce(i ->> 'src', '') <> 'lech_thang';
      kq := kq || p || ' sổ ' || coalesce(j #>> array['rut', p, 'book'], '?') || ' thực ' || coalesce(j #>> array['rut', p, 'actual'], 'chưa nhập') || ' lệch ' || coalesce(j #>> array['rut', p, 'gap'], '—')
        || ' phiếu ' || coalesce(j #>> array['rut', p, 'slip', 'status'], 'chưa có') || ' khớp② ' || (k1 - (j #>> array['rut', p, 'book'])::bigint) || ' | ';
    end loop;
    kq := kq || 'sẵn sàng ' || (j #>> '{rut,ready}') || ' · ngân hàng thật ' || coalesce(j #>> '{rut,bank_real}', '?') || ' · nghi trùng ' || jsonb_array_length(j #> '{rut,dups}') || ' · quản lý chọn được ' || jsonb_array_length(j #> '{rut,managers}')
      || ' · chỉ Chủ chốt ' || (j #>> '{rut,can_close}') || ' · kho tổng ' || coalesce(j #>> '{totals,chi_kho}', '?') || ' xác nhận ' || coalesce(j #>> '{kho_ok,khop}', 'chưa')
      || ' · dòng lệch trong sổ ' || (select count(*) from jsonb_array_elements(s -> 'items') i where i ->> 'src' = 'lech_thang');
  end loop;
  select count(*), count(*) filter (where gap <> 0) into k1, k2 from public.branches br cross join lateral public.app__fund_lech(br.id) l where br.status = 'Đang hoạt động';
  raise exception 'REPORT>> bảng công T11 %; dòng lệch quỹ cuối tháng: % (khác 0: %)%', case when bc1 = bc2 then 'y nguyên' else 'ĐỔI' end, k1, k2, kq;
end $thu267$;
"""
open(os.path.join(G, 'kiem_tra', 'chay_thu_267.sql'), 'w', encoding='utf-8').write(DAU + nap + CUOI)
print('đã sinh chay_thu_267.sql')
