-- Bài thử cục bộ cho supabase/258_vua_dot2_luong.sql (CSDL thử có seed.sql, đã chạy tới 258). Dữ liệu giả, tự hoàn tác, cuối luôn REPORT>>.
-- Vai: chu, qlt (Quản lý tổng), ql1 / ql2 (Quản lý), nv1 (Cấp 1), nv6 (Thử việc), kt (Kế toán).
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', a.auth_user_id::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
do $thu$
declare dt text; bx bigint; by_ bigint; e bigint[] := '{}'; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); wd int; w bigint; m text; j jsonb;
  ry bigint; rx bigint; A1 bigint; A2 bigint; B1 bigint; L1 bigint; cv bigint; chu bigint; n0 bigint; tid bigint; inv bigint; s text;
begin
  m := left(d, 7); wd := extract(isodow from d::date)::int - 1;
  select id into chu from public.accounts where login_name = 'chu';
  perform pg_temp.dn('chu');
  insert into public.branches(code, name, sort_order) values ('T258X', 'Thử X', 951) returning id into bx; insert into public.branches(code, name, sort_order) values ('T258Y', 'Thử Y', 952) returning id into by_;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select z.id, q.id, 1, v2.a, v2.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v2(n, a, b) join public.shifts q on q.name = v2.n cross join unnest(array[bx, by_]) z(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 6 loop insert into public.employees(code, name, rank) values ('T258_' || i, 'NV thử ' || i, 'Cấp 1') returning id into x; e := e || x; end loop;
  A1 := e[1]; A2 := e[2]; B1 := e[3]; L1 := e[4];
  delete from public.accounts where employee_id = A1 and login_name is distinct from 'nv1';   -- tài khoản tự tạo cho nhân viên thử
  update public.accounts set employee_id = A1 where login_name = 'nv1';   -- nv1 đóng vai A1 để tự gửi khiếu nại và xem Công của tôi
  select id into w from public.weeks where start_date <= d and end_date >= d;
  if w is null then insert into public.weeks(start_date, end_date) values (to_char(d::date - wd, 'YYYY-MM-DD'), to_char(d::date - wd + 6, 'YYYY-MM-DD')) returning id into w; end if;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role) values
    (w, A1, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, L1, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', by_, 'Pha chế'), (w, A2, wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', bx, 'Pha chế'), (w, e[5], wd, 'Sáng', 'ĐI LÀM', 'ĐÃ XẾP', bx, 'Pha chế');
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (by_, d, 'Sáng', 'hoan_thanh', chu) returning id into ry;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Sáng', 'hoan_thanh', chu) returning id into rx;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values
    (ry, A1, 'lich', 0, null, null, 'Nghỉ'), (ry, L1, 'lich', 1, '06:45', '12:30', null), (rx, B1, 'ho_tro', 1, '06:45', '12:30', null), (rx, e[5], 'lich', 1, '06:45', '12:30', null);
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (ry, A1, 'tu_tim', L1, 5.75, true, 0, 0) returning id into cv;
  insert into public.shift_cover_reviews(report_id, ok_at, ok_by) values (ry, public.vn_now_text(), chu);
  perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_cv_complain(%s, ''KN-A1 mình có đi làm'')', cv)), 'OK', 'nv (A1) gửi khiếu nại dòng nghỉ');
  perform pg_temp.dn('chu');

  -- 1) Đổi cơ sở có lý do nghỉ: khiếu nại theo dòng mới của A1 ở quán X
  begin
    perform public.app_cv_doi_co_so(ry, A1, rx, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', false))), 'Quản lý sửa lịch', false);
    perform pg_temp.ok((select complaint_absent = 'KN-A1 mình có đi làm' and resolved_at is null from public.shift_covers where report_id = rx and absent_id = A1), 'đổi cơ sở: khiếu nại nằm ở dòng mới của A1 (quán X), chưa xử lý');
    perform pg_temp.ok(not exists (select 1 from public.shift_covers where report_id = ry and complaint_absent is not null) and not exists (select 1 from public.cv_kn_giu where employee_id = A1), 'đổi cơ sở: không gắn sang người làm thay, không thành hai bản');
    j := public.app_duyet_cho();
    perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j #> '{items,kn}') z where z ->> 'text' like '%KN-A1%' and z ->> 'by' like 'T258_1%'), 'đổi cơ sở: Chờ duyệt vẫn thấy, đúng người gửi');
    perform pg_temp.dn('nv1'); j := public.app_cong_mine(m); perform pg_temp.dn('chu');
    perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j -> 'kn_khac') z where z ->> 'text' like 'KN-A1%' and z ->> 'state' = 'cho'), 'đổi cơ sở, ca mới chưa duyệt: Công của tôi vẫn thấy khiếu nại');
    perform public.app_cv_approve(rx, null, '');
    perform pg_temp.dn('nv1'); j := public.app_cong_mine(m); perform pg_temp.dn('chu');
    perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j -> 'covers') z where z ->> 'complaint_absent' like 'KN-A1%' and (z ->> 'me_absent')::boolean), 'đổi cơ sở, duyệt xong: Công của tôi thấy khiếu nại ở dòng nghỉ');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '1) ' || sqlerrm); end if; end;

  -- 2) Đổi cơ sở không lý do nghỉ: không còn dòng nào của A1 → giữ lại, xử lý ở Bảng công
  begin
    n0 := (public.app__duyet_counts(true) ->> 'kn')::bigint;
    perform public.app_cv_doi_co_so(ry, A1, rx, null, 'Quản lý sửa lịch', false);
    perform pg_temp.ok((select count(*) from public.cv_kn_giu where employee_id = A1 and vai = 'nghi' and noi_dung like 'KN-A1%' and thao_tac = 'Đổi cơ sở' and resolved_at is null) = 1, 'không còn dòng: giữ lại một bản');
    perform pg_temp.ok((public.app__duyet_counts(true) ->> 'kn')::bigint = n0, 'không còn dòng: số Chờ duyệt không mất (dòng cũ → bản giữ)');
    perform pg_temp.dn('nv1'); j := public.app_cong_mine(m); perform pg_temp.dn('chu');
    perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j -> 'kn_khac') z where z ->> 'text' like 'KN-A1%' and z ->> 'why' = 'Đổi cơ sở'), 'không còn dòng: Công của tôi vẫn thấy');
    perform pg_temp.dn('qlt'); j := public.app_kn258_list(m);
    perform pg_temp.ok(exists (select 1 from jsonb_array_elements(j) z where z ->> 'text' like 'KN-A1%'), 'qlt: Bảng công thấy khiếu nại giữ lại');
    perform pg_temp.dn('ql1'); perform pg_temp.ok(jsonb_array_length(public.app_kn258_list(m)) = 0, 'ql: không thấy danh sách');
    x := (select id from public.cv_kn_giu where employee_id = A1);
    perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_kn258_xong(%s, ''x'')', x)), 'Chỉ Quản lý tổng / Chủ%', 'ql: không xử lý được');
    perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_kn258_xong(%s, ''x'')', x)), 'Chỉ Quản lý tổng / Chủ%', 'nv: không xử lý được');
    perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_kn258_xong(%s, ''Đã xem, giữ nguyên'')', x)), 'OK', 'qlt: bấm Đã xem');
    perform pg_temp.dn('chu');
    perform pg_temp.ok((select resolved_at is not null and resolve_note = 'Đã xem, giữ nguyên' from public.cv_kn_giu where id = x) and (public.app__duyet_counts(true) ->> 'kn')::bigint = n0 - 1, 'đã xem: hết chờ, nhật ký ghi người xem');
    perform pg_temp.ok(exists (select 1 from public.notifications where title like 'Đã xem khiếu nại%'), 'đã xem: báo cho người gửi');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '2) ' || sqlerrm); end if; end;

  -- 3) Đổi thành chuyển quán: A1 thật ra đi làm ở quán X; dòng ở quán Y thành "làm thêm" của L1
  begin
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rx, A1, 'ho_tro', 1, '06:45', '12:30');
    update public.shift_covers set complaint_helper = 'KN-L1', complaint_helper_at = public.vn_now_text() where id = cv;
    perform public.app_cv_bo_dong_chuyen(cv);
    perform pg_temp.ok((select absent_id is null and complaint_absent is null and complaint_helper = 'KN-L1' from public.shift_covers where id = cv), 'chuyển quán: dòng cũ còn khiếu nại của L1 (vẫn là người làm), bỏ chữ của A1');
    perform pg_temp.ok((select count(*) from public.cv_kn_giu where employee_id = A1 and thao_tac = 'Đổi thành chuyển quán') = 1 and not exists (select 1 from public.cv_kn_giu where employee_id = L1), 'chuyển quán: khiếu nại của A1 giữ lại, không gắn sang L1');
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_bo_dong_chuyen(%s)', cv)), 'Không tìm thấy dòng%', 'chuyển quán: bấm lần hai bị chặn như cũ');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '3) ' || sqlerrm); end if; end;

  -- 4) Đổi lịch A ⇄ C: khiếu nại theo dòng nghỉ mới của A ở quán X
  begin
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (ry, A2, 'ho_tro', 1, '06:45', '12:30');
    insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values (rx, A2, 'lich', 0, null, null, 'Nghỉ');
    perform public.app_cv_doi_lich(ry, A1, rx, A2, jsonb_build_object('reason', 'tu_tim', 'helpers', jsonb_build_array(jsonb_build_object('helper_id', B1, 'x2', false))), 'x');
    perform pg_temp.ok((select complaint_absent like 'KN-A1%' from public.shift_covers where report_id = rx and absent_id = A1), 'đổi lịch: khiếu nại ở dòng mới của A1');
    perform pg_temp.ok(not exists (select 1 from public.shift_covers where complaint_absent like 'KN-A1%' and absent_id is distinct from A1), 'đổi lịch: không dính sang người khác');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '4) ' || sqlerrm); end if; end;

  -- 5) Phạt 200.000đ ở khung xử lý khiếu nại
  begin
    update public.shift_covers set reason = 'bo_ca', helper_id = null, x2 = false, fine = 200000 where id = cv;
    delete from public.shift_report_staff where report_id = ry and employee_id = L1;   -- ca chỉ còn A1 bỏ ca
    perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_cv_resolve(%s, null, null, ''x'', 0)', cv)), 'Chỉ Quản lý tổng / Chủ%', 'ql: không sửa phạt');
    perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_cv_resolve(%s, null, null, ''x'', 0)', cv)), 'Chỉ Quản lý tổng / Chủ%', 'nv: không sửa phạt');
    perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_resolve(%s, null, null, ''x'', 50000)', cv)), 'Tiền phạt chỉ là 0đ hoặc 200.000đ%', 'số phạt lạ bị chặn');
    perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_resolve(%s, null, null, ''Bỏ phạt'', 0)', cv)), 'OK', 'qlt bỏ phạt');
    perform pg_temp.dn('chu');
    perform pg_temp.ok((select fine = 0 and resolved_at is not null from public.shift_covers where id = cv), 'bỏ phạt: dòng còn 0đ, đã xử lý');
    perform pg_temp.ok(exists (select 1 from public.audit_log where action = 'xu_ly_khieu_nai_lam_thay' and detail like '%phat=200000->0%'), 'bỏ phạt: nhật ký ghi trước → sau');
    perform public.app_cv_approve(ry, (select jsonb_agg(jsonb_build_object('absent_id', q.absent_id, 'reason', q.reason, 'helper_id', q.helper_id, 'hours', q.hours, 'x2', q.x2)) from public.shift_covers q where q.report_id = ry), '');
    perform pg_temp.ok((select fine from public.shift_covers where report_id = ry and absent_id = A1) = 0, 'duyệt lại ca: phạt đã bỏ không tự quay về 200.000đ');
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_resolve(%s, null, null, ''Phạt lại'', 200000)', (select id from public.shift_covers where report_id = ry and absent_id = A1))), 'OK', 'Chủ đặt lại phạt');
    perform pg_temp.ok((select fine from public.shift_covers where report_id = ry and absent_id = A1) = 200000, 'đặt lại phạt: 200.000đ');
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_resolve(%s, null, null, ''x'', 200000)', (select id from public.shift_covers where report_id = rx limit 1))), '%', 'dòng không phải Bỏ ca: (chạy được hoặc chặn)');
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_resolve(%s, null, null, ''bản cũ'')', (select id from public.shift_covers where report_id = ry and absent_id = A1))), 'OK', 'bản 4 ô cũ vẫn chạy');
    perform pg_temp.ok((select fine from public.shift_covers where report_id = ry and absent_id = A1) = 200000, 'bản 4 ô cũ không đổi phạt');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '5) ' || sqlerrm); end if; end;
  begin
    update public.shift_covers set reason = 'nho_ql', helper_id = null, x2 = false, fine = 0, deduct_hours = 5.75 where id = cv;
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_resolve(%s, null, null, ''x'', 200000)', cv)), 'Chỉ dòng "Bỏ ca" mới có phạt.', 'dòng Nhờ QL: không thêm phạt');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '5b) ' || sqlerrm); end if; end;

  -- 6) Đào tạo: người dạy không phải Cấp 1 / Quản lý chấm đạt → chờ kiểm tra
  begin
    perform pg_temp.dn('chu');
    insert into public.training_review_config(singleton, account_id) values (true, 2) on conflict (singleton) do update set account_id = excluded.account_id;
    tid := public.app_dt_create(e[6], jsonb_build_object('start_date', to_char(public.vn_now()::date - 1, 'YYYY-MM-DD'), 'instructor_id', 3));
    perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dt_update(%s, %L)', tid, jsonb_build_object('cont_trainer_id', e[6]))), 'Người đào tạo tiếp phải là người khác%', 'người học không làm người đào tạo tiếp của mình (tệp 255, còn chặn)');
    perform pg_temp.dn('chu'); perform public.app_dt_update(tid, jsonb_build_object('cont_trainer_id', 6, 'cont_trainer_kind', 'cap_1'));   -- nv6 = Thử việc
    perform pg_temp.la(pg_temp.loi('nv6', format('select public.app_dt_mark(%s, 1, %L)', tid, '{"introduced":true,"practiced":true,"level":"tot"}')), 'OK', 'Thử việc chấm mức');
    perform pg_temp.ok((select cho_kiem_tra and checked_by is null from public.training_marks where training_id = tid and item_no = 1), 'Thử việc chấm đạt: Chờ kiểm tra, chưa tính đạt');
    perform pg_temp.dn('chu'); perform public.app_dt_update(tid, jsonb_build_object('cont_trainer_id', 7, 'cont_trainer_kind', 'cap_1'));   -- kt = Kế toán
    perform pg_temp.la(pg_temp.loi('kt', format('select public.app_dt_mark(%s, 2, %L)', tid, '{"introduced":true,"practiced":true,"level":"kha"}')), 'OK', 'Kế toán chấm mức');
    perform pg_temp.ok((select cho_kiem_tra from public.training_marks where training_id = tid and item_no = 2), 'Kế toán chấm đạt: Chờ kiểm tra');
    perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dt_mark(%s, 3, %L)', tid, '{"introduced":true,"practiced":true,"level":"tot"}')), 'OK', 'HD chính (Quản lý) chấm');
    perform pg_temp.ok((select not cho_kiem_tra and checked_by is not null from public.training_marks where training_id = tid and item_no = 3), 'HD chính chấm: tính đạt luôn');
    perform pg_temp.dn('ql1'); perform public.app_dt_followup_save(tid, 4, A1, null, false, 1);   -- nv1 đang là A1 (Cấp 1)
    perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_dt_mark(%s, 4, %L)', tid, '{"introduced":true,"practiced":true,"level":"tot"}')), 'OK', 'Cấp 1 chấm');
    perform pg_temp.ok((select cho_kiem_tra from public.training_marks where training_id = tid and item_no = 4), 'Cấp 1 chấm: vẫn Chờ kiểm tra như cũ');
    perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dt_mark(%s, 1, %L)', tid, '{"level":"tot"}')), 'OK', 'HD chính xác nhận mục Thử việc chấm');
    perform pg_temp.ok((select not cho_kiem_tra and checked_by is not null from public.training_marks where training_id = tid and item_no = 1), 'HD chính xác nhận: hết chờ');
    perform pg_temp.la(pg_temp.loi('kt', format('select public.app_dt_mark(%s, 1, %L)', tid, '{"level":"kha"}')), 'Hạng mục 1 đã được xác nhận đạt%', 'Kế toán (người đào tạo tiếp) không sửa mục đã xác nhận');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '6) ' || sqlerrm); end if; end;

  -- 7) Kho ảnh: tải thêm ảnh của ca cơ sở khác
  begin
    perform pg_temp.dn('chu');
    insert into public.delivery_invoices(branch_id, work_date, state, received_date, received_report_id) values (by_, d, 'da_nhan', d, ry) returning id into inv;
    insert into public.shift_report_parts(report_id, part) values (ry, 'nhan_hang') on conflict do nothing;
    s := 'r' || ry || '/ipos/a.jpg';
    perform pg_temp.dn('ql1'); perform pg_temp.ok(not public.app__storage_ca_upload(s), 'ql cơ sở khác: không tải ảnh Fabi ca đã gửi');
    perform pg_temp.ok(not public.app__storage_hd_upload('nhan' || inv || '/r' || ry || '/a.jpg'), 'ql cơ sở khác: không tải ảnh nhận hàng trong phiếu ca');
    perform pg_temp.ok(not public.app__storage_hd_upload('gh' || inv || '/a.jpg'), 'ql cơ sở khác: không tải ảnh nhận hàng ở Hàng hoá');
    perform pg_temp.ok(not public.app__storage_gb_upload('gb' || by_ || '/a.jpg'), 'ql cơ sở khác: không tải ảnh giao bù');
    perform pg_temp.dn('chu'); insert into public.employee_branches(employee_id, branch_id) values (3, by_);
    perform pg_temp.dn('ql1'); perform pg_temp.ok(public.app__storage_ca_upload(s) and public.app__storage_hd_upload('nhan' || inv || '/r' || ry || '/a.jpg') and public.app__storage_hd_upload('gh' || inv || '/a.jpg') and public.app__storage_gb_upload('gb' || by_ || '/a.jpg'), 'ql của cơ sở đó: tải được cả bốn loại');
    perform pg_temp.dn('qlt'); perform pg_temp.ok(public.app__storage_ca_upload(s) and public.app__storage_hd_upload('gh' || inv || '/a.jpg') and public.app__storage_gb_upload('gb' || by_ || '/a.jpg'), 'qlt: tải được');
    perform pg_temp.dn('chu'); perform pg_temp.ok(public.app__storage_ca_upload(s) and public.app__storage_hd_upload('nhan' || inv || '/r' || ry || '/a.jpg'), 'chủ: tải được');
    perform pg_temp.dn('nv6'); perform pg_temp.ok(not public.app__storage_ca_upload(s), 'nv: không tải ảnh Fabi ca đã gửi');
    raise exception using message = 'RB', detail = (select coalesce(json_agg(json_build_object('ok', k.ok, 'm', k.m) order by k.i), '[]')::text from kq k);
  exception when others then get stacked diagnostics dt = pg_exception_detail;
    if sqlerrm = 'RB' then delete from kq; insert into kq(ok, m) select (z ->> 'ok')::boolean, z ->> 'm' from json_array_elements(dt::json) z; else perform pg_temp.ok(false, '7) ' || sqlerrm); end if; end;

  -- 8) Quyền gọi
  perform pg_temp.ok(not has_function_privilege('anon', 'public.app_kn258_list(text)', 'execute') and not has_function_privilege('anon', 'public.app_cv_resolve(bigint, boolean, numeric, text, bigint)', 'execute')
    and not has_function_privilege('authenticated', 'public.app__kn258_dat(jsonb, text)', 'execute') and not has_function_privilege('authenticated', 'public.app__kn258_mine(bigint, text, text)', 'execute')
    and not has_table_privilege('authenticated', 'public.cv_kn_giu', 'select') and has_function_privilege('authenticated', 'public.app_kn258_xong(bigint, text)', 'execute'), 'khách không gọi được; hàm nội bộ, bảng mới không mở cho web');
  perform pg_temp.ok(exists (select 1 from public.app_migrations where file = '258_vua_dot2_luong.sql'), 'sổ tệp đã ghi 258');

  raise exception 'REPORT>> %/% %', (select count(*) filter (where ok) from kq), (select count(*) from kq),
    case when exists (select 1 from kq where not ok) then 'HỎNG: ' || (select string_agg(k.i || '. ' || k.m, ' | ' order by k.i) from kq k where not k.ok) else 'ĐẠT' end;
end $thu$;
