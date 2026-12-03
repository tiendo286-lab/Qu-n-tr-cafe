-- =====================================================================
-- Tệp 271 — Phiếu giao hàng không hoá đơn + Danh sách hàng hoá + Mang trước một phần (anh Tiến chốt & duyệt mẫu 03/12/2026)
--  * Danh sách hàng hoá (giống Nhóm món Fabi): máy tự lấy món từ hoá đơn kho đã tải lên (mã, tên, đơn vị như kho ghi).
--    Chủ, Quản lý tổng, Kế toán: Ngừng dùng / Dùng lại, thêm tay món chưa từng có hoá đơn. Không sửa tên / mã / đơn vị.
--  * Hàng KHÔNG hoá đơn: Chủ / Quản lý tổng / Quản lý quán (quán mình) / Kế toán TẠO PHIẾU TRƯỚC khi giao, chọn món từ danh sách,
--    ghi số lượng, không ghi giá. Nhân viên nhận như hàng có hoá đơn (so với số trên phiếu). Nhận xong → chờ kế toán ghép hoá đơn kho
--    (tên / mã trùng nên ghép khớp ngay). BỎ HẲN cách nhân viên tự gõ món nhận hàng không hoá đơn (máy chủ chặn tạo mới).
--  * Mang trước một phần: hàng ĐÃ có hoá đơn kho, đang chuyển — Chủ / QLT / QL / KT chọn món + số lượng nhân viên mang trước.
--    Nhân viên nhận phần mang trước, rồi nhận nốt phần còn lại trên CÙNG phiếu; quản lý đối soát một lần khi đủ.
--  * Không đổi cách tính tiền hàng (tiền vẫn theo hoá đơn kho). Chạy lại nhiều lần không sao.
-- =====================================================================

alter table public.delivery_lines add column if not exists qty_plan numeric(14, 3);         -- số trên phiếu giao tạo trước (hàng không hoá đơn)
alter table public.delivery_lines add column if not exists qty_truoc numeric(14, 3);        -- số mang trước (hàng có hoá đơn, bên giao chưa đi)
alter table public.delivery_lines add column if not exists qty_truoc_nhan numeric(14, 3);   -- số nhân viên đếm được ở phần mang trước
alter table public.delivery_invoices add column if not exists plan_by bigint, add column if not exists plan_at text, add column if not exists plan_note text;
alter table public.delivery_invoices add column if not exists truoc_by bigint, add column if not exists truoc_at text;
alter table public.delivery_invoices add column if not exists truoc_recv_by bigint, add column if not exists truoc_recv_at text;

create table if not exists public.hh_items (
  key text primary key,                 -- MÃ KHO viết hoa; món thêm tay không có mã: 'TAY:' || tên chuẩn hoá
  code text, name text not null, unit text,
  tay boolean not null default false,   -- thêm tay (chưa có trong hoá đơn kho)
  off boolean not null default false,   -- ngừng dùng: không hiện khi tạo phiếu
  by_account bigint, at text not null default public.vn_now_text()
);
alter table public.hh_items enable row level security;
revoke all on public.hh_items from anon, authenticated;

-- ---------------------------------------------------------------- quyền
-- sửa danh sách hàng hoá: Chủ, Quản lý tổng, Kế toán
create or replace function public.app__hh_ds_can() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_can('ke_toan') or (public.app_account()).system_role in ('chu', 'ql_tong'), false)
$$;
-- tạo phiếu giao / chọn mang trước: thêm Quản lý quán (chỉ quán mình)
create or replace function public.app__hh_plan_need(p_branch bigint) returns public.accounts
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account();
begin
  if a.id is null then raise exception 'Chưa đăng nhập.'; end if;
  if public.app__hh_ds_can() then return a; end if;
  if not coalesce(public.app_can('doi_soat'), false) then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý quán hoặc Kế toán làm được.'; end if;
  if p_branch is not null then perform public.app__hh_cs_need(p_branch); end if;
  return a;
end $$;

