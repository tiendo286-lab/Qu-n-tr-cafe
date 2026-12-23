-- 353 — KHOÁ BẢNG CÒN SÓT (đợt kiểm tra toàn bộ 23/12/2026: lỗi 33 "web ghi thẳng 7 bảng ở 12 chỗ", mục 2i "3 bảng chưa bật RLS").
-- Luật dự án: web CHỈ gọi hàm app_* (SECURITY DEFINER), quyền kiểm bằng app_can. Trước tệp này 4 trang cài đặt
-- (Chi nhánh, ca & vai trò · Định biên · Lịch cố định · Cài đặt Order ca) còn ghi thẳng 7 bảng qua RLS.
--
-- PHẦN A — 8 hàm app_* thay cho 11 lệnh ghi thẳng. Quyền GIỮ NGUYÊN như luật RLS cũ:
--            branches, branch_shifts, staffing_requirements, fixed_schedule_* → 'sua_danh_muc'
--            settings (4 khoá giờ order), week_order_windows                 → 'cai_gio_order'
--          Hàm tự ghi LOG ở máy chủ (trước đây trình duyệt tự gọi app_log sau khi lưu); giờ ghi lấy theo máy chủ.
-- PHẦN B — LOG: trigger app__cfg_log_trg ghi LOG cả khi lệnh đi qua hàm mới (cờ app.cfg_log);
--          app_log không còn cho trình duyệt tự ghi 5 loại dòng nhật ký (nay máy chủ tự ghi).
-- PHẦN C — KHOÁ (chỉ đúng khi web mới đã gọi hàm ở PHẦN A): thu hồi quyền GHI của web trên 7 bảng + gỡ luật RLS ghi;
--          thu hồi quyền ĐỌC của web trên 14 bảng web không đọc; bật RLS 3 bảng; thu hồi quyền trên sequence.
--          Web bản cũ (chưa tải lại) lưu ở 4 trang trên sẽ báo "…không có quyền. Hãy tải lại trang." — không mất dữ liệu.
-- Chạy lại nhiều lần không sao. KHÔNG đụng dữ liệu.

-- ============================================================ PHẦN A — hàm thay cho lệnh ghi thẳng

-- A1. Chi nhánh: sửa (p_id có) / thêm (p_id null — tự tạo giờ ca chép từ chi nhánh đầu tiên, làm trọn trong một lệnh)
create or replace function public.app_save_branch(p_id bigint, p_code text, p_name text, p_status text)
returns bigint language plpgsql security definer set search_path = public as $$
declare cd text := btrim(coalesce(p_code, '')); nm text := btrim(coalesce(p_name, '')); nid bigint; dau bigint;
begin
  perform public.app__need('sua_danh_muc');
  if cd = '' or nm = '' then raise exception 'Mã và tên chi nhánh không được để trống.'; end if;
  if length(cd) > 10 or length(nm) > 80 then raise exception 'Mã chi nhánh tối đa 10 ký tự, tên tối đa 80 ký tự.'; end if;
  if exists (select 1 from public.branches b where lower(b.code) = lower(cd) and b.id is distinct from p_id) then
    raise exception 'Mã chi nhánh % đã có.', cd; end if;
  if p_id is not null then
    if coalesce(p_status, '') not in ('Đang hoạt động', 'Ngừng hoạt động') then raise exception 'Trạng thái không hợp lệ.'; end if;
    update public.branches set code = cd, name = nm, status = p_status, display_code = cd where id = p_id;
    if not found then raise exception 'Không tìm thấy chi nhánh.'; end if;
    perform public.app_log('sua_chi_nhanh', p_id || ':' || cd || '|' || nm || '|' || p_status);
    return p_id;
  end if;
  select b.id into dau from public.branches b order by b.sort_order, b.id limit 1;
  insert into public.branches(code, name, sort_order, system_code, display_code, status)
  values (cd, nm, (select greatest(coalesce(max(sort_order), 0), 0) + 1 from public.branches), cd, cd, 'Đang hoạt động')
  returning id into nid;
  perform set_config('app.cfg_log', '1', true);
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
  select nid, s.id, coalesce(x.enabled, 0), x.start_time, x.end_time, s.sort_order
    from public.shifts s left join public.branch_shifts x on x.branch_id = dau and x.shift_id = s.id
  on conflict (branch_id, shift_id) do nothing;
  perform set_config('app.cfg_log', '', true);
  perform public.app_log('them_chi_nhanh', cd);
  return nid;
end $$;

