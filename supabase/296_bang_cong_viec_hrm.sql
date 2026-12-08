-- 296 · Bảng công › thẻ "Việc cần làm trên HRM" (anh Tiến chốt 09/12/2026, thiết kế tai_lieu/superpowers/specs/2026-12-08-bang-cong-doi-soat-design.md).
-- CHỈ ĐỌC + một bảng dấu tích. Không đổi giờ công, x2, trừ, phạt, tiền nào (vùng khoá 2 — đã báo anh).
--   · app_bc_hrm(tháng): ngày một người làm từ 2 ca ở từ 2 chi nhánh (HRM không tính phụ cấp thông ca khác chi nhánh),
--     các dòng làm thay mà ca của người làm thay là ca trả tiền mặt (không lập trên HRM), dấu "đã làm trên HRM".
--   · app_bc_hrm_xong(tháng, khoá, có/không): tích / bỏ tích một dòng.
-- Chạy lại nhiều lần không sao.

create table if not exists public.bc_hrm_xong (
  month text not null,
  k text not null,
  by_account bigint,
  at text default public.vn_now_text(),
  primary key (month, k)
);
alter table public.bc_hrm_xong enable row level security;
revoke all on public.bc_hrm_xong from public, anon, authenticated;

create or replace function public.app__bc_hrm_can() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce(public.app_can('bao_cao'), false) or coalesce(public.app__cv_classify_can(), false)   -- như app_bang_cong
$$;
revoke all on function public.app__bc_hrm_can() from public, anon, authenticated;

create or replace function public.app_bc_hrm(p_month text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare f text; t text;
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return jsonb_build_object(
    'thong_ca', coalesce((
      with g as materialized (select * from public.app__gio_ngay(f, t)),
      d as (select g.employee_id, g.work_date from g group by 1, 2 having count(distinct g.branch_id) >= 2 and count(distinct g.report_id) >= 2)
      select jsonb_agg(jsonb_build_object('employee_id', d.employee_id, 'date', d.work_date,
               'ca', (select jsonb_agg(jsonb_build_object('report_id', g.report_id, 'shift', g.shift, 'branch', (select coalesce(b.display_code, b.code) from public.branches b where b.id = g.branch_id),
                               'in', g.time_in, 'out', g.time_out, 'gio', g.gio_tinh) order by g.time_in nulls last, g.report_id)
                        from g where g.employee_id = d.employee_id and g.work_date = d.work_date)) order by d.work_date, d.employee_id)
        from d), '[]'::jsonb),
    'tm_cover', coalesce((select jsonb_agg(distinct c.id) from public.shift_covers c join public.shift_reports r on r.id = c.report_id
                            join public.app__tm_dien(f, t) m on m.report_id = c.report_id and m.employee_id = c.helper_id and not m.hrm
                           where r.work_date between f and t), '[]'::jsonb),
    'xong', coalesce((select jsonb_agg(x.k order by x.k) from public.bc_hrm_xong x where x.month = p_month), '[]'::jsonb),
    'can_tick', true);
end $$;
revoke all on function public.app_bc_hrm(text) from public, anon;
grant execute on function public.app_bc_hrm(text) to authenticated;

create or replace function public.app_bc_hrm_xong(p_month text, p_k text, p_xong boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  if coalesce(p_k, '') !~ '^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$' then raise exception 'Dòng không hợp lệ — tải lại trang.'; end if;
  if coalesce(p_xong, false) then
    insert into public.bc_hrm_xong(month, k, by_account, at) values (p_month, p_k, a.id, public.vn_now_text())
    on conflict (month, k) do update set by_account = excluded.by_account, at = excluded.at;
  else
    delete from public.bc_hrm_xong where month = p_month and k = p_k;
  end if;
end $$;
revoke all on function public.app_bc_hrm_xong(text, text, boolean) from public, anon;
grant execute on function public.app_bc_hrm_xong(text, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('296_bang_cong_viec_hrm.sql') on conflict (file) do nothing;
