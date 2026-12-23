-- Đoạn kiểm tệp 356 (ket_qua cho người trong ca) — dùng:  ~/Milano_tien_ich/thu_sql.sh supabase/356_ket_qua_tien_ca.sql kiem_tra/chay_thu_356.sql
-- Tự chọn một phiếu đã gửi gần đây có nhân viên có tài khoản; đóng vai (a) người trong ca, (b) nhân viên ngoài ca, (c) Chủ. Tự hoàn tác.
declare
  rid bigint; br bigint; wd text; ua uuid; ub uuid; uc uuid; x jsonb; m jsonb;
begin
  select r.id, r.branch_id, r.work_date, ac.auth_user_id into rid, br, wd, ua
    from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
    join public.accounts ac on ac.employee_id = s.employee_id and ac.locked = 0 and ac.auth_user_id is not null
   where r.status = 'hoan_thanh' and coalesce(ac.system_role, '') not in ('chu', 'ql_tong', 'qlt') and r.work_date >= '2026-12-15'
   order by r.id desc limit 1;
  select ac.auth_user_id into ub from public.accounts ac
   where ac.locked = 0 and ac.auth_user_id is not null and coalesce(ac.system_role, '') in ('nv', '') and ac.employee_id is not null
     and not coalesce(public.app__nv_ca_ngay(ac, br, wd), false)
     and not exists (select 1 from public.shift_report_staff s where s.report_id = rid and s.employee_id = ac.employee_id)
   limit 1;
  select auth_user_id into uc from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null limit 1;
  m := public.app__ca_money(rid);
  o := o || ' | phiếu=' || rid;

  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  x := public.app_ca_get(rid);
  o := o || ' | (a) trong ca: ket_qua=' || coalesce((x -> 'ket_qua')::text, 'KHÔNG CÓ')
         || ' | (a) tm khớp máy chủ=' || ((x -> 'ket_qua' -> 'tm_left') is not distinct from (m -> 'tm_left'))
         || ' · ck khớp=' || ((x -> 'ket_qua' -> 'ck_left') is not distinct from (m -> 'ck_left'))
         || ' | (a) money vẫn null=' || (jsonb_typeof(x -> 'money') is distinct from 'object');

  if ub is null then o := o || ' | (b) không tìm được nhân viên ngoài ca'; else
    perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
    begin x := public.app_ca_get(rid); o := o || ' | (b) ngoài ca: ket_qua=' || coalesce((x -> 'ket_qua')::text, 'KHÔNG CÓ') || ' · an_tien=' || coalesce(x ->> 'an_tien', '-');
    exception when others then o := o || ' | (b) ngoài ca: bị chặn (' || sqlerrm || ')'; end;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  x := public.app_ca_get(rid);
  o := o || ' | (c) Chủ: ket_qua=' || coalesce((x -> 'ket_qua')::text, 'KHÔNG CÓ') || ' · money=' || coalesce(jsonb_typeof(x -> 'money'), 'null');
end;