-- A2. Bật / tắt ca và giờ ca của một chi nhánh
create or replace function public.app_save_branch_shift(p_branch bigint, p_shift bigint, p_enabled boolean, p_start text, p_end text)
returns void language plpgsql security definer set search_path = public as $$
declare st text := nullif(btrim(coalesce(p_start, '')), ''); en text := nullif(btrim(coalesce(p_end, '')), ''); bat boolean := coalesce(p_enabled, false); so int;
begin
  perform public.app__need('sua_danh_muc');
  if not exists (select 1 from public.branches where id = p_branch) then raise exception 'Không tìm thấy chi nhánh.'; end if;
  select s.sort_order into so from public.shifts s where s.id = p_shift;
  if not found then raise exception 'Không tìm thấy ca.'; end if;
  if (bat or st is not null) and coalesce(st, '') !~ '^([01]\d|2[0-3]):[0-5]\d$' then raise exception 'Giờ bắt đầu phải có dạng giờ:phút, ví dụ 06:30.'; end if;
  if (bat or en is not null) and coalesce(en, '') !~ '^([01]\d|2[0-3]):[0-5]\d$' then raise exception 'Giờ kết thúc phải có dạng giờ:phút, ví dụ 12:00.'; end if;
  perform set_config('app.cfg_log', '1', true);
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
  values (p_branch, p_shift, case when bat then 1 else 0 end, st, en, coalesce(so, 0))
  on conflict (branch_id, shift_id) do update set enabled = excluded.enabled, start_time = excluded.start_time, end_time = excluded.end_time,
    sort_order = excluded.sort_order, updated_at = public.vn_now_text();
  perform set_config('app.cfg_log', '', true);
end $$;

-- A3. Định biên: số người cần của một ô (chi nhánh · thứ · ca · vai trò)
create or replace function public.app_staffing_save(p_branch bigint, p_weekday int, p_shift text, p_role text, p_count int)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.app__need('sua_danh_muc');
  if p_count is null or p_count < 0 or p_count > 50 then raise exception 'Số người phải từ 0 đến 50.'; end if;
  if p_weekday is null or p_weekday < 0 or p_weekday > 6 then raise exception 'Thứ trong tuần không hợp lệ.'; end if;
  if not exists (select 1 from public.branches where id = p_branch) then raise exception 'Không tìm thấy chi nhánh.'; end if;
  if not exists (select 1 from public.shifts where name = p_shift) then raise exception 'Không tìm thấy ca.'; end if;
  if not exists (select 1 from public.work_roles where name = p_role) then raise exception 'Không tìm thấy vai trò.'; end if;
  perform set_config('app.cfg_log', '1', true);
  insert into public.staffing_requirements(branch_id, weekday, shift, role, required_count, updated_at)
  values (p_branch, p_weekday, p_shift, p_role, p_count, public.vn_now_text())
  on conflict (branch_id, weekday, shift, role) do update set required_count = excluded.required_count, updated_at = excluded.updated_at;
  perform set_config('app.cfg_log', '', true);
end $$;

-- A4. Giờ mở / hết hạn order lặp lại hằng tuần (4 khoá order_* của bảng settings)
create or replace function public.app_order_rule_save(p_open_dow int, p_open_time text, p_close_dow int, p_close_time text)
returns void language plpgsql security definer set search_path = public as $$
declare ot text := btrim(coalesce(p_open_time, '')); ct text := btrim(coalesce(p_close_time, ''));
begin
  perform public.app__need('cai_gio_order');
  if p_open_dow is null or p_close_dow is null or p_open_dow not between 0 and 6 or p_close_dow not between 0 and 6
     or ot !~ '^([01]\d|2[0-3]):[0-5]\d$' or ct !~ '^([01]\d|2[0-3]):[0-5]\d$' then
    raise exception 'Giờ không hợp lệ. Nhập dạng giờ:phút, ví dụ 08:00.'; end if;
  if p_close_dow < p_open_dow or (p_close_dow = p_open_dow and ct <= ot) then raise exception 'Giờ hết hạn phải sau giờ mở.'; end if;
  insert into public.settings(key, value) values
    ('order_open_dow', p_open_dow::text), ('order_open_time', ot), ('order_close_dow', p_close_dow::text), ('order_close_time', ct)
  on conflict (key) do update set value = excluded.value;
  perform public.app_log('sua_gio_order', p_open_dow || ' ' || ot || ' -> ' || p_close_dow || ' ' || ct);
end $$;

