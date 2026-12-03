#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_279.sql: CHẠY THỬ tệp 279 (sửa thẳng ở Chốt tháng) trên máy chủ thật, khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_279_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_279.sql
Ca thử (đã Hoàn thành đối soát, tháng 11): 529 LHP (thiếu TM, trừ lương) · 409 LHP (thiếu TM, trừ lương; có khoản thu) · 146 LHP (dư CK, thu khác)
· 513 LHP (không lệch, chưa xử lý gì) · 528 HS (thiếu TM, trừ lương). Không in tên người, không in ghi chú."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '279_sua_thang_chot_thang.sql'), encoding='utf-8').read()
assert '$nap1$' not in f1

# số liệu từng quán: tồn TM / TK 30/11 + hôm nay, lãi T11 / T12 — vào biến jsonb (khối con hoàn tác không xoá biến)
DOC = """(select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
      '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '3 TM nay', public.app__fund_balance(br.id, 'tien_mat', nay),
      '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay), '5 lai T11', (public.app__fin_full(br.id, '2026-11') #>> '{totals,profit}')::bigint,
      '6 lai T12', (public.app__fin_full(br.id, '2026-12') #>> '{totals,profit}')::bigint,
      '7 tien cac ca T11 vao quy', (select coalesce(sum(f.amount), 0) from public.app__fund_ca_all(br.id, '2026-11-01', '2026-11-30') f)::bigint))
   from public.branches br where br.status = 'Đang hoạt động')"""


def st(ca):
    """Trạng thái một ca: lệch, các dòng xử lý, trừ lương, ghép, app__gap238_du, dấu Hoàn thành, dấu soát, còn treo (app__gap_rows)."""
    return f"""('lệch ' || coalesce(public.app__gap238_tien({ca})::text, '?')
      || ' · xử lý: ' || (select coalesce(string_agg(g.item || ' ' || g.kind || ' ' || g.amount || case when coalesce((to_jsonb(g) ->> 'sua_thang')::boolean, false) then ' [BÙ]' when g.auto then ' [tự]' else '' end, ', ' order by g.id), 'không') from public.gap_decisions g where g.report_id = {ca})
      || ' · trừ lương ' || (select coalesce(sum(s.amount), 0) from public.shift_shortfalls s where s.report_id = {ca} and s.status <> 'huy')
      || ' (' || (select count(*) from public.shift_shortfalls s where s.report_id = {ca}) || ' dòng)'
      || ' · ghép ' || (select coalesce(sum(m.amount), 0) from public.gap_matches m where m.short_report = {ca} or m.over_report = {ca})
      || ' · xử lý thừa (gap238_du): ' || coalesce((select string_agg(d.item || ' ' || d.lech || '/' || d.done, ',') from public.app__gap238_du({ca}) d), 'không báo')
      || ' · Hoàn thành ' || exists (select 1 from public.stc_ca_done z where z.report_id = {ca})
      || ' · dấu soát ' || (select count(*) from public.stc_ca_ticks k where k.report_id = {ca})
      || ' · còn treo ' || coalesce((select string_agg(w.item || ' ' || w.remain || ' ' || w.state, ', ') from public.shift_reports q cross join lateral public.app__gap_rows(q.branch_id, q.work_date, q.work_date) w where q.id = {ca} and w.report_id = {ca}), 'không'))"""


def mk(ca, ord_):
    return f"(select t.mkey from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t where q.id = {ca} and t.report_id = {ca} and t.ord = {ord_})"


def kqx(x):
    return f"""'lệch cũ ' || ({x} ->> 'lech_cu') || ' → mới ' || ({x} ->> 'lech_moi') || ' · bù ' || coalesce((select string_agg(bb ->> 'item' || ' ' || (bb ->> 'bu_cu') || '→' || (bb ->> 'bu_moi') || case when (bb ->> 'xu_ly')::boolean then '' else ' (chưa xử lý, không bù)' end, ', ') from jsonb_array_elements({x} -> 'bu') bb), '-')"""


CHU = """  perform set_config('request.jwt.claims', json_build_object('sub', uchu, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uchu, true);"""
AS = lambda v: f"""  perform set_config('request.jwt.claims', json_build_object('sub', {v}, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', {v}, true);"""

