-- Bài thử cho tệp "Quản lý tổng duyệt nghỉ x2 ngang Chủ" (anh Tiến chốt 29/11/2026). Chạy trên CSDL thử cục bộ (có seed.sql), tự hoàn tác.
-- Đạt: "LỖI: REPORT>> ĐẠT …". Tài khoản giả: chu, qlt, ql1.
DO $test$
declare chu public.accounts; qlt public.accounts; ql public.accounts; emp bigint; emp2 bigint; br bigint; rid bigint;
  d text := to_char(public.vn_now()::date, 'YYYY-MM-DD'); ok text[] := '{}'; bad text[] := '{}'; msg text; n0 int; n1 int; items jsonb; st text;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into qlt from public.accounts where login_name = 'qlt';
  select * into ql from public.accounts where login_name = 'ql1';
  if chu.id is null or qlt.id is null or ql.id is null then raise exception 'REPORT>> THIẾU tài khoản giả chu / qlt / ql1'; end if;
  insert into public.branches(code, name, sort_order) values ('TX2_' || substr(gen_random_uuid()::text, 1, 6), 'Cơ sở thử x2', 999) returning id into br;
  insert into public.employees(code, name, rank) values ('TX2A_' || substr(gen_random_uuid()::text, 1, 6), 'Nhân viên thử A', '1') returning id into emp;
  insert into public.employees(code, name, rank) values ('TX2B_' || substr(gen_random_uuid()::text, 1, 6), 'Nhân viên thử B', '1') returning id into emp2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (rid, emp, 'lich', 0, 'Nghỉ thử');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rid, emp2, 'ho_tro', 1, '06:45', '12:30');
  items := jsonb_build_array(jsonb_build_object('absent_id', emp, 'reason', 'nho_ql', 'helper_id', emp2, 'hours', 5.75, 'x2', true));

  -- (f) Quản lý tổng phân loại → Chủ nhận thông báo "Chờ duyệt"; chính người bấm không tự nhận
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  select count(*) into n0 from public.notifications where account_id = chu.id and title = 'Chờ duyệt nghỉ / làm thay';
  select count(*) into n1 from public.notifications where account_id = qlt.id and title = 'Chờ duyệt nghỉ / làm thay';
  perform public.app_cv_save(rid, items);
  if public.app__cv_state(rid) <> 'cho_duyet' then raise exception 'REPORT>> dựng ca hỏng: state %', public.app__cv_state(rid); end if;
  if (select count(*) from public.notifications where account_id = chu.id and title = 'Chờ duyệt nghỉ / làm thay') = n0 + 1
     and (select count(*) from public.notifications where account_id = qlt.id and title = 'Chờ duyệt nghỉ / làm thay') = n1
  then ok := ok || '(f) Chủ được báo, người bấm không tự báo mình'::text; else bad := bad || '(f) thông báo sai'::text; end if;

  -- (c) cờ is_owner theo vai
  if (public.app_cv_get(rid) ->> 'is_owner')::boolean then ok := ok || '(c1) qlt is_owner'::text; else bad := bad || '(c1) qlt chưa có is_owner'::text; end if;
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true);
  if not (public.app_cv_get(rid) ->> 'is_owner')::boolean then ok := ok || '(c2) ql1 không is_owner'::text; else bad := bad || '(c2) ql1 có is_owner'::text; end if;

  -- (b) quản lý cơ sở vẫn bị chặn duyệt
  msg := null; begin perform public.app_cv_approve(rid, null, null); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.' and public.app__cv_state(rid) = 'cho_duyet'
  then ok := ok || '(b) ql1 bị chặn'::text; else bad := bad || ('(b) ql1: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (a) Quản lý tổng duyệt được
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_cv_approve(rid, null, 'duyệt thử'); exception when others then msg := sqlerrm; end;
  if msg is null and public.app__cv_state(rid) = 'da_duyet' and (select ok_by from public.shift_cover_reviews where report_id = rid) = qlt.id
  then ok := ok || '(a) qlt duyệt được, ghi đúng người duyệt'::text; else bad := bad || ('(a) qlt: ' || coalesce(msg, 'state ' || public.app__cv_state(rid)))::text; end if;

  -- (d) Quản lý tổng sửa ca đã duyệt rồi duyệt lại — kết quả như Chủ làm (từ tệp 254 lưu KHÔNG đổi gì thì giữ duyệt, nên ở đây phải sửa thật một dòng)
  msg := null; begin st := public.app_cv_save(rid, jsonb_set(items, '{0,note}', '"qlt sửa"')); perform public.app_cv_approve(rid, null, 'duyệt lại'); exception when others then msg := sqlerrm; end;
  if msg is null and st = 'cho_duyet' and public.app__cv_state(rid) = 'da_duyet'
  then ok := ok || '(d) qlt sửa ca đã duyệt rồi duyệt lại'::text; else bad := bad || ('(d) ' || coalesce(msg, 'sau lưu: ' || coalesce(st, '?') || ', cuối: ' || public.app__cv_state(rid)))::text; end if;

  -- (e) tháng đã khoá vẫn chỉ Chủ
  if not public.app__cv_open('2026-01-10') then ok := ok || '(e) qlt không mở được tháng đã khoá'::text; else bad := bad || '(e) qlt mở được tháng đã khoá'::text; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  -- anh Tiến chốt 01/12/2026 (tệp 237, câu 4): tháng quá hạn khoá với cả Chủ, Chủ phải bấm Mở khoá lương
  if (public.app_cv_get(rid) ->> 'is_owner')::boolean and not public.app__cv_open('2026-01-10') then ok := ok || '(c3) chu vẫn đủ quyền'::text; else bad := bad || '(c3) chu mất quyền'::text; end if;

  -- quyền gọi hàm phụ
  if not has_function_privilege('anon', 'public.app__cv_approve_can()', 'execute') and not has_function_privilege('authenticated', 'public.app__cv_approve_can()', 'execute')
  then ok := ok || '(g) hàm phụ không cho web gọi'::text; else bad := bad || '(g) hàm phụ lộ cho web'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
