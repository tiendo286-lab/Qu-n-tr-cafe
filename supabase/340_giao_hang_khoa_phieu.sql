-- Tệp 340 — rà soát giao hàng: khoá phiếu khi kế toán bấm ở Kiểm soát (dọn kỹ thuật, anh Tiến 22/12 "Làm cả hai").
-- Chỗ hở: Huỷ / Hoàn tác / Xong (Đã giao bù, ghi hoá đơn bổ sung) ở Kiểm soát xét "phiếu đã tích Đã nhập kho IVT chưa" (app__gh_fu_khoa, tệp 330)
-- mà không khoá phiếu → nếu đúng lúc đó kế toán khác đang tích IVT cho phiếu ấy (chưa lưu xong) thì nút thấy "chưa tích" và cả hai cùng lưu:
-- phiếu đã nhập kho IVT mà món thiếu lại "chờ giao bù", hoặc món chờ hoá đơn bổ sung bị đổi sau IVT (đúng điều tệp 330 định chặn).
-- Sửa: trước khi xét, khoá các phiếu dính tới món (app__gh_fu_lock) — tích IVT (app_ivt_nhap), Chủ tích (app_hh_tick) cũng khoá phiếu → hai bên chờ nhau,
-- bên sau xét trên số đã lưu. Chỉ thêm 1 dòng gọi khoá vào 3 hàm (lấy nguyên bản đang chạy); không đổi luật, không đổi tiền, không đổi dữ liệu.
-- Chạy lại nhiều lần không lỗi. Bài thử: kiem_tra/giao_hang_khoa_340_dua.sh <bản sao> (hai phiên cùng lúc).

-- khoá phiếu của món, phiếu chứa dòng hàng bù đã chọn và phiếu của dòng p_line (bấm "Đã giao bù"), theo thứ tự số phiếu (hai phiên không chờ nhau vòng tròn)
create or replace function public.app__gh_fu_lock(p_fu bigint, p_line bigint default null) returns void language plpgsql security definer set search_path = public as $$
declare v bigint[]; w bigint[];
begin
  select array_remove(array[f.invoice_id, f.resolved_invoice_id, (select l.invoice_id from public.delivery_lines l where l.id = p_line)], null) into v
    from public.delivery_followups f where f.id = p_fu;
  if coalesce(cardinality(v), 0) = 0 then return; end if;
  perform 1 from public.delivery_invoices i where i.id = any(v) order by i.id for update;
  -- trong lúc chờ khoá, phiên khác có thể vừa đổi phiếu chứa dòng hàng bù → khoá thêm phiếu mới đó
  select array_remove(array[f.resolved_invoice_id], null) into w from public.delivery_followups f where f.id = p_fu;
  if coalesce(cardinality(w), 0) > 0 and not (w <@ v) then perform 1 from public.delivery_invoices i where i.id = any(w) for update; end if;
end $$;
revoke all on function public.app__gh_fu_lock(bigint, bigint) from public, anon, authenticated;

