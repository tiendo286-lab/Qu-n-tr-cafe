-- 228 (anh Tiến chốt 30/11/2026, ĐỢT 2 của thiết kế 2026-11-30-nghi-chuyen-quan-trung-gio-design.md): CHUYỂN QUÁN + TRỪ CẢ CA + DUYỆT CẢ BUỔI. Cần tệp 227.
--   · Nghỉ nơi này nhưng có làm nơi khác cùng ngày + cùng ca = chuyển quán: không nghỉ, không trừ, lương thường, không x2, khỏi phân loại. Ca chỉ toàn người chuyển quán tự xong phần nghỉ.
--   · Nhờ quản lý tìm: trừ CẢ CA theo lịch (kể cả không có người thay / thay một phần / thay quá giờ); người nghỉ có nhiều người thay chỉ trừ một lần.
--   · Duyệt cả buổi trong một giao dịch. Duyệt lại chỉ báo người có thay đổi. Tháng đã khoá: máy chủ chặn luôn (trước chỉ giao diện).
--   · Ca ĐÃ DUYỆT giữ nguyên dòng cũ (x2, giờ trừ, phạt, số ca nghỉ), kể cả khi duyệt lại vì chuyện khác.
-- Vùng khoá (đã báo anh 30/11): app__cv_state đổi → ca toàn chuyển quán hoàn thành đối soát được; app__ca_auto_finish được gọi thêm. Không đổi quyền, không đổi tiền đối soát.
-- Chạy lại nhiều lần không sao.

create index if not exists shift_reports_date_shift on public.shift_reports(work_date, shift);

-- 1) Người chuyển quán của một phiếu: 'ra' = có lịch ở đây nhưng làm nơi khác; 'vao' = làm ngoài lịch ở đây, có lịch (ghi nghỉ) nơi khác
create or replace function public.app__cv_moved(p_id bigint) returns table(employee_id bigint, dir text, other_id bigint)
language sql stable security definer set search_path = public as $$
  with need as materialized (
    select (s ->> 'employee_id')::bigint e, s ->> 'source' src, coalesce((s ->> 'worked')::boolean, true) w
      from jsonb_array_elements(public.app__ca_staff(p_id)) s
     where (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)) or (s ->> 'source' = 'ho_tro' and coalesce((s ->> 'worked')::boolean, true))
  ), sib as (
    select q.id, (s ->> 'employee_id')::bigint e, s ->> 'source' src, coalesce((s ->> 'worked')::boolean, true) w
      from public.shift_reports r join public.shift_reports q on q.work_date = r.work_date and q.shift = r.shift and q.id <> r.id and q.status = 'hoan_thanh'
      cross join lateral jsonb_array_elements(public.app__ca_staff(q.id)) s
     where r.id = p_id and exists (select 1 from need)
  )
  select n.e, case when n.w then 'vao' else 'ra' end, min(x.id) from need n join sib x on x.e = n.e and ((n.w and x.src = 'lich' and not x.w) or (not n.w and x.w)) group by n.e, n.w
$$;
create or replace function public.app__cv_chuyen(p_id bigint) returns bigint[]
language sql stable security definer set search_path = public as $$ select coalesce(array_agg(m.employee_id), '{}') from public.app__cv_moved(p_id) m $$;

-- Người nghỉ / hỗ trợ: bản đủ (như cũ) và bản đã bỏ người chuyển quán
create or replace function public.app__cv_people_all(p_id bigint) returns table(employee_id bigint, kind text, hours numeric)
language sql stable security definer set search_path = public as $$
  select (s ->> 'employee_id')::bigint, case when coalesce((s ->> 'worked')::boolean, true) then 'ho_tro' else 'nghi' end, public.app__hours(s ->> 'time_in', s ->> 'time_out')
    from jsonb_array_elements(public.app__ca_staff(p_id)) s
   where (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)) or (s ->> 'source' = 'ho_tro' and coalesce((s ->> 'worked')::boolean, true))
$$;
create or replace function public.app__cv_people(p_id bigint) returns table(employee_id bigint, kind text, hours numeric)
language sql stable security definer set search_path = public as $$
  with a as materialized (select * from public.app__cv_people_all(p_id)), m as materialized (select mm.employee_id from public.app__cv_moved(p_id) mm where exists (select 1 from a))
  select a.employee_id, a.kind, a.hours from a where not exists (select 1 from m where m.employee_id = a.employee_id)