-- A5. Giờ order riêng của một tuần: lưu / về giờ mặc định
create or replace function public.app_order_week_window_save(p_week bigint, p_open text, p_close text)
returns void language plpgsql security definer set search_path = public as $$
declare o text := left(btrim(coalesce(p_open, '')), 16); c text := left(btrim(coalesce(p_close, '')), 16);
begin
  perform public.app__need('cai_gio_order');
  if not exists (select 1 from public.weeks where id = p_week) then raise exception 'Không tìm thấy tuần.'; end if;
  if o !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' or c !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' then raise exception 'Giờ không hợp lệ.'; end if;
  begin perform o::timestamp, c::timestamp; exception when others then raise exception 'Giờ không hợp lệ.'; end;
  if c <= o then raise exception 'Giờ hết hạn phải sau giờ mở.'; end if;
  insert into public.week_order_windows(week_id, open_at, close_at, updated_at) values (p_week, o, c, public.vn_now_text())
  on conflict (week_id) do update set open_at = excluded.open_at, close_at = excluded.close_at, updated_at = excluded.updated_at;
  perform public.app_log('sua_gio_order_tuan', p_week || ': ' || o || ' -> ' || c);
end $$;

create or replace function public.app_order_week_window_del(p_week bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.app__need('cai_gio_order');
  delete from public.week_order_windows where week_id = p_week;
  if found then perform public.app_log('sua_gio_order_tuan', p_week || ': về giờ mặc định'); end if;   -- trước tệp 353 thao tác này không có dòng LOG nào
end $$;

-- A6. Lịch cố định: lưu một ô (p_branch null = để trống ô) / thêm người vào danh sách
create or replace function public.app_fixed_cell_save(p_emp bigint, p_weekday int, p_shift text, p_branch bigint, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.app__need('sua_danh_muc');
  if p_weekday is null or p_weekday < 0 or p_weekday > 6 or coalesce(p_shift, '') = '' then raise exception 'Ô lịch không hợp lệ.'; end if;
  perform set_config('app.cfg_log', '1', true);
  if p_branch is null then
    delete from public.fixed_schedule_entries where employee_id = p_emp and weekday = p_weekday and shift = p_shift;
  else
    if not exists (select 1 from public.employees where id = p_emp) then raise exception 'Không tìm thấy nhân viên.'; end if;
    if not exists (select 1 from public.branches where id = p_branch) then raise exception 'Không tìm thấy chi nhánh.'; end if;
    if coalesce(btrim(p_role), '') = '' then raise exception 'Chưa chọn vị trí.'; end if;
    insert into public.fixed_schedule_entries(employee_id, weekday, shift, branch_id, role, updated_at)
    values (p_emp, p_weekday, p_shift, p_branch, p_role, public.vn_now_text())
    on conflict (employee_id, weekday, shift) do update set branch_id = excluded.branch_id, role = excluded.role, updated_at = excluded.updated_at;
  end if;
  perform set_config('app.cfg_log', '', true);
end $$;

create or replace function public.app_fixed_add(p_emp bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.app__need('sua_danh_muc');
  if not exists (select 1 from public.employees where id = p_emp) then raise exception 'Không tìm thấy nhân viên.'; end if;
  insert into public.fixed_schedule_members(employee_id, added_at) values (p_emp, public.vn_now_text())
  on conflict (employee_id) do update set added_at = excluded.added_at;
  perform public.app_log('them_lich_co_dinh', p_emp::text);
end $$;

-- A7. SOẠN SẴN, CHƯA AI GỌI (chờ ghép với phiên Thông báo): số tin chưa đọc của chính người đang đăng nhập —
--     thay cho lệnh đọc thẳng bảng notifications ở docs/js/data.js (unreadCount). Web và quyền bảng notifications CHƯA đổi.
create or replace function public.app_notifications_unread_count()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.notifications n where n.account_id = (public.app_account()).id and n.read_at is null
$$;

revoke all on function public.app_save_branch(bigint, text, text, text) from public, anon;
grant execute on function public.app_save_branch(bigint, text, text, text) to authenticated;
revoke all on function public.app_save_branch_shift(bigint, bigint, boolean, text, text) from public, anon;
grant execute on function public.app_save_branch_shift(bigint, bigint, boolean, text, text) to authenticated;
revoke all on function public.app_staffing_save(bigint, int, text, text, int) from public, anon;
grant execute on function public.app_staffing_save(bigint, int, text, text, int) to authenticated;
revoke all on function public.app_order_rule_save(int, text, int, text) from public, anon;
grant execute on function public.app_order_rule_save(int, text, int, text) to authenticated;
revoke all on function public.app_order_week_window_save(bigint, text, text) from public, anon;
grant execute on function public.app_order_week_window_save(bigint, text, text) to authenticated;
revoke all on function public.app_order_week_window_del(bigint) from public, anon;
grant execute on function public.app_order_week_window_del(bigint) to authenticated;
revoke all on function public.app_fixed_cell_save(bigint, int, text, bigint, text) from public, anon;
grant execute on function public.app_fixed_cell_save(bigint, int, text, bigint, text) to authenticated;
revoke all on function public.app_fixed_add(bigint) from public, anon;
grant execute on function public.app_fixed_add(bigint) to authenticated;
revoke all on function public.app_notifications_unread_count() from public, anon;
grant execute on function public.app_notifications_unread_count() to authenticated;

-- ============================================================ PHẦN B — LOG

-- B1. Trigger ghi LOG của branch_shifts / staffing_requirements / fixed_schedule_entries: trước chỉ ghi khi web ghi thẳng
--     (current_user = authenticated). Nay ghi cả khi hàm ở PHẦN A bật cờ app.cfg_log. Thân hàm còn lại giữ nguyên.
CREATE OR REPLACE FUNCTION public.app__cfg_log_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $cfg353$
declare d text; act text;
begin
  -- tệp 353: web không còn ghi thẳng bảng; hàm app_* bật cờ app.cfg_log = '1' quanh lệnh ghi thì mới ghi LOG (hàm khác tự ghi LOG riêng như cũ)
  if current_user <> 'authenticated' and coalesce(current_setting('app.cfg_log', true), '') <> '1' then return null; end if;
  if TG_TABLE_NAME = 'staffing_requirements' then
    act := 'sua_dinh_bien';
    if TG_OP = 'INSERT' then
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[n.weekday + 1] || ' ' || n.shift || ' ' || n.role || ': — → ' || n.required_count, '; ') into d
        from nw n left join public.branches b on b.id = n.branch_id;
    elsif TG_OP = 'UPDATE' then
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[n.weekday + 1] || ' ' || n.shift || ' ' || n.role || ': ' || coalesce(o.required_count::text, '—') || ' → ' || n.required_count, '; ') into d
        from nw n left join od o on o.branch_id = n.branch_id and o.weekday = n.weekday and o.shift = n.shift and o.role = n.role left join public.branches b on b.id = n.branch_id
       where o.required_count is distinct from n.required_count;
    else
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[o.weekday + 1] || ' ' || o.shift || ' ' || o.role || ': ' || o.required_count || ' → xoá', '; ') into d
        from od o left join public.branches b on b.id = o.branch_id;
    end if;
  elsif TG_TABLE_NAME = 'branch_shifts' then
    act := 'sua_gio_ca';
    if TG_OP = 'INSERT' then
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ca ' || coalesce(s.name, '?') || ': ' || case when n.enabled = 1 then 'bật ' else 'tắt ' end || coalesce(n.start_time, '') || '–' || coalesce(n.end_time, ''), '; ') into d
        from nw n left join public.branches b on b.id = n.branch_id left join public.shifts s on s.id = n.shift_id;
    elsif TG_OP = 'UPDATE' then
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ca ' || coalesce(s.name, '?') || ': '
               || case when o.enabled = 1 then 'bật ' else 'tắt ' end || coalesce(o.start_time, '') || '–' || coalesce(o.end_time, '') || ' → '
               || case when n.enabled = 1 then 'bật ' else 'tắt ' end || coalesce(n.start_time, '') || '–' || coalesce(n.end_time, ''), '; ') into d
        from nw n left join od o on o.branch_id = n.branch_id and o.shift_id = n.shift_id left join public.branches b on b.id = n.branch_id left join public.shifts s on s.id = n.shift_id
       where (o.enabled, o.start_time, o.end_time) is distinct from (n.enabled, n.start_time, n.end_time);
    else
      select string_agg(coalesce(b.display_code, b.code, '?') || ' ca ' || coalesce(s.name, '?') || ': xoá', '; ') into d
        from od o left join public.branches b on b.id = o.branch_id left join public.shifts s on s.id = o.shift_id;
    end if;
  elsif TG_TABLE_NAME = 'fixed_schedule_entries' then
    act := 'sua_lich_co_dinh';
    if TG_OP = 'INSERT' then
      select string_agg(coalesce(e.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[n.weekday + 1] || ' ' || n.shift || ': trống → ' || coalesce(b.display_code, b.code, '?') || ' ' || coalesce(n.role, ''), '; ') into d
        from nw n left join public.employees e on e.id = n.employee_id left join public.branches b on b.id = n.branch_id;
    elsif TG_OP = 'UPDATE' then
      select string_agg(coalesce(e.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[n.weekday + 1] || ' ' || n.shift || ': ' || coalesce(bo.display_code, bo.code, '?') || ' ' || coalesce(o.role, '') || ' → ' || coalesce(b.display_code, b.code, '?') || ' ' || coalesce(n.role, ''), '; ') into d
        from nw n left join od o on o.employee_id = n.employee_id and o.weekday = n.weekday and o.shift = n.shift left join public.employees e on e.id = n.employee_id
        left join public.branches b on b.id = n.branch_id left join public.branches bo on bo.id = o.branch_id
       where (o.branch_id, o.role) is distinct from (n.branch_id, n.role);
    else
      select string_agg(coalesce(e.code, '?') || ' ' || (array['T2','T3','T4','T5','T6','T7','CN'])[o.weekday + 1] || ' ' || o.shift || ': ' || coalesce(b.display_code, b.code, '?') || ' ' || coalesce(o.role, '') || ' → trống', '; ') into d
        from od o left join public.employees e on e.id = o.employee_id left join public.branches b on b.id = o.branch_id;
    end if;
  end if;
  if d is not null then perform public.app_log(act, left(d, 2000)); end if;
  return null;
end $cfg353$;

-- B2. app_log: trình duyệt chỉ còn được tự ghi 'xuat_du_lieu_zip' (trang Dữ liệu & sao lưu). 5 loại cũ (sua_chi_nhanh, them_chi_nhanh,
--     sua_gio_order, sua_gio_order_tuan, them_lich_co_dinh) nay do hàm PHẦN A ghi — hết đường để ai đã đăng nhập tự viết dòng nhật ký giả.
create or replace function public.app_log(p_action text, p_detail text default ''::text)
returns void language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.app_staff() then return; end if;
  get diagnostics c = pg_context;
  if array_length(string_to_array(c, 'function '), 1) <= 2 and coalesce(p_action, '') not in ('xuat_du_lieu_zip') then
    raise exception 'Thao tác này không được tự ghi nhật ký.'; end if;
  insert into public.audit_log(account_id, action, detail) values ((public.app_account()).id, p_action, p_detail);
end $$;
revoke all on function public.app_log(text, text) from public, anon;
grant execute on function public.app_log(text, text) to authenticated;

-- ============================================================ PHẦN C — KHOÁ

-- C1. 7 bảng web từng ghi thẳng: thu hồi quyền GHI (giữ quyền ĐỌC — web còn đọc thẳng qua luật 'doc'), gỡ luật RLS ghi.
revoke insert, update, delete, truncate, references, trigger on table
  public.branches, public.branch_shifts, public.staffing_requirements, public.settings,
  public.week_order_windows, public.fixed_schedule_entries, public.fixed_schedule_members
from anon, authenticated;
do $$
declare t text; p text;
begin
  foreach t in array array['branches', 'branch_shifts', 'staffing_requirements', 'settings', 'week_order_windows', 'fixed_schedule_entries', 'fixed_schedule_members'] loop
    foreach p in array array['them', 'sua', 'xoa'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
  end loop;
end $$;

-- C2. 14 bảng web KHÔNG đọc thẳng ở đâu (đã dò docs/, hàm Edge, 2 tiện ích Chrome): thu hồi nốt quyền ĐỌC của web.
--     Luật RLS 'doc' để nguyên (lớp chặn thứ hai). Hàm app_* (chạy quyền chủ bảng), sao lưu, vai ai_doc không đổi.
revoke all on table
  public.audit_log, public.employee_work_plans, public.order_import_batches, public.order_snapshots, public.schedule_locks, public.staffing_history,
  public.evaluation_criteria, public.evaluation_round_criteria, public.evaluation_round_employees, public.evaluation_round_import_batches,
  public.evaluation_round_raw_submissions, public.evaluation_round_scores, public.evaluation_rounds, public.evaluation_voucher_allocations
from anon, authenticated;

-- C3. 3 bảng chưa bật RLS (quyền web đã thu hồi từ trước; bật thêm lớp chặn thứ hai, không có luật nào = web không đọc / ghi được).
alter table if exists public.cv_kn_giu enable row level security;
alter table if exists public.hrm_ma_ghep enable row level security;
alter table if exists public.schedule_backups enable row level security;

-- C4. Sequence (bộ đếm số thứ tự): web không còn chèn thẳng bảng nào → thu hồi quyền của anon / authenticated,
--     và sequence tạo sau này cũng không tự cấp nữa (bảng mới đã không tự cấp từ bước 59).
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

insert into public.app_migrations(file) values ('353_khoa_bang_con_sot.sql') on conflict (file) do nothing;
