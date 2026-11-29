-- Hàng hoá một trang — đợt 3: hàng giao bù tới cùng chuyến hàng mới mà nhân viên không biết (anh Tiến duyệt mẫu 30/11/2026).
--  Ví dụ: hoá đơn hôm nay ghi Sữa đặc 14 hộp, nhân viên đếm được 16 (2 hộp là kho bù cho lần nhận trước còn nợ 2).
--  * Khi quản lý đối soát lần nhận có món THỪA mà cùng cơ sở đang có món kho còn nợ trùng tên (hoặc trùng mã), web gợi ý
--    "có thể là hàng giao bù"; quản lý ghi "Số tính là giao bù" (sửa được, 0 = không phải hàng bù, tối đa = min(số thừa, số còn nợ)).
--  * Quản lý đối soát xong lần nhận đó: số đã ghi thành một lần nhận giao bù ĐÃ XÁC NHẬN của lần nhận cũ (món nợ đủ thì tự đóng,
--    "đã nhận bù trong lần nhận ngày …"); phần thừa còn lại (nếu có) vẫn tách phiếu chờ hoá đơn kho như cũ (tệp 211).
--  * Mở lại đối soát lần nhận mới → gỡ các lần nhận bù đó, món nợ cũ mở lại.
--  * Không đổi tiền: hoá đơn hôm nay vẫn tính theo hoá đơn, hàng bù không cộng tiền.
--  Chạy lại nhiều lần không lỗi.

create table if not exists public.delivery_bu_links (
  id bigserial primary key,
  line_id bigint not null references public.delivery_lines(id) on delete cascade,          -- món thừa của lần nhận mới
  followup_id bigint not null references public.delivery_followups(id) on delete cascade,  -- món kho còn nợ của lần nhận cũ
  qty numeric not null check (qty > 0),
  bu_item_id bigint,                                                                         -- lần nhận bù đã tạo (sau khi quản lý đối soát xong)
  created_by bigint, created_at text not null default public.vn_now_text(),
  unique (line_id, followup_id)
);
alter table public.delivery_bu_links enable row level security;
revoke all on public.delivery_bu_links from anon, authenticated;
alter table public.delivery_bu_items add column if not exists src_line_id bigint;   -- lần nhận bù tạo từ hàng thừa của lần nhận khác

-- ---------------------------------------------------------------- tiện ích
create or replace function public.app__gh_bu_same(f public.delivery_followups, l public.delivery_lines) returns boolean
language sql stable security definer set search_path = public as $$
  select case when nullif(trim(coalesce(f_code.c, '')), '') is not null and nullif(trim(coalesce(l.code, '')), '') is not null then f_code.c = l.code
              else lower(trim(f.name)) = lower(trim(l.name)) end
  from (select (select x.code from public.delivery_lines x where x.id = f.line_id) c) f_code
$$;

create or replace function public.app__gh_bu_link_qty(p_line bigint) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(qty), 0) from public.delivery_bu_links where line_id = p_line
$$;

-- số thừa của một món (chưa trừ phần tính là giao bù)
create or replace function public.app__gh_thua(l public.delivery_lines) returns numeric
language sql stable as $$
  select greatest(coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.qty_invoice, 0), 0)
$$;

-- số món nợ còn lại chưa được ghi ở lần nhận khác (trừ phần đã nhận bù + phần đang ghi chờ áp dụng ở món khác)
create or replace function public.app__gh_bu_left(p_followup bigint, p_except_line bigint) returns numeric
language sql stable security definer set search_path = public as $$
  select f.qty - public.app__gh_bu_got(f.id)
         - coalesce((select sum(k.qty) from public.delivery_bu_links k where k.followup_id = f.id and k.bu_item_id is null and k.line_id is distinct from p_except_line), 0)
  from public.delivery_followups f where f.id = p_followup
$$;

