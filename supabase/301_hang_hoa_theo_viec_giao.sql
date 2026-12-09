-- Tệp 301 — Hàng hoá theo người được giao việc hàng (anh Tiến 09/12/2026: một quản lý lo mảng hàng hoá ở một cơ sở,
-- quản lý khác lo tiền ở cơ sở đó).
-- Trước: cửa chặn hàng hoá của tệp 265 (app__hh_cs_need) xét người được giao "Đối soát ca" / Sổ thu chi của cơ sở
-- → người được giao "Đối soát hàng" ở cơ sở đó vẫn bị báo "Phiếu này của cơ sở khác".
-- Nay: quản lý cơ sở (vai 'ql') làm được hàng hoá ở cơ sở mình được giao "Đối soát ca" (như cũ) HOẶC được giao
-- "Nhận hàng quá ngày giao" (việc 11) / "Đối soát hàng" (việc 12) trong Bảng phân công.
-- Phần tiền KHÔNG đổi: app__cs_ok, app__stc_can, app__fin_can, Sổ thu chi, Thanh toán kho (app_hh_tt) giữ nguyên.
-- Chạy lại nhiều lần không sao.

create or replace function public.app__hh_cs_ok(p_branch bigint) returns boolean
language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts;
begin
  if p_branch is null then return true; end if;
  if coalesce(public.app__cs_ok(p_branch), false) then return true; end if;   -- Chủ, Quản lý tổng, kế toán, quản lý được giao Đối soát ca (như tệp 265)
  a := public.app_account();
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') <> 'ql' then return false; end if;
  return a.id = any(coalesce(public.app__pc_who(11, 'branch', p_branch), '{}'::bigint[])
                 || coalesce(public.app__pc_who(12, 'branch', p_branch), '{}'::bigint[]));
end $$;
revoke all on function public.app__hh_cs_ok(bigint) from public, anon, authenticated;

create or replace function public.app__hh_cs_need(p_branch bigint) returns void
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if p_branch is not null and not coalesce(public.app__hh_cs_ok(p_branch), false) then
    raise exception 'Phiếu này của cơ sở khác — chỉ quản lý được giao việc hàng hoá hoặc Đối soát ca ở cơ sở đó (Bảng phân công), Quản lý tổng hoặc Chủ làm được.'; end if;
end $$;
revoke all on function public.app__hh_cs_need(bigint) from public, anon, authenticated;

-- web (hh_cs.js): các cơ sở người đang đăng nhập KHÔNG làm được hàng hoá → ẩn nút đối soát / mở lại / giao bù
create or replace function public.app_hh_cs_khac() returns bigint[]
language sql stable security definer set search_path to 'public' as $$
  select coalesce(array_agg(b.id order by b.id), '{}'::bigint[]) from public.branches b
   where (public.app_account()).id is not null and not coalesce(public.app__hh_cs_ok(b.id), false)
$$;
revoke all on function public.app_hh_cs_khac() from public, anon;
grant execute on function public.app_hh_cs_khac() to authenticated;

insert into public.app_migrations(file) values ('301_hang_hoa_theo_viec_giao.sql') on conflict (file) do nothing;