-- ---------------------------------------------------------------- danh sách hàng hoá
create or replace function public.app_hh_items() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t text := public.app__nh_today();
begin
  if not (public.app__hh_ds_can() or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return jsonb_build_object('can_edit', public.app__hh_ds_can(), 'items', coalesce((
    with auto as (
      select upper(trim(l.code)) k, (array_agg(l.code order by l.id desc))[1] code, (array_agg(l.name order by l.id desc))[1] name,
             (array_agg(l.unit order by l.id desc))[1] unit, count(distinct l.invoice_id) n, min(left(i.created_at, 10)) first_at
        from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
       where l.qty_invoice is not null and nullif(trim(coalesce(l.code, '')), '') is not null
       group by upper(trim(l.code))),
    allk as (
      select a.k, a.code, a.name, a.unit, a.n, a.first_at, false tay from auto a
      union all
      select h.key, h.code, h.name, h.unit, 0, left(h.at, 10), true from public.hh_items h
       where h.tay and not exists (select 1 from auto a where a.k = h.key or public.app__nh_norm(a.name) = public.app__nh_norm(h.name))
         and not exists (select 1 from public.delivery_events e where e.kind = 'ghep_ten' and public.app__nh_norm(e.data ->> 'tu') = public.app__nh_norm(h.name)))   -- đã ghép với món kho (chọn cặp lúc ghép) → hiện tên kho
    select jsonb_agg(jsonb_build_object('key', z.k, 'code', z.code, 'name', z.name, 'unit', z.unit, 'n', z.n, 'tay', z.tay,
             'off', coalesce(h.off, false), 'new', z.first_at >= to_char(t::date - 7, 'YYYY-MM-DD')) order by z.name)
      from allk z left join public.hh_items h on h.key = z.k), '[]'));
end $$;

create or replace function public.app_hh_item_off(p_key text, p_off boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); it jsonb;
begin
  if not public.app__hh_ds_can() then raise exception 'Chỉ Chủ, Quản lý tổng hoặc Kế toán sửa danh sách hàng hoá.'; end if;
  select x into it from jsonb_array_elements(public.app_hh_items() -> 'items') x where x ->> 'key' = p_key;
  if it is null then raise exception 'Không thấy món này trong danh sách.'; end if;
  insert into public.hh_items(key, code, name, unit, off, by_account, at)
  values (p_key, it ->> 'code', it ->> 'name', it ->> 'unit', coalesce(p_off, false), a.id, public.vn_now_text())
  on conflict (key) do update set off = coalesce(p_off, false), by_account = a.id, at = public.vn_now_text();
  perform public.app_log('hang_hoa_ds_mon', p_key || case when p_off then ' ngừng dùng' else ' dùng lại' end);
end $$;

create or replace function public.app_hh_item_add(p_name text, p_code text, p_unit text) returns text
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); n text := upper(trim(coalesce(p_name, ''))); c text := nullif(upper(trim(coalesce(p_code, ''))), '');
        u text := nullif(trim(coalesce(p_unit, '')), ''); k text;
begin
  if not public.app__hh_ds_can() then raise exception 'Chỉ Chủ, Quản lý tổng hoặc Kế toán thêm món.'; end if;
  if n = '' then raise exception 'Ghi tên món.'; end if;
  if u is null then raise exception 'Ghi đơn vị (vd: Chai, Hộp, Kg).'; end if;
  if exists (select 1 from jsonb_array_elements(public.app_hh_items() -> 'items') x
              where public.app__nh_norm(x ->> 'name') = public.app__nh_norm(n) or (c is not null and upper(x ->> 'code') = c)) then
    raise exception 'Món này đã có trong danh sách.'; end if;
  k := coalesce(c, 'TAY:' || public.app__nh_norm(n));
  insert into public.hh_items(key, code, name, unit, tay, by_account) values (k, c, n, u, true, a.id)
  on conflict (key) do update set name = excluded.name, unit = excluded.unit, code = excluded.code, tay = true, off = false, by_account = a.id, at = public.vn_now_text();
  perform public.app_log('hang_hoa_ds_mon', 'thêm tay ' || n);
  return k;
end $$;

