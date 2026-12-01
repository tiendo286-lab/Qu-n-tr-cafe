-- CHẠY THỬ tệp 256 trên máy chủ thật: nạp nguyên tệp, so dấu vân trước / sau, đếm cặp ca chồng giờ; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- Sinh từ supabase/256_phat_lich_rieng_tu.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu256$
declare ds text[] := array['weekly_schedule_entries', 'fixed_schedule_entries', 'fixed_schedule_members', 'schedule_published', 'schedule_closures', 'order_entries', 'pc_penalties', 'pc_tasks', 'pc_steps', 'tasks', 'task_events', 'handover_items', 'notifications', 'shift_reports', 'shift_report_staff', 'shift_covers', 'shift_cover_reviews', 'employees', 'branches', 'shifts', 'branch_shifts'];
  t text; n int; kq text; u text; cd text := ''; r record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so256(lan int, b text, so text) on commit drop;
  foreach t in array ds loop execute format($q$insert into _so256 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'xong_at')::text), '' order by md5((to_jsonb(x) - 'xong_at')::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so256 select 1, 'giờ công ' || m, md5(coalesce(string_agg(g::text, '|' order by g::text), '')) from (select distinct left(work_date, 7) m from public.shift_reports) z cross join lateral public.app__gio_ngay(m || '-01', to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD')) g group by m;
  for t in select distinct left(work_date, 7) from public.shift_reports loop begin insert into _so256 values (1, 'bảng công ' || t, md5(public.app_bang_cong(t)::text)); exception when others then insert into _so256 values (1, 'bảng công ' || t, 'lỗi ' || sqlerrm); end; end loop;
  insert into _so256 select 1, 'lãi / chi phí ' || b.id || ' ' || m, md5((public.app__fin_full(b.id, m) -> 'totals')::text) from public.branches b cross join (select distinct left(work_date, 7) m from public.shift_reports) z;
  insert into _so256 select 1, 'phạt: lúc làm xong', md5(coalesce(string_agg(p.key || coalesce(public.app__tl_penalty_end(p.key), '-'), ',' order by p.id), '')) from public.pc_penalties p where p.src in ('nq', 'ck');
  insert into _so256 select 1, 'trùng giờ ca (' || a.branch_id || ')', md5(string_agg(a.shift_id || '-' || b.branch_id || '-' || b.shift_id || public.app__shift_overlap(a.branch_id, sa.name, b.branch_id, sb.name)::text, ',' order by a.shift_id, b.branch_id, b.shift_id)) from public.branch_shifts a join public.shifts sa on sa.id = a.shift_id cross join public.branch_shifts b join public.shifts sb on sb.id = b.shift_id group by a.branch_id;
  t1 := clock_timestamp();
  execute $m256$
-- 256 — PHẠT + LỊCH + RIÊNG TƯ: lỗi mức Vừa (anh Tiến chốt). Chạy lại nhiều lần không sao; lúc chạy KHÔNG đổi lịch, lịch cố định, giờ công, dòng phạt đã quyết, việc.
-- Lịch: không xếp một người vào hai ca chồng giờ (a5.8–9, sau cài đặt settings.chong_gio: 'chan' | 'canh_bao') · ca qua nửa đêm · tự xếp đúng cơ sở / vai trò · đổi tên / xoá ca, cơ sở có phiếu · khoá người xếp · cơ sở đã ngừng · lịch cố định mất ô phải hỏi.
-- Phạt: người giao tự huỷ việc · hàm cũ không né được việc giao riêng · đọc đủ nội quy rồi thì không quay về chưa làm.  Riêng tư: phiếu ca đã gửi, công của tôi.
create or replace function pg_temp.va256(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 256: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a5.10 — giờ ca qua nửa đêm: giờ hết nhỏ hơn giờ bắt đầu thì cộng 24 giờ
select pg_temp.va256('app__shift_overlap', 'else least(a2, c2) - greatest(a1, c1) > 0 end', 'else least(case when a2 < a1 then a2 + 1440 else a2 end, case when c2 < c1 then c2 + 1440 else c2 end) - greatest(a1, c1) > 0 end');
select pg_temp.va256('app__shift_overlap_ngay', 'else least(a2, c2) - greatest(a1, c1) > 0 end', 'else least(case when a2 < a1 then a2 + 1440 else a2 end, case when c2 < c1 then c2 + 1440 else c2 end) - greatest(a1, c1) > 0 end');

-- ===== a5.8 / a5.9 — chồng giờ
insert into public.settings(key, value) values ('chong_gio', 'chan') on conflict (key) do nothing;
create or replace function public.app__chong_chan() returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select value from public.settings where key = 'chong_gio'), 'chan') <> 'canh_bao' $f$;
-- Số phút hai ca chồng nhau bị tính là một người ở hai ca (0 = được). p_lech: ca hai cách ca một mấy ngày.
-- Hai ca thường liền nhau CÙNG quán (Sáng → Chiều) và ca Tối hôm trước → ca hôm sau cùng quán: giao ca, luôn được.
create or replace function public.app__chong_phut(b1 bigint, s1 text, b2 bigint, s2 text, p_lech int default 0) returns int language sql stable security definer set search_path to 'public' as $f$
  select case when p_lech = 0 and s1 = s2 then 0
    when b1 = b2 and public.app__ca_chain(s1) and public.app__ca_chain(s2)
         and (p_lech <> 0 or abs(array_position(public.app__shifts(), s1) - array_position(public.app__shifts(), s2)) = 1) then 0
    else coalesce((select greatest(0, least(x.z, y.z + p_lech * 1440) - greatest(x.a, y.a + p_lech * 1440))
      from (select h.a, case when h.z < h.a then h.z + 1440 else h.z end z from (select public.app__hm_min(bs.start_time) a, public.app__hm_min(bs.end_time) z from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id where bs.branch_id = b1 and s.name = s1) h) x,
           (select h.a, case when h.z < h.a then h.z + 1440 else h.z end z from (select public.app__hm_min(bs.start_time) a, public.app__hm_min(bs.end_time) z from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id where bs.branch_id = b2 and s.name = s2) h) y), 0) end $f$;
create or replace function public.app__chong_cau(p_shift text, p_branch bigint, p_phut int, p_shift2 text, p_branch2 bigint) returns text language sql stable security definer set search_path to 'public' as $f$
  select format('đã có ca %s ở %s, chồng %s phút với ca %s ở %s', p_shift, coalesce((select coalesce(display_code, code) from public.branches where id = p_branch), '?'), p_phut, p_shift2, coalesce((select coalesce(display_code, code) from public.branches where id = p_branch2), '?')) $f$;
-- câu báo ca chồng đầu tiên trong lịch tuần của người này (null = không chồng); p_bo: dòng lịch bỏ qua (dòng đang được dời)
create or replace function public.app__chong_gio(p_week bigint, p_emp bigint, p_day int, p_branch bigint, p_shift text, p_bo bigint default null) returns text language sql stable security definer set search_path to 'public' as $f$
  select public.app__chong_cau(x.shift, x.branch_id, x.ph, p_shift, p_branch) from (
    select e.id, e.weekday, e.shift, e.branch_id, public.app__chong_phut(p_branch, p_shift, e.branch_id, e.shift, e.weekday - p_day) ph
      from public.weekly_schedule_entries e
     where e.week_id = p_week and e.employee_id = p_emp and e.weekday between p_day - 1 and p_day + 1 and e.state = 'ĐÃ XẾP' and e.branch_id is not null and e.id is distinct from p_bo) x
   where x.ph > 0 order by abs(x.weekday - p_day), x.id limit 1 $f$;
-- đổ lịch cố định: dòng vừa tự xếp (id > p_min) chồng giờ thì trả về theo order, giữ ca đứng trước trong ngày; ca đã xếp từ trước không đụng. Báo người bấm.
create or replace function public.app__chong_don(p_week bigint, p_min bigint) returns int language plpgsql security definer set search_path to 'public' as $f$
declare r record; m text; n int := 0; ds text := ''; ids bigint[];
begin
  if not public.app__chong_chan() then return 0; end if;
  select array_agg(id) into ids from public.weekly_schedule_entries where week_id = p_week and id > p_min and source = 'FIXED' and state = 'ĐÃ XẾP'
     and public.app__chong_gio(p_week, employee_id, weekday, branch_id, shift, id) is not null;
  if ids is null then return 0; end if;
  create temp table if not exists _chong256(id bigint, employee_id bigint, weekday int, shift text, branch_id bigint, role text, so int) on commit drop; truncate _chong256;
  insert into _chong256 select e.id, e.employee_id, e.weekday, e.shift, e.branch_id, e.role, coalesce(s.sort_order, 99) from public.weekly_schedule_entries e left join public.shifts s on s.name = e.shift where e.id = any(ids);
  update public.weekly_schedule_entries set state = public.app__state_from_base(base_status), branch_id = null, role = null, source = 'ORDER' where id = any(ids);
  for r in select c.*, e.code || ' – ' || e.name ten from _chong256 c join public.employees e on e.id = c.employee_id order by c.employee_id, c.weekday, c.so, c.id loop
    m := public.app__chong_gio(p_week, r.employee_id, r.weekday, r.branch_id, r.shift);
    if m is null then update public.weekly_schedule_entries set state = 'ĐÃ XẾP', branch_id = r.branch_id, role = r.role, source = 'FIXED' where id = r.id;
    else n := n + 1; ds := ds || E'\n' || r.ten || ' · ' || case r.weekday when 6 then 'Chủ nhật' else 'Thứ ' || (r.weekday + 2) end || ': ' || m; end if;
  end loop;
  if n > 0 then
    perform public.app_log('tu_xep_bo_chong_gio', 'week=' || p_week || ' bỏ ' || n || ' ca');
    if (public.app_account()).id is not null then perform public.app__notify((public.app_account()).id, n || ' ca trong lịch cố định không tự xếp vì chồng giờ', left(ltrim(ds, E'\n'), 900), '/quan-ly/lich-co-so'); end if;
  end if;
  return n;
end $f$;
select pg_temp.va256('app__assign', E'declare e record; bcode text; clash record; had boolean;\nbegin\n', $n$declare e record; bcode text; clash record; had boolean; m256 text;
begin
  perform pg_advisory_xact_lock(256, p_emp::int);   -- tệp 256
  if not exists (select 1 from public.branches where id = p_branch and status = 'Đang hoạt động') then raise exception 'Cơ sở này đã ngừng hoạt động, không xếp thêm ca được.'; end if;
$n$);
select pg_temp.va256('app__assign', E'raise exception ''Nhân viên này đã được xếp ca % ở % trùng giờ với ca %. Gỡ ca kia trước.'', clash.shift, coalesce(clash.bc, ''?''), p_shift;\n  end if;', $n$raise exception 'Nhân viên này đã được xếp ca % ở % trùng giờ với ca %. Gỡ ca kia trước.', clash.shift, coalesce(clash.bc, '?'), p_shift || coalesce(' (' || substring(public.app__chong_gio(p_week, p_emp, p_day, p_branch, p_shift) from 'chồng \d+ phút') || ')', '');
  end if;
  if public.app__chong_chan() and not (had and coalesce(e.state = 'ĐÃ XẾP' and e.branch_id = p_branch, false)) then   -- tệp 256: ca đã xếp từ trước thì lưu lại vẫn được
    m256 := public.app__chong_gio(p_week, p_emp, p_day, p_branch, p_shift);
    if m256 is not null then raise exception 'Không xếp được: nhân viên này %. Gỡ ca kia trước.', m256; end if;
  end if;$n$);
select pg_temp.va256('app__start_scheduling', E'  select count(*) into n_fixed from public.weekly_schedule_entries', E'  perform public.app__chong_don(w.id, 0);   -- tệp 256\n  select count(*) into n_fixed from public.weekly_schedule_entries');
select pg_temp.va256('app__reapply_order', 'declare updated int := 0;', 'declare mid256 bigint := coalesce((select max(id) from public.weekly_schedule_entries), 0); updated int := 0;');
select pg_temp.va256('app__reapply_order', E'  get diagnostics inserted = row_count;\n', E'  get diagnostics inserted = row_count;\n  perform public.app__chong_don(p_week, mid256);   -- tệp 256\n');
-- a5.13 — cùng điều kiện với lúc bắt đầu xếp
select pg_temp.va256('app__reapply_order', $n$select (f.id is not null and t.b <> 'NGHỈ' and public.app__shift_enabled(f.branch_id, t.shift)) as ok) fx$n$, $n$select (f.id is not null and t.b = 'ĐI LÀM ĐƯỢC' and public.app__shift_enabled(f.branch_id, t.shift)   /* tệp 256 */
         and exists (select 1 from public.branches b where b.id = f.branch_id and b.status = 'Đang hoạt động')
         and exists (select 1 from public.employee_branches eb where eb.employee_id = t.employee_id and eb.branch_id = f.branch_id)
         and exists (select 1 from public.employee_roles er where er.employee_id = t.employee_id and er.role = f.role)) as ok) fx$n$);
