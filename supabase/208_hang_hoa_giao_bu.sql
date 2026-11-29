-- Hàng hoá — NHẬN HÀNG GIAO BÙ (anh Tiến chốt 29/11/2026).
-- Kho giao thiếu thì giao bù ở chuyến sau, viết tay thêm một dòng lên phiếu giấy — phiếu xuất trên web không có dòng đó.
-- Trước đây nhân viên chỉ ghi được thành "món ngoài phiếu" (web coi là hàng thừa, tính thêm tiền) còn món "Chờ giao bù" treo mãi.
-- Nay: tab Giao bù — nhân viên chụp ảnh, tick món kho còn nợ, ghi số; lần nhận bù GẮN VÀO PHIẾU GỐC; quản lý xác nhận trên phiếu gốc
-- (không mở lại phần đã đối soát); đủ số thì món nợ tự đóng. KHÔNG đổi tiền phải trả kho (hoá đơn gốc giữ nguyên, hàng bù không tính tiền).
-- Chạy lại nhiều lần không sao. Cần tệp 207 (lịch sử) chạy trước.

alter table public.delivery_followups add column if not exists resolved_how text;   -- 'nhan_bu' = đóng bằng nhận hàng giao bù

create table if not exists public.delivery_bu_photos (
  id bigserial primary key,
  branch_id bigint not null references public.branches(id),
  path text not null,
  created_by bigint,
  created_at text not null default public.vn_now_text()
);
create table if not exists public.delivery_bu_items (
  id bigserial primary key,
  photo_id bigint not null references public.delivery_bu_photos(id) on delete cascade,
  followup_id bigint not null references public.delivery_followups(id) on delete cascade,
  invoice_id bigint not null references public.delivery_invoices(id) on delete cascade,   -- phiếu gốc
  line_id bigint,
  qty numeric not null check (qty > 0),
  received_by bigint, received_at text not null default public.vn_now_text(), received_date text not null,
  qty_checked numeric, check_note text, checked_by bigint, checked_at text
);
create index if not exists delivery_bu_items_fu on public.delivery_bu_items(followup_id);
create index if not exists delivery_bu_items_inv on public.delivery_bu_items(invoice_id);
alter table public.delivery_bu_photos enable row level security;
alter table public.delivery_bu_items enable row level security;
revoke all on public.delivery_bu_photos, public.delivery_bu_items from anon, authenticated;

