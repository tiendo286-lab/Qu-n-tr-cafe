-- 345: Tiền của quán — chỉ người CÓ CA ở quán đó ngày đó mới thấy (Quyền & bảo mật, đợt 1; anh Tiến chốt 23/12/2026: "Siết: chỉ quán có ca hôm đó").
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-23-quyen-bao-mat-design.md (mục 5, Đợt 1). Bài thử: kiem_tra/quyen_345_ban_sao.sql.
--
-- Trước tệp này: web ẩn tiền quán khác nhưng máy chủ vẫn trả — app_ca_overview trả doanh thu / thiếu thừa mọi quán cho mọi người có quyền Chốt ca,
-- app_ca_debt_week trả khách nợ mọi quán, app__ca_get_loc coi ai "thuộc quán theo hồ sơ" (employee_branches — 28 / 56 nhân viên thuộc cả 5 quán)
-- là người của phiếu và gần như không ẩn gì ở phiếu đang chốt.
--
-- Luật mới: người không phải Chủ / Quản lý tổng / người có quyền tiền của quán đó (app__stc_can) / kế toán chỉ thấy tiền của một quán trong một ngày
-- khi CÓ LỊCH ở quán đó ngày đó, hoặc CÓ TÊN / MỞ / HOÀN THÀNH / NHẬN PHẦN trong một phiếu ca của quán đó ngày đó.
--
-- Không đổi: quyền mở phiếu, nhận phần, lưu, gửi; mọi thứ Chủ / Quản lý tổng / quản lý được giao quán / kế toán đang thấy;
-- phần can_recon / recon_note của app_ca_get (vùng khoá) — tệp này không sửa app_ca_get.
-- An toàn lưu đè: app_ca_save chỉ ghi phần (tien / nhan_su) người gọi đang giữ trong shift_report_parts; ai giữ một phần của phiếu thì là
-- "người của phiếu" nên luôn đọc được bản đủ; người chưa nhận phần mà gọi Lưu thì máy chủ bỏ qua (skipped).
-- Chạy lại nhiều lần không sao.

-- 1) "Có ca ở quán đó ngày đó": có lịch ĐÃ XẾP (mọi ca, kể cả FULL TIME / ca ngoài chuỗi chính), hoặc có tên trong một phiếu ca,
--    hoặc là người mở / hoàn thành / nhận phần (đang giữ, giữ trước đó, đã xong) của một phiếu ca quán đó ngày đó.
--    Cùng cách tra lịch với app__tep_quan_minh (tuần chứa ngày + thứ trong tuần), viết theo chiều "ngày bắt đầu tuần + thứ = ngày"
--    để ngày gõ sai (vd 2026-02-30) chỉ ra "sai" chứ không báo lỗi.
create or replace function public.app__nv_ca_ngay(a public.accounts, p_branch bigint, p_date text)
 returns boolean
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  if a.id is null or p_branch is null or p_date is null then return false; end if;
  return exists (select 1 from public.weeks w join public.weekly_schedule_entries e on e.week_id = w.id
                  where w.start_date <= p_date and w.end_date >= p_date and to_char(w.start_date::date + e.weekday, 'YYYY-MM-DD') = p_date
                    and e.employee_id = a.employee_id and e.branch_id = p_branch and e.state = 'ĐÃ XẾP')
      or exists (select 1 from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
                  where r.branch_id = p_branch and r.work_date = p_date and s.employee_id = a.employee_id)
      or exists (select 1 from public.shift_reports r
                  where r.branch_id = p_branch and r.work_date = p_date
                    and (a.id in (coalesce(r.created_by, -1), coalesce(r.completed_by, -1))
                         or exists (select 1 from public.shift_report_parts p where p.report_id = r.id
                                       and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1)))));
end $function$;

