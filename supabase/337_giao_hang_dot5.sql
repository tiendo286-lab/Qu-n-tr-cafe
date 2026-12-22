-- 337 — Rà soát giao hàng đợt 5 (anh Tiến 22/12 chọn "Làm nhóm nhỏ + gửi số nhóm tiền"; đụng tiền / quyền — anh duyệt số trước – sau rồi mới chạy):
--  1. Trả kho không ghi lùi trước lần trả gần nhất (mục 19).          2. Quỹ kho không âm khi ghi Kho tổng trả LHP ở Công nợ; khoá trả kho chặn cả thêm dòng (mục 21).
--  3. Giao bù một phần: kế toán huỷ phần còn lại có lý do (A6).       4. Quản lý / kế toán không ghi đè số nhân viên đếm (A4).
--  5. Danh sách hàng hoá của quản lý cơ sở chỉ quán được giao việc hàng (mục 25).
-- Chạy lại nhiều lần không sao.
alter table public.delivery_followups add column if not exists tach_tu bigint references public.delivery_followups(id) on delete cascade;

CREATE OR REPLACE FUNCTION public.app_kho_tra(p jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; ids bigint[]; tot bigint; nid bigint; d text; nd text := nullif(trim(coalesce(p ->> 'noi_dung', '')), '');
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  d := public.app__kho_ngay(p ->> 'ngay', null);
  -- tệp 319 (anh Tiến 16/12): mỗi tháng một lần trả kho; lần đã huỷ / bù trừ không tính
  if exists (select 1 from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and left(k.ngay, 7) = left(d, 7)) then
    raise exception 'Tháng % đã có một lần trả kho (ngày %) — mỗi tháng trả một lần. Muốn trả lại thì Chủ huỷ lần trả cũ ở Quỹ kho rồi tích gộp các phiếu.',
      public.app__thang_vn(d), (select to_char(min(k.ngay)::date, 'DD/MM') from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and left(k.ngay, 7) = left(d, 7));
  end if;
  -- tệp 337 (rà soát giao hàng 19/12, mục 19): không ghi lùi trước lần trả kho gần nhất (tiền rơi nhầm tháng ở Quỹ ngoài)
  if exists (select 1 from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and k.ngay > d) then
    raise exception 'Đã có lần trả kho ngày % — lần trả mới không ghi lùi trước ngày đó (tiền sẽ rơi nhầm tháng ở Quỹ ngoài). Chọn ngày từ % trở đi.',
      (select to_char(max(k.ngay)::date, 'DD/MM/YYYY') from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null),
      (select to_char(max(k.ngay)::date, 'DD/MM/YYYY') from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null);
  end if;
  if public.app__ext_month_locked(left(d, 7)) then raise exception 'Tháng % của Quỹ ngoài đã có cơ sở chốt — chọn ngày khác hoặc mở lại tháng.', public.app__thang_vn(d); end if;
  if coalesce(p ->> 'hinh_thuc', 'chuyen_khoan') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Hình thức không hợp lệ.'; end if;
  ids := public.app__hh_tt_ids(p);
  tot := public.app__hh_tt_kiem(ids, p ->> 'tong');
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, trang_thai, created_by)
  values ('tra_kho', d, tot, coalesce(nd, 'Trả kho ' || cardinality(ids) || ' phiếu') || ' — lấy từ tiền đã thu về của quán: ' || public.app__hh_tt_quan(ids),
          coalesce(p ->> 'hinh_thuc', 'chuyen_khoan'), 'cho_nhan', a.id) returning id into nid;
  insert into public.kho_quy_tra(kho_id, branch_id, month, amount)
  select nid, i.branch_id, left(i.work_date, 7), sum(i.total) from public.delivery_invoices i where i.id = any(ids) group by 2, 3;
  insert into public.kho_quy_phieu(kho_id, invoice_id, amount) select nid, i.id, i.total from public.delivery_invoices i where i.id = any(ids);
  perform public.app__gh_ev(i.id, 'tt_tra', jsonb_build_object('kho_id', nid, 'so_tien', i.total)) from public.delivery_invoices i where i.id = any(ids);
  perform public.app__notify(o.id, 'Chủ chuyển ' || public.app__vnd(tot) || ' trả kho tổng — chờ nhận', 'Tiền vào tài khoản kho thì bấm "Đã nhận" ở Quỹ kho.', '/quan-ly/quy-kho')
    from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0;
  perform public.app_log('kho_quy_tra', 'id=' || nid || ' ' || tot || ' · ' || cardinality(ids) || ' phiếu');
  return nid;
