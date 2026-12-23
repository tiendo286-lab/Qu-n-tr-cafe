-- 351 — Hàng hoá, rà soát số liệu 23/12/2026 (hạng mục 3)
--  1. Tiền hàng tháng chỉ còn MỘT số = tổng phiếu kho IVT theo ngày xuất (luật 16/12 "phiếu IVT làm chuẩn"; trả kho theo từng phiếu).
--     `app__nh_month_total` thôi trừ dòng ghi "giao bù" / thôi cộng hoá đơn bổ sung ghi tay → Kiểm soát hàng hoá ra đúng số của Trả kho, Quỹ kho, Chốt tháng.
--     `app_gh_control` trả thêm từng dòng của hai khoản đó (`bu_ds`, `hd_bs_ds`) để web nhắc kế toán đối chiếu IVT. KHÔNG đổi Chốt tháng, Quỹ kho, Trả kho.
--  2. Món kho xuất hai đơn vị tính: bảng cộng theo món của nguồn số liệu giao hàng (`app__sl_giao_hang`) tách riêng từng đơn vị, không cộng lẫn; món không mã gộp theo tên.
--  3. Dòng nhắc "Món Fabi chưa có nhóm" ở Việc hôm nay của kế toán ghi thêm số ca đang trống số cốc (`app__cv_home_legacy`).
-- Chỉ thay hàm (không đổi bảng, không đổi dữ liệu). Thân hàm sinh từ bản đang chạy; khối đầu tệp chặn chạy đè nếu hàm trên máy chủ đã bị phiên khác đổi.
-- Chạy lại nhiều lần không sao.

do $$
declare r record; cur text;
begin
  for r in select * from (values
    ('app__nh_month_total', '89b9420b3161ba08e5ba7a92fe51b8e9', '79e3d9d1a41d5bad87bceeb4092622fd'),
    ('app_gh_control', '17883a815b4a330b2467976633ef751f', '6bf3f8f4fb497f6154676b29aef93b57'),
    ('app__sl_giao_hang', '1cc027573f3f4f7641a152298db21452', '3dd7eacc46b24f55b0f9e560e122519d'),
    ('app__cv_home_legacy', '8914377634c6301073a66ef0e041012a', '115df19812043cf65bd29df9fc234601')
  ) v(ten, truoc, sau) loop
    select md5(p.prosrc) into cur from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.ten;
    if cur is null or cur not in (r.truoc, r.sau) then
      raise exception 'Tệp 351 dừng: hàm % trên máy chủ đã khác bản lúc soạn (md5 %) — ghép lại thay đổi trước khi chạy.', r.ten, coalesce(cur, 'không có');
    end if;
  end loop;
end $$;

CREATE OR REPLACE FUNCTION public.app__nh_month_total(p_branch bigint, p_month text)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- tệp 351 (rà soát 23/12/2026, luật 16/12 "phiếu IVT làm chuẩn"): tiền hàng tháng = tổng phiếu kho theo ngày xuất — đúng số Trả kho, Quỹ kho, Chốt tháng dùng.
  -- Không còn trừ dòng ghi "giao bù", không còn cộng hoá đơn bổ sung ghi tay (hai khoản đó chỉ là lời nhắc đối chiếu IVT ở Kiểm soát — app_gh_control.money).
  select coalesce((select sum(total) from public.delivery_invoices where (p_branch is null or branch_id = p_branch) and left(work_date, 7) = p_month and doc_no is not null), 0)::bigint
$function$;

