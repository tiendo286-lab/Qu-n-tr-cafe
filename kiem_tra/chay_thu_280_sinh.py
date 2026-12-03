#!/usr/bin/env python3
"""Sinh kiem_tra/chay_thu_280.sql: CHẠY THỬ tệp 280 (luật chốt tiền đợt 4 — kế toán đổi Fabi / số dư ngân hàng) trên máy chủ thật.
Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Chạy ngoài giờ giao ca.
Sửa tệp SQL thì chạy lại:  python3 kiem_tra/chay_thu_280_sinh.py   rồi   python3 ~/milano-pg/lct/q.py -f kiem_tra/chay_thu_280.sql
Ca thử (đã Hoàn thành đối soát, chưa xử lý lệch): 408 ĐK Tối 20/11 (có tệp Fabi + số dư ngân hàng) · 414 ĐK Sáng 21/11 (ca sau của 408)
· 541 ĐK 01/12 (tháng 12, cho phần tải nhiều tệp). Vai kế toán = tài khoản có quyền Kế toán cộng thêm. Không in tên người."""
import os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f1 = open(os.path.join(G, 'supabase', '280_ke_toan_doi_so.sql'), encoding='utf-8').read().replace("set local lock_timeout = '3s';", '')
assert '$nap1$' not in f1

DOC = """(select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
      '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '3 TM nay', public.app__fund_balance(br.id, 'tien_mat', nay),
      '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay), '5 lai T11', (public.app__fin_full(br.id, '2026-11') #>> '{totals,profit}')::bigint,
      '6 lai T12', (public.app__fin_full(br.id, '2026-12') #>> '{totals,profit}')::bigint))
   from public.branches br where br.status = 'Đang hoạt động')"""


def st(ca):
    return f"""('Hoàn thành ' || exists (select 1 from public.stc_ca_done z where z.report_id = {ca}) || ' · recon ' || coalesce((select recon_status from public.shift_reports where id = {ca}), '?')
      || ' · lệch ' || coalesce(public.app__gap238_tien({ca})::text, '?'))"""


def ds(ca):
    return f"""coalesce((select string_agg('[' || d.nguon || ' · mở lại ' || d.da_mo_lai || ' · bỏ Chốt tiền ' || d.bo_chot_tien || coalesce(' ' || d.thang_bo, '')
      || ' · ' || coalesce(public.app__doi_so_chu(d.cu, d.moi), 'số không đổi') || coalesce(' · ' || d.ghi_chu, '') || case when d.xong_at is not null then ' · ĐÃ XONG' else '' end || ']', ' ' order by d.id)
      from public.ca_doi_so d where d.report_id = {ca}), 'không có dòng')"""


def fr(var, extra="'{}'::jsonb"):
    return f"({var} || {extra})"


AS = lambda v: f"""  perform set_config('request.jwt.claims', json_build_object('sub', {v}, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', {v}, true);
"""
MOI = """  perform set_config('app.doi_so', '', true), set_config('app.doi_so_nguon', '', true), set_config('app.gap238', '', true);   -- như giao dịch mới
"""
XONG = """  set constraints all immediate; set constraints all deferred;   -- chạy các bước cuối giao dịch (như lúc COMMIT)
"""
BAO = """(select count(*) from public.notifications n where n.id > nid0 and n.title like 'Kế toán đổi số%')"""

