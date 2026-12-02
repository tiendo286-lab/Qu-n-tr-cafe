-- CHẠY THỬ tệp 263 trên máy chủ thật: nạp nguyên tệp, so từng người × tháng trước / sau qua app_bang_cong (giờ công, x2, trừ, phạt, số ca nghỉ)
-- và tiền mặt (tiền đã trả: số web cũ hiện = số lớn hơn của ô cũ / ghép, số mới = cộng lại — luật a6.22; giờ trả tiền mặt — luật a6.24),
-- dấu vân các bảng; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người (chỉ mã số dòng).
-- Sinh từ supabase/263_thap_quyet_luong.sql (hb/sinh263.py): sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '120s';
do $thu263$
declare ds text[] := array['shift_covers', 'shift_cover_reviews', 'shift_reports', 'shift_report_staff', 'cv_tra_tien', 'cv_tra_tien_bo', 'order_entries', 'order_snapshots', 'pc_penalties', 'tasks', 'employee_commitments', 'doc_reads', 'fixed_schedule_entries', 'staffing_requirements', 'branch_shifts', 'notifications', 'employees'];
  t text; n int; kq text; u text; nn int; ng text; n22 int; g22 text; n24 int; g24 text; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; t3 timestamptz; t4 timestamptz;
  todo0 int; todo1 int; ph int; dg int;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so263(lan int, b text, so text) on commit drop;
  create temp table _ng263(lan int, thang text, emp text, gio numeric, x2 numeric, tru numeric, phat numeric, nghi numeric, tm_gio numeric, cash numeric, tm numeric, da_tra numeric) on commit drop;
  create temp table _tm263(lan int, thang text, emp text, gio numeric) on commit drop;
  foreach t in array ds loop execute format($q$insert into _so263 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so263 select 1, 'eval_marks', count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'status_xoa')::text), '' order by md5((to_jsonb(x) - 'status_xoa')::text))), '') from public.eval_marks x;
  for t in select distinct left(work_date, 7) from public.shift_reports loop
    begin insert into _ng263 select 1, t, r ->> 'employee_id', (r ->> 'hours')::numeric, (r ->> 'x2_hours')::numeric, (r ->> 'deduct_hours')::numeric, (r ->> 'fine')::numeric, (r ->> 'absent')::numeric,
        (r ->> 'tm_hours')::numeric, (r ->> 'cash_paid')::numeric, (r ->> 'tm_paid')::numeric, greatest(coalesce((r ->> 'cash_paid')::numeric, 0), coalesce((r ->> 'tm_paid')::numeric, 0))
        from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r;
    exception when others then insert into _so263 values (1, 'bảng công ' || t, 'lỗi ' || sqlerrm); end;
    insert into _tm263 select 1, t, d.employee_id::text, sum(d.gio) from public.app__tm_dien(t || '-01', t || '-31') d group by d.employee_id;
  end loop;
  todo0 := jsonb_array_length(public.app_cv_todo());
  t1 := clock_timestamp();
  execute $m263$
-- Tệp 263 (02/12/2026): lỗi mức Thấp theo quyết định anh Tiến — lịch, lương, việc, đánh giá (phần không đụng tiền đối soát).
-- Chạy lại nhiều lần không lỗi. Vá hàm theo kiểu thay đoạn: không thấy đoạn cần vá thì báo lỗi (hàm đã đổi, phải xem lại).
-- Mục: a5.31 a5b.4 a6.21 a6.22 a6.23 a6.24 a6.26 a6.28 a6b.5 a6b.8 a7.19 a7b.7 a7b.8 a8.20 a8.21 a8.23 a8.24 a8.25

