-- Bài thử cục bộ cho supabase/229_duyet_buoi_xem.sql (CSDL thử có seed.sql, đã chạy 227 + 228 + 229). Tự hoàn tác.
DO $test$
declare chu public.accounts; qlt public.accounts; b1 bigint; b2 bigint; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); wd int; m text; j jsonb; k jsonb; n int;
  r1 bigint; r2 bigint; r3 bigint; r4 bigint; w bigint; pos text; ok text[] := '{}'; bad text[] := '{}'; msg text; c0 text; c1 text; bc0 jsonb; bc1 jsonb;
begin
  m := left(d, 7); wd := extract(isodow from d::date)::int - 1;
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.branches(code, name, sort_order) values ('T229A', 'Thử A', 931) returning id into b1; insert into public.branches(code, name, sort_order) values ('T229B', 'Thử B', 932) returning id into b2;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v2.a, v2.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v2(n, a, b) join public.shifts q on q.name = v2.n cross join unnest(array[b1, b2]) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 12 loop insert into public.employees(code, name, rank) values ('T229_' || i, 'NV thử ' || i, '1') returning id into x; e := e || x; end loop;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d, 'Chiều', 'hoan_thanh', chu.id) returning id into r1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d, 'Tối', 'hoan_thanh', chu.id) returning id into r2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b2, d, 'Chiều', 'hoan_thanh', chu.id) returning id into r3;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values
    (r1, e[1], 'lich', 1, '12:30', '17:30'), (r1, e[2], 'lich', 0, null, null), (r1, e[3], 'ho_tro', 1, '12:30', '17:30'), (r1, e[4], 'lich', 1, '12:30', '23:00'), (r1, e[5], 'lich', 1, '12:30', '17:30'),
    (r2, e[6], 'lich', 1, '17:30', '23:00'), (r3, e[7], 'lich', 1, '12:30', '17:30'), (r3, e[8], 'lich', 0, null, null);

  -- 1) duyệt → một dòng; duyệt lại đổi lý do → duyet_lai có trước / sau; không ghi hai lần
  perform public.app_cv_approve(r1, jsonb_build_array(jsonb_build_object('absent_id', e[2], 'reason', 'tu_tim', 'helper_id', e[3], 'x2', true)), '');
  set constraints all immediate; set constraints all deferred;   -- hết một lệnh gọi
  select count(*) into n from public.cv_duyet_log where report_id = r1;
  if n = 1 and (select kind = 'duyet' and before is null and after #>> '{0,reason}' = 'tu_tim' and (after #>> '{0,x2}')::boolean and by_account = chu.id from public.cv_duyet_log where report_id = r1) then ok := ok || 'duyệt ghi một dòng'::text; else bad := bad || format('duyệt: %s dòng', n); end if;
  update public.shift_cover_reviews set ok_at = '2026-01-01 00:00:00' where report_id = r1; delete from public.cv_duyet_log where report_id = r1 and id <> (select min(id) from public.cv_duyet_log where report_id = r1);   -- giả lần duyệt trước cách xa
  perform public.app_cv_approve(r1, jsonb_build_array(jsonb_build_object('absent_id', e[2], 'reason', 'nho_ql', 'helper_id', e[3], 'x2', false)), '');
  set constraints all immediate; set constraints all deferred;
  select to_jsonb(l) into j from public.cv_duyet_log l where report_id = r1 and kind = 'duyet_lai' order by id desc limit 1;
  if j #>> '{before,0,reason}' = 'tu_tim' and j #>> '{after,0,reason}' = 'nho_ql' and (j #>> '{after,0,deduct_hours}')::numeric > 0 then ok := ok || 'duyệt lại có trước và sau'::text; else bad := bad || ('duyệt lại: ' || coalesce(j::text, 'không có')); end if;

  -- 2) dòng đổi ngoài lần duyệt → 'sua'; ghi y như cũ → không thêm dòng
  set constraints all deferred;
  select count(*) into n from public.cv_duyet_log where report_id = r1;
  update public.shift_covers set x2 = x2 where report_id = r1; set constraints all immediate; set constraints all deferred;
  if (select count(*) from public.cv_duyet_log where report_id = r1) = n then ok := ok || 'không đổi gì thì không ghi'::text; else bad := bad || 'ghi thừa'::text; end if;
  update public.shift_covers set x2 = true where report_id = r1; set constraints all immediate; set constraints all deferred;
  if (select kind = 'sua' and (after #>> '{0,x2}')::boolean and not (before #>> '{0,x2}')::boolean and by_account = chu.id from public.cv_duyet_log where report_id = r1 order by id desc limit 1) then ok := ok || 'đổi ngoài lần duyệt ghi sua'::text; else bad := bad || 'sua không ghi'::text; end if;

  set constraints all immediate; set constraints all deferred;
  -- 3) sổ hỏng → duyệt vẫn xong
  alter table public.cv_duyet_log rename to cv_duyet_log_hong;
  msg := null; begin perform public.app_cv_approve(r3, jsonb_build_array(jsonb_build_object('absent_id', e[8], 'reason', 'ma_chay')), ''); exception when others then msg := sqlerrm; end; set constraints all immediate; set constraints all deferred;
  alter table public.cv_duyet_log_hong rename to cv_duyet_log;
  if msg is null and public.app__cv_state(r3) = 'da_duyet' then ok := ok || 'sổ hỏng vẫn duyệt được'::text; else bad := bad || ('sổ hỏng: ' || coalesce(msg, public.app__cv_state(r3))); end if;

  -- 4) định biên: hiện tại, FULL TIME một phiếu đếm cả ca kia, tuần đã chốt (dạng web, dạng cũ)
  insert into public.staffing_requirements(branch_id, weekday, shift, role, required_count) values (b1, wd, 'Chiều', 'Pha chế', 1), (b1, wd, 'Chiều', 'Chạy bàn', 2), (b1, wd, 'Tối', 'Pha chế', 1), (b1, wd, 'Tối', 'Chạy bàn', 1);
  select jsonb_object_agg(q.report_id, jsonb_build_array(q.need, jsonb_array_length(q.co))) into j from public.app__cv_dinh_bien(d, d) q where q.report_id in (r1, r2);
  if j -> r1::text = '[3, 4]' and j -> r2::text = '[2, 2]' then ok := ok || 'định biên tổng, FULL TIME một phiếu đếm hai ca'::text; else bad := bad || ('định biên: ' || j::text); end if;
  update public.shift_report_staff set time_out = '18:00' where report_id = r1 and employee_id = e[5];
  select q.co || '[]'::jsonb, q.phu into j, k from public.app__cv_dinh_bien(d, d) q where q.report_id = r2;
  if jsonb_array_length(j) = 2 and jsonb_array_length(k) = 1 and (k #>> '{0,0}')::bigint = e[5] then ok := ok || 'người ca liền kề còn ở lại lúc giao ca: chỉ tính phủ giờ'::text; else bad := bad || format('giao ca: %s %s', j, k); end if;
  update public.shift_report_staff set time_out = '17:30' where report_id = r1 and employee_id = e[5];
  select id into w from public.weeks where start_date <= d and end_date >= d;
  if w is null then insert into public.weeks(start_date, end_date) values (to_char(d::date - wd, 'YYYY-MM-DD'), to_char(d::date - wd + 6, 'YYYY-MM-DD')) returning id into w; end if;
  delete from public.schedule_closures where week_id = w;
  insert into public.schedule_closures(week_id, status, staffing_snapshot_json) values (w, 'ĐÃ CHỐT', jsonb_build_object(b1::text, jsonb_build_array(jsonb_build_array(wd, 'Chiều', 'Pha chế', 2), jsonb_build_array(wd, 'Chiều', 'Chạy bàn', 5)))::text);
  select jsonb_object_agg(q.report_id, q.need) into j from public.app__cv_dinh_bien(d, d) q where q.report_id in (r1, r2);
  if j -> r1::text = '7' and j -> r2::text = '0' then ok := ok || 'tuần chốt dạng web'::text; else bad := bad || ('tuần chốt web: ' || j::text); end if;
  update public.schedule_closures set staffing_snapshot_json = jsonb_build_object('T229A|' || wd || '|Chiều|Pha chế', 1, 'T229A|' || wd || '|Chiều|Chạy bàn', 3)::text where week_id = w;
  select jsonb_object_agg(q.report_id, q.need) into j from public.app__cv_dinh_bien(d, d) q where q.report_id in (r1, r2);
  if j -> r1::text = '4' then ok := ok || 'tuần chốt dạng cũ'::text; else bad := bad || ('tuần chốt cũ: ' || j::text); end if;
  update public.schedule_closures set staffing_snapshot_json = null where week_id = w;
  if (select need from public.app__cv_dinh_bien(d, d) q where q.report_id = r1) = 3 then ok := ok || 'tuần chốt không có bản lưu: định biên hiện tại'::text; else bad := bad || 'tuần chốt null'::text; end if;

  -- 5) nhãn: người 1 đổi giờ (QLT), người 5 bị bỏ, người 9 thêm, người 4 sửa rồi sửa về như cũ, người 3 ngoài lịch từ phiếu
  insert into public.shift_report_recon(report_id, data) values (r1, jsonb_build_object('staff', jsonb_build_array(
    jsonb_build_object('employee_id', e[1], 'source', 'lich', 'worked', true, 'time_in', '12:30', 'time_out', '17:00'), jsonb_build_object('employee_id', e[2], 'source', 'lich', 'worked', false),
    jsonb_build_object('employee_id', e[3], 'source', 'ho_tro', 'worked', true, 'time_in', '12:30', 'time_out', '17:30'), jsonb_build_object('employee_id', e[4], 'source', 'lich', 'worked', true, 'time_in', '12:30', 'time_out', '23:00'),
    jsonb_build_object('employee_id', e[9], 'source', 'ho_tro', 'worked', true, 'time_in', '14:00', 'time_out', '17:30'))))
    on conflict (report_id) do update set data = excluded.data;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account, at) values
    (r1, 'sua', 'staff', jsonb_build_array(jsonb_build_object('employee_id', e[1], 'worked', true, 'time_in', '12:30', 'time_out', '17:30'), jsonb_build_object('employee_id', e[4], 'worked', true, 'time_in', '12:30', 'time_out', '23:00'), jsonb_build_object('employee_id', e[5], 'worked', true, 'time_in', '12:30', 'time_out', '17:30')),
       jsonb_build_array(jsonb_build_object('employee_id', e[1], 'worked', true, 'time_in', '12:30', 'time_out', '16:00'), jsonb_build_object('employee_id', e[4], 'worked', true, 'time_in', '12:30', 'time_out', '22:00')), 'lần một', chu.id, 'a'),
    (r1, 'sua', 'staff', jsonb_build_array(jsonb_build_object('employee_id', e[1], 'worked', true, 'time_in', '12:30', 'time_out', '16:00'), jsonb_build_object('employee_id', e[4], 'worked', true, 'time_in', '12:30', 'time_out', '22:00')),
       jsonb_build_array(jsonb_build_object('employee_id', e[1], 'worked', true, 'time_in', '12:30', 'time_out', '17:00'), jsonb_build_object('employee_id', e[4], 'worked', true, 'time_in', '12:30', 'time_out', '23:00'), jsonb_build_object('employee_id', e[9], 'worked', true, 'time_in', '14:00', 'time_out', '17:30')), 'lần hai', qlt.id, 'b');
  j := public.app_cv_buoi(d);
  select jsonb_object_agg(z ->> 'employee_id', z) into k from jsonb_array_elements(j -> 'nhan') z where (z ->> 'report_id')::bigint = r1;
  if k #>> array[e[1]::text, 'k'] = 'SỬA' and jsonb_array_length(k #> array[e[1]::text, 'lan']) = 2 and k #>> array[e[1]::text, 'lan', '1', 'vai'] = 'QLT' and k #>> array[e[1]::text, 'lan', '1', 'why'] = 'lần hai'
     and k #>> array[e[1]::text, 'from'] = 'có làm 12:30–17:30' and k #>> array[e[1]::text, 'to'] = 'có làm 12:30–17:00' then ok := ok || 'nhãn SỬA: đủ hai lần, người cuối'::text; else bad := bad || ('SỬA: ' || coalesce((k -> e[1]::text)::text, 'không')); end if;
  if k #>> array[e[5]::text, 'k'] = 'BỎ' and k #>> array[e[5]::text, 'lan', '0', 'vai'] = 'CHỦ' and k #>> array[e[9]::text, 'k'] = 'THÊM' and k #>> array[e[9]::text, 'from'] = 'không có trong phiếu' then ok := ok || 'nhãn BỎ, THÊM'::text; else bad := bad || ('BỎ / THÊM: ' || k::text); end if;
  if not (k ? e[4]::text) and not (k ? e[2]::text) and k #>> array[e[3]::text, 'k'] = 'ngoai' then ok := ok || 'sửa về như cũ không nhãn; ngoài lịch từ phiếu'::text; else bad := bad || 'sửa về như cũ / ngoài lịch sai'::text; end if;
  if jsonb_array_length(j -> 'db') >= 3 then ok := ok || 'app_cv_buoi có định biên'::text; else bad := bad || 'app_cv_buoi thiếu định biên'::text; end if;

  -- 6) tháng + lịch sử
  j := public.app_cv_thang(m);
  if (select z ->> 'need' = '3' and jsonb_array_length(z -> 'co') = 4 and z ->> 'branch' = 'T229A' from jsonb_array_elements(j) z where (z ->> 'id')::bigint = r1) then ok := ok || 'app_cv_thang'::text; else bad := bad || 'app_cv_thang sai'::text; end if;
  insert into public.audit_log(account_id, action, detail, created_at) values (qlt.id, 'duyet_nghi_lam_thay', 'report=' || r1, '2025-01-01 08:00:00');
  j := public.app_cv_lich_su(m);
  select count(*) into n from jsonb_array_elements(j -> 'rows') z where (z ->> 'report_id')::bigint = r1 and z ->> 'kind' = 'cu' and z ->> 'by' is not null and z ->> 'after' is null;
  if n = 1 and (select count(*) from jsonb_array_elements(j -> 'rows') z where (z ->> 'report_id')::bigint = r1 and (z ->> 'cuoi')::boolean) = 1 and j -> 'ten' ? e[2]::text and j -> 'ten' ? e[3]::text then ok := ok || 'lịch sử: lần cũ chỉ người + giờ, một dòng cuối, đủ tên'::text; else bad := bad || format('lịch sử: cu=%s', n); end if;

  -- 7) không đổi số
  c0 := (select md5(string_agg(to_jsonb(c)::text, '|' order by c.id)) from public.shift_covers c); bc0 := public.app_bang_cong(m);
  perform public.app_cv_thang(m), public.app_cv_buoi(d), public.app_cv_lich_su(m);
  c1 := (select md5(string_agg(to_jsonb(c)::text, '|' order by c.id)) from public.shift_covers c); bc1 := public.app_bang_cong(m);
  if c0 = c1 and bc0 = bc1 then ok := ok || 'chỉ đọc'::text; else bad := bad || 'đổi số'::text; end if;

  -- 8) quyền
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_cv_thang(m), public.app_cv_buoi(d), public.app_cv_lich_su(m); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'quản lý tổng xem được'::text; else bad := bad || ('qlt: ' || msg); end if;
  n := 0;
  for pos in select a.auth_user_id::text from public.accounts a where a.system_role in ('ql', 'nv') and a.auth_user_id is not null loop
    perform set_config('request.jwt.claim.sub', pos, true);
    begin perform public.app_cv_thang(m); n := n + 1; exception when others then null; end; begin perform public.app_cv_buoi(d); n := n + 1; exception when others then null; end; begin perform public.app_cv_lich_su(m); n := n + 1; exception when others then null; end;
  end loop;
  if n = 0 and not has_function_privilege('authenticated', 'public.app__cv_ghi(bigint, text, bigint, text)', 'execute') and not has_function_privilege('anon', 'public.app_cv_thang(text)', 'execute') and not has_table_privilege('authenticated', 'public.cv_duyet_log', 'select')
  then ok := ok || 'quản lý, nhân viên, khách bị chặn'::text; else bad := bad || format('quyền: %s', n); end if;
  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