SQL = r"""-- CHẠY THỬ tệp 280 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_280_sinh.py. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '175s';
do $thu80$
declare ukt text; uchu text; uqlx text; aql bigint; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); d1 jsonb; d2 jsonb; b record; tx text;
  g408 jsonb; g541 jsonb; x jsonb; nid0 bigint; n1 bigint;
begin
  select a.auth_user_id::text into ukt from public.accounts a join public.account_perms p on p.account_id = a.id and p.perm = 'ke_toan'
   where coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  select a.auth_user_id::text into uchu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  select a.id into aql from public.accounts a where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.id = any(public.app__pc_who(1, 'branch', 2)) order by a.id limit 1;
  select auth_user_id::text into uqlx from public.accounts where id = aql;
  select max(id) into nid0 from public.notifications;
  select jsonb_build_object('ma_ca', f.ma_ca, 'store', f.store_name, 'open', to_char(f.open_at::timestamp, 'DD/MM/YYYY HH24:MI'), 'close', to_char(f.close_at::timestamp, 'DD/MM/YYYY HH24:MI'),
      'dau', f.dau, 'cuoi', f.cuoi, 'net', f.net, 'hd', f.hd, 'tong', f.tong, 'pay', f.pay, 'tra_no', f.tra_no, 'sua', f.sua, 'bills', f.bills, 'items', f.items, 'groups', f.groups,
      'tm', f.tm, 'ck', f.ck, 'no', f.no, 'ten_file', 'thu_408.xlsx') into g408 from public.fabi_shifts f where f.report_id = 408;
  select jsonb_build_object('ma_ca', f.ma_ca, 'store', f.store_name, 'open', to_char(f.open_at::timestamp, 'DD/MM/YYYY HH24:MI'), 'close', to_char(f.close_at::timestamp, 'DD/MM/YYYY HH24:MI'),
      'dau', f.dau, 'cuoi', f.cuoi, 'net', f.net, 'hd', f.hd, 'tong', f.tong, 'pay', f.pay, 'tra_no', f.tra_no, 'sua', f.sua, 'bills', f.bills, 'items', f.items, 'groups', f.groups,
      'tm', f.tm, 'ck', f.ck, 'no', f.no, 'ten_file', 'thu_541.xlsx') into g541 from public.fabi_shifts f where f.report_id = 541;
""" + AS('uchu') + r"""
  d1 := """ + DOC + r""";
  kq := 'TRƯỚC — ca 408: ' || """ + st(408) + r""" || chr(10) || '   ca 414: ' || """ + st(414) + r""" || chr(10) || '   ca 541: ' || """ + st(541) + r""";
  kq := kq || chr(10) || 'Quán đang Chốt tiền: ' || (select count(*) from public.fin_money_closes) || ' · tháng đã chốt: ' || (select count(*) from public.fin_month_closes)
     || ' · ca đã Hoàn thành T11–T12: ' || (select count(*) from public.stc_ca_done d join public.shift_reports r on r.id = d.report_id where r.work_date >= '2026-11-01');
  -- 0) TRƯỚC tệp 280: tháng đã Chốt tiền thì kế toán đổi số dư ngân hàng của ca bị chặn (chặn tạm của tệp 274)
  begin
    insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) select 2, '2026-11', aql, 'thử', t2.tm, t2.ck from public.app__tien_tong(2, '2026-11') t2;
""" + AS('ukt') + r"""
    begin update public.bank_account_balances set closing = closing + 100000 where report_id = 408 and account_id = 2; kq := kq || chr(10) || '0) TRƯỚC 280, đã Chốt tiền, kế toán đổi số dư: LƯU ĐƯỢC';
    exception when others then kq := kq || chr(10) || '0) TRƯỚC 280, đã Chốt tiền, kế toán đổi số dư: chặn — ' || sqlerrm; end;
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '0) LỖI !!! ' || sqlerrm; end if; end;
""" + AS('uchu') + r"""
  -- 1) nạp tệp 2 lần
  execute $nap1$
""" + f1 + r"""
$nap1$;
  execute $nap1$
""" + f1 + r"""
$nap1$;
  kq := kq || chr(10) || '1) Nạp tệp 2 lần: được. Dòng ca_doi_so: ' || (select count(*) from public.ca_doi_so) || ' · trigger: '
     || (select count(*) from pg_trigger t where t.tgname in ('a00_doi_so', 'a1_doi_so', 'zz_doi_so_xong'));
""" + AS('ukt') + r"""
  -- 2) tải lại đúng tệp cũ (số không đổi) → không mở lại, không có dòng
  begin
""" + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408));
""" + XONG + r"""
    kq := kq || chr(10) || '2) Tải lại đúng tệp Fabi cũ ca 408: ' || coalesce(x -> 0 ->> 'status', '?') || ' · ' || """ + st(408) + r""" || ' · ' || """ + ds(408) + r""";
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '2) LỖI !!! ' || sqlerrm; end if; end;
  -- 3) chỉ đổi số hoá đơn (số tiền ca không đổi) → không mở lại, không có dòng
  begin
""" + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('hd', coalesce((g408 ->> 'hd')::int, 0) + 1)));
""" + XONG + r"""
    kq := kq || chr(10) || '3) Đổi số hoá đơn (+1), tiền không đổi, ca 408: ' || coalesce(x -> 0 ->> 'status', '?') || ' · ' || """ + st(408) + r""" || ' · ' || """ + ds(408) + r""";
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '3) LỖI !!! ' || sqlerrm; end if; end;
  -- 4) quán CHƯA Chốt tiền: kế toán đổi Fabi (bán tiền mặt +50.000) → ca tự mở lại + dòng ca_doi_so; rồi tải lại tệp cũ (đổi về) → vẫn MỘT dòng
  begin
""" + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('tm', (g408 ->> 'tm')::bigint + 50000, 'tong', (g408 ->> 'tong')::bigint + 50000)));
""" + XONG + r"""
    kq := kq || chr(10) || '4) CHƯA Chốt tiền, đổi Fabi TM +50.000 ca 408: ' || coalesce(x -> 0 ->> 'status', '?') || coalesce(' ' || (x -> 0 ->> 'error'), '') || chr(10) || '   sau: ' || """ + st(408) + r"""
       || chr(10) || '   ca_doi_so: ' || """ + ds(408) + r""" || chr(10) || '   chuông "Kế toán đổi số": ' || """ + BAO + r"""
       || ' · nhật ký ca: ' || (select string_agg(l.action, ',' order by l.id) from public.shift_recon_log l where l.report_id = 408 and l.at >= to_char(public.vn_now() - interval '1 minute', 'YYYY-MM-DD HH24:MI:SS'));
""" + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408));
""" + XONG + r"""
    kq := kq || chr(10) || '   đổi về số cũ (tải lại tệp cũ): ' || """ + st(408) + r""" || chr(10) || '   ca_doi_so: ' || """ + ds(408) + r""" || ' · số dòng ' || (select count(*) from public.ca_doi_so where report_id = 408);
    -- quản lý Hoàn thành lại → dòng chuyển vào lịch sử (xong_at)
    insert into public.stc_ca_done(report_id, by_account) values (408, aql);
    kq := kq || chr(10) || '   Hoàn thành lại: ' || """ + ds(408) + r""" || ' · app_ca_doi_so_ngay(20/11) còn: ' || coalesce((select count(*) from public.ca_doi_so d where d.xong_at is null and d.report_id = 408), 0);
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '4) LỖI !!! ' || sqlerrm; end if; end;
  -- 4b) ca CHƯA Hoàn thành (545 LL Chiều 01/12) nhưng quản lý đã xác nhận tiền: kế toán SỬA LẠI số dư ngân hàng → có dòng (không mở lại gì);
  --     sửa về số cũ → dòng tự bỏ (không để dòng rác); nhập số dư lần đầu cho ca chưa ai xác nhận → không có dòng
  begin
    insert into public.shift_report_results(report_id, item, result, amount, computed, reason, by_account, at)
    values (545, 'tien_mat', 'khop', 0, 0, 'thử', aql, public.vn_now_text()) on conflict do nothing;
""" + AS('ukt') + MOI + r"""
    perform public.app_kt_bank_save_accounts(545, jsonb_build_array(jsonb_build_object('account_id', 6, 'closing', (select closing + 50000 from public.bank_account_balances where report_id = 545 and account_id = 6))));
""" + XONG + r"""
    kq := kq || chr(10) || '4b) Ca chưa Hoàn thành 545, đã xác nhận tiền, kế toán sửa số dư +50.000: ' || """ + st(545) + r""" || ' · ' || """ + ds(545) + r""";
""" + MOI + r"""
    perform public.app_kt_bank_save_accounts(545, jsonb_build_array(jsonb_build_object('account_id', 6, 'closing', (select closing - 50000 from public.bank_account_balances where report_id = 545 and account_id = 6))));
""" + XONG + r"""
    kq := kq || chr(10) || '   sửa về số cũ: ' || """ + ds(545) + r""" || ' · số dòng ' || (select count(*) from public.ca_doi_so where report_id = 545);
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '4b) LỖI !!! ' || sqlerrm; end if; end;
  begin
""" + AS('ukt') + MOI + r"""
    perform public.app_kt_bank_save_accounts(545, jsonb_build_array(jsonb_build_object('account_id', 6, 'closing', (select closing + 50000 from public.bank_account_balances where report_id = 545 and account_id = 6))));
""" + XONG + r"""
    kq := kq || chr(10) || '   (đối chứng) ca 545 không thêm xác nhận của quản lý — đang có ' || (select count(*) from public.shift_report_results z where z.report_id = 545 and z.item in ('tien_mat', 'chuyen_khoan') and z.by_account is null)
       || ' kết quả tiền web tự đối soát "khớp", kế toán sửa số dư: ' || """ + ds(545) + r""";
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '4b đối chứng) LỖI !!! ' || sqlerrm; end if; end;
  -- 5) quán ĐÃ Chốt tiền: kế toán đổi Fabi → ca mở lại + dấu Chốt tiền bỏ + nhật ký tu_mo
  begin
""" + AS('uchu') + r"""
    insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) select 2, '2026-11', aql, 'thử', t2.tm, t2.ck from public.app__tien_tong(2, '2026-11') t2;
""" + AS('ukt') + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('tm', (g408 ->> 'tm')::bigint + 50000, 'tong', (g408 ->> 'tong')::bigint + 50000)));
""" + XONG + r"""
    kq := kq || chr(10) || '5) ĐÃ Chốt tiền ĐK T11, đổi Fabi TM +50.000 ca 408: ' || coalesce(x -> 0 ->> 'status', '?') || coalesce(' ' || (x -> 0 ->> 'error'), '') || chr(10) || '   sau: ' || """ + st(408) + r"""
       || chr(10) || '   dấu Chốt tiền ĐK T11 còn: ' || exists (select 1 from public.fin_money_closes where branch_id = 2 and month = '2026-11')
       || ' · nhật ký Chốt tiền: ' || coalesce((select string_agg(l.action || ' (' || (l.detail ->> 'reason') || ')', ', ') from public.fin_money_close_log l where l.branch_id = 2 and l.month = '2026-11' and l.at >= to_char(public.vn_now() - interval '1 minute', 'YYYY-MM-DD HH24:MI:SS')), 'không')
       || chr(10) || '   ca_doi_so: ' || """ + ds(408) + r""" || chr(10) || '   chuông: ' || (select string_agg(n.title, ' | ') from public.notifications n where n.id > nid0);
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '5) LỖI !!! ' || sqlerrm; end if; end;
  -- 6) quán ĐÃ Chốt tiền: kế toán đổi số dư ngân hàng của ca 408 (+100.000) → trước tệp 280 bị chặn (mục 0); nay ca 408 + ca sau (414, số dư đầu đổi theo) mở lại, Chốt tiền bỏ
  begin
