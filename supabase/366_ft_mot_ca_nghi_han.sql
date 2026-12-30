-- 366: Ca FULL TIME tính một lần · Nghỉ hẳn (Chủ chọn tiền ca đó sau) · lý do x2 trong thông báo (anh Tiến 30/12/2026)
--
-- Anh Tiến chốt 30/12 "Một ca, tính một lần": ca FULL TIME nằm trên hai phiếu (Chiều + Tối, hoặc Sáng + Chiều) nên trước đây
-- mỗi phiếu chọn lý do riêng → có ca bị phạt 200.000đ hai lần, có ca hai phần hai lý do. Từ tệp này:
--   * Chọn / đổi lý do nghỉ ở một phần thì phần kia (đã chốt xong, cũng ghi nghỉ) tự theo.
--   * Bỏ ca: cả ca FULL TIME chỉ phạt 200.000đ một lần. Nhờ quản lý tìm: mỗi phần trừ giờ lịch của phần đó (cộng lại là cả ca).
--   * Phiếu này ghi nghỉ mà phiếu kia của cùng ca FULL TIME ghi có làm, giờ làm trùm sang phần này từ 30 phút → chặn duyệt
--     (người về sớm thật, giờ làm không trùm sang phần kia, vẫn duyệt được).
--   * Trả lại 200.000đ cho ca FULL TIME tháng 12 bị phạt hai lần (giữ phạt ở phần đầu ca).
-- "Nghỉ hẳn" (anh Tiến 30/12): lý do mới nghi_han, chỉ người có quyền Quản lý nhân viên chọn; duyệt xong người đó Ngừng làm từ ngày của ca;
--   tiền ca đó Chủ chọn sau ở Đối soát lương HRM (Phạt 200.000đ / Trừ cả ca / Không trừ), chưa chọn thì không Chốt ngày được.
--   Chọn xong máy đổi lý do sang lý do thường (phat → bo_ca, tru → nho_ql, khong → ma_chay) và ghi dấu nh_chon, nên bảng công / HRM
--   dùng tiếp như cũ.
-- Chạy lại nhiều lần không sao.

-- ===== Cột và ràng buộc (đầu tệp: cả tệp chạy trong một giao dịch) =====
alter table public.shift_covers add column if not exists nh_chon text;
alter table public.shift_covers drop constraint if exists shift_covers_nh_chon_check;
alter table public.shift_covers add constraint shift_covers_nh_chon_check check (nh_chon is null or nh_chon in ('phat', 'tru', 'khong'));
alter table public.shift_covers drop constraint if exists shift_covers_reason_check;
alter table public.shift_covers add constraint shift_covers_reason_check
  check (reason = any (array['tu_tim', 'nho_ql', 'ma_chay', 'thieu_lich', 'bo_ca', 'doi_ca', 'nghi_han']));

-- ===== Tên lý do =====
create or replace function public.app__cv_label(p_reason text)
 returns text
 language sql
 immutable
as $function$
  select case p_reason when 'tu_tim' then 'Tự tìm người thay' when 'nho_ql' then 'Nhờ quản lý tìm người'
                       when 'ma_chay' then 'Quản lý đồng ý cho nghỉ (không trừ lương)' when 'bo_ca' then 'Bỏ ca (phạt 200.000đ)' when 'thieu_lich' then 'Làm hộ do quản lý yêu cầu' when 'doi_ca' then 'Đổi ca (lịch chưa sửa)'
                       when 'nghi_han' then 'Nghỉ hẳn (Chủ chọn tiền ca này sau)' else p_reason end
$function$;

-- ===== Nhóm phiếu của một ca FULL TIME =====
-- Các phiếu cùng quán, cùng ngày mà người này có chung một ca FULL TIME (theo thứ tự ca). Không phải FULL TIME → null.
create or replace function public.app__ft_nhom(p_id bigint, p_emp bigint)
 returns bigint[]
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with r as (select q.id, q.branch_id, q.work_date from public.shift_reports q where q.id = p_id),
       l as (select public.app__ca_sched(p_id, p_emp) ->> 'shift' sh)
  select case when l.sh is null or public.app__ca_chain(l.sh) then null else
    (select array_agg(q.id order by coalesce(s.sort_order, 99), q.id) from public.shift_reports q left join public.shifts s on s.name = q.shift
      where q.branch_id = r.branch_id and q.work_date = r.work_date and (q.id = p_id or public.app__ca_sched(q.id, p_emp) ->> 'shift' = l.sh)) end
    from r, l
$function$;

