#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_271_272.sql: CHẠY THỬ tệp 271 + 272 trên máy chủ thật, khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_271_272_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_271_272.sql
Ca thử: mã ca CA (ngân hàng nhận âm), quán của ca lấy từ shift_reports. Không in tên người."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '271_chuyen_ve_quy_trong_ca.sql'), encoding='utf-8').read()
f2 = open(os.path.join(G, 'supabase', '272_chot_tien.sql'), encoding='utf-8').read()
for s in (f1, f2):
    assert '$nap1$' not in s and '$nap2$' not in s
CA = 552
SO = 132329000
DOC = """  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s27 values (LAN, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (LAN, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (LAN, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (LAN, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (LAN, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (LAN, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint),
      (LAN, b.ma, '7 số phiếu rút', (select count(*) from public.fund_withdrawals w where w.branch_id = b.id)),
      (LAN, b.ma, '8 tổng phiếu rút', (select coalesce(sum(w.amount), 0) from public.fund_withdrawals w where w.branch_id = b.id));
  end loop;
"""
SQL = r"""-- CHẠY THỬ tệp 271 + 272 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_271_272_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Số trước → sau khi nạp hai tệp, từng quán: tồn TM / TK cuối 30/11 và hôm nay, lãi T11 / T12, số + tổng phiếu rút (phải Y NGUYÊN), dấu vân bảng công T11.
-- 2) Ca @CA@ nhận âm: Hoàn thành bị chặn; quản lý được giao làm phiếu @SO@ tháng 11 → ca nhận, tồn TK 30/11 / hôm nay; xoá phiếu → về như cũ.
-- 3) Chốt tiền tháng 11 của quán ca đó: điều kiện; ép một dòng chốt để thử khoá quản lý / Chủ vẫn sửa; Mở lại.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu27$
declare u text; uq text; b record; kq text := ''; bc1 text; bc2 text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); br bigint; x jsonb; e text; oid bigint; r0 bigint;
  t0 bigint; t1 bigint; n0 bigint; wid bigint; a record;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s27(lan int, noi text, muc text, so bigint) on commit drop;
  select branch_id into br from public.shift_reports where id = @CA@;
""" + DOC.replace('LAN', '1') + r"""  bc1 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  execute $nap1$
""" + f1 + r"""
$nap1$;
  execute $nap2$
""" + f2 + r"""
$nap2$;
""" + DOC.replace('LAN', '2') + r"""  bc2 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  kq := 'bảng công T11 ' || case when bc1 = bc2 then 'Y NGUYÊN' else 'ĐỔI !!!' end;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s27 a join _s27 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
  end loop;
  -- điều kiện Chốt tiền tháng 11 từng quán (số việc còn lại theo từng mục)
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    x := public.app__tien_dk(b.id, '2026-11');
    kq := kq || chr(10) || '   Chốt tiền T11 ' || b.ma || ': đạt ' || (x ->> 'ok') || ' · ' || (select string_agg((i ->> 'k') || '=' || (i ->> 'n'), ' ') from jsonb_array_elements(x -> 'items') i)
      || coalesce(' · phiếu: ' || (select string_agg(coalesce(l ->> 'date', '') || ' ' || coalesce(l ->> 'shift', '') || ' ' || coalesce(l ->> 'state', ''), ', ') from jsonb_array_elements(x -> 'items') i, jsonb_array_elements(i -> 'list') l where i ->> 'k' = 'phieu'), '');
  end loop;
  -- 2) ca nhận âm
  x := public.app_ca_ve_quy(@CA@);
  kq := kq || chr(10) || '--- ca @CA@: nhận ' || (x ->> 'received') || ' · cần phiếu ' || (x ->> 'need') || ' · Chủ sửa được ' || (x ->> 'can') || ' · tháng chọn được ' || (x -> 'months')::text
    || ' · tài khoản ' || (select string_agg((k ->> 'id') || ':' || (k ->> 'received'), ', ') from jsonb_array_elements(x -> 'accounts') k);
  begin perform public.app_stc_ds_done(@CA@); raise exception 'KHÔNG bị chặn !!!'; exception when others then e := sqlerrm; end;
  kq := kq || chr(10) || '   Hoàn thành khi còn âm: ' || left(e, 220);
  -- tìm quản lý (không phải Chủ) sửa được ca này
  for a in select ac.auth_user_id::text uid, ac.system_role ro from public.accounts ac where coalesce(ac.system_role, '') <> 'chu' and coalesce(ac.locked, 0) = 0 and ac.auth_user_id is not null order by ac.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', a.uid, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', a.uid, true);
    begin if (public.app_ca_ve_quy(@CA@) ->> 'can')::boolean then uq := a.uid; kq := kq || chr(10) || '   quản lý thử: vai ' || coalesce(a.ro, '?'); exit; end if; exception when others then null; end;
  end loop;
  if uq is null then uq := u; kq := kq || chr(10) || '   không có quản lý sửa được ca — thử bằng Chủ'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
  t0 := public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30'); t1 := public.app__fund_balance(br, 'chuyen_khoan', nay); r0 := (x ->> 'received')::bigint;
  begin
    oid := public.app_ca_ve_quy_save(@CA@, jsonb_build_object('amount', @SO@, 'month', '2026-11', 'note', 'chạy thử'));
    x := public.app_ca_ve_quy(@CA@);
    select w.id into wid from public.fund_withdrawals w where w.report_id = @CA@ order by w.id desc limit 1;
    kq := kq || chr(10) || '   LƯU phiếu @SO@ tháng 11: phiếu chi ca ' || oid || ' · ca nhận ' || r0 || ' → ' || (x ->> 'received')
      || ' · TK 30/11 ' || t0 || ' → ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30') || ' · TK nay ' || t1 || ' → ' || public.app__fund_balance(br, 'chuyen_khoan', nay)
      || ' · phiếu rút ' || (select w.kind || ' ' || w.wdate || ' ' || w.amount || ' ' || w.status || ' tháng ' || coalesce(w.for_month, '?') from public.fund_withdrawals w where w.id = wid)
      || ' · Chốt tháng T11 hiện ' || jsonb_array_length(coalesce(public.app_fin_month(br, '2026-11') #> '{rut,ck,slips}', '[]')) || ' phiếu TK';
    begin perform public.app_stc_ds_done(@CA@); raise exception 'QUA: Hoàn thành được (đã hoàn tác bước này)'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Hoàn thành sau khi có phiếu: ' || left(e, 200);
    -- lưu lần hai: đã hết âm → phải chặn
    begin perform public.app_ca_ve_quy_save(@CA@, jsonb_build_object('amount', 1000, 'month', '2026-11')); e := 'KHÔNG chặn !!!'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   lưu thêm khi hết âm: ' || left(e, 160);
    perform public.app_ca_ve_quy_delete(oid, 'chạy thử');
    x := public.app_ca_ve_quy(@CA@);
    kq := kq || chr(10) || '   XOÁ phiếu: ca nhận → ' || (x ->> 'received') || ' · TK 30/11 → ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30') || ' · TK nay → ' || public.app__fund_balance(br, 'chuyen_khoan', nay)
      || ' · phiếu rút còn ' || (select count(*) from public.fund_withdrawals w where w.report_id = @CA@);
  exception when others then kq := kq || chr(10) || '   LỖI phiếu: ' || sqlerrm;
  end;
  -- 3) Chốt tiền tháng 11
  perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
  begin
    x := public.app_fin_tien_xem(br, '2026-11');
    kq := kq || chr(10) || '--- Chốt tiền T11 (quán của ca): đạt ' || (x #>> '{dk,ok}') || ' · ' || (select string_agg((i ->> 'k') || '=' || (i ->> 'ok') || '(' || coalesce(i ->> 'n', '') || ')', ' ') from jsonb_array_elements(x #> '{dk,items}') i)
      || ' · được bấm ' || (x ->> 'can');
    begin perform public.app_fin_tien_chot(br, '2026-11', 'chạy thử', '{"tm":true,"ck":true}'); e := 'CHỐT ĐƯỢC'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   bấm Chốt tiền: ' || left(e, 260);
    if not exists (select 1 from public.fin_money_closes where branch_id = br and month = '2026-11') then
      select tm, ck into t0, t1 from public.app__tien_tong(br, '2026-11');
      insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) values (br, '2026-11', null, 'ép thử', t0, t1);
      kq := kq || ' → ép dòng chốt để thử khoá';
    end if;
    kq := kq || chr(10) || '   sau Chốt tiền: TM 30/11 ' || public.app__fund_balance(br, 'tien_mat', '2026-11-30') || ' · TK 30/11 ' || public.app__fund_balance(br, 'chuyen_khoan', '2026-11-30')
      || ' · TM nay ' || public.app__fund_balance(br, 'tien_mat', nay) || ' · TK nay ' || public.app__fund_balance(br, 'chuyen_khoan', nay);
    begin perform public.app_fund_withdraw_save(null, jsonb_build_object('branch_id', br, 'method', 'tien_mat', 'kind', 'cuoi_thang', 'wdate', '2026-11-30', 'amount', 1000, 'note', 'thử')); e := 'KHÔNG khoá !!!'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   quản lý thêm phiếu rút T11: ' || left(e, 180);
    perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
    begin perform public.app_fund_withdraw_save(null, jsonb_build_object('branch_id', br, 'method', 'tien_mat', 'kind', 'cuoi_thang', 'wdate', '2026-11-30', 'amount', 1000, 'note', 'thử')); e := 'Chủ thêm được'; exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Chủ thêm phiếu rút T11: ' || left(e, 180) || ' · nhật ký ' || (select string_agg(action, ',' order by id) from public.fin_money_close_log where branch_id = br and month = '2026-11');
    perform set_config('request.jwt.claims', json_build_object('sub', uq, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uq, true);
    begin perform public.app_fin_tien_mo(br, '2026-11', 'chạy thử'); e := 'mở lại được, còn dòng chốt: ' || exists (select 1 from public.fin_money_closes where branch_id = br and month = '2026-11'); exception when others then e := sqlerrm; end;
    kq := kq || chr(10) || '   Mở lại Chốt tiền: ' || left(e, 160);
  exception when others then kq := kq || chr(10) || '   LỖI Chốt tiền: ' || sqlerrm;
  end;
  raise exception 'REPORT>> %', kq;
end $thu27$;
"""
SQL = SQL.replace('@CA@', str(CA)).replace('@SO@', str(SO))
open(os.path.join(G, 'kiem_tra', 'chay_thu_271_272.sql'), 'w', encoding='utf-8').write(SQL)
print('đã sinh kiem_tra/chay_thu_271_272.sql', len(SQL))
