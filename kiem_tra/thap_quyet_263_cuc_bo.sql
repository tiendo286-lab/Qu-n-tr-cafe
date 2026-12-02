-- Bài thử cục bộ cho supabase/263_thap_quyet_luong.sql (CSDL thử có seed.sql, đã chạy tới 263). Dữ liệu giả, tự hoàn tác, cuối luôn REPORT>>.
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
do $thu$
declare chu public.accounts; qlt public.accounts; ql public.accounts; nv public.accounts; kt public.accounts;
  w bigint; br bigint; br2 bigint; e1 bigint; e2 bigint; e3 bigint; rid bigint; pr bigint; pr2 bigint; mk text; t bigint; m bigint; n int; s text; j jsonb; o jsonb;
  d text := to_char(public.vn_now(), 'YYYY-MM-DD'); thang text := to_char(public.vn_now(), 'YYYY-MM');
begin
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  select * into ql from public.accounts where login_name = 'ql1'; select * into nv from public.accounts where login_name = 'nv6'; select * into kt from public.accounts where login_name = 'kt';
  insert into public.branches(code, name, sort_order, status) values ('T263A', 'Cơ sở thử 263 A', 990, 'Đang hoạt động') returning id into br;
  insert into public.branches(code, name, sort_order, status) values ('T263B', 'Cơ sở thử 263 B', 991, 'Đang hoạt động') returning id into br2;
  insert into public.employees(code, name, rank, status, pay_cash) values ('T263E1', 'Thử một', 'Cấp 1', 'Đang làm', true) returning id into e1;
  insert into public.employees(code, name, rank, status) values ('T263E2', 'Thử hai', 'Cấp 1', 'Đang làm') returning id into e2;
  insert into public.employees(code, name, rank, status) values ('T263E3', 'Thử ba (cơ sở B)', 'Cấp 1', 'Đang làm') returning id into e3;
  insert into public.employee_branches(employee_id, branch_id) values (e1, br), (e2, br), (e3, br2);

  -- ===== a5.31: xoá dữ liệu tuần lưu một bản, khôi phục lại được
  insert into public.weeks(start_date, end_date) values ('2027-05-03', '2027-05-09') returning id into w;
  insert into public.order_entries(week_id, employee_id, weekday, shift, status) values (w, e1, 0, 'Sáng', 'Đi làm được'), (w, e2, 1, 'Chiều', 'Nghỉ');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_delete_week_orders(%s)', w)), 'OK', 'a5.31 xoá dữ liệu tuần');
  perform pg_temp.la((select count(*) from public.order_snapshots where week_id = w)::text, '1', 'a5.31 có một bản lưu');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_order_restore(%s)', w)), 'OK', 'a5.31 khôi phục');
  perform pg_temp.la((select count(*) from public.order_entries where week_id = w)::text, '2', 'a5.31 khôi phục đủ 2 ô');
  delete from public.order_entries where week_id = w;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_delete_week_orders(%s)', w)), 'OK', 'a5.31 tuần trống: xoá được');
  perform pg_temp.la((select count(*) from public.order_snapshots where week_id = w)::text, '0', 'a5.31 tuần trống: không lưu bản rỗng');
  -- a5.31 (anh Tiến 02/12): Xóa lịch tuần lưu một bản, Khôi phục lấy lại
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, slot) values (w, e1, 0, 'Sáng', 'ĐI LÀM ĐƯỢC', 'ĐÃ XẾP', br, 'Pha chế', 1), (w, e2, 1, 'Chiều', 'ĐI LÀM ĐƯỢC', 'ĐÃ XẾP', br, 'Pha chế', 1);
  insert into public.schedule_closures(week_id, status) values (w, 'ĐANG XẾP');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_clear_schedule(%s)', w)), 'OK', 'a5.31 xoá lịch tuần');
  perform pg_temp.la((select count(*) from public.schedule_backups where week_id = w)::text || ' bản · ' || (select count(*) from public.weekly_schedule_entries where week_id = w) || ' ca', '1 bản · 0 ca', 'a5.31 xoá lịch tuần: có bản lưu, lịch đã xoá');
  perform pg_temp.la(pg_temp.loi('nv6', format('select public.app_schedule_restore(%s)', w)), '%quyền%', 'a5.31 nhân viên không khôi phục được');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_schedule_restore(%s)', w)), 'OK', 'a5.31 khôi phục lịch tuần');
  perform pg_temp.la((select count(*) from public.weekly_schedule_entries where week_id = w and state = 'ĐÃ XẾP')::text || ' ca · ' || coalesce((select status from public.schedule_closures where week_id = w), '-'), '2 ca · ĐANG XẾP', 'a5.31 khôi phục đủ ca và trạng thái');
  perform pg_temp.dn('chu'); perform pg_temp.la(public.app_schedule_restore(w) ->> 'ok', 'false', 'a5.31 khôi phục lần hai: không còn bản');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_clear_schedule(%s)', w)), 'OK', 'a5.31 xoá lại');
  insert into public.schedule_closures(week_id, status) values (w, 'ĐANG XẾP');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_schedule_restore(%s)', w)), 'Tuần này đã bắt đầu xếp lại%', 'a5.31 đã bắt đầu xếp lại: không khôi phục đè');
  delete from public.schedule_closures where week_id = w;

  -- ===== a5b.4: web ghi thẳng định biên / giờ ca / lịch cố định → mỗi lệnh một dòng LOG; hàm máy chủ không ghi trùng
  grant usage on schema public to authenticated;
  grant select, insert, update, delete on public.staffing_requirements, public.branch_shifts, public.fixed_schedule_entries, public.fixed_schedule_members to authenticated;
  grant select on public.branches, public.shifts, public.employees to authenticated;
  insert into public.work_roles(name) values ('Pha chế') on conflict do nothing;
  perform pg_temp.dn('chu'); select coalesce(max(id), 0) into n from public.audit_log;
  perform set_config('role', 'authenticated', true);
  insert into public.staffing_requirements(branch_id, weekday, shift, role, required_count) values (br, 0, 'Sáng', 'Pha chế', 2)
    on conflict (branch_id, weekday, shift, role) do update set required_count = excluded.required_count;
  insert into public.staffing_requirements(branch_id, weekday, shift, role, required_count) values (br, 0, 'Sáng', 'Pha chế', 3)
    on conflict (branch_id, weekday, shift, role) do update set required_count = excluded.required_count;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order) select br, s.id, 1, '06:30', '12:30', 1 from public.shifts s where s.name = 'Sáng'
    on conflict (branch_id, shift_id) do update set start_time = excluded.start_time, end_time = excluded.end_time, enabled = excluded.enabled;
  update public.branch_shifts set end_time = '13:00' where branch_id = br;
  insert into public.fixed_schedule_entries(employee_id, weekday, shift, branch_id, role) values (e1, 2, 'Sáng', br, 'Pha chế')
    on conflict (employee_id, weekday, shift) do update set branch_id = excluded.branch_id, role = excluded.role;
  delete from public.fixed_schedule_entries where employee_id = e1 and weekday = 2;
  perform set_config('role', 'postgres', true);
  perform pg_temp.la((select string_agg(action, ',' order by id) from public.audit_log where id > n), 'sua_dinh_bien,sua_dinh_bien,sua_gio_ca,sua_gio_ca,sua_lich_co_dinh,sua_lich_co_dinh', 'a5b.4 mỗi lệnh một dòng LOG');
  perform pg_temp.la((select detail from public.audit_log where action = 'sua_dinh_bien' order by id desc limit 1), '%T2 Sáng Pha chế: 2 → 3%', 'a5b.4 LOG định biên ghi số cũ → mới');
  perform pg_temp.la((select detail from public.audit_log where action = 'sua_gio_ca' order by id desc limit 1), '%06:30–12:30 → bật 06:30–13:00%', 'a5b.4 LOG giờ ca cũ → mới');
  select count(*) into n from public.audit_log;
  insert into public.fixed_schedule_entries(employee_id, weekday, shift, branch_id, role) values (e1, 3, 'Sáng', br, 'Pha chế'), (e1, 4, 'Sáng', br, 'Pha chế');   -- máy chủ ghi (không phải web): không LOG
  perform pg_temp.la((select count(*) from public.audit_log)::text, n::text, 'a5b.4 hàm máy chủ ghi: không thêm LOG trùng');
  insert into public.fixed_schedule_members(employee_id) values (e1) on conflict do nothing;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fixed_remove(%s)', e1)), 'OK', 'a5b.4 xoá khỏi lịch cố định bằng một lệnh');
  perform pg_temp.la((select count(*) from public.audit_log)::text || ' ' || (select detail from public.audit_log order by id desc limit 1), (n + 1) || ' T263E1%bỏ 2 ô', 'a5b.4 xoá người: đúng một dòng LOG');
  perform pg_temp.la(pg_temp.loi('nv6', format('select public.app_fixed_remove(%s)', e1)), '%quyền%', 'a5b.4 nhân viên không xoá được');

  -- ===== ca thử cho phần lương
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (rid, e2, 'lich', 0, 'Nghỉ thử');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rid, qlt.employee_id, 'ho_tro', 1, '06:30', '12:30');
  j := jsonb_build_array(jsonb_build_object('absent_id', e2, 'reason', 'nho_ql', 'helper_id', qlt.employee_id, 'hours', 6, 'x2', true));
  -- a6.21: Quản lý tổng không tự duyệt x2 cho chính mình
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_approve(%s, %L::jsonb, null)', rid, j)), '%x2 cho chính bạn%', 'a6.21 QLT tự duyệt x2 cho mình: chặn');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_save(%s, %L::jsonb)', rid, j)), 'OK', 'a6.21 QLT lưu (không duyệt) được');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_approve(%s, null, null)', rid)), 'OK', 'a6.21 Chủ duyệt được');
  perform pg_temp.la(public.app__cv_state(rid), 'da_duyet', 'a6.21 ca đã duyệt');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_approve(%s, null, ''duyệt lại'')', rid)), 'OK', 'a6.21 dòng x2 Chủ đã duyệt, không đổi: QLT duyệt lại được');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_resolve((select id from public.shift_covers where report_id = %s limit 1), true, null, null, null)', rid)), 'OK', 'a6.21 khiếu nại: x2 đã bật sẵn thì giữ được');
  update public.shift_covers set x2 = false where report_id = rid;
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_cv_resolve((select id from public.shift_covers where report_id = %s limit 1), true, null, null, null)', rid)), 'Không tự bật x2%', 'a6.21 khiếu nại: QLT tự bật x2 cho mình: chặn');
  update public.shift_covers set x2 = true where report_id = rid;
  -- a6b.5: tháng đã CHỐT của cơ sở → khoá cả Chủ
  insert into public.fin_month_closes(branch_id, month, closed_by) values (br, thang, chu.id);
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_save(%s, %L::jsonb)', rid, jsonb_set(j, '{0,note}', '"sửa"'))), '%đã CHỐT%', 'a6b.5 tháng đã chốt: Chủ phân loại lại bị chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_approve(%s, null, null)', rid)), '%đã CHỐT%', 'a6b.5 tháng đã chốt: duyệt bị chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_resolve((select id from public.shift_covers where report_id = %s limit 1), false, 0, null, null)', rid)), '%đã CHỐT%', 'a6b.5 tháng đã chốt: khiếu nại đổi x2 / trừ bị chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_save_one(%s, %L::jsonb)', rid, j -> 0)), '%đã CHỐT%', 'a6b.5 tháng đã chốt: lưu một người bị chặn');
  delete from public.fin_month_closes where branch_id = br and month = thang;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_cv_approve(%s, null, null)', rid)), 'OK', 'a6b.5 mở lại tháng: sửa được');

  -- ===== a6.22 + a6.23: trả tiền mặt cũ + ghép phiếu chi cộng lại; xoá phiếu giống hệt thì dòng ghép không nhận nhầm
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, d, 'Chiều', 'hoan_thanh', chu.id) returning id into pr;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (pr, e1, 'lich', 1, '12:30', '18:00'), (pr, e2, 'lich', 1, '12:30', '18:00');
  insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (pr, 'tien_mat', -120000, 'Lương', 1), (pr, 'tien_mat', -120000, 'Lương', 2), (pr, 'tien_mat', -100000, 'Lương kiểu cũ', 3);
  select mkey into mk from public.app__tc_moves_x(br, d, d) where report_id = pr and ord = 1;
  insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, pay_note, pay_kind, amount, by_account) values (pr, e1, pr, mk, 120000, 'Lương', 'tien_mat', 120000, chu.id);
  insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, pay_note, pay_kind, amount, by_account)
    select pr, e2, pr, x.mkey, 120000, 'Lương', 'tien_mat', 120000, chu.id from public.app__tc_moves_x(br, d, d) x where x.report_id = pr and x.ord = 2;
  insert into public.fin_move_cats(report_id, mkey, employee_id) select pr, x.mkey, e1 from public.app__tc_moves_x(br, d, d) x where x.report_id = pr and x.ord = 3;
  perform pg_temp.dn('chu'); o := (select x from jsonb_array_elements(public.app_bang_cong(thang) -> 'rows') x where (x ->> 'employee_id')::bigint = e1);
  perform pg_temp.la((o ->> 'cash_paid') || ' / ' || (o ->> 'tm_paid') || ' / ' || (o ->> 'da_tra'), '100000 / 120000 / 220000', 'a6.22 trả kiểu cũ 100k + ghép 120k = 220k');
  begin perform pg_temp.dn('kt'); o := (select x from jsonb_array_elements(public.app_bang_cong(thang) -> 'rows') x where (x ->> 'employee_id')::bigint = e1); s := coalesce(o ->> 'da_tra', 'ẩn');
  exception when others then s := 'ẩn (không vào được Bảng công)'; end;
  perform pg_temp.la(s, 'ẩn%', 'a6.22 số tiền chỉ Chủ / QLT thấy');
  -- a6.23: xoá phiếu thứ nhất (giống hệt phiếu thứ hai)
  delete from public.shift_report_moves where report_id = pr and sort_order = 1;
  insert into public.stc_edits(branch_id, kind, ref, action, by_account) values (br, 'move', 'm:' || pr || ':' || mk, 'xoa', chu.id);
  perform pg_temp.la((select string_agg(e.code || '=' || c.con, ',' order by e.code) from public.app__tm_ct(d, d) c join public.employees e on e.id = c.employee_id where c.pay_report_id = pr),
    'T263E1=false,T263E2=true', 'a6.23 xoá phiếu của người 1: người 1 thôi hiệu lực, người 2 vẫn đúng');

  -- ===== a6.24, a6.26, a8.24: đọc mã
  perform pg_temp.la(case when pg_get_functiondef('public.app__tm_dien(text,text)'::regprocedure) like '%app__gio_ngay%' then 'co' end, 'co', 'a6.24 giờ trả tiền mặt dùng giờ tính thật');
  perform pg_temp.la(case when pg_get_functiondef('public.app_cv_todo()'::regprocedure) like '%- 60%' or pg_get_functiondef('public.app__duyet_counts(boolean)'::regprocedure) like '%- 60%' then 'con' else 'het' end, 'het', 'a6.26 bỏ giới hạn 60 ngày');
  update public.shift_cover_reviews set ok_at = null, ok_by = null where report_id = rid;
  update public.shift_reports set work_date = to_char(public.vn_now()::date - 90, 'YYYY-MM-DD') where id = rid;
  perform pg_temp.dn('chu'); perform pg_temp.la(case when public.app_cv_todo()::text like '%"id": ' || rid || ',%' then 'co' end, 'co', 'a6.26 ca chờ duyệt 90 ngày vẫn ở Cần duyệt');
  perform pg_temp.la(case when pg_get_functiondef('public.app__cv_tick()'::regprocedure) like '%cancelled_at is null and cv_kind is not null%' then 'co' end, 'co', 'a8.24 bỏ nhắc 0 giờ việc giao');

  -- ===== a6.28: tháng sai định dạng
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_bang_cong(''2026-13'')'), 'Tháng không hợp lệ%', 'a6.28 Bảng công tháng 13');
  perform pg_temp.la(pg_temp.loi('nv6', 'select public.app_cong_mine(''2026-13'')'), 'Tháng không hợp lệ%', 'a6.28 Công của tôi tháng 13');
  perform pg_temp.la(pg_temp.loi('nv6', 'select public.app_cong_mine(''2026-11'')'), 'OK', 'a6.28 tháng đúng vẫn chạy');

  -- ===== a6b.8: chờ phạt — việc đã huỷ hiện rõ
  insert into public.tasks(kind, content, branch_id, assignee_id, giver_id, created_by, status, due_date, cancelled_at) values ('viec', 'Việc thử huỷ', br, nv.id, ql.id, ql.id, 'da_giao', d, public.vn_now_text()) returning id into t;
  insert into public.pc_penalties(key, src, ref_id, job, branch_id, account_id, title, step_name, due_at) values ('tk:' || t || ':work:x', 'tk', t, 24, br, nv.id, 'Việc thử huỷ', 'Nhận & làm', d || ' 10:00:00');
  perform pg_temp.dn('chu'); perform pg_temp.la((select x ->> 'text' from jsonb_array_elements(public.app_duyet_cho() -> 'items' -> 'phat') x where (x ->> 'id')::bigint = (select id from public.pc_penalties where ref_id = t and src = 'tk')), '%⚠ Việc đã huỷ lúc%', 'a6b.8 việc đã huỷ: ghi rõ');

  -- ===== a7.19: nhân viên cơ sở khác không thấy doanh thu; khoản trừ chỉ của mình
  update public.shift_reports set total_revenue = 5000000, pos_cash = 3000000 where id = pr;
  perform pg_temp.dn('nv6'); o := public.app__ca_get_loc(jsonb_build_object('total_revenue', 5000000, 'pos_cash', 3000000, 'staff', '[]'::jsonb, 'shortfalls', '[]'::jsonb, 'open_debts', '[]'::jsonb, 'recon_debts', '[]'::jsonb, 'debts', '[]'::jsonb, 'moves', '[]'::jsonb, 'results', '{}'::jsonb, 'prev', jsonb_build_object('rev_end', 9)),
    (select a from public.accounts a where a.login_name = 'nv6'), (select r from public.shift_reports r where r.id = pr));
  perform pg_temp.la(coalesce(o ->> 'total_revenue', 'ẩn') || ' ' || coalesce(o -> 'prev' ->> 'rev_end', 'ẩn'), 'ẩn ẩn', 'a7.19 NV cơ sở khác: doanh thu che');
  update public.employee_branches set branch_id = br where employee_id = nv.employee_id and branch_id = 1;
  o := public.app__ca_get_loc(jsonb_build_object('total_revenue', 5000000, 'staff', '[]'::jsonb), (select a from public.accounts a where a.login_name = 'nv6'), (select r from public.shift_reports r where r.id = pr));
  perform pg_temp.la(o ->> 'total_revenue', '5000000', 'a7.19 NV cùng cơ sở: vẫn thấy doanh thu');
  o := public.app__ca_get_rieng(jsonb_build_object('staff', '[]'::jsonb, 'moves', '[]'::jsonb, 'shortfalls', jsonb_build_array(jsonb_build_object('employee_id', e1, 'amount', 1), jsonb_build_object('employee_id', nv.employee_id, 'amount', 2))),
    (select a from public.accounts a where a.login_name = 'nv6'), (select r from public.shift_reports r where r.id = pr));
  perform pg_temp.la((select string_agg(x ->> 'amount', ',') from jsonb_array_elements(o -> 'shortfalls') x), '2', 'a7.19 NV chỉ thấy khoản trừ của mình');

  -- ===== a7b.7: việc tự giao
  perform pg_temp.dn('ql1'); t := public.app_gv_create(jsonb_build_object('content', 'Tự làm thử', 'assignee_id', ql.id, 'reviewer_id', chu.id, 'due', to_char(public.vn_now() + interval '2 days', 'YYYY-MM-DD HH24:MI')));
  perform public.app_gv_ext(t, 2, 'xin thêm');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_ext_decide(%s, true)', t)), 'Việc bạn tự làm%', 'a7b.7 tự duyệt gia hạn việc của mình: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_gv_ext_decide(%s, true)', t)), 'OK', 'a7b.7 Chủ duyệt gia hạn được');
  insert into public.tasks(kind, content, branch_id, assignee_id, reviewer_id, giver_id, created_by, status, due_date, due_time) values ('viec', 'Việc cũ không người kiểm', br, nv.id, null, ql.id, ql.id, 'da_giao', to_char(public.vn_now()::date + 3, 'YYYY-MM-DD'), '12:00') returning id into t;
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_reassign(%s, %s, null, null)', t, ql.id)), 'Người kiểm tra phải khác người làm.', 'a7b.7 đổi sang tự làm khi chính mình là người kiểm: chặn');
  update public.accounts set locked = 1 where id = kt.id;
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_reassign(%s, %s, null, null)', t, kt.id)), '%ngừng làm hoặc tài khoản đang khoá%', 'a7b.7 giao cho tài khoản khoá: chặn');
  update public.accounts set locked = 0 where id = kt.id;

  -- ===== a7b.8: không tự đánh dấu cho chính mình
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_tl_set_commit(%s, ''da_ky_nop'', null)', kt.employee_id)), 'Không tự cập nhật cam kết%', 'a7b.8 Kế toán tự đánh dấu đã ký: chặn');
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_tl_set_commit(%s, ''da_ky_nop'', null)', nv.employee_id)), 'OK', 'a7b.8 Kế toán đánh dấu cho người khác: được');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_tl_mark_read(%s, true)', qlt.employee_id)), 'Không tự đánh dấu đã đọc%', 'a7b.8 QLT tự đánh dấu đã đọc: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_tl_set_commit(%s, ''da_ky_nop'', null)', chu.employee_id)), 'OK', 'a7b.8 Chủ tự đánh dấu đã ký: được (anh Tiến 02/12)');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_tl_mark_read(%s, true)', chu.employee_id)), 'OK', 'a7b.8 Chủ tự đánh dấu đã đọc: được');

  -- ===== a8.20 (anh Tiến 02/12): quản lý cơ sở đánh giá nhân viên mọi cơ sở, không đánh giá Quản lý / QLT / Chủ
  insert into public.pc_assign(job, branch_id, accounts) values (1, br, array[ql.id]) on conflict (job, branch_id) do update set accounts = excluded.accounts;
  s := (select code from public.eval_criteria where set_code = 'pc' order by sort_order limit 1);
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dg_add(%s, %L, %L, 1, ''thử'', null, null, null, ''pc'', 0)', qlt.employee_id, d, s)), 'Quản lý cơ sở chỉ đánh giá nhân viên —%', 'a8.20 QL đánh giá QLT: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dg_add(%s, %L, %L, 1, ''thử'', null, null, null, ''pc'', 0)', e3, d, s)), 'OK', 'a8.20 QL đánh giá NV cơ sở khác: được');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dg_add(%s, %L, %L, 1, ''thử'', null, null, null, ''pc'', 0)', (select employee_id from public.accounts where login_name = 'ql2'), d, s)), 'Quản lý cơ sở chỉ đánh giá nhân viên —%', 'a8.20 QL đánh giá Quản lý khác: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_dg_add(%s, %L, %L, 1, ''thử'', null, null, null, ''pc'', 0)', e1, d, s)), 'OK', 'a8.20 QL đánh giá NV cơ sở mình: được');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_add(%s, %L, %L, 1, ''thử'', null, null, null, ''pc'', 0)', e3, d, s)), 'OK', 'a8.20 Chủ đánh giá NV mọi cơ sở: được');

  -- ===== a8.21: khôi phục đánh giá đã xoá; tháng khoá không gửi giải trình
  select id into m from public.eval_marks where employee_id = e1 order by id desc limit 1;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_delete(%s, null)', m)), 'OK', 'a8.21 xoá');
  perform pg_temp.dn('chu'); perform pg_temp.la((select string_agg(x ->> 'id', ',') from jsonb_array_elements(public.app_dg_history(e1) -> 'deleted') x), m::text, 'a8.21 lịch sử có mục đã xoá');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_restore(%s)', m)), 'OK', 'a8.21 khôi phục');
  perform pg_temp.la((select status from public.eval_marks where id = m), 'tru', 'a8.21 khôi phục về trạng thái cũ');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_restore(%s)', m)), 'Không tìm thấy lần đánh giá đã xoá%', 'a8.21 khôi phục hai lần: báo');
  insert into public.eval_marks(employee_id, work_date, criterion, points, note, created_by) values (nv.employee_id, '2026-01-10', s, 1, 'tháng cũ', chu.id) returning id into m;
  perform pg_temp.la(pg_temp.loi('nv6', format('select public.app_dg_reply(%s, ''giải trình'')', m)), '%đã khoá đánh giá nên không gửi giải trình%', 'a8.21 tháng khoá: chặn gửi giải trình');

  -- ===== a8.23: việc giao báo xong bằng hàm cũ (không ảnh): chặn
  insert into public.tasks(kind, content, branch_id, assignee_id, reviewer_id, giver_id, created_by, status, due_date) values ('viec', 'Việc giao', br, nv.id, ql.id, ql.id, ql.id, 'dang_xu_ly', d) returning id into t;
  perform pg_temp.la(pg_temp.loi('nv6', format('select public.app_viec_submit(%s, ''xong'')', t)), 'Việc này báo xong ở Việc của tôi, bắt buộc kèm ảnh%', 'a8.23 hàm cũ không ảnh: chặn');

  -- ===== a8.25: giới hạn nhập
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', E'   \n ', 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', to_char(public.vn_now() + interval '1 day', 'YYYY-MM-DD HH24:MI')))), 'Ghi nội dung việc.', 'a8.25 nội dung chỉ xuống dòng: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', repeat('a', 2001), 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', to_char(public.vn_now() + interval '1 day', 'YYYY-MM-DD HH24:MI')))), 'Nội dung việc dài quá%', 'a8.25 nội dung 2.001 chữ: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', 'x', 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', '2020-01-01 12:00'))), 'Hạn làm đã qua%', 'a8.25 hạn năm 2020: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', 'x', 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', '2027-02-31 12:00'))), 'Hạn làm không có thật%', 'a8.25 hạn 31/02: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', 'x', 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', to_char(public.vn_now() + interval '400 days', 'YYYY-MM-DD HH24:MI')))), 'Hạn làm quá xa%', 'a8.25 hạn quá 1 năm: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_gv_create(%L::jsonb)', jsonb_build_object('content', 'Việc 😀 đúng', 'assignee_id', nv.id, 'reviewer_id', chu.id, 'due', to_char(public.vn_now() + interval '1 day', 'YYYY-MM-DD HH24:MI')))), 'OK', 'a8.25 việc đúng: nhận');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_add(%s, %L, %L, 1, %L, null, null, null, ''pc'', 0)', e1, d, (select code from public.eval_criteria where set_code = 'pc' order by sort_order offset 1 limit 1), repeat('a', 2001))), 'Ghi chú dài quá%', 'a8.25 ghi chú đánh giá 2.001 chữ: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_dg_add(%s, %L, %L, 1, %L, null, null, null, ''pc'', 0)', e1, d, (select code from public.eval_criteria where set_code = 'pc' order by sort_order offset 1 limit 1), E'\n\n')), 'Ghi rõ nhân viên phạm lỗi gì.', 'a8.25 ghi chú chỉ xuống dòng: chặn');
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_pc_custom_save(null, ''{"name":"V","rows":[{"branch_id":1,"enabled":true,"accounts":[3],"cycle":"ngay","grace_h":0,"fine":50000.5}]}'')'), 'Tiền phạt ở % phải là số nguyên%', 'a8.25 mức phạt lẻ: báo tiếng Việt');
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_pc_custom_save(null, ''{"name":"V","rows":[{"branch_id":1,"enabled":true,"accounts":[3],"cycle":"ngay","grace_h":0,"fine":999999999999}]}'')'), 'Tiền phạt ở % phải là số nguyên%', 'a8.25 mức phạt khổng lồ: chặn');
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_pc_custom_save(null, ''{"name":"V","rows":[{"branch_id":1,"enabled":true,"accounts":[3],"cycle":"ngay","grace_h":0,"fine":50000}]}'')'), 'OK', 'a8.25 việc tự thêm đúng: lưu được');
  insert into public.pc_penalties(key, src, ref_id, job, branch_id, account_id, title, due_at) values ('t263:x', 'tk', 0, 24, br, nv.id, 'Phạt thử', d || ' 09:00:00') returning id into m;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_pc_penalty_set(%s, ''phat'', 999999999999999, null)', m)), 'Tiền phạt tối đa%', 'a8.25 số phạt khổng lồ: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_pc_penalty_set(%s, ''phat'', 50000, null)', m)), 'OK', 'a8.25 số phạt đúng: được');

  -- quyền gọi hàm phụ
  perform pg_temp.la(case when has_function_privilege('authenticated', 'public.app__cv_chot_chan(bigint)', 'execute') or has_function_privilege('authenticated', 'public.app__gv_due_moi(text)', 'execute')
    or has_function_privilege('authenticated', 'public.app__pc_pen_viec(public.pc_penalties)', 'execute') then 'lộ' else 'kín' end, 'kín', 'hàm phụ không cho web gọi');

  raise exception 'REPORT>> % — %/% ĐẠT%', case when (select bool_and(ok) from kq) then 'ĐẠT' else 'HỎNG' end, (select count(*) filter (where ok) from kq), (select count(*) from kq),
  coalesce(E'\nHỎNG: ' || (select string_agg(kq.m, E'\n') from kq where not kq.ok), '') || E'\n' || (select string_agg(case when ok then 'ĐẠT ' else 'LỖI ' end || kq.m, E'\n' order by kq.i) from kq);
end $thu$;