create or replace function pg_temp.va263(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text; n int;
begin
  o := p_fn::regprocedure; d := pg_get_functiondef(o);
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  n := (length(d) - length(replace(d, p_cu, ''))) / greatest(length(p_cu), 1);
  if n <> 1 then raise exception 'Tệp 263: đoạn cần vá trong % xuất hiện % lần (cần đúng 1) — hàm đã đổi, cần xem lại: %', p_fn, n, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a5.31 — Xoá dữ liệu tuần: lưu một bản order trước khi xoá (khôi phục bằng nút Khôi phục ở trang Order = app_order_restore)
select pg_temp.va263('public.app_delete_week_orders(bigint)',
  E'  perform public.app__week(p_week);\n  delete from public.order_entries where week_id = p_week;',
  E'  perform public.app__week(p_week);\n  if exists (select 1 from public.order_entries where week_id = p_week) then perform public.app__order_snapshot(p_week, ''Xóa dữ liệu tuần''); end if;   -- tệp 263 (a5.31): lưu một bản để khôi phục\n  delete from public.order_entries where week_id = p_week;');

-- ===== a5.31 (anh Tiến 02/12) — Xóa lịch tuần (xoá ca đã xếp): lưu một bản trước khi xoá, nút Khôi phục lấy lại
create table if not exists public.schedule_backups(
  id bigserial primary key, week_id bigint not null, entries jsonb not null, extra_rows jsonb not null default '[]', closure jsonb,
  created_by bigint, created_at text default public.vn_now_text(), restored_at text);
revoke all on table public.schedule_backups from public, anon, authenticated;
revoke all on sequence public.schedule_backups_id_seq from public, anon, authenticated;
create index if not exists schedule_backups_week on public.schedule_backups(week_id, id desc);
select pg_temp.va263('public.app_clear_schedule(bigint)', E'  delete from public.weekly_schedule_entries where week_id = p_week;',
  E'  if exists (select 1 from public.weekly_schedule_entries where week_id = p_week) then   -- tệp 263 (a5.31): lưu một bản để khôi phục\n'
  || E'    insert into public.schedule_backups(week_id, entries, extra_rows, closure, created_by)\n'
  || E'    select p_week, (select jsonb_agg(to_jsonb(x)) from public.weekly_schedule_entries x where x.week_id = p_week),\n'
  || E'           coalesce((select jsonb_agg(to_jsonb(x)) from public.schedule_extra_rows x where x.week_id = p_week), ''[]''),\n'
  || E'           (select to_jsonb(x) from public.schedule_closures x where x.week_id = p_week), (public.app_account()).id;\n'
  || E'  end if;\n'
  || E'  delete from public.weekly_schedule_entries where week_id = p_week;');
create or replace function public.app_schedule_restore(p_week bigint) returns jsonb language plpgsql security definer set search_path = public as $$
declare b public.schedule_backups; n int;
begin
  perform public.app__need('xep_lich');
  perform public.app__week(p_week);
  select * into b from public.schedule_backups where week_id = p_week and restored_at is null order by id desc limit 1 for update;
  if b.id is null then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from public.weekly_schedule_entries where week_id = p_week and state = 'ĐÃ XẾP') or exists (select 1 from public.schedule_closures where week_id = p_week) then
    raise exception 'Tuần này đã bắt đầu xếp lại nên không khôi phục đè lên được. Bấm "Xóa lịch tuần" trước (web lưu bản đang có), rồi mới khôi phục bản cũ.'; end if;
  delete from public.weekly_schedule_entries where week_id = p_week;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, slot, source, is_manual, updated_at)
  select p_week, x.employee_id, x.weekday, x.shift, x.base_status, x.state, x.branch_id, x.role, x.slot, x.source, x.is_manual, x.updated_at
    from jsonb_populate_recordset(null::public.weekly_schedule_entries, b.entries) x where exists (select 1 from public.employees e where e.id = x.employee_id);
  get diagnostics n = row_count;
  delete from public.schedule_extra_rows where week_id = p_week;
  insert into public.schedule_extra_rows select * from jsonb_populate_recordset(null::public.schedule_extra_rows, b.extra_rows) where week_id = p_week;
  if b.closure is not null then insert into public.schedule_closures select * from jsonb_populate_record(null::public.schedule_closures, b.closure) on conflict do nothing;
  else insert into public.schedule_closures(week_id, status) values (p_week, 'ĐANG XẾP') on conflict do nothing; end if;
  update public.schedule_backups set restored_at = public.vn_now_text() where id = b.id;
  perform public.app_log('khoi_phuc_lich_tuan', 'week=' || p_week || ' rows=' || n);
  return jsonb_build_object('ok', true, 'rows', n);
end $$;
revoke all on function public.app_schedule_restore(bigint) from public, anon;
grant execute on function public.app_schedule_restore(bigint) to authenticated;

-- ===== a5b.4 — đổi định biên, giờ ca, ô lịch cố định: ghi LOG, mỗi lần lưu một dòng
-- Web ghi thẳng các bảng này (quyền sửa danh mục). Trigger theo câu lệnh: chỉ ghi khi chính web (vai authenticated) ghi;
-- hàm máy chủ (SECURITY DEFINER) tự ghi LOG của nó nên không ghi trùng. Hàm trigger chạy với quyền người gọi (không gọi hàm app__*).
create or replace function public.app__cfg_log_trg() returns trigger language plpgsql set search_path = public as $$
declare d text; act text;
begin
  if current_user <> 'authenticated' then return null; end if;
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
end $$;
revoke all on function public.app__cfg_log_trg() from public, anon;
do $t$
declare tb text; ev text;
begin
  foreach tb in array array['staffing_requirements', 'branch_shifts', 'fixed_schedule_entries'] loop
    foreach ev in array array['insert', 'update', 'delete'] loop
      execute format('drop trigger if exists cfg_log_%s on public.%I', ev, tb);
      execute format('create trigger cfg_log_%s after %s on public.%I referencing %s for each statement execute function public.app__cfg_log_trg()',
        ev, ev, tb, case ev when 'insert' then 'new table as nw' when 'update' then 'old table as od new table as nw' else 'old table as od' end);
    end loop;
  end loop;
end $t$;
-- Xoá một người khỏi lịch cố định: một lệnh, một dòng LOG (trước web xoá hai bảng riêng, không ghi LOG)
create or replace function public.app_fixed_remove(p_emp bigint) returns int language plpgsql security definer set search_path = public as $$
declare n int; e public.employees;
begin
  perform public.app__need('sua_danh_muc');
  select * into e from public.employees where id = p_emp;
  if e.id is null then raise exception 'Không tìm thấy nhân viên.'; end if;
  delete from public.fixed_schedule_entries where employee_id = p_emp;
  get diagnostics n = row_count;
  delete from public.fixed_schedule_members where employee_id = p_emp;
  perform public.app_log('xoa_lich_co_dinh', e.code || ' – ' || e.name || ' · bỏ ' || n || ' ô');
  return n;
end $$;
revoke all on function public.app_fixed_remove(bigint) from public, anon;
grant execute on function public.app_fixed_remove(bigint) to authenticated;

-- ===== a6b.5 — tháng đã CHỐT (Chốt tháng của cơ sở): khoá duyệt / đổi nghỉ, x2, trừ, phạt — Chủ mở lại tháng mới sửa
create or replace function public.app__cv_chot_chan(p_report bigint) returns void language plpgsql stable security definer set search_path = public as $$
declare r public.shift_reports;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is not null and public.app__fin_locked(r.branch_id, r.work_date) then
    raise exception 'Tháng % của % đã CHỐT nên không đổi nghỉ / làm thay / x2 / trừ / phạt được nữa. Chủ mở lại tháng (Chốt tháng › Mở lại, ghi lý do) rồi mới sửa.',
      to_char((left(r.work_date, 7) || '-01')::date, 'MM/YYYY'), coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = r.branch_id), 'cơ sở này');
  end if;
