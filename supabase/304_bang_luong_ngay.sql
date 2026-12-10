-- 304: Bảng lương theo ngày (trang thử, anh Tiến chốt 10/12/2026) — CHỈ ĐỌC, chỉ Chủ.
-- Mỗi người × mỗi ca thực tế của tháng: như app_bc_hrm_ca (tệp 297) + giờ công web tính (gio_tinh của app__gio_ngay),
-- cờ FULL TIME, và số tiền đã trả cho ca của người trả lương ngoài (diện app__tm_dien không thuộc HRM; tiền = phiếu chi đã ghép
-- còn hiệu lực của app__tm_ct + ô tiền mặt cũ của ca — y như app__tm_nguoi của Trả lương tiền mặt, tệp 233). cash_hong = có phiếu ghép đã hỏng.
-- Không sửa hàm cũ nào, không đổi giờ công / x2 / trừ / phạt. Chạy lại nhiều lần không sao.
create or replace function public.app_bc_luong_ngay(p_month text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts; f text; t text;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ xem bảng lương theo ngày.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return coalesce((
    with g as materialized (select * from public.app__gio_ngay(f, t)),
         c as materialized (select * from public.app__tm_ct(f, t)),
         -- tiền đã trả của ca trả ngoài: y như app__tm_nguoi (tệp 233) — phiếu chi đã ghép còn hiệu lực + ô tiền mặt cũ của ca
         m as materialized (select d.report_id, d.employee_id,
                  max(d.cash) + coalesce((select sum(c.amount) filter (where c.con) from c where c.report_id = d.report_id and c.employee_id = d.employee_id), 0) cash,
                  coalesce((select count(*) filter (where not c.con) from c where c.report_id = d.report_id and c.employee_id = d.employee_id), 0) hong
             from public.app__tm_dien(f, t) d where not d.hrm group by 1, 2)
    select jsonb_agg(jsonb_build_object('e', g.employee_id, 'code', e.code, 'name', e.name, 'd', g.work_date, 'cs', coalesce(b.display_code, b.code), 'ca', g.shift,
             'in', g.time_in, 'out', g.time_out, 'r', g.report_id, 'gio', coalesce(g.gio_tinh, 0), 'ft', coalesce(g.ft, false), 'ft_phu', coalesce(g.ft_phu, false),
             'tm', m.employee_id is not null, 'cash', m.cash, 'cash_hong', coalesce(m.hong, 0) > 0)
           order by g.work_date, g.report_id, g.employee_id)
      from g join public.employees e on e.id = g.employee_id join public.branches b on b.id = g.branch_id
      left join m on m.report_id = g.report_id and m.employee_id = g.employee_id), '[]'::jsonb);
end $$;
revoke all on function public.app_bc_luong_ngay(text) from public, anon;
grant execute on function public.app_bc_luong_ngay(text) to authenticated;

insert into public.app_migrations(file) values ('304_bang_luong_ngay.sql') on conflict (file) do nothing;
