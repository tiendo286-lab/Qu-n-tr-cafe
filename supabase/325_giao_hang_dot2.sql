-- Hàng hoá — rà soát giao hàng, đợt 2 (anh Tiến 19/12/2026 "Làm ngay"; huỷ món thiếu: "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy").
--  1. Huỷ món ở Kiểm soát: kế toán vẫn huỷ được (không cần Chủ duyệt) nhưng lý do phải rõ — ít nhất 3 chữ; Lịch sử phiếu lưu món, số, đơn vị,
--     tiền (theo giá phiếu), lý do; Hoàn tác cũng lưu số / tiền và trạng thái trước đó.
--  2. Khoá Kiểm soát: phiếu đã nằm trong lần trả kho / Chủ đã tích / kế toán đã tích "Đã nhập kho IVT" thì không huỷ, không hoàn tác,
--     không xử lý món của phiếu đó nữa (xét cả phiếu chứa dòng hàng bù); danh sách Kiểm soát trả thêm 'khoa' (câu lý do) để web ẩn nút;
--     xoá dòng đang là hàng bù cho món thiếu của phiếu đã khoá → báo lỗi (không tự mở lại món thiếu).
--  3. "Đã giao bù" bấm tay ở Kiểm soát chỉ nhận hàng nhận DƯ NGOÀI HOÁ ĐƠN (dòng của phiếu hàng thừa tách ra / lần nhận không hoá đơn,
--     đã đối soát), CÙNG MÓN, ĐỦ SỐ còn thiếu — không còn chọn được dòng đã có trên phiếu xuất khác (kiểu cũ làm trả hai lần);
--     dòng chưa có phiếu xuất nên không đổi tiền; ghép phiếu xuất vào lần nhận có dòng đang là hàng bù → báo "Hoàn tác ở Kiểm soát trước".
--  4. Ba nút cũ không làm mất hàng giao bù:
--     * Ghép tên (gộp món nhân viên gõ sai): chặn khi món thiếu của dòng đã có lần nhận bù / đang được "tính là giao bù" từ lần nhận khác,
--       khi kế toán đã huỷ / xử lý món thiếu đó (trước đây gộp xong tạo lại món thiếu kế toán đã huỷ), khi kế toán đã chọn số cho món
--       (trước đây "Bỏ" của kế toán trả về số trước khi gộp), khi dòng hàng thừa tách ra đang là hàng bù.
--     * Mở lại đối soát (app__gh_mo_lai_ql: nút Mở lại của quản lý và "trả lại quản lý / nhân viên") và Bỏ ghép phiếu xuất: chặn khi món thiếu
--       của phiếu đang được "tính là giao bù" ở lần nhận khác, hoặc dòng của phiếu / phiếu hàng thừa tách ra đang là hàng bù ở Kiểm soát.
--  5. Quản lý (ql) chỉ làm ở cơ sở được giao: nhận hàng / ảnh nhận hàng / giao bù / phiếu nhận (app__gh_branch_ok) và Bỏ soát (app_nh_uncheck)
--     không còn cho quản lý làm ở mọi cơ sở nhờ quyền Đối soát; Chủ, Quản lý tổng, kế toán như cũ.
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

-- ===== 4. Ba nút cũ không làm mất hàng giao bù =====
-- lần nhận p_inv (và phiếu hàng thừa tách ra từ nó) còn dính hàng giao bù mà mở lại / bỏ ghép sẽ làm mất → câu lỗi (null = không dính)
create or replace function public.app__gh_bu_giu(p_inv bigint, p_viec text) returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select 'Món thiếu ' || f.name || ' của phiếu này đang được tính là hàng giao bù ở lần nhận '
            || coalesce(d.doc_no, 'ngày ' || to_char(coalesce(d.received_date, d.work_date)::date, 'DD/MM')) || ' — quản lý bỏ "tính là giao bù" ở lần nhận đó trước rồi mới ' || p_viec || '.'
       from public.delivery_bu_links k join public.delivery_followups f on f.id = k.followup_id
       join public.delivery_lines y on y.id = k.line_id join public.delivery_invoices d on d.id = y.invoice_id
      where f.invoice_id = p_inv order by k.id limit 1),
    (select 'Dòng ' || l.name || ' của lần nhận này đang là hàng giao bù cho món thiếu ' || f.name || ' của phiếu ' || coalesce(d.doc_no, '#' || d.id)
            || ' — kế toán Hoàn tác ở Kiểm soát trước rồi mới ' || p_viec || '.'
       from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
       join public.delivery_followups f on f.id = l.bu_followup_id join public.delivery_invoices d on d.id = f.invoice_id
      where (i.id = p_inv or i.split_from = p_inv) order by l.id limit 1))