CREATE OR REPLACE FUNCTION public.app_gh_control(p_branch bigint, p_month text, p_from text DEFAULT NULL::text, p_to text DEFAULT NULL::text, p_kind text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean; rng boolean;
begin
  if not (public.app_can('ke_toan') or public.app_can('doi_soat')) then raise exception 'Bạn không có quyền.'; end if;
  rng := public.app__nh_loc_check(p_from, p_to, p_kind);
  perform public.app__fin_month_ok(p_month);
  m := public.app__nh_money();
  return jsonb_build_object(
    'open', coalesce((select jsonb_agg(public.app__gh_fu_json(f) order by f.created_at, f.id) from public.delivery_followups f where f.status = 'cho' and (p_branch is null or f.branch_id = p_branch)), '[]'),
    'done', coalesce((select jsonb_agg(public.app__gh_fu_json(f) order by f.resolved_at desc, f.id desc) from public.delivery_followups f
                       left join public.delivery_invoices i on i.id = f.invoice_id
                       where f.status <> 'cho' and (p_branch is null or f.branch_id = p_branch)
                         and case when not rng then left(coalesce(f.resolved_at, f.created_at), 7) = p_month
                                  when coalesce(p_kind, 'giao') = 'ds' then coalesce(left(i.recon_at, 10), left(f.created_at, 10)) between p_from and p_to
                                  else public.app__nh_loc_date(i, p_kind) between p_from and p_to end), '[]'),
    'need_bu', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'branch_id', i.branch_id, 'doc_no', i.doc_no, 'kind', i.kind, 'work_date', i.work_date,
                          'received_at', i.received_at, 'received_date', public.app__nh_loc_date(i, 'nhan'),
                          'received_by', public.app__acc_name(i.received_by), 'deliv_note', i.deliv_note) order by i.received_at, i.id)
                       from public.delivery_invoices i where i.recon_at is null and i.state <> 'dang_chuyen' and i.deliv_path is null and i.bu_path is null
                         and (p_branch is null or i.branch_id = p_branch)), '[]'),
    'money', case when m then jsonb_build_object(
      'invoices', coalesce((select sum(total) from public.delivery_invoices where (p_branch is null or branch_id = p_branch) and left(work_date, 7) = p_month and doc_no is not null), 0),
      'n_invoices', (select count(*) from public.delivery_invoices where (p_branch is null or branch_id = p_branch) and left(work_date, 7) = p_month and doc_no is not null),
      'bu', coalesce((select sum(l.amount) from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
                       where l.bu_followup_id is not null and (p_branch is null or i.branch_id = p_branch) and left(i.work_date, 7) = p_month and i.doc_no is not null), 0),
      'hd_bs', coalesce((select sum(f.resolved_amount) from public.delivery_followups f where f.kind = 'hd_bs' and f.status = 'xong' and (p_branch is null or f.branch_id = p_branch) and f.resolved_month = p_month), 0),
      'payable', public.app__nh_month_total(p_branch, p_month),
      -- tệp 351: 'payable' = tổng phiếu kho (một số); 'bu' / 'hd_bs' chỉ còn là lời nhắc, kèm từng dòng để kế toán đối chiếu IVT
      'mot_so', true,
      'bu_ds', coalesce((select jsonb_agg(jsonb_build_object('doc_no', i.doc_no, 'work_date', i.work_date, 'name', l.name, 'unit', l.unit, 'qty', l.qty_invoice, 'amount', l.amount,
                            'goc_doc', g.doc_no, 'goc_date', g.work_date) order by i.work_date, l.id)
                          from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
                          left join public.delivery_followups f on f.id = l.bu_followup_id left join public.delivery_invoices g on g.id = f.invoice_id
                         where l.bu_followup_id is not null and coalesce(l.amount, 0) <> 0 and (p_branch is null or i.branch_id = p_branch) and left(i.work_date, 7) = p_month and i.doc_no is not null), '[]'),
      'hd_bs_ds', coalesce((select jsonb_agg(jsonb_build_object('ref', f.resolved_ref, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'amount', f.resolved_amount,
                            'goc_doc', g.doc_no, 'goc_date', g.work_date) order by f.resolved_at, f.id)
                          from public.delivery_followups f left join public.delivery_invoices g on g.id = f.invoice_id
                         where f.kind = 'hd_bs' and f.status = 'xong' and coalesce(f.resolved_amount, 0) <> 0 and (p_branch is null or f.branch_id = p_branch) and f.resolved_month = p_month), '[]')) end,
    'kt', public.app_can('ke_toan'), 'today', public.app__nh_today(),
    'range', case when rng then jsonb_build_object('from', p_from, 'to', p_to, 'kind', coalesce(p_kind, 'giao')) end);