$$;

-- 2) Trạng thái: dòng của người chuyển quán có hay không đều hợp lệ (ca đã duyệt trước đây không thành "Nhân sự đã đổi")
create or replace function public.app__cv_state(p_id bigint) returns text
language plpgsql stable security definer set search_path = public as $$
declare naf bigint[]; nhf bigint[]; na bigint[]; nh bigint[]; mv bigint[]; ra bigint[]; rh bigint[]; wk bigint[]; rv public.shift_cover_reviews; co boolean; hop boolean;
begin
  select coalesce(array_agg(employee_id) filter (where kind = 'nghi'), '{}'), coalesce(array_agg(employee_id) filter (where kind = 'ho_tro'), '{}')
    into naf, nhf from public.app__cv_people_all(p_id);
  if cardinality(naf) = 0 and cardinality(nhf) = 0 then return 'khong_can'; end if;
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
end $$;

-- 3) Số giờ của ca theo lịch của một người (FULL TIME: phần giờ FULL TIME nằm trong ca này → Chiều 2,5 + Tối 5,5 = 8)
create or replace function public.app__ca_gio_lich(p_id bigint, p_emp bigint) returns numeric
language sql stable security definer set search_path = public as $$
  with c as (select public.app__hm_min(bs.start_time) a, public.app__hm_min(bs.end_time) b
               from public.shift_reports r join public.shifts s on s.name = r.shift join public.branch_shifts bs on bs.shift_id = s.id and bs.branch_id = r.branch_id where r.id = p_id limit 1),
       l as (select public.app__ca_sched(p_id, p_emp) j)
  select round(greatest(0, case when l.j is not null and not public.app__ca_chain(l.j ->> 'shift') and public.app__hm_min(l.j ->> 'start') is not null and public.app__hm_min(l.j ->> 'end') is not null
      then least(c.b, public.app__hm_min(l.j ->> 'end')) - greatest(c.a, public.app__hm_min(l.j ->> 'start')) else c.b - c.a end) / 60.0, 2)
    from c left join l on true
$$;

-- 4) Ghi phân loại
create or replace function public.app__cv_write(p_id bigint, p_items jsonb, p_partial boolean) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; na bigint[]; nh bigint[]; wk bigint[]; mv bigint[]; seen_a bigint[] := '{}'; seen_h bigint[] := '{}'; ab bigint; hp bigint; hn text; rs text; hrs numeric; ph numeric;
        cu jsonb; dau boolean; tru numeric; o jsonb;
