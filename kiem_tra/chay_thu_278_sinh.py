#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_278.sql: CHẠY THỬ tệp 278 trên máy chủ thật, khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_278_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_278.sql
Ca thử: ca 54 (LHP 02/11, phiếu chi cũ 3 + 4 đã thành Nợ Kho tổng ngoài ca). Không in tên người, không in ghi chú."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '278_phieu_ck_cu_sua.sql'), encoding='utf-8').read()
assert '$nap1$' not in f1
CA, P1, P2 = 54, 3, 4
# số liệu từng quán: tồn TM / TK 30/11 + hôm nay, lãi T11 / T12
DOC = """  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s78 values (LAN, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (LAN, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (LAN, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (LAN, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (LAN, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (LAN, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
"""
# cùng số liệu nhưng tạm coi ca thử đã Hoàn thành (khối con tự hoàn tác) — để so tồn quỹ khi tiền của ca đã vào sổ
DONE = """  begin
    insert into public.stc_ca_done(report_id, by_account) values (@CA@, null);
    dLAN := (select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
              '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay)))
             from public.branches br where br.status = 'Đang hoạt động');
    raise exception 'thoi78';
  exception when others then if sqlerrm <> 'thoi78' then kq := kq || chr(10) || 'đo khi ca Hoàn thành LỖI: ' || sqlerrm; end if; end;
"""
# trạng thái ca thử + nợ Kho tổng của quán
CAX = """'ca @CA@: còn chuyển khoản ' || coalesce(public.app__ca_money(@CA@) ->> 'ck_left', '?') || ' · tiền mặt ' || coalesce(public.app__ca_money(@CA@) ->> 'tm_left', '?')
      || ' · Nợ CK của ca ' || coalesce(public.app__ca_money(@CA@) ->> 'ck_new', '?') || ' · NH nhận ' || coalesce(public.app__ca_money(@CA@) ->> 'bank_received', '?')
      || ' · chuyển ra TK ' || coalesce((select string_agg(x.account_id || ':' || coalesce(x.transfers_out, 0), ',') from public.bank_account_balances x where x.report_id = @CA@ and coalesce(x.transfers_out, 0) <> 0), '0')
      || ' · Kho tổng nợ quán (còn mở) ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d join public.debt_people p on p.id = d.person_id
            where d.branch_id = (select branch_id from public.shift_reports where id = @CA@) and p.grp = 'kho' and d.closed_at is null and d.amount > 0 and not exists (select 1 from public.shift_debts z where z.split_from = d.id))
      || ' (trong đó của ca ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d where d.report_id = @CA@ and d.kind = 'ck' and d.grp = 'kho') || ')'
      || ' · phiếu cũ còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = @CA@)
      || ' · nợ ngoài ca 71/72 còn ' || (select count(*) from public.shift_debts d where d.id in (71, 72))
      || ' · cho vay 14/15 còn ' || (select count(*) from public.branch_loans l where l.id in (14, 15))
      || ' · tiền CK của ca trong sổ (khi Hoàn thành) ' || coalesce((select f.amount from public.app__fund_ca_all((select branch_id from public.shift_reports where id = @CA@), '2026-11-02', '2026-11-02') f where f.report_id = @CA@ and f.pm = 'chuyen_khoan'), 0)"""
