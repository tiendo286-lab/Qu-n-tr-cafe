-- 227 (anh Tiến chốt 30/11/2026, thiết kế tai_lieu/superpowers/specs/2026-11-30-nghi-chuyen-quan-trung-gio-design.md, ĐỢT 1): GIỜ CÔNG ĐÚNG.
--   · FULL TIME nằm hai phiếu liền → bảng công tính giờ MỘT lần, đếm 1 ca.
--   · Không ai trùng giờ trong một ngày (khác ca, khác cơ sở đều tính, 1 phút cũng tính); giờ về ≤ giờ đến; thiếu giờ; giờ không thuộc ca → báo đỏ và CHẶN DUYỆT.
--   · Web KHÔNG tự sửa giờ trên phiếu; ca đã duyệt / đã Hoàn thành chỉ liệt kê, không bị mở lại. Giờ đỏ vẫn cộng như phiếu ghi, có cột riêng.
-- Vùng khoá (đã báo anh 30/11): chỗ xác nhận mục Nhân sự (trigger gio_nhan_su) và Sửa thẳng (app_ca_recon_direct). Không đổi quyền, không đổi tiền.
-- Vá hàm bằng thay chuỗi trên bản đang chạy. Chạy lại nhiều lần không sao.

-- 1) Giờ từng người × phiếu đã gửi trong khoảng ngày. Mọi nơi (bảng công, danh sách đỏ, phép chặn) dùng chung hàm này.
-- Danh sách nhân sự đang có hiệu lực của phiếu (bản đối soát nếu có, không thì phiếu gốc) — nhẹ hơn app__ca_eff vì không dựng thu chi.
create or replace function public.app__ca_staff(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select x.data -> 'staff' from public.shift_report_recon x where x.report_id = p_id),
    (select jsonb_agg(jsonb_build_object('employee_id', s.employee_id, 'source', s.source, 'role', s.role, 'worked', s.worked = 1, 'time_in', s.time_in, 'time_out', s.time_out,
              'absent_reason', s.absent_reason, 'note', s.note, 'cash_paid', s.cash_paid) order by s.id) from public.shift_report_staff s where s.report_id = p_id), '[]'::jsonb)
$$;
revoke all on function public.app__ca_staff(bigint) from public, anon, authenticated;

create or replace function public.app__gio_ngay(p_from text, p_to text, p_emp bigint default null)
returns table(report_id bigint, work_date text, shift text, branch_id bigint, employee_id bigint, source text, time_in text, time_out text,
              gio_ghi numeric, gio_tinh numeric, ft boolean, ft_phu boolean, loi jsonb, da_duyet boolean)
