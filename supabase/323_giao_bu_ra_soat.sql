-- Tệp 323 (18/12/2026, anh Tiến: "làm luôn 8 điểm nhỏ đi") — rà soát tệp 322 (hàng giao bù: kế toán chốt số cuối).
-- Không đổi cách tính tiền / trừ nợ; không thêm bảng, cột, quyền. Chỉ thay 8 hàm (dựng từ định nghĩa đang chạy, đổi đúng các dòng có ghi "tệp 323"):
--   (a) app_gh_bu_kt_chon: khoá phiếu gốc trước (for no key update), rồi lần nhận → món thiếu — hết "deadlock" hiếm khi
--       nhân viên đang nhận bù cùng phiếu / đang ghép tên món / tích Nhập kho IVT.
--   (b) câu báo lỗi khi kế toán đã chốt hàng giao bù: app_gh_bu_del, app_gh_fu_undo, app_gh_fu_resolve, app_gh_fu_cancel,
--       app__ivt_doi_so, app__gh_mo_lai_ql, app_gh_unmatch (bỏ ghép: xét giao bù trước "món đã xử lý ở Kiểm soát").
-- Chạy lại nhiều lần không sao (create or replace; quyền cũ giữ nguyên).
-- Bài thử: kiem_tra/giao_bu_323_ban_sao.sql, kiem_tra/giao_bu_khoa_323_ban_sao.sh (bản sao), kiem_tra/giao_bu_kt_322_ban_sao.sql.

