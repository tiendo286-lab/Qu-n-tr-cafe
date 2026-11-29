-- Hàng hoá — HÀNG THỪA TỰ TÁCH THÀNH PHIẾU NHẬN CHƯA CÓ PHIẾU XUẤT (anh Tiến chốt 29/11/2026).
-- Quán nhận thừa thì giữ lại và trả thêm tiền; KHO XUẤT MỘT PHIẾU XUẤT RIÊNG cho phần thừa. Trước đây phần thừa nằm ở "Chờ hoá đơn bổ sung",
-- kế toán gõ tay số hoá đơn + số tiền. Nay: khi quản lý bấm Xác nhận xong một lần giao CÓ phiếu xuất, phần thừa (món trong phiếu nhận nhiều hơn
-- phiếu + món ngoài phiếu) tự tách sang MỘT phiếu nhận "chưa có phiếu xuất" (đã đối soát sẵn, mang theo ảnh) — nằm ở khung "Cần ghép phiếu xuất"
-- để kế toán ghép phiếu xuất thật của kho; tiền đi vào tổng theo phiếu thật. Phiếu gốc coi phần đã tách là khớp. Phiếu tách thì KHÔNG tách tiếp
-- (thừa nữa → "Chờ hoá đơn bổ sung" như cũ). Mục "Chờ hoá đơn bổ sung" cũ đang treo giữ nguyên. Chạy lại nhiều lần không sao. Cần 208, 209 chạy trước.

alter table public.delivery_invoices add column if not exists split_from bigint references public.delivery_invoices(id) on delete set null;   -- phiếu gốc của phiếu tách
alter table public.delivery_lines add column if not exists split_qty numeric;                                                                  -- phần thừa đã tách khỏi dòng này
alter table public.delivery_lines add column if not exists split_to bigint references public.delivery_invoices(id) on delete set null;         -- phiếu tách
create index if not exists delivery_invoices_split on public.delivery_invoices(split_from) where split_from is not null;

-- ---------------------------------------------------------------- tách phần thừa của một lần giao (gọi khi đã Xác nhận xong)
create or replace function public.app__nh_split(p_inv bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i public.delivery_invoices; l public.delivery_lines; ph public.delivery_receipt_photos; b public.branches;
        nid bigint; nl bigint; cp bigint; q numeric; s numeric; k int := 0; mon text := ''; fresh boolean := false;
begin
  select * into i from public.delivery_invoices where id = p_inv;
  if i.id is null or i.recon_at is null or i.doc_no is null or i.split_from is not null then return null; end if;
  select id into nid from public.delivery_invoices where split_from = p_inv order by id limit 1;   -- đã có phiếu tách thì dùng lại, không tạo hai
  for l in select * from public.delivery_lines where invoice_id = p_inv and split_qty is null and bu_followup_id is null order by sort, id loop
    q := coalesce(l.qty_checked, l.qty_received, 0);
    s := case when l.qty_invoice is null then q else q - l.qty_invoice end;
    if s <= 0 then continue; end if;
    if exists (select 1 from public.delivery_followups f where f.line_id = l.id and f.status <> 'huy') then continue; end if;   -- mục cũ đang treo / đã xử lý: giữ nguyên
    if nid is null then
      insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, received_report_id, receive_note,
                                           deliv_path, deliv_note, deliv_by, deliv_at, recon_by, recon_at, split_from)
      values (i.branch_id, coalesce(i.received_date, i.work_date), i.recon_by, 'khong_hd', 'cho_hoa_don', i.received_by, i.received_at, coalesce(i.received_date, i.work_date), null,
              'Tách từ phiếu ' || i.doc_no || ' ngày ' || to_char(coalesce(i.received_date, i.work_date)::date, 'DD/MM') || ': hàng thừa',
              i.deliv_path, i.deliv_note, i.deliv_by, i.deliv_at, i.recon_by, i.recon_at, p_inv)
      returning id into nid;
      fresh := true;
    end if;
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_received, qty_checked, checked_by, checked_at)
    values (nid, (select coalesce(max(sort), 0) + 1 from public.delivery_lines where invoice_id = nid), l.code, l.name, l.unit, s, s, l.checked_by, coalesce(l.checked_at, public.vn_now_text()))
    returning id into nl;
    update public.delivery_lines set split_qty = s, split_to = nid where id = l.id;
    for ph in select p.* from public.delivery_receipt_photos p join public.delivery_photo_lines pl on pl.photo_id = p.id where pl.line_id = l.id order by p.id loop
      select id into cp from public.delivery_receipt_photos where invoice_id = nid and path = ph.path limit 1;   -- dùng lại tệp ảnh, chỉ thêm dòng trỏ tới
      if cp is null then insert into public.delivery_receipt_photos(invoice_id, path, created_by, created_at) values (nid, ph.path, ph.created_by, ph.created_at) returning id into cp; end if;
      insert into public.delivery_photo_lines(photo_id, line_id) values (cp, nl) on conflict do nothing;
    end loop;
    mon := mon || case when mon = '' then '' else ', ' end || l.name || ' ' || trim(to_char(s, 'FM999999990.###')) || coalesce(' ' || l.unit, '');
  end loop;
  if k = 0 then return nid; end if;
  perform public.app__gh_ev(p_inv, 'tach', jsonb_build_object('sang', nid, 'mon', mon));
  perform public.app__gh_ev(nid, 'tach_tu', jsonb_build_object('tu', i.doc_no, 'goc', p_inv, 'mon', mon));
  if fresh then
    select * into b from public.branches where id = i.branch_id;
    perform public.app__nh_notify(i.branch_id, 'Hàng thừa — cần ghép phiếu xuất · ' || coalesce(b.display_code, b.code),
      'Phiếu ' || i.doc_no || ' nhận thừa: ' || mon || '. Đã tách thành phiếu nhận chưa có phiếu xuất — kế toán ghép phiếu xuất của kho.', '/hang-hoa/phieu-xuat', false, true);
  end if;
  perform public.app_log('hang_hoa_tach_hang_thua', 'id=' || p_inv || ' → ' || nid || ' ' || k || ' món');
  return nid;
