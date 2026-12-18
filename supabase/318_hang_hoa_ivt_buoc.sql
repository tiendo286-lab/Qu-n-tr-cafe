-- 318_hang_hoa_ivt_buoc.sql — Hàng hoá theo phiếu IVT đợt 2 (anh Tiến chốt 17/12/2026; thiết kế tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md)
--  1. Kế toán chọn SỐ CUỐI từng món (theo nhân viên / theo quản lý / số khác có ghi chú) → hàng thiếu / thừa tính lại theo số đó.
--     Số quản lý thấy giữ ở ql_qty / ql_note; số chính thức vẫn là coalesce(qty_checked, qty_received) như cũ (máy bên dưới không đổi).
--  2. Kế toán tích "Đã nhập kho IVT" (ivt_at / ivt_by) sau khi soát xong (hoặc phiếu cũ / phiếu hàng thừa), không còn món thiếu chờ kho mang.
--  3. Quyền theo bước: nhân viên sửa tới khi quản lý soát món đầu; quản lý mở lại tới khi kế toán soát món đầu;
--     sau đó chỉ kế toán / Chủ mở lại, bắt buộc lý do (app_hh_mo_lai). Phiếu đã tích nhập kho IVT thì khoá.
--  4. Lúc lên web: phiếu Chủ đã tích trả hoặc đã nằm trong lần trả (chưa huỷ) coi như đã nhập kho IVT (ivt_by = null).
-- Chạy lại nhiều lần không sao. Không đổi tiền, không đổi luật trả kho (luật trả mới ở tệp 319).

alter table public.delivery_lines add column if not exists kt_qty numeric, add column if not exists kt_note text,
  add column if not exists ql_qty numeric, add column if not exists ql_note text;
alter table public.delivery_invoices add column if not exists ivt_at text, add column if not exists ivt_by bigint;

-- ---------------------------------------------------------------- 3. nhân viên sửa tới khi quản lý soát món đầu (bỏ luật "chỉ trong ngày nhận")
create or replace function public.app__gh_can_edit(i public.delivery_invoices) returns void
language plpgsql security definer set search_path to 'public' as $function$
begin
  if i.id is null then raise exception 'Không tìm thấy lần giao hàng.'; end if;
  if not coalesce(public.app__gh_branch_ok(i.branch_id, case when i.state = 'dang_chuyen' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  if i.recon_at is not null then raise exception 'Quản lý đã đối soát hàng này nên không sửa được nữa.'; end if;
  if i.state = 'dang_chuyen' then
    if i.work_date > public.app__nh_today() then raise exception 'Phiếu này giao ngày % — chưa tới ngày.', to_char(i.work_date::date, 'DD/MM'); end if;
    return;
  end if;
  -- tệp 318 (anh Tiến 17/12, quyền theo bước): thay luật "chỉ sửa trong ngày nhận"
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false))
     and exists (select 1 from public.delivery_lines l where l.invoice_id = i.id and l.checked_at is not null) then
    raise exception 'Quản lý đã bắt đầu soát lần nhận này — muốn sửa thì nhờ quản lý Bỏ soát, hoặc kế toán / Chủ mở lại.';
  end if;
end $function$;

