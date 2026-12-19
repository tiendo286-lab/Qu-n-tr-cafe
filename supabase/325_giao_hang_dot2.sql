-- Hàng hoá — rà soát giao hàng, đợt 2 (anh Tiến 19/12/2026 "Làm ngay"; huỷ món thiếu: "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy").
--  1. Huỷ món ở Kiểm soát: kế toán vẫn huỷ được (không cần Chủ duyệt) nhưng lý do phải rõ — ít nhất 3 chữ; Lịch sử phiếu lưu món, số, đơn vị,
--     tiền (theo giá phiếu), lý do; Hoàn tác cũng lưu số / tiền và trạng thái trước đó.
--  2. Khoá Kiểm soát: phiếu đã nằm trong lần trả kho / Chủ đã tích / kế toán đã tích "Đã nhập kho IVT" thì không huỷ, không hoàn tác,
--     không xử lý món của phiếu đó nữa (xét cả phiếu chứa dòng hàng bù); danh sách Kiểm soát trả thêm 'khoa' (câu lý do) để web ẩn nút;
--     xoá dòng đang là hàng bù cho món thiếu của phiếu đã khoá → báo lỗi (không tự mở lại món thiếu).
--  Không đổi dữ liệu, không đổi công thức tiền (app__nh_month_total, Trả kho). Chạy lại nhiều lần không lỗi.

-- ===== 1. Huỷ món: lý do rõ + lịch sử đủ =====
-- lý do rõ = ít nhất 3 chữ: cụm cách nhau bởi khoảng trắng, mỗi cụm có ít nhất một ký tự không phải dấu câu ("đã giao", "ok ok", ". . ." không đủ)
create or replace function public.app__hh_ly_do_ro(p text) returns boolean language sql immutable set search_path = public as $$
  select count(*) >= 3 from regexp_split_to_table(trim(coalesce(p, '')), '\s+') w where w ~ '[^[:punct:]]'
$$;

create or replace function public.app__gh_ev_fu() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.app__gh_ev(new.invoice_id, 'fu_tao', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty));
    return new;
  end if;
  if old.status is distinct from new.status then
    if new.status = 'xong' then
      perform public.app__gh_ev(new.invoice_id, 'fu_xong', jsonb_build_object('loai', new.kind, 'name', new.name, 'ref', new.resolved_ref, 'tien', new.resolved_amount, 'note', new.note));
    elsif new.status = 'huy' then
      -- tệp 325: lưu đủ món / số / đơn vị / tiền theo giá phiếu / lý do (app_gh_history bỏ 'tien' với người không xem tiền)
      perform public.app__gh_ev(new.invoice_id, 'fu_huy', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty, 'tien', new.amount, 'note', new.note));
    else
      perform public.app__gh_ev(new.invoice_id, 'fu_hoan_tac', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty,
        'tien', case when old.status = 'xong' then old.resolved_amount else new.amount end, 'tu', old.status));
    end if;
  end if;
  return new;
end $$;

-- ===== 2. Khoá Kiểm soát sau trả kho / Chủ tích / tích IVT =====
-- câu khoá của một phiếu (null = chưa khoá); thứ tự: đã trả → Chủ tích → IVT (dùng lại đúng câu cũ của app__hh_tt_khoa / app_ivt_nhap)
create or replace function public.app__gh_fu_khoa(p_inv bigint) returns text language sql stable security definer set search_path = public as $$
  select case when i.id is null then null
              when public.app__hh_tra(i.id) is not null then 'Phiếu ' || coalesce(i.doc_no, '#' || i.id) || ' đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.'
              when exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) then 'Chủ đã tích phiếu ' || coalesce(i.doc_no, '#' || i.id) || ' để trả kho — Chủ bỏ tích trước.'
              when i.ivt_at is not null then 'Kế toán đã tích "Đã nhập kho IVT" cho phiếu ' || coalesce(i.doc_no, '#' || i.id) || ' — kế toán bỏ tích trước.' end
  from (select 1) one left join public.delivery_invoices i on i.id = p_inv
$$;

