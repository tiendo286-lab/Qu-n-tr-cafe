-- CHẠY THỬ tệp 244 trên máy chủ thật: nạp nguyên tệp, so số dòng + dấu vân của 20 bảng và bảng công trước / sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- Sinh từ supabase/244_lich_viec_danh_gia.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu244$
declare ds text[] := array['tasks', 'pc_steps', 'pc_tasks', 'pc_items', 'pc_penalties', 'pc_assign', 'pc_sched', 'handover_items', 'weekly_schedule_entries', 'schedule_published', 'schedule_closures', 'order_entries', 'shift_reports', 'shift_report_staff', 'employees', 'accounts', 'notifications', 'eval_marks', 'employee_commitments', 'support_reads']; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; u text; kq text; n int; b1 text; b2 text; w1 text; w2 text; m1 text; p1 text; p2 text; buoc int; viec int; ca int; anh text; t text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so244(lan int, b text, so text) on commit drop;
  foreach t in array ds loop execute format($q$insert into _so244 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'rv_due')::text), '' order by md5((to_jsonb(x) - 'rv_due')::text))), '') from public.%I x$q$, t, t); end loop;
  b1 := md5((public.app_bang_cong('2026-11') -> 'rows')::text || (public.app_bang_cong('2026-12') -> 'rows')::text);
  select string_agg(p.polname || ' ' || p.polcmd::text, ', ' order by p.polname) into p1 from pg_policy p where p.polrelid = 'storage.objects'::regclass;
  select md5(string_agg(j.job || ':' || b.id || ':' || w.k || ':' || public.app__pc_who(j.job, w.k, b.id)::text, ',' order by j.job, b.id, w.k)) into w1 from public.pc_jobs j cross join public.branches b cross join unnest(array['branch', 'check', 'kt']) w(k);
  t1 := clock_timestamp();
  execute $m244$