-- ---------------------------------------------------------------- lịch sử (ghi vào phiếu gốc)
create or replace function public.app__gh_ev_bu() returns trigger
language plpgsql security definer set search_path = public as $$
declare f public.delivery_followups;
begin
  if tg_op = 'DELETE' then
    select * into f from public.delivery_followups where id = old.followup_id;
    perform public.app__gh_ev(old.invoice_id, 'bu_xoa', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', old.qty));
    return old;
  end if;
  select * into f from public.delivery_followups where id = new.followup_id;
  if tg_op = 'INSERT' then
    perform public.app__gh_ev(new.invoice_id, 'bu_nhan', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', new.qty));
  elsif old.checked_at is null and new.checked_at is not null then
    perform public.app__gh_ev(new.invoice_id, 'bu_soat', jsonb_build_object('name', f.name, 'unit', f.unit, 'nv', new.qty, 'ql', new.qty_checked, 'note', new.check_note));
  elsif old.checked_at is not null and new.checked_at is null then
    perform public.app__gh_ev(new.invoice_id, 'bu_bo_soat', jsonb_build_object('name', f.name));
  end if;
  return new;
end $$;
drop trigger if exists gh_ev_bu on public.delivery_bu_items;
create trigger gh_ev_bu after insert or update or delete on public.delivery_bu_items for each row execute function public.app__gh_ev_bu();

-- ---------------------------------------------------------------- phép tính chung
-- đã nhận bù (kể cả chưa được quản lý xác nhận): để không ai nhận trùng
create or replace function public.app__gh_bu_got(p_followup bigint) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(coalesce(b.qty_checked, b.qty)), 0) from public.delivery_bu_items b where b.followup_id = p_followup
$$;
-- nhân viên chỉ thấy / nhận cho cơ sở mình làm; quản lý, kế toán thấy tất cả (giống tab Nhận hàng)
create or replace function public.app__gh_bu_branch_ok(p_branch bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)
      or not exists (select 1 from public.employee_branches eb where eb.employee_id = (public.app_account()).employee_id)
      or exists (select 1 from public.employee_branches eb where eb.employee_id = (public.app_account()).employee_id and eb.branch_id = p_branch)
$$;
-- đủ số đã XÁC NHẬN thì món nợ đóng; bỏ xác nhận làm thiếu lại thì mở
create or replace function public.app__gh_bu_sync(p_followup bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare f public.delivery_followups; ok numeric;
begin
  select * into f from public.delivery_followups where id = p_followup for update;
  if f.id is null or f.kind <> 'bu' then return false; end if;
  select coalesce(sum(b.qty_checked), 0) into ok from public.delivery_bu_items b where b.followup_id = p_followup and b.checked_at is not null;
  if f.status = 'cho' and ok >= f.qty then
    update public.delivery_followups set status = 'xong', resolved_how = 'nhan_bu', resolved_at = public.vn_now_text(), resolved_by = (public.app_account()).id where id = p_followup;
    return true;
  elsif f.status = 'xong' and coalesce(f.resolved_how, '') = 'nhan_bu' and ok < f.qty then
    update public.delivery_followups set status = 'cho', resolved_how = null, resolved_at = null, resolved_by = null where id = p_followup;
  end if;
  return f.status = 'xong' and coalesce(f.resolved_how, '') = 'nhan_bu' and ok >= f.qty;
end $$;
revoke all on function public.app__gh_bu_got(bigint), public.app__gh_bu_branch_ok(bigint), public.app__gh_bu_sync(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------- nhân viên: danh sách kho còn nợ + các lần nhận bù hôm nay
create or replace function public.app_gh_bu_inbox(p_branch bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me public.accounts := public.app_account(); t text := public.app__nh_today();
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return jsonb_build_object(
    'owed', coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'invoice_id', d.id, 'doc_no', d.doc_no, 'received_date', public.app__nh_loc_date(d, 'nhan'),
                        'branch_id', f.branch_id, 'branch_code', coalesce(b.display_code, b.code), 'name', f.name, 'unit', f.unit, 'qty', f.qty,
                        'got', public.app__gh_bu_got(f.id), 'left', f.qty - public.app__gh_bu_got(f.id), 'days', (t::date - left(f.created_at, 10)::date))
                        order by public.app__nh_loc_date(d, 'nhan'), d.id, f.id)
                      from public.delivery_followups f join public.delivery_invoices d on d.id = f.invoice_id join public.branches b on b.id = f.branch_id
                     where f.kind = 'bu' and f.status = 'cho' and f.qty - public.app__gh_bu_got(f.id) > 0
                       and (p_branch is null or f.branch_id = p_branch) and public.app__gh_bu_branch_ok(f.branch_id)), '[]'),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('photo_id', p.id, 'path', p.path, 'at', p.created_at, 'branch_id', p.branch_id, 'by', public.app__acc_name(p.created_by),
                        'items', (select jsonb_agg(jsonb_build_object('id', x.id, 'followup_id', x.followup_id, 'name', f.name, 'unit', f.unit, 'qty', x.qty,
                                    'doc_no', d.doc_no, 'checked', x.checked_at is not null) order by x.id)
                                    from public.delivery_bu_items x join public.delivery_followups f on f.id = x.followup_id join public.delivery_invoices d on d.id = x.invoice_id
                                   where x.photo_id = p.id)) order by p.id)
                      from public.delivery_bu_photos p
                     where left(p.created_at, 10) = t and (p_branch is null or p.branch_id = p_branch) and public.app__gh_bu_branch_ok(p.branch_id)
                       and exists (select 1 from public.delivery_bu_items x where x.photo_id = p.id)), '[]'),
    'my_branches', coalesce((select jsonb_agg(eb.branch_id) from public.employee_branches eb where eb.employee_id = me.employee_id), '[]'),
    'today', t, 'can_recv', coalesce(public.app_can('chot_ca'), false), 'can_recon', coalesce(public.app_can('doi_soat'), false));
