-- 357 — Hàng hoá: quản lý cơ sở / nhân viên chỉ xem hàng hoá, tiền hàng của quán mình (anh Tiến chốt 23/12/2026: "Đúng, làm luôn").
--  Chủ, Quản lý tổng, Kế toán: không đổi (xem mọi quán). Quản lý cơ sở: quán được giao việc hàng hoá / Đối soát ca (app__hh_cs_ok, như tệp 265 / 301 / 337).
--  Nhân viên: phiếu giao hàng của quán mình (được gán / có lịch / có tên trong phiếu ca ngày đó — app__gh_branch_ok, cùng luật được sửa phiếu).
--  1. app_gh_inbox: danh sách hàng đang tới chỉ còn phiếu của quán xem được (trước: mọi quán — cả số đỏ menu Hàng hoá, lỗi G1 kiểm tra 23/12).
--  2. app_gh_control (Kiểm soát hàng hoá): quán khác → chặn; gọi "mọi quán" (p_branch null) → chỉ cộng các quán xem được.
--  3. app_hh_month (bảng tiền hàng tháng theo cơ sở, lần trả, nhật ký): chỉ quán xem được.
--  4. app_gh_history, app_gh_bu_cands: phiếu quán khác → chặn. app_gh_bu_of (giao bù của một phiếu): chặn nếu không xem được quán đó.
--  Hàm mới app__gh_xem_ok: nhân viên chỉ quán CÓ CA ngày đó (lịch đã xếp / tên trong phiếu ca), không tính quán chỉ "được gán".
--  Chỉ thay hàm, không đổi bảng / dữ liệu. Chạy lại nhiều lần không sao.

do $$
declare r record; cur text;
begin
  for r in select * from (values
    ('app_gh_bu_cands', 'a1584b20610392a236623ef4ac11a2d1'),
    ('app_gh_bu_of', 'c6c07a7a114ecd369c9e8532f5fdc6c5'),
    ('app_gh_control', '6bf3f8f4fb497f6154676b29aef93b57'),
    ('app_gh_history', '77dd9d717477b3c0b78c01e841dce059'),
    ('app_gh_inbox', 'db1e6beca683870a0b219f8ee5b6f21b'),
    ('app_hh_month', 'b5f22c4200828d0c09b9b01f4ba5626b')
  ) v(ten, truoc) loop
    select md5(p.prosrc) into cur from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.ten;
    if cur is null or (cur <> r.truoc and not exists (select 1 from public.app_migrations where file = '357_hang_hoa_quan_minh.sql')) then
      raise exception 'Tệp 357 dừng: hàm % trên máy chủ đã khác bản lúc soạn (md5 %) — ghép lại thay đổi trước khi chạy.', r.ten, coalesce(cur, 'không có');
    end if;
  end loop;
end $$;

-- Người này được xem phiếu giao hàng của quán p_branch ngày p_date không (tệp 357):
--  có quyền Đối soát / Kế toán (Chủ, Quản lý tổng, Kế toán, quản lý cơ sở) → như cũ app__gh_branch_ok (quản lý cơ sở: quán được giao việc hàng hoá);
--  nhân viên → chỉ quán CÓ CA ngày đó (có lịch đã xếp ở quán, hoặc có tên trong phiếu ca của quán ngày đó) — anh Tiến chốt 23/12; tài khoản không gắn nhân viên → được.
create or replace function public.app__gh_xem_ok(p_branch bigint, p_date text)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select case when coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)
              then coalesce(public.app__gh_branch_ok(p_branch, p_date), false)
              else me.id is not null and (me.employee_id is null
                or exists (select 1 from public.weeks w join public.weekly_schedule_entries e on e.week_id = w.id and e.weekday = (p_date::date - w.start_date::date)
                            where w.start_date <= p_date and w.end_date >= p_date and e.employee_id = me.employee_id and e.branch_id = p_branch and e.state = 'ĐÃ XẾP')
                or exists (select 1 from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
                            where r.work_date = p_date and r.branch_id = p_branch and s.employee_id = me.employee_id)) end
  from (select (public.app_account()).*) me
