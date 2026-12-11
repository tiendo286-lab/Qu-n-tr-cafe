-- 307: Bảng lương theo ngày thay trang Đối soát lương HRM cũ (anh Tiến chốt 11/12/2026).
-- 1) Quản lý tổng xem được Bảng lương theo ngày (trước chỉ Chủ): app_bc_luong_ngay dùng app__bc_hrm_can() như các hàm HRM khác.
-- 2) Ghép mã thử việc: web ghi ca bằng mã TV…, trên HRM người đó đã có mã số → ghép một lần, nhớ luôn (bảng hrm_ma_ghep).
--    Chỉ đổi cách so với file HRM và mã ghi trong file phiếu; không đổi giờ công, tiền lương, mã nhân viên trên web.
-- Chạy lại nhiều lần không sao.

-- 1) app_bc_luong_ngay: bỏ chặn "chỉ Chủ"
do $$
declare d text; cu text := $q$if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ xem bảng lương theo ngày.'; end if;$q$;
begin
  d := pg_get_functiondef('public.app_bc_luong_ngay(text)'::regprocedure);
  if position(cu in d) > 0 then
    d := replace(d, cu, $q$if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem bảng lương theo ngày.'; end if;$q$);
    execute d;
  elsif position('app__bc_hrm_can()' in d) = 0 then
    raise exception 'app_bc_luong_ngay đã khác bản tệp 304 — xem lại trước khi chạy tệp 307.';
  end if;
end $$;

-- 2) Ghép mã thử việc
create table if not exists public.hrm_ma_ghep (
  employee_id bigint primary key references public.employees(id) on delete cascade,
  hrm_ma text not null check (hrm_ma ~ '^[0-9A-Za-z]{1,20}$'),
  by_account bigint, at text not null default public.vn_now_text()
);
revoke all on public.hrm_ma_ghep from public, anon, authenticated;

create or replace function public.app_bc_ma_ghep()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('e', g.employee_id, 'code', e.code, 'name', e.name, 'ma', g.hrm_ma,
      'boi', (select x.display_name from public.accounts x where x.id = g.by_account), 'luc', g.at) order by e.code)
    from public.hrm_ma_ghep g join public.employees e on e.id = g.employee_id), '[]'::jsonb);
end $$;

create or replace function public.app_bc_ma_ghep_luu(p_emp bigint, p_ma text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; e public.employees; m text := upper(btrim(coalesce(p_ma, '')));
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng ghép mã thử việc.'; end if;
  select * into e from public.employees where id = p_emp;
  if e.id is null then raise exception 'Không tìm thấy nhân viên.'; end if;
  m := regexp_replace(m, '^0+(?=.)', '');
  if m !~ '^[0-9A-Z]{1,20}$' then raise exception 'Mã HRM không hợp lệ.'; end if;
  if upper(regexp_replace(btrim(coalesce(e.code, '')), '^0+(?=.)', '')) = m then raise exception 'Mã HRM trùng mã web của người này — không cần ghép.'; end if;
  insert into public.hrm_ma_ghep(employee_id, hrm_ma, by_account) values (e.id, m, a.id)
    on conflict (employee_id) do update set hrm_ma = excluded.hrm_ma, by_account = excluded.by_account, at = public.vn_now_text();
  insert into public.audit_log(account_id, action, detail) values (a.id, 'ghep_ma_hrm', format('%s → HRM %s', e.code, m));
  return jsonb_build_object('e', e.id, 'ma', m);
end $$;

create or replace function public.app_bc_ma_ghep_bo(p_emp bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; g public.hrm_ma_ghep; c text;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng bỏ ghép mã.'; end if;
  delete from public.hrm_ma_ghep where employee_id = p_emp returning * into g;
  if g.employee_id is null then return jsonb_build_object('ok', false); end if;
  select code into c from public.employees where id = p_emp;
  insert into public.audit_log(account_id, action, detail) values (a.id, 'bo_ghep_ma_hrm', format('%s → HRM %s', c, g.hrm_ma));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.app_bc_ma_ghep(), public.app_bc_ma_ghep_luu(bigint, text), public.app_bc_ma_ghep_bo(bigint) from public, anon;
grant execute on function public.app_bc_ma_ghep(), public.app_bc_ma_ghep_luu(bigint, text), public.app_bc_ma_ghep_bo(bigint) to authenticated;

insert into public.app_migrations(file) values ('307_bang_luong_ngay_thay_trang_cu.sql') on conflict (file) do nothing;