end $$;

-- ---------------------------------------------------------------- nhân viên: lưu một ảnh nhận bù (1–4 món)
create or replace function public.app_gh_bu_receive(p_branch bigint, p_path text, p_items jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts; x jsonb; f public.delivery_followups; q numeric; lft numeric; pid bigint; t text := public.app__nh_today(); n int := 0; iv bigint; b public.branches; d public.delivery_invoices;
begin
  a := public.app__need('chot_ca');
  select * into b from public.branches where id = p_branch;
  if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;
  if not public.app__gh_bu_branch_ok(p_branch) then raise exception 'Bạn không làm ở cơ sở này.'; end if;
  if coalesce(p_path, '') !~ ('^gb' || p_branch || '/[^/]+$') then raise exception 'Đường dẫn ảnh không hợp lệ.'; end if;
  if jsonb_array_length(coalesce(p_items, '[]')) = 0 then raise exception 'Tick ít nhất 1 món giao bù có trong ảnh.'; end if;
  if jsonb_array_length(p_items) > 4 then raise exception 'Mỗi ảnh tối đa 4 món — chụp ảnh khác cho các món còn lại.'; end if;
  if (select count(distinct y ->> 'followup_id') from jsonb_array_elements(p_items) y) <> jsonb_array_length(p_items) then raise exception 'Một món chỉ ghi một lần trong mỗi ảnh.'; end if;
  insert into public.delivery_bu_photos(branch_id, path, created_by) values (p_branch, p_path, a.id) returning id into pid;
  for x in select * from jsonb_array_elements(p_items) loop
    select * into f from public.delivery_followups where id = nullif(x ->> 'followup_id', '')::bigint for update;
    if f.id is null or f.kind <> 'bu' or f.status <> 'cho' then raise exception 'Món này không còn chờ giao bù — tải lại trang.'; end if;
    if f.branch_id <> p_branch then raise exception 'Món "%" là của cơ sở khác.', f.name; end if;
    q := nullif(x ->> 'qty', '')::numeric;
    if q is null or q <= 0 then raise exception 'Nhập số nhận được cho "%".', f.name; end if;
    lft := f.qty - public.app__gh_bu_got(f.id);
    if q > lft then raise exception '"%": kho chỉ còn nợ % — không nhận quá số còn nợ (kho giao dư thì ghi món ngoài phiếu ở chuyến hàng mới).', f.name, trim(to_char(lft, 'FM999999990.###')); end if;
    insert into public.delivery_bu_items(photo_id, followup_id, invoice_id, line_id, qty, received_by, received_date) values (pid, f.id, f.invoice_id, f.line_id, q, a.id, t);
    n := n + 1;
  end loop;
  for iv in select distinct invoice_id from public.delivery_bu_items where photo_id = pid loop
    select * into d from public.delivery_invoices where id = iv;
    perform public.app__nh_notify(p_branch, 'Đã nhận hàng giao bù · ' || coalesce(b.display_code, b.code),
      public.app__acc_name(a.id) || ' nhận hàng giao bù của phiếu ' || coalesce(d.doc_no, '(chưa có số)') || ' — chờ quản lý xác nhận.', '/hang-hoa/doi-soat?xem=' || iv, true, false);
  end loop;
  perform public.app_log('hang_hoa_nhan_bu', 'ảnh=' || pid || ' ' || n || ' món');
  return pid;
end $$;

-- nhân viên / quản lý: xoá một ảnh nhận bù (trong ngày, chưa món nào được xác nhận) — trả đường dẫn để web xoá tệp
create or replace function public.app_gh_bu_del(p_photo bigint) returns text
language plpgsql security definer set search_path = public as $$
declare p public.delivery_bu_photos;
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into p from public.delivery_bu_photos where id = p_photo for update;
  if p.id is null then return null; end if;
  if not public.app__gh_bu_branch_ok(p.branch_id) then raise exception 'Bạn không làm ở cơ sở này.'; end if;
  if exists (select 1 from public.delivery_bu_items where photo_id = p_photo and checked_at is not null) then raise exception 'Quản lý đã xác nhận hàng giao bù này — quản lý bấm Bỏ trước rồi mới xoá.'; end if;
  if left(p.created_at, 10) <> public.app__nh_today() and not coalesce(public.app_can('doi_soat'), false) then raise exception 'Chỉ xoá được lần nhận giao bù trong ngày nhận.'; end if;
  delete from public.delivery_bu_photos where id = p_photo;
  perform public.app_log('hang_hoa_xoa_nhan_bu', 'ảnh=' || p_photo);
  return p.path;
end $$;

-- ---------------------------------------------------------------- quản lý: xác nhận / bỏ xác nhận từng món bù
create or replace function public.app_gh_bu_check(p_item bigint, p_qty numeric, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups; q numeric; nt text := nullif(trim(coalesce(p_note, '')), ''); others numeric; b public.branches; closed boolean;
begin
  a := public.app__need('doi_soat');
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then raise exception 'Không tìm thấy lần nhận giao bù.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.'; end if;
  if p_qty is not null and p_qty < 0 then raise exception 'Số lượng không được âm.'; end if;
  q := coalesce(p_qty, it.qty);
  if q <> it.qty and nt is null then raise exception 'Số khác với nhân viên báo — ghi chú lý do.'; end if;
  select coalesce(sum(coalesce(x.qty_checked, x.qty)), 0) into others from public.delivery_bu_items x where x.followup_id = f.id and x.id <> it.id;
  if q > f.qty - others then raise exception 'Kho chỉ còn nợ % — không ghi quá số còn nợ.', trim(to_char(f.qty - others, 'FM999999990.###')); end if;
  update public.delivery_bu_items set qty_checked = q, check_note = nt, checked_by = a.id, checked_at = public.vn_now_text() where id = p_item;
  if q <> it.qty and it.received_by is not null then
    select * into b from public.branches where id = f.branch_id;
    perform public.app__notify(it.received_by, 'Đếm sai khi nhận hàng giao bù · ' || coalesce(b.display_code, b.code),
      f.name || ': bạn báo ' || trim(to_char(it.qty, 'FM999999990.###')) || ', quản lý đếm lại ' || trim(to_char(q, 'FM999999990.###')) || coalesce(' ' || f.unit, '') || '. Ghi chú: ' || nt,
      '/hang-hoa/giao-bu?cn=' || f.branch_id);
  end if;
  closed := public.app__gh_bu_sync(f.id);
  return jsonb_build_object('qty', q, 'closed', closed);
end $$;

create or replace function public.app_gh_bu_uncheck(p_item bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; it public.delivery_bu_items; f public.delivery_followups;
begin
  a := public.app__need('doi_soat');
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then return; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.'; end if;
  update public.delivery_bu_items set qty_checked = null, check_note = null, checked_by = null, checked_at = null where id = p_item;
  perform public.app__gh_bu_sync(f.id);
end $$;

-- ---------------------------------------------------------------- phần giao bù của một phiếu gốc (trang phiếu)
create or replace function public.app_gh_bu_of(p_invoice bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'line_id', f.line_id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'status', f.status, 'how', f.resolved_how,
                     'got', public.app__gh_bu_got(f.id),
                     'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'qty', x.qty, 'qty_checked', x.qty_checked, 'check_note', x.check_note,
                                  'checked_at', x.checked_at, 'checked_by', public.app__acc_name(x.checked_by), 'received_by', public.app__acc_name(x.received_by),
                                  'received_at', x.received_at, 'path', p.path) order by x.id)
                                  from public.delivery_bu_items x join public.delivery_bu_photos p on p.id = x.photo_id where x.followup_id = f.id), '[]')) order by f.id)
                    from public.delivery_followups f where f.invoice_id = p_invoice and f.kind = 'bu'), '[]');