begin
  if jsonb_typeof(coalesce(p_items, '[]')) <> 'array' then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
  mv := public.app__cv_chuyen(p_id);
  select coalesce(array_agg(employee_id) filter (where kind = 'nghi'), '{}'), coalesce(array_agg(employee_id) filter (where kind = 'ho_tro'), '{}')
    into na, nh from public.app__cv_people(p_id);
  select coalesce(array_agg((s ->> 'employee_id')::bigint), '{}') into wk from jsonb_array_elements(public.app__ca_staff(p_id)) s where coalesce((s ->> 'worked')::boolean, true);
  -- ca ĐÃ DUYỆT: nhớ dòng cũ để giữ nguyên dòng của người chuyển quán và giờ trừ của người không đổi gì
  select jsonb_agg(to_jsonb(c) order by c.id) into cu from public.shift_covers c
   where c.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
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
    if ab is not null and rs = 'thieu_lich' then raise exception 'Người nghỉ không dùng lý do "Quản lý không xếp đủ lịch".'; end if;
    if hp is not null and not (hp = any(nh) or hp = any(wk)) then raise exception 'Người làm thay / được x2 phải là người có làm trong ca.'; end if;
    if hp is not null and hp = any(seen_h) then raise exception 'Người làm thay này đã được chọn cho người nghỉ khác trong ca. Mỗi người hỗ trợ chỉ gắn với 1 dòng.'; end if;
    if hp is null and hn is null and rs = 'thieu_lich' then raise exception 'Chọn người làm thay / làm thêm cho lý do "%".', public.app__cv_label(rs); end if;
    select public.app__hours(s ->> 'time_in', s ->> 'time_out') into ph from jsonb_array_elements(public.app__ca_staff(p_id)) s where (s ->> 'employee_id')::bigint = hp limit 1;
    hrs := case when hp is not null then coalesce(nullif(x ->> 'hours', '')::numeric, ph, 0) else coalesce(nullif(x ->> 'hours', '')::numeric, 0) end;
    if hrs < 0 or hrs > 24 then raise exception 'Số giờ làm thay không hợp lệ.'; end if;
    tru := 0;
    if rs = 'nho_ql' and dau then   -- 228: trừ cả ca theo lịch; người đã duyệt mà không đổi gì thì giữ số cũ
      select z into o from jsonb_array_elements(coalesce(cu, '[]')) z where (z ->> 'absent_id')::bigint = ab and z ->> 'reason' = 'nho_ql'
         and (z ->> 'helper_id') is not distinct from (hp::text) and (z ->> 'helper_name') is not distinct from (case when hp is null then hn end) limit 1;
      tru := case when o is not null then (o ->> 'deduct_hours')::numeric else coalesce(public.app__ca_gio_lich(p_id, ab), hrs) end; o := null;
    end if;
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, x2, deduct_hours, note, fine)
    values (p_id, ab, rs, hp, case when hp is null then hn end, hrs,
            coalesce((x ->> 'x2')::boolean, false) and (hp is not null or hn is not null) and rs <> 'doi_ca' and not coalesce(hp = any(mv), false),
            tru, nullif(trim(coalesce(x ->> 'note', '')), ''), case when rs = 'bo_ca' and dau then public.app__cv_fine() else 0 end);
    if ab is not null then seen_a := seen_a || ab; end if;
    if hp is not null then seen_h := seen_h || hp; end if;
  end loop;
  -- giữ nguyên dòng đã duyệt của người chuyển quán
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, x2, deduct_hours, note, fine, complaint_absent, complaint_absent_at, complaint_helper, complaint_helper_at, resolved_by, resolved_at, resolve_note)
  select p_id, z.absent_id, z.reason, case when z.helper_id = any(seen_h) then null else z.helper_id end, z.helper_name, z.hours, z.x2 and not coalesce(z.helper_id = any(seen_h), false), z.deduct_hours, z.note, z.fine,
         z.complaint_absent, z.complaint_absent_at, z.complaint_helper, z.complaint_helper_at, z.resolved_by, z.resolved_at, z.resolve_note
    from jsonb_populate_recordset(null::public.shift_covers, coalesce(cu, '[]')) z
   where (z.absent_id is not null and z.absent_id = any(mv)) or (z.absent_id is null and z.helper_id = any(mv) and not (z.helper_id = any(seen_h)));
  if coalesce(p_partial, false) then return; end if;
  if not (na <@ seen_a) then raise exception 'Còn người nghỉ chưa chọn lý do.'; end if;
  if not (nh <@ (seen_h || coalesce((select array_agg(c.helper_id) from public.shift_covers c where c.report_id = p_id and c.helper_id is not null), '{}'))) then
    raise exception 'Còn người hỗ trợ chưa gắn vào dòng nào (làm thay ai, hoặc "Quản lý không xếp đủ lịch").'; end if;
end $$;
create or replace function public.app__cv_write(p_id bigint, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$ begin perform public.app__cv_write(p_id, p_items, false); end $$;

-- 5) Lưu / duyệt: chặn tháng đã khoá ở máy chủ, lưu một người nghỉ có nhiều người thay, duyệt lại chỉ báo người có thay đổi
select public.app__va_ham('public.app_cv_save(bigint, jsonb)', 'tệp 228',
  $q$  perform public.app__cv_write(p_id, p_items);$q$,
  $q$  if not public.app__cv_open(r.work_date) then raise exception 'Tháng % đã khoá nghỉ & làm thay (quá ngày 5 tháng sau). Nhờ Chủ sửa.', left(r.work_date, 7); end if;   -- tệp 228
  perform public.app__cv_write(p_id, p_items);$q$);
select public.app__va_ham('public.app_cv_save_one(bigint, jsonb)', 'its jsonb', $q$keep jsonb; st text;$q$, $q$keep jsonb; st text; its jsonb;$q$);
select public.app__va_ham('public.app_cv_save_one(bigint, jsonb)', 'tệp 228',
  $q$  if jsonb_typeof(coalesce(p_item, 'null')) <> 'object' then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;$q$,
  $q$  if not public.app__cv_open(r.work_date) then raise exception 'Tháng % đã khoá nghỉ & làm thay (quá ngày 5 tháng sau). Nhờ Chủ sửa.', left(r.work_date, 7); end if;   -- tệp 228
  if jsonb_typeof(coalesce(p_item, 'null')) = 'array' then   -- một người nghỉ, nhiều người làm thay
    if jsonb_array_length(p_item) = 0 or (select count(distinct coalesce(z ->> 'absent_id', '')) from jsonb_array_elements(p_item) z) <> 1 then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
    its := p_item; p_item := its -> 0;
  end if;
  if jsonb_typeof(coalesce(p_item, 'null')) <> 'object' then raise exception 'Dữ liệu phân loại không hợp lệ.'; end if;
  its := coalesce(its, jsonb_build_array(p_item));$q$);