language sql stable security definer set search_path = public set enable_nestloop = off as $$   -- tắt nested loop: ghép cặp bằng hash, cả tháng nhanh hơn khoảng 10 lần
  with r0 as materialized (
    select r.id rid, r.work_date wd, r.shift sh, r.branch_id br, (s ->> 'employee_id')::bigint emp, coalesce(s ->> 'source', 'lich') src,
           s ->> 'time_in' tin, s ->> 'time_out' tout, public.app__hm_min(s ->> 'time_in') a, public.app__hm_min(s ->> 'time_out') b0,
           r.recon_status = 'hoan_thanh' or exists (select 1 from public.shift_cover_reviews v where v.report_id = r.id and v.ok_at is not null) dd
      from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s
     where r.status = 'hoan_thanh' and r.work_date between p_from and p_to and coalesce((s ->> 'worked')::boolean, true) and (p_emp is null or (s ->> 'employee_id')::bigint = p_emp)
  ), m as materialized (
    select r0.*, case when b0 <= a and sh = 'Tối' and b0 <= 120 and b0 <> a then b0 + 1440 else b0 end b,   -- ca Tối về sau nửa đêm (tới 02:00) là hợp lệ
           public.app__hm_min(bw.start_time) sa, public.app__hm_min(bw.end_time) sb, bw.start_time ca_in, bw.end_time ca_out
      from r0 left join lateral (select bs.start_time, bs.end_time from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id where bs.branch_id = br and s.name = sh limit 1) bw on true
  ), k as materialized (select m.*, (a is not null and b is not null and b > a) hl from m)
  , ftw as materialized (   -- ca FULL TIME đang bật của cơ sở
    select bs.branch_id br, public.app__hm_min(bs.start_time) fa, public.app__hm_min(bs.end_time) fb
      from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id where bs.enabled = 1 and not public.app__ca_chain(s.name)
  ), p as materialized (   -- cặp phiếu FULL TIME: cùng người, ngày, cơ sở, hai ca liền; hợp hai khoảng không lệch quá 60 phút so với giờ FULL TIME
    select x.rid rx, y.rid ry, x.emp, least(x.a, y.a) ua, greatest(x.b, y.b) ub, y.sa cat, x.sh shx, (least(x.b, y.b) > greatest(x.a, y.a)) giao
      from k x join k y on y.emp = x.emp and y.wd = x.wd and y.br = x.br and (x.sh, y.sh) in (('Sáng', 'Chiều'), ('Chiều', 'Tối'))
      join ftw f on f.br = x.br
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
$$;

-- Câu tiếng Việt của một danh sách lỗi
create or replace function public.app__gio_chu(p_loi jsonb) returns text
language sql immutable as $$
  select string_agg(case x ->> 'k'
      when 'trung' then 'trùng ' || concat_ws(' ', nullif((x ->> 'phut')::int / 60, 0) || ' giờ', nullif((x ->> 'phut')::int % 60, 0) || ' phút') || ' với ' || (x ->> 'branch') || ' ca ' || (x ->> 'shift') || ' (' || (x ->> 'in') || '–' || (x ->> 'out') || ')'
      when 've_den' then 'giờ về trước hoặc bằng giờ đến' when 'thieu_gio' then 'thiếu giờ đến / giờ về'
      when 'ngoai_ca' then 'giờ không thuộc ca (' || coalesce(x ->> 'ca_in', '') || '–' || coalesce(x ->> 'ca_out', '') || ')' end, '; ')
    from jsonb_array_elements(coalesce(p_loi, '[]'::jsonb)) x
$$;

-- 2) Một phiếu còn giờ đỏ không: null = sạch, có chữ = câu báo
create or replace function public.app__gio_do(p_id bigint) returns text
language sql stable security definer set search_path = public as $$
  select string_agg(e.code || ' – ' || e.name || ' ' || coalesce(g.time_in, '?') || '–' || coalesce(g.time_out, '?') || ': ' || public.app__gio_chu(g.loi), '. ' order by e.code)
    from public.shift_reports r cross join lateral public.app__gio_ngay(r.work_date, r.work_date) g join public.employees e on e.id = g.employee_id
   where r.id = p_id and g.report_id = p_id and g.loi <> '[]'::jsonb
$$;
create or replace function public.app__gio_chan(p_id bigint) returns void
language plpgsql stable security definer set search_path = public as $$
declare m text := public.app__gio_do(p_id);
begin
  if m is not null then raise exception 'Chưa duyệt được vì giờ sai. %. Sửa giờ xong rồi duyệt.', m; end if;
end $$;

-- 3) Chặn xác nhận mục Nhân sự: người tích → báo lỗi; chốt ca của quản lý (tự đối soát) → chỉ bỏ qua dấu Nhân sự, phiếu vẫn gửi được.
--    Chỉ chặn lúc THÊM dấu. Dấu đã có không bị gỡ → ca Hoàn thành không bị mở lại.
create or replace function public.app__gio_nhan_su_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if NEW.item <> 'nhan_su' or exists (select 1 from public.shift_report_checks c where c.report_id = NEW.report_id and c.item = 'nhan_su') then return NEW; end if;
  if public.app__gio_do(NEW.report_id) is null then return NEW; end if;
  if coalesce(current_setting('app.ca_self_submit', true), '') = NEW.report_id::text or coalesce(current_setting('app.ca_auto', true), '') = '1' then return null; end if;
  perform public.app__gio_chan(NEW.report_id);
  return NEW;
end $$;
drop trigger if exists gio_nhan_su on public.shift_report_checks;
create trigger gio_nhan_su before insert on public.shift_report_checks for each row when (NEW.item = 'nhan_su') execute function public.app__gio_nhan_su_trg();

