-- Hàng hoá — rà soát giao hàng, đợt 2 (anh Tiến 19/12/2026 "Làm ngay"; huỷ món thiếu: "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy").
--  1. Huỷ món ở Kiểm soát: kế toán vẫn huỷ được (không cần Chủ duyệt) nhưng lý do phải rõ — ít nhất 3 chữ; Lịch sử phiếu lưu món, số, đơn vị,
--     tiền (theo giá phiếu), lý do; Hoàn tác cũng lưu số / tiền và trạng thái trước đó.
--  2. Khoá Kiểm soát: phiếu đã nằm trong lần trả kho / Chủ đã tích / kế toán đã tích "Đã nhập kho IVT" thì không huỷ, không hoàn tác,
--     không xử lý món của phiếu đó nữa (xét cả phiếu chứa dòng hàng bù); danh sách Kiểm soát trả thêm 'khoa' (câu lý do) để web ẩn nút;
--     xoá dòng đang là hàng bù cho món thiếu của phiếu đã khoá → báo lỗi (không tự mở lại món thiếu).
--  3. "Đã giao bù" bấm tay ở Kiểm soát chỉ nhận hàng nhận DƯ NGOÀI HOÁ ĐƠN (dòng của phiếu hàng thừa tách ra / lần nhận không hoá đơn,
--     đã đối soát), CÙNG MÓN, ĐỦ SỐ còn thiếu — không còn chọn được dòng đã có trên phiếu xuất khác (kiểu cũ làm trả hai lần);
--     dòng chưa có phiếu xuất nên không đổi tiền; ghép phiếu xuất vào lần nhận có dòng đang là hàng bù → báo "Hoàn tác ở Kiểm soát trước".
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
    m := public.app__gh_bu_tay_loi(f, l); if m is not null then raise exception '%', m; end if;   -- tệp 325: chỉ hàng dư ngoài hoá đơn, cùng món, đủ số
    if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của lần nhận này đã chốt.'; end if;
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

-- ===== 3. "Đã giao bù" bấm tay: chỉ hàng nhận dư ngoài hoá đơn, cùng món, đủ số =====
-- số còn dư của một dòng: số nhận cuối − số trên phiếu xuất − phần đã tách sang phiếu hàng thừa − phần đã tính là giao bù (tệp 224 / 324)
create or replace function public.app__gh_du(l public.delivery_lines) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.qty_invoice, 0) - coalesce(l.split_qty, 0) - public.app__gh_bu_link_qty(l.id)
$$;
-- lý do dòng l KHÔNG dùng được làm hàng bù cho món thiếu f (null = dùng được) — dùng chung cho hộp chọn và lúc lưu
create or replace function public.app__gh_bu_tay_loi(f public.delivery_followups, l public.delivery_lines) returns text language plpgsql stable security definer set search_path = public as $$
declare i public.delivery_invoices; d numeric;
begin
  select * into i from public.delivery_invoices where id = l.invoice_id;
  if l.id is null or i.id is null or i.branch_id <> f.branch_id or i.id = f.invoice_id then return 'Chọn dòng hàng nhận dư ở một lần nhận khác của cùng cơ sở.'; end if;
  if i.doc_no is not null then
    return 'Chỉ chọn được hàng nhận dư ngoài hoá đơn (phiếu hàng thừa tách ra hoặc lần nhận không hoá đơn) — dòng ' || l.name || ' đã có trên phiếu xuất ' || i.doc_no || '.';
  end if;
  if i.recon_at is null or l.checked_at is null then return 'Lần nhận có dòng ' || l.name || ' chưa đối soát xong — quản lý đối soát xong rồi mới chọn làm hàng giao bù.'; end if;
  if l.bu_followup_id is not null then return 'Dòng này đã được dùng cho món giao bù khác.'; end if;
  if exists (select 1 from public.delivery_followups x where x.line_id = l.id and x.status <> 'huy') then return 'Dòng ' || l.name || ' đang có món chờ xử lý riêng ở Kiểm soát.'; end if;
  if not public.app__gh_bu_same(f, l) then return 'Dòng ' || l.name || ' không cùng món với món thiếu ' || f.name || ' — chọn đúng món.'; end if;
  d := public.app__gh_du(l);
  if d < f.qty then
    return 'Dòng ' || l.name || ' chỉ còn dư ' || public.app__gh_so(greatest(d, 0)) || coalesce(' ' || l.unit, '') || ' — không đủ ' || public.app__gh_so(f.qty) || coalesce(' ' || f.unit, '') || ' còn thiếu.';
  end if;
  return null;
end $$;

-- hộp chọn "Đã giao bù": các dòng dùng được, ở lần nhận từ ngày giao của phiếu thiếu tới 45 ngày sau
create or replace function public.app_gh_bu_lines(p_followup bigint) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f public.delivery_followups; w text;
begin
  perform public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_followup;
  if f.id is null then raise exception 'Không tìm thấy món chờ giao bù.'; end if;
  select coalesce(d.work_date, left(f.created_at, 10)) into w from (select 1) one left join public.delivery_invoices d on d.id = f.invoice_id;
  return coalesce((select jsonb_agg(jsonb_build_object('line_id', l.id, 'invoice_id', i.id, 'doc_no', i.doc_no, 'split', i.split_from is not null,
            'work_date', coalesce(i.received_date, i.work_date), 'name', l.name, 'unit', l.unit, 'qty', coalesce(l.qty_checked, l.qty_received), 'du', public.app__gh_du(l),
            'amount', l.amount, 'same', true) order by i.work_date, i.id, l.sort)
     from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
    where i.branch_id = f.branch_id and i.id <> f.invoice_id and i.doc_no is null and i.recon_at is not null
      and i.work_date >= w and i.work_date <= (w::date + 45)::text and public.app__gh_bu_tay_loi(f, l) is null), '[]');
end $$;

-- ghép phiếu xuất (doc_no null → có): lần nhận có dòng đang là hàng bù ở Kiểm soát → chặn; còn lại như cũ (tính món theo dõi)
create or replace function public.app__nh_doc_trg() returns trigger language plpgsql security definer set search_path = public as $$
declare l public.delivery_lines; f public.delivery_followups;
begin
  if old.doc_no is null and new.doc_no is not null then   -- tệp 325
    select * into l from public.delivery_lines where invoice_id = new.id and bu_followup_id is not null order by id limit 1;
    if l.id is not null then
      select * into f from public.delivery_followups where id = l.bu_followup_id;
      raise exception 'Dòng % của lần nhận này đã được kế toán dùng làm hàng giao bù cho món thiếu % của phiếu % — kế toán Hoàn tác ở Kiểm soát trước rồi mới ghép phiếu xuất.',
        l.name, f.name, coalesce((select d.doc_no from public.delivery_invoices d where d.id = f.invoice_id), '#' || f.invoice_id);
    end if;
  end if;
  if new.recon_at is not null and new.doc_no is not null and old.doc_no is null then perform public.app__nh_followups(new.id); end if;
  return new;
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

revoke all on function public.app__hh_ly_do_ro(text), public.app__gh_fu_khoa(bigint), public.app__gh_du(public.delivery_lines),
  public.app__gh_bu_tay_loi(public.delivery_followups, public.delivery_lines) from public, anon, authenticated;

insert into public.app_migrations(file) values ('325_giao_hang_dot2.sql') on conflict (file) do nothing;