-- ---------------------------------------------------------------- phiếu giao không hoá đơn (tạo trước khi giao)
-- p = {branch_id, work_date, note, lines: [{key, qty}]}; p_id có → sửa (chỉ khi nhân viên chưa nhận, chưa có ảnh)
create or replace function public.app_hh_khd_save(p_id bigint, p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; b public.branches; nid bigint; x jsonb; it jsonb; k int := 0; cat jsonb; seen text[] := '{}';
        wd text := nullif(trim(coalesce(p ->> 'work_date', '')), '');
begin
  if p_id is not null then
    select * into i from public.delivery_invoices where id = p_id for update;
    if i.id is null or i.plan_at is null then raise exception 'Không tìm thấy phiếu giao này.'; end if;
    if i.state <> 'dang_chuyen' or exists (select 1 from public.delivery_receipt_photos ph where ph.invoice_id = p_id) then
      raise exception 'Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không sửa được nữa.'; end if;
  end if;
  select * into b from public.branches where id = coalesce(i.branch_id, nullif(p ->> 'branch_id', '')::bigint) and status = 'Đang hoạt động';
  if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;
  a := public.app__hh_plan_need(b.id);
  if wd is null or wd !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày kho giao.'; end if;
  if wd < public.app__nh_today() then raise exception 'Ngày kho giao không được trước hôm nay.'; end if;
  perform public.app__gh_fin_need(b.id, wd);
  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then raise exception 'Chọn ít nhất 1 món.'; end if;
  cat := public.app_hh_items() -> 'items';
  for x in select * from jsonb_array_elements(p -> 'lines') loop
    select y into it from jsonb_array_elements(cat) y where y ->> 'key' = x ->> 'key';
    if it is null then raise exception 'Món "%" không có trong danh sách hàng hoá.', coalesce(x ->> 'name', x ->> 'key'); end if;
    if (it ->> 'off')::boolean then raise exception 'Món "%" đã ngừng dùng.', it ->> 'name'; end if;
    if (x ->> 'key') = any(seen) then raise exception 'Món "%" chọn hai lần — gộp số lượng vào một dòng.', it ->> 'name'; end if;
    seen := seen || (x ->> 'key');
    if nullif(x ->> 'qty', '') is null or (x ->> 'qty')::numeric <= 0 or (x ->> 'qty')::numeric = 'NaN'::numeric then raise exception 'Ghi số lượng cho món "%".', it ->> 'name'; end if;
  end loop;
  if p_id is null then
    insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, plan_by, plan_at, plan_note)
    values (b.id, wd, a.id, 'khong_hd', 'dang_chuyen', a.id, public.vn_now_text(), nullif(trim(coalesce(p ->> 'note', '')), ''))
    returning id into nid;
  else
    nid := p_id;
    update public.delivery_invoices set work_date = wd, plan_note = nullif(trim(coalesce(p ->> 'note', '')), ''), updated_at = public.vn_now_text() where id = nid;
    delete from public.delivery_lines where invoice_id = nid;
  end if;
  for x in select * from jsonb_array_elements(p -> 'lines') loop
    k := k + 1;
    select y into it from jsonb_array_elements(cat) y where y ->> 'key' = x ->> 'key';
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_plan)
    values (nid, k, it ->> 'code', it ->> 'name', it ->> 'unit', (x ->> 'qty')::numeric);
  end loop;
  if p_id is null then
    perform public.app__nh_notify(b.id, 'Phiếu giao không hoá đơn · ' || coalesce(b.display_code, b.code),
      public.app__acc_name(a.id) || ' tạo phiếu ' || k || ' món, kho giao ngày ' || to_char(wd::date, 'DD/MM') || '. Hàng tới thì nhận theo phiếu.', '/hang-hoa?cn=' || b.id, true, true);
  end if;
  perform public.app_log('hang_hoa_phieu_khd', 'id=' || nid || case when p_id is null then ' tạo ' else ' sửa ' end || k || ' món');
  return nid;
end $$;

