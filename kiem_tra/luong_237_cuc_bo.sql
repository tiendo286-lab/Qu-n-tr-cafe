-- Bài thử cục bộ cho supabase/237_luong_phan_1.sql (CSDL thử có seed.sql, đã chạy tới 237). Tự hoàn tác: cả tệp chạy trong một giao dịch, khối DO cuối luôn raise; mỗi tình huống còn hoàn tác riêng (raise 'RB').
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', a.auth_user_id::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(p text) returns text language plpgsql as $$ begin execute p; return 'OK'; exception when others then return sqlerrm; end $$;
-- staff: [[mã người, nguồn, làm 1/0, giờ đến, giờ về, tiền mặt]]
create function pg_temp.phieu(br bigint, d text, sh text, st jsonb, ht boolean default false) returns bigint language plpgsql as $$ declare r bigint; x jsonb; begin
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, sh, 'dang_chot', (select id from public.accounts where login_name = 'chu')) returning id into r;
  for x in select * from jsonb_array_elements(st) loop insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, cash_paid) values (r, (x ->> 0)::bigint, x ->> 1, (x ->> 2)::int, x ->> 3, x ->> 4, (x ->> 5)::bigint); end loop;
  update public.shift_reports set status = 'hoan_thanh' where id = r;
  if ht then insert into public.shift_report_recon(report_id, data) values (r, public.app__recon_snapshot(r)); update public.shift_reports set recon_status = 'hoan_thanh' where id = r; end if;
  return r; end $$;
create function pg_temp.sua(r bigint, e bigint, p jsonb) returns jsonb language sql as $$ select coalesce(jsonb_agg(case when (s ->> 'employee_id')::bigint = e then s || p else s end), '[]') from jsonb_array_elements(public.app__ca_staff(r)) s $$;
create function pg_temp.bo(r bigint, e bigint) returns jsonb language sql as $$ select coalesce(jsonb_agg(s), '[]') from jsonb_array_elements(public.app__ca_staff(r)) s where (s ->> 'employee_id')::bigint <> e $$;
create function pg_temp.luu(r bigint, st jsonb) returns void language plpgsql as $$ begin
  if (select recon_status from public.shift_reports where id = r) = 'hoan_thanh' then perform public.app_ca_recon_direct(r, jsonb_build_object('staff', st), 'thử', array['nhan_su']); else perform public.app_ca_recon_save(r, jsonb_build_object('staff', st), 'thử'); end if; end $$;
create function pg_temp.bc(e bigint, k text, m text default '2026-11') returns numeric language plpgsql as $$ declare v text; begin
  select x ->> k into v from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') x where (x ->> 'employee_id')::bigint = e; return v::numeric; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create function pg_temp.todo(r bigint) returns text language sql as $$ select x ->> 'state' from jsonb_array_elements(public.app_cv_todo()) x where (x ->> 'id')::bigint = r $$;
create function pg_temp.it(ab bigint, rs text, hp bigint, x2 boolean, h numeric default null) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('absent_id', ab, 'reason', rs, 'helper_id', hp, 'x2', x2, 'hours', h)) $$;
create function pg_temp.gui(r bigint) returns jsonb language sql as $$ select coalesce(jsonb_agg(jsonb_build_object('absent_id', x -> 'absent_id', 'reason', x -> 'reason', 'helper_id', x -> 'helper_id', 'helper_name', x -> 'helper_name', 'hours', x -> 'hours', 'x2', x -> 'x2', 'note', x -> 'note')), '[]') from jsonb_array_elements(public.app_cv_get(r) -> 'rows') x $$;

DO $test$
declare A bigint; B bigint; E bigint[] := '{}'; i int; n int; r bigint; r2 bigint; d text := '2026-11-27'; ok text[] := '{}'; bad text[] := '{}'; t text; j jsonb; cid bigint; f bigint; v numeric; tin text; go numeric; hv bigint; q record;
  S jsonb; m text;