-- Người nghỉ ở phiếu này mà phiếu kia của cùng ca FULL TIME ghi có làm, giờ làm trùm sang phần này từ 30 phút → câu báo lỗi; không lệch → null.
create or replace function public.app__ft_loi(p_id bigint, p_emp bigint)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare g bigint[]; r public.shift_reports; q public.shift_reports; s jsonb; j jsonb; a int; b int; w0 int; w1 int; ti int; t2 int;
begin
  g := public.app__ft_nhom(p_id, p_emp);
  if g is null or cardinality(g) < 2 then return null; end if;
  select * into r from public.shift_reports where id = p_id;
  select public.app__hm_min(bs.start_time), public.app__hm_min(bs.end_time) into a, b
    from public.shifts sh join lateral public.app__bs_ngay(r.branch_id, r.work_date) bs on bs.shift_id = sh.id where sh.name = r.shift limit 1;
  if b is not null and a is not null and b <= a then b := b + 1440; end if;
  j := public.app__ca_sched(p_id, p_emp);
  w0 := greatest(coalesce(a, 0), coalesce(public.app__hm_min(j ->> 'start'), a, 0));
  w1 := least(coalesce(b, 1440), coalesce(public.app__hm_min(j ->> 'end'), b, 1440));
  for q in select * from public.shift_reports x where x.id = any(g) and x.id <> p_id and x.status = 'hoan_thanh' order by array_position(g, x.id) loop
    for s in select z from jsonb_array_elements(public.app__ca_staff(q.id)) z where (z ->> 'employee_id')::bigint = p_emp and coalesce((z ->> 'worked')::boolean, true) loop
      ti := public.app__hm_min(s ->> 'time_in'); t2 := public.app__hm_min(s ->> 'time_out');
      continue when ti is null or t2 is null;
      if t2 <= ti then t2 := t2 + 1440; end if;
      if least(w1, t2) - greatest(w0, ti) >= 30 then
        return format('Ca FULL TIME của %s: phiếu Ca %s ghi có làm %s–%s, phiếu Ca %s ghi nghỉ. Sửa nhân sự một trong hai phiếu cho đúng rồi mới duyệt.',
          coalesce((select x.code || ' – ' || x.name from public.employees x where x.id = p_emp), 'người này'), q.shift, s ->> 'time_in', s ->> 'time_out', r.shift);
      end if;
    end loop;
  end loop;
  return null;
end $function$;

-- Tình trạng phần kia của ca FULL TIME (cho trang Duyệt theo buổi): có làm / nghỉ, lý do, phạt / trừ, đã duyệt chưa, lỗi lệch.
create or replace function public.app__ft_tt(p_id bigint, p_emp bigint)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with g as (select public.app__ft_nhom(p_id, p_emp) g)
  select case when g.g is null or cardinality(g.g) < 2 then null else jsonb_build_object(
    'employee_id', p_emp, 'ft', public.app__ca_sched(p_id, p_emp) ->> 'shift', 'loi', public.app__ft_loi(p_id, p_emp),
    'parts', coalesce((select jsonb_agg(jsonb_build_object('report_id', q.id, 'shift', q.shift, 'status', q.status,
        'lam', (select coalesce((s ->> 'worked')::boolean, true) from jsonb_array_elements(public.app__ca_staff(q.id)) s where (s ->> 'employee_id')::bigint = p_emp limit 1),
        'gio', (select nullif(concat_ws('–', s ->> 'time_in', s ->> 'time_out'), '') from jsonb_array_elements(public.app__ca_staff(q.id)) s
                 where (s ->> 'employee_id')::bigint = p_emp and coalesce((s ->> 'worked')::boolean, true) limit 1),
        'reason', k.reason, 'nh_chon', k.nh_chon, 'fine', coalesce(k.fine, 0), 'deduct_hours', coalesce(k.deduct_hours, 0), 'gio_lich', coalesce(public.app__ca_gio_lich(q.id, p_emp), 0),
        'duyet', exists (select 1 from public.shift_cover_reviews v where v.report_id = q.id and v.ok_at is not null))
      order by array_position(g.g, q.id))
      from public.shift_reports q
      left join lateral (select k1.reason, k1.nh_chon, k1.fine, k1.deduct_hours from public.shift_covers k1 where k1.report_id = q.id and k1.absent_id = p_emp order by k1.id limit 1) k on true
     where q.id = any(g.g) and q.id <> p_id), '[]'::jsonb)) end
  from g
$function$;