-- app_gh_fu_cancel: nguyên bản đang chạy (sau tệp 337) + 1 dòng khoá phiếu
CREATE OR REPLACE FUNCTION public.app_gh_fu_cancel(p_id bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; m text; g numeric; nid bigint;
begin
  a := public.app__need('ke_toan');
  perform public.app__gh_fu_lock(p_id);   -- tệp 340: khoá phiếu trước khi xét khoá IVT / Chủ tích / trả kho
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  m := public.app__gh_fu_khoa(f.invoice_id); if m is not null then raise exception '%', m; end if;   -- tệp 330
  -- tệp 337 (rà soát giao hàng 19/12, A6): kho giao bù một phần (vd 6/10), mọi lần nhận bù kế toán đã chốt → huỷ PHẦN CÒN LẠI có lý do:
  -- tách phần còn lại thành một dòng "Đã huỷ" riêng (tach_tu = món gốc), món gốc còn đúng số đã nhận bù → tự đóng "đã nhận bù". Hoàn tác dòng huỷ thì gộp lại.
  g := (select coalesce(sum(x.kt_qty), 0) from public.delivery_bu_items x where x.followup_id = f.id);
  if f.kind = 'bu' and exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id)
     and not exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id and x.kt_at is null) and g > 0 and g < f.qty then
    if not public.app__hh_ly_do_ro(p_reason) then raise exception 'Ghi lý do huỷ phần còn lại rõ ràng, ít nhất 3 chữ (vd: "kho trừ tiền phần còn lại").'; end if;
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status, note, resolved_at, resolved_by, tach_tu)
    values (f.branch_id, f.invoice_id, f.line_id, 'bu', f.name, f.unit, f.qty - g, f.price, round((f.qty - g) * coalesce(f.price, 0))::bigint, 'huy', trim(p_reason), public.vn_now_text(), a.id, f.id)
    returning id into nid;
    update public.delivery_followups set qty = g, amount = round(g * coalesce(f.price, 0))::bigint where id = f.id;
    perform public.app__gh_bu_sync(f.id);
    perform public.app__gh_ev(f.invoice_id, 'bu_huy_con', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', f.qty - g, 'da', g, 'goc', f.qty, 'ly_do', trim(p_reason)));
    perform public.app_log('hang_hoa_kiem_soat', 'huy phan con lai id=' || p_id || ' -> ' || nid);
    return;
  end if;
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
  end if;
  -- tệp 330: hỏi lý do sau cùng — món không huỷ được thì báo lý do chặn trước, khỏi bắt kế toán gõ lý do vô ích
  if not public.app__hh_ly_do_ro(p_reason) then raise exception 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").'; end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $function$;

-- app_gh_fu_resolve: nguyên bản đang chạy (sau tệp 337) + 1 dòng khoá phiếu
CREATE OR REPLACE FUNCTION public.app_gh_fu_resolve(p_id bigint, p_line bigint, p_ref text, p_amount bigint, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; l public.delivery_lines; i public.delivery_invoices; t text := public.app__nh_today(); m text;
begin
  a := public.app__need('ke_toan');
  perform public.app__gh_fu_lock(p_id, p_line);   -- tệp 340: khoá phiếu trước khi xét khoá IVT / Chủ tích / trả kho
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null then raise exception 'Không tìm thấy.'; end if;
  if f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  m := public.app__gh_fu_khoa(f.invoice_id); if m is not null then raise exception '%', m; end if;   -- tệp 330
  if f.kind = 'bu' then
    if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
      raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
    end if;
    select * into l from public.delivery_lines where id = p_line for update;
    select * into i from public.delivery_invoices where id = l.invoice_id;
    m := public.app__gh_fu_khoa(i.id); if m is not null then raise exception '%', m; end if;   -- tệp 330
    m := public.app__gh_bu_tay_loi(f, l); if m is not null then raise exception '%', m; end if;   -- tệp 330: chỉ hàng dư ngoài hoá đơn, cùng món, đủ số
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
end $function$;

-- app_gh_fu_undo: nguyên bản đang chạy (sau tệp 337) + 1 dòng khoá phiếu
CREATE OR REPLACE FUNCTION public.app_gh_fu_undo(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; m text; g public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  perform public.app__gh_fu_lock(p_id);   -- tệp 340: khoá phiếu trước khi xét khoá IVT / Chủ tích / trả kho
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status = 'cho' then return; end if;
  m := coalesce(public.app__gh_fu_khoa(f.invoice_id), public.app__gh_fu_khoa(f.resolved_invoice_id));   -- tệp 330: cả phiếu chứa dòng hàng bù
  if m is not null then raise exception '%', m; end if;
  if f.tach_tu is not null then   -- tệp 337: hoàn tác "huỷ phần còn lại" → gộp lại vào món gốc, món gốc mở lại chờ giao bù
    select * into g from public.delivery_followups where id = f.tach_tu for update;
    if g.id is null then raise exception 'Không tìm thấy món thiếu gốc — tải lại trang.'; end if;
    update public.delivery_followups set qty = g.qty + f.qty, amount = round((g.qty + f.qty) * coalesce(g.price, 0))::bigint where id = g.id;
    delete from public.delivery_followups where id = f.id;
    perform public.app__gh_bu_sync(g.id);
    perform public.app__gh_ev(f.invoice_id, 'bu_huy_con_bo', jsonb_build_object('name', f.name, 'unit', f.unit, 'sl', f.qty));
    perform public.app_log('hang_hoa_kiem_soat', 'bo huy phan con lai id=' || p_id);
    return;
  end if;
  if coalesce(f.resolved_how, '') = 'nhan_bu' then
    raise exception 'Món này đóng bằng hàng giao bù kế toán đã chốt — kế toán bấm Bỏ chốt ở trang Hàng hoá (dòng "Hàng thiếu" của phiếu gốc) để mở lại.';   -- tệp 210, 323
  end if;
  if f.resolved_month is not null and public.app__fin_locked(f.branch_id, f.resolved_month || '-01') then raise exception 'Tháng này đã chốt.'; end if;
  update public.delivery_lines set bu_followup_id = null where bu_followup_id = f.id;
  update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null,
         resolved_at = null, resolved_by = null where id = p_id;
end $function$;

insert into public.app_migrations(file) values ('340_giao_hang_khoa_phieu.sql') on conflict (file) do nothing;