$function$;
revoke all on function public.app__gh_xem_ok(bigint, text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_gh_inbox(p_branch bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean; me public.accounts := public.app_account(); t text := public.app__nh_today();
        v_all boolean := (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false))   -- tệp 357: Chủ / Quản lý tổng / Kế toán xem mọi quán
                          and not exists (select 1 from public.branches b where not coalesce(public.app__hh_cs_ok(b.id), false));   -- (app__hh_cs_ok trả đúng cho mọi vai không phải quản lý cơ sở — kể cả nhân viên)
begin
  if not (public.app_can('chot_ca') or public.app_can('doi_soat') or public.app_can('ke_toan')) then raise exception 'Bạn không có quyền.'; end if;
  m := public.app__nh_money();
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(public.app__nh_json(i, m) order by i.work_date, i.id) from public.delivery_invoices i
                       where (p_branch is null or i.branch_id = p_branch) and i.recon_at is null
                         and ((i.state = 'dang_chuyen' and i.work_date <= t) or i.state in ('da_nhan', 'cho_hoa_don'))
                         and (v_all or coalesce(public.app__gh_xem_ok(i.branch_id, case when i.state = 'dang_chuyen' then t else coalesce(i.received_date, t) end), false))), '[]'),   -- tệp 357: chỉ quán mình
    'catalog', coalesce((select jsonb_agg(jsonb_build_object('code', z.code, 'name', z.name, 'unit', z.unit) order by z.name) from (
                          select distinct on (public.app__nh_norm(l.name)) l.code, l.name, l.unit from public.delivery_lines l
                           where l.qty_invoice is not null order by public.app__nh_norm(l.name), l.id desc limit 400) z), '[]'),
    'my_branches', public.app__gh_my_branches(),
    'today', t, 'can_recv', public.app_can('chot_ca'), 'can_recon', public.app_can('doi_soat'));
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_control(p_branch bigint, p_month text, p_from text DEFAULT NULL::text, p_to text DEFAULT NULL::text, p_kind text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean; rng boolean; v_ok bigint[]; v_all boolean;
begin
  if not (public.app_can('ke_toan') or public.app_can('doi_soat')) then raise exception 'Bạn không có quyền.'; end if;
  rng := public.app__nh_loc_check(p_from, p_to, p_kind);
  perform public.app__fin_month_ok(p_month);
  m := public.app__nh_money();
  -- tệp 357: quản lý cơ sở chỉ quán được giao việc hàng hoá; p_branch null = cộng các quán xem được (Chủ / Quản lý tổng / Kế toán: mọi quán, như cũ)
  perform public.app__hh_cs_need(p_branch);
  v_all := p_branch is null and not exists (select 1 from public.branches b where not coalesce(public.app__hh_cs_ok(b.id), false));
  v_ok := case when p_branch is not null then array[p_branch] else array(select b.id from public.branches b where coalesce(public.app__hh_cs_ok(b.id), false)) end;
  return jsonb_build_object(
    'open', coalesce((select jsonb_agg(public.app__gh_fu_json(f) order by f.created_at, f.id) from public.delivery_followups f where f.status = 'cho' and (v_all or f.branch_id = any(v_ok))), '[]'),
    'done', coalesce((select jsonb_agg(public.app__gh_fu_json(f) order by f.resolved_at desc, f.id desc) from public.delivery_followups f
                       left join public.delivery_invoices i on i.id = f.invoice_id
                       where f.status <> 'cho' and (v_all or f.branch_id = any(v_ok))
                         and case when not rng then left(coalesce(f.resolved_at, f.created_at), 7) = p_month
                                  when coalesce(p_kind, 'giao') = 'ds' then coalesce(left(i.recon_at, 10), left(f.created_at, 10)) between p_from and p_to
                                  else public.app__nh_loc_date(i, p_kind) between p_from and p_to end), '[]'),
    'need_bu', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'branch_id', i.branch_id, 'doc_no', i.doc_no, 'kind', i.kind, 'work_date', i.work_date,
                          'received_at', i.received_at, 'received_date', public.app__nh_loc_date(i, 'nhan'),
                          'received_by', public.app__acc_name(i.received_by), 'deliv_note', i.deliv_note) order by i.received_at, i.id)
                       from public.delivery_invoices i where i.recon_at is null and i.state <> 'dang_chuyen' and i.deliv_path is null and i.bu_path is null
                         and (v_all or i.branch_id = any(v_ok))), '[]'),
    'money', case when m then jsonb_build_object(
      'invoices', coalesce((select sum(total) from public.delivery_invoices where (v_all or branch_id = any(v_ok)) and left(work_date, 7) = p_month and doc_no is not null), 0),
      'n_invoices', (select count(*) from public.delivery_invoices where (v_all or branch_id = any(v_ok)) and left(work_date, 7) = p_month and doc_no is not null),
      'bu', coalesce((select sum(l.amount) from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
                       where l.bu_followup_id is not null and (v_all or i.branch_id = any(v_ok)) and left(i.work_date, 7) = p_month and i.doc_no is not null), 0),
      'hd_bs', coalesce((select sum(f.resolved_amount) from public.delivery_followups f where f.kind = 'hd_bs' and f.status = 'xong' and (v_all or f.branch_id = any(v_ok)) and f.resolved_month = p_month), 0),
      'payable', case when p_branch is null and not v_all then (select coalesce(sum(public.app__nh_month_total(x, p_month)), 0) from unnest(v_ok) x)
                       else public.app__nh_month_total(p_branch, p_month) end,   -- tệp 357
      -- tệp 351: 'payable' = tổng phiếu kho (một số); 'bu' / 'hd_bs' chỉ còn là lời nhắc, kèm từng dòng để kế toán đối chiếu IVT
      'mot_so', true,
      'bu_ds', coalesce((select jsonb_agg(jsonb_build_object('doc_no', i.doc_no, 'work_date', i.work_date, 'name', l.name, 'unit', l.unit, 'qty', l.qty_invoice, 'amount', l.amount,
                            'goc_doc', g.doc_no, 'goc_date', g.work_date) order by i.work_date, l.id)
                          from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
                          left join public.delivery_followups f on f.id = l.bu_followup_id left join public.delivery_invoices g on g.id = f.invoice_id
                         where l.bu_followup_id is not null and coalesce(l.amount, 0) <> 0 and (v_all or i.branch_id = any(v_ok)) and left(i.work_date, 7) = p_month and i.doc_no is not null), '[]'),
      'hd_bs_ds', coalesce((select jsonb_agg(jsonb_build_object('ref', f.resolved_ref, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'amount', f.resolved_amount,
                            'goc_doc', g.doc_no, 'goc_date', g.work_date) order by f.resolved_at, f.id)
                          from public.delivery_followups f left join public.delivery_invoices g on g.id = f.invoice_id
                         where f.kind = 'hd_bs' and f.status = 'xong' and coalesce(f.resolved_amount, 0) <> 0 and (v_all or f.branch_id = any(v_ok)) and f.resolved_month = p_month), '[]')) end,
    'kt', public.app_can('ke_toan'), 'today', public.app__nh_today(),
    'range', case when rng then jsonb_build_object('from', p_from, 'to', p_to, 'kind', coalesce(p_kind, 'giao')) end);