SQL = r"""-- CHẠY THỬ tệp 279 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_279_sinh.py. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '175s';
do $thu79$
declare uchu text; uql text; uqlt text; aql bigint; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); d1 jsonb; d2 jsonb; x jsonb; y jsonb; k text; b record; tx text; m1 text; n0 bigint; qbr bigint; qca bigint; qmk text; qpay text; qamt bigint; n1 bigint;
begin
  select a.auth_user_id::text into uchu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  select a.auth_user_id::text into uqlt from public.accounts a where a.system_role = 'ql_tong' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
""" + CHU + r"""
  d1 := """ + DOC + r""";
  n0 := (select count(*) from public.shift_reports r where r.work_date >= '2026-11-01' and exists (select 1 from public.app__gap238_du(r.id)));
  kq := 'TRƯỚC — ca 529: ' || """ + st(529) + r""" || chr(10) || '   ca 409: ' || """ + st(409) + r""" || chr(10) || '   ca 146: ' || """ + st(146) + r"""
     || chr(10) || '   ca 513: ' || """ + st(513) + r""" || chr(10) || '   ca 528: ' || """ + st(528) + r""";
  -- 1) nạp tệp 2 lần
  execute $nap1$
""" + f1 + r"""
$nap1$;
  execute $nap1$
""" + f1 + r"""
$nap1$;
  kq := kq || chr(10) || 'Nạp tệp 2 lần: được. Cột gap_decisions.sua_thang: ' || exists (select 1 from information_schema.columns where table_name = 'gap_decisions' and column_name = 'sua_thang')
     || ' · số ca bị báo "xử lý thừa" (app__gap238_du, T11–T12): trước ' || n0 || ', sau ' || (select count(*) from public.shift_reports r where r.work_date >= '2026-11-01' and exists (select 1 from public.app__gap238_du(r.id)));
  -- 2) ca 529: xem trước rồi sửa thật khoản chi 23.000 → 13.000
  m1 := """ + mk(529, 1) + r""";
  x := public.app_fin_ca_move_save(529, m1, '{"kind":"tien_mat","amount":-13000}', null, true);
  kq := kq || chr(10) || 'CA 529 XEM TRƯỚC chi 23.000→13.000: ' || """ + kqx('x') + r""" || chr(10) || '   sau xem trước (phải y như TRƯỚC): ' || """ + st(529) + r""";
  x := public.app_fin_ca_move_save(529, m1, '{"kind":"tien_mat","amount":-13000}', 'thử: chi ghi nhầm', false);
  kq := kq || chr(10) || 'CA 529 SỬA THẬT: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(529) + r"""
     || chr(10) || '   nhật ký ca: ' || (select string_agg(l.action, ',' order by l.id) from public.shift_recon_log l where l.report_id = 529 and l.at >= to_char(public.vn_now() - interval '1 minute', 'YYYY-MM-DD HH24:MI:SS'))
     || ' · phiếu thu khác bù: ' || coalesce((select e.kind || ' ' || e.amount || ' no_fund=' || e.no_fund || ' nhóm=' || e.category_id from public.gap_decisions g join public.fin_entries e on e.id = g.fin_entry_id where g.report_id = 529 and g.sua_thang), 'không');
  -- 3) sửa ngược lại 13.000 → 23.000 → dòng bù biến mất
  m1 := x ->> 'mkey';
  x := public.app_fin_ca_move_save(529, m1, '{"kind":"tien_mat","amount":-23000}', 'thử: trả lại', false);
  kq := kq || chr(10) || 'CA 529 SỬA NGƯỢC 13.000→23.000: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(529) + r"""
     || ' · phiếu bù còn ' || (select count(*) from public.fin_entries e where e.note like '%sửa thẳng ở Chốt tháng%' and e.branch_id = 1);
  -- giữ lại một lần sửa 529 cho phần so tồn quỹ / lãi
  m1 := x ->> 'mkey';
  x := public.app_fin_ca_move_save(529, m1, '{"kind":"tien_mat","amount":-13000}', 'thử: chi ghi nhầm', false);
  -- 4) ca 409: khoản THU 200.000 → 230.000 (ca thiếu 6.000 đã trừ lương → thành dư 24.000)
  m1 := (select t.mkey from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t where q.id = 409 and t.report_id = 409 and t.amount = 200000 and t.auto is null limit 1);
  y := (select to_jsonb(t) from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t where q.id = 409 and t.report_id = 409 and t.mkey = m1);
  x := public.app_fin_ca_move_save(409, m1, jsonb_build_object('kind', y ->> 'pay', 'amount', (y ->> 'amount')::bigint + 30000), 'thử: thu ghi thiếu', false);
  kq := kq || chr(10) || 'CA 409 SỬA THU ' || (y ->> 'amount') || '→' || ((y ->> 'amount')::bigint + 30000) || ': ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(409) + r""";
  -- 5) ca 146 (dư CK 100.000 đã thu khác): thu CK 30.000 → 10.000 (khối con, hoàn tác)
  begin
    m1 := (select t.mkey from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t where q.id = 146 and t.report_id = 146 and t.amount = 30000 and t.auto is null limit 1);
    x := public.app_fin_ca_move_save(146, m1, '{"kind":"chuyen_khoan","amount":10000}', 'thử', false);
    tx := 'CA 146 SỬA THU CK 30.000→10.000: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(146) + r""";
    raise exception 'thoi79';
  exception when others then if sqlerrm = 'thoi79' then kq := kq || chr(10) || tx; else kq := kq || chr(10) || 'CA 146: LỖI !!! ' || sqlerrm; end if; end;
  -- 6) ca 513 (không lệch, chưa xử lý gì): thu CK 100.000 → 120.000 → không bù, số treo đổi theo (khối con)
  begin
    x := public.app_fin_ca_move_save(513, (select t.mkey from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t where q.id = 513 and t.report_id = 513 and t.amount = 100000 and t.auto is null limit 1), '{"kind":"chuyen_khoan","amount":120000}', 'thử', false);
    tx := 'CA 513 (chưa xử lý) SỬA THU: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(513) + r""";
    raise exception 'thoi79';
  exception when others then if sqlerrm = 'thoi79' then kq := kq || chr(10) || tx; else kq := kq || chr(10) || 'CA 513: LỖI !!! ' || sqlerrm; end if; end;
  -- 7) ca 528: XOÁ khoản chi 40.000 (thiếu 16.000 trừ lương → dư 24.000) rồi THÊM lại (khối con)
  begin
    x := public.app_fin_ca_move_save(528, """ + mk(528, 1) + r""", '{"delete":true}', 'thử xoá', false);
    tx := 'CA 528 XOÁ chi 40.000: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(528) + r""";
    x := public.app_fin_ca_move_save(528, null, jsonb_build_object('kind', 'tien_mat', 'amount', -40000, 'note', 'thử thêm lại', 'category_id', 1), 'thử thêm', false);
    tx := tx || chr(10) || 'CA 528 THÊM lại chi 40.000: ' || """ + kqx('x') + r""" || chr(10) || '   sau: ' || """ + st(528) + r""";
    raise exception 'thoi79';
  exception when others then if sqlerrm = 'thoi79' then kq := kq || chr(10) || tx; else kq := kq || chr(10) || 'CA 528: LỖI !!! ' || sqlerrm; end if; end;
  -- 8) chặn: không lý do; ca chưa Hoàn thành; khoản tự động
  begin perform public.app_fin_ca_move_save(529, """ + mk(529, 1) + r""", '{"amount":-14000}', '  ', false); kq := kq || chr(10) || 'Không lý do: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Không lý do: chặn — ' || sqlerrm; end;
  begin perform public.app_fin_ca_move_save(385, null, '{"kind":"tien_mat","amount":-1000,"note":"thử"}', 'thử', false); kq := kq || chr(10) || 'Ca chưa Hoàn thành: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Ca chưa Hoàn thành: chặn — ' || sqlerrm; end;
  begin perform public.app_fin_ca_move_save(529, """ + mk(529, 2) + r""", '{"amount":-1000}', 'thử', false); kq := kq || chr(10) || 'Khoản tự động (khách mượn): LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Khoản tự động: chặn — ' || sqlerrm; end;
  -- 9) quản lý (app__stc_can) của một quán: trước Chốt tiền sửa được + xem trước không lý do; sau Chốt tiền bị chặn
  for b in select a.id, a.auth_user_id::text u, br.id bid from public.accounts a cross join public.branches br where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null and br.status = 'Đang hoạt động' order by a.id, br.id loop