select public.app__va_ham('public.app_cv_save_one(bigint, jsonb)', 'from jsonb_array_elements(its)',
  $q$     and not (hp is not null and c.absent_id is null and c.helper_id = hp);$q$,
  $q$     and not (c.absent_id is null and c.helper_id is not null and c.helper_id in (select (z ->> 'helper_id')::bigint from jsonb_array_elements(its) z where nullif(z ->> 'helper_id', '') is not null));$q$);
select public.app__va_ham('public.app_cv_save_one(bigint, jsonb)', 'keep || its', $q$keep || jsonb_build_array(p_item)$q$, $q$keep || its$q$);

select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'tệp 228', $q$st text; t text;$q$, $q$st text; t text; cu jsonb;   -- tệp 228$q$);
select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'into cu',
  $q$  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;$q$,
  $q$  if not public.app__cv_open(r.work_date) then raise exception 'Tháng % đã khoá nghỉ & làm thay (quá ngày 5 tháng sau). Nhờ Chủ sửa.', left(r.work_date, 7); end if;
  select jsonb_agg(to_jsonb(k)) into cu from public.shift_covers k where k.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
  -- ca chưa duyệt, duyệt không gửi kèm dòng: ghi lại các dòng đã lưu theo quy tắc mới (bỏ dòng người chuyển quán, trừ cả ca)
  if p_items is null and cu is null then
    p_items := (select jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id)
                  from public.shift_covers k where k.report_id = p_id);
  end if;
  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;$q$);
select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'jsonb_to_recordset(cu)',
  $q$where report_id = p_id and reason <> 'doi_ca' loop   -- 194$q$,
  $q$sc where report_id = p_id and reason <> 'doi_ca'
     and not exists (select 1 from jsonb_to_recordset(cu) o(absent_id bigint, reason text, helper_id bigint, helper_name text, hours numeric, x2 boolean, deduct_hours numeric, fine bigint)
                      where o.absent_id is not distinct from sc.absent_id and o.reason = sc.reason and o.helper_id is not distinct from sc.helper_id and o.helper_name is not distinct from sc.helper_name
                        and o.hours = sc.hours and o.x2 = sc.x2 and o.deduct_hours = sc.deduct_hours and coalesce(o.fine, 0) = coalesce(sc.fine, 0)) loop   -- 194, 228: chỉ báo người có thay đổi$q$);
select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'min(k2.id)',
  $q$    if c.absent_id is not null then$q$,
  $q$    if c.absent_id is not null and c.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = p_id and k2.absent_id = c.absent_id) then$q$);
select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'trừ cả ca theo lịch',
  $q$E'\nSố giờ người làm thay đã làm được trừ vào lương của bạn.'$q$, $q$E'\nNhờ quản lý tìm người: trừ cả ca theo lịch vào lương của bạn.'$q$);