end $$;

-- quản lý: các phiếu gốc có hàng giao bù chờ xác nhận (hiện lại ở Đối soát › Chờ đối soát)
create or replace function public.app_gh_bu_pending() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m boolean;
begin
  if not coalesce(public.app_can('doi_soat'), false) then return '[]'; end if;
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(public.app__nh_json(i, m) || jsonb_build_object('bu_wait',
                      (select count(*) from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null),
                      'bu_at', (select min(x.received_at) from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null)) order by i.id)
                    from public.delivery_invoices i
                   where exists (select 1 from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null)), '[]');
end $$;

-- ---------------------------------------------------------------- các hàm cũ: chặn khi đã có lần nhận bù
create or replace function public.app_gh_recon_reopen(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices;
begin
  a := public.app__need('doi_soat');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then
    raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước rồi mới mở lại.';   -- tệp 208
  end if;
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của lần giao này — kế toán Hoàn tác ở tab Kiểm soát trước rồi mới mở lại.';
  end if;
  update public.delivery_invoices set recon_by = null, recon_at = null where id = p_id;
  delete from public.delivery_followups where invoice_id = p_id and status = 'cho';
  delete from public.shift_report_checks where report_id = i.received_report_id and item = 'nhap_hang';
  perform public.app_log('hang_hoa_mo_lai_doi_soat', 'id=' || p_id);
end $$;

create or replace function public.app_gh_fu_resolve(p_id bigint, p_line bigint, p_ref text, p_amount bigint, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups; l public.delivery_lines; i public.delivery_invoices; t text := public.app__nh_today();
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null then raise exception 'Không tìm thấy.'; end if;
  if f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  if f.kind = 'bu' then
    if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
      raise exception 'Món này đã có lần nhận hàng giao bù — quản lý xác nhận ở phiếu gốc (hoặc xoá lần nhận bù) trước.';   -- tệp 208
    end if;
    select * into l from public.delivery_lines where id = p_line for update;
    select * into i from public.delivery_invoices where id = l.invoice_id;
    if l.id is null or i.branch_id <> f.branch_id or i.doc_no is null then raise exception 'Chọn dòng hàng giao bù trong phiếu xuất của cùng cơ sở.'; end if;
    if l.bu_followup_id is not null then raise exception 'Dòng này đã được dùng cho món giao bù khác.'; end if;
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
end $$;

create or replace function public.app_gh_fu_cancel(p_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'Ghi lý do huỷ.'; end if;
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — quản lý xác nhận ở phiếu gốc (hoặc xoá lần nhận bù) trước.';   -- tệp 208
  end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $$;

create or replace function public.app_gh_fu_undo(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status = 'cho' then return; end if;
  if coalesce(f.resolved_how, '') = 'nhan_bu' then
    raise exception 'Món này đóng bằng nhận hàng giao bù — quản lý bấm Bỏ ở phần giao bù của phiếu gốc để mở lại.';   -- tệp 208
  end if;
  if f.resolved_month is not null and public.app__fin_locked(f.branch_id, f.resolved_month || '-01') then raise exception 'Tháng này đã chốt.'; end if;
  update public.delivery_lines set bu_followup_id = null where bu_followup_id = f.id;
  update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null,
         resolved_at = null, resolved_by = null where id = p_id;
end $$;

-- Kiểm soát: thêm thông tin nhận bù vào từng món
create or replace function public.app__gh_fu_json(f public.delivery_followups) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', f.id, 'branch_id', f.branch_id, 'invoice_id', f.invoice_id, 'line_id', f.line_id, 'kind', f.kind, 'name', f.name, 'unit', f.unit,
    'qty', f.qty, 'price', case when public.app__nh_money() then f.price end, 'amount', case when public.app__nh_money() then f.amount end,
    'status', f.status, 'note', f.note, 'created_at', f.created_at, 'resolved_at', f.resolved_at, 'resolved_by', public.app__acc_name(f.resolved_by),
    'resolved_ref', f.resolved_ref, 'resolved_amount', case when public.app__nh_money() then f.resolved_amount end, 'resolved_month', f.resolved_month,
    'resolved_doc', (select d.doc_no from public.delivery_invoices d where d.id = f.resolved_invoice_id),
    'doc_no', d.doc_no, 'work_date', d.work_date,
    'received_date', public.app__nh_loc_date(d, 'nhan'), 'recon_date', coalesce(left(d.recon_at, 10), left(f.created_at, 10)),
    'extra', (select l.qty_invoice is null from public.delivery_lines l where l.id = f.line_id),
    'days', (public.app__nh_today()::date - left(f.created_at, 10)::date))
    || jsonb_build_object('how', f.resolved_how, 'bu_got', public.app__gh_bu_got(f.id),   -- tệp 208
         'bu_wait', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is null),
         'bu_at', (select max(x.received_at) from public.delivery_bu_items x where x.followup_id = f.id),
         'bu_by', (select public.app__acc_name(x.received_by) from public.delivery_bu_items x where x.followup_id = f.id order by x.id desc limit 1))
  from (select 1) one left join public.delivery_invoices d on d.id = f.invoice_id
$$;

-- ---------------------------------------------------------------- kho tệp: ảnh nhận bù nằm ở hoa-don/gb<cơ sở>/<tệp>
create or replace function public.app__storage_gb_upload(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(p_name, '') ~ '^gb[0-9]+/[^/]+$'
     and (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false))
     and exists (select 1 from public.branches b where b.id = (regexp_match(p_name, '^gb([0-9]+)/'))[1]::bigint)
     and public.app__gh_bu_branch_ok((regexp_match(p_name, '^gb([0-9]+)/'))[1]::bigint)
$$;
revoke all on function public.app__storage_gb_upload(text) from public, anon;
grant execute on function public.app__storage_gb_upload(text) to authenticated;

drop policy if exists hoa_don_them on storage.objects;
create policy hoa_don_them on storage.objects for insert to authenticated
  with check (bucket_id = 'hoa-don' and (public.app__storage_hd_upload(name) or public.app__storage_gb_upload(name)));
drop policy if exists hoa_don_xoa on storage.objects;
create policy hoa_don_xoa on storage.objects for delete to authenticated
  using (bucket_id = 'hoa-don' and (
    (name ~ '^hd[0-9]+/' and public.app_can('ke_toan'))
    or (name ~ '^(nhan|gh)[0-9]+/' and (owner_id = auth.uid()::text or public.app_can('doi_soat')
      or public.app_can('ke_toan') or public.app__storage_hd_upload(name)))
    or (name ~ '^gb[0-9]+/' and (owner_id = auth.uid()::text or public.app_can('doi_soat') or public.app__storage_gb_upload(name)))
  ));

revoke all on function public.app_gh_bu_inbox(bigint), public.app_gh_bu_receive(bigint, text, jsonb), public.app_gh_bu_del(bigint),
  public.app_gh_bu_check(bigint, numeric, text), public.app_gh_bu_uncheck(bigint), public.app_gh_bu_of(bigint), public.app_gh_bu_pending() from public, anon;
grant execute on function public.app_gh_bu_inbox(bigint), public.app_gh_bu_receive(bigint, text, jsonb), public.app_gh_bu_del(bigint),
  public.app_gh_bu_check(bigint, numeric, text), public.app_gh_bu_uncheck(bigint), public.app_gh_bu_of(bigint), public.app_gh_bu_pending() to authenticated;

insert into public.app_migrations(file) values ('208_hang_hoa_giao_bu.sql') on conflict (file) do nothing;
