-- Bài thử cục bộ cho supabase/260_thap_y.sql (CSDL thử có seed.sql, đã chạy tới 260). Dữ liệu giả, tự hoàn tác, cuối luôn REPORT>>.
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.thu(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; raise exception 'HT'; exception when others then return case when sqlerrm = 'HT' then 'OK' else sqlerrm end; end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
create function pg_temp.nv(x jsonb) returns text language sql as $$
  select format('select public.app_save_employee(null, %L::jsonb)', jsonb_build_object('code', 'T260X', 'name', 'Thử 260', 'rank', 'Cấp 1', 'roles', jsonb_build_array((select name from public.work_roles limit 1)), 'branch_ids', jsonb_build_array('1'), 'phone', '0912345678', 'start_date', '2026-11-01') || x) $$;
do $thu$
declare w bigint; e bigint; m bigint; c1 text; c2 text; d text;
begin
  insert into public.work_roles(name) values ('Pha chế') on conflict do nothing;
  insert into public.employee_roles(employee_id, role) values (5, 'Pha chế') on conflict do nothing;
  insert into public.employee_branches(employee_id, branch_id) values (5, 1) on conflict do nothing;
  -- a5b.6 / a5b.7: thêm nhân viên
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{}')), 'OK', 'nhân viên đúng: lưu được');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"phone":"--------"}')), 'Số điện thoại không hợp lệ.', 'SĐT toàn dấu: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"phone":"((((  ))))"}')), 'Số điện thoại không hợp lệ.', 'SĐT toàn ngoặc: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"phone":"091 234 5678"}')), 'OK', 'SĐT có cách: được');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"start_date":"2099-01-01"}')), 'Ngày bắt đầu vào làm không hợp lệ%', 'năm 2099: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"start_date":"1900-01-01"}')), 'Ngày bắt đầu vào làm không hợp lệ%', 'năm 1900: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"start_date":"infinity"}')), 'Ngày bắt đầu vào làm không hợp lệ%', 'chữ infinity: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"start_date":"today"}')), 'Ngày bắt đầu vào làm không hợp lệ%', 'chữ today: chặn');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"rank":null}')), 'Hãy chọn cấp bậc.', 'cấp null: báo tiếng Việt');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"branch_ids":["1","1"]}')), 'OK', 'cơ sở lặp: không lỗi');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv(jsonb_build_object('roles', jsonb_build_array((select name from public.work_roles limit 1), (select name from public.work_roles limit 1))))), 'OK', 'vai trò lặp: không lỗi');
  perform pg_temp.la(pg_temp.thu('chu', pg_temp.nv('{"branch_ids":["abc"]}')), 'Hãy chọn ít nhất một chi nhánh làm được.', 'cơ sở là chữ: báo tiếng Việt');
  -- a5b.8: xoá nhân viên có khoản thiếu tiền
  perform pg_temp.dn('chu');
  insert into public.employees(code, name, rank, status) values ('T260D', 'Thử xoá', 'Cấp 1', 'Đang làm') returning id into e;
  update public.shift_reports set open_giver_emp = e where id = (select min(id) from public.shift_reports);
  if found then perform pg_temp.la(pg_temp.thu('chu', format('select public.app_delete_employee(%s)', e)), '%Ngừng làm%', 'xoá người từng giao két: báo tiếng Việt');
  else insert into kq(ok, m) values (true, 'không có phiếu ca giả để thử giao két (bỏ qua)'); end if;
  -- a7.22: tài khoản khoá không ghi giờ đăng nhập
  update public.accounts set locked = 1, last_login_at = 'cu' where login_name = 'nv6';
  perform pg_temp.dn('nv6'); perform public.app_touch_login();
  perform pg_temp.la((select last_login_at from public.accounts where login_name = 'nv6'), 'cu', 'tài khoản khoá: không ghi giờ đăng nhập');
  update public.accounts set locked = 0 where login_name = 'nv6';
  perform pg_temp.dn('nv6'); perform public.app_touch_login();
  perform pg_temp.la((select last_login_at from public.accounts where login_name = 'nv6'), '20%', 'mở khoá: ghi lại được');
  -- a5.30: số ô âm
  insert into public.weeks(start_date, end_date) values ('2027-03-01', '2027-03-07') returning id into w;
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app__assign(%s, 5, 0, ''Sáng'', 1, %L, -5)', w, (select role from public.employee_roles where employee_id = 5 limit 1))), 'Số ô không hợp lệ.', 'ô âm: chặn');
  -- a8b.2: đường dẫn thông báo khách mượn
  select pg_get_functiondef('public.app__loan_tick'::regproc) into d;
  perform pg_temp.la(case when d like '%#td-muon%' then 'con' else 'het' end, 'het', 'thông báo khách mượn không còn #td-muon');
  -- a8.22: sửa đánh giá sang tiêu chí bộ khác
  select code into c1 from public.eval_criteria where set_code = 'pc' order by sort_order limit 1;
  select code into c2 from public.eval_criteria where set_code = 'cb' order by sort_order limit 1;
  insert into public.eval_marks(employee_id, work_date, criterion, points, note, created_by, status) values (5, to_char(public.vn_now(), 'YYYY-MM-DD'), c1, 1, 'thử', 1, default) returning id into m;
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_dg_edit(%s, %L, 1, ''thử'')', m, c2)), 'Tiêu chí này không thuộc bộ%', 'đổi sang tiêu chí bộ khác: chặn');
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_dg_edit(%s, %L, 2, ''thử'')', m, c1)), 'OK', 'sửa trong cùng bộ: được');
  -- a9.20, a9b.15, a9b.9
  perform pg_temp.la(case when pg_get_functiondef('public.app__backup_remind'::regproc) like '%current_date%' then 'con' else 'het' end, 'het', 'nhắc sao lưu dùng giờ VN');
  perform pg_temp.la((select count(*)::text from pg_indexes where indexname in ('ix_shift_debts_mv', 'ix_shift_debts_closed_report')), '2', 'hai chỉ mục shift_debts');
  perform pg_temp.la((select count(*)::text from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
                        and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])), '0', 'mọi khoá ngoại có chỉ mục');
  perform pg_temp.la((select count(*)::text from public.app_migrations where file in ('77_quy_trinh_ve_nhu_truoc.sql', '260_thap_y.sql')), '2', 'sổ có tệp 77 + 260');
  raise exception 'REPORT>> %/% ĐẠT%', (select count(*) from kq where ok), (select count(*) from kq),
    coalesce(E'\n' || (select string_agg('HỎNG: ' || kq.m, E'\n' order by i) from kq where not ok), '');
end $thu$;
