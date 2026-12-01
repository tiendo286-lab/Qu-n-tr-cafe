-- 253 — ĐỔI CƠ SỞ CHO NGƯỜI CA FULL TIME: chỉ đổi đúng ca đang sửa (anh Tiến 01/12/2026: "đúng t muốn sửa lỗi"). Chạy lại nhiều lần không sao. Đụng VÙNG KHOÁ 2 (lương).
-- Dòng lịch FULL TIME phủ hai phiếu (Sáng + Chiều hoặc Chiều + Tối) nên KHÔNG dời; chỉ đổi phiếu hai quán và ghi cv_doi_lich. Ba hàm dưới lấy từ bản đang chạy, chỉ thêm các đoạn ghi "tệp 253".

-- quán của người này ở ca này sau lần đổi gần nhất (null = chưa đổi)
create or replace function public.app__cv_ft_quan(p_date text, p_shift text, p_emp bigint) returns bigint
 language sql stable security definer set search_path to 'public' as $$
  select q.branch_id from public.cv_doi_lich d join public.shift_reports q on q.id = case when d.a_emp = p_emp then d.c_from_report else d.a_from_report end
   where d.work_date = p_date and d.shift = p_shift and (d.a_emp = p_emp or d.c_emp = p_emp) order by d.id desc limit 1
