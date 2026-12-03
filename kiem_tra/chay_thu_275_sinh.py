#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_275.sql: CHẠY THỬ tệp 275 trên máy chủ thật, khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_275_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_275.sql
Ca thử CA: ca chưa Hoàn thành, có số ngân hàng; trong khối tạm hạ số dư cuối của một tài khoản để ca THIẾU chuyển khoản (không âm). Không in tên người."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '275_tien_ck_ra_trong_ca.sql'), encoding='utf-8').read()
assert '$nap1$' not in f1
HA = 800000
DOC = """  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s75 values (LAN, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (LAN, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (LAN, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (LAN, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (LAN, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (LAN, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  insert into _v75 select LAN, x.id, public.app_ca_ve_quy(x.id) - 'thieu' - 'outs' - 'can' from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
"""
SQL = r"""-- CHẠY THỬ tệp 275 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_275_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Trước → sau khi nạp tệp: tồn TM / TK 30/11 và hôm nay, lãi T11 / T12 từng quán (phải Y NGUYÊN); app_ca_ve_quy của mọi ca từ 01/11 (bỏ phần mới) phải Y NGUYÊN.
-- 2) Phiếu chi chuyển khoản hiện đủ ở 'outs' (đếm theo quán, tháng 11).
-- 3) Ca @CA@ tạm hạ số dư @HA@ → thiếu chuyển khoản: phiếu về quỹ lớn hơn phần thiếu bị chặn; đúng phần thiếu thì lưu được, ca hết thiếu; ca không thiếu bị chặn.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu75$
declare ca bigint; u text; b record; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; e text; oid bigint; n int; acc bigint; t0 bigint; t1 bigint; br bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s75(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _v75(lan int, id bigint, v jsonb) on commit drop;
""" + DOC.replace('LAN', '1') + r"""  execute $nap1$
""" + f1 + r"""
$nap1$;
""" + DOC.replace('LAN', '2') + r"""  kq := 'app_ca_ve_quy cũ ' || (select count(*) from _v75 where lan = 1) || ' ca, khác sau khi nạp: ' || (select count(*) from _v75 a join _v75 c on c.lan = 2 and c.id = a.id where a.lan = 1 and a.v is distinct from c.v);
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s75 a join _s75 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma)
      || chr(10) || '   phiếu chi CK của ca tháng 11 (outs): ' || (select coalesce(sum(jsonb_array_length(public.app_ca_ve_quy(r.id) -> 'outs')), 0) from public.shift_reports r where r.branch_id = b.id and left(r.work_date, 7) = '2026-11' and r.status = 'hoan_thanh')
      || ' · trong bảng: ' || (select count(*) from public.shift_bank_outs o join public.shift_reports r on r.id = o.report_id where r.branch_id = b.id and left(r.work_date, 7) = '2026-11');
  end loop;
  -- 3) ca thử: ca đầu tiên chưa Hoàn thành, đủ số liệu (quản lý làm phiếu được), không âm, không thiếu
  select r.id into ca from public.shift_reports r where r.status = 'hoan_thanh' and r.work_date >= '2026-11-01'
     and not exists (select 1 from public.stc_ca_done d where d.report_id = r.id)
     and coalesce((public.app_ca_ve_quy(r.id) ->> 'can')::boolean, false) and coalesce((public.app_ca_ve_quy(r.id) ->> 'thieu')::bigint, -1) = 0
     and coalesce((public.app_ca_ve_quy(r.id) ->> 'con')::bigint, -1) >= 0 order by r.work_date desc, r.id limit 1;
  if ca is null then raise exception 'REPORT>> % (không có ca thử)', kq; end if;
  select branch_id into br from public.shift_reports where id = @CA@;
  x := public.app_ca_ve_quy(@CA@);
  kq := kq || chr(10) || '--- ca ' || ca || ' lúc đầu: nhận ' || (x ->> 'received') || ' · còn âm ' || (x ->> 'con') || ' · thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · làm được ' || (x ->> 'can');
  begin perform public.app_ca_ve_quy_save(@CA@, jsonb_build_object('amount', 100000, 'month', '2026-12', 'xac_nhan', true)); kq := kq || chr(10) || '   ca không thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || '   ca không thiếu: chặn — ' || sqlerrm; end;
  select x2.account_id into acc from public.bank_account_balances x2 where x2.report_id = @CA@ and x2.closing is not null order by x2.account_id limit 1;
  update public.bank_account_balances set closing = closing - @HA@ where report_id = @CA@ and account_id = acc;
  x := public.app_ca_ve_quy(@CA@);
  kq := kq || chr(10) || '   sau khi tạm hạ @HA@: nhận ' || (x ->> 'received') || ' · còn âm ' || (x ->> 'con') || ' · thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · cần phiếu (chặn Hoàn thành) ' || (x ->> 'need');
  begin perform public.app_ca_ve_quy_save(@CA@, jsonb_build_object('amount', @HA@ + 1000, 'month', '2026-12', 'xac_nhan', true)); kq := kq || chr(10) || '   lớn hơn phần thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || '   lớn hơn phần thiếu: chặn — ' || sqlerrm; end;
  t0 := public.app__fund_balance(br, 'chuyen_khoan', nay);
  begin oid := public.app_ca_ve_quy_save(@CA@, jsonb_build_object('amount', @HA@, 'month', '2026-12', 'xac_nhan', true));
    x := public.app_ca_ve_quy(@CA@); t1 := public.app__fund_balance(br, 'chuyen_khoan', nay);
    kq := kq || chr(10) || '   đúng phần thiếu: lưu phiếu ' || oid || ' · ca còn thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · outs ' || jsonb_array_length(x -> 'outs') || ' (' || (x -> 'outs' -> 0 ->> 'kind') || ', về quỹ ' || (x -> 'outs' -> 0 ->> 've_quy') || ', tháng ' || (x -> 'outs' -> 0 ->> 'month') || ')'
      || ' · tồn TK hôm nay ' || t0 || ' → ' || t1 || ' (đổi ' || (t1 - t0) || '; ca chưa Hoàn thành nên chỉ phiếu rút trừ)';
  exception when others then kq := kq || chr(10) || '   đúng phần thiếu: LỖI !!! ' || sqlerrm; end;
  raise exception 'REPORT>> %', kq;
end $thu75$;
"""
out = SQL.replace('@CA@', 'ca').replace('@HA@', str(HA))
open(os.path.join(G, 'kiem_tra', 'chay_thu_275.sql'), 'w', encoding='utf-8').write(out)
print('ok', len(out))
