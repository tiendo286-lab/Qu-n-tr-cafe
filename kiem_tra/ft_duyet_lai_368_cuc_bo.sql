-- Bài thử cục bộ cho supabase/368_ft_duyet_lai_lech.sql (ca FULL TIME: Duyệt lại phần nào thì phần kia theo · danh sách ca FULL TIME còn lệch).
-- CHỈ chạy trên bản sao trên Mac (dữ liệu giả: quán thử, nhân viên thử, ngày 05–06/01/2027; tài khoản Chủ / quản lý cơ sở lấy theo vai):
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <bản> supabase/368_ft_duyet_lai_lech.sql      (bản sao đã có tệp 366)
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <bản> kiem_tra/ft_duyet_lai_368_cuc_bo.sql    → mong đợi: REPORT>> ĐẠT …
-- Nút Duyệt trên web gọi thẳng app_cv_approve, nên các lần duyệt ở đây là câu lệnh riêng (không nằm trong khối DO).
-- Cả bài là MỘT giao dịch; câu cuối luôn báo lỗi REPORT>> nên TỰ HOÀN TÁC.
\set ON_ERROR_STOP 1
begin;
create temp table t368(ok boolean, ten text) on commit drop;
-- lý do / phạt / trừ của một người ở một phiếu (dòng đầu)
create function pg_temp.ly(p_r bigint, p_e bigint) returns text language sql as $f$
  select coalesce((select k.reason || ' ' || coalesce(k.fine, 0) || ' ' || coalesce(k.deduct_hours, 0)::numeric(6, 2) from public.shift_covers k
                    where k.report_id = p_r and k.absent_id = p_e order by k.id limit 1), '-') $f$;
-- loại lệch của một người trong danh sách (null = không có trong danh sách)
create function pg_temp.lech(p_d1 text, p_d2 text, p_e bigint) returns jsonb language sql as $f$
  select (select z -> 'loai' from jsonb_array_elements(public.app_ft_lech(p_d1, p_d2)) z where (z ->> 'employee_id')::bigint = p_e limit 1) $f$;
create function pg_temp.dat(p_ok boolean, p_ten text) returns void language sql as $f$ insert into t368 values (coalesce(p_ok, false), p_ten) $f$;

DO $s$
declare chu public.accounts; b1 bigint; w bigint; d1 text := '2027-01-05'; d2 text := '2027-01-06'; e jsonb := '{}'; r jsonb := '{}'; x record; nid bigint;
begin
  select * into chu from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  select id into w from public.weeks where start_date <= d1 and end_date >= d2 limit 1;
  if w is null then raise exception 'REPORT>> THIẾU tuần chứa % – %', d1, d2; end if;
  if exists (select 1 from public.shift_reports where work_date between d1 and d2) then raise exception 'REPORT>> Ngày thử % – % đã có phiếu thật, chọn ngày khác', d1, d2; end if;
  insert into public.branches(code, name, sort_order) values ('T368_' || substr(gen_random_uuid()::text, 1, 5), 'Quán thử 368', 968) returning id into b1;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select b1, q.id, 1, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'), ('FULL TIME CA TỐI', '15:00', '23:00')) v(n, a, b)
      join public.shifts q on q.name = v.n
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for x in select * from (values ('a'), ('b'), ('c'), ('d'), ('e'), ('h1'), ('h2')) v(k) loop
    insert into public.employees(code, name, rank, status) values ('T368' || upper(x.k), 'NV thử 368 ' || upper(x.k), '1', 'Đang làm') returning id into nid;
    e := e || jsonb_build_object(x.k, nid);
  end loop;
  -- lịch: A FULL TIME ngày 1; B, C, D, E FULL TIME ngày 2; H1 Chiều, H2 Tối cả hai ngày
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, slot, source, is_manual, updated_at)
    select w, (e ->> v.k)::bigint, (v.d::date - (select start_date::date from public.weeks where id = w)), v.s, 'ĐÃ XẾP', 'ĐÃ XẾP', b1, 'Pha chế', 1, 'tay', 1, public.vn_now_text()
      from (values ('a', 'FULL TIME CA TỐI', d1), ('b', 'FULL TIME CA TỐI', d2), ('c', 'FULL TIME CA TỐI', d2), ('d', 'FULL TIME CA TỐI', d2), ('e', 'FULL TIME CA TỐI', d2),
                   ('h1', 'Chiều', d1), ('h1', 'Chiều', d2), ('h2', 'Tối', d1), ('h2', 'Tối', d2)) v(k, s, d);
  for x in select * from (values ('r1', d1, 'Chiều'), ('r2', d1, 'Tối'), ('r3', d2, 'Chiều'), ('r4', d2, 'Tối')) v(k, d, s) loop
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, x.d, x.s, 'hoan_thanh', chu.id) returning id into nid;
    r := r || jsonb_build_object(x.k, nid);
  end loop;
  -- ngày 1: A nghỉ cả hai phần
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason)
    values ((r ->> 'r1')::bigint, (e ->> 'a')::bigint, 'lich', 0, 'Nghỉ thử'), ((r ->> 'r2')::bigint, (e ->> 'a')::bigint, 'lich', 0, 'Nghỉ thử'),
           ((r ->> 'r4')::bigint, (e ->> 'b')::bigint, 'lich', 0, 'Nghỉ thử');
  -- ngày 2: B Chiều ghi làm 15:00–23:00, Tối ghi nghỉ (mâu thuẫn); C về sớm (Chiều 15:00–23:00, Tối 15:00–20:15);
  --         D hai phiếu khớp (Chiều 15:00–17:30, Tối 15:00–23:00); E đến muộn (Chiều 15:30–23:00, Tối 15:00–23:00)
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out)
    select (r ->> v.rk)::bigint, (e ->> v.k)::bigint, 'lich', 1, v.i, v.o
      from (values ('r1', 'h1', '12:30', '17:30'), ('r2', 'h2', '17:30', '23:00'),
                   ('r3', 'b', '15:00', '23:00'), ('r3', 'c', '15:00', '23:00'), ('r3', 'd', '15:00', '17:30'), ('r3', 'e', '15:30', '23:00'), ('r3', 'h1', '12:30', '17:30'),
                   ('r4', 'c', '15:00', '20:15'), ('r4', 'd', '15:00', '23:00'), ('r4', 'e', '15:00', '23:00'), ('r4', 'h2', '17:30', '23:00')) v(rk, k, i, o);
  perform set_config('t368.d1', d1, true); perform set_config('t368.d2', d2, true);
  for x in select * from jsonb_each_text(e || r) loop perform set_config('t368.' || x.key, x.value, true); end loop;