-- đổi lịch giữa hai cơ sở / đổi cơ sở sau ca
select pg_temp.va256('app_cv_doi_co_so', E'  -- Giờ trừ đã duyệt: chỉ mang theo', $n$  if not fa and public.app__chong_chan() and public.app__chong_gio(wk, p_a, wday, rc.branch_id, rc.shift, ea) is not null then   -- tệp 256
    raise exception 'Chưa đổi gì: người này %. Sửa lịch ca kia trước.', public.app__chong_gio(wk, p_a, wday, rc.branch_id, rc.shift, ea); end if;
  -- Giờ trừ đã duyệt: chỉ mang theo$n$);
select pg_temp.va256('app_cv_doi_lich', E'  bf := jsonb_build_object(\n', $n$  if public.app__chong_chan() then   -- tệp 256
    if not fa and public.app__chong_gio(wk, p_a, wday, rc.branch_id, rc.shift, ea) is not null then raise exception 'Chưa đổi gì: người nghỉ %. Sửa lịch ca kia trước.', public.app__chong_gio(wk, p_a, wday, rc.branch_id, rc.shift, ea); end if;
    if not fc and public.app__chong_gio(wk, p_c, wday, ra.branch_id, ra.shift, ec) is not null then raise exception 'Chưa đổi gì: người đổi lịch %. Sửa lịch ca kia trước.', public.app__chong_gio(wk, p_c, wday, ra.branch_id, ra.shift, ec); end if;
  end if;
  bf := jsonb_build_object(
$n$);
-- lưu lịch cố định (web ghi thẳng bảng): ô mới / đổi cơ sở mà chồng giờ thì chặn; ô có sẵn không đụng. Nhập dữ liệu, khôi phục không chặn.
create or replace function public.app__co_dinh_chong() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare m text;
begin
  if not public.app__chong_chan() or (public.app_account()).id is null or coalesce(current_setting('app.bo_chong', true), '') = '1' then return new; end if;
  perform pg_advisory_xact_lock(256, new.employee_id::int);
  if exists (select 1 from public.fixed_schedule_entries f where f.employee_id = new.employee_id and f.weekday = new.weekday and f.branch_id = new.branch_id and (f.shift = new.shift or (tg_op = 'UPDATE' and f.id = new.id))) then return new; end if;
  select public.app__chong_cau(x.shift, x.branch_id, x.ph, new.shift, new.branch_id) into m from (
    select f.id, f.weekday, f.shift, f.branch_id, public.app__chong_phut(new.branch_id, new.shift, f.branch_id, f.shift, f.weekday - new.weekday) ph
      from public.fixed_schedule_entries f where f.employee_id = new.employee_id and f.weekday between new.weekday - 1 and new.weekday + 1 and not (f.weekday = new.weekday and f.shift = new.shift) and not (tg_op = 'UPDATE' and f.id = new.id)) x
   where x.ph > 0 order by abs(x.weekday - new.weekday), x.id limit 1;
  if m is not null then raise exception 'Chưa lưu: nhân viên này %. Bỏ ô kia trước.', m; end if;
  return new;
end $f$;
drop trigger if exists co_dinh_chong on public.fixed_schedule_entries;
create trigger co_dinh_chong before insert or update of branch_id, weekday, shift, employee_id on public.fixed_schedule_entries for each row execute function public.app__co_dinh_chong();
select pg_temp.va256('app_import_rows', E'  if not (p_table = any(public.app_import_tables()))', E'  perform set_config(''app.bo_chong'', ''1'', true);   -- tệp 256\n  if not (p_table = any(public.app_import_tables()))');
select pg_temp.va256('app_save_shift', E'    update public.fixed_schedule_entries set shift = nm', E'    perform set_config(''app.bo_chong'', ''1'', true);   -- tệp 256\n    update public.fixed_schedule_entries set shift = nm');

-- ===== a5.14 / a5.15 — ca, cơ sở đã có phiếu chốt ca
select pg_temp.va256('app_save_shift', E'  update public.shifts set name = nm, code = cd', $n$  if old <> nm and exists (select 1 from public.shift_reports where shift = old) then   -- tệp 256
    raise exception 'Ca % đã có phiếu chốt ca nên không đổi tên được (phiếu, Fabi, số dư giữ theo tên ca). Muốn tên khác thì thêm ca mới rồi chuyển ca này sang Ngừng sử dụng.', old; end if;
  update public.shifts set name = nm, code = cd$n$);
select pg_temp.va256('app_delete_shift', E'     or exists (select 1 from public.weekly_schedule_entries where shift = nm) then', E'     or exists (select 1 from public.weekly_schedule_entries where shift = nm)\n     or exists (select 1 from public.shift_reports where shift = nm) /* tệp 256 */ then');
select pg_temp.va256('app_delete_branch', E'     or exists (select 1 from public.weekly_schedule_entries where branch_id = p_id) then', E'     or exists (select 1 from public.weekly_schedule_entries where branch_id = p_id)\n     or exists (select 1 from public.shift_reports where branch_id = p_id) /* tệp 256 */ then');

-- ===== a5.17 / a5b.3 — lưu hồ sơ nhân viên
select pg_temp.va256('app_save_employee', E'    update public.employees set code = v_code', $n$    if st = 'Ngừng làm' and coalesce((select e.status from public.employees e where e.id = p_id), '') <> 'Ngừng làm' then   -- tệp 256: như nút Ngừng làm
      if coalesce(acc.id = a.id, false) then raise exception 'Không thể tự chuyển mình sang Ngừng làm.'; end if;
      if coalesce(acc.system_role, '') = 'chu' then raise exception 'Không thể chuyển tài khoản Chủ sang Ngừng làm.'; end if;
    end if;
    if not coalesce((p ->> 'xoa_co_dinh')::boolean, false) and exists (select 1 from public.fixed_schedule_entries f where f.employee_id = p_id and (not (f.branch_id = any(brs)) or not (f.role = any(roles)))) then
      raise exception 'Bỏ cơ sở / vai trò này thì mất % ô lịch cố định của %. Vẫn lưu?', (select count(*) from public.fixed_schedule_entries f where f.employee_id = p_id and (not (f.branch_id = any(brs)) or not (f.role = any(roles)))), nm using hint = 'xoa_co_dinh';
    end if;
    update public.employees set code = v_code$n$);
select pg_temp.va256('app_save_employee', E'  delete from public.fixed_schedule_entries where employee_id = eid', $n$  perform public.app_log('mat_o_lich_co_dinh', v_code || ': ' || x256.n || ' ô') from (select count(*) n from public.fixed_schedule_entries f where f.employee_id = eid and (not (f.branch_id = any(brs)) or not (f.role = any(roles)))) x256 where x256.n > 0;
  delete from public.fixed_schedule_entries where employee_id = eid$n$);

-- ===== a5.20 — thẻ cũ: chỉ gỡ người đang đúng ô đó
select pg_temp.va256('app_assign', E'  if p_prev is not null and p_prev is distinct from p_emp then\n', $n$  if p_prev is not null and p_prev is distinct from p_emp
     and exists (select 1 from public.weekly_schedule_entries w256 where w256.week_id = p_week and w256.employee_id = p_prev and w256.weekday = p_day and w256.shift = p_shift and w256.state = 'ĐÃ XẾP' and (w256.branch_id <> p_branch or w256.role <> p_role)) then
    raise exception 'Ca này vừa được người khác đổi sang chỗ khác. Tải lại trang rồi xếp tiếp.';   -- tệp 256
  end if;
  if p_prev is not null and p_prev is distinct from p_emp then
$n$);

-- ===== a5.22 — người khác đang giữ quyền xếp
create or replace function public.app__xep_khoa(p_week bigint) returns void language plpgsql stable security definer set search_path to 'public' as $f$
declare l jsonb := public.app__lock_info(p_week);
begin
  if l is not null and (l ->> 'account_id')::bigint is distinct from (public.app_account()).id then raise exception '% đang giữ quyền xếp lịch tuần này. Đợi người đó xong (hoặc Chủ giành quyền xếp) rồi làm.', l ->> 'who'; end if;
end $f$;
select pg_temp.va256('app_chot', E'  label := public.app__week_label(w);\n  link :=', E'  perform public.app__xep_khoa(p_week);   -- tệp 256\n  label := public.app__week_label(w);\n  link :=');
select pg_temp.va256('app_clear_schedule', E'  perform public.app__week(p_week);\n', E'  perform public.app__week(p_week);\n  perform public.app__xep_khoa(p_week);   -- tệp 256\n');
select pg_temp.va256('app_back_to_order', E'  perform public.app__week(p_week);\n', E'  perform public.app__week(p_week);\n  perform public.app__xep_khoa(p_week);   -- tệp 256\n');

-- ===== a5b.2 — cơ sở đã ngừng: không mở phiếu mới; đếm lịch còn lại để web hỏi trước khi đóng / tắt
select pg_temp.va256('app_ca_open', E'    declare loi241 text', E'    if not exists (select 1 from public.branches where id = p_branch and status = ''Đang hoạt động'') then raise exception ''Cơ sở này đã ngừng hoạt động, không mở phiếu chốt ca mới được.''; end if;   -- tệp 256\n    declare loi241 text');
create or replace function public.app_con_lich(p_branch bigint, p_shift bigint, p_role bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare s text := (select name from public.shifts where id = p_shift); r text := (select name from public.work_roles where id = p_role);
begin
  perform public.app__need('sua_danh_muc');
  return jsonb_build_object(
    'lich', (select count(*) from public.weekly_schedule_entries e join public.weeks w on w.id = e.week_id where e.state = 'ĐÃ XẾP' and e.branch_id is not null and w.start_date::date + e.weekday >= public.vn_now()::date
               and (p_branch is null or e.branch_id = p_branch) and (p_shift is null or e.shift = s) and (p_role is null or e.role = r)),
    'co_dinh', (select count(*) from public.fixed_schedule_entries f where (p_branch is null or f.branch_id = p_branch) and (p_shift is null or f.shift = s) and (p_role is null or f.role = r)));
end $f$;

-- ===== a8.9 — nhớ lúc đọc đủ nội quy, đăng lại bài không xoá
alter table public.pc_penalties add column if not exists xong_at text;
create or replace function public.app__nq_xong() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if exists (select 1 from public.pc_penalties where src = 'nq' and xong_at is null and key like 'nq:' || new.employee_id || ':%') then
    update public.pc_penalties p set xong_at = public.app__tl_penalty_end(p.key) where p.src = 'nq' and p.xong_at is null and p.key like 'nq:' || new.employee_id || ':%';
  end if;
  return null;
end $f$;
drop trigger if exists nq_xong on public.doc_reads;
create trigger nq_xong after insert or update on public.doc_reads for each row execute function public.app__nq_xong();
create or replace function public.app__tl_penalty_end(p_key text) returns text language sql stable security definer set search_path to 'public' as $f$
  select case split_part(p_key, ':', 1)
    when 'ck' then (select coalesce(c.signed_at::text, c.updated_at::text) from public.employee_commitments c
                     where c.employee_id = split_part(p_key, ':', 2)::bigint and c.status = 'da_ky_nop')
    when 'nq' then coalesce((select p9.xong_at from public.pc_penalties p9 where p9.key = p_key), (select case when count(*) filter (where r.doc_id is null) = 0 then max(r.read_at::text) end
                      from public.docs d
                      left join public.doc_reads r on r.doc_id = d.id and r.employee_id = split_part(p_key, ':', 2)::bigint and r.version = d.published_version
                     where d.kind = 'noi_quy' and d.published_version > 0))
  end
$f$;
update public.pc_penalties p set xong_at = public.app__tl_penalty_end(p.key) where p.src = 'nq' and p.xong_at is null and public.app__tl_penalty_end(p.key) is not null;

-- ===== a8.13 / a8b.1 — huỷ việc giao riêng
create or replace function public.app_gv_cancel(p_task bigint, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app__need(null); k public.tasks; x bigint;
begin
  select * into k from public.tasks where id = p_task for update;
  if k.id is null or k.cv_kind is not null or k.cancelled_at is not null or k.status not in ('da_giao', 'dang_xu_ly', 'cho_duyet') then raise exception 'Việc đã xong, đã huỷ hoặc không huỷ được ở bước này. Tải lại trang.'; end if;
  if a.system_role is distinct from 'chu' then
    if coalesce(k.giver_id, k.created_by) is distinct from a.id then raise exception 'Chỉ người giao việc (hoặc Chủ) huỷ được việc này.'; end if;
    if k.assignee_id = a.id then raise exception 'Việc bạn tự nhận làm thì không tự huỷ được — nhờ Chủ huỷ.'; end if;
  end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'Ghi lý do huỷ việc.'; end if;
  update public.tasks set cancelled_at = public.vn_now_text(), review_note = trim(p_reason), ext_days = null, ext_reason = null, ext_at = null where id = p_task;
  update public.handover_items set done_at = public.vn_now_text(), done_by = a.id where id = k.handover_item_id and done_at is null;
  perform public.app__gv_ev(p_task, a.id, 'bo', 'Huỷ việc: ' || trim(p_reason), null);
  foreach x in array array(select distinct u from unnest(array[k.assignee_id, k.reviewer_id, k.giver_id]) u where u is not null and u <> a.id) loop
    perform public.app__viec_notify(x, 'Việc đã được huỷ', k.content || ' — ' || trim(p_reason), '/viec');
  end loop;
  perform public.app_log('huy_viec_giao', 'task=' || p_task);
end $f$;
create or replace function public.app__gv_chan_cu(p_task bigint) returns void language plpgsql stable security definer set search_path to 'public' as $f$
declare k public.tasks; a public.accounts := public.app_account();
begin
  select * into k from public.tasks where id = p_task;
  if k.id is null or k.cv_kind is not null or a.system_role = 'chu' then return; end if;
  if coalesce(k.giver_id, k.created_by) is distinct from a.id or coalesce(k.assignee_id = a.id, false) then raise exception 'Việc này do người khác giao — chỉ người giao hoặc Chủ sửa / huỷ được. Cần thêm hạn thì bấm Xin gia hạn.'; end if;
end $f$;
select pg_temp.va256('app_cv_cancel', E'  update public.tasks set cancelled_at', E'  perform public.app__gv_chan_cu(p_task);   -- tệp 256\n  update public.tasks set cancelled_at');
select pg_temp.va256('app_cv_task_save', E'    s:=t.source_state;\n', E'    perform public.app__gv_chan_cu(p_id);   -- tệp 256\n    s:=t.source_state;\n');
select pg_temp.va256('app_cv_transfer', E'    update public.tasks set assignee_id=p_to', E'    perform public.app__gv_chan_cu(t.id);   -- tệp 256\n    update public.tasks set assignee_id=p_to');

-- ===== a6.15 — phiếu ca ĐÃ GỬI: nhân viên không giữ phần Nhân sự / Tiền của phiếu chỉ thấy giờ, lương tiền mặt của mình (phiếu đang chốt giữ nguyên để không lưu đè mất)
create or replace function public.app__ca_get_rieng(o jsonb, a accounts, r shift_reports) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if r.status <> 'hoan_thanh' or coalesce(a.system_role, '') <> 'nv' or public.app_can('doi_soat') or public.app_can('ke_toan') or public.app_can('xem_tat_ca') or public.app_can('bao_cao')
     or a.id = coalesce(r.completed_by, -1) or exists (select 1 from public.shift_report_parts p where p.report_id = r.id and p.part in ('nhan_su', 'tien') and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1))) then return o; end if;
  return o || jsonb_build_object('an_bot', true,
    'staff', coalesce((select jsonb_agg(case when (s ->> 'employee_id')::bigint = a.employee_id then s else s || '{"pay_cash":0,"cash_paid":null,"time_in":null,"time_out":null}' end) from jsonb_array_elements(o -> 'staff') s), '[]'),
    'moves', coalesce((select jsonb_agg(m) from jsonb_array_elements(o -> 'moves') m where coalesce(m ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
    'move_notes', coalesce((select jsonb_agg(m) from jsonb_array_elements(case when jsonb_typeof(o -> 'move_notes') = 'array' then o -> 'move_notes' else '[]' end) m where coalesce(m ->> 'note', '') || coalesce(m -> 'before' ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'));
end $f$;
select pg_temp.va256('app_ca_get', 'return public.app__ca_get_loc(out, a, r);', E'out := public.app__ca_get_rieng(out, a, r);   -- tệp 256\n  return public.app__ca_get_loc(out, a, r);');
-- ===== a6.16 — công của tôi: người làm thay không nhận ghi chú, giờ trừ, mức phạt của người nghỉ; người nghỉ không nhận giờ của người làm thay
select pg_temp.va256('app__cong_mine_loc', $n$'{"fine":0,"complaint_absent":null,"complaint_absent_at":null}'$n$, $n$'{"fine":0,"complaint_absent":null,"complaint_absent_at":null,"note":null,"deduct_hours":0}'$n$);
select pg_temp.va256('app_cong_mine', $n$'hours', tn.gio) order by$n$, $n$'hours', case when c.absent_id = a.employee_id then null else tn.gio end /* tệp 256 */) order by$n$);

do $q$ declare f text; begin
  foreach f in array array['app__chong_chan()', 'app__chong_phut(bigint,text,bigint,text,int)', 'app__chong_cau(text,bigint,int,text,bigint)', 'app__chong_gio(bigint,bigint,int,bigint,text,bigint)', 'app__chong_don(bigint,bigint)', 'app__co_dinh_chong()', 'app__xep_khoa(bigint)', 'app__nq_xong()', 'app__gv_chan_cu(bigint)', 'app__ca_get_rieng(jsonb,accounts,shift_reports)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['app_con_lich(bigint,bigint,bigint)', 'app_gv_cancel(bigint,text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated'; end loop;
end $q$;
insert into public.app_migrations(file) values ('256_phat_lich_rieng_tu.sql') on conflict (file) do nothing;

  $m256$;
  t2 := clock_timestamp();
  foreach t in array ds loop execute format($q$insert into _so256 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'xong_at')::text), '' order by md5((to_jsonb(x) - 'xong_at')::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so256 select 2, 'giờ công ' || m, md5(coalesce(string_agg(g::text, '|' order by g::text), '')) from (select distinct left(work_date, 7) m from public.shift_reports) z cross join lateral public.app__gio_ngay(m || '-01', to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD')) g group by m;
  for t in select distinct left(work_date, 7) from public.shift_reports loop begin insert into _so256 values (2, 'bảng công ' || t, md5(public.app_bang_cong(t)::text)); exception when others then insert into _so256 values (2, 'bảng công ' || t, 'lỗi ' || sqlerrm); end; end loop;
  insert into _so256 select 2, 'lãi / chi phí ' || b.id || ' ' || m, md5((public.app__fin_full(b.id, m) -> 'totals')::text) from public.branches b cross join (select distinct left(work_date, 7) m from public.shift_reports) z;
  insert into _so256 select 2, 'phạt: lúc làm xong', md5(coalesce(string_agg(p.key || coalesce(public.app__tl_penalty_end(p.key), '-'), ',' order by p.id), '')) from public.pc_penalties p where p.src in ('nq', 'ck');
  insert into _so256 select 2, 'trùng giờ ca (' || a.branch_id || ')', md5(string_agg(a.shift_id || '-' || b.branch_id || '-' || b.shift_id || public.app__shift_overlap(a.branch_id, sa.name, b.branch_id, sb.name)::text, ',' order by a.shift_id, b.branch_id, b.shift_id)) from public.branch_shifts a join public.shifts sa on sa.id = a.shift_id cross join public.branch_shifts b join public.shifts sb on sb.id = b.shift_id group by a.branch_id;
  -- cặp sẽ bị chặn từ nay, theo quán × cặp ca × số phút (không tên người)
  for r in select 'LỊCH TUẦN' loai, * from (
      select ba, sa, bb, sb, ph, count(*) cap, count(distinct emp) nguoi, count(*) filter (where ngay >= to_char(public.vn_now(), 'YYYY-MM-DD')) toi, min(ngay) tu, max(ngay) den from (
        select x.branch_id ba, x.shift sa, y.branch_id bb, y.shift sb, x.employee_id emp, to_char(w.start_date::date + x.weekday, 'YYYY-MM-DD') ngay, public.app__chong_phut(x.branch_id, x.shift, y.branch_id, y.shift, 0) ph
          from public.weekly_schedule_entries x join public.weekly_schedule_entries y on y.week_id = x.week_id and y.employee_id = x.employee_id and y.weekday = x.weekday
          join public.weeks w on w.id = x.week_id left join public.shifts s1 on s1.name = x.shift left join public.shifts s2 on s2.name = y.shift
         where x.state = 'ĐÃ XẾP' and y.state = 'ĐÃ XẾP' and x.branch_id is not null and y.branch_id is not null and (coalesce(s1.sort_order, 99), x.id) < (coalesce(s2.sort_order, 99), y.id)) c where ph > 0 group by 1, 2, 3, 4, 5) d
    union all select 'CỐ ĐỊNH', * from (
      select ba, sa, bb, sb, ph, count(*) cap, count(distinct emp) nguoi, 0::bigint, null, null from (
        select x.branch_id ba, x.shift sa, y.branch_id bb, y.shift sb, x.employee_id emp, public.app__chong_phut(x.branch_id, x.shift, y.branch_id, y.shift, 0) ph
          from public.fixed_schedule_entries x join public.fixed_schedule_entries y on y.employee_id = x.employee_id and y.weekday = x.weekday
          left join public.shifts s1 on s1.name = x.shift left join public.shifts s2 on s2.name = y.shift
         where (coalesce(s1.sort_order, 99), x.id) < (coalesce(s2.sort_order, 99), y.id)) c where ph > 0 group by 1, 2, 3, 4, 5) d order by 1, 7 desc loop
    cd := cd || format(E'\n  %s · %s %s + %s %s · chồng %s phút: %s cặp, %s người%s', r.loai, public.app__pc_bcode(r.ba), r.sa, public.app__pc_bcode(r.bb), r.sb, r.ph, r.cap, r.nguoi, case when r.tu is not null then format(' (%s → %s, từ hôm nay trở đi %s)', r.tu, r.den, r.toi) else '' end);
  end loop;
  select count(*), string_agg(coalesce(a.b, b.b) || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(b.so, '-'), E'\n') into n, kq from (select * from _so256 where lan = 1) a full join (select * from _so256 where lan = 2) b on b.b = a.b where a.so is distinct from b.so;
  raise exception 'REPORT>> so % số, đổi (phải 0): % % · ca có giờ hết trước giờ bắt đầu: % · cơ sở ngừng còn lịch từ hôm nay: % · dòng phạt nội quy nhớ lúc xong: % · đọc số % ms · nạp tệp % ms% % ',
    (select count(*) from _so256 where lan = 1), n, coalesce(E'\n' || kq, ''), (select count(*) from public.branch_shifts where public.app__hm_min(end_time) < public.app__hm_min(start_time)),
    (select count(*) from public.weekly_schedule_entries e join public.weeks w on w.id = e.week_id join public.branches b on b.id = e.branch_id where e.state = 'ĐÃ XẾP' and b.status <> 'Đang hoạt động' and w.start_date::date + e.weekday >= public.vn_now()::date),
    (select count(*) from public.pc_penalties where xong_at is not null), round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), E'\nCặp ca chồng giờ sẽ bị chặn từ nay (lịch đã xếp giữ nguyên):', case when cd = '' then ' không có' else cd end;
end $thu256$;
