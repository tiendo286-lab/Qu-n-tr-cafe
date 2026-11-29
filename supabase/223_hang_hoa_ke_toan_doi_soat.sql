-- Hàng hoá một trang — đợt 2: bước "Kế toán đối soát" (anh Tiến duyệt mẫu 30/11/2026).
--  * Sau khi quản lý đối soát xong (và lần nhận đã có hoá đơn kho), kế toán xem ảnh, bấm khớp TỪNG MÓN (giống quản lý) rồi bấm
--    "Kế toán đối soát xong". Lần nhận chỉ thành Xong sau bước này. Kế toán bấm "Mở lại" được (quyền Kế toán).
--  * Kế toán đã đối soát xong → khoá: không mở lại đối soát quản lý, không sửa số, không ghép / bỏ ghép, không xoá phiếu (máy chủ chặn
--    bằng trigger). Nhận hàng giao bù / xử lý món chờ ở Kiểm soát vẫn làm được (không đổi phiếu gốc).
--  * Phiếu tách từ hàng thừa (tệp 211) không cần bước này (ảnh là của phiếu gốc) — xong khi đã ghép hoá đơn kho.
--  * Lần nhận đã đối soát xong TRƯỚC khi chạy tệp này (quy trình cũ) coi như kế toán đã đối soát (chỉ làm 1 lần, lúc chạy lần đầu).
--  Chạy lại nhiều lần không lỗi.

alter table public.delivery_invoices add column if not exists kt_at text;
alter table public.delivery_invoices add column if not exists kt_by bigint;
alter table public.delivery_lines add column if not exists kt_checked_at text;
alter table public.delivery_lines add column if not exists kt_checked_by bigint;

-- ---------------------------------------------------------------- lần nhận cũ (đã đối soát theo quy trình cũ): coi như kế toán đã đối soát — chỉ lần chạy đầu
do $$
begin
  if not exists (select 1 from public.app_migrations where file = '223_hang_hoa_ke_toan_doi_soat.sql') then
    update public.delivery_invoices set kt_at = recon_at, kt_by = recon_by
     where recon_at is not null and doc_no is not null and split_from is null and kt_at is null;
  end if;
end $$;

-- ---------------------------------------------------------------- lần nhận đang chờ kế toán đối soát (một lần nhận phải có hoá đơn kho + quản lý đã xong)
create or replace function public.app__gh_kt_ready(i public.delivery_invoices) returns boolean
language sql stable security definer set search_path = public as $$
  select i.id is not null and i.recon_at is not null and i.doc_no is not null and i.split_from is null and i.kt_at is null
$$;

