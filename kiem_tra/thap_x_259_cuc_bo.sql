-- Bài thử cục bộ cho supabase/259_thap_x.sql (CSDL thử có seed.sql, đã chạy tới 259). Dữ liệu giả (id 998xxx), tự hoàn tác, cuối luôn REPORT>> n/n ĐẠT.
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 261 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
do $thu$
declare R constant bigint := 998001; R2 constant bigint := 998002; T1 constant bigint := 998011; T2 constant bigint := 998012; I constant bigint := 998021; L constant bigint := 998031; cat bigint;
begin
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status) values (R, 1, '2026-11-09', 'Sáng', 'hoan_thanh', 'chua'), (R2, 1, '2026-11-09', 'Chiều', 'hoan_thanh', 'chua');
  insert into public.bank_accounts(id, branch_id, bank, account_no, active) values (T1, 1, 'NH thử', '998011', 1), (T2, 1, 'NH thử', '998012', 1);
  insert into public.bank_late_receipts(account_id, origin_report_id, arrived_report_id, amount) values (T1, R, R2, 10000);
  -- a3.12
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_account_delete(%s)', T1)), '%tiền về chậm%Ngừng dùng%', 'xoá tài khoản có tiền về chậm: câu tiếng Việt');
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_account_delete(%s)', T2)), 'OK', 'xoá tài khoản chưa dùng: vẫn được');
  -- a3.13
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_bank_save_accounts(%s, ''[{"account_id":%s,"opening":0,"closing":-5000,"opening_manual":true}]'')', R, T1)), '%không được âm%', 'số dư cuối âm: chặn');
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_bank_save_accounts(%s, ''[{"account_id":%s,"opening":0,"closing":5000,"opening_manual":true}]'')', R, T1)), 'OK', 'số dư dương: vẫn lưu');
  -- a4.26
  insert into public.delivery_invoices(id, branch_id, work_date, state, kind, received_by) values (I, 1, '2026-11-09', 'da_nhan', 'hoa_don', (select id from public.accounts where login_name = 'nv1'));
  insert into public.delivery_lines(id, invoice_id, name, qty_invoice, qty_received) values (L, I, 'Món thử', 5, 5);
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_nh_check(%s, ''NaN''::numeric, ''x'')', L)), '%không được âm%', 'đối soát số lượng NaN: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_nh_check(%s, 5, null)', L)), 'OK', 'đối soát số đúng: vẫn được');
  perform pg_temp.la((select case when position('''NaN''::numeric' in pg_get_functiondef('public.app_gh_receive'::regproc)) > 0 then 'OK' end), 'OK', 'nhận hàng: có chặn NaN');
  -- a2b.11
  select id into cat from public.fin_categories where kind = 'chi' and active = 1 order by id limit 1;
  update public.fin_categories set active = 0 where id = cat;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fin_entry_save(null, ''{"branch_id":1,"entry_date":"2026-11-10","kind":"chi","category_id":%s,"amount":1000,"note":"thử"}'')', cat)), '%ngừng dùng%', 'thêm khoản vào nhóm đã ngừng: chặn');
  update public.fin_categories set active = 1 where id = cat;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fin_entry_save(null, ''{"branch_id":1,"entry_date":"2026-11-10","kind":"chi","category_id":%s,"amount":1000,"note":"thử"}'')', cat)), 'OK', 'nhóm đang dùng: vẫn thêm được');

  raise exception 'REPORT>> %/% ĐẠT%', (select count(*) from kq where ok), (select count(*) from kq),
    (select string_agg(E'\n' || case when ok then 'ĐẠT ' else 'HỎNG ' end || k.i || '. ' || k.m, '' order by k.i) from kq k);
end $thu$;
