-- 297 · Bảng công › "So ca với HRM" (anh Tiến chốt 09/12/2026: so ca trước, phiếu cộng / trừ tiền sau; không so giờ; còn lệch ca thì khoá file phiếu).
-- CHỈ ĐỌC. Không đổi giờ công, x2, trừ, phạt, tiền nào (vùng khoá 2 — đã báo anh trong chat).
--   · app_bc_hrm_ca(tháng): mọi ca THỰC TẾ của tháng (từng người × phiếu ca đã chốt, lấy từ app__gio_ngay — cùng nguồn với Bảng công),
--     kèm mã + tên nhân viên, cơ sở, và cờ `tm` = ca thuộc diện trả tiền mặt (không tính lương trên HRM).
--     Web chỉ gọi khi anh chọn file Báo cáo lương của HRM để so từng ca; việc so làm ngay trên trình duyệt.
--   · Dấu "Đã xem, để nguyên" của từng chỗ lệch dùng lại bảng bc_hrm_xong + app_bc_hrm_xong (tệp 296), khoá dạng lc:<người>:<ngày>:<số>.
-- Chạy lại nhiều lần không sao.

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
         m as materialized (select d.report_id, d.employee_id from public.app__tm_dien(f, t) d where not d.hrm)
    select jsonb_agg(jsonb_build_object('e', g.employee_id, 'code', e.code, 'name', e.name, 'd', g.work_date, 'cs', coalesce(b.display_code, b.code), 'ca', g.shift,
             'in', g.time_in, 'out', g.time_out, 'r', g.report_id,
             'tm', exists (select 1 from m where m.report_id = g.report_id and m.employee_id = g.employee_id))
           order by g.work_date, g.report_id, g.employee_id)
      from g join public.employees e on e.id = g.employee_id join public.branches b on b.id = g.branch_id), '[]'::jsonb);
end $$;
revoke all on function public.app_bc_hrm_ca(text) from public, anon;
grant execute on function public.app_bc_hrm_ca(text) to authenticated;

insert into public.app_migrations(file) values ('297_bang_cong_so_ca_hrm.sql') on conflict (file) do nothing;
