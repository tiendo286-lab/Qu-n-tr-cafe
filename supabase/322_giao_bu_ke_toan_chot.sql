-- 322_giao_bu_ke_toan_chot.sql — Hàng giao bù: kế toán chốt số cuối (anh Tiến chốt 18/12/2026; thiết kế tai_lieu/superpowers/specs/2026-12-18-giao-bu-ke-toan-chot-design.md)
--  Trước: quản lý bấm Đúng / ghi số khác là trừ nợ kho luôn. Nay giống hàng thường (tệp 318): số quản lý chỉ là đề xuất,
--  kế toán chốt từng lần nhận bù (theo nhân viên / theo quản lý / số khác có ghi chú) — chỉ số kế toán chốt mới trừ phần kho còn nợ.
--  Quyền theo bước: nhân viên xoá lần nhận tới khi quản lý xác nhận (như cũ); quản lý bỏ / sửa tới khi kế toán chốt;
--  kế toán bỏ chốt tới khi tích "Đã nhập kho IVT" ở phiếu gốc. Nhân viên được báo khi số kế toán chốt khác số mình ghi.
-- Chạy lại nhiều lần không sao. Không đổi tiền, trả kho, Kiểm soát. 18/12: trên máy chủ chưa có lần nhận bù nào (không có dữ liệu cũ phải chuyển).

do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'delivery_bu_items' and column_name = 'kt_at') then
    alter table public.delivery_bu_items add column kt_qty numeric, add column kt_note text, add column kt_by bigint, add column kt_at text;
    -- lần nhận quản lý đã xác nhận trước tệp này đã trừ nợ theo luật cũ → coi như kế toán đã chốt (chỉ chạy một lần, lúc thêm cột)
    perform set_config('app.gh_bu_link', '1', true);
    update public.delivery_bu_items set kt_qty = qty_checked, kt_at = checked_at where checked_at is not null;
    perform set_config('app.gh_bu_link', '', true);
  end if;
end $$;

-- ---------------------------------------------------------------- 1. phần kho còn nợ tính theo số kế toán chốt
-- đã nhận (chặn nhận quá số nợ): số mới nhất của từng lần — kế toán chốt → quản lý thấy → nhân viên ghi
create or replace function public.app__gh_bu_got(p_followup bigint) returns numeric
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(sum(coalesce(b.kt_qty, b.qty_checked, b.qty)), 0) from public.delivery_bu_items b where b.followup_id = p_followup
$function$;

-- món thiếu xong khi tổng số KẾ TOÁN CHỐT đủ (trước: tổng số quản lý xác nhận)
create or replace function public.app__gh_bu_sync(p_followup bigint) returns boolean
language plpgsql security definer set search_path to 'public' as $function$
declare f public.delivery_followups; ok numeric;
begin
  select * into f from public.delivery_followups where id = p_followup for update;
  if f.id is null or f.kind <> 'bu' then return false; end if;
  select coalesce(sum(b.kt_qty), 0) into ok from public.delivery_bu_items b where b.followup_id = p_followup and b.kt_at is not null;
  if f.status = 'cho' and ok >= f.qty then
    update public.delivery_followups set status = 'xong', resolved_how = 'nhan_bu', resolved_at = public.vn_now_text(), resolved_by = (public.app_account()).id where id = p_followup;
    return true;
  elsif f.status = 'xong' and coalesce(f.resolved_how, '') = 'nhan_bu' and ok < f.qty then
    update public.delivery_followups set status = 'cho', resolved_how = null, resolved_at = null, resolved_by = null where id = p_followup;
  end if;
  return f.status = 'xong' and coalesce(f.resolved_how, '') = 'nhan_bu' and ok >= f.qty;
end $function$;