-- 4) Vá các hàm đang chạy (thay đúng một câu, không thấy thì dừng)
create or replace function public.app__va_ham(p_fn text, p_dau text, p_cu text, p_moi text) returns void
language plpgsql security definer set search_path = public as $$
declare d text := pg_get_functiondef(p_fn::regprocedure); n int;
begin
  if position(p_dau in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception 'Vá %: câu cần vá xuất hiện % lần — dừng, xem lại bản đang chạy', p_fn, n; end if;
  execute replace(d, p_cu, p_moi);
end $$;
revoke all on function public.app__va_ham(text, text, text, text) from public, anon, authenticated, service_role;

select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'tệp 227',
  $q$  if st = 'khong_can' then return st; end if;$q$,
  $q$  if st = 'khong_can' then return st; end if;
  perform public.app__gio_chan(p_id);   -- tệp 227: giờ đỏ thì chưa duyệt$q$);
select public.app__va_ham('public.app__cv_auto_ok(bigint, bigint)', 'tệp 227',
  $q$  if public.app__cv_state(p_id) <> 'cho_duyet' then return false; end if;$q$,
  $q$  if public.app__cv_state(p_id) <> 'cho_duyet' then return false; end if;
  if public.app__gio_do(p_id) is not null then return false; end if;   -- tệp 227: ca toàn Đổi ca mà giờ đỏ → lưu được, chưa tự xong$q$);
-- Sửa thẳng ca đã Hoàn thành: người trước đó không đỏ mà sau khi sửa thành đỏ → không cho lưu
select public.app__va_ham('public.app_ca_recon_direct(bigint, jsonb, text, text[])', 'tệp 227',
  $q$why text := nullif(trim(coalesce(p_reason, '')), ''); flds text[];$q$,
  $q$why text := nullif(trim(coalesce(p_reason, '')), ''); flds text[]; gcu bigint[]; gmoi text;   -- tệp 227$q$);
select public.app__va_ham('public.app_ca_recon_direct(bigint, jsonb, text, text[])', 'gcu := ',
  $q$  perform set_config('app.ca_direct', array_to_string(flds, ','), true);
  begin$q$,
  $q$  perform set_config('app.ca_direct', array_to_string(flds, ','), true);
  gcu := coalesce((select array_agg(g.employee_id) from public.app__gio_ngay(r.work_date, r.work_date) g where g.report_id = p_id and g.loi <> '[]'::jsonb), '{}');
  begin$q$);
select public.app__va_ham('public.app_ca_recon_direct(bigint, jsonb, text, text[])', 'into gmoi',
  $q$  perform set_config('app.ca_direct', '', true);
  perform public.app_log('doi_soat_sua_thang'$q$,
  $q$  perform set_config('app.ca_direct', '', true);
  select string_agg(e.code || ' – ' || e.name || ': ' || public.app__gio_chu(g.loi), '. ') into gmoi
    from public.app__gio_ngay(r.work_date, r.work_date) g join public.employees e on e.id = g.employee_id
   where g.report_id = p_id and g.loi <> '[]'::jsonb and not (g.employee_id = any(gcu));
  if gmoi is not null then raise exception 'Chưa lưu: sửa như vậy thì giờ sai. %. Sửa ca kia trước, hoặc sửa lại giờ.', gmoi; end if;
  perform public.app_log('doi_soat_sua_thang'$q$);

-- 5) Bảng công: giờ theo app__gio_ngay, FULL TIME đếm 1 ca, thêm red_hours (giờ đang đỏ, vẫn nằm trong hours)
select public.app__va_ham('public.app_bang_cong(text)', 'tệp 227',
  $q$'shifts', count(*) filter (where w.worked), 'hours', coalesce(sum(w.hours) filter (where w.worked), 0),$q$,
  $q$'shifts', count(*) filter (where w.worked and not w.ft_phu), 'hours', coalesce(sum(w.hours) filter (where w.worked), 0),   -- tệp 227
          'red_hours', coalesce(sum(w.hours) filter (where w.worked and w.red), 0), 'red', count(*) filter (where w.worked and w.red),$q$);
select public.app__va_ham('public.app_bang_cong(text)', 'left join gn',
  $q$coalesce((s ->> 'worked')::boolean, true) worked, public.app__hours(s ->> 'time_in', s ->> 'time_out') hours,$q$,
  $q$coalesce((s ->> 'worked')::boolean, true) worked, coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')) hours,
                       coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,$q$);
select public.app__va_ham('public.app_bang_cong(text)', 'left join gn',
  $q$cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                 where r.status = 'hoan_thanh' and r.work_date between f and t) w on w.eid = e.id$q$,
  $q$cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                  left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
                 where r.status = 'hoan_thanh' and r.work_date between f and t) w on w.eid = e.id$q$);
