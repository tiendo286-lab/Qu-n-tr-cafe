-- Bài thử cục bộ cho supabase/257_vua_dot2_tien.sql (CSDL thử có seed.sql, đã chạy tới 257). Dữ liệu giả (ca 997xxx), tự hoàn tác, cuối luôn REPORT>> n/n ĐẠT.
-- Vai: chu (Chủ) · qlt (Quản lý tổng) · ql1 (Quản lý) · nv1 (nhân viên). CHỈ chạy trên Postgres cục bộ (dựng ca giả phải tắt chốt chặn "chờ kế toán").
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
-- dựng ca đã gửi, đã xác nhận Fabi; tiền mặt đếm thiếu p_thieu
create function pg_temp.ca(p_id bigint, p_shift text, p_thieu bigint, p_xn boolean default true, p_ngay text default '2026-11-09') returns void language plpgsql as $$ begin
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode, opening_cash, ipos_opening, total_revenue, pos_cash, pos_transfer, pos_debt, cash_counted, reported_transfer)
  values (p_id, 1, p_ngay, p_shift, 'hoan_thanh', 'chua', 'ngay', 1000000, 1000000, 2000000, 1000000, 1000000, 0, 2000000 - p_thieu, 1000000);
  if p_xn then
    perform set_config('session_replication_role', 'replica', true);
    insert into public.shift_report_results(report_id, item, result, amount) select p_id, it, 'khop', 0 from unnest(public.app__ca_money_items()) it;
    perform set_config('session_replication_role', 'origin', true);
  end if; end $$;
do $thu$
declare s text; n int; n2 int; d jsonb; m1 jsonb; m2 jsonb; mk text; e1 text; e2 text; qid bigint; j int;
  A constant bigint := 997001; B constant bigint := 997002; C constant bigint := 997003; L1 constant bigint := 997004; L2 constant bigint := 997005; L3 constant bigint := 997006;
