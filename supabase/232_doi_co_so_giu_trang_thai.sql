-- 232 (anh Tiến duyệt 30/11/2026, thiết kế tai_lieu/superpowers/specs/2026-11-30-doi-co-so-giu-trang-thai-design.md): ĐỔI CƠ SỞ CHỈ ĐỔI CHỖ, GIỮ NGUYÊN TRẠNG THÁI.
--   (1) app_cv_doi_co_so: MỘT người có lịch quán Y chuyển sang quán X cùng buổi và NGHỈ ở X (giữ lý do, giờ trừ, phạt; chọn người làm hộ đang làm ở X + x2). Không cần người đổi ngược lại.
--       Ca mà người đó đã bị ghi "đổi cơ sở, đi làm" ở X cũng ghi lại được (dòng đi làm được thay).
--   (2) Người làm hộ cũ ở quán Y GIỮ x2 (thành "làm hộ", không gắn người nghỉ) — kể cả khi là người TRONG LỊCH. Vá cùng điều kiện ở app_cv_doi_lich (231) và app_cv_bo_dong_chuyen (228).
--   (3) Lý do không đổi thì giữ ĐÚNG số giờ trừ đã duyệt (app__cv_tru_cu), kể cả khi duyệt sau.
--   (4) Chữ: "Quản lý không xếp đủ lịch" → "Làm hộ do quản lý yêu cầu" (anh Tiến: "là 1"). Mã thieu_lich và số đã duyệt không đổi.
-- Vùng khoá 2 (phần lương): anh Tiến đã được báo và duyệt. Không đổi quyền, không đổi cách tính giờ / x2 / trừ / phạt, không đụng tiền đối soát. Chỉ Chủ / Quản lý tổng.
-- Cần tệp 227, 228, 229, 231. Chạy lại nhiều lần không sao.

alter table public.cv_doi_lich alter column c_emp drop not null;   -- null = đổi một người
do $$ begin execute 'revoke all on sequence public.cv_doi_lich_id_seq from public, anon, authenticated'; exception when undefined_table then null; end $$;

-- Người làm hộ cũ có còn phải giữ dòng ở ca không: người hỗ trợ của ca, hoặc người đang được x2 và có làm ở ca (kể cả người trong lịch)
create or replace function public.app__cv_con_thay(p_id bigint, p_emp bigint, p_x2 boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app__cv_people(p_id) p where p.employee_id = p_emp and p.kind = 'ho_tro')
      or (coalesce(p_x2, false) and exists (select 1 from jsonb_array_elements(public.app__ca_staff(p_id)) s where (s ->> 'employee_id')::bigint = p_emp and coalesce((s ->> 'worked')::boolean, true)))
$$;

-- Giờ trừ đã duyệt mang theo khi đổi cơ sở (chỉ khi lý do vẫn là Nhờ quản lý tìm): lần đổi SAU CÙNG của người này tới phiếu này
create or replace function public.app__cv_tru_cu(p_id bigint, p_emp bigint) returns numeric
language sql stable security definer set search_path = public as $$
  select (l.before ->> 'tru_cu')::numeric from public.cv_doi_lich l where l.c_from_report = p_id and l.a_emp = p_emp and l.c_emp is null order by l.id desc limit 1
$$;

create or replace function public.app__cv_label(p_reason text) returns text language sql immutable as $$
  select case p_reason when 'tu_tim' then 'Tự tìm người thay' when 'nho_ql' then 'Nhờ quản lý tìm người'
                       when 'ma_chay' then 'Quản lý đồng ý cho nghỉ (không trừ lương)' when 'bo_ca' then 'Bỏ ca (phạt 200.000đ)' when 'thieu_lich' then 'Làm hộ do quản lý yêu cầu' when 'doi_ca' then 'Đổi ca (lịch chưa sửa)' else p_reason end
$$;

