-- Bài thử cục bộ cho supabase/234_gio_chot_ca.sql (CSDL thử có seed.sql, đã chạy tới 234). Tự hoàn tác; mỗi tình huống hoàn tác riêng (raise 'RB').
DO $test$
declare nv public.accounts; nv2 public.accounts; ql public.accounts; chu public.accounts; bx bigint; bz bigint; E1 bigint; E2 bigint; E3 bigint; r1 bigint; r2 bigint; r3 bigint; r4 bigint; r5 bigint; r6 bigint;
  d text := to_char(public.vn_now()::date, 'YYYY-MM-DD'); d1 text := to_char(public.vn_now()::date - 1, 'YYYY-MM-DD'); j jsonb; k jsonb; i int; msg text; pos text; ok text[] := '{}'; bad text[] := '{}'; s0 text; s1 text; n int;
begin
  select * into chu from public.accounts where login_name = 'chu'; select * into nv from public.accounts where login_name = 'nv1'; select * into nv2 from public.accounts where login_name = 'nv6'; select * into ql from public.accounts where login_name = 'ql1';
  insert into public.branches(code, name, sort_order) values ('T234X', 'Thử X', 951) returning id into bx; insert into public.branches(code, name, sort_order) values ('T234Z', 'Thử Z', 952) returning id into bz;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select b.id, s.id, 1, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v(nn, a, b) join public.shifts s on s.name = v.nn cross join (values (bx), (bz)) b(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  insert into public.shifts(code, name, color, sort_order) select 'FT_T234', 'FULL TIME T234', '#999999', 99 where not exists (select 1 from public.shifts where name = 'FULL TIME T234');
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order) select bx, s.id, 1, '06:45', '15:00', 9 from public.shifts s where s.name = 'FULL TIME T234';
  insert into public.employees(code, name, rank) values ('T234_A', 'Người A', '1') returning id into E1; insert into public.employees(code, name, rank) values ('T234_B', 'Người B', '1') returning id into E2; insert into public.employees(code, name, rank) values ('T234_C', 'Người C', '1') returning id into E3;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Chiều', 'dang_chot', nv.id) returning id into r1;   -- phiếu đang chốt
  insert into public.shift_report_parts(report_id, part, claimed_by, claimed_at) values (r1, 'nhan_su', nv.id, d), (r1, 'tien', nv.id, d);
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (r1, E1, 'lich', 1, '12:30', '17:30'), (r1, E2, 'ho_tro', 1, '12:30', '17:30'), (r1, E3, 'lich', 0, null, null);
  update public.shift_report_staff set absent_reason = 'ốm' where report_id = r1 and employee_id = E3;

  -- 1) máy chủ chặn giờ ngược lúc gửi phần Nhân viên (đường thật: app_ca_part_done)
  perform set_config('request.jwt.claim.sub', nv.auth_user_id::text, true);
  for i in 1 .. 12 loop
    begin
      pos := null;
      if i = 1 then update public.shift_report_staff set time_out = '00:30' where report_id = r1 and employee_id = E2; pos := 'Giờ về của T234\_B – Người B (00:30) phải sau giờ đến (12:30).';
      elsif i = 2 then update public.shift_report_staff set time_out = '12:30' where report_id = r1 and employee_id = E2; pos := 'Giờ về của T234\_B%phải sau giờ đến%';
      elsif i = 3 then update public.shift_report_staff set time_out = null where report_id = r1 and employee_id = E2; pos := 'Nhập giờ đến và giờ về của T234\_B%';
      elsif i = 4 then null;   -- giờ thường: qua
      elsif i = 5 then update public.shift_report_staff set time_in = '17:30', time_out = '00:30' where report_id = r1 and employee_id = E2; pos := 'Giờ về của %';   -- Chiều về 00:30: chặn
      elsif i between 6 and 10 then
        update public.shift_reports set shift = 'Tối' where id = r1;
        update public.shift_report_staff set time_in = case when i = 10 then '00:30' else '17:30' end, time_out = (array['00:30', '02:00', '02:01', '17:30', '00:30'])[i - 5] where report_id = r1 and employee_id = E2;
        if i >= 8 then pos := 'Giờ về của %phải sau giờ đến%'; end if;   -- 00:30 và 02:00 hợp lệ; 02:01, bằng nhau: chặn
      elsif i = 11 then update public.shift_report_staff set time_in = '12:30', time_out = '00:30' where report_id = r1 and employee_id = E3;   -- người NGHỈ có giờ cũ: không xét
      else update public.shift_report_staff set time_in = 'abc', time_out = '17:30' where report_id = r1 and employee_id = E2; pos := 'Giờ về của %'; end if;   -- giờ hỏng: chặn
      msg := null; begin perform public.app_ca_part_done(r1, 'nhan_su', true); exception when others then msg := sqlerrm; end;
      if pos is null then
        if msg is null and (select done_at from public.shift_report_parts where report_id = r1 and part = 'nhan_su') is not null then ok := ok || format('giờ hợp lệ %s: gửi được', i); else bad := bad || format('giờ hợp lệ %s: %s', i, coalesce(msg, 'chưa xong')); end if;
      elsif msg like pos and (select done_at from public.shift_report_parts where report_id = r1 and part = 'nhan_su') is null then ok := ok || format('chặn %s', i); else bad := bad || format('chặn %s: %s', i, coalesce(msg, 'không chặn')); end if;
      raise exception 'RB';
    exception when others then if sqlerrm <> 'RB' then bad := bad || format('1.%s) %s', i, sqlerrm); end if; end;
  end loop;

  -- 2) giờ ở phiếu khác cùng ngày
  begin
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bz, d, 'Chiều', 'hoan_thanh', chu.id) returning id into r2; insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Sáng', 'hoan_thanh', chu.id) returning id into r3;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bz, d, 'Sáng', 'dang_chot', chu.id) returning id into r4; insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bz, d1, 'Chiều', 'hoan_thanh', chu.id) returning id into r5;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bz, d, 'Tối', 'hoan_thanh', chu.id) returning id into r6;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (r2, E1, 'ho_tro', 1, '12:30', '17:30'), (r2, E2, 'ho_tro', 0, null, null), (r3, E1, 'lich', 1, '06:45', '13:00'), (r4, E1, 'ho_tro', 1, '06:45', '12:30'), (r5, E1, 'ho_tro', 1, '12:30', '17:30'), (r6, E3, 'ho_tro', 1, '17:30', '23:00');
  perform set_config('request.jwt.claim.sub', nv.auth_user_id::text, true);
  j := public.app_ca_gio_khac(r1, array[E1, E2]);
  if (select string_agg((z ->> 'report_id') || ':' || (z ->> 'employee_id'), ',' order by (z ->> 'report_id')::bigint) from jsonb_array_elements(j -> 'khac') z) = r2 || ':' || E1 || ',' || r3 || ':' || E1 then ok := ok || 'chỉ phiếu đã gửi cùng ngày, chỉ người có làm, chỉ người được hỏi'::text; else bad := bad || ('phiếu khác: ' || j::text); end if;
  select z into k from jsonb_array_elements(j -> 'khac') z where (z ->> 'report_id')::bigint = r2;
  if k ->> 'branch' = 'T234Z' and k ->> 'shift' = 'Chiều' and k ->> 'time_in' = '12:30' and k ->> 'time_out' = '17:30' and (k ->> 'branch_id')::bigint = bz and k -> 'lich_ft' = 'false'::jsonb then ok := ok || 'đủ quán, ca, giờ'::text; else bad := bad || ('dòng: ' || coalesce(k::text, '-')); end if;
  if j -> 'ft' = jsonb_build_array(jsonb_build_object('start', '06:45', 'end', '15:00')) then ok := ok || 'giờ FULL TIME của quán'::text; else bad := bad || ('ft: ' || coalesce(j ->> 'ft', '-')); end if;
  begin   -- phiếu của mình đã gửi (quản lý xem lại): không tự so với chính nó
    update public.shift_reports set status = 'hoan_thanh' where id = r1;
    if not exists (select 1 from jsonb_array_elements(public.app_ca_gio_khac(r1, array[E1, E2]) -> 'khac') z where (z ->> 'report_id')::bigint = r1) then ok := ok || 'không lấy phiếu của chính mình'::text; else bad := bad || 'phiếu của mình'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('phiếu mình: ' || sqlerrm); end if; end;
  -- bản đối soát thắng phiếu gốc
  begin
    insert into public.shift_report_recon(report_id, data) values (r2, jsonb_build_object('staff', jsonb_build_array(jsonb_build_object('employee_id', E1, 'source', 'ho_tro', 'worked', true, 'time_in', '14:00', 'time_out', '17:30')))) on conflict (report_id) do update set data = excluded.data;
    if (select z ->> 'time_in' from jsonb_array_elements(public.app_ca_gio_khac(r1, array[E1]) -> 'khac') z where (z ->> 'report_id')::bigint = r2) = '14:00' then ok := ok || 'lấy giờ của bản đối soát'::text; else bad := bad || 'bản đối soát'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('đối soát: ' || sqlerrm); end if; end;
  -- lịch FULL TIME của người đó ở phiếu kia
  begin
    insert into public.weeks(start_date, end_date) select d, d where not exists (select 1 from public.weeks w where w.start_date <= d and w.end_date >= d);
    insert into public.weekly_schedule_entries(week_id, branch_id, employee_id, weekday, shift, base_status, state) select w.id, bx, E1, (d::date - w.start_date::date), 'FULL TIME T234', 'x', 'ĐÃ XẾP' from public.weeks w where w.start_date <= d and w.end_date >= d limit 1;
    if (select z -> 'lich_ft' from jsonb_array_elements(public.app_ca_gio_khac(r1, array[E1]) -> 'khac') z where (z ->> 'report_id')::bigint = r3) = 'true'::jsonb then ok := ok || 'nhận ra lịch FULL TIME'::text; else bad := bad || ('lịch FULL TIME: ' || (public.app_ca_gio_khac(r1, array[E1]) ->> 'khac')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('FULL TIME: ' || sqlerrm); end if; end;
  if public.app_ca_gio_khac(r1, '{}') -> 'khac' = '[]'::jsonb and public.app_ca_gio_khac(r1, null) -> 'khac' = '[]'::jsonb then ok := ok || 'không hỏi ai thì rỗng'::text; else bad := bad || 'rỗng'::text; end if;
  msg := null; begin perform public.app_ca_gio_khac(r1, (select array_agg(g) from generate_series(1, 81) g)); exception when others then msg := sqlerrm; end;
  if msg like '%quá nhiều người%' then ok := ok || 'hỏi quá 80 người: chặn'::text; else bad := bad || ('80 người: ' || coalesce(msg, 'không chặn')); end if;
  -- chỉ đọc
  s0 := (select md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from public.shift_report_staff x) || (select count(*) from public.audit_log); perform public.app_ca_gio_khac(r1, array[E1]); s1 := (select md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from public.shift_report_staff x) || (select count(*) from public.audit_log);
  if s0 = s1 then ok := ok || 'chỉ đọc, không ghi gì'::text; else bad := bad || 'có ghi'::text; end if;

  -- 3) quyền
  perform set_config('request.jwt.claim.sub', nv2.auth_user_id::text, true); msg := null; begin perform public.app_ca_gio_khac(r1, array[E1]); exception when others then msg := sqlerrm; end;
  if msg like '%người đang chốt ca%' then ok := ok || 'nhân viên không nhận phiếu: chặn'::text; else bad := bad || ('nv khác: ' || coalesce(msg, 'không chặn')); end if;
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true); msg := null; begin perform public.app_ca_gio_khac(r1, array[E1]); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'quản lý xem được'::text; else bad := bad || ('ql: ' || msg); end if;
  perform set_config('request.jwt.claim.sub', nv.auth_user_id::text, true); msg := null; begin perform public.app_ca_gio_khac(999999999, array[E1]); exception when others then msg := sqlerrm; end;
  if msg like 'Không tìm thấy phiếu%' then ok := ok || 'phiếu không có'::text; else bad := bad || ('phiếu lạ: ' || coalesce(msg, 'không chặn')); end if;
  perform set_config('request.jwt.claim.sub', '', true); msg := null; begin perform public.app_ca_gio_khac(r1, array[E1]); exception when others then msg := sqlerrm; end;
  if msg like '%đăng nhập%' then ok := ok || 'chưa đăng nhập: chặn'::text; else bad := bad || ('khách: ' || coalesce(msg, 'không chặn')); end if;
  if not has_function_privilege('anon', 'public.app_ca_gio_khac(bigint, bigint[])', 'execute') and has_function_privilege('authenticated', 'public.app_ca_gio_khac(bigint, bigint[])', 'execute') then ok := ok || 'quyền gọi hàm'::text; else bad := bad || 'quyền gọi hàm'::text; end if;

  exception when undefined_function then bad := bad || ('thiếu hàm: ' || left(sqlerrm, 90)); end;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
