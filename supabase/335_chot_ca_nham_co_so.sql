-- 335 — Chốt ca nhầm cơ sở (anh Tiến chốt 22/12/2026). Chuyện 20/12: nhân viên đổi ca, làm ở HS nhưng mở phiếu ĐK (trang Chốt ca nhớ
-- cơ sở lần trước dùng trên điện thoại) rồi gõ số máy Fabi của HS vào phiếu ĐK. Anh chốt: KHÔNG chặn theo lịch (đổi ca không phải đổi lịch
-- trước), chỉ HỎI LẠI khi có dấu hiệu nhầm — số dư đầu ca nhân viên gõ trùng đúng tiền ca trước của MỘT CƠ SỞ KHÁC để lại.
--   1. app_ca_so_du_khac(p_id, p_amount): chỉ đọc — các cơ sở khác (cùng ngày, cùng ca) có ca trước đã gửi phiếu để lại đúng p_amount.
--      Chỉ trả tên cơ sở + tên ca trước, không trả số tiền của cơ sở khác.
--   2. app_ca_doi_co_so(p_id, p_branch): người đang chốt phiếu bấm "Chuyển sang phiếu <cơ sở kia>" → một giao dịch:
--      mở (hoặc lấy) phiếu cùng ngày, cùng ca của cơ sở kia; mang số tiền Fabi, ghi chú, giờ kết thúc, khoản thu chi, ảnh phiếu Fabi,
--      việc bàn giao mình ghi sang đó; trả phiếu nhầm về như lúc mới mở (người làm theo lịch, không số, không ai nhận); nhận phiếu mới.
--      Chặn (báo, không làm gì) khi: không phải người đang chốt, phiếu đã gửi, đã có khoản nợ / khách trả nợ, quản lý đã đối soát,
--      đã đánh dấu xong việc của ca trước, có dữ liệu khác gắn phiếu; phiếu bên kia đã gửi, có người khác đang chốt, hoặc đã có số.
-- Không đổi cách tính tiền, không đổi quyền nào đang có. Chạy lại nhiều lần không sao (create or replace).

create or replace function public.app_ca_so_du_khac(p_id bigint, p_amount bigint)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r public.shift_reports; ps text; fl bigint := coalesce(public.app__fund_set('fund_cash_float')::bigint, 1000000); out jsonb;
begin
  perform public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null or p_amount is null or p_amount <= 0 or p_amount = fl then return '[]'::jsonb; end if;   -- tiền gối đầu: quán nào cũng như nhau
  if r.shift = (public.app__shifts())[1] or not public.app__ca_chain(r.shift) then return '[]'::jsonb; end if;
  ps := public.app__ca_prev_shift(r.shift);
  if ps is null then return '[]'::jsonb; end if;
  -- ca trước của chính cơ sở này cũng để lại đúng số đó → không phải dấu hiệu nhầm
  if exists (select 1 from public.shift_reports p where p.branch_id = r.branch_id and p.work_date = r.work_date and p.shift = ps and p.status = 'hoan_thanh'
              and (public.app__ca_eff(p.id) ->> 'cash_counted')::bigint = p_amount) then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object('branch_id', b.id, 'branch_code', coalesce(b.display_code, b.code), 'branch_name', b.name, 'prev_shift', ps)
           order by b.sort_order), '[]'::jsonb) into out
    from public.branches b
    join public.shift_reports p on p.branch_id = b.id and p.work_date = r.work_date and p.shift = ps and p.status = 'hoan_thanh'
   where b.id <> r.branch_id and b.status = 'Đang hoạt động'
     and exists (select 1 from public.branch_shifts bs join public.shifts sh on sh.id = bs.shift_id where bs.branch_id = b.id and bs.enabled = 1 and sh.name = r.shift)
     and (public.app__ca_eff(p.id) ->> 'cash_counted')::bigint = p_amount;
  return out;
end $$;

