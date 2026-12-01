-- CHẠY THỬ tệp 255 trên máy chủ thật: nạp nguyên tệp, so dấu vân trước / sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- Sinh từ supabase/255_hang_hoa_dao_tao_vua.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu255$
declare ds text[] := array['delivery_invoices', 'delivery_lines', 'delivery_followups', 'delivery_receipt_photos', 'delivery_photo_lines', 'delivery_invoice_files', 'delivery_bu_items', 'delivery_bu_links', 'delivery_events', 'trainings', 'training_marks', 'training_days', 'training_followups', 'training_mark_log', 'training_day_notes', 'notifications', 'tasks', 'shift_reports'];
  t text; n int; kq text; u text; p1 text; p2 text; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so255(lan int, b text, so text) on commit drop;
  select string_agg(p.polname, ', ' order by p.polname) into p1 from pg_policy p where p.polrelid = 'storage.objects'::regclass;
  foreach t in array ds loop execute format($q$insert into _so255 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'sua_by' - 'sua_tu')::text), '' order by md5((to_jsonb(x) - 'sua_by' - 'sua_tu')::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so255 select 1, 'phải trả kho ' || coalesce(b.id::text, 'tất cả') || ' ' || m, public.app__nh_month_total(b.id, m)::text from (select id from public.branches union all select null) b cross join (select distinct left(work_date, 7) m from public.delivery_invoices) z;
  insert into _so255 select 1, 'lãi / chi phí ' || b.id || ' ' || m, md5((public.app__fin_full(b.id, m) -> 'totals')::text) from public.branches b cross join (select distinct left(work_date, 7) m from public.shift_reports union select distinct left(work_date, 7) from public.delivery_invoices) z;
  for t in select distinct left(work_date, 7) from public.delivery_invoices loop begin insert into _so255 values (1, 'hh_month ' || t, md5(public.app_hh_month(t)::text)); exception when others then insert into _so255 values (1, 'hh_month ' || t, 'lỗi ' || sqlerrm); end; end loop;
  insert into _so255 select 1, 'phiếu đào tạo', md5(coalesce(string_agg(x.id || ':' || public.app__dt_summary(x)::text, ',' order by x.id), '')) from public.trainings x;
  t1 := clock_timestamp();
  execute $m255$
-- 255 — HÀNG HOÁ + ĐÀO TẠO: lỗi mức Vừa (anh Tiến chốt). Chạy lại nhiều lần không sao; lúc chạy KHÔNG đổi dòng dữ liệu nào, không đổi số phải trả kho.
-- a4.11–12 người lưu sau bị báo tải lại, gửi lại sau khi rớt mạng không tự chặn · a4.13 mở lại đối soát gỡ dấu khớp của kế toán + báo · a4.14 thiếu ảnh không xác nhận xong
-- a4.10 / a7.12 kho tệp: ảnh ca đã gửi, tháng chốt, quán khác không xoá được · a4.17 giao bù tay chỉ chọn dòng của phiếu đã đối soát; dòng bù mất thì món nợ mở lại
-- Đào tạo: chỉ Chủ xoá (lý do, giữ bản cũ, khôi phục) · người học không tự chấm / tự xác nhận · phiếu có nhận xét cuối không đổi ngày, cơ sở, nhận xét · ngày có thật.
create or replace function pg_temp.va255(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 255: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a4.11 / a4.12 — nhận hàng hai người
alter table public.delivery_invoices add column if not exists sua_by bigint, add column if not exists sua_tu text;   -- người ghi gần nhất + dấu phiên bản NGAY TRƯỚC lần ghi đó
create or replace function public.app__gh_seen(i delivery_invoices, p_lines jsonb, p_seen text) returns void language plpgsql stable security definer set search_path to 'public' as $f$
declare n text;
begin
  if p_seen is null then return; end if;   -- web cũ không gửi dấu phiên bản
  if coalesce(i.received_at, '') <> p_seen
     and not coalesce(i.sua_by = (public.app_account()).id and i.sua_tu = p_seen, false) then   -- chính mình gửi lại (lần trước đã lưu mà mất mạng): không tự chặn
    raise exception 'Có người vừa sửa lúc % — tải lại trang rồi sửa tiếp (%).', coalesce(substr(i.received_at, 12, 5), 'vừa xong'), coalesce(public.app__acc_name(coalesce(i.sua_by, i.received_by)), 'người khác');
  end if;
  if p_lines is null then return; end if;
  select l.name into n from public.delivery_lines l where l.invoice_id = i.id and not exists (select 1 from jsonb_array_elements(p_lines) y where (y ->> 'id')::bigint = l.id) order by l.id limit 1;
  if n is not null then raise exception 'Có người vừa thêm món "%" vào lần nhận này — tải lại trang rồi gửi.', n; end if;
end $f$;
select pg_temp.va255('app_gh_receipt_save', 'received_at = public.vn_now_text(), updated_at', 'received_at = public.vn_now_text(), sua_by = a.id, sua_tu = coalesce(i.received_at, ''''), updated_at');
select pg_temp.va255('app_gh_receive', 'received_report_id = null, receive_note', 'received_report_id = null, sua_by = a.id, sua_tu = coalesce(i.received_at, ''''), receive_note');

-- ===== a4.13 — mở lại đối soát
select pg_temp.va255('app_gh_recon_reopen', E'  perform public.app_log(''hang_hoa_mo_lai_doi_soat''', $n$  -- tệp 255: kế toán phải xem lại từ đầu
  if exists (select 1 from public.delivery_lines where invoice_id = p_id and kt_checked_at is not null) then
    update public.delivery_lines set kt_checked_at = null, kt_checked_by = null where invoice_id = p_id and kt_checked_at is not null;
    perform public.app__nh_notify(i.branch_id, 'Quản lý mở lại đối soát ' || coalesce(i.doc_no, 'lần nhận chưa có phiếu'), public.app__acc_name(a.id) || ' mở lại đối soát — dấu khớp ảnh của kế toán đã gỡ, chờ xác nhận lại rồi xem lại.', '/hang-hoa?id=' || p_id, false, true);
  end if;
  perform public.app_log('hang_hoa_mo_lai_doi_soat'$n$);

-- ===== a4.14 — đủ ảnh từng món nhận được (5r28)
select pg_temp.va255('app_gh_recon_done', E'  if i.deliv_path is null and i.bu_path is null then', $n$  select count(*) into n from public.delivery_lines l where l.invoice_id = p_id and coalesce(l.qty_checked, l.qty_received, 0) > 0 and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id);   -- tệp 255
  if n > 0 then raise exception 'Còn % món nhận được chưa có ảnh — chụp thêm ảnh rồi mới xác nhận xong.', n; end if;
  if i.deliv_path is null and i.bu_path is null then$n$);

-- ===== a4.17 — giao bù tay (Kiểm soát)
select pg_temp.va255('app_gh_fu_resolve', E'    if public.app__fin_locked(i.branch_id, i.work_date) then raise exception ''Tháng của phiếu xuất này', $n$    if i.recon_at is null or l.checked_at is null then raise exception 'Phiếu % chưa đối soát xong — quản lý đối soát xong rồi mới chọn làm hàng giao bù.', i.doc_no; end if;   -- tệp 255
    if coalesce(l.qty_checked, l.qty_received, 0) <= 0 then raise exception 'Dòng này thực nhận 0 — hàng bù chưa tới.'; end if;
    if public.app__fin_locked(i.branch_id, i.work_date) then raise exception 'Tháng của phiếu xuất này$n$);
select pg_temp.va255('app_gh_bu_lines', 'and l.bu_followup_id is null', 'and l.bu_followup_id is null and i.recon_at is not null and coalesce(l.qty_checked, l.qty_received, 0) > 0');
create or replace function public.app__gh_bu_mat() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  update public.delivery_followups set status = 'cho', resolved_invoice_id = null, resolved_line_id = null, resolved_ref = null, resolved_amount = null, resolved_month = null, resolved_at = null, resolved_by = null
   where id = old.bu_followup_id and kind = 'bu' and status = 'xong' and coalesce(resolved_how, '') <> 'nhan_bu';
  return null;
end $f$;
revoke all on function public.app__gh_bu_mat() from public, anon, authenticated;
drop trigger if exists gh_bu_mat on public.delivery_lines;
create trigger gh_bu_mat after delete on public.delivery_lines for each row when (old.bu_followup_id is not null) execute function public.app__gh_bu_mat();

-- ===== a4.10 / a7.12 — xoá tệp trong kho
create or replace function public.app__tep_quan_minh(p_branch bigint, p_date text) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select coalesce(me.system_role in ('chu', 'ql_tong', 'ke_toan'), false) or coalesce(public.app_can('ke_toan'), false) or p_branch is null or (me.id is not null and me.employee_id is null)
      or exists (select 1 from public.employee_branches eb where eb.employee_id = me.employee_id and eb.branch_id = p_branch)
      or exists (select 1 from public.fin_branch_managers m where m.account_id = me.id and m.branch_id = p_branch)
      or exists (select 1 from public.weeks w join public.weekly_schedule_entries e on e.week_id = w.id and e.weekday = (p_date::date - w.start_date::date)
                  where w.start_date <= p_date and w.end_date >= p_date and e.employee_id = me.employee_id and e.branch_id = p_branch and e.state = 'ĐÃ XẾP')
      or exists (select 1 from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id where r.work_date = p_date and r.branch_id = p_branch and s.employee_id = me.employee_id)
    from (select (public.app_account()).*) me
$f$;
create or replace function public.app__storage_hd_quan(p_name text) returns boolean language plpgsql stable security definer set search_path to 'public' as $f$
declare b bigint; d text := public.app__nh_today(); m text[] := regexp_match(coalesce(p_name, ''), '^(gh|nhan|gb)([0-9]+)/');
begin
  if m is null then return true; end if;
  if m[1] = 'gb' then b := m[2]::bigint; else select i.branch_id, coalesce(i.received_date, d) into b, d from public.delivery_invoices i where i.id = m[2]::bigint; end if;
  return coalesce(public.app__tep_quan_minh(b, coalesce(d, public.app__nh_today())), false);   -- phiếu đã xoá (b trống): web dọn tệp như cũ
end $f$;
create or replace function public.app__storage_ca_xoa(p_name text, p_own boolean) returns boolean language plpgsql stable security definer set search_path to 'public' as $f$
declare r public.shift_reports; m text[] := regexp_match(coalesce(p_name, ''), '^r([0-9]+)/');
begin
  if m is null then return true; end if;   -- cv / pc / dg … : luật cũ
  select * into r from public.shift_reports where id = m[1]::bigint;
  if r.id is null then return true; end if;   -- ca đã xoá: dọn tệp như cũ
  if r.status = 'hoan_thanh' or r.recon_status = 'hoan_thanh' or public.app__fin_locked(r.branch_id, r.work_date) then return false; end if;
  return coalesce(p_own, false) or coalesce(public.app__storage_ca_upload(p_name), false) or coalesce(public.app__tep_quan_minh(r.branch_id, r.work_date), false);
end $f$;
revoke all on function public.app__tep_quan_minh(bigint, text), public.app__storage_hd_quan(text), public.app__storage_ca_xoa(text, boolean) from public, anon;
revoke all on function public.app__tep_quan_minh(bigint, text) from authenticated;
grant execute on function public.app__storage_hd_quan(text), public.app__storage_ca_xoa(text, boolean) to authenticated;   -- luật kho tệp gọi
drop policy if exists hoa_don_xoa on storage.objects;
create policy hoa_don_xoa on storage.objects for delete to authenticated using (bucket_id = 'hoa-don' and not public.app__storage_hd_khoa(name) and (
  (name ~ '^hd[0-9]+/' and public.app_can('ke_toan'))
  or (name ~ '^(nhan|gh)[0-9]+/' and (owner_id = auth.uid()::text or ((public.app_can('doi_soat') or public.app_can('ke_toan') or public.app__storage_hd_upload(name)) and public.app__storage_hd_quan(name))))
  or (name ~ '^gb[0-9]+/' and (owner_id = auth.uid()::text or ((public.app_can('doi_soat') or public.app__storage_gb_upload(name)) and public.app__storage_hd_quan(name))))));
drop policy if exists phieu_ca_xoa on storage.objects;
create policy phieu_ca_xoa on storage.objects for delete to authenticated using (bucket_id = 'phieu-ca'
  and (owner_id = auth.uid()::text or public.app_can('doi_soat') or public.app__storage_ca_upload(name)) and public.app__storage_ca_xoa(name, owner_id = auth.uid()::text));

-- ===== Đào tạo: người học không tự chấm phiếu của mình (a7b.4, a8.14) — phần "nhân viên xác nhận" vẫn do người học
create or replace function public.app__dt_hoc_need(t trainings) returns void language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if coalesce(public.app_my_employee() = t.employee_id, false) then raise exception 'Đây là phiếu của chính bạn — người học không tự chấm, tự xác nhận hay ghi phần của người hướng dẫn.'; end if;
end $f$;
create or replace function public.app__dt_ngay(p text) returns boolean language plpgsql immutable as $f$
begin return p ~ '^\d{4}-\d{2}-\d{2}$' and to_char(p::date, 'YYYY-MM-DD') = p; exception when others then return false; end $f$;
revoke all on function public.app__dt_hoc_need(trainings), public.app__dt_ngay(text) from public, anon, authenticated;
create or replace function public.app__dt_can_edit(t trainings) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select public.app_my_employee() is distinct from t.employee_id
     and (coalesce(public.app_can('dao_tao'), false) or coalesce(public.app_my_employee() = any(array_remove(array[t.instructor_id, t.cont_trainer_id], null)), false))
$f$;
select pg_temp.va255('app__dt_can_check', 'select public.app__dt_is_ptc(a) or public.app__dt_is_hdc(a, t)', 'select (public.app__dt_is_ptc(a) or public.app__dt_is_hdc(a, t)) and a.employee_id is distinct from t.employee_id');
select pg_temp.va255('app__dt_need', E'  if not public.app__dt_can_edit(t)', E'  perform public.app__dt_hoc_need(t);   -- tệp 255\n  if not public.app__dt_can_edit(t)');
select pg_temp.va255('app_dt_mark', E'  if t.workflow_review_at is not null then', E'  perform public.app__dt_hoc_need(t);   -- tệp 255\n  if t.workflow_review_at is not null then');
select pg_temp.va255('app_dt_check_ok', E'  if not (public.app__dt_can_check(a, t)', E'  perform public.app__dt_hoc_need(t);   -- tệp 255\n  if not (public.app__dt_can_check(a, t)');
select pg_temp.va255('app_dt_day_confirm', E'    if not public.app__dt_can_edit(t)', E'    perform public.app__dt_hoc_need(t);   -- tệp 255\n    if not public.app__dt_can_edit(t)');
select pg_temp.va255('app_dt_dnote_confirm', E'    if not public.app__dt_can_edit(t)', E'    perform public.app__dt_hoc_need(t);   -- tệp 255\n    if not public.app__dt_can_edit(t)');
select pg_temp.va255('app_dt_work_action', E'  if p_action = ''review'' then\n', E'  if p_action = ''review'' then\n    perform public.app__dt_hoc_need(t);   -- tệp 255\n');
select pg_temp.va255('app_dt_get', '''can_review'', coalesce(a.id = public.app__dt_reviewer(), false)', '''can_del'', coalesce(a.system_role = ''chu'', false), ''can_review'', coalesce(a.id = public.app__dt_reviewer(), false) and me_emp is distinct from t.employee_id');

-- ===== a7b.5 + a8.16
select pg_temp.va255('app_dt_day_comment', E'  if p_day not between', E'  if t.workflow_review_at is not null then raise exception ''Phiếu đã có nhận xét cuối.''; end if;   -- tệp 255\n  if p_day not between');
select pg_temp.va255('app_dt_update', E'  if p ? ''start_date'' and coalesce', $n$  -- tệp 255
  if t.workflow_review_at is not null and (
       (p ? 'branch_id' and nullif(p ->> 'branch_id', '')::bigint is distinct from t.branch_id) or (p ? 'start_date' and p ->> 'start_date' is distinct from t.start_date)
       or exists (select 1 from unnest(array['day8_shift', 'day8_date', 'day8_review', 'strengths', 'improvements']) k where p ? k and nullif(trim(p ->> k), '') is distinct from nullif(trim(to_jsonb(t) ->> k), ''))) then
    raise exception 'Phiếu đã có nhận xét cuối — không đổi ngày, cơ sở, nhận xét được nữa.';
  end if;
  if (p ? 'start_date' and not coalesce(public.app__dt_ngay(p ->> 'start_date'), false)) or exists (select 1 from unnest(array['day8_date', 'cont_done_date']) k where p ? k and nullif(p ->> k, '') is not null and not public.app__dt_ngay(p ->> k)) then
    raise exception 'Ngày không hợp lệ — chọn ngày có thật.';
  end if;
  if p ? 'cont_trainer_id' and nullif(p ->> 'cont_trainer_id', '')::bigint = t.employee_id then raise exception 'Người đào tạo tiếp phải là người khác, không phải người học.'; end if;
  if p ? 'start_date' and coalesce$n$);
select pg_temp.va255('app_dt_create', E'  insert into public.trainings(', E'  if not coalesce(public.app__dt_ngay(p ->> ''start_date''), false) then raise exception ''Ngày không hợp lệ — chọn ngày có thật.''; end if;   -- tệp 255\n  insert into public.trainings(');

-- ===== chỉ Chủ xoá phiếu, giữ bản cũ, khôi phục (a7b.3, a8.15, a9.13)
create table if not exists public.training_xoa (
  id bigint generated by default as identity primary key, training_id bigint not null, employee_id bigint, data jsonb not null, ly_do text not null,
  xoa_by bigint, xoa_at text not null, khoi_phuc_by bigint, khoi_phuc_at text);
alter table public.training_xoa enable row level security;
revoke all on public.training_xoa from public, anon, authenticated;
do $$ declare t text; begin   -- chép lại y nguyên thì không báo, không ghi lịch sử mới, không đòi hướng dẫn chính còn làm
  foreach t in array array['app__dt_notify_assignment', 'app__dt_instructor_guard', 'app__dt_sub_notify'] loop
    perform pg_temp.va255(t, E'begin\n', E'begin\n  if coalesce(current_setting(''app.dt_khoi_phuc'', true), '''') = ''1'' then return new; end if;   -- tệp 255\n');
  end loop;
end $$;
drop function if exists public.app_dt_delete(bigint);
create or replace function public.app_dt_delete(p_id bigint, p_reason text default null) returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts; t public.trainings; d jsonb;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ được xoá phiếu đào tạo.'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Ghi lý do xoá phiếu (không thấy ô lý do thì tải lại trang).'; end if;
  select * into t from public.trainings where id = p_id for update;
  if t.id is null then raise exception 'Không tìm thấy phiếu đào tạo.'; end if;
  d := jsonb_build_object('trainings', to_jsonb(t),
    'training_marks', coalesce((select jsonb_agg(to_jsonb(x)) from public.training_marks x where x.training_id = p_id), '[]'),
    'training_days', coalesce((select jsonb_agg(to_jsonb(x)) from public.training_days x where x.training_id = p_id), '[]'),
    'training_followups', coalesce((select jsonb_agg(to_jsonb(x)) from public.training_followups x where x.training_id = p_id), '[]'),
    'training_mark_log', coalesce((select jsonb_agg(to_jsonb(x)) from public.training_mark_log x where x.training_id = p_id), '[]'),
    'training_day_notes', coalesce((select jsonb_agg(to_jsonb(x)) from public.training_day_notes x where x.training_id = p_id), '[]'),
    'tasks', coalesce((select jsonb_agg(k.id) from public.tasks k where k.training_id = p_id), '[]'));
  insert into public.training_xoa(training_id, employee_id, data, ly_do, xoa_by, xoa_at) values (p_id, t.employee_id, d, trim(p_reason), a.id, public.vn_now_text());
  update public.tasks set training_id = null where training_id = p_id;
  delete from public.trainings where id = p_id;
  perform public.app_log('xoa_phieu_dao_tao', 'training=' || p_id || ' lý do: ' || trim(p_reason));
end $f$;
create or replace function public.app_dt_xoa_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ xem được phiếu đào tạo đã xoá.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'training_id', x.training_id, 'employee', coalesce(e.code || ' – ' || e.name, '—'),
      'program', (select pr.name from public.training_programs pr where pr.id = (x.data #>> '{trainings,program_id}')::bigint), 'start_date', x.data #>> '{trainings,start_date}',
      'dat', (select count(*) from jsonb_array_elements(x.data -> 'training_marks') m where m ->> 'level' is not null), 'ly_do', x.ly_do, 'by', public.app__acc_name(x.xoa_by), 'at', x.xoa_at) order by x.id desc)
    from public.training_xoa x left join public.employees e on e.id = x.employee_id where x.khoi_phuc_at is null), '[]');
end $f$;
create or replace function public.app_dt_khoi_phuc(p_id bigint) returns bigint language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts; x public.training_xoa; t public.trainings; b text; c text;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ khôi phục được phiếu đào tạo.'; end if;
  select * into x from public.training_xoa where id = p_id for update;
  if x.id is null then raise exception 'Không tìm thấy bản đã xoá.'; end if;
  if x.khoi_phuc_at is not null then raise exception 'Phiếu này đã được khôi phục.'; end if;
  t := jsonb_populate_record(null::public.trainings, x.data -> 'trainings');
  if not exists (select 1 from public.employees where id = t.employee_id) then raise exception 'Nhân viên của phiếu này không còn trong danh sách — không khôi phục được.'; end if;
  if exists (select 1 from public.trainings where id = t.id or (employee_id = t.employee_id and program_id = t.program_id)) then raise exception 'Nhân viên này đã có phiếu đào tạo mới cùng chương trình — không khôi phục đè lên được.'; end if;
  perform set_config('app.dt_khoi_phuc', '1', true), set_config('app.dt_nolog', '1', true);
  insert into public.trainings select (t).*;
  foreach b in array array['training_marks', 'training_days', 'training_followups', 'training_mark_log', 'training_day_notes'] loop
    execute format('insert into public.%1$I select (jsonb_populate_record(null::public.%1$I, j)).* from jsonb_array_elements($1) j', b) using x.data -> b;
  end loop;
  perform set_config('app.dt_khoi_phuc', '', true), set_config('app.dt_nolog', '', true);
  update public.tasks set training_id = t.id where training_id is null and id in (select v::bigint from jsonb_array_elements_text(x.data -> 'tasks') v);
  update public.training_xoa set khoi_phuc_by = a.id, khoi_phuc_at = public.vn_now_text() where id = p_id;
  perform public.app_log('khoi_phuc_phieu_dao_tao', 'training=' || t.id);
  return t.id;
end $f$;
revoke all on function public.app_dt_delete(bigint, text), public.app_dt_xoa_list(), public.app_dt_khoi_phuc(bigint) from public, anon;
grant execute on function public.app_dt_delete(bigint, text), public.app_dt_xoa_list(), public.app_dt_khoi_phuc(bigint) to authenticated;
revoke all on function public.app__gh_seen(delivery_invoices, jsonb, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('255_hang_hoa_dao_tao_vua.sql') on conflict (file) do nothing;

  $m255$;
  t2 := clock_timestamp();
  foreach t in array ds loop execute format($q$insert into _so255 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'sua_by' - 'sua_tu')::text), '' order by md5((to_jsonb(x) - 'sua_by' - 'sua_tu')::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so255 select 2, 'phải trả kho ' || coalesce(b.id::text, 'tất cả') || ' ' || m, public.app__nh_month_total(b.id, m)::text from (select id from public.branches union all select null) b cross join (select distinct left(work_date, 7) m from public.delivery_invoices) z;
  insert into _so255 select 2, 'lãi / chi phí ' || b.id || ' ' || m, md5((public.app__fin_full(b.id, m) -> 'totals')::text) from public.branches b cross join (select distinct left(work_date, 7) m from public.shift_reports union select distinct left(work_date, 7) from public.delivery_invoices) z;
  for t in select distinct left(work_date, 7) from public.delivery_invoices loop begin insert into _so255 values (2, 'hh_month ' || t, md5(public.app_hh_month(t)::text)); exception when others then insert into _so255 values (2, 'hh_month ' || t, 'lỗi ' || sqlerrm); end; end loop;
  insert into _so255 select 2, 'phiếu đào tạo', md5(coalesce(string_agg(x.id || ':' || public.app__dt_summary(x)::text, ',' order by x.id), '')) from public.trainings x;
  select string_agg(p.polname, ', ' order by p.polname) into p2 from pg_policy p where p.polrelid = 'storage.objects'::regclass;
  select count(*), string_agg(coalesce(a.b, b.b) || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(b.so, '-'), E'\n') into n, kq from (select * from _so255 where lan = 1) a full join (select * from _so255 where lan = 2) b on b.b = a.b where a.so is distinct from b.so;
  raise exception 'REPORT>> so % số, đổi (phải 0): % % · luật kho tệp % · đang chờ QL xác nhận mà có món chưa ảnh: % · giao bù tay trỏ dòng phiếu chưa đối soát: % · phiếu đào tạo có ngày sai: % · đọc số % ms · nạp tệp % ms',
    (select count(*) from _so255 where lan = 1), n, coalesce(E'\n' || kq, ''), case when p1 = p2 then 'đủ tên như cũ' else 'KHÁC ' || p1 || ' → ' || p2 end,
    (select count(distinct i.id) from public.delivery_invoices i join public.delivery_lines l on l.invoice_id = i.id where i.state <> 'dang_chuyen' and i.recon_at is null and coalesce(l.qty_checked, l.qty_received, 0) > 0 and not exists (select 1 from public.delivery_photo_lines p where p.line_id = l.id)),
    (select count(*) from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where l.bu_followup_id is not null and i.recon_at is null),
    (select count(*) from public.trainings x where not coalesce(public.app__dt_ngay(x.start_date), false)), round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000);
end $thu255$;