-- kế toán bấm khớp ảnh một món
create or replace function public.app_gh_kt_check(p_line bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices;
begin
  a := public.app__need('ke_toan');
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then raise exception 'Không tìm thấy món hàng.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id;
  if i.recon_at is null then raise exception 'Quản lý chưa đối soát xong lần nhận này.'; end if;
  if i.doc_no is null then raise exception 'Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.'; end if;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — bấm Mở lại trước khi sửa.'; end if;
  if i.split_from is not null then raise exception 'Phiếu hàng thừa không cần kế toán đối soát.'; end if;
  update public.delivery_lines set kt_checked_at = public.vn_now_text(), kt_checked_by = a.id where id = p_line;
  perform public.app__gh_ev(i.id, 'kt_soat', jsonb_build_object('name', l.name, 'unit', l.unit, 'sl', coalesce(l.qty_checked, l.qty_received)));
  return jsonb_build_object('ok', true, 'left', (select count(*) from public.delivery_lines x where x.invoice_id = i.id and x.kt_checked_at is null
                                                   and (x.qty_invoice is not null or coalesce(x.qty_checked, x.qty_received, 0) > 0)));
end $$;

-- kế toán bỏ dấu khớp một món
create or replace function public.app_gh_kt_uncheck(p_line bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices;
begin
  a := public.app__need('ke_toan');
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then raise exception 'Không tìm thấy món hàng.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — bấm Mở lại trước khi sửa.'; end if;
  if l.kt_checked_at is null then return jsonb_build_object('ok', true); end if;
  update public.delivery_lines set kt_checked_at = null, kt_checked_by = null where id = p_line;
  perform public.app__gh_ev(i.id, 'kt_bo_soat', jsonb_build_object('name', l.name));
  return jsonb_build_object('ok', true);
end $$;

-- kế toán đối soát xong: mọi món (có trên hoá đơn hoặc nhận > 0) đã khớp ảnh
create or replace function public.app_gh_kt_done(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; n int;
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy lần nhận.'; end if;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này.'; end if;
  if i.split_from is not null then raise exception 'Phiếu hàng thừa không cần kế toán đối soát.'; end if;
  if i.recon_at is null then raise exception 'Quản lý chưa đối soát xong lần nhận này.'; end if;
  if i.doc_no is null then raise exception 'Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.'; end if;
  select count(*) into n from public.delivery_lines x where x.invoice_id = p_id and x.kt_checked_at is null
     and (x.qty_invoice is not null or coalesce(x.qty_checked, x.qty_received, 0) > 0);
  if n > 0 then raise exception 'Còn % món chưa xem ảnh. Bấm "Xem ảnh" từng món cho khớp.', n; end if;
  perform set_config('app.gh_kt', '1', true);
  update public.delivery_invoices set kt_at = public.vn_now_text(), kt_by = a.id where id = p_id;
  perform set_config('app.gh_kt', '', true);
  perform public.app__gh_ev(p_id, 'kt_xong', '{}');
  perform public.app_log('hang_hoa_kt_doi_soat', 'id=' || p_id);
  return jsonb_build_object('ok', true);
end $$;

-- kế toán mở lại bước của mình (dấu khớp từng món giữ nguyên)
create or replace function public.app_gh_kt_reopen(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices;
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.kt_at is null then raise exception 'Lần nhận này kế toán chưa đối soát xong.'; end if;
  if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của lần nhận này đã chốt — không mở lại được.'; end if;
  perform set_config('app.gh_kt', '1', true);
  update public.delivery_invoices set kt_at = null, kt_by = null where id = p_id;
  perform set_config('app.gh_kt', '', true);
  perform public.app__gh_ev(p_id, 'kt_mo_lai', '{}');
  perform public.app_log('hang_hoa_kt_mo_lai', 'id=' || p_id);
  return jsonb_build_object('ok', true);
end $$;

-- danh sách chờ kế toán đối soát (mọi ngày) — để "Việc của tôi" của kế toán không sót lần nhận ngoài khoảng ngày đang lọc
create or replace function public.app_gh_kt_todo(p_branch bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need('ke_toan');
  return coalesce((select jsonb_agg(public.app__nh_json(i, true) order by i.recon_at, i.id) from public.delivery_invoices i
                    where (p_branch is null or i.branch_id = p_branch)
                      and ((public.app__gh_kt_ready(i)) or (i.recon_at is not null and i.doc_no is null and i.split_from is null and i.kt_at is null))), '[]');
end $$;

-- ---------------------------------------------------------------- khoá: kế toán đã đối soát xong thì không đổi phiếu / số
create or replace function public.app__gh_kt_lock_inv() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — kế toán bấm Mở lại trước rồi mới xoá.'; end if;
    return old;
  end if;
  if old.kt_at is not null and coalesce(current_setting('app.gh_kt', true), '') <> '1'
     and (new.recon_at is distinct from old.recon_at or new.doc_no is distinct from old.doc_no or new.matched_at is distinct from old.matched_at
          or new.total is distinct from old.total or new.state is distinct from old.state or new.branch_id is distinct from old.branch_id) then
    raise exception 'Kế toán đã đối soát xong lần nhận này — kế toán bấm Mở lại trước khi sửa.';
  end if;
  return new;
end $$;
drop trigger if exists gh_kt_lock_inv on public.delivery_invoices;
create trigger gh_kt_lock_inv before update or delete on public.delivery_invoices for each row execute function public.app__gh_kt_lock_inv();

create or replace function public.app__gh_kt_lock_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select kt_at into k from public.delivery_invoices where id = coalesce(new.invoice_id, old.invoice_id);
  if k is null then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and new.qty_received is not distinct from old.qty_received and new.qty_checked is not distinct from old.qty_checked
     and new.qty_invoice is not distinct from old.qty_invoice and new.price is not distinct from old.price and new.amount is not distinct from old.amount then
    return new;   -- đổi cột khác (vd liên kết giao bù) vẫn được
  end if;
  raise exception 'Kế toán đã đối soát xong lần nhận này — kế toán bấm Mở lại trước khi sửa.';
end $$;
drop trigger if exists gh_kt_lock_line on public.delivery_lines;
create trigger gh_kt_lock_line before insert or update or delete on public.delivery_lines for each row execute function public.app__gh_kt_lock_line();

-- ---------------------------------------------------------------- dữ liệu một lần giao: thêm kt_at / kt_by và dấu khớp kế toán từng món (bản tệp 211 + trường mới)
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
           'split_qty', l.split_qty, 'split_to', l.split_to,
           'kt_checked_at', l.kt_checked_at, 'kt_checked_by', public.app__acc_name(l.kt_checked_by)) order by l.sort, l.id), '[]'),   -- tệp 223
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
    || jsonb_build_object('split_from', i.split_from, 'split_from_doc', (select o.doc_no from public.delivery_invoices o where o.id = i.split_from),   -- tệp 211
         'split_to', (select s.id from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1),
         'split_to_doc', (select s.doc_no from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1))
    || jsonb_build_object('kt_at', i.kt_at, 'kt_by', public.app__acc_name(i.kt_by));   -- tệp 223: kế toán đối soát xong
end $fn$;

revoke all on function public.app__gh_kt_ready(public.delivery_invoices), public.app__gh_kt_lock_inv(), public.app__gh_kt_lock_line() from public, anon, authenticated;
revoke all on function public.app_gh_kt_check(bigint), public.app_gh_kt_uncheck(bigint), public.app_gh_kt_done(bigint), public.app_gh_kt_reopen(bigint), public.app_gh_kt_todo(bigint) from public, anon;
grant execute on function public.app_gh_kt_check(bigint), public.app_gh_kt_uncheck(bigint), public.app_gh_kt_done(bigint), public.app_gh_kt_reopen(bigint), public.app_gh_kt_todo(bigint) to authenticated;

insert into public.app_migrations(file) values ('223_hang_hoa_ke_toan_doi_soat.sql') on conflict (file) do nothing;