-- 244 — XẾP LỊCH, CÔNG VIỆC, ĐÁNH GIÁ: sửa theo đợt rà soát (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao. Lúc chạy KHÔNG đổi dòng dữ liệu nào.
-- C30 Phiếu chốt ca không tự đưa người Ngừng làm vào (ca từ ngày ngừng trở đi). Ca đã xếp, ca đã ghi, giờ công không đụng.
-- C31 Tuần đã công bố thì "Xếp theo order & lịch cố định" bị chặn như Xóa lịch tuần. Order không nhận khi tuần đã bắt đầu xếp.
-- C39 Ảnh Báo xong việc tự thêm (pc<id>/) và ảnh đánh giá (dg/<nv>/) tải lên được; bắt buộc ảnh thì ảnh phải có thật trong kho. C40 Chỉ người liên quan xem được các ảnh này.
-- C41 Bàn giao ca chỉ thành việc khi phiếu đã gửi; sửa / xoá dòng đã thành việc thì báo lại từng dòng.
-- C42 Người Ngừng làm / bị khoá: không tự giao, không thông báo, không ghi phạt mới; bước đang mở thành "chưa có người nhận" + báo quản lý; đi làm lại không bị phạt dồn.
-- Kèm: giao việc tự kiểm tra hiện ở Việc tôi đã giao; gia hạn đang chờ không ghi phạt, được duyệt thì bỏ dòng phạt chờ; giao lại việc quá hạn phải chọn hạn mới;
--      phạt nội quy: người trống ngày vào làm tính từ ngày tạo hồ sơ, một dòng / người; Xem như không lỗi vì ghi khi đọc.
-- Hàm dùng chung (phần tiền / lương cũng dùng) chỉ VÁ đúng đoạn trên bản đang chạy: app_ca_open, app__ca_save_core, app_ca_recon_handover_save.

create or replace function pg_temp.va244(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 244: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== người đang làm / lúc đi làm lại
create table if not exists public.viec_di_lam_lai (account_id bigint primary key references public.accounts(id) on delete cascade, at text not null);   -- lúc đi làm lại / được mở khoá gần nhất
alter table public.viec_di_lam_lai enable row level security;
revoke all on public.viec_di_lam_lai from public, anon, authenticated;
alter table public.tasks add column if not exists rv_due text;   -- hạn kiểm tra mới, khi đổi người kiểm tra lúc đã quá hạn

create or replace function public.app__acc_dang_lam(p_acc bigint) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from public.accounts a left join public.employees e on e.id = a.employee_id
                  where a.id = p_acc and coalesce(a.locked, 0) = 0 and (a.employee_id is null or coalesce(e.status, '') = 'Đang làm'))
$f$;
create or replace function public.app__phat_duoc(p_acc bigint, p_due text) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select public.app__acc_dang_lam(p_acc) and coalesce(p_due, '') > coalesce((select v.at from public.viec_di_lam_lai v where v.account_id = p_acc), '')
$f$;
create or replace function public.app__viec_notify(p_acc bigint, p_title text, p_body text, p_link text) returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if public.app__acc_dang_lam(p_acc) then perform public.app__notify(p_acc, p_title, p_body, p_link); end if;
end $f$;
create or replace function public.app__viec_di_lam_lai_trg() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if TG_TABLE_NAME = 'employees' then
    if coalesce(OLD.status, '') <> 'Đang làm' and NEW.status = 'Đang làm' then
      insert into public.viec_di_lam_lai(account_id, at) select a.id, public.vn_now_text() from public.accounts a where a.employee_id = NEW.id
      on conflict (account_id) do update set at = excluded.at;
    end if;
  elsif coalesce(OLD.locked, 0) <> 0 and coalesce(NEW.locked, 0) = 0 then
    insert into public.viec_di_lam_lai(account_id, at) values (NEW.id, public.vn_now_text()) on conflict (account_id) do update set at = excluded.at;
  end if;
  return null;
end $f$;
drop trigger if exists viec_di_lam_lai on public.employees;
create trigger viec_di_lam_lai after update of status on public.employees for each row execute function public.app__viec_di_lam_lai_trg();
drop trigger if exists viec_di_lam_lai on public.accounts;
create trigger viec_di_lam_lai after update of locked on public.accounts for each row execute function public.app__viec_di_lam_lai_trg();

-- bước đang mở của người ngừng làm / bị khoá → chưa có người nhận, báo quản lý (mỗi cơ sở một thông báo mỗi lượt dò)
create or replace function public.app__viec_don() returns void language plpgsql security definer set search_path to 'public' as $f$
declare s record; k record; b record; x bigint; con int; ds jsonb := '[]';
begin
  for s in select st.id, t.branch_id, t.title from public.pc_steps st join public.pc_tasks t on t.id = st.task_id
            where st.done_at is null and t.done_at is null and exists (select 1 from unnest(st.accounts) u where not public.app__acc_dang_lam(u)) loop
    update public.pc_steps set accounts = array(select u from unnest(accounts) with ordinality q(u, o) where public.app__acc_dang_lam(u) order by o) where id = s.id
    returning cardinality(accounts) into con;
    if con = 0 then ds := ds || jsonb_build_object('b', s.branch_id, 't', s.title); end if;
  end loop;
  for k in select q.* from (select t.id, t.branch_id, t.content, t.giver_id, case when t.status = 'cho_duyet' then coalesce(t.reviewer_id, t.giver_id, t.created_by) else t.assignee_id end ai
                              from public.tasks t where t.cv_kind is null and t.cancelled_at is null and t.status in ('da_giao', 'dang_xu_ly', 'cho_duyet')) q
            where q.ai is not null and not public.app__acc_dang_lam(q.ai) loop
    insert into public.notification_events(event_key, created_at)
    values ('ngung:' || k.id || ':' || k.ai || ':' || coalesce((select v.at from public.viec_di_lam_lai v where v.account_id = k.ai), ''), public.vn_now_text()) on conflict do nothing;
    if found then
      ds := ds || jsonb_build_object('b', k.branch_id, 't', k.content);
      if not exists (select 1 from public.accounts a where a.id = k.giver_id and a.system_role in ('chu', 'ql_tong')) and not coalesce(k.giver_id = any(public.app__pc_who(1, 'branch', k.branch_id)), false) then
        perform public.app__viec_notify(k.giver_id, 'Việc chưa có người nhận', k.content || E'\nNgười đang giữ việc đã ngừng làm hoặc bị khoá — bấm Đổi người.', '/viec');
      end if;
    end if;
  end loop;
  for b in select nullif(e ->> 'b', '')::bigint br, count(*) n, string_agg(e ->> 't', E'\n' order by e ->> 't') txt from jsonb_array_elements(ds) e group by 1 loop
    for x in select a.id from public.accounts a where a.system_role in ('chu', 'ql_tong') or a.id = any(public.app__pc_who(1, 'branch', b.br)) loop
      perform public.app__viec_notify(x, b.n || ' việc chưa có người nhận' || coalesce(' · ' || public.app__pc_bcode(b.br), ''), left(b.txt, 600) || E'\nNgười được giao đã ngừng làm hoặc bị khoá — vào Tất cả công việc bấm Giao người.', '/viec');
    end loop;
  end loop;
end $f$;
create or replace function public.app__viec_qua_han(p_step bigint) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from public.pc_steps s where s.id = p_step and s.done_at is null
     and (s.due_at < public.vn_now_text() or exists (select 1 from public.pc_items i where i.task_id = s.task_id and i.done_at is null and i.due_at < public.vn_now_text())))
$f$;
revoke all on function public.app__acc_dang_lam(bigint), public.app__phat_duoc(bigint, text), public.app__viec_notify(bigint, text, text, text), public.app__viec_di_lam_lai_trg(), public.app__viec_don(),
  public.app__viec_qua_han(bigint) from public, anon, authenticated;