end $function$;

CREATE OR REPLACE FUNCTION public.app_hh_month(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c public.hh_month_closes; kt boolean := coalesce(public.app_can('ke_toan'), false); chu boolean := public.app__hh_is_chu();
        v_ok bigint[] := array(select b.id from public.branches b where coalesce(public.app__hh_cs_ok(b.id), false));   -- tệp 357: quán xem được
        v_all boolean;
begin
  if not (kt or chu or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  select * into c from public.hh_month_closes where month = p_month;
  v_all := kt or chu or not exists (select 1 from public.branches b where not (b.id = any(v_ok)));
  return jsonb_build_object('month', p_month, 'locked', c.month is not null, 'locked_at', c.locked_at, 'locked_by', public.app__acc_name(c.locked_by),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('branch_id', b.id, 'code', coalesce(b.display_code, b.code),
               'hd', x.hd, 'th', x.th, 'tot', x.hd + x.th, 'paid', x.paid, 'owe', x.hd + x.th - x.paid) order by b.sort_order, b.id)
             from public.branches b
             cross join lateral (select
               coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = p_month and i.doc_no is not null and i.split_from is null), 0)::bigint hd,
               coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = p_month and i.doc_no is not null and i.split_from is not null), 0)::bigint th,
               coalesce((select sum(p.amount) from public.hh_month_payments p where p.branch_id = b.id and p.month = p_month and p.huy_at is null), 0)::bigint paid) x
            where (b.status = 'Đang hoạt động' or x.hd + x.th + x.paid > 0) and (v_all or b.id = any(v_ok))), '[]'),
    'not_done', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = i.branch_id),
               'date', i.work_date, 'doc_no', i.doc_no, 'step', public.app__hh_step_left(i), 'split_from', i.split_from) order by i.work_date, i.id)
             from public.delivery_invoices i where left(i.work_date, 7) = p_month and (v_all or i.branch_id = any(v_ok)) and public.app__hh_step_left(i) is not null), '[]'),
    'wait_bu', (select count(*) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id
                 where f.kind = 'bu' and f.status = 'cho' and left(i.work_date, 7) <= p_month and (v_all or f.branch_id = any(v_ok))),
    'log', coalesce((select jsonb_agg(jsonb_build_object('kind', g.kind, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = g.branch_id),
               'amount', g.amount, 'note', g.note, 'by', public.app__acc_name(g.created_by), 'at', g.created_at) order by g.id desc)
             from public.hh_month_log g where g.month = p_month and (v_all or g.branch_id = any(v_ok))), '[]'),
    'pays', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = p.branch_id), 'amount', p.amount, 'how', p.how,
               'by', public.app__acc_name(p.created_by), 'at', p.created_at, 'huy_at', p.huy_at, 'huy_by', public.app__acc_name(p.huy_by), 'huy_ly_do', p.huy_ly_do, 'thay_cho', p.thay_cho,
               'sua_thanh', (select n.amount from public.hh_month_payments n where n.thay_cho = p.id limit 1)) order by p.id desc)
             from public.hh_month_payments p where p.month = p_month and (v_all or p.branch_id = any(v_ok))), '[]'),   -- tệp 243; tệp 357: quán xem được
    'da_qua', p_month < left(public.app__nh_today(), 7),
    'can_lock', kt or chu, 'can_pay', kt or chu, 'can_reopen', chu);
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_history(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m boolean;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  perform public.app__hh_cs_need((select x.branch_id from public.delivery_invoices x where x.id = p_id));   -- tệp 357: phiếu quán khác → chặn
  m := coalesce(public.app__nh_money(), false);
  return coalesce((select jsonb_agg(jsonb_build_object('at', e.at, 'by', public.app__acc_name(e.account_id), 'kind', e.kind,
                           'data', case when m then e.data else e.data - 'tien' end) order by e.id)
                     from public.delivery_events e where e.invoice_id = p_id), '[]');
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_cands(p_inv bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i public.delivery_invoices;
begin
  if not (coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  select * into i from public.delivery_invoices where id = p_inv;
  perform public.app__hh_cs_need(i.branch_id);   -- tệp 357: phiếu quán khác → chặn
  if i.id is null then return '[]'; end if;
  return coalesce((select jsonb_agg(z order by (z ->> 'sort')::int, (z ->> 'line_id')::bigint) from (
    select jsonb_build_object('line_id', l.id, 'sort', l.sort, 'name', l.name, 'unit', l.unit, 'thua', public.app__gh_thua(l),
      'linked', public.app__gh_bu_link_qty(l.id),
      'cands', coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'invoice_id', d.id, 'doc_no', d.doc_no,
                  'received_date', public.app__nh_loc_date(d, 'nhan'), 'left', public.app__gh_bu_left(f.id, l.id),
                  'qty_here', (select k.qty from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id),
                  'applied', (select k.bu_item_id is not null from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id)) order by d.id, f.id)
                from public.delivery_followups f join public.delivery_invoices d on d.id = f.invoice_id
               where f.kind = 'bu' and f.branch_id = i.branch_id and f.invoice_id <> i.id and public.app__gh_bu_same(f, l)
                 and (exists (select 1 from public.delivery_bu_links k where k.line_id = l.id and k.followup_id = f.id)
                      or (f.status = 'cho' and public.app__gh_bu_left(f.id, l.id) > 0))), '[]')) z
    from public.delivery_lines l
   where l.invoice_id = p_inv and l.bu_followup_id is null and i.split_from is null
     and (public.app__gh_thua(l) > 0 or exists (select 1 from public.delivery_bu_links k where k.line_id = l.id))) s
   where jsonb_array_length(z -> 'cands') > 0), '[]');
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_of(p_invoice bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  if not coalesce((select public.app__gh_xem_ok(d.branch_id, coalesce(d.received_date, public.app__nh_today())) from public.delivery_invoices d where d.id = p_invoice), true) then   -- tệp 357
    raise exception 'Bạn chỉ xem được hàng của cơ sở mình.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'line_id', f.line_id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'status', f.status, 'how', f.resolved_how,
                     'got', public.app__gh_bu_got(f.id),
                     'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'ma', public.app__gh_bu_ma(x), 'can_ma', public.app__gh_bu_ma(x) and public.app__hh_is_chu(), 'tu_thua', x.src_line_id is not null,
                                  'src', (select sl.invoice_id from public.delivery_lines sl where sl.id = x.src_line_id), 'qty', x.qty, 'qty_checked', x.qty_checked, 'check_note', x.check_note,
                                  'checked_at', x.checked_at, 'checked_by', public.app__acc_name(x.checked_by), 'received_by', public.app__acc_name(x.received_by),
                                  'kt_qty', x.kt_qty, 'kt_note', x.kt_note, 'kt_by', public.app__acc_name(x.kt_by), 'kt_at', x.kt_at,   -- tệp 322
                                  'received_at', x.received_at, 'path', p.path) order by x.id)
                                  from public.delivery_bu_items x join public.delivery_bu_photos p on p.id = x.photo_id where x.followup_id = f.id), '[]')) order by f.id)
                    from public.delivery_followups f where f.invoice_id = p_invoice and f.kind = 'bu'), '[]');
end $function$;

insert into public.app_migrations(file) values ('357_hang_hoa_quan_minh.sql') on conflict (file) do nothing;