end $function$;

CREATE OR REPLACE FUNCTION public.app_cn_debt_collect(p_id bigint, p_date text, p_kind text, p_amount bigint, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; d public.shift_debts; dt text := coalesce(nullif(p_date, ''), left(public.vn_now_text(), 10));
begin
  -- tệp 337 (rà soát giao hàng 19/12, mục 21): nợ Kho tổng — khoá Quỹ kho TRƯỚC khoá khoản nợ (cùng thứ tự bù trừ Quỹ kho)
  if exists (select 1 from public.shift_debts x where x.id = p_id and x.grp = 'kho') then perform pg_advisory_xact_lock(hashtext('kho_quy')); end if;
  select * into d from public.shift_debts where id = p_id for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  a := public.app__tc_need(d.branch_id);
  if not coalesce(public.app__cn_can(d.branch_id), false) then raise exception 'Bạn không được thu công nợ của cơ sở này.'; end if;
  if d.closed_at is not null then raise exception 'Khoản nợ này đã thu rồi.'; end if;
  if coalesce(p_kind, '') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Chọn tiền mặt hay chuyển khoản.'; end if;
  if dt !~ '^\d{4}-\d{2}-\d{2}$' or dt > left(public.vn_now_text(), 10) then raise exception 'Ngày thu không hợp lệ.'; end if;
  perform public.app__ngay_ghi(dt, true, false);   -- tệp 254
  if p_amount is null or p_amount <= 0 or p_amount > d.amount then raise exception 'Số tiền thu phải lớn hơn 0 và không quá %.', public.app__vnd(d.amount); end if;
  if public.app__fin_locked(d.branch_id, dt) then raise exception 'Tháng này đã CHỐT — không ghi thu được.'; end if;
  -- tệp 337: Kho tổng trả lại LHP lấy từ Quỹ kho → không cho Quỹ kho âm
  if d.grp = 'kho' and d.branch_id = public.app__kho_lhp() and dt >= coalesce(public.app__kho_start(), '9999') and public.app__kho_ton() < p_amount then
    raise exception 'Quỹ kho chỉ còn % — không đủ ghi Kho tổng trả LHP %. Ghi tiền vào Quỹ kho trước (Chủ trả kho rồi kế toán bấm "Đã nhận", hoặc sửa số dư đầu ở Quỹ kho).',
      public.app__vnd(greatest(public.app__kho_ton(), 0)), public.app__vnd(p_amount);
  end if;
  update public.shift_debts set closed_at = dt || substr(public.vn_now_text(), 11), closed_by = a.id, closed_report_id = null, collect_kind = p_kind,
         close_note = coalesce(nullif(trim(coalesce(p_note, '')), ''),
           case when p_amount < d.amount then 'Quản lý thu — khách đưa ' || public.app__vnd(p_amount) || ', thiếu ' || public.app__vnd(d.amount - p_amount) || ' ghi nợ mới' else 'Quản lý thu' end)
   where id = d.id;
  if p_amount < d.amount then
    insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, grp, family, fund_out, rest_of)
    values (d.branch_id, null, d.table_name, d.amount - p_amount, 'Còn thiếu khi trả nợ ' || public.app__debt_from(d.id), d.phone, a.id, dt || substr(public.vn_now_text(), 11),
            case when p_kind = 'chuyen_khoan' then 'ck' else 'muon' end, coalesce(d.grp, 'khach'), coalesce(d.family, 0), 1, d.id);
  end if;
  perform public.app_log('khach_no_thu', 'debt=' || d.id || ' ' || p_amount || ' ' || p_kind);
end $function$;