begin
  perform pg_temp.gio('2026-12-03 10:00:00');
  insert into public.branches(code, name, sort_order) values ('T237A', 'Thử A', 961) returning id into A; insert into public.branches(code, name, sort_order) values ('T237B', 'Thử B', 962) returning id into B;
  insert into public.shifts(code, name, color, sort_order) values ('F237', 'FULL TIME T237', '#999999', 99);
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select b.id, s.id, 1, w.a, w.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'), ('FULL TIME T237', '15:00', '23:00')) w(nn, a, b) join public.shifts s on s.name = w.nn cross join (values (A), (B)) b(id)
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  for i in 1 .. 9 loop insert into public.employees(code, name, rank, status) values ('T237_' || i, 'Người ' || i, 'Cấp 1', 'Đang làm') returning id into r; E := E || r; end loop;
  perform pg_temp.dn('chu');

  -- N2: duyệt xong rồi nhân sự đổi
  for i in 1 .. 2 loop begin
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'lich', 1, '06:45', '12:30')));
    perform public.app_cv_approve(r, pg_temp.it(E[1], (array['bo_ca', 'nho_ql'])[i], null, false), '');
    if pg_temp.bc(E[1], 'fine') + pg_temp.bc(E[1], 'deduct_hours') > 0 then ok := ok || ('N2 nền ' || i); else bad := bad || ('N2 nền ' || i); end if;
    if i = 2 then update public.shift_reports set recon_status = 'hoan_thanh' where id = r; end if;
    perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"worked":true,"time_in":"06:45","time_out":"12:30","absent_reason":null}'));
    if pg_temp.bc(E[1], 'fine') = 0 and pg_temp.bc(E[1], 'deduct_hours') = 0 and pg_temp.bc(E[1], 'hours') = 5.75 and pg_temp.todo(r) is null then ok := ok || ('N2 nghỉ → làm ' || i); else bad := bad || ('N2 nghỉ → làm ' || i); end if;
    select x into j from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'covers') x where (x ->> 'report_id')::bigint = r;
    if coalesce((j ->> 'fine')::numeric, 0) = 0 and coalesce((j ->> 'deduct_hours')::numeric, 0) = 0 and (j ->> 'nghi_tinh') = 'false' then ok := ok || ('N2 bảng nghỉ ' || i); else bad := bad || ('N2 bảng nghỉ ' || i); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2.' || i || ': ' || sqlerrm); end if; end; end loop;
  begin   -- bỏ người x2 khỏi ca
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '12:30', '17:30'), jsonb_build_array(E[3], 'ho_tro', 1, '12:30', '17:30')));
    r2 := pg_temp.phieu(A, '2026-11-26', 'Chiều', jsonb_build_array(jsonb_build_array(E[3], 'lich', 1, '12:30', '17:30')));
    perform public.app_cv_approve(r, pg_temp.it(null, 'thieu_lich', E[3], true), ''); v := pg_temp.bc(E[3], 'x2_hours');
    perform pg_temp.luu(r, pg_temp.bo(r, E[3]));
    if v = 5 and pg_temp.bc(E[3], 'x2_hours') = 0 then ok := ok || 'N2 bỏ khỏi ca: hết x2'::text; else bad := bad || ('N2 bỏ khỏi ca ' || v || '/' || pg_temp.bc(E[3], 'x2_hours')); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2 bỏ: ' || sqlerrm); end if; end;
  begin   -- hai người nghỉ, một người thành có làm: người kia giữ phạt, ca hiện lại
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[5], 'lich', 0, null, null), jsonb_build_array(E[6], 'lich', 0, null, null), jsonb_build_array(E[7], 'ho_tro', 1, '17:30', '23:00')));
    perform public.app_cv_approve(r, pg_temp.it(E[5], 'bo_ca', null, false) || pg_temp.it(E[6], 'bo_ca', E[7], true), '');
    perform pg_temp.luu(r, pg_temp.sua(r, E[5], '{"worked":true,"time_in":"17:30","time_out":"23:00"}'));
    if pg_temp.bc(E[5], 'fine') = 0 and pg_temp.bc(E[6], 'fine') = 200000 and pg_temp.bc(E[7], 'x2_hours') = 5.5 and pg_temp.todo(r) = 'lech' then ok := ok || 'N2 người khác giữ nguyên, ca hiện lại'::text; else bad := bad || ('N2 người khác ' || coalesce(pg_temp.todo(r), '-')); end if;
    perform public.app_cv_approve(r, (select jsonb_agg(x) from jsonb_array_elements(pg_temp.gui(r)) x where (x ->> 'absent_id')::bigint = E[6]), '');
    if pg_temp.todo(r) is null and pg_temp.bc(E[6], 'fine') = 200000 then ok := ok || 'N2 duyệt lại được'::text; else bad := bad || 'N2 duyệt lại'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2 khác: ' || sqlerrm); end if; end;
  begin   -- người trong lịch làm thay được x2, người nghỉ thành có làm: ca phải hiện lại dù không còn ai nghỉ
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'lich', 1, '06:45', '12:30')));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'bo_ca', E[2], true), '');
    perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"worked":true,"time_in":"06:45","time_out":"12:30"}'));
    if pg_temp.todo(r) = 'lech' and pg_temp.bc(E[1], 'fine') = 0 and pg_temp.bc(E[2], 'x2_hours') = 5.75 then ok := ok || 'N2 x2 còn treo: ca hiện lại'::text; else bad := bad || ('N2 x2 treo ' || coalesce(pg_temp.todo(r), '-')); end if;
    perform public.app_cv_approve(r, '[]', '');
    if pg_temp.todo(r) is null and pg_temp.bc(E[2], 'x2_hours') = 0 then ok := ok || 'N2 bỏ x2 treo'::text; else bad := bad || 'N2 bỏ x2 treo'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2 treo: ' || sqlerrm); end if; end;
  begin   -- mở lại phiếu
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '06:45', '12:30')));
    r2 := pg_temp.phieu(A, '2026-11-26', 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '06:45', '12:30'), jsonb_build_array(E[2], 'lich', 1, '06:45', '12:30')));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'bo_ca', E[2], true), '');
    perform public.app_ca_reopen(r);
    if pg_temp.bc(E[1], 'fine') = 0 and pg_temp.bc(E[2], 'x2_hours') = 0 then ok := ok || 'N2 đang mở lại: không cộng'::text; else bad := bad || 'N2 đang mở lại'::text; end if;
    update public.shift_report_staff set worked = 1, time_in = '06:45', time_out = '12:30' where report_id = r and employee_id = E[1]; delete from public.shift_report_staff where report_id = r and employee_id = E[2]; update public.shift_reports set status = 'hoan_thanh' where id = r;
    if pg_temp.bc(E[1], 'fine') = 0 and pg_temp.bc(E[2], 'x2_hours') = 0 then ok := ok || 'N2 chốt lại khác: không cộng'::text; else bad := bad || 'N2 chốt lại'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2 mở lại: ' || sqlerrm); end if; end;
  begin   -- Công của tôi
    update public.accounts set login_name = 't237nv', auth_user_id = md5('t237nv')::uuid, locked = 0 where employee_id = E[1];
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null)));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'bo_ca', null, false), '');
    perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"worked":true,"time_in":"06:45","time_out":"12:30"}'));
    perform pg_temp.dn('t237nv'); j := public.app_cong_mine('2026-11');
    if j -> 'covers' = '[]' then ok := ok || 'N2 Công của tôi'::text; else bad := bad || ('N2 Công của tôi ' || j::text); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N2 tôi: ' || sqlerrm); end if; end;
  perform pg_temp.dn('chu');

  -- N3: FULL TIME hai phiếu
  begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '15:00', '23:00')));
    r2 := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '15:00', '23:00')));
    select x ->> 'hours' into t from jsonb_array_elements(public.app_cv_get(r) -> 'people') x where (x ->> 'employee_id')::bigint = E[2];
    select x ->> 'hours' into m from jsonb_array_elements(public.app_cv_get(r2) -> 'people') x where (x ->> 'employee_id')::bigint = E[2];
    if t::numeric = 2.5 and m::numeric = 5.5 then ok := ok || 'N3 web điền sẵn 2,5 + 5,5'::text; else bad := bad || ('N3 điền sẵn ' || t || ' ' || m); end if;
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'tu_tim', E[2], true, 8), ''); perform public.app_cv_approve(r2, pg_temp.it(E[1], 'tu_tim', E[2], true, 8), '');
    if pg_temp.bc(E[2], 'x2_hours') = 8 and pg_temp.bc(E[2], 'hours') = 8 then ok := ok || 'N3 x2 = 8'::text; else bad := bad || ('N3 x2 ' || pg_temp.bc(E[2], 'x2_hours')); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N3: ' || sqlerrm); end if; end;

  -- C35: x2 theo giờ mới
  for q in select * from (values ('12:30', '17:30', null::numeric, '14:30', 2.0), ('12:30', '17:30', null, '18:30', 6), ('12:30', '17:30', 5, '18:30', 6), ('12:30', '17:30', 4, '17:00', 4), ('12:30', '17:30', 4, '14:30', 2), ('12:30', '17:30', 4, '18:30', 4), ('12:30', '17:30', 9, '17:30', 5)) z(a, b, go, moi, mong) loop begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, q.a, q.b)), true);
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'tu_tim', E[2], true, q.go), '');
    if q.moi <> q.b then perform pg_temp.luu(r, pg_temp.sua(r, E[2], jsonb_build_object('time_out', q.moi))); end if;
    if pg_temp.bc(E[2], 'x2_hours') = q.mong and public.app__cv_state(r) = 'da_duyet' then ok := ok || ('C35 ' || coalesce(q.go, 0) || '→' || q.mong); else bad := bad || ('C35 gõ ' || coalesce(q.go, 0) || ' sửa ' || q.moi || ' ra ' || pg_temp.bc(E[2], 'x2_hours')); end if;
    -- duyệt lại y nguyên những gì web đọc: không đổi ý; rồi sửa giờ về đủ 5
    perform public.app_cv_approve(r, pg_temp.gui(r), '');
    perform pg_temp.luu(r, pg_temp.sua(r, E[2], jsonb_build_object('time_out', '18:30')));
    if pg_temp.bc(E[2], 'x2_hours') = (case when q.go = 4 then 4 else 6 end) then ok := ok || ('C35 lưu lại giữ cách ' || q.mong); else bad := bad || ('C35 lưu lại gõ ' || coalesce(q.go, 0) || ' moi ' || q.moi || ' ra ' || pg_temp.bc(E[2], 'x2_hours')); end if;
    perform public.app_cv_save_one(r, pg_temp.it(E[1], 'ma_chay', E[2], true, q.go)); perform public.app_cv_approve(r, null, '');
    if pg_temp.bc(E[2], 'x2_hours') = (case when q.go = 4 then 4 when q.go = 5 then 5 else 6 end) then ok := ok || 'C35 lưu từng người'::text; else bad := bad || ('C35 lưu từng người ' || coalesce(q.go, 0) || ' ' || pg_temp.bc(E[2], 'x2_hours')); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C35: ' || sqlerrm); end if; end; end loop;
  begin   -- người làm thay ngoài hệ thống giữ giờ gõ
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null)));
    perform public.app_cv_approve(r, jsonb_build_array(jsonb_build_object('absent_id', E[1], 'reason', 'tu_tim', 'helper_name', 'Người lạ', 'hours', 3, 'x2', true)), '');
    select (x ->> 'hours') || (x ->> 'x2') into t from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'covers') x where (x ->> 'report_id')::bigint = r;
    if t = '3.00true' then ok := ok || 'C35 người ngoài hệ thống giữ 3 giờ'::text; else bad := bad || ('C35 ngoài hệ thống ' || t); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C35 ngoài: ' || sqlerrm); end if; end;
  begin   -- dữ liệu duyệt trước tệp 237: bằng giờ lúc duyệt = web điền, khác = gõ tay
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '12:30', '17:30')));
    r2 := pg_temp.phieu(A, '2026-11-26', 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '12:30', '17:30')));
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (r, E[1], 'tu_tim', E[2], 5, true, 0, 0), (r2, E[1], 'tu_tim', E[2], 4, true, 0, 0);
    insert into public.shift_cover_reviews(report_id, set_at, ok_at) values (r, '2026-12-01 10:00:00', '2026-12-01 10:00:00'), (r2, '2026-12-01 10:00:00', '2026-12-01 10:00:00');
    insert into public.shift_report_recon(report_id, data) values (r, public.app__recon_snapshot(r)), (r2, public.app__recon_snapshot(r2));
    perform pg_temp.luu(r, pg_temp.sua(r, E[2], '{"time_out":"18:30"}')); perform pg_temp.luu(r2, pg_temp.sua(r2, E[2], '{"time_out":"18:30"}'));
    execute 'update public.shift_covers set go_tay = null where report_id in (' || r || ',' || r2 || ')'; perform public.app__cv_go_tay_cu();
    if pg_temp.bc(E[2], 'x2_hours') = 10 then ok := ok || 'C35 dữ liệu cũ: 6 (web điền) + 4 (gõ tay)'::text; else bad := bad || ('C35 dữ liệu cũ ' || pg_temp.bc(E[2], 'x2_hours')); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C35 cũ: ' || sqlerrm); end if; end;

  -- C36: giữ khiếu nại, phần đã xử lý, số đã tha
  for i in 1 .. 3 loop begin
    update public.accounts set login_name = 't237nv', auth_user_id = md5('t237nv')::uuid, locked = 0 where employee_id = E[1];
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '17:30', '23:00'), jsonb_build_array(E[3], 'lich', 0, null, null)));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'nho_ql', E[2], true) || pg_temp.it(E[3], 'bo_ca', null, false), '');
    select id into cid from public.shift_covers where report_id = r and absent_id = E[1];
    perform pg_temp.dn('t237nv'); perform public.app_cv_complain(cid, 'em xin'); perform pg_temp.dn('chu');
    if i > 1 then perform public.app_cv_resolve(cid, null, 0, 'tha'); end if;
    j := pg_temp.gui(r); j := (select jsonb_agg(case when (x ->> 'absent_id')::bigint = E[3] then x || '{"reason":"ma_chay"}' else x end) from jsonb_array_elements(j) x);
    if i < 3 then perform public.app_cv_approve(r, j, ''); else perform public.app_cv_save(r, j); perform public.app_cv_approve(r, pg_temp.gui(r), ''); end if;
    select * into q from public.shift_covers where report_id = r and absent_id = E[1];
    if q.complaint_absent = 'em xin' and (i = 1 and q.resolved_at is null and q.deduct_hours = 5.5 or i > 1 and q.resolve_note = 'tha' and q.deduct_hours = 0 and q.resolved_at is not null) then ok := ok || ('C36 ' || i); else bad := bad || ('C36 ' || i || ' ' || to_jsonb(q)::text); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C36: ' || sqlerrm); end if; end; perform pg_temp.dn('chu'); end loop;
  begin   -- lý do đổi thì không mang khiếu nại, không mang số đã tha
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null)));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'nho_ql', null, false), ''); update public.shift_covers set complaint_absent = 'x' where report_id = r; perform public.app_cv_resolve((select id from public.shift_covers where report_id = r), null, 0, 'tha');
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'bo_ca', null, false), '');
    if (select complaint_absent is null and fine = 200000 from public.shift_covers where report_id = r) then ok := ok || 'C36 dòng đổi lý do: mới'::text; else bad := bad || 'C36 dòng đổi lý do'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C36 đổi: ' || sqlerrm); end if; end;

  -- C37: đổi cơ sở, vẫn đi làm
  for i in 0 .. 3 loop begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '12:30', '17:30'), jsonb_build_array(E[2], 'lich', 1, '12:30', '17:30')), i % 2 = 1); r2 := pg_temp.phieu(B, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[3], 'lich', 1, '12:30', '17:30')), i >= 2);
    t := pg_temp.loi(format('select public.app_cv_doi_lam(%L::jsonb, %L::jsonb, %L)', jsonb_build_array(jsonb_build_object('id', r2, 'staff', pg_temp.sua(r2, E[3], '{"worked":false,"time_in":null,"time_out":null,"absent_reason":"Đổi cơ sở sang A"}') || jsonb_build_array(jsonb_build_object('employee_id', E[1], 'source', 'ho_tro', 'worked', true, 'time_in', '12:30', 'time_out', '17:30'))),
      jsonb_build_object('id', r, 'staff', pg_temp.sua(r, E[1], '{"worked":false,"time_in":null,"time_out":null,"absent_reason":"Đổi cơ sở sang B"}') || jsonb_build_array(jsonb_build_object('employee_id', E[3], 'source', 'ho_tro', 'worked', true, 'time_in', '12:30', 'time_out', '17:30')))),
      jsonb_build_array(jsonb_build_object('id', r, 'employee_id', E[1]), jsonb_build_object('id', r2, 'employee_id', E[3])), 'đổi'));
    if t = 'OK' and pg_temp.bc(E[1], 'hours') = 5 and pg_temp.bc(E[3], 'hours') = 5 and pg_temp.bc(E[1], 'red') = 0 and cardinality(public.app__cv_chuyen(r)) = 2 then ok := ok || ('C37 đổi nhau ' || i); else bad := bad || ('C37 ' || i || ': ' || t); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C37.' || i || ': ' || sqlerrm); end if; end; end loop;
  for i in 1 .. 4 loop begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '12:30', '17:30', case when i = 2 then 50000 end)), true); r2 := pg_temp.phieu(B, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[3], 'lich', 1, '12:30', '17:30')), true);
    if i = 1 then perform pg_temp.phieu(B, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'ho_tro', 1, '17:30', '23:00')), true); end if;
    if i = 4 then perform pg_temp.dn('nv1'); end if;
    t := pg_temp.loi(format('select public.app_cv_doi_lam(%L::jsonb, %L::jsonb, %L)', jsonb_build_array(jsonb_build_object('id', r2, 'staff', public.app__ca_staff(r2) || jsonb_build_array(jsonb_build_object('employee_id', E[1], 'source', 'ho_tro', 'worked', true, 'time_in', '12:30', 'time_out', case when i = 1 then '19:30' else '17:30' end))),
      jsonb_build_object('id', r, 'staff', pg_temp.sua(r, E[1], '{"worked":false,"time_in":null,"time_out":null,"absent_reason":"Đổi cơ sở","cash_paid":null}'))), '[]', case when i = 3 then '' else 'đổi' end));
    perform pg_temp.dn('chu');
    if (i = 1 and t like '%trùng%' or i = 2 and t like '%tiền mặt%' or i = 3 and t like '%lý do%' or i = 4 and t <> 'OK') and (public.app__ca_staff(r2) -> 1) is null and (public.app__ca_staff(r) -> 0 ->> 'worked') = 'true' then ok := ok || ('C37 chặn ' || i); else bad := bad || ('C37 chặn ' || i || ': ' || t); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C37 chặn.' || i || ': ' || sqlerrm); end if; end; perform pg_temp.dn('chu'); end loop;

  -- C38: ca chờ kế toán sửa được riêng nhân sự
  begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '12:30', '17:30'), jsonb_build_array(E[2], 'ho_tro', 1, '12:30', '17:30', 70000)));
    update public.shift_reports set total_revenue = 100000, pos_cash = 100000, pos_transfer = 0, cash_counted = 100000, opening_cash = 0 where id = r;
    insert into public.shift_report_moves(report_id, kind, amount, note, exchange_key) values (r, 'tien_mat', -50000, 'đổi', md5('t237')::uuid), (r, 'chuyen_khoan', 50000, 'đổi', md5('t237')::uuid); perform public.app__ca_exchange_cats(r, (select id from public.accounts where login_name = 'chu'));
    create or replace function public.app__ca_kt_state(p_id bigint) returns jsonb language sql stable as $k$ select '{"need":true,"ready":false,"missing":["file Fabi"]}'::jsonb $k$;
    foreach m in array array['chu', 'qlt'] loop perform pg_temp.dn(m);
      t := pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r, pg_temp.sua(r, E[1], jsonb_build_object('time_out', case m when 'chu' then '16:30' else '16:00' end))));
      if t = 'OK' then ok := ok || ('C38 sửa giờ ' || m); else bad := bad || ('C38 ' || m || ': ' || t); end if; end loop;
    t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, %L)', r, '{"cash_counted":90000}', 'x')); if t like '%chờ kế toán%' then ok := ok || 'C38 sửa tiền vẫn chặn'::text; else bad := bad || ('C38 tiền: ' || t); end if;
    t := pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r, pg_temp.sua(r, E[2], '{"cash_paid":90000}'))); if t like '%chờ kế toán%' then ok := ok || 'C38 sửa lương tiền mặt vẫn chặn'::text; else bad := bad || ('C38 lương: ' || t); end if;
    t := pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r, pg_temp.sua(r, E[2], '{"worked":false}'))); if t like '%chờ kế toán%' then ok := ok || 'C38 bỏ người đã nhận tiền vẫn chặn'::text; else bad := bad || ('C38 bỏ người: ' || t); end if;
    perform pg_temp.dn('nv1'); t := pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r, pg_temp.sua(r, E[1], '{"time_out":"17:00"}'))); if t <> 'OK' then ok := ok || 'C38 nhân viên bị chặn'::text; else bad := bad || 'C38 nhân viên'::text; end if;
    perform pg_temp.dn('ql1'); t := pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r, pg_temp.sua(r, E[1], '{"time_out":"17:00"}'))); if t <> 'OK' then ok := ok || 'C38 quản lý không được giao quán bị chặn'::text; else bad := bad || 'C38 ql'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C38: ' || sqlerrm); end if; end;
  perform pg_temp.dn('chu');

  -- N5: ca đã có tiền mặt mãi là ca tiền mặt
  begin
    update public.employees set status = 'Ngừng làm', stopped_at = '2026-11-05 10:00:00' where id = E[4]; update public.employees set stopped_at = '2026-11-05 10:00:00' where id = E[4];
    r := pg_temp.phieu(A, '2026-11-10', 'Sáng', jsonb_build_array(jsonb_build_array(E[4], 'ho_tro', 1, '06:45', '12:30'), jsonb_build_array(E[1], 'lich', 0, null, null)));
    r2 := pg_temp.phieu(A, '2026-11-11', 'Sáng', jsonb_build_array(jsonb_build_array(E[4], 'ho_tro', 1, '06:45', '12:30', 120000))); perform pg_temp.phieu(A, '2026-11-12', 'Sáng', jsonb_build_array(jsonb_build_array(E[4], 'ho_tro', 1, '06:45', '12:30')));
    insert into public.fin_entries(branch_id, entry_date, kind, amount, note, created_by) values (A, '2026-11-10', 'chi', 150000, 'lương', (select id from public.accounts where login_name = 'chu')) returning id into f;
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'tu_tim', E[4], true), '');
    perform public.app_tm_ghep(0, 'so:' || f, jsonb_build_array(jsonb_build_object('report_id', r, 'employee_id', E[4], 'amount', 150000)), '[]');
    if pg_temp.bc(E[4], 'tm_ca') = 3 and pg_temp.bc(E[4], 'tm_x2_hours') = 5.75 then ok := ok || 'N5 nền'::text; else bad := bad || 'N5 nền'::text; end if;
    perform public.app_set_employee_status(E[4], 'Đang làm');
    if pg_temp.bc(E[4], 'tm_ca') = 2 and pg_temp.bc(E[4], 'tm_paid') = 270000 and pg_temp.bc(E[4], 'tm_x2_hours') = 5.75 then ok := ok || 'N5 đi làm lại'::text; else bad := bad || ('N5 đi làm lại ' || pg_temp.bc(E[4], 'tm_ca')); end if;
    perform public.app_set_employee_status(E[4], 'Ngừng làm');
    if pg_temp.bc(E[4], 'tm_ca') = 2 and pg_temp.bc(E[4], 'tm_paid') = 270000 then ok := ok || 'N5 ngừng lại'::text; else bad := bad || 'N5 ngừng lại'::text; end if;
    t := pg_temp.loi(format('select public.app_tm_bo(''hrm'', %s, %s, null, null, true)', r2, E[4])); if t like '%ô cũ%' then ok := ok || 'N5 ô cũ luôn thắng dấu HRM'::text; else bad := bad || ('N5 dấu HRM ' || t); end if;
    -- Ngừng làm vẫn hiện trên Bảng công
    if pg_temp.bc(E[4], 'hours') = 17.25 then ok := ok || 'N4 người Ngừng làm vẫn hiện Bảng công'::text; else bad := bad || 'N4 Ngừng làm mất khỏi Bảng công'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N5: ' || sqlerrm); end if; end;

  -- N4: không xoá người đã có dấu vết
  for i in 1 .. 10 loop begin
    insert into public.employees(code, name, rank, status) values ('T237_X', 'Người X', 'Cấp 1', 'Đang làm') returning id into hv;
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(case when i = 1 then hv else E[1] end, 'lich', 1, '17:30', '23:00')));
    if i = 2 then insert into public.shift_report_recon(report_id, data) values (r, public.app__recon_snapshot(r) || jsonb_build_object('staff', jsonb_build_array(jsonb_build_object('employee_id', hv, 'worked', true)))); end if;
    if i = 3 then insert into public.shift_covers(report_id, absent_id, reason, hours, x2, deduct_hours, fine) values (r, hv, 'ma_chay', 0, false, 0, 0); end if;
    if i = 4 then insert into public.shift_covers(report_id, helper_id, reason, hours, x2, deduct_hours, fine) values (r, hv, 'thieu_lich', 1, false, 0, 0); end if;
    if i = 5 then insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, amount) values (r, hv, 0, 'so:1', 1, 1); end if;
    if i = 6 then insert into public.pc_penalties(key, src, job, title, status, account_id, due_at) select 't237', 'viec', 1, 'x', 'cho', a.id, '2026-11-01' from public.accounts a where a.employee_id = hv; end if;
    if i = 7 then insert into public.eval_marks(employee_id, work_date, criterion, points, note) values (hv, '2026-11-01', 'PC001', 1, 'x'); end if;
    if i = 8 then insert into public.weeks(start_date, end_date) values ('2031-01-06', '2031-01-12') returning id into f; insert into public.schedule_published(week_id, employee_id, weekday, shift, branch_id, role, published_at) values (f, hv, 0, 'Sáng', A, 'Pha chế', '2026-11-01 08:00:00'); end if;
    if i = 9 then insert into public.cv_tra_tien_bo(kind, report_id, employee_id) values ('hrm', r, hv); end if;
    t := pg_temp.loi('select public.app_delete_employee(' || hv || ')');
    m := case when t = 'OK' then 'OK' else pg_temp.loi('delete from public.employees where id = ' || hv) end;
    if i < 10 and t = 'Người này đã có ca, hãy bấm Ngừng làm' and m = t or i = 10 and t = 'OK' then ok := ok || ('N4 xoá ' || i); else bad := bad || ('N4 xoá ' || i || ': ' || t || ' / ' || m); end if;
    if i < 10 and not exists (select 1 from public.employees where id = hv) then bad := bad || ('N4 mất hồ sơ ' || i); end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('N4.' || i || ': ' || sqlerrm); end if; end; end loop;

  -- C34: đổi / tắt giờ ca không đổi ngày đã qua
  for i in 1 .. 6 loop begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '15:00', '23:00'), jsonb_build_array(E[2], 'lich', 1, '12:30', '13:30'), jsonb_build_array(E[3], 'lich', 0, null, null))); r2 := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '15:00', '23:00')));
    v := pg_temp.bc(E[1], 'hours'); go := public.app__ca_gio_lich(r, E[3]);
    if v <> 8 then bad := bad || ('C34 nền ' || v); end if;
    if i = 1 then update public.branch_shifts set enabled = 0 where branch_id = A and shift_id = (select id from public.shifts where code = 'F237');
    elsif i = 2 then update public.branch_shifts set start_time = '13:30', end_time = '21:30' where branch_id = A and shift_id = (select id from public.shifts where code = 'F237');
    elsif i = 3 then update public.branch_shifts set start_time = '14:30' where branch_id = A and shift_id = (select id from public.shifts where name = 'Chiều');
    elsif i = 4 then delete from public.branch_shifts where branch_id = A and shift_id = (select id from public.shifts where code = 'F237');
    elsif i = 5 then update public.branch_shifts set enabled = 0 where branch_id = A and shift_id = (select id from public.shifts where code = 'F237'); update public.branch_shifts set enabled = 1, start_time = '10:00' where branch_id = A and shift_id = (select id from public.shifts where code = 'F237');
    else insert into public.shifts(code, name, color, sort_order) values ('G237', 'FULL TIME MỚI', '#999999', 98) returning id into f; insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order) values (A, f, 1, '12:30', '23:00', 9); end if;
    if pg_temp.bc(E[1], 'hours') = v and pg_temp.bc(E[1], 'red') = 0 and pg_temp.bc(E[2], 'red') = 0 and public.app__ca_gio_lich(r, E[3]) = go then ok := ok || ('C34 ngày cũ giữ ' || i); else bad := bad || ('C34 ' || i || ' ' || pg_temp.bc(E[1], 'hours') || ' ' || pg_temp.bc(E[1], 'red')); end if;
    -- từ hôm nay theo giờ mới
    if i < 3 then r := pg_temp.phieu(A, '2026-12-03', 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '15:00', '23:00'))); r2 := pg_temp.phieu(A, '2026-12-03', 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '15:00', '23:00')));
      if pg_temp.bc(E[1], 'hours', '2026-12') = 16 then ok := ok || ('C34 từ hôm nay ' || i); else bad := bad || ('C34 hôm nay ' || pg_temp.bc(E[1], 'hours', '2026-12')); end if; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C34.' || i || ': ' || sqlerrm); end if; end; end loop;

  -- Câu 4: khoá lương
  begin
    update public.accounts set login_name = 't237nv', auth_user_id = md5('t237nv')::uuid, locked = 0 where employee_id = E[1];
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 0, null, null), jsonb_build_array(E[2], 'ho_tro', 1, '17:30', '23:00'))); r2 := pg_temp.phieu(B, d, 'Tối', jsonb_build_array(jsonb_build_array(E[3], 'lich', 1, '17:30', '23:00')));
    perform public.app_cv_approve(r, pg_temp.it(E[1], 'nho_ql', E[2], true), ''); select id into cid from public.shift_covers where report_id = r; S := pg_temp.gui(r);
    perform pg_temp.gio('2026-12-05 23:59:00'); if pg_temp.loi(format('select public.app_cv_save(%s, %L)', r, S)) = 'OK' then ok := ok || 'K hết ngày 5 còn mở'::text; else bad := bad || 'K ngày 5'::text; end if; perform public.app_cv_approve(r, null, '');
    select id into cid from public.shift_covers where report_id = r;
    t := pg_temp.loi('select public.app_luong_mo(''2026-11'', ''sửa'')'); if t like '%chưa khoá%' then ok := ok || 'K chưa khoá thì không cần mở'::text; else bad := bad || ('K mở sớm ' || t); end if;
    perform pg_temp.gio('2026-12-06 00:00:01');
    foreach m in array array[format('select public.app_cv_approve(%s, %L, '''')', r, S), format('select public.app_cv_save(%s, %L)', r, S), format('select public.app_cv_save_one(%s, %L)', r, S -> 0), format('select public.app_cv_resolve(%s, null, 0, ''x'')', cid),
        format('select public.app_cv_approve_buoi(%L, ''Tối'', %L)', d, jsonb_build_array(jsonb_build_object('id', r, 'items', S))),
        format('select pg_temp.luu(%s, %L::jsonb)', r2, pg_temp.sua(r2, E[3], '{"time_out":"22:00"}')), format('select public.app_ca_recon_direct(%s, %L, ''x'', array[''nhan_su''])', r2, jsonb_build_object('staff', pg_temp.sua(r2, E[3], '{"time_out":"22:00"}'))),
        format('select public.app_ca_reopen(%s)', r2), format('delete from public.shift_reports where id = %s', r2), format('update public.shift_report_staff set time_out = ''20:00'' where report_id = %s', r2), format('update public.shift_covers set x2 = false where report_id = %s', r), format('delete from public.shift_cover_reviews where report_id = %s', r),
        format('select public.app_cv_doi_co_so(%s, %s, %s, null, ''x'', false)', r, E[1], r2), format('select public.app_cv_doi_lich(%s, %s, %s, %s, null, ''x'')', r, E[1], r2, E[3]), format('select public.app_cv_bo_dong_chuyen(%s)', cid),
        format('select public.app_cv_doi_lam(%L, ''[]'', ''x'')', jsonb_build_array(jsonb_build_object('id', r2, 'staff', pg_temp.sua(r2, E[3], '{"time_out":"22:00"}')))),
        format('select public.app_tm_bo(''hrm'', %s, %s, null, null, true)', r2, E[3]), format('insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, amount) values (%s, %s, 0, ''so:1'', 1, 1)', r2, E[3])] loop
      foreach tin in array array['chu', 'qlt'] loop perform pg_temp.dn(tin); t := pg_temp.loi(m);
        if t like '%đã khoá lương%' then ok := ok || ('K chặn ' || tin); else bad := bad || ('K ' || tin || ' ' || left(m, 60) || ' → ' || t); end if; end loop; end loop;
    perform pg_temp.dn('chu');
    if (public.app_cv_get(r) ->> 'open') = 'false' then ok := ok || 'K Chủ cũng thấy khoá'::text; else bad := bad || 'K open chủ'::text; end if;
    -- không chặn đối soát tiền, không chặn chốt ca muộn
    t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, %L)', r2, '{"cash_counted":90000}', 'x')); if t = 'OK' then ok := ok || 'K sửa tiền đối soát vẫn được'::text; else bad := bad || ('K tiền: ' || t); end if;
    t := pg_temp.loi(format('select pg_temp.phieu(%s, %L, ''Sáng'', %L)', A, d, jsonb_build_array(jsonb_build_array(E[5], 'lich', 1, '06:45', '12:30')))); if t = 'OK' then ok := ok || 'K chốt ca muộn vẫn được'::text; else bad := bad || ('K chốt ca: ' || t); end if;
    -- mở khoá
    foreach m in array array['qlt', 'ql1', 'nv1', 'kt'] loop perform pg_temp.dn(m); if pg_temp.loi('select public.app_luong_mo(''2026-11'', ''sửa'')') like '%Chỉ Chủ%' and pg_temp.loi('select public.app_luong_khoa(''2026-11'')') like '%Chỉ Chủ%' then ok := ok || ('K mở: ' || m || ' bị chặn'); else bad := bad || ('K mở ' || m); end if; end loop;
    perform pg_temp.dn('chu');
    if pg_temp.loi('select public.app_luong_mo(''2026-11'', ''  '')') like '%lý do%' then ok := ok || 'K mở bắt lý do'::text; else bad := bad || 'K lý do'::text; end if;
    perform public.app_luong_mo('2026-11', 'sửa giờ'); j := public.app_bang_cong('2026-11') -> 'khoa';
    if j ->> 'mo' = 'true' and j ->> 'ly_do' = 'sửa giờ' and j ->> 'qua_han' = 'true' and exists (select 1 from public.audit_log where action = 'luong_mo_khoa' and detail like '%sửa giờ%') then ok := ok || 'K mở: bảng công + LOG'::text; else bad := bad || ('K bảng công ' || coalesce(j::text, '-')); end if;
    if pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r2, pg_temp.sua(r2, E[3], '{"time_out":"22:00"}'))) = 'OK' and pg_temp.loi(format('select public.app_cv_save(%s, %L)', r, S)) = 'OK' then ok := ok || 'K mở xong sửa được'::text; else bad := bad || ('K mở xong: ' || pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r2, pg_temp.sua(r2, E[3], '{"time_out":"22:00"}')))); end if;
    perform pg_temp.gio('2027-02-20 10:00:00'); if pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r2, pg_temp.sua(r2, E[3], '{"time_out":"21:30"}'))) = 'OK' then ok := ok || 'K không tự khoá lại'::text; else bad := bad || 'K tự khoá'::text; end if;
    perform public.app_luong_khoa('2026-11');
    if pg_temp.loi(format('select pg_temp.luu(%s, %L::jsonb)', r2, pg_temp.sua(r2, E[3], '{"time_out":"21:00"}'))) like '%đã khoá lương%' and (public.app_bang_cong('2026-11') #>> '{khoa,mo}') = 'false' and exists (select 1 from public.audit_log where action = 'luong_khoa_lai') then ok := ok || 'K khoá lại'::text; else bad := bad || 'K khoá lại'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('K: ' || sqlerrm); end if; end;

  -- 1a: HRM bình thường có ô tiền mặt kiểu cũ thì vẫn qua HRM
  begin
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '06:45', '12:30', 90000)));
    if pg_temp.bc(E[1], 'tm_ca') = 0 and pg_temp.bc(E[1], 'tm_hours') = 0 then ok := ok || '1a HRM có ô cũ: qua HRM'::text; else bad := bad || '1a HRM ô cũ'::text; end if;
    select x -> 'thu_lai' into j from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'rows') x where (x ->> 'employee_id')::bigint = E[1];
    if jsonb_array_length(j) = 1 and j -> 0 ->> 'tien' = '90000' and (j -> 0 ->> 'report_id')::bigint = r and j -> 0 ->> 'shift' = 'Sáng' and j -> 0 ->> 'date' = d and j -> 0 ->> 'branch' = 'T237A' then ok := ok || '1a cần thu lại: đúng ca, đúng tiền'::text; else bad := bad || ('1a thu lại ' || coalesce(j::text, '-')); end if;
    perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"cash_paid":null}'));
    select x -> 'thu_lai' into j from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'rows') x where (x ->> 'employee_id')::bigint = E[1];
    if j = '[]' then ok := ok || '1a xoá ô thì hết'::text; else bad := bad || ('1a xoá ô ' || coalesce(j::text, '-')); end if;
    update public.employees set pay_cash = true where id = E[1]; perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"cash_paid":90000}')); delete from public.cv_tm_giu where employee_id = E[1]; alter table public.employees disable trigger user; update public.employees set pay_cash = false where id = E[1]; alter table public.employees enable trigger user;   -- tệp 241: nhân viên HRM không ghi mới được, dựng lại ô cũ
    update public.employees set is_outsider = true where id = E[8]; perform pg_temp.phieu(B, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[8], 'ho_tro', 1, '06:45', '12:30', 70000), jsonb_build_array(E[7], 'lich', 0, null, null, 60000)));
    perform pg_temp.phieu(B, '2026-10-30', 'Sáng', jsonb_build_array(jsonb_build_array(E[8], 'ho_tro', 1, '06:45', '12:30', 70000)));
    if (select bool_and(x -> 'thu_lai' = '[]') from jsonb_array_elements((public.app_bang_cong('2026-11') -> 'rows') || (public.app_bang_cong('2026-10') -> 'rows')) x where (x ->> 'employee_id')::bigint in (E[7], E[8])) then ok := ok || '1a người ngoài, người không làm, trước 11/2026: không nhãn'::text; else bad := bad || '1a nhãn nhầm'::text; end if;
    perform public.app_set_employee_status(E[1], 'Ngừng làm'); perform public.app_set_employee_status(E[1], 'Đang làm');
    if pg_temp.bc(E[1], 'tm_ca') = 0 then ok := ok || '1a ngừng rồi đi làm lại: vẫn HRM'::text; else bad := bad || '1a ngừng đi làm lại'::text; end if;
    update public.employees set pay_cash = true where id = E[2]; perform pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[2], 'lich', 1, '12:30', '17:30', 80000))); update public.employees set pay_cash = false where id = E[2];
    if pg_temp.bc(E[2], 'tm_ca') = 1 then ok := ok || '1a hồ sơ tiền mặt có ô cũ, tắt đi: vẫn tiền mặt'::text; else bad := bad || '1a pay_cash'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('1a: ' || sqlerrm); end if; end;
  -- 1b: tháng đã khoá không đổi theo hồ sơ, lịch tuần, phiếu chi
  begin
    update public.employees set pay_cash = true where id = E[2];
    r := pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '06:45', '12:30'), jsonb_build_array(E[2], 'lich', 1, '06:45', '12:30'), jsonb_build_array(E[4], 'ho_tro', 1, '06:45', '12:30'), jsonb_build_array(E[6], 'lich', 1, '06:45', '15:00')));
    -- lịch FULL TIME: hai phiếu nối giờ chỉ là một cặp khi có lịch
    insert into public.weeks(start_date, end_date) values ('2026-11-23', '2026-11-29') on conflict do nothing; select id into f from public.weeks where start_date = '2026-11-23';
    insert into public.weekly_schedule_entries(week_id, weekday, shift, employee_id, branch_id, role, state, base_status) values (f, 4, 'FULL TIME T237', E[7], A, 'Pha chế', 'ĐÃ XẾP', 'ĐÃ XẾP');
    perform pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[7], 'lich', 1, '15:00', '17:30'), jsonb_build_array(E[8], 'lich', 0, null, null))); perform pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[7], 'lich', 1, '17:30', '23:00')));
    update public.employees set status = 'Ngừng làm' where id = E[4]; update public.employees set stopped_at = '2026-11-05 10:00:00' where id = E[4];
    insert into public.fin_entries(branch_id, entry_date, kind, amount, note, created_by) values (A, d, 'chi', 150000, 'lương', (select id from public.accounts where login_name = 'chu')) returning id into cid;
    perform public.app_tm_ghep(0, 'so:' || cid, jsonb_build_array(jsonb_build_object('report_id', r, 'employee_id', E[4], 'amount', 150000)), '[]');
    perform pg_temp.gio('2026-12-06 08:00:00');
    S := (select jsonb_agg(x order by x ->> 'code') from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'rows') x where (x ->> 'employee_id')::bigint = any(E));
    if pg_temp.bc(E[7], 'shifts') = 1 and pg_temp.bc(E[4], 'tm_paid') = 150000 and pg_temp.bc(E[2], 'tm_ca') = 1 then ok := ok || '1b nền'::text; else bad := bad || ('1b nền ' || pg_temp.bc(E[7], 'shifts') || ' ' || pg_temp.bc(E[4], 'tm_paid') || ' ' || pg_temp.bc(E[2], 'tm_ca')); end if;
    for i in 1 .. 7 loop
      if i = 1 then update public.employees set pay_cash = true where id = E[1]; elsif i = 2 then update public.employees set pay_cash = false where id = E[2];
      elsif i = 3 then perform public.app_set_employee_status(E[4], 'Đang làm'); elsif i = 4 then perform public.app_set_employee_status(E[4], 'Ngừng làm');
      elsif i = 5 then delete from public.weekly_schedule_entries where week_id = f and employee_id = E[7]; elsif i = 6 then update public.fin_entries set amount = 99000 where id = cid; else delete from public.fin_entries where id = cid; end if;
      j := (select jsonb_agg(x order by x ->> 'code') from jsonb_array_elements(public.app_bang_cong('2026-11') -> 'rows') x where (x ->> 'employee_id')::bigint = any(E));
      if (select jsonb_agg(x - 'pay_cash' - 'status') from jsonb_array_elements(j) x) = (select jsonb_agg(x - 'pay_cash' - 'status') from jsonb_array_elements(S) x) then ok := ok || ('1b giữ ' || i); else bad := bad || ('1b đổi ' || i); end if;
    end loop;
    -- tháng sau theo hồ sơ mới
    perform pg_temp.phieu(A, '2026-12-06', 'Sáng', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '06:45', '12:30'), jsonb_build_array(E[2], 'lich', 1, '06:45', '12:30')));
    if pg_temp.bc(E[1], 'tm_ca', '2026-12') = 1 and pg_temp.bc(E[2], 'tm_ca', '2026-12') = 0 then ok := ok || '1b tháng sau theo hồ sơ mới'::text; else bad := bad || '1b tháng sau'::text; end if;
    -- Chủ mở khoá: không tự đổi người nào; sửa hồ sơ trong lúc mở thì theo hồ sơ mới; khoá lại thì giữ
    perform public.app_luong_mo('2026-11', 'thử');
    if pg_temp.bc(E[2], 'tm_ca') = 1 and pg_temp.bc(E[1], 'tm_ca') = 0 and pg_temp.bc(E[7], 'shifts') = 1 then ok := ok || '1b mở khoá không tự đổi'::text; else bad := bad || '1b mở khoá tự đổi'::text; end if;
    update public.employees set pay_cash = true where id = E[2]; update public.employees set pay_cash = false where id = E[2];
    if pg_temp.bc(E[2], 'tm_ca') = 0 and pg_temp.bc(E[1], 'tm_ca') = 0 then ok := ok || '1b sửa hồ sơ lúc mở: theo hồ sơ mới'::text; else bad := bad || '1b sửa lúc mở'::text; end if;
    perform public.app_luong_khoa('2026-11'); update public.employees set pay_cash = true where id = E[2];
    if pg_temp.bc(E[2], 'tm_ca') = 0 then ok := ok || '1b khoá lại giữ kết quả mới'::text; else bad := bad || '1b khoá lại'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('1b: ' || sqlerrm); end if; end;
  -- 1c: phiếu mở lại trước khi khoá vẫn gửi được, Chủ được báo
  begin
    r := pg_temp.phieu(A, d, 'Tối', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '17:30', '23:00'))); r2 := pg_temp.phieu(B, d, 'Tối', jsonb_build_array(jsonb_build_array(E[2], 'lich', 1, '17:30', '23:00')));
    perform public.app_ca_reopen(r); perform pg_temp.gio('2026-12-06 08:00:00'); select count(*) into n from public.notifications;
    t := pg_temp.loi(format('update public.shift_report_staff set time_out = ''22:00'' where report_id = %s', r)); m := pg_temp.loi(format('update public.shift_reports set status = ''hoan_thanh'' where id = %s', r));
    if t = 'OK' and m = 'OK' and pg_temp.bc(E[1], 'hours') = 4.5 then ok := ok || '1c làm nốt, gửi được'::text; else bad := bad || ('1c ' || t || m); end if;
    if (select count(*) from public.notifications x join public.accounts a on a.id = x.account_id where a.system_role = 'chu' and x.title like '%đã khoá lương%') >= 1 then ok := ok || '1c Chủ được báo'::text; else bad := bad || '1c không báo'::text; end if;
    perform pg_temp.phieu(A, d, 'Sáng', jsonb_build_array(jsonb_build_array(E[5], 'lich', 1, '06:45', '12:30')));
    if (select count(*) from public.notifications x where x.title like '%đã khoá lương%') = (select count(*) from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0) then ok := ok || '1c chốt ca thường không báo'::text; else bad := bad || '1c báo thừa'::text; end if;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('1c: ' || sqlerrm); end if; end;
  -- C38 soát riêng hai cửa: không cột tiền nào sửa được
  perform pg_temp.dn('chu');
  begin
    r := pg_temp.phieu(A, d, 'Chiều', jsonb_build_array(jsonb_build_array(E[1], 'lich', 1, '12:30', '17:30'), jsonb_build_array(E[2], 'ho_tro', 1, '12:30', '17:30', 70000)));
    update public.shift_reports set total_revenue = 100000, pos_cash = 100000, pos_transfer = 0, reported_transfer = 0, cash_counted = 100000, opening_cash = 0, cups = 5, ipos_opening = 0, pos_debt = 0, pos_diff = 0, rev_start = '2026-11-27 12:30', rev_end = '2026-11-27 17:30', goods_status = 'khong', goods_note = 'x' where id = r;
    insert into public.shift_report_moves(report_id, kind, amount, note, exchange_key) values (r, 'tien_mat', -50000, 'đổi', md5('t237')::uuid), (r, 'chuyen_khoan', 50000, 'đổi', md5('t237')::uuid), (r, 'tien_mat', -20000, 'đá', null); perform public.app__ca_exchange_cats(r, (select id from public.accounts where login_name = 'chu'));
    create or replace function public.app__ca_kt_state(p_id bigint) returns jsonb language sql stable as $k$ select '{"need":true,"ready":false,"missing":["file Fabi"]}'::jsonb $k$;
    for i in 1 .. 2 loop   -- 1: chưa có bản đối soát · 2: đã lưu nhân sự một lần (cửa đã mở trong cùng giao dịch)
      S := public.app__ca_eff(r) - 'staff';
      foreach m in array public.app__recon_fields() loop continue when m = 'staff';
        j := case when m = 'moves' then '[{"kind":"tien_mat","amount":-1,"note":"x"}]' when m = 'goods' then '[{"item":"x","qty":"1"}]' when m = 'goods_status' then '"du"' when m = 'goods_note' then '"khác"' when m in ('rev_start', 'rev_end') then '"2026-11-27 13:00"' else '777' end::jsonb;
        t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, ''x'')', r, jsonb_build_object(m, j, 'staff', pg_temp.sua(r, E[1], '{"time_out":"15:15"}'))));
        if t <> 'OK' and public.app__ca_eff(r) - 'staff' = S then ok := ok || ('C38 ' || i || ' ' || m); else bad := bad || ('C38 LỌT ' || i || ' ' || m || ': ' || t); end if;
        t := pg_temp.loi(format('update public.shift_report_recon set data = jsonb_set(data, ''{%s}'', %L) where report_id = %s', m, j, r));
        if i = 1 or (t <> 'OK' and public.app__ca_eff(r) - 'staff' = S) then ok := ok || ('C38 bảng ' || i || ' ' || m); else bad := bad || ('C38 LỌT bảng ' || m); end if;
        if i = 2 then t := pg_temp.loi(format('update public.shift_report_recon set data = jsonb_set(data, ''{%s}'', ''null'') where report_id = %s', m, r)); if t <> 'OK' then ok := ok || ('C38 null ' || m); else bad := bad || ('C38 LỌT null ' || m); end if; end if;
      end loop;
      foreach m in array array['{"cash_paid":1}', '{"cash_paid":null}', '{"worked":false}', '{"cash_paid":70001}'] loop
        t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, ''x'')', r, jsonb_build_object('staff', pg_temp.sua(r, E[2], m::jsonb)))); if t <> 'OK' then ok := ok || ('C38 lương ' || m); else bad := bad || ('C38 LỌT lương ' || m); end if; end loop;
      t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, ''x'')', r, jsonb_build_object('staff', pg_temp.bo(r, E[2])))); if t <> 'OK' then ok := ok || 'C38 bỏ người có lương'::text; else bad := bad || 'C38 LỌT bỏ người có lương'::text; end if;
      t := pg_temp.loi(format('select public.app_ca_recon_save(%s, %L, ''x'')', r, jsonb_build_object('staff', pg_temp.sua(r, E[1], '{"cash_paid":30000}')))); if t <> 'OK' then ok := ok || 'C38 thêm lương'::text; else bad := bad || 'C38 LỌT thêm lương'::text; end if;
      if i = 1 then perform pg_temp.luu(r, pg_temp.sua(r, E[1], '{"time_out":"16:30"}')); end if;
      -- bảng dấu thu chi, nhật ký, kết quả tiền
      foreach m in array array['update public.fin_move_cats set excluded = 0 where report_id = %s', 'update public.fin_move_cats set checked = 0 where report_id = %s', 'update public.fin_move_cats set employee_id = 1 where report_id = %s', 'update public.fin_move_cats set mkey = ''zz'' where report_id = %s and mkey = (select min(mkey) from public.fin_move_cats where report_id = %1$s)', 'delete from public.fin_move_cats where report_id = %s',
          'insert into public.fin_move_cats(report_id, mkey, excluded, checked) values (%s, ''moi'', 1, 1)', 'insert into public.shift_recon_log(report_id, action, field) values (%s, ''sua'', ''cash_counted'')', 'update public.shift_recon_log set field = ''cash_counted'' where report_id = %s', 'delete from public.shift_recon_log where report_id = %s',
          'insert into public.shift_report_checks(report_id, item, checked_at) values (%s, ''tien_mat'', ''x'')', 'insert into public.shift_report_results(report_id, item, result, amount) values (%s, ''tien_mat'', ''khop'', 0)'] loop
        t := pg_temp.loi(format(m, r)); if t like '%chờ kế toán%' then ok := ok || ('C38 cửa ' || left(m, 30)); else bad := bad || ('C38 cửa ' || m || ': ' || t); end if; end loop;
    end loop;
    raise exception 'RB'; exception when others then if sqlerrm <> 'RB' then bad := bad || ('C38 soát: ' || sqlerrm); end if; end;

  -- quyền gọi hàm / bảng
  select string_agg(p.oid::regprocedure::text, ', ') into t from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__cv_tinh', 'app__cv_go_tay_cu', 'app__bs_ngay', 'app__luong_chan', 'app__emp_co_dau_vet', 'app__shift_overlap_ngay', 'app__cv_giu', 'app__luong_chot', 'app__luong_chot_ca', 'app__luong_chot_trg', 'app__tm_giu_trg', 'app__luong_mo_lich_trg', 'app__luong_gui_trg') and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'));
  select string_agg(p.oid::regprocedure::text, ', ') into m from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_cv_doi_lam', 'app_luong_mo', 'app_luong_khoa') and (has_function_privilege('anon', p.oid, 'execute') or not has_function_privilege('authenticated', p.oid, 'execute'));
  if t is null and m is null and coalesce(not has_table_privilege('authenticated', to_regclass('public.branch_shifts_cu'), 'select') and not has_table_privilege('authenticated', to_regclass('public.luong_mo_khoa'), 'select') and not has_table_privilege('authenticated', to_regclass('public.luong_chot_ca'), 'select') and not has_table_privilege('authenticated', to_regclass('public.cv_tm_giu'), 'select'), false) then ok := ok || 'quyền hàm và bảng'::text; else bad := bad || ('quyền ' || coalesce(t, '') || coalesce(m, '')); end if;
  raise exception 'REPORT>> % %/% · hỏng: % · đạt: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(bad, ' | '), array_to_string(ok, ' · ');
end $test$;
