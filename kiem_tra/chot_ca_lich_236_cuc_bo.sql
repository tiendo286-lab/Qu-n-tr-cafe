-- Bài thử cục bộ cho supabase/236_chot_ca_lich.sql (CSDL thử có seed.sql, đã chạy tới 236). Tự hoàn tác.
DO $test$
declare chu public.accounts; qlt public.accounts; ql public.accounts; nv public.accounts; kt public.accounts; bx bigint; bz bigint; r1 bigint; r2 bigint; r3 bigint; r4 bigint; r5 bigint; r6 bigint;
  j jsonb; x jsonb; ok text[] := '{}'; bad text[] := '{}'; msg text; i int; n0 bigint; n1 bigint;
begin
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where system_role = 'ql_tong' limit 1; select * into ql from public.accounts where system_role = 'ql' order by id limit 1;
  select * into nv from public.accounts where login_name = 'nv1'; select * into kt from public.accounts where system_role = 'ke_toan' limit 1;
  insert into public.branches(code, name, sort_order) values ('T236X', 'Thử X', 951) returning id into bx; insert into public.branches(code, name, sort_order) values ('T236Z', 'Thử Z', 952) returning id into bz;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bx, '2026-11-20', 'Tối', 'hoan_thanh', 'chua', nv.id) returning id into r1;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bx, '2026-11-20', 'Sáng', 'hoan_thanh', 'hoan_thanh', nv.id) returning id into r2;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bx, '2026-11-21', 'Sáng', 'dang_chot', 'chua', nv.id) returning id into r3;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bz, '2026-11-20', 'Chiều', 'hoan_thanh', 'mo_lai', nv.id) returning id into r4;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bx, '2026-11-19', 'Sáng', 'hoan_thanh', 'chua', nv.id) returning id into r5;
  insert into public.shift_reports(branch_id, work_date, shift, status, recon_status, created_by) values (bx, '2026-11-22', 'Sáng', 'hoan_thanh', 'chua', nv.id) returning id into r6;
  insert into public.pc_assign(branch_id, job, accounts) values (bx, 1, array[ql.id]) on conflict (branch_id, job) do update set accounts = excluded.accounts;

  -- Chủ: đủ phiếu trong khoảng, đúng thứ tự, có chi tiết ca chưa đối soát xong
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true); perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  j := (select jsonb_agg(e) from jsonb_array_elements(public.app_ca_lich('2026-11-20', '2026-11-21')) e where (e ->> 'b')::bigint in (bx, bz));
  if (select array_agg((e ->> 'id')::bigint order by o) from jsonb_array_elements(j) with ordinality t(e, o)) = array[r2, r1, r4, r3] then ok := ok || '1'::text; else bad := bad || ('1 thứ tự / khoảng ngày: ' || j::text); end if;
  x := j -> 0; if x ->> 'rc' = 'hoan_thanh' and (x ->> 'q')::boolean and x -> 'ds' = 'null'::jsonb and x ->> 's' = 'Sáng' and x ->> 'd' = '2026-11-20' and x ->> 'st' = 'hoan_thanh' then ok := ok || '2'::text; else bad := bad || ('2 ca đối soát xong không kèm chi tiết: ' || x::text); end if;
  x := j -> 1; if (x ->> 'q')::boolean and x -> 'ds' = public.app__ca_ds_row(r1, true) and x -> 'ds' -> 'tien' ->> 'st' is not null then ok := ok || '3'::text; else bad := bad || ('3 ca chưa đối soát có chi tiết: ' || x::text); end if;
  x := j -> 2; if x ->> 'rc' = 'mo_lai' and x -> 'ds' ->> 'id' = r4::text then ok := ok || '4'::text; else bad := bad || ('4 ca mở lại có chi tiết: ' || x::text); end if;
  x := j -> 3; if x ->> 'st' = 'dang_chot' and x -> 'ds' = 'null'::jsonb then ok := ok || '5'::text; else bad := bad || ('5 ca đang chốt không chi tiết: ' || x::text); end if;
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 0) k) = array['b', 'd', 'ds', 'id', 'q', 'rc', 's', 'st'] then ok := ok || '6'::text; else bad := bad || '6 đúng tám trường, không số tiền, không tên'::text; end if;
  j := public.app_ca_lich('2026-11-20', '2026-11-21', bz); if jsonb_array_length(j) = 1 and (j -> 0 ->> 'id')::bigint = r4 then ok := ok || '7'::text; else bad := bad || ('7 lọc quán: ' || j::text); end if;
  if public.app_ca_lich('2027-05-01', '2027-05-31') = '[]'::jsonb and public.app_ca_lich('2026-11-20', '2026-11-21', -5) = '[]'::jsonb then ok := ok || '8'::text; else bad := bad || '8 không có phiếu → mảng rỗng'::text; end if;

  -- khoảng ngày sai
  for i in 1 .. 8 loop msg := null;
    begin
      if i = 1 then perform public.app_ca_lich('2026-11-21', '2026-11-20'); elsif i = 2 then perform public.app_ca_lich('2026-11-01', '2027-02-02'); elsif i = 3 then perform public.app_ca_lich('', '2026-11-20');
      elsif i = 4 then perform public.app_ca_lich(null, '2026-11-20'); elsif i = 5 then perform public.app_ca_lich('2026-11-01', null); elsif i = 6 then perform public.app_ca_lich('2026-11-31', '2026-12-02');
      elsif i = 7 then perform public.app_ca_lich('20-11-2026', '2026-11-21'); else perform public.app_ca_lich('2026-11-01', '2026-12-02x'); end if;
    exception when others then msg := sqlerrm; end;
    if msg like 'Khoảng ngày không hợp lệ%' then ok := ok || ('9.' || i); else bad := bad || ('9.' || i || ' khoảng sai phải báo lỗi: ' || coalesce(msg, 'không báo')); end if;
  end loop;
  if jsonb_typeof(public.app_ca_lich('2026-11-01', '2027-02-01')) = 'array' then ok := ok || '10'::text; else bad := bad || '10 đúng 93 ngày thì được'::text; end if;

  -- Quản lý tổng như Chủ
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true); perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  if (select bool_and((e ->> 'q')::boolean = coalesce(public.app__stc_can((e ->> 'b')::bigint), false)) from jsonb_array_elements(public.app_ca_lich('2026-11-19', '2026-11-22')) e) then ok := ok || '11'::text; else bad := bad || '11 Quản lý tổng: q đúng quyền từng quán'::text; end if;

  -- Quản lý cơ sở: chỉ quán được giao có q và chi tiết
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true); perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_ca_lich('2026-11-20', '2026-11-20');
  if (select (e ->> 'q')::boolean and e -> 'ds' <> 'null'::jsonb from jsonb_array_elements(j) e where (e ->> 'id')::bigint = r1) and (select not (e ->> 'q')::boolean and e -> 'ds' = 'null'::jsonb from jsonb_array_elements(j) e where (e ->> 'id')::bigint = r4) then ok := ok || '12'::text; else bad := bad || ('12 quản lý cơ sở: ' || j::text); end if;

  -- Nhân viên: thấy trạng thái phiếu, không có chi tiết đối soát
  perform set_config('request.jwt.claim.sub', nv.auth_user_id::text, true); perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_ca_lich('2026-11-19', '2026-11-22');
  if jsonb_array_length(j) >= 6 and (select bool_and(not (e ->> 'q')::boolean and e -> 'ds' = 'null'::jsonb) from jsonb_array_elements(j) e) then ok := ok || '13'::text; else bad := bad || ('13 nhân viên: ' || j::text); end if;

  -- không có quyền Chốt ca (tài khoản Kế toán) thì bị chặn
  perform set_config('request.jwt.claim.sub', kt.auth_user_id::text, true); perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true); msg := null;
  begin perform public.app_ca_lich('2026-11-20', '2026-11-20'); exception when others then msg := sqlerrm; end;
  if msg is not null then ok := ok || '14'::text; else bad := bad || '14 Kế toán (không có quyền Chốt ca) phải bị chặn'::text; end if;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true); perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}', true); msg := null;
  begin perform public.app_ca_lich('2026-11-20', '2026-11-20'); exception when others then msg := sqlerrm; end;
  if msg is not null then ok := ok || '15'::text; else bad := bad || '15 chưa đăng nhập phải bị chặn'::text; end if;

  if not has_function_privilege('anon', 'public.app_ca_lich(text, text, bigint)', 'execute') and has_function_privilege('authenticated', 'public.app_ca_lich(text, text, bigint)', 'execute') then ok := ok || '16'::text; else bad := bad || '16 quyền gọi hàm'::text; end if;
  if (select provolatile from pg_proc where oid = 'public.app_ca_lich(text, text, bigint)'::regprocedure) = 's' and (select count(*) from public.app_migrations where file = '236_chot_ca_lich.sql') = 1 then ok := ok || '17'::text; else bad := bad || '17 hàm chỉ đọc + ghi sổ tệp'::text; end if;

  raise exception 'REPORT>> % % ý đạt, % hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(bad), array_to_string(bad, ' || ');
end $test$;
