-- 234: các lần nhận CÒN HÀNG LỆCH của mọi ngày, cho nút "Còn hàng lệch" ở trang Nhận hàng hoá (anh Tiến 30/11/2026: "sửa nốt").
-- Trước đây nút chỉ tính lần nhận trong khoảng ngày đang lọc → sang tháng mới thì món kho nợ của tháng trước không hiện.
-- Chỉ đọc. Còn lệch = còn món chờ xử lý (kho nợ / chờ hoá đơn bổ sung), hoặc phiếu con hàng thừa chưa ghép hoá đơn (trả cả phiếu gốc và phiếu con).
create or replace function public.app_gh_lech_open(p_branch bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m boolean;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(public.app__nh_json(i, m) order by i.work_date, i.id) from public.delivery_invoices i
           where (p_branch is null or i.branch_id = p_branch)
             and (exists (select 1 from public.delivery_followups f where f.invoice_id = i.id and f.status = 'cho')
                  or (i.split_from is not null and i.doc_no is null)
                  or exists (select 1 from public.delivery_invoices k where k.split_from = i.id and k.doc_no is null))), '[]');
end $$;
revoke all on function public.app_gh_lech_open(bigint) from public, anon;
grant execute on function public.app_gh_lech_open(bigint) to authenticated;
notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('234_hang_hoa_con_lech.sql') on conflict (file) do nothing;