end $s$;

-- K1. danh sách ngày 2: B mâu thuẫn, C về sớm dư 2,75 giờ (web tính 8), E đến muộn dư 0,5 giờ, D khớp thì không có
DO $c$
declare j jsonb := public.app_ft_lech(current_setting('t368.d2'), current_setting('t368.d2')); k jsonb;
begin
  select z into k from jsonb_array_elements(j) z where (z ->> 'employee_id')::bigint = current_setting('t368.c')::bigint;
  perform pg_temp.dat(pg_temp.lech(current_setting('t368.d2'), current_setting('t368.d2'), current_setting('t368.b')::bigint) = '["mau_thuan"]'
    and (k -> 'loai') = '["gio_lech"]' and (k ->> 'du')::numeric = 2.75 and (k ->> 'tinh')::numeric = 8 and k ->> 'ft' = 'FULL TIME CA TỐI' and k ->> 'code' = 'T368C'
    and jsonb_array_length(k -> 'parts') = 2 and k -> 'parts' -> 1 ->> 'gio' = '15:00–20:15'
    and pg_temp.lech(current_setting('t368.d2'), current_setting('t368.d2'), current_setting('t368.e')::bigint) = '["gio_lech"]'
    and pg_temp.lech(current_setting('t368.d2'), current_setting('t368.d2'), current_setting('t368.d')::bigint) is null,
    'K1 danh sách ngày 2: mâu thuẫn + về sớm + đến muộn, ca khớp không báo: ' || j::text);
end $c$;
-- K2. ngày 1 chưa phân loại: không báo
select pg_temp.dat(pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) is null, 'K2 chưa phân loại thì không báo');

-- S1. Duyệt phần Chiều (A Bỏ ca) → phần Tối theo, phạt một lần (như tệp 366)
select public.app_cv_approve(current_setting('t368.r1')::bigint, jsonb_build_array(jsonb_build_object('absent_id', current_setting('t368.a')::bigint, 'reason', 'bo_ca')), '');
select pg_temp.dat(pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 200000 0.00'
  and pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 0 0.00',
  'S1 duyệt Chiều Bỏ ca → Tối theo: ' || pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) || ' / ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));
-- S2. Duyệt phần Tối
select public.app_cv_approve(current_setting('t368.r2')::bigint, jsonb_build_array(jsonb_build_object('absent_id', current_setting('t368.a')::bigint, 'reason', 'bo_ca', 'helper_id', current_setting('t368.h2')::bigint, 'x2', true)), '');
select pg_temp.dat(public.app__cv_state(current_setting('t368.r2')::bigint) = 'da_duyet' and pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 0 0.00',
  'S2 duyệt Tối: ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));

-- S3. Dữ liệu cũ hai lý do (Tối Nhờ QL tìm 5,5 giờ) → danh sách báo "khác lý do"
update public.shift_covers set reason = 'nho_ql', deduct_hours = 5.5, fine = 0 where report_id = current_setting('t368.r2')::bigint and absent_id = current_setting('t368.a')::bigint;
select pg_temp.dat(pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) = '["khac_ly_do"]', 'S3 báo khác lý do');
-- S4. Duyệt lại phần Chiều, gửi đúng các dòng cũ (không đổi gì — như nút Duyệt lại trên web) → phần Tối theo Bỏ ca, không phạt thêm, hết trừ
select public.app_cv_approve(current_setting('t368.r1')::bigint, jsonb_build_array(jsonb_build_object('absent_id', current_setting('t368.a')::bigint, 'reason', 'bo_ca')), '');
select pg_temp.dat(pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 200000 0.00'
  and pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 0 0.00'
  and pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) is null,
  'S4 duyệt lại Chiều không đổi gì → Tối theo: ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));