create or replace function public.app_hh_khd_cancel(p_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.plan_at is null then raise exception 'Không tìm thấy phiếu giao này.'; end if;
  a := public.app__hh_plan_need(i.branch_id);
  if rs is null then raise exception 'Ghi lý do huỷ phiếu.'; end if;
  if i.state <> 'dang_chuyen' or exists (select 1 from public.delivery_receipt_photos ph where ph.invoice_id = p_id) then
    raise exception 'Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không huỷ được.'; end if;
  delete from public.delivery_invoices where id = p_id;
  perform public.app_log('hang_hoa_phieu_khd', 'id=' || p_id || ' huỷ: ' || rs);
end $$;

-- ---------------------------------------------------------------- mang trước một phần (hàng có hoá đơn kho, đang chuyển)
-- p_lines = [{id, qty}] — qty 0 = bên giao mang sau; tất cả 0 = bỏ mang trước
create or replace function public.app_hh_truoc_set(p_id bigint, p_lines jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; x jsonb; l public.delivery_lines; n int := 0;
begin
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy lần giao hàng.'; end if;
  a := public.app__hh_plan_need(i.branch_id);
  if i.kind <> 'hoa_don' or i.doc_no is null then raise exception 'Chỉ chọn mang trước cho hàng đã có hoá đơn kho.'; end if;
  if i.state <> 'dang_chuyen' then raise exception 'Nhân viên đã nhận hàng này rồi.'; end if;
  if i.truoc_recv_at is not null then raise exception 'Nhân viên đã nhận phần mang trước nên không đổi được nữa.'; end if;
  for x in select * from jsonb_array_elements(coalesce(p_lines, '[]')) loop
    select * into l from public.delivery_lines where id = (x ->> 'id')::bigint and invoice_id = p_id;
    if l.id is null then raise exception 'Món không thuộc lần giao này.'; end if;
    if nullif(x ->> 'qty', '') is not null and ((x ->> 'qty')::numeric < 0 or (x ->> 'qty')::numeric = 'NaN'::numeric) then raise exception 'Số mang trước không được âm.'; end if;
    if coalesce(nullif(x ->> 'qty', '')::numeric, 0) > coalesce(l.qty_invoice, 0) then raise exception 'Món "%": mang trước nhiều hơn số trên hoá đơn (%).', l.name, l.qty_invoice; end if;
    update public.delivery_lines set qty_truoc = nullif(coalesce(nullif(x ->> 'qty', '')::numeric, 0), 0) where id = l.id;
  end loop;
  select count(*) into n from public.delivery_lines where invoice_id = p_id and qty_truoc > 0;
  update public.delivery_invoices set truoc_by = case when n > 0 then a.id end, truoc_at = case when n > 0 then public.vn_now_text() end, updated_at = public.vn_now_text() where id = p_id;
  if n > 0 then
    perform public.app__nh_notify(i.branch_id, 'Mang trước một phần hàng · ' || coalesce(i.doc_no, ''),
      public.app__acc_name(a.id) || ' chọn ' || n || ' món mang trước. Nhân viên nhận phần này trước, bên giao mang phần còn lại sau.', '/hang-hoa?cn=' || i.branch_id, true, true);
  end if;
  perform public.app_log('hang_hoa_mang_truoc', 'id=' || p_id || ' ' || n || ' món');
end $$;

-- nhân viên nhận phần mang trước: p_lines = [{id, qty}] cho mọi món có số mang trước
create or replace function public.app_hh_truoc_nhan(p_id bigint, p_lines jsonb, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; x jsonb; b public.branches;
begin
  a := public.app__need('chot_ca');
  select * into i from public.delivery_invoices where id = p_id for update;
  perform public.app__gh_can_edit(i);
  if i.state <> 'dang_chuyen' or i.truoc_at is null then raise exception 'Lần giao này không có phần mang trước.'; end if;
  if i.truoc_recv_at is not null then raise exception 'Phần mang trước đã nhận rồi — chờ bên giao mang phần còn lại.'; end if;
  if exists (select 1 from public.delivery_lines l where l.invoice_id = p_id and l.qty_truoc > 0
              and not exists (select 1 from jsonb_array_elements(coalesce(p_lines, '[]')) y where (y ->> 'id')::bigint = l.id and nullif(y ->> 'qty', '') is not null)) then
    raise exception 'Nhập số đếm được cho tất cả các món mang trước.'; end if;
  for x in select * from jsonb_array_elements(p_lines) loop
    if (x ->> 'qty')::numeric < 0 or (x ->> 'qty')::numeric = 'NaN'::numeric then raise exception 'Số lượng không được âm.'; end if;
    update public.delivery_lines set qty_truoc_nhan = (x ->> 'qty')::numeric where id = (x ->> 'id')::bigint and invoice_id = p_id and qty_truoc > 0;
  end loop;
  update public.delivery_invoices set truoc_recv_by = a.id, truoc_recv_at = public.vn_now_text(),
         receive_note = nullif(trim(coalesce(p_note, '')), ''), updated_at = public.vn_now_text() where id = p_id;
  select * into b from public.branches where id = i.branch_id;
  perform public.app__nh_notify(i.branch_id, 'Đã nhận phần mang trước · ' || coalesce(i.doc_no, '') || ' · ' || coalesce(b.display_code, b.code),
    public.app__acc_name(a.id) || ' đã nhận phần mang trước. Chờ bên giao mang phần còn lại.', '/hang-hoa?id=' || p_id, true, false);
  perform public.app_log('hang_hoa_mang_truoc', 'id=' || p_id || ' nhân viên nhận phần mang trước');
end $$;

-- ---------------------------------------------------------------- vá hàm đang chạy
create or replace function pg_temp.va271(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 271: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- nhân viên nhận phiếu tạo trước như hàng có hoá đơn; nhận xong → chờ kế toán ghép hoá đơn kho
select pg_temp.va271('app_gh_receive',
  E'if i.state = ''cho_hoa_don'' then raise exception',
  E'if i.state = ''cho_hoa_don'' and i.plan_at is null /*271*/ then raise exception');
select pg_temp.va271('app_gh_receive',
  E'update public.delivery_invoices set state = ''da_nhan'', received_by = a.id,',
  E'update public.delivery_invoices set state = case when i.kind = ''khong_hd'' then ''cho_hoa_don'' else ''da_nhan'' end /*271*/, received_by = a.id,');
select pg_temp.va271('app_gh_receive',
  E'l.qty_invoice is distinct from l.qty_received\n     and not (l.qty_invoice is null and coalesce(l.qty_received, 0) = 0)',
  E'coalesce(l.qty_invoice, l.qty_plan) is distinct from l.qty_received /*271*/\n     and not (coalesce(l.qty_invoice, l.qty_plan) is null and coalesce(l.qty_received, 0) = 0)');
-- món ngoài phiếu được thêm cả khi phiếu tạo trước đã nhận (đang chờ hoá đơn)
select pg_temp.va271('app_gh_extra_add',
  E'if i.state = ''cho_hoa_don'' then raise exception',
  E'if i.state = ''cho_hoa_don'' and i.plan_at is null /*271*/ then raise exception');
-- bỏ hẳn cách nhân viên tự gõ món nhận hàng không hoá đơn (phiếu cũ đang dở vẫn sửa được)
select pg_temp.va271('app_gh_receipt_save',
  E'  if p_id is null then\n    select * into b from public.branches where id = p_branch',
  E'  if p_id is null then raise exception ''Hàng không có hoá đơn: báo quản lý tạo "Phiếu giao không hoá đơn" trước, rồi nhận theo phiếu.''; end if;   -- tệp 271\n  if p_id is null then\n    select * into b from public.branches where id = p_branch');
select pg_temp.va271('app_gh_receipt_save',
  E'if i.state <> ''cho_hoa_don'' then raise exception ''Phiếu này đã được ghép hoá đơn.''; end if;',
  E'if i.state <> ''cho_hoa_don'' then raise exception ''Phiếu này đã được ghép hoá đơn.''; end if;\n    if i.plan_at is not null then raise exception ''Phiếu giao tạo trước: nhận theo phiếu.''; end if;   -- tệp 271');
-- dữ liệu cho web
select pg_temp.va271('app__nh_json',
  E'''doi_tu'', l.doi_tu,',
  E'''doi_tu'', l.doi_tu, ''qty_plan'', l.qty_plan, ''qty_truoc'', l.qty_truoc, ''qty_truoc_nhan'', l.qty_truoc_nhan,   -- tệp 271\n           ');
select pg_temp.va271('app__nh_json',
  E'''kt_by'', public.app__acc_name(i.kt_by));',
  E'''kt_by'', public.app__acc_name(i.kt_by))\n    || jsonb_build_object(''plan_at'', i.plan_at, ''plan_by'', public.app__acc_name(i.plan_by), ''plan_note'', i.plan_note,   -- tệp 271\n         ''truoc_at'', i.truoc_at, ''truoc_by'', public.app__acc_name(i.truoc_by), ''truoc_recv_at'', i.truoc_recv_at, ''truoc_recv_by'', public.app__acc_name(i.truoc_recv_by));');

revoke execute on function public.app__hh_ds_can(), public.app__hh_plan_need(bigint) from public, anon, authenticated;
revoke execute on function public.app_hh_items(), public.app_hh_item_off(text, boolean), public.app_hh_item_add(text, text, text),
  public.app_hh_khd_save(bigint, jsonb), public.app_hh_khd_cancel(bigint, text), public.app_hh_truoc_set(bigint, jsonb), public.app_hh_truoc_nhan(bigint, jsonb, text) from public, anon;
grant execute on function public.app_hh_items(), public.app_hh_item_off(text, boolean), public.app_hh_item_add(text, text, text),
  public.app_hh_khd_save(bigint, jsonb), public.app_hh_khd_cancel(bigint, text), public.app_hh_truoc_set(bigint, jsonb), public.app_hh_truoc_nhan(bigint, jsonb, text) to authenticated;

insert into public.app_migrations(file) values ('271_phieu_giao_khong_hd.sql') on conflict (file) do nothing;
