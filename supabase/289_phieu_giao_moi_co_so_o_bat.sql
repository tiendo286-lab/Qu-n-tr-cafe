-- Tệp 289 (anh Tiến 08/12/2026: "làm ô bật tắt trên web"): Chủ bật / tắt từng quản lý được tạo phiếu giao không hoá đơn cho mọi cơ sở
-- (luật ở tệp 288, danh sách lưu settings.hh_khd_moi_cs). Ô nằm ở trang Danh sách hàng hoá, chỉ Chủ thấy.
-- Chạy lại nhiều lần không sao.

insert into public.settings(key, value) values ('hh_khd_moi_cs', '') on conflict (key) do nothing;

-- mã tài khoản đang được bật (đã bỏ khoảng trắng, bỏ ô trống)
create or replace function public.app__hh_khd_ids() returns bigint[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct x::bigint), '{}') from unnest(string_to_array(regexp_replace(coalesce((select value from public.settings where key = 'hh_khd_moi_cs'), ''), '\s', '', 'g'), ',')) x
   where x ~ '^\d+$'
$$;

-- danh sách quản lý (đang mở, chưa nghỉ) + đang bật hay không. Không phải Chủ → null (web không hiện khung).
create or replace function public.app_hh_khd_people() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ids bigint[] := public.app__hh_khd_ids();
begin
  if coalesce((public.app_account()).system_role, '') <> 'chu' then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('account_id', a.id, 'name', public.app__acc_name(a.id), 'on', a.id = any(ids),
            'branches', coalesce((select jsonb_agg(b.display_code order by b.sort_order, b.id) from public.fin_branch_managers m join public.branches b on b.id = m.branch_id where m.account_id = a.id), '[]'))
            order by public.app__acc_name(a.id))
           from public.accounts a where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and public.app__acc_dang_lam(a.id)), '[]');
end $$;

create or replace function public.app_hh_khd_people_set(p_account bigint, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare ids bigint[] := public.app__hh_khd_ids();
begin
  if coalesce((public.app_account()).system_role, '') <> 'chu' then raise exception 'Chỉ Chủ bật / tắt được.'; end if;
  if coalesce(p_on, false) and not exists (select 1 from public.accounts where id = p_account and system_role = 'ql' and coalesce(locked, 0) = 0) then
    raise exception 'Chỉ bật cho tài khoản Quản lý đang mở.'; end if;
  ids := array_remove(ids, p_account);
  if coalesce(p_on, false) then ids := ids || p_account; end if;
  update public.settings set value = array_to_string(ids, ',') where key = 'hh_khd_moi_cs';
  perform public.app_log('hang_hoa_phieu_moi_cs', 'account=' || p_account || case when coalesce(p_on, false) then ' bật' else ' tắt' end);
end $$;

revoke execute on function public.app__hh_khd_ids() from public, anon, authenticated;
revoke execute on function public.app_hh_khd_people(), public.app_hh_khd_people_set(bigint, boolean) from public, anon;
grant execute on function public.app_hh_khd_people(), public.app_hh_khd_people_set(bigint, boolean) to authenticated;

insert into public.app_migrations(file) values ('289_phieu_giao_moi_co_so_o_bat.sql') on conflict (file) do nothing;