-- S5. Hai lý do lại; duyệt lại phần Tối không gửi dòng → phần Chiều theo Nhờ QL tìm (trừ 2,5 giờ phần Chiều), hết phạt
update public.shift_covers set reason = 'nho_ql', deduct_hours = 5.5, fine = 0 where report_id = current_setting('t368.r2')::bigint and absent_id = current_setting('t368.a')::bigint;
select public.app_cv_approve(current_setting('t368.r2')::bigint, null, '');
select pg_temp.dat(pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) = 'nho_ql 0 2.50'
  and pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'nho_ql 0 5.50',
  'S5 duyệt lại Tối → Chiều theo: ' || pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint));
-- S6. Máy tự duyệt lại (gọi từ hàm khác, như Đổi cơ sở / bù từ HRM) → giữ như tệp 366: phần kia KHÔNG tự đổi
update public.shift_covers set reason = 'bo_ca', deduct_hours = 0, fine = 200000 where report_id = current_setting('t368.r1')::bigint and absent_id = current_setting('t368.a')::bigint;
DO $n$ begin perform public.app_cv_approve(current_setting('t368.r1')::bigint, null, ''); end $n$;
select pg_temp.dat(pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'nho_ql 0 5.50'
  and pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) = '["khac_ly_do"]',
  'S6 máy tự duyệt lại: phần kia giữ nguyên: ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));
-- S7. Duyệt cả buổi Chiều → phần Tối theo Bỏ ca
select public.app_cv_approve_buoi(current_setting('t368.d1'), 'Chiều', jsonb_build_array(jsonb_build_object('id', current_setting('t368.r1')::bigint)));
select pg_temp.dat(pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 0 0.00'
  and pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) is null,
  'S7 duyệt cả buổi Chiều → Tối theo: ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));
-- S8. Bỏ ca bị phạt ở cả hai phần → báo "phạt hai lần"; duyệt lại phần Tối → chỉ còn một lần (giữ ở phần Chiều)
update public.shift_covers set fine = 200000 where report_id = current_setting('t368.r2')::bigint and absent_id = current_setting('t368.a')::bigint;
select pg_temp.dat(pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) = '["phat_hai"]', 'S8a báo phạt hai lần');
select public.app_cv_approve(current_setting('t368.r2')::bigint, null, '');
select pg_temp.dat(pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 200000 0.00'
  and pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint) = 'bo_ca 0 0.00'
  and pg_temp.lech(current_setting('t368.d1'), current_setting('t368.d1'), current_setting('t368.a')::bigint) is null,
  'S8b duyệt lại → phạt một lần: ' || pg_temp.ly(current_setting('t368.r1')::bigint, current_setting('t368.a')::bigint) || ' / ' || pg_temp.ly(current_setting('t368.r2')::bigint, current_setting('t368.a')::bigint));

-- Q1. quản lý cơ sở không thấy danh sách; khoảng ngày quá dài bị từ chối; quyền gọi hàm
DO $q$
declare ql public.accounts; chu public.accounts; j jsonb; msg text;
begin
  select * into ql from public.accounts where system_role = 'ql' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  select * into chu from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true);
  begin j := public.app_ft_lech(current_setting('t368.d1'), current_setting('t368.d2')); exception when others then j := '[]'; msg := sqlerrm; end;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  perform pg_temp.dat(ql.id is not null and j = '[]'::jsonb, 'Q1 quản lý cơ sở không thấy danh sách' || coalesce(' (' || msg || ')', ''));
  msg := null; begin perform public.app_ft_lech('2026-01-01', '2027-01-06'); exception when others then msg := sqlerrm; end;
  perform pg_temp.dat(msg = 'Khoảng ngày không hợp lệ.', 'Q2 khoảng ngày quá dài bị từ chối: ' || coalesce(msg, 'không'));
  perform pg_temp.dat(has_function_privilege('authenticated', 'public.app_ft_lech(text, text)', 'execute') and not has_function_privilege('anon', 'public.app_ft_lech(text, text)', 'execute'),
    'Q3 quyền gọi hàm đúng');
end $q$;

DO $r$
declare n int; m int; s text;
begin
  select count(*) filter (where ok), count(*), string_agg(case when not ok then ten end, ' | ') into n, m, s from t368;
  raise exception 'REPORT>> % %/% · hỏng: %', case when n = m and m > 0 then 'ĐẠT' else 'HỎNG' end, n, m, coalesce(s, 'không');
end $r$;
rollback;
