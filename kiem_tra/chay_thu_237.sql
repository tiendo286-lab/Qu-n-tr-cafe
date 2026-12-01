-- CHẠY THỬ tệp 237 trên máy chủ thật: nạp nguyên tệp rồi so từng nhân viên (theo mã số, không tên) trước / sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC hết.
-- Sinh từ supabase/237_luong_phan_1.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca: trong lúc chạy, vài bảng ca bị giữ khoá.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu237$
declare j jsonb; m text; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; kq text; n int; tong int; u text; gt text; tl text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so237(lan int, thang text, e bigint, so jsonb) on commit drop;

    foreach m in array array['2026-10', '2026-11', '2026-12'] loop
      j := public.app_bang_cong(m);
      insert into _so237(lan, thang, e, so) select 1, m, (x ->> 'employee_id')::bigint, jsonb_build_object('shifts', x -> 'shifts', 'hours', x -> 'hours', 'x2_hours', x -> 'x2_hours', 'deduct_hours', x -> 'deduct_hours', 'fine', x -> 'fine', 'absent', x -> 'absent', 'tm_hours', x -> 'tm_hours', 'tm_paid', x -> 'tm_paid')
        from jsonb_array_elements(j -> 'rows') x;
      insert into _so237(lan, thang, e, so) select 1, m || ' phiếu', (s ->> 'employee_id')::bigint, jsonb_build_object('ca_lam', count(*) filter (where coalesce((s ->> 'worked')::boolean, true)), 'gio_ghi', sum(public.app__hours(s ->> 'time_in', s ->> 'time_out')) filter (where coalesce((s ->> 'worked')::boolean, true)), 'tien_mat', sum(coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0)))
        from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s where r.status = 'hoan_thanh' and r.work_date like m || '-%' group by 3;
    end loop;
  t1 := clock_timestamp();
  execute $m237$
-- 237 — LƯƠNG VÀ NHÂN VIÊN, PHẦN 1 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao. Đụng VÙNG KHOÁ 2 (lương).
-- N2  Duyệt phạt / trừ / x2 rồi nhân sự đổi: dòng không còn khớp không được tính, ca hiện lại ở Cần duyệt khi còn việc; người khác giữ nguyên.
-- N3  x2 của FULL TIME nằm hai phiếu = giờ thật (đã chia), cả số điền sẵn.
-- C35 x2 theo giờ làm mới khi sửa giờ. Người duyệt gõ ít hơn thì giữ số gõ (cột go_tay), chỉ giảm khi giờ thật nhỏ hơn. Không nhận x2 lớn hơn giờ thật.
-- N4  Không xoá được người đã có dấu vết (hàm và bảng). N5 Ca đã có tiền mặt mãi là ca tiền mặt.
-- C34 Đổi / tắt giờ ca chỉ áp dụng từ hôm nay. C36 Duyệt / lưu lại giữ khiếu nại, phần đã xử lý, số đã tha của dòng không đổi.
-- C37 Đổi cơ sở, vẫn đi làm: lưu hai quán một lần. C38 Ca chờ kế toán sửa được riêng nhân sự.
-- Câu 4: sau ngày 5 tháng sau khoá lương với MỌI người; Chủ mở khoá (có lý do, có LOG), xong tự khoá lại.

-- ===== Bảng =====
create table if not exists public.branch_shifts_cu (   -- giờ ca TRƯỚC khi đổi, dùng cho các ngày tới hết "den"
  branch_id bigint not null, shift_id bigint not null, den text not null, enabled integer not null default 0, start_time text, end_time text, at text not null default public.vn_now_text(), primary key (branch_id, shift_id, den));
create table if not exists public.luong_mo_khoa (month text primary key, reason text not null, by_account bigint, at text not null default public.vn_now_text());
-- kết quả chốt lúc khoá lương: lịch của từng người ở từng ca, diện tiền mặt, dòng ghép phiếu chi còn đúng hay không
create table if not exists public.luong_chot (month text primary key, at text not null default public.vn_now_text());
create table if not exists public.luong_chot_ca (report_id bigint not null references public.shift_reports(id) on delete cascade, employee_id bigint not null, co_lich boolean not null default true, sched jsonb, tm boolean, primary key (report_id, employee_id));
create table if not exists public.luong_chot_tra (id bigint primary key references public.cv_tra_tien(id) on delete cascade, con boolean not null);
create table if not exists public.cv_tm_giu (report_id bigint not null references public.shift_reports(id) on delete cascade, employee_id bigint not null, primary key (report_id, employee_id));   -- N5: ca có ô tiền mặt cũ của người lúc đó thuộc diện tiền mặt
alter table public.luong_chot enable row level security; alter table public.luong_chot_ca enable row level security; alter table public.luong_chot_tra enable row level security; alter table public.cv_tm_giu enable row level security;
revoke all on public.luong_chot, public.luong_chot_ca, public.luong_chot_tra, public.cv_tm_giu from public, anon, authenticated;
alter table public.branch_shifts_cu enable row level security; alter table public.luong_mo_khoa enable row level security;
revoke all on public.branch_shifts_cu, public.luong_mo_khoa from public, anon, authenticated;
alter table public.shift_covers add column if not exists go_tay boolean;   -- true: người duyệt gõ giờ x2 ít hơn giờ làm

-- ===== C34: giờ ca theo ngày =====
create or replace function public.app__bs_ngay(p_branch bigint, p_date text) returns table(shift_id bigint, enabled integer, start_time text, end_time text)
 language sql stable security definer set search_path to 'public' as $$
  select distinct on (x.shift_id) x.shift_id, x.enabled, x.start_time, x.end_time from (
    select c.shift_id, c.enabled, c.start_time, c.end_time, c.den from public.branch_shifts_cu c where c.branch_id = p_branch and c.den >= p_date
    union all select b.shift_id, b.enabled, b.start_time, b.end_time, '9999-12-31' from public.branch_shifts b where b.branch_id = p_branch) x
   order by x.shift_id, x.den
$$;
create or replace function public.app__bs_cu_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare br bigint := case when TG_OP = 'INSERT' then NEW.branch_id else OLD.branch_id end; sh bigint := case when TG_OP = 'INSERT' then NEW.shift_id else OLD.shift_id end; nay text := to_char(public.vn_now(), 'YYYY-MM-DD');
begin
  if TG_OP = 'UPDATE' and (OLD.branch_id, OLD.shift_id, OLD.enabled, OLD.start_time, OLD.end_time) is not distinct from (NEW.branch_id, NEW.shift_id, NEW.enabled, NEW.start_time, NEW.end_time) then return null; end if;
  -- cơ sở chưa có phiếu nào của ngày đã qua thì không có gì để giữ; đổi nhiều lần trong ngày chỉ giữ bản của hôm qua
  if exists (select 1 from public.shift_reports r where r.branch_id = br and r.work_date < nay) then
    insert into public.branch_shifts_cu(branch_id, shift_id, den, enabled, start_time, end_time)
    values (br, sh, to_char(public.vn_now()::date - 1, 'YYYY-MM-DD'), case when TG_OP = 'INSERT' then 0 else coalesce(OLD.enabled, 0) end, case when TG_OP = 'INSERT' then null else OLD.start_time end, case when TG_OP = 'INSERT' then null else OLD.end_time end)
    on conflict (branch_id, shift_id, den) do nothing;
  end if;
  return null;
end $$;
drop trigger if exists bs_cu on public.branch_shifts;
create trigger bs_cu after insert or update or delete on public.branch_shifts for each row execute function public.app__bs_cu_trg();

create or replace function public.app__shift_overlap_ngay(p_branch bigint, s1 text, s2 text, p_date text) returns boolean language sql stable security definer set search_path to 'public' as $$
  with g as materialized (select s.name, public.app__hm_min(b.start_time) a, public.app__hm_min(b.end_time) z from public.app__bs_ngay(p_branch, p_date) b join public.shifts s on s.id = b.shift_id where s.name in (s1, s2)),
  x as (select (select a from g where name = s1) a1, (select z from g where name = s1) a2, (select a from g where name = s2) c1, (select z from g where name = s2) c2)
  select case when a1 is null or a2 is null or c1 is null or c2 is null then s1 = s2 else least(a2, c2) - greatest(a1, c1) > 0 end from x
$$;