-- ---------------------------------------------------------------- web: gợi ý hàng giao bù cho các món thừa của một lần nhận
create or replace function public.app_gh_bu_cands(p_inv bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare i public.delivery_invoices;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into i from public.delivery_invoices where id = p_inv;
  if i.id is null then return '[]'; end if;
  return coalesce((select jsonb_agg(z order by (z ->> 'sort')::int, (z ->> 'line_id')::bigint) from (
    select jsonb_build_object('line_id', l.id, 'sort', l.sort, 'name', l.name, 'unit', l.unit, 'thua', public.app__gh_thua(l),
      'linked', public.app__gh_bu_link_qty(l.id),
      'cands', coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'invoice_id', d.id, 'doc_no', d.doc_no,
                  'received_date', public.app__nh_loc_date(d, 'nhan'), 'left', public.app__gh_bu_left(f.id, l.id),
                  'qty_here', (select k.qty from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id),
                  'applied', (select k.bu_item_id is not null from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id)) order by d.id, f.id)
                from public.delivery_followups f join public.delivery_invoices d on d.id = f.invoice_id
               where f.kind = 'bu' and f.branch_id = i.branch_id and f.invoice_id <> i.id and public.app__gh_bu_same(f, l)
                 and (exists (select 1 from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id)
                      or (f.status = 'cho' and public.app__gh_bu_left(f.id, l.id) > 0))), '[]')) z
    from public.delivery_lines l
   where l.invoice_id = p_inv and l.bu_followup_id is null and i.split_from is null
     and (public.app__gh_thua(l) > 0 or exists (select 1 from public.delivery_bu_links k where k.line_id = l.id))) s
   where jsonb_array_length(z -> 'cands') > 0), '[]');
end $$;