$$;

create or replace function public.app_gh_ghep_ten(p_line bigint, p_target bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; t public.delivery_lines; i public.delivery_invoices; k public.delivery_invoices;
        klid bigint; cu text := coalesce(current_setting('app.gh_trong', true), ''); q numeric; qr numeric; du boolean; xoa_k boolean := false;
begin
  a := public.app_account(); if a.id is null then raise exception 'Chưa đăng nhập.'; end if;   -- tệp 272: quyền xét theo cơ sở bên dưới
  select * into l from public.delivery_lines where id = p_line for update;
  select * into t from public.delivery_lines where id = p_target for update;
  if l.id is null or t.id is null or l.invoice_id <> t.invoice_id then raise exception 'Hai món không cùng một lần nhận — tải lại trang rồi chọn lại.'; end if;
  if l.id = t.id then raise exception 'Chọn hai món khác nhau.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id for update;
  perform public.app__hh_plan_need(i.branch_id);   -- tệp 272: Chủ / QLT / Kế toán, Quản lý quán chỉ quán mình
  if i.split_from is not null then raise exception 'Đây là phiếu hàng thừa — vào lần nhận gốc để gộp tên món.'; end if;
  if i.doc_no is null then raise exception 'Lần nhận này chưa ghép phiếu xuất của kho — ghép phiếu xuất (chọn đúng món ngay lúc ghép).'; end if;
  if l.qty_invoice is not null then raise exception 'Chỉ gộp được món nhân viên ghi mà phiếu xuất không có.'; end if;
  if coalesce(t.qty_invoice, 0) <= 0 then raise exception 'Chọn một món có trên phiếu xuất của kho.'; end if;
  if coalesce(l.qty_checked, l.qty_received, 0) <= 0 then raise exception 'Món này số nhận bằng 0 — không cần gộp.'; end if;
  if i.kt_at is not null then raise exception 'Kế toán đã đối soát xong lần nhận này — bấm Mở lại ở khung Kế toán đối soát trước rồi gộp.'; end if;
  perform public.app__gh_fin_need(i.branch_id, i.work_date);
  -- món dính hàng giao bù → không gộp (xử lý giao bù trước)
  if l.bu_followup_id is not null or t.bu_followup_id is not null
     or exists (select 1 from public.delivery_bu_links b where b.line_id in (l.id, t.id))
     or exists (select 1 from public.delivery_bu_items b where b.src_line_id = l.id) then
    raise exception 'Món này đang dính hàng giao bù — bỏ phần giao bù trước rồi mới gộp tên.';
  end if;
  -- tệp 325: món thiếu của dòng đã có lần nhận bù / đang được tính là giao bù từ lần nhận khác (trước đây gộp xong xoá mất)
  if exists (select 1 from public.delivery_followups f where f.line_id in (l.id, t.id)
              and (exists (select 1 from public.delivery_bu_items b where b.followup_id = f.id) or exists (select 1 from public.delivery_bu_links b where b.followup_id = f.id))) then
    raise exception 'Món thiếu % đã có hàng giao bù (đã nhận, hoặc đang được tính từ lần nhận khác) — bỏ phần giao bù trước rồi mới gộp tên.', t.name;
  end if;
  -- tệp 325: cả món thiếu kế toán đã huỷ (trước đây gộp xong tạo lại món thiếu đó)
  if exists (select 1 from public.delivery_followups f where f.line_id in (l.id, t.id) and f.status <> 'cho') then
    raise exception 'Món này kế toán đã xử lý ở Kiểm soát — Hoàn tác ở Kiểm soát trước rồi mới gộp tên.';
  end if;
  -- tệp 325: kế toán đã chọn số (gộp xong "Bỏ" của kế toán sẽ trả về số trước khi gộp)
  if l.kt_qty is not null or t.kt_qty is not null or l.ql_qty is not null or t.ql_qty is not null then
    raise exception 'Kế toán đã chọn số cho món % — kế toán bỏ chọn số trước rồi mới gộp tên.', case when t.kt_qty is not null or t.ql_qty is not null then t.name else l.name end;
  end if;
  -- phiếu hàng thừa đã tách món này (tệp 211)
  if l.split_qty is not null and l.split_to is not null then
    select * into k from public.delivery_invoices where id = l.split_to for update;
    if k.doc_no is not null then raise exception 'Hàng thừa của món này đã ghép phiếu xuất % — Bỏ ghép phiếu đó trước rồi mới gộp tên.', k.doc_no; end if;
    select kl.id into klid from public.delivery_lines kl where kl.invoice_id = k.id and kl.name is not distinct from l.name and kl.code is not distinct from l.code
       and kl.unit is not distinct from l.unit order by (kl.qty_received = l.split_qty) desc, kl.id limit 1;
    if klid is not null and (exists (select 1 from public.delivery_bu_links b where b.line_id = klid) or exists (select 1 from public.delivery_bu_items b where b.src_line_id = klid)
       or exists (select 1 from public.delivery_followups f where f.line_id = klid and f.status <> 'huy')
       or exists (select 1 from public.delivery_lines z where z.id = klid and z.bu_followup_id is not null)) then   -- tệp 325: dòng hàng thừa đang là hàng bù
      raise exception 'Hàng thừa của món này đã được xử lý (giao bù / Kiểm soát) — hoàn tác phần đó trước rồi mới gộp tên.';
    end if;
  end if;
  qr := coalesce(t.qty_received, 0) + coalesce(l.qty_received, 0);
  du := t.checked_at is not null and l.checked_at is not null;
  q := coalesce(t.qty_checked, t.qty_received, 0) + coalesce(l.qty_checked, l.qty_received, 0) - public.app__gh_bu_link_qty(t.id);
  if i.recon_at is not null and q > t.qty_invoice then
    raise exception 'Gộp vào thì % nhận % — nhiều hơn phiếu xuất (%). Chưa gộp được: báo quản lý kiểm lại số.', t.name, public.app__gh_so(q), public.app__gh_so(t.qty_invoice);
  end if;
  perform set_config('app.gh_trong', '1', true);
  update public.delivery_lines set qty_received = qr,
         qty_checked = case when du then coalesce(t.qty_checked, t.qty_received, 0) + coalesce(l.qty_checked, l.qty_received, 0) end,
         checked_at = case when du then t.checked_at end, checked_by = case when du then t.checked_by end,
         check_note = case when du then nullif(concat_ws('; ', t.check_note, l.check_note), '') end,
         doi_tu = null, kt_checked_at = null, kt_checked_by = null
   where id = t.id;
  insert into public.delivery_photo_lines(photo_id, line_id) select pl.photo_id, t.id from public.delivery_photo_lines pl where pl.line_id = l.id on conflict do nothing;
  delete from public.delivery_photo_lines where line_id = l.id;
  delete from public.delivery_lines where id = l.id;
  if klid is not null then
    delete from public.delivery_photo_lines where line_id = klid;
    delete from public.delivery_lines where id = klid;
    if not exists (select 1 from public.delivery_lines where invoice_id = k.id) then
      delete from public.delivery_invoices where id = k.id;   -- ảnh dùng chung tệp với lần nhận gốc: chỉ xoá dòng, không xoá tệp
      xoa_k := true;
    else
      perform public.app__gh_ev(k.id, 'ghep_ten_bo', jsonb_build_object('tu', l.name, 'tu_unit', l.unit, 'sang', t.name, 'goc', i.doc_no));
    end if;
  end if;
  -- thiếu còn lại sau khi gộp (chỉ khi quản lý đã đối soát xong — trước đó máy tự tính lúc Xác nhận xong)
  delete from public.delivery_followups where line_id = t.id and status = 'cho';
  if i.recon_at is not null and q < t.qty_invoice then
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
    values (i.branch_id, i.id, t.id, 'bu', t.name, t.unit, t.qty_invoice - q, t.price, round((t.qty_invoice - q) * coalesce(t.price, 0))::bigint);
  end if;
  perform set_config('app.gh_trong', cu, true);
  perform public.app__gh_ev(i.id, 'ghep_ten', jsonb_build_object('tu', l.name, 'tu_unit', l.unit, 'sang', t.name, 'unit', t.unit,
    'sl', coalesce(l.qty_checked, l.qty_received), 'luc', 'sau', 'bo_phieu_thua', xoa_k));
  perform public.app_log('hang_hoa_ghep_ten', 'id=' || i.id || ' ' || l.name || ' → ' || t.name);
  return jsonb_build_object('ok', true, 'bo_phieu_thua', xoa_k, 'con_thieu', greatest(t.qty_invoice - q, 0));
end $$;

create or replace function public.app__gh_mo_lai_ql(p_id bigint, p_acc bigint) returns void language plpgsql security definer set search_path = public as $$
declare i public.delivery_invoices; sp public.delivery_invoices; m text;
begin
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.recon_at is null then raise exception 'Lần giao này chưa xác nhận đối soát xong.'; end if;
  if i.doc_no is not null then perform public.app__gh_fin_need(i.branch_id, i.work_date); end if;   -- tệp 243
  if i.split_from is not null then raise exception 'Đây là phiếu tách từ hàng thừa — muốn sửa thì mở lại đối soát phiếu gốc.'; end if;   -- tệp 211
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id and x.kt_at is not null) then
    raise exception 'Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước rồi mới mở lại.';   -- tệp 323
  end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then
    raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước rồi mới mở lại.';   -- tệp 210
  end if;
  m := public.app__gh_bu_giu(p_id, 'mở lại'); if m is not null then raise exception '%', m; end if;   -- tệp 325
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
end $$;