-- Vá các hàm đang chạy (câu cũ không khớp đúng một lần thì dừng cả tệp)
select public.app__va_ham('public.app_cv_doi_lich(bigint, bigint, bigint, bigint, jsonb, text)', 'app__cv_con_thay(p_report_c',
  $q$(x.helper_id is not null and exists (select 1 from public.app__cv_people(p_report_c) p where p.employee_id = x.helper_id and p.kind = 'ho_tro')$q$,
  $q$(x.helper_id is not null and public.app__cv_con_thay(p_report_c, x.helper_id, x.x2)$q$);
select public.app__va_ham('public.app_cv_doi_lich(bigint, bigint, bigint, bigint, jsonb, text)', 'app__cv_con_thay(p_report_a',
  $q$(x.helper_id is not null and x.helper_id <> p_c and exists (select 1 from public.app__cv_people(p_report_a) p where p.employee_id = x.helper_id and p.kind = 'ho_tro'))$q$,
  $q$(x.helper_id is not null and x.helper_id <> p_c and public.app__cv_con_thay(p_report_a, x.helper_id, x.x2))$q$);
select public.app__va_ham('public.app_cv_bo_dong_chuyen(bigint)', 'app__cv_con_thay',
  $q$c.helper_id is not null and exists (select 1 from public.app__cv_people(c.report_id) p where p.employee_id = c.helper_id and p.kind = 'ho_tro')$q$,
  $q$c.helper_id is not null and public.app__cv_con_thay(c.report_id, c.helper_id, c.x2)$q$);
select public.app__va_ham('public.app__cv_write(bigint, jsonb, boolean)', 'app__cv_tru_cu',
  $q$coalesce(public.app__ca_gio_lich(p_id, ab), hrs)$q$,
  $q$coalesce(public.app__cv_tru_cu(p_id, ab), public.app__ca_gio_lich(p_id, ab), hrs)$q$);
select public.app__va_ham('public.app_cv_approve(bigint, jsonb, text)', 'Làm hộ do quản lý yêu cầu',
  $q$'Làm thêm (quản lý không xếp đủ lịch)'$q$, $q$'Làm hộ do quản lý yêu cầu'$q$);
select public.app__va_ham('public.app__cv_write(bigint, jsonb, boolean)', 'lý do "Làm hộ do quản lý yêu cầu"', $q$lý do "Quản lý không xếp đủ lịch"$q$, $q$lý do "Làm hộ do quản lý yêu cầu"$q$);
select public.app__va_ham('public.app__cv_write(bigint, jsonb, boolean)', 'hoặc "Làm hộ do quản lý yêu cầu"', $q$hoặc "Quản lý không xếp đủ lịch"$q$, $q$hoặc "Làm hộ do quản lý yêu cầu"$q$);

drop function if exists public.app_cv_doi_co_so(bigint, bigint, bigint, jsonb, text, boolean);
create or replace function public.app_cv_doi_co_so(p_report_a bigint, p_a bigint, p_report_c bigint, p_nghi jsonb, p_reason text, p_duyet boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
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
  if not public.app__cv_open(ra.work_date) then raise exception 'Tháng % đã khoá nghỉ & làm thay (quá ngày 5 tháng sau). Nhờ Chủ sửa.', left(ra.work_date, 7); end if;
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
        from public.shift_covers k where k.report_id = p_report_c
         and not (k.absent_id is null and k.helper_id is not null and k.helper_id in (select (z ->> 'helper_id')::bigint from jsonb_array_elements(its) z where (z ->> 'helper_id') is not null));
      perform public.app_cv_approve(p_report_c, cu || its, (select v.ok_note from public.shift_cover_reviews v where v.report_id = p_report_c));
    else
      perform public.app_cv_save_one(p_report_c, its);
      if coalesce(p_duyet, false) and public.app__cv_state(p_report_c) = 'cho_duyet' then perform public.app_cv_approve(p_report_c, null, ''); end if;
    end if;
  end if;
  perform public.app_log('doi_co_so_giu_trang_thai', 'ngay=' || ra.work_date || ' ca=' || ra.shift || ' nv=' || p_a || ' phieu_di=' || p_report_a || ' phieu_den=' || p_report_c || ' ly_do=' || coalesce(rs, '-') || ' tru_cu=' || coalesce(tru::text, '-'));
  return jsonb_build_object('state_a', public.app__cv_state(p_report_a), 'state_c', public.app__cv_state(p_report_c), 'canh', to_jsonb(array_remove(array[c1, c2], null)));
end $$;

-- Danh sách đổi lịch của ngày: thêm người làm hộ cũ (giao diện ghi "trước nhận ca từ …")
create or replace function public.app_cv_doi_lich_ngay(p_date text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem được.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'shift', l.shift, 'a_emp', l.a_emp, 'a_from_report', l.a_from_report, 'c_emp', l.c_emp, 'c_from_report', l.c_from_report,
            'a_name', ea.name, 'thay_cu', coalesce((select jsonb_agg((k ->> 'helper_id')::bigint) from jsonb_array_elements(case when jsonb_typeof(l.before -> 'covers_a') = 'array' then l.before -> 'covers_a' else '[]'::jsonb end) k
                                                     where (k ->> 'absent_id')::bigint = l.a_emp and k ->> 'helper_id' is not null), '[]'::jsonb),
            'branch_a', coalesce(ba.display_code, ba.code), 'branch_c', coalesce(bc.display_code, bc.code), 'by', public.app__acc_name(l.by_account),
            'vai', case ac.system_role when 'chu' then 'CHỦ' when 'ql_tong' then 'QLT' else 'QL' end, 'at', l.at, 'reason', l.reason) order by l.id)
     from public.cv_doi_lich l join public.shift_reports ra on ra.id = l.a_from_report join public.branches ba on ba.id = ra.branch_id
     join public.shift_reports rc on rc.id = l.c_from_report join public.branches bc on bc.id = rc.branch_id left join public.accounts ac on ac.id = l.by_account left join public.employees ea on ea.id = l.a_emp
    where l.work_date = p_date), '[]'::jsonb);
end $$;

revoke all on function public.app__cv_con_thay(bigint, bigint, boolean), public.app__cv_tru_cu(bigint, bigint) from public, anon, authenticated;
revoke all on function public.app_cv_doi_co_so(bigint, bigint, bigint, jsonb, text, boolean), public.app_cv_doi_lich_ngay(text) from public, anon;
grant execute on function public.app_cv_doi_co_so(bigint, bigint, bigint, jsonb, text, boolean), public.app_cv_doi_lich_ngay(text) to authenticated;

insert into public.app_migrations(file) values ('232_doi_co_so_giu_trang_thai.sql') on conflict (file) do nothing;
