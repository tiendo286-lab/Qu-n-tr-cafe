-- 261 — Hàng hoá: nhân viên gõ sai tên món (anh Tiến 02/12/2026: "hàng lệch do nhân viên đánh tên không đúng, không ghép hoá đơn được").
-- Ví dụ thật: hoá đơn kho "NƯỚC CỐT SẢ 2 Chai", nhân viên gõ "cốt xả 2 hộp" → máy coi là kho giao thiếu + hàng thừa chờ "hoá đơn kho xuất thêm" (không bao giờ có).
-- (1) Lúc kế toán ghép phiếu xuất vào lần nhận chưa có phiếu: app_nh_create nhận thêm p.pairs = [{line_id, code, name, unit}]
--     → đổi tên món nhân viên ghi thành đúng món trên phiếu trước khi so (rồi so như cũ). Ghi lịch sử phiếu "ghep_ten".
-- (2) Phát hiện muộn: app_gh_ghep_ten(p_line, p_target) — kế toán gộp một món nhân viên ghi (hoá đơn không có) vào một món trên hoá đơn
--     của CÙNG lần nhận: cộng số nhận / số quản lý chốt, chuyển ảnh, bỏ dòng sai; nếu món đó đã tách sang phiếu hàng thừa (tệp 211) thì gỡ khỏi phiếu
--     hàng thừa (hết món thì xoá phiếu hàng thừa). Không đổi tiền hoá đơn kho. Chặn: kế toán đã đối soát xong (Mở lại trước), tháng đã chốt,
--     phiếu hàng thừa đã ghép hoá đơn, món dính hàng giao bù, món kế toán đã xử lý ở Kiểm soát, gộp xong nhiều hơn hoá đơn khi quản lý đã đối soát.
-- Chạy lại nhiều lần không sao.

-- đổi tên một món nhân viên ghi (của lần nhận p_inv, chưa có số hoá đơn) theo món trên phiếu xuất
create or replace function public.app__gh_ghep_ten_doi(p_inv bigint, x jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare l public.delivery_lines; nm text := nullif(trim(coalesce(x ->> 'name', '')), '');
begin
  if nm is null then raise exception 'Chưa chọn món trên phiếu xuất để ghép.'; end if;
  select * into l from public.delivery_lines where id = nullif(x ->> 'line_id', '')::bigint and invoice_id = p_inv and qty_invoice is null for update;
  if l.id is null then raise exception 'Món cần đổi tên không còn trong lần nhận này — tải lại trang rồi ghép lại.'; end if;
  update public.delivery_lines set code = nullif(trim(coalesce(x ->> 'code', '')), ''), name = nm, unit = coalesce(nullif(trim(coalesce(x ->> 'unit', '')), ''), unit) where id = l.id;
  perform public.app__gh_ev(p_inv, 'ghep_ten', jsonb_build_object('tu', l.name, 'tu_unit', l.unit, 'sang', nm, 'unit', nullif(trim(coalesce(x ->> 'unit', '')), ''), 'sl', coalesce(l.qty_checked, l.qty_received), 'luc', 'ghep'));
end $$;
revoke all on function public.app__gh_ghep_ten_doi(bigint, jsonb) from public, anon, authenticated;

-- (1) vá app_nh_create: đổi tên món theo cặp kế toán chọn, ngay trước vòng so
do $$
declare d text; neo text := '  for x in select * from jsonb_array_elements(public.app__gh_gop(p -> ''lines'')) loop   -- tệp 243: gộp dòng trùng trước khi so';
  vao text := '  for x in select * from jsonb_array_elements(case when jsonb_typeof(p -> ''pairs'') = ''array'' then p -> ''pairs'' else ''[]'' end) loop   -- tệp 261: món nhân viên gõ sai tên → đổi đúng tên món trên phiếu
    perform public.app__gh_ghep_ten_doi(mid, x);
  end loop;
';
begin
  d := pg_get_functiondef('public.app_nh_create(jsonb)'::regprocedure);
  if position('tệp 261' in d) > 0 then return; end if;
  if position(neo in d) = 0 then raise exception 'Tệp 261: không thấy đoạn cần vá trong app_nh_create — hàm đã đổi, cần xem lại.'; end if;
  execute replace(d, neo, vao || neo);
end $$;

-- (2) gộp món gõ sai tên vào món trên hoá đơn (sau khi đã ghép phiếu xuất)
create or replace function public.app_gh_ghep_ten(p_line bigint, p_target bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; l public.delivery_lines; t public.delivery_lines; i public.delivery_invoices; k public.delivery_invoices;
        klid bigint; cu text := coalesce(current_setting('app.gh_trong', true), ''); q numeric; qr numeric; du boolean; xoa_k boolean := false;
begin
  a := public.app__need('ke_toan');
  select * into l from public.delivery_lines where id = p_line for update;
  select * into t from public.delivery_lines where id = p_target for update;
  if l.id is null or t.id is null or l.invoice_id <> t.invoice_id then raise exception 'Hai món không cùng một lần nhận — tải lại trang rồi chọn lại.'; end if;
  if l.id = t.id then raise exception 'Chọn hai món khác nhau.'; end if;
  select * into i from public.delivery_invoices where id = l.invoice_id for update;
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
  if exists (select 1 from public.delivery_followups f where f.line_id in (l.id, t.id) and f.status not in ('cho', 'huy')) then
    raise exception 'Món này kế toán đã xử lý ở Kiểm soát — Hoàn tác ở Kiểm soát trước rồi mới gộp tên.';
  end if;
  -- phiếu hàng thừa đã tách món này (tệp 211)
  if l.split_qty is not null and l.split_to is not null then
    select * into k from public.delivery_invoices where id = l.split_to for update;
    if k.doc_no is not null then raise exception 'Hàng thừa của món này đã ghép phiếu xuất % — Bỏ ghép phiếu đó trước rồi mới gộp tên.', k.doc_no; end if;
    select kl.id into klid from public.delivery_lines kl where kl.invoice_id = k.id and kl.name is not distinct from l.name and kl.code is not distinct from l.code
       and kl.unit is not distinct from l.unit order by (kl.qty_received = l.split_qty) desc, kl.id limit 1;
    if klid is not null and (exists (select 1 from public.delivery_bu_links b where b.line_id = klid) or exists (select 1 from public.delivery_bu_items b where b.src_line_id = klid)
       or exists (select 1 from public.delivery_followups f where f.line_id = klid and f.status <> 'huy')) then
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
revoke all on function public.app_gh_ghep_ten(bigint, bigint) from public, anon;
grant execute on function public.app_gh_ghep_ten(bigint, bigint) to authenticated;

insert into public.app_migrations(file) values ('261_hang_hoa_ghep_ten_mon.sql') on conflict (file) do nothing;
