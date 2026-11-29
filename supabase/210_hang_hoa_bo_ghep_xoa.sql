-- Hàng hoá — KẾ TOÁN BỎ GHÉP + QUẢN LÝ XOÁ PHIẾU NHẬN NHẦM (anh Tiến chốt 29/11/2026: "thêm cả 3 mục vào thiết kế").
--  * Ghép nhầm phiếu xuất vào một phiếu nhận chưa có phiếu xuất: trước đây không gỡ được, chỉ Chủ xoá cả phiếu (mất ảnh, nhân viên nhận lại từ đầu).
--    Nay kế toán bấm "Bỏ ghép" (bắt buộc lý do): phiếu quay về "chưa có phiếu xuất", món + số + ảnh nhân viên đã nhận giữ nguyên.
--  * Nhân viên tạo nhầm phiếu "nhận hàng chưa có phiếu xuất": trước đây chỉ Chủ xoá được. Nay quản lý (quyền đối soát) xoá được, bắt buộc lý do,
--    CHỈ với phiếu chưa ghép và không phải phiếu tách từ hàng thừa. Đây là mở thêm quyền xoá — anh Tiến đồng ý rõ 29/11.
-- Chạy lại nhiều lần không sao. Cần 207, 208, 209 chạy trước.

create or replace function public.app_gh_unmatch(p_id bigint, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; sp public.delivery_invoices; paths jsonb; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  if i.matched_at is null or i.doc_no is null then raise exception 'Phiếu này không phải phiếu nhận được ghép phiếu xuất — không có gì để bỏ ghép.'; end if;
  if rs is null then raise exception 'Ghi lý do bỏ ghép.'; end if;
  if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của phiếu này đã chốt — không bỏ ghép được.'; end if;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác trước rồi mới bỏ ghép.';
  end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước.'; end if;
  for sp in select * from public.delivery_invoices where split_from = p_id for update loop   -- ghép xong mà thừa → đã tách phiếu: gỡ theo
    if sp.doc_no is not null then raise exception 'Hàng thừa của phiếu này đã tách và ghép phiếu xuất % — bỏ ghép phiếu đó trước.', sp.doc_no; end if;
    delete from public.delivery_invoices where id = sp.id;
  end loop;
  perform set_config('app.gh_reason', rs, true);
  delete from public.delivery_followups where invoice_id = p_id and status = 'cho';
  -- món chỉ có trên phiếu kho (nhân viên không nhận, số 0, không ảnh) → gỡ; món nhân viên đã nhận → về dạng "chưa có phiếu xuất" (giữ tên kho, số, ảnh, dấu soát)
  delete from public.delivery_lines l where l.invoice_id = p_id and coalesce(l.qty_received, 0) = 0
     and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id);
  update public.delivery_lines set qty_invoice = null, price = null, amount = null, split_qty = null, split_to = null where invoice_id = p_id;
  select coalesce(jsonb_agg(f.path), '[]') into paths from public.delivery_invoice_files f where f.invoice_id = p_id;
  delete from public.delivery_invoice_files where invoice_id = p_id;
  update public.delivery_invoices set kind = 'khong_hd', state = 'cho_hoa_don', doc_no = null, total = null, ship_at = null, kho_code = null, kho_name = null, ref = null,
         src_creator = null, matched_by = null, matched_at = null, updated_at = public.vn_now_text() where id = p_id;
  perform set_config('app.gh_reason', '', true);
  perform public.app_log('hang_hoa_bo_ghep', 'id=' || p_id || ' ' || i.doc_no || ' — ' || rs);
  return paths;   -- tệp phiếu xuất đã gỡ: web xoá khỏi kho tệp
end $$;

create or replace function public.app_gh_receipt_delete(p_id bigint, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; b public.branches; paths jsonb; mon text; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need('doi_soat');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then return '[]'; end if;
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — muốn gỡ thì mở lại đối soát phiếu gốc.'; end if;
  if coalesce(i.state, '') <> 'cho_hoa_don' or i.doc_no is not null then
    raise exception 'Chỉ xoá được phiếu nhận CHƯA có phiếu xuất. Phiếu đã ghép thì kế toán Bỏ ghép trước; phiếu có phiếu xuất thì chỉ Chủ xoá được.';
  end if;
  if rs is null then raise exception 'Ghi lý do xoá.'; end if;
  select * into b from public.branches where id = i.branch_id;
  select string_agg(l.name || ' ' || trim(to_char(coalesce(l.qty_received, 0), 'FM999999990.###')) || coalesce(' ' || l.unit, ''), ', ' order by l.sort, l.id) into mon
    from public.delivery_lines l where l.invoice_id = p_id;
  select coalesce(jsonb_agg(distinct x.path), '[]') into paths from (
    select path from public.delivery_invoice_files where invoice_id = p_id
    union all select path from public.delivery_receipt_photos where invoice_id = p_id
    union all select i.deliv_path union all select i.bu_path) x
   where coalesce(x.path, '') <> ''
     and not exists (select 1 from public.delivery_receipt_photos o where o.path = x.path and o.invoice_id <> p_id)
     and not exists (select 1 from public.delivery_invoices o where o.id <> p_id and (o.deliv_path = x.path or o.bu_path = x.path));
  delete from public.delivery_invoices where id = p_id;
  -- lịch sử của phiếu mất theo phiếu → ghi đủ vào nhật ký hệ thống
  perform public.app_log('hang_hoa_xoa_phieu_nhan', 'id=' || p_id || ' · ' || coalesce(b.display_code, b.code, '') || ' · nhận ' || coalesce(i.received_date, left(i.received_at, 10), '')
    || ' · lý do: ' || rs || ' · món: ' || coalesce(mon, '(không có)'));
  return paths;
end $$;

revoke all on function public.app_gh_unmatch(bigint, text), public.app_gh_receipt_delete(bigint, text) from public, anon;
grant execute on function public.app_gh_unmatch(bigint, text), public.app_gh_receipt_delete(bigint, text) to authenticated;

insert into public.app_migrations(file) values ('210_hang_hoa_bo_ghep_xoa.sql') on conflict (file) do nothing;
