-- Bài thử cục bộ cho supabase/244_lich_viec_danh_gia.sql (CSDL thử có seed.sql, đã chạy tới 244). Tự hoàn tác: cả tệp một giao dịch, cuối luôn raise; mọi dòng phải là ĐẠT.
-- Luật kho ảnh thử với RLS BẬT như Supabase (bản cục bộ tắt RLS ở storage.objects nên trước đây bài thử không bắt được).
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.tk(p text) returns bigint language sql as $$ select id from public.accounts where login_name = p $$;
create function pg_temp.loi(p text) returns text language plpgsql as $$ begin execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
-- thêm / đọc tệp trong kho bằng đúng quyền web
create function pg_temp.tai(w text, n text, b text default 'phieu-ca') returns boolean language plpgsql as $$ declare u text := (select auth_user_id::text from public.accounts where login_name = w); begin
  perform pg_temp.dn(w); execute 'set local role authenticated';
  begin insert into storage.objects(bucket_id, name, owner_id) values (b, n, u); execute 'reset role'; return true; exception when others then execute 'reset role'; return false; end; end $$;
create function pg_temp.doc(w text, n text, b text default 'phieu-ca') returns boolean language plpgsql as $$ declare k int; begin
  perform pg_temp.dn(w); execute 'set local role authenticated'; select count(*) into k from storage.objects where bucket_id = b and name = n; execute 'reset role'; return k > 0; end $$;
create function pg_temp.ngung(e bigint, s text default 'Ngừng làm') returns void language sql as $$ update public.employees set status = s where id = e $$;
create function pg_temp.tb(w text, t text) returns int language sql as $$ select count(*)::int from public.notifications n where n.account_id = pg_temp.tk(w) and (n.title like '%' || t || '%' or n.body like '%' || t || '%') $$;
alter table storage.objects enable row level security; grant usage on schema storage to authenticated, anon; grant usage on schema public, auth to authenticated, anon; grant select, insert, delete on storage.objects to authenticated, anon;
do $thu$
declare r bigint; j jsonb; t bigint; t2 bigint; k bigint; k2 bigint; jb int; w bigint; n int; m text; h bigint; h2 bigint; a1 bigint; a5 bigint; a6 bigint; a3 bigint; e9 bigint; x jsonb; d1 bigint; d2 bigint;
begin
  a1 := pg_temp.tk('chu'); a3 := pg_temp.tk('ql1'); a5 := pg_temp.tk('nv1'); a6 := pg_temp.tk('nv6');
  perform pg_temp.gio('2026-12-15 08:00:00');
  insert into public.settings(key, value) values ('pc_start', '2026-11-16') on conflict (key) do update set value = excluded.value;
  insert into public.pc_assign(job, branch_id, accounts) values (1, 1, array[a3]) on conflict (job, branch_id) do update set accounts = excluded.accounts;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time) select b.id, s.id, 1, case s.id when 1 then '06:45' when 2 then '12:30' else '17:30' end, case s.id when 1 then '12:30' when 2 then '17:30' else '23:00' end
    from public.branches b, public.shifts s on conflict (branch_id, shift_id) do update set enabled = 1;
  insert into public.work_roles(name) values ('Pha chế') on conflict do nothing; insert into public.employee_roles(employee_id, role) select id, 'Pha chế' from public.employees on conflict do nothing;

  -- ===== C30 phiếu chốt ca không tự đưa người đã ngừng làm
  insert into public.weeks(start_date, end_date) values ('2026-12-14', '2026-12-20') on conflict do nothing; select id into w from public.weeks where start_date = '2026-12-14';
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, source, is_manual)
    select w, e, d, 'Sáng', 'ĐI LÀM ĐƯỢC', 'ĐÃ XẾP', 1, 'Pha chế', 'MANUAL', 1 from unnest(array[5, 6]) e, unnest(array[0, 1, 2]) d;
  perform pg_temp.ngung(6);
  perform pg_temp.dn('ql1');
  r := public.app_ca_open(1, '2026-12-15', 'Sáng'); perform pg_temp.ok((select array_agg(employee_id) from public.shift_report_staff where report_id = r) = array[5::bigint], 'C30 ca hôm ngừng: phiếu không tự đưa người ngừng làm');
  r := public.app_ca_open(1, '2026-12-14', 'Sáng'); perform pg_temp.ok((select count(*) from public.shift_report_staff where report_id = r) = 2, 'C30 ca TRƯỚC ngày ngừng vẫn đưa vào như cũ');
  perform pg_temp.ok((select count(*) from public.weekly_schedule_entries where week_id = w and employee_id = 6 and state = 'ĐÃ XẾP') = 3, 'C30 không tự xoá ca đã xếp');
  perform pg_temp.ngung(6, 'Đang làm');
  perform pg_temp.gio('2026-12-16 08:00:00');   -- tệp 241: không mở ca chưa tới giờ
  r := public.app_ca_open(1, '2026-12-16', 'Sáng'); perform pg_temp.ok((select count(*) from public.shift_report_staff where report_id = r) = 2, 'C30 đi làm lại: đưa vào như thường');
  perform pg_temp.gio('2026-12-15 08:00:00');

  -- ===== C31 đã công bố thì không xếp lại từ đầu
  insert into public.schedule_closures(week_id, status) values (w, 'ĐANG XẾP') on conflict (week_id) do update set status = 'ĐANG XẾP';
  perform pg_temp.dn('chu'); perform pg_temp.ok(pg_temp.loi(format('select public.app_master_auto(%s)', w)) = 'OK', 'C31 tuần chưa công bố: xếp tự động được');
  update public.weekly_schedule_entries set state = 'ĐÃ XẾP', branch_id = 1, role = 'Pha chế' where week_id = w and employee_id = 5 and weekday = 1 and shift = 'Sáng';
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, source, is_manual) values (w, 5, 1, 'Sáng', 'ĐI LÀM ĐƯỢC', 'ĐÃ XẾP', 1, 'Pha chế', 'MANUAL', 1) on conflict do nothing;
  insert into public.schedule_published(week_id, employee_id, weekday, shift, branch_id, role, published_at) values (w, 5, 1, 'Sáng', 1, 'Pha chế', '2026-12-13');
  update public.schedule_closures set status = 'ĐANG CHỈNH SỬA' where week_id = w;
  perform pg_temp.ok(pg_temp.loi(format('select public.app_master_auto(%s)', w)) like '%đã chốt ít nhất một lần%', 'C31 tuần đã công bố: chặn');
  perform pg_temp.ok((select count(*) from public.weekly_schedule_entries where week_id = w and state = 'ĐÃ XẾP') = 1, 'C31 ca đã xếp còn nguyên');

  -- ===== order khi tuần đã bắt đầu xếp
  insert into public.week_order_windows(week_id, open_at, close_at, updated_at) values (w, '2026-12-14T00:00', '2026-12-20T22:00', '') on conflict (week_id) do update set open_at = excluded.open_at, close_at = excluded.close_at;
  select jsonb_agg(jsonb_build_object('weekday', d, 'shift', s.name, 'status', 'ok')) into j from generate_series(0, 6) d, public.shifts s;
  perform pg_temp.dn('nv1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_submit_order(%s, %L)', w, j)) like '%đã bắt đầu xếp lịch%', 'order: tuần đang sửa thì không nhận');
  delete from public.schedule_closures where week_id = w;
  perform pg_temp.ok(pg_temp.loi(format('select public.app_submit_order(%s, %L)', w, j)) = 'OK', 'order: tuần chưa xếp thì vẫn nhận');

  -- ===== C39 / C40 kho ảnh
  perform pg_temp.dn('chu');
  jb := public.app_pc_custom_save(null, jsonb_build_object('name', 'Thử ảnh', 'need_photo', true, 'need_check', true, 'enabled', true, 'rows', jsonb_build_array(jsonb_build_object('branch_id', 1, 'enabled', true,
        'accounts', jsonb_build_array(a5), 'cycle', 'ngay', 'grace_h', 4, 'fine', 30000, 'checkers', jsonb_build_array(a3), 'check_h', 12))));
  perform public.app__pc_tick(); select id into t from public.pc_tasks where job = jb and done_at is null and not extra;
  perform pg_temp.ok(pg_temp.tai('nv1', 'pc' || t || '/a.jpg'), 'C39 người được giao tải ảnh Báo xong được');
  perform pg_temp.ok(not pg_temp.tai('nv6', 'pc' || t || '/b.jpg') and not pg_temp.tai('kt', 'pc' || t || '/b.jpg') and not pg_temp.tai('ql2', 'pc' || t || '/b.jpg') and not pg_temp.tai('qlt', 'pc' || t || '/b.jpg'), 'C39 người không được giao không tải được');
  perform pg_temp.ok(not pg_temp.tai('ql1', 'pc' || t || '/c.jpg'), 'C39 người kiểm tra chưa tới lượt không tải được');
  perform pg_temp.ok(pg_temp.tai('chu', 'pc' || t || '/d.jpg'), 'C39 Chủ tải được');
  perform pg_temp.ok(not pg_temp.tai('nv1', 'pc999999/a.jpg') and not pg_temp.tai('nv1', 'pc' || t || '/x/a.jpg') and not pg_temp.tai('nv1', 'pc' || t || 'x/a.jpg') and not pg_temp.tai('nv1', 'linh-tinh/a.jpg'), 'C39 đường dẫn lạ bị chặn');
  perform pg_temp.dn('nv1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_report_done(%s, null, %L)', t, '{}')) like 'Cần ít nhất 1 ảnh%', 'C39 thiếu ảnh: chặn');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_report_done(%s, null, array[%L])', t, 'pc' || t || '/khong-co.jpg')) like '%chưa tải lên được%', 'C39 ghi tên ảnh không có thật: chặn');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_report_done(%s, null, array[%L])', t, 'r1/a.jpg')) like '%chưa tải lên được%', 'C39 ảnh của chỗ khác: chặn');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_report_done(%s, null, array[%L])', t, 'pc' || t || '/a.jpg')) = 'OK', 'C39 ảnh có thật: báo xong được');
  perform pg_temp.ok(not pg_temp.tai('nv1', 'pc' || t || '/e.jpg'), 'C39 báo xong rồi thì người làm hết quyền thêm ảnh');
  perform pg_temp.ok(pg_temp.doc('nv1', 'pc' || t || '/a.jpg') and pg_temp.doc('ql1', 'pc' || t || '/a.jpg') and pg_temp.doc('ql2', 'pc' || t || '/a.jpg') and pg_temp.doc('chu', 'pc' || t || '/a.jpg') and pg_temp.doc('qlt', 'pc' || t || '/a.jpg'), 'C40 người liên quan + quản lý xem được ảnh việc');
  perform pg_temp.ok(not pg_temp.doc('nv6', 'pc' || t || '/a.jpg') and not pg_temp.doc('kt', 'pc' || t || '/a.jpg'), 'C40 người ngoài không xem được ảnh việc');
  perform pg_temp.ok(pg_temp.tai('ql1', 'dg/5/a.jpg') and pg_temp.tai('chu', 'dg/5/b.jpg') and pg_temp.tai('qlt', 'dg/5/c.jpg'), 'C39 người có quyền đánh giá tải ảnh đánh giá được');
  perform pg_temp.ok(not pg_temp.tai('nv1', 'dg/5/d.jpg') and not pg_temp.tai('nv6', 'dg/5/d.jpg') and not pg_temp.tai('kt', 'dg/5/d.jpg') and not pg_temp.tai('ql1', 'dg/x/d.jpg'), 'C39 người khác không tải ảnh đánh giá được');
  perform pg_temp.ok(pg_temp.doc('nv1', 'dg/5/a.jpg') and pg_temp.doc('ql2', 'dg/5/a.jpg') and pg_temp.doc('qlt', 'dg/5/a.jpg') and pg_temp.doc('chu', 'dg/5/a.jpg'), 'C40 chính người đó và người có quyền xem được ảnh đánh giá');
  perform pg_temp.ok(not pg_temp.doc('nv6', 'dg/5/a.jpg') and not pg_temp.doc('kt', 'dg/5/a.jpg'), 'C40 nhân viên khác không xem được ảnh đánh giá');
  insert into storage.objects(bucket_id, name) values ('phieu-ca', 'r1/ipos/a.jpg'); perform pg_temp.ok(pg_temp.doc('nv6', 'r1/ipos/a.jpg') and pg_temp.doc('kt', 'r1/ipos/a.jpg'), 'C40 ảnh phiếu ca: luật xem cũ giữ nguyên');
  perform pg_temp.dn('ql1'); k := public.app_gv_create(jsonb_build_object('content', 'Việc ảnh', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-16 12:00', 'branch_id', 1));
  perform pg_temp.ok(pg_temp.tai('nv1', 'cv' || k || '/a.jpg') and pg_temp.doc('nv1', 'cv' || k || '/a.jpg') and pg_temp.doc('ql2', 'cv' || k || '/a.jpg') and not pg_temp.doc('nv6', 'cv' || k || '/a.jpg'), 'C40 ảnh giao việc: người làm + quản lý xem, người ngoài không');
  perform pg_temp.dn('nv1'); perform public.app_gv_accept(k);
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_submit(%s, %L, %L)', k, 'xong', 'cv' || k || '/khong.jpg')) like '%chưa tải lên được%' and pg_temp.loi(format('select public.app_gv_submit(%s, %L, %L)', k, 'xong', 'cv' || k || '/a.jpg')) = 'OK', 'C39 giao việc riêng: ảnh phải có thật');

  -- ===== C5 Việc tôi đã giao
  perform pg_temp.dn('ql1'); k := public.app_gv_create(jsonb_build_object('content', 'Tự kiểm tra', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-16 12:00', 'branch_id', 1));
  perform pg_temp.ok(exists (select 1 from jsonb_array_elements(public.app_pc_mine() -> 'watch') q where (q ->> 'id')::bigint = k), 'giao việc tự kiểm tra: hiện ở Việc tôi đã giao');
  perform pg_temp.dn('nv1'); perform public.app_gv_accept(k); perform pg_temp.tai('nv1', 'cv' || k || '/a.jpg'); perform pg_temp.dn('nv1'); perform public.app_gv_submit(k, 'xong', 'cv' || k || '/a.jpg');
  perform pg_temp.dn('ql1'); j := public.app_pc_mine();
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(j -> 'watch') q where (q ->> 'id')::bigint = k) and exists (select 1 from jsonb_array_elements(j -> 'gv') q where (q ->> 'id')::bigint = k), 'đã báo xong: chỉ ở Cần xử lý, không hiện đôi');

  -- ===== C41 bàn giao
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (1, '2026-12-15', 'Tối', 'dang_chot', a5) returning id into r;
  insert into public.shift_report_parts(report_id, part, claimed_by, claimed_at) values (r, 'nhan_su', a5, '2026-12-15'), (r, 'tien', a5, '2026-12-15');
  perform pg_temp.dn('nv1'); j := public.app_ca_save(r, '{"handover":[{"id":null,"content":"Máy pha rò nước"},{"id":null,"content":"Nhập nhầm"}]}'); h := (j -> 'handover_ids' ->> 0)::bigint; h2 := (j -> 'handover_ids' ->> 1)::bigint;
  perform public.app__pc_tick(); perform pg_temp.ok(not exists (select 1 from public.tasks where handover_item_id in (h, h2)), 'C41 phiếu chưa gửi: chưa thành việc');
  j := public.app_ca_save(r, jsonb_build_object('handover', jsonb_build_array(jsonb_build_object('id', h, 'content', 'Máy xay hỏng'), jsonb_build_object('id', h2, 'content', 'Nhập nhầm'))));
  perform pg_temp.ok((select content from public.handover_items where id = h) = 'Máy xay hỏng' and coalesce(jsonb_array_length(j -> 'handover_giu'), 0) = 0, 'C41 phiếu chưa gửi: sửa được, không cảnh báo');
  update public.shift_reports set status = 'hoan_thanh', completed_at = '2026-12-15 08:30:00' where id = r; perform pg_temp.gio('2026-12-15 09:00:00'); perform public.app__pc_tick();
  perform pg_temp.ok((select count(*) from public.tasks where handover_item_id in (h, h2)) = 2, 'C41 gửi phiếu rồi: thành việc');
  perform pg_temp.ok((select created_at from public.tasks where handover_item_id = h) = '2026-12-15 08:30:00', 'C41 hạn phân loại tính từ lúc gửi phiếu');
  update public.shift_reports set status = 'dang_chot' where id = r; perform pg_temp.dn('nv1');
  j := public.app_ca_save(r, jsonb_build_object('handover', jsonb_build_array(jsonb_build_object('id', h, 'content', 'Đổi chữ')), 'handover_xoa', jsonb_build_array(h2)));
  perform pg_temp.ok(jsonb_array_length(j -> 'handover_giu') = 2 and (j -> 'handover_giu')::text like '%Máy xay hỏng%' and (select content from public.handover_items where id = h) = 'Máy xay hỏng', 'C41 sửa / xoá dòng đã thành việc: máy chủ giữ và báo lại từng dòng');
  j := public.app_ca_save(r, jsonb_build_object('handover', jsonb_build_array(jsonb_build_object('id', h, 'content', 'Máy xay hỏng'))));
  perform pg_temp.ok(jsonb_array_length(j -> 'handover_giu') = 0, 'C41 không đổi gì: không báo');
  update public.shift_reports set status = 'hoan_thanh' where id = r; perform pg_temp.dn('ql1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_ca_recon_handover_save(%s, %L, %L)', r, jsonb_build_array(jsonb_build_object('id', h, 'content', 'ABC'), jsonb_build_object('id', h2, 'content', 'Nhập nhầm')), 'thử')) like '%đã vào Công việc%', 'C41 đối soát sửa dòng đã thành việc: báo rõ');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_ca_recon_handover_save(%s, %L, %L)', r, jsonb_build_array(jsonb_build_object('id', h, 'content', 'Máy xay hỏng')), 'thử')) like '%đã vào Công việc%', 'C41 đối soát xoá dòng đã thành việc: báo rõ');

  -- ===== C42 người ngừng làm / khoá
  delete from public.pc_penalties; delete from public.notifications; delete from public.pc_steps; delete from public.pc_tasks; delete from public.tasks;
  perform pg_temp.gio('2026-12-16 08:00:00');
  perform pg_temp.dn('chu');
  perform public.app_pc_custom_save(jb, jsonb_build_object('name', 'Thử ngừng', 'need_photo', false, 'need_check', false, 'enabled', true, 'rows', jsonb_build_array(jsonb_build_object('branch_id', 1, 'enabled', true,
        'accounts', jsonb_build_array(a5), 'cycle', 'ngay', 'grace_h', 0, 'fine', 30000, 'checkers', '[]'::jsonb, 'check_h', 12))));
  update public.pc_sched set from_date = '2026-12-16' where job = jb; perform public.app__pc_tick(); select id into t from public.pc_tasks where key = 'cu:' || jb || ':1:2026-12-16';
  perform pg_temp.ok((select accounts from public.pc_steps where task_id = t) = array[a5], 'C42 đang làm: việc tự giao như thường');
  perform pg_temp.dn('ql1'); k := public.app_gv_create(jsonb_build_object('content', 'Việc riêng ngừng', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-16 10:00', 'branch_id', 1));
  perform pg_temp.ngung(5); perform public.app__pc_tick();
  perform pg_temp.ok((select accounts from public.pc_steps where task_id = t) = '{}', 'C42 bước đang mở của người ngừng: chưa có người nhận');
  perform pg_temp.ok(pg_temp.tb('ql1', 'chưa có người nhận') = 1 and pg_temp.tb('chu', 'chưa có người nhận') >= 1 and pg_temp.tb('nv1', 'chưa có người nhận') = 0, 'C42 báo quản lý');
  n := pg_temp.tb('chu', 'chưa có người nhận'); perform public.app__pc_tick(); perform pg_temp.ok(pg_temp.tb('chu', 'chưa có người nhận') = n, 'C42 báo một lần, không lặp');
  perform pg_temp.dn('chu'); j := (select q from jsonb_array_elements(public.app_pc_all() -> 'gv') q where (q ->> 'id')::bigint = k); perform pg_temp.ok((j ->> 'trong')::boolean, 'C42 giao việc riêng: thẻ báo chưa có người nhận');
  delete from public.notifications; perform pg_temp.gio('2026-12-17 08:00:00'); perform public.app__pc_tick(); perform public.app__pc_tick();
  perform pg_temp.ok((select accounts from public.pc_steps s join public.pc_tasks q on q.id = s.task_id where q.key = 'cu:' || jb || ':1:2026-12-17') = '{}', 'C42 việc mới không giao cho người ngừng');
  perform pg_temp.ok(not exists (select 1 from public.notifications where account_id = a5), 'C42 không thông báo cho người ngừng');
  perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a5), 'C42 không ghi phạt người ngừng');
  perform pg_temp.dn('ql1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_create(%L)', jsonb_build_object('content', 'x', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-18 10:00'))) like '%ngừng làm%', 'C42 không giao việc mới cho người ngừng');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_create(%L)', jsonb_build_object('content', 'x', 'assignee_id', a6, 'reviewer_id', a5, 'due', '2026-12-18 10:00'))) like '%ngừng làm%', 'C42 không chọn người ngừng kiểm tra');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_reassign(%s, %s, null)', k, a6)) like '%hạn mới%', 'giao lại việc quá hạn: phải chọn hạn mới');
  perform pg_temp.ngung(5, 'Đang làm'); perform public.app__pc_tick();
  perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a5), 'C42 đi làm lại: không bị phạt dồn');
  perform pg_temp.ok((select count(*) from public.pc_tasks where key = 'cu:' || jb || ':1:2026-12-17') = 1, 'C42 không nhân đôi việc');
  perform pg_temp.gio('2026-12-18 08:00:00'); perform public.app__pc_tick();
  perform pg_temp.ok((select accounts from public.pc_steps s join public.pc_tasks q on q.id = s.task_id where q.key = 'cu:' || jb || ':1:2026-12-18') = array[a5], 'C42 đi làm lại: việc mới lại giao như thường');
  perform pg_temp.gio('2026-12-19 08:00:00'); perform public.app__pc_tick();
  perform pg_temp.ok((select count(*) from public.pc_penalties where account_id = a5 and src = 'pc') = 1, 'C42 việc quá hạn SAU khi đi làm lại vẫn ghi phạt');
  update public.accounts set locked = 1 where id = a5; perform public.app__pc_tick();
  perform pg_temp.ok((select bool_and(not a5 = any(s.accounts)) from public.pc_steps s where s.done_at is null), 'C42 tài khoản khoá: cũng gỡ khỏi bước đang mở');
  perform pg_temp.ok(public.app__pc_who(jb, 'branch', 1) = '{}', 'C42 khoá: không tự giao'); update public.accounts set locked = 0 where id = a5;
  perform pg_temp.gio('2026-12-19 08:30:00'); perform pg_temp.dn('ql1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_reassign(%s, %s, null, %L)', k, a6, '2026-12-19 07:00')) like '%hạn mới%' and pg_temp.loi(format('select public.app_gv_reassign(%s, %s, null, %L)', k, a6, '2026-12-20 10:00')) = 'OK', 'giao lại kèm hạn mới: nhận');
  perform pg_temp.ok((select due_date || ' ' || due_time from public.tasks where id = k) = '2026-12-20 10:00', 'giao lại kèm hạn mới: hạn cũ bỏ');
  perform public.app__pc_tick(); perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a6), 'người mới nhận không bị phạt hạn cũ');
  perform pg_temp.ngung(6); perform public.app__pc_tick(); perform pg_temp.dn('ql1');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_gv_reassign(%s, %s, null)', k, a5)) = 'OK', 'đổi người khi chưa quá hạn: không bắt chọn hạn'); perform pg_temp.ngung(6, 'Đang làm');
  perform pg_temp.dn('chu'); t2 := (select id from public.pc_tasks where key = 'cu:' || jb || ':1:2026-12-18');
  perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_reassign(%s, array[%s::bigint])', t2, a6)) like '%hạn mới%' and pg_temp.loi(format('select public.app_pc_reassign(%s, array[%s::bigint], %L)', t2, a6, '2026-12-20 10:00')) = 'OK', 'việc tự tạo: có hạn mới thì nhận');
  perform pg_temp.ok((select due_at from public.pc_steps where task_id = t2 and done_at is null) = '2026-12-20 10:00:00', 'việc tự tạo: giao lại việc quá hạn phải chọn hạn mới');
  perform pg_temp.ngung(4); perform pg_temp.ok(pg_temp.loi(format('select public.app_pc_reassign(%s, array[%s::bigint], %L)', t2, pg_temp.tk('ql2'), '2026-12-21 10:00')) like '%ngừng làm%', 'C42 Đổi người: không chọn được người ngừng'); perform pg_temp.ngung(4, 'Đang làm');
  perform public.app__pc_tick(); perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a6), 'việc tự tạo: người mới không bị phạt hạn cũ');
  -- đổi người hàng loạt ở Bảng phân công: việc quá hạn giữ nguyên
  t2 := (select id from public.pc_tasks where key = 'cu:' || jb || ':1:2026-12-16'); update public.pc_steps set accounts = array[a3] where task_id = t2;
  perform public.app_pc_assign_save(jb, 1, array[a6], true); perform pg_temp.ok((select accounts from public.pc_steps where task_id = t2) = array[a3], 'Bảng phân công chuyển hàng loạt: việc đã quá hạn không tự chuyển sang người mới');

  -- ===== gia hạn
  delete from public.pc_penalties; perform pg_temp.gio('2026-12-21 08:00:00'); perform pg_temp.dn('ql1');
  k := public.app_gv_create(jsonb_build_object('content', 'Gia hạn', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-21 12:00', 'branch_id', 1)); k2 := public.app_gv_create(jsonb_build_object('content', 'Gia hạn 2', 'assignee_id', a5, 'reviewer_id', a3, 'due', '2026-12-21 12:00', 'branch_id', 1));
  perform pg_temp.dn('nv1'); perform public.app_gv_accept(k); perform public.app_gv_accept(k2); perform public.app_gv_ext(k, 1, 'chờ thợ');
  perform pg_temp.gio('2026-12-21 12:10:00'); perform public.app__pc_tick();
  perform pg_temp.ok(not exists (select 1 from public.pc_penalties where src = 'tk' and ref_id = k) and exists (select 1 from public.pc_penalties where src = 'tk' and ref_id = k2 and account_id = a5), 'gia hạn đang chờ: không ghi phạt; việc không xin vẫn ghi');
  perform public.app_gv_ext(k2, 1, 'muộn'); perform pg_temp.dn('ql1'); perform public.app_gv_ext_decide(k2, true);
  perform pg_temp.ok((select status from public.pc_penalties where src = 'tk' and ref_id = k2) = 'bo', 'được gia hạn: dòng phạt chờ được bỏ');
  perform public.app_gv_ext_decide(k, false); perform public.app__pc_tick(); perform pg_temp.ok((select status from public.pc_penalties where src = 'tk' and ref_id = k) = 'cho', 'không được gia hạn: ghi phạt như thường');
  update public.pc_penalties set status = 'phat', amount = 50000 where ref_id = k; perform pg_temp.dn('nv1'); perform public.app_gv_ext(k, 1, 'lần 2'); perform pg_temp.dn('ql1'); perform public.app_gv_ext_decide(k, true);
  perform pg_temp.ok((select status from public.pc_penalties where src = 'tk' and ref_id = k) = 'phat', 'dòng Chủ đã phạt thì giữ nguyên');

  -- ===== phạt nội quy
  delete from public.pc_penalties; delete from public.docs; delete from public.viec_di_lam_lai; perform pg_temp.gio('2026-12-30 08:00:00');
  insert into public.employees(code, name, rank, status, start_date, created_at) values ('M244', 'Người mới thử', 'Thử việc', 'Đang làm', null, '2026-12-29 10:00:00') returning id into e9;
  insert into public.docs(kind, title, published_version, published_at) values ('noi_quy', 'Bài A', 1, '2026-12-01 08:00:00') returning id into d1; insert into public.docs(kind, title, published_version, published_at) values ('noi_quy', 'Bài B', 1, '2026-12-10 08:00:00') returning id into d2;
  perform public.app__tl_penalty_tick();
  perform pg_temp.ok(not exists (select 1 from public.pc_penalties p join public.accounts a on a.id = p.account_id where a.employee_id = e9), 'nội quy: trống ngày vào làm thì tính từ ngày tạo hồ sơ');
  perform pg_temp.ok((select count(*) from public.pc_penalties where src = 'nq' and account_id = a5) = 1, 'nội quy: một dòng');
  insert into public.doc_reads(doc_id, employee_id, version, read_at) values (d1, 5, 1, public.vn_now_text()); perform public.app__tl_penalty_tick();
  perform pg_temp.ok((select count(*) from public.pc_penalties where src = 'nq' and account_id = a5) = 1, 'nội quy: đọc một bài rồi vẫn chỉ một dòng / người');
  insert into public.doc_reads(doc_id, employee_id, version, read_at) values (d2, 5, 1, public.vn_now_text()); insert into public.docs(kind, title, published_version, published_at) values ('noi_quy', 'Bài C', 1, '2027-01-02 08:00:00');
  perform pg_temp.gio('2027-01-20 08:00:00'); perform public.app__tl_penalty_tick();
  perform pg_temp.ok((select count(*) from public.pc_penalties where src = 'nq' and account_id = a5) = 2, 'nội quy: đọc đủ rồi, bài đăng SAU quá hạn thì ghi dòng mới');
  perform pg_temp.gio('2027-01-21 08:00:00'); perform pg_temp.ngung(6); delete from public.pc_penalties where account_id = a6; perform pg_temp.gio('2027-02-01 08:00:00'); perform pg_temp.ngung(6, 'Đang làm'); perform pg_temp.gio('2027-02-02 08:00:00'); perform public.app__tl_penalty_tick();
  perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a6 and src in ('nq', 'ck')), 'nội quy: đi làm lại không bị phạt ngay');
  perform pg_temp.gio('2027-02-14 08:00:00'); perform public.app__tl_penalty_tick(); perform pg_temp.ok(exists (select 1 from public.pc_penalties where account_id = a6 and src = 'nq'), 'nội quy: sau 12 ngày đi làm lại mà chưa đọc thì ghi');
  update public.accounts set locked = 1 where id = a5; delete from public.pc_penalties; perform public.app__tl_penalty_tick(); perform pg_temp.ok(not exists (select 1 from public.pc_penalties where account_id = a5), 'nội quy: tài khoản khoá không ghi phạt'); update public.accounts set locked = 0 where id = a5;

  -- ===== quyền hàm
  perform pg_temp.ok(not has_function_privilege('anon', to_regprocedure('public.app_gv_reassign(bigint,bigint,bigint,text)'), 'execute') and has_function_privilege('authenticated', to_regprocedure('public.app_gv_reassign(bigint,bigint,bigint,text)'), 'execute')
    and not has_function_privilege('anon', to_regprocedure('public.app_pc_reassign(bigint,bigint[],text)'), 'execute') and has_function_privilege('authenticated', to_regprocedure('public.app_pc_reassign(bigint,bigint[],text)'), 'execute'), 'quyền gọi hàm đổi người như cũ');
  perform pg_temp.ok(not has_table_privilege('authenticated', to_regclass('public.viec_di_lam_lai'), 'select') and not has_function_privilege('authenticated', to_regprocedure('public.app__viec_don()'), 'execute') and (select relrowsecurity from pg_class where oid = to_regclass('public.viec_di_lam_lai')), 'bảng và hàm nội bộ không mở cho web');
  -- ===== Xem như (giao dịch chỉ đọc) — để cuối vì không tắt lại được
  perform pg_temp.dn('ql1'); insert into public.support_requests(account_id, title) values (a5, 'Thử') returning id into h;
end $thu$;
create temp table ht244 on commit drop as select max(id) id from public.support_requests;
do $$ declare s text := ''; i bigint := (select id from ht244); d record; n int; h int; begin
  update public.settings set value = '2020-01-01 00:00:00' where key = 'pc_tick_at'; perform pg_temp.dn('chu');
  select count(*), count(*) filter (where not ok) into n, h from kq; for d in select * from kq where not ok order by kq.i loop s := s || E'\n  HỎNG: ' || d.m; end loop;
  set local transaction_read_only = on;
  begin perform public.app_pc_mine(); n := n + 1; exception when others then n := n + 1; h := h + 1; s := s || E'\n  HỎNG: Xem như Việc của tôi: ' || sqlerrm; end;
  begin perform public.app_pc_penalties('2026-12'); n := n + 1; exception when others then n := n + 1; h := h + 1; s := s || E'\n  HỎNG: Xem như Quá hạn: ' || sqlerrm; end;
  begin perform public.app_ht_get(i); n := n + 1; exception when others then n := n + 1; h := h + 1; s := s || E'\n  HỎNG: Xem như Hỗ trợ: ' || sqlerrm; end;
  raise exception 'REPORT>> %/% ĐẠT%', n - h, n, s;
end $$;