select pg_temp.va244('app__pc_who', $o$where exists(select 1 from public.accounts a where a.id = x and coalesce(a.locked, 0) = 0))$o$, $n$where public.app__acc_dang_lam(x))$n$);

-- ===== lượt dò công việc
select pg_temp.va244('app__pc_tick', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app__pc_tick', '  -- G. Báo hạn (bước 127)', E'  perform public.app__viec_don();   -- tệp 244: người ngừng làm / bị khoá\n\n  -- G. Báo hạn (bước 127)');
-- C41: chỉ phiếu đã gửi; hạn phân loại tính từ lúc gửi phiếu
select pg_temp.va244('app__pc_tick', $o$    for p in select h.* from public.handover_items h
              where h.done_at is null$o$, $n$    for p in select h.id, h.content, h.branch_id, h.created_by, greatest(h.created_at, r0.completed_at) created_at
               from public.handover_items h left join public.shift_reports r0 on r0.id = h.report_id
              where (h.report_id is null or r0.status = 'hoan_thanh') and h.done_at is null$n$);
select pg_temp.va244('app__pc_tick', 'if a is null then continue; end if;', 'if a is null or not public.app__acc_dang_lam(a) then continue; end if;');
-- gia hạn đang chờ: không báo quá hạn, không ghi phạt
select pg_temp.va244('app__pc_tick', $o$and k.assignee_id is not null and k.due_date is not null
      union all
      select 'gvr:'$o$, $n$and k.assignee_id is not null and k.due_date is not null and k.ext_days is null
      union all
      select 'gvr:'$n$);
select pg_temp.va244('app__pc_tick', $o$and k.assignee_id is not null and k.cv_kind is null
      union all$o$, $n$and k.assignee_id is not null and k.cv_kind is null and k.ext_days is null
      union all$n$);
select pg_temp.va244('app__pc_tick', $o$st.due_at is not null and st.due_at < nw
$o$, $n$st.due_at is not null and st.due_at < nw and public.app__phat_duoc(x, st.due_at)
$n$);
select pg_temp.va244('app__pc_tick', $o$t2.job in (11, 12, 13, 14) and coalesce(sc2.fine, j.fine) > 0 and not t2.extra$o$, $n$t2.job in (11, 12, 13, 14) and coalesce(sc2.fine, j.fine) > 0 and not t2.extra and public.app__phat_duoc(x, d.due)$n$);
select pg_temp.va244('app__pc_tick', $o$and q.due < nw and q.acc is not null$o$, $n$and q.due < nw and q.acc is not null and public.app__phat_duoc(q.acc, q.due)$n$);
-- hạn kiểm tra mới khi đổi người kiểm tra
select pg_temp.va244('app__pc_tick', $o$             public.app__pc_add(k.submitted_at, nullif((select steps->2->>'d' from public.pc_jobs where job = 24), '')::numeric)
        from$o$, $n$             coalesce(k.rv_due, public.app__pc_add(k.submitted_at, nullif((select steps->2->>'d' from public.pc_jobs where job = 24), '')::numeric))
        from$n$);
select pg_temp.va244('app__pc_tick', $o$'Kiểm tra', public.app__pc_add(k.submitted_at, nullif((select steps->2->>'d' from public.pc_jobs where job = 24), '')::numeric)$o$,
  $n$'Kiểm tra', coalesce(k.rv_due, public.app__pc_add(k.submitted_at, nullif((select steps->2->>'d' from public.pc_jobs where job = 24), '')::numeric))$n$);
-- Xem như (giao dịch chỉ đọc): bỏ qua phần ghi
select pg_temp.va244('app__pc_tick_soon', E'begin\n  if coalesce(', E'begin\n  if current_setting(''transaction_read_only'') = ''on'' then return; end if;   -- tệp 244: đang Xem như\n  if coalesce(');
select pg_temp.va244('app_ht_get', $o$  insert into public.support_reads(request_id, account_id, last_read_id) values (r.id, a.id, coalesce(last_id, 0))
  on conflict (request_id, account_id) do update set last_read_id = greatest(public.support_reads.last_read_id, excluded.last_read_id);
  -- đánh dấu đã đọc các thông báo trỏ tới yêu cầu này
  update public.notifications set read_at = public.vn_now_text() where account_id = a.id and read_at is null and link = '/ho-tro/chi-tiet?id=' || r.id;
$o$, $n$  if current_setting('transaction_read_only') <> 'on' then   -- tệp 244: đang Xem như thì không ghi
  insert into public.support_reads(request_id, account_id, last_read_id) values (r.id, a.id, coalesce(last_id, 0))
  on conflict (request_id, account_id) do update set last_read_id = greatest(public.support_reads.last_read_id, excluded.last_read_id);
  -- đánh dấu đã đọc các thông báo trỏ tới yêu cầu này
  update public.notifications set read_at = public.vn_now_text() where account_id = a.id and read_at is null and link = '/ho-tro/chi-tiet?id=' || r.id;
  end if;
$n$);

-- ===== Việc tự tạo / giao việc riêng
select pg_temp.va244('app_pc_check', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_pc_check', $o$coalesce(w.accounts, '{}'), nw$o$, $n$array(select u from unnest(w.accounts) u where public.app__acc_dang_lam(u)), nw$n$);
select pg_temp.va244('app_pc_mine', $o$and coalesce(k.reviewer_id, k.giver_id) is distinct from a.id and k.ext_days is null$o$, $n$and not (k.status = 'cho_duyet' and coalesce(k.reviewer_id, k.giver_id, k.created_by) = a.id) and k.ext_days is null$n$);
select pg_temp.va244('app__gv_json', $o$'review_due', case when k.status = 'cho_duyet' then public.app__pc_add(k.submitted_at, (select nullif(steps->2->>'d', '')::numeric from public.pc_jobs where job = 24)) end,$o$,
  $n$'review_due', case when k.status = 'cho_duyet' then coalesce(k.rv_due, public.app__pc_add(k.submitted_at, (select nullif(steps->2->>'d', '')::numeric from public.pc_jobs where job = 24))) end,
    'trong', k.cancelled_at is null and coalesce(case when k.status in ('da_giao', 'dang_xu_ly') then not public.app__acc_dang_lam(k.assignee_id)
                                                      when k.status = 'cho_duyet' then not public.app__acc_dang_lam(coalesce(k.reviewer_id, k.giver_id, k.created_by)) end, false),$n$);

create or replace function public.app__gv_nguoi(p_acc bigint) returns void language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if p_acc is not null and not public.app__acc_dang_lam(p_acc) then raise exception '% đã ngừng làm hoặc tài khoản đang khoá — chọn người khác.', coalesce(public.app__acc_name(p_acc), 'Người này'); end if;
end $f$;
-- hạn mới khi giao lại: đúng dạng và sau bây giờ
create or replace function public.app__gv_han_moi(p_due text) returns text language plpgsql stable security definer set search_path to 'public' as $f$
declare d text[]; v text;
begin
  if nullif(trim(coalesce(p_due, '')), '') is null then return null; end if;
  d := public.app__gv_due(p_due); v := d[1] || ' ' || d[2] || ':00';
  if v <= public.vn_now_text() then raise exception 'Chọn hạn mới sau thời điểm hiện tại.'; end if;
  return v;
end $f$;
revoke all on function public.app__gv_nguoi(bigint), public.app__gv_han_moi(text) from public, anon, authenticated;
select pg_temp.va244('app_gv_create', E'  d := public.app__gv_due(', E'  perform public.app__gv_nguoi(who), public.app__gv_nguoi(rv);\n  d := public.app__gv_due(');
select pg_temp.va244('app_gv_classify', E'  d := public.app__gv_due(', E'  perform public.app__gv_nguoi(who), public.app__gv_nguoi(rv);\n  d := public.app__gv_due(');
select pg_temp.va244('app_gv_review', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_gv_accept', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_gv_ext', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_gv_ext_decide', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_gv_ext_decide', E'  if p_ok then\n', $n$  if p_ok then
    update public.pc_penalties set status = 'bo', reason = 'Được duyệt gia hạn', decided_by = a.id, decided_at = public.vn_now_text()   -- tệp 244: chỉ dòng còn chờ của hạn cũ
     where src = 'tk' and ref_id = p_task and status = 'cho' and key = 'tk:' || k.id || ':work:' || k.due_date || coalesce(k.due_time, '') || ':' || k.assignee_id;
$n$);
select pg_temp.va244('app_gv_submit', 'perform public.app__notify(', 'perform public.app__viec_notify(');
select pg_temp.va244('app_gv_submit', $o$result_photo = p_photo,
$o$, $n$result_photo = p_photo, rv_due = null,
$n$);

drop function if exists public.app_gv_reassign(bigint, bigint, bigint);
create or replace function public.app_gv_reassign(p_task bigint, p_assignee bigint, p_reviewer bigint, p_due text default null) returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app__need(null); k public.tasks; doi_lam boolean; doi_kt boolean; han text; moi text; nw text := public.vn_now_text();
begin
  select * into k from public.tasks where id = p_task for update;
  if k.id is null or k.cancelled_at is not null or k.status in ('hoan_thanh', 'chua_phan_cong') then raise exception 'Không đổi người được ở bước này.'; end if;
  if not (coalesce(a.id = k.giver_id, false) or a.system_role in ('chu', 'ql_tong')) then raise exception 'Chỉ người giao việc, Chủ hoặc Quản lý tổng đổi người.'; end if;
  if coalesce(p_reviewer, k.reviewer_id) = coalesce(p_assignee, k.assignee_id) then raise exception 'Người kiểm tra phải khác người làm.'; end if;
  doi_lam := p_assignee is not null and p_assignee is distinct from k.assignee_id;
  doi_kt := p_reviewer is not null and p_reviewer is distinct from k.reviewer_id;
  if doi_lam then perform public.app__gv_nguoi(p_assignee); end if;
  if doi_kt then perform public.app__gv_nguoi(p_reviewer); end if;
  moi := public.app__gv_han_moi(p_due);
  han := case when doi_lam and k.status in ('da_giao', 'dang_xu_ly') then k.due_date || ' ' || coalesce(k.due_time, '23:59') || ':00'
              when doi_kt and k.status = 'cho_duyet' then public.app__gv_json(p_task) ->> 'review_due' end;
  if han < nw and moi is null then raise exception 'Việc đã quá hạn — chọn hạn mới cho người nhận.'; end if;
  update public.tasks set assignee_id = coalesce(p_assignee, assignee_id), reviewer_id = coalesce(p_reviewer, reviewer_id),
         status = case when doi_lam and status = 'dang_xu_ly' then 'da_giao' else status end,
         due_date = case when moi is not null and doi_lam and status <> 'cho_duyet' then left(moi, 10) else due_date end,
         due_time = case when moi is not null and doi_lam and status <> 'cho_duyet' then substr(moi, 12, 5) else due_time end,
         rv_due = case when moi is not null and doi_kt and status = 'cho_duyet' then moi else rv_due end,
         ext_days = case when doi_lam then null else ext_days end, ext_reason = case when doi_lam then null else ext_reason end, ext_at = case when doi_lam then null else ext_at end
   where id = p_task;
  perform public.app__gv_ev(p_task, a.id, 'doi_nguoi', 'Đổi người · làm: ' || coalesce(public.app__acc_name(coalesce(p_assignee, k.assignee_id)), '—') || ' · kiểm tra: ' || coalesce(public.app__acc_name(coalesce(p_reviewer, k.reviewer_id)), '—')
    || case when moi is not null and han is not null then ' · hạn mới ' || to_char(moi::timestamp, 'DD/MM HH24:MI') else '' end, null);
  if doi_lam then
    perform public.app__viec_notify(p_assignee, 'Việc được giao cho bạn', k.content, '/viec');
    if k.assignee_id is not null and k.assignee_id <> a.id then   -- bước 126: người làm cũ biết việc đã chuyển
      perform public.app__viec_notify(k.assignee_id, 'Việc đã chuyển cho người khác', k.content || ' · giờ do ' || public.app__acc_name(p_assignee) || ' làm', '/viec');
    end if;
  end if;
end $f$;
drop function if exists public.app_pc_reassign(bigint, bigint[]);
create or replace function public.app_pc_reassign(p_task bigint, p_accounts bigint[], p_due text default null) returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app__need('hop_giao_viec'); s public.pc_steps; t public.pc_tasks; x bigint; moi text; nw text := public.vn_now_text(); them boolean;
begin
  if a.system_role not in ('chu', 'ql_tong') then raise exception 'Chỉ Chủ hoặc Quản lý tổng đổi người làm.'; end if;
  select * into t from public.pc_tasks where id = p_task;
  select * into s from public.pc_steps where task_id = p_task and done_at is null order by id desc limit 1 for update;
  if s.id is null or t.done_at is not null then raise exception 'Việc đã xong.'; end if;
  them := not (coalesce(p_accounts, '{}') <@ s.accounts);
  foreach x in array coalesce(p_accounts, '{}') loop if not x = any(s.accounts) then perform public.app__gv_nguoi(x); end if; end loop;
  moi := public.app__gv_han_moi(p_due);
  if them and moi is null and public.app__viec_qua_han(s.id) then raise exception 'Việc đã quá hạn — chọn hạn mới cho người nhận.'; end if;
  update public.pc_steps set accounts = coalesce(p_accounts, '{}'), due_at = case when moi is not null and due_at is not null then moi else due_at end where id = s.id;
  if moi is not null then update public.pc_items set due_at = moi where task_id = p_task and done_at is null and due_at < nw; end if;
  foreach x in array coalesce(p_accounts, '{}') loop
    if not x = any(s.accounts) then perform public.app__viec_notify(x, 'Việc được giao cho bạn: ' || s.name, t.title || case when moi is not null then ' · hạn ' || to_char(moi::timestamp, 'DD/MM HH24:MI') else '' end, '/viec'); end if;
  end loop;
  perform public.app_log('pc_reassign', 'task=' || p_task);
end $f$;
revoke all on function public.app_gv_reassign(bigint, bigint, bigint, text), public.app_pc_reassign(bigint, bigint[], text) from public, anon;
grant execute on function public.app_gv_reassign(bigint, bigint, bigint, text), public.app_pc_reassign(bigint, bigint[], text) to authenticated;
-- chuyển hàng loạt ở Bảng phân công: việc đã quá hạn giữ người cũ (đổi từng việc để chọn hạn mới)
select pg_temp.va244('app_pc_assign_save', $o$      update public.pc_steps set accounts = public.app__pc_who(t.job,$o$, $n$      if public.app__viec_qua_han(t.id) and exists (select 1 from public.pc_steps s9 where s9.id = t.id
           and not (public.app__pc_who(t.job, (select steps->s9.step->>'who' from public.pc_jobs where job = t.job), p_branch) <@ s9.accounts)) then continue; end if;   -- tệp 244
      update public.pc_steps set accounts = public.app__pc_who(t.job,$n$);
select pg_temp.va244('app_pc_custom_save', $o$and t.branch_id = br and t.done_at is null and s.done_at is null;$o$, $n$and t.branch_id = br and t.done_at is null and s.done_at is null
         and not (public.app__viec_qua_han(s.id) and not (case when s.name = 'Kiểm tra' then public.app__pc_who(jid, 'check', br) else public.app__pc_who(jid, 'branch', br) end <@ s.accounts));   -- tệp 244$n$);

-- ===== ảnh: bắt buộc thì phải có thật trong kho
create or replace function public.app__anh_co(p_name text) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from storage.objects o where o.bucket_id = 'phieu-ca' and o.name = p_name)
$f$;
revoke all on function public.app__anh_co(text) from public, anon, authenticated;
select pg_temp.va244('app_pc_report_done', $o$raise exception 'Cần ít nhất 1 ảnh mới báo xong được.'; end if;$o$, $n$raise exception 'Cần ít nhất 1 ảnh mới báo xong được.'; end if;
  if j.need_photo and exists (select 1 from unnest(ph) f where f !~ ('^pc' || p_task || '/') or not public.app__anh_co(f)) then raise exception 'Ảnh chưa tải lên được — chọn lại ảnh rồi bấm Báo xong.'; end if;$n$);
select pg_temp.va244('app_gv_submit', $o$raise exception 'Cần ảnh kết quả.'; end if;$o$, $n$raise exception 'Cần ảnh kết quả.'; end if;
  if not public.app__anh_co(p_photo) then raise exception 'Ảnh chưa tải lên được — chọn lại ảnh rồi bấm Báo xong.'; end if;$n$);

-- ===== luật kho ảnh phieu-ca
create or replace function public.app__storage_viec_upload(p_name text) returns boolean language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); m text[];
begin
  if a.id is null then return false; end if;
  m := regexp_match(coalesce(p_name, ''), '^pc([0-9]{1,15})/[^/]+$');
  if m is not null then   -- ảnh Báo xong: người được giao bước đang mở của việc đó, hoặc Chủ
    return exists (select 1 from public.pc_tasks t join lateral (select s.accounts from public.pc_steps s where s.task_id = t.id and s.done_at is null order by s.id desc limit 1) c on true
                    where t.id = m[1]::bigint and t.done_at is null and (a.id = any(c.accounts) or a.system_role = 'chu'));
  end if;
  m := regexp_match(coalesce(p_name, ''), '^dg/([0-9]{1,15})/[^/]+$');
  if m is not null then return coalesce(public.app_can('doi_soat'), false) and exists (select 1 from public.employees e where e.id = m[1]::bigint); end if;
  return false;
end $f$;
create or replace function public.app__storage_viec_doc(p_name text) returns boolean language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); m text[];
begin
  if a.id is null then return false; end if;
  if p_name ~ '^dg/' then
    m := regexp_match(p_name, '^dg/([0-9]{1,15})/');
    return a.system_role in ('chu', 'ql_tong') or coalesce(public.app_can('doi_soat'), false) or coalesce(m[1]::bigint = a.employee_id, false);
  end if;
  if a.system_role in ('chu', 'ql_tong', 'ql') or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('hop_giao_viec'), false) then return true; end if;
  m := regexp_match(p_name, '^pc([0-9]{1,15})/');
  if m is not null then return exists (select 1 from public.pc_steps s where s.task_id = m[1]::bigint and (a.id = any(s.accounts) or coalesce(s.done_by = a.id, false))); end if;
  m := regexp_match(p_name, '^cv([0-9]{1,15})/');
  return m is not null and exists (select 1 from public.tasks t where t.id = m[1]::bigint
     and (a.id in (coalesce(t.assignee_id, 0), coalesce(t.reviewer_id, 0), coalesce(t.giver_id, 0), coalesce(t.created_by, 0), coalesce(t.watcher_id, 0), coalesce(t.backup_id, 0))
          or a.id = any(public.app__pc_who(24, 'branch', t.branch_id))
          or exists (select 1 from public.task_events e where e.task_id = t.id and e.by_account = a.id)));