-- ---------------------------------------------------------------- 2. quản lý xác nhận / bỏ: chặn khi kế toán đã chốt; không báo nhân viên nữa (báo khi kế toán chốt)
create or replace function public.app_gh_bu_check(p_item bigint, p_qty numeric, p_note text) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups; q numeric; nt text := nullif(trim(coalesce(p_note, '')), ''); others numeric; closed boolean;
begin
  a := public.app__need('doi_soat');
  perform public.app__hh_cs_need((select f2.branch_id from public.delivery_bu_items x2 join public.delivery_followups f2 on f2.id = x2.followup_id where x2.id = p_item));   -- tệp 265 (a4.29)
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then raise exception 'Không tìm thấy lần nhận giao bù.'; end if;
  if it.kt_at is not null then raise exception 'Kế toán đã chốt lần giao bù này — nhờ kế toán bỏ chốt trước rồi quản lý mới sửa được.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.'; end if;
  if p_qty is not null and (p_qty < 0 or p_qty = 'NaN'::numeric) then raise exception 'Số lượng không được âm.'; end if;
  q := coalesce(p_qty, it.qty);
  if q <> it.qty and nt is null then raise exception 'Số khác với nhân viên báo — ghi chú lý do.'; end if;
  select coalesce(sum(coalesce(x.kt_qty, x.qty_checked, x.qty)), 0) into others from public.delivery_bu_items x where x.followup_id = f.id and x.id <> it.id;
  if q > f.qty - others then raise exception 'Kho chỉ còn nợ % — không ghi quá số còn nợ.', public.app__gh_so(f.qty - others); end if;
  update public.delivery_bu_items set qty_checked = q, check_note = nt, checked_by = a.id, checked_at = public.vn_now_text() where id = p_item;
  closed := public.app__gh_bu_sync(f.id);
  return jsonb_build_object('qty', q, 'closed', closed);
end $function$;

create or replace function public.app_gh_bu_uncheck(p_item bigint) returns void
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups;
begin
  a := public.app__need('doi_soat');
  perform public.app__hh_cs_need((select f2.branch_id from public.delivery_bu_items x2 join public.delivery_followups f2 on f2.id = x2.followup_id where x2.id = p_item));   -- tệp 265 (a4.29)
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then return; end if;
  if it.kt_at is not null then raise exception 'Kế toán đã chốt lần giao bù này — nhờ kế toán bỏ chốt trước rồi quản lý mới bỏ xác nhận được.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.'; end if;
  update public.delivery_bu_items set qty_checked = null, check_note = null, checked_by = null, checked_at = null where id = p_item;
  perform public.app__gh_bu_sync(f.id);
end $function$;

-- ---------------------------------------------------------------- 3. kế toán chốt / bỏ chốt từng lần nhận bù
create or replace function public.app_gh_bu_kt_chon(p_item bigint, p_qty numeric, p_note text, p_bo boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups; i public.delivery_invoices; b public.branches;
        q numeric; others numeric; nt text := nullif(trim(coalesce(p_note, '')), ''); closed boolean;
begin
  a := public.app__need('ke_toan');
  -- khoá: lần nhận → món thiếu → phiếu gốc (cùng thứ tự với quản lý xác nhận; phiếu gốc khoá để không lọt lúc đang tích Nhập kho IVT)
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then raise exception 'Không tìm thấy lần nhận giao bù — tải lại trang.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  select * into i from public.delivery_invoices where id = it.invoice_id for update;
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

-- lần nhận bù đã kế toán chốt: không xoá được bằng bất kỳ đường nào (mở lại phiếu hàng thừa, gỡ phần bù, xoá ảnh, xoá phiếu)
create or replace function public.app__gh_bu_link_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare f public.delivery_followups; d public.delivery_invoices;
begin
  if tg_op = 'DELETE' and old.kt_at is not null then
    select * into f from public.delivery_followups where id = old.followup_id;
    select * into d from public.delivery_invoices where id = old.invoice_id;
    raise exception 'Kế toán đã chốt số hàng giao bù % của phiếu % — kế toán bỏ chốt trước (trang Hàng hoá, dòng Hàng thiếu).', coalesce(f.name, ''), coalesce(d.doc_no, '#' || old.invoice_id);
  end if;
  if old.src_line_id is not null and coalesce(current_setting('app.gh_bu_link', true), '') <> '1' then
    raise exception 'Hàng bù này được tính từ hàng thừa của lần nhận khác — mở lại đối soát lần nhận đó để sửa.';
  end if;
  return coalesce(new, old);
end $function$;

-- ---------------------------------------------------------------- 4. dữ liệu cho trang Hàng hoá: từng lần nhận bù của một món thiếu
create or replace function public.app__gh_bu_items(p_followup bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nv', x.qty, 'ql', x.qty_checked, 'ql_note', x.check_note, 'ql_by', public.app__acc_name(x.checked_by), 'ql_at', x.checked_at,
           'kt', x.kt_qty, 'kt_note', x.kt_note, 'kt_by', public.app__acc_name(x.kt_by), 'kt_at', x.kt_at,
           'by', public.app__acc_name(x.received_by), 'at', x.received_at, 'path', p.path, 'tu_thua', x.src_line_id is not null) order by x.id), '[]')
    from public.delivery_bu_items x left join public.delivery_bu_photos p on p.id = x.photo_id where x.followup_id = p_followup