CREATE OR REPLACE FUNCTION public.app__hh_tt_khoa()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v bigint; dn text; ids bigint[];
begin
  if tg_table_name = 'delivery_lines' then
    if public.app__gh_duong() then return coalesce(new, old); end if;
    if tg_op = 'UPDATE' and new.invoice_id is not distinct from old.invoice_id and new.qty_invoice is not distinct from old.qty_invoice
       and new.price is not distinct from old.price and new.amount is not distinct from old.amount then return new; end if;
    -- tệp 337 (rà soát giao hàng 19/12, mục 21): thêm dòng (INSERT) hay chuyển dòng sang phiếu khác cũng chặn khi phiếu đã tích / đã trả
    ids := case tg_op when 'INSERT' then array[new.invoice_id] when 'DELETE' then array[old.invoice_id] else array[old.invoice_id, new.invoice_id] end;
  else
    if tg_op = 'UPDATE' and not (new.doc_no is distinct from old.doc_no or new.total is distinct from old.total or new.branch_id is distinct from old.branch_id
       or new.work_date is distinct from old.work_date or new.state is distinct from old.state
       or (old.kt_at is not null and new.kt_at is null) or (old.recon_at is not null and new.recon_at is null)) then return new; end if;
    ids := array[old.id];
  end if;
  foreach v in array ids loop
    continue when v is null;
    select doc_no into dn from public.delivery_invoices where id = v;
    if public.app__hh_tra(v) is not null then raise exception 'Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.', coalesce(dn, '#' || v); end if;
    if exists (select 1 from public.hh_ticks t where t.invoice_id = v) then raise exception 'Chủ đã tích phiếu % để trả kho — Chủ bỏ tích trước.', coalesce(dn, '#' || v); end if;
  end loop;
  return coalesce(new, old);
end $function$;

drop trigger if exists a_hh_tt_khoa on public.delivery_lines;
create trigger a_hh_tt_khoa before insert or delete or update on public.delivery_lines for each row execute function public.app__hh_tt_khoa();

CREATE OR REPLACE FUNCTION public.app__gh_ev_fu()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.tach_tu is not null then return new; end if;   -- tệp 337: dòng "huỷ phần còn lại" tách ra — đã ghi lịch sử riêng (bu_huy_con), không ghi "chờ giao bù"
    perform public.app__gh_ev(new.invoice_id, 'fu_tao', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty));
    return new;
  end if;
  if old.status is distinct from new.status then
    if new.status = 'xong' then
      perform public.app__gh_ev(new.invoice_id, 'fu_xong', jsonb_build_object('loai', new.kind, 'name', new.name, 'ref', new.resolved_ref, 'tien', new.resolved_amount, 'note', new.note));
    elsif new.status = 'huy' then
      -- tệp 330: lưu đủ món / số / đơn vị / tiền theo giá phiếu / lý do (app_gh_history bỏ 'tien' với người không xem tiền)
      perform public.app__gh_ev(new.invoice_id, 'fu_huy', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty, 'tien', new.amount, 'note', new.note));
    else
      perform public.app__gh_ev(new.invoice_id, 'fu_hoan_tac', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty,
        'tien', case when old.status = 'xong' then old.resolved_amount else new.amount end, 'tu', old.status));
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.app__gh_fu_json(f delivery_followups)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
         'bu_kt_wait', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is not null and x.kt_at is null),   -- tệp 337: chờ kế toán chốt → chưa "Huỷ phần còn lại" được
         'bu_at', (select max(x.received_at) from public.delivery_bu_items x where x.followup_id = f.id),
         'bu_by', (select public.app__acc_name(x.received_by) from public.delivery_bu_items x where x.followup_id = f.id order by x.id desc limit 1),
         'khoa', coalesce(public.app__gh_fu_khoa(f.invoice_id), public.app__gh_fu_khoa(f.resolved_invoice_id)))   -- tệp 330
  from (select 1) one left join public.delivery_invoices d on d.id = f.invoice_id
$function$;