-- ---------------------------------------------------------------- dữ liệu phiếu cho web (app_nh_list, trang một phiếu)
do $$ declare d text; a1 text; a2 text; a3 text; x text;
begin
  d := pg_get_functiondef('public.app__nh_json(public.delivery_invoices, boolean)'::regprocedure);
  if position('tệp 318' in d) > 0 then return; end if;
  a1 := $v$'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and i.received_date = today,$v$;
  a2 := $v$'kt_checked_by', public.app__acc_name(l.kt_checked_by))$v$;
  a3 := $v$|| jsonb_build_object('kt_at', i.kt_at, 'kt_by', public.app__acc_name(i.kt_by))$v$;
  foreach x in array array[a1, a2, a3] loop
    if (length(d) - length(replace(d, x, ''))) / length(x) <> 1 then raise exception '318: app__nh_json đổi khác dự kiến (%)', left(x, 40); end if;
  end loop;
  d := replace(d, a1, $v$'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and not exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.checked_at is not null),   -- tệp 318: nhân viên sửa tới khi quản lý soát món đầu$v$);
  d := replace(d, a2, $v$'kt_checked_by', public.app__acc_name(l.kt_checked_by), 'kt_qty', l.kt_qty, 'kt_note', l.kt_note, 'ql_qty', l.ql_qty, 'ql_note', l.ql_note)$v$);
  d := replace(d, a3, a3 || $v$
    || jsonb_build_object('ivt_at', i.ivt_at, 'ivt_by', public.app__acc_name(i.ivt_by), 'ivt_tu_dong', i.ivt_at is not null and i.ivt_by is null,   -- tệp 318
         'kt_bat_dau', i.kt_at is not null or exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.kt_checked_at is not null),
         'thieu', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'got', public.app__gh_bu_got(f.id),
                    'cho_ql', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is null)) order by f.id)
                  from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho'), '[]'))$v$);
  execute d;
end $$;

-- ---------------------------------------------------------------- mở lại lượt quản lý (dùng chung: quản lý tự mở / kế toán, Chủ mở có lý do)
create or replace function public.app__gh_mo_lai_ql(p_id bigint, p_acc bigint) returns void
language plpgsql security definer set search_path to 'public' as $function$
declare i public.delivery_invoices; sp public.delivery_invoices;
begin
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  if i.doc_no is not null then perform public.app__gh_fin_need(i.branch_id, i.work_date); end if;   -- tệp 243
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — muốn sửa thì mở lại đối soát phiếu gốc.'; end if;   -- tệp 211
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

drop function if exists public.app_gh_recon_reopen(bigint);
create or replace function public.app_gh_recon_reopen(p_id bigint, p_reason text default null) returns void
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; i public.delivery_invoices;
begin
  a := public.app__need('doi_soat');
  perform public.app__hh_cs_need((select i2.branch_id from public.delivery_invoices i2 where i2.id = p_id));   -- tệp 265 (a4.29)
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  -- tệp 318 (quyền theo bước): kế toán đã bắt đầu soát thì quản lý không tự mở lại
  if i.kt_at is not null or exists (select 1 from public.delivery_lines l where l.invoice_id = p_id and l.kt_checked_at is not null) then
    raise exception 'Kế toán đã bắt đầu soát lần nhận này — nhờ kế toán hoặc Chủ mở lại (ghi lý do).';
  end if;
  perform public.app__gh_mo_lai_ql(p_id, a.id);
end $function$;

-- ---------------------------------------------------------------- 1. kế toán chọn số cuối
create or replace function public.app__ivt_doi_so(p_inv bigint, p_line bigint, p_qty numeric, p_note text, p_tra boolean) returns void
language plpgsql security definer set search_path to 'public' as $function$
declare sp public.delivery_invoices; l public.delivery_lines; bx record;
begin
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_inv) then
    raise exception 'Phiếu này đã có hàng giao bù — không đổi số được. Xoá / bỏ xác nhận phần giao bù trước.'; end if;
  -- giao bù giữa hai phiếu (tệp 224, rà soát 18/12): hàng thừa phiếu này đã tính bù cho phiếu khác, hoặc phiếu khác đang ghi bù cho món thiếu phiếu này
  for bx in select d.id, d.doc_no from public.delivery_bu_links k join public.delivery_lines y on y.id = k.line_id
             join public.delivery_followups f on f.id = k.followup_id join public.delivery_invoices d on d.id = f.invoice_id
           where y.invoice_id = p_inv limit 1 loop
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

