-- Đoạn kiểm tệp 358 — dùng:  ~/Milano_tien_ich/thu_sql.sh supabase/358_ket_qua_an_luong.sql kiem_tra/chay_thu_358.sql
-- (d) nhân viên có tên trong ca nhưng không gửi phiếu, không giữ phần tiền / nhân sự → bị giấu lương người khác → KHÔNG có ket_qua.
-- (e) người gửi phiếu (nhân viên) → vẫn có ket_qua. Tự hoàn tác.
declare
  rid bigint; ud uuid; rid2 bigint; ue uuid; x jsonb;
begin
  select r.id, ac.auth_user_id into rid, ud
    from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
    join public.accounts ac on ac.employee_id = s.employee_id and ac.locked = 0 and ac.auth_user_id is not null and ac.system_role = 'nv'
   where r.status = 'hoan_thanh' and r.work_date >= '2026-12-15' and ac.id <> coalesce(r.completed_by, -1)
     and not exists (select 1 from public.shift_report_parts p where p.report_id = r.id and p.part in ('nhan_su', 'tien')
                     and ac.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1)))
   order by r.id desc limit 1;
  if ud is null then o := o || ' | (d) không tìm được người trong ca không giữ phần'; else
    perform set_config('request.jwt.claims', json_build_object('sub', ud, 'role', 'authenticated')::text, true);
    x := public.app_ca_get(rid);
    o := o || ' | (d) phiếu=' || rid || ' không giữ phần: an_bot=' || coalesce(x ->> 'an_bot', '-') || ' · ket_qua=' || coalesce((x -> 'ket_qua')::text, 'KHÔNG CÓ');
  end if;
  select r.id, ac.auth_user_id into rid2, ue
    from public.shift_reports r join public.accounts ac on ac.id = r.completed_by and ac.locked = 0 and ac.auth_user_id is not null and ac.system_role = 'nv'
   where r.status = 'hoan_thanh' and r.work_date >= '2026-12-15'
     and exists (select 1 from public.shift_report_staff s where s.report_id = r.id and s.employee_id = ac.employee_id)
   order by r.id desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', ue, 'role', 'authenticated')::text, true);
  x := public.app_ca_get(rid2);
  o := o || ' | (e) phiếu=' || rid2 || ' người gửi: an_bot=' || coalesce(x ->> 'an_bot', '-') || ' · ket_qua=' || coalesce((x -> 'ket_qua')::text, 'KHÔNG CÓ');
end;