-- 2) Người đang gọi có được xem TIỀN của quán này ngày này không. Gốc cho mọi hàm trả tiền của ca (hàm mới sau này dùng lại).
create or replace function public.app__xem_tien_quan(p_branch bigint, p_date text)
 returns boolean
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare a public.accounts := public.app_account();
begin
  if a.id is null then return false; end if;
  if coalesce(a.system_role, '') in ('chu', 'ql_tong') then return true; end if;
  if coalesce(public.app__stc_can(p_branch), false) then return true; end if;   -- quản lý được giao quán (Bảng phân công), quản lý tài chính của quán
  if coalesce(a.system_role, '') = 'ke_toan' then return true; end if;
  -- vai khác quản lý cơ sở mà có quyền kế toán / đối soát / xem tất cả / báo cáo: giữ như trước (cần số để đối soát)
  if coalesce(a.system_role, '') <> 'ql' and (coalesce(public.app_can('ke_toan'), false) or coalesce(public.app_can('doi_soat'), false)
       or coalesce(public.app_can('xem_tat_ca'), false) or coalesce(public.app_can('bao_cao'), false)) then return true; end if;
  return coalesce(public.app__nv_ca_ngay(a, p_branch, p_date), false);   -- nhân viên thường, quản lý cơ sở chưa được giao quán này
end $function$;

revoke all on function public.app__nv_ca_ngay(public.accounts, bigint, text) from public, anon, authenticated;
revoke all on function public.app__xem_tien_quan(bigint, text) from public, anon, authenticated;