-- Áp lý do sang phần kia (chỉ người vừa đổi lý do ở phiếu p_id: p_doi) và để Bỏ ca chỉ phạt một lần (mọi người FULL TIME của phiếu).
create or replace function public.app__ft_dong_bo(p_id bigint, p_doi bigint[])
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare c public.shift_covers; g bigint[]; q bigint; mv bigint[] := public.app__cv_chuyen(p_id); p0 numeric; d0 numeric; p1 numeric; d1 numeric; dau bigint; giu bigint;
begin
  for c in select k1.* from public.shift_covers k1 where k1.report_id = p_id and k1.absent_id is not null and not (k1.absent_id = any(mv))
              and k1.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = p_id and k2.absent_id = k1.absent_id) order by k1.id loop
    g := public.app__ft_nhom(p_id, c.absent_id);
    continue when g is null or cardinality(g) < 2;
    select coalesce(sum(coalesce(k3.fine, 0)), 0), coalesce(sum(coalesce(k3.deduct_hours, 0)), 0) into p0, d0
      from public.shift_covers k3 where k3.report_id = any(g) and k3.report_id <> p_id and k3.absent_id = c.absent_id;
    if c.absent_id = any(coalesce(p_doi, '{}'::bigint[])) then
      foreach q in array g loop
        continue when q = p_id;
        continue when not exists (select 1 from public.shift_reports x where x.id = q and x.status = 'hoan_thanh');
        continue when not exists (select 1 from public.app__cv_people(q) p where p.employee_id = c.absent_id and p.kind = 'nghi');   -- phần kia ghi có làm / đã chuyển quán: không áp
        select min(k4.id) into dau from public.shift_covers k4 where k4.report_id = q and k4.absent_id = c.absent_id;
        if dau is null then
          insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, go_tay, x2, deduct_hours, note, fine, nh_chon)
          values (q, c.absent_id, c.reason, null, null, 0, false, false,
                  case when c.reason = 'nho_ql' then coalesce(public.app__cv_tru_cu(q, c.absent_id), public.app__ca_gio_lich(q, c.absent_id), 0) else 0 end,
                  'Theo phần kia của ca FULL TIME', 0, c.nh_chon);
        else
          update public.shift_covers k5 set
                 reason = c.reason, nh_chon = c.nh_chon,
                 deduct_hours = case when c.reason <> 'nho_ql' or k5.id <> dau then 0 when k5.reason = 'nho_ql' then k5.deduct_hours
                                     else coalesce(public.app__cv_tru_cu(q, c.absent_id), public.app__ca_gio_lich(q, c.absent_id), 0) end,
                 fine = case when c.reason = 'bo_ca' and k5.reason = 'bo_ca' and k5.id = dau then k5.fine else 0 end,
                 x2 = k5.x2 and c.reason <> 'doi_ca',
                 complaint_absent = case when k5.reason = c.reason then k5.complaint_absent end, complaint_absent_at = case when k5.reason = c.reason then k5.complaint_absent_at end,
                 complaint_helper = case when k5.reason = c.reason then k5.complaint_helper end, complaint_helper_at = case when k5.reason = c.reason then k5.complaint_helper_at end,
                 resolved_by = case when k5.reason = c.reason then k5.resolved_by end, resolved_at = case when k5.reason = c.reason then k5.resolved_at end,
                 resolve_note = case when k5.reason = c.reason then k5.resolve_note end
           where k5.report_id = q and k5.absent_id = c.absent_id and (k5.reason, k5.nh_chon) is distinct from (c.reason, c.nh_chon);
        end if;
      end loop;
    end if;
    -- Bỏ ca: cả ca FULL TIME chỉ một dòng mang tiền phạt (giữ dòng đang có phạt ở phiếu kia trước, rồi theo thứ tự ca)
    giu := null;
    select k6.id into giu from public.shift_covers k6 where k6.report_id = any(g) and k6.absent_id = c.absent_id and k6.reason = 'bo_ca' and coalesce(k6.fine, 0) > 0
     order by (k6.report_id = p_id), array_position(g, k6.report_id), k6.id limit 1;
    if giu is not null then
      update public.shift_covers k9 set fine = 0 where k9.report_id = any(g) and k9.absent_id = c.absent_id and k9.reason = 'bo_ca' and k9.id <> giu and coalesce(k9.fine, 0) <> 0;
    end if;
    select coalesce(sum(coalesce(k7.fine, 0)), 0), coalesce(sum(coalesce(k7.deduct_hours, 0)), 0) into p1, d1
      from public.shift_covers k7 where k7.report_id = any(g) and k7.report_id <> p_id and k7.absent_id = c.absent_id;
    if p1 > p0 or d1 > d0 then perform public.app__cua_minh_need(c.absent_id); end if;   -- như tệp 239: không tự tăng phạt / trừ của người không được sửa
  end loop;
end $function$;