end $f$;
revoke all on function public.app__storage_viec_upload(text), public.app__storage_viec_doc(text) from public, anon;
grant execute on function public.app__storage_viec_upload(text), public.app__storage_viec_doc(text) to authenticated;
drop policy if exists viec_danh_gia_anh_them on storage.objects;
create policy viec_danh_gia_anh_them on storage.objects for insert to authenticated with check (bucket_id = 'phieu-ca' and name ~ '^(pc[0-9]+|dg)/' and public.app__storage_viec_upload(name));
drop policy if exists phieu_ca_doc on storage.objects;
create policy phieu_ca_doc on storage.objects for select to authenticated
  using (bucket_id = 'phieu-ca' and (select public.app_staff()) and (name !~ '^(dg|pc[0-9]+|cv[0-9]+)/' or public.app__storage_viec_doc(name)));

-- ===== C30, C31, order
select pg_temp.va244('app_ca_open', $o$     where e.week_id = w.id and e.weekday = wd and e.branch_id = p_branch and e.state = 'ĐÃ XẾP'$o$, $n$     where e.week_id = w.id and e.weekday = wd and e.branch_id = p_branch and e.state = 'ĐÃ XẾP'
       and not exists (select 1 from public.employees ng where ng.id = e.employee_id and ng.status = 'Ngừng làm'
                          and p_date >= left(coalesce(ng.stopped_at, to_char(public.vn_now(), 'YYYY-MM-DD')), 10))   -- tệp 244: ca từ ngày ngừng trở đi$n$);
