-- 230: nhân viên xem lại các lần nhận hàng ĐÃ ĐỐI SOÁT trong 7 ngày gần nhất (anh Tiến chốt 30/11/2026).
-- Chỉ đọc. Không trả giá, tiền, tệp hoá đơn, ảnh. Phiếu con hàng thừa không thành dòng riêng (nằm trong số của phiếu gốc).
-- Nhân viên có gán cơ sở chỉ xem được cơ sở của mình (dùng chung điều kiện của Giao bù — tệp 210).
create or replace function public.app_gh_staff_done(p_branch bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d0 text := to_char(public.app__nh_today()::date - 6, 'YYYY-MM-DD');
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  if p_branch is null or not coalesce(public.app__gh_bu_branch_ok(p_branch), false) then raise exception 'Bạn chỉ xem được hàng của cơ sở mình.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'branch_id', i.branch_id, 'branch_code', coalesce(b.display_code, b.code), 'doc_no', i.doc_no, 'matched_at', i.matched_at,
             'state', i.state, 'work_date', i.work_date, 'ship_at', i.ship_at, 'received_at', i.received_at, 'received_by', public.app__acc_name(i.received_by),
             'recon_at', i.recon_at, 'recon_by', public.app__acc_name(i.recon_by), 'kt_at', i.kt_at,
             'n_lines', (select count(*) from public.delivery_lines l where l.invoice_id = i.id),
             'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'code', l.code, 'name', l.name, 'unit', l.unit, 'qty_invoice', l.qty_invoice,
                                  'qty_received', l.qty_received, 'qty', coalesce(l.qty_checked, l.qty_received), 'bu', public.app__gh_bu_link_qty(l.id)) order by l.sort, l.id)
                                from public.delivery_lines l where l.invoice_id = i.id), '[]')) order by i.recon_at desc, i.id desc)
            from public.delivery_invoices i join public.branches b on b.id = i.branch_id
           where i.branch_id = p_branch and i.recon_at is not null and i.split_from is null and left(i.recon_at, 10) >= d0), '[]');
end $$;
revoke all on function public.app_gh_staff_done(bigint) from public, anon;
grant execute on function public.app_gh_staff_done(bigint) to authenticated;
notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('230_hang_hoa_nhan_vien_xem.sql') on conflict (file) do nothing;