$function$;

-- món thiếu còn chờ: thêm cho_kt + từng lần nhận (items); món đã nhận bù đủ: bu_da (bản đang chạy sau tệp 321, chỉ đổi mục thieu)
create or replace function public.app__nh_json(i delivery_invoices, p_money boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare lines jsonb; photos jsonb; n_mis int; n_unph int; n_unchk int; n_lines int; miss text[] := '{}'; res text; today text := public.app__nh_today();
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'sort', l.sort, 'code', l.code, 'name', l.name, 'unit', l.unit,
           'qty_invoice', l.qty_invoice, 'price', case when p_money then l.price end, 'amount', case when p_money then l.amount end,
           'qty_received', l.qty_received, 'qty_checked', l.qty_checked, 'qty', coalesce(l.qty_checked, l.qty_received),
           'check_note', l.check_note, 'checked_by', public.app__acc_name(l.checked_by), 'checked_at', l.checked_at,
           'photos', (select count(*) from public.delivery_photo_lines pl where pl.line_id = l.id),
           'split_qty', l.split_qty, 'split_to', l.split_to, 'doi_tu', l.doi_tu, 'qty_plan', l.qty_plan, 'qty_truoc', l.qty_truoc, 'qty_truoc_nhan', l.qty_truoc_nhan,   -- tệp 271
           
           'kt_checked_at', l.kt_checked_at, 'kt_checked_by', public.app__acc_name(l.kt_checked_by), 'kt_qty', l.kt_qty, 'kt_note', l.kt_note, 'ql_qty', l.ql_qty, 'ql_note', l.ql_note) order by l.sort, l.id), '[]'),   -- tệp 223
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
  if i.cu_at is not null then n_unph := 0; end if;   -- tệp 292: phiếu cũ nhập bù không có ảnh nhận hàng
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
    'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and not exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.checked_at is not null),   -- tệp 318: nhân viên sửa tới khi quản lý soát món đầu
    'lines', lines, 'photos', photos, 'n_lines', n_lines, 'n_mismatch', n_mis, 'n_unphoto', n_unph, 'n_unchecked', case when i.state = 'dang_chuyen' then 0 else n_unchk end,
    'missing', to_jsonb(miss), 'complete', i.state = 'da_nhan' and n_unph = 0 and n_unchk = 0,
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.name, 'mime', f.mime, 'size', f.size) order by f.id)
                       from public.delivery_invoice_files f where f.invoice_id = i.id and coalesce(p_money, false)), '[]'))
    || jsonb_build_object('deliv_path', i.deliv_path, 'deliv_note', i.deliv_note, 'deliv_by', public.app__acc_name(i.deliv_by), 'deliv_at', i.deliv_at,
         'bu_path', i.bu_path, 'bu_name', i.bu_name, 'bu_at', i.bu_at, 'has_doc', i.deliv_path is not null or i.bu_path is not null,
         'n_extra', case when i.doc_no is null then 0 else (select count(*) from public.delivery_lines l where l.invoice_id = i.id and l.qty_invoice is null and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0)) > 0) end,
         'n_fu_done', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.status <> 'cho'))
    || jsonb_build_object('split_from', i.split_from, 'split_from_doc', (select o.doc_no from public.delivery_invoices o where o.id = i.split_from),   -- tệp 211
         'split_to', (select s.id from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1),
         'split_to_doc', (select s.doc_no from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1))
    || jsonb_build_object('kt_at', i.kt_at, 'kt_by', public.app__acc_name(i.kt_by))
    || jsonb_build_object('sua_at', i.sua_at, 'ivt_at', i.ivt_at, 'ivt_by', public.app__acc_name(i.ivt_by), 'ivt_tu_dong', i.ivt_at is not null and i.ivt_by is null,   -- tệp 318
         'kt_bat_dau', i.kt_at is not null or exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.kt_checked_at is not null),
         'thieu', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'got', public.app__gh_bu_got(f.id),
                    'cho_ql', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is null),
                    'cho_kt', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is not null and x.kt_at is null),   -- tệp 322
                    'items', public.app__gh_bu_items(f.id)) order by f.id)
                  from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho'), '[]'),
         'bu_da', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'items', public.app__gh_bu_items(f.id)) order by f.id)   -- tệp 322: món đã nhận bù đủ (kế toán bỏ chốt được tới khi tích Nhập kho IVT)
                  from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'xong' and f.resolved_how = 'nhan_bu'), '[]'))
    || jsonb_build_object('cu_at', i.cu_at, 'tt_tick', case when p_money then exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) end,
          'tt_tra', case when p_money then public.app__hh_tra(i.id) end)   -- tệp 292
    || jsonb_build_object('plan_at', i.plan_at, 'plan_by', public.app__acc_name(i.plan_by), 'plan_note', i.plan_note,   -- tệp 271
         'truoc_at', i.truoc_at, 'truoc_by', public.app__acc_name(i.truoc_by), 'truoc_recv_at', i.truoc_recv_at, 'truoc_recv_by', public.app__acc_name(i.truoc_recv_by));   -- tệp 223: kế toán đối soát xong