""" + AS('b.u') + r"""
    if public.app__stc_can(b.bid) then uql := b.u; aql := b.id; qbr := b.bid; exit; end if;
  end loop;
  if uql is not null then
    select q.id, t.mkey, t.pay, t.amount into qca, qmk, qpay, qamt from public.shift_reports q cross join lateral public.app__tc_moves_x(q.branch_id, q.work_date, q.work_date) t
     where q.branch_id = qbr and q.work_date between '2026-11-01' and '2026-11-30' and t.report_id = q.id and t.auto is null and t.amount < -1000
       and exists (select 1 from public.stc_ca_done d where d.report_id = q.id) and not public.app__tc_move_ka(q.id, t.mkey)
       and not exists (select 1 from public.branch_loans l where l.report_id = q.id and l.mkey = t.mkey) and not exists (select 1 from public.shift_debts z where z.mv_report = q.id and z.mv_key = t.mkey)
     order by exists (select 1 from public.app__gap238_xl(q.id)) desc, q.work_date desc limit 1;
  end if;
  if uql is null or qca is null then kq := kq || chr(10) || 'Không có quản lý nào được sửa thu chi của quán nào (app__stc_can) — bỏ phần thử vai quản lý.';
  else
""" + AS('uql') + r"""
    begin
      x := public.app_fin_ca_move_save(qca, qmk, jsonb_build_object('kind', qpay, 'amount', qamt + 1000), 'thử quản lý', false);
      tx := 'Quản lý (cơ sở ' || qbr || ', ca ' || qca || ', chi ' || qamt || '→' || (qamt + 1000) || ') sửa khi chưa Chốt tiền: được — ' || """ + kqx('x') + r""";
      raise exception 'thoi79';
    exception when others then if sqlerrm = 'thoi79' then kq := kq || chr(10) || tx; else kq := kq || chr(10) || 'Quản lý sửa (chưa Chốt tiền): LỖI !!! ' || sqlerrm; end if; end;
    begin
      x := public.app_fin_ca_move_save(qca, qmk, jsonb_build_object('kind', qpay, 'amount', qamt + 2000), null, true);
      kq := kq || chr(10) || 'Quản lý xem trước (chưa ghi lý do): được — ' || """ + kqx('x') + r""";
    exception when others then kq := kq || chr(10) || 'Quản lý xem trước: LỖI !!! ' || sqlerrm; end;
    begin
      insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) select qbr, '2026-11', aql, 'thử', t2.tm, t2.ck from public.app__tien_tong(qbr, '2026-11') t2;
      begin perform public.app_fin_ca_move_save(qca, qmk, jsonb_build_object('kind', qpay, 'amount', qamt + 1000), 'thử', false); kq := kq || chr(10) || 'Quản lý sau Chốt tiền: LƯU ĐƯỢC !!!';
      exception when others then kq := kq || chr(10) || 'Quản lý sau Chốt tiền: chặn — ' || sqlerrm; end;
      raise exception 'thoi79';
    exception when others then if sqlerrm <> 'thoi79' then kq := kq || chr(10) || 'thử quản lý sau Chốt tiền LỖI: ' || sqlerrm; end if; end;
  end if;
