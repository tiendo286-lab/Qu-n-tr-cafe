-- Hàng hoá — LỊCH SỬ trên từng phiếu giao (anh Tiến chốt 29/11/2026: "thêm cả 3 mục vào thiết kế").
-- Trước đây phiếu chỉ giữ lần cuối (sửa lần hai ghi đè lần một), nhật ký hệ thống chỉ có dòng "id=12 lệch 1" và bỏ sót nhiều thao tác.
-- Cách làm: TRIGGER trên các bảng delivery_* tự ghi một dòng cho mỗi thay đổi (ai, lúc nào, số cũ → số mới) — không sửa thân các hàm cũ,
-- nên không thao tác nào lọt được. Web đọc qua app_gh_history (quản lý / kế toán). Không ai sửa / xoá được dòng lịch sử.
-- Chạy lại nhiều lần không sao.

create table if not exists public.delivery_events (
  id bigserial primary key,
  invoice_id bigint not null references public.delivery_invoices(id) on delete cascade,
  at text not null default public.vn_now_text(),
  account_id bigint,
  kind text not null,
  data jsonb not null default '{}'
);
create index if not exists delivery_events_inv on public.delivery_events(invoice_id, id);
alter table public.delivery_events enable row level security;
revoke all on public.delivery_events from anon, authenticated;