end $function$;

CREATE OR REPLACE FUNCTION public.app__sl_giao_hang(p_tu text, p_den text, p_quan text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tu date := p_tu::date; den date := p_den::date;
begin
  if den < tu or den - tu > 62 then raise exception 'Khoảng ngày không hợp lệ (từ ≤ đến, tối đa 62 ngày).'; end if;
  return jsonb_build_object(
    'tu', to_char(tu, 'YYYY-MM-DD'), 'den', to_char(den, 'YYYY-MM-DD'), 'quan', coalesce(p_quan, 'tất cả'),
    'nguon', 'Hoá đơn giao hàng kho → quán trên web Milano',
    'ghi_chu', 'so_anh = số ảnh nhận hàng đã chụp (1 ảnh gắn tối đa 4 món). mon[].sl_nv_nhan = số nhân viên đếm lúc nhận; '
            || 'mon[].sl_ql_xac_nhan = số quản lý xác nhận khi soát ảnh (null = quản lý chưa soát món đó); mon[].so_anh = số ảnh có món đó. '
            || 'ho_so_thieu = các mục còn thiếu giống trang Kế toán › Hóa đơn giao hàng (Chưa báo nhận / Thiếu hóa đơn / Thiếu ảnh / Chưa đối soát); '
            || 'thieu_ho_so = true khi danh sách đó không rỗng. da_doi_soat = quản lý đã bấm đối soát cả phiếu. '
            || 'theo_hang: sl_ql_xac_nhan chỉ cộng các dòng quản lý đã soát; so_dong_ql_chua_soat = số dòng đã nhận mà quản lý chưa soát. '
            || 'Số null nghĩa là chưa ai nhập, KHÔNG phải 0. '
            || 'theo_hang: mỗi dòng là một món theo MỘT đơn vị tính — món kho xuất hai đơn vị (vd Can và ML, Cây và Bao) ra hai dòng, không cộng lẫn, không quy đổi.',
    'hoa_don', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', i.work_date, 'quan', b.code, 'so_hd', i.doc_no, 'loai', i.kind, 'trang_thai', i.state,
                                          'tong_tien', i.total, 'da_nhan', i.received_at is not null,
                                          'ngay_nhan', i.received_date,
                                          'so_anh', (select count(*) from delivery_receipt_photos p where p.invoice_id = i.id),
                                          'da_doi_soat', i.recon_at is not null, 'luc_doi_soat', i.recon_at,
                                          'ho_so_thieu', coalesce(j -> 'missing', '[]'::jsonb),
                                          'thieu_ho_so', jsonb_array_length(coalesce(j -> 'missing', '[]'::jsonb)) > 0,
                                          'mon', coalesce((
                                            select jsonb_agg(jsonb_build_object('ma_hang', l.code, 'hang', l.name, 'dvt', l.unit,
                                                     'sl_hoa_don', l.qty_invoice, 'sl_nv_nhan', l.qty_received, 'sl_ql_xac_nhan', l.qty_checked,
                                                     'so_anh', (select count(*) from delivery_photo_lines pl where pl.line_id = l.id))
                                                   order by l.sort, l.id)
                                              from delivery_lines l where l.invoice_id = i.id), '[]'::jsonb))
                       order by i.work_date, b.id, i.id)
        from delivery_invoices i join branches b on b.id = i.branch_id
        cross join lateral (select public.app__nh_json(i, false) j) z
       where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)), '[]'::jsonb),
    'theo_hang', coalesce((
      select jsonb_agg(jsonb_build_object('quan', x.quan, 'ma_hang', x.ma, 'hang', x.ten, 'dvt', x.dvt, 'so_luong', x.sl, 'thanh_tien', x.tien,
                                          'sl_nv_nhan', x.nv, 'sl_ql_xac_nhan', x.ql, 'so_dong_ql_chua_soat', x.chua)
                       order by x.bid, x.ten, x.dvt)
      from (select b.code quan, b.id bid, max(l.code) ma, max(l.name) ten, mode() within group (order by l.unit) dvt, sum(l.qty_invoice) sl, sum(coalesce(l.amount, 0)) tien,   -- tệp 351
                   sum(l.qty_received) nv, sum(l.qty_checked) ql,
                   count(*) filter (where i.state <> 'dang_chuyen' and l.qty_checked is null) chua
              from delivery_lines l join delivery_invoices i on i.id = l.invoice_id join branches b on b.id = i.branch_id
             where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)
             group by b.code, b.id, coalesce(nullif(upper(trim(l.code)), ''), 'TEN:' || public.app__nh_norm(l.name)),   -- tệp 351: món không có mã gộp theo tên, không dồn chung một dòng
                      lower(trim(coalesce(l.unit, '')))) x), '[]'::jsonb));   -- tệp 351: cùng mã khác đơn vị → dòng riêng
