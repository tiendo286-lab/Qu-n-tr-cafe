-- 229 (anh Tiến duyệt 30/11/2026, thiết kế tai_lieu/superpowers/specs/2026-11-30-duyet-theo-buoi-ba-nut-design.md): tab Duyệt theo buổi — Tổng quan, Lịch sử, nhãn người sửa, định biên tổng.
--   · Chỉ ĐỌC, thêm một sổ ghi lịch sử duyệt (cv_duyet_log) do trigger ghi. Không sửa hàm đang chạy, không đổi cách tính, quyền, vùng khoá.
--   · Ghi lịch sử hỏng thì chỉ báo notice — KHÔNG BAO GIỜ làm hỏng lần duyệt.
-- Chạy lại nhiều lần không sao.

-- 1) Sổ lịch sử duyệt
create table if not exists public.cv_duyet_log (
  id bigserial primary key, report_id bigint not null references public.shift_reports(id) on delete cascade,
  at text not null, by_account bigint, kind text not null, before jsonb, after jsonb not null);   -- kind: goc | duyet | duyet_lai | doi_ca | sua
create index if not exists cv_duyet_log_report on public.cv_duyet_log(report_id, id);
alter table public.cv_duyet_log enable row level security;
revoke all on public.cv_duyet_log from public, anon, authenticated;
revoke all on sequence public.cv_duyet_log_id_seq from public, anon, authenticated;

create or replace function public.app__cv_snap(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('absent_id', c.absent_id, 'helper_id', c.helper_id, 'helper_name', c.helper_name, 'reason', c.reason, 'hours', round(coalesce(c.hours, 0)::numeric, 2),
           'x2', coalesce(c.x2, false), 'deduct_hours', round(coalesce(c.deduct_hours, 0)::numeric, 2), 'fine', coalesce(c.fine, 0)) order by c.absent_id nulls last, c.helper_id nulls last, c.helper_name nulls last, c.reason), '[]'::jsonb)
    from public.shift_covers c where c.report_id = p_id
$$;
create or replace function public.app__cv_ghi(p_id bigint, p_kind text, p_by bigint, p_at text) returns void
language plpgsql security definer set search_path = public as $$
declare b jsonb; n jsonb; co boolean;
begin
  if not exists (select 1 from public.shift_reports where id = p_id) then return; end if;
  select l.after into b from public.cv_duyet_log l where l.report_id = p_id order by l.id desc limit 1;
  co := found; n := public.app__cv_snap(p_id);
  if p_kind = 'sua' and (not co or b = n) then return; end if;   -- dòng đổi ngoài lần duyệt: chỉ ghi khi khác bản gần nhất
  insert into public.cv_duyet_log(report_id, at, by_account, kind, before, after)
    values (p_id, coalesce(p_at, public.vn_now_text()), p_by, case when p_kind = 'duyet' and co then 'duyet_lai' else p_kind end, b, n);
end $$;
create or replace function public.app__cv_log_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if NEW.ok_at is null then return null; end if;
  if TG_OP = 'UPDATE' then if OLD.ok_at is not distinct from NEW.ok_at then return null; end if; end if;
  begin perform public.app__cv_ghi(NEW.report_id, case when NEW.ok_note like 'Đổi ca%' then 'doi_ca' else 'duyet' end, NEW.ok_by, NEW.ok_at);
  exception when others then raise notice '229: chưa ghi được lịch sử duyệt của phiếu %: %', NEW.report_id, sqlerrm; end;
  return null;
end $$;
-- Dòng của ca ĐÃ DUYỆT đổi mà không qua lần duyệt (đổi thành chuyển quán, xem khiếu nại): xét ở cuối giao dịch, giống bản gần nhất thì thôi
create or replace function public.app__cv_log_dong_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid bigint := coalesce(NEW.report_id, OLD.report_id);
begin
  begin
    if exists (select 1 from public.shift_cover_reviews v where v.report_id = rid and v.ok_at is not null) then perform public.app__cv_ghi(rid, 'sua', (public.app_account()).id, null); end if;
  exception when others then raise notice '229: chưa ghi được lịch sử của phiếu %: %', rid, sqlerrm; end;
  return null;
end $$;
drop trigger if exists cv_log on public.shift_cover_reviews;
create trigger cv_log after insert or update on public.shift_cover_reviews for each row execute function public.app__cv_log_trg();
drop trigger if exists cv_log_dong on public.shift_covers;
create constraint trigger cv_log_dong after update or delete on public.shift_covers deferrable initially deferred for each row execute function public.app__cv_log_dong_trg();

-- Bản gốc: mỗi ca đang duyệt một dòng → lần sửa lại đầu tiên của ca cũ cũng có trước → sau
insert into public.cv_duyet_log(report_id, at, by_account, kind, before, after)
  select v.report_id, v.ok_at, v.ok_by, 'goc', null, public.app__cv_snap(v.report_id) from public.shift_cover_reviews v
   where v.ok_at is not null and not exists (select 1 from public.cv_duyet_log l where l.report_id = v.report_id);