end $$;
revoke all on function public.app__nh_split(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------- món lệch sau đối soát: thiếu → chờ giao bù; thừa → tách phiếu (phiếu tách: luật cũ)
create or replace function public.app__nh_followups(p_inv bigint) returns void
language plpgsql security definer set search_path = public as $$
declare i public.delivery_invoices; l public.delivery_lines; q numeric; thua boolean := false;
begin
  select * into i from public.delivery_invoices where id = p_inv;
  if i.id is null then return; end if;
  if i.recon_at is null then
    delete from public.delivery_followups where invoice_id = p_inv and status = 'cho';
    return;
  end if;
  if i.doc_no is null then return; end if;   -- chưa có phiếu xuất để so
  for l in select * from public.delivery_lines where invoice_id = p_inv and bu_followup_id is null loop
    q := coalesce(l.qty_checked, l.qty_received, 0);
    if exists (select 1 from public.delivery_followups f where f.line_id = l.id and f.status <> 'huy') then continue; end if;
    if l.split_qty is not null then continue; end if;   -- phần thừa đã tách
    if l.qty_invoice is null then
      if q > 0 then
        if i.split_from is null then thua := true;   -- tệp 210: món ngoài phiếu → tách
        else   -- phiếu tách: chưa có giá, kế toán ghi số tiền (luật cũ)
          insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
          values (i.branch_id, i.id, l.id, 'hd_bs', l.name, l.unit, q, null, null);
        end if;
      end if;
      continue;
    end if;
    if q = l.qty_invoice then continue; end if;
    if q > l.qty_invoice and i.split_from is null then thua := true; continue; end if;   -- tệp 210: thừa món trong phiếu → tách
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
    values (i.branch_id, i.id, l.id, case when q < l.qty_invoice then 'bu' else 'hd_bs' end, l.name, l.unit, abs(l.qty_invoice - q), l.price,
            round(abs(l.qty_invoice - q) * coalesce(l.price, 0))::bigint);
  end loop;
  if thua then perform public.app__nh_split(p_inv); end if;
end $$;

-- ---------------------------------------------------------------- mở lại đối soát: gỡ phiếu tách chưa ghép; đã ghép thì chặn
create or replace function public.app_gh_recon_reopen(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; sp public.delivery_invoices;
begin
  a := public.app__need('doi_soat');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — muốn sửa thì mở lại đối soát phiếu gốc.'; end if;   -- tệp 210
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then
    raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước rồi mới mở lại.';   -- tệp 209
  end if;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của lần giao này — kế toán Hoàn tác ở tab Kiểm soát trước rồi mới mở lại.';
  end if;
  for sp in select * from public.delivery_invoices where split_from = p_id for update loop   -- tệp 210
    if sp.doc_no is not null then raise exception 'Hàng thừa của phiếu này đã được kế toán ghép phiếu xuất % — kế toán Bỏ ghép trước rồi mới mở lại.', sp.doc_no; end if;
    delete from public.delivery_invoices where id = sp.id;   -- chỉ xoá dòng (ảnh dùng chung tệp với phiếu gốc, không xoá tệp)
  end loop;
  update public.delivery_lines set split_qty = null, split_to = null where invoice_id = p_id and split_qty is not null;
  update public.delivery_invoices set recon_by = null, recon_at = null where id = p_id;
  delete from public.delivery_followups where invoice_id = p_id and status = 'cho';
  delete from public.shift_report_checks where report_id = i.received_report_id and item = 'nhap_hang';
  perform public.app_log('hang_hoa_mo_lai_doi_soat', 'id=' || p_id);
end $$;

-- ---------------------------------------------------------------- dữ liệu một lần giao: số lệch trừ phần đã tách; thêm liên kết phiếu gốc / phiếu tách
CREATE OR REPLACE FUNCTION public.app__nh_json(i delivery_invoices, p_money boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $fn$
declare lines jsonb; photos jsonb; n_mis int; n_unph int; n_unchk int; n_lines int; miss text[] := '{}'; res text; today text := public.app__nh_today();
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'sort', l.sort, 'code', l.code, 'name', l.name, 'unit', l.unit,
           'qty_invoice', l.qty_invoice, 'price', case when p_money then l.price end, 'amount', case when p_money then l.amount end,
           'qty_received', l.qty_received, 'qty_checked', l.qty_checked, 'qty', coalesce(l.qty_checked, l.qty_received),
           'check_note', l.check_note, 'checked_by', public.app__acc_name(l.checked_by), 'checked_at', l.checked_at,
           'photos', (select count(*) from public.delivery_photo_lines pl where pl.line_id = l.id),
           'split_qty', l.split_qty, 'split_to', l.split_to) order by l.sort, l.id), '[]'),
         count(*),
         count(*) filter (where i.state <> 'dang_chuyen' and (case when l.split_qty is null then l.qty_invoice is distinct from coalesce(l.qty_checked, l.qty_received)
                                 else l.qty_invoice is not null and l.qty_invoice <> (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0)) end)
                           and not (l.qty_invoice is null and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0)) = 0)),
         count(*) filter (where i.state <> 'dang_chuyen' and coalesce(l.qty_checked, l.qty_received, 0) > 0
                           and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id)),
         count(*) filter (where i.state <> 'dang_chuyen' and l.checked_at is null)
    into lines, n_lines, n_mis, n_unph, n_unchk
    from public.delivery_lines l where l.invoice_id = i.id;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'path', p.path, 'by', public.app__acc_name(p.created_by), 'at', p.created_at,
           'lines', coalesce((select jsonb_agg(pl.line_id) from public.delivery_photo_lines pl where pl.photo_id = p.id), '[]')) order by p.id), '[]')
    into photos from public.delivery_receipt_photos p where p.invoice_id = i.id;
  if i.state = 'dang_chuyen' and i.work_date < today then miss := miss || 'Chưa báo nhận hàng'::text; end if;
  if i.state = 'cho_hoa_don' then miss := miss || 'Thiếu hóa đơn'::text; end if;
  if n_unph > 0 then miss := miss || ('Thiếu ảnh ' || n_unph || ' món'); end if;
  if i.state <> 'dang_chuyen' and n_unchk > 0 then miss := miss || ('Chưa đối soát ' || n_unchk || ' món'); end if;
  res := case when i.state = 'dang_chuyen' then null when i.state = 'cho_hoa_don' then 'cho_hoa_don' when n_mis = 0 then 'du' else 'lech' end;
  return jsonb_build_object('id', i.id, 'kind', i.kind, 'state', i.state, 'result', res, 'doc_no', i.doc_no, 'branch_id', i.branch_id,
    'branch_code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = i.branch_id),
    'work_date', i.work_date, 'ship_at', i.ship_at, 'kho_name', i.kho_name, 'ref', i.ref, 'src_creator', i.src_creator, 'note', i.note,
    'total', case when p_money then i.total end,
    'created_by', public.app__acc_name(i.created_by), 'created_at', i.created_at,
    'received_by', public.app__acc_name(i.received_by), 'received_by_id', i.received_by, 'received_at', i.received_at, 'received_date', i.received_date,
    'received_report_id', i.received_report_id, 'receive_note', i.receive_note,
    'received_shift', (select r.shift from public.shift_reports r where r.id = i.received_report_id),
    'recon_by', public.app__acc_name(i.recon_by), 'recon_at', i.recon_at, 'matched_at', i.matched_at,
    'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and i.received_date = today,
    'lines', lines, 'photos', photos, 'n_lines', n_lines, 'n_mismatch', n_mis, 'n_unphoto', n_unph, 'n_unchecked', case when i.state = 'dang_chuyen' then 0 else n_unchk end,
    'missing', to_jsonb(miss), 'complete', i.state = 'da_nhan' and n_unph = 0 and n_unchk = 0,
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.name, 'mime', f.mime, 'size', f.size) order by f.id)
                       from public.delivery_invoice_files f where f.invoice_id = i.id), '[]'))
    || jsonb_build_object('deliv_path', i.deliv_path, 'deliv_note', i.deliv_note, 'deliv_by', public.app__acc_name(i.deliv_by), 'deliv_at', i.deliv_at,
         'bu_path', i.bu_path, 'bu_name', i.bu_name, 'bu_at', i.bu_at, 'has_doc', i.deliv_path is not null or i.bu_path is not null,
         'n_extra', case when i.doc_no is null then 0 else (select count(*) from public.delivery_lines l where l.invoice_id = i.id and l.qty_invoice is null and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0)) > 0) end,
         'n_fu_done', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.status <> 'cho'))
    || jsonb_build_object('split_from', i.split_from, 'split_from_doc', (select o.doc_no from public.delivery_invoices o where o.id = i.split_from),   -- tệp 210
         'split_to', (select s.id from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1),
         'split_to_doc', (select s.doc_no from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1));   -- bước 106