create or replace function public.app_ca_doi_co_so(p_id bigint, p_branch bigint)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; r public.shift_reports; t public.shift_reports; tid bigint; pt public.shift_report_parts; w public.weeks; wd int;
        k record; n boolean; ai bigint; bt text; first_shift text := (public.app__shifts())[1];
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  if r.status <> 'dang_chot' or r.completed_at is not null then raise exception 'Phiếu đã gửi, không chuyển được. Nhờ quản lý xử lý.'; end if;
  if p_branch is null or p_branch = r.branch_id then raise exception 'Phiếu đang ở cơ sở này rồi.'; end if;
  select coalesce(display_code, code) into bt from public.branches where id = p_branch;
  if bt is null then raise exception 'Không tìm thấy cơ sở cần chuyển sang.'; end if;
  select * into pt from public.shift_report_parts where report_id = p_id and part = 'tien';
  if pt.claimed_by is distinct from a.id or pt.done_at is not null then raise exception 'Chỉ người đang chốt phiếu này mới chuyển được.'; end if;
  -- dữ liệu không mang sang được: báo, không làm gì
  if exists (select 1 from public.shift_debts d where d.report_id = p_id or d.closed_report_id = p_id or d.mv_report = p_id) then
    raise exception 'Phiếu này đã ghi khoản nợ hoặc khách trả nợ. Bỏ các khoản đó rồi chuyển, hoặc nhờ quản lý.'; end if;
  if r.recon_status <> 'chua' or exists (select 1 from public.shift_report_checks where report_id = p_id)
     or exists (select 1 from public.shift_report_results where report_id = p_id) or exists (select 1 from public.shift_report_recon where report_id = p_id) then
    raise exception 'Quản lý đã đối soát phiếu này. Nhờ quản lý chuyển.'; end if;
  if exists (select 1 from public.handover_items where done_report_id = p_id) then
    raise exception 'Bạn đã đánh dấu xong việc của ca trước ở phiếu này. Bỏ đánh dấu rồi chuyển, hoặc nhờ quản lý.'; end if;
  for k in select c.table_name tb, c.column_name col from information_schema.columns c
             join information_schema.tables z on z.table_schema = c.table_schema and z.table_name = c.table_name and z.table_type = 'BASE TABLE'
            where c.table_schema = 'public' and c.column_name in ('report_id', 'closed_report_id', 'done_report_id', 'pay_report_id', 'mv_report', 'prev_report', 'a_from_report', 'c_from_report')
              and c.table_name not in ('shift_report_staff', 'shift_report_parts', 'ca_nhap', 'ca_da_xoa', 'shift_report_photos', 'shift_report_moves', 'handover_items',
                                       'ca_mo', 'shift_report_goods', 'fabi_shifts', 'shift_recon_log', 'shift_debts', 'shift_report_checks', 'shift_report_results', 'shift_report_recon')
  loop
    execute format('select exists (select 1 from public.%I where %I::text = $1)', k.tb, k.col) into n using p_id::text;
    if n then raise exception 'Phiếu này đã có dữ liệu khác (%). Nhờ quản lý chuyển.', k.tb; end if;
  end loop;

  -- phiếu đúng cơ sở: cùng ngày, cùng ca (chưa có thì mở mới — kiểm quyền mở, giờ ca như nút Mở phiếu)
  tid := public.app_ca_open(p_branch, r.work_date, r.shift);
  select * into t from public.shift_reports where id = tid for update;
  if t.status <> 'dang_chot' or t.completed_at is not null then raise exception 'Phiếu ca % ở % đã gửi. Nhờ quản lý xử lý.', r.shift, bt; end if;
  select claimed_by into ai from public.shift_report_parts where report_id = tid and part in ('tien', 'nhan_su') and claimed_by is distinct from a.id limit 1;
  if ai is not null then raise exception '% đang chốt ca % ở %. Hỏi người đó, hoặc nhờ quản lý.', public.app__acc_name(ai), r.shift, bt; end if;
  if num_nonnulls(t.total_revenue, t.pos_cash, t.pos_transfer, t.reported_transfer, t.cash_counted, t.ipos_opening, t.pos_debt, t.pos_diff, t.cups) > 0
     or exists (select 1 from public.shift_report_moves where report_id = tid) or exists (select 1 from public.shift_report_photos where report_id = tid and kind = 'ipos')
     or exists (select 1 from public.shift_debts d where d.report_id = tid or d.closed_report_id = tid) then
    raise exception 'Phiếu ca % ở % đã có người nhập số. Nhờ quản lý xử lý.', r.shift, bt; end if;

  -- mang phần mình đã nhập sang phiếu đúng
  update public.shift_reports set total_revenue = r.total_revenue, pos_cash = r.pos_cash, pos_transfer = r.pos_transfer, reported_transfer = r.reported_transfer,
         cash_counted = r.cash_counted, ipos_opening = r.ipos_opening, pos_debt = r.pos_debt, pos_diff = r.pos_diff, cups = r.cups,
         opening_cash = case when r.shift = first_shift then t.opening_cash else r.opening_cash end,
         opening_note = r.opening_note, diff_note = r.diff_note, transfer_note = r.transfer_note, rev_end = r.rev_end,
         updated_by = a.id, updated_at = public.vn_now_text()
   where id = tid;
  update public.shift_report_moves set report_id = tid where report_id = p_id;
  update public.shift_report_photos set report_id = tid where report_id = p_id and kind = 'ipos';
  update public.handover_items set report_id = tid, branch_id = p_branch where report_id = p_id and task_id is null and done_at is null;
  if not exists (select 1 from public.ca_mo where report_id = tid) then update public.ca_mo set report_id = tid where report_id = p_id and opened_by = a.id;
  else delete from public.ca_mo where report_id = p_id and opened_by = a.id; end if;

  -- trả phiếu nhầm về như lúc mới mở: không số, người làm theo lịch, không ai nhận
  update public.shift_reports set total_revenue = null, pos_cash = null, pos_transfer = null, reported_transfer = null, cash_counted = null, ipos_opening = null,
         pos_debt = null, pos_diff = null, cups = null, opening_cash = case when shift = first_shift then 1000000 end,
         opening_note = null, diff_note = null, transfer_note = null, rev_end = null, updated_by = a.id, updated_at = public.vn_now_text()
   where id = p_id;
  delete from public.shift_report_staff where report_id = p_id;
  select * into w from public.weeks where start_date <= r.work_date and end_date >= r.work_date;
  if w.id is not null then   -- như app_ca_open: nhân viên theo lịch đã xếp đúng ngày, cơ sở, ca
    wd := (r.work_date::date - w.start_date::date);
    insert into public.shift_report_staff(report_id, employee_id, source, role, worked)
    select p_id, e.employee_id, 'lich', e.role, 1
      from public.weekly_schedule_entries e
     where e.week_id = w.id and e.weekday = wd and e.branch_id = r.branch_id and e.state = 'ĐÃ XẾP'
       and not exists (select 1 from public.employees ng where ng.id = e.employee_id and ng.status = 'Ngừng làm'
                          and r.work_date >= left(coalesce(ng.stopped_at, to_char(public.vn_now(), 'YYYY-MM-DD')), 10))
       and (e.shift = r.shift or (not public.app__ca_chain(e.shift) and public.app__shift_overlap(r.branch_id, e.shift, r.branch_id, r.shift)))
    on conflict do nothing;
  end if;
  delete from public.ca_nhap where report_id = p_id and account_id = a.id;
  delete from public.shift_report_parts where report_id = p_id and claimed_by = a.id and done_at is null;

  -- nhận phiếu đúng cơ sở
  perform public.app_ca_part_claim(tid, 'tien', false);
  perform public.app_ca_part_claim(tid, 'nhan_su', false);
  perform public.app_log('doi_co_so_phieu', 'report=' || p_id || ' → report=' || tid || ' · '
    || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = r.branch_id), '') || ' → ' || bt || ' ' || r.work_date || ' ' || r.shift);
  return tid;
end $$;

revoke all on function public.app_ca_so_du_khac(bigint, bigint), public.app_ca_doi_co_so(bigint, bigint) from public, anon;
grant execute on function public.app_ca_so_du_khac(bigint, bigint), public.app_ca_doi_co_so(bigint, bigint) to authenticated;

insert into public.app_migrations(file) values ('335_chot_ca_nham_co_so.sql') on conflict (file) do nothing;