create or replace function public.app_ivt_kt_chon(p_line bigint, p_qty numeric, p_note text, p_bo boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices; cur numeric; nt text := nullif(trim(coalesce(p_note, '')), '');
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = (select l2.invoice_id from public.delivery_lines l2 where l2.id = p_line) for update;
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then raise exception 'Không tìm thấy món hàng.'; end if;
  if i.recon_at is null then raise exception 'Quản lý chưa đối soát xong lần nhận này.'; end if;
  if i.doc_no is null then raise exception 'Lần nhận chưa có hoá đơn kho — ghép hoá đơn trước.'; end if;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — bấm Mở lại trước khi sửa.'; end if;
  if i.split_from is not null then raise exception 'Phiếu hàng thừa không cần kế toán đối soát.'; end if;
  if p_qty is not null and (p_qty < 0 or p_qty = 'NaN'::numeric) then raise exception 'Số lượng không được âm.'; end if;
  cur := coalesce(l.qty_checked, l.qty_received, 0);
  if coalesce(p_bo, false) then
    if l.kt_qty is not null then perform public.app__ivt_doi_so(i.id, l.id, l.ql_qty, l.ql_note, true); end if;
    update public.delivery_lines set kt_checked_at = null, kt_checked_by = null, kt_note = null where id = p_line;
    perform public.app__gh_ev(i.id, 'kt_bo_soat', jsonb_build_object('name', l.name));
  elsif p_qty is null or p_qty = cur then
    update public.delivery_lines set kt_checked_at = public.vn_now_text(), kt_checked_by = a.id, kt_note = coalesce(nt, kt_note) where id = p_line;
    perform public.app__gh_ev(i.id, 'kt_soat', jsonb_build_object('name', l.name, 'unit', l.unit, 'sl', cur));
  else
    if l.kt_qty is not null and p_qty = l.ql_qty then   -- chọn lại đúng số quản lý: trả về như trước khi kế toán đổi
      perform public.app__ivt_doi_so(i.id, l.id, l.ql_qty, l.ql_note, true);
    else
      if nt is null then raise exception 'Số cuối khác số hiện tại — ghi chú lý do.'; end if;
      perform public.app__ivt_doi_so(i.id, l.id, p_qty, 'Kế toán chốt: ' || nt, false);
    end if;
    update public.delivery_lines set kt_checked_at = public.vn_now_text(), kt_checked_by = a.id, kt_note = nt where id = p_line;
    perform public.app__gh_ev(i.id, 'kt_chon', jsonb_build_object('name', l.name, 'unit', l.unit, 'tu', cur, 'sang', p_qty, 'note', nt));
  end if;
  return jsonb_build_object('ok', true,
    'left', (select count(*) from public.delivery_lines x where x.invoice_id = i.id and x.kt_checked_at is null and (x.qty_invoice is not null or coalesce(x.qty_checked, x.qty_received, 0) > 0)),
    'thieu', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho'),
    'tach', exists (select 1 from public.delivery_invoices s where s.split_from = i.id));
end $function$;

-- trang một phiếu (cũ) bấm "Bỏ" món kế toán đã soát: đi cùng đường, trả số quản lý nếu kế toán đã đổi
create or replace function public.app_gh_kt_uncheck(p_line bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare l public.delivery_lines;
begin
  perform public.app__need('ke_toan');
  select * into l from public.delivery_lines where id = p_line;
  if l.id is null then raise exception 'Không tìm thấy món hàng.'; end if;
  if l.kt_checked_at is null and l.kt_qty is null then return jsonb_build_object('ok', true); end if;
  return public.app_ivt_kt_chon(p_line, null, null, true);
end $function$;

-- trang một phiếu (cũ) bấm "Khớp": cũng đi qua app_ivt_kt_chon — khoá cả phiếu trước món, nên quản lý mở lại cùng lúc không lọt (rà soát 18/12)
create or replace function public.app_gh_kt_check(p_line bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
begin
  return public.app_ivt_kt_chon(p_line, null, null, false);
end $function$;

-- ---------------------------------------------------------------- 2. kế toán tích "Đã nhập kho IVT"
create or replace function public.app_ivt_nhap(p_id bigint, p_bo boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; i public.delivery_invoices; n int;
begin
  if not coalesce(public.app_can('ke_toan'), false) then raise exception 'Chỉ kế toán tích "Đã nhập kho IVT".'; end if;
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  if public.app__hh_tra(p_id) is not null then raise exception 'Phiếu đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.'; end if;
  if exists (select 1 from public.hh_ticks t where t.invoice_id = p_id) then raise exception 'Chủ đã tích phiếu này để trả kho — Chủ bỏ tích trước.'; end if;
  if coalesce(p_bo, false) then
    if i.ivt_at is not null then
      update public.delivery_invoices set ivt_at = null, ivt_by = null where id = p_id;
      perform public.app__gh_ev(p_id, 'ivt_bo', '{}');
    end if;
  elsif i.ivt_at is null then
    if i.doc_no is null then raise exception 'Phiếu chưa có phiếu kho — tải / ghép phiếu kho trước.'; end if;
    if i.kt_at is null and i.cu_at is null and i.split_from is null then raise exception 'Kế toán chưa soát xong phiếu này.'; end if;
    select count(*) into n from public.delivery_followups f where f.invoice_id = p_id and f.kind = 'bu' and f.status = 'cho';
    if n > 0 then raise exception 'Còn % món thiếu chờ kho mang — đủ hàng mới nhập kho IVT.', n; end if;
    update public.delivery_invoices set ivt_at = public.vn_now_text(), ivt_by = a.id where id = p_id;
    perform public.app__gh_ev(p_id, 'ivt_nhap', '{}');
  end if;
  return jsonb_build_object('ok', true, 'ivt_at', (select x.ivt_at from public.delivery_invoices x where x.id = p_id));
end $function$;

create or replace function public.app__hh_ivt_khoa() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if old.ivt_at is null then return coalesce(new, old); end if;
  if tg_op = 'DELETE' or new.doc_no is distinct from old.doc_no or new.total is distinct from old.total or new.branch_id is distinct from old.branch_id
     or new.work_date is distinct from old.work_date or new.state is distinct from old.state
     or (old.kt_at is not null and new.kt_at is null) or (old.recon_at is not null and new.recon_at is null) then
    raise exception 'Kế toán đã tích "Đã nhập kho IVT" cho phiếu % — kế toán bỏ tích trước.', coalesce(old.doc_no, '#' || old.id);
  end if;
  return new;
end $function$;
drop trigger if exists hh_ivt_khoa on public.delivery_invoices;
create trigger hh_ivt_khoa before update or delete on public.delivery_invoices for each row execute function public.app__hh_ivt_khoa();

create or replace function public.app_gh_kt_reopen(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; i public.delivery_invoices;
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.kt_at is null then raise exception 'Lần nhận này kế toán chưa đối soát xong.'; end if;
  if i.ivt_at is not null then raise exception 'Kế toán đã tích "Đã nhập kho IVT" cho phiếu này — bỏ tích trước rồi mới mở lại.'; end if;   -- tệp 318
  if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của lần nhận này đã chốt — không mở lại được.'; end if;
  perform set_config('app.gh_kt', '1', true);
  update public.delivery_invoices set kt_at = null, kt_by = null where id = p_id;
  perform set_config('app.gh_kt', '', true);
  perform public.app__gh_ev(p_id, 'kt_mo_lai', '{}');
  perform public.app_log('hang_hoa_kt_mo_lai', 'id=' || p_id);
  return jsonb_build_object('ok', true);
end $function$;

-- ---------------------------------------------------------------- 3. mở lại theo bước, có lý do
create or replace function public.app_hh_mo_lai(p_id bigint, p_buoc text, p_reason text) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts := public.app_account(); i public.delivery_invoices; ly text := nullif(trim(coalesce(p_reason, '')), '');
        kt boolean := coalesce(public.app_can('ke_toan'), false); bd boolean; ten text := 'Kế toán';
begin
  if a.id is null then raise exception 'Bạn chưa đăng nhập.'; end if;
  if coalesce(p_buoc, '') not in ('kt', 'ql', 'nv') then raise exception 'Bước không hợp lệ.'; end if;
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy lần nhận.'; end if;
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — mở lại ở phiếu gốc.'; end if;
  bd := i.kt_at is not null or exists (select 1 from public.delivery_lines l where l.invoice_id = p_id and l.kt_checked_at is not null);
  if p_buoc = 'kt' or bd then
    if not kt then raise exception 'Kế toán đã bắt đầu soát — chỉ kế toán hoặc Chủ mở lại được.'; end if;
    if ly is null then raise exception 'Ghi lý do mở lại.'; end if;
  elsif not kt then
    perform public.app__need('doi_soat');
    perform public.app__hh_cs_need(i.branch_id);
  end if;
  if p_buoc = 'kt' and i.kt_at is null then raise exception 'Kế toán chưa soát xong lần nhận này.'; end if;
  if i.ivt_at is not null then raise exception 'Kế toán đã tích "Đã nhập kho IVT" cho phiếu này — bỏ tích trước rồi mới mở lại.'; end if;
  if i.kt_at is not null then
    if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của lần nhận này đã chốt — không mở lại được.'; end if;
    perform set_config('app.gh_kt', '1', true);
    update public.delivery_invoices set kt_at = null, kt_by = null where id = p_id;
    perform set_config('app.gh_kt', '', true);
  end if;
  if p_buoc in ('ql', 'nv') then
    if i.recon_at is not null then perform public.app__gh_mo_lai_ql(p_id, a.id); end if;
    if p_buoc = 'nv' then
      update public.delivery_lines set qty_checked = null, check_note = null, checked_by = null, checked_at = null where invoice_id = p_id and checked_at is not null;
    end if;
  end if;
  perform public.app__gh_ev(p_id, 'mo_lai', jsonb_build_object('buoc', p_buoc, 'ly_do', ly));
  perform public.app_log('hang_hoa_mo_lai_buoc', 'id=' || p_id || ' ' || p_buoc || coalesce(' · ' || ly, ''));
  if ly is not null then
    ten := public.app__acc_name(a.id);
    perform public.app__nh_notify(i.branch_id,
      case p_buoc when 'kt' then 'Mở lại kế toán soát ' when 'ql' then 'Trả lại quản lý soát lại ' else 'Trả lại nhân viên sửa ' end || coalesce(i.doc_no, 'lần nhận chưa có phiếu'),
      ten || ': ' || ly, '/hang-hoa?id=' || p_id, p_buoc <> 'kt', p_buoc = 'kt');
  end if;
  return jsonb_build_object('ok', true);
end $function$;

-- ---------------------------------------------------------------- 4. lúc lên web: phiếu đã tích trả / đã trả coi như đã nhập kho IVT
update public.delivery_invoices i set ivt_at = public.vn_now_text(), ivt_by = null
 where i.ivt_at is null and (exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) or public.app__hh_tra(i.id) is not null);

revoke all on function public.app__gh_mo_lai_ql(bigint, bigint), public.app__ivt_doi_so(bigint, bigint, numeric, text, boolean), public.app__hh_ivt_khoa() from public, anon, authenticated;
revoke all on function public.app_ivt_kt_chon(bigint, numeric, text, boolean), public.app_ivt_nhap(bigint, boolean), public.app_hh_mo_lai(bigint, text, text),
  public.app_gh_recon_reopen(bigint, text), public.app_gh_kt_uncheck(bigint), public.app_gh_kt_reopen(bigint) from public, anon;
grant execute on function public.app_ivt_kt_chon(bigint, numeric, text, boolean), public.app_ivt_nhap(bigint, boolean), public.app_hh_mo_lai(bigint, text, text),
  public.app_gh_recon_reopen(bigint, text), public.app_gh_kt_uncheck(bigint), public.app_gh_kt_reopen(bigint) to authenticated;

insert into public.app_migrations(file) values ('318_hang_hoa_ivt_buoc.sql') on conflict (file) do nothing;