-- 3) Danh sách ca theo ngày: doanh thu, số cốc, tiền thiếu / thừa chỉ trả cho quán người gọi được xem tiền; thêm ô xem_tien để web biết là "bị ẩn".
--    Trạng thái ca, ai chốt, giờ ca vẫn trả cho mọi người (nhân viên cần để chọn ca mở phiếu). Thân hàm lấy từ bản đang chạy (23/12), chỉ thêm phần xt.
create or replace function public.app_ca_overview(p_date text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare out jsonb; ds boolean := public.app_can('doi_soat'); xt bigint[];
begin
  perform public.app__need('chot_ca');
  -- tệp 345: quán nào người gọi được xem tiền ngày này (hỏi một lần cho mỗi quán)
  select coalesce(array_agg(b.id), '{}') into xt from public.branches b where b.status = 'Đang hoạt động' and public.app__xem_tien_quan(b.id, p_date);
  select coalesce(jsonb_agg(x.j order by x.ord, x.sord), '[]'::jsonb) into out from (
    select b.sort_order as ord, sh.sort_order as sord,
           jsonb_build_object('branch_id', b.id, 'branch_code', coalesce(b.display_code, b.code), 'branch_name', b.name,
             'shift', sh.name, 'start_time', bs.start_time, 'end_time', bs.end_time,
             'report_id', r.id, 'status', r.status, 'recon_status', r.recon_status,
             'created_by', public.app__acc_name(r.created_by), 'completed_by', public.app__acc_name(r.completed_by),
             'completed_at', r.completed_at,
             'cash_left', (m.j ->> 'tm_left')::bigint, 'transfer_left', (m.j ->> 'ck_left')::bigint, 'ck_basis', m.j ->> 'ck_basis',
             'handover_gap', (m.j ->> 'handover_gap')::bigint,
             'hand_state', case when ds then hd.h ->> 'state' end, 'hand_gap', case when ds then (hd.h ->> 'gap')::bigint end,
             'revenue', (e.d ->> 'total_revenue')::bigint, 'cups', (e.d ->> 'cups')::int,
             'checks', (select count(*) from public.shift_report_checks c where c.report_id = r.id),
             'short_total', (select sum(x.amount) from public.shift_report_results x where x.report_id = r.id and x.result = 'thieu' and public.app__cs_ok(b.id) and b.id = any(xt)),
             'over_total', (select sum(x.amount) from public.shift_report_results x where x.report_id = r.id and x.result = 'thua' and public.app__cs_ok(b.id) and b.id = any(xt)),
             'has_debt', exists (select 1 from public.shift_debts d where d.report_id = r.id),
             'xem_tien', b.id = any(xt)) as j
      from public.branches b
      join public.branch_shifts bs on bs.branch_id = b.id and bs.enabled = 1
      join public.shifts sh on sh.id = bs.shift_id and sh.status = 'Đang sử dụng'
      left join public.shift_reports r on r.branch_id = b.id and r.work_date = p_date and r.shift = sh.name
      left join lateral (select case when r.status = 'hoan_thanh' and b.id = any(xt) then public.app__ca_eff(r.id) end as d) e on true   -- tệp 345: không được xem tiền → không tính doanh thu, số cốc
      left join lateral (select case when r.status = 'hoan_thanh' and ds and public.app__cs_ok(b.id) then public.app__ca_money(r.id) end as j) m on true
      left join lateral (select case when r.id is not null and ds and public.app__cs_ok(b.id) then public.app__ca_hand(r.id) end as h) hd on true
     where b.status = 'Đang hoạt động' and public.app__ca_chain(sh.name)
  ) x;
  return out;
end $function$;

-- 4) Lọc phiếu ca (app_ca_get gọi ở dòng cuối).
--    a) "Người của phiếu": bỏ vế "thuộc quán theo hồ sơ" (employee_branches), thay bằng "có ca ở quán đó ngày đó" (app__nv_ca_ngay). Các vế khác giữ nguyên.
--    b) Kế toán (vai ke_toan, hoặc vai khác quản lý cơ sở có quyền ke_toan / doi_soat / xem_tat_ca / bao_cao): giữ ĐÚNG như trước tệp này —
--       quán mình thuộc theo hồ sơ thì thấy đủ, quán khác ẩn bớt kiểu cũ (đoạn "luật cũ" bên dưới chép nguyên từ bản đang chạy 23/12).
--    c) Người ngoài (nhân viên không có ca ở quán này ngày này, quản lý cơ sở chưa được giao quán này): ẩn TOÀN BỘ phần tiền, cả khi phiếu ĐANG CHỐT;
--       thêm an_tien = true. Giữ: tên + vai người làm, trạng thái, bàn giao, phần việc.
create or replace function public.app__ca_get_loc(o jsonb, a public.accounts, r public.shift_reports)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  if coalesce(a.system_role, '') in ('chu', 'ql_tong') or coalesce(public.app__stc_can(r.branch_id), false) then return o; end if;
  if a.id in (coalesce(r.created_by, -1), coalesce(r.completed_by, -1))
     or exists (select 1 from public.shift_report_parts p where p.report_id = r.id and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1)))
     or exists (select 1 from jsonb_array_elements(coalesce(o -> 'staff', '[]')) s where (s ->> 'employee_id')::bigint = a.employee_id)
     or coalesce(public.app__nv_ca_ngay(a, r.branch_id, r.work_date), false) then return o; end if;   -- tệp 345: có ca ở quán này ngày này
  -- ===== kế toán: luật cũ, không đổi =====
  if coalesce(a.system_role, '') <> 'ql' and (coalesce(public.app_can('ke_toan'), false) or coalesce(public.app_can('doi_soat'), false)
       or coalesce(public.app_can('xem_tat_ca'), false) or coalesce(public.app_can('bao_cao'), false)) then
    if exists (select 1 from public.employee_branches b where b.employee_id = a.employee_id and b.branch_id = r.branch_id) then return o; end if;
    o := o || jsonb_build_object('an_bot', true,
      'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),
      'open_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'open_debts') d), '[]'),
      'recon_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'recon_debts') d), '[]'));
    if r.status = 'hoan_thanh' then
      o := o || jsonb_build_object(
        'debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'debts') d), '[]'),
        'staff', coalesce((select jsonb_agg(s || '{"pay_cash":0,"cash_paid":0}') from jsonb_array_elements(o -> 'staff') s), '[]'),
        'moves', coalesce((select jsonb_agg(m) from jsonb_array_elements(o -> 'moves') m where coalesce(m ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
        'move_notes', coalesce((select jsonb_agg(m) from jsonb_array_elements(case when jsonb_typeof(o -> 'move_notes') = 'array' then o -> 'move_notes' else '[]' end) m where coalesce(m ->> 'note', '') || coalesce(m -> 'before' ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
        'results', coalesce((select jsonb_object_agg(k, v || '{"reason":null}') from jsonb_each(o -> 'results') e(k, v)), '{}'));
      o := o || jsonb_build_object('rev_start', null, 'rev_end', null, 'total_revenue', null, 'pos_cash', null, 'pos_transfer', null, 'reported_transfer', null,   -- tệp 266 (a7.19): doanh thu cơ sở khác
                 'pos_debt', null, 'pos_diff', null, 'ipos_opening', null, 'an_doanh_thu', true)
           || case when jsonb_typeof(o -> 'prev') = 'object' then jsonb_build_object('prev', (o -> 'prev') || '{"rev_end":null}') else '{}'::jsonb end;
    end if;
    return o;
  end if;
  -- ===== người ngoài: ẩn toàn bộ phần tiền (cả phiếu đang chốt) =====
  return o
    || jsonb_build_object('an_bot', true, 'an_doanh_thu', true, 'an_tien', true,
         'moves', '[]'::jsonb, 'debts', '[]'::jsonb, 'open_debts', '[]'::jsonb, 'recon_debts', '[]'::jsonb, 'results', '{}'::jsonb,
         'move_notes', case when r.status = 'hoan_thanh' then '[]'::jsonb end,   -- phiếu đang chốt vốn không có ô này (null)
         'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),   -- chỉ khoản trừ của chính mình
         'staff', coalesce((select jsonb_agg(s || '{"pay_cash":0,"cash_paid":null,"time_in":null,"time_out":null}') from jsonb_array_elements(o -> 'staff') s), '[]'),   -- giữ tên + vai, bỏ lương tiền mặt và giờ
         'photos', coalesce((select jsonb_agg(p) from jsonb_array_elements(o -> 'photos') p where p ->> 'kind' is distinct from 'ipos'), '[]'),   -- ảnh phiếu Fabi có số doanh thu
         'cash_hand', null, 'money', null)   -- nhận két đầu ca (số két ca trước, số đếm, lệch)
    || jsonb_build_object('rev_start', null, 'rev_end', null, 'total_revenue', null, 'pos_cash', null, 'pos_transfer', null, 'reported_transfer', null,
         'pos_debt', null, 'pos_diff', null, 'ipos_opening', null, 'cash_counted', null, 'opening_cash', null, 'cups', null,
         'open_first_count', null, 'ql_counted', null, 'opening_note', null, 'diff_note', null, 'transfer_note', null)
    || case when jsonb_typeof(o -> 'prev') = 'object' then jsonb_build_object('prev', (o -> 'prev') || '{"rev_end":null,"cash_counted":null}') else '{}'::jsonb end;
end $function$;

-- 5) Khách nợ theo ngày / tuần của một quán: chỉ trả các phiếu của ngày mà người gọi được xem tiền quán đó.
--    Thân hàm lấy từ bản đang chạy (23/12), chỉ thêm một điều kiện.
create or replace function public.app_ca_debt_week(p_branch bigint, p_from text, p_to text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  perform public.app__need('chot_ca');
  if p_from !~ '^\d{4}-\d{2}-\d{2}$' or p_to !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Khoảng ngày không hợp lệ.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('report_id', r.id,
      'tao', coalesce((select jsonb_agg(jsonb_build_object('name', d.table_name, 'amount', d.amount, 'kind', d.kind, 'paid', d.closed_at is not null,
                  'collect_kind', d.collect_kind, 'paid_date', c.work_date, 'paid_shift', c.shift) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                from public.shift_debts d left join public.shift_reports c on c.id = d.closed_report_id
               where d.report_id = r.id or d.gap_report = r.id), '[]'),
      'thu', coalesce((select jsonb_agg(jsonb_build_object('name', d.table_name, 'amount', d.amount, 'kind', d.kind, 'collect_kind', d.collect_kind,
                  'from_date', coalesce(o.work_date, left(d.created_at, 10)), 'from_shift', o.shift) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
               where d.closed_report_id = r.id), '[]')))
    from public.shift_reports r
   where r.branch_id = p_branch and r.work_date between p_from and p_to
     and (exists (select 1 from public.shift_debts d where d.report_id = r.id or d.gap_report = r.id or d.closed_report_id = r.id))
     and public.app__xem_tien_quan(p_branch, r.work_date)), '[]');   -- tệp 345
end $function$;

insert into public.app_migrations(file) values ('345_tien_quan_co_ca.sql') on conflict (file) do nothing;