select pg_temp.va244('app_master_auto', E'  if st is not null then\n', $n$  if exists (select 1 from public.schedule_published where week_id = p_week) then   -- tệp 244: cùng luật với Xóa lịch tuần
    raise exception 'Tuần này đã chốt ít nhất một lần và nhân viên đã thấy lịch, không xếp lại từ đầu được. Hãy sửa trực tiếp rồi chốt lại.';
  end if;
  if st is not null then
$n$);
select pg_temp.va244('app_submit_order', E'  shifts := public.app__shifts();\n', $n$  if public.app__week_status(p_week) is not null then raise exception 'Tuần này đã bắt đầu xếp lịch nên không nhận order nữa. Muốn đổi thì báo quản lý.'; end if;   -- tệp 244
  shifts := public.app__shifts();
$n$);

-- ===== C41: dòng bàn giao đã thành việc
select pg_temp.va244('app__ca_save_core', $o$                            'handover_ids', h_ids, 'debt_ids', d_ids);$o$, $n$                            'handover_ids', h_ids, 'debt_ids', d_ids,
    'handover_giu', coalesce((select jsonb_agg(jsonb_build_object('id', h9.id, 'content', h9.content, 'task_id', h9.task_id) order by h9.id) from public.handover_items h9
       where h9.report_id = r.id and h9.task_id is not null   -- tệp 244: sửa / xoá dòng đã thành việc → giữ nguyên và báo lại
         and (h9.id in (select q9::bigint from jsonb_array_elements_text(coalesce(p -> 'handover_xoa', '[]')) q9)
              or exists (select 1 from jsonb_array_elements(coalesce(p -> 'handover', '[]')) q8 where nullif(q8 ->> 'id', '')::bigint = h9.id and trim(coalesce(q8 ->> 'content', '')) is distinct from h9.content))), '[]'::jsonb));$n$);
