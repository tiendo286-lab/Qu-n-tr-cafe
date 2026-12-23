-- 356 — Trang "Chốt ca thành công": máy chủ gửi kết quả tiền (khớp / lệch TM, CK) cho người trong ca (anh Tiến chốt 23/12/2026: "Cho cả ca xem").
-- Thân app_ca_get lấy từ bản đang chạy 23/12/2026, chỉ thêm khối "tệp 356". Không đổi ô money, quyền sửa, cách tính. Chạy lại nhiều lần không sao.

CREATE OR REPLACE FUNCTION public.app_ca_get(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; prev public.shift_reports; prev_shift text; b public.branches; out jsonb; pe jsonb;
        h jsonb; ds boolean := public.app_can('doi_soat'); hide_prev boolean; hide_own boolean := false; nx public.shift_reports; ns text;
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  select * into b from public.branches where id = r.branch_id;
  prev_shift := public.app__ca_prev_shift(r.shift);
  if prev_shift is not null then
    select * into prev from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = prev_shift;
    if prev.id is not null then pe := public.app__ca_eff(prev.id); end if;
  end if;
  h := public.app__ca_hand(r.id);
  -- chưa đếm nhận két → không cho nhân viên thấy số két ca trước khai
  hide_prev := false;   -- bước 41: bỏ đếm mù, không ẩn số két ca trước
  if h is not null and hide_prev then h := h || jsonb_build_object('prev_cash', null, 'gap', null, 'hidden', true); end if;
  -- phiếu đã hoàn thành mà ca sau chưa đếm nhận két → giấu số két (và ảnh phiếu iPOS) với người khác
  ns := public.app__ca_next_shift(r.shift);
  if r.status = 'hoan_thanh' and not ds and coalesce(r.completed_by, -1) <> a.id and ns is not null then
    select * into nx from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = ns;
    hide_own := false;   -- bước 41
  end if;
  out := to_jsonb(r) || jsonb_build_object(
    'branch_code', coalesce(b.display_code, b.code), 'branch_name', b.name,
    'first_shift', (public.app__shifts())[1], 'second_shift', (public.app__shifts())[2],
    'created_by_name', public.app__acc_name(r.created_by), 'completed_by_name', public.app__acc_name(r.completed_by),
    'recon_by_name', public.app__acc_name(r.recon_by), 'updated_by_name', public.app__acc_name(r.updated_by),
    'prev', case when prev_shift is null then null else jsonb_build_object(
        'shift', prev_shift, 'id', prev.id, 'status', prev.status,
        'cash_counted', case when hide_prev then null when prev.status = 'hoan_thanh' then (pe ->> 'cash_counted')::bigint else prev.cash_counted end,
        'rev_end', case when prev.status = 'hoan_thanh' then pe ->> 'rev_end' else prev.rev_end end) end,
    'cash_hand', h,
    'tm_ids', coalesce((select jsonb_agg(distinct (s9 ->> 'employee_id')::bigint) from jsonb_array_elements(public.app__ca_staff(r.id)) s9 where public.app__tm_duoc(r.id, (s9 ->> 'employee_id')::bigint, s9 ->> 'source')), '[]'::jsonb),   -- tệp 241: ai được ghi ô lương tiền mặt
    'can_xoa_nham', coalesce(a.system_role, '') in ('chu', 'ql_tong') and r.status = 'dang_chot' and r.completed_at is null,
    'end_at', to_char(public.app__ca_end_at(r), 'YYYY-MM-DD HH24:MI'),
    'moves', coalesce((select jsonb_agg(to_jsonb(m) order by m.sort_order, m.id) from public.shift_report_moves m where m.report_id = r.id), '[]'),
    'staff', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash,
                           'sched', public.app__ca_sched(r.id, s.employee_id))
                         order by s.source, e.code) from public.shift_report_staff s join public.employees e on e.id = s.employee_id
                        where s.report_id = r.id), '[]'),
    'handover', coalesce((select jsonb_agg(to_jsonb(h2) || jsonb_build_object('created_by_name', public.app__acc_name(h2.created_by)) order by h2.id)
                            from public.handover_items h2 where h2.report_id = r.id), '[]'),
    'carried', coalesce((select jsonb_agg(to_jsonb(h2) || jsonb_build_object(
                            'created_by_name', public.app__acc_name(h2.created_by), 'done_by_name', public.app__acc_name(h2.done_by),
                            'from_date', o.work_date, 'from_shift', o.shift) order by o.work_date, h2.id)
                           from public.handover_items h2 join public.shift_reports o on o.id = h2.report_id
                          where h2.branch_id = r.branch_id and h2.report_id <> r.id
                            and (o.work_date, array_position(public.app__shifts(), o.shift)) < (r.work_date, array_position(public.app__shifts(), r.shift))
                            and (h2.done_at is null or h2.done_report_id = r.id)), '[]'),
    'goods', coalesce((select jsonb_agg(to_jsonb(g) order by g.id) from public.shift_report_goods g where g.report_id = r.id), '[]'),
    'photos', coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from public.shift_report_photos p
                         where p.report_id = r.id and not (hide_own and p.kind = 'ipos')), '[]'),
    'debts', coalesce((select jsonb_agg(to_jsonb(d) || jsonb_build_object('paid_date', (select coalesce(x.work_date, left(d.closed_at, 10)) from (select 1) one left join public.shift_reports x on x.id = d.closed_report_id where d.closed_at is not null),
                 'paid_shift', (select x.shift from public.shift_reports x where x.id = d.closed_report_id)) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id) from public.shift_debts d where d.report_id = r.id), '[]'),
    'open_debts', coalesce((select jsonb_agg(to_jsonb(d) || jsonb_build_object('from_date', coalesce(o.work_date, left(d.created_at, 10)), 'from_shift', o.shift, 'by_ql', d.report_id is null, 'created_name', public.app__acc_name(d.created_by),
                            'closed_by_name', public.app__acc_name(d.closed_by)) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                           from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
                          where d.branch_id = r.branch_id and coalesce(d.report_id, 0) <> r.id
                            and (d.report_id is null or (o.work_date, array_position(public.app__shifts(), o.shift)) < (r.work_date, array_position(public.app__shifts(), r.shift)))
                            and (d.closed_at is null or d.closed_report_id = r.id)), '[]'),
    'recon_debts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.table_name, 'phone', d.phone, 'amount', d.amount, 'item', d.gap_item, 'note', d.note,
                       'closed', d.closed_at is not null, 'closed_report_id', d.closed_report_id, 'collect_kind', d.collect_kind, 'by', public.app__acc_name(d.created_by)) order by d.id)
                     from public.shift_debts d where d.gap_report = r.id), '[]'),
    'checks', coalesce((select jsonb_object_agg(c.item, jsonb_build_object('by', public.app__acc_name(c.checked_by), 'at', c.checked_at))
                          from public.shift_report_checks c where c.report_id = r.id), '{}'),
    'check_items', to_jsonb(public.app__ca_check_items()),
    'money_items', to_jsonb(public.app__ca_money_items()),
    'results', coalesce((select jsonb_object_agg(x.item, jsonb_build_object('result', x.result, 'amount', x.amount, 'computed', x.computed, 'basis', x.basis,
                           'reason', x.reason, 'by', public.app__acc_name(x.by_account), 'at', x.at))
                          from public.shift_report_results x where x.report_id = r.id), '{}'),
    'shortfalls', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'item', s.item, 'employee_id', s.employee_id, 'employee', e.code || ' – ' || e.name,
                           'amount', s.amount, 'status', s.status, 'status_note', s.status_note, 'seen_at', s.seen_at, 'reply', s.reply) order by s.id)
                          from public.shift_shortfalls s join public.employees e on e.id = s.employee_id
                         where s.report_id = r.id and s.status <> 'huy'), '[]'),
    'money', case when r.status = 'hoan_thanh' and ds and public.app__cs_ok(r.branch_id) then public.app__ca_money(r.id) end,
    'move_notes', case when r.status = 'hoan_thanh' then public.app__ca_move_notes(r.id) end,   -- bước 120: ghi chú sửa thu chi (nhân viên cũng xem)
    'forced_start', public.app__ca_forced_start(r),
    'tol', public.app__ca_tol(),
    'can_edit', r.status = 'dang_chot',
    'can_recon', ds and r.status = 'hoan_thanh' and public.app__ca_auto_ok(a, r.branch_id),
    'recon_note', case when ds and r.status = 'hoan_thanh' and not public.app__ca_auto_ok(a, r.branch_id) then 'Chỉ quản lý đối soát cơ sở này (Bảng phân công), Quản lý tổng hoặc Chủ kiểm tra / sửa được phiếu này.' end,
    'can_reopen', public.app_can('mo_lai_phieu_ca') and r.status = 'hoan_thanh');
  if hide_own then out := out || jsonb_build_object('cash_counted', null, 'cash_hidden', true); end if;
  -- tệp 356 (anh Tiến chốt 23/12/2026 "Cho cả ca xem"): kết quả khớp / lệch của máy chủ cho người có tên trong ca hoặc người gửi phiếu
  -- (trang Chốt ca thành công). Ô money cũ giữ nguyên điều kiện; người ngoài ca vẫn bị app__ca_get_loc ẩn tiền như trước.
  if r.status = 'hoan_thanh' and (a.id = coalesce(r.completed_by, -1)
       or exists (select 1 from public.shift_report_staff s where s.report_id = r.id and s.employee_id = a.employee_id)) then
    out := out || (select jsonb_build_object('ket_qua', jsonb_build_object('tm_left', m -> 'tm_left', 'ck_left', m -> 'ck_left',
                            'bank_ok', m -> 'bank_ok', 'bank_received', m -> 'bank_received'))
                     from (select public.app__ca_money(r.id) as m) q);
  end if;
  out := public.app__ca_get_rieng(out, a, r);   -- tệp 256
  return public.app__ca_get_loc(out, a, r);
end $function$;

insert into public.app_migrations(file) values ('356_ket_qua_tien_ca.sql') on conflict (file) do nothing;