end $function$;

-- trang phiếu (khung giao bù của quản lý): thêm số kế toán chốt từng lần nhận
create or replace function public.app_gh_bu_of(p_invoice bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'line_id', f.line_id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'status', f.status, 'how', f.resolved_how,
                     'got', public.app__gh_bu_got(f.id),
                     'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'ma', public.app__gh_bu_ma(x), 'can_ma', public.app__gh_bu_ma(x) and public.app__hh_is_chu(), 'tu_thua', x.src_line_id is not null,
                                  'src', (select sl.invoice_id from public.delivery_lines sl where sl.id = x.src_line_id), 'qty', x.qty, 'qty_checked', x.qty_checked, 'check_note', x.check_note,
                                  'checked_at', x.checked_at, 'checked_by', public.app__acc_name(x.checked_by), 'received_by', public.app__acc_name(x.received_by),
                                  'kt_qty', x.kt_qty, 'kt_note', x.kt_note, 'kt_by', public.app__acc_name(x.kt_by), 'kt_at', x.kt_at,   -- tệp 322
                                  'received_at', x.received_at, 'path', p.path) order by x.id)
                                  from public.delivery_bu_items x join public.delivery_bu_photos p on p.id = x.photo_id where x.followup_id = f.id), '[]')) order by f.id)
                    from public.delivery_followups f where f.invoice_id = p_invoice and f.kind = 'bu'), '[]');
end $function$;

-- ---------------------------------------------------------------- quyền gọi
revoke all on function public.app__gh_bu_got(bigint), public.app__gh_bu_sync(bigint), public.app__gh_bu_link_guard(), public.app__gh_bu_items(bigint),
  public.app__nh_json(public.delivery_invoices, boolean) from public, anon, authenticated;
revoke all on function public.app_gh_bu_check(bigint, numeric, text), public.app_gh_bu_uncheck(bigint), public.app_gh_bu_kt_chon(bigint, numeric, text, boolean),
  public.app_gh_bu_of(bigint) from public, anon;
grant execute on function public.app_gh_bu_check(bigint, numeric, text), public.app_gh_bu_uncheck(bigint), public.app_gh_bu_kt_chon(bigint, numeric, text, boolean),
  public.app_gh_bu_of(bigint) to authenticated;

insert into public.app_migrations(file) values ('322_giao_bu_ke_toan_chot.sql') on conflict (file) do nothing;