end $$;
revoke all on function public.app__cv_chot_chan(bigint) from public, anon, authenticated;
select pg_temp.va263('public.app_cv_approve(bigint,jsonb,text)', 'perform public.app__luong_chan(r.work_date);', 'perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 263 (a6b.5)');
select pg_temp.va263('public.app_cv_save(bigint,jsonb)', 'perform public.app__luong_chan(r.work_date);', 'perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 263 (a6b.5)');
select pg_temp.va263('public.app_cv_save_one(bigint,jsonb)', 'perform public.app__luong_chan(r.work_date);', 'perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 263 (a6b.5)');
select pg_temp.va263('public.app_cv_bo_dong_chuyen(bigint)', 'perform public.app__luong_chan(r.work_date);', 'perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 263 (a6b.5)');
-- a6b.5 + a6.21: khiếu nại — tháng đã chốt thì khoá; không tự bật x2 cho chính mình
select pg_temp.va263('public.app_cv_resolve(bigint,boolean,numeric,text,bigint)', 'perform public.app__luong_chan(r.work_date); perform public.app__cua_minh_need(c.absent_id);',
  E'perform public.app__luong_chan(r.work_date); perform public.app__cua_minh_need(c.absent_id); perform public.app__cv_chot_chan(r.id);   -- tệp 263 (a6b.5)\n'
  || E'  if coalesce(p_x2, false) and not coalesce(c.x2, false) and coalesce(a.system_role, '''') <> ''chu'' and a.employee_id is not null and c.helper_id = a.employee_id then\n'
  || E'    raise exception ''Không tự bật x2 cho chính mình được — nhờ Chủ.''; end if;   -- tệp 263 (a6.21)');

-- ===== a6.21 — Quản lý tổng không tự duyệt x2 cho chính mình (dòng x2 mới / đổi giờ của chính mình: Chủ duyệt)
select pg_temp.va263('public.app_cv_approve(bigint,jsonb,text)',
  E'  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;\n  st := public.app__cv_state(p_id);',
  E'  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;\n'
  || E'  if coalesce(a.system_role, '''') <> ''chu'' and a.employee_id is not null and exists (select 1 from public.shift_covers sc where sc.report_id = p_id and sc.helper_id = a.employee_id and sc.x2\n'
  || E'       and not exists (select 1 from jsonb_to_recordset(coalesce(cu, ''[]'')) o(helper_id bigint, x2 boolean, hours numeric) where o.helper_id = sc.helper_id and o.x2 and o.hours = sc.hours)) then\n'
  || E'    raise exception ''Ca này có dòng x2 cho chính bạn — không tự duyệt x2 cho mình được. Bấm Lưu (không duyệt) rồi nhờ Chủ duyệt.''; end if;   -- tệp 263 (a6.21)\n'
  || E'  st := public.app__cv_state(p_id);');

-- ===== a6.22 — Bảng công: một buổi vừa trả tiền mặt kiểu cũ vừa ghép phiếu chi → CỘNG LẠI (trường mới da_tra; chỉ Chủ / Quản lý tổng thấy)
select pg_temp.va263('public.app_bang_cong(text)',
  E'coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> ''employee_id'')::bigint), 0) + coalesce(nullif(s ->> ''cash_paid'', '''')::bigint, 0) tm_tien,',
  E'coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> ''employee_id'')::bigint), 0) + coalesce(nullif(s ->> ''cash_paid'', '''')::bigint, 0) tm_tien,\n'
  || E'                       coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> ''employee_id'')::bigint), 0) ghep,   -- tệp 263 (a6.22)');
select pg_temp.va263('public.app_bang_cong(text)',
  E'|| jsonb_build_object(''tm_ca'', count(*) filter (where w.worked and w.tm),',
  E'|| jsonb_build_object(''da_tra'', case when public.app__cv_approve_can() then coalesce(sum(w.cash) filter (where w.worked), 0) + coalesce(sum(w.ghep) filter (where w.worked), 0)   -- tệp 263 (a6.22): ô cũ + phiếu ghép + khoản gán kiểu cũ (không tính trùng phiếu đã ghép)\n'
  || E'             + coalesce((select sum(abs(m.amount)) from public.app__tc_moves_x(null, f, t) m join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey\n'
  || E'                          where fc.employee_id = e.id and m.pay = ''tien_mat'' and m.amount < 0 and not exists (select 1 from public.cv_tra_tien q where q.pay_report_id = m.report_id and q.mkey = m.mkey)), 0) end)\n'
  || E'          || jsonb_build_object(''tm_ca'', count(*) filter (where w.worked and w.tm),');

-- ===== a6.28 — tháng sai định dạng (vd 2026-13): báo tiếng Việt
select pg_temp.va263('public.app_bang_cong(text)', $c$if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;$c$,
  $c$if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;   -- tệp 263 (a6.28)$c$);
select pg_temp.va263('public.app_cong_mine(text)', E'  a := public.app__need(null);\n  if a.employee_id is null then',
  E'  a := public.app__need(null);\n  if m !~ ''^\\d{4}-(0[1-9]|1[0-2])$'' then raise exception ''Tháng không hợp lệ (dạng 2026-11).''; end if;   -- tệp 263 (a6.28)\n  if a.employee_id is null then');

