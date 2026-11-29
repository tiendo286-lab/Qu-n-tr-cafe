-- Bài thử cục bộ cho tệp 214 (chạy sau khi tệp 214 đã chạy 2 lần trên CSDL thử kiem_tra/may_chu_cuc_bo). Tự hoàn tác.
-- Ghi 4 khoản nợ đang mở ở một cơ sở: khách hàng, kho tổng, Chủ, người nhà (family = 1) → app_pc_all / app_pc_mine chỉ trả khoản khách hàng.
do $$
declare b bigint; chu record; j jsonb; names text; r text := '';
begin
  select id into b from public.branches order by id limit 1;
  select a.id, a.auth_user_id into chu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  alter table public.shift_debts disable trigger user;   -- chỉ trong bài thử cục bộ (tự hoàn tác): bỏ qua kiểm "người nợ phải có trong danh sách" để ghi dữ liệu giả
  insert into public.shift_debts(branch_id, table_name, amount, kind, grp, family, created_at) values
    (b, 'T214 khách', 100000, 'bill', 'khach', 0, to_char(now(), 'YYYY-MM-DD HH24:MI:SS')),
    (b, 'T214 kho', 200000, 'muon', 'kho', 0, to_char(now(), 'YYYY-MM-DD HH24:MI:SS')),
    (b, 'T214 chủ', 300000, 'ck', 'chu', 0, to_char(now(), 'YYYY-MM-DD HH24:MI:SS')),
    (b, 'T214 người nhà', 400000, 'muon', 'khac', 0, to_char(now(), 'YYYY-MM-DD HH24:MI:SS')),
    (b, 'T214 gia đình cũ', 500000, 'muon', 'khach', 1, to_char(now(), 'YYYY-MM-DD HH24:MI:SS'));
  j := public.app_pc_all();
  select string_agg(x ->> 'name', ', ' order by x ->> 'name') into names from jsonb_array_elements(j -> 'debts') x where x ->> 'name' like 'T214 %';
  r := r || case when names = 'T214 khách' then 'ĐẠT' else 'LỖI' end || ' app_pc_all chỉ trả nợ khách hàng (thấy: ' || coalesce(names, 'không có') || ') | ';
  j := public.app_pc_mine();
  select string_agg(x ->> 'name', ', ' order by x ->> 'name') into names from jsonb_array_elements(j -> 'debts') x where x ->> 'name' like 'T214 %';
  r := r || case when coalesce(names, 'T214 khách') = 'T214 khách' then 'ĐẠT' else 'LỖI' end || ' app_pc_mine không trả nợ Kho tổng / Chủ / Người nhà (thấy: ' || coalesce(names, 'không có') || ') | ';
  r := r || case when (select count(*) from public.shift_debts where table_name like 'T214 %' and closed_at is null) = 5 then 'ĐẠT' else 'LỖI' end || ' 5 khoản nợ vẫn còn nguyên trong bảng (chỉ đổi danh sách hiển thị)';
  raise exception 'REPORT>> %', r;
end $$;
