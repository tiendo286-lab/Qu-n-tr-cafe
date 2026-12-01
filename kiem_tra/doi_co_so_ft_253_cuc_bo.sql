-- Bài thử cục bộ cho supabase/253_doi_co_so_full_time.sql (CSDL thử có seed.sql, đã chạy tới 253). Tự hoàn tác.
DO $test$
declare chu public.accounts; bx bigint; by_ bigint; b bigint; d text := to_char(public.vn_now()::date - 1, 'YYYY-MM-DD'); wd int; w bigint; ry bigint; rx bigint; rc bigint; a bigint; c bigint; h bigint; n int := 0; bad text[] := '{}'; ng jsonb; l0 text; l1 text; t text;
begin
  wd := extract(isodow from d::date)::int - 1;
  select * into chu from public.accounts where login_name = 'chu'; perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true), set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  insert into public.branches(code, name, sort_order) values ('T253X', 'Thử X', 941) returning id into bx; insert into public.branches(code, name, sort_order) values ('T253Y', 'Thử Y', 942) returning id into by_;
  insert into public.shifts(code, name) select 'T253FT', z from unnest(array['FULL TIME CA TỐI']) z where not exists (select 1 from public.shifts s where s.name = z);
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'), ('FULL TIME CA TỐI', '15:00', '23:00')) v(n, a, b) join public.shifts q on q.name = v.n cross join unnest(array[bx, by_]) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  insert into public.employees(code, name, rank) values ('T253_1', 'NV 1', '1') returning id into a; insert into public.employees(code, name, rank) values ('T253_2', 'NV 2', '1') returning id into c; insert into public.employees(code, name, rank) values ('T253_3', 'NV 3', '1') returning id into h;
  select id into w from public.weeks where start_date <= d and end_date >= d;
  if w is null then insert into public.weeks(start_date, end_date) values (to_char(d::date - wd, 'YYYY-MM-DD'), to_char(d::date - wd + 6, 'YYYY-MM-DD')) returning id into w; end if;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role) values (w, a, wd, 'FULL TIME CA TỐI', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, c, wd, 'FULL TIME CA TỐI', 'ĐI LÀM', 'ĐÃ XẾP', bx, 'Pha chế');
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (by_, d, 'Tối', 'hoan_thanh', chu.id) returning id into ry;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Tối', 'hoan_thanh', chu.id) returning id into rx;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (by_, d, 'Chiều', 'hoan_thanh', chu.id) returning id into rc;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values
    (rc, a, 'lich', 1, '15:00', '17:30', null), (ry, a, 'lich', 0, null, null, 'Nghỉ'), (ry, c, 'ho_tro', 1, '17:30', '23:00', null), (rx, c, 'lich', 0, null, null, 'nghỉ'), (rx, h, 'ho_tro', 1, '17:30', '23:00', null);
  ng := jsonb_build_object('reason', 'nho_ql', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', h, 'x2', true)));
  l0 := (select string_agg(to_jsonb(e)::text, '|' order by e.id) from public.weekly_schedule_entries e where e.week_id = w and e.employee_id in (a, c)); t := public.app__ca_staff(rc)::text;
  foreach b in array array[1, 2, 3] loop
    begin
      if b = 1 then
        perform public.app_cv_doi_co_so(ry, a, rx, ng, 'x', false);
        if exists (select 1 from public.shift_covers k where k.report_id = rx and k.absent_id = a and k.helper_id = h and k.x2 and k.reason = 'nho_ql') then n := n + 1; else bad := bad || 'dòng nghỉ'::text; end if;
        if exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = a) then bad := bad || 'còn ở quán cũ'::text; else n := n + 1; end if;
        perform public.app_cv_doi_co_so(rx, a, ry, '{"reason":"ma_chay"}', 'x', false); n := n + 1;   -- chuyển về
      elsif b = 2 then
        perform public.app_cv_doi_lich(ry, a, rx, c, ng, 'x');
        if exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = c and s ->> 'source' = 'lich') and exists (select 1 from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = a and s ->> 'source' = 'lich') then n := n + 1; else bad := bad || 'đổi hai người'::text; end if;
        if (public.app_cv_ngay(d) -> 'lich_doi') @> to_jsonb(ry) or (public.app_cv_ngay(d) -> 'lich_doi') @> to_jsonb(rx) then bad := bad || 'báo lịch đổi nhầm'::text; else n := n + 1; end if;
      else   -- không có dòng lịch nào: vẫn báo, không đổi
        delete from public.weekly_schedule_entries e where e.week_id = w and e.employee_id = a;
        begin perform public.app_cv_doi_co_so(ry, a, rx, ng, 'x', false); bad := bad || 'phải chặn'::text; exception when others then if sqlerrm like 'Không thấy lịch ca%' then n := n + 1; else bad := bad || sqlerrm; end if; end;
        raise exception 'RB';
      end if;
      l1 := (select string_agg(to_jsonb(e)::text, '|' order by e.id) from public.weekly_schedule_entries e where e.week_id = w and e.employee_id in (a, c));
      if l1 = l0 and public.app__ca_staff(rc)::text = t then n := n + 1; else bad := bad || 'ca Chiều / ô FULL TIME bị đổi'::text; end if;
      raise exception 'RB';
    exception when others then if sqlerrm <> 'RB' then bad := bad || (b || ': ' || sqlerrm); end if; end;
  end loop;
  raise exception 'REPORT>> % đạt %, hỏng %', case when bad = '{}' then 'ĐẠT' else 'HỎNG' end, n, bad;
end $test$;