-- ===== Ghi phân loại: thêm Nghỉ hẳn, giữ lựa chọn tiền của Chủ, gọi đồng bộ ca FULL TIME =====
create or replace function public.app__cv_write(p_id bigint, p_items jsonb, p_partial boolean)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare x jsonb; na bigint[]; nh bigint[]; wk bigint[]; mv bigint[]; seen_a bigint[] := '{}'; seen_h bigint[] := '{}'; ab bigint; hp bigint; hn text; rs text; hrs numeric; ph numeric;
        cu jsonb; dau boolean; tru numeric; o jsonb; cuh jsonb; go boolean; hi numeric; kid bigint; duyet boolean;   -- tệp 237
        nhc text; doi bigint[];   -- tệp 366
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
    -- tệp 366: Nghỉ hẳn Chủ đã chọn tiền (nh_chon) — web gửi lại "nghi_han" hoặc đúng lý do máy đã đổi thì giữ lựa chọn của Chủ
    nhc := null;
    if ab is not null then
      select z into o from jsonb_array_elements(coalesce(cuh, '[]')) z where (z ->> 'absent_id')::bigint = ab and z ->> 'nh_chon' is not null order by (z ->> 'id')::bigint limit 1;
      if o is not null and rs in ('nghi_han', o ->> 'reason') then rs := o ->> 'reason'; nhc := o ->> 'nh_chon'; end if;
      o := null;
    end if;
    if rs is null or rs not in ('tu_tim', 'nho_ql', 'ma_chay', 'thieu_lich', 'bo_ca', 'doi_ca', 'nghi_han') then raise exception 'Chọn lý do cho từng người.'; end if;
    if rs = 'nghi_han' and not coalesce(public.app_can('quan_ly_nhan_vien'), false)
       and not exists (select 1 from jsonb_array_elements(coalesce(cuh, '[]')) z where (z ->> 'absent_id')::bigint = ab and z ->> 'reason' = 'nghi_han') then
      raise exception 'Chọn "Nghỉ hẳn" cần quyền Quản lý nhân viên (duyệt xong người này chuyển sang Ngừng làm).'; end if;   -- tệp 366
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
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, go_tay, x2, deduct_hours, note, fine, nh_chon)
    values (p_id, ab, rs, hp, case when hp is null then hn end, hrs, go,
            coalesce((x ->> 'x2')::boolean, false) and (hp is not null or hn is not null) and rs <> 'doi_ca' and not coalesce(hp = any(mv), false),
            tru, nullif(trim(coalesce(x ->> 'note', '')), ''), case when rs = 'bo_ca' and dau then coalesce((select (z ->> 'fine')::bigint from jsonb_array_elements(coalesce(cuh, '[]')) z where z ->> 'resolved_by' is not null and (z ->> 'absent_id')::bigint = ab and z ->> 'reason' = 'bo_ca' and coalesce((z ->> 'fine')::bigint, -1) in (0, public.app__cv_fine()) order by coalesce((z ->> 'fine')::bigint, 0) desc limit 1), public.app__cv_fine()) else 0 end,   -- tệp 258
            nhc) returning id into kid;
    -- tệp 237: dòng không đổi (cùng người nghỉ, lý do, người làm thay) giữ khiếu nại và phần đã xử lý
    update public.shift_covers k set complaint_absent = z.complaint_absent, complaint_absent_at = z.complaint_absent_at, complaint_helper = z.complaint_helper, complaint_helper_at = z.complaint_helper_at, resolved_by = z.resolved_by, resolved_at = z.resolved_at, resolve_note = z.resolve_note
      from jsonb_populate_recordset(null::public.shift_covers, coalesce(cuh, '[]')) z
     where k.id = kid and z.absent_id is not distinct from k.absent_id and z.reason = k.reason and z.helper_id is not distinct from k.helper_id and z.helper_name is not distinct from k.helper_name
       and (z.complaint_absent is not null or z.complaint_helper is not null or z.resolved_by is not null);
    if ab is not null then seen_a := seen_a || ab; end if;
    if hp is not null then seen_h := seen_h || hp; end if;
  end loop;
  -- giữ nguyên dòng đã duyệt của người chuyển quán
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, go_tay, x2, deduct_hours, note, fine, complaint_absent, complaint_absent_at, complaint_helper, complaint_helper_at, resolved_by, resolved_at, resolve_note, nh_chon)
  select p_id, z.absent_id, z.reason, case when z.helper_id = any(seen_h) then null else z.helper_id end, z.helper_name, z.hours, coalesce(z.go_tay, false), z.x2 and not coalesce(z.helper_id = any(seen_h), false), z.deduct_hours, z.note, z.fine,
         z.complaint_absent, z.complaint_absent_at, z.complaint_helper, z.complaint_helper_at, z.resolved_by, z.resolved_at, z.resolve_note, z.nh_chon
    from jsonb_populate_recordset(null::public.shift_covers, coalesce(cu, '[]')) z
   where (z.absent_id is not null and z.absent_id = any(mv)) or (z.absent_id is null and z.helper_id = any(mv) and not (z.helper_id = any(seen_h)));
  perform public.app__cua_minh_need(c.ab) from (select (z ->> 'absent_id')::bigint ab, sum(coalesce((z ->> 'fine')::numeric, 0)) f, sum(coalesce((z ->> 'deduct_hours')::numeric, 0)) g from jsonb_array_elements(coalesce(cuh, '[]')) z group by 1) c
   where c.ab is not null and (c.f > coalesce((select sum(coalesce(k.fine, 0)) from public.shift_covers k where k.report_id = p_id and k.absent_id = c.ab), 0)
      or c.g > coalesce((select sum(coalesce(k.deduct_hours, 0)) from public.shift_covers k where k.report_id = p_id and k.absent_id = c.ab), 0));   -- tệp 239
  -- tệp 366: ca FULL TIME — người vừa đổi lý do (hoặc vừa được phân loại) thì phần kia theo; Bỏ ca chỉ phạt một lần
  select coalesce(array_agg(nn.absent_id), '{}') into doi
    from (select distinct on (k.absent_id) k.absent_id, k.reason, k.nh_chon from public.shift_covers k where k.report_id = p_id and k.absent_id is not null order by k.absent_id, k.id) nn
   where not exists (select 1 from (select distinct on ((z ->> 'absent_id')::bigint) (z ->> 'absent_id')::bigint a0, z ->> 'reason' r0, z ->> 'nh_chon' c0
                                      from jsonb_array_elements(coalesce(cuh, '[]')) z where z ->> 'absent_id' is not null order by (z ->> 'absent_id')::bigint, (z ->> 'id')::bigint) q0
                      where q0.a0 = nn.absent_id and q0.r0 = nn.reason and q0.c0 is not distinct from nn.nh_chon);
  perform public.app__ft_dong_bo(p_id, doi);
  if coalesce(p_partial, false) then return; end if;
  if not (na <@ seen_a) then raise exception 'Còn người nghỉ chưa chọn lý do.'; end if;
  if not (nh <@ (seen_h || coalesce((select array_agg(c.helper_id) from public.shift_covers c where c.report_id = p_id and c.helper_id is not null), '{}'))) then
    raise exception 'Còn người hỗ trợ chưa gắn vào dòng nào (làm thay ai, hoặc "Làm hộ do quản lý yêu cầu").'; end if;
