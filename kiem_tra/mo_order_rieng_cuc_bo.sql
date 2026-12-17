-- Bài thử tệp 315 (mở order riêng). Đoạn PL/pgSQL nối kết quả vào biến text `o`:
--   ~/Milano_tien_ich/thu_sql.sh supabase/315_mo_order_rieng.sql kiem_tra/mo_order_rieng_cuc_bo.sql   (tự hoàn tác)
-- Mỗi ý in "ĐẠT …" hoặc "HỎNG …". Không ghi tên ai; chỉ dùng mã số nội bộ.
declare wk bigint; ws date; chu uuid; nv1 uuid; nv2 uuid; e1 bigint; e2 bigint; cells jsonb; t text; n int; j jsonb;
begin
  o := '';
  select id, start_date::date into wk, ws from public.weeks where start_date::date > public.vn_now()::date + 1 order by start_date desc limit 1;
  if wk is null then   -- bản sao chưa có tuần sắp tới: tạo tạm một tuần (tự hoàn tác)
    ws := date_trunc('week', public.vn_now())::date + 7;
    insert into public.weeks(start_date, end_date, created_at) values (ws::text, (ws + 6)::text, public.vn_now_text()) returning id into wk;
  end if;
  select auth_user_id into chu from public.accounts where system_role = 'chu' and auth_user_id is not null and coalesce(locked, 0) = 0 limit 1;
  -- hai nhân viên thường: có quyền order_ca, không có quyền sửa order sau hạn
  for t in select a.auth_user_id::text from public.accounts a join public.employees e on e.id = a.employee_id
            where e.status = 'Đang làm' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
    if public.app_can('order_ca') and not public.app_can('sua_order_sau_han') then
      if nv1 is null then nv1 := t::uuid; elsif nv2 is null then nv2 := t::uuid; exit; end if;
    end if;
  end loop;
  select employee_id into e1 from public.accounts where auth_user_id = nv1;
  select employee_id into e2 from public.accounts where auth_user_id = nv2;
  if chu is null or nv2 is null then o := 'HỎNG không tìm đủ tài khoản thử'; raise exception 'REPORT>> %', o; end if;
  select jsonb_agg(jsonb_build_object('weekday', d, 'shift', s, 'status', 'ok')) into cells from generate_series(0, 6) d, unnest(public.app__shifts()) s;
  -- cho tuần hết hạn order, chưa xếp lịch, xoá dòng mở riêng cũ
  delete from public.schedule_closures where week_id = wk;
  delete from public.order_mo_rieng where week_id = wk;
  insert into public.week_order_windows(week_id, open_at, close_at, updated_at) values (wk, to_char(public.vn_now() - interval '3 day', 'YYYY-MM-DD"T"HH24:MI'), to_char(public.vn_now() - interval '1 hour', 'YYYY-MM-DD"T"HH24:MI'), public.vn_now_text())
    on conflict (week_id) do update set open_at = excluded.open_at, close_at = excluded.close_at;

  -- (a) không quyền → không mở được
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  begin perform public.app_order_mo_rieng(wk, array[e1], to_char(public.vn_now() + interval '2 hour', 'YYYY-MM-DD"T"HH24:MI')); o := o || 'HỎNG a nhân viên tự mở được';
  exception when others then o := o || 'ĐẠT a không quyền bị chặn'; end;
  -- trước khi mở: nv1 gửi bị chặn
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG a2 chưa mở mà gửi được';
  exception when others then o := o || ' | ĐẠT a2 chưa mở thì bị chặn'; end;

  perform set_config('request.jwt.claims', json_build_object('sub', chu, 'role', 'authenticated')::text, true);
  -- (b) hạn sai
  begin perform public.app_order_mo_rieng(wk, array[e1], to_char(public.vn_now() - interval '1 minute', 'YYYY-MM-DD"T"HH24:MI')); o := o || ' | HỎNG b1 hạn quá khứ vẫn mở';
  exception when others then o := o || ' | ĐẠT b1 hạn quá khứ: ' || sqlerrm; end;
  begin perform public.app_order_mo_rieng(wk, array[e1], to_char(ws + interval '1 hour', 'YYYY-MM-DD"T"HH24:MI')); o := o || ' | HỎNG b2 hạn sau đầu tuần vẫn mở';
  exception when others then o := o || ' | ĐẠT b2 hạn sau đầu tuần: ' || sqlerrm; end;
  begin perform public.app_order_mo_rieng(wk, array[]::bigint[], to_char(public.vn_now() + interval '2 hour', 'YYYY-MM-DD"T"HH24:MI')); o := o || ' | HỎNG b3 không tích ai vẫn mở';
  exception when others then o := o || ' | ĐẠT b3 không tích ai: ' || sqlerrm; end;
  -- mở cho nv1
  select count(*) into n from public.notifications where account_id = (select id from public.accounts where auth_user_id = nv1);
  j := public.app_order_mo_rieng(wk, array[e1], to_char(least(public.vn_now() + interval '2 hour', ws - interval '1 minute'), 'YYYY-MM-DD"T"HH24:MI'));
  o := o || case when (j ->> 'n')::int = 1 then ' | ĐẠT' else ' | HỎNG' end || ' mở cho 1 người: ' || j::text;
  o := o || case when (select count(*) from public.notifications where account_id = (select id from public.accounts where auth_user_id = nv1)) = n + 1 then ' | ĐẠT' else ' | HỎNG' end || ' có thông báo cho người được mở';
  o := o || case when jsonb_array_length(public.app_order_mo_rieng_ds(wk)) = 1 then ' | ĐẠT' else ' | HỎNG' end || ' danh sách đang mở có 1 người';
  o := o || case when public.app_order_window(wk) ? 'rieng' then ' | HỎNG' else ' | ĐẠT' end || ' i2 giờ order của người mở không có "rieng"';
  -- (h) mở lần hai → vẫn 1 dòng
  perform public.app_order_mo_rieng(wk, array[e1], to_char(least(public.vn_now() + interval '3 hour', ws - interval '1 minute'), 'YYYY-MM-DD"T"HH24:MI'));
  o := o || case when (select count(*) from public.order_mo_rieng where week_id = wk) = 1 then ' | ĐẠT' else ' | HỎNG' end || ' h mở lần hai vẫn 1 dòng';

  -- (c)(i) người được mở
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  j := public.app_order_window(wk);
  o := o || case when j ? 'rieng' and j ->> 'state' = 'da_dong' then ' | ĐẠT' else ' | HỎNG' end || ' i người được mở có "rieng", trạng thái chung vẫn đã đóng';
  begin j := public.app_submit_order(wk, cells); o := o || ' | ĐẠT c người được mở gửi được sau hạn: ' || j::text;
  exception when others then o := o || ' | HỎNG c người được mở bị chặn: ' || sqlerrm; end;
  -- (d) người khác
  perform set_config('request.jwt.claims', json_build_object('sub', nv2, 'role', 'authenticated')::text, true);
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG d người khác gửi được';
  exception when others then o := o || ' | ĐẠT d người khác bị chặn: ' || sqlerrm; end;

  -- (e) tuần đang xếp: người được mở đổi 1 ô sang nghỉ → gửi được, lịch đang xếp nhận ô đổi
  insert into public.schedule_closures(week_id, status) values (wk, 'ĐANG XẾP') on conflict (week_id) do update set status = 'ĐANG XẾP';
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  begin
    perform public.app_submit_order(wk, jsonb_set(cells, '{0,status}', '"off"'));
    select base_status into t from public.weekly_schedule_entries where week_id = wk and employee_id = e1 and weekday = (cells -> 0 ->> 'weekday')::int and shift = cells -> 0 ->> 'shift';
    o := o || case when t = 'NGHỈ' then ' | ĐẠT' else ' | HỎNG' end || ' e tuần đang xếp gửi được, lịch nhận ô đổi = ' || coalesce(t, 'không có');
  exception when others then o := o || ' | HỎNG e tuần đang xếp bị chặn: ' || sqlerrm; end;
  perform set_config('request.jwt.claims', json_build_object('sub', nv2, 'role', 'authenticated')::text, true);
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG e2 người khác gửi được khi đang xếp';
  exception when others then o := o || ' | ĐẠT e2 người khác vẫn bị chặn khi đang xếp'; end;

  -- (g) đóng sớm
  perform set_config('request.jwt.claims', json_build_object('sub', chu, 'role', 'authenticated')::text, true);
  o := o || case when public.app_order_dong_rieng(wk, e1) then ' | ĐẠT' else ' | HỎNG' end || ' g đóng sớm trả true';
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG g2 đã đóng mà gửi được';
  exception when others then o := o || ' | ĐẠT g2 đã đóng thì bị chặn'; end;

  -- (f) tuần đã chốt
  perform set_config('request.jwt.claims', json_build_object('sub', chu, 'role', 'authenticated')::text, true);
  perform public.app_order_mo_rieng(wk, array[e1], to_char(least(public.vn_now() + interval '2 hour', ws - interval '1 minute'), 'YYYY-MM-DD"T"HH24:MI'));
  update public.schedule_closures set status = 'ĐÃ CHỐT' where week_id = wk;
  begin perform public.app_order_mo_rieng(wk, array[e2], to_char(least(public.vn_now() + interval '2 hour', ws - interval '1 minute'), 'YYYY-MM-DD"T"HH24:MI')); o := o || ' | HỎNG f tuần đã chốt vẫn mở được';
  exception when others then o := o || ' | ĐẠT f tuần đã chốt không mở được: ' || sqlerrm; end;
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG f2 tuần đã chốt người đang mở vẫn gửi được';
  exception when others then o := o || ' | ĐẠT f2 tuần đã chốt người đang mở bị chặn'; end;
  o := o || case when public.app_order_window(wk) ? 'rieng' then ' | HỎNG' else ' | ĐẠT' end || ' f3 tuần đã chốt không còn "rieng"';
  -- (f4) chốt xong rồi Mở lại tuần để sửa → lần mở riêng cũ KHÔNG sống lại (chốt là hết hẳn)
  update public.schedule_closures set status = 'ĐANG CHỈNH SỬA' where week_id = wk;
  begin perform public.app_submit_order(wk, cells); o := o || ' | HỎNG f4 mở lại tuần sau khi chốt → lần mở riêng cũ sống lại';
  exception when others then o := o || ' | ĐẠT f4 mở lại tuần sau khi chốt → lần mở riêng cũ vẫn hết'; end;
  o := o || case when public.app_order_window(wk) ? 'rieng' then ' | HỎNG' else ' | ĐẠT' end || ' f5 không còn "rieng" sau khi mở lại tuần';
  -- (f6) tuần đang chỉnh sửa: quản lý mở riêng lần mới thì được
  perform set_config('request.jwt.claims', json_build_object('sub', chu, 'role', 'authenticated')::text, true);
  perform public.app_order_mo_rieng(wk, array[e1], to_char(least(public.vn_now() + interval '2 hour', ws - interval '1 minute'), 'YYYY-MM-DD"T"HH24:MI'));
  perform set_config('request.jwt.claims', json_build_object('sub', nv1, 'role', 'authenticated')::text, true);
  begin perform public.app_submit_order(wk, cells); o := o || ' | ĐẠT f6 tuần đang chỉnh sửa, mở lần mới thì gửi được';
  exception when others then o := o || ' | HỎNG f6 mở lần mới vẫn bị chặn: ' || sqlerrm; end;
end;