-- 6) Duyệt cả buổi: mọi ca gửi lên trong MỘT giao dịch — một ca lỗi thì không ca nào được lưu
create or replace function public.app_cv_approve_buoi(p_date text, p_shift text, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; r public.shift_reports; st text; kq jsonb := '[]'; m text;
begin
  perform public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'; end if;
  if jsonb_typeof(coalesce(p_items, 'null')) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Buổi này không có ca nào chờ duyệt.'; end if;
  -- cả buổi phải sạch giờ, kể cả ca tự xong (toàn người chuyển quán) không nằm trong danh sách gửi lên
  select string_agg(coalesce(b.display_code, b.code) || ': ' || e.code || ' – ' || e.name || ' ' || public.app__gio_chu(g.loi), '. ' order by b.sort_order, e.code) into m
    from public.app__gio_ngay(p_date, p_date) g join public.branches b on b.id = g.branch_id join public.employees e on e.id = g.employee_id where g.shift = p_shift and g.loi <> '[]'::jsonb;
  if m is not null then raise exception 'Chưa duyệt ca nào. Buổi này còn giờ sai. %.', m; end if;
  for x in select z from jsonb_array_elements(p_items) z order by (z ->> 'id')::bigint loop
    select * into r from public.shift_reports where id = (x ->> 'id')::bigint;
    if r.id is null or r.work_date is distinct from p_date or r.shift is distinct from p_shift then raise exception 'Ca không thuộc buổi đang duyệt — tải lại trang.'; end if;
    begin st := public.app_cv_approve(r.id, x -> 'items', '');
    exception when others then raise exception 'Chưa duyệt ca nào. %: %', public.app__ca_title(r), sqlerrm; end;
    kq := kq || jsonb_build_object('id', r.id, 'state', st);
  end loop;
  return kq;
end $$;

-- 7) Ca vừa thành "không cần" vì chuyển quán → tự xong nếu các mục khác đã xong (phiếu gửi / nhân sự đổi ở một cơ sở ảnh hưởng cơ sở khác cùng buổi)
create or replace function public.app__cv_chuyen_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid bigint; q record;
begin
  if TG_TABLE_NAME = 'shift_report_recon' then
    if TG_OP = 'UPDATE' and (OLD.data -> 'staff') is not distinct from (NEW.data -> 'staff') then return null; end if;
    rid := NEW.report_id;
  else
    if NEW.status <> 'hoan_thanh' or OLD.status = 'hoan_thanh' then return null; end if;
    rid := NEW.id;
  end if;
  for q in select y.id from public.shift_reports r join public.shift_reports y on y.work_date = r.work_date and y.shift = r.shift and y.status = 'hoan_thanh' and y.recon_status in ('chua', 'mo_lai')
            where r.id = rid and exists (select 1 from public.stc_ca_done dn where dn.report_id = y.id) loop
    begin
      if exists (select 1 from public.app__cv_moved(q.id)) and public.app__cv_state(q.id) = 'khong_can' and public.app__gio_do(q.id) is null then perform public.app__ca_auto_finish(q.id, null); end if;
    exception when others then raise notice '228: tự hoàn thành phiếu % chưa được: %', q.id, sqlerrm;
    end;
  end loop;
  return null;
end $$;
drop trigger if exists cv_chuyen on public.shift_report_recon;
create trigger cv_chuyen after insert or update of data on public.shift_report_recon for each row execute function public.app__cv_chuyen_trg();
drop trigger if exists cv_chuyen on public.shift_reports;
create trigger cv_chuyen after update of status on public.shift_reports for each row execute function public.app__cv_chuyen_trg();

-- Danh sách chờ: dò trạng thái trước, chỉ ca còn chờ mới lấy tên người (nhẹ máy hơn)
create or replace function public.app_cv_todo() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need('doi_soat');
  return coalesce((with c as materialized (
      select r.id, r.branch_id, r.work_date, r.shift, public.app__cv_state(r.id) st from public.shift_reports r
       where r.status = 'hoan_thanh' /* tệp 223, 226: cả ca đã hoàn thành đối soát */ and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')),
    q as materialized (select c.*, coalesce(b.display_code, b.code) branch, b.sort_order, pp.absent, pp.helper from c join public.branches b on b.id = c.branch_id
      cross join lateral (select string_agg(e.code || ' – ' || e.name, ', ' order by e.code) filter (where p.kind = 'nghi') absent,
                                 string_agg(e.code || ' – ' || e.name, ', ' order by e.code) filter (where p.kind = 'ho_tro') helper
                            from public.app__cv_people(c.id) p join public.employees e on e.id = p.employee_id) pp
      where c.st in ('chua_phan_loai', 'lech', 'cho_duyet'))
    select jsonb_agg(jsonb_build_object('id', q.id, 'branch_id', q.branch_id, 'branch', q.branch, 'date', q.work_date, 'shift', q.shift,
            'state', q.st, 'absent', q.absent, 'helper', q.helper,
            'x2', (select string_agg(coalesce(e.code, c2.helper_name), ', ') from public.shift_covers c2 left join public.employees e on e.id = c2.helper_id where c2.report_id = q.id and c2.x2),
            'set_by', (select public.app__acc_name(v.set_by) from public.shift_cover_reviews v where v.report_id = q.id))
           order by q.work_date, array_position(public.app__shifts(), q.shift), q.sort_order) from q), '[]');
end $$;

-- 8) Bảng công / Công của tôi: người chuyển quán không đếm là nghỉ, TRỪ khi ca đã duyệt có dòng nghỉ của người đó (giữ nguyên số cũ)
select public.app__va_ham('public.app_bang_cong(text)', 'tệp 228',
  $q$'absent', count(*) filter (where not w.worked and not w.swapped),   -- 194$q$,
  $q$'absent', count(*) filter (where not w.worked and not w.swapped and not w.moved),   -- 194, tệp 228$q$);