-- ghi một dòng lịch sử; phiếu không còn (đang bị xoá theo dây chuyền) thì bỏ qua. Lý do (bỏ ghép, xoá…) lấy từ app.gh_reason nếu hàm gọi có đặt.
create or replace function public.app__gh_ev(p_invoice bigint, p_kind text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare rs text := nullif(current_setting('app.gh_reason', true), '');
begin
  if p_invoice is null or not exists (select 1 from public.delivery_invoices where id = p_invoice) then return; end if;
  insert into public.delivery_events(invoice_id, account_id, kind, data)
  values (p_invoice, (public.app_account()).id, p_kind, coalesce(p_data, '{}') || case when rs is null then '{}'::jsonb else jsonb_build_object('reason', rs) end);
end $$;
revoke all on function public.app__gh_ev(bigint, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- phiếu
create or replace function public.app__gh_ev_inv() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.app__gh_ev(new.id, 'tao', jsonb_build_object('loai', new.kind, 'doc_no', new.doc_no));
    return new;
  end if;
  if old.doc_no is null and new.doc_no is not null then perform public.app__gh_ev(new.id, 'ghep', jsonb_build_object('doc_no', new.doc_no));
  elsif old.doc_no is not null and new.doc_no is null then perform public.app__gh_ev(new.id, 'bo_ghep', jsonb_build_object('doc_no', old.doc_no));
  elsif old.doc_no is distinct from new.doc_no then perform public.app__gh_ev(new.id, 'tai_lai', jsonb_build_object('cu', old.doc_no, 'moi', new.doc_no));
  end if;
  if old.state = 'dang_chuyen' and new.state <> 'dang_chuyen' then perform public.app__gh_ev(new.id, 'nhan', '{}');
  elsif old.state = 'da_nhan' and new.state = 'da_nhan' and (old.received_at is distinct from new.received_at or old.receive_note is distinct from new.receive_note) then
    perform public.app__gh_ev(new.id, 'gui_lai', '{}');   -- nhân viên mở lại báo nhận và gửi lần nữa (phiếu chưa có phiếu xuất lưu nhiều lần nên không ghi)
  end if;
  if old.deliv_path is distinct from new.deliv_path or old.deliv_note is distinct from new.deliv_note then
    perform public.app__gh_ev(new.id, 'hd_giao', jsonb_build_object('co_anh', new.deliv_path is not null, 'note', new.deliv_note));
  end if;
  if old.bu_path is distinct from new.bu_path then perform public.app__gh_ev(new.id, 'hd_bu', jsonb_build_object('name', new.bu_name)); end if;
  if old.recon_at is null and new.recon_at is not null then perform public.app__gh_ev(new.id, 'ds_xong', '{}');
  elsif old.recon_at is not null and new.recon_at is null then perform public.app__gh_ev(new.id, 'ds_mo_lai', '{}');
  end if;
  return new;
end $$;
drop trigger if exists gh_ev_inv on public.delivery_invoices;
create trigger gh_ev_inv after insert or update on public.delivery_invoices for each row execute function public.app__gh_ev_inv();

-- ---------------------------------------------------------------- từng món
create or replace function public.app__gh_ev_line() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.qty_invoice is null then   -- món nhân viên ghi tay (ngoài phiếu / phiếu chưa có phiếu xuất)
      perform public.app__gh_ev(new.invoice_id, 'them_mon', jsonb_build_object('name', new.name, 'unit', new.unit, 'sl', new.qty_received));
    end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    if old.qty_invoice is null then
      perform public.app__gh_ev(old.invoice_id, 'xoa_mon', jsonb_build_object('name', old.name, 'unit', old.unit, 'sl', old.qty_received));
    end if;
    return old;
  end if;
  if old.qty_received is distinct from new.qty_received then
    if old.qty_received is not null then
      perform public.app__gh_ev(new.invoice_id, 'sl', jsonb_build_object('name', new.name, 'unit', new.unit, 'cu', old.qty_received, 'moi', new.qty_received));
    elsif new.qty_invoice is not null and new.qty_received is distinct from new.qty_invoice then
      perform public.app__gh_ev(new.invoice_id, 'nhan_lech', jsonb_build_object('name', new.name, 'unit', new.unit, 'phieu', new.qty_invoice, 'nhan', new.qty_received));
    end if;
  end if;
  if old.checked_at is null and new.checked_at is not null then
    perform public.app__gh_ev(new.invoice_id, 'soat', jsonb_build_object('name', new.name, 'unit', new.unit, 'nv', new.qty_received, 'ql', new.qty_checked, 'note', new.check_note));
  elsif old.checked_at is not null and new.checked_at is null then
    perform public.app__gh_ev(new.invoice_id, 'bo_soat', jsonb_build_object('name', new.name));
  elsif new.checked_at is not null and old.qty_checked is distinct from new.qty_checked then
    perform public.app__gh_ev(new.invoice_id, 'soat', jsonb_build_object('name', new.name, 'unit', new.unit, 'nv', new.qty_received, 'ql', new.qty_checked, 'note', new.check_note));
  end if;
  return new;
end $$;
drop trigger if exists gh_ev_line on public.delivery_lines;
create trigger gh_ev_line after insert or update or delete on public.delivery_lines for each row execute function public.app__gh_ev_line();

-- ---------------------------------------------------------------- ảnh
create or replace function public.app__gh_ev_photo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then perform public.app__gh_ev(new.invoice_id, 'them_anh', '{}'); return new; end if;
  perform public.app__gh_ev(old.invoice_id, 'xoa_anh', '{}'); return old;
end $$;
drop trigger if exists gh_ev_photo on public.delivery_receipt_photos;
create trigger gh_ev_photo after insert or delete on public.delivery_receipt_photos for each row execute function public.app__gh_ev_photo();

-- ---------------------------------------------------------------- món chờ ở Kiểm soát
create or replace function public.app__gh_ev_fu() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.app__gh_ev(new.invoice_id, 'fu_tao', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty));
    return new;
  end if;
  if old.status is distinct from new.status then
    if new.status = 'xong' then
      perform public.app__gh_ev(new.invoice_id, 'fu_xong', jsonb_build_object('loai', new.kind, 'name', new.name, 'ref', new.resolved_ref, 'tien', new.resolved_amount, 'note', new.note));
    elsif new.status = 'huy' then
      perform public.app__gh_ev(new.invoice_id, 'fu_huy', jsonb_build_object('loai', new.kind, 'name', new.name, 'note', new.note));
    else
      perform public.app__gh_ev(new.invoice_id, 'fu_hoan_tac', jsonb_build_object('loai', new.kind, 'name', new.name));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists gh_ev_fu on public.delivery_followups;
create trigger gh_ev_fu after insert or update on public.delivery_followups for each row execute function public.app__gh_ev_fu();

-- ---------------------------------------------------------------- web đọc lịch sử của một phiếu (quản lý / kế toán)
create or replace function public.app_gh_history(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m boolean;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(jsonb_build_object('at', e.at, 'by', public.app__acc_name(e.account_id), 'kind', e.kind,
                           'data', case when m then e.data else e.data - 'tien' end) order by e.id)
                     from public.delivery_events e where e.invoice_id = p_id), '[]');
end $$;
revoke all on function public.app_gh_history(bigint) from public, anon;
grant execute on function public.app_gh_history(bigint) to authenticated;

insert into public.app_migrations(file) values ('207_hang_hoa_lich_su.sql') on conflict (file) do nothing;
