-- Bài thử cục bộ cho supabase/223_x2_ca_da_doi_soat.sql (CSDL thử có seed.sql; tài khoản giả chu, qlt, ql1). Tự hoàn tác.
-- Ca đã duyệt nghỉ & làm thay + đã HOÀN THÀNH đối soát → Chủ sửa thẳng nhân sự (thêm 1 người hỗ trợ) → ca hiện lại ở danh sách chờ,
-- Quản lý tổng phân loại + duyệt được, ca vẫn Hoàn thành; quản lý cơ sở vẫn bị chặn.
DO $test$
declare chu public.accounts; qlt public.accounts; ql public.accounts; emp bigint; emp2 bigint; emp3 bigint; br bigint; rid bigint; msg text; st text; c0 int;
  d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); ok text[] := '{}'; bad text[] := '{}'; staff jsonb;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into qlt from public.accounts where login_name = 'qlt';
  select * into ql from public.accounts where login_name = 'ql1';
  insert into public.branches(code, name, sort_order) values ('T223_' || substr(gen_random_uuid()::text, 1, 6), 'Cơ sở thử 223', 999) returning id into br;
  insert into public.employees(code, name, rank) values ('T223A_' || substr(gen_random_uuid()::text, 1, 6), 'NV thử A', '1') returning id into emp;
  insert into public.employees(code, name, rank) values ('T223B_' || substr(gen_random_uuid()::text, 1, 6), 'NV thử B', '1') returning id into emp2;
  insert into public.employees(code, name, rank) values ('T223C_' || substr(gen_random_uuid()::text, 1, 6), 'NV thử C', '1') returning id into emp3;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (rid, emp, 'lich', 0, 'Nghỉ thử');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rid, emp2, 'ho_tro', 1, '06:45', '12:30');
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  perform public.app_cv_approve(rid, jsonb_build_array(jsonb_build_object('absent_id', emp, 'reason', 'nho_ql', 'helper_id', emp2, 'hours', 5.75, 'x2', true)), 'thử 223');
  update public.shift_reports set recon_status = 'hoan_thanh', recon_at = public.vn_now_text() where id = rid;
  if public.app__cv_state(rid) <> 'da_duyet' then raise exception 'REPORT>> dựng ca hỏng: %', public.app__cv_state(rid); end if;
  c0 := (public.app_duyet_cho() -> 'counts' ->> 'nghi')::int;

  -- (1) Chủ sửa thẳng nhân sự của ca đã đối soát: thêm người hỗ trợ C
  staff := public.app__recon_snapshot(rid) -> 'staff';
  staff := staff || jsonb_build_array(jsonb_build_object('employee_id', emp3, 'source', 'ho_tro', 'worked', true, 'time_in', '07:00', 'time_out', '11:00'));
  msg := null; begin perform public.app_ca_recon_direct(rid, jsonb_build_object('staff', staff), 'thêm người thử 223', array['nhan_su']); exception when others then msg := sqlerrm; end;
  st := public.app__cv_state(rid);
  if msg is null and st in ('lech', 'chua_phan_loai') and (select recon_status from public.shift_reports where id = rid) = 'hoan_thanh'
  then ok := ok || ('(1) Chủ sửa thẳng nhân sự ca đã đối soát, ca vẫn Hoàn thành, nghỉ & làm thay chuyển "' || st || '"')::text;
  else bad := bad || ('(1) ' || coalesce(msg, 'trạng thái ' || st))::text; end if;

  -- (2) ca hiện lại ở danh sách chờ + số đếm tăng
  if exists (select 1 from jsonb_array_elements(public.app_cv_todo()) x where (x ->> 'id')::bigint = rid)
     and (public.app_duyet_cho() -> 'counts' ->> 'nghi')::int = c0 + 1
  then ok := ok || '(2) ca hiện lại trong danh sách chờ, số đếm +1'::text; else bad := bad || '(2) ca không hiện lại / số đếm sai'::text; end if;

  -- (3) quản lý cơ sở vẫn bị chặn phân loại ca đã đối soát
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true);
  msg := null; begin perform public.app_cv_save(rid, jsonb_build_array(jsonb_build_object('absent_id', emp, 'reason', 'tu_tim'))); exception when others then msg := sqlerrm; end;
  if msg is not null then ok := ok || ('(3) quản lý cơ sở bị chặn: ' || left(msg, 60))::text; else bad := bad || '(3) quản lý cơ sở phân loại được ca đã đối soát'::text; end if;

  -- (4) Quản lý tổng phân loại + duyệt luôn, ca vẫn Hoàn thành
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin
    st := public.app_cv_approve(rid, jsonb_build_array(jsonb_build_object('absent_id', emp, 'reason', 'nho_ql', 'helper_id', emp2, 'hours', 5.75, 'x2', true),
                                                       jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', emp3, 'hours', 4, 'x2', false)), 'duyệt lại 223');
  exception when others then msg := sqlerrm; end;
  if msg is null and st = 'da_duyet' and (select recon_status from public.shift_reports where id = rid) = 'hoan_thanh'
     and not exists (select 1 from jsonb_array_elements(public.app_cv_todo()) x where (x ->> 'id')::bigint = rid)
  then ok := ok || '(4) Quản lý tổng phân loại + duyệt ca đã đối soát, ca vẫn Hoàn thành, rời danh sách chờ'::text;
  else bad := bad || ('(4) ' || coalesce(msg, 'trạng thái ' || coalesce(st, '?')))::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