create or replace function public.app__gh_fu_json(f public.delivery_followups) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', f.id, 'branch_id', f.branch_id, 'invoice_id', f.invoice_id, 'line_id', f.line_id, 'kind', f.kind, 'name', f.name, 'unit', f.unit,
    'qty', f.qty, 'price', case when public.app__nh_money() then f.price end, 'amount', case when public.app__nh_money() then f.amount end,
    'status', f.status, 'note', f.note, 'created_at', f.created_at, 'resolved_at', f.resolved_at, 'resolved_by', public.app__acc_name(f.resolved_by),
    'resolved_ref', f.resolved_ref, 'resolved_amount', case when public.app__nh_money() then f.resolved_amount end, 'resolved_month', f.resolved_month,
    'resolved_doc', (select d.doc_no from public.delivery_invoices d where d.id = f.resolved_invoice_id),
    'doc_no', d.doc_no, 'work_date', d.work_date,
    'received_date', public.app__nh_loc_date(d, 'nhan'), 'recon_date', coalesce(left(d.recon_at, 10), left(f.created_at, 10)),
    'extra', (select l.qty_invoice is null from public.delivery_lines l where l.id = f.line_id),
    'days', (public.app__nh_today()::date - left(f.created_at, 10)::date))
    || jsonb_build_object('how', f.resolved_how, 'bu_got', public.app__gh_bu_got(f.id),   -- tệp 210
         'bu_wait', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is null),
         'bu_at', (select max(x.received_at) from public.delivery_bu_items x where x.followup_id = f.id),
         'bu_by', (select public.app__acc_name(x.received_by) from public.delivery_bu_items x where x.followup_id = f.id order by x.id desc limit 1),
         'khoa', coalesce(public.app__gh_fu_khoa(f.invoice_id), public.app__gh_fu_khoa(f.resolved_invoice_id)))   -- tệp 325
  from (select 1) one left join public.delivery_invoices d on d.id = f.invoice_id
$$;

create or replace function public.app_gh_fu_undo(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups; m text;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status = 'cho' then return; end if;
  m := coalesce(public.app__gh_fu_khoa(f.invoice_id), public.app__gh_fu_khoa(f.resolved_invoice_id));   -- tệp 325: cả phiếu chứa dòng hàng bù
  if m is not null then raise exception '%', m; end if;
  if coalesce(f.resolved_how, '') = 'nhan_bu' then
    raise exception 'Món này đóng bằng hàng giao bù kế toán đã chốt — kế toán bấm Bỏ chốt ở trang Hàng hoá (dòng "Hàng thiếu" của phiếu gốc) để mở lại.';   -- tệp 210, 323
  end if;
  if f.resolved_month is not null and public.app__fin_locked(f.branch_id, f.resolved_month || '-01') then raise exception 'Tháng này đã chốt.'; end if;
  update public.delivery_lines set bu_followup_id = null where bu_followup_id = f.id;
  update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null,
         resolved_at = null, resolved_by = null where id = p_id;
end $$;

create or replace function public.app_gh_fu_resolve(p_id bigint, p_line bigint, p_ref text, p_amount bigint, p_note text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups; l public.delivery_lines; i public.delivery_invoices; t text := public.app__nh_today(); m text;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null then raise exception 'Không tìm thấy.'; end if;
  if f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  m := public.app__gh_fu_khoa(f.invoice_id); if m is not null then raise exception '%', m; end if;   -- tệp 325
  if f.kind = 'bu' then
    if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
      raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
    end if;
    select * into l from public.delivery_lines where id = p_line for update;
    select * into i from public.delivery_invoices where id = l.invoice_id;
    m := public.app__gh_fu_khoa(i.id); if m is not null then raise exception '%', m; end if;   -- tệp 325
    if l.id is null or i.branch_id <> f.branch_id or i.doc_no is null then raise exception 'Chọn dòng hàng giao bù trong phiếu xuất của cùng cơ sở.'; end if;
    if l.bu_followup_id is not null then raise exception 'Dòng này đã được dùng cho món giao bù khác.'; end if;
    if i.recon_at is null or l.checked_at is null then raise exception 'Phiếu % chưa đối soát xong — quản lý đối soát xong rồi mới chọn làm hàng giao bù.', i.doc_no; end if;   -- tệp 255
    if coalesce(l.qty_checked, l.qty_received, 0) <= 0 then raise exception 'Dòng này thực nhận 0 — hàng bù chưa tới.'; end if;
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

-- xoá dòng đang là hàng bù (đường nội bộ: mở lại đối soát, bỏ ghép, xoá phiếu…) → món thiếu tự mở lại như cũ, trừ khi phiếu thiếu đã khoá
create or replace function public.app__gh_bu_mat() returns trigger language plpgsql security definer set search_path = public as $$
declare f public.delivery_followups; m text;
begin
  select * into f from public.delivery_followups where id = old.bu_followup_id;
  if f.id is not null and f.kind = 'bu' and f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu' then
    m := public.app__gh_fu_khoa(f.invoice_id);   -- tệp 325
    if m is not null then raise exception 'Dòng % đang là hàng giao bù cho món thiếu % — %', old.name, f.name, m; end if;
    update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null, resolved_at = null, resolved_by = null
     where id = f.id;
  end if;
  return null;
end $$;

create or replace function public.app_gh_fu_cancel(p_id bigint, p_reason text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups; m text;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  m := public.app__gh_fu_khoa(f.invoice_id); if m is not null then raise exception '%', m; end if;   -- tệp 325
  if not public.app__hh_ly_do_ro(p_reason) then raise exception 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").'; end if;   -- tệp 325
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
  end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $$;

revoke all on function public.app__hh_ly_do_ro(text), public.app__gh_fu_khoa(bigint) from public, anon, authenticated;

insert into public.app_migrations(file) values ('325_giao_hang_dot2.sql') on conflict (file) do nothing;