""" + AS('uchu') + r"""
    insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) select 2, '2026-11', aql, 'thử', t2.tm, t2.ck from public.app__tien_tong(2, '2026-11') t2;
""" + AS('ukt') + MOI + r"""
    update public.bank_account_balances set closing = closing + 100000, updated_by = (select id from public.accounts where auth_user_id::text = ukt), updated_at = public.vn_now_text() where report_id = 408 and account_id = 2;
""" + XONG + r"""
    kq := kq || chr(10) || '6) ĐÃ Chốt tiền, kế toán đổi số dư ngân hàng ca 408 +100.000: lưu được' || chr(10) || '   ca 408: ' || """ + st(408) + r""" || ' · ' || """ + ds(408) + r"""
       || chr(10) || '   ca 414: ' || """ + st(414) + r""" || ' · ' || """ + ds(414) + r"""
       || chr(10) || '   dấu Chốt tiền ĐK T11 còn: ' || exists (select 1 from public.fin_money_closes where branch_id = 2 and month = '2026-11')
       || ' · nhật ký: ' || coalesce((select string_agg(l.action, ',') from public.fin_money_close_log l where l.branch_id = 2 and l.month = '2026-11' and l.at >= to_char(public.vn_now() - interval '1 minute', 'YYYY-MM-DD HH24:MI:SS')), 'không');
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '6) LỖI !!! ' || sqlerrm; end if; end;
  -- 7) THÁNG ĐÃ CHỐT (ĐK T11): chặn hẳn. Tải 2 tệp cùng lúc (408 tháng 11 đổi số + 541 tháng 12) → 408 bị bỏ qua có báo, 541 vào
  begin
""" + AS('uchu') + r"""
    insert into public.fin_month_closes(branch_id, month, note) values (2, '2026-11', 'thử');
""" + AS('ukt') + MOI + r"""
    x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('tm', (g408 ->> 'tm')::bigint + 50000, 'tong', (g408 ->> 'tong')::bigint + 50000), g541));
""" + XONG + r"""
    kq := kq || chr(10) || '7) THÁNG ĐÃ CHỐT, tải 2 tệp: tệp 408 → ' || coalesce(x -> 0 ->> 'status', '?') || ': ' || coalesce(x -> 0 ->> 'error', '-') || chr(10) || '   tệp 541 → ' || coalesce(x -> 1 ->> 'status', '?')
       || ' · Fabi 408 trên máy chủ giữ số cũ: ' || ((select tm from public.fabi_shifts where report_id = 408) = (g408 ->> 'tm')::bigint) || ' · ' || """ + st(408) + r""";