select public.app__va_ham('public.app_bang_cong(text)', ') moved',
  $q$coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,$q$,
  $q$coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,
                       (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)
                        and exists (select 1 from gn g2 where g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id and g2.employee_id = (s ->> 'employee_id')::bigint)
                        and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                         where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason <> 'doi_ca')) moved,$q$);
select public.app__va_ham('public.app_cong_mine(text)', 'tệp 228',
  $q$'red', nullif(public.app__gio_chu(gn.loi), ''),$q$,
  $q$'red', nullif(public.app__gio_chu(gn.loi), ''),
                  'moved', (select coalesce(bm.display_code, bm.code) from gn g2 join public.branches bm on bm.id = g2.branch_id   -- tệp 228
                             where s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true) and g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id
                               and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                                where c.report_id = r.id and c.absent_id = a.employee_id and c.reason <> 'doi_ca') limit 1),$q$);

-- 9) Chi tiết ca: thêm giờ ca theo lịch của từng người nghỉ
select public.app__va_ham('public.app_cv_get(bigint)', 'tệp 228',
  $q$    'fine', public.app__cv_fine(),$q$,
  $q$    'fine', public.app__cv_fine(),
    'gio_lich', coalesce((select jsonb_object_agg(p.employee_id, public.app__ca_gio_lich(p_id, p.employee_id)) from public.app__cv_people(p_id) p where p.kind = 'nghi'), '{}'),   -- tệp 228
    'moved', public.app__cv_chuyen(p_id),$q$);
-- người chuyển quán tới ca này cũng chọn được làm người làm thay (không x2)
select public.app__va_ham('public.app_cv_get(bigint)', 'any(public.app__cv_chuyen(p_id))',
  $q$where coalesce((s ->> 'worked')::boolean, true) and s ->> 'source' = 'lich'), '[]'),$q$,
  $q$where coalesce((s ->> 'worked')::boolean, true) and (s ->> 'source' = 'lich' or e.id = any(public.app__cv_chuyen(p_id)))), '[]'),$q$);

-- 10) Thông tin cả ngày cho bảng theo ca: giờ đỏ · chuyển quán · gợi ý đổi ca · làm 3 ca · lịch đã đổi
create or replace function public.app_cv_ngay(p_date text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need('doi_soat');
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return (with st as materialized (
      select r.id rid, r.shift sh, r.branch_id br, coalesce(b.display_code, b.code) bc, (s ->> 'employee_id')::bigint e, s ->> 'source' src, coalesce((s ->> 'worked')::boolean, true) w
        from public.shift_reports r join public.branches b on b.id = r.branch_id cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s
       where r.work_date = p_date and r.status = 'hoan_thanh'),
    wk as (select * from public.weeks w where w.start_date <= p_date and w.end_date >= p_date limit 1),
    lich as (select r.id rid, e.employee_id e from public.shift_reports r join wk on true
               join public.weekly_schedule_entries e on e.week_id = wk.id and e.weekday = (p_date::date - wk.start_date::date) and e.branch_id = r.branch_id and e.state = 'ĐÃ XẾP'
                and (e.shift = r.shift or (not public.app__ca_chain(e.shift) and public.app__shift_overlap(r.branch_id, e.shift, r.branch_id, r.shift)))
              where r.work_date = p_date and r.status = 'hoan_thanh')
    select jsonb_build_object(
      'gio', public.app_gio_buoi(p_date),
      'moved', coalesce((select jsonb_agg(jsonb_build_object('report_id', a.rid, 'employee_id', a.e, 'dir', case when a.w then 'vao' else 'ra' end, 'other', o.bc))
                 from st a join st o on o.e = a.e and o.sh = a.sh and o.rid <> a.rid and ((a.src = 'ho_tro' and a.w and o.src = 'lich' and not o.w) or (a.src = 'lich' and not a.w and o.w))), '[]'),
      'goi_y', coalesce((select jsonb_agg(jsonb_build_object('report_id', a.rid, 'employee_id', a.e, 'shift', o.sh, 'branch', o.bc))
                 from st a join st o on o.e = a.e and o.sh <> a.sh and o.src = 'ho_tro' and o.w where a.src = 'lich' and not a.w), '[]'),
      'ba_ca', coalesce((select jsonb_agg(x.e) from (select e from st where w group by e having count(distinct sh) >= 3) x), '[]'),
      'lich_doi', coalesce((select jsonb_agg(q.rid) from (select distinct rid from st) q
                 where exists (select 1 from lich l where l.rid = q.rid)
                   and (select array_agg(l.e order by l.e) from (select distinct e from lich where rid = q.rid) l) is distinct from (select array_agg(s2.e order by s2.e) from st s2 where s2.rid = q.rid and s2.src = 'lich')), '[]')));
end $$;

-- 11) Dòng ĐÃ DUYỆT đang ghi nghỉ dù người đó làm nơi khác cùng buổi → liệt kê để Chủ / Quản lý tổng quyết từng dòng
create or replace function public.app_cv_chuyen_cu(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need(null);
  if not public.app__cv_classify_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  return coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code), 'other', coalesce(bo.display_code, bo.code),
            'open', public.app__cv_open(r.work_date)) order by r.work_date, r.shift, c.id)
     from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
     join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
     join lateral public.app__cv_moved(c.report_id) m on m.employee_id = c.absent_id and m.dir = 'ra'
     join public.shift_reports ro on ro.id = m.other_id join public.branches bo on bo.id = ro.branch_id
    where r.work_date like p_month || '-%' and c.reason <> 'doi_ca'), '[]');
