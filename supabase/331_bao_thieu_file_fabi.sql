-- 331 — BÁO ĐỎ KHI QUÁ 1 NGÀY CHƯA CÓ FILE FABI (anh Tiến 22/12/2026).
-- 19–22/12 Fabi trên máy tải tự động bị đăng xuất, 4 ngày không có file Fabi, quản lý không đối soát được mà không ai biết.
-- app_fabi_tre(): ca có phiếu mà chưa có file Fabi, quá hạn = ngày trước hôm qua, hoặc hôm qua khi đã qua 10:00
--   (tiện ích tự chạy từ 08:15, lỗi thì 1 giờ sau thử lại). Xét 14 ngày gần nhất. Không có ca trễ → null.
-- Chỉ đọc; cùng luật "ca thiếu file" và cùng phạm vi cơ sở với app_fabi_list (Kế toán thấy mọi cơ sở, người đối soát thấy cơ sở của mình).
-- Người không có quyền Kế toán / Đối soát: trả null (không báo lỗi — trang Chốt ca gọi cho mọi người quản lý).
-- Chạy lại nhiều lần không sao.

create or replace function public.app_fabi_tre() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  vn timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  hn date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  han text; j jsonb;
begin
  perform public.app__need(null);
  if not (coalesce(public.app_can('ke_toan'), false) or coalesce(public.app_can('doi_soat'), false)) then return null; end if;
  han := to_char(case when extract(hour from vn) >= 10 then hn - 1 else hn - 2 end, 'YYYY-MM-DD');
  select jsonb_build_object('tu', min(r.work_date), 'den', max(r.work_date), 'so_ca', count(*), 'so_ngay', count(distinct r.work_date),
           'quan', (select jsonb_agg(distinct b.code) from public.branches b where b.id = any(array_agg(r.branch_id))),
           'moi_nhat', (select max(f.work_date) from public.fabi_shifts f))
    into j
    from public.shift_reports r
   where r.work_date between to_char(hn - 14, 'YYYY-MM-DD') and han
     and (coalesce(public.app_can('ke_toan'), false) or coalesce(public.app__cs_ok(r.branch_id), false))
     and public.app__ca_chain(r.shift)
     and exists (select 1 from public.fabi_stores s where s.branch_id = r.branch_id)
     and not exists (select 1 from public.fabi_shifts f where f.branch_id = r.branch_id and f.work_date = r.work_date and f.shift = r.shift);
  if coalesce((j ->> 'so_ca')::int, 0) = 0 then return null; end if;
  return j;
end $$;

revoke all on function public.app_fabi_tre() from public, anon;
grant execute on function public.app_fabi_tre() to authenticated;

insert into public.app_migrations(file) values ('331_bao_thieu_file_fabi.sql') on conflict (file) do nothing;