SQL = r"""-- CHẠY THỬ tệp 278 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_278_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Nạp tệp: app_ca_ve_quy của mọi ca từ 01/11 (bỏ phần thêm của tệp 278) phải Y NGUYÊN.
-- 2) Phiếu chi cũ có loan_id: đếm theo quán / tháng + nợ đi kèm còn mở / đã trả.
-- 3) Thử Xoá phiếu @P1@ (khối con, hoàn tác): ca thiếu thêm đúng số tiền, nợ ngoài ca + cho vay đi kèm gỡ.
-- 4) Thử nợ đi kèm đã trả một phần (giả trong khối con): Xoá / Sửa bị chặn.
-- 5) Sửa phiếu @P1@ + @P2@ thành Trả hộ Kho tổng (vai Chủ): ca VẪN thiếu như cũ, Kho tổng vẫn nợ quán đủ số (nay là nợ của ca);
--    tồn TM / TK + lãi T11 / T12 của 5 quán: so trước / sau (ca chưa Hoàn thành → tồn TK của quán tạm khác; tạm coi ca Hoàn thành thì phải Y NGUYÊN).
set local lock_timeout = '3s'; set local statement_timeout = '175s';
do $thu78$
declare u text; b record; d1 jsonb; d2 jsonb; k text; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; e text; t text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s78(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _v78(lan int, id bigint, v jsonb) on commit drop;
""" + DOC.replace('LAN', '1') + DONE.replace('LAN', '1').replace('dLAN', 'd1') + r"""  insert into _v78 select 1, x.id, public.app_ca_ve_quy(x.id) from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  kq := 'Sổ tháng bank_ca LHP T11 trước: ' || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31'))) || ' mục' || chr(10) || 'TRƯỚC — ' || """ + CAX + r""";
  execute $nap1$
""" + f1 + r"""
$nap1$;
  insert into _v78 select 2, x.id, public.app_ca_ve_quy(x.id) from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  kq := kq || chr(10) || 'Sổ tháng bank_ca LHP T11: ' || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31'))) || ' mục, trong đó cho vay (l:) '
     || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31')) k2 where k2 like 'l:%');
  kq := kq || chr(10) || 'Nạp tệp: app_ca_ve_quy ' || (select count(*) from _v78 where lan = 1) || ' ca, khác (bỏ phần thêm): '
     || (select count(*) from _v78 a join _v78 c on c.lan = 2 and c.id = a.id where a.lan = 1
           and ((a.v - 'outs') is distinct from (c.v - 'outs')
            or coalesce((select jsonb_agg(o - 'account_id' - 'category_id' - 'no_tra' - 'no_tien') from jsonb_array_elements(c.v -> 'outs') o), '[]') is distinct from coalesce(a.v -> 'outs', '[]')));
  kq := kq || chr(10) || 'Phiếu chi cũ có loan_id: ' || coalesce((select string_agg(q.s, ' · ') from (
       select coalesce(br.display_code, br.code) || ' ' || left(r.work_date, 7) || ': ' || count(*) || ' phiếu ' || sum(o.amount)
              || ' (ca ' || string_agg(r.id::text || case when exists (select 1 from public.stc_ca_done z where z.report_id = r.id) then ' đã HT' else ' chưa HT' end, ', ' order by o.id)
              || ') · nợ đi kèm còn mở ' || sum((public.app__pck_no(o.loan_id) ->> 'tien')::bigint) || ' · đã trả ' || count(*) filter (where (public.app__pck_no(o.loan_id) ->> 'tra')::boolean) s
         from public.shift_bank_outs o join public.shift_reports r on r.id = o.report_id join public.branches br on br.id = r.branch_id
        where o.loan_id is not null group by br.display_code, br.code, left(r.work_date, 7) order by 1) q), 'không có');
  x := public.app_ca_ve_quy(@CA@);
  kq := kq || chr(10) || 'outs ca @CA@: ' || coalesce((select string_agg(o ->> 'id' || ' ' || (o ->> 'amount') || ' loan=' || (o ->> 'loan') || ' no_tien=' || coalesce(o ->> 'no_tien', '-') || ' no_tra=' || coalesce(o ->> 'no_tra', '-') || ' tk=' || coalesce(o ->> 'account_id', '-') || ' nhom=' || coalesce(o ->> 'category_id', '-'), ' | ') from jsonb_array_elements(x -> 'outs') o), '-');
  -- 3) thử Xoá phiếu @P1@
  begin
    perform public.app_ca_bank_out_delete(@P1@, 'thử xoá');
    t := """ + CAX + r""";
    raise exception 'thoi78';
  exception when others then if sqlerrm = 'thoi78' then kq := kq || chr(10) || 'THỬ XOÁ @P1@ — ' || t; else kq := kq || chr(10) || 'THỬ XOÁ @P1@: LỖI !!! ' || sqlerrm; end if; end;
  begin
    perform public.app_ca_bank_out_delete(@P1@, '  ');
    kq := kq || chr(10) || 'Xoá không lý do: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Xoá không lý do: chặn — ' || sqlerrm; end;
  -- 4) nợ đi kèm đã trả một phần (giả): chặn
  begin
    update public.shift_debts set closed_at = '2026-11-20 10:00:00', collect_kind = 'chuyen_khoan', closed_by = (select id from public.accounts where auth_user_id::text = u) where id = 72;
    begin perform public.app_ca_bank_out_delete(@P2@, 'thử'); kq := kq || chr(10) || 'Nợ đi kèm đã trả — Xoá: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || 'Nợ đi kèm đã trả — Xoá: chặn — ' || sqlerrm; end;
    begin perform public.app_ca_bank_out_doi(@P2@, '{"loai":"kho","amount":1560000}', 'thử'); kq := kq || chr(10) || 'Nợ đi kèm đã trả — Sửa: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || 'Nợ đi kèm đã trả — Sửa: chặn — ' || sqlerrm; end;
    raise exception 'thoi78';
  exception when others then if sqlerrm <> 'thoi78' then kq := kq || chr(10) || 'thử nợ đã trả LỖI: ' || sqlerrm; end if; end;
  -- 4b) Sửa sai: thiếu lý do / nhóm kho tổng / số lớn hơn phần thiếu khi chuyển về quỹ → chặn, phiếu cũ còn nguyên
  begin perform public.app_ca_bank_out_doi(@P1@, '{"loai":"kho","amount":3080000}', ''); kq := kq || chr(10) || 'Sửa không lý do: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa không lý do: chặn — ' || sqlerrm; end;
  begin perform public.app_ca_bank_out_doi(@P1@, jsonb_build_object('loai', 'chi', 'amount', 3080000, 'note', 'thử', 'category_id', (select id from public.fin_categories where lower(name) = lower('Nguyên liệu (kho tổng)') limit 1)), 'thử'); kq := kq || chr(10) || 'Sửa → chi nhóm kho tổng: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa → chi nhóm kho tổng: chặn — ' || sqlerrm; end;
  begin perform public.app_ca_bank_out_doi(@P1@, '{"loai":"quy","amount":9999999,"month":"2026-11"}', 'thử'); kq := kq || chr(10) || 'Sửa → về quỹ quá phần thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa → về quỹ quá phần thiếu: chặn — ' || sqlerrm; end;
  kq := kq || chr(10) || '   sau các lần bị chặn: phiếu cũ của ca còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = @CA@) || ', nợ 71/72 còn ' || (select count(*) from public.shift_debts where id in (71, 72));
  -- 4c) Sửa → Chi phí quán (khối con): ca y nguyên, khoản chi CK của ca
  begin
    x := public.app_ca_bank_out_doi(@P1@, jsonb_build_object('loai', 'chi', 'amount', 3080000, 'note', 'thử chi phí', 'category_id', (select id from public.fin_categories where kind = 'chi' and active = 1 and lower(name) <> lower('Nguyên liệu (kho tổng)') order by id limit 1)), 'thử');
    t := 'kết quả ' || x::text || ' · ' || """ + CAX + r""";
    raise exception 'thoi78';
  exception when others then if sqlerrm = 'thoi78' then kq := kq || chr(10) || 'THỬ SỬA @P1@ → Chi phí quán — ' || t; else kq := kq || chr(10) || 'THỬ SỬA → chi: LỖI !!! ' || sqlerrm; end if; end;
  -- 5) Sửa @P1@ + @P2@ thành Trả hộ Kho tổng
  begin
    x := public.app_ca_bank_out_doi(@P1@, jsonb_build_object('loai', 'kho', 'amount', 3080000, 'note', (select note from public.shift_bank_outs where id = @P1@)), 'chuyển thành Nợ Kho tổng của ca');
    x := public.app_ca_bank_out_doi(@P2@, jsonb_build_object('loai', 'kho', 'amount', 1560000, 'note', (select note from public.shift_bank_outs where id = @P2@)), 'chuyển thành Nợ Kho tổng của ca');
    kq := kq || chr(10) || 'SAU SỬA @P1@ + @P2@ → Trả hộ Kho tổng — ' || """ + CAX + r""";
    x := public.app_ca_ve_quy(@CA@);
    kq := kq || chr(10) || '   ve_quy ca @CA@: con ' || coalesce(x ->> 'con', '-') || ' · thiếu ' || coalesce(x ->> 'thieu', '-') || ' · outs ' || jsonb_array_length(x -> 'outs')
       || ' · nhật ký ca: ' || (select string_agg(action, ',' order by id) from public.shift_recon_log where report_id = @CA@ and id > (select coalesce(max(id), 0) - 6 from public.shift_recon_log where report_id = @CA@));
  exception when others then kq := kq || chr(10) || 'SỬA → kho: LỖI !!! ' || sqlerrm; end;
""" + DOC.replace('LAN', '2') + DONE.replace('LAN', '2').replace('dLAN', 'd2') + r"""  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' (đổi ' || (c.so - a.so) || ') !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s78 a join _s78 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma)
      || chr(10) || '   tạm coi ca @CA@ Hoàn thành: ' || coalesce((select string_agg(k2 || ' ' || (d1 -> b.ma ->> k2) || case when (d1 -> b.ma ->> k2) is distinct from (d2 -> b.ma ->> k2) then ' → ' || coalesce(d2 -> b.ma ->> k2, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by k2)
           from jsonb_object_keys(coalesce(d1 -> b.ma, '{}')) k2), '?');
  end loop;
  raise exception 'REPORT>> %', kq;
end $thu78$;
"""
out = SQL.replace('@CA@', str(CA)).replace('@P1@', str(P1)).replace('@P2@', str(P2))
open(os.path.join(G, 'kiem_tra', 'chay_thu_278.sql'), 'w', encoding='utf-8').write(out)
print('ok', len(out))
