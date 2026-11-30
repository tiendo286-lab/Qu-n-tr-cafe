-- Bài thử cục bộ cho supabase/231_doi_lich_nho_thay.sql (CSDL thử có seed.sql, đã chạy tới 231). Tự hoàn tác.
-- Dây chuyền ba người: A (lịch quán Y) nghỉ nhờ B; C (lịch quán X) về Y làm; B làm ngoài lịch ở X.
-- Mỗi tình huống chạy trong khối riêng rồi tự hoàn tác (raise 'RB'), kết quả giữ ở biến.
DO $test$
declare chu public.accounts; qlt public.accounts; bx bigint; by_ bigint; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); d0 text := to_char(public.vn_now()::date - 80, 'YYYY-MM-DD');
  wd int; w bigint; w0 bigint; m text; j jsonb; k jsonb; n int; ry bigint; rx bigint; rz bigint; oy bigint; ox bigint; A bigint; B bigint; C bigint;
  ok text[] := '{}'; bad text[] := '{}'; msg text; pos text; t text; s0 text; s1 text; nghi jsonb;
begin
  m := left(d, 7); wd := extract(isodow from d::date)::int - 1;
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.branches(code, name, sort_order) values ('T231X', 'Thử X', 941) returning id into bx; insert into public.branches(code, name, sort_order) values ('T231Y', 'Thử Y', 942) returning id into by_;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v2.a, v2.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v2(n, a, b) join public.shifts q on q.name = v2.n cross join unnest(array[bx, by_]) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 10 loop insert into public.employees(code, name, rank) values ('T231_' || i, 'NV thử ' || i, '1') returning id into x; e := e || x; end loop;
  A := e[1]; C := e[2]; B := e[4];
  select id into w from public.weeks where start_date <= d and end_date >= d;
  if w is null then insert into public.weeks(start_date, end_date) values (to_char(d::date - wd, 'YYYY-MM-DD'), to_char(d::date - wd + 6, 'YYYY-MM-DD')) returning id into w; end if;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role) values
    (w, A, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, C, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', bx, 'Chạy bàn'), (w, e[9], wd, 'FULL TIME CA SÁNG', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế');
  insert into public.schedule_published(week_id, employee_id, weekday, shift, branch_id, role, published_at) values (w, A, wd, 'Sáng', by_, 'Pha chế', d), (w, C, wd, 'Sáng', bx, 'Chạy bàn', d);
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (by_, d, 'Sáng', 'hoan_thanh', chu.id) returning id into ry;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rx;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Chiều', 'hoan_thanh', chu.id) returning id into rz;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values
    (ry, A, 'lich', 0, null, null, 'nghỉ'), (ry, C, 'ho_tro', 1, '06:45', '12:30', null), (ry, e[3], 'lich', 1, '06:45', '12:30', null), (ry, e[7], 'lich', 0, null, null, 'nghỉ'), (ry, e[8], 'ho_tro', 1, '06:45', '12:30', null), (ry, e[9], 'lich', 0, null, null, 'nghỉ'),
    (rx, C, 'lich', 0, null, null, 'nghỉ'), (rx, B, 'ho_tro', 1, '06:45', '12:30', null), (rx, e[5], 'lich', 1, '06:45', '12:30', null), (rx, e[6], 'lich', 1, '06:45', '12:30', null),
    (rz, e[5], 'lich', 1, '12:30', '17:30', null);
  s0 := md5(coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.weekly_schedule_entries q where q.week_id = w and q.employee_id in (A, C)), '') || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.employee_id) from public.schedule_published q where q.week_id = w and q.employee_id in (A, C)), '')
     || public.app__ca_staff(ry)::text || public.app__ca_staff(rx)::text || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.shift_covers q where q.report_id in (ry, rx)), ''));

  -- 1) Tự tìm người thay + B x2
  begin
    j := public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', true))), 'Quản lý sửa lịch');
    if not exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = A)
       and exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = C and s ->> 'source' = 'lich' and (s ->> 'worked')::boolean and s ->> 'time_in' = '06:45')
    then ok := ok || 'quán Y: A rời phiếu, C thành trong lịch, giữ giờ'::text; else bad := bad || ('quán Y: ' || public.app__ca_staff(ry)::text); end if;
    if not exists (select 1 from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = C)
       and exists (select 1 from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = A and s ->> 'source' = 'lich' and not (s ->> 'worked')::boolean)
    then ok := ok || 'quán X: C rời phiếu, A trong lịch và nghỉ'::text; else bad := bad || ('quán X: ' || public.app__ca_staff(rx)::text); end if;
    select count(*), jsonb_agg(to_jsonb(q)) into n, k from public.shift_covers q where q.report_id = rx;
    if n = 1 and k #>> '{0,absent_id}' = A::text and k #>> '{0,reason}' = 'tu_tim' and k #>> '{0,helper_id}' = B::text and (k #>> '{0,x2}')::boolean and (k #>> '{0,deduct_hours}')::numeric = 0 and (k #>> '{0,hours}')::numeric = 5.75
    then ok := ok || 'quán X: một dòng nghỉ A ← B, x2, không trừ'::text; else bad := bad || ('dòng nghỉ X: ' || coalesce(k::text, 'không có')); end if;
    if (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = A and weekday = wd and shift = 'Sáng') = bx and (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = C and weekday = wd and shift = 'Sáng') = by_
       and (select branch_id from public.schedule_published where week_id = w and employee_id = A and weekday = wd and shift = 'Sáng') = bx and (select branch_id from public.schedule_published where week_id = w and employee_id = C and weekday = wd and shift = 'Sáng') = by_
    then ok := ok || 'lịch tuần và bản nhân viên xem đều đổi'::text; else bad := bad || 'lịch tuần chưa đổi'::text; end if;
    if (select count(*) from public.cv_doi_lich q where q.a_emp = A and q.c_emp = C and q.a_from_report = ry and q.c_from_report = rx and q.before is not null and q.by_account = chu.id and q.reason = 'Quản lý sửa lịch') = 1
    then ok := ok || 'nhật ký một dòng có bản trước'::text; else bad := bad || 'nhật ký'::text; end if;
    if j ->> 'state_c' = 'cho_duyet' then ok := ok || 'ca X chờ duyệt'::text; else bad := bad || ('trạng thái: ' || j::text); end if;
    if not exists (select 1 from public.app__cv_people(ry) p where p.employee_id in (A, C)) and not exists (select 1 from public.app__cv_moved(ry) union all select 1 from public.app__cv_moved(rx))
    then ok := ok || 'không còn ai bị coi là chuyển quán'::text; else bad := bad || 'còn chuyển quán'::text; end if;
    perform public.app_cv_approve(rx, null, '');
    k := (select jsonb_object_agg(r ->> 'employee_id', r) from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r where (r ->> 'employee_id')::bigint in (A, B, C));
    if (k #>> array[A::text, 'absent'])::int = 1 and coalesce((k #>> array[A::text, 'deduct_hours'])::numeric, 0) = 0 and coalesce((k #>> array[C::text, 'absent'])::int, 0) = 0 and (k #>> array[C::text, 'hours'])::numeric = 5.75
       and (k #>> array[B::text, 'hours'])::numeric = 5.75 and (k #>> array[B::text, 'x2_hours'])::numeric = 5.75
    then ok := ok || 'bảng công ba người đúng'::text; else bad := bad || ('bảng công: ' || coalesce(k::text, 'rỗng')); end if;
    -- gọi lần hai (bấm đúp): bị từ chối, không thêm nhật ký
    msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, null, 'lần hai'); exception when others then msg := sqlerrm; end;
    if msg is not null and (select count(*) from public.cv_doi_lich q where q.a_emp = A) = 1 then ok := ok || 'gọi lần hai bị từ chối'::text; else bad := bad || 'gọi lần hai vẫn chạy'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('1) ' || sqlerrm); end if; end;

  -- 2) Nhờ QL tìm, không có người thay: trừ cả ca ở quán mới
  begin
    perform public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'nho_ql', 'helpers', '[]'::jsonb), 'Quản lý sửa lịch');
    select jsonb_agg(to_jsonb(q)) into k from public.shift_covers q where q.report_id = rx and q.absent_id = A;
    if jsonb_array_length(k) = 1 and k #>> '{0,reason}' = 'nho_ql' and (k #>> '{0,deduct_hours}')::numeric = 5.75 and k #>> '{0,helper_id}' is null
    then ok := ok || 'Nhờ QL tìm: trừ 5,75 giờ cả ca'::text; else bad := bad || ('nhờ QL: ' || coalesce(k::text, 'không có')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('2) ' || sqlerrm); end if; end;

  -- 3) Bỏ ca: vẫn có người nhận ca và x2
  begin
    perform public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'bo_ca', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', true))), 'Quản lý sửa lịch');
    select jsonb_agg(to_jsonb(q)) into k from public.shift_covers q where q.report_id = rx and q.absent_id = A;
    if k #>> '{0,reason}' = 'bo_ca' and (k #>> '{0,fine}')::bigint > 0 and (k #>> '{0,x2}')::boolean and k #>> '{0,helper_id}' = B::text
    then ok := ok || 'Bỏ ca: phạt, người nhận ca vẫn x2'::text; else bad := bad || ('bỏ ca: ' || coalesce(k::text, 'không có')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('3) ' || sqlerrm); end if; end;

  -- 4) Chỉ đổi lịch (p_nghi rỗng): không sinh dòng nghỉ
  begin
    j := public.app_cv_doi_lich(ry, A, rx, C, null, 'Quản lý sửa lịch');
    if not exists (select 1 from public.shift_covers q where q.report_id = rx) and j ->> 'state_c' = 'chua_phan_loai' then ok := ok || 'chỉ đổi lịch: chưa có dòng nghỉ'::text; else bad := bad || ('chỉ đổi lịch: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('4) ' || sqlerrm); end if; end;

  -- 5) Phiếu Y đã duyệt + đã Hoàn thành đối soát; có người nghỉ khác đã duyệt x2; phiếu X đã duyệt B làm thêm
  begin
    perform public.app_cv_approve(ry, jsonb_build_array(jsonb_build_object('absent_id', A, 'reason', 'tu_tim', 'helper_id', C, 'x2', false),
      jsonb_build_object('absent_id', e[7], 'reason', 'nho_ql', 'helper_id', e[8], 'x2', true), jsonb_build_object('absent_id', e[9], 'reason', 'ma_chay')), '');
    perform public.app_cv_approve(rx, jsonb_build_array(jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', B, 'x2', false)), '');
    update public.shift_reports set recon_status = 'hoan_thanh' where id in (ry, rx);
    t := (select to_jsonb(q) - 'id' - 'created_at' from public.shift_covers q where q.report_id = ry and q.absent_id = e[7])::text;
    j := public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', false))), 'Quản lý sửa lịch');
    if not exists (select 1 from public.shift_covers q where q.report_id = ry and (q.absent_id = A or q.helper_id = C))
       and t = (select to_jsonb(q) - 'id' - 'created_at' from public.shift_covers q where q.report_id = ry and q.absent_id = e[7])::text
       and (select bool_and(recon_status = 'hoan_thanh') from public.shift_reports where id in (ry, rx)) and j ->> 'state_a' = 'da_duyet' and j ->> 'state_c' = 'da_duyet'
       and (select count(*) from public.shift_covers q where q.report_id = rx) = 1 and exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id = A and q.helper_id = B)
    then ok := ok || 'ca đã duyệt + đã Hoàn thành: dòng người khác y nguyên, ca vẫn Hoàn thành, vẫn duyệt'::text; else bad := bad || format('đã duyệt: %s · Y %s · X %s', j, (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = ry), (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5) ' || sqlerrm); end if; end;

  -- 6) Hỏng giữa chừng (người thay không có trong phiếu X) → không đổi gì
  msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', e[10], 'x2', false))), 'Quản lý sửa lịch'); exception when others then msg := sqlerrm; end;
  s1 := md5(coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.weekly_schedule_entries q where q.week_id = w and q.employee_id in (A, C)), '') || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.employee_id) from public.schedule_published q where q.week_id = w and q.employee_id in (A, C)), '')
     || public.app__ca_staff(ry)::text || public.app__ca_staff(rx)::text || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.shift_covers q where q.report_id in (ry, rx)), ''));
  if msg is not null and s0 = s1 and not exists (select 1 from public.cv_doi_lich) then ok := ok || 'hỏng giữa chừng: không đổi gì'::text; else bad := bad || ('hoàn tác: ' || coalesce(msg, 'không báo lỗi')); end if;

  -- 7) Các trường hợp bị chặn: phải đúng LỜI báo, lỗi khác không tính là đạt
  for t, msg, pos in select * from (values
      ('A đang có làm', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, e[3], rx, C), 'Người nghỉ phải là người trong lịch%'),
      ('C làm ở quán mình, không có tên ở phiếu A', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, A, rx, e[5]), 'Người đổi lịch phải có lịch ở cơ sở kia%'),
      ('người ngoài lịch không có lịch ở quán kia', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, A, rx, e[8]), 'Người đổi lịch phải có lịch ở cơ sở kia%'),
      ('cùng một phiếu', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, A, ry, C), 'Chọn hai người ở hai cơ sở khác nhau.'),
      ('khác ca', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, A, rz, C), 'Hai phiếu phải cùng ngày, cùng ca%'),
      ('thiếu lý do sửa', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''  '')', ry, A, rx, C), 'Ghi lý do sửa.'),
      ('lý do nghỉ lạ', format('select public.app_cv_doi_lich(%s, %s, %s, %s, ''{"reason":"thieu_lich","helpers":[]}'', ''x'')', ry, A, rx, C), 'Chọn lý do nghỉ.'),
      ('ca FULL TIME không có dòng lịch đúng ca', format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', ry, e[9], rx, C), 'Không thấy lịch ca Sáng của%')) v(a, b, c) loop
    begin execute msg; bad := bad || ('không chặn: ' || t);
    exception when others then if sqlerrm like pos then ok := ok || ('chặn: ' || t); else bad := bad || ('chặn sai lời (' || t || '): ' || sqlerrm); end if; end;
  end loop;
  -- C đang được ghi làm thay cho người khác ở quán này → không tự bỏ, báo rõ
  begin
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, e[7], 'tu_tim', C, 5.75, false, 0, 0);
    msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, null, 'x'); exception when others then msg := sqlerrm; end;
    if msg like '%đang ghi làm thay cho%' then ok := ok || 'chặn: C đang ghi làm thay người khác'::text; else bad := bad || ('C thay người khác: ' || coalesce(msg, 'không chặn')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('7c) ' || sqlerrm); end if; end;
  -- Nhân sự của ca đang khoá (lưu không ăn) → phải báo lỗi và không đổi gì
  begin
    execute $f$create or replace function public.app__ca_locked_fields(p_id bigint) returns text[] language sql stable security definer set search_path = public as 'select array[''staff'']'$f$;
    msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', '[]'::jsonb), 'x'); exception when others then msg := sqlerrm; end;
    if msg like '%đang khoá%' and (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = A and weekday = wd and shift = 'Sáng') = by_ then ok := ok || 'nhân sự đang khoá: báo rõ, không đổi nửa vời'::text;
    else bad := bad || ('nhân sự khoá: ' || coalesce(msg, 'không báo lỗi')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('7d) ' || sqlerrm); end if; end;
  -- Quán X ĐÃ DUYỆT, có sẵn dòng của C kiểu cũ (Đổi ca, C ← B)
  begin
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (rx, C, 'doi_ca', B, 5.75, false, 0, 0);
    insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at) values (rx, chu.id, '2026-01-01 00:00:00', chu.id, '2026-01-01 00:00:00');
    j := public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', false))), 'Quản lý sửa lịch');
    if j ->> 'state_c' = 'da_duyet' and (select count(*) from public.shift_covers q where q.report_id = rx) = 1 and exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id = A and q.helper_id = B and q.reason = 'tu_tim')
    then ok := ok || 'ca X đã duyệt có dòng Đổi ca cũ của C: ghi lại được'::text; else bad := bad || format('dòng C cũ: %s · %s', j, (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5b) ' || sqlerrm); end if; end;
  -- Dòng cũ của C có NGƯỜI NGOÀI làm thay được x2 → thành làm thêm, x2 giữ nguyên
  begin
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, x2, deduct_hours, fine) values (rx, C, 'ma_chay', null, 'người ngoài', 5, true, 0, 0), (rx, null, 'thieu_lich', B, null, 5.75, true, 0, 0);
    insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at) values (rx, chu.id, '2026-01-01 00:00:00', chu.id, '2026-01-01 00:00:00');
    j := public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', true))), 'Quản lý sửa lịch');
    if j ->> 'state_c' = 'da_duyet' and (select count(*) from public.shift_covers q where q.report_id = rx) = 2 and exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id is null and q.helper_name = 'người ngoài' and q.x2 and q.hours = 5 and q.reason = 'thieu_lich')
       and exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id = A and q.helper_id = B and q.x2)
    then ok := ok || 'người ngoài thay C: giữ x2, thành làm thêm'::text; else bad := bad || format('người ngoài: %s · %s', j, (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5c) ' || sqlerrm); end if; end;
  -- Phần Nhân sự của ca đã tích: sửa xong tích lại; nhãn của tệp 229 có đủ BỎ / THÊM để giao diện đè chữ SỬA LỊCH
  begin
    insert into public.shift_report_checks(report_id, item, checked_by, checked_at) values (ry, 'nhan_su', chu.id, d), (rx, 'nhan_su', chu.id, d);
    j := public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', false))), 'Quản lý sửa lịch');
    if (select count(*) from public.shift_report_checks where report_id in (ry, rx) and item = 'nhan_su') = 2 and j -> 'canh' = '[]'::jsonb then ok := ok || 'dấu Nhân sự tích lại ở cả hai ca'::text; else bad := bad || ('dấu Nhân sự: ' || j::text); end if;
    k := public.app_cv_buoi(d) -> 'nhan';
    if (select count(*) from jsonb_array_elements(k) z where (z ->> 'k', (z ->> 'report_id')::bigint, (z ->> 'employee_id')::bigint) in (('BỎ', ry, A), ('BỎ', rx, C), ('THÊM', rx, A), ('ngoai', ry, C))) = 4
    then ok := ok || 'nhãn thật của tệp 229 có đủ bốn chỗ'::text; else bad := bad || ('nhãn: ' || k::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('7e) ' || sqlerrm); end if; end;
  begin
    update public.shift_report_staff set cash_paid = 100000 where report_id = ry and employee_id = C;
    msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, null, 'x'); exception when others then msg := sqlerrm; end;
    if msg ilike '%tiền mặt%' then ok := ok || 'chặn: đã nhận lương tiền mặt'::text; else bad := bad || ('tiền mặt: ' || coalesce(msg, 'không chặn')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('7) ' || sqlerrm); end if; end;
  -- tháng đã khoá với Quản lý tổng; quản lý cơ sở / nhân viên bị chặn
  begin
    update public.shift_reports set work_date = d0 where id in (ry, rx);
    perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
    msg := null; begin perform public.app_cv_doi_lich(ry, A, rx, C, null, 'x'); exception when others then msg := sqlerrm; end;
    if msg ilike '%khoá%' then ok := ok || 'chặn: tháng đã khoá (Quản lý tổng)'::text; else bad := bad || ('tháng khoá: ' || coalesce(msg, 'không chặn')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('7b) ' || sqlerrm); end if; end;
  begin
    perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
    j := public.app_cv_doi_lich(ry, A, rx, C, null, 'Quản lý sửa lịch'); ok := ok || 'Quản lý tổng làm được'::text;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('qlt: ' || sqlerrm); end if; end;
  n := 0;
  for t in select a.auth_user_id::text from public.accounts a where a.system_role in ('ql', 'nv', 'ke_toan') and a.auth_user_id is not null loop
    perform set_config('request.jwt.claim.sub', t, true);
    begin perform public.app_cv_doi_lich(ry, A, rx, C, null, 'x'); n := n + 1; exception when others then null; end;
  end loop;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if n = 0 and not has_function_privilege('anon', 'public.app_cv_doi_lich(bigint, bigint, bigint, bigint, jsonb, text)', 'execute') and not has_table_privilege('authenticated', 'public.cv_doi_lich', 'select')
  then ok := ok || 'quản lý, nhân viên, khách bị chặn'::text; else bad := bad || format('quyền: %s', n); end if;

  -- 8) Gợi ý dây chuyền ba người + danh sách đã đổi lịch của ngày
  j := (select jsonb_agg(z) from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z ->> 'report_a')::bigint = ry);
  if jsonb_array_length(j) = 1 and j #>> '{0,a,id}' = A::text and j #>> '{0,c,id}' = C::text and j #>> '{0,report_c}' = rx::text and jsonb_array_length(j #> '{0,b}') = 1 and j #>> '{0,b,0,id}' = B::text
     and j #>> '{0,date}' = d and j #>> '{0,shift}' = 'Sáng' and j #>> '{0,branch_a}' = 'T231Y' and j #>> '{0,branch_c}' = 'T231X' and not (j #>> '{0,da_duyet}')::boolean and j #>> '{0,a,code}' = 'T231_1'
  then ok := ok || 'gợi ý: đúng một dòng A, C, B'::text; else bad := bad || ('gợi ý: ' || coalesce(j::text, 'rỗng')); end if;
  begin   -- cặp đổi thẳng hai người không phải dây chuyền
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rx, e[7], 'ho_tro', 1, '06:45', '12:30');
    if not exists (select 1 from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z #>> '{c,id}')::bigint = C) then ok := ok || 'gợi ý: bỏ qua cặp đổi thẳng'::text; else bad := bad || 'gợi ý: còn cặp đổi thẳng'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8a) ' || sqlerrm); end if; end;
  begin   -- A có làm ở quán thứ ba cùng buổi thì không phải người nghỉ; hai dây chuyền chung một B thì chỉ dây đầu được gợi ý
    insert into public.branches(code, name, sort_order) values ('T231Z', 'Thử Z', 943) returning id into x;
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (x, d, 'Sáng', 'hoan_thanh', chu.id) returning id into oy;
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values (oy, A, 'ho_tro', 1, '06:45', '12:30', null), (oy, e[10], 'lich', 0, null, null, 'nghỉ'), (oy, e[6], 'ho_tro', 1, '06:45', '12:30', null);
    update public.shift_report_staff set worked = 0, time_in = null, time_out = null where report_id = rx and employee_id = e[6];
    j := public.app_cv_goi_y_doi_lich(m);
    if not exists (select 1 from jsonb_array_elements(j) z where (z #>> '{a,id}')::bigint = A) then ok := ok || 'gợi ý: người có làm quán khác không là người nghỉ'::text; else bad := bad || 'gợi ý: A vẫn bị coi là nghỉ'::text; end if;
    if (select count(*) from jsonb_array_elements(j) z where (z ->> 'report_c')::bigint = rx) = 1 then ok := ok || 'gợi ý: hai dây chung một B chỉ gợi ý một dây'::text; else bad := bad || ('gợi ý chung B: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8b) ' || sqlerrm); end if; end;
  begin
    perform public.app_cv_approve(ry, jsonb_build_array(jsonb_build_object('absent_id', A, 'reason', 'tu_tim', 'helper_id', C, 'x2', false),
      jsonb_build_object('absent_id', e[7], 'reason', 'nho_ql', 'helper_id', e[8], 'x2', true), jsonb_build_object('absent_id', e[9], 'reason', 'ma_chay')), '');
    if (select (z ->> 'da_duyet')::boolean from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z ->> 'report_a')::bigint = ry) then ok := ok || 'gợi ý: đánh dấu buổi đã duyệt'::text; else bad := bad || 'gợi ý: thiếu dấu đã duyệt'::text; end if;
    perform public.app_cv_doi_lich(ry, A, rx, C, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B, 'x2', false))), 'Quản lý sửa lịch');
    if not exists (select 1 from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z #>> '{c,id}')::bigint = C) then ok := ok || 'gợi ý: ghi lại xong thì rời danh sách'::text; else bad := bad || 'gợi ý: còn sau khi đổi'::text; end if;
    j := public.app_cv_doi_lich_ngay(d);
    if jsonb_array_length(j) = 1 and j #>> '{0,a_emp}' = A::text and j #>> '{0,c_emp}' = C::text and j #>> '{0,a_from_report}' = ry::text and j #>> '{0,c_from_report}' = rx::text and j #>> '{0,vai}' = 'CHỦ'
       and j #>> '{0,branch_a}' = 'T231Y' and j #>> '{0,branch_c}' = 'T231X' and j #>> '{0,reason}' = 'Quản lý sửa lịch' and j #>> '{0,at}' is not null
    then ok := ok || 'danh sách đã đổi lịch của ngày'::text; else bad := bad || ('đã đổi lịch: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8c) ' || sqlerrm); end if; end;
  -- gợi ý ghép theo dòng đã lưu: C đang ghi thay ai thì A là người đó; người nghỉ đã có người khác thay thì không là A
  begin
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, e[7], 'tu_tim', C, 5.75, false, 0, 0);
    if (select z #>> '{a,id}' from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z ->> 'report_a')::bigint = ry) = e[7]::text then ok := ok || 'gợi ý: A là người C đang ghi thay'::text; else bad := bad || ('gợi ý theo dòng: ' || public.app_cv_goi_y_doi_lich(m)::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8d) ' || sqlerrm); end if; end;
  begin
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, A, 'tu_tim', e[8], 5.75, false, 0, 0);
    if (select z #>> '{a,id}' from jsonb_array_elements(public.app_cv_goi_y_doi_lich(m)) z where (z ->> 'report_a')::bigint = ry) = e[7]::text then ok := ok || 'gợi ý: người nghỉ đã có người khác thay thì bỏ qua'::text; else bad := bad || 'gợi ý: A đã có người thay'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8e) ' || sqlerrm); end if; end;
  n := 0;
  for t in select a.auth_user_id::text from public.accounts a where a.system_role in ('ql', 'nv', 'ke_toan') and a.auth_user_id is not null loop
    perform set_config('request.jwt.claim.sub', t, true);
    begin perform public.app_cv_goi_y_doi_lich(m); n := n + 1; exception when others then null; end; begin perform public.app_cv_doi_lich_ngay(d); n := n + 1; exception when others then null; end;
  end loop;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if n = 0 and not has_function_privilege('anon', 'public.app_cv_goi_y_doi_lich(text)', 'execute') and not has_function_privilege('anon', 'public.app_cv_doi_lich_ngay(text)', 'execute') then ok := ok || 'gợi ý: quản lý, nhân viên, khách bị chặn'::text; else bad := bad || format('quyền gợi ý: %s', n); end if;


  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