CREATE OR REPLACE FUNCTION public.app__ca_sched(p_report bigint, p_emp bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select k.sched from public.luong_chot_ca k where k.report_id = p_report and k.employee_id = p_emp and k.co_lich   -- tệp 237: tháng đã khoá lương giữ lịch lúc khoá
  union all (select jsonb_build_object('shift', e.shift, 'start', bs.start_time, 'end', bs.end_time)
    from public.shift_reports r
    join public.weeks w on w.start_date <= r.work_date and w.end_date >= r.work_date
    join public.weekly_schedule_entries e on e.week_id = w.id and e.weekday = (r.work_date::date - w.start_date::date) and e.branch_id = r.branch_id
         and e.employee_id = p_emp and e.state = 'ĐÃ XẾP'
         and (e.shift = r.shift or (not public.app__ca_chain(e.shift) and public.app__shift_overlap_ngay(r.branch_id, e.shift, r.shift, r.work_date)   /* tệp 237: giờ ca của ngày đó */))
    left join public.shifts s on s.name = e.shift
    left join lateral public.app__bs_ngay(r.branch_id, r.work_date) bs on bs.shift_id = s.id
   where r.id = p_report
   order by (e.shift = r.shift) desc
   limit 1)
  limit 1
$function$;

CREATE OR REPLACE FUNCTION public.app__ca_gio_lich(p_id bigint, p_emp bigint)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with c as (select public.app__hm_min(bs.start_time) a, public.app__hm_min(bs.end_time) b
               from public.shift_reports r join public.shifts s on s.name = r.shift join lateral public.app__bs_ngay(r.branch_id, r.work_date) bs on bs.shift_id = s.id where r.id = p_id limit 1),
       l as (select public.app__ca_sched(p_id, p_emp) j)
  select round(greatest(0, case when l.j is not null and not public.app__ca_chain(l.j ->> 'shift') and public.app__hm_min(l.j ->> 'start') is not null and public.app__hm_min(l.j ->> 'end') is not null
      then least(c.b, public.app__hm_min(l.j ->> 'end')) - greatest(c.a, public.app__hm_min(l.j ->> 'start')) else c.b - c.a end) / 60.0, 2)
    from c left join l on true
$function$;

CREATE OR REPLACE FUNCTION public.app__gio_ngay(p_from text, p_to text, p_emp bigint DEFAULT NULL::bigint)
 RETURNS TABLE(report_id bigint, work_date text, shift text, branch_id bigint, employee_id bigint, source text, time_in text, time_out text, gio_ghi numeric, gio_tinh numeric, ft boolean, ft_phu boolean, loi jsonb, da_duyet boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
 SET enable_nestloop TO 'off'
AS $function$   -- tắt nested loop: ghép cặp bằng hash, cả tháng nhanh hơn khoảng 10 lần
  with r0 as materialized (
    select r.id rid, r.work_date wd, r.shift sh, r.branch_id br, (s ->> 'employee_id')::bigint emp, coalesce(s ->> 'source', 'lich') src,
           s ->> 'time_in' tin, s ->> 'time_out' tout, public.app__hm_min(s ->> 'time_in') a, public.app__hm_min(s ->> 'time_out') b0,
           r.recon_status = 'hoan_thanh' or exists (select 1 from public.shift_cover_reviews v where v.report_id = r.id and v.ok_at is not null) dd
      from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s
     where r.status = 'hoan_thanh' and r.work_date between p_from and p_to and coalesce((s ->> 'worked')::boolean, true) and (p_emp is null or (s ->> 'employee_id')::bigint = p_emp)
  ), bsn as materialized (   -- tệp 237: giờ ca của đúng ngày đó (đổi giờ ca không làm đổi ngày đã qua)
    select d.br, d.wd, s.name, bs.enabled, bs.start_time, bs.end_time from (select distinct br, wd from r0) d cross join lateral public.app__bs_ngay(d.br, d.wd) bs join public.shifts s on s.id = bs.shift_id
  ), m as materialized (
    select r0.*, case when b0 <= a and sh = 'Tối' and b0 <= 120 and b0 <> a then b0 + 1440 else b0 end b,   -- ca Tối về sau nửa đêm (tới 02:00) là hợp lệ
           public.app__hm_min(bw.start_time) sa, public.app__hm_min(bw.end_time) sb, bw.start_time ca_in, bw.end_time ca_out
      from r0 left join bsn bw on bw.br = r0.br and bw.wd = r0.wd and bw.name = r0.sh
  ), k as materialized (select m.*, (a is not null and b is not null and b > a) hl from m)
  , ftw as materialized (   -- ca FULL TIME đang bật của cơ sở
    select bsn.br, bsn.wd, public.app__hm_min(bsn.start_time) fa, public.app__hm_min(bsn.end_time) fb
      from bsn where bsn.enabled = 1 and not public.app__ca_chain(bsn.name)
  ), p as materialized (   -- cặp phiếu FULL TIME: cùng người, ngày, cơ sở, hai ca liền; hợp hai khoảng không lệch quá 60 phút so với giờ FULL TIME
    select x.rid rx, y.rid ry, x.emp, least(x.a, y.a) ua, greatest(x.b, y.b) ub, y.sa cat, x.sh shx, (least(x.b, y.b) > greatest(x.a, y.a)) giao
      from k x join k y on y.emp = x.emp and y.wd = x.wd and y.br = x.br and (x.sh, y.sh) in (('Sáng', 'Chiều'), ('Chiều', 'Tối'))
      join ftw f on f.br = x.br and f.wd = x.wd
     where x.hl and y.hl and least(x.a, y.a) between f.fa - 60 and f.fa + 60 and greatest(x.b, y.b) between f.fb - 60 and f.fb + 60
       and least(x.b, y.b) >= greatest(x.a, y.a)   -- liền nhau hoặc chồng nhau
       -- FULL TIME: có lịch FULL TIME ngày đó, hoặc hai phiếu chồng giờ nhau mà một phiếu ghi đúng giờ FULL TIME. Hai phiếu chỉ nối giờ nhau mà không có lịch FULL TIME
       -- (vd làm thay nửa ca Chiều rồi làm ca Tối) là hai ca bình thường.
       and ((least(x.b, y.b) > greatest(x.a, y.a) and ((x.a = f.fa and x.b = f.fb) or (y.a = f.fa and y.b = f.fb)))
            or coalesce(not public.app__ca_chain(public.app__ca_sched(x.rid, x.emp) ->> 'shift'), false)
            or coalesce(not public.app__ca_chain(public.app__ca_sched(y.rid, y.emp) ->> 'shift'), false))
  ), tr as materialized (   -- các cặp trùng giờ (trừ cặp FULL TIME)
    select k.rid, k.emp, jsonb_agg(jsonb_build_object('k', 'trung', 'report_id', o.rid, 'shift', o.sh, 'branch_id', o.br, 'branch', coalesce(bo.display_code, bo.code),
             'in', o.tin, 'out', o.tout, 'phut', least(k.b, o.b) - greatest(k.a, o.a)) order by o.rid) j
      from k join k o on o.emp = k.emp and o.wd = k.wd and o.rid <> k.rid join public.branches bo on bo.id = o.br
     where k.hl and o.hl and least(k.b, o.b) - greatest(k.a, o.a) > 0
       and not exists (select 1 from p where p.emp = k.emp and ((p.rx = k.rid and p.ry = o.rid) or (p.ry = k.rid and p.rx = o.rid)))
     group by k.rid, k.emp
  ), fx as materialized (   -- giờ tính của từng phiếu trong cặp FULL TIME
    select z.rid, z.emp, max(z.g) g from (
      select rx rid, emp, case when giao and cat is not null then round(greatest(0, least(cat, ub) - ua) / 60.0, 2) end g from p
      union all select ry, emp, case when giao and cat is not null then round(greatest(0, ub - greatest(cat, ua)) / 60.0, 2) end from p) z group by z.rid, z.emp)
  select e.rid, e.wd, e.sh, e.br, e.emp, e.src, e.tin, e.tout, public.app__hours(e.tin, e.tout), coalesce(fx.g, public.app__hours(e.tin, e.tout)),
         fx.rid is not null, fx.rid is not null and e.sh = 'Chiều',
         coalesce(tr.j, '[]'::jsonb)
           || case when e.a is null or e.b0 is null then '[{"k":"thieu_gio"}]'::jsonb when not e.hl then '[{"k":"ve_den"}]'::jsonb
                   when fx.rid is null and e.sa is not null and e.sb is not null and least(e.b, e.sb) - greatest(e.a, e.sa) <= 0
                     then jsonb_build_array(jsonb_build_object('k', 'ngoai_ca', 'ca_in', e.ca_in, 'ca_out', e.ca_out))
                   else '[]'::jsonb end,
         e.dd
    from k e left join tr on tr.rid = e.rid and tr.emp = e.emp left join fx on fx.rid = e.rid and fx.emp = e.emp
$function$;

CREATE OR REPLACE FUNCTION public.app__cv_dinh_bien(p_from text, p_to text)
 RETURNS TABLE(report_id bigint, need integer, ca_in text, ca_out text, co jsonb, phu jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
 SET enable_nestloop TO 'off'
AS $function$
  with r as materialized (
    select q.id, q.work_date wd, q.branch_id br, q.shift sh, extract(isodow from q.work_date::date)::int - 1 d, bw.start_time tin, bw.end_time tout
      from public.shift_reports q
      left join (select d.branch_id, d.work_date, s.name, bs.start_time, bs.end_time from (select distinct y.branch_id, y.work_date from public.shift_reports y where y.status = 'hoan_thanh' and y.work_date between p_from and p_to) d
                   cross join lateral public.app__bs_ngay(d.branch_id, d.work_date) bs join public.shifts s on s.id = bs.shift_id) bw on bw.branch_id = q.branch_id and bw.work_date = q.work_date and bw.name = q.shift
     where q.status = 'hoan_thanh' and q.work_date between p_from and p_to
  ), wk as materialized (
    select w.start_date, w.end_date, c.staffing_snapshot_json::jsonb j from public.weeks w join public.schedule_closures c on c.week_id = w.id
     where w.end_date >= p_from and w.start_date <= p_to and c.staffing_snapshot_json ~ '^\s*\{'
  ), sn as materialized (
    select wk.start_date, wk.end_date, e.key::bigint br, (i ->> 0)::int d, i ->> 1 sh, sum((i ->> 3)::int)::int n
      from wk cross join lateral jsonb_each(wk.j) e cross join lateral jsonb_array_elements(case when jsonb_typeof(e.value) = 'array' then e.value else '[]'::jsonb end) i
     where e.key ~ '^\d+$' group by 1, 2, 3, 4, 5
    union all
    select wk.start_date, wk.end_date, b.id, split_part(e.key, '|', 2)::int, split_part(e.key, '|', 3), sum((e.value #>> '{}')::int)::int
      from wk cross join lateral jsonb_each(wk.j) e join public.branches b on lower(split_part(e.key, '|', 1)) in (lower(coalesce(b.code, '')), lower(coalesce(b.display_code, '')), lower(coalesce(b.system_code, '')))
     where jsonb_typeof(e.value) = 'number' and e.key ~ '^[^|]+\|\d+\|' group by 1, 2, 3, 4, 5
  ), nw as materialized (select s.branch_id br, s.weekday d, s.shift sh, sum(s.required_count)::int n from public.staffing_requirements s group by 1, 2, 3
  ), g as materialized (select x.report_id, x.work_date, x.branch_id, x.employee_id, x.time_in, x.time_out, public.app__hm_min(x.time_in) a, public.app__hm_min(x.time_out) b from public.app__gio_ngay(p_from, p_to) x
  ), m as materialized (
    select r.id, g.employee_id e, g.time_in, g.time_out, g.report_id = r.id chinh,
           g.report_id = r.id or (least(g.b, public.app__hm_min(r.tout)) - greatest(g.a, public.app__hm_min(r.tin))) * 2 >= public.app__hm_min(r.tout) - public.app__hm_min(r.tin) du
      from r join g on g.work_date = r.wd and g.branch_id = r.br
     where g.report_id = r.id or least(g.b, public.app__hm_min(r.tout)) > greatest(g.a, public.app__hm_min(r.tin))
  ), m1 as materialized (select distinct on (m.id, m.e) m.* from m order by m.id, m.e, m.chinh desc, m.du desc
  ), cm as materialized (select m1.id, jsonb_agg(jsonb_build_array(m1.e, m1.time_in, m1.time_out) order by m1.e) filter (where m1.du) j, jsonb_agg(jsonb_build_array(m1.e, m1.time_in, m1.time_out) order by m1.e) filter (where not m1.du) p from m1 group by 1)
  select r.id, coalesce(sn.n, case when exists (select 1 from sn z where z.br = r.br and r.wd between z.start_date and z.end_date) then 0 end, nw.n, 0), r.tin, r.tout, coalesce(cm.j, '[]'::jsonb), coalesce(cm.p, '[]'::jsonb)
    from r left join sn on sn.br = r.br and sn.d = r.d and sn.sh = r.sh and r.wd between sn.start_date and sn.end_date
    left join nw on nw.br = r.br and nw.d = r.d and nw.sh = r.sh left join cm on cm.id = r.id
$function$;

-- ===== Khoá lương (câu 4) =====
create or replace function public.app__cv_open(p_date text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select to_char(public.vn_now(), 'YYYY-MM-DD') <= to_char(to_date(left(p_date, 7) || '-01', 'YYYY-MM-DD') + interval '1 month' + interval '4 days', 'YYYY-MM-DD')
      or exists (select 1 from public.luong_mo_khoa k where k.month = left(p_date, 7))
$$;
create or replace function public.app__luong_chan(p_date text) returns void language plpgsql stable security definer set search_path to 'public' as $$
begin
  if p_date is not null and not public.app__cv_open(p_date) then
    raise exception 'Tháng % đã khoá lương (quá ngày 5 tháng sau). Chủ bấm Mở khoá lương ở Bảng công rồi mới sửa được.', right(left(p_date, 7), 2) || '/' || left(p_date, 4); end if;
end $$;
create or replace function public.app_luong_mo(p_month text, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; why text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ mở khoá lương.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  if why is null then raise exception 'Ghi lý do mở khoá lương.'; end if;
  if length(why) > 500 then raise exception 'Lý do quá dài.'; end if;
  if exists (select 1 from public.luong_mo_khoa k where k.month = p_month) then raise exception 'Tháng này đang mở khoá rồi.'; end if;
  perform public.app__luong_chot();
  if public.app__cv_open(p_month || '-01') then raise exception 'Tháng này chưa khoá nên không cần mở.'; end if;
  insert into public.luong_mo_khoa(month, reason, by_account, at) values (p_month, why, a.id, public.vn_now_text()) on conflict (month) do nothing;
  perform public.app_log('luong_mo_khoa', 'thang=' || p_month || ' ly_do=' || why);
end $$;
create or replace function public.app_luong_khoa(p_month text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; k public.luong_mo_khoa;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ khoá lại lương.'; end if;
  if not exists (select 1 from public.luong_mo_khoa where month = p_month) then raise exception 'Tháng này không ở trạng thái mở khoá — tải lại trang.'; end if;
  perform public.app__luong_chot_ca(null, p_month, true);   -- chốt lại kết quả sau khi Chủ sửa (đang mở nên đọc số đang chạy)
  delete from public.luong_mo_khoa where month = p_month returning * into k;
  perform public.app_log('luong_khoa_lai', 'thang=' || p_month || ' mo_luc=' || k.at);
end $$;
-- Cửa chặn ở bảng: mọi đường ghi (kể cả đường không qua hàm cv). Chốt ca thường và tiền đối soát không bị chặn.
create or replace function public.app__luong_nguoi(p jsonb) returns jsonb language sql immutable as $$   -- phần của danh sách người làm có ảnh hưởng tới lương
  select coalesce(jsonb_agg(jsonb_build_array(s ->> 'employee_id', coalesce(s ->> 'source', 'ho_tro'), coalesce((s ->> 'worked')::boolean, true), nullif(s ->> 'time_in', ''), nullif(s ->> 'time_out', ''), coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0)) order by (s ->> 'employee_id')::bigint, s::text), '[]')
    from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) s
$$;
create or replace function public.app__luong_khoa_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare rid bigint; r public.shift_reports; o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; x text;
begin
  if TG_TABLE_NAME = 'shift_reports' then
    if OLD.status = 'hoan_thanh' and (TG_OP = 'DELETE' or (o ->> 'status', o ->> 'work_date', o ->> 'shift', o ->> 'branch_id') is distinct from (n ->> 'status', n ->> 'work_date', n ->> 'shift', n ->> 'branch_id')) then perform public.app__luong_chan(OLD.work_date); end if;
    if TG_OP = 'DELETE' then return OLD; end if; return NEW;
  end if;
  if TG_TABLE_NAME = 'shift_covers' then   -- khiếu nại của nhân viên vẫn gửi được
    if TG_OP = 'UPDATE' and o ->> 'go_tay' is null and o - 'go_tay' = n - 'go_tay' then return NEW; end if;   -- chỉ điền cột go_tay lúc chạy tệp 237
    if TG_OP = 'UPDATE' and (o - 'complaint_absent' - 'complaint_absent_at' - 'complaint_helper' - 'complaint_helper_at' - 'resolved_at') = (n - 'complaint_absent' - 'complaint_absent_at' - 'complaint_helper' - 'complaint_helper_at' - 'resolved_at') then return NEW; end if;
  elsif TG_TABLE_NAME = 'shift_report_recon' then
    rid := coalesce((n ->> 'report_id')::bigint, (o ->> 'report_id')::bigint);
    if public.app__luong_nguoi(coalesce(o -> 'data', public.app__recon_snapshot(rid)) -> 'staff') = public.app__luong_nguoi(coalesce(n -> 'data', public.app__recon_snapshot(rid)) -> 'staff') then if TG_OP = 'DELETE' then return OLD; end if; return NEW; end if;
  elsif TG_TABLE_NAME = 'cv_tra_tien_bo' and coalesce(n ->> 'kind', o ->> 'kind') <> 'hrm' then
    if TG_OP = 'DELETE' then return OLD; end if; return NEW;
  end if;
  foreach x in array array[o ->> 'report_id', n ->> 'report_id'] loop
    continue when x is null;
    select * into r from public.shift_reports where id = x::bigint;
    if TG_TABLE_NAME = 'shift_report_staff' and coalesce(r.status, '') <> 'hoan_thanh' then continue; end if;   -- phiếu đang chốt: chốt ca thường
    perform public.app__luong_chan(r.work_date);
  end loop;
  if TG_OP = 'DELETE' then return OLD; end if; return NEW;
end $$;
do $$ declare t text; begin
  foreach t in array array['shift_report_staff', 'shift_report_recon', 'shift_covers', 'shift_cover_reviews', 'cv_tra_tien', 'cv_tra_tien_bo'] loop
    execute format('drop trigger if exists a_luong_khoa on public.%I', t); execute format('create trigger a_luong_khoa before insert or update or delete on public.%I for each row execute function public.app__luong_khoa_trg()', t);
  end loop;
end $$;
drop trigger if exists a_luong_khoa on public.shift_reports;
create trigger a_luong_khoa before update or delete on public.shift_reports for each row execute function public.app__luong_khoa_trg();

-- ===== N2, N3, C35: dòng nghỉ / làm thay nào còn khớp, giờ làm thay thật =====
create or replace function public.app__cv_tinh(p_from text, p_to text, p_report bigint default null, p_emp bigint default null)
 returns table(id bigint, report_id bigint, nghi boolean, thay boolean, gio numeric) language sql stable security definer set search_path to 'public' as $$
  with r as materialized (select q.id, q.status, q.work_date from public.shift_reports q where (p_report is null or q.id = p_report) and q.work_date between p_from and p_to
                            and exists (select 1 from public.shift_covers k where k.report_id = q.id and (p_emp is null or p_emp in (k.absent_id, k.helper_id)))),
  c as materialized (select k.* from public.shift_covers k join r on r.id = k.report_id where p_emp is null or p_emp in (k.absent_id, k.helper_id)),
  s as materialized (select r.id rid, (z ->> 'employee_id')::bigint e, coalesce(z ->> 'source', 'lich') src, coalesce((z ->> 'worked')::boolean, true) w, public.app__hours(z ->> 'time_in', z ->> 'time_out') h
                       from r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) z),
  g as materialized (select x.report_id rid, x.employee_id e, x.gio_tinh from public.app__gio_ngay(p_from, p_to, p_emp) x where exists (select 1 from c where c.helper_id is not null))
  select c.id, c.report_id, r.status = 'hoan_thanh' and (c.absent_id is null or exists (select 1 from s where s.rid = c.report_id and s.e = c.absent_id and s.src = 'lich' and not s.w)),
         r.status = 'hoan_thanh' and (c.helper_id is null or lam.e is not null),
         case when c.helper_id is null or lam.e is null then c.hours when coalesce(c.go_tay, false) then least(c.hours, coalesce(g.gio_tinh, lam.h)) else coalesce(g.gio_tinh, lam.h) end
    from c join r on r.id = c.report_id left join lateral (select s.e, s.h from s where s.rid = c.report_id and s.e = c.helper_id and s.w limit 1) lam on true left join g on g.rid = c.report_id and g.e = c.helper_id
$$;
-- các dòng đang lưu của một phiếu, giờ theo giờ làm hiện tại (dùng khi lưu / duyệt lại mà không gõ lại số giờ)
create or replace function public.app__cv_giu(p_id bigint) returns setof public.shift_covers language sql stable security definer set search_path to 'public' as $$
  select (jsonb_populate_record(k, jsonb_build_object('hours', coalesce(t.gio, k.hours)))).* from public.shift_covers k join public.shift_reports r on r.id = k.report_id
    left join public.app__cv_tinh(r.work_date, r.work_date, p_id) t on t.id = k.id where r.id = p_id
$$;
-- dòng có trước tệp 237: x2 bằng giờ lúc duyệt = web điền, khác = người duyệt gõ. Giờ lúc duyệt lấy theo nhật ký sửa nhân sự.
create or replace function public.app__cv_go_tay_cu() returns integer language plpgsql security definer set search_path to 'public' as $$
declare k record; st jsonb; h numeric; g numeric; n int := 0;
begin
  for k in select c.id, c.report_id, c.helper_id, c.hours, r.work_date, coalesce(v.ok_at, v.set_at, c.created_at) luc from public.shift_covers c join public.shift_reports r on r.id = c.report_id left join public.shift_cover_reviews v on v.report_id = c.report_id where c.go_tay is null loop
    if k.helper_id is null then update public.shift_covers set go_tay = false where id = k.id; continue; end if;
    select l.before into st from public.shift_recon_log l where l.report_id = k.report_id and l.field = 'staff' and l.at > k.luc order by l.id limit 1;
    st := coalesce(st, public.app__ca_staff(k.report_id)); h := null; g := null;
    select public.app__hours(s ->> 'time_in', s ->> 'time_out') into h from jsonb_array_elements(case when jsonb_typeof(st) = 'array' then st else '[]'::jsonb end) s where (s ->> 'employee_id')::bigint = k.helper_id and coalesce((s ->> 'worked')::boolean, true) limit 1;
    select x.gio_tinh into g from public.app__gio_ngay(k.work_date, k.work_date, k.helper_id) x where x.report_id = k.report_id;
    update public.shift_covers set go_tay = not (h is null or abs(hours - h) < 0.011 or (g is not null and abs(hours - g) < 0.011)) where id = k.id; n := n + 1;
  end loop;
  return n;
end $$;

do $$ begin perform public.app__cv_go_tay_cu(); end $$;

CREATE OR REPLACE FUNCTION public.app__cv_state(p_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare naf bigint[]; nhf bigint[]; na bigint[]; nh bigint[]; mv bigint[]; ra bigint[]; rh bigint[]; wk bigint[]; rv public.shift_cover_reviews; co boolean; hop boolean;
begin
  select coalesce(array_agg(employee_id) filter (where kind = 'nghi'), '{}'), coalesce(array_agg(employee_id) filter (where kind = 'ho_tro'), '{}')
    into naf, nhf from public.app__cv_people_all(p_id);
  if cardinality(naf) = 0 and cardinality(nhf) = 0 then
    -- tệp 237: người nghỉ nay ghi có làm mà x2 của người làm thay (trong lịch) đã duyệt còn cộng: ca hiện lại để quyết
    if exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null where c.report_id = p_id and c.absent_id is not null and c.helper_id is not null and c.x2
                  and exists (select 1 from jsonb_array_elements(public.app__ca_staff(p_id)) s where (s ->> 'employee_id')::bigint = c.helper_id and coalesce((s ->> 'worked')::boolean, true))) then return 'lech'; end if;
    return 'khong_can'; end if;
  select * into rv from public.shift_cover_reviews where report_id = p_id;
  mv := case when rv.ok_at is not null and (select array_agg(distinct absent_id order by absent_id) filter (where absent_id is not null) from public.shift_covers where report_id = p_id) is not distinct from (select array_agg(z order by z) from unnest(naf) z)
             and nhf <@ coalesce((select array_agg(helper_id) from public.shift_covers where report_id = p_id and helper_id is not null), '{}') then '{}'::bigint[] else public.app__cv_chuyen(p_id) end;   -- ca đã duyệt đủ dòng: khỏi dò chuyển quán
  na := array(select x from unnest(naf) x where not (x = any(mv))); nh := array(select x from unnest(nhf) x where not (x = any(mv)));
  select count(*) > 0, coalesce(array_agg(absent_id) filter (where absent_id is not null), '{}'), coalesce(array_agg(helper_id) filter (where helper_id is not null), '{}')
    into co, ra, rh from public.shift_covers where report_id = p_id;
  -- bước 47: người làm thay có thể là người hỗ trợ hoặc người trong lịch có làm
  select coalesce(array_agg((s ->> 'employee_id')::bigint), '{}') into wk from jsonb_array_elements(public.app__ca_staff(p_id)) s where coalesce((s ->> 'worked')::boolean, true);
  hop := na <@ ra and ra <@ naf and nh <@ rh and rh <@ (nhf || wk);
  if co and hop and rv.ok_at is not null then return 'da_duyet'; end if;
  if cardinality(na) = 0 and cardinality(nh) = 0 then return 'khong_can'; end if;
  if not co then return 'chua_phan_loai'; end if;
  if not hop then
    if ra <@ naf and rh <@ (nhf || wk) and rv.set_at is null then return 'chua_phan_loai'; end if;   -- 186: đang lưu dở từng người
    return 'lech';
  end if;
  return 'cho_duyet';
end $function$;

CREATE OR REPLACE FUNCTION public.app__cv_write(p_id bigint, p_items jsonb, p_partial boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare x jsonb; na bigint[]; nh bigint[]; wk bigint[]; mv bigint[]; seen_a bigint[] := '{}'; seen_h bigint[] := '{}'; ab bigint; hp bigint; hn text; rs text; hrs numeric; ph numeric;
        cu jsonb; dau boolean; tru numeric; o jsonb; cuh jsonb; go boolean; hi numeric; kid bigint; duyet boolean;   -- tệp 237
begin
  if jsonb_typeof(coalesce(p_items, '[]')) <> 'array' then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
  mv := public.app__cv_chuyen(p_id);
  select coalesce(array_agg(employee_id) filter (where kind = 'nghi'), '{}'), coalesce(array_agg(employee_id) filter (where kind = 'ho_tro'), '{}')
    into na, nh from public.app__cv_people(p_id);
  select coalesce(array_agg((s ->> 'employee_id')::bigint), '{}') into wk from jsonb_array_elements(public.app__ca_staff(p_id)) s where coalesce((s ->> 'worked')::boolean, true);
  -- ca ĐÃ DUYỆT: nhớ dòng cũ để giữ nguyên dòng của người chuyển quán và giờ trừ của người không đổi gì
  select jsonb_agg(to_jsonb(c) order by c.id) into cu from public.shift_covers c
   where c.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
  duyet := cu is not null;
  select jsonb_agg(to_jsonb(c) || jsonb_build_object('hl', coalesce(t.gio, c.hours)) order by c.id) into cuh from public.shift_covers c join public.shift_reports r on r.id = c.report_id
    left join public.app__cv_tinh(r.work_date, r.work_date, p_id) t on t.id = c.id where c.report_id = p_id;   -- tệp 237: mọi dòng cũ, kèm giờ đang hiện trên web
  delete from public.shift_covers where report_id = p_id;
  for x in select * from jsonb_array_elements(coalesce(p_items, '[]')) loop
    ab := nullif(x ->> 'absent_id', '')::bigint; hp := nullif(x ->> 'helper_id', '')::bigint; hn := nullif(trim(coalesce(x ->> 'helper_name', '')), '');
    rs := x ->> 'reason';
    continue when (ab is not null and ab = any(mv)) or (ab is null and hp is not null and hp = any(mv));   -- người chuyển quán: không phân loại (web cũ còn gửi thì bỏ qua)
    if rs is null or rs not in ('tu_tim', 'nho_ql', 'ma_chay', 'thieu_lich', 'bo_ca', 'doi_ca') then raise exception 'Chọn lý do cho từng người.'; end if;
    if coalesce((x ->> 'x2')::boolean, false) and hp is null and hn is null then raise exception 'Tích x2 thì chọn người được x2.'; end if;
    if ab is not null and not (ab = any(na)) then raise exception 'Người nghỉ không có trong ca (danh sách nhân sự đã đổi, tải lại trang).'; end if;
    dau := not (ab is not null and ab = any(seen_a));
    if not dau and hp is null and hn is null then raise exception 'Mỗi người nghỉ chỉ phân loại 1 lần.'; end if;
    if not dau and exists (select 1 from public.shift_covers c where c.report_id = p_id and c.absent_id = ab and c.reason <> rs) then raise exception 'Một người nghỉ chỉ có một lý do.'; end if;
    if ab is null and rs <> 'thieu_lich' then raise exception 'Lý do "%" phải gắn với người nghỉ.', public.app__cv_label(rs); end if;
    if ab is not null and rs = 'thieu_lich' then raise exception 'Người nghỉ không dùng lý do "Làm hộ do quản lý yêu cầu".'; end if;
    if hp is not null and not (hp = any(nh) or hp = any(wk)) then raise exception 'Người làm thay / được x2 phải là người có làm trong ca.'; end if;
    if hp is not null and hp = any(seen_h) then raise exception 'Người làm thay này đã được chọn cho người nghỉ khác trong ca. Mỗi người hỗ trợ chỉ gắn với 1 dòng.'; end if;
    if hp is null and hn is null and rs = 'thieu_lich' then raise exception 'Chọn người làm thay / làm thêm cho lý do "%".', public.app__cv_label(rs); end if;
    ph := null; go := false; hi := nullif(x ->> 'hours', '')::numeric;
    if hi < 0 or hi > 24 then raise exception 'Số giờ làm thay không hợp lệ.'; end if;
    if hp is null then hrs := coalesce(hi, 0);
    else   -- tệp 237: giờ thật (FULL TIME hai phiếu đã chia); gửi đúng số đang hiện = không gõ lại; gõ ít hơn = giữ số gõ; không nhận lớn hơn giờ thật
      select coalesce(g.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out'), 0) into ph from jsonb_array_elements(public.app__ca_staff(p_id)) s join public.shift_reports r on r.id = p_id
        left join lateral (select y.gio_tinh from public.app__gio_ngay(r.work_date, r.work_date, hp) y where y.report_id = p_id) g on true where (s ->> 'employee_id')::bigint = hp limit 1;
      ph := coalesce(ph, 0); o := null;
      select z into o from jsonb_array_elements(coalesce(cuh, '[]')) z where (z ->> 'helper_id')::bigint = hp limit 1;
      if hi is null then hrs := ph;
      elsif coalesce((o ->> 'go_tay')::boolean, false) and abs(hi - (o ->> 'hl')::numeric) < 0.005 then go := true; hrs := (o ->> 'hours')::numeric;
      elsif ph = 0 then go := hi > 0; hrs := hi;   -- phiếu đang chốt chưa có giờ
      elsif hi < ph - 0.005 then go := true; hrs := hi;
      else hrs := ph; end if;
      o := null;
    end if;
    tru := 0;
    if rs = 'nho_ql' and dau then   -- 228: trừ cả ca theo lịch; người đã duyệt mà không đổi gì thì giữ số cũ
      select z into o from jsonb_array_elements(coalesce(cuh, '[]')) z where (duyet or z ->> 'resolved_by' is not null) and (z ->> 'absent_id')::bigint = ab and z ->> 'reason' = 'nho_ql'   -- tệp 237: cả số đã tha
         and (z ->> 'helper_id') is not distinct from (hp::text) and (z ->> 'helper_name') is not distinct from (case when hp is null then hn end) limit 1;
      tru := case when o is not null then (o ->> 'deduct_hours')::numeric else coalesce(public.app__cv_tru_cu(p_id, ab), public.app__ca_gio_lich(p_id, ab), hrs) end; o := null;
    end if;
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, go_tay, x2, deduct_hours, note, fine)
    values (p_id, ab, rs, hp, case when hp is null then hn end, hrs, go,
            coalesce((x ->> 'x2')::boolean, false) and (hp is not null or hn is not null) and rs <> 'doi_ca' and not coalesce(hp = any(mv), false),
            tru, nullif(trim(coalesce(x ->> 'note', '')), ''), case when rs = 'bo_ca' and dau then public.app__cv_fine() else 0 end) returning id into kid;
    -- tệp 237: dòng không đổi (cùng người nghỉ, lý do, người làm thay) giữ khiếu nại và phần đã xử lý
    update public.shift_covers k set complaint_absent = z.complaint_absent, complaint_absent_at = z.complaint_absent_at, complaint_helper = z.complaint_helper, complaint_helper_at = z.complaint_helper_at, resolved_by = z.resolved_by, resolved_at = z.resolved_at, resolve_note = z.resolve_note
      from jsonb_populate_recordset(null::public.shift_covers, coalesce(cuh, '[]')) z
     where k.id = kid and z.absent_id is not distinct from k.absent_id and z.reason = k.reason and z.helper_id is not distinct from k.helper_id and z.helper_name is not distinct from k.helper_name
       and (z.complaint_absent is not null or z.complaint_helper is not null or z.resolved_by is not null);
    if ab is not null then seen_a := seen_a || ab; end if;
    if hp is not null then seen_h := seen_h || hp; end if;
  end loop;
  -- giữ nguyên dòng đã duyệt của người chuyển quán
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, go_tay, x2, deduct_hours, note, fine, complaint_absent, complaint_absent_at, complaint_helper, complaint_helper_at, resolved_by, resolved_at, resolve_note)
  select p_id, z.absent_id, z.reason, case when z.helper_id = any(seen_h) then null else z.helper_id end, z.helper_name, z.hours, coalesce(z.go_tay, false), z.x2 and not coalesce(z.helper_id = any(seen_h), false), z.deduct_hours, z.note, z.fine,
         z.complaint_absent, z.complaint_absent_at, z.complaint_helper, z.complaint_helper_at, z.resolved_by, z.resolved_at, z.resolve_note
    from jsonb_populate_recordset(null::public.shift_covers, coalesce(cu, '[]')) z
   where (z.absent_id is not null and z.absent_id = any(mv)) or (z.absent_id is null and z.helper_id = any(mv) and not (z.helper_id = any(seen_h)));
  if coalesce(p_partial, false) then return; end if;
  if not (na <@ seen_a) then raise exception 'Còn người nghỉ chưa chọn lý do.'; end if;
  if not (nh <@ (seen_h || coalesce((select array_agg(c.helper_id) from public.shift_covers c where c.report_id = p_id and c.helper_id is not null), '{}'))) then
    raise exception 'Còn người hỗ trợ chưa gắn vào dòng nào (làm thay ai, hoặc "Làm hộ do quản lý yêu cầu").'; end if;
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_approve(p_id bigint, p_items jsonb, p_note text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; c public.shift_covers; st text; t text; cu jsonb;   -- tệp 228
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'; end if;   -- tệp 220
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status not in ('hoan_thanh', 'dang_chot') then raise exception 'Không tìm thấy phiếu.'; end if;   -- bước 46: làm được cả khi đang chốt
  if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  perform public.app__luong_chan(r.work_date);
  select jsonb_agg(to_jsonb(k)) into cu from public.shift_covers k where k.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
  -- ca chưa duyệt, duyệt không gửi kèm dòng: ghi lại các dòng đã lưu theo quy tắc mới (bỏ dòng người chuyển quán, trừ cả ca)
  if p_items is null and cu is null then
    p_items := (select jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id)
                  from public.app__cv_giu(p_id) k);   -- tệp 237: giờ làm hiện tại
  end if;
  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;
  st := public.app__cv_state(p_id);
  if st in ('chua_phan_loai', 'lech') then raise exception 'Chưa phân loại đủ người nghỉ / người hỗ trợ của ca.'; end if;
  if st = 'khong_can' then return st; end if;
  perform public.app__gio_chan(p_id);   -- tệp 227: giờ đỏ thì chưa duyệt
  insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at, ok_note) values (p_id, a.id, public.vn_now_text(), a.id, public.vn_now_text(), nullif(trim(coalesce(p_note, '')), ''))
  on conflict (report_id) do update set ok_by = excluded.ok_by, ok_at = excluded.ok_at, ok_note = excluded.ok_note,
     set_by = coalesce(public.shift_cover_reviews.set_by, excluded.set_by), set_at = coalesce(public.shift_cover_reviews.set_at, excluded.set_at);
  t := public.app__ca_title(r);
  for c in select * from public.shift_covers sc where report_id = p_id and reason <> 'doi_ca'
     and not exists (select 1 from jsonb_to_recordset(cu) o(absent_id bigint, reason text, helper_id bigint, helper_name text, hours numeric, x2 boolean, deduct_hours numeric, fine bigint)
                      where o.absent_id is not distinct from sc.absent_id and o.reason = sc.reason and o.helper_id is not distinct from sc.helper_id and o.helper_name is not distinct from sc.helper_name
                        and o.hours = sc.hours and o.x2 = sc.x2 and o.deduct_hours = sc.deduct_hours and coalesce(o.fine, 0) = coalesce(sc.fine, 0)) loop   -- 194, 228: chỉ báo người có thay đổi
    if c.absent_id is not null and c.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = p_id and k2.absent_id = c.absent_id) then
      perform public.app__notify_emp(c.absent_id, case when c.fine > 0 then 'Bỏ ca: bị phạt ' || public.app__vnd(c.fine) when c.deduct_hours > 0 then 'Nghỉ ca: bị trừ ' || c.deduct_hours || ' giờ' else 'Nghỉ ca: không bị trừ' end,
        t || E'\nLý do: ' || public.app__cv_label(c.reason)
        || coalesce(E'\nNgười làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.helper_id), E'\nNgười làm thay: ' || c.helper_name, '')
        || case when c.deduct_hours > 0 then E'\nNhờ quản lý tìm người: trừ cả ca theo lịch vào lương của bạn.' else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
    if c.helper_id is not null then
      perform public.app__notify_emp(c.helper_id, case when c.x2 then 'Làm thay ca: được x2 lương' else 'Làm thay ca: lương thường' end,
        t || E'\n' || case when c.absent_id is not null then 'Làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.absent_id) else 'Làm hộ do quản lý yêu cầu' end
        || E'\nSố giờ: ' || c.hours || case when c.x2 then ' (được cộng thêm ' || c.hours || ' giờ)' else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
  end loop;
  perform public.app_log('duyet_nghi_lam_thay', 'report=' || p_id);
  perform public.app__ca_auto_finish(p_id, a.id);
  return public.app__cv_state(p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_save(p_id bigint, p_items jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; x bigint;
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_classify_can() then raise exception 'Chỉ Quản lý tổng / Chủ phân loại nghỉ và làm thay.'; end if;
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status not in ('hoan_thanh', 'dang_chot') then raise exception 'Không tìm thấy phiếu.'; end if;   -- bước 46: làm được cả khi đang chốt
  if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  perform public.app__luong_chan(r.work_date);   -- tệp 228
  perform public.app__cv_write(p_id, p_items);
  insert into public.shift_cover_reviews(report_id, set_by, set_at) values (p_id, a.id, public.vn_now_text())
  on conflict (report_id) do update set set_by = excluded.set_by, set_at = excluded.set_at, ok_by = null, ok_at = null, ok_note = null;
  perform public.app_log('phan_loai_nghi_lam_thay', 'report=' || p_id);
  perform public.app__cv_auto_ok(p_id, a.id);   -- 194
  if a.system_role <> 'chu' and public.app__cv_state(p_id) <> 'da_duyet' then
    for x in select id from public.accounts where system_role in ('chu', 'ql_tong') and coalesce(locked, 0) = 0 and id <> a.id loop   -- tệp 220
      perform public.app__notify(x, 'Chờ duyệt nghỉ / làm thay', public.app__ca_title(r) || E'\nQuản lý tổng đã phân loại, Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát.',
        '/quan-ly/doi-soat/ca?id=' || p_id);
    end loop;
  end if;
  return public.app__cv_state(p_id);
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_save_one(p_id bigint, p_item jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; x bigint; na bigint[]; nh bigint[]; wk bigint[]; ab bigint; hp bigint; keep jsonb; st text; its jsonb;
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_classify_can() then raise exception 'Chỉ Quản lý tổng / Chủ phân loại nghỉ và làm thay.'; end if;
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status not in ('hoan_thanh', 'dang_chot') then raise exception 'Không tìm thấy phiếu.'; end if;
  if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  perform public.app__luong_chan(r.work_date);   -- tệp 228
  if jsonb_typeof(coalesce(p_item, 'null')) = 'array' then   -- một người nghỉ, nhiều người làm thay
    if jsonb_array_length(p_item) = 0 or (select count(distinct coalesce(z ->> 'absent_id', '')) from jsonb_array_elements(p_item) z) <> 1 then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
    its := p_item; p_item := its -> 0;
  end if;
  if jsonb_typeof(coalesce(p_item, 'null')) <> 'object' then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
  its := coalesce(its, jsonb_build_array(p_item));
  ab := nullif(p_item ->> 'absent_id', '')::bigint; hp := nullif(p_item ->> 'helper_id', '')::bigint;
  if ab is null and hp is null then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
  select coalesce(array_agg(employee_id) filter (where kind = 'nghi'), '{}'), coalesce(array_agg(employee_id) filter (where kind = 'ho_tro'), '{}')
    into na, nh from public.app__cv_people(p_id);
  select coalesce(array_agg((s ->> 'employee_id')::bigint), '{}') into wk
    from jsonb_array_elements(coalesce(public.app__ca_eff(p_id) -> 'staff', '[]'::jsonb)) s where coalesce((s ->> 'worked')::boolean, true);
  -- Giữ các dòng đã lưu của NGƯỜI KHÁC còn đúng nhân sự của ca; bỏ dòng cũ của chính người này,
  -- và bỏ dòng "làm thêm, không thay ai" của người vừa được chọn làm người thay.
  select coalesce(jsonb_agg(jsonb_build_object('absent_id', c.absent_id, 'reason', c.reason, 'helper_id', c.helper_id, 'helper_name', c.helper_name,
                                                'hours', c.hours, 'x2', c.x2, 'note', c.note) order by c.id), '[]'::jsonb)
    into keep from public.app__cv_giu(p_id) c   -- tệp 237: giờ làm hiện tại
   where c.report_id = p_id
     and (c.absent_id is null or c.absent_id = any(na))
     and (c.helper_id is null or c.helper_id = any(nh) or c.helper_id = any(wk))
     and not (ab is not null and c.absent_id is not distinct from ab)
     and not (ab is null and c.absent_id is null and c.helper_id is not distinct from hp)
     and not (c.absent_id is null and c.helper_id is not null and c.helper_id in (select (z ->> 'helper_id')::bigint from jsonb_array_elements(its) z where nullif(z ->> 'helper_id', '') is not null));
  perform public.app__cv_write(p_id, keep || its, true);
  -- Đủ người chưa?
  if (select na <@ coalesce(array_agg(c.absent_id) filter (where c.absent_id is not null), '{}')
         and nh <@ coalesce(array_agg(c.helper_id) filter (where c.helper_id is not null), '{}')
        from public.shift_covers c where c.report_id = p_id) then
    insert into public.shift_cover_reviews(report_id, set_by, set_at) values (p_id, a.id, public.vn_now_text())
    on conflict (report_id) do update set set_by = excluded.set_by, set_at = excluded.set_at, ok_by = null, ok_at = null, ok_note = null;
    perform public.app_log('phan_loai_nghi_lam_thay', 'report=' || p_id);
    perform public.app__cv_auto_ok(p_id, a.id);   -- 194
    if a.system_role <> 'chu' and public.app__cv_state(p_id) <> 'da_duyet' then
      for x in select id from public.accounts where system_role in ('chu', 'ql_tong') and coalesce(locked, 0) = 0 and id <> a.id loop   -- tệp 220
        perform public.app__notify(x, 'Chờ duyệt nghỉ / làm thay', public.app__ca_title(r) || E'\nQuản lý tổng đã phân loại, Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát.',
          '/quan-ly/doi-soat/ca?id=' || p_id);
      end loop;
    end if;
  else
    -- Còn thiếu người: bỏ dấu "đã phân loại" / "Chủ đã duyệt" (nếu có) để ca nằm ở Chờ phân loại và bảng công không tính.
    update public.shift_cover_reviews set set_by = null, set_at = null, ok_by = null, ok_at = null, ok_note = null where report_id = p_id;
    perform public.app_log('phan_loai_nghi_lam_thay', 'report=' || p_id || ' (lưu 1 người, chưa đủ)');
  end if;
  st := public.app__cv_state(p_id);
  return st;
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_resolve(p_cover bigint, p_x2 boolean, p_deduct numeric, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; c public.shift_covers; r public.shift_reports; t text;
begin
  a := public.app__need(null);
  if not public.app__cv_classify_can() then raise exception 'Chỉ Quản lý tổng / Chủ xử lý khiếu nại.'; end if;
  select * into c from public.shift_covers where id = p_cover for update;
  if c.id is null then raise exception 'Không tìm thấy.'; end if;
  select * into r from public.shift_reports where id = c.report_id;
  perform public.app__luong_chan(r.work_date);
  if p_deduct is not null and (p_deduct < 0 or p_deduct > 24) then raise exception 'Số giờ trừ không hợp lệ.'; end if;
  update public.shift_covers set x2 = coalesce(p_x2, x2) and (helper_id is not null or helper_name is not null), deduct_hours = coalesce(p_deduct, deduct_hours),
         resolved_by = a.id, resolved_at = public.vn_now_text(), resolve_note = nullif(trim(coalesce(p_note, '')), '') where id = p_cover;
  select * into c from public.shift_covers where id = p_cover;
  t := public.app__ca_title(r) || E'\nĐã xem khiếu nại: ' || coalesce(c.resolve_note, 'giữ nguyên / đã sửa') || E'\nNgười xem: ' || public.app__acc_name(a.id);
  if c.absent_id is not null then perform public.app__notify_emp(c.absent_id, 'Nghỉ ca: trừ ' || c.deduct_hours || ' giờ (đã xem khiếu nại)', t, '/cua-toi/cong'); end if;
  if c.helper_id is not null then perform public.app__notify_emp(c.helper_id, 'Làm thay ca: ' || case when c.x2 then 'x2 lương' else 'lương thường' end || ' (đã xem khiếu nại)', t, '/cua-toi/cong'); end if;
  perform public.app_log('xu_ly_khieu_nai_lam_thay', 'cover=' || p_cover);
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_bo_dong_chuyen(p_cover bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; c public.shift_covers; r public.shift_reports;
begin
  a := public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng đổi dòng đã duyệt.'; end if;
  select * into c from public.shift_covers where id = p_cover for update;
  if c.id is null or c.absent_id is null then raise exception 'Không tìm thấy dòng này (có thể vừa được đổi) — tải lại trang.'; end if;
  select * into r from public.shift_reports where id = c.report_id;
  perform public.app__luong_chan(r.work_date);
  if not exists (select 1 from public.app__cv_moved(c.report_id) m where m.employee_id = c.absent_id and m.dir = 'ra') then raise exception 'Người này không còn là chuyển quán — tải lại trang.'; end if;
  if c.helper_id is not null and public.app__cv_con_thay(c.report_id, c.helper_id, c.x2)
     or (c.helper_id is null and c.helper_name is not null) then   -- người làm thay vẫn là người làm thêm của ca, đãi ngộ giữ nguyên
    update public.shift_covers set absent_id = null, reason = 'thieu_lich', deduct_hours = 0, fine = 0 where id = p_cover;
  else delete from public.shift_covers where id = p_cover; end if;
  perform public.app_log('bo_dong_nghi_chuyen_quan', 'report=' || c.report_id || ' emp=' || c.absent_id || ' ly_do=' || c.reason || ' tru=' || c.deduct_hours || ' phat=' || coalesce(c.fine, 0));
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_doi_lich(p_report_a bigint, p_a bigint, p_report_c bigint, p_c bigint, p_nghi jsonb, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; ra public.shift_reports; rc public.shift_reports; why text := nullif(trim(coalesce(p_reason, '')), '');
        sa jsonb; sc jsonb; za jsonb; zca jsonb; zc jsonb; wk bigint; wday int; ea bigint; ec bigint; rs text; hs jsonb; h jsonb; its jsonb; bf jsonb; cu jsonb; x public.shift_covers; ten text; c1 text; c2 text;
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng đổi lịch giữa hai cơ sở.'; end if;
  if why is null then raise exception 'Ghi lý do sửa.'; end if;
  if p_report_a is null or p_report_c is null or p_report_a = p_report_c or p_a is null or p_c is null or p_a = p_c then raise exception 'Chọn hai người ở hai cơ sở khác nhau.'; end if;
  perform 1 from public.shift_reports where id in (p_report_a, p_report_c) order by id for update;
  select * into ra from public.shift_reports where id = p_report_a; select * into rc from public.shift_reports where id = p_report_c;
  if ra.id is null or rc.id is null or ra.status <> 'hoan_thanh' or rc.status <> 'hoan_thanh' then raise exception 'Cả hai cơ sở phải chốt ca này xong mới đổi lịch được.'; end if;
  if ra.work_date <> rc.work_date or ra.shift <> rc.shift or ra.branch_id = rc.branch_id then raise exception 'Hai phiếu phải cùng ngày, cùng ca và khác cơ sở — tải lại trang.'; end if;
  perform public.app__luong_chan(ra.work_date);
  sa := public.app__ca_staff(p_report_a); sc := public.app__ca_staff(p_report_c);
  select s into za from jsonb_array_elements(sa) s where (s ->> 'employee_id')::bigint = p_a;
  select s into zca from jsonb_array_elements(sa) s where (s ->> 'employee_id')::bigint = p_c;
  select s into zc from jsonb_array_elements(sc) s where (s ->> 'employee_id')::bigint = p_c;
  if za is null or coalesce(za ->> 'source', 'lich') <> 'lich' or coalesce((za ->> 'worked')::boolean, true) then raise exception 'Người nghỉ phải là người trong lịch của ca và không đi làm (có thể vừa được đổi) — tải lại trang.'; end if;
  if zc is null or coalesce(zc ->> 'source', 'lich') <> 'lich' or coalesce((zc ->> 'worked')::boolean, true) then raise exception 'Người đổi lịch phải có lịch ở cơ sở kia và không làm ở đó — tải lại trang.'; end if;
  if zca is null or coalesce(zca ->> 'source', 'lich') <> 'ho_tro' or not coalesce((zca ->> 'worked')::boolean, true) then raise exception 'Người đổi lịch phải đang làm ngoài lịch ở cơ sở của người nghỉ.'; end if;
  if exists (select 1 from jsonb_array_elements(sc) s where (s ->> 'employee_id')::bigint = p_a) then raise exception 'Người nghỉ đã có tên ở phiếu cơ sở kia — sửa ở phiếu đó.'; end if;
  if exists (select 1 from jsonb_array_elements(sa || sc) s where (s ->> 'employee_id')::bigint in (p_a, p_c) and coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0) then
    raise exception 'Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.'; end if;
  select e.code || ' – ' || e.name into ten from public.shift_covers k join public.employees e on e.id = k.absent_id where k.report_id = p_report_a and k.helper_id = p_c and k.absent_id <> p_a limit 1;
  if ten is not null then raise exception 'Người đổi lịch đang ghi làm thay cho % ở ca này. Sửa dòng nghỉ của người đó trước rồi đổi lịch.', ten; end if;
  rs := p_nghi ->> 'reason'; hs := coalesce(p_nghi -> 'helpers', '[]'::jsonb);
  if p_nghi is not null and jsonb_typeof(p_nghi) <> 'null' then
    if rs is null or rs not in ('tu_tim', 'nho_ql', 'ma_chay', 'bo_ca') then raise exception 'Chọn lý do nghỉ.'; end if;
    if jsonb_typeof(hs) <> 'array' then raise exception 'Dữ liệu người làm thay không hợp lệ.'; end if;
  else rs := null; hs := '[]'::jsonb; end if;

  -- Lịch tuần: đúng tuần, thứ, ca. Không có dòng đúng ca (vd FULL TIME) thì không đoán.
  select w.id, (ra.work_date::date - w.start_date::date) into wk, wday from public.weeks w where w.start_date <= ra.work_date and w.end_date >= ra.work_date limit 1;
  select e.id into ea from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.shift = ra.shift and e.employee_id = p_a and e.branch_id = ra.branch_id and e.state = 'ĐÃ XẾP';
  select e.id into ec from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.shift = rc.shift and e.employee_id = p_c and e.branch_id = rc.branch_id and e.state = 'ĐÃ XẾP';
  if ea is null or ec is null then
    select e.code || ' – ' || e.name into ten from public.employees e where e.id = case when ea is null then p_a else p_c end;
    raise exception 'Không thấy lịch ca % của % ở tuần này (ca FULL TIME hoặc lịch đã sửa tay). Chưa đổi gì — sửa lịch tuần trước.', ra.shift, coalesce(ten, 'người này');
  end if;
  bf := jsonb_build_object(
    'lich', (select jsonb_agg(to_jsonb(e)) from public.weekly_schedule_entries e where e.id in (ea, ec)),
    'lich_nv', (select jsonb_agg(to_jsonb(p)) from public.schedule_published p where p.week_id = wk and p.weekday = wday and p.shift = ra.shift and p.employee_id in (p_a, p_c)),
    'staff_a', sa, 'staff_c', sc,
    'covers_a', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_a),
    'covers_c', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_c));
  update public.weekly_schedule_entries set branch_id = rc.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ea;
  update public.weekly_schedule_entries set branch_id = ra.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ec;
  update public.schedule_published set branch_id = rc.branch_id, changed_at = public.vn_now_text() where week_id = wk and weekday = wday and shift = ra.shift and employee_id = p_a and branch_id = ra.branch_id;
  update public.schedule_published set branch_id = ra.branch_id, changed_at = public.vn_now_text() where week_id = wk and weekday = wday and shift = ra.shift and employee_id = p_c and branch_id = rc.branch_id;

  -- Phiếu của A: bỏ A; C thành người trong lịch (giữ giờ, ghi chú, vai trò theo lịch của C)
  c1 := public.app__cv_dl_staff(p_report_a,
    (select jsonb_agg(case when (s ->> 'employee_id')::bigint = p_c then s || jsonb_build_object('source', 'lich', 'role', coalesce(s ->> 'role', zc ->> 'role')) else s end order by o)
       from jsonb_array_elements(sa) with ordinality t(s, o) where (s ->> 'employee_id')::bigint <> p_a), why);
  -- Phiếu của C: bỏ C; thêm A là người trong lịch, không làm
  c2 := public.app__cv_dl_staff(p_report_c,
    (select coalesce(jsonb_agg(s order by o), '[]'::jsonb) from jsonb_array_elements(sc) with ordinality t(s, o) where (s ->> 'employee_id')::bigint <> p_c)
      || jsonb_build_array(jsonb_build_object('employee_id', p_a, 'source', 'lich', 'role', za ->> 'role', 'worked', false, 'time_in', null, 'time_out', null,
           'absent_reason', coalesce(public.app__cv_label(rs), 'Đổi lịch'), 'note', null, 'cash_paid', null)), why);

  -- Dòng nghỉ cũ của C ở phiếu của C (kiểu Đổi ca / QL cho nghỉ trước đây): C không còn ở phiếu này. Người làm thay trong dòng đó còn làm ở ca, hoặc là người ngoài, thì thành "làm thêm", x2 giữ nguyên.
  for x in select * from public.shift_covers k where k.report_id = p_report_c and k.absent_id = p_c order by k.id loop
    if (x.helper_id is not null and public.app__cv_con_thay(p_report_c, x.helper_id, x.x2)
        and not exists (select 1 from public.shift_covers k2 where k2.report_id = p_report_c and k2.id <> x.id and k2.helper_id = x.helper_id)) or (x.helper_id is null and x.helper_name is not null) then
      update public.shift_covers set absent_id = null, reason = 'thieu_lich', deduct_hours = 0, fine = 0 where id = x.id;
    else delete from public.shift_covers where id = x.id; end if;
  end loop;
  -- Dòng nghỉ cũ ở phiếu của A: bỏ dòng của A (người thay khác C còn là người làm thêm thì thành "làm thêm"); bỏ dòng "làm thêm" của C
  for x in select * from public.shift_covers k where k.report_id = p_report_a and (k.absent_id = p_a or (k.absent_id is null and k.helper_id = p_c)) order by k.id loop
    if x.absent_id = p_a and ((x.helper_id is not null and x.helper_id <> p_c and public.app__cv_con_thay(p_report_a, x.helper_id, x.x2))
                              or (x.helper_id is null and x.helper_name is not null)) then
      update public.shift_covers set absent_id = null, reason = 'thieu_lich', deduct_hours = 0, fine = 0 where id = x.id;
    else delete from public.shift_covers where id = x.id; end if;
  end loop;

  -- Lý do nghỉ của A ở phiếu của C
  if rs is not null then
    its := coalesce((select jsonb_agg(jsonb_build_object('absent_id', p_a, 'reason', rs, 'helper_id', (z ->> 'helper_id')::bigint, 'helper_name', null, 'hours', null, 'x2', coalesce((z ->> 'x2')::boolean, false), 'note', null))
                       from jsonb_array_elements(hs) z where nullif(z ->> 'helper_id', '') is not null),
                    jsonb_build_array(jsonb_build_object('absent_id', p_a, 'reason', rs, 'helper_id', null, 'helper_name', null, 'hours', null, 'x2', false, 'note', null)));
    for h in select z from jsonb_array_elements(its) z where (z ->> 'helper_id') is not null loop
      if not exists (select 1 from jsonb_array_elements(sc) s where (s ->> 'employee_id')::bigint = (h ->> 'helper_id')::bigint and coalesce((s ->> 'worked')::boolean, true)) then
        raise exception 'Người làm thay phải đang làm ở cơ sở kia trong ca này.'; end if;
    end loop;
    if exists (select 1 from public.shift_cover_reviews v where v.report_id = p_report_c and v.ok_at is not null) then
      -- ca đã duyệt: giữ các dòng cũ (trừ dòng "làm thêm" của người vừa được chọn làm người thay) rồi duyệt lại với đủ dòng
      select coalesce(jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id), '[]'::jsonb) into cu
        from public.app__cv_giu(p_report_c) k where k.report_id = p_report_c
         and not (k.absent_id is null and k.helper_id is not null and k.helper_id in (select (z ->> 'helper_id')::bigint from jsonb_array_elements(its) z where (z ->> 'helper_id') is not null));
      perform public.app_cv_approve(p_report_c, cu || its, (select v.ok_note from public.shift_cover_reviews v where v.report_id = p_report_c));
    else
      perform public.app_cv_save_one(p_report_c, its);
    end if;
  end if;

  insert into public.cv_doi_lich(work_date, shift, a_emp, a_from_report, c_emp, c_from_report, by_account, reason, before)
  values (ra.work_date, ra.shift, p_a, p_report_a, p_c, p_report_c, a.id, why, bf);
  perform public.app_log('doi_lich_nho_thay', 'ngay=' || ra.work_date || ' ca=' || ra.shift || ' a=' || p_a || ' phieu_a=' || p_report_a || ' c=' || p_c || ' phieu_c=' || p_report_c || ' ly_do=' || coalesce(rs, '-'));
  return jsonb_build_object('state_a', public.app__cv_state(p_report_a), 'state_c', public.app__cv_state(p_report_c), 'canh', to_jsonb(array_remove(array[c1, c2], null)));
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_doi_co_so(p_report_a bigint, p_a bigint, p_report_c bigint, p_nghi jsonb, p_reason text, p_duyet boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; ra public.shift_reports; rc public.shift_reports; why text := nullif(trim(coalesce(p_reason, '')), '');
        sa jsonb; sc jsonb; za jsonb; zc jsonb; wk bigint; wday int; ea bigint; rs text; hs jsonb; h jsonb; its jsonb; bf jsonb; cu jsonb; x public.shift_covers; ten text; c1 text; c2 text; tru numeric; chu text;
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng đổi cơ sở cho người nghỉ.'; end if;
  if why is null then raise exception 'Ghi lý do sửa.'; end if;
  if p_report_a is null or p_report_c is null or p_report_a = p_report_c or p_a is null then raise exception 'Chọn một cơ sở khác.'; end if;
  perform 1 from public.shift_reports where id in (p_report_a, p_report_c) order by id for update;
  select * into ra from public.shift_reports where id = p_report_a; select * into rc from public.shift_reports where id = p_report_c;
  if ra.id is null or rc.id is null or ra.status <> 'hoan_thanh' or rc.status <> 'hoan_thanh' then raise exception 'Cả hai cơ sở phải chốt ca này xong mới đổi cơ sở được.'; end if;
  if ra.work_date <> rc.work_date or ra.shift <> rc.shift or ra.branch_id = rc.branch_id then raise exception 'Hai phiếu phải cùng ngày, cùng ca và khác cơ sở — tải lại trang.'; end if;
  perform public.app__luong_chan(ra.work_date);
  sa := public.app__ca_staff(p_report_a); sc := public.app__ca_staff(p_report_c);
  select s into za from jsonb_array_elements(sa) s where (s ->> 'employee_id')::bigint = p_a;
  select s into zc from jsonb_array_elements(sc) s where (s ->> 'employee_id')::bigint = p_a;
  if za is null or coalesce(za ->> 'source', 'lich') <> 'lich' then raise exception 'Người này phải có trong lịch của ca (có thể vừa được đổi) — tải lại trang.'; end if;
  if zc is not null and (coalesce(zc ->> 'source', 'lich') <> 'ho_tro' or not coalesce((zc ->> 'worked')::boolean, true)) then raise exception 'Người này đã có trong lịch của phiếu cơ sở kia — sửa ở phiếu đó.'; end if;
  if zc is not null and coalesce((za ->> 'worked')::boolean, true) then raise exception 'Người này đang ghi làm ở cả hai cơ sở. Sửa giờ ở một bên trước.'; end if;
  if coalesce(nullif(za ->> 'cash_paid', '')::bigint, 0) > 0 or coalesce(nullif(zc ->> 'cash_paid', '')::bigint, 0) > 0 then
    raise exception 'Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.'; end if;
  select e.code || ' – ' || e.name || ' ở ' || public.app__ca_title(r) into ten from public.shift_covers k join public.employees e on e.id = k.absent_id join public.shift_reports r on r.id = k.report_id
   where k.report_id in (p_report_a, p_report_c) and k.helper_id = p_a limit 1;
  if ten is not null then raise exception 'Người này đang ghi làm thay cho %. Sửa dòng nghỉ của người đó trước.', ten; end if;
  hs := '[]'::jsonb;
  if p_nghi is not null and jsonb_typeof(p_nghi) <> 'null' then
    rs := p_nghi ->> 'reason'; hs := coalesce(p_nghi -> 'helpers', '[]'::jsonb);
    if rs is null or rs not in ('tu_tim', 'nho_ql', 'ma_chay', 'bo_ca') then raise exception 'Chọn lý do nghỉ.'; end if;
    if jsonb_typeof(hs) <> 'array' then raise exception 'Dữ liệu người làm thay không hợp lệ.'; end if;
    for h in select z from jsonb_array_elements(hs) z where nullif(z ->> 'helper_id', '') is not null loop
      if not exists (select 1 from jsonb_array_elements(sc) s where (s ->> 'employee_id')::bigint = (h ->> 'helper_id')::bigint and (s ->> 'employee_id')::bigint <> p_a and coalesce((s ->> 'worked')::boolean, true)) then
        raise exception 'Người làm thay phải đang làm ở cơ sở kia trong ca này.'; end if;
    end loop;
  end if;

  -- Lịch tuần: đúng tuần, thứ, ca. Không có dòng đúng ca (vd FULL TIME) thì không đoán.
  select w.id, (ra.work_date::date - w.start_date::date) into wk, wday from public.weeks w where w.start_date <= ra.work_date and w.end_date >= ra.work_date limit 1;
  select e.id into ea from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.shift = ra.shift and e.employee_id = p_a and e.branch_id = ra.branch_id and e.state = 'ĐÃ XẾP';
  if ea is null then
    select e.code || ' – ' || e.name into ten from public.employees e where e.id = p_a;
    raise exception 'Không thấy lịch ca % của % ở tuần này (ca FULL TIME hoặc lịch đã sửa tay). Chưa đổi gì — sửa lịch tuần trước.', ra.shift, coalesce(ten, 'người này');
  end if;
  -- Giờ trừ đã duyệt: chỉ mang theo khi quán cũ đã duyệt và lý do không đổi
  if rs = 'nho_ql' and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_report_a and v.ok_at is not null) then
    select sum(k.deduct_hours) into tru from public.shift_covers k where k.report_id = p_report_a and k.absent_id = p_a and k.reason = 'nho_ql';
  end if;
  bf := jsonb_build_object('tru_cu', tru,
    'lich', (select jsonb_agg(to_jsonb(e)) from public.weekly_schedule_entries e where e.id = ea),
    'lich_nv', (select jsonb_agg(to_jsonb(p)) from public.schedule_published p where p.week_id = wk and p.weekday = wday and p.shift = ra.shift and p.employee_id = p_a),
    'staff_a', sa, 'staff_c', sc,
    'covers_a', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_a),
    'covers_c', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_c));
  update public.weekly_schedule_entries set branch_id = rc.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ea;
  update public.schedule_published set branch_id = rc.branch_id, changed_at = public.vn_now_text() where week_id = wk and weekday = wday and shift = ra.shift and employee_id = p_a and branch_id = ra.branch_id;

  chu := coalesce(public.app__cv_label(rs), case when coalesce((za ->> 'worked')::boolean, true) or coalesce(za ->> 'absent_reason', '') like 'Đổi cơ sở%' then null else nullif(za ->> 'absent_reason', '') end, 'Nghỉ');
  c1 := public.app__cv_dl_staff(p_report_a, (select coalesce(jsonb_agg(s order by o), '[]'::jsonb) from jsonb_array_elements(sa) with ordinality t(s, o) where (s ->> 'employee_id')::bigint <> p_a), why);
  c2 := public.app__cv_dl_staff(p_report_c,
    (select coalesce(jsonb_agg(s order by o), '[]'::jsonb) from jsonb_array_elements(sc) with ordinality t(s, o) where (s ->> 'employee_id')::bigint <> p_a)
      || jsonb_build_array(jsonb_build_object('employee_id', p_a, 'source', 'lich', 'role', za ->> 'role', 'worked', false, 'time_in', null, 'time_out', null, 'absent_reason', chu, 'note', za ->> 'note', 'cash_paid', null)), why);

  -- Nhật ký ghi TRƯỚC khi ghi lý do nghỉ: app__cv_write đọc giờ trừ đã duyệt từ đây
  insert into public.cv_doi_lich(work_date, shift, a_emp, a_from_report, c_emp, c_from_report, by_account, reason, before)
  values (ra.work_date, ra.shift, p_a, p_report_a, null, p_report_c, a.id, why, bf);

  -- Dòng nghỉ cũ ở quán cũ: người làm hộ giữ lại (x2 giữ nguyên), không gắn người nghỉ nữa
  for x in select * from public.shift_covers k where k.report_id = p_report_a and (k.absent_id = p_a or (k.absent_id is null and k.helper_id = p_a)) order by k.id loop
    if x.absent_id = p_a and ((x.helper_id is not null and public.app__cv_con_thay(p_report_a, x.helper_id, x.x2) and not exists (select 1 from public.shift_covers k2 where k2.report_id = p_report_a and k2.id <> x.id and k2.helper_id = x.helper_id))
                              or (x.helper_id is null and x.helper_name is not null)) then
      update public.shift_covers set absent_id = null, reason = 'thieu_lich', deduct_hours = 0, fine = 0 where id = x.id;
    else delete from public.shift_covers where id = x.id; end if;
  end loop;
  delete from public.shift_covers k where k.report_id = p_report_c and (k.absent_id = p_a or (k.absent_id is null and k.helper_id = p_a));

  if rs is not null then
    its := coalesce((select jsonb_agg(jsonb_build_object('absent_id', p_a, 'reason', rs, 'helper_id', (z ->> 'helper_id')::bigint, 'helper_name', null, 'hours', null, 'x2', coalesce((z ->> 'x2')::boolean, false), 'note', null))
                       from jsonb_array_elements(hs) z where nullif(z ->> 'helper_id', '') is not null),
                    jsonb_build_array(jsonb_build_object('absent_id', p_a, 'reason', rs, 'helper_id', null, 'helper_name', null, 'hours', null, 'x2', false, 'note', null)));
    if exists (select 1 from public.shift_cover_reviews v where v.report_id = p_report_c and v.ok_at is not null) then
      select coalesce(jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id), '[]'::jsonb) into cu
        from public.app__cv_giu(p_report_c) k where k.report_id = p_report_c
         and not (k.absent_id is null and k.helper_id is not null and k.helper_id in (select (z ->> 'helper_id')::bigint from jsonb_array_elements(its) z where (z ->> 'helper_id') is not null));
      perform public.app_cv_approve(p_report_c, cu || its, (select v.ok_note from public.shift_cover_reviews v where v.report_id = p_report_c));
    else
      perform public.app_cv_save_one(p_report_c, its);
      if coalesce(p_duyet, false) and public.app__cv_state(p_report_c) = 'cho_duyet' then perform public.app_cv_approve(p_report_c, null, ''); end if;
    end if;
  end if;
  perform public.app_log('doi_co_so_giu_trang_thai', 'ngay=' || ra.work_date || ' ca=' || ra.shift || ' nv=' || p_a || ' phieu_di=' || p_report_a || ' phieu_den=' || p_report_c || ' ly_do=' || coalesce(rs, '-') || ' tru_cu=' || coalesce(tru::text, '-'));
  return jsonb_build_object('state_a', public.app__cv_state(p_report_a), 'state_c', public.app__cv_state(p_report_c), 'canh', to_jsonb(array_remove(array[c1, c2], null)));
end $function$;

CREATE OR REPLACE FUNCTION public.app_tm_bo(p_kind text, p_report bigint, p_emp bigint, p_pay_report bigint, p_mkey text, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; e public.employees; d text;
begin
  a := public.app__tm_need();
  if p_kind = 'hrm' then
    select * into r from public.shift_reports where id = p_report for update; select * into e from public.employees where id = p_emp;
    if r.id is null or e.id is null then raise exception 'Không tìm thấy ca hoặc người này.'; end if;
    perform public.app__luong_chan(r.work_date);
    if not coalesce(p_on, false) then delete from public.cv_tra_tien_bo o where o.kind = 'hrm' and o.report_id = p_report and o.employee_id = p_emp;
    else
      if coalesce(e.is_outsider, false) then raise exception 'Người ngoài luôn trả tiền mặt, không tính lương HRM.'; end if;
      if exists (select 1 from public.cv_tra_tien t where t.report_id = p_report and t.employee_id = p_emp) then raise exception 'Ca này đang ghép phiếu chi. Bỏ ghép trước.'; end if;
      if not exists (select 1 from public.app__tm_dien(r.work_date, r.work_date) q where q.report_id = r.id and q.employee_id = e.id) then raise exception 'Người này không phải ca trả tiền mặt ở ca này.'; end if;
      if exists (select 1 from public.app__tm_dien(r.work_date, r.work_date) q where q.report_id = r.id and q.employee_id = e.id and q.cash > 0) then raise exception '% đã ghi lương tiền mặt ở ô cũ của ca này rồi.', e.code || ' – ' || e.name; end if;
      insert into public.cv_tra_tien_bo(kind, report_id, employee_id, by_account) values ('hrm', p_report, p_emp, a.id) on conflict (report_id, employee_id) where kind = 'hrm' do nothing;
    end if;
  elsif p_kind = 'khong_phai' then
    if coalesce(p_mkey, '') = '' or p_pay_report is null then raise exception 'Không tìm thấy phiếu chi.'; end if;
    if p_pay_report = 0 then select f.entry_date into d from public.fin_entries f where 'so:' || f.id = p_mkey for update; else select q.work_date into d from public.shift_reports q where q.id = p_pay_report for update; end if;
    if not coalesce(p_on, false) then delete from public.cv_tra_tien_bo o where o.kind = 'khong_phai' and o.pay_report_id = p_pay_report and o.mkey = p_mkey;
    else
      if exists (select 1 from public.cv_tra_tien t where t.pay_report_id = p_pay_report and t.mkey = p_mkey) then raise exception 'Phiếu này đang được ghép. Bỏ ghép trước.'; end if;
      if not exists (select 1 from public.app__tm_chi(d, d) q where q.pay_report_id = p_pay_report and q.mkey = p_mkey) then raise exception 'Phiếu chi này vừa bị sửa hoặc xoá. Tải lại trang rồi chọn lại.'; end if;
      insert into public.cv_tra_tien_bo(kind, pay_report_id, mkey, by_account) values ('khong_phai', p_pay_report, p_mkey, a.id) on conflict (pay_report_id, mkey) where kind = 'khong_phai' do nothing;
    end if;
  else raise exception 'Dữ liệu không hợp lệ.'; end if;
  perform public.app_log('tra_tien_mat_ngoai_le', 'loai=' || p_kind || ' ca=' || coalesce(p_report::text, '-') || ' nv=' || coalesce(p_emp::text, '-') || ' phieu=' || coalesce(p_pay_report::text, '-') || ' ' || coalesce(p_mkey, '-') || ' bat=' || coalesce(p_on, false));
end $function$;

CREATE OR REPLACE FUNCTION public.app_tm_ghep(p_pay_report bigint, p_mkey text, p_dong jsonb, p_da_thay jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; m record; x jsonb; r public.shift_reports; e public.employees; d record; amt bigint; tong bigint := 0; n int := 0; cu text; moi text; nd text;
begin
  a := public.app__tm_need();
  if coalesce(p_mkey, '') = '' or p_pay_report is null then raise exception 'Dữ liệu ghép không hợp lệ.'; end if;
  if p_pay_report = 0 then perform 1 from public.fin_entries f where 'so:' || f.id = p_mkey for update; else perform 1 from public.shift_reports where id = p_pay_report for update; end if;
  if jsonb_typeof(coalesce(p_dong, 'null')) <> 'array' then raise exception 'Dữ liệu ghép không hợp lệ.'; end if;
  select string_agg(q.report_id || ':' || q.employee_id || ':' || q.amount, '|' order by q.report_id, q.employee_id) into cu from public.cv_tra_tien q where q.pay_report_id = p_pay_report and q.mkey = p_mkey;
  select string_agg((z ->> 'report_id') || ':' || (z ->> 'employee_id') || ':' || (z ->> 'amount'), '|' order by (z ->> 'report_id')::bigint, (z ->> 'employee_id')::bigint) into moi from jsonb_array_elements(coalesce(p_da_thay, '[]'::jsonb)) z;
  if cu is distinct from moi then raise exception 'Phiếu này vừa được ghép ở máy khác. Tải lại trang rồi ghép.'; end if;
  -- tháng của các ca đang ghép (bỏ ra cũng phải mở)
  for d in select distinct q.work_date from public.cv_tra_tien t join public.shift_reports q on q.id = t.report_id where t.pay_report_id = p_pay_report and t.mkey = p_mkey loop
    perform public.app__luong_chan(d.work_date);
  end loop;
  if jsonb_array_length(p_dong) > 0 then
    if p_pay_report = 0 then select f.entry_date into nd from public.fin_entries f where 'so:' || f.id = p_mkey; else select q.work_date into nd from public.shift_reports q where q.id = p_pay_report and q.status = 'hoan_thanh'; end if;
    select * into m from public.app__tm_chi(nd, nd) q where q.pay_report_id = p_pay_report and q.mkey = p_mkey;
    if m.mkey is null then
      if exists (select 1 from public.app__tc_moves_x(null, nd, nd) q where q.report_id = p_pay_report and q.mkey = p_mkey) or exists (select 1 from public.fin_entries f where p_pay_report = 0 and 'so:' || f.id = p_mkey) then raise exception 'Chỉ ghép được phiếu chi.'; end if;
      raise exception 'Phiếu chi này vừa bị sửa hoặc xoá. Tải lại trang rồi chọn lại.';
    end if;
  end if;
  delete from public.cv_tra_tien t where t.pay_report_id = p_pay_report and t.mkey = p_mkey;
  for x in select * from jsonb_array_elements(p_dong) loop
    select * into r from public.shift_reports where id = (x ->> 'report_id')::bigint; select * into e from public.employees where id = (x ->> 'employee_id')::bigint;
    if r.id is null or e.id is null then raise exception 'Không tìm thấy ca hoặc người cần ghép.'; end if;
    if coalesce(x ->> 'amount', '') !~ '^\d{1,12}$' or (x ->> 'amount')::bigint <= 0 then raise exception 'Số tiền trả cho % phải lớn hơn 0.', e.name; end if;
    amt := (x ->> 'amount')::bigint;
    perform public.app__luong_chan(r.work_date);
    if r.work_date > nd or r.work_date < to_char(nd::date - 7, 'YYYY-MM-DD') then raise exception 'Phiếu chi ngày % chỉ ghép được ca từ 7 ngày trước tới ngày đó.', to_char(nd::date, 'DD/MM'); end if;
    select * into d from public.app__tm_dien(r.work_date, r.work_date) q where q.report_id = r.id and q.employee_id = e.id;
    if d.report_id is null then raise exception '% không phải ca trả tiền mặt ở ca này (không làm, hoặc đang tính lương HRM).', e.code || ' – ' || e.name; end if;
    if d.hrm then raise exception '% đang được ghi "tính lương HRM" ở ca này. Bỏ ghi đó trước.', e.code || ' – ' || e.name; end if;
    if d.cash > 0 then raise exception '% đã ghi lương tiền mặt ở ô cũ của ca này rồi.', e.code || ' – ' || e.name; end if;
    if exists (select 1 from public.cv_tra_tien t where t.pay_report_id = p_pay_report and t.mkey = p_mkey and t.report_id = r.id and t.employee_id = e.id) then raise exception '% được chọn hai lần cho cùng một ca.', e.code || ' – ' || e.name; end if;
    tong := tong + amt; n := n + 1;
    delete from public.cv_tra_tien t where t.id in (select c.id from public.app__tm_ct(r.work_date, r.work_date) c where c.report_id = r.id and c.employee_id = e.id and not c.con);   -- phiếu cũ đã bị sửa / xoá: dọn khi ghép lại
    insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, pay_note, pay_kind, amount, by_account) values (r.id, e.id, p_pay_report, p_mkey, m.amount, m.note, m.kind, amt, a.id);
  end loop;
  if n > 0 then
    if tong > m.amount then raise exception 'Chia quá số tiền của phiếu (% trên %).', public.app__vnd(tong), public.app__vnd(m.amount); end if;
  end if;
  delete from public.cv_tra_tien_bo o where n > 0 and o.kind = 'khong_phai' and o.pay_report_id = p_pay_report and o.mkey = p_mkey;
  perform public.app_log(case when n > 0 then 'ghep_phieu_chi' else 'bo_ghep_phieu_chi' end, 'phieu=' || p_pay_report || ' ' || p_mkey || ' dong=' || n || ' tien=' || tong || ' truoc=' || coalesce(cu, '-'));
  return jsonb_build_object('dong', n, 'tong', tong);
end $function$;

CREATE OR REPLACE FUNCTION public.app_cv_get(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; rv public.shift_cover_reviews;
begin
  a := public.app__need('doi_soat');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  select * into rv from public.shift_cover_reviews where report_id = p_id;
  return jsonb_build_object('state', public.app__cv_state(p_id), 'can_classify', public.app__cv_classify_can(), 'is_owner', public.app__cv_approve_can(),
    'open', public.app__cv_open(r.work_date), 'recon_status', r.recon_status, 'self_reconciled', r.self_reconciled,
    'people', coalesce((select jsonb_agg(jsonb_build_object('employee_id', p.employee_id, 'kind', p.kind, 'hours', coalesce(g.gio_tinh, p.hours),
                  'code', e.code, 'name', e.name, 'pay_cash', e.pay_cash) order by p.kind desc, e.code)
                from public.app__cv_people(p_id) p join public.employees e on e.id = p.employee_id
                left join public.app__gio_ngay(r.work_date, r.work_date) g on g.report_id = p_id and g.employee_id = p.employee_id), '[]'),   -- tệp 237: giờ đã chia của FULL TIME hai phiếu
    -- bước 47: người trong lịch có làm ở ca (chọn làm người làm thay / được x2)
    'workers', coalesce((select jsonb_agg(jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name,
                  'hours', coalesce(g.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out'))) order by e.code)
                from jsonb_array_elements(coalesce(public.app__ca_eff(p_id) -> 'staff', '[]'::jsonb)) s join public.employees e on e.id = (s ->> 'employee_id')::bigint left join public.app__gio_ngay(r.work_date, r.work_date) g on g.report_id = p_id and g.employee_id = e.id
               where coalesce((s ->> 'worked')::boolean, true) and (s ->> 'source' = 'lich' or e.id = any(public.app__cv_chuyen(p_id)))), '[]'),
    'fine', public.app__cv_fine(),
    'gio_lich', coalesce((select jsonb_object_agg(p.employee_id, public.app__ca_gio_lich(p_id, p.employee_id)) from public.app__cv_people(p_id) p where p.kind = 'nghi'), '{}'),   -- tệp 228
    'moved', public.app__cv_chuyen(p_id),
    'rows', coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('hours', coalesce(t.gio, c.hours)) order by c.id) from public.shift_covers c left join public.app__cv_tinh(r.work_date, r.work_date, p_id) t on t.id = c.id where c.report_id = p_id), '[]'),
    'set_by', public.app__acc_name(rv.set_by), 'set_at', rv.set_at, 'ok_by', public.app__acc_name(rv.ok_by), 'ok_at', rv.ok_at, 'ok_note', rv.ok_note);
end $function$;

CREATE OR REPLACE FUNCTION public.app_bang_cong(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f text; t text;
begin
  a := public.app__need(null);
  if not (public.app_can('bao_cao') or public.app__cv_classify_can()) then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return jsonb_build_object('month', p_month, 'can_resolve', public.app__cv_classify_can(), 'is_owner', a.system_role = 'chu',
    'khoa', (select jsonb_build_object('qua_han', to_char(public.vn_now(), 'YYYY-MM-DD') > to_char(f::date + interval '1 month' + interval '4 days', 'YYYY-MM-DD'), 'mo', k.month is not null, 'ly_do', k.reason, 'boi', public.app__acc_name(k.by_account), 'luc', k.at)
               from (select 1) z left join public.luong_mo_khoa k on k.month = p_month),   -- tệp 237
    'rows', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t)),
      tn as materialized (select * from public.app__cv_tinh(f, t)),   -- tệp 237: dòng còn khớp, giờ thật
      tm as materialized (select d.report_id, d.employee_id from public.app__tm_dien(f, t) d where not d.hrm),   -- tệp 233
      tt as materialized (select c.report_id, c.employee_id, sum(c.amount) tien from public.app__tm_ct(f, t) c where c.con group by 1, 2)
      select jsonb_agg(x order by x ->> 'code') from (
        select jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash, 'status', e.status,
          'shifts', count(*) filter (where w.worked and not w.ft_phu), 'hours', coalesce(sum(w.hours) filter (where w.worked), 0),   -- tệp 227
          'red_hours', coalesce(sum(w.hours) filter (where w.worked and w.red), 0), 'red', count(*) filter (where w.worked and w.red),
          'pending', count(*) filter (where w.worked and not w.official),
          'cash_paid', coalesce(sum(w.cash) filter (where w.worked), 0)   -- bước 90: + khoản Chi lương tiền mặt gán cho người này ở Thu chi
             + coalesce((select sum(abs(m.amount)) from public.app__tc_moves_x(null, f, t) m join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
                          where fc.employee_id = e.id and m.pay = 'tien_mat' and m.amount < 0), 0),
          'absent', count(*) filter (where not w.worked and not w.swapped and not w.moved),   -- 194, tệp 228
          'x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0),
          'deduct_hours', coalesce((select sum(c.deduct_hours) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0),
          'fine', coalesce((select sum(c.fine) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0))
          || jsonb_build_object('tm_ca', count(*) filter (where w.worked and w.tm), 'tm_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm), 0), 'tm_paid', case when public.app__cv_approve_can() then coalesce(sum(w.tm_tien) filter (where w.worked and w.tm), 0) end,   -- số tiền: chỉ Chủ / Quản lý tổng
               'tm_thieu_ca', count(*) filter (where w.worked and w.tm and w.tm_tien = 0), 'tm_thieu_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm and w.tm_tien = 0), 0),
               'thu_lai', case when public.app__cv_approve_can() then coalesce(jsonb_agg(jsonb_build_object('report_id', w.rid, 'date', w.ngay, 'shift', w.ca, 'branch', w.quan, 'tien', w.cash) order by w.ngay, w.rid) filter (where w.worked and w.cash > 0 and not w.tm and w.ngay >= '2026-11-01'), '[]'::jsonb) else '[]'::jsonb end,   -- tệp 237: ca qua HRM mà còn ô tiền mặt: phải thu lại (số tiền: chỉ Chủ / Quản lý tổng)
               'tm_x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                         join tm on tm.report_id = c.report_id and tm.employee_id = c.helper_id where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0)) x
          from public.employees e
          join (select (s ->> 'employee_id')::bigint eid, r.id rid, r.work_date ngay, r.shift ca, (select coalesce(bq.display_code, bq.code) from public.branches bq where bq.id = r.branch_id) quan, coalesce((s ->> 'worked')::boolean, true) worked, coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')) hours,
                       coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,
                       (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)
                        and exists (select 1 from gn g2 where g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id and g2.employee_id = (s ->> 'employee_id')::bigint)
                        and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                         where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason <> 'doi_ca')) moved,
                       coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) cash,
                       exists (select 1 from tm where tm.report_id = r.id and tm.employee_id = (s ->> 'employee_id')::bigint) tm,   -- tệp 233: ca trả tiền mặt và tiền đã ghép
                       coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> 'employee_id')::bigint), 0) + coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) tm_tien,
                       exists (select 1 from public.shift_report_checks k where k.report_id = r.id and k.item = 'nhan_su') official,
                       exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason = 'doi_ca') swapped   -- 194
                  from public.shift_reports r cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                  left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
                 where r.status = 'hoan_thanh' and r.work_date between f and t) w on w.eid = e.id
         group by e.id) q), '[]'),
    'covers', coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('date', r.work_date, 'shift', r.shift,
                  'branch', coalesce(b.display_code, b.code), 'approved', v.ok_at is not null, 'open', public.app__cv_open(r.work_date), 'nghi_tinh', tn.nghi, 'thay_tinh', tn.thay,   -- tệp 237
                  'hours', tn.gio, 'x2', c.x2 and tn.thay, 'deduct_hours', case when tn.nghi then c.deduct_hours else 0 end, 'fine', case when tn.nghi then c.fine else 0 end) order by r.work_date, r.shift, c.id)
                from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
                join public.app__cv_tinh(f, t) tn on tn.id = c.id left join public.shift_cover_reviews v on v.report_id = c.report_id
               where r.work_date between f and t), '[]'));
