-- Tệp 288 (anh Tiến 08/12/2026): cho một vài quản lý được chọn tạo / sửa / huỷ "Phiếu giao không hoá đơn" cho MỌI cơ sở.
-- Chỉ mở đúng phần phiếu giao không hoá đơn (app_hh_khd_save, app_hh_khd_cancel). Sổ thu chi, Chốt tháng, đối soát hàng,
-- mang trước, chọn lại / ghép tên món của cơ sở khác vẫn theo luật cũ (app__hh_plan_need).
-- Danh sách người được mở: settings.hh_khd_moi_cs = mã tài khoản cách nhau dấu phẩy (vd '12,34'); trống = không ai.
-- Chạy lại nhiều lần không sao.

insert into public.settings(key, value) values ('hh_khd_moi_cs', '') on conflict (key) do nothing;

create or replace function public.app__hh_khd_need(p_branch bigint) returns public.accounts
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account();
begin
  if a.id is null then raise exception 'Chưa đăng nhập.'; end if;
  if coalesce(a.locked, 0) = 0 and coalesce(a.system_role, '') = 'ql'
     and a.id::text = any(string_to_array(regexp_replace(coalesce((select value from public.settings where key = 'hh_khd_moi_cs'), ''), '\s', '', 'g'), ','))
     and coalesce(public.app_can('doi_soat'), false) then
    return a;   -- được Chủ mở: tạo phiếu giao cho mọi cơ sở
  end if;
  return public.app__hh_plan_need(p_branch);
end $$;

create or replace function pg_temp.va288(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 288: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

select pg_temp.va288('app_hh_khd_save', E'a := public.app__hh_plan_need(b.id);', E'a := public.app__hh_khd_need(b.id);   -- tệp 288');
select pg_temp.va288('app_hh_khd_cancel', E'a := public.app__hh_plan_need(i.branch_id);', E'a := public.app__hh_khd_need(i.branch_id);   -- tệp 288');

revoke execute on function public.app__hh_khd_need(bigint) from public, anon, authenticated;

insert into public.app_migrations(file) values ('288_phieu_giao_moi_co_so.sql') on conflict (file) do nothing;