$$;
revoke all on function public.app__cv_ft_quan(text, text, bigint) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_cv_doi_co_so(p_report_a bigint, p_a bigint, p_report_c bigint, p_nghi jsonb, p_reason text, p_duyet boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare fa boolean := false; fc boolean := false; a public.accounts; ra public.shift_reports; rc public.shift_reports; why text := nullif(trim(coalesce(p_reason, '')), '');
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
  -- tệp 253: FULL TIME nằm hai phiếu, chỉ đổi đúng ca này; dòng lịch FULL TIME giữ nguyên để ca kia không đổi
  if ea is null then
    select e.id into ea from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.employee_id = p_a and e.state = 'ĐÃ XẾP'
       and not public.app__ca_chain(e.shift) and public.app__shift_overlap_ngay(e.branch_id, e.shift, ra.shift, ra.work_date)
       and coalesce(public.app__cv_ft_quan(ra.work_date, ra.shift, p_a), e.branch_id) = ra.branch_id order by e.id limit 1;
    fa := ea is not null;
  end if;
  if ea is null then
    select e.code || ' – ' || e.name into ten from public.employees e where e.id = p_a;
    raise exception 'Không thấy lịch ca % của % ở tuần này. Chưa đổi gì — tải lại trang.', ra.shift, coalesce(ten, 'người này');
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
  update public.weekly_schedule_entries set branch_id = rc.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ea and not fa;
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

CREATE OR REPLACE FUNCTION public.app_cv_doi_lich(p_report_a bigint, p_a bigint, p_report_c bigint, p_c bigint, p_nghi jsonb, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare fa boolean := false; fc boolean := false; a public.accounts; ra public.shift_reports; rc public.shift_reports; why text := nullif(trim(coalesce(p_reason, '')), '');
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
  -- tệp 253: FULL TIME nằm hai phiếu, chỉ đổi đúng ca này; dòng lịch FULL TIME giữ nguyên để ca kia không đổi
  if ea is null then
    select e.id into ea from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.employee_id = p_a and e.state = 'ĐÃ XẾP'
       and not public.app__ca_chain(e.shift) and public.app__shift_overlap_ngay(e.branch_id, e.shift, ra.shift, ra.work_date)
       and coalesce(public.app__cv_ft_quan(ra.work_date, ra.shift, p_a), e.branch_id) = ra.branch_id order by e.id limit 1;
    fa := ea is not null;
  end if;
  if ec is null then
    select e.id into ec from public.weekly_schedule_entries e where e.week_id = wk and e.weekday = wday and e.employee_id = p_c and e.state = 'ĐÃ XẾP'
       and not public.app__ca_chain(e.shift) and public.app__shift_overlap_ngay(e.branch_id, e.shift, rc.shift, rc.work_date)
       and coalesce(public.app__cv_ft_quan(rc.work_date, rc.shift, p_c), e.branch_id) = rc.branch_id order by e.id limit 1;
    fc := ec is not null;
  end if;
  if ea is null or ec is null then
    select e.code || ' – ' || e.name into ten from public.employees e where e.id = case when ea is null then p_a else p_c end;
    raise exception 'Không thấy lịch ca % của % ở tuần này. Chưa đổi gì — tải lại trang.', ra.shift, coalesce(ten, 'người này');
  end if;
  bf := jsonb_build_object(
    'lich', (select jsonb_agg(to_jsonb(e)) from public.weekly_schedule_entries e where e.id in (ea, ec)),
    'lich_nv', (select jsonb_agg(to_jsonb(p)) from public.schedule_published p where p.week_id = wk and p.weekday = wday and p.shift = ra.shift and p.employee_id in (p_a, p_c)),
    'staff_a', sa, 'staff_c', sc,
    'covers_a', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_a),
    'covers_c', (select jsonb_agg(to_jsonb(k) order by k.id) from public.shift_covers k where k.report_id = p_report_c));
  update public.weekly_schedule_entries set branch_id = rc.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ea and not fa;
  update public.weekly_schedule_entries set branch_id = ra.branch_id, is_manual = 1, updated_at = public.vn_now_text() where id = ec and not fc;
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

CREATE OR REPLACE FUNCTION public.app_cv_ngay(p_date text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.app__need('doi_soat');
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return (with st as materialized (
      select r.id rid, r.shift sh, r.branch_id br, coalesce(b.display_code, b.code) bc, (s ->> 'employee_id')::bigint e, s ->> 'source' src, coalesce((s ->> 'worked')::boolean, true) w
        from public.shift_reports r join public.branches b on b.id = r.branch_id cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) s
       where r.work_date = p_date and r.status = 'hoan_thanh'),
    wk as (select * from public.weeks w where w.start_date <= p_date and w.end_date >= p_date limit 1),
    lich as (select r.id rid, e.employee_id e from public.shift_reports r join wk on true
               join public.weekly_schedule_entries e on e.week_id = wk.id and e.weekday = (p_date::date - wk.start_date::date) and e.state = 'ĐÃ XẾP'
                and case when public.app__ca_chain(e.shift) then e.branch_id else coalesce(public.app__cv_ft_quan(r.work_date, r.shift, e.employee_id), e.branch_id) end = r.branch_id   -- tệp 253
                and (e.shift = r.shift or (not public.app__ca_chain(e.shift) and public.app__shift_overlap(e.branch_id, e.shift, r.branch_id, r.shift)))
              where r.work_date = p_date and r.status = 'hoan_thanh')
    select jsonb_build_object(
      'gio', public.app_gio_buoi(p_date),
      'quan', (select jsonb_agg(jsonb_build_object('id', b.id, 'name', coalesce(b.display_code, b.code)) order by b.sort_order, b.id) from public.branches b),   -- tệp 253: tên mọi quán
      'moved', coalesce((select jsonb_agg(jsonb_build_object('report_id', a.rid, 'employee_id', a.e, 'dir', case when a.w then 'vao' else 'ra' end, 'other', o.bc))
                 from st a join st o on o.e = a.e and o.sh = a.sh and o.rid <> a.rid and ((a.src = 'ho_tro' and a.w and o.src = 'lich' and not o.w) or (a.src = 'lich' and not a.w and o.w))), '[]'),
      'goi_y', coalesce((select jsonb_agg(jsonb_build_object('report_id', a.rid, 'employee_id', a.e, 'shift', o.sh, 'branch', o.bc))
                 from st a join st o on o.e = a.e and o.sh <> a.sh and o.src = 'ho_tro' and o.w where a.src = 'lich' and not a.w), '[]'),
      'ba_ca', coalesce((select jsonb_agg(x.e) from (select e from st where w group by e having count(distinct sh) >= 3) x), '[]'),
      'lich_doi', coalesce((select jsonb_agg(q.rid) from (select distinct rid from st) q
                 where exists (select 1 from lich l where l.rid = q.rid)
                   and (select array_agg(l.e order by l.e) from (select distinct e from lich where rid = q.rid) l) is distinct from (select array_agg(s2.e order by s2.e) from st s2 where s2.rid = q.rid and s2.src = 'lich')), '[]')));
end $function$;

insert into public.app_migrations(file) values ('253_doi_co_so_full_time.sql') on conflict (file) do nothing;