-- 2) ĐỊNH BIÊN TỔNG của từng ca: cần bao nhiêu người (tuần đã chốt lịch: bản lưu lúc chốt) và ai có mặt
--    phu = người ca liền kề của quán còn ở lại một khoảng giờ của ca này (giao ca): chỉ để không báo thiếu khoảng giờ đó, không tính vào số người của ca.
--    Có mặt = có làm trên phiếu ca đó, cộng người cùng quán cùng ngày ở phiếu ca khác mà giờ làm phủ từ nửa ca này trở lên (FULL TIME ghi một phiếu). Mỗi người đếm một lần.
drop function if exists public.app__cv_dinh_bien(text, text);
create function public.app__cv_dinh_bien(p_from text, p_to text)
returns table(report_id bigint, need int, ca_in text, ca_out text, co jsonb, phu jsonb)
language sql stable security definer set search_path = public set enable_nestloop = off as $$
  with r as materialized (
    select q.id, q.work_date wd, q.branch_id br, q.shift sh, extract(isodow from q.work_date::date)::int - 1 d, bw.start_time tin, bw.end_time tout
      from public.shift_reports q
      left join (select bs.branch_id, s.name, min(bs.start_time) start_time, min(bs.end_time) end_time from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id group by 1, 2) bw on bw.branch_id = q.branch_id and bw.name = q.shift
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
$$;

-- 3) Cả tháng: mỗi ca một dòng
create or replace function public.app_cv_thang(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f text; t text;
begin
  perform public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  f := p_month || '-01'; t := to_char(f::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'branch_id', r.branch_id, 'branch', coalesce(b.display_code, b.code),
            'st', public.app__cv_state(r.id), 'do', coalesce(g.n, 0), 'need', d.need, 'ca_in', d.ca_in, 'ca_out', d.ca_out, 'co', d.co, 'phu', d.phu)
            order by r.work_date, array_position(public.app__shifts(), r.shift), b.sort_order)
       from public.shift_reports r join public.branches b on b.id = r.branch_id join public.app__cv_dinh_bien(f, t) d on d.report_id = r.id
       left join (select x.report_id, count(*) n from public.app__gio_ngay(f, t) x where x.loi <> '[]'::jsonb and not x.da_duyet group by 1) g on g.report_id = r.id), '[]');
end $$;

-- 4) Một ngày: định biên + nhãn ai đã thêm / sửa / bỏ sau khi chốt ca, ai làm ngoài lịch ghi từ phiếu chốt ca
create or replace function public.app__cv_nguoi_chu(p jsonb) returns text
language sql immutable set search_path = public as $$
  select case when p is null then 'không có trong phiếu' when not coalesce((p ->> 'worked')::boolean, true) then 'nghỉ' || coalesce(' (' || nullif(p ->> 'absent_reason', '') || ')', '')
              else 'có làm ' || coalesce(left(p ->> 'time_in', 5), '?') || '–' || coalesce(left(p ->> 'time_out', 5), '?') end
$$;
create or replace function public.app__cv_nguoi_khoa(p jsonb) returns text   -- so hai bản của một người: có / không, làm / nghỉ, giờ
language sql immutable set search_path = public as $$
  select case when p is null then '' when not coalesce((p ->> 'worked')::boolean, true) then 'nghi' else 'lam ' || coalesce(left(p ->> 'time_in', 5), '') || '-' || coalesce(left(p ->> 'time_out', 5), '') end
