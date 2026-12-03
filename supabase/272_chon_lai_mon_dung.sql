-- =====================================================================
-- Tệp 272 — Phiếu nhận hàng cũ bị gõ sai tên: mở ra chọn lại món đúng (anh Tiến chốt 03/12/2026: "phiếu nào sai mở ra làm lại",
--   chọn "Chọn lại món đúng", ai làm: Kế toán, Chủ / Quản lý tổng, Quản lý quán).
--  * Lần nhận KHÔNG hoá đơn kiểu cũ (nhân viên tự gõ tên, chưa ghép phiếu xuất): mỗi món gõ tay được chọn lại từ Danh sách hàng hoá
--    → đổi mã / tên / đơn vị theo danh sách, SỐ LƯỢNG + ẢNH GIỮ NGUYÊN. Hoá đơn kho tới sau thì ghép tự khớp theo mã.
--  * Lần nhận ĐÃ ghép phiếu xuất (món gõ sai thành "hàng thừa"): khung "Món gõ sai tên?" (tệp 261) nay mở cho cả Chủ / Quản lý tổng /
--    Quản lý quán (quán mình), không chỉ Kế toán. Các điều kiện chặn của tệp 261 giữ nguyên.
--  * Không đổi tiền hoá đơn kho. Chạy lại nhiều lần không sao.
-- =====================================================================

create or replace function pg_temp.va272(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare d text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 272: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- 1) Gộp món gõ sai tên vào món trên phiếu xuất: thêm Chủ / Quản lý tổng / Quản lý quán (quán mình)
select pg_temp.va272('app_gh_ghep_ten',
  E'  a := public.app__need(''ke_toan'');\n',
  E'  a := public.app_account(); if a.id is null then raise exception ''Chưa đăng nhập.''; end if;   -- tệp 272: quyền xét theo cơ sở bên dưới\n');
select pg_temp.va272('app_gh_ghep_ten',
  E'  select * into i from public.delivery_invoices where id = l.invoice_id for update;\n',
  E'  select * into i from public.delivery_invoices where id = l.invoice_id for update;\n  perform public.app__hh_plan_need(i.branch_id);   -- tệp 272: Chủ / QLT / Kế toán, Quản lý quán chỉ quán mình\n');

-- 2) Chọn lại món đúng cho lần nhận không hoá đơn kiểu cũ (chưa ghép phiếu xuất)
create or replace function public.app_gh_chon_lai(p_line bigint, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices; x jsonb; ma text; ten text; dv text;
begin
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then raise exception 'Không thấy món này — tải lại trang rồi chọn lại.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id for update;
  a := public.app__hh_plan_need(i.branch_id);
  if i.split_from is not null then raise exception 'Đây là phiếu hàng thừa — vào lần nhận gốc để gộp tên món.'; end if;
  if i.doc_no is not null then raise exception 'Lần nhận này đã ghép phiếu xuất của kho — dùng khung "Món gõ sai tên?" để gộp vào món trên phiếu.'; end if;
  if i.kind <> 'khong_hd' or i.plan_at is not null then raise exception 'Chỉ chọn lại món cho lần nhận không hoá đơn nhân viên tự gõ tên.'; end if;
  if i.state <> 'cho_hoa_don' then raise exception 'Lần nhận này chưa nhận xong — chưa chọn lại được.'; end if;
  if l.qty_invoice is not null then raise exception 'Món này đã có trên hoá đơn kho.'; end if;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — bấm Mở lại ở khung Kế toán đối soát trước rồi chọn lại.'; end if;
  perform public.app__gh_fin_need(i.branch_id, i.work_date);
  select e into x from jsonb_array_elements(coalesce(public.app_hh_items() -> 'items', '[]'::jsonb)) e where e ->> 'key' = p_key;
  if x is null or coalesce((x ->> 'off')::boolean, false) then raise exception 'Không thấy món này trong Danh sách hàng hoá (hoặc đã ngừng dùng).'; end if;
  ma := nullif(x ->> 'code', ''); ten := x ->> 'name'; dv := coalesce(nullif(x ->> 'unit', ''), l.unit);
  if l.code is not distinct from ma and l.name = ten and l.unit is not distinct from dv then raise exception 'Món này đã đúng tên trong danh sách.'; end if;
  if exists (select 1 from public.delivery_lines o where o.invoice_id = i.id and o.id <> l.id
             and ((ma is not null and upper(coalesce(o.code, '')) = upper(ma)) or upper(o.name) = upper(ten))) then
    raise exception 'Lần nhận này đã có món % — không chọn trùng hai dòng thành một món. Báo anh Tiến nếu cần gộp số.', ten;
  end if;
  update public.delivery_lines set code = ma, name = ten, unit = dv, doi_tu = null, kt_checked_at = null, kt_checked_by = null where id = l.id;
  perform public.app__gh_ev(i.id, 'ghep_ten', jsonb_build_object('tu', l.name, 'tu_unit', l.unit, 'sang', ten, 'unit', dv,
    'sl', coalesce(l.qty_checked, l.qty_received), 'luc', 'chon_lai'));
  perform public.app_log('hang_hoa_chon_lai', 'id=' || i.id || ' ' || l.name || ' → ' || ten);
  return jsonb_build_object('ok', true, 'name', ten, 'unit', dv);
end $$;

revoke all on function public.app_gh_chon_lai(bigint, text) from public, anon;
grant execute on function public.app_gh_chon_lai(bigint, text) to authenticated;

insert into public.app_migrations(file) values ('272_chon_lai_mon_dung.sql') on conflict (file) do nothing;