select public.app__va_ham('public.app_bang_cong(text)', 'with gn as',
  $q$'rows', coalesce((select jsonb_agg(x order by x ->> 'code') from ($q$,
  $q$'rows', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t)) select jsonb_agg(x order by x ->> 'code') from ($q$);

-- 6) Công của tôi
select public.app__va_ham('public.app_cong_mine(text)', 'tệp 227',
  $q$'hours', public.app__hours(s ->> 'time_in', s ->> 'time_out'),$q$,
  $q$'hours', coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')), 'ft', coalesce(gn.ft, false), 'ft_phu', coalesce(gn.ft_phu, false),   -- tệp 227
                  'red', nullif(public.app__gio_chu(gn.loi), ''),$q$);
select public.app__va_ham('public.app_cong_mine(text)', 'left join gn',
  $q$cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
               where$q$,
  $q$cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
               where$q$);
select public.app__va_ham('public.app_cong_mine(text)', 'with gn as',
  $q$'shifts', coalesce((select jsonb_agg($q$,
  $q$'shifts', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t, a.employee_id)) select jsonb_agg($q$);

-- 7) Hàm đọc cho web
-- Giờ đỏ của một ngày (bảng theo ca)
create or replace function public.app_gio_buoi(p_date text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need('doi_soat');
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('report_id', g.report_id, 'employee_id', g.employee_id, 'shift', g.shift, 'text', public.app__gio_chu(g.loi)))
                     from public.app__gio_ngay(p_date, p_date) g where g.loi <> '[]'::jsonb), '[]');
end $$;
-- Danh sách "Giờ cần sửa" của tháng: mỗi người × ngày một dòng, kèm các phiếu liên quan
create or replace function public.app_gio_sua(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f text; t text;
begin
  perform public.app__need(null);
  if not public.app__cv_classify_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được giờ cần sửa.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return jsonb_build_object('month', p_month, 'open', public.app__cv_open(f),
    'rows', coalesce((select jsonb_agg(x order by x ->> 'date', x ->> 'code') from (
      select jsonb_build_object('date', g.work_date, 'employee_id', e.id, 'code', e.code, 'name', e.name, 'done', bool_and(g.da_duyet),
               'items', jsonb_agg(jsonb_build_object('report_id', g.report_id, 'branch', coalesce(b.display_code, b.code), 'shift', g.shift, 'in', g.time_in, 'out', g.time_out,
                                    'hours', g.gio_tinh, 'loi', g.loi, 'text', public.app__gio_chu(g.loi), 'done', g.da_duyet)
                          order by array_position(public.app__shifts(), g.shift), g.report_id)) x
        from public.app__gio_ngay(f, t) g join public.employees e on e.id = g.employee_id join public.branches b on b.id = g.branch_id
       where g.loi <> '[]'::jsonb group by g.work_date, e.id, e.code, e.name) q), '[]'));
end $$;

revoke all on function public.app__gio_ngay(text, text, bigint), public.app__gio_chu(jsonb), public.app__gio_do(bigint), public.app__gio_chan(bigint), public.app__gio_nhan_su_trg() from public, anon, authenticated;
revoke all on function public.app_gio_buoi(text), public.app_gio_sua(text) from public, anon;
grant execute on function public.app_gio_buoi(text), public.app_gio_sua(text) to authenticated;
insert into public.app_migrations(file) values ('227_gio_cong.sql') on conflict (file) do nothing;