select pg_temp.va244('app_ca_recon_handover_save', $o$  -- chỉ đổi khi có khác; khác mà không lý do → từ chối$o$, $n$  if exists (select 1 from public.handover_items h9 where h9.report_id = r.id and h9.task_id is not null   -- tệp 244
              and not exists (select 1 from jsonb_array_elements(coalesce(p_items, '[]')) q9 where nullif(q9 ->> 'id', '')::bigint = h9.id and trim(coalesce(q9 ->> 'content', '')) = trim(h9.content))) then
    raise exception 'Có dòng bàn giao đã vào Công việc nên không sửa / xoá ở đây được — tải lại trang, rồi xử lý ở Công việc.';
  end if;
  -- chỉ đổi khi có khác; khác mà không lý do → từ chối$n$);

-- ===== phạt nội quy / cam kết
create or replace function public.app__tl_commit_due(e employees) returns date language sql stable set search_path to 'public' as $f$
  select greatest(
    case when coalesce(e.start_date, '') ~ '^\d{4}-\d{2}-\d{2}' then left(e.start_date, 10)::date
         when coalesce(e.created_at, '') ~ '^\d{4}-\d{2}-\d{2}' then left(e.created_at, 10)::date end,   -- tệp 244: trống ngày vào làm → ngày tạo hồ sơ
    (select max(left(v.at, 10)::date) from public.viec_di_lam_lai v join public.accounts a on a.id = v.account_id where a.employee_id = e.id),   -- đi làm lại: tính lại từ ngày đó
    date '2026-11-29') + 12
