-- Bài thử cục bộ cho supabase/227_gio_cong.sql (CSDL thử có seed.sql). Tự hoàn tác.
DO $test$
declare chu public.accounts; b1 bigint; b2 bigint; ft bigint; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); msg text; j jsonb;
  s1 bigint; c1 bigint; t1 bigint; s2 bigint; c2 bigint; t2 bigint; ok text[] := '{}'; bad text[] := '{}'; g0 numeric; n int; st text;
begin
  select * into chu from public.accounts where login_name = 'chu';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.branches(code, name, sort_order) values ('T227A', 'Thử A', 901) returning id into b1;
  insert into public.branches(code, name, sort_order) values ('T227B', 'Thử B', 902) returning id into b2;
  insert into public.shifts(code, name, sort_order) values ('FTS', 'FULL TIME CA SÁNG', 8), ('FTT', 'FULL TIME CA TỐI', 9) on conflict do nothing;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select b.id, s.id, case when s.name like 'FULL%' and b.id = b2 then 0 else 1 end, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'),
      ('FULL TIME CA SÁNG', '06:45', '15:00'), ('FULL TIME CA TỐI', '15:00', '23:00')) v(n, a, b) join public.shifts s on s.name = v.n cross join (values (b1), (b2)) b(id)
    on conflict (branch_id, shift_id) do update set enabled = excluded.enabled, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 20 loop insert into public.employees(code, name, rank) values ('T227_' || i, 'NV thử ' || i, '1') returning id into x; e := e || x; end loop;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d, 'Sáng', 'hoan_thanh', chu.id) returning id into s1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d, 'Chiều', 'hoan_thanh', chu.id) returning id into c1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d, 'Tối', 'hoan_thanh', chu.id) returning id into t1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b2, d, 'Sáng', 'hoan_thanh', chu.id) returning id into s2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b2, d, 'Chiều', 'hoan_thanh', chu.id) returning id into c2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b2, d, 'Tối', 'hoan_thanh', chu.id) returning id into t2;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values
    (c1, e[1], 'lich', 1, '15:00', '23:00'), (t1, e[1], 'lich', 1, '15:00', '23:00'),        -- 1 FULL TIME Tối ghi đôi → 8
    (s1, e[2], 'lich', 1, '06:45', '15:00'), (c1, e[2], 'lich', 1, '06:45', '15:00'),        -- 2 FULL TIME Sáng ghi đôi → 8,25
    (c1, e[3], 'ho_tro', 1, '15:00', '23:00'), (t1, e[3], 'lich', 1, '17:30', '23:00'),      -- 3 một phiếu đã cắt → 8
    (c1, e[4], 'lich', 1, '15:00', '17:30'), (t1, e[4], 'lich', 1, '17:30', '23:00'),        -- 4 cắt cả hai → 8, đếm 1 ca
    (c1, e[5], 'lich', 1, '12:30', '23:00'), (t1, e[5], 'lich', 1, '12:30', '23:00'),        -- 5 không phải FULL TIME → đỏ
    (s1, e[6], 'lich', 1, '06:45', '15:00'), (c1, e[6], 'lich', 1, '06:45', '22:00'),        -- 6 FULL TIME gõ nhầm giờ về → đỏ
    (s1, e[7], 'lich', 1, '06:45', '12:30'), (s2, e[7], 'ho_tro', 1, '06:45', '12:30'),      -- 7 hai cơ sở cùng giờ → đỏ
    (s1, e[8], 'lich', 1, '06:45', '12:30'), (c2, e[8], 'lich', 1, '12:29', '17:30'),        -- 8 trùng 1 phút → đỏ
    (s1, e[9], 'lich', 1, '06:45', '12:30'), (c2, e[9], 'lich', 1, '12:30', '17:30'),        -- 9 giờ nối nhau → sạch
    (s1, e[10], 'lich', 1, '06:45', '00:30'),                                                -- 10 về ≤ đến
    (t1, e[11], 'lich', 1, '17:30', '00:30'),                                                -- 11 ca Tối qua đêm → sạch
    (t1, e[12], 'lich', 1, '17:30', '17:30'),                                                -- 12 0 giờ
    (s1, e[13], 'lich', 1, '06:45', null),                                                   -- 13 thiếu giờ
    (t1, e[14], 'lich', 1, '12:47', '17:30'),                                                -- 14 ngoài ca
    (c2, e[15], 'lich', 1, '15:00', '23:00'), (t2, e[15], 'lich', 1, '15:00', '23:00');      -- 15 cơ sở không bật FULL TIME → đỏ
  -- 4: có LỊCH FULL TIME thì hai phiếu đã cắt vẫn là FULL TIME; 17: không có lịch FULL TIME, làm thay nửa ca Chiều rồi làm ca Tối → hai ca bình thường
  insert into public.weeks(start_date, end_date) select to_char(date_trunc('week', d::date), 'YYYY-MM-DD'), to_char(date_trunc('week', d::date) + interval '6 day', 'YYYY-MM-DD') where not exists (select 1 from public.weeks where start_date <= d and end_date >= d);
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id) select w.id, e[4], d::date - w.start_date::date, 'FULL TIME CA TỐI', '', 'ĐÃ XẾP', b1 from public.weeks w where start_date <= d and end_date >= d;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (c1, e[17], 'ho_tro', 1, '15:00', '17:30'), (t1, e[17], 'lich', 1, '17:30', '23:00');
  if (select count(*) filter (where ft_phu) = 0 and sum(gio_tinh) = 8 and count(*) filter (where loi <> '[]') = 0 from public.app__gio_ngay(d, d) where employee_id = e[17]) then ok := ok || 'làm thay nửa ca rồi làm ca kế: vẫn 2 ca'::text; else bad := bad || 'nhầm thành FULL TIME'::text; end if;
  declare w numeric[] := array[8, 8.25, 8, 8]; v numeric; p int; l int;
  begin
    for i in 1 .. 4 loop
      select sum(gio_tinh), count(*) filter (where not ft_phu), count(*) filter (where loi <> '[]') into v, p, l from public.app__gio_ngay(d, d) where employee_id = e[i];
      if v = w[i] and p = 1 and l = 0 then ok := ok || ('FT' || i)::text; else bad := bad || format('FT%s: %s giờ, %s ca, %s lỗi', i, v, p, l); end if;
    end loop;
    foreach i in array array[5, 6, 7, 8, 15] loop
      select count(*) filter (where loi @> '[{"k":"trung"}]') into l from public.app__gio_ngay(d, d) where employee_id = e[i];
      if l = 2 then ok := ok || ('trùng ' || i)::text; else bad := bad || format('trùng %s: %s dòng', i, l); end if;
    end loop;
    foreach i in array array[9, 11] loop
      select count(*) filter (where loi <> '[]') into l from public.app__gio_ngay(d, d) where employee_id = e[i];
      if l = 0 then ok := ok || ('sạch ' || i)::text; else bad := bad || format('sạch %s báo nhầm', i); end if;
    end loop;
    for i in 1 .. 4 loop
      select (loi -> 0 ->> 'k') into st from public.app__gio_ngay(d, d) where employee_id = e[(array[10, 12, 13, 14])[i]];
      if st = (array['ve_den', 've_den', 'thieu_gio', 'ngoai_ca'])[i] then ok := ok || ('lỗi ' || st)::text; else bad := bad || format('lỗi %s ra %s', i, st); end if;
    end loop;
  end;
  -- bảng công: giờ FULL TIME một lần, 1 ca; giờ đỏ vẫn cộng như ghi + cột riêng
  j := public.app_bang_cong(left(d, 7));
  if (select (r ->> 'hours')::numeric = 8 and (r ->> 'shifts')::int = 1 and (r ->> 'red_hours')::numeric = 0 from jsonb_array_elements(j -> 'rows') r where r ->> 'code' = 'T227_1')
   and (select (r ->> 'hours')::numeric = 21 and (r ->> 'red_hours')::numeric = 21 and (r ->> 'shifts')::int = 2 from jsonb_array_elements(j -> 'rows') r where r ->> 'code' = 'T227_5')
   and (select (r ->> 'hours')::numeric = 17.75 and (r ->> 'red_hours')::numeric = 17.75 from jsonb_array_elements(j -> 'rows') r where r ->> 'code' = 'T227_10')
  then ok := ok || 'bảng công'::text; else bad := bad || 'bảng công sai'::text; end if;
  -- danh sách Giờ cần sửa
  j := public.app_gio_sua(left(d, 7));
  if (select count(*) from jsonb_array_elements(j -> 'rows') r where r ->> 'code' like 'T227_%') = 9 and (select jsonb_array_length(r -> 'items') from jsonb_array_elements(j -> 'rows') r where r ->> 'code' = 'T227_7') = 2
  then ok := ok || 'danh sách giờ cần sửa 9 người'::text; else bad := bad || ('danh sách: ' || (select count(*) from jsonb_array_elements(j -> 'rows') r where r ->> 'code' like 'T227_%'))::text; end if;
  -- chặn duyệt nghỉ & làm thay; ca Đổi ca lưu được mà chưa tự xong
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (s2, e[16], 'lich', 0, 'nghỉ');
  msg := null; begin perform public.app_cv_approve(s2, jsonb_build_array(jsonb_build_object('absent_id', e[16], 'reason', 'tu_tim', 'helper_id', e[7], 'hours', 5.75)), ''); exception when others then msg := sqlerrm; end;
  if msg like '%giờ sai%trùng 5 giờ 45 phút%' then ok := ok || 'chặn duyệt'::text; else bad := bad || ('không chặn duyệt: ' || coalesce(msg, 'duyệt được'))::text; end if;
  st := public.app_cv_save(s2, jsonb_build_array(jsonb_build_object('absent_id', e[16], 'reason', 'doi_ca', 'helper_id', e[7], 'hours', 5.75)));
  if st = 'cho_duyet' then ok := ok || 'ca Đổi ca giờ đỏ: lưu được, chưa tự xong'::text; else bad := bad || ('Đổi ca giờ đỏ: ' || st)::text; end if;
  -- chặn mục Nhân sự (tay) · bỏ qua khi quản lý tự chốt
  msg := null; begin perform public.app_ca_check(s2, 'nhan_su', true); exception when others then msg := sqlerrm; end;
  if msg like '%giờ sai%' then ok := ok || 'chặn Nhân sự'::text; else bad := bad || ('Nhân sự: ' || coalesce(msg, 'tích được'))::text; end if;
  perform set_config('app.ca_self_submit', s2::text, true);
  begin insert into public.shift_report_checks(report_id, item, checked_by, checked_at) values (s2, 'nhan_su', chu.id, 'x'), (s2, 'ban_giao', chu.id, 'x');
    if (select array_agg(item) from public.shift_report_checks where report_id = s2) = array['ban_giao'] then ok := ok || 'tự chốt: bỏ qua dấu Nhân sự'::text; else bad := bad || 'tự chốt vẫn có dấu Nhân sự'::text; end if;
  exception when others then bad := bad || ('tự chốt lỗi: ' || sqlerrm)::text; end;
  perform set_config('app.ca_self_submit', '', true);
  -- sửa thẳng ca Hoàn thành: làm người khác thành đỏ → không lưu; ca Hoàn thành có sẵn giờ đỏ vẫn Hoàn thành
  update public.shift_reports set recon_status = 'hoan_thanh' where id in (c2, t2);
  if (select recon_status from public.shift_reports where id = c2) = 'hoan_thanh' and public.app__gio_do(c2) is not null then ok := ok || 'ca Hoàn thành giữ nguyên'::text; else bad := bad || 'ca Hoàn thành đổi'::text; end if;
  msg := null; begin perform public.app_ca_recon_direct(t2, jsonb_build_object('staff', (public.app__recon_snapshot(t2) -> 'staff') || jsonb_build_array(jsonb_build_object('employee_id', e[9], 'source', 'ho_tro', 'worked', true, 'time_in', '17:00', 'time_out', '23:00'))), 'thử', array['nhan_su']); exception when others then msg := sqlerrm; end;
  if msg like 'Chưa lưu%trùng 30 phút%' then ok := ok || 'sửa thẳng bị chặn khi gây trùng'::text; else bad := bad || ('sửa thẳng: ' || coalesce(msg, 'lưu được'))::text; end if;
  msg := null; begin perform public.app_ca_recon_direct(t2, jsonb_build_object('staff', (select jsonb_agg(case when (z ->> 'employee_id')::bigint = e[15] then z || '{"time_in":"17:30"}' else z end) from jsonb_array_elements(public.app__recon_snapshot(t2) -> 'staff') z)), 'sửa giờ', array['nhan_su']); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'sửa thẳng người đang đỏ vẫn được'::text; else bad := bad || ('sửa người đỏ: ' || msg)::text; end if;
  msg := null; begin perform public.app_ca_recon_direct(c2, jsonb_build_object('staff', (select jsonb_agg(case when (z ->> 'employee_id')::bigint = e[15] then z || '{"time_out":"17:30"}' else z end) from jsonb_array_elements(public.app__recon_snapshot(c2) -> 'staff') z)), 'sửa giờ', array['nhan_su']); exception when others then msg := sqlerrm; end;
  if msg is null and not exists (select 1 from public.app__gio_ngay(d, d) where employee_id = e[15] and loi <> '[]') then ok := ok || 'sửa xong hết đỏ'::text; else bad := bad || ('sửa xong còn đỏ ' || coalesce(msg, ''))::text; end if;
  -- quyền
  if not has_function_privilege('authenticated', 'public.app__gio_ngay(text, text, bigint)', 'execute') and has_function_privilege('authenticated', 'public.app_gio_sua(text)', 'execute') and not has_function_privilege('anon', 'public.app_gio_sua(text)', 'execute')
  then ok := ok || 'quyền gọi hàm'::text; else bad := bad || 'quyền gọi hàm sai'::text; end if;
  perform set_config('request.jwt.claim.sub', (select auth_user_id::text from public.accounts where login_name = 'nv1'), true);
  msg := null; begin perform public.app_gio_sua(left(d, 7)); exception when others then msg := sqlerrm; end;
  if msg is not null then ok := ok || 'nhân viên không xem được danh sách'::text; else bad := bad || 'nhân viên xem được danh sách'::text; end if;
  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
