-- Bài thử cho supabase/299_bang_cong_khoan_tay.sql: khoản cộng / trừ nhập tay ở Bảng công › Việc cần làm trên HRM.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy SAU khi đã nạp tệp 299 (cùng một giao dịch thử cũng được).
do $$
declare chu public.accounts; nv public.accounts; e bigint; r jsonb; ds jsonb; rep text := ''; msg text; id1 bigint; id2 bigint; n int;
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  select * into nv from public.accounts where system_role = 'nv' and auth_user_id is not null order by id limit 1;
  select id into e from public.employees order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- 1. thêm một khoản cộng, một khoản trừ
  r := public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'LHP', true, 30000, '  Mở cửa sớm  '); id1 := (r->>'id')::bigint;
  rep := rep || case when (r->>'cong')::boolean and (r->>'tien')::bigint = 30000 and r->>'ly_do' = 'Mở cửa sớm' and r->>'cs' = 'LHP' and r->>'d' = '2031-01-05' then ' 1.ĐẠT' else ' 1.LỖI ' || r::text end;
  r := public.app_bc_hrm_khoan_save(null, e, '2031-01-07', 'ĐK', false, 50000, 'Làm vỡ cốc'); id2 := (r->>'id')::bigint;
  ds := public.app_bc_hrm_khoan('2031-01');
  rep := rep || case when jsonb_array_length(ds) = 2 and (ds->0->>'id')::bigint = id1 and not (ds->1->>'cong')::boolean and jsonb_array_length(public.app_bc_hrm_khoan('2031-02')) = 0 then ' 2.ĐẠT' else ' 2.LỖI ' || ds::text end;
  -- 3. sửa
  r := public.app_bc_hrm_khoan_save(id1, e, '2031-01-06', 'HS', true, 40000, 'Mở cửa sớm 2');
  select count(*) into n from public.bc_hrm_khoan where id = id1 and ngay = '2031-01-06' and branch = 'HS' and tien = 40000 and ly_do = 'Mở cửa sớm 2';
  rep := rep || case when n = 1 and (select count(*) from public.bc_hrm_khoan where ngay like '2031-01%') = 2 then ' 3.ĐẠT' else ' 3.LỖI' end;
  -- 4. chặn dữ liệu sai
  n := 0;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'LHP', true, 0, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-02-30', 'LHP', true, 1000, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'KHONG_CO', true, 1000, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'LHP', true, 1000, '   '); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, -5, '2031-01-05', 'LHP', true, 1000, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'LHP', null, 1000, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(987654321, e, '2031-01-05', 'LHP', true, 1000, 'x'); exception when others then n := n + 1; end;
  rep := rep || case when n = 7 then ' 4.ĐẠT' else ' 4.LỖI ' || n end;
  -- 5. xoá: mất khoản, mất luôn dấu "đã làm"
  perform public.app_bc_hrm_xong('2031-01', 'kt:' || id2, true);
  perform public.app_bc_hrm_khoan_del(id2);
  rep := rep || case when not exists (select 1 from public.bc_hrm_khoan where id = id2) and not exists (select 1 from public.bc_hrm_xong where k = 'kt:' || id2) and jsonb_array_length(public.app_bc_hrm_khoan('2031-01')) = 1 then ' 5.ĐẠT' else ' 5.LỖI' end;
  -- 6. nhân viên thường không đọc, không ghi, không xoá được
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  n := 0;
  begin perform public.app_bc_hrm_khoan('2031-01'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_save(null, e, '2031-01-05', 'LHP', true, 1000, 'x'); exception when others then n := n + 1; end;
  begin perform public.app_bc_hrm_khoan_del(id1); exception when others then n := n + 1; end;
  rep := rep || case when n = 3 and exists (select 1 from public.bc_hrm_khoan where id = id1) then ' 6.ĐẠT' else ' 6.LỖI ' || n end;
  -- 7. bảng không mở cho web đọc thẳng
  rep := rep || case when not has_table_privilege('authenticated', 'public.bc_hrm_khoan', 'select') and not has_table_privilege('anon', 'public.bc_hrm_khoan', 'select')
    and not has_function_privilege('anon', 'public.app_bc_hrm_khoan(text)', 'execute') then ' 7.ĐẠT' else ' 7.LỖI' end;
  raise exception 'REPORT>>%', rep;
end $$;