$f$;
select pg_temp.va244('app__tl_penalty_tick', E'begin\n', E'begin\n  if current_setting(''transaction_read_only'') = ''on'' then return; end if;   -- tệp 244: đang Xem như\n');
select pg_temp.va244('app__tl_penalty_tick', 'from public.accounts a where a.employee_id = e.id) aid,', E'from public.accounts a where a.employee_id = e.id and coalesce(a.locked, 0) = 0) aid,\n                 min(d.published_at) filter (where r.doc_id is null) pub,');
select pg_temp.va244('app__tl_penalty_tick', 'x.due::date < today', $n$x.due::date < today
     and not exists (select 1 from public.pc_penalties p9 where p9.src = 'nq' and p9.key like 'nq:' || x.eid || ':%' and p9.detected_at >= x.pub)   -- tệp 244: một dòng / người tới khi đọc đủ$n$);
select pg_temp.va244('app__tl_penalty_tick', E'(select min(a.id) from public.accounts a where a.employee_id = e.id),\n', E'(select min(a.id) from public.accounts a where a.employee_id = e.id and coalesce(a.locked, 0) = 0),\n');
select pg_temp.va244('app__tl_penalty_tick', E'exists (select 1 from public.accounts a where a.employee_id = e.id)\n', E'exists (select 1 from public.accounts a where a.employee_id = e.id and coalesce(a.locked, 0) = 0)\n');