end $$;
create or replace function public.app_cv_bo_dong_chuyen(p_cover bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; c public.shift_covers; r public.shift_reports;
begin
  a := public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng đổi dòng đã duyệt.'; end if;
  select * into c from public.shift_covers where id = p_cover for update;
  if c.id is null or c.absent_id is null then raise exception 'Không tìm thấy dòng này (có thể vừa được đổi) — tải lại trang.'; end if;
  select * into r from public.shift_reports where id = c.report_id;
  if not public.app__cv_open(r.work_date) then raise exception 'Tháng % đã khoá nghỉ & làm thay (quá ngày 5 tháng sau). Nhờ Chủ sửa.', left(r.work_date, 7); end if;
  if not exists (select 1 from public.app__cv_moved(c.report_id) m where m.employee_id = c.absent_id and m.dir = 'ra') then raise exception 'Người này không còn là chuyển quán — tải lại trang.'; end if;
  if c.helper_id is not null and exists (select 1 from public.app__cv_people(c.report_id) p where p.employee_id = c.helper_id and p.kind = 'ho_tro')
     or (c.helper_id is null and c.helper_name is not null) then   -- người làm thay vẫn là người làm thêm của ca, đãi ngộ giữ nguyên
    update public.shift_covers set absent_id = null, reason = 'thieu_lich', deduct_hours = 0, fine = 0 where id = p_cover;
  else delete from public.shift_covers where id = p_cover; end if;
  perform public.app_log('bo_dong_nghi_chuyen_quan', 'report=' || c.report_id || ' emp=' || c.absent_id || ' ly_do=' || c.reason || ' tru=' || c.deduct_hours || ' phat=' || coalesce(c.fine, 0));
end $$;

revoke all on function public.app__cv_moved(bigint), public.app__cv_chuyen(bigint), public.app__cv_people_all(bigint), public.app__cv_people(bigint), public.app__cv_state(bigint), public.app__ca_gio_lich(bigint, bigint),
  public.app__cv_write(bigint, jsonb), public.app__cv_write(bigint, jsonb, boolean), public.app__cv_chuyen_trg() from public, anon, authenticated;
revoke all on function public.app_cv_approve_buoi(text, text, jsonb), public.app_cv_ngay(text), public.app_cv_chuyen_cu(text), public.app_cv_bo_dong_chuyen(bigint) from public, anon;
grant execute on function public.app_cv_approve_buoi(text, text, jsonb), public.app_cv_ngay(text), public.app_cv_chuyen_cu(text), public.app_cv_bo_dong_chuyen(bigint) to authenticated;
insert into public.app_migrations(file) values ('228_chuyen_quan.sql') on conflict (file) do nothing;