end $fn$;

-- ---------------------------------------------------------------- Chủ xoá phiếu: không trả đường dẫn tệp còn phiếu khác dùng
CREATE OR REPLACE FUNCTION public.app_nh_delete(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $fn$
declare a public.accounts; i public.delivery_invoices; paths jsonb;
begin
  a:=public.app__need(null);
  if coalesce(a.system_role,'')<>'chu' then raise exception 'Chỉ Chủ được xóa phiếu xuất.'; end if;
  select * into i from public.delivery_invoices where id=p_id for update;
  if i.id is null then return '[]'; end if;
  select coalesce(jsonb_agg(distinct path),'[]') into paths from (
    select path from public.delivery_invoice_files where invoice_id=p_id
    union all select path from public.delivery_receipt_photos where invoice_id=p_id
    union all select i.deliv_path union all select i.bu_path) x where coalesce(path,'')<>''
    and not exists (select 1 from public.delivery_receipt_photos o where o.path = x.path and o.invoice_id <> p_id)   -- tệp 210: tệp còn phiếu khác dùng (phiếu tách hàng thừa dùng chung ảnh) thì không xoá
    and not exists (select 1 from public.delivery_invoices o where o.id <> p_id and (o.deliv_path = x.path or o.bu_path = x.path));
  update public.delivery_lines set split_qty = null, split_to = null where split_to = p_id;   -- xoá phiếu tách: món thừa ở phiếu gốc hiện lại là thừa
  delete from public.delivery_invoices where id=p_id;
  perform public.app_log('nhap_hang_xoa_hoa_don','id='||p_id||' '||coalesce(i.doc_no,'')||' '||coalesce(i.state,''));
  return paths;
end $fn$;

-- ---------------------------------------------------------------- Xác nhận xong: báo thêm số món đã tách
CREATE OR REPLACE FUNCTION public.app_gh_recon_done(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $fn$
declare a public.accounts; i public.delivery_invoices; n int; rid bigint;
begin
  a := public.app__need('doi_soat');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy lần giao hàng.'; end if;
  if i.state = 'dang_chuyen' then raise exception 'Nhân viên chưa báo nhận hàng này.'; end if;
  if i.recon_at is not null then raise exception 'Lần giao này đã xác nhận đối soát xong.'; end if;
  select count(*) into n from public.delivery_lines where invoice_id = p_id and checked_at is null;
  if n > 0 then raise exception 'Còn % món chưa đối soát.', n; end if;
  if i.deliv_path is null and i.bu_path is null then raise exception 'Chưa có hoá đơn giao — chờ kế toán tải hoá đơn bù rồi mới xác nhận xong.'; end if;
  update public.delivery_invoices set recon_by = a.id, recon_at = public.vn_now_text() where id = p_id;
  perform public.app__nh_followups(p_id);
  rid := i.received_report_id;   -- lần giao cũ còn gắn phiếu ca
  if rid is not null and not exists (select 1 from public.delivery_invoices d where d.received_report_id = rid and d.recon_at is null) then
    insert into public.shift_report_checks(report_id, item, checked_by, checked_at) values (rid, 'nhap_hang', a.id, public.vn_now_text()) on conflict (report_id, item) do nothing;
    perform public.app__ca_auto_finish(rid, a.id);
  end if;
  perform public.app_log('hang_hoa_doi_soat_xong', 'id=' || p_id);
  return jsonb_build_object(
    'bu', (select count(*) from public.delivery_followups where invoice_id = p_id and kind = 'bu' and status = 'cho'),
    'hd_bs', (select count(*) from public.delivery_followups where invoice_id = p_id and kind = 'hd_bs' and status = 'cho'),
    'tach', (select count(*) from public.delivery_lines where invoice_id = p_id and split_qty is not null),   -- tệp 210
    'tach_id', (select s.id from public.delivery_invoices s where s.split_from = p_id order by s.id limit 1));
end $fn$;

insert into public.app_migrations(file) values ('210_hang_hoa_tach_hang_thua.sql') on conflict (file) do nothing;