end $function$;

CREATE OR REPLACE FUNCTION public.app_cong_mine(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; m text := coalesce(nullif(p_month, ''), to_char(public.vn_now(), 'YYYY-MM')); f text; t text;
begin
  a := public.app__need(null);
  if a.employee_id is null then return jsonb_build_object('month', m, 'shifts', '[]'::jsonb, 'covers', '[]'::jsonb); end if;
  f := m || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return jsonb_build_object('month', m,
    'shifts', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t, a.employee_id)) select jsonb_agg(jsonb_build_object('date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code),
                  'worked', coalesce((s ->> 'worked')::boolean, true), 'source', s ->> 'source', 'time_in', s ->> 'time_in', 'time_out', s ->> 'time_out',
                  'hours', coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')), 'ft', coalesce(gn.ft, false), 'ft_phu', coalesce(gn.ft_phu, false),   -- tệp 227
                  'red', nullif(public.app__gio_chu(gn.loi), ''),
                  'moved', (select coalesce(bm.display_code, bm.code) from gn g2 join public.branches bm on bm.id = g2.branch_id   -- tệp 228
                             where s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true) and g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id
                               and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                                where c.report_id = r.id and c.absent_id = a.employee_id and c.reason <> 'doi_ca') limit 1),
                  'official', exists (select 1 from public.shift_report_checks k where k.report_id = r.id and k.item = 'nhan_su')) order by r.work_date, r.shift)
                from public.shift_reports r join public.branches b on b.id = r.branch_id
                cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
               where r.status = 'hoan_thanh' and r.work_date between f and t and (s ->> 'employee_id')::bigint = a.employee_id), '[]'),
    'covers', coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code),
                  'me_absent', c.absent_id = a.employee_id, 'hours', tn.gio) order by r.work_date desc)
                from public.shift_covers c join public.app__cv_tinh(f, t, null, a.employee_id) tn on tn.id = c.id and case when c.absent_id = a.employee_id then tn.nghi else tn.thay end   -- tệp 237: dòng không còn khớp không tính
                join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
                join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
               where (c.absent_id = a.employee_id or c.helper_id = a.employee_id) and r.work_date between f and t), '[]'));
