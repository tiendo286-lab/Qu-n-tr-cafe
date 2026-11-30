-- Bài thử cục bộ cho supabase/228_chuyen_quan.sql (CSDL thử có seed.sql, đã chạy 227 + 228). Tự hoàn tác.
DO $test$
declare chu public.accounts; qlt public.accounts; bb bigint[] := '{}'; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); msg text; j jsonb; st text; n int; w bigint; v numeric;
  t bigint[] := '{}'; c bigint[] := '{}'; s bigint[] := '{}'; ok text[] := '{}'; bad text[] := '{}'; a0 jsonb; a1 jsonb; nt int;
begin
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.shifts(code, name, sort_order) values ('FTT', 'FULL TIME CA TỐI', 9) on conflict do nothing;
  for i in 1 .. 3 loop insert into public.branches(code, name, sort_order) values ('T228' || i, 'Thử ' || i, 910 + i) returning id into x; bb := bb || x; end loop;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v2.a, v2.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'), ('FULL TIME CA TỐI', '15:00', '23:00')) v2(n, a, b) join public.shifts q on q.name = v2.n cross join unnest(bb) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 24 loop insert into public.employees(code, name, rank) values ('T228_' || i, 'NV thử ' || i, '1') returning id into x; e := e || x; end loop;
  for i in 1 .. 3 loop
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bb[i], d, 'Tối', 'hoan_thanh', chu.id) returning id into x; t := t || x;
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bb[i], d, 'Chiều', 'hoan_thanh', chu.id) returning id into x; c := c || x;
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bb[i], d, 'Sáng', 'hoan_thanh', chu.id) returning id into x; s := s || x;
  end loop;
  -- BUỔI TỐI: vòng ba cơ sở (1→2→3→1) + đổi thẳng 2↔3 + e6 nghỉ thật ở cơ sở 2
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values
    (t[1], e[1], 'lich', 0, null, null), (t[2], e[1], 'ho_tro', 1, '17:30', '23:00'),
    (t[2], e[2], 'lich', 0, null, null), (t[3], e[2], 'ho_tro', 1, '17:30', '23:00'),
    (t[3], e[3], 'lich', 0, null, null), (t[1], e[3], 'ho_tro', 1, '17:30', '23:00'),
    (t[2], e[4], 'lich', 0, null, null), (t[3], e[4], 'ho_tro', 1, '17:30', '23:00'),
    (t[3], e[5], 'lich', 0, null, null), (t[2], e[5], 'ho_tro', 1, '17:30', '23:00'),
    (t[2], e[6], 'lich', 0, null, null);
  if public.app__cv_state(t[1]) = 'khong_can' and public.app__cv_state(t[3]) = 'khong_can' and public.app__cv_state(t[2]) = 'chua_phan_loai'
     and (select array_agg(employee_id) from public.app__cv_people(t[2])) = array[e[6]] then ok := ok || 'vòng ba cơ sở: chỉ còn người nghỉ thật'::text;
  else bad := bad || format('vòng ba: %s %s %s', public.app__cv_state(t[1]), public.app__cv_state(t[2]), public.app__cv_state(t[3])); end if;
  if (select count(*) from jsonb_array_elements(public.app_cv_todo()) z where (z ->> 'id')::bigint = any(t)) = 1 then ok := ok || 'danh sách chờ chỉ còn 1 ca'::text; else bad := bad || 'danh sách chờ sai'::text; end if;
  -- đã lưu sẵn kiểu cũ (dòng của người chuyển quán) → không thành lệch, duyệt không kèm dòng thì tự bỏ các dòng đó
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (t[2], e[2], 'tu_tim', e[1], 5.5, true, 0, 0), (t[2], e[4], 'nho_ql', e[5], 5.5, false, 5.5, 0), (t[2], e[6], 'ma_chay', null, 0, false, 0, 0);
  insert into public.shift_cover_reviews(report_id, set_by, set_at) values (t[2], qlt.id, 'x');
  st := public.app__cv_state(t[2]);
  msg := null; begin perform public.app_cv_approve(t[2], null, ''); exception when others then msg := sqlerrm; end;
  if st = 'cho_duyet' and msg is null and public.app__cv_state(t[2]) = 'da_duyet' and (select count(*) from public.shift_covers where report_id = t[2]) = 1 then ok := ok || 'dòng cũ chưa duyệt của người chuyển quán tự bỏ khi duyệt'::text;
  else bad := bad || format('dòng cũ: %s %s %s', st, msg, (select count(*) from public.shift_covers where report_id = t[2])); end if;
  j := public.app_bang_cong(left(d, 7));
  if (select sum((r ->> 'absent')::int) from jsonb_array_elements(j -> 'rows') r where r ->> 'code' in ('T228_1', 'T228_2', 'T228_3', 'T228_4', 'T228_5')) = 0
     and (select (r ->> 'absent')::int from jsonb_array_elements(j -> 'rows') r where r ->> 'code' = 'T228_6') = 1 then ok := ok || 'bảng công: chuyển quán không đếm nghỉ'::text; else bad := bad || 'bảng công đếm nghỉ sai'::text; end if;
  -- quay ngược: bỏ e3 khỏi cơ sở 1 → cơ sở 3 hiện lại e3
  perform public.app_ca_recon_save(t[1], jsonb_build_object('staff', (select jsonb_agg(z) from jsonb_array_elements(public.app__ca_staff(t[1])) z where (z ->> 'employee_id')::bigint <> e[3])), 'thử quay ngược');
  if public.app__cv_state(t[3]) = 'chua_phan_loai' and (select array_agg(employee_id) from public.app__cv_people(t[3])) = array[e[3]] then ok := ok || 'quay ngược: hiện lại trong danh sách chờ'::text; else bad := bad || ('quay ngược ' || public.app__cv_state(t[3]))::text; end if;

  -- BUỔI CHIỀU: trừ cả ca
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values
    (c[1], e[7], 'lich', 0, null, null), (c[1], e[8], 'ho_tro', 1, '12:30', '15:30'), (c[1], e[9], 'lich', 0, null, null), (c[1], e[10], 'ho_tro', 1, '12:00', '18:00'),
    (c[1], e[11], 'lich', 0, null, null), (c[1], e[12], 'lich', 0, null, null), (c[1], e[13], 'ho_tro', 1, '12:30', '14:30'), (c[1], e[14], 'ho_tro', 1, '14:30', '17:30');
  a0 := jsonb_build_array(jsonb_build_object('absent_id', e[7], 'reason', 'nho_ql', 'helper_id', e[8], 'x2', true), jsonb_build_object('absent_id', e[9], 'reason', 'nho_ql', 'helper_id', e[10]),
     jsonb_build_object('absent_id', e[11], 'reason', 'nho_ql'), jsonb_build_object('absent_id', e[12], 'reason', 'nho_ql', 'helper_id', e[13], 'x2', true), jsonb_build_object('absent_id', e[12], 'reason', 'nho_ql', 'helper_id', e[14]));
  select count(*) into nt from public.notifications;
  msg := null; begin perform public.app_cv_approve(c[1], a0, ''); exception when others then msg := sqlerrm; end;
  for i in 1 .. 4 loop
    select sum(deduct_hours) into v from public.shift_covers where report_id = c[1] and absent_id = e[(array[7, 9, 11, 12])[i]];
    if v = 5 then ok := ok || ('trừ cả ca ' || (array['thay 3 giờ', 'thay 6 giờ', 'không ai thay', 'hai người thay'])[i])::text; else bad := bad || format('trừ %s: %s (%s)', i, v, msg); end if;
  end loop;
  if (select string_agg(hours || ' ' || x2, ',' order by id) from public.shift_covers where report_id = c[1]) = '3.00 true,6.00 false,0.00 false,2.00 true,3.00 false' then ok := ok || 'giờ người thay theo giờ thật, x2 từng người'::text;
  else bad := bad || (select string_agg(hours || ' ' || x2, ',' order by id) from public.shift_covers where report_id = c[1])::text; end if;
  -- duyệt lại: chỉ báo người đổi; giờ trừ cũ của người không đổi giữ nguyên
  update public.shift_covers set deduct_hours = 3 where report_id = c[1] and absent_id = e[7];   -- giả ca đã duyệt theo quy tắc cũ
  delete from public.notifications where true;
  insert into public.accounts(login_name, employee_id, system_role, auth_user_id, locked) select 'T228_' || k, e[k], 'nv', gen_random_uuid(), 0 from unnest(array[7, 9, 11, 12]) k on conflict (employee_id) do update set locked = 0;
  perform public.app_cv_approve(c[1], jsonb_set(a0, '{2,reason}', '"ma_chay"'), '');
  if (select deduct_hours from public.shift_covers where report_id = c[1] and absent_id = e[7]) = 3 and (select deduct_hours from public.shift_covers where report_id = c[1] and absent_id = e[11]) = 0
     and (select count(*) from public.notifications nn join public.accounts aa on aa.id = nn.account_id where aa.employee_id = any(e) and nn.title like 'Nghỉ ca%') = 1
  then ok := ok || 'duyệt lại: giữ giờ trừ cũ, chỉ báo người đổi'::text; else bad := bad || format('duyệt lại: trừ %s, %s thông báo', (select deduct_hours from public.shift_covers where report_id = c[1] and absent_id = e[7]), (select count(*) from public.notifications nn join public.accounts aa on aa.id = nn.account_id where aa.employee_id = any(e))); end if;
  -- lưu riêng một người có nhiều người thay
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (c[2], e[15], 'lich', 0, null, null), (c[2], e[16], 'ho_tro', 1, '12:30', '14:00'), (c[2], e[17], 'ho_tro', 1, '14:00', '17:30'), (c[2], e[18], 'lich', 0, null, null);
  st := public.app_cv_save_one(c[2], jsonb_build_array(jsonb_build_object('absent_id', e[15], 'reason', 'tu_tim', 'helper_id', e[16]), jsonb_build_object('absent_id', e[15], 'reason', 'tu_tim', 'helper_id', e[17])));
  if st = 'chua_phan_loai' and (select count(*) from public.shift_covers where report_id = c[2] and absent_id = e[15]) = 2 then st := public.app_cv_save_one(c[2], jsonb_build_object('absent_id', e[18], 'reason', 'ma_chay')); end if;
  if st = 'cho_duyet' and (select count(*) from public.shift_covers where report_id = c[2]) = 3 then ok := ok || 'lưu một người nhiều người thay'::text; else bad := bad || ('lưu nhiều người thay: ' || st)::text; end if;

  -- FULL TIME: nghỉ cả hai phiếu 8 giờ, nghỉ một nửa 2,5
  insert into public.weeks(start_date, end_date) select to_char(date_trunc('week', d::date), 'YYYY-MM-DD'), to_char(date_trunc('week', d::date) + interval '6 day', 'YYYY-MM-DD') where not exists (select 1 from public.weeks where start_date <= d and end_date >= d);
  select id into w from public.weeks where start_date <= d and end_date >= d;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id) select w, e[19], d::date - start_date::date, 'FULL TIME CA TỐI', '', 'ĐÃ XẾP', bb[3] from public.weeks where id = w;
  if public.app__ca_gio_lich(c[3], e[19]) = 2.5 and public.app__ca_gio_lich(t[3], e[19]) = 5.5 and public.app__ca_gio_lich(c[3], e[20]) = 5 then ok := ok || 'FULL TIME trừ 2,5 + 5,5'::text;
  else bad := bad || format('giờ lịch %s %s %s', public.app__ca_gio_lich(c[3], e[19]), public.app__ca_gio_lich(t[3], e[19]), public.app__ca_gio_lich(c[3], e[20])); end if;

  -- BUỔI SÁNG: ca ĐÃ DUYỆT trước, sau mới thành chuyển quán → giữ nguyên; x2 không cho người chuyển quán
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (s[1], e[20], 'lich', 0, null, null), (s[1], e[21], 'ho_tro', 1, '06:45', '12:30'), (s[1], e[22], 'lich', 0, null, null);
  perform public.app_cv_approve(s[1], jsonb_build_array(jsonb_build_object('absent_id', e[20], 'reason', 'nho_ql', 'helper_id', e[21], 'x2', true), jsonb_build_object('absent_id', e[22], 'reason', 'ma_chay')), '');
  a0 := (select r from jsonb_array_elements(public.app_bang_cong(left(d, 7)) -> 'rows') r where r ->> 'code' = 'T228_20');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (s[2], e[20], 'ho_tro', 1, '06:45', '12:30');
  a1 := (select r from jsonb_array_elements(public.app_bang_cong(left(d, 7)) -> 'rows') r where r ->> 'code' = 'T228_20');
  if public.app__cv_state(s[1]) = 'da_duyet' and (a0 -> 'absent') = (a1 -> 'absent') and (a0 -> 'deduct_hours') = (a1 -> 'deduct_hours') and (a1 ->> 'absent')::int = 1
     and (select count(*) from jsonb_array_elements(public.app_cv_done(left(d, 7))) z where (z ->> 'id')::bigint = s[1]) = 1 then ok := ok || 'ca đã duyệt giữ nguyên'::text; else bad := bad || format('ca đã duyệt đổi: %s %s → %s', public.app__cv_state(s[1]), a0 -> 'absent', a1 -> 'absent'); end if;
  -- duyệt lại vì chuyện khác (web chỉ gửi e22) → dòng đã duyệt của e20 vẫn còn
  perform public.app_cv_approve(s[1], jsonb_build_array(jsonb_build_object('absent_id', e[22], 'reason', 'bo_ca')), '');
  if exists (select 1 from public.shift_covers where report_id = s[1] and absent_id = e[20] and reason = 'nho_ql' and helper_id = e[21] and x2 and deduct_hours = 5.75) and public.app__cv_state(s[1]) = 'da_duyet' then ok := ok || 'duyệt lại không mất dòng cũ của người chuyển quán'::text; else bad := bad || 'duyệt lại mất dòng cũ'::text; end if;
  j := public.app_cv_chuyen_cu(left(d, 7));
  select (z ->> 'id')::bigint into x from jsonb_array_elements(j) z where (z ->> 'absent_id')::bigint = e[20];
  perform public.app_cv_bo_dong_chuyen(x);
  a1 := (select r from jsonb_array_elements(public.app_bang_cong(left(d, 7)) -> 'rows') r where r ->> 'code' = 'T228_20');
  if x is not null and (a1 ->> 'absent')::int = 0 and (a1 ->> 'deduct_hours')::numeric = 0 and public.app__cv_state(s[1]) = 'da_duyet' and exists (select 1 from public.shift_covers where report_id = s[1] and helper_id = e[21] and x2 and absent_id is null)
  then ok := ok || 'quyết từng dòng: đổi thành chuyển quán, người thay giữ x2'::text; else bad := bad || format('quyết dòng: %s %s %s', x, a1 -> 'absent', public.app__cv_state(s[1])); end if;
  -- người chuyển quán làm thay người nghỉ thật: không x2
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (s[2], e[23], 'lich', 0, null, null);
  perform public.app_cv_save(s[2], jsonb_build_array(jsonb_build_object('absent_id', e[23], 'reason', 'tu_tim', 'helper_id', e[20], 'x2', true)));
  if (select not x2 from public.shift_covers where report_id = s[2] and absent_id = e[23]) and public.app__cv_state(s[2]) = 'cho_duyet' then ok := ok || 'người chuyển quán không x2'::text; else bad := bad || 'người chuyển quán được x2'::text; end if;
  -- web cũ còn gửi dòng của người chuyển quán: bỏ qua, không lỗi
  msg := null; begin perform public.app_cv_save(s[2], jsonb_build_array(jsonb_build_object('absent_id', e[23], 'reason', 'ma_chay'), jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', e[20], 'x2', true))); exception when others then msg := sqlerrm; end;
  if msg is null and (select count(*) from public.shift_covers where report_id = s[2]) = 1 then ok := ok || 'web cũ gửi dòng thừa không hỏng'::text; else bad := bad || ('web cũ: ' || coalesce(msg, 'còn dòng thừa'))::text; end if;

  -- DUYỆT CẢ BUỔI: một ca lỗi → không ca nào lưu; đủ thì xong hết
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (s[3], e[24], 'lich', 0, null, null);
  msg := null; begin perform public.app_cv_approve_buoi(d, 'Sáng', jsonb_build_array(jsonb_build_object('id', s[2], 'items', jsonb_build_array(jsonb_build_object('absent_id', e[23], 'reason', 'ma_chay'))), jsonb_build_object('id', s[3], 'items', '[]'::jsonb))); exception when others then msg := sqlerrm; end;
  if msg like 'Chưa duyệt ca nào.%' and public.app__cv_state(s[2]) = 'cho_duyet' then ok := ok || 'duyệt cả buổi nguyên khối'::text; else bad := bad || ('cả buổi: ' || coalesce(msg, 'không lỗi'))::text; end if;
  msg := null; begin j := public.app_cv_approve_buoi(d, 'Sáng', jsonb_build_array(jsonb_build_object('id', s[2], 'items', jsonb_build_array(jsonb_build_object('absent_id', e[23], 'reason', 'ma_chay'))), jsonb_build_object('id', s[3], 'items', jsonb_build_array(jsonb_build_object('absent_id', e[24], 'reason', 'tu_tim'))))); exception when others then msg := sqlerrm; end;
  if msg is null and jsonb_array_length(j) = 2 and public.app__cv_state(s[2]) = 'da_duyet' and public.app__cv_state(s[3]) = 'da_duyet' then ok := ok || 'duyệt cả buổi xong'::text; else bad := bad || ('cả buổi: ' || coalesce(msg, j::text))::text; end if;
  msg := null; begin perform public.app_cv_approve_buoi(d, 'Tối', jsonb_build_array(jsonb_build_object('id', s[2], 'items', null))); exception when others then msg := sqlerrm; end;
  if msg like '%không thuộc buổi%' then ok := ok || 'ca khác buổi bị từ chối'::text; else bad := bad || 'ca khác buổi lọt'::text; end if;
  -- ca tự xong (toàn chuyển quán) của buổi còn giờ sai → không duyệt cả buổi
  update public.shift_report_staff set time_in = '12:47', time_out = '17:30' where report_id = t[3] and employee_id = e[4];
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (t[2], e[24], 'lich', 0, null, null);
  msg := null; begin perform public.app_cv_approve_buoi(d, 'Tối', jsonb_build_array(jsonb_build_object('id', t[2], 'items', jsonb_build_array(jsonb_build_object('absent_id', e[6], 'reason', 'ma_chay'), jsonb_build_object('absent_id', e[24], 'reason', 'ma_chay'))))); exception when others then msg := sqlerrm; end;
  if msg like 'Chưa duyệt ca nào. Buổi này còn giờ sai%T2283%' then ok := ok || 'cơ sở khác cùng buổi còn giờ sai: chặn duyệt cả buổi'::text; else bad := bad || ('buổi còn giờ sai: ' || coalesce(msg, 'duyệt được'))::text; end if;
  update public.shift_report_staff set time_in = '17:30', time_out = '23:00' where report_id = t[3] and employee_id = e[4];
  -- thông tin cả ngày
  j := public.app_cv_ngay(d);
  if exists (select 1 from jsonb_array_elements(j -> 'moved') z where (z ->> 'employee_id')::bigint = e[1] and z ->> 'dir' = 'ra' and z ->> 'other' = 'T2282') and j ? 'goi_y' and j ? 'ba_ca' and j ? 'lich_doi'
     and (j -> 'lich_doi') @> to_jsonb(array[t[3]]) and not ((j -> 'lich_doi') @> to_jsonb(array[s[1]])) then ok := ok || 'thông tin cả ngày'::text; else bad := bad || ('cả ngày: ' || left(j::text, 300))::text; end if;
  -- ca toàn người chuyển quán, các mục khác đã xong → tự hoàn thành khi phiếu ở cơ sở kia được gửi; quay ngược thì ca vẫn Hoàn thành, hiện lại ở danh sách chờ
  declare p1 bigint; p2 bigint; d2 text := to_char(public.vn_now()::date - 2, 'YYYY-MM-DD');
  begin
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bb[1], d2, 'Tối', 'hoan_thanh', chu.id) returning id into p1;
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bb[2], d2, 'Tối', 'dang_chot', chu.id) returning id into p2;
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (p1, e[1], 'lich', 0, null, null), (p2, e[1], 'ho_tro', 1, '17:30', '23:00');
    insert into public.shift_report_checks(report_id, item, checked_by, checked_at) select p1, k, chu.id, 'x' from unnest(public.app__ca_check_items()) k;
    insert into public.shift_report_results(report_id, item, result, amount, by_account, at) select p1, k, 'khop', 0, chu.id, 'x' from unnest(public.app__ca_money_items()) k on conflict do nothing;
    insert into public.stc_ca_done(report_id) values (p1);
    st := public.app__cv_state(p1);
    update public.shift_reports set status = 'hoan_thanh' where id = p2;
    if st = 'chua_phan_loai' and public.app__cv_state(p1) = 'khong_can' and (select recon_status from public.shift_reports where id = p1) = 'hoan_thanh' and (select recon_status from public.shift_reports where id = p2) <> 'hoan_thanh'
    then ok := ok || 'ca toàn chuyển quán tự hoàn thành'::text; else bad := bad || format('tự hoàn thành: %s → %s, %s', st, public.app__cv_state(p1), (select recon_status from public.shift_reports where id = p1)); end if;
    perform public.app_ca_recon_save(p2, jsonb_build_object('staff', '[]'::jsonb), 'bỏ người');
    if (select recon_status from public.shift_reports where id = p1) = 'hoan_thanh' and exists (select 1 from jsonb_array_elements(public.app_cv_todo()) z where (z ->> 'id')::bigint = p1) then ok := ok || 'quay ngược: ca vẫn Hoàn thành, hiện lại danh sách chờ'::text; else bad := bad || 'quay ngược ca Hoàn thành sai'::text; end if;
  exception when others then bad := bad || ('tự hoàn thành lỗi: ' || sqlerrm)::text; end;
  -- tháng khoá
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  update public.shift_reports set work_date = to_char(public.vn_now()::date - 100, 'YYYY-MM-DD') where id = s[3];
  msg := null; begin perform public.app_cv_approve(s[3], null, ''); exception when others then msg := sqlerrm; end;
  if msg like '%đã khoá%' then ok := ok || 'tháng khoá: máy chủ chặn Quản lý tổng'::text; else bad := bad || ('tháng khoá: ' || coalesce(msg, 'duyệt được'))::text; end if;
  -- quyền
  perform set_config('request.jwt.claim.sub', (select auth_user_id::text from public.accounts where login_name = 'ql1'), true);
  n := 0; begin perform public.app_cv_approve_buoi(d, 'Sáng', jsonb_build_array(jsonb_build_object('id', s[2], 'items', null))); exception when others then n := n + 1; end;
  begin perform public.app_cv_bo_dong_chuyen((select max(id) from public.shift_covers)); exception when others then n := n + 1; end;
  begin perform public.app_cv_chuyen_cu(left(d, 7)); exception when others then n := n + 1; end;
  if n = 3 and not has_function_privilege('authenticated', 'public.app__cv_moved(bigint)', 'execute') then ok := ok || 'quản lý cơ sở bị chặn'::text; else bad := bad || ('quyền: ' || n)::text; end if;
  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