create or replace function public.app_gh_unmatch(p_id bigint, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; i public.delivery_invoices; sp public.delivery_invoices; paths jsonb; rs text := nullif(trim(coalesce(p_reason, '')), ''); m text;
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  if i.matched_at is null or i.doc_no is null then raise exception 'Phiếu này không phải phiếu nhận được ghép phiếu xuất — không có gì để bỏ ghép.'; end if;
  if rs is null then raise exception 'Ghi lý do bỏ ghép.'; end if;
  if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của phiếu này đã chốt — không bỏ ghép được.'; end if;
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id and x.kt_at is not null) then raise exception 'Phiếu này đã có hàng giao bù kế toán đã chốt — kế toán bỏ chốt (trang Hàng hoá, dòng "Hàng thiếu"), quản lý bỏ xác nhận / xoá phần giao bù trước.'; end if;   -- tệp 323: xét giao bù trước
  if exists (select 1 from public.delivery_bu_items x where x.invoice_id = p_id) then raise exception 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận phần giao bù trước.'; end if;
  m := public.app__gh_bu_giu(p_id, 'bỏ ghép'); if m is not null then raise exception '%', m; end if;   -- tệp 325
  if exists (select 1 from public.delivery_followups f where f.invoice_id = p_id and f.status <> 'cho') then
    raise exception 'Kế toán đã xử lý món lệch của phiếu này ở Kiểm soát — Hoàn tác trước rồi mới bỏ ghép.';
  end if;
  for sp in select * from public.delivery_invoices where split_from = p_id for update loop   -- ghép xong mà thừa → đã tách phiếu: gỡ theo
    if sp.doc_no is not null then raise exception 'Hàng thừa của phiếu này đã tách và ghép phiếu xuất % — bỏ ghép phiếu đó trước.', sp.doc_no; end if;
    delete from public.delivery_invoices where id = sp.id;
  end loop;
  perform set_config('app.gh_reason', rs, true);
  delete from public.delivery_followups where invoice_id = p_id and status = 'cho';
  -- món chỉ có trên phiếu kho (nhân viên không nhận, số 0, không ảnh) → gỡ; món nhân viên đã nhận → về dạng "chưa có phiếu xuất" (giữ tên kho, số, ảnh, dấu soát)
  delete from public.delivery_lines l where l.invoice_id = p_id and coalesce(l.qty_received, 0) = 0
     and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id);
  update public.delivery_lines set qty_invoice = null, price = null, amount = null, split_qty = null, split_to = null where invoice_id = p_id;
  select coalesce(jsonb_agg(f.path), '[]') into paths from public.delivery_invoice_files f where f.invoice_id = p_id;
  if i.kt_at is null then perform set_config('app.gh_trong', '1', true); end if;   -- tệp 243
  delete from public.delivery_invoice_files where invoice_id = p_id;
  perform set_config('app.gh_trong', '', true);
  update public.delivery_invoices set work_date = coalesce((select x.work_date from public.shift_reports x where x.id = i.received_report_id), (select g.work_date from public.delivery_invoices g where g.id = i.split_from), i.received_date, i.work_date),   -- tệp 265 (a4.28): về ngày nhận
         kind = 'khong_hd', state = 'cho_hoa_don', doc_no = null, total = null, ship_at = null, kho_code = null, kho_name = null, ref = null,
         src_creator = null, matched_by = null, matched_at = null, updated_at = public.vn_now_text() where id = p_id;
  perform set_config('app.gh_reason', '', true);
  perform public.app_log('hang_hoa_bo_ghep', 'id=' || p_id || ' ' || i.doc_no || ' — ' || rs);
  return paths;   -- tệp phiếu xuất đã gỡ: web xoá khỏi kho tệp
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
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
  end if;
  -- tệp 325: hỏi lý do sau cùng — món không huỷ được thì báo lý do chặn trước, khỏi bắt kế toán gõ lý do vô ích
  if not public.app__hh_ly_do_ro(p_reason) then raise exception 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").'; end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $$;

