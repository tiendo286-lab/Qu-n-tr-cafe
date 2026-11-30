-- Bài thử cục bộ cho supabase/232_doi_co_so_giu_trang_thai.sql (CSDL thử có seed.sql, đã chạy tới 232). Tự hoàn tác.
-- A1 (lịch quán Y) và A2 (lịch quán X) cùng nghỉ: lịch A1 về X, B1 làm hộ ở X; lịch A2 về Y, nhờ QL tìm, B2 làm hộ ở Y được x2. Mỗi tình huống tự hoàn tác (raise 'RB').
DO $test$
declare chu public.accounts; qlt public.accounts; bx bigint; by_ bigint; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); d0 text := to_char(public.vn_now()::date - 80, 'YYYY-MM-DD');
  wd int; w bigint; m text; j jsonb; k jsonb; bc0 jsonb; bc1 jsonb; n int; ry bigint; rx bigint; rz bigint; A1 bigint; A2 bigint; B1 bigint; B2 bigint; D1 bigint; L1 bigint; FT bigint;
  ok text[] := '{}'; bad text[] := '{}'; msg text; pos text; t text; s0 text; s1 text;
begin
  m := left(d, 7); wd := extract(isodow from d::date)::int - 1;
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.branches(code, name, sort_order) values ('T232X', 'Thử X', 941) returning id into bx; insert into public.branches(code, name, sort_order) values ('T232Y', 'Thử Y', 942) returning id into by_;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v2.a, v2.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v2(n, a, b) join public.shifts q on q.name = v2.n cross join unnest(array[bx, by_]) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 8 loop insert into public.employees(code, name, rank) values ('T232_' || i, 'NV thử ' || i, '1') returning id into x; e := e || x; end loop;
  A1 := e[1]; A2 := e[2]; B1 := e[3]; B2 := e[4]; D1 := e[5]; L1 := e[6]; FT := e[7];
  select id into w from public.weeks where start_date <= d and end_date >= d;
  if w is null then insert into public.weeks(start_date, end_date) values (to_char(d::date - wd, 'YYYY-MM-DD'), to_char(d::date - wd + 6, 'YYYY-MM-DD')) returning id into w; end if;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role) values
    (w, A1, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, A2, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', bx, 'Chạy bàn'), (w, D1, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, L1, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, FT, wd, 'FULL TIME CA SÁNG', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế');
  insert into public.schedule_published(week_id, employee_id, weekday, shift, branch_id, role, published_at) values (w, A1, wd, 'Sáng', by_, 'Pha chế', d), (w, A2, wd, 'Sáng', bx, 'Chạy bàn', d);
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (by_, d, 'Sáng', 'hoan_thanh', chu.id) returning id into ry;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rx;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Chiều', 'hoan_thanh', chu.id) returning id into rz;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values
    (ry, A1, 'lich', 0, null, null, 'Nghỉ'), (ry, B2, 'ho_tro', 1, '06:45', '12:30', null), (ry, D1, 'lich', 1, '06:45', '12:30', null), (ry, L1, 'lich', 1, '06:45', '12:30', null), (ry, FT, 'lich', 0, null, null, 'Nghỉ'),
    (rx, A2, 'lich', 0, null, null, 'nghỉ'), (rx, B1, 'ho_tro', 1, '06:45', '12:30', null), (rx, e[8], 'lich', 1, '06:45', '12:30', null);
  s0 := md5(coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.weekly_schedule_entries q where q.week_id = w and q.employee_id in (A1, A2)), '') || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.employee_id) from public.schedule_published q where q.week_id = w and q.employee_id in (A1, A2)), '')
     || public.app__ca_staff(ry)::text || public.app__ca_staff(rx)::text || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.shift_covers q where q.report_id in (ry, rx)), ''));

  -- 1) Hai người, lưu hai lần, từ phiếu gốc
  begin
    bc0 := (select jsonb_object_agg(r ->> 'employee_id', r) from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r);
    j := public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', false))), 'Quản lý sửa lịch', false);
    if not exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = A1)
       and exists (select 1 from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = A1 and s ->> 'source' = 'lich' and not (s ->> 'worked')::boolean)
    then ok := ok || 'A1 rời quán Y, sang quán X là trong lịch và nghỉ'::text; else bad := bad || 'A1 chưa chuyển'::text; end if;
    if (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = A1 and weekday = wd and shift = 'Sáng') = bx and (select branch_id from public.schedule_published where week_id = w and employee_id = A1 and weekday = wd and shift = 'Sáng') = bx
       and (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = A2 and weekday = wd and shift = 'Sáng') = bx
    then ok := ok || 'lịch tuần A1 đổi, A2 chưa đụng'::text; else bad := bad || 'lịch tuần'::text; end if;
    j := public.app_cv_doi_co_so(rx, A2, ry, jsonb_build_object('reason', 'nho_ql', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B2, 'x2', true))), 'Quản lý sửa lịch', true);
    select jsonb_agg(to_jsonb(q)) into k from public.shift_covers q where q.report_id = ry and q.absent_id = A2;
    if jsonb_array_length(k) = 1 and k #>> '{0,reason}' = 'nho_ql' and (k #>> '{0,deduct_hours}')::numeric = 5.75 and k #>> '{0,helper_id}' = B2::text and (k #>> '{0,x2}')::boolean and (k #>> '{0,hours}')::numeric = 5.75
    then ok := ok || 'A2 nghỉ ở quán Y: trừ 5,75, B2 x2'::text; else bad := bad || ('A2: ' || coalesce(k::text, 'không có')); end if;
    select jsonb_agg(to_jsonb(q)) into k from public.shift_covers q where q.report_id = rx;
    if jsonb_array_length(k) = 1 and k #>> '{0,absent_id}' = A1::text and k #>> '{0,helper_id}' = B1::text and (k #>> '{0,deduct_hours}')::numeric = 0 then ok := ok || 'A1 nghỉ ở quán X, B1 nhận ca'::text; else bad := bad || ('A1: ' || coalesce(k::text, 'không có')); end if;
    if j ->> 'state_c' = 'chua_phan_loai' then ok := ok || 'Lưu và duyệt khi ca còn người chưa chọn lý do: không duyệt'::text; else bad := bad || ('trạng thái: ' || j::text); end if;
    perform public.app_cv_approve(rx, null, '');
    perform public.app_cv_approve(ry, (select jsonb_agg(jsonb_build_object('absent_id', q.absent_id, 'reason', q.reason, 'helper_id', q.helper_id, 'hours', q.hours, 'x2', q.x2)) from public.shift_covers q where q.report_id = ry)
      || jsonb_build_array(jsonb_build_object('absent_id', FT, 'reason', 'ma_chay')), '');
    bc1 := (select jsonb_object_agg(r ->> 'employee_id', r) from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r);
    if coalesce((bc1 #>> array[A1::text, 'hours'])::numeric, 0) = 0 and coalesce((bc1 #>> array[A2::text, 'hours'])::numeric, 0) = 0 and (bc1 #>> array[A2::text, 'deduct_hours'])::numeric = 5.75 and (bc1 #>> array[B2::text, 'x2_hours'])::numeric = 5.75
       and (bc1 #>> array[B1::text, 'hours'])::numeric = 5.75 and (bc1 #>> array[A1::text, 'absent'])::int = 1 and (bc1 #>> array[A2::text, 'absent'])::int = 1 and bc0 -> D1::text = bc1 -> D1::text
    then ok := ok || 'bảng công: A1 A2 không giờ, A2 trừ, B2 x2, người khác y nguyên'::text; else bad := bad || ('bảng công: ' || coalesce((bc1 -> A1::text)::text, '-') || coalesce((bc1 -> A2::text)::text, '-') || coalesce((bc1 -> B2::text)::text, '-')); end if;
    if (select count(*) from public.cv_doi_lich q where q.a_emp in (A1, A2) and q.c_emp is null and q.before is not null and q.by_account = chu.id and q.reason = 'Quản lý sửa lịch') = 2 then ok := ok || 'nhật ký hai dòng có bản trước'::text; else bad := bad || 'nhật ký'::text; end if;
    if not exists (select 1 from public.app__cv_moved(ry) union all select 1 from public.app__cv_moved(rx)) then ok := ok || 'không còn ai bị coi là chuyển quán'::text; else bad := bad || 'còn chuyển quán'::text; end if;
    msg := null; begin perform public.app_cv_doi_co_so(ry, A1, rx, null, 'lần hai', false); exception when others then msg := sqlerrm; end;
    if msg like 'Người này phải có trong lịch của ca%' and (select count(*) from public.cv_doi_lich q where q.a_emp = A1) = 1 then ok := ok || 'bấm đúp bị từ chối'::text; else bad := bad || ('bấm đúp: ' || coalesce(msg, 'vẫn chạy')); end if;
    j := public.app_cv_doi_lich_ngay(d);
    if jsonb_array_length(j) = 2 and (select bool_and(z ->> 'c_emp' is null and z ->> 'vai' = 'CHỦ') from jsonb_array_elements(j) z) and j #>> '{0,branch_a}' = 'T232Y' and j #>> '{0,branch_c}' = 'T232X' then ok := ok || 'danh sách đổi lịch của ngày'::text; else bad := bad || ('ngày: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('1) ' || sqlerrm); end if; end;

  -- 2) Từ trạng thái sai: hai người đã bị ghi đổi cơ sở và ĐI LÀM ở quán kia (như ca thật)
  begin
    perform public.app__cv_dl_staff(rx, (select jsonb_agg(case when (s ->> 'employee_id')::bigint = A2 then s || '{"absent_reason":"Đổi cơ sở sang T232Y"}' else s end) from jsonb_array_elements(public.app__ca_staff(rx)) s)
      || jsonb_build_array(jsonb_build_object('employee_id', A1, 'source', 'ho_tro', 'worked', true, 'time_in', '06:45', 'time_out', '12:30')), 'x');
    perform public.app__cv_dl_staff(ry, (select jsonb_agg(case when (s ->> 'employee_id')::bigint = A1 then s || '{"absent_reason":"Đổi cơ sở sang T232X"}' else s end) from jsonb_array_elements(public.app__ca_staff(ry)) s)
      || jsonb_build_array(jsonb_build_object('employee_id', A2, 'source', 'ho_tro', 'worked', true, 'time_in', '06:45', 'time_out', '12:30')), 'x');
    if (select (r ->> 'hours')::numeric from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r where (r ->> 'employee_id')::bigint = A1) = 5.75 then ok := ok || 'dựng lại được giờ cộng sai'::text; else bad := bad || 'không dựng lại được'::text; end if;
    perform public.app_cv_doi_co_so(rx, A2, ry, jsonb_build_object('reason', 'nho_ql', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B2, 'x2', true))), 'Quản lý sửa lịch', false);
    perform public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', false))), 'Quản lý sửa lịch', true);
    k := (select jsonb_object_agg(r ->> 'employee_id', r) from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') r);
    if coalesce((k #>> array[A1::text, 'hours'])::numeric, 0) = 0 and coalesce((k #>> array[A2::text, 'hours'])::numeric, 0) = 0 then ok := ok || 'từ trạng thái sai: hết giờ cộng sai'::text; else bad := bad || 'còn giờ cộng sai'::text; end if;
    if (select count(*) from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = A1) = 1 and public.app__cv_state(rx) = 'da_duyet' then ok := ok || 'từ trạng thái sai: một dòng, Lưu và duyệt xong'::text; else bad := bad || ('trạng thái X: ' || public.app__cv_state(rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('2) ' || sqlerrm); end if; end;

  -- 3) Chưa có lý do: vẫn nghỉ, không sinh dòng
  begin
    j := public.app_cv_doi_co_so(ry, A1, rx, null, 'Quản lý sửa lịch', true);
    if not exists (select 1 from public.shift_covers q where q.report_id = rx) and j ->> 'state_c' = 'chua_phan_loai' and (select s ->> 'absent_reason' from jsonb_array_elements(public.app__ca_staff(rx)) s where (s ->> 'employee_id')::bigint = A1) = 'Nghỉ'
    then ok := ok || 'chưa có lý do: vẫn nghỉ, không dòng, giữ chữ cũ'::text; else bad := bad || ('chưa lý do: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('3) ' || sqlerrm); end if; end;

  -- 4) Đang đi làm → nghỉ ở quán kia
  begin
    perform public.app_cv_doi_co_so(ry, D1, rx, jsonb_build_object('reason', 'bo_ca', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', true))), 'Quản lý sửa lịch', false);
    select jsonb_agg(to_jsonb(q)) into k from public.shift_covers q where q.report_id = rx and q.absent_id = D1;
    if k #>> '{0,reason}' = 'bo_ca' and (k #>> '{0,fine}')::bigint > 0 and (k #>> '{0,x2}')::boolean and not exists (select 1 from jsonb_array_elements(public.app__ca_staff(ry)) s where (s ->> 'employee_id')::bigint = D1) then ok := ok || 'người đang làm: nghỉ ở quán kia, phạt, B1 x2'::text; else bad := bad || ('đang làm: ' || coalesce(k::text, '-')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('4) ' || sqlerrm); end if; end;

  -- 5) Giữ đúng giờ trừ đã duyệt (số cũ khác cả ca), giữ x2 của mọi người làm hộ cũ; chuyển về vẫn giữ
  begin
    perform public.app_cv_approve(ry, jsonb_build_array(jsonb_build_object('absent_id', A1, 'reason', 'nho_ql', 'helper_id', B2, 'x2', true), jsonb_build_object('absent_id', A1, 'reason', 'nho_ql', 'helper_id', L1, 'x2', true), jsonb_build_object('absent_id', FT, 'reason', 'ma_chay')), '');
    update public.shift_covers set deduct_hours = 2 where report_id = ry and absent_id = A1 and helper_id = B2;
    update public.shift_reports set recon_status = 'hoan_thanh' where id in (ry, rx);
    j := public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'nho_ql', 'helpers', '[]'::jsonb), 'Quản lý sửa lịch', false);
    if (select count(*) from public.shift_covers q where q.report_id = ry and q.absent_id is null and q.x2 and q.reason = 'thieu_lich' and q.helper_id in (B2, L1) and q.deduct_hours = 0) = 2 and j ->> 'state_a' = 'da_duyet' then ok := ok || 'hai người làm hộ cũ (ngoài lịch + trong lịch) giữ x2, quán cũ vẫn duyệt'::text; else bad := bad || format('làm hộ cũ: %s %s', j, (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = ry)); end if;
    if (select sum(q.deduct_hours) from public.shift_covers q where q.report_id = rx and q.absent_id = A1) = 2 then ok := ok || 'giữ giờ trừ đã duyệt (2)'::text; else bad := bad || 'giờ trừ bị tính lại'::text; end if;
    perform public.app_cv_approve(rx, (select jsonb_agg(jsonb_build_object('absent_id', q.absent_id, 'reason', q.reason, 'helper_id', q.helper_id, 'x2', q.x2)) from public.shift_covers q where q.report_id = rx) || jsonb_build_array(jsonb_build_object('absent_id', A2, 'reason', 'ma_chay'), jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', B1, 'x2', false)), '');
    if (select sum(q.deduct_hours) from public.shift_covers q where q.report_id = rx and q.absent_id = A1) = 2 and (select bool_and(recon_status = 'hoan_thanh') from public.shift_reports where id in (ry, rx)) then ok := ok || 'duyệt sau vẫn giữ giờ trừ, ca vẫn Hoàn thành'::text; else bad := bad || 'duyệt sau mất giờ trừ'::text; end if;
    k := (select z -> 'thay_cu' from jsonb_array_elements(public.app_cv_doi_lich_ngay(d)) z limit 1);
    if k @> to_jsonb(array[B2, L1]) and jsonb_array_length(k) = 2 then ok := ok || 'thay_cu: hai người làm hộ cũ'::text; else bad := bad || ('thay_cu: ' || coalesce(k::text, '-')); end if;
    j := public.app_cv_doi_co_so(rx, A1, ry, jsonb_build_object('reason', 'nho_ql', 'helpers', '[]'::jsonb), 'đổi về', false);
    if (select sum(q.deduct_hours) from public.shift_covers q where q.report_id = ry and q.absent_id = A1) = 2 and (select count(*) from public.shift_covers q where q.report_id = ry and q.x2 and q.helper_id in (B2, L1)) = 2
       and (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = A1 and weekday = wd and shift = 'Sáng') = by_ and not exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id = A1)
    then ok := ok || 'chuyển về: giữ lý do, giờ trừ, x2, lịch tuần'::text; else bad := bad || format('chuyển về: %s', (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = ry)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5) ' || sqlerrm); end if; end;
  -- 5b) Đổi lý do thì tính lại; người trong lịch không x2 thì bỏ dòng; người ngoài giữ
  begin
    perform public.app_cv_approve(ry, jsonb_build_array(jsonb_build_object('absent_id', A1, 'reason', 'tu_tim', 'helper_id', L1, 'x2', false), jsonb_build_object('absent_id', A1, 'reason', 'tu_tim', 'helper_name', 'người ngoài', 'hours', 5, 'x2', true),
      jsonb_build_object('absent_id', FT, 'reason', 'ma_chay'), jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', B2, 'x2', true)), '');
    perform public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'nho_ql', 'helpers', '[]'::jsonb), 'x', false);
    if not exists (select 1 from public.shift_covers q where q.report_id = ry and q.helper_id = L1) and exists (select 1 from public.shift_covers q where q.report_id = ry and q.helper_name = 'người ngoài' and q.x2 and q.absent_id is null and q.hours = 5)
       and (select x2 from public.shift_covers q where q.report_id = ry and q.helper_id = B2) and (select sum(q.deduct_hours) from public.shift_covers q where q.report_id = rx and q.absent_id = A1) = 5.75
    then ok := ok || 'đổi lý do tính lại 5,75; trong lịch không x2 bỏ, người ngoài giữ'::text; else bad := bad || format('5b: %s · %s', (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = ry), (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5b) ' || sqlerrm); end if; end;
  -- 5c) Quán đến đã duyệt B1 làm hộ không gắn ai, được x2: gắn vào A1, giữ dòng người khác, duyệt lại luôn
  begin
    perform public.app_cv_approve(rx, jsonb_build_array(jsonb_build_object('absent_id', A2, 'reason', 'ma_chay'), jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', B1, 'x2', true)), '');
    t := (select to_jsonb(q) - 'id' - 'created_at' from public.shift_covers q where q.report_id = rx and q.absent_id = A2)::text;
    j := public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', true))), 'x', false);
    if j ->> 'state_c' = 'da_duyet' and t = (select to_jsonb(q) - 'id' - 'created_at' from public.shift_covers q where q.report_id = rx and q.absent_id = A2)::text and (select count(*) from public.shift_covers q where q.report_id = rx) = 2
       and exists (select 1 from public.shift_covers q where q.report_id = rx and q.absent_id = A1 and q.helper_id = B1 and q.x2) then ok := ok || 'quán đến đã duyệt: gắn B1, dòng khác y nguyên, duyệt lại'::text; else bad := bad || format('5c: %s %s', j, (select jsonb_agg(to_jsonb(q)) from public.shift_covers q where q.report_id = rx)); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5c) ' || sqlerrm); end if; end;

  -- 5d) Quán đến đã duyệt, còn dòng cũ ghi A1 là người làm hộ không gắn ai → bỏ dòng đó, ghi lại được
  begin
    perform public.app_cv_approve(rx, jsonb_build_array(jsonb_build_object('absent_id', A2, 'reason', 'ma_chay'), jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', B1, 'x2', false)), '');
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rx, A1, 'ho_tro', 1, '06:45', '12:30');
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (rx, null, 'thieu_lich', A1, 5.75, false, 0, 0);
    j := public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', '[]'::jsonb), 'x', false);
    if j ->> 'state_c' = 'da_duyet' and not exists (select 1 from public.shift_covers q where q.helper_id = A1) then ok := ok || 'bỏ dòng làm hộ cũ của chính người chuyển'::text; else bad := bad || ('5d: ' || j::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('5d) ' || sqlerrm); end if; end;

  -- 6) Đường cũ cũng phải giữ x2 của người làm hộ TRONG LỊCH: app_cv_doi_lich (tệp 231), app_cv_bo_dong_chuyen (tệp 228)
  begin
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (ry, A2, 'ho_tro', 1, '06:45', '12:30');
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, A1, 'tu_tim', L1, 5.75, true, 0, 0);
    perform public.app_cv_doi_lich(ry, A1, rx, A2, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', false))), 'x');
    if (select x2 from public.shift_covers q where q.report_id = ry and q.helper_id = L1 and q.absent_id is null) then ok := ok || 'đổi lịch ba người: giữ x2 người trong lịch'::text; else bad := bad || 'đổi lịch ba người: mất x2'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('6) ' || sqlerrm); end if; end;
  begin
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rx, A1, 'ho_tro', 1, '06:45', '12:30');
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, A1, 'tu_tim', L1, 5.75, true, 0, 0) returning id into x;
    perform public.app_cv_bo_dong_chuyen(x);
    if (select x2 from public.shift_covers q where q.report_id = ry and q.helper_id = L1 and q.absent_id is null) then ok := ok || 'đổi cơ sở đi làm: giữ x2 người trong lịch'::text; else bad := bad || 'đổi cơ sở đi làm: mất x2'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('6b) ' || sqlerrm); end if; end;

  -- 7) Hỏng giữa chừng → không đổi gì
  msg := null; begin perform public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', L1, 'x2', false))), 'x', false); exception when others then msg := sqlerrm; end;
  s1 := md5(coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.weekly_schedule_entries q where q.week_id = w and q.employee_id in (A1, A2)), '') || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.employee_id) from public.schedule_published q where q.week_id = w and q.employee_id in (A1, A2)), '')
     || public.app__ca_staff(ry)::text || public.app__ca_staff(rx)::text || coalesce((select string_agg(to_jsonb(q)::text, '|' order by q.id) from public.shift_covers q where q.report_id in (ry, rx)), ''));
  if msg = 'Người làm thay phải đang làm ở cơ sở kia trong ca này.' and s0 = s1 and not exists (select 1 from public.cv_doi_lich where a_emp = A1) then ok := ok || 'hỏng giữa chừng: không đổi gì'::text; else bad := bad || ('hoàn tác: ' || coalesce(msg, 'không báo lỗi')); end if;

  -- 8) Chặn: đúng lời
  for t, msg, pos in select * from (values
      ('người ngoài lịch', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', ry, B2, rx), 'Người này phải có trong lịch của ca%'),
      ('không có tên', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', ry, B1, rx), 'Người này phải có trong lịch của ca%'),
      ('cùng một phiếu', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', ry, A1, ry), 'Chọn một cơ sở khác.'),
      ('khác ca', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', ry, A1, rz), 'Hai phiếu phải cùng ngày, cùng ca%'),
      ('thiếu lý do sửa', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''  '', false)', ry, A1, rx), 'Ghi lý do sửa.'),
      ('lý do nghỉ lạ', format('select public.app_cv_doi_co_so(%s, %s, %s, ''{"reason":"doi_ca","helpers":[]}'', ''x'', false)', ry, A1, rx), 'Chọn lý do nghỉ.'),
      ('hai lần một người làm thay', format('select public.app_cv_doi_co_so(%s, %s, %s, ''{"reason":"tu_tim","helpers":[{"helper_id":%s},{"helper_id":%s}]}'', ''x'', false)', ry, A1, rx, B1, B1), 'Người làm thay này đã được chọn%'),
      ('FULL TIME không có dòng lịch đúng ca', format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', ry, FT, rx), 'Không thấy lịch ca Sáng của%')) v(a, b, c) loop
    begin execute msg; bad := bad || ('không chặn: ' || t);
    exception when others then if sqlerrm like pos then ok := ok || ('chặn: ' || t); else bad := bad || ('chặn sai lời (' || t || '): ' || sqlerrm); end if; end;
  end loop;
  for i in 1 .. 5 loop
    begin
      if i = 1 then insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rx, D1, 'ho_tro', 1, '06:45', '12:30'); x := D1; pos := 'Người này đang ghi làm ở cả hai cơ sở%';
      elsif i = 2 then insert into public.shift_report_staff(report_id, employee_id, source, worked) values (rx, A1, 'lich', 0); x := A1; pos := 'Người này đã có trong lịch của phiếu cơ sở kia%';
      elsif i = 3 then insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, A1, 'tu_tim', D1, 5.75, true, 0, 0); x := D1; pos := 'Người này đang ghi làm thay cho T232_1%';
      elsif i = 4 then update public.shift_report_staff set cash_paid = 100000 where report_id = ry and employee_id = D1; x := D1; pos := '%lương tiền mặt%';
      else execute $f$create or replace function public.app__ca_locked_fields(p_id bigint) returns text[] language sql stable security definer set search_path = public as 'select array[''staff'']'$f$; x := A1; pos := '%đang khoá%'; end if;
      msg := null; begin perform public.app_cv_doi_co_so(ry, x, rx, null, 'x', false); exception when others then msg := sqlerrm; end;
      if msg like pos and (select branch_id from public.weekly_schedule_entries where week_id = w and employee_id = x and weekday = wd and shift = 'Sáng') = by_ then ok := ok || ('chặn: ' || pos); else bad := bad || format('chặn %s: %s', i, coalesce(msg, 'không chặn')); end if;
      raise exception 'RB';
    exception when others then if sqlerrm <> 'RB' then bad := bad || format('8.%s) %s', i, sqlerrm); end if; end;
  end loop;
  begin
    update public.shift_reports set work_date = d0 where id in (ry, rx);
    perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
    msg := null; begin perform public.app_cv_doi_co_so(ry, A1, rx, null, 'x', false); exception when others then msg := sqlerrm; end;
    if msg ilike '%khoá%' then ok := ok || 'chặn: tháng đã khoá (Quản lý tổng)'::text; else bad := bad || ('tháng khoá: ' || coalesce(msg, 'không chặn')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8b) ' || sqlerrm); end if; end;
  begin
    perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
    perform public.app_cv_doi_co_so(ry, A1, rx, null, 'x', false); ok := ok || 'Quản lý tổng làm được'::text;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('qlt: ' || sqlerrm); end if; end;
  n := 0;
  for t in select a.auth_user_id::text from public.accounts a where a.system_role in ('ql', 'nv', 'ke_toan') and a.auth_user_id is not null loop
    perform set_config('request.jwt.claim.sub', t, true);
    begin perform public.app_cv_doi_co_so(ry, A1, rx, null, 'x', false); n := n + 1; exception when others then null; end;
  end loop;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if n = 0 and not has_function_privilege('anon', 'public.app_cv_doi_co_so(bigint, bigint, bigint, jsonb, text, boolean)', 'execute') and not has_function_privilege('authenticated', 'public.app__cv_con_thay(bigint, bigint, boolean)', 'execute')
     and not has_sequence_privilege('authenticated', 'public.cv_doi_lich_id_seq', 'usage') then ok := ok || 'quản lý, nhân viên, khách bị chặn; dãy số đã thu quyền'::text; else bad := bad || format('quyền: %s', n); end if;
  if public.app__cv_label('thieu_lich') = 'Làm hộ do quản lý yêu cầu' then ok := ok || 'chữ mới'::text; else bad := bad || 'chữ'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