insert into public.app_migrations(file) values ('244_lich_viec_danh_gia.sql') on conflict (file) do nothing;

  $m244$;
  t2 := clock_timestamp();
  foreach t in array ds loop execute format($q$insert into _so244 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5((to_jsonb(x) - 'rv_due')::text), '' order by md5((to_jsonb(x) - 'rv_due')::text))), '') from public.%I x$q$, t, t); end loop;
  b2 := md5((public.app_bang_cong('2026-11') -> 'rows')::text || (public.app_bang_cong('2026-12') -> 'rows')::text);
  select string_agg(p.polname || ' ' || p.polcmd::text, ', ' order by p.polname) into p2 from pg_policy p where p.polrelid = 'storage.objects'::regclass;
  select md5(string_agg(j.job || ':' || b.id || ':' || w.k || ':' || public.app__pc_who(j.job, w.k, b.id)::text, ',' order by j.job, b.id, w.k)) into w2 from public.pc_jobs j cross join public.branches b cross join unnest(array['branch', 'check', 'kt']) w(k);
  select count(*), string_agg(a.b || ': ' || a.so || ' → ' || b.so, E'\n') into n, kq from _so244 a join _so244 b on b.b = a.b and b.lan = 2 where a.lan = 1 and a.so is distinct from b.so;
  select count(*) into buoc from public.pc_steps s join public.pc_tasks t on t.id = s.task_id where s.done_at is null and t.done_at is null and exists (select 1 from unnest(s.accounts) x where not public.app__acc_dang_lam(x));
  select count(*) into viec from public.tasks t where t.cv_kind is null and t.cancelled_at is null and t.status in ('da_giao', 'dang_xu_ly', 'cho_duyet') and not public.app__acc_dang_lam(case when t.status = 'cho_duyet' then coalesce(t.reviewer_id, t.giver_id, t.created_by) else t.assignee_id end);
  select count(*) into ca from public.weekly_schedule_entries x join public.weeks w on w.id = x.week_id join public.employees e on e.id = x.employee_id where x.state = 'ĐÃ XẾP' and x.branch_id is not null and e.status = 'Ngừng làm' and w.start_date::date + x.weekday >= greatest(public.vn_now()::date, left(coalesce(e.stopped_at, '2026-01-01'), 10)::date);
  select string_agg(q.k || ' ' || q.c, ', ') into anh from (select substring(o.name from '^[a-z]+') k, count(*) c from storage.objects o where o.bucket_id = 'phieu-ca' group by 1 order by 1) q;
  raise exception 'REPORT>> % bảng khác (phải 0) % · bảng công tháng 11 + 12 % · người tự giao việc % · bước đang mở của người ngừng / khoá (lượt dò đầu sẽ gỡ + báo quản lý): % · việc giao riêng của người ngừng: % · ca từ hôm nay của người ngừng: % · ảnh phieu-ca: % · luật kho trước: % | sau: % · đọc % ms, nạp % ms', n, coalesce(kq, ''),
    case when b1 = b2 then 'GIỐNG' else 'KHÁC' end, case when w1 = w2 then 'giống' else 'khác (đã bỏ người ngừng làm)' end, buoc, viec, ca, coalesce(anh, '-'), p1, p2, round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000);
end $thu244$;
