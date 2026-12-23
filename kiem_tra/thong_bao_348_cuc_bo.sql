-- Bài thử cho supabase/348_thong_bao_nhac_viec.sql (rà soát 23/12/2026, hạng mục 6 — Thông báo & nhắc việc).
-- Chạy trên BẢN SAO máy chủ ở máy Mac (đã nạp tệp 348): ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/thong_bao_348_cuc_bo.sql
-- Dữ liệu dựng trong bài là giả, cuối bài REPORT>> tự hoàn tác — không để lại gì. Không ghi tên người, chỉ dùng mã tài khoản.
do $$
declare rep text := ''; ok boolean; msg text; n int; n2 int; n3 int; i1 bigint; i2 bigint; i3 bigint; mx bigint; j jsonb; r record;
  chu public.accounts; qlt public.accounts; ql public.accounts; nv public.accounts; nv2 public.accounts; nghi public.accounts;
  b1 bigint; b2 bigint; c1 text; c2 text; t1 bigint; t2 bigint; nw text := public.vn_now_text(); kq0 int; br0 bigint; lech int := 0; so int := 0; ids bigint[];
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  select * into qlt from public.accounts a where system_role = 'ql_tong' and auth_user_id is not null and public.app__acc_dang_lam(a.id) order by id limit 1;
  select * into ql from public.accounts a where system_role = 'ql' and auth_user_id is not null and public.app__acc_dang_lam(a.id) order by id limit 1;
  select * into nv from public.accounts a where system_role = 'nv' and auth_user_id is not null and employee_id is not null and public.app__acc_dang_lam(a.id)
     and not exists (select 1 from public.account_perms p where p.account_id = a.id and p.perm = 'ke_toan') order by id limit 1;
  select * into nv2 from public.accounts a where system_role = 'nv' and auth_user_id is not null and employee_id is not null and public.app__acc_dang_lam(a.id) and a.id <> nv.id
     and not exists (select 1 from public.account_perms p where p.account_id = a.id and p.perm = 'ke_toan') order by id limit 1;
  select a.* into nghi from public.accounts a join public.employees e on e.id = a.employee_id where e.status = 'Ngừng làm' order by a.id limit 1;

  -- ===== (1) đánh dấu đã đọc theo khoảng: chỉ tin CỦA TÔI trong khoảng, trả số còn chưa đọc
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  select count(*) into n from public.notifications where account_id = nv.id and read_at is null;
  insert into public.notifications(account_id, title, created_at) values (nv.id, 'thử 348 a', nw) returning id into i1;
  insert into public.notifications(account_id, title, created_at) values (nv2.id, 'thử 348 b', nw) returning id into i2;
  insert into public.notifications(account_id, title, created_at) values (nv.id, 'thử 348 c', nw) returning id into i3;
  n2 := public.app_notifications_read_range(i3, i3);
  ok := n2 = n + 1 and (select read_at is not null from public.notifications where id = i3) and (select read_at is null from public.notifications where id = i1);
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || format(' (1a) đánh dấu đúng 1 tin trong khoảng: còn %s chưa đọc (trước đó %s + 2 tin mới)', n2, n);
  n2 := public.app_notifications_read_range(i3, i1);   -- khoảng ghi ngược vẫn hiểu
  ok := n2 = n and (select read_at is not null from public.notifications where id = i1) and (select read_at is null from public.notifications where id = i2);
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || format(' (1b) khoảng ghi ngược vẫn đánh dấu, tin của người khác nằm giữa khoảng KHÔNG bị đụng: còn %s', n2);
  n2 := public.app_notifications_read_range(null, null);
  rep := rep || E'\n' || case when n2 = n then 'ĐẠT' else 'HỎNG' end || format(' (1c) không đưa khoảng → không đánh dấu gì, vẫn trả số còn chưa đọc: %s', n2);
  if n > 0 then
    select count(*) into n3 from public.notifications where account_id = nv.id and read_at is null and id < i1;
    rep := rep || E'\n' || case when n3 = n then 'ĐẠT' else 'HỎNG' end || format(' (1d) %s tin cũ chưa đọc vẫn còn nguyên dấu chưa đọc', n3);
  end if;

  -- ===== (2) gửi tin: bỏ người đã ngừng làm, bỏ dấu # đầu đường dẫn
  select coalesce(max(id), 0) into mx from public.notifications;
  perform public.app__notify(nghi.id, 'thử 348 nghỉ', null, '/viec');
  perform public.app__notify(nv.id, 'thử 348 link1', null, '#/ca/doi-soat?id=5');
  perform public.app__notify(nv.id, 'thử 348 link2', null, '##/viec');
  perform public.app__notify(nv.id, 'thử 348 link3', null, '/quan-ly/log');
  perform public.app__notify(nv.id, 'thử 348 link4', null, null);
  ok := nghi.id is not null and not exists (select 1 from public.notifications where id > mx and account_id = nghi.id);
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (2a) người đã ngừng làm không nhận tin';
  select string_agg(coalesce(link, '(trống)'), ' | ' order by id) into msg from public.notifications where id > mx and account_id = nv.id;
  rep := rep || E'\n' || case when msg = '/ca/doi-soat?id=5 | /viec | /quan-ly/log | (trống)' then 'ĐẠT' else 'HỎNG' end || ' (2b) đường dẫn lưu: ' || coalesce(msg, '?');

  -- ===== (3) ai nhận tin việc kế toán
  ok := not exists (select 1 from public.app__kt_accs() x where x = nv2.id);
  insert into public.account_perms(account_id, perm) values (nv2.id, 'ke_toan') on conflict do nothing;
  ok := ok and exists (select 1 from public.app__kt_accs() x where x = nv2.id) and not exists (select 1 from public.app__kt_accs() x where x = chu.id)
        and not exists (select 1 from public.app__kt_accs() x where not public.app__acc_dang_lam(x));
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (3a) người được cấp thêm quyền Kế toán vào danh sách nhận; Chủ và người đã nghỉ thì không';
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  select coalesce(max(id), 0) into mx from public.notifications;
  perform public.app__nh_notify(1, 'thử 348 kt', null, '/hang-hoa', false, true);
  ok := exists (select 1 from public.notifications where id > mx and account_id = nv2.id) and not exists (select 1 from public.notifications where id > mx and account_id in (select id from public.accounts where system_role = 'chu'));
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || format(' (3b) tin việc kế toán tới người có quyền Kế toán, KHÔNG tới Chủ (%s tin)', (select count(*) from public.notifications where id > mx));
  -- không còn ai có quyền kế toán → mới báo Chủ
  delete from public.account_perms where perm = 'ke_toan';
  update public.accounts set system_role = 'nv' where system_role = 'ke_toan';
  select coalesce(max(id), 0) into mx from public.notifications;
  perform public.app__nh_notify(1, 'thử 348 kt2', null, '/hang-hoa', false, true);
  ok := (select count(*) from public.notifications where id > mx) = (select count(*) from public.accounts a where a.system_role = 'chu' and public.app__acc_dang_lam(a.id))
        and not exists (select 1 from public.notifications n4 join public.accounts a on a.id = n4.account_id where n4.id > mx and a.system_role <> 'chu');
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (3c) không còn ai có quyền Kế toán → tin mới về Chủ';
  ok := position('app__kt_accs' in pg_get_functiondef('public.app_kho_tra(jsonb)'::regprocedure)) > 0 and position('app__kt_accs' in pg_get_functiondef('public.app_kho_nhan(bigint)'::regprocedure)) > 0
        and position($x$o.system_role = 'ke_toan'$x$ in pg_get_functiondef('public.app_kho_tra(jsonb)'::regprocedure)) = 0 and position($x$o.system_role = 'ke_toan'$x$ in pg_get_functiondef('public.app_kho_nhan(bigint)'::regprocedure)) = 0;
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (3d) Chủ trả kho / Đã nhận thay: dòng chọn người nhận tin đã đổi sang danh sách quyền Kế toán';

  -- ===== (4) tên việc trong tin có mã quán
  select id, coalesce(display_code, code) into b1, c1 from public.branches where status = 'Đang hoạt động' order by id limit 1;
  select id, coalesce(display_code, code) into b2, c2 from public.branches where status = 'Đang hoạt động' and id <> b1 order by id limit 1;
  ok := public.app__pc_ttl('Việc thử · ngày 01/01', b1) = 'Việc thử · ngày 01/01 · ' || c1 and public.app__pc_ttl('Việc thử · ' || c1, b1) = 'Việc thử · ' || c1
        and public.app__pc_ttl('Việc thử', null) = 'Việc thử';
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (4a) tên việc: chưa có mã quán thì thêm, có rồi / không theo quán thì giữ nguyên';
  -- hai việc cùng tên ở hai quán, cùng một người, sắp hết hạn → máy nhắc 2 tin KHÁC nhau (trước đây y hệt). Bước 5 để máy không tự đóng việc giả.
  insert into public.pc_tasks(job, key, branch_id, title) values (3, 'thu348:1', b1, 'Việc thử 348 · ngày 01/01') returning id into t1;
  insert into public.pc_tasks(job, key, branch_id, title) values (3, 'thu348:2', b2, 'Việc thử 348 · ngày 01/01') returning id into t2;
  insert into public.pc_steps(task_id, step, name, accounts, start_at, due_at)
  select x, 5, 'Bước thử', array[nv.id], nw, to_char(nw::timestamp + interval '30 minute', 'YYYY-MM-DD HH24:MI:SS') from unnest(array[t1, t2]) x;
  -- (5) chuẩn bị: quán chưa giao người kiểm quỹ
  select b.id into br0 from public.branches b where b.status = 'Đang hoạt động'
     and cardinality(public.app__pc_who(10, 'branch', b.id)) = 0 order by b.id limit 1;
  if br0 is null then   -- bản sao đã giao đủ người: tự gỡ người của một quán để thử
    br0 := b2; delete from public.pc_assign where branch_id = br0 and job = 1;
    update public.pc_steps s set done_at = nw from public.pc_tasks t where t.id = s.task_id and t.job = 10 and t.branch_id = br0 and s.done_at is null;
    update public.pc_tasks set done_at = nw, done_note = 'Quán chưa giao người kiểm quỹ' where job = 10 and branch_id = br0 and done_at is null;
  end if;
  select count(*) into kq0 from public.pc_tasks where job = 10 and branch_id = br0;
  select coalesce(max(id), 0) into mx from public.notifications;
  delete from public.settings where key = 'pc_tick_at';
  perform public.app__pc_tick();
  select count(*), count(distinct title), bool_and(title like 'Sắp hết hạn: Việc thử 348 · ngày 01/01 · %') into n, n2, ok from public.notifications where id > mx and account_id = nv.id and title like '%Việc thử 348%';
  rep := rep || E'\n' || case when n = 2 and n2 = 2 and ok then 'ĐẠT' else 'HỎNG' end || format(' (4b) máy nhắc sắp hết hạn 2 việc cùng tên ở 2 quán: %s tin, %s tiêu đề khác nhau, có mã quán', n, n2);
  select count(*) into n from (select account_id, title, body from public.notifications where id > mx and (title like 'Việc mới: %' or title like 'Sắp hết hạn: %' or title like 'Đã quá hạn: %')
                                group by 1, 2, 3 having count(*) > 1) q;
  rep := rep || E'\n' || case when n = 0 then 'ĐẠT' else 'HỎNG' end || format(' (4c) lượt máy nhắc việc vừa chạy: %s nhóm tin y hệt nhau (trong %s tin)', n, (select count(*) from public.notifications where id > mx));

  -- ===== (5) Kiểm quỹ: quán chưa giao người → không tạo, không mở lại; giao người rồi thì có việc
  select count(*) filter (where done_at is null), count(*) into n, n2 from public.pc_tasks where job = 10 and branch_id = br0;
  rep := rep || E'\n' || case when n = 0 and n2 = kq0 then 'ĐẠT' else 'HỎNG' end || format(' (5a) quán chưa giao người kiểm quỹ: sau lượt máy chạy có %s việc Kiểm quỹ đang mở, không tạo thêm (%s → %s việc)', n, kq0, n2);
  select count(*) into n from public.pc_tasks pt where pt.job = 10 and pt.done_at is null and not exists (select 1 from public.pc_steps s where s.task_id = pt.id and s.done_at is null and cardinality(s.accounts) > 0);
  rep := rep || E'\n' || case when n = 0 then 'ĐẠT' else 'HỎNG' end || format(' (5b) toàn hệ thống: %s việc Kiểm quỹ đang mở mà không có người nhận', n);
  select count(*) into n3 from public.pc_tasks pt where pt.job = 10 and pt.done_at is null and pt.branch_id <> br0;
  rep := rep || E'\n' || case when n3 > 0 then 'ĐẠT' else 'HỎNG' end || format(' (5c) quán đã giao người vẫn có việc Kiểm quỹ như cũ: %s việc đang mở', n3);
  insert into public.pc_assign(job, branch_id, accounts) values (1, br0, array[ql.id]) on conflict (job, branch_id) do update set accounts = excluded.accounts;
  delete from public.settings where key = 'pc_tick_at';
  perform public.app__pc_tick();
  select count(*) into n from public.pc_tasks pt where pt.job = 10 and pt.branch_id = br0 and pt.done_at is null
     and exists (select 1 from public.pc_steps s where s.task_id = pt.id and s.done_at is null and ql.id = any(s.accounts));
  rep := rep || E'\n' || case when n > 0 then 'ĐẠT' else 'HỎNG' end || format(' (5d) giao người cho quán đó → lượt máy sau có %s việc Kiểm quỹ, đúng người nhận', n);

  -- ===== (6) số đỏ Việc: khớp với đúng danh sách trang Việc của tôi tải về (app_pc_mine + đào tạo) — soát MỌI tài khoản đăng nhập được
  for r in select a.id, a.auth_user_id from public.accounts a where a.auth_user_id is not null and public.app__acc_dang_lam(a.id) order by a.id loop   -- người đã nghỉ không vào web được
    perform set_config('request.jwt.claims', json_build_object('sub', r.auth_user_id, 'role', 'authenticated')::text, true);
    begin
      j := public.app_viec_dem();
      if coalesce(public.app_can('nhan_viec'), false) then
        n := jsonb_array_length(public.app_pc_mine()->'tasks') + jsonb_array_length(public.app_pc_mine()->'gv') + jsonb_array_length(public.app_dt_work_list(true)->'rows');
      else n := 0; end if;
      so := so + 1;
      if (j->>'viec')::int <> n or (j->>'hom_nay')::int < 0 then lech := lech + 1; rep := rep || E'\n' || format('   lệch tk %s: số đỏ %s, trang %s', r.id, j->>'viec', n); end if;
    exception when others then lech := lech + 1; rep := rep || E'\n' || format('   lỗi tk %s: %s', r.id, sqlerrm); end;
  end loop;
  rep := rep || E'\n' || case when lech = 0 and so > 0 then 'ĐẠT' else 'HỎNG' end || format(' (6) số đỏ Việc = số việc trang Việc của tôi: soát %s tài khoản, lệch %s', so, lech);

  -- ===== (7) quyết nhiều khoản phạt một lần
  delete from public.pc_penalties where key like 'thu348:%';
  insert into public.pc_penalties(key, src, ref_id, job, branch_id, account_id, title, step_name, due_at, status)
  select 'thu348:' || g, 'pc', null, 3, b1, case when g = 5 then nghi.id else nv.id end, 'Việc thử phạt ' || g, 'Bước thử', nw, 'cho' from generate_series(1, 6) g;
  ids := array(select id from public.pc_penalties where key like 'thu348:%' order by key);
  perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[1], 'amount', 50000)), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%Chủ%' then 'ĐẠT' else 'HỎNG' end || ' (7a) Quản lý tổng bấm quyết nhiều khoản → ' || msg;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  select coalesce(max(id), 0) into mx from public.notifications;
  n := public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[1], 'amount', 50000), jsonb_build_object('id', ids[2], 'amount', 30000), jsonb_build_object('id', ids[5], 'amount', 20000)), 'phat', null);
  ok := n = 3 and (select count(*) from public.pc_penalties where id = any(ids) and status = 'phat' and decided_by = chu.id) = 3
        and (select sum(amount) from public.pc_penalties where id = any(ids) and status = 'phat') = 100000
        and (select count(*) from public.pc_penalties where id = any(ids) and status = 'cho') = 3;
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || format(' (7b) phạt 3 khoản một lần, mỗi khoản một số tiền: ghi %s khoản, tổng %s đ, 3 khoản không chọn vẫn chờ', n, (select sum(amount) from public.pc_penalties where id = any(ids) and status = 'phat'));
  select count(*) filter (where account_id = nv.id), count(*) filter (where account_id = nghi.id) into n, n2 from public.notifications where id > mx and title like 'Bị phạt %';
  rep := rep || E'\n' || case when n = 2 and n2 = 0 then 'ĐẠT' else 'HỎNG' end || format(' (7c) báo cho người bị phạt: %s tin tới người đang làm, %s tin tới người đã nghỉ', n, n2);
  -- lô có 1 khoản đã quyết → cả lô không ghi
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[3], 'amount', 50000), jsonb_build_object('id', ids[1], 'amount', 50000)), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  ok := msg like '%đã được quyết%' and (select status from public.pc_penalties where id = ids[3]) = 'cho';
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (7d) lô có khoản đã quyết rồi → chặn, khoản còn lại trong lô KHÔNG bị ghi: ' || left(msg, 60);
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[3]), jsonb_build_object('id', ids[4])), 'bo', '  '); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%lý do%' and (select status from public.pc_penalties where id = ids[3]) = 'cho' then 'ĐẠT' else 'HỎNG' end || ' (7e) bỏ qua không ghi lý do → ' || msg;
  n := public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[3]), jsonb_build_object('id', ids[4])), 'bo', 'thử bỏ qua');
  ok := n = 2 and (select count(*) from public.pc_penalties where id in (ids[3], ids[4]) and status = 'bo' and reason = 'thử bỏ qua' and amount is null) = 2;
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || format(' (7f) bỏ qua 2 khoản một lần với một lý do: ghi %s khoản', n);
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[6], 'amount', 50000), jsonb_build_object('id', ids[6], 'amount', 50000)), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%hai lần%' then 'ĐẠT' else 'HỎNG' end || ' (7g) chọn trùng một khoản → ' || msg;
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[6])), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%số tiền%' then 'ĐẠT' else 'HỎNG' end || ' (7h) phạt mà thiếu số tiền → ' || msg;
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[6], 'amount', 6000000)), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%tối đa%' then 'ĐẠT' else 'HỎNG' end || ' (7i) phạt quá 5.000.000đ → ' || msg;
  begin perform public.app_pc_penalty_set_many(jsonb_build_array(jsonb_build_object('id', ids[6])), 'cho', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%Phạt hoặc Bỏ qua%' then 'ĐẠT' else 'HỎNG' end || ' (7k) không cho dùng để huỷ hàng loạt → ' || msg;
  begin perform public.app_pc_penalty_set_many('[]'::jsonb, 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%Chưa chọn%' then 'ĐẠT' else 'HỎNG' end || ' (7l) không chọn khoản nào → ' || msg;
  begin perform public.app_pc_penalty_set_many((select jsonb_agg(jsonb_build_object('id', g, 'amount', 1000)) from generate_series(1, 501) g), 'phat', null); msg := 'không chặn'; exception when others then msg := sqlerrm; end;
  rep := rep || E'\n' || case when msg like '%500%' then 'ĐẠT' else 'HỎNG' end || ' (7m) quá 500 khoản một lần → ' || msg;
  ok := (select status from public.pc_penalties where id = ids[6]) = 'cho';
  rep := rep || E'\n' || case when ok then 'ĐẠT' else 'HỎNG' end || ' (7n) sau các lượt bị chặn, khoản thứ sáu vẫn Chờ xác nhận';

  raise exception 'REPORT>> %', rep;
end $$;