-- ===== a6.23 — ghép trả tiền mặt nhận theo MÃ phiếu chi: xoá một phiếu chi ở ca thì dòng ghép của phiếu đó thôi hiệu lực,
-- phiếu giống hệt nằm sau không bị nhận nhầm (mã phiếu dạng <nội dung>#<thứ tự> — dồn thứ tự theo đúng phiếu bị xoá).
create or replace function public.app__tm_rekey_trg() returns trigger language plpgsql security definer set search_path = public as $$
declare rid bigint; mk text; h text; k int; j int; mx int;
begin
  if NEW.kind is distinct from 'move' or NEW.action is distinct from 'xoa' or coalesce(NEW.ref, '') !~ '^m:\d+:[0-9a-f]{32}#\d+$' then return null; end if;
  rid := split_part(NEW.ref, ':', 2)::bigint; mk := split_part(NEW.ref, ':', 3); h := split_part(mk, '#', 1); k := split_part(mk, '#', 2)::int;
  update public.cv_tra_tien set mkey = mk || '~xoa' || NEW.id where pay_report_id = rid and mkey = mk;
  update public.cv_tra_tien_bo set mkey = mk || '~xoa' || NEW.id where pay_report_id = rid and mkey = mk;
  select max(split_part(x.mkey, '#', 2)::int) into mx from (select mkey from public.cv_tra_tien where pay_report_id = rid and mkey ~ ('^' || h || '#\d+$')
                                                             union all select mkey from public.cv_tra_tien_bo where pay_report_id = rid and mkey ~ ('^' || h || '#\d+$')) x;
  if mx is not null then
    for j in k + 1 .. mx loop   -- dồn từng bậc từ nhỏ tới lớn (không đụng khoá trùng)
      update public.cv_tra_tien set mkey = h || '#' || (j - 1) where pay_report_id = rid and mkey = h || '#' || j;
      update public.cv_tra_tien_bo set mkey = h || '#' || (j - 1) where pay_report_id = rid and mkey = h || '#' || j;
    end loop;
  end if;
  return null;
end $$;
revoke all on function public.app__tm_rekey_trg() from public, anon, authenticated;
drop trigger if exists tm_rekey on public.stc_edits;
create trigger tm_rekey after insert on public.stc_edits for each row execute function public.app__tm_rekey_trg();

-- ===== a6.24 — người FULL TIME trả tiền mặt: giờ gợi ý dùng giờ tính thật như Bảng công (FULL TIME hai phiếu đã chia)
select pg_temp.va263('public.app__tm_dien(text,text)', $c$select r.id, r.branch_id, r.work_date, r.shift, e.id, public.app__hours(s ->> 'time_in', s ->> 'time_out'), $c$,
  $c$select r.id, r.branch_id, r.work_date, r.shift, e.id, coalesce((select g.gio_tinh from public.app__gio_ngay(r.work_date, r.work_date, e.id) g where g.report_id = r.id limit 1), public.app__hours(s ->> 'time_in', s ->> 'time_out')) /* tệp 263 (a6.24) */, $c$);

-- ===== a6.26 — Cần duyệt nghỉ / làm thay: bỏ giới hạn 60 ngày (cả số đếm ở Yêu cầu duyệt)
select pg_temp.va263('public.app_cv_todo()', $c$ and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')),$c$, $c$ /* tệp 263 (a6.26): không giới hạn 60 ngày */),$c$);
select pg_temp.va263('public.app__duyet_counts(boolean)', $c$
                and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')$c$, $c$
                /* tệp 263 (a6.26): không giới hạn 60 ngày */$c$);

-- ===== a6b.8 — chờ phạt: việc đã huỷ / xong muộn / bị xoá, người đã nghỉ → ghi rõ ở dòng
create or replace function public.app__pc_pen_viec(p public.pc_penalties) returns text language plpgsql stable security definer set search_path = public as $$
declare v text; t text; k public.tasks; x text; ng text;
begin
  if p.src = 'pc' then
    if not exists (select 1 from public.pc_tasks where id = p.ref_id) then v := 'Việc đã bị xoá';
    else select done_at into x from public.pc_steps where id = nullif(split_part(p.key, ':', 2), '')::bigint;
      if x is null then select done_at into x from public.pc_tasks where id = p.ref_id; end if;
      if x is not null then v := 'Việc đã xong lúc ' || to_char(x::timestamp, 'HH24:MI DD/MM'); end if; end if;
  elsif p.src = 'pci' then
    if not exists (select 1 from public.pc_tasks where id = p.ref_id) then v := 'Việc đã bị xoá';
    else select done_at into x from public.pc_tasks where id = p.ref_id; if x is not null then v := 'Việc đã xong lúc ' || to_char(x::timestamp, 'HH24:MI DD/MM'); end if; end if;
  elsif p.src = 'tk' then
    select * into k from public.tasks where id = p.ref_id;
    if k.id is null then v := 'Việc đã bị xoá';
    elsif k.cancelled_at is not null then v := 'Việc đã huỷ lúc ' || to_char(k.cancelled_at::timestamp, 'HH24:MI DD/MM');
    else
      x := case split_part(p.key, ':', 3) when 'cls' then k.assigned_at when 'work' then k.submitted_at else k.approved_at end;
      if x is not null then v := 'Việc đã xong lúc ' || to_char(x::timestamp, 'HH24:MI DD/MM'); end if;
    end if;
  elsif p.src in ('nq', 'ck') then
    x := public.app__tl_penalty_end(p.key); if x is not null then v := 'Đã hoàn thành lúc ' || to_char(left(x, 19)::timestamp, 'HH24:MI DD/MM'); end if;
  end if;
  select case when e.id is not null and (e.status <> 'Đang làm' or coalesce(a.locked, 0) = 1) then 'Người này đã nghỉ việc / khoá tài khoản' end into ng
    from public.accounts a left join public.employees e on e.id = a.employee_id where a.id = p.account_id;
  return nullif(concat_ws(' · ', v, ng), '');
exception when others then return null;   -- dữ liệu ngày lạ: không làm hỏng trang Yêu cầu duyệt
end $$;
revoke all on function public.app__pc_pen_viec(public.pc_penalties) from public, anon, authenticated;
select pg_temp.va263('public.app_duyet_cho()', $c$'text', coalesce(p.title, '') || case when coalesce(p.step_name, '') <> '' then ' — ' || p.step_name else '' end,$c$,
  $c$'text', coalesce(p.title, '') || case when coalesce(p.step_name, '') <> '' then ' — ' || p.step_name else '' end || coalesce(' · ⚠ ' || public.app__pc_pen_viec(p), ''), 'viec', public.app__pc_pen_viec(p),   -- tệp 263 (a6b.8)$c$);

-- ===== a7.19 — nhân viên: doanh thu che với cơ sở khác; khoản trừ của người khác che (kể cả cùng cơ sở)
select pg_temp.va263('public.app__ca_get_loc(jsonb,accounts,shift_reports)', $c$'results', coalesce((select jsonb_object_agg(k, v || '{"reason":null}') from jsonb_each(o -> 'results') e(k, v)), '{}'));$c$,
  $c$'results', coalesce((select jsonb_object_agg(k, v || '{"reason":null}') from jsonb_each(o -> 'results') e(k, v)), '{}'));
    o := o || jsonb_build_object('rev_start', null, 'rev_end', null, 'total_revenue', null, 'pos_cash', null, 'pos_transfer', null, 'reported_transfer', null,   -- tệp 263 (a7.19): doanh thu cơ sở khác
               'pos_debt', null, 'pos_diff', null, 'ipos_opening', null, 'an_doanh_thu', true)
         || case when jsonb_typeof(o -> 'prev') = 'object' then jsonb_build_object('prev', (o -> 'prev') || '{"rev_end":null}') else '{}'::jsonb end;$c$);
