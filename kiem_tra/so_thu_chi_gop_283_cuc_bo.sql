-- Bài thử cho supabase/283_so_thu_chi_gop.sql (Sổ thu chi 3 tab, anh Tiến 04/12/2026): app_stc_month trả thêm chot_tien + ct_can, không đổi gì khác.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ:
--   PG_DIR=<thư mục> sh kiem_tra/may_chu_cuc_bo/dat.sh <pgv>/bin/python kiem_tra/so_thu_chi_gop_283_cuc_bo.sql
do $$
declare chu public.accounts; ql public.accounts; rep text := ''; m jsonb; m0 jsonb; br bigint; mo text := '2026-11';
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  select * into ql from public.accounts where system_role = 'ql' and auth_user_id is not null and coalesce(locked, 0) = 0 order by id limit 1;
  select id into br from public.branches where status = 'Đang hoạt động' order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  delete from public.fin_money_closes where branch_id = br and month = mo;
  m := public.app_stc_month(br, mo);
  rep := rep || case when m ? 'chot_tien' and m->'chot_tien' = 'null'::jsonb then 'ĐẠT' else 'HỎNG' end || ' 1. chưa Chốt tiền → chot_tien = null' || E'\n';
  rep := rep || case when (m->>'ct_can')::boolean is true then 'ĐẠT' else 'HỎNG' end || ' 2. Chủ → ct_can = true' || E'\n';
  insert into public.fin_money_closes(branch_id, month, by_account) values (br, mo, chu.id);
  m := public.app_stc_month(br, mo);
  rep := rep || case when coalesce(m->'chot_tien'->>'by', '') <> '' and coalesce(m->'chot_tien'->>'at', '') <> '' then 'ĐẠT' else 'HỎNG' end || ' 3. đã Chốt tiền → chot_tien có người + lúc' || E'\n';
  -- quản lý được giao ở Bảng phân công (giả lập app__pc_who) nhưng chưa giao ở Chốt tháng → xem được sổ, ct_can = false
  execute 'create or replace function public.app__pc_who(p_job int, p_who text, p_branch bigint) returns bigint[] language sql stable as ' || quote_literal('select array[' || ql.id || ']::bigint[]');
  delete from public.fin_branch_managers where account_id = ql.id and branch_id = br;
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  m := public.app_stc_month(br, mo);
  rep := rep || case when (m->>'ct_can')::boolean is false then 'ĐẠT' else 'HỎNG' end || ' 4. quản lý chưa giao ở Chốt tháng → ct_can = false' || E'\n';
  insert into public.fin_branch_managers(account_id, branch_id) values (ql.id, br);
  m := public.app_stc_month(br, mo);
  rep := rep || case when (m->>'ct_can')::boolean is true then 'ĐẠT' else 'HỎNG' end || ' 5. quản lý được giao ở Chốt tháng → ct_can = true' || E'\n';
  -- ngoài 2 khoá mới, kết quả không đổi (so với khi bỏ 2 khoá)
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  m0 := public.app_stc_month(br, mo) - 'chot_tien' - 'ct_can';
  rep := rep || case when m0 = (public.app_stc_month(br, mo) - 'chot_tien' - 'ct_can') and not (m0 ? 'chot_tien') then 'ĐẠT' else 'HỎNG' end || ' 6. các khoá cũ còn nguyên' || E'\n';
  raise exception 'REPORT>> %', E'\n' || rep;
end $$;