""" + MOI + r"""
    begin update public.bank_account_balances set closing = closing + 100000 where report_id = 408 and account_id = 2; kq := kq || chr(10) || '   đổi số dư ngân hàng: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || '   đổi số dư ngân hàng: chặn — ' || sqlerrm; end;
    begin insert into public.bank_late_receipts(account_id, origin_report_id, arrived_report_id, amount, note, created_by) values (2, 408, 414, 10000, 'thử', null); kq := kq || chr(10) || '   tiền về muộn: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || '   tiền về muộn: chặn — ' || sqlerrm; end;
    begin x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('tm', (g408 ->> 'tm')::bigint + 50000, 'tong', (g408 ->> 'tong')::bigint + 50000))); kq := kq || chr(10) || '   tải 1 tệp 408: NHẬN !!!';
    exception when others then kq := kq || chr(10) || '   tải 1 tệp 408: chặn — ' || sqlerrm; end;
    begin x := public.app_fabi_upload(jsonb_build_array(g408)); kq := kq || chr(10) || '   tải lại đúng tệp cũ 408 (không đổi số): được, ' || coalesce(x -> 0 ->> 'status', '?');
    exception when others then kq := kq || chr(10) || '   tải lại đúng tệp cũ 408: chặn — ' || sqlerrm; end;
    raise exception 'thoi80';
  exception when others then if sqlerrm <> 'thoi80' then kq := kq || chr(10) || '7) LỖI !!! ' || sqlerrm; end if; end;
  -- 8) web đọc: quản lý / Chủ thấy dòng, ngày 20/11 có ca 408 (giữ lần đổi ở mục 9 để đọc)
  -- 9) GIỮ LẠI: đổi Fabi ca 408 TM +50.000 (quán chưa Chốt tiền) — so tồn quỹ / lãi 5 quán
""" + AS('ukt') + MOI + r"""
  x := public.app_fabi_upload(jsonb_build_array(g408 || jsonb_build_object('tm', (g408 ->> 'tm')::bigint + 50000, 'tong', (g408 ->> 'tong')::bigint + 50000)));
""" + XONG + AS('uqlx') + r"""
  kq := kq || chr(10) || '8) Web đọc (' || coalesce((public.app_account()).system_role, '?') || '): app_ca_doi_so(408) ' || jsonb_array_length(public.app_ca_doi_so(408)) || ' dòng · app_ca_doi_so_ngay(20/11) = ' || public.app_ca_doi_so_ngay('2026-11-20')::text
     || ' · dòng trong bảng: ' || """ + ds(408) + r""" || ' · ' || """ + st(408) + r""";
  d2 := """ + DOC + r""";
  kq := kq || chr(10) || '9) GIỮ LẠI: Fabi ca 408 (ĐK Tối 20/11) bán TM +50.000 → ca 408 tự mở lại → tiền của ca rời sổ tới khi Hoàn thành lại (luật 3).'
     || ' Mong đợi: ĐK tồn quỹ TM / TK từ 20/11 giảm đúng bằng tiền ca 408 vào quỹ (' || coalesce((select string_agg(f.pm || ' ' || f.amount, ', ') from public.app__fund_ca_all(2, '2026-11-20', '2026-11-20') f where f.report_id = 408), '?')
     || '); lãi y nguyên (doanh thu NET không đổi); quán khác y nguyên.';
  for b in select coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(k2 || ' ' || (d1 -> b.ma ->> k2) || case when (d1 -> b.ma ->> k2) is distinct from (d2 -> b.ma ->> k2) then ' → ' || coalesce(d2 -> b.ma ->> k2, '?') || ' (đổi ' || ((d2 -> b.ma ->> k2)::bigint - (d1 -> b.ma ->> k2)::bigint) || ')' else ' (y nguyên)' end, ' · ' order by k2)
      from jsonb_object_keys(d1 -> b.ma) k2);
  end loop;
  raise exception 'REPORT>> %', kq;
end $thu80$;
"""
out = os.path.join(G, 'kiem_tra', 'chay_thu_280.sql')
open(out, 'w', encoding='utf-8').write(SQL)
print(out, len(SQL))