""" + CHU + r"""
  insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck)
  select 1, '2026-11', (select id from public.accounts where auth_user_id::text = uqlt), 'thử', t2.tm, t2.ck from public.app__tien_tong(1, '2026-11') t2;
""" + AS('uqlt') + r"""
  begin perform public.app_fin_ca_move_save(529, """ + mk(529, 1) + r""", '{"amount":-12000}', 'thử', false); kq := kq || chr(10) || 'Quản lý tổng sau Chốt tiền: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Quản lý tổng sau Chốt tiền: chặn — ' || sqlerrm; end;
""" + CHU + r"""
  begin
    n0 := (select count(*) from public.notifications);
    x := public.app_fin_ca_move_save(529, """ + mk(529, 1) + r""", '{"kind":"tien_mat","amount":-12000}', 'thử Chủ sửa sau Chốt tiền', false);
    tx := 'Chủ sửa sau Chốt tiền: được — ' || """ + kqx('x') + r""" || ' · dấu Chốt tiền còn ' || (select count(*) from public.fin_money_closes where branch_id = 1 and month = '2026-11')
      || ' · nhật ký chu_sua ' || (select count(*) from public.fin_money_close_log where branch_id = 1 and month = '2026-11' and action = 'chu_sua')
      || ' · thông báo mới ' || ((select count(*) from public.notifications) - n0)
      || ' (gửi người đã Chốt tiền: ' || exists (select 1 from public.notifications nn where nn.account_id = (select by_account from public.fin_money_closes where branch_id = 1 and month = '2026-11') and nn.title like 'Chủ sửa tiền%') || ')'
      || ' · tổng sổ đã chốt khớp sổ: ' || (select (c.rows_tm, c.rows_ck) = (t2.tm, t2.ck) from public.fin_money_closes c, public.app__tien_tong(1, '2026-11') t2 where c.branch_id = 1 and c.month = '2026-11');
    raise exception 'thoi79';
  exception when others then if sqlerrm = 'thoi79' then kq := kq || chr(10) || tx; else kq := kq || chr(10) || 'Chủ sửa sau Chốt tiền: LỖI !!! ' || sqlerrm; end if; end;
  delete from public.fin_money_closes where branch_id = 1 and month = '2026-11' and note = 'thử';
  -- 10) tháng đã chốt: Chủ cũng bị chặn
  begin
    insert into public.fin_month_closes(branch_id, month, note) values (1, '2026-11', 'thử');
    begin perform public.app_fin_ca_move_save(529, """ + mk(529, 1) + r""", '{"amount":-12000}', 'thử', false); kq := kq || chr(10) || 'Tháng đã chốt (Chủ): LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || 'Tháng đã chốt (Chủ): chặn — ' || sqlerrm; end;
    raise exception 'thoi79';
  exception when others then if sqlerrm <> 'thoi79' then kq := kq || chr(10) || 'thử tháng đã chốt LỖI: ' || sqlerrm; end if; end;
  -- 11) đường cũ (trang đối soát ca, không có cờ) vẫn chặn ca đã Hoàn thành
  begin perform public.app_ds2_move_save(409, """ + mk(409, 1) + r""", '{"amount":200000}', 'thử'); kq := kq || chr(10) || 'Đường cũ app_ds2_move_save ca đã Hoàn thành: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Đường cũ app_ds2_move_save ca đã Hoàn thành: chặn — ' || sqlerrm; end;
  -- 12) kiểm lúc kết thúc giao dịch (app__gap238_kiem) — gọi như trigger cuối giao dịch
  begin perform public.app__gap238_kiem(); kq := kq || chr(10) || 'app__gap238_kiem cuối giao dịch: không báo lỗi';
  exception when others then kq := kq || chr(10) || 'app__gap238_kiem cuối giao dịch: LỖI !!! ' || sqlerrm; end;
  -- 13) tồn quỹ / lãi 5 quán trước / sau (đang giữ: ca 529 chi 23.000→13.000, ca 409 thu +30.000)
  d2 := """ + DOC + r""";
  kq := kq || chr(10) || 'GIỮ LẠI: ca 529 chi 23.000→13.000 (TM, LHP 30/11) + ca 409 thu +30.000 (LHP 20/11). Mong đợi: tồn quỹ y nguyên (quỹ theo tiền thật đếm / ngân hàng; sửa khoản chỉ đổi số lệch của ca); lãi T11 LHP y nguyên (chi −10.000 bù bằng quán chịu 10.000; thu +30.000 bù bằng quán chịu 30.000); quán khác y nguyên.';
  for b in select coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(k2 || ' ' || (d1 -> b.ma ->> k2) || case when (d1 -> b.ma ->> k2) is distinct from (d2 -> b.ma ->> k2) then ' → ' || coalesce(d2 -> b.ma ->> k2, '?') || ' (đổi ' || ((d2 -> b.ma ->> k2)::bigint - (d1 -> b.ma ->> k2)::bigint) || ')' else ' (y nguyên)' end, ' · ' order by k2)
      from jsonb_object_keys(d1 -> b.ma) k2);
  end loop;
  raise exception 'REPORT>> %', kq;
end $thu79$;
"""
out = os.path.join(G, 'kiem_tra', 'chay_thu_279.sql')
open(out, 'w', encoding='utf-8').write(SQL)
print(out, len(SQL))