end $function$;

CREATE OR REPLACE FUNCTION public.app__cv_home_legacy()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; items jsonb := '[]'; today text := to_char(public.vn_now(), 'YYYY-MM-DD');
        from45 text := to_char(public.vn_now()::date - 45, 'YYYY-MM-DD'); from2m text := to_char(date_trunc('month', public.vn_now()) - interval '2 months', 'YYYY-MM-DD');
        n int; mine bigint[]; kt jsonb; cv jsonb; last text;
begin
  a := public.app__need(null);
  if public.app_can('doi_soat') then
    -- tệp 250: Quản lý chỉ đếm quán được giao Đối soát ca (cùng luật app__ca_auto_ok); Chủ / Quản lý tổng: mọi quán
    mine := array(select b.id from public.branches b where public.app__ca_auto_ok(a, b.id));
    -- ca đã gửi, kế toán đã đủ số (hoặc cơ sở không dùng Fabi), chưa hoàn thành đối soát
    select count(*) into n from public.shift_reports r
     where r.status = 'hoan_thanh' and r.recon_status <> 'hoan_thanh' and r.work_date >= from45
       and r.branch_id = any(mine)
       -- Quản lý: ca đã có việc "Đối soát ca" đang mở thì thôi, khỏi hiện hai lần
       and (coalesce(a.system_role, '') in ('chu', 'ql_tong')
            or not exists (select 1 from public.pc_tasks t where t.key = '1:ca:' || r.id and t.done_at is null))
       and coalesce((public.app__ca_kt_state(r.id) ->> 'ready')::boolean, true);
    items := items || jsonb_build_array(
      jsonb_build_object('key', 'cho_doi_soat', 'group', 'Quản lý', 'label', 'Ca chờ đối soát', 'n', n, 'link', '/quan-ly/doi-soat', 'tone', 'warn'));
    select count(*) into n from public.shift_reports where status = 'hoan_thanh' and recon_status = 'mo_lai' and branch_id = any(mine);
    items := items || jsonb_build_array(jsonb_build_object('key', 'dang_sua', 'group', 'Quản lý', 'label', 'Ca đang sửa đối soát (chưa duyệt lại)', 'n', n, 'link', '/quan-ly/doi-soat', 'tone', 'warn'));
    -- tệp 251: dòng Nghỉ & làm thay chỉ Chủ và Quản lý tổng thấy (anh Tiến 01/12)
    if coalesce(a.system_role, '') in ('chu', 'ql_tong') then
      cv := public.app_cv_todo();
      items := items || jsonb_build_array(jsonb_build_object('key', 'nghi_thay', 'group', 'Quản lý', 'label', 'Nghỉ & làm thay chờ phân loại / duyệt', 'n', jsonb_array_length(cv), 'link', '/quan-ly/doi-soat', 'tone', 'warn'));
    end if;
    select count(*) into n from public.shift_reports where status = 'dang_chot' and work_date < today and work_date >= from45 and branch_id = any(mine);
    items := items || jsonb_build_array(jsonb_build_object('key', 'qua_ngay', 'group', 'Quản lý', 'label', 'Phiếu chốt ca quá ngày chưa gửi', 'n', n, 'link', '/ca', 'tone', 'off'));
    select count(*) into n from public.app__tc_moves(null, from2m, today) m left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
     where coalesce(fc.checked, 0) = 0 and m.branch_id = any(mine);
    items := items || jsonb_build_array(jsonb_build_object('key', 'thu_chi', 'group', 'Quản lý', 'label', 'Dòng thu chi chờ chọn nhóm', 'n', n, 'link', '/quan-ly/doi-soat', 'tone', 'mute'));
  end if;
  if public.app_can('ke_toan') then
    kt := public.app__ca_kt_list(from45, today);
    select count(*) into n from jsonb_array_elements(kt) x where not (x ->> 'fabi')::boolean and x ->> 'status' = 'hoan_thanh';
    items := items || jsonb_build_array(jsonb_build_object('key', 'thieu_fabi', 'group', 'Kế toán', 'label', 'Ca thiếu file chốt ca Fabi', 'n', n, 'link', '/ke-toan/fabi', 'tone', 'warn'));
    select count(*) into n from jsonb_array_elements(kt) x where not (x ->> 'bank')::boolean and x ->> 'status' = 'hoan_thanh';
    items := items || jsonb_build_array(jsonb_build_object('key', 'thieu_nh', 'group', 'Kế toán', 'label', 'Ca thiếu số dư ngân hàng', 'n', n, 'link', '/ke-toan/chuyen-khoan', 'tone', 'warn'));
    select count(distinct x ->> 'name') into n from public.fabi_shifts f, jsonb_array_elements(coalesce(f.items, '[]')) x
     where not exists (select 1 from public.fabi_menu m where m.name = x ->> 'name');
    items := items || jsonb_build_array(jsonb_build_object('key', 'mon', 'group', 'Kế toán', 'label', 'Món Fabi chưa có nhóm (chưa tính được số cốc)'
        || coalesce((select ' — ' || count(*) || ' ca đang trống số cốc' from public.fabi_shifts f
                      where f.cups is null and jsonb_array_length(coalesce(f.cups_unknown, '[]')) > 0 having count(*) > 0), ''),   -- tệp 351
      'n', n, 'link', '/cai-dat/nhom-mon', 'tone', 'mute'));
  end if;
  if coalesce(a.system_role, '') = 'chu' then
    select count(*) into n from public.fund_withdrawals where status = 'cho_nhan';
    items := items || jsonb_build_array(jsonb_build_object('key', 'phieu_rut', 'group', 'Chủ', 'label', 'Phiếu rút chờ anh xác nhận đã nhận tiền', 'n', n, 'link', '/quan-ly/so-quy', 'tone', 'warn'));
    if cv is null then cv := public.app_cv_todo(); end if;
    select count(*) into n from jsonb_array_elements(cv) x where x ->> 'state' = 'cho_duyet';
    items := items || jsonb_build_array(jsonb_build_object('key', 'chu_duyet', 'group', 'Chủ', 'label', 'Nghỉ & làm thay chờ Chủ duyệt', 'n', n, 'link', '/quan-ly/doi-soat', 'tone', 'warn'));
    last := (select max(created_at) from public.audit_log where action = 'xuat_du_lieu_zip');
    n := case when last is null then 999 else (public.vn_now()::date - left(last, 10)::date) end;
    items := items || jsonb_build_array(jsonb_build_object('key', 'sao_luu', 'group', 'Chủ', 'label', case when last is null then 'Chưa tải gói sao lưu ZIP về máy lần nào' else 'Ngày chưa tải gói sao lưu ZIP về máy' end,
      'n', case when n >= 7 then n else 0 end, 'link', '/quan-ly/du-lieu', 'tone', 'off'));
    items := items || jsonb_build_array(public.app__backup_viec());   -- tệp 245: sao lưu tự động hỏng
  end if;
  return jsonb_build_object('today', today, 'items', items);
end $function$;

insert into public.app_migrations(file) values ('351_hang_hoa_mot_so_tien.sql') on conflict (file) do nothing;