$$;
create or replace function public.app_cv_buoi(p_date text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được.'; end if;
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return jsonb_build_object(
    'db', coalesce((select jsonb_agg(to_jsonb(d)) from public.app__cv_dinh_bien(p_date, p_date) d), '[]'),
    'nhan', coalesce((
      with r as materialized (select q.id, q.created_by, coalesce(q.completed_at, q.created_at) luc from public.shift_reports q where q.work_date = p_date and q.status = 'hoan_thanh'),
      g as materialized (select s.report_id rid, s.employee_id e, jsonb_build_object('source', s.source, 'worked', s.worked = 1, 'time_in', s.time_in, 'time_out', s.time_out, 'absent_reason', s.absent_reason, 'note', s.note) j
                           from public.shift_report_staff s where s.report_id in (select id from r)),
      n as materialized (select r.id rid, (s ->> 'employee_id')::bigint e, s j from r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s),
      x as materialized (select coalesce(g.rid, n.rid) rid, coalesce(g.e, n.e) e, g.j g, n.j n, public.app__cv_nguoi_khoa(g.j) <> public.app__cv_nguoi_khoa(n.j) khac from g full join n on n.rid = g.rid and n.e = g.e),
      lg as materialized (select l.id, l.report_id rid, l.before bj, l.after aj, l.reason, l.by_account, l.at from public.shift_recon_log l where l.report_id in (select id from r) and l.field = 'staff'),
      ln as materialized (
        select x.rid, x.e, jsonb_agg(jsonb_build_object('at', y.at, 'by', public.app__acc_name(y.by_account), 'vai', case a.system_role when 'chu' then 'CHỦ' when 'ql_tong' then 'QLT' when 'ql' then 'QL' else '' end,
                 'why', y.reason, 'from', public.app__cv_nguoi_chu(y.b), 'to', public.app__cv_nguoi_chu(y.a)) order by y.id) j
          from x cross join lateral (
            select lg.*, (select s from jsonb_array_elements(case when jsonb_typeof(lg.bj) = 'array' then lg.bj else '[]'::jsonb end) s where (s ->> 'employee_id')::bigint = x.e limit 1) b,
                   (select s from jsonb_array_elements(case when jsonb_typeof(lg.aj) = 'array' then lg.aj else '[]'::jsonb end) s where (s ->> 'employee_id')::bigint = x.e limit 1) a
              from lg where lg.rid = x.rid) y
          left join public.accounts a on a.id = y.by_account
         where x.khac and public.app__cv_nguoi_khoa(y.b) <> public.app__cv_nguoi_khoa(y.a) group by x.rid, x.e)
      select jsonb_agg(jsonb_build_object('report_id', x.rid, 'employee_id', x.e, 'code', e.code, 'name', e.name,
               'k', case when not x.khac then 'ngoai' when x.g is null then 'THÊM' when x.n is null then 'BỎ' else 'SỬA' end,
               'from', public.app__cv_nguoi_chu(x.g), 'to', public.app__cv_nguoi_chu(x.n), 'lan', coalesce(ln.j, '[]'::jsonb), 'note', x.n ->> 'note',
               'by', case when not x.khac then public.app__acc_name(r.created_by) end, 'at', case when not x.khac then r.luc end) order by x.rid, e.code)
        from x join r on r.id = x.rid join public.employees e on e.id = x.e left join ln on ln.rid = x.rid and ln.e = x.e
       where x.khac or (x.g ->> 'source' = 'ho_tro' and coalesce((x.n ->> 'worked')::boolean, true))), '[]'));
end $$;

-- 5) Lịch sử duyệt của các ca trong tháng; lần duyệt trước khi có sổ: chỉ người + giờ (audit_log)
create or replace function public.app_cv_lich_su(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  return jsonb_build_object('open', public.app__cv_open(p_month || '-01'),
    'rows', coalesce((
      with r as materialized (select q.id, q.work_date wd, q.shift sh, q.branch_id br, coalesce(b.display_code, b.code) bc from public.shift_reports q join public.branches b on b.id = q.branch_id where q.work_date like p_month || '-%'),
      l as materialized (select k.id, k.report_id rid, k.at, k.by_account, k.kind, k.before, k.after, k.id = max(k.id) over (partition by k.report_id) cuoi, min(k.at) over (partition by k.report_id) dau
                           from public.cv_duyet_log k where k.report_id in (select id from r)),
      au as materialized (select (regexp_match(a.detail, 'report=(\d+)'))[1]::bigint rid, a.created_at at, a.account_id from public.audit_log a where a.action = 'duyet_nghi_lam_thay' and a.detail ~ 'report=\d'),
      z as (select l.rid, l.at, l.by_account, l.kind, l.before, l.after, l.cuoi, l.id from l
            union all select au.rid, au.at, au.account_id, 'cu', null, null, false, 0 from au join r on r.id = au.rid
             where au.at::timestamp < coalesce((select min(l.dau) from l where l.rid = au.rid), au.at)::timestamp - interval '5 seconds')
      select jsonb_agg(jsonb_build_object('report_id', r.id, 'date', r.wd, 'shift', r.sh, 'branch_id', r.br, 'branch', r.bc, 'at', z.at, 'by', public.app__acc_name(z.by_account), 'by_id', z.by_account, 'kind', z.kind,
               'before', z.before, 'after', z.after, 'cuoi', z.cuoi, 'hien', case when z.cuoi then public.app__cv_state(r.id) end) order by z.at desc, z.id desc) from z join r on r.id = z.rid), '[]'),
    'ten', coalesce((select jsonb_object_agg(e.id, e.code || ' – ' || e.name) from public.employees e where e.id in (
        select (i ->> c)::bigint from public.cv_duyet_log k join public.shift_reports q on q.id = k.report_id and q.work_date like p_month || '-%'
          cross join lateral jsonb_array_elements(coalesce(k.before, '[]') || k.after) i cross join (values ('absent_id'), ('helper_id')) v(c) where i ->> c is not null)), '{}'));
end $$;

revoke all on function public.app__cv_snap(bigint), public.app__cv_ghi(bigint, text, bigint, text), public.app__cv_log_trg(), public.app__cv_log_dong_trg(), public.app__cv_dinh_bien(text, text),
  public.app__cv_nguoi_chu(jsonb), public.app__cv_nguoi_khoa(jsonb) from public, anon, authenticated;
revoke all on function public.app_cv_thang(text), public.app_cv_buoi(text), public.app_cv_lich_su(text) from public, anon;
grant execute on function public.app_cv_thang(text), public.app_cv_buoi(text), public.app_cv_lich_su(text) to authenticated;
insert into public.app_migrations(file) values ('229_duyet_buoi_xem.sql') on conflict (file) do nothing;