end $function$;

CREATE OR REPLACE FUNCTION public.app_lich_thuc_te(p_from text, p_to text, p_branch bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.app__need(null);
  if not (public.app_can('xem_tat_ca') or public.app_can('bao_cao')) then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  return coalesce((with tn as materialized (select * from public.app__cv_tinh(p_from, p_to)) select jsonb_agg(jsonb_build_object('report_id', r.id, 'date', r.work_date, 'shift', r.shift, 'branch_id', r.branch_id,
            'employee_id', (s ->> 'employee_id')::bigint, 'code', e.code, 'name', e.name, 'pay_cash', e.pay_cash,
            'source', s ->> 'source', 'worked', coalesce((s ->> 'worked')::boolean, true), 'time_in', s ->> 'time_in', 'time_out', s ->> 'time_out',
            'hours', public.app__hours(s ->> 'time_in', s ->> 'time_out'),
            'official', exists (select 1 from public.shift_report_checks k where k.report_id = r.id and k.item = 'nhan_su'),
            'reason', (select public.app__cv_label(c.reason) from public.shift_covers c join tn on tn.id = c.id where c.report_id = r.id and ((c.absent_id = e.id and tn.nghi) or (c.helper_id = e.id and tn.thay)) limit 1),
            'x2', (select c.x2 from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                    where c.report_id = r.id and c.helper_id = e.id limit 1))
           order by r.work_date, r.shift, e.code)
      from public.shift_reports r
      cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
      join public.employees e on e.id = (s ->> 'employee_id')::bigint
     where r.status = 'hoan_thanh' and r.work_date between p_from and p_to and (p_branch is null or r.branch_id = p_branch)), '[]');
end $function$;

-- ===== N5: ca đã ghép phiếu chi hoặc đã có ô lương tiền mặt mãi là ca tiền mặt =====

CREATE OR REPLACE FUNCTION public.app__tm_dien(p_from text, p_to text)
 RETURNS TABLE(report_id bigint, branch_id bigint, work_date text, shift text, employee_id bigint, gio numeric, cash bigint, hrm boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.id, r.branch_id, r.work_date, r.shift, e.id, public.app__hours(s ->> 'time_in', s ->> 'time_out'), coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0),
         not coalesce(e.is_outsider, false) and coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) = 0 and exists (select 1 from public.cv_tra_tien_bo b where b.kind = 'hrm' and b.report_id = r.id and b.employee_id = e.id)
    from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s join public.employees e on e.id = (s ->> 'employee_id')::bigint
   where r.status = 'hoan_thanh' and r.work_date between greatest(p_from, '2026-11-01') and p_to and coalesce((s ->> 'worked')::boolean, true)
     and (exists (select 1 from public.cv_tra_tien tt where tt.report_id = r.id and tt.employee_id = e.id)   -- tệp 237: đã ghép phiếu chi; tháng đã khoá lương giữ diện lúc khoá; ca có ô tiền mặt cũ của người lúc đó thuộc diện tiền mặt
      or coalesce((select k.tm from public.luong_chot_ca k where k.report_id = r.id and k.employee_id = e.id),
          (coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0 and exists (select 1 from public.cv_tm_giu g where g.report_id = r.id and g.employee_id = e.id))
          or coalesce(e.is_outsider, false) or coalesce(e.pay_cash, false)
          or (e.status = 'Ngừng làm' and coalesce(s ->> 'source', 'lich') <> 'lich' and r.work_date > left(coalesce(e.stopped_at, '9999-12-31'), 10))))