begin
  perform pg_temp.gio('2026-11-20 10:00:00');
  -- ===== a1.13 Quán chịu
  perform pg_temp.ca(A, 'Sáng', 60000); perform pg_temp.ca(B, 'Chiều', 60000);
  perform pg_temp.dn('qlt'); n := public.app__gap_con(A, 'tien_mat', 'thieu', true, null);
  perform pg_temp.ok(n = 60000, 'dựng: ca A thiếu tiền mặt 60.000 → ' || n);
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_gap_decide(%s, ''tien_mat'', ''quan_chiu'', 40000, ''thử qlt'')', A)), 'OK', 'qlt bấm Quán chịu 40.000 ở ca A: không lỗi');
  select count(*) into n from public.stc_gap_requests where report_id = A and kind = 'qc' and status = 'cho_duyet' and amount = 40000;
  select count(*) into n2 from public.gap_decisions where report_id = A;
  perform pg_temp.ok(n = 1 and n2 = 0, format('qlt: thành 1 đề nghị chờ Chủ duyệt (%s), chưa ghi quán chịu (%s), chưa có phiếu chi', n, n2));
  perform pg_temp.ok(public.app__gap_con(A, 'tien_mat', 'thieu', true, null) = 20000, 'phần chờ duyệt được tính: còn 20.000');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_gap_decide(%s, ''tien_mat'', ''quan_chiu'', 30000, ''bấm vượt'')', A)), '%Chỉ còn%', 'qlt bấm vượt phần còn lại (tính cả chờ duyệt): chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gap_decide(%s, ''tien_mat'', ''quan_chiu'', 10000, ''ql'')', A)), '%không dùng được%', 'ql bấm Quán chịu: chặn như cũ');
  select id into qid from public.stc_gap_requests where report_id = A and status = 'cho_duyet';
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_stc_gap_approve(''qc'', %s, true)', qid)), '%Chỉ Chủ duyệt%', 'qlt tự duyệt: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_gap_approve(''qc'', %s, true)', qid)), 'OK', 'Chủ duyệt đề nghị');
  select count(*) into n from public.gap_decisions g join public.fin_entries f on f.id = g.fin_entry_id where g.report_id = A and g.kind = 'quan_chiu' and g.amount = 40000 and f.amount = 40000;
  perform pg_temp.ok(n = 1 and not exists (select 1 from public.stc_gap_requests where report_id = A), format('sau khi Chủ duyệt: 1 quán chịu 40.000 + phiếu chi (%s), hết chờ duyệt', n));
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_gap_decide(%s, ''tien_mat'', ''quan_chiu'', 60000, ''Chủ'')', B)), 'OK', 'Chủ bấm Quán chịu ở ca B');
  select count(*) into n from public.gap_decisions where report_id = B and amount = 60000; select count(*) into n2 from public.stc_gap_requests where report_id = B;
  perform pg_temp.ok(n = 1 and n2 = 0, format('Chủ: hiệu lực ngay (%s quán chịu, %s chờ duyệt)', n, n2));
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_gap_decide(%s, ''tien_mat'', ''thu_khac'', 1, ''x'')', B)), '%không còn dư%', 'Thu khác giữ như cũ (ca không dư thì chặn)');
  perform pg_temp.ok(position('app_gap_decide(p_id,it,case when comp<0 then ''quan_chiu''' in pg_get_functiondef('public.app_ca_submit_unified(bigint,jsonb,jsonb)'::regprocedure)) > 0,
    'phiếu ca tự chốt vẫn gọi app_gap_decide → qlt chọn Quán chịu cũng thành chờ duyệt');

  -- ===== a3b.6 số Chủ đã duyệt
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode, opening_cash, ipos_opening, total_revenue, pos_cash, pos_transfer, pos_debt, cash_counted, reported_transfer)
  values (C, 1, '2026-11-10', 'Sáng', 'dang_chot', 'chua', 'ngay', 1000000, 1000000, 2000000, 1000000, 1000000, 0, 2000000, 1000000);
  perform pg_temp.la(pg_temp.loi('chu', format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', C)), 'OK', 'chưa có số duyệt: gửi được như cũ');
  update public.shift_reports set status = 'dang_chot' where id = C;
  insert into public.stc_fix_requests(report_id, field, old_val, new_val, reason, status, created_by, created_at)
  values (C, 'dt', '{"tm":1000000,"ck":1000000}', '{"tm":1100000,"ck":900000}', 'Fabi ghi sai', 'duyet', 3, '2026-11-10 12:00:00'),
         (C, 'mo', '{"val":1000000}', '{"val":950000}', 'Fabi ghi sai', 'duyet', 3, '2026-11-10 12:00:00');
  s := pg_temp.loi('nv1', format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', C));
  perform pg_temp.la(s, '%khác số đã sửa ở đối soát%Doanh thu%1.100.000%báo quản lý / Chủ sửa lại%', 'gửi lại với số gõ khác số đã sửa (tệp 262: số Chủ duyệt hoặc quản lý sửa thẳng): chặn, báo rõ số + cách sửa lại');
  perform pg_temp.ok(position('950.000' in s) > 0, 'báo cả mục Tiền đầu ca lệch số duyệt');
  update public.shift_reports set pos_cash = 1100000, pos_transfer = 900000 where id = C;
  perform pg_temp.la(pg_temp.loi('nv1', format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', C)), '%950.000%', 'sửa đúng Doanh thu, còn Tiền đầu ca sai: vẫn chặn');
  update public.shift_reports set ipos_opening = 950000, opening_cash = 950000 where id = C;
  perform pg_temp.la(pg_temp.loi('nv1', format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', C)), 'OK', 'gõ đúng số Chủ duyệt: gửi được');
  update public.shift_reports set status = 'dang_chot' where id = C;
  update public.stc_fix_requests set status = 'bo' where report_id = C and field = 'dt';   -- Chủ sửa lại số (app_stc_fix_request của Chủ bỏ lần duyệt cũ)
  insert into public.stc_fix_requests(report_id, field, old_val, new_val, reason, status, created_by, created_at)
  values (C, 'dt', '{"tm":1100000,"ck":900000}', '{"tm":1200000,"ck":800000}', 'duyệt lần 2', 'duyet', 3, '2026-11-10 13:00:00');
  perform pg_temp.la(pg_temp.loi('nv1', format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', C)), '%1.200.000%', 'Chủ duyệt lại số mới: lấy lần duyệt mới nhất');
  perform pg_temp.la(pg_temp.loi('chu', format('update public.shift_reports set cash_counted = cash_counted where id = %s', C)), 'OK', 'sửa khác (không gửi) không bị chặn');

  -- ===== a10.9 Luân chuyển một lệnh
  perform pg_temp.ca(L1, 'Tối', 0); perform pg_temp.ca(L2, 'Sáng', 0, true, '2026-11-11'); perform pg_temp.ca(L3, 'Chiều', 0, false, '2026-11-12');
  perform pg_temp.dn('chu');
  mk := public.app_stc_move_save(L2, null, jsonb_build_object('kind', 'chuyen_khoan', 'amount', -80000, 'note', 'Luân chuyển TM ↔ CK', 'category_id', null), 'rút');   -- cách cũ (2 lệnh) để so
  perform public.app_stc_move_exchange(L2, mk, 'rút');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_move_lc(%s, ''chuyen_khoan'', 80000, null, ''rút'')', L1)), 'OK', 'Chủ: luân chuyển một lệnh');
  select data into d from public.shift_report_recon where report_id = L1;
  select count(*), count(distinct v ->> 'exchange_key') into n, n2 from jsonb_array_elements(d -> 'moves') v where nullif(v ->> 'exchange_key', '') is not null;
  perform pg_temp.ok(n = 2 and n2 = 1, format('đủ 2 vế cùng một mã (%s vế, %s mã)', n, n2));
  m1 := public.app__ca_money(L1); m2 := public.app__ca_money(L2);
  perform pg_temp.ok(m1 ->> 'tm_left' = m2 ->> 'tm_left' and m1 ->> 'ck_left' = m2 ->> 'ck_left', format('tiền như cách cũ: lệch TM %s / %s · CK %s / %s', m1 ->> 'tm_left', m2 ->> 'tm_left', m1 ->> 'ck_left', m2 ->> 'ck_left'));
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_move_lc(%s, ''chuyen_khoan'', 80000, null, ''rút'')', L3)), '%chưa%', 'luật cũ: ca chưa xác nhận Fabi → chặn');
  perform pg_temp.ok(not exists (select 1 from public.shift_report_recon where report_id = L3 and jsonb_array_length(coalesce(data -> 'moves', '[]')) > 0), 'bị chặn thì không vế nào');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ds2_move_lc(%s, ''tien_mat'', 50000, null, ''trang mới'')', L3)), 'OK', 'trang mới (app_ds2_, cờ ds_moi): được như hàm cũ');
  perform pg_temp.ok(pg_temp.loi('nv1', format('select public.app_stc_move_lc(%s, ''tien_mat'', 50000, null, ''nv'')', L1)) <> 'OK', 'nhân viên: chặn');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_stc_move_lc(%s, ''tien_mat'', 0, null, ''x'')', L1)), '%lớn hơn 0%', 'số 0: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_move_lc(%s, ''tien_mat'', 1000, null, '''')', L1)), '%lý do%', 'thiếu lý do: chặn');
  select jsonb_array_length(data -> 'moves') into n from public.shift_report_recon where report_id = L1;
  -- vế thứ hai hỏng (giả lỗi ở hàm đổi) → không còn vế thứ nhất
  execute $x$create or replace function public.app_stc_move_exchange(p_report bigint, p_mkey text, p_reason text) returns text language plpgsql as $f$ begin raise exception 'giả lỗi vế hai'; end $f$$x$;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_move_lc(%s, ''tien_mat'', 30000, null, ''hỏng'')', L1)), '%giả lỗi vế hai%', 'vế hai hỏng: báo lỗi');
  select jsonb_array_length(data -> 'moves') into n2 from public.shift_report_recon where report_id = L1;
  perform pg_temp.ok(n = n2, format('vế hai hỏng: không còn vế lẻ (%s dòng trước, %s dòng sau)', n, n2));

  -- ===== a7.9 / a7.10 đăng nhập
  update public.accounts set auth_email = 'a' || id || '@milano.invalid', has_password = 1;
  perform set_config('request.jwt.claims', '', true);
  for j in 1..5 loop perform public.app_login_email('E5'); perform public.app_login_email('khongco99'); end loop;
  begin perform public.app_login_email('e5'); e1 := 'không chặn'; exception when others then e1 := sqlerrm; end;
  begin perform public.app_login_email('khongco99'); e2 := 'không chặn'; exception when others then e2 := sqlerrm; end;
  perform pg_temp.la(e1, '%sai quá 5 lần%15 phút%', 'mã thật: lần thứ 6 trong 15 phút bị chặn');
  perform pg_temp.ok(e1 = e2, 'mã không có tài khoản: chặn cùng câu (không lộ mã nào có thật)');
  perform pg_temp.ok(public.app_login_email('e3') ->> 'email' = 'a3@milano.invalid', 'mã khác không bị ảnh hưởng');
  s := public.app_login_email('zz_khong_co') ->> 'email';
  perform pg_temp.ok(s ~ '^a[0-9]{1,3}@milano\.invalid$' and not exists (select 1 from public.accounts where auth_email = s), 'mã không có: địa chỉ giả cùng kiểu mã thật, không trùng tài khoản nào → ' || s);
  update public.accounts set locked = 1 where login_name = 'ql2';
  s := public.app_login_email('e4') ->> 'email';
  perform pg_temp.ok(s <> 'a4@milano.invalid' and s ~ '^a[0-9]{1,3}@milano\.invalid$', 'tài khoản khoá: địa chỉ giả, không phải địa chỉ thật → ' || s);
  perform pg_temp.dn('nv1'); perform public.app_touch_login(); perform set_config('request.jwt.claims', '', true);
  perform pg_temp.ok(public.app_login_email('e5') ->> 'email' = 'a5@milano.invalid', 'đăng nhập được (app_touch_login) thì xoá đếm của mình');
  perform pg_temp.ok(exists (select 1 from public.login_fails f where f.login = 'khongco99' and f.n >= 5), 'đếm của mã khác vẫn giữ');
  update public.login_fails set last_at = now() - interval '16 minutes' where login = 'khongco99';
  perform public.app_login_email('khongco99');
  perform pg_temp.ok((select f.n from public.login_fails f where f.login = 'khongco99') = 1, 'quá 15 phút: thử lại được, đếm lại từ 1 (không khoá vĩnh viễn)');
  for j in 1..6 loop begin perform public.app_login_email('e1'); exception when others then null; end; end loop;
  update public.login_fails set last_at = now() - interval '15 minutes 1 second' where login = 'e1';
  perform pg_temp.ok(public.app_login_email('e1') ->> 'email' = 'a1@milano.invalid', 'Chủ bị khoá cũng chỉ 15 phút');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.app_touch_login()', 'execute') and has_function_privilege('anon', 'public.app_login_email(text)', 'execute')
     and not has_table_privilege('anon', 'public.login_fails', 'select') and not has_table_privilege('authenticated', 'public.login_fails', 'delete'), 'quyền: người lạ không đọc / xoá được bảng đếm');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.app_stc_move_lc(bigint,text,bigint,text,text)', 'execute') and has_function_privilege('authenticated', 'public.app_ds2_move_lc(bigint,text,bigint,text,text)', 'execute')
     and not has_function_privilege('authenticated', 'public.app__login_gia(text)', 'execute'), 'quyền gọi hàm mới đúng');

  raise exception 'REPORT>> %/% ĐẠT%', (select count(*) from kq where ok), (select count(*) from kq),
    (select string_agg(E'\n' || case when ok then 'ĐẠT ' else 'HỎNG ' end || k.i || '. ' || k.m, '' order by k.i) from kq k);
end $thu$;