-- ===== 5. Quản lý (ql) chỉ làm ở cơ sở được giao =====
-- Nhận hàng, ảnh nhận hàng, giao bù, ghi phiếu nhận (mọi hàm gọi app__gh_branch_ok): trước đây ai có quyền Đối soát — cả quản lý cơ sở — làm được
-- ở mọi cơ sở; nay vế "Đối soát / kế toán" thêm app__hh_cs_ok: quản lý (ql) chỉ ở cơ sở được giao việc hàng hoá / Đối soát ca (Bảng phân công).
-- Chủ, Quản lý tổng, kế toán như cũ (app__hh_cs_ok luôn đúng với họ). Các vế gán cơ sở / có lịch làm / có tên trong phiếu ca giữ nguyên.
create or replace function public.app__gh_branch_ok(p_branch bigint, p_date text) returns boolean language sql stable security definer set search_path = public as $$
  select ((coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) and coalesce(public.app__hh_cs_ok(p_branch), false)) -- tệp 325
      or (me.id is not null and me.employee_id is null)
      or exists (select 1 from public.employee_branches eb where eb.employee_id = me.employee_id and eb.branch_id = p_branch)
      or exists (select 1 from public.weeks w join public.weekly_schedule_entries e on e.week_id = w.id and e.weekday = (p_date::date - w.start_date::date)
                  where w.start_date <= p_date and w.end_date >= p_date and e.employee_id = me.employee_id and e.branch_id = p_branch and e.state = 'ĐÃ XẾP')
      or exists (select 1 from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
                  where r.work_date = p_date and r.branch_id = p_branch and s.employee_id = me.employee_id)
  from (select (public.app_account()).*) me