select pg_temp.va263('public.app__ca_get_rieng(jsonb,accounts,shift_reports)', $c$  return o || jsonb_build_object('an_bot', true,$c$,
  $c$  return o || jsonb_build_object('an_bot', true,
    'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),   -- tệp 263 (a7.19): chỉ khoản trừ của mình$c$);

-- ===== a7b.7 — việc tự giao: không tự duyệt gia hạn; không đổi để tự làm rồi tự kiểm; không giao cho người đã nghỉ
select pg_temp.va263('public.app_gv_ext_decide(bigint,boolean)', $c$if not (a.id = coalesce(k.giver_id, k.created_by) or a.system_role = 'chu') then raise exception 'Chỉ người giao việc duyệt gia hạn.'; end if;$c$,
  $c$if not (a.id = coalesce(k.giver_id, k.created_by) or a.system_role = 'chu') then raise exception 'Chỉ người giao việc duyệt gia hạn.'; end if;
  if p_ok and k.assignee_id = a.id and coalesce(a.system_role, '') <> 'chu' then raise exception 'Việc bạn tự làm: không tự duyệt gia hạn cho mình được — nhờ Chủ duyệt.'; end if;   -- tệp 263 (a7b.7)$c$);
select pg_temp.va263('public.app_gv_reassign(bigint,bigint,bigint,text)', $c$if coalesce(p_reviewer, k.reviewer_id) = coalesce(p_assignee, k.assignee_id) then$c$,
  $c$if coalesce(p_reviewer, k.reviewer_id, k.giver_id, k.created_by) = coalesce(p_assignee, k.assignee_id) /* tệp 263 (a7b.7): việc cũ không ghi người kiểm tra thì người giao kiểm */ then$c$);
select pg_temp.va263('public.app_cv_transfer(jsonb,bigint,text)', $c$perform public.app__need('hop_giao_viec'); perform pg_advisory_xact_lock(930107);$c$,
  $c$perform public.app__need('hop_giao_viec'); perform pg_advisory_xact_lock(930107); perform public.app__gv_nguoi(p_to);   -- tệp 263 (a7b.7)$c$);

-- ===== a7b.8 — Kế toán / QLT không tự đánh dấu đã ký cam kết / đã đọc nội quy cho chính mình (Chủ thì được — anh Tiến 02/12)
select pg_temp.va263('public.app_tl_set_commit(bigint,text,text)', $c$if p_status not in ('chua_ky', 'da_ky_chua_nop', 'da_ky_nop') then$c$,
  $c$if a.employee_id is not null and a.employee_id = p_employee and coalesce(a.system_role, '') <> 'chu' then raise exception 'Không tự cập nhật cam kết của chính mình được — tự ký ở trang Cam kết của bạn, hoặc nhờ người khác cập nhật.'; end if;   -- tệp 263 (a7b.8)
  if p_status not in ('chua_ky', 'da_ky_chua_nop', 'da_ky_nop') then$c$);
select pg_temp.va263('public.app_tl_mark_read(bigint,boolean)', E'  a := public.app__need(''quan_ly_nhan_vien'');\n  if p_read then',
  E'  a := public.app__need(''quan_ly_nhan_vien'');\n  if a.employee_id is not null and a.employee_id = p_employee and coalesce(a.system_role, '''') <> ''chu'' then raise exception ''Không tự đánh dấu đã đọc nội quy cho chính mình được — tự đọc ở trang Nội quy.''; end if;   -- tệp 263 (a7b.8)\n  if p_read then');

-- ===== a8.20 — Quản lý cơ sở đánh giá / phạt được nhân viên mọi cơ sở, nhưng không đánh giá Quản lý khác / QLT / Chủ (anh Tiến 02/12)
select pg_temp.va263('public.app_dg_add(bigint,text,text,integer,text,text,bigint,bigint,text,bigint)', $c$if a.employee_id is not null and a.employee_id = e.id then raise exception 'Không tự trừ điểm của mình được.'; end if;$c$,
  $c$if a.employee_id is not null and a.employee_id = e.id then raise exception 'Không tự trừ điểm của mình được.'; end if;
  if coalesce(a.system_role, '') = 'ql' then   -- tệp 263 (a8.20)
    if exists (select 1 from public.accounts x where x.employee_id = e.id and x.system_role in ('chu', 'ql_tong', 'ql')) then raise exception 'Quản lý cơ sở chỉ đánh giá nhân viên — Quản lý, Quản lý tổng, Chủ do cấp trên đánh giá.'; end if;
  end if;$c$);

-- ===== a8.21 — đánh giá đã xoá: khôi phục được; tháng đã khoá thì không gửi giải trình
alter table public.eval_marks add column if not exists status_xoa text;   -- trạng thái lúc bị xoá (tru / hoan)
select pg_temp.va263('public.app_dg_delete(bigint,text)', $c$update public.eval_marks set status = 'huy', review_note$c$, $c$update public.eval_marks set status = 'huy', status_xoa = m.status /* tệp 263 */, review_note$c$);
create or replace function public.app_dg_restore(p_id bigint) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; m public.eval_marks; c public.eval_criteria;
begin
  a := public.app__dg_need();
  select * into m from public.eval_marks where id = p_id for update;
  if m.id is null or m.status <> 'huy' then raise exception 'Không tìm thấy lần đánh giá đã xoá này (có thể vừa được khôi phục). Tải lại trang.'; end if;
  perform public.app__cua_minh_need(m.employee_id);
  if not public.app__dg_open(left(m.work_date, 7)) then raise exception 'Tháng % đã khóa đánh giá. Nhờ Chủ mở lại.', left(m.work_date, 7); end if;
  if m.status_xoa is null and m.reviewed_at is not null then raise exception 'Lần này đã được xem trước khi bị xoá (từ trước khi có nút khôi phục) nên không rõ trạng thái cũ — ghi lại đánh giá mới nếu cần.'; end if;
  select * into c from public.eval_criteria where code = m.criterion;
  update public.eval_marks set status = coalesce(m.status_xoa, 'tru'), status_xoa = null, updated_by = a.id, updated_at = public.vn_now_text() where id = p_id;
  perform public.app__notify_emp(m.employee_id, 'Đánh giá được khôi phục', public.app__dg_label(m.points) || public.app__dg_fine_txt(m.fine) || ' · ' || coalesce(c.name, '') || ' · ngày '
    || to_char(to_date(m.work_date, 'YYYY-MM-DD'), 'DD/MM') || ' (đã xoá nhầm, nay khôi phục).' || E'\nNgười khôi phục: ' || public.app__acc_name(a.id), '/cua-toi/danh-gia');
  perform public.app_log('danh_gia_khoi_phuc', 'id=' || p_id);
end $$;
revoke all on function public.app_dg_restore(bigint) from public, anon;
grant execute on function public.app_dg_restore(bigint) to authenticated;
select pg_temp.va263('public.app_dg_history(bigint)', $c$from public.eval_marks m where m.employee_id = e.id and m.status <> 'huy'), '[]'));$c$,
  $c$from public.eval_marks m where m.employee_id = e.id and m.status <> 'huy'), '[]'),
    'deleted', coalesce((select jsonb_agg(public.app__dg_json(m) || jsonb_build_object('deleted_at', m.updated_at, 'deleted_by', public.app__acc_name(m.updated_by),   -- tệp 263 (a8.21)
                    'can_restore', m.status_xoa is not null or m.reviewed_at is null) order by m.updated_at desc nulls last, m.id desc)
                from public.eval_marks m where m.employee_id = e.id and m.status = 'huy' and public.app__dg_open(left(m.work_date, 7))), '[]'));$c$);
select pg_temp.va263('public.app_dg_reply(bigint,text)', $c$if tx is null then raise exception 'Nhập nội dung giải trình.'; end if;$c$,
  $c$if not public.app__dg_open(left(m.work_date, 7)) then raise exception 'Tháng % đã khoá đánh giá nên không gửi giải trình được nữa. Nhờ Chủ mở lại tháng nếu cần.', to_char(to_date(left(m.work_date, 7) || '-01', 'YYYY-MM-DD'), 'MM/YYYY'); end if;   -- tệp 263 (a8.21)
  if tx is null then raise exception 'Nhập nội dung giải trình.'; end if;$c$);

-- ===== a8.23 — việc giao (không phải việc tự chạy) báo xong phải qua Việc của tôi, kèm ảnh (hàm cũ không có ảnh bị chặn)
select pg_temp.va263('public.app_viec_submit(bigint,text)', $c$if t.status not in ('da_giao','dang_xu_ly') then$c$,
  $c$if t.cv_kind is null then raise exception 'Việc này báo xong ở Việc của tôi, bắt buộc kèm ảnh kết quả.'; end if;   -- tệp 263 (a8.23)
  if t.status not in ('da_giao','dang_xu_ly') then$c$);

-- ===== a8.24 — bỏ nhắc 0 giờ "Công việc cần xử lý" với việc giao (đã có nhắc khi giao / quá hạn riêng)
select pg_temp.va263('public.app__cv_tick()', $c$for x in select assignee_id,count(*) n from public.tasks where assignee_id is not null and status in ('da_giao','dang_xu_ly') and cancelled_at is null$c$,
  $c$for x in select assignee_id,count(*) n from public.tasks where assignee_id is not null and status in ('da_giao','dang_xu_ly') and cancelled_at is null and cv_kind is not null /* tệp 263 (a8.24) */$c$);
select pg_temp.va263('public.app__cv_tick()', $c$update public.tasks set last_reminded=public.vn_now_text() where assignee_id=x.assignee_id and status in ('da_giao','dang_xu_ly') and cancelled_at is null;$c$,
  $c$update public.tasks set last_reminded=public.vn_now_text() where assignee_id=x.assignee_id and status in ('da_giao','dang_xu_ly') and cancelled_at is null and cv_kind is not null;$c$);

-- ===== a8.25 — giới hạn: chữ chỉ có dấu cách / xuống dòng là trống, độ dài, hạn ngày, số phạt
create or replace function public.app__gv_due_moi(p_due text) returns text[] language plpgsql stable security definer set search_path = public as $$
declare d text[] := public.app__gv_due(p_due); v timestamp;
begin
  begin v := (d[1] || ' ' || d[2])::timestamp; exception when others then raise exception 'Hạn làm không có thật (vd 31/02) — chọn lại.'; end;
  if v < public.vn_now() - interval '5 minutes' then raise exception 'Hạn làm đã qua — chọn hạn sau thời điểm hiện tại.'; end if;
  if v > public.vn_now() + interval '1 year' then raise exception 'Hạn làm quá xa (tối đa 1 năm).'; end if;
  return d;
end $$;
revoke all on function public.app__gv_due_moi(text) from public, anon, authenticated;
select pg_temp.va263('public.app_gv_create(jsonb)', $c$if trim(coalesce(p->>'content', '')) = '' then raise exception 'Ghi nội dung việc.'; end if;$c$,
  $c$if btrim(coalesce(p->>'content', ''), E' \t\r\n') = '' then raise exception 'Ghi nội dung việc.'; end if;
  if length(p->>'content') > 2000 then raise exception 'Nội dung việc dài quá (tối đa 2.000 chữ).'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_gv_create(jsonb)', $c$d := public.app__gv_due(p->>'due');$c$, $c$d := public.app__gv_due_moi(p->>'due');   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_gv_classify(bigint,jsonb)', $c$d := public.app__gv_due(p->>'due');$c$, $c$d := public.app__gv_due_moi(p->>'due');   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app__gv_han_moi(text)', $c$if v <= public.vn_now_text() then raise exception 'Chọn hạn mới sau thời điểm hiện tại.'; end if;$c$,
  $c$if v <= public.vn_now_text() then raise exception 'Chọn hạn mới sau thời điểm hiện tại.'; end if;
  if v > to_char(public.vn_now() + interval '1 year', 'YYYY-MM-DD HH24:MI:SS') then raise exception 'Hạn mới quá xa (tối đa 1 năm).'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_gv_review(bigint,boolean,text,numeric)', $c$if trim(coalesce(p_note, '')) = '' then raise exception 'Ghi lý do làm lại.'; end if;$c$,
  $c$if trim(coalesce(p_note, '')) = '' then raise exception 'Ghi lý do làm lại.'; end if;
    if coalesce(p_days, 1) > 60 then raise exception 'Hạn làm lại tối đa 60 ngày.'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_gv_ext(bigint,numeric,text)', $c$if coalesce(p_days, 0) <= 0 then raise exception 'Chọn số ngày xin thêm.'; end if;$c$,
  $c$if coalesce(p_days, 0) <= 0 then raise exception 'Chọn số ngày xin thêm.'; end if;
  if p_days > 60 then raise exception 'Xin gia hạn tối đa 60 ngày một lần.'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_dg_add(bigint,text,text,integer,text,text,bigint,bigint,text,bigint)', $c$nt text := nullif(trim(coalesce(p_note, '')), '');$c$, $c$nt text := nullif(btrim(coalesce(p_note, ''), E' \t\r\n'), '');$c$);
select pg_temp.va263('public.app_dg_add(bigint,text,text,integer,text,text,bigint,bigint,text,bigint)', $c$if nt is null then raise exception 'Ghi rõ nhân viên phạm lỗi gì.'; end if;$c$,
  $c$if nt is null then raise exception 'Ghi rõ nhân viên phạm lỗi gì.'; end if;
  if length(nt) > 2000 then raise exception 'Ghi chú dài quá (tối đa 2.000 chữ).'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_dg_edit(bigint,text,integer,text,bigint)', $c$nt text := nullif(trim(coalesce(p_note, '')), '');$c$, $c$nt text := nullif(btrim(coalesce(p_note, ''), E' \t\r\n'), '');$c$);
select pg_temp.va263('public.app_dt_update(bigint,jsonb)', E'  t := public.app__dt_need(p_id);\n  admin := public.app_can(''dao_tao'');',
  E'  t := public.app__dt_need(p_id);\n  if exists (select 1 from jsonb_each_text(coalesce(p, ''{}'')) x where length(x.value) > 5000) then raise exception ''Nội dung dài quá (tối đa 5.000 chữ mỗi ô).''; end if;   -- tệp 263 (a8.25)\n  admin := public.app_can(''dao_tao'');');
select pg_temp.va263('public.app_pc_penalty_set(bigint,text,bigint,text)', $c$if p_status = 'phat' and coalesce(p_amount, 0) <= 0 then raise exception 'Nhập số tiền phạt.'; end if;$c$,
  $c$if p_status = 'phat' and coalesce(p_amount, 0) <= 0 then raise exception 'Nhập số tiền phạt.'; end if;
  if p_status = 'phat' and p_amount > 5000000 then raise exception 'Tiền phạt tối đa 5.000.000đ một lần.'; end if;   -- tệp 263 (a8.25)$c$);
select pg_temp.va263('public.app_pc_custom_save(integer,jsonb)', $c$if trim(coalesce(p->>'name', '')) = '' then raise exception 'Ghi tên việc.'; end if;$c$,
  $c$if btrim(coalesce(p->>'name', ''), E' \t\r\n') = '' then raise exception 'Ghi tên việc.'; end if;
  if length(p->>'name') > 200 then raise exception 'Tên việc dài quá (tối đa 200 chữ).'; end if;   -- tệp 263 (a8.25)
  if length(coalesce(p->>'guide', '')) > 5000 then raise exception 'Hướng dẫn dài quá (tối đa 5.000 chữ).'; end if;$c$);
select pg_temp.va263('public.app_pc_custom_save(integer,jsonb)', $c$if coalesce((e->>'grace_h')::numeric, 0) < 0 or coalesce((e->>'fine')::bigint, 0) < 0 then raise exception 'Số ở % không hợp lệ.', bc; end if;$c$,
  $c$if coalesce(e->>'fine', '0') !~ '^\d{1,9}$' or coalesce((e->>'fine')::numeric, 0) > 5000000 then raise exception 'Tiền phạt ở % phải là số nguyên từ 0 đến 5.000.000đ.', bc; end if;   -- tệp 263 (a8.25)
    if coalesce(e->>'grace_h', '0') !~ '^\d{1,4}(\.\d+)?$' or coalesce((e->>'grace_h')::numeric, 0) > 720 then raise exception 'Số giờ ở % không hợp lệ (0 – 720 giờ).', bc; end if;$c$);

insert into public.app_migrations(file) values ('263_thap_quyet_luong.sql') on conflict (file) do nothing;

  $m263$;
  t2 := clock_timestamp();
  foreach t in array ds loop execute format($q$insert into _so263 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so263 select 2, 'eval_marks', count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'status_xoa')::text), '' order by md5((to_jsonb(x) - 'status_xoa')::text))), '') from public.eval_marks x;
  for t in select distinct left(work_date, 7) from public.shift_reports loop
    begin insert into _ng263 select 2, t, r ->> 'employee_id', (r ->> 'hours')::numeric, (r ->> 'x2_hours')::numeric, (r ->> 'deduct_hours')::numeric, (r ->> 'fine')::numeric, (r ->> 'absent')::numeric,
        (r ->> 'tm_hours')::numeric, (r ->> 'cash_paid')::numeric, (r ->> 'tm_paid')::numeric, (r ->> 'da_tra')::numeric
        from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r;
    exception when others then insert into _so263 values (2, 'bảng công ' || t, 'lỗi ' || sqlerrm); end;
    insert into _tm263 select 2, t, d.employee_id::text, sum(d.gio) from public.app__tm_dien(t || '-01', t || '-31') d group by d.employee_id;
  end loop;
  t3 := clock_timestamp();
  todo1 := jsonb_array_length(public.app_cv_todo());
  t4 := clock_timestamp();
  select count(*) into ph from jsonb_array_elements(public.app_duyet_cho() -> 'items' -> 'phat') x where x ->> 'viec' is not null;
  select count(*) into dg from public.eval_marks where status = 'huy' and public.app__dg_open(left(work_date, 7));
  select count(*), string_agg(coalesce(a.b, b.b) || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(b.so, '-'), E'\n') into n, kq from (select * from _so263 where lan = 1) a full join (select * from _so263 where lan = 2) b on b.b = a.b where a.so is distinct from b.so;
  select count(*), string_agg(format('%s nv#%s giờ %s→%s x2 %s→%s trừ %s→%s phạt %s→%s nghỉ %s→%s', coalesce(a.thang, b.thang), coalesce(a.emp, b.emp), a.gio, b.gio, a.x2, b.x2, a.tru, b.tru, a.phat, b.phat, a.nghi, b.nghi), E'\n') into nn, ng
    from (select * from _ng263 where lan = 1) a full join (select * from _ng263 where lan = 2) b on b.thang = a.thang and b.emp = a.emp
   where (a.gio, a.x2, a.tru, a.phat, a.nghi) is distinct from (b.gio, b.x2, b.tru, b.phat, b.nghi);
  -- a6.22: tiền đã trả web hiện (số lớn hơn) → số mới (cộng lại)
  select count(*), string_agg(format('%s nv#%s ô cũ+gán %s · ghép %s · web hiện %s → mới %s', a.thang, a.emp, a.cash, a.tm, a.da_tra, b.da_tra), E'\n') into n22, g22
    from (select * from _ng263 where lan = 1) a join (select * from _ng263 where lan = 2) b on b.thang = a.thang and b.emp = a.emp
   where b.da_tra is not null and a.da_tra is distinct from b.da_tra;
  -- a6.24: giờ trả tiền mặt (gợi ý chia tiền) trước → sau
  select count(*), string_agg(format('%s nv#%s giờ tiền mặt %s → %s', coalesce(a.thang, b.thang), coalesce(a.emp, b.emp), a.gio, b.gio), E'\n') into n24, g24
    from (select * from _tm263 where lan = 1) a full join (select * from _tm263 where lan = 2) b on b.thang = a.thang and b.emp = a.emp where a.gio is distinct from b.gio;
  raise exception 'REPORT>> người × tháng so: % · giờ công / x2 / trừ / phạt / nghỉ đổi (phải 0): % % · bảng so % · bảng đổi (phải 0): % % · a6.22 tiền đã trả đổi cách hiện: % người×tháng % · a6.24 giờ tiền mặt đổi: % % · a6.26 Cần duyệt: % → % ca (đọc % ms) · a6b.8 dòng chờ phạt có ghi chú việc: % · a8.21 đánh giá đã xoá khôi phục được: % · đọc số % ms · nạp tệp % ms · đọc lại % ms',
    (select count(*) from _ng263 where lan = 1), nn, coalesce(E'\n' || ng, ''), (select count(*) from _so263 where lan = 1), n, coalesce(E'\n' || kq, ''),
    n22, coalesce(E'\n' || g22, ''), n24, coalesce(E'\n' || g24, ''), todo0, todo1, round(extract(epoch from t4 - t3) * 1000), ph, dg,
    round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), round(extract(epoch from t3 - t2) * 1000);
end $thu263$;
