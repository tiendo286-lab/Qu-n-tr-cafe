#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_270.sql từ tệp 270 (ca Hoàn thành đối soát thì tiền mới vào sổ). Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_270_sinh.py"""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
s = open(os.path.join(G, 'supabase', '270_ca_hoan_thanh_moi_vao_so.sql'), encoding='utf-8').read()
assert '$nap0$' not in s
DOC = """  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s270 values (LAN, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (LAN, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (LAN, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (LAN, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (LAN, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (LAN, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
"""
SQL = r"""-- CHẠY THỬ tệp 270 trên máy chủ thật: đọc số trước, nạp nguyên tệp, đọc số sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- So từng quán: tồn quỹ tiền mặt / tài khoản cuối 30/11 và hôm nay (ĐỔI đúng bằng tiền các ca chưa Hoàn thành đối soát), lãi tạm tính tháng 11 và 12 (phải y nguyên),
-- dấu vân bảng công tháng 11 (phải y nguyên). Sau khi nạp: số ca chờ đối soát mỗi tháng (ca_cho) và "lệch sổ – quỹ" (tồn cuối của sổ tháng do web cộng lại
-- theo luật mới so với tồn quỹ máy chủ — phải 0).
-- Sinh bằng kiem_tra/chay_thu_270_sinh.py — sửa tệp SQL thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '120s';
do $thu270$
declare u text; b record; kq text := ''; s jsonb; bc1 text; bc2 text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); th text; pm text; cuoi text; so bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s270(lan int, noi text, muc text, so bigint) on commit drop;
""" + DOC.replace('LAN', '1') + r"""  bc1 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  execute $nap0$
""" + s + r"""
$nap0$;
""" + DOC.replace('LAN', '2') + r"""  bc2 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s270 a join _s270 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
    foreach th in array array['2026-11', '2026-12'] loop
      s := public.app_stc_month(b.id, th); cuoi := least(s ->> 'to', nay);
      kq := kq || chr(10) || '   ' || th || ': ' || jsonb_array_length(s -> 'ca_cho') || ' ca chờ đối soát';
      foreach pm in array array['tm', 'ck'] loop
        -- web cộng: tồn đầu tháng + các khoản không huỷ, không thuộc ca chờ
        select coalesce((s #>> array['opening', pm])::bigint, 0) + coalesce(sum(case when x ->> 'book' = 'thu' then 1 else -1 end * (x ->> 'amount')::bigint), 0) into so
          from jsonb_array_elements(s -> 'items') x
         where x ->> 'pm' = pm and coalesce((x ->> 'void')::boolean, false) = false and x ->> 'date' <= cuoi
           and not (x ->> 'ca_id' is not null and (s -> 'ca_cho') @> to_jsonb((x ->> 'ca_id')::bigint));
        kq := kq || ' · lệch sổ – quỹ ' || pm || ' ' || (so - public.app__fund_balance(b.id, case pm when 'tm' then 'tien_mat' else 'chuyen_khoan' end, cuoi));
      end loop;
    end loop;
  end loop;
  raise exception 'REPORT>> bảng công T11 %', case when bc1 = bc2 then 'Y NGUYÊN' else 'ĐỔI !!!' end || kq;
end $thu270$;
"""
open(os.path.join(G, 'kiem_tra', 'chay_thu_270.sql'), 'w', encoding='utf-8').write(SQL)
print('đã sinh kiem_tra/chay_thu_270.sql', len(SQL))