$$;

-- Bỏ soát (web: Soát ảnh, Nhập kho IVT) — như Soát (app_nh_check): chỉ ở cơ sở được giao
create or replace function public.app_nh_uncheck(p_line bigint) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; i public.delivery_invoices; r public.shift_reports;
begin
  a := public.app__need('doi_soat');
  select * into l from public.delivery_lines where id = p_line for update;
  if l.id is null then return; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id;
  perform public.app__hh_cs_need(i.branch_id); -- tệp 325
  if i.recon_at is not null then raise exception 'Đã xác nhận đối soát xong — bấm "Mở lại đối soát" trước khi sửa.'; end if;
  select * into r from public.shift_reports where id = i.received_report_id;
  if r.recon_status = 'hoan_thanh' then raise exception 'Phiếu ca đã HOÀN THÀNH ĐỐI SOÁT. Mở lại đối soát trước khi sửa.'; end if;
  update public.delivery_lines set qty_checked = null, check_note = null, checked_by = null, checked_at = null where id = p_line;
  perform public.app__nh_after_check(i.id, a.id);
end $$;
-- Bốn hàm ảnh cũ app_nh_photo_add (2 bản) / app_nh_photo_del / app_nh_photo_tag: web không dùng và người đăng nhập / khách không gọi được
-- (chỉ tài khoản hệ thống) → không sửa; bài thử Q1e giữ chúng luôn đóng.

revoke all on function public.app__hh_ly_do_ro(text), public.app__gh_fu_khoa(bigint), public.app__gh_du(public.delivery_lines),
  public.app__gh_bu_tay_loi(public.delivery_followups, public.delivery_lines), public.app__gh_bu_giu(bigint, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('325_giao_hang_dot2.sql') on conflict (file) do nothing;