$function$;

CREATE OR REPLACE FUNCTION public.app__tm_ct(p_from text, p_to text)
 RETURNS TABLE(id bigint, report_id bigint, employee_id bigint, pay_report_id bigint, mkey text, amount bigint, pay_amount bigint, pay_note text, by_account bigint, at text, con boolean, pay_date text, pay_shift text, pay_branch_id bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select t.id, t.report_id, t.employee_id, t.pay_report_id, t.mkey, t.amount, t.pay_amount, t.pay_note, t.by_account, t.at,
         coalesce((select k.con from public.luong_chot_tra k where k.id = t.id and not public.app__cv_open(r.work_date)),   -- tệp 237: tháng đã khoá lương giữ kết quả lúc khoá
         case when t.pay_report_id = 0 then so.id is not null and so.kind = 'chi' and so.amount = t.pay_amount
              else pr.id is not null and pr.status = 'hoan_thanh' and exists (select 1 from public.app__tc_moves_x(pr.branch_id, pr.work_date, pr.work_date) m where m.report_id = pr.id and m.mkey = t.mkey and m.amount = -t.pay_amount) end),
         coalesce(pr.work_date, so.entry_date), pr.shift, coalesce(pr.branch_id, so.branch_id)
    from public.cv_tra_tien t join public.shift_reports r on r.id = t.report_id left join public.shift_reports pr on pr.id = t.pay_report_id
    left join public.fin_entries so on t.pay_report_id = 0 and t.mkey = 'so:' || so.id
   where r.work_date between p_from and p_to
$function$;

create or replace function public.app__luong_chot_ca(p_report bigint, p_month text, p_lai boolean) returns void language plpgsql security definer set search_path to 'public' as $$
declare f text; t text;
begin
  select min(q.work_date), max(q.work_date) into f, t from public.shift_reports q where case when p_report is not null then q.id = p_report else q.work_date like p_month || '-%' end;
  if f is null then return; end if;
  insert into public.luong_chot_ca as k(report_id, employee_id, co_lich, sched, tm)
  with d as materialized (select x.report_id, x.employee_id from public.app__tm_dien(f, t) x),
  s as materialized (select distinct on (q.id, e.id) q.id rid, e.id eid, coalesce((z ->> 'worked')::boolean, true) w from public.shift_reports q cross join lateral jsonb_array_elements(public.app__ca_staff(q.id)) z join public.employees e on e.id = (z ->> 'employee_id')::bigint
       where q.status = 'hoan_thanh' and q.work_date between f and t and (p_report is null or q.id = p_report))
  select s.rid, s.eid, true, public.app__ca_sched(s.rid, s.eid), case when s.w then exists (select 1 from d where d.report_id = s.rid and d.employee_id = s.eid) end from s
  on conflict (report_id, employee_id) do update set tm = case when p_lai then excluded.tm else coalesce(k.tm, excluded.tm) end, sched = case when p_lai or not k.co_lich then excluded.sched else k.sched end, co_lich = true;
  if p_report is null then
    insert into public.luong_chot_tra(id, con) select c.id, c.con from public.app__tm_ct(f, t) c on conflict (id) do update set con = excluded.con where p_lai;
  end if;
end $$;
-- chốt mọi tháng đã quá hạn mà chưa chốt; gọi trước mọi thao tác có thể làm đổi kết quả (rẻ: tháng gần nhất đã chốt thì thoát ngay)
create or replace function public.app__luong_chot() returns void language plpgsql security definer set search_path to 'public' as $$
declare l text; m text;
begin
  l := to_char(date_trunc('month', public.vn_now() - interval '5 days') - interval '1 month', 'YYYY-MM');   -- tháng gần nhất đã quá ngày 5 tháng sau
  if exists (select 1 from public.luong_chot c where c.month = l) then return; end if;
  for m in select distinct left(r.work_date, 7) from public.shift_reports r where r.work_date < l || '-32' union select l order by 1 loop
    continue when exists (select 1 from public.luong_chot c where c.month = m);
    perform public.app__luong_chot_ca(null, m, false); insert into public.luong_chot(month) values (m) on conflict do nothing;
  end loop;
end $$;
create or replace function public.app__luong_chot_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  begin perform public.app__luong_chot(); exception when others then raise notice '237: chưa chốt được kết quả lương: %', sqlerrm; end;   -- không bao giờ làm hỏng thao tác đang chạy
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['employees', 'weekly_schedule_entries', 'weeks', 'fin_entries', 'shift_report_moves', 'shift_report_recon', 'shift_reports'] loop
    execute format('drop trigger if exists a_luong_chot on public.%I', t); execute format('create trigger a_luong_chot before update or delete on public.%I for each statement execute function public.app__luong_chot_trg()', t);
  end loop;
end $$;
drop trigger if exists a_luong_chot_them on public.weekly_schedule_entries;
create trigger a_luong_chot_them before insert on public.weekly_schedule_entries for each statement execute function public.app__luong_chot_trg();
-- đổi hồ sơ: ca có ô tiền mặt cũ mà lúc này đang thuộc diện tiền mặt thì ghi lại để mãi là ca tiền mặt (N5); tháng Chủ đang mở khoá thì theo hồ sơ mới
create or replace function public.app__tm_giu_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if (OLD.status, OLD.pay_cash, OLD.is_outsider, OLD.stopped_at) is not distinct from (NEW.status, NEW.pay_cash, NEW.is_outsider, NEW.stopped_at) then return NEW; end if;
  insert into public.cv_tm_giu(report_id, employee_id) select d.report_id, d.employee_id from public.app__tm_dien('2026-11-01', '9999-12-31') d where d.employee_id = OLD.id and d.cash > 0 on conflict do nothing;
  update public.luong_chot_ca k set tm = null from public.shift_reports r join public.luong_mo_khoa o on o.month = left(r.work_date, 7) where k.report_id = r.id and k.employee_id = OLD.id;
  return NEW;
end $$;
drop trigger if exists b_tm_giu on public.employees;
create trigger b_tm_giu before update on public.employees for each row execute function public.app__tm_giu_trg();
create or replace function public.app__luong_mo_lich_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare j jsonb;
begin
  if not exists (select 1 from public.luong_mo_khoa) then return null; end if;
  foreach j in array array[case when TG_OP <> 'INSERT' then to_jsonb(OLD) end, case when TG_OP <> 'DELETE' then to_jsonb(NEW) end] loop
    continue when j is null;
    update public.luong_chot_ca k set co_lich = false from public.weeks w, public.shift_reports r join public.luong_mo_khoa o on o.month = left(r.work_date, 7)
     where w.id = (j ->> 'week_id')::bigint and r.work_date::date = w.start_date::date + (j ->> 'weekday')::int and k.report_id = r.id and k.employee_id = (j ->> 'employee_id')::bigint;
  end loop;
  return null;
end $$;
drop trigger if exists luong_mo_lich on public.weekly_schedule_entries;
create trigger luong_mo_lich after insert or update or delete on public.weekly_schedule_entries for each row execute function public.app__luong_mo_lich_trg();
-- ca gửi muộn ở tháng đã chốt: chốt luôn ca đó; phiếu Mở lại trước khi khoá nay gửi thì báo Chủ
create or replace function public.app__luong_gui_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare x bigint;
begin
  if NEW.status <> 'hoan_thanh' or OLD.status = 'hoan_thanh' or public.app__cv_open(NEW.work_date) then return null; end if;
  begin
    perform public.app__luong_chot_ca(NEW.id, null, false);
    if exists (select 1 from public.shift_recon_log l where l.report_id = NEW.id and l.action = 'lam_lai') then
      for x in select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 loop
        perform public.app__notify(x, 'Phiếu ca tháng đã khoá lương vừa gửi lại', public.app__ca_title(NEW) || E'\nPhiếu được Mở lại trước khi khoá lương, nay làm xong và gửi. Giờ công tháng ' || right(left(NEW.work_date, 7), 2) || '/' || left(NEW.work_date, 4) || ' có thể đổi. Xem lại Bảng công.', '/quan-ly/bao-cao?tab=bang-cong&thang=' || left(NEW.work_date, 7));
      end loop;
    end if;
  exception when others then raise notice '237: chưa chốt / báo được phiếu gửi muộn %: %', NEW.id, sqlerrm; end;
  return null;
end $$;
drop trigger if exists luong_gui on public.shift_reports;
create trigger luong_gui after update of status on public.shift_reports for each row execute function public.app__luong_gui_trg();
select public.app__luong_chot();

-- ===== N4: không xoá người đã có dấu vết =====
create or replace function public.app__emp_co_dau_vet(p_id bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.shift_report_staff s where s.employee_id = p_id)
      or exists (select 1 from public.shift_report_recon x where x.data -> 'staff' @> jsonb_build_array(jsonb_build_object('employee_id', p_id)))
      or exists (select 1 from public.shift_covers c where p_id in (c.absent_id, c.helper_id)) or exists (select 1 from public.cv_doi_lich l where p_id in (l.a_emp, l.c_emp))
      or exists (select 1 from public.cv_tra_tien t where t.employee_id = p_id) or exists (select 1 from public.cv_tra_tien_bo t where t.employee_id = p_id)
      or exists (select 1 from public.pc_penalties q join public.accounts a on a.id = q.account_id where a.employee_id = p_id) or exists (select 1 from public.shift_shortfalls h where h.employee_id = p_id)
      or exists (select 1 from public.eval_marks m where m.employee_id = p_id) or exists (select 1 from public.evaluation_round_employees v where v.employee_id = p_id)
      or exists (select 1 from public.schedule_published w where w.employee_id = p_id)
$$;
create or replace function public.app__emp_xoa_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if public.app__emp_co_dau_vet(OLD.id) then raise exception 'Người này đã có ca, hãy bấm Ngừng làm'; end if;
  return OLD;
end $$;
drop trigger if exists emp_xoa on public.employees;
create trigger emp_xoa before delete on public.employees for each row execute function public.app__emp_xoa_trg();

CREATE OR REPLACE FUNCTION public.app_delete_employee(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; acc public.accounts; e record;
begin
  a := public.app__need('quan_ly_nhan_vien');
  select * into e from public.employees where id = p_id;
  if not found then raise exception 'Không tìm thấy nhân viên.'; end if;
  select * into acc from public.accounts where employee_id = p_id;
  if acc.id = a.id then raise exception 'Không xóa được chính bạn.'; end if;
  if acc.system_role in ('chu', 'ql_tong') and not public.app_can('phan_quyen') then raise exception 'Chỉ Chủ được xóa Quản lý tổng.'; end if;
  if public.app__emp_co_dau_vet(p_id) then raise exception 'Người này đã có ca, hãy bấm Ngừng làm'; end if;   -- tệp 237
  if exists (select 1 from public.order_entries where employee_id = p_id)
     or exists (select 1 from public.fixed_schedule_members where employee_id = p_id)
     or exists (select 1 from public.fixed_schedule_entries where employee_id = p_id)
     or exists (select 1 from public.weekly_schedule_entries where employee_id = p_id)
     or exists (select 1 from public.employee_work_plans where employee_id = p_id)
     or exists (select 1 from public.evaluation_round_employees where employee_id = p_id) then
    raise exception 'Nhân viên đã phát sinh order, lịch cố định, lịch làm hoặc đánh giá. Hãy chuyển sang Ngừng làm.';
  end if;
  if acc.auth_user_id is not null then
    raise exception 'Nhân viên đã có tài khoản đăng nhập đang dùng. Hãy chuyển sang Ngừng làm thay vì xóa.';
  end if;
  delete from public.accounts where employee_id = p_id;
  delete from public.employees where id = p_id;
  perform public.app_log('xoa_nhan_vien', e.code || ' – ' || e.name);
end $function$;

-- ===== C38: ca chờ kế toán sửa được riêng nhân sự (không đụng tiền, đúng người đối soát cơ sở đó) =====

CREATE OR REPLACE FUNCTION public.app__ca_recon_write_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid bigint := coalesce(NEW.report_id, OLD.report_id); cu jsonb;
begin
  if current_setting('app.fabi_report', true) = rid::text then return NEW; end if;
  if current_setting('app.ca_gio', true) = rid::text then   -- bước 162 (tệp 144)
    if TG_OP = 'INSERT' and NEW.data = public.app__recon_snapshot(rid) then return NEW; end if;
    if TG_OP = 'UPDATE' and (NEW.data - 'rev_start' - 'rev_end') = (OLD.data - 'rev_start' - 'rev_end') then return NEW; end if;
  end if;
  if exists (select 1 from public.shift_reports r where r.id = rid and r.status = 'hoan_thanh' and coalesce(public.app_can('doi_soat'), false) and coalesce(public.app__ca_auto_ok(public.app_account(), r.branch_id), false)) then
    cu := public.app__recon_snapshot(rid) || case when TG_OP = 'UPDATE' then OLD.data else '{}'::jsonb end;
    if jsonb_strip_nulls(NEW.data - 'staff') = jsonb_strip_nulls(cu - 'staff')
       and (select coalesce(jsonb_agg(jsonb_build_array(s ->> 'employee_id', s ->> 'cash_paid') order by s ->> 'employee_id'), '[]') from jsonb_array_elements(case when jsonb_typeof(NEW.data -> 'staff') = 'array' then NEW.data -> 'staff' else '[]'::jsonb end) s where coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0 and coalesce((s ->> 'worked')::boolean, true))
         = (select coalesce(jsonb_agg(jsonb_build_array(s ->> 'employee_id', s ->> 'cash_paid') order by s ->> 'employee_id'), '[]') from jsonb_array_elements(case when jsonb_typeof(cu -> 'staff') = 'array' then cu -> 'staff' else '[]'::jsonb end) s where coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0 and coalesce((s ->> 'worked')::boolean, true)) then
      perform set_config('app.ca_nhan_su', rid::text, true); return NEW; end if;   -- tệp 237
  end if;
  perform public.app__ca_recon_require_ready(rid);
  return NEW;
end $function$;

CREATE OR REPLACE FUNCTION public.app__ca_completed_source_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid bigint;
begin
  rid:=case when TG_OP='DELETE' then OLD.report_id else NEW.report_id end;
  if current_setting('app.fabi_report',true)=rid::text then return case when TG_OP='DELETE' then OLD else NEW end; end if;
  if current_setting('app.ca_submit_report',true)=rid::text then return case when TG_OP='DELETE' then OLD else NEW end; end if;
  if TG_TABLE_NAME='shift_recon_log' and TG_OP='INSERT' then   -- bước 131: lịch sử kế toán nhập số liệu (tách 2 tầng: bảng khác không có cột action)
    if NEW.action='sua' and NEW.field='staff' then return NEW; end if;   -- tệp 237: dòng nhật ký sửa nhân sự; có được sửa hay không do app__ca_recon_write_guard xét ngay sau đó (không được thì cả lượt hoàn tác)
    if NEW.action='ke_toan' then return NEW; end if;
    if NEW.action in ('sua_gio','gio_fabi','sua_gio_theo') and current_setting('app.ca_gio',true)=rid::text then return NEW; end if;   -- bước 162 (tệp 144)
  end if;
  if TG_TABLE_NAME='fin_move_cats' and TG_OP='UPDATE' and to_jsonb(NEW)-'by_account'-'at'-'checked_by'-'checked_at' is distinct from to_jsonb(OLD)-'by_account'-'at'-'checked_by'-'checked_at' then null;   -- đổi bất cứ cột nào có nghĩa: theo cửa chờ kế toán
  elsif TG_TABLE_NAME='fin_move_cats' and TG_OP<>'DELETE' and current_setting('app.ca_nhan_su',true)=rid::text then   -- tệp 237: lưu nhân sự kéo theo ghi lại dấu luân chuyển sẵn có (không đổi gì)
    if (to_jsonb(NEW)->>'category_id') is null and to_jsonb(NEW)->>'excluded'='1' and to_jsonb(NEW)->>'checked'='1' and (to_jsonb(NEW)->>'employee_id') is null and exists(select 1 from public.fin_move_cats f where f.report_id=rid and f.mkey=to_jsonb(NEW)->>'mkey' and f.category_id is null and f.excluded=1 and f.checked=1) then return NEW; end if;
  end if;
  if exists(select 1 from public.shift_reports r where r.id=rid and r.status='hoan_thanh') then
    perform public.app__ca_recon_require_ready(rid);
  end if;
  return case when TG_OP='DELETE' then OLD else NEW end;
end $function$;

-- ===== C37: đổi cơ sở, vẫn đi làm — hai quán lưu trong một lần, xét trùng giờ sau khi cả hai đã lưu =====

CREATE OR REPLACE FUNCTION public.app_ca_recon_direct(p_id bigint, p jsonb, p_reason text, p_items text[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; why text := nullif(trim(coalesce(p_reason, '')), ''); flds text[]; gcu bigint[]; gmoi text;   -- tệp 227
begin
  a := public.app__need('doi_soat');
  -- bước 119: quản lý (có quyền đối soát) cũng Sửa thẳng được; mục web tự đối soát vẫn chỉ Chủ
  if why is null then raise exception 'Ghi lý do sửa.'; end if;
  select * into r from public.shift_reports where id = p_id;
  if r.id is null or r.status <> 'hoan_thanh' then raise exception 'Phiếu ca chưa hoàn thành.'; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT nên không sửa được.'; end if;
  if not public.app__ca_auto_ok(a, r.branch_id) then raise exception 'Chỉ Chủ, Quản lý tổng hoặc quản lý đối soát của cơ sở này kiểm tra / sửa được phiếu này.'; end if;   -- bước 133: quyền Kiểm tra theo cơ sở
  if exists (select 1 from public.shift_report_checks c where c.report_id = p_id and c.auto = 1 and c.item = any(p_items)) then
    if not public.app__ca_auto_ok(a, r.branch_id) then raise exception 'Mục web đã tự đối soát — chỉ Chủ, Quản lý tổng hoặc quản lý đối soát của cơ sở này sửa được.'; end if;
    if coalesce(a.system_role, '') <> 'chu' then perform public.app__ca_auto_notify(p_id, a.id, why); end if;
  end if;
  if p_items is null or cardinality(p_items) = 0 or exists (select 1 from unnest(p_items) x where not (x = any(public.app__ca_check_items()))) then raise exception 'Hạng mục không hợp lệ.'; end if;
  select coalesce(array_agg(distinct x), '{}') into flds from unnest(p_items) it, unnest(public.app__ca_item_fields(it)) x;
  if cardinality(flds) = 0 then raise exception 'Mục này không có số liệu để sửa thẳng — bấm "Sửa" để mở lại mục.'; end if;
  perform set_config('app.ca_direct', array_to_string(flds, ','), true);
  gcu := coalesce((select array_agg(g.employee_id) from public.app__gio_ngay(r.work_date, r.work_date) g where g.report_id = p_id and g.loi <> '[]'::jsonb), '{}');
  begin
    perform public.app_ca_recon_save(p_id, p, 'Chủ sửa thẳng: ' || why);
  exception when others then perform set_config('app.ca_direct', '', true); raise;
  end;
  perform set_config('app.ca_direct', '', true);
  select string_agg(e.code || ' – ' || e.name || ': ' || public.app__gio_chu(g.loi), '. ') into gmoi
    from public.app__gio_ngay(r.work_date, r.work_date) g join public.employees e on e.id = g.employee_id
   where g.report_id = p_id and g.loi <> '[]'::jsonb and not (g.employee_id = any(gcu));
  if gmoi is not null and coalesce(current_setting('app.cv_hai_quan', true), '') <> '1' then raise exception 'Chưa lưu: sửa như vậy thì giờ sai. %. Sửa ca kia trước, hoặc sửa lại giờ.', gmoi; end if;
  perform public.app_log('doi_soat_sua_thang', 'report=' || p_id || ' ' || array_to_string(p_items, ','));
end $function$;

create or replace function public.app_cv_doi_lam(p_ca jsonb, p_di jsonb, p_reason text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; why text := nullif(trim(coalesce(p_reason, '')), ''); ids bigint[]; x jsonb; s jsonb; n jsonb; r public.shift_reports; cu jsonb := '[]'; m text; c text; canh text[] := '{}'; k record;
begin
  a := public.app__need('doi_soat');
  if why is null then raise exception 'Ghi lý do sửa.'; end if;
  if jsonb_typeof(coalesce(p_ca, 'null')) <> 'array' or jsonb_array_length(p_ca) not between 1 and 2 or exists (select 1 from jsonb_array_elements(p_ca) z where jsonb_typeof(z -> 'staff') is distinct from 'array') then raise exception 'Dữ liệu không hợp lệ.'; end if;
  select array_agg((z ->> 'id')::bigint) into ids from jsonb_array_elements(p_ca) z;
  perform 1 from public.shift_reports where id = any(ids) order by id for update;
  if (select count(*) from public.shift_reports q where q.id = any(ids) and q.status = 'hoan_thanh') <> cardinality(ids) then raise exception 'Cả hai cơ sở phải chốt ca này xong mới đổi cơ sở được.'; end if;
  if (select count(distinct (q.work_date, q.shift)) from public.shift_reports q where q.id = any(ids)) <> 1 then raise exception 'Hai phiếu phải cùng ngày, cùng ca và khác cơ sở — tải lại trang.'; end if;
  select * into r from public.shift_reports where id = ids[1]; perform public.app__luong_chan(r.work_date);
  -- người đã nhận lương tiền mặt trong ca thì không đổi ở đây (đụng tiền của ca)
  for x in select z from jsonb_array_elements(p_ca) z loop
    for s in select y from jsonb_array_elements(public.app__ca_staff((x ->> 'id')::bigint)) y where coalesce(nullif(y ->> 'cash_paid', '')::bigint, 0) > 0 loop
      n := null; select y into n from jsonb_array_elements(x -> 'staff') y where y ->> 'employee_id' = s ->> 'employee_id' limit 1;
      if n is null or coalesce((n ->> 'worked')::boolean, true) <> coalesce((s ->> 'worked')::boolean, true) or coalesce(nullif(n ->> 'cash_paid', '')::bigint, 0) <> (s ->> 'cash_paid')::bigint then
        raise exception 'Người này đã nhận lương tiền mặt trong ca. Vào trang của ca bấm Mở lại rồi sửa.'; end if;
    end loop;
  end loop;
  select coalesce(jsonb_agg(jsonb_build_array(g.report_id, g.employee_id)), '[]') into cu from public.app__gio_ngay(r.work_date, r.work_date) g where g.report_id = any(ids) and g.loi <> '[]'::jsonb;
  perform set_config('app.cv_hai_quan', '1', true);
  for x in select z from jsonb_array_elements(p_ca) z loop c := public.app__cv_dl_staff((x ->> 'id')::bigint, x -> 'staff', why); if c is not null then canh := canh || c; end if; end loop;
  perform set_config('app.cv_hai_quan', '', true);
  select string_agg(e.code || ' – ' || e.name || ': ' || public.app__gio_chu(g.loi), '. ') into m from public.app__gio_ngay(r.work_date, r.work_date) g join public.employees e on e.id = g.employee_id join public.shift_reports q on q.id = g.report_id
   where g.report_id = any(ids) and not cu @> jsonb_build_array(jsonb_build_array(g.report_id, g.employee_id)) and (q.recon_status = 'hoan_thanh' and g.loi <> '[]'::jsonb or g.loi @> '[{"k":"trung"}]');
  if m is not null then raise exception 'Chưa lưu: sửa như vậy thì giờ sai. %. Sửa ca kia trước, hoặc sửa lại giờ.', m; end if;
  -- dòng nghỉ đã duyệt của người chuyển đi không còn tính (như trước đây web gọi từng dòng)
  if public.app__cv_approve_can() then
    for k in select c2.id from jsonb_array_elements(case when jsonb_typeof(p_di) = 'array' then p_di else '[]'::jsonb end) z join public.shift_covers c2 on c2.report_id = (z ->> 'id')::bigint and c2.absent_id = (z ->> 'employee_id')::bigint
              join public.shift_cover_reviews v on v.report_id = c2.report_id and v.ok_at is not null where c2.report_id = any(ids) loop perform public.app_cv_bo_dong_chuyen(k.id); end loop;
  end if;
  perform public.app_log('doi_co_so_di_lam', 'ngay=' || r.work_date || ' ca=' || r.shift || ' phieu=' || array_to_string(ids, ','));
  return jsonb_build_object('canh', to_jsonb(canh));
end $$;

-- ===== Quyền =====
revoke execute on function public.app__bs_ngay(bigint, text), public.app__bs_cu_trg(), public.app__shift_overlap_ngay(bigint, text, text, text), public.app__luong_chan(text), public.app__luong_nguoi(jsonb), public.app__luong_khoa_trg(),
  public.app__cv_tinh(text, text, bigint, bigint), public.app__cv_giu(bigint), public.app__cv_go_tay_cu(), public.app__emp_co_dau_vet(bigint), public.app__emp_xoa_trg(), public.app__luong_chot(), public.app__luong_chot_ca(bigint, text, boolean), public.app__luong_chot_trg(), public.app__tm_giu_trg(), public.app__luong_mo_lich_trg(), public.app__luong_gui_trg() from public, anon, authenticated;
revoke execute on function public.app_luong_mo(text, text), public.app_luong_khoa(text), public.app_cv_doi_lam(jsonb, jsonb, text) from public, anon;
grant execute on function public.app_luong_mo(text, text), public.app_luong_khoa(text), public.app_cv_doi_lam(jsonb, jsonb, text) to authenticated;
insert into public.app_migrations(file) values ('237_luong_phan_1.sql') on conflict (file) do nothing;

  $m237$;
  t2 := clock_timestamp();

    foreach m in array array['2026-10', '2026-11', '2026-12'] loop
      j := public.app_bang_cong(m);
      insert into _so237(lan, thang, e, so) select 2, m, (x ->> 'employee_id')::bigint, jsonb_build_object('shifts', x -> 'shifts', 'hours', x -> 'hours', 'x2_hours', x -> 'x2_hours', 'deduct_hours', x -> 'deduct_hours', 'fine', x -> 'fine', 'absent', x -> 'absent', 'tm_hours', x -> 'tm_hours', 'tm_paid', x -> 'tm_paid')
        from jsonb_array_elements(j -> 'rows') x;
      insert into _so237(lan, thang, e, so) select 2, m || ' phiếu', (s ->> 'employee_id')::bigint, jsonb_build_object('ca_lam', count(*) filter (where coalesce((s ->> 'worked')::boolean, true)), 'gio_ghi', sum(public.app__hours(s ->> 'time_in', s ->> 'time_out')) filter (where coalesce((s ->> 'worked')::boolean, true)), 'tien_mat', sum(coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0)))
        from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s where r.status = 'hoan_thanh' and r.work_date like m || '-%' group by 3;
    end loop;
  select count(*), string_agg(x.thang || ' · mã ' || x.e || ': ' || x.ds, E'\n' order by x.thang, x.e) into n, kq from (
    select coalesce(a.thang, b.thang) thang, coalesce(a.e, b.e) e, (select string_agg(k.k || ' ' || coalesce(a.so ->> k.k, '-') || ' → ' || coalesce(b.so ->> k.k, '-'), ', ' order by k.k) from jsonb_object_keys(coalesce(a.so, b.so)) k(k) where (a.so -> k.k) is distinct from (b.so -> k.k)) ds
      from (select * from _so237 where lan = 1) a full join (select * from _so237 where lan = 2) b on b.thang = a.thang and b.e = a.e where a.so is distinct from b.so) x;
  select count(*) into tong from _so237 where lan = 1;
  select string_agg(coalesce(q.go_tay::text, 'trống') || ' ' || q.c, ', ') into gt from (select k.go_tay, count(*) c from public.shift_covers k group by 1) q;
  select string_agg(q.thang || ': ' || q.ca || ' ca, ' || q.tien || 'đ', ' · ' order by q.thang) into tl from (select left(r.work_date, 7) thang, count(*) ca, sum((s ->> 'cash_paid')::bigint) tien from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s
     where r.status = 'hoan_thanh' and r.work_date between '2026-11-01' and '2026-12-31' and coalesce((s ->> 'worked')::boolean, true) and coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0 and exists (select 1 from public.employees e where e.id = (s ->> 'employee_id')::bigint)
       and not exists (select 1 from public.app__tm_dien(r.work_date, r.work_date) d where d.report_id = r.id and d.employee_id = (s ->> 'employee_id')::bigint) group by 1) q;
  raise exception 'REPORT>> so % dòng (người × tháng), khác % · dòng làm thay gõ tay: % · đọc trước % ms, nạp 237 % ms, đọc sau % ms · cần thu lại (ca tính HRM còn ô tiền mặt): % · %', tong, n, coalesce(gt, '-'), round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), round(extract(epoch from clock_timestamp() - t2) * 1000), coalesce(tl, 'không có'), E'\n' || coalesce(kq, '(không ai đổi số)');
end $thu237$;