-- quản lý ghi số tính là giao bù (0 = bỏ) — chỉ khi lần nhận chưa đối soát xong
create or replace function public.app_gh_bu_link_set(p_line bigint, p_followup bigint, p_qty numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices; f public.delivery_followups; mx numeric; other numeric;
begin
  a := public.app__need('doi_soat');
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then raise exception 'Không tìm thấy món hàng.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id;
  if i.state = 'dang_chuyen' then raise exception 'Nhân viên chưa báo nhận hàng này.'; end if;
  if i.recon_at is not null then raise exception 'Lần nhận này đã đối soát xong — mở lại đối soát trước khi sửa.'; end if;
  select * into f from public.delivery_followups where id = p_followup for update;
  if f.id is null or f.kind <> 'bu' then raise exception 'Không tìm thấy món kho còn nợ.'; end if;
  if f.branch_id <> i.branch_id or f.invoice_id = i.id or not public.app__gh_bu_same(f, l) then raise exception 'Món kho còn nợ này không khớp món thừa.'; end if;
  if p_qty is null or p_qty < 0 then raise exception 'Số tính là giao bù không được âm.'; end if;
  if p_qty = 0 then
    delete from public.delivery_bu_links where line_id = p_line and followup_id = p_followup;
    perform public.app__gh_ev(i.id, 'bu_tinh_dat', jsonb_build_object('name', l.name, 'unit', l.unit, 'sl', 0));
    return jsonb_build_object('ok', true, 'qty', 0);
  end if;
  if f.status <> 'cho' then raise exception 'Món kho còn nợ này đã đóng.'; end if;
  select coalesce(sum(qty), 0) into other from public.delivery_bu_links where line_id = p_line and followup_id <> p_followup;
  mx := least(public.app__gh_thua(l) - other, public.app__gh_bu_left(f.id, l.id));
  if p_qty > mx then raise exception 'Số tính là giao bù tối đa % (không quá số thừa và số kho còn nợ).', trim(to_char(greatest(mx, 0), 'FM999999990.###')); end if;
  insert into public.delivery_bu_links(line_id, followup_id, qty, created_by) values (p_line, p_followup, p_qty, a.id)
  on conflict (line_id, followup_id) do update set qty = excluded.qty, created_by = excluded.created_by, created_at = public.vn_now_text();
  perform public.app__gh_ev(i.id, 'bu_tinh_dat', jsonb_build_object('name', l.name, 'unit', l.unit, 'sl', p_qty,
    'goc', (select d.doc_no from public.delivery_invoices d where d.id = f.invoice_id)));
  return jsonb_build_object('ok', true, 'qty', p_qty);
end $$;

-- ---------------------------------------------------------------- quản lý đối soát xong / mở lại lần nhận mới → tạo / gỡ lần nhận bù của lần nhận cũ
create or replace function public.app__gh_bu_link_apply() returns trigger
language plpgsql security definer set search_path = public as $$
declare k public.delivery_bu_links; l public.delivery_lines; f public.delivery_followups; d public.delivery_invoices; t numeric; cap numeric; pid bigint; bid bigint; pth text;
begin
  if old.recon_at is null and new.recon_at is not null then
    for k in select x.* from public.delivery_bu_links x join public.delivery_lines y on y.id = x.line_id where y.invoice_id = new.id and x.bu_item_id is null order by x.id loop
      select * into l from public.delivery_lines where id = k.line_id;
      select * into f from public.delivery_followups where id = k.followup_id for update;
      cap := public.app__gh_thua(l) - coalesce((select sum(z.qty) from public.delivery_bu_links z where z.line_id = l.id and z.bu_item_id is not null), 0);
      t := least(k.qty, cap, case when f.status = 'cho' then f.qty - public.app__gh_bu_got(f.id) else 0 end);
      if t is null or t <= 0 then delete from public.delivery_bu_links where id = k.id; continue; end if;
      select p.path into pth from public.delivery_receipt_photos p join public.delivery_photo_lines pl on pl.photo_id = p.id where pl.line_id = l.id order by p.id limit 1;
      pth := coalesce(pth, new.deliv_path, 'gh' || new.id || '/khong-anh');
      insert into public.delivery_bu_photos(branch_id, path, created_by) values (new.branch_id, pth, new.recon_by) returning id into pid;
      insert into public.delivery_bu_items(photo_id, followup_id, invoice_id, line_id, qty, received_by, received_at, received_date, qty_checked, check_note, checked_by, checked_at, src_line_id)
      values (pid, f.id, f.invoice_id, f.line_id, t, new.received_by, coalesce(new.received_at, public.vn_now_text()), coalesce(new.received_date, public.app__nh_today()),
              t, 'Tính từ hàng thừa của lần nhận ' || coalesce(new.doc_no, '#' || new.id), new.recon_by, public.vn_now_text(), l.id)
      returning id into bid;
      update public.delivery_bu_links set qty = t, bu_item_id = bid where id = k.id;
      perform public.app__gh_bu_sync(f.id);
      select * into d from public.delivery_invoices where id = f.invoice_id;
      perform public.app__gh_ev(f.invoice_id, 'bu_trong', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', t, 'doc', new.doc_no, 'ngay', coalesce(new.received_date, new.work_date)));
      perform public.app__gh_ev(new.id, 'bu_tinh', jsonb_build_object('name', l.name, 'unit', l.unit, 'sl', t, 'goc', d.doc_no, 'ngay', coalesce(d.received_date, d.work_date)));
    end loop;
  elsif old.recon_at is not null and new.recon_at is null then
    perform set_config('app.gh_bu_link', '1', true);
    for k in select x.* from public.delivery_bu_links x join public.delivery_lines y on y.id = x.line_id where y.invoice_id = new.id and x.bu_item_id is not null loop
      select photo_id into pid from public.delivery_bu_items where id = k.bu_item_id;
      delete from public.delivery_bu_items where id = k.bu_item_id;
      delete from public.delivery_bu_photos p where p.id = pid and not exists (select 1 from public.delivery_bu_items z where z.photo_id = p.id);
      update public.delivery_bu_links set bu_item_id = null where id = k.id;
      select * into f from public.delivery_followups where id = k.followup_id;
      perform public.app__gh_bu_sync(k.followup_id);
      perform public.app__gh_ev(f.invoice_id, 'bu_trong_huy', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', k.qty, 'doc', new.doc_no));
    end loop;
    perform set_config('app.gh_bu_link', '', true);
  end if;
  return new;
end $$;
drop trigger if exists gh_bu_link_apply on public.delivery_invoices;
create trigger gh_bu_link_apply after update of recon_at on public.delivery_invoices for each row execute function public.app__gh_bu_link_apply();

-- lần nhận bù tạo từ hàng thừa: không sửa / xoá ở phần giao bù (mở lại đối soát lần nhận mới để gỡ)
create or replace function public.app__gh_bu_link_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.src_line_id is not null and coalesce(current_setting('app.gh_bu_link', true), '') <> '1' then
    raise exception 'Hàng bù này được tính từ hàng thừa của lần nhận khác — mở lại đối soát lần nhận đó để sửa.';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists gh_bu_link_guard on public.delivery_bu_items;
create trigger gh_bu_link_guard before update or delete on public.delivery_bu_items for each row execute function public.app__gh_bu_link_guard();

-- ---------------------------------------------------------------- tách hàng thừa / món lệch: trừ phần đã tính là giao bù (bản tệp 211 + trừ link)
create or replace function public.app__nh_split(p_inv bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i public.delivery_invoices; l public.delivery_lines; ph public.delivery_receipt_photos; b public.branches;
        nid bigint; nl bigint; cp bigint; q numeric; s numeric; k int := 0; mon text := ''; fresh boolean := false;
begin
  select * into i from public.delivery_invoices where id = p_inv;
  if i.id is null or i.recon_at is null or i.doc_no is null or i.split_from is not null then return null; end if;
  select id into nid from public.delivery_invoices where split_from = p_inv order by id limit 1;
  for l in select * from public.delivery_lines where invoice_id = p_inv and split_qty is null and bu_followup_id is null order by sort, id loop
    q := coalesce(l.qty_checked, l.qty_received, 0) - public.app__gh_bu_link_qty(l.id);   -- tệp 224: trừ phần tính là giao bù
    s := case when l.qty_invoice is null then q else q - l.qty_invoice end;
    if s <= 0 then continue; end if;
    if exists (select 1 from public.delivery_followups f where f.line_id = l.id and f.status <> 'huy') then continue; end if;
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
      select id into cp from public.delivery_receipt_photos where invoice_id = nid and path = ph.path limit 1;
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
  if i.doc_no is null then return; end if;
  for l in select * from public.delivery_lines where invoice_id = p_inv and bu_followup_id is null loop
    q := coalesce(l.qty_checked, l.qty_received, 0) - public.app__gh_bu_link_qty(l.id);   -- tệp 224: trừ phần tính là giao bù
    if exists (select 1 from public.delivery_followups f where f.line_id = l.id and f.status <> 'huy') then continue; end if;
    if l.split_qty is not null then continue; end if;
    if l.qty_invoice is null then
      if q > 0 then
        if i.split_from is null then thua := true;
        else
          insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
          values (i.branch_id, i.id, l.id, 'hd_bs', l.name, l.unit, q, null, null);
        end if;
      end if;
      continue;
    end if;
    if q = l.qty_invoice then continue; end if;
    if q > l.qty_invoice and i.split_from is null then thua := true; continue; end if;
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
    values (i.branch_id, i.id, l.id, case when q < l.qty_invoice then 'bu' else 'hd_bs' end, l.name, l.unit, abs(l.qty_invoice - q), l.price,
            round(abs(l.qty_invoice - q) * coalesce(l.price, 0))::bigint);
  end loop;
  if thua then perform public.app__nh_split(p_inv); end if;
end $$;

revoke all on function public.app__gh_bu_same(public.delivery_followups, public.delivery_lines), public.app__gh_bu_link_qty(bigint), public.app__gh_thua(public.delivery_lines),
  public.app__gh_bu_left(bigint, bigint), public.app__gh_bu_link_apply(), public.app__gh_bu_link_guard(), public.app__nh_split(bigint), public.app__nh_followups(bigint) from public, anon, authenticated;
revoke all on function public.app_gh_bu_cands(bigint), public.app_gh_bu_link_set(bigint, bigint, numeric) from public, anon;
grant execute on function public.app_gh_bu_cands(bigint), public.app_gh_bu_link_set(bigint, bigint, numeric) to authenticated;

insert into public.app_migrations(file) values ('224_hang_hoa_bu_trong_lan_nhan.sql') on conflict (file) do nothing;