CREATE OR REPLACE FUNCTION public.app_gh_fu_cancel(p_id bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; m text; g numeric; nid bigint;
begin
  a := public.app__need('ke_toan');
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

CREATE OR REPLACE FUNCTION public.app_gh_fu_undo(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f public.delivery_followups; m text; g public.delivery_followups;
begin
  a := public.app__need('ke_toan');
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

CREATE OR REPLACE FUNCTION public.app_gh_receive(p_id bigint, p_lines jsonb, p_note text, p_seen text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; i public.delivery_invoices; x jsonb; n_mis int; b public.branches;
begin
  a := public.app__need('chot_ca');
  select * into i from public.delivery_invoices where id = p_id for update;
  perform public.app__gh_can_edit(i);
  perform public.app__gh_seen(i, p_lines, p_seen);   -- tệp 243
  -- tệp 337 (rà soát giao hàng 19/12, A4 — luật tệp 318 "nhân viên ghi số, quản lý chỉ Đúng / Sai"): đã báo nhận thì quản lý / kế toán / Chủ
  -- không phải người nhận không đổi được số nhân viên đếm — quản lý bấm "Sai — tôi thấy là…", kế toán chọn số cuối ở bước kế toán soát
  if i.received_at is not null and a.id is distinct from i.received_by
     and (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false))
     and exists (select 1 from public.delivery_lines l join jsonb_array_elements(coalesce(p_lines, '[]')) y on (y ->> 'id')::bigint = l.id
                  where l.invoice_id = p_id and l.qty_received is distinct from nullif(y ->> 'qty', '')::numeric) then
    raise exception 'Số nhân viên đếm chỉ người nhận hàng sửa. Quản lý thấy khác thì bấm "Sai — tôi thấy là…" khi soát; kế toán chọn số cuối ở bước kế toán soát.';
  end if;
  if i.state = 'cho_hoa_don' and i.plan_at is null /*271*/ then raise exception 'Phiếu nhận không hoá đơn: dùng nút Lưu phiếu nhận.'; end if;
  if i.deliv_path is null and i.deliv_note is null then raise exception 'Chụp hoá đơn giao (hoặc bấm "Tài xế không mang hoá đơn giao") trước khi gửi.'; end if;
  if exists (select 1 from public.delivery_lines l where l.invoice_id = p_id
              and not exists (select 1 from jsonb_array_elements(coalesce(p_lines, '[]')) y where (y ->> 'id')::bigint = l.id and nullif(y ->> 'qty', '') is not null)) then
    raise exception 'Nhập số thực nhận cho tất cả các món.';
  end if;
  for x in select * from jsonb_array_elements(p_lines) loop
    if (x ->> 'qty')::numeric < 0 or (x ->> 'qty')::numeric = 'NaN'::numeric then raise exception 'Số lượng không được âm.'; end if;
    update public.delivery_lines set qty_received = (x ->> 'qty')::numeric where id = (x ->> 'id')::bigint and invoice_id = p_id;
  end loop;
  update public.delivery_invoices set state = case when i.kind = 'khong_hd' then 'cho_hoa_don' else 'da_nhan' end /*271*/, received_by = case when i.received_at is null then a.id else coalesce(i.received_by, a.id) end, received_at = coalesce(i.received_at, public.vn_now_text()),
         received_date = case when i.received_at is null then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end /*tệp 320: sửa muộn giữ lần nhận đầu*/,
         received_report_id = null, sua_by = a.id, sua_tu = coalesce(i.sua_at, i.received_at, ''), sua_at = case when i.received_at is null then null else public.vn_now_text() end, receive_note = nullif(trim(coalesce(p_note, '')), ''), updated_at = public.vn_now_text() where id = p_id;
  select count(*) into n_mis from public.delivery_lines l where l.invoice_id = p_id and coalesce(l.qty_invoice, l.qty_plan) is distinct from l.qty_received /*271*/
     and not (coalesce(l.qty_invoice, l.qty_plan) is null and coalesce(l.qty_received, 0) = 0);
  select * into b from public.branches where id = i.branch_id;
  perform public.app__nh_notify(i.branch_id, case when n_mis > 0 then 'Nhận hàng lệch phiếu ' else 'Đã nhận hàng ' end || coalesce(nullif(i.doc_no, ''), 'không hoá đơn' || coalesce(' ' || to_char(nullif(i.work_date, '')::date, 'DD/MM'), '')) /*tệp 333*/ || ' · ' || coalesce(b.display_code, b.code),
    public.app__acc_name(a.id) || case when n_mis > 0 then ' báo ' || n_mis || ' món khác phiếu xuất' else ' nhận đủ' end || ' — chờ quản lý đối soát.',
    '/hang-hoa/doi-soat?ds=' || p_id, true, n_mis > 0);
  perform public.app_log('hang_hoa_nhan', 'id=' || p_id || ' lệch ' || n_mis);
  return jsonb_build_object('mismatch', n_mis);
end $function$;

CREATE OR REPLACE FUNCTION public.app_nh_list(p_month text, p_branch bigint, p_from text DEFAULT NULL::text, p_to text DEFAULT NULL::text, p_kind text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean; rng boolean; mon text;
begin
  if not (public.app_can('ke_toan') or public.app_can('doi_soat')) then raise exception 'Bạn không có quyền xem nhập hàng.'; end if;
  rng := public.app__nh_loc_check(p_from, p_to, p_kind);
  if rng then mon := coalesce(p_month, left(p_to, 7)); else mon := p_month; end if;
  perform public.app__fin_month_ok(mon);
  m := public.app__nh_money();
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(public.app__nh_json(i, m) order by public.app__nh_loc_date(i, case when rng then p_kind end) desc, i.id desc) from public.delivery_invoices i
                       where (p_branch is null or i.branch_id = p_branch) and public.app__hh_cs_ok(i.branch_id)   -- tệp 337: quản lý chỉ quán được giao
                         and case when rng then public.app__nh_loc_date(i, p_kind) between p_from and p_to else left(i.work_date, 7) = mon end), '[]'),
    'open', coalesce((select jsonb_agg(j order by j ->> 'work_date', (j ->> 'id')::bigint) from (
                        select public.app__nh_json(i, m) j from public.delivery_invoices i where (p_branch is null or i.branch_id = p_branch) and public.app__hh_cs_ok(i.branch_id)
                          and (i.state <> 'da_nhan' or i.recon_at is null or exists (select 1 from public.delivery_lines l where l.invoice_id = i.id and coalesce(l.qty_checked, l.qty_received, 0) > 0
                               and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id)))) z
                       where jsonb_array_length(j -> 'missing') > 0), '[]'),
    'by_branch', coalesce((select jsonb_agg(jsonb_build_object('branch_id', b.id, 'code', coalesce(b.display_code, b.code),
                       'total', case when m then (select coalesce(sum(i.total), 0) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = mon and i.doc_no is not null) end,
                       'count', (select count(*) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = mon)) order by b.sort_order)
                     from public.branches b where b.status = 'Đang hoạt động' and public.app__hh_cs_ok(b.id)), '[]'),
    'money', m, 'kt', public.app_can('ke_toan'),
    'range', case when rng then jsonb_build_object('from', p_from, 'to', p_to, 'kind', coalesce(p_kind, 'giao')) end);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_lech_open(p_branch bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(public.app__nh_json(i, m) order by i.work_date, i.id) from public.delivery_invoices i
           where (p_branch is null or i.branch_id = p_branch) and public.app__hh_cs_ok(i.branch_id)   -- tệp 337
             and (exists (select 1 from public.delivery_followups f where f.invoice_id = i.id and f.status = 'cho')
                  or (i.split_from is not null and i.doc_no is null)
                  or exists (select 1 from public.delivery_invoices k where k.split_from = i.id and k.doc_no is null))), '[]');
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_pending()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean;
begin
  if not coalesce(public.app_can('doi_soat'), false) then return '[]'; end if;
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(public.app__nh_json(i, m) || jsonb_build_object('bu_wait',
                      (select count(*) from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null),
                      'bu_at', (select min(x.received_at) from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null)) order by i.id)
                    from public.delivery_invoices i
                   where exists (select 1 from public.delivery_bu_items x where x.invoice_id = i.id and x.checked_at is null) and public.app__hh_cs_ok(i.branch_id)), '[]');   -- tệp 337
end $function$;

insert into public.app_migrations(file) values ('337_giao_hang_dot5.sql') on conflict (file) do nothing;