end $function$;

-- ===== Duyệt: chặn ca FULL TIME lệch, Nghỉ hẳn → Ngừng làm, thông báo theo luật một ca một lần + lý do x2 =====
create or replace function public.app_cv_approve(p_id bigint, p_items jsonb, p_note text)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a public.accounts; r public.shift_reports; c public.shift_covers; st text; t text; cu jsonb;   -- tệp 228
        m text; nv public.employees; tk public.accounts;   -- tệp 366
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'; end if;   -- tệp 220
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status not in ('hoan_thanh', 'dang_chot') then raise exception 'Không tìm thấy phiếu.'; end if;   -- bước 46: làm được cả khi đang chốt
  if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 266 (a6b.5)
  p_items := public.app__cv_ver_kiem(p_id, p_items);   -- tệp 254
  select jsonb_agg(to_jsonb(k)) into cu from public.shift_covers k where k.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
  -- ca chưa duyệt, duyệt không gửi kèm dòng: ghi lại các dòng đã lưu theo quy tắc mới (bỏ dòng người chuyển quán, trừ cả ca)
  if p_items is null and cu is null then
    p_items := (select jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id)
                  from public.app__cv_giu(p_id) k);   -- tệp 237: giờ làm hiện tại
  end if;
  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;
  if coalesce(a.system_role, '') <> 'chu' and a.employee_id is not null and exists (select 1 from public.shift_covers sc where sc.report_id = p_id and sc.helper_id = a.employee_id and sc.x2
       and not exists (select 1 from jsonb_to_recordset(coalesce(cu, '[]')) o(helper_id bigint, x2 boolean, hours numeric) where o.helper_id = sc.helper_id and o.x2 and o.hours = sc.hours)) then
    raise exception 'Ca này có dòng x2 cho chính bạn — không tự duyệt x2 cho mình được. Bấm Lưu (không duyệt) rồi nhờ Chủ duyệt.'; end if;   -- tệp 266 (a6.21)
  st := public.app__cv_state(p_id);
  if st in ('chua_phan_loai', 'lech') then raise exception 'Chưa phân loại đủ người nghỉ / người hỗ trợ của ca.'; end if;
  if st = 'khong_can' then return st; end if;
  perform public.app__gio_chan(p_id);   -- tệp 227: giờ đỏ thì chưa duyệt
  -- tệp 366: ca FULL TIME — phiếu kia ghi có làm (giờ trùm sang phần này) mà phiếu này ghi nghỉ → chưa duyệt
  select string_agg(z.l, ' ') into m
    from (select public.app__ft_loi(p_id, k.absent_id) l
            from (select distinct k0.absent_id from public.shift_covers k0 where k0.report_id = p_id and k0.absent_id is not null and not (k0.absent_id = any(public.app__cv_chuyen(p_id)))) k) z
   where z.l is not null;
  if m is not null then raise exception '%', m; end if;
  -- tệp 366: Nghỉ hẳn — duyệt xong cho Ngừng làm từ ngày của ca (như nút Ngừng làm ở Quản lý nhân viên)
  for nv in select x9.* from public.employees x9
             where x9.id in (select k.absent_id from public.shift_covers k where k.report_id = p_id and k.absent_id is not null and (k.reason = 'nghi_han' or k.nh_chon is not null))
               and x9.status is distinct from 'Ngừng làm' order by x9.id loop
    if not coalesce(public.app_can('quan_ly_nhan_vien'), false) then raise exception 'Nghỉ hẳn: cần quyền Quản lý nhân viên để cho % Ngừng làm.', nv.code || ' – ' || nv.name; end if;
    tk := null;
    select * into tk from public.accounts where employee_id = nv.id;
    if coalesce(tk.id = a.id, false) then raise exception 'Không tự chọn Nghỉ hẳn cho chính mình được.'; end if;
    if coalesce(tk.system_role, '') = 'chu' then raise exception 'Không thể cho tài khoản Chủ Ngừng làm.'; end if;
    if coalesce(tk.system_role, '') = 'ql_tong' and not coalesce(public.app_can('phan_quyen'), false) then raise exception 'Chỉ Chủ được cho Quản lý tổng Ngừng làm.'; end if;
    update public.employees set status = 'Ngừng làm', stopped_at = r.work_date || ' 00:00:00', updated_at = public.vn_now_text() where id = nv.id;
    perform public.app_log('ngung_lam', nv.code || ' (nghỉ hẳn từ ca ' || to_char(r.work_date::date, 'DD/MM/YYYY') || ')');
  end loop;
  insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at, ok_note) values (p_id, a.id, public.vn_now_text(), a.id, public.vn_now_text(), nullif(trim(coalesce(p_note, '')), ''))
  on conflict (report_id) do update set ok_by = excluded.ok_by, ok_at = excluded.ok_at, ok_note = excluded.ok_note,
     set_by = coalesce(public.shift_cover_reviews.set_by, excluded.set_by), set_at = coalesce(public.shift_cover_reviews.set_at, excluded.set_at);
  t := public.app__ca_title(r);
  for c in select * from public.shift_covers sc where report_id = p_id and reason <> 'doi_ca'
     and not exists (select 1 from jsonb_to_recordset(cu) o(absent_id bigint, reason text, helper_id bigint, helper_name text, hours numeric, x2 boolean, deduct_hours numeric, fine bigint)
                      where o.absent_id is not distinct from sc.absent_id and o.reason = sc.reason and o.helper_id is not distinct from sc.helper_id and o.helper_name is not distinct from sc.helper_name
                        and o.hours = sc.hours and o.x2 = sc.x2 and o.deduct_hours = sc.deduct_hours and coalesce(o.fine, 0) = coalesce(sc.fine, 0)) loop   -- 194, 228: chỉ báo người có thay đổi
    if c.absent_id is not null and c.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = p_id and k2.absent_id = c.absent_id)
       and c.reason <> 'nghi_han' and c.nh_chon is null   -- tệp 366: nghỉ hẳn — tiền ca này Chủ chọn sau, không báo
       and not (c.reason = 'bo_ca' and coalesce(c.fine, 0) = 0 and exists (select 1 from public.shift_covers k8 where k8.absent_id = c.absent_id and k8.report_id <> p_id and k8.reason = 'bo_ca'
                    and coalesce(k8.fine, 0) > 0 and k8.report_id = any(coalesce(public.app__ft_nhom(p_id, c.absent_id), '{}'::bigint[])))) then   -- tệp 366: ca FULL TIME đã phạt ở phần kia
      perform public.app__notify_emp(c.absent_id, case when c.fine > 0 then 'Bỏ ca: bị phạt ' || public.app__vnd(c.fine) when c.deduct_hours > 0 then 'Nghỉ ca: bị trừ ' || c.deduct_hours || ' giờ' else 'Nghỉ ca: không bị trừ' end,
        t || E'\nLý do: ' || public.app__cv_label(c.reason)
        || coalesce(E'\nNgười làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.helper_id), E'\nNgười làm thay: ' || c.helper_name, '')
        || case when c.deduct_hours > 0 then E'\nNhờ quản lý tìm người: trừ cả ca theo lịch vào lương của bạn.' else '' end
        || case when c.fine > 0 and cardinality(coalesce(public.app__ft_nhom(p_id, c.absent_id), '{}'::bigint[])) >= 2 then E'\nCa FULL TIME: chỉ phạt một lần cho cả ca.' else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
    if c.helper_id is not null then
      perform public.app__notify_emp(c.helper_id, case when c.x2 then 'Làm thay ca: được x2 lương' else 'Làm thay ca: lương thường' end,
        t || E'\n' || case when c.absent_id is not null then 'Làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.absent_id) else 'Làm hộ do quản lý yêu cầu' end
        || E'\nSố giờ: ' || c.hours || case when c.x2 then ' (được cộng thêm ' || c.hours || ' giờ)' else '' end
        -- tệp 366 (anh Tiến 30/12 "x2 luôn có lý do"): ghi lý do x2 như trên web
        || case when c.x2 then E'\nLý do x2: ' || case when c.absent_id is null then 'QL yêu cầu làm thêm'
             else 'làm hộ ' || coalesce((select e.code || ' – ' || e.name from public.employees e where e.id = c.absent_id), 'người nghỉ') || ' ('
                  || case when c.nh_chon is not null or c.reason = 'nghi_han' then 'nghỉ hẳn' when c.reason = 'tu_tim' then 'tự tìm người thay' when c.reason = 'nho_ql' then 'nhờ QL tìm'
                          when c.reason = 'ma_chay' then 'QL cho nghỉ' when c.reason = 'bo_ca' then 'bỏ ca' else lower(public.app__cv_label(c.reason)) end || ')' end else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
  end loop;
  perform public.app_log('duyet_nghi_lam_thay', 'report=' || p_id);
  perform public.app__ca_auto_finish(p_id, a.id);
  return public.app__cv_state(p_id);
end $function$;

-- ===== Dữ liệu một phiếu cho trang duyệt: thêm tình trạng phần kia của ca FULL TIME ('ft') =====
create or replace function public.app_cv_get(p_id bigint)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare a public.accounts; r public.shift_reports; rv public.shift_cover_reviews;
begin
  a := public.app__need('doi_soat');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  select * into rv from public.shift_cover_reviews where report_id = p_id;
  return jsonb_build_object('state', public.app__cv_state(p_id), 'can_classify', public.app__cv_classify_can(), 'is_owner', public.app__cv_approve_can(),
    'ver', public.app__cv_ver(p_id), 'open', public.app__cv_open(r.work_date), 'recon_status', r.recon_status, 'self_reconciled', r.self_reconciled,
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
    'set_by', public.app__acc_name(rv.set_by), 'set_at', rv.set_at, 'ok_by', public.app__acc_name(rv.ok_by), 'ok_at', rv.ok_at, 'ok_note', rv.ok_note,
    -- tệp 366: người nghỉ có ca FULL TIME hai phiếu — tình trạng phần kia (có làm / nghỉ, lý do, phạt / trừ, đã duyệt) và lỗi lệch (chặn duyệt)
    'ft', coalesce((select jsonb_agg(z.x) from (select public.app__ft_tt(p_id, p.employee_id) x from public.app__cv_people(p_id) p where p.kind = 'nghi') z where z.x is not null), '[]'))
    || case when public.app__cs_ok(r.branch_id) then '{}'::jsonb else '{"rows":[], "ft":[]}'::jsonb end;
end $function$;

-- ===== Nghỉ hẳn ở Đối soát lương HRM: danh sách và Chủ chọn tiền =====
-- Mỗi ca nghỉ hẳn một dòng (ca FULL TIME gộp các phần); id = dòng của phần đầu ca.
create or replace function public.app__nh_ds(p_from text, p_to text, p_emp bigint)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with k as materialized (
    select c.id, c.report_id, c.absent_id e, c.reason, c.nh_chon, coalesce(c.fine, 0) fine, coalesce(c.deduct_hours, 0) tru, r.work_date d, r.branch_id, r.shift, coalesce(s.sort_order, 99) so,
           exists (select 1 from public.shift_cover_reviews v where v.report_id = r.id and v.ok_at is not null) duyet,
           public.app__ca_sched(r.id, c.absent_id) ->> 'shift' lich, coalesce(public.app__ca_gio_lich(r.id, c.absent_id), 0) gio
      from public.shift_covers c join public.shift_reports r on r.id = c.report_id left join public.shifts s on s.name = r.shift
     where r.work_date between p_from and p_to and c.absent_id is not null and (p_emp is null or c.absent_id = p_emp)
       and (c.reason = 'nghi_han' or c.nh_chon is not null)
       and c.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = c.report_id and k2.absent_id = c.absent_id)),
  g as (select k.*, (k.lich is not null and not public.app__ca_chain(k.lich)) ft,
               case when k.lich is not null and not public.app__ca_chain(k.lich) then k.lich else k.shift || '#' || k.report_id end khoa from k)
  select coalesce(jsonb_agg(z.x order by z.x ->> 'date', z.x ->> 'branch', z.x ->> 'code'), '[]'::jsonb) from (
    select jsonb_build_object('id', (array_agg(g.id order by g.so, g.id))[1], 'date', g.d,
      'shift', (array_agg(case when g.ft then g.lich else g.shift end order by g.so))[1],
      'branch_id', g.branch_id, 'branch', (select coalesce(b.display_code, b.code) from public.branches b where b.id = g.branch_id),
      'employee_id', g.e, 'code', (select x.code from public.employees x where x.id = g.e), 'name', (select x.name from public.employees x where x.id = g.e),
      'ca', case when bool_or(g.ft) then (array_agg(g.lich order by g.so))[1] || ' (' || string_agg('Ca ' || g.shift, ' + ' order by g.so) || ')' else 'Ca ' || (array_agg(g.shift))[1] end,
      'ft', bool_or(g.ft),
      'parts', jsonb_agg(jsonb_build_object('report_id', g.report_id, 'shift', g.shift, 'gio', g.gio, 'reason', g.reason, 'fine', g.fine, 'deduct_hours', g.tru, 'duyet', g.duyet) order by g.so),
      'gio', sum(g.gio), 'nh_chon', min(g.nh_chon), 'fine', sum(g.fine), 'deduct_hours', sum(g.tru), 'da_duyet', bool_and(g.duyet)) x
      from g group by g.e, g.d, g.branch_id, g.khoa) z
$function$;

create or replace function public.app_cv_nghi_han_ds(p_from text, p_to text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.'; end if;
  if coalesce(p_from, '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_to, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return public.app__nh_ds(p_from, p_to, null);
end $function$;

-- Chủ chọn tiền ca nghỉ hẳn: phat = Phạt 200.000đ (một lần cho cả ca) · tru = Trừ cả ca (giờ lịch) · khong = Không trừ · null = bỏ chọn (về "chờ Chủ chọn").
create or replace function public.app_cv_nghi_han_chon(p_cover bigint, p_chon text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a public.accounts; c public.shift_covers; r public.shift_reports; g bigint[]; q bigint; dau bigint; dau1 bigint; rs text; p0 numeric; d0 numeric; p1 numeric; d1 numeric; x jsonb;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) <> 0 then raise exception 'Chỉ Chủ chọn tiền ca nghỉ hẳn.'; end if;
  if p_chon is not null and p_chon not in ('phat', 'tru', 'khong') then raise exception 'Chọn Phạt 200.000đ, Trừ cả ca hoặc Không trừ.'; end if;
  select * into c from public.shift_covers where id = p_cover for update;
  if c.id is null or c.absent_id is null or not (c.reason = 'nghi_han' or c.nh_chon is not null) then raise exception 'Không thấy ca nghỉ hẳn này — tải lại trang.'; end if;
  select * into r from public.shift_reports where id = c.report_id;
  perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);
  g := public.app__ft_nhom(r.id, c.absent_id);
  if g is null or cardinality(g) < 2 then g := array[r.id]; end if;
  g := array(select t.q2 from unnest(g) with ordinality t(q2, o)
              where exists (select 1 from public.shift_covers k where k.report_id = t.q2 and k.absent_id = c.absent_id and (k.reason = 'nghi_han' or k.nh_chon is not null)) order by t.o);
  select coalesce(sum(coalesce(k.fine, 0)), 0), coalesce(sum(coalesce(k.deduct_hours, 0)), 0) into p0, d0 from public.shift_covers k where k.report_id = any(g) and k.absent_id = c.absent_id;
  rs := case p_chon when 'phat' then 'bo_ca' when 'tru' then 'nho_ql' when 'khong' then 'ma_chay' else 'nghi_han' end;
  foreach q in array g loop
    perform public.app__cv_chot_chan(q);
    select min(k.id) into dau from public.shift_covers k where k.report_id = q and k.absent_id = c.absent_id;
    if dau1 is null then dau1 := dau; end if;
    update public.shift_covers k set reason = rs, nh_chon = p_chon,
           deduct_hours = case when p_chon = 'tru' and k.id = dau then coalesce(public.app__ca_gio_lich(q, c.absent_id), 0) else 0 end,
           fine = case when p_chon = 'phat' and k.id = dau1 then public.app__cv_fine() else 0 end
     where k.report_id = q and k.absent_id = c.absent_id;
  end loop;
  select coalesce(sum(coalesce(k.fine, 0)), 0), coalesce(sum(coalesce(k.deduct_hours, 0)), 0) into p1, d1 from public.shift_covers k where k.report_id = any(g) and k.absent_id = c.absent_id;
  if p1 > p0 or d1 > d0 then perform public.app__cua_minh_need(c.absent_id); end if;
  perform public.app_log('nghi_han_chon', 'cover=' || p_cover || ' chon=' || coalesce(p_chon, 'bo_chon'));
  select z into x from jsonb_array_elements(public.app__nh_ds(r.work_date, r.work_date, c.absent_id)) z
   where exists (select 1 from jsonb_array_elements(z -> 'parts') pp where (pp ->> 'report_id')::bigint = r.id) limit 1;
  return x;
end $function$;

-- ===== Chốt ngày: còn ca nghỉ hẳn chưa chọn tiền thì không chốt =====
create or replace function public.app__bln_nh_chan()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare m text;
begin
  if coalesce(NEW.dang_chot, false) and (TG_OP = 'INSERT' or not coalesce(OLD.dang_chot, false)) then
    select string_agg(distinct coalesce(b.display_code, b.code) || ' Ca ' || r.shift || ': ' || x.code || ' – ' || x.name, ', ') into m
      from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.employees x on x.id = c.absent_id join public.branches b on b.id = r.branch_id
     where r.work_date = NEW.ngay and c.reason = 'nghi_han';
    if m is not null then
      raise exception 'Còn ca nghỉ hẳn chưa chọn tiền (%). Chủ chọn Phạt 200.000đ / Trừ cả ca / Không trừ ở dòng Nghỉ hẳn rồi mới Chốt ngày.', m;
    end if;
  end if;
  return NEW;
end $function$;
drop trigger if exists bln_nh_chan on public.bln_ngay;
create trigger bln_nh_chan before insert or update on public.bln_ngay for each row execute function public.app__bln_nh_chan();

-- ===== Trả lại 200.000đ cho ca FULL TIME bị phạt hai lần (tháng chưa khoá): giữ phạt ở phần đầu ca =====
do $$
declare x record; n int := 0;
begin
  for x in
    select k.id, k.report_id, k.absent_id from public.shift_covers k join public.shift_reports r on r.id = k.report_id
     where r.work_date >= '2026-12-01' and k.reason = 'bo_ca' and coalesce(k.fine, 0) > 0 and public.app__thang_open(r.work_date)
       and exists (select 1 from public.shift_covers k2 where k2.absent_id = k.absent_id and k2.reason = 'bo_ca' and coalesce(k2.fine, 0) > 0 and k2.id <> k.id
                     and array_position(public.app__ft_nhom(k.report_id, k.absent_id), k2.report_id) < array_position(public.app__ft_nhom(k.report_id, k.absent_id), k.report_id))
     order by k.id
  loop
    update public.shift_covers set fine = 0 where id = x.id;
    n := n + 1;
    raise notice '366: bỏ phạt trùng ca FULL TIME: dòng % (phiếu %, người %)', x.id, x.report_id, x.absent_id;
  end loop;
  raise notice '366: đã trả lại % lần phạt trùng', n;
end $$;

-- ===== Quyền =====
revoke all on function public.app__ft_nhom(bigint, bigint) from public, anon, authenticated;
revoke all on function public.app__ft_loi(bigint, bigint) from public, anon, authenticated;
revoke all on function public.app__ft_tt(bigint, bigint) from public, anon, authenticated;
revoke all on function public.app__ft_dong_bo(bigint, bigint[]) from public, anon, authenticated;
revoke all on function public.app__nh_ds(text, text, bigint) from public, anon, authenticated;
revoke all on function public.app__bln_nh_chan() from public, anon, authenticated;
revoke all on function public.app_cv_nghi_han_ds(text, text) from public, anon;
revoke all on function public.app_cv_nghi_han_chon(bigint, text) from public, anon;
grant execute on function public.app_cv_nghi_han_ds(text, text) to authenticated;
grant execute on function public.app_cv_nghi_han_chon(bigint, text) to authenticated;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('366_ft_mot_ca_nghi_han.sql') on conflict (file) do nothing;
