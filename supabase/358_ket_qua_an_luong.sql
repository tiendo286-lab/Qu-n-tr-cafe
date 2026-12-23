-- 358 (23/12/2026): kết quả tiền ca (tệp 356, ô ket_qua) KHÔNG đưa cho nhân viên bị giấu lương người khác (tệp 256, an_bot).
-- Lý do (rà soát 23/12): người trong ca không giữ phần tiền / nhân sự vẫn thấy số đếm được + các khoản thu chi; có thêm
-- số khớp / lệch của máy chủ thì tự cộng trừ ra tổng lương tiền mặt người khác. Chỉ thu hẹp: người gửi phiếu, người giữ
-- phần tiền / nhân sự, quản lý / Chủ / kế toán không đổi. Thân hàm chép nguyên từ bản đang chạy 23/12, chỉ đổi dòng return.
CREATE OR REPLACE FUNCTION public.app__ca_get_rieng(o jsonb, a accounts, r shift_reports)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if r.status <> 'hoan_thanh' or coalesce(a.system_role, '') <> 'nv' or public.app_can('doi_soat') or public.app_can('ke_toan') or public.app_can('xem_tat_ca') or public.app_can('bao_cao')
     or a.id = coalesce(r.completed_by, -1) or exists (select 1 from public.shift_report_parts p where p.report_id = r.id and p.part in ('nhan_su', 'tien') and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1))) then return o; end if;
  return (o - 'ket_qua') || jsonb_build_object('an_bot', true,   -- tệp 358: bỏ kết quả tiền (tệp 356) — có khớp / lệch + số đếm thì tự trừ ra lương tiền mặt người khác
    'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),   -- tệp 266 (a7.19): chỉ khoản trừ của mình
    'staff', coalesce((select jsonb_agg(case when (s ->> 'employee_id')::bigint = a.employee_id then s else s || '{"pay_cash":0,"cash_paid":null,"time_in":null,"time_out":null}' end) from jsonb_array_elements(o -> 'staff') s), '[]'),
    'moves', coalesce((select jsonb_agg(m) from jsonb_array_elements(o -> 'moves') m where coalesce(m ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
    'move_notes', coalesce((select jsonb_agg(m) from jsonb_array_elements(case when jsonb_typeof(o -> 'move_notes') = 'array' then o -> 'move_notes' else '[]' end) m where coalesce(m ->> 'note', '') || coalesce(m -> 'before' ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'));
end $function$;

insert into public.app_migrations(file) values ('358_ket_qua_an_luong.sql') on conflict (file) do nothing;
