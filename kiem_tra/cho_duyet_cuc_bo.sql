-- Bài thử cho tệp tab "Chờ Chủ duyệt" (hai hàm đọc app_duyet_cho / app_duyet_cho_count). CSDL thử cục bộ (có seed.sql), tự hoàn tác.
-- Đạt: "LỖI: REPORT>> ĐẠT …". Tài khoản giả: chu, qlt, ql1, nv1.
DO $test$
declare chu public.accounts; qlt public.accounts; ql public.accounts; nv public.accounts; br bigint; rid bigint; rid2 bigint; emp bigint; emp2 bigint;
  d text := to_char(public.vn_now()::date - 10, 'YYYY-MM-DD'); ok text[] := '{}'; bad text[] := '{}'; msg text;
  c0 jsonb; c1 jsonb; j jsonb; k text; idp bigint; idf bigint; idq bigint; idw bigint; idt bigint; idm bigint; idc bigint; tot int;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into qlt from public.accounts where login_name = 'qlt';
  select * into ql from public.accounts where login_name = 'ql1';
  select * into nv from public.accounts where login_name = 'nv1';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  c0 := public.app_duyet_cho() -> 'counts';

  insert into public.branches(code, name, sort_order) values ('TCD_' || substr(gen_random_uuid()::text, 1, 6), 'Cơ sở thử chờ duyệt', 999) returning id into br;
  insert into public.employees(code, name, rank) values ('TCDA_' || substr(gen_random_uuid()::text, 1, 6), 'Nhân viên thử A', '1') returning id into emp;
  insert into public.employees(code, name, rank) values ('TCDB_' || substr(gen_random_uuid()::text, 1, 6), 'Nhân viên thử B', '1') returning id into emp2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Chiều', 'hoan_thanh', chu.id) returning id into rid2;
  -- nghỉ x2 chờ duyệt + có khiếu nại
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (rid, emp, 'lich', 0, 'Nghỉ thử');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rid, emp2, 'ho_tro', 1, '06:45', '12:30');
  -- (0) tệp 222: ca CHƯA phân loại cũng được đếm (bảng trong thẻ Yêu cầu duyệt cho phân loại luôn)
  if (public.app_duyet_cho() -> 'counts' ->> 'nghi')::int = (c0 ->> 'nghi')::int + 1 then ok := ok || '(0) ca chưa phân loại đã được đếm'::text;
  else bad := bad || format('(0) ca chưa phân loại chưa được đếm: %s → %s', c0 ->> 'nghi', public.app_duyet_cho() -> 'counts' ->> 'nghi')::text; end if;
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  perform public.app_cv_save(rid, jsonb_build_array(jsonb_build_object('absent_id', emp, 'reason', 'nho_ql', 'helper_id', emp2, 'hours', 5.75, 'x2', true)));
  update public.shift_covers set complaint_helper = 'Em làm 6 giờ' where report_id = rid returning id into idc;
  -- mỗi loại còn lại một dòng chờ
  insert into public.pc_penalties(key, src, job, branch_id, account_id, title, step_name, due_at, detected_at, status)
  values ('thu-cd-' || gen_random_uuid(), 'pc', 1, br, nv.id, 'Việc thử chờ duyệt', 'Bước thử', d || ' 10:00:00', public.vn_now_text(), 'cho') returning id into idp;
  insert into public.stc_fix_requests(report_id, field, old_val, new_val, reason, status, created_by) values (rid, 'mo', '{"val": 800000}', '{"val": 1000000}', 'đếm lại', 'cho', ql.id) returning id into idf;
  insert into public.stc_gap_requests(report_id, item, kind, amount, reason, status, created_by) values (rid, 'tien_mat', 'qc', 45000, 'khách quỵt', 'cho_duyet', ql.id) returning id into idq;
  insert into public.fund_withdrawals(branch_id, method, kind, wdate, amount, note, status, created_by) values (br, 'tien_mat', 'giua_thang', d, 2000000, 'rút thử', 'cho_nhan', ql.id) returning id into idw;
  insert into public.stc_treo(report_id, item, kind, amount, status, created_by) values (rid, 'chuyen_khoan', 'tien', 30000, 'mo', ql.id) returning id into idt;
  insert into public.gap_matches(branch_id, item, short_report, over_report, amount, reason, status, created_by) values (br, 'tien_mat', rid, rid2, 20000, 'ghép thử', 'cho_duyet', ql.id) returning id into idm;

  -- (1) Chủ: mỗi loại tăng đúng 1, danh sách có đúng dòng vừa chèn
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_duyet_cho(); c1 := j -> 'counts';
  foreach k in array array['nghi', 'phat', 'fabi', 'qc', 'rut', 'treo', 'ghep', 'kn'] loop
    if (c1 ->> k)::int = (c0 ->> k)::int + 1 then ok := ok || ('(1) ' || k || ' +1')::text; else bad := bad || format('(1) %s: %s → %s', k, c0 ->> k, c1 ->> k)::text; end if;
  end loop;
  if exists (select 1 from jsonb_array_elements(j -> 'items' -> 'phat') x where (x ->> 'id')::bigint = idp and x ->> 'text' like 'Việc thử chờ duyệt — Bước thử%')   -- tệp 266 (a6b.8): phạt giả không gắn việc thật nên có thêm chữ ⚠ Việc đã bị xoá
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'fabi') x where (x ->> 'id')::bigint = idf and x ->> 'link' = '#/ca/doi-soat?id=' || rid and x ->> 'shift' = 'Sáng'
                      and x ->> 'text' = public.app__stc_fix_label('mo') || ': 800.000đ → 1.000.000đ · đếm lại')
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'qc') x where (x ->> 'id')::bigint = idq and (x ->> 'amount')::bigint = 45000)
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'rut') x where (x ->> 'id')::bigint = idw and (x ->> 'amount')::bigint = 2000000)
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'treo') x where (x ->> 'id')::bigint = idt)
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'ghep') x where (x ->> 'id')::bigint = idm and (x ->> 'amount')::bigint = 20000)
     and exists (select 1 from jsonb_array_elements(j -> 'items' -> 'kn') x where (x ->> 'id')::bigint = idc and x ->> 'text' = 'Khiếu nại: Em làm 6 giờ')
     and not (j -> 'items') ? 'nghi' and j ->> 'role' = 'chu'
  then ok := ok || '(2) danh sách 7 loại có đúng dòng, không có items.nghi'::text; else bad := bad || ('(2) danh sách sai: ' || left(j::text, 600))::text; end if;

  -- (3) số ở menu = tổng 8 ô
  select sum(value::int) into tot from jsonb_each_text(c1);
  if public.app_duyet_cho_count() = tot then ok := ok || ('(3) chấm số = tổng = ' || tot)::text; else bad := bad || format('(3) chấm số %s ≠ tổng %s', public.app_duyet_cho_count(), tot)::text; end if;

  -- (4) Quản lý tổng: chỉ 3 loại
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_duyet_cho();
  if (select array_agg(key order by key) from jsonb_object_keys(j -> 'counts') key) = array['ghep', 'kn', 'nghi']
     and (select array_agg(key order by key) from jsonb_object_keys(j -> 'items') key) = array['ghep', 'kn']
     and public.app_duyet_cho_count() = (j -> 'counts' ->> 'nghi')::int + (j -> 'counts' ->> 'ghep')::int + (j -> 'counts' ->> 'kn')::int
  then ok := ok || '(4) qlt chỉ thấy nghi / ghep / kn'::text; else bad := bad || ('(4) qlt: ' || left(j::text, 300))::text; end if;

  -- (5) quản lý cơ sở, nhân viên: bị từ chối, chấm số = 0
  foreach k in array array[ql.auth_user_id::text, nv.auth_user_id::text] loop
    perform set_config('request.jwt.claim.sub', k, true);
    msg := null; begin perform public.app_duyet_cho(); exception when others then msg := sqlerrm; end;
    if msg = 'Trang này chỉ dành cho Chủ / Quản lý tổng.' and public.app_duyet_cho_count() = 0 then ok := ok || '(5) vai khác bị từ chối'::text; else bad := bad || ('(5) ' || coalesce(msg, 'KHÔNG bị từ chối'))::text; end if;
  end loop;

  -- (7) số sửa viết thành chữ
  if public.app__duyet_fix_text('{"ck": 977000, "tm": 720000, "total": 1899000}') = 'tổng 1.899.000đ · tiền mặt 720.000đ · chuyển khoản 977.000đ'
     and public.app__duyet_fix_text(null) = 'máy không có số' and public.app__duyet_fix_text('{"val": 0}') = '0đ'
  then ok := ok || '(7) số sửa viết thành chữ dễ đọc'::text; else bad := bad || ('(7) ' || public.app__duyet_fix_text('{"ck": 977000, "tm": 720000, "total": 1899000}'))::text; end if;

  -- (6) quyền gọi
  if has_function_privilege('authenticated', 'public.app_duyet_cho()', 'execute') and not has_function_privilege('anon', 'public.app_duyet_cho()', 'execute')
     and not has_function_privilege('anon', 'public.app_duyet_cho_count()', 'execute') and not has_function_privilege('authenticated', 'public.app__duyet_counts(boolean)', 'execute')
  then ok := ok || '(6) quyền gọi đúng'::text; else bad := bad || '(6) quyền gọi sai'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
