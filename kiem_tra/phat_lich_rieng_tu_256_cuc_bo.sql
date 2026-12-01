-- Bài thử cục bộ cho supabase/256_phat_lich_rieng_tu.sql (CSDL thử có seed.sql, đã chạy tới 256). Dữ liệu giả, tự hoàn tác, cuối luôn REPORT>>.
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.thu(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; raise exception 'HT'; exception when others then return case when sqlerrm = 'HT' then 'OK' else sqlerrm end; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
create function pg_temp.xep(w bigint, e bigint, d int, s text, b bigint) returns text language sql as $$ select format('select public.app_master_cell(%s, %s, %s, %L, %s, ''Pha chế'')', w, e, d, s, b) $$;
do $thu$
declare w bigint; w2 bigint; w3 bigint; s text; r bigint; j jsonb; n int; t bigint; a3 bigint := 3; i int; c record; d1 bigint; d2 bigint; p1 text; em bigint;
begin
  perform pg_temp.gio('2026-12-02 10:00:00');
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time) select b.id, s.id, 1, null, null from public.branches b, public.shifts s on conflict (branch_id, shift_id) do update set enabled = 1;
  update public.branch_shifts bs set start_time = case shift_id when 1 then '06:30' when 2 then '12:00' else '17:30' end, end_time = case shift_id when 1 then '12:30' when 2 then '18:00' else '23:00' end;   -- cùng quán Sáng → Chiều chồng 30 phút giao ca
  update public.branch_shifts set start_time = '12:29' where branch_id = 2 and shift_id = 2;
  update public.branch_shifts set start_time = '12:30' where branch_id = 3 and shift_id = 2;
  insert into public.shifts(code, name, status, sort_order) values ('FTS', 'FULL TIME Sáng', 'Đang sử dụng', 9);
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time) select 1, id, 1, '06:30', '15:00' from public.shifts where code = 'FTS';
  insert into public.work_roles(name) values ('Pha chế') on conflict do nothing; insert into public.work_roles(name) values ('Chạy bàn') on conflict do nothing;
  insert into public.employee_roles(employee_id, role) select id, 'Pha chế' from public.employees on conflict do nothing;
  insert into public.employee_branches(employee_id, branch_id) select e.id, b.id from public.employees e, public.branches b on conflict do nothing;
  insert into public.weeks(start_date, end_date) values ('2026-12-07', '2026-12-13') returning id into w;
  insert into public.schedule_closures(week_id, status, updated_at) values (w, 'ĐANG XẾP', public.vn_now_text());
  -- a5.8 xếp tay
  perform pg_temp.la(pg_temp.loi('qlt', pg_temp.xep(w, 5, 0, 'Sáng', 1)), 'OK', 'xếp Sáng CS1');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'Chiều', 1)), 'OK', 'cùng quán Sáng → Chiều chồng 30 phút giao ca: vẫn được');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'Chiều', 2)), '%ca Sáng ở CS1%chồng 1 phút%ca Chiều ở CS2%', 'khác quán chồng 1 phút: chặn, nêu quán + ca + phút');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'Chiều', 3)), 'OK', 'khác quán nối đúng phút: được');
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_assign(%s, 2, 0, ''Chiều'', ''Pha chế'', 0, 5, null)', w)), '%chồng 1 phút%', 'Lịch cơ sở cũng chặn');
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_assign_doi_ca(%s, 1, 0, ''Sáng'', ''FULL TIME Sáng'', ''Pha chế'', 0, 5, 5)', w)), 'OK', 'đổi Sáng sang FULL TIME cùng ô: được');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'FULL TIME Sáng', 1)), '%ca Sáng ở CS1%trùng giờ%360 phút%', 'FULL TIME chồng: chặn, có số phút');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 1, 'Chiều', 2)), 'OK', 'ngày khác: được');
  -- đã xếp chồng từ trước: giữ, lưu lại được
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, slot, source, is_manual) values (w, 6, 0, 'Sáng', 'NGHỈ', 'ĐÃ XẾP', 1, 'Pha chế', 0, 'MANUAL', 1), (w, 6, 0, 'Chiều', 'NGHỈ', 'ĐÃ XẾP', 2, 'Pha chế', 0, 'MANUAL', 1);
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_assign(%s, 2, 0, ''Chiều'', ''Pha chế'', 1, 6, 6)', w)), 'OK', 'cặp chồng có sẵn: lưu lại đúng ô vẫn được');
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_chot(%s)', w)), 'OK', 'cặp chồng có sẵn không chặn chốt tuần');
  update public.settings set value = 'canh_bao' where key = 'chong_gio';
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'Chiều', 2)), 'OK', 'cài đặt canh_bao: không chặn');
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 0, 'FULL TIME Sáng', 1)), '%trùng giờ%', 'canh_bao: luật FULL TIME cũ còn');
  update public.settings set value = 'chan' where key = 'chong_gio';
  -- a5.10 qua nửa đêm
  update public.branch_shifts set end_time = '00:30' where shift_id = 3 and branch_id = 2;
  perform pg_temp.ok(public.app__shift_overlap(2, 'Tối', 2, 'Tối') and public.app__shift_overlap_ngay(2, 'Tối', 'Tối', '2026-12-07'), 'ca 17:30–00:30 có chồng giờ với chính nó');
  perform pg_temp.la(pg_temp.loi('qlt', pg_temp.xep(w, 5, 3, 'Tối', 2)), 'OK', 'xếp Tối CS2');
  update public.branch_shifts set start_time = '20:00', end_time = '23:30' where branch_id = 1 and shift_id = 3;
  insert into public.shifts(code, name, status, sort_order) values ('DEM', 'Đêm', 'Đang sử dụng', 8); insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time) select 1, id, 1, '00:00', '05:00' from public.shifts where code = 'DEM';
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 5, 4, 'Đêm', 1)), '%ca Tối ở CS2%chồng 30 phút%', 'ca qua nửa đêm đụng ca sáng hôm sau ở quán khác: chặn');
  update public.branch_shifts set start_time = '17:30', end_time = '23:00' where shift_id = 3; update public.shifts set status = 'Ngừng sử dụng' where code = 'DEM';
  -- a5.9 lịch cố định
  insert into public.fixed_schedule_members(employee_id) values (5), (6), (4) on conflict do nothing;
  p1 := 'insert into public.fixed_schedule_entries(employee_id, weekday, shift, branch_id, role) values (%s, %s, %L, %s, ''Pha chế'') on conflict (employee_id, weekday, shift) do update set branch_id = excluded.branch_id, role = excluded.role';
  perform pg_temp.la(pg_temp.loi('chu', format(p1, 5, 0, 'Sáng', 1)), 'OK', 'cố định Sáng CS1');
  perform pg_temp.la(pg_temp.thu('chu', format(p1, 5, 0, 'Chiều', 2)), '%ca Sáng ở CS1%chồng 1 phút%', 'cố định chồng giờ: chặn');
  perform pg_temp.la(pg_temp.thu('chu', format(p1, 5, 0, 'FULL TIME Sáng', 1)), '%chồng 360 phút%', 'cố định FULL TIME chồng: chặn');
  perform pg_temp.la(pg_temp.thu('chu', format(p1, 5, 0, 'Chiều', 1)), 'OK', 'cố định cùng quán nối ca: được');
  perform pg_temp.la(pg_temp.loi('chu', format(p1, 5, 0, 'Chiều', 3)), 'OK', 'cố định Chiều CS3 nối đúng giờ: được');
  perform pg_temp.la(pg_temp.thu('chu', format(p1, 5, 0, 'Chiều', 2)), '%chồng 1 phút%', 'sửa ô sang quán chồng giờ: chặn');
  perform pg_temp.la(pg_temp.thu('chu', 'update public.fixed_schedule_entries set branch_id = 2 where employee_id = 5 and shift = ''Chiều'''), '%chồng 1 phút%', 'sửa thẳng cũng chặn');
  perform set_config('app.bo_chong', '1', true);
  insert into public.fixed_schedule_entries(employee_id, weekday, shift, branch_id, role) values (6, 2, 'Sáng', 1, 'Pha chế'), (6, 2, 'FULL TIME Sáng', 1, 'Pha chế'), (6, 2, 'Chiều', 2, 'Pha chế'), (6, 2, 'Tối', 1, 'Pha chế'), (4, 2, 'Sáng', 2, 'Pha chế'), (4, 2, 'Chiều', 1, 'Chạy bàn');
  perform set_config('app.bo_chong', '', true);
  perform pg_temp.la(pg_temp.thu('chu', format(p1, 6, 2, 'Chiều', 2)), 'OK', 'ô cố định chồng có sẵn: lưu lại không chặn');
  insert into public.weeks(start_date, end_date) values ('2026-12-14', '2026-12-20') returning id into w2;
  insert into public.order_entries(week_id, employee_id, weekday, shift, status) select w2, e, d, s.name, 'ĐI LÀM ĐƯỢC' from unnest(array[5, 6]) e, generate_series(0, 6) d, public.shifts s where s.status = 'Đang sử dụng' on conflict do nothing;
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_start_scheduling(%s)', w2)), 'OK', 'bắt đầu xếp');
  select string_agg(shift || ' ' || branch_id, ', ' order by case shift when 'Sáng' then 1 when 'Chiều' then 2 else 3 end) into s from public.weekly_schedule_entries where week_id = w2 and employee_id = 6 and state = 'ĐÃ XẾP';
  perform pg_temp.la(s, 'Sáng 1, Tối 1', 'tự đổ: giữ ca trước, bỏ ca chồng giờ, ca không chồng vẫn vào');
  perform pg_temp.ok((select count(*) from public.weekly_schedule_entries where week_id = w2 and employee_id = 5 and state = 'ĐÃ XẾP') = 2, 'tự đổ: người không chồng đủ ca');
  perform pg_temp.ok((select bool_and(state = public.app__state_from_base('ĐI LÀM ĐƯỢC') and branch_id is null and source = 'ORDER') from public.weekly_schedule_entries where week_id = w2 and employee_id = 6 and weekday = 2 and shift in ('FULL TIME Sáng', 'Chiều')), 'tự đổ: ô bỏ về đúng trạng thái order');
  perform pg_temp.ok(exists (select 1 from public.notifications where account_id = 2 and title like '2 ca trong lịch cố định không tự xếp%' and body like '%Thứ 4: đã có ca Sáng ở CS1, chồng%'), 'tự đổ: báo người bấm, nêu quán + ca + phút');
  -- a5.13 cập nhật order vào lịch
  delete from public.weekly_schedule_entries where week_id = w2 and employee_id in (4, 6);
  insert into public.order_entries(week_id, employee_id, weekday, shift, status) values (w2, 4, 2, 'Sáng', 'ĐI LÀM ĐƯỢC'), (w2, 4, 2, 'Chiều', 'ĐI LÀM ĐƯỢC') on conflict do nothing;
  delete from public.employee_roles where employee_id = 4 and role = 'Chạy bàn'; delete from public.order_entries where week_id = w2 and employee_id = 4 and shift = 'Sáng';
  perform public.app__reapply_order(w2);
  perform pg_temp.ok(not exists (select 1 from public.weekly_schedule_entries where week_id = w2 and employee_id = 4 and state = 'ĐÃ XẾP'), 'cập nhật order: chưa order / không khai vai trò thì không tự xếp');
  select string_agg(shift || ' ' || branch_id, ', ' order by case shift when 'Sáng' then 1 else 3 end) into s from public.weekly_schedule_entries where week_id = w2 and employee_id = 6 and state = 'ĐÃ XẾP';
  perform pg_temp.la(s, 'Sáng 1, Tối 1', 'cập nhật order: ca chồng giờ không tự vào');
  perform pg_temp.ok((select count(*) from public.weekly_schedule_entries where week_id = w2 and employee_id = 5 and state = 'ĐÃ XẾP') = 2, 'cập nhật order: ca đã xếp không đụng');
  -- a5.20
  update public.weekly_schedule_entries set branch_id = 2, role = 'Pha chế', state = 'ĐÃ XẾP' where week_id = w and employee_id = 6 and weekday = 0 and shift = 'Chiều';
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_assign(%s, 1, 0, ''Chiều'', ''Pha chế'', 0, 3, 6)', w)), '%vừa được người khác đổi%', 'thẻ cũ không gỡ người ở cơ sở khác');
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_assign(%s, 2, 0, ''Chiều'', ''Pha chế'', 0, null, 6)', w)), 'OK', 'gỡ đúng ô: được');
  -- a5.22
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_chot(%s)', w)), '%đang giữ quyền xếp%', 'người khác giữ quyền: không chốt');
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_clear_schedule(%s)', w)), '%đang giữ quyền xếp%', 'người khác giữ quyền: không xoá lịch tuần');
  perform pg_temp.la(pg_temp.thu('qlt', format('select public.app_clear_schedule(%s)', w)), 'OK', 'người giữ quyền xoá được');
  update public.schedule_locks set last_seen = '2026-12-02 09:00:00' where week_id = w; perform pg_temp.la(pg_temp.thu('chu', format('select public.app_chot(%s)', w)), 'OK', 'khoá quá 15 phút: chốt được');
  -- đổi cơ sở / đổi lịch sau ca: người ngày 7/12 (w) ca Sáng CS1 → CS3 trong khi Chiều ở CS1
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by, completed_by, completed_at) select b, '2026-12-07', x, 'hoan_thanh', 5, 5, '2026-12-07 13:00:00' from unnest(array[1, 2, 3]) b, unnest(array['Sáng', 'Chiều']) x;
  insert into public.shift_report_staff(report_id, employee_id, source, role, worked) select id, 5, 'lich', 'Pha chế', 1 from public.shift_reports where work_date = '2026-12-07' and branch_id = 1;
  update public.weekly_schedule_entries set state = 'ĐÃ XẾP', branch_id = 1, role = 'Pha chế' where week_id = w and employee_id = 5 and weekday = 0 and shift in ('Sáng', 'Chiều');
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, source, is_manual) values (w, 5, 0, 'Chiều', 'NGHỈ', 'ĐÃ XẾP', 1, 'Pha chế', 'MANUAL', 1) on conflict do nothing;
  s := 'select public.app_cv_doi_co_so((select id from public.shift_reports where work_date = ''2026-12-07'' and branch_id = 1 and shift = %L), 5, (select id from public.shift_reports where work_date = ''2026-12-07'' and branch_id = %s and shift = %L), null, ''thử'', false)';
  perform pg_temp.gio('2026-12-08 10:00:00');
  perform pg_temp.la(pg_temp.thu('chu', format(s, 'Chiều', 2, 'Chiều')), 'Chưa đổi gì%ca Sáng ở CS1, chồng 1 phút với ca Chiều ở CS2%', 'đổi cơ sở làm chồng giờ: chặn');
  perform pg_temp.la(pg_temp.thu('chu', format(s, 'Chiều', 3, 'Chiều')), 'OK', 'đổi cơ sở không chồng: được');
  insert into public.shift_report_staff(report_id, employee_id, source, role, worked) select id, 3, 'lich', 'Pha chế', 0 from public.shift_reports where work_date = '2026-12-07' and branch_id = 2 and shift = 'Chiều';
  insert into public.shift_report_staff(report_id, employee_id, source, role, worked, time_in, time_out) select id, 3, 'ho_tro', 'Pha chế', 1, '12:00', '18:00' from public.shift_reports where work_date = '2026-12-07' and branch_id = 1 and shift = 'Chiều';
  update public.shift_report_staff set worked = 0 where employee_id = 5 and report_id = (select id from public.shift_reports where work_date = '2026-12-07' and branch_id = 1 and shift = 'Chiều');
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, source, is_manual) values (w, 3, 0, 'Chiều', 'NGHỈ', 'ĐÃ XẾP', 2, 'Pha chế', 'MANUAL', 1) on conflict (week_id, employee_id, weekday, shift) do update set state = 'ĐÃ XẾP', branch_id = 2, role = 'Pha chế';
  s := 'select public.app_cv_doi_lich((select id from public.shift_reports where work_date = ''2026-12-07'' and branch_id = 1 and shift = ''Chiều''), 5, (select id from public.shift_reports where work_date = ''2026-12-07'' and branch_id = 2 and shift = ''Chiều''), 3, null, ''thử'')';
  perform pg_temp.la(pg_temp.thu('chu', s), 'Chưa đổi gì: người nghỉ đã có ca Sáng ở CS1, chồng 1 phút%', 'đổi lịch làm chồng giờ: chặn');
  -- a5.14 / a5.15
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_save_shift(2, ''Chiều mới'', ''C'', ''Đang sử dụng'')'), '%đã có phiếu chốt ca%', 'đổi tên ca đã có phiếu: chặn');
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_save_shift(2, ''Chiều'', ''C9'', ''Đang sử dụng'')'), 'OK', 'đổi mã ca: được');
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_save_shift((select id from public.shifts where code = ''FTS''), ''FULL TIME S'', ''FTS'', ''Đang sử dụng'')'), 'OK', 'đổi tên ca chưa có phiếu: được');
  insert into public.branches(code, name, sort_order, system_code, display_code, status) values ('CSX', 'X', 9, 'CSX', 'CSX', 'Đang hoạt động') returning id into t;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (t, '2026-12-01', 'Đêm', 'hoan_thanh', 1);
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_delete_branch(%s)', t)), '%đã phát sinh dữ liệu%', 'xoá cơ sở có phiếu: chặn');
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_delete_shift((select id from public.shifts where code = ''DEM''))'), '%đã phát sinh dữ liệu%', 'xoá ca có phiếu: chặn');
  -- a5b.2
  update public.branches set status = 'Ngừng hoạt động' where id = 3;
  perform pg_temp.la(pg_temp.thu('qlt', pg_temp.xep(w, 4, 5, 'Sáng', 3)), '%ngừng hoạt động%', 'cơ sở ngừng: không xếp thêm');
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_ca_open(3, ''2026-12-08'', ''Sáng'')'), '%ngừng hoạt động%', 'cơ sở ngừng: không mở phiếu mới');
  perform pg_temp.la(pg_temp.thu('chu', 'select public.app_ca_open(3, ''2026-12-07'', ''Sáng'')'), 'OK', 'cơ sở ngừng: phiếu có sẵn vẫn xem được');
  update public.branches set status = 'Đang hoạt động' where id = 3;
  perform pg_temp.dn('chu'); execute 'select public.app_con_lich(2, null, null)' into j; perform pg_temp.ok((j ->> 'co_dinh')::int = 2 and (j ->> 'lich')::int >= 1, 'đếm lịch còn lại của cơ sở: ' || j::text);
  perform pg_temp.la(pg_temp.thu('nv1', 'select public.app_con_lich(2, null, null)'), '%không có quyền%', 'nhân viên không gọi được hàm đếm');
  -- a5.17 / a5b.3
  s := 'select public.app_save_employee(%s, (select jsonb_build_object(''code'', e.code, ''name'', e.name, ''rank'', e.rank, ''status'', %L, ''roles'', jsonb_build_array(''Pha chế''), ''preferred_role'', ''Pha chế'', ''branch_ids'', %L::jsonb, ''xoa_co_dinh'', %L) from public.employees e where e.id = %s))';
  perform pg_temp.la(pg_temp.thu('qlt', format(s, 2, 'Ngừng làm', '[1,2,3]', 'true', 2)), 'Không thể tự chuyển mình%', 'không tự đặt mình Ngừng làm');
  perform pg_temp.la(pg_temp.thu('qlt', format(s, 1, 'Ngừng làm', '[1,2,3]', 'true', 1)), '%Chủ%', 'không đặt Chủ Ngừng làm');
  perform pg_temp.la(pg_temp.thu('chu', format(s, 6, 'Ngừng làm', '[1,2,3]', 'true', 6)), 'OK', 'người khác Ngừng làm: được');
  perform pg_temp.la(pg_temp.thu('chu', format(s, 6, 'Đang làm', '[2,3]', 'false', 6)), '%mất 3 ô lịch cố định%', 'bỏ cơ sở còn lịch cố định: hỏi, nêu số ô');
  perform pg_temp.la(pg_temp.thu('chu', format(s, 6, 'Đang làm', '[1,2,3]', 'false', 6)), 'OK', 'không mất ô nào: không hỏi');
  perform pg_temp.la(pg_temp.loi('chu', format(s, 6, 'Đang làm', '[2,3]', 'true', 6)), 'OK', 'đã xác nhận: lưu');
  perform pg_temp.ok((select count(*) from public.fixed_schedule_entries where employee_id = 6) = 1 and exists (select 1 from public.audit_log where action = 'mat_o_lich_co_dinh' and detail like '%3 ô'), 'mất đúng 3 ô, có nhật ký');
  -- a8.9
  perform pg_temp.gio('2027-03-01 08:00:00'); delete from public.docs where kind = 'noi_quy'; delete from public.pc_penalties;
  insert into public.docs(kind, title, published_version, published_at) values ('noi_quy', 'Bài A', 1, '2026-12-01 08:00:00') returning id into d1;
  insert into public.pc_penalties(key, src, job, account_id, title, due_at) values ('nq:6:2026-12-20', 'nq', 31, 6, 'x', '2026-12-20 23:59:59'), ('nq:5:2026-12-20', 'nq', 31, 5, 'x', '2026-12-20 23:59:59');
  insert into public.doc_reads(doc_id, employee_id, version, read_at) values (d1, 6, 1, '2027-03-01 08:00:00');
  update public.docs set published_version = 2, published_at = '2027-03-02 08:00:00' where id = d1;
  perform pg_temp.la(public.app__tl_penalty_end('nq:6:2026-12-20'), '2027-03-01%', 'đọc đủ rồi đăng lại: vẫn nhớ lúc đọc đủ');
  perform pg_temp.ok(public.app__tl_penalty_end('nq:5:2026-12-20') is null, 'người chưa đọc: vẫn chưa làm');
  perform pg_temp.ok((select bool_and(status = 'cho' and amount is null) from public.pc_penalties), 'dòng phạt không đổi trạng thái');
  -- a8.5, a8.8, a8.10, a8.11 (đã hết từ 244) — giữ
  insert into public.tasks(kind, content, branch_id, status, created_by, giver_id, assignee_id, reviewer_id, due_date, due_time, created_at) values ('viec', 'V1', 1, 'da_giao', 3, 3, 5, 3, '2027-03-05', '10:00', public.vn_now_text()) returning id into t;
  perform pg_temp.dn('ql1'); execute 'select public.app_pc_mine()' into j; perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j -> 'watch') k where (k ->> 'id')::bigint = t), 'a8.5 tự kiểm tra vẫn thấy ở Việc tôi đã giao');
  -- a8.13
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_gv_cancel(%s, '''')', t)), 'Ghi lý do%', 'huỷ việc bắt lý do');
  perform pg_temp.la(pg_temp.thu('nv1', format('select public.app_gv_cancel(%s, ''x'')', t)), 'Chỉ người giao%', 'người làm không huỷ');
  perform pg_temp.la(pg_temp.thu('ql2', format('select public.app_gv_cancel(%s, ''x'')', t)), 'Chỉ người giao%', 'quản lý khác không huỷ');
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_gv_cancel(%s, ''x'')', t)), 'OK', 'Chủ huỷ được');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_cancel(%s, ''giao nhầm'')', t)), 'OK', 'người giao huỷ được');
  perform pg_temp.ok((select cancelled_at is not null and review_note = 'giao nhầm' from public.tasks where id = t) and exists (select 1 from public.notifications where account_id = 5 and title = 'Việc đã được huỷ'), 'huỷ xong: lưu lý do, báo người làm');
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_gv_cancel(%s, ''x'')', t)), 'Việc đã xong, đã huỷ%', 'huỷ hai lần: báo rõ');
  insert into public.tasks(kind, content, branch_id, status, created_by, giver_id, assignee_id, reviewer_id, due_date, due_time, created_at) values ('viec', 'V2', 1, 'dang_xu_ly', 3, 3, 3, 1, '2027-03-05', '10:00', public.vn_now_text()) returning id into t;
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_gv_cancel(%s, ''x'')', t)), 'Việc bạn tự nhận%', 'việc tự nhận làm: không tự huỷ né hạn');
  -- a8b.1
  insert into public.role_permissions(role, perm, allowed) values ('ql', 'hop_giao_viec', '1') on conflict (role, perm) do update set allowed = excluded.allowed;
  insert into public.tasks(kind, content, branch_id, status, created_by, giver_id, assignee_id, due_date, due_time, created_at, updated_at) values ('viec', 'V3', 1, 'dang_xu_ly', 1, 1, 3, '2027-03-05', '10:00', public.vn_now_text(), 'u') returning id into t;
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_cv_cancel(%s, ''x'')', t)), 'Việc này do người khác giao%', 'hàm cũ: không huỷ việc Chủ giao');
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_viec_delete(%s)', t)), 'Việc này do người khác giao%', 'hàm cũ xoá: chặn');
  perform pg_temp.la(pg_temp.thu('ql1', format('select public.app_cv_task_save(%s, ''{"content":"V3","priority":"gap","due_date":"2027-12-31","assignee_id":3}'')', t)), 'Việc này do người khác giao%', 'hàm cũ: không dời hạn việc Chủ giao');
  perform pg_temp.la(pg_temp.thu('chu', format('select public.app_cv_cancel(%s, ''x'')', t)), 'OK', 'Chủ vẫn huỷ được bằng hàm cũ');
  -- a6.15
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by, completed_by, completed_at) values (1, '2027-02-27', 'Sáng', 'hoan_thanh', 5, 3, '2027-02-27 13:00:00') returning id into r;
  insert into public.shift_report_staff(report_id, employee_id, source, role, worked, time_in, time_out, cash_paid) values (r, 5, 'lich', 'Pha chế', 1, '06:30', '12:30', 50000), (r, 6, 'lich', 'Pha chế', 1, '06:31', '12:31', 77000);
  insert into public.shift_report_moves(report_id, kind, note, amount, sort_order) values (r, 'tien_mat', 'Trả lương 77000', -77000, 1), (r, 'tien_mat', 'mua đá', -20000, 2);
  perform pg_temp.dn('nv1'); j := public.app_ca_get(r); select x into c from jsonb_array_elements(j -> 'staff') x where (x ->> 'employee_id')::int = 6;
  perform pg_temp.ok(c.x ->> 'cash_paid' is null and c.x ->> 'time_in' is null and c.x ->> 'name' is not null, 'nhân viên không thấy giờ, lương tiền mặt người khác');
  perform pg_temp.ok((select (x ->> 'cash_paid')::int = 50000 and x ->> 'time_in' = '06:30' from jsonb_array_elements(j -> 'staff') x where (x ->> 'employee_id')::int = 5), 'của mình thì thấy');
  perform pg_temp.ok(jsonb_array_length(j -> 'moves') = 1 and j ? 'cash_counted' and j ? 'carried', 'khoản lương ẩn; khoản khác, két, bàn giao vẫn xem');
  insert into public.shift_report_parts(report_id, part, claimed_by) values (r, 'nhan_su', 5); j := public.app_ca_get(r);
  perform pg_temp.ok((select (x ->> 'cash_paid')::int = 77000 from jsonb_array_elements(j -> 'staff') x where (x ->> 'employee_id')::int = 6), 'người giữ phần Nhân sự: như cũ');
  delete from public.shift_report_parts where report_id = r;
  foreach s in array array['chu', 'qlt', 'ql1'] loop perform pg_temp.dn(s); j := public.app_ca_get(r); perform pg_temp.ok((select (x ->> 'cash_paid')::int = 77000 from jsonb_array_elements(j -> 'staff') x where (x ->> 'employee_id')::int = 6) or s = 'ql1', s || ' như cũ'); end loop;
  update public.shift_reports set status = 'dang_chot', completed_at = null where id = r; perform pg_temp.dn('nv1'); j := public.app_ca_get(r);
  perform pg_temp.ok((select (x ->> 'cash_paid')::int = 77000 from jsonb_array_elements(j -> 'staff') x where (x ->> 'employee_id')::int = 6), 'phiếu đang chốt: như cũ');
  -- a6.16
  j := public.app__cong_mine_loc('{"absent_id":6,"fine":200000,"note":"g","deduct_hours":6,"complaint_absent":"k"}', 5);
  perform pg_temp.ok(j ->> 'note' is null and (j ->> 'deduct_hours')::int = 0 and (j ->> 'fine')::int = 0 and j ->> 'complaint_absent' is null, 'người làm thay không nhận ghi chú, giờ trừ, phạt, khiếu nại');
  j := public.app__cong_mine_loc('{"absent_id":5,"fine":200000,"note":"g","deduct_hours":6}', 5); perform pg_temp.ok((j ->> 'fine')::int = 200000 and (j ->> 'deduct_hours')::int = 6, 'người nghỉ thấy của mình');
  -- quyền hàm
  perform pg_temp.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__chong_gio', 'app__chong_don', 'app__chong_phut', 'app__ca_get_rieng', 'app__gv_chan_cu', 'app__xep_khoa') and has_function_privilege('authenticated', p.oid, 'execute')), 'hàm nội bộ không gọi được từ web');
  perform pg_temp.ok(not has_function_privilege('anon', 'public.app_gv_cancel(bigint,text)', 'execute') and has_function_privilege('authenticated', 'public.app_gv_cancel(bigint,text)', 'execute'), 'quyền hàm huỷ việc');
end $thu$;
do $$ declare s text := ''; d record; n int; h int; begin
  select count(*), count(*) filter (where not ok) into n, h from kq; for d in select * from kq where not ok order by i loop s := s || E'\n  HỎNG: ' || d.m; end loop;
  raise exception 'REPORT>> %/% ĐẠT%', n - h, n, s;
end $$;
