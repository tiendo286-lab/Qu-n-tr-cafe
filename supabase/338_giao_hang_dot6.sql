-- 338 — Rà soát giao hàng đợt 6 (anh Tiến 22/12 chọn "Làm luôn 2 việc nhỏ"; không đụng tiền, không đổi quyền):
--  1. Số nhân viên đếm dở lưu lên máy chủ (bảng delivery_nv_nhap): đổi máy / hết pin / người khác mở tiếp không mất số (mục 11).
--     Web chỉ dùng bản nháp khi phiếu chưa bị ai gửi / sửa sau lúc làm nháp (dấu "s") — nháp cũ không đè số đã gửi.
--  2. Phiếu giao không hoá đơn (mục 12): sửa phiếu giữ món đã có (kể cả món Ngừng dùng / tên kho đổi);
--     app_hh_khd_get mở được phiếu hẹn ngày sau để sửa / huỷ (app_gh_inbox chỉ trả phiếu tới hôm nay).
-- Chạy lại nhiều lần không sao.
create table if not exists public.delivery_nv_nhap (
  invoice_id bigint primary key references public.delivery_invoices(id) on delete cascade,
  nhap jsonb not null,
  by_account bigint,
  at text not null default public.vn_now_text()
);
alter table public.delivery_nv_nhap enable row level security;
revoke all on public.delivery_nv_nhap from anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_gh_nhap_get(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i public.delivery_invoices; r public.delivery_nv_nhap;
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into i from public.delivery_invoices where id = p_id;
  if i.id is null or i.recon_at is not null then return null; end if;
  if not coalesce(public.app__gh_branch_ok(i.branch_id, case when i.state = 'dang_chuyen' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end), false) then return null; end if;
  select * into r from public.delivery_nv_nhap where invoice_id = p_id;
  if r.invoice_id is null then return null; end if;
  return jsonb_build_object('nhap', r.nhap, 'by', public.app__acc_name(r.by_account), 'at', r.at);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_nhap_save(p_id bigint, p_nhap jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); i public.delivery_invoices;
begin
  if a.id is null or not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into i from public.delivery_invoices where id = p_id;
  if i.id is null then raise exception 'Không tìm thấy lần giao hàng.'; end if;
  if p_nhap is null or jsonb_typeof(p_nhap) = 'null' then   -- gửi xong → xoá nháp
    if coalesce(public.app__gh_branch_ok(i.branch_id, case when i.state = 'dang_chuyen' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end), false)
       or coalesce(public.app_can('doi_soat'), false) then
      delete from public.delivery_nv_nhap where invoice_id = p_id;
    end if;
    return;
  end if;
  perform public.app__gh_can_edit(i);   -- cùng điều kiện với lưu ảnh nhận hàng
  if jsonb_typeof(p_nhap) <> 'object' or octet_length(p_nhap::text) > 50000 then raise exception 'Bản nháp không hợp lệ.'; end if;
  insert into public.delivery_nv_nhap(invoice_id, nhap, by_account, at) values (p_id, p_nhap, a.id, public.vn_now_text())
  on conflict (invoice_id) do update set nhap = excluded.nhap, by_account = excluded.by_account, at = excluded.at;
  delete from public.delivery_nv_nhap n using public.delivery_invoices x where x.id = n.invoice_id and x.recon_at is not null;   -- dọn nháp của lần nhận đã đối soát
end $function$;

CREATE OR REPLACE FUNCTION public.app_hh_khd_get(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i public.delivery_invoices;
begin
  select * into i from public.delivery_invoices where id = p_id;
  if i.id is null or i.plan_at is null then return null; end if;
  perform public.app__hh_khd_need(i.branch_id);   -- cùng quyền với tạo / sửa / huỷ phiếu giao (tệp 288)
  return public.app__nh_json(i, public.app__nh_money());
end $function$;

CREATE OR REPLACE FUNCTION public.app_hh_khd_save(p_id bigint, p jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; i public.delivery_invoices; b public.branches; nid bigint; x jsonb; it jsonb; k int := 0; cat jsonb; seen text[] := '{}';
        ol public.delivery_lines; kk text; rr jsonb := '[]';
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
  a := public.app__hh_khd_need(b.id);   -- tệp 288
  if wd is null or wd !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày kho giao.'; end if;
  if wd < public.app__nh_today() then raise exception 'Ngày kho giao không được trước hôm nay.'; end if;
  perform public.app__gh_fin_need(b.id, wd);
  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then raise exception 'Chọn ít nhất 1 món.'; end if;
  cat := public.app_hh_items() -> 'items';
  for x in select * from jsonb_array_elements(p -> 'lines') loop
    if nullif(x ->> 'line_id', '') is not null then
      -- tệp 338 (rà soát giao hàng 19/12 mục 12): món ĐÃ CÓ trên phiếu (kể cả món nay Ngừng dùng / tên kho đã đổi) → giữ nguyên tên, mã, ĐVT; trước: sửa phiếu làm rơi mất món này
      select l.* into ol from public.delivery_lines l where l.id = (x ->> 'line_id')::bigint and l.invoice_id = p_id;
      if ol.id is null then raise exception 'Món "%" không còn trong phiếu này — tải lại trang rồi sửa lại.', coalesce(x ->> 'name', x ->> 'line_id'); end if;
      it := jsonb_build_object('code', ol.code, 'name', ol.name, 'unit', ol.unit);
      kk := coalesce((select y ->> 'key' from jsonb_array_elements(cat) y
                       where (nullif(trim(coalesce(ol.code, '')), '') is not null and upper(trim(coalesce(y ->> 'code', ''))) = upper(trim(ol.code)))
                          or public.app__nh_norm(y ->> 'name') = public.app__nh_norm(ol.name) limit 1), 'L' || ol.id);
    else
      select y into it from jsonb_array_elements(cat) y where y ->> 'key' = x ->> 'key';
      if it is null then raise exception 'Món "%" không có trong danh sách hàng hoá.', coalesce(x ->> 'name', x ->> 'key'); end if;
      if (it ->> 'off')::boolean then raise exception 'Món "%" đã ngừng dùng.', it ->> 'name'; end if;
      kk := x ->> 'key';
    end if;
    if kk = any(seen) then raise exception 'Món "%" chọn hai lần — gộp số lượng vào một dòng.', it ->> 'name'; end if;
    seen := seen || kk;
    if nullif(x ->> 'qty', '') is null or (x ->> 'qty')::numeric <= 0 or (x ->> 'qty')::numeric = 'NaN'::numeric then raise exception 'Ghi số lượng cho món "%".', it ->> 'name'; end if;
    rr := rr || jsonb_build_array(jsonb_build_object('code', it ->> 'code', 'name', it ->> 'name', 'unit', it ->> 'unit', 'qty', x ->> 'qty'));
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
  for x in select * from jsonb_array_elements(rr) loop   -- tệp 338: đọc lại từ danh sách đã soát (món cũ lấy tên / mã / ĐVT trước khi xoá dòng)
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_plan)
    values (nid, k, x ->> 'code', x ->> 'name', x ->> 'unit', (x ->> 'qty')::numeric);
  end loop;
  if p_id is null then
    perform public.app__nh_notify(b.id, 'Phiếu giao không hoá đơn · ' || coalesce(b.display_code, b.code),
      public.app__acc_name(a.id) || ' tạo phiếu ' || k || ' món, kho giao ngày ' || to_char(wd::date, 'DD/MM') || '. Hàng tới thì nhận theo phiếu.', '/hang-hoa?cn=' || b.id, true, true);
  end if;
  perform public.app_log('hang_hoa_phieu_khd', 'id=' || nid || case when p_id is null then ' tạo ' else ' sửa ' end || k || ' món');
  return nid;
end $function$;

revoke all on function public.app_gh_nhap_get(bigint) from public, anon;
grant execute on function public.app_gh_nhap_get(bigint) to authenticated;
revoke all on function public.app_gh_nhap_save(bigint, jsonb) from public, anon;
grant execute on function public.app_gh_nhap_save(bigint, jsonb) to authenticated;
revoke all on function public.app_hh_khd_get(bigint) from public, anon;
grant execute on function public.app_hh_khd_get(bigint) to authenticated;
insert into public.app_migrations(file) values ('338_giao_hang_dot6.sql') on conflict (file) do nothing;
