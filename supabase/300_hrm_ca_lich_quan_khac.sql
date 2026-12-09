-- 300 · Bảng công › So ca với HRM: ghi rõ ca "xếp lịch quán này nhưng về quán khác làm" (anh Tiến 09/12/2026:
-- "ca tối 23 xếp làm lela nhưng về lhp làm cần ghi rõ hơn"; anh duyệt: "duyệt, làm đi").
-- app_bc_hrm_ca trả thêm MỘT ô cho mỗi ca đi làm: 'lich' = cơ sở mà người đó CÓ LỊCH nhưng không làm ở cùng ngày · cùng ca
-- (đúng cách nhận biết "chuyển quán" đang chạy: app__cv_moved, chiều 'vao'); không có thì null.
-- CHỈ ĐỌC THÊM: không đổi giờ công, x2, trừ, phạt, không ghi bảng nào (sát vùng khoá 2 — đã báo anh trong chat). Chạy lại nhiều lần không sao.

create or replace function public.app_bc_hrm_ca(p_month text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare f text; t text;
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return coalesce((
    with g as materialized (select * from public.app__gio_ngay(f, t)),
         m as materialized (select d.report_id, d.employee_id from public.app__tm_dien(f, t) d where not d.hrm),
         v as materialized (select r.report_id, x.employee_id, min(coalesce(b2.display_code, b2.code)) cs
                              from (select distinct g.report_id from g) r
                              cross join lateral public.app__cv_moved(r.report_id) x
                              join public.shift_reports q on q.id = x.other_id join public.branches b2 on b2.id = q.branch_id
                             where x.dir = 'vao' group by 1, 2)
    select jsonb_agg(jsonb_build_object('e', g.employee_id, 'code', e.code, 'name', e.name, 'd', g.work_date, 'cs', coalesce(b.display_code, b.code), 'ca', g.shift,
             'in', g.time_in, 'out', g.time_out, 'r', g.report_id,
             'tm', exists (select 1 from m where m.report_id = g.report_id and m.employee_id = g.employee_id),
             'lich', (select v.cs from v where v.report_id = g.report_id and v.employee_id = g.employee_id))
           order by g.work_date, g.report_id, g.employee_id)
      from g join public.employees e on e.id = g.employee_id join public.branches b on b.id = g.branch_id), '[]'::jsonb);
end $$;
revoke all on function public.app_bc_hrm_ca(text) from public, anon;
grant execute on function public.app_bc_hrm_ca(text) to authenticated;

insert into public.app_migrations(file) values ('300_hrm_ca_lich_quan_khac.sql') on conflict (file) do nothing;
