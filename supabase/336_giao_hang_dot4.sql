-- 336 — Rà soát giao hàng đợt 4 (anh Tiến 22/12/2026 chọn "Làm nhóm nhỏ + gửi số nhóm tiền"): phần máy chủ của nhóm lỗi nhỏ, KHÔNG đổi tiền / quyền / dữ liệu.
--  1. app_gh_extra_add ("+ Món KHÔNG có trong phiếu"): chặn món trùng món đã có trên phiếu (tên không phân biệt hoa thường / khoảng trắng, hoặc cùng mã)
--     và ĐVT có chữ số (vd "Kg0,5") — trước đây tạo dòng trùng → hàng thừa giả (rà soát 19/12 mục 13). Web chặn trước; đây là chặn ở máy chủ.
--  2. Chữ lý do "đang vướng" (app__hh_step_left, app__hh_tt_ly_do): phiếu chưa có hoá đơn giao (tài xế không mang) mà quản lý chưa xác nhận
--     → "Chờ kế toán tải hoá đơn bù…" (quản lý không xác nhận được tới khi có); phiếu không hoá đơn kho chưa soát → "Chưa quản lý đối soát"
--     (trước ghi "Chờ kế toán ghép hoá đơn kho" — mục 26 / A7). CHỈ ĐỔI CHỮ: phiếu nào trước có lý do (không trả được) thì nay vẫn có, phiếu nào
--     trước không có thì nay vẫn không — đã so từng phiếu trên máy thật (thử tự hoàn tác) trước khi chạy.
-- Chạy lại nhiều lần không sao.

create or replace function public.app_gh_extra_add(p_id bigint, p_lines jsonb)
 returns jsonb language plpgsql security definer set search_path = public as $function$
declare a public.accounts; i public.delivery_invoices; x jsonb; k int; ids jsonb := '[]'; nid bigint; ten text; ma text;
begin
  a := public.app__need('chot_ca');
  select * into i from public.delivery_invoices where id = p_id for update;
  perform public.app__gh_can_edit(i);
  if i.state = 'cho_hoa_don' and i.plan_at is null /*271*/ then raise exception 'Phiếu nhận chưa có phiếu xuất: ghi món như thường.'; end if;
  if jsonb_array_length(coalesce(p_lines, '[]')) = 0 then raise exception 'Ghi ít nhất 1 món.'; end if;
  select coalesce(max(sort), 0) into k from public.delivery_lines where invoice_id = p_id;
  for x in select * from jsonb_array_elements(p_lines) loop
    if trim(coalesce(x ->> 'name', '')) = '' then raise exception 'Món hàng phải có tên.'; end if;
    if nullif(x ->> 'qty', '') is null or (x ->> 'qty')::numeric <= 0 then raise exception 'Nhập số lượng cho món "%".', x ->> 'name'; end if;
    -- tệp 336: không trùng món đã có trên phiếu (kể cả món vừa thêm trong cùng lần), ĐVT không có chữ số
    ten := lower(regexp_replace(trim(x ->> 'name'), '\s+', ' ', 'g') collate "und-x-icu");   -- ICU: chữ có dấu (Ữ → ữ) ở mọi máy
    ma := upper(nullif(trim(coalesce(x ->> 'code', '')), ''));
    if exists (select 1 from public.delivery_lines l where l.invoice_id = p_id and (lower(regexp_replace(trim(l.name), '\s+', ' ', 'g') collate "und-x-icu") = ten or (ma is not null and upper(l.code) = ma))) then
      raise exception 'Món "%" đã có trong phiếu — tick món đó và ghi tổng số thực nhận, không thêm ngoài phiếu.', trim(x ->> 'name');
    end if;
    if coalesce(x ->> 'unit', '') ~ '[0-9]' then raise exception 'ĐVT chỉ ghi chữ (vd: Kg, Hộp, Chai) — số lượng ghi ở ô bên cạnh.'; end if;
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_received)
    values (p_id, k, nullif(trim(coalesce(x ->> 'code', '')), ''), trim(x ->> 'name'), nullif(trim(coalesce(x ->> 'unit', '')), ''), (x ->> 'qty')::numeric) returning id into nid;
    ids := ids || to_jsonb(nid);
  end loop;
  perform public.app_log('hang_hoa_ngoai_phieu', 'id=' || p_id || ' thêm ' || jsonb_array_length(ids) || ' món');
  return ids;
end $function$;

create or replace function public.app__hh_step_left(i public.delivery_invoices)
 returns text language sql stable security definer set search_path = public as $function$
  select case when i.state = 'dang_chuyen' then 'Chưa nhận hàng'
              when i.recon_at is null and i.deliv_path is null and i.bu_path is null then 'Chờ kế toán tải hoá đơn bù (tài xế không mang hoá đơn giao), rồi quản lý xác nhận soát xong'   -- tệp 336
              when i.recon_at is null then 'Chưa quản lý đối soát'
              when i.doc_no is null then case when i.split_from is not null then 'Hàng thừa chưa có hoá đơn kho' else 'Chưa ghép hoá đơn kho' end
              when i.split_from is null and i.kt_at is null then 'Chưa kế toán đối soát'
              else null end
$function$;

create or replace function public.app__hh_tt_ly_do(i public.delivery_invoices)
 returns text language sql stable security definer set search_path = public as $function$
  select case when i.doc_no is null then case when i.state = 'dang_chuyen' then 'Hàng đang tới, chưa có hoá đơn kho'
                                               when i.recon_at is not null then 'Chờ kế toán ghép hoá đơn kho'
                                               else public.app__hh_step_left(i) end   -- tệp 336: chưa soát xong thì nói đúng người đang phải làm
              when coalesce(i.total, 0) <= 0 then 'Phiếu chưa có tổng tiền'
              else coalesce(public.app__hh_step_left(i), case when i.ivt_at is null then 'Chưa tích Đã nhập kho IVT' end) end   -- tệp 319
$function$;

insert into public.app_migrations(file) values ('336_giao_hang_dot4.sql') on conflict (file) do nothing;