CREATE OR REPLACE FUNCTION public.app_gh_bu_kt_chon(p_item bigint, p_qty numeric, p_note text, p_bo boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups; i public.delivery_invoices; b public.branches;
        q numeric; others numeric; nt text := nullif(trim(coalesce(p_note, '')), ''); closed boolean;
begin
  a := public.app__need('ke_toan');
  -- tệp 323: khoá phiếu gốc TRƯỚC (cùng thứ tự tệp 318, ghép tên món, tích "Đã nhập kho IVT"), kiểu for no key update — không vướng khoá khoá ngoại
  -- khi nhân viên đang nhận bù món khác của cùng phiếu; vẫn chặn được lúc đang tích Nhập kho IVT (bên đó khoá for update).
  -- Rồi lần nhận → món thiếu (cùng thứ tự với quản lý xác nhận).
  select * into i from public.delivery_invoices where id = (select x.invoice_id from public.delivery_bu_items x where x.id = p_item) for no key update;
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then raise exception 'Không tìm thấy lần nhận giao bù — tải lại trang.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — Hoàn tác ở đó trước.'; end if;
  if coalesce(p_bo, false) then
    if it.kt_at is null then return jsonb_build_object('ok', true, 'closed', false); end if;
    if i.ivt_at is not null then raise exception 'Đã tích "Đã nhập kho IVT" cho phiếu % — bỏ tích trước rồi mới bỏ chốt giao bù.', coalesce(i.doc_no, '#' || i.id); end if;
    perform set_config('app.gh_bu_link', '1', true);
    update public.delivery_bu_items set kt_qty = null, kt_note = null, kt_by = null, kt_at = null where id = p_item;
    perform set_config('app.gh_bu_link', '', true);
    perform public.app__gh_bu_sync(f.id);
    perform public.app__gh_ev(it.invoice_id, 'bu_kt_bo', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', it.kt_qty));
    perform public.app_log('hang_hoa_bu_kt_bo', 'lần nhận bù=' || p_item);
    return jsonb_build_object('ok', true, 'closed', false);
  end if;
  if it.checked_at is null then raise exception 'Quản lý chưa xác nhận lần giao bù này — quản lý xác nhận trước rồi kế toán chốt.'; end if;
  if it.kt_at is not null then raise exception 'Kế toán đã chốt lần giao bù này — muốn đổi thì bấm Bỏ chốt trước.'; end if;
  if p_qty is not null and (p_qty < 0 or p_qty = 'NaN'::numeric) then raise exception 'Số lượng không được âm.'; end if;
  q := coalesce(p_qty, it.qty_checked);
  if it.src_line_id is not null and q <> it.qty_checked then
    raise exception 'Hàng bù này tính từ hàng thừa của lần nhận khác — chỉ chốt đúng số đó; muốn đổi thì mở lại đối soát lần nhận kia.'; end if;
  if q <> it.qty_checked and nt is null then raise exception 'Số chốt khác số quản lý thấy — ghi chú lý do.'; end if;
  select coalesce(sum(coalesce(x.kt_qty, x.qty_checked, x.qty)), 0) into others from public.delivery_bu_items x where x.followup_id = f.id and x.id <> it.id;
  if q > f.qty - others then raise exception 'Kho chỉ còn nợ % — không chốt quá số còn nợ.', public.app__gh_so(f.qty - others); end if;
  perform set_config('app.gh_bu_link', '1', true);
  update public.delivery_bu_items set kt_qty = q, kt_note = nt, kt_by = a.id, kt_at = public.vn_now_text() where id = p_item;
  perform set_config('app.gh_bu_link', '', true);
  if q <> it.qty and it.received_by is not null and it.src_line_id is null then
    select * into b from public.branches where id = f.branch_id;
    perform public.app__notify(it.received_by, 'Kế toán chốt số hàng giao bù khác số bạn ghi · ' || coalesce(b.display_code, b.code),
      f.name || ': bạn ghi ' || public.app__gh_so(it.qty) || ', kế toán chốt ' || public.app__gh_so(q) || coalesce(' ' || f.unit, '') || coalesce('. Ghi chú: ' || coalesce(nt, it.check_note), ''),
      '/hang-hoa/giao-bu?cn=' || f.branch_id);
  end if;
  closed := public.app__gh_bu_sync(f.id);
  perform public.app__gh_ev(it.invoice_id, 'bu_kt', jsonb_build_object('name', f.name, 'unit', f.unit, 'nv', it.qty, 'ql', it.qty_checked, 'kt', q, 'note', nt));
  perform public.app_log('hang_hoa_bu_kt', 'lần nhận bù=' || p_item || ' số=' || public.app__gh_so(q));
  return jsonb_build_object('ok', true, 'kt_qty', q, 'closed', closed);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_del(p_photo bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p public.delivery_bu_photos;
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into p from public.delivery_bu_photos where id = p_photo for update;
  if p.id is null then return null; end if;
  if not public.app__gh_bu_branch_ok(p.branch_id) then raise exception 'Bạn không làm ở cơ sở này.'; end if;
  if exists (select 1 from public.delivery_bu_items where photo_id = p_photo and kt_at is not null) then raise exception 'Kế toán đã chốt số hàng giao bù này — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bấm Bỏ, rồi mới xoá.'; end if;   -- tệp 323
  if exists (select 1 from public.delivery_bu_items where photo_id = p_photo and checked_at is not null) then raise exception 'Quản lý đã xác nhận hàng giao bù này — quản lý bấm Bỏ trước rồi mới xoá.'; end if;
  if left(p.created_at, 10) <> public.app__nh_today() and not coalesce(public.app_can('doi_soat'), false) then raise exception 'Chỉ xoá được lần nhận giao bù trong ngày nhận.'; end if;
  delete from public.delivery_bu_photos where id = p_photo;
  perform public.app_log('hang_hoa_xoa_nhan_bu', 'ảnh=' || p_photo);
  return p.path;
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_fu_undo(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status = 'cho' then return; end if;
  if coalesce(f.resolved_how, '') = 'nhan_bu' then
    raise exception 'Món này đóng bằng hàng giao bù kế toán đã chốt — kế toán bấm Bỏ chốt ở trang Hàng hoá (dòng "Hàng thiếu" của phiếu gốc) để mở lại.';   -- tệp 210, 323
  end if;
  if f.resolved_month is not null and public.app__fin_locked(f.branch_id, f.resolved_month || '-01') then raise exception 'Tháng này đã chốt.'; end if;
  update public.delivery_lines set bu_followup_id = null where bu_followup_id = f.id;
  update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null,
         resolved_at = null, resolved_by = null where id = p_id;
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_fu_resolve(p_id bigint, p_line bigint, p_ref text, p_amount bigint, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; l public.delivery_lines; i public.delivery_invoices; t text := public.app__nh_today();
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null then raise exception 'Không tìm thấy.'; end if;
  if f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  if f.kind = 'bu' then
    if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
      raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
    end if;
    select * into l from public.delivery_lines where id = p_line for update;
    select * into i from public.delivery_invoices where id = l.invoice_id;
    if l.id is null or i.branch_id <> f.branch_id or i.doc_no is null then raise exception 'Chọn dòng hàng giao bù trong phiếu xuất của cùng cơ sở.'; end if;
    if l.bu_followup_id is not null then raise exception 'Dòng này đã được dùng cho món giao bù khác.'; end if;
    if i.recon_at is null or l.checked_at is null then raise exception 'Phiếu % chưa đối soát xong — quản lý đối soát xong rồi mới chọn làm hàng giao bù.', i.doc_no; end if;   -- tệp 255
    if coalesce(l.qty_checked, l.qty_received, 0) <= 0 then raise exception 'Dòng này thực nhận 0 — hàng bù chưa tới.'; end if;
    if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của phiếu xuất này đã chốt.'; end if;
    update public.delivery_lines set bu_followup_id = f.id where id = l.id;
    update public.delivery_followups set status = 'xong', resolved_invoice_id = i.id, resolved_line_id = l.id, resolved_amount = l.amount, resolved_month = left(i.work_date, 7),
           resolved_at = public.vn_now_text(), resolved_by = a.id, note = nullif(trim(coalesce(p_note, '')), '') where id = f.id;
  else
    if trim(coalesce(p_ref, '')) = '' then raise exception 'Ghi số hoá đơn bổ sung.'; end if;
    if p_amount is null or p_amount < 0 then raise exception 'Nhập số tiền hoá đơn bổ sung.'; end if;
    if public.app__fin_locked(f.branch_id, t) then raise exception 'Tháng này đã chốt.'; end if;
    update public.delivery_followups set status = 'xong', resolved_ref = trim(p_ref), resolved_amount = p_amount, resolved_month = left(t, 7),
           resolved_at = public.vn_now_text(), resolved_by = a.id, note = nullif(trim(coalesce(p_note, '')), '') where id = f.id;
  end if;
  perform public.app_log('hang_hoa_kiem_soat', 'xong id=' || p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_fu_cancel(p_id bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'Ghi lý do huỷ.'; end if;
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
  end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.app__ivt_doi_so(p_inv bigint, p_line bigint, p_qty numeric, p_note text, p_tra boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sp public.delivery_invoices; l public.delivery_lines; bx record;
begin
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_inv and x.kt_at is not null) then
    raise exception 'Phiếu này đã có hàng giao bù kế toán đã chốt — không đổi số được. Kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước.'; end if;   -- tệp 323
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_inv) then
    raise exception 'Phiếu này đã có hàng giao bù — không đổi số được. Xoá / bỏ xác nhận phần giao bù trước.'; end if;
  -- giao bù giữa hai phiếu (tệp 224, rà soát 18/12): hàng thừa phiếu này đã tính bù cho phiếu khác, hoặc phiếu khác đang ghi bù cho món thiếu phiếu này
  for bx in select d.id, d.doc_no, (select z.kt_at is not null from public.delivery_bu_items z where z.id = k.bu_item_id) as kt from public.delivery_bu_links k join public.delivery_lines y on y.id = k.line_id
             join public.delivery_followups f on f.id = k.followup_id join public.delivery_invoices d on d.id = f.invoice_id
           where y.invoice_id = p_inv limit 1 loop
    if coalesce(bx.kt, false) then   -- tệp 323
      raise exception 'Hàng thừa của phiếu này đã được tính là hàng giao bù cho phiếu % và kế toán đã chốt — không đổi số được. Kế toán bỏ chốt ở dòng "Hàng thiếu" của phiếu % (trang Hàng hoá), rồi mở lại bước quản lý soát (ghi lý do) để quản lý bỏ phần giao bù.', coalesce(bx.doc_no, '#' || bx.id), coalesce(bx.doc_no, '#' || bx.id);
    end if;
    raise exception 'Hàng thừa của phiếu này đã được quản lý tính là hàng giao bù cho phiếu % — không đổi số được. Muốn đổi thì mở lại bước quản lý soát (ghi lý do) để quản lý bỏ phần giao bù trước.', coalesce(bx.doc_no, '#' || bx.id);
  end loop;
  for bx in select d.id, d.doc_no from public.delivery_bu_links k join public.delivery_followups f on f.id = k.followup_id
             join public.delivery_lines y on y.id = k.line_id join public.delivery_invoices d on d.id = y.invoice_id
           where f.invoice_id = p_inv limit 1 loop
    raise exception 'Phiếu % đang ghi hàng giao bù cho món thiếu của phiếu này — không đổi số được. Nhờ quản lý phiếu đó bỏ phần giao bù trước.', coalesce(bx.doc_no, '#' || bx.id);
  end loop;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_inv and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác ở đó trước rồi mới đổi số.'; end if;
  for sp in select * from public.delivery_invoices where split_from = p_inv for update loop
    if sp.doc_no is not null then raise exception 'Hàng thừa của phiếu này đã ghép phiếu xuất % — Bỏ ghép trước rồi mới đổi số.', sp.doc_no; end if;
    delete from public.delivery_invoices where id = sp.id;
  end loop;
  update public.delivery_lines set split_qty = null, split_to = null where invoice_id = p_inv and split_qty is not null;
  delete from public.delivery_followups where invoice_id = p_inv and status = 'cho';
  select * into l from public.delivery_lines where id = p_line for update;
  if p_tra then
    update public.delivery_lines set qty_checked = p_qty, check_note = p_note, kt_qty = null, ql_qty = null, ql_note = null where id = p_line;
  else
    update public.delivery_lines set ql_qty = case when l.kt_qty is null then l.qty_checked else l.ql_qty end,
           ql_note = case when l.kt_qty is null then l.check_note else l.ql_note end, qty_checked = p_qty, check_note = p_note, kt_qty = p_qty where id = p_line;
  end if;
  perform public.app__nh_followups(p_inv);
end $function$;

CREATE OR REPLACE FUNCTION public.app__gh_mo_lai_ql(p_id bigint, p_acc bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i public.delivery_invoices; sp public.delivery_invoices;
begin
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  if i.doc_no is not null then perform public.app__gh_fin_need(i.branch_id, i.work_date); end if;   -- tệp 243
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — muốn sửa thì mở lại đối soát phiếu gốc.'; end if;   -- tệp 211
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id and x.kt_at is not null) then
    raise exception 'Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước rồi mới mở lại.';   -- tệp 323
  end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then
    raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước rồi mới mở lại.';   -- tệp 210
  end if;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của lần giao này — kế toán Hoàn tác ở tab Kiểm soát trước rồi mới mở lại.';
  end if;
  for sp in select * from public.delivery_invoices where split_from = p_id for update loop   -- tệp 211
    if sp.doc_no is not null then raise exception 'Hàng thừa của phiếu này đã được kế toán ghép phiếu xuất % — kế toán Bỏ ghép trước rồi mới mở lại.', sp.doc_no; end if;
    delete from public.delivery_invoices where id = sp.id;
  end loop;
  update public.delivery_lines set split_qty = null, split_to = null where invoice_id = p_id and split_qty is not null;
  -- tệp 318: số kế toán đã chọn trả về số quản lý
  update public.delivery_lines set qty_checked = ql_qty, check_note = ql_note, kt_qty = null, kt_note = null, ql_qty = null, ql_note = null
   where invoice_id = p_id and kt_qty is not null;
  update public.delivery_invoices set recon_by = null, recon_at = null where id = p_id;
  delete from public.delivery_followups where invoice_id = p_id and status = 'cho';
  delete from public.shift_report_checks where report_id = i.received_report_id and item = 'nhap_hang';
  if exists (select 1 from public.delivery_lines where invoice_id = p_id and (kt_checked_at is not null or kt_note is not null)) then   -- tệp 255: kế toán xem lại từ đầu
    update public.delivery_lines set kt_checked_at = null, kt_checked_by = null, kt_note = null where invoice_id = p_id and (kt_checked_at is not null or kt_note is not null);
    perform public.app__nh_notify(i.branch_id, 'Mở lại đối soát ' || coalesce(i.doc_no, 'lần nhận chưa có phiếu'), public.app__acc_name(p_acc) || ' mở lại đối soát — dấu soát của kế toán đã gỡ, chờ quản lý xác nhận lại rồi kế toán xem lại.', '/hang-hoa?id=' || p_id, false, true);
  end if;
  perform public.app_log('hang_hoa_mo_lai_doi_soat', 'id=' || p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_unmatch(p_id bigint, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; i public.delivery_invoices; sp public.delivery_invoices; paths jsonb; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  if i.matched_at is null or i.doc_no is null then raise exception 'Phiếu này không phải phiếu nhận được ghép phiếu xuất — không có gì để bỏ ghép.'; end if;
  if rs is null then raise exception 'Ghi lý do bỏ ghép.'; end if;
  if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của phiếu này đã chốt — không bỏ ghép được.'; end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id and x.kt_at is not null) then raise exception 'Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước.'; end if;   -- tệp 323: xét giao bù trước
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước.'; end if;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác trước rồi mới bỏ ghép.';
  end if;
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
  if i.kt_at is null then perform set_config('app.gh_trong', '1', true); end if;   -- tệp 243
  delete from public.delivery_invoice_files where invoice_id = p_id;
  perform set_config('app.gh_trong', '', true);
  update public.delivery_invoices set work_date = coalesce((select x.work_date from public.shift_reports x where x.id = i.received_report_id), (select g.work_date from public.delivery_invoices g where g.id = i.split_from), i.received_date, i.work_date),   -- tệp 265 (a4.28): về ngày nhận
         kind = 'khong_hd', state = 'cho_hoa_don', doc_no = null, total = null, ship_at = null, kho_code = null, kho_name = null, ref = null,
         src_creator = null, matched_by = null, matched_at = null, updated_at = public.vn_now_text() where id = p_id;
  perform set_config('app.gh_reason', '', true);
  perform public.app_log('hang_hoa_bo_ghep', 'id=' || p_id || ' ' || i.doc_no || ' — ' || rs);
  return paths;   -- tệp phiếu xuất đã gỡ: web xoá khỏi kho tệp
end $function$;

insert into public.app_migrations(file) values ('323_giao_bu_ra_soat.sql') on conflict (file) do nothing;
