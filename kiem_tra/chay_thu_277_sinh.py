#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_277.sql: CHẠY THỬ tệp 277 trên máy chủ thật, khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_277_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_277.sql
Báo: danh sách việc Chốt tiền từng quán × tháng 11 / 12 trước – sau; việc Hàng kho tổng + việc để xem; nút "Quán chưa mở cả tháng" ở LLB tháng 11
(ghi, bỏ, ghi lại; các chỗ phải bị chặn); tồn quỹ TM / TK 30/11 + hôm nay, lãi T11 / T12 của mọi quán (phải Y NGUYÊN). Không in tên người."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '277_chot_thang_viec.sql'), encoding='utf-8').read()
assert '$nap1$' not in f1
DOC = """  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s77 values (LAN, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (LAN, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (LAN, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (LAN, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (LAN, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (LAN, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
    insert into _d77 values (LAN, b.ma, '2026-11', public.app__tien_dk(b.id, '2026-11')), (LAN, b.ma, '2026-12', public.app__tien_dk(b.id, '2026-12'));
  end loop;
"""
SQL = r"""-- CHẠY THỬ tệp 277 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_277_sinh.py. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu77$
declare u text; b record; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; n int; e text; llb bigint; lhp bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s77(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _d77(lan int, noi text, m text, dk jsonb) on commit drop;
""" + DOC.replace('LAN', '1') + r"""  execute $nap1$
""" + f1 + r"""
$nap1$;
  -- nạp lần hai: chạy lại nhiều lần không lỗi
  execute $nap1$
""" + f1 + r"""
$nap1$;
""" + DOC.replace('LAN', '2') + r"""  kq := 'Nạp tệp 277 hai lần: được. Sổ tệp có 277: ' || exists (select 1 from public.app_migrations where file = '277_chot_thang_viec.sql');
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || '=== ' || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s77 a join _s77 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
    for x in select jsonb_build_object('m', a.m, 'cu', a.dk, 'moi', c.dk) from _d77 a join _d77 c on c.lan = 2 and c.noi = a.noi and c.m = a.m where a.lan = 1 and a.noi = b.ma order by a.m loop
      kq := kq || chr(10) || '  ' || (x ->> 'm') || ' trước: ' || (select string_agg((v ->> 'k') || '=' || (v ->> 'n'), ' ') from jsonb_array_elements(x -> 'cu' -> 'items') v) || ' · ok ' || (x -> 'cu' ->> 'ok')
        || chr(10) || '          sau: ' || (select string_agg((v ->> 'k') || '=' || (v ->> 'n'), ' ') from jsonb_array_elements(x -> 'moi' -> 'items') v) || ' · ok ' || (x -> 'moi' ->> 'ok')
        || ' · việc cũ y nguyên: ' || ((select jsonb_agg(v) from jsonb_array_elements(x -> 'cu' -> 'items') v)
                                       = (select jsonb_agg(v - 'chua_mo' - 'thang_ghi') from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' <> 'kho'))
        || chr(10) || '          kho: ' || coalesce((select (v ->> 'text') || ' ' || (v -> 'list')::text from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'kho'), '?')
        || chr(10) || '          để xem: ' || coalesce((select string_agg((v ->> 'k') || '[' || (v ->> 'ai') || ']=' || (v ->> 'n') || case when (v ->> 'n')::int > 0 then ' ' || (v ->> 'text') || case when jsonb_array_length(v -> 'list') > 0 then ' ' || (v -> 'list')::text else '' end else '' end, ' | ') from jsonb_array_elements(x -> 'moi' -> 'xem') v), '?')
        || chr(10) || '          phiếu: chua_mo ' || coalesce((select v ->> 'chua_mo' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?')
        || ' · thang_ghi ' || coalesce((select v ->> 'thang_ghi' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?')
        || ' · ' || coalesce((select v ->> 'text' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?');
    end loop;
  end loop;
  -- app_fin_tien_xem (đường web) trả 'xem'
  select id into llb from public.branches where coalesce(display_code, code) = 'LLB';
  select id into lhp from public.branches where coalesce(display_code, code) = 'LHP';
  kq := kq || chr(10) || '--- app_fin_tien_xem(LHP, 11): số việc ' || jsonb_array_length(public.app_fin_tien_xem(lhp, '2026-11') -> 'dk' -> 'items') || ', để xem ' || jsonb_array_length(public.app_fin_tien_xem(lhp, '2026-11') -> 'dk' -> 'xem');
  -- nút Quán chưa mở cả tháng
  begin n := public.app_fin_chua_mo_thang(lhp, '2026-11', 'thử', false); kq := kq || chr(10) || '   LHP 11 (có phiếu): GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LHP 11 (có phiếu): chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-12', 'thử', false); kq := kq || chr(10) || '   LLB 12 (tháng chưa hết): GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 12 (tháng chưa hết): chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', '  ', false); kq := kq || chr(10) || '   LLB 11 không lý do: GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 không lý do: chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', 'x', true); kq := kq || chr(10) || '   LLB 11 bỏ khi chưa ghi: BỎ ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 bỏ khi chưa ghi: chặn — ' || sqlerrm; end;
  n := public.app_fin_chua_mo_thang(llb, '2026-11', 'Quán chưa khai trương', false);
  x := (select v from jsonb_array_elements(public.app__tien_dk(llb, '2026-11') -> 'items') v where v ->> 'k' = 'phieu');
  kq := kq || chr(10) || '   LLB 11 ghi: ' || n || ' ca · mục phiếu sau khi ghi: n=' || (x ->> 'n') || ' · ' || (x ->> 'text') || ' · thang_ghi ' || (x ->> 'thang_ghi') || ' · chua_mo ' || (x ->> 'chua_mo')
    || ' · ca_thieu_phieu ' || (select count(*) from public.ca_thieu_phieu c where c.branch_id = llb and c.ca_thang) || ' dòng, thiếu phiếu còn ' || (select count(*) from public.app__ca_thieu(llb, '2026-11') t where t.kind is null)
    || ' · nhật ký: ' || coalesce((select l.action || ' ' || l.detail from public.audit_log l where l.action = 'ca_thieu_phieu' order by l.id desc limit 1), '?');
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', 'lần hai', false); kq := kq || chr(10) || '   LLB 11 ghi lần hai: GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 ghi lần hai: chặn — ' || sqlerrm; end;
  n := public.app_fin_chua_mo_thang(llb, '2026-11', null, true);
  x := (select v from jsonb_array_elements(public.app__tien_dk(llb, '2026-11') -> 'items') v where v ->> 'k' = 'phieu');
  kq := kq || chr(10) || '   LLB 11 bỏ: ' || n || ' ca · mục phiếu: n=' || (x ->> 'n') || ' · chua_mo ' || (x ->> 'chua_mo') || ' · thiếu phiếu còn ' || (select count(*) from public.app__ca_thieu(llb, '2026-11') t where t.kind is null);
  raise exception 'REPORT>> %', kq;
end $thu77$;
"""
open(os.path.join(G, 'kiem_tra', 'chay_thu_277.sql'), 'w', encoding='utf-8').write(SQL)
print('ok', len(SQL))
