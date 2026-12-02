-- CHẠY THỬ tệp 258 trên máy chủ thật: nạp nguyên tệp, so từng người trước / sau qua app_bang_cong (giờ công, x2, trừ, phạt, số ca nghỉ), dấu vân các bảng; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người (chỉ mã số dòng).
-- Sinh từ supabase/258_vua_dot2_luong.sql bằng sinh_chay_thu (xem nhánh vua2-luong): sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu258$
declare ds text[] := array['shift_covers', 'shift_cover_reviews', 'shift_reports', 'shift_report_staff', 'weekly_schedule_entries', 'schedule_published', 'training_marks', 'trainings', 'training_followups', 'notifications', 'employees'];
  t text; n int; kq text; u text; nn int; ng text; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so258(lan int, b text, so text) on commit drop;
  create temp table _ng258(lan int, thang text, emp text, gio numeric, x2 numeric, tru numeric, phat numeric, nghi numeric) on commit drop;
  foreach t in array ds loop execute format($q$insert into _so258 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  for t in select distinct left(work_date, 7) from public.shift_reports loop
    begin insert into _ng258 select 1, t, r ->> 'employee_id', (r ->> 'hours')::numeric, (r ->> 'x2_hours')::numeric, (r ->> 'deduct_hours')::numeric, (r ->> 'fine')::numeric, (r ->> 'absent')::numeric from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r;
    exception when others then insert into _so258 values (1, 'bảng công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  t1 := clock_timestamp();
  execute $m258$
-- 258 — VỪA đợt 2, phần lương + đào tạo + kho ảnh (anh Tiến chốt 02/12). Chạy lại nhiều lần không sao; lúc chạy KHÔNG đổi giờ công, x2, trừ, phạt, dòng nghỉ nào.
-- a6b.4  Khiếu nại đi theo DÒNG MỚI của chính người gửi khi Chủ / QLT Đổi thành chuyển quán, Đổi cơ sở, Đổi lịch A⇄C. Không còn dòng nào của người gửi
--        (vd đã thành chuyển quán, không còn nghỉ) thì giữ ở bảng cv_kn_giu: người duyệt vẫn thấy (Chờ duyệt, Bảng công), Công của tôi vẫn thấy.
-- a6.17  Xử lý khiếu nại sửa / bỏ được phạt 200.000đ (dòng Bỏ ca); Lưu lại sau đó (duyệt lại ca) không tự đặt lại phạt đã bỏ.
-- a8.14  Đào tạo: người dạy không phải HD chính / người phụ trách chính / Quản lý chấm mức đạt → Chờ kiểm tra (trước chỉ Cấp 1).
--        (người học tự chấm: tệp 255 đã chặn; người học làm người đào tạo tiếp của mình: tệp 255 đã chặn ở app_dt_update.)
-- a7.12  Kho ảnh: quản lý cơ sở khác không TẢI THÊM ảnh Fabi / ảnh nhận hàng / ảnh giao bù của cơ sở khác (tệp 255 đã chặn phần xoá).
-- Không đụng hàm của tệp 257 (app_ca_submit_unified, app_gap_decide, app_ca_reopen, stc_*, đăng nhập).
create or replace function pg_temp.va258(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare d text;
begin
  if position('(' in p_fn) > 0 then d := pg_get_functiondef(p_fn::regprocedure);
  else select pg_get_functiondef(p.oid) into strict d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn; end if;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 258: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===================== a6b.4 — khiếu nại đi theo dòng mới =====================
create table if not exists public.cv_kn_giu(
  id bigserial primary key,
  employee_id bigint not null,
  vai text not null check (vai in ('nghi', 'thay')),   -- người gửi là người nghỉ hay người làm thay
  work_date text not null, shift text not null,
  report_id bigint,                                    -- phiếu của dòng cũ
  noi_dung text not null, gui_at text,
  thao_tac text,                                       -- vì sao dòng cũ không còn (đổi thành chuyển quán / đổi cơ sở / đổi lịch)
  created_at text, created_by bigint,
  resolved_by bigint, resolved_at text, resolve_note text);
revoke all on table public.cv_kn_giu from public, anon, authenticated;
revoke all on sequence public.cv_kn_giu_id_seq from public, anon, authenticated;
create index if not exists cv_kn_giu_emp on public.cv_kn_giu(employee_id, work_date);

-- chụp mọi khiếu nại trên các phiếu sắp đổi
create or replace function public.app__kn258_lay(p_reports bigint[]) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(x order by x ->> 'cover', x ->> 'vai'), '[]'::jsonb) from (
    select jsonb_build_object('emp', c.absent_id, 'vai', 'nghi', 'text', c.complaint_absent, 'at', c.complaint_absent_at, 'cover', c.id, 'report', c.report_id,
             'rb', c.resolved_by, 'ra', c.resolved_at, 'rn', c.resolve_note) x
      from public.shift_covers c where c.report_id = any(p_reports) and c.complaint_absent is not null and c.absent_id is not null
    union all
    select jsonb_build_object('emp', c.helper_id, 'vai', 'thay', 'text', c.complaint_helper, 'at', c.complaint_helper_at, 'cover', c.id, 'report', c.report_id,
             'rb', c.resolved_by, 'ra', c.resolved_at, 'rn', c.resolve_note)
      from public.shift_covers c where c.report_id = any(p_reports) and c.complaint_helper is not null and c.helper_id is not null) z $f$;

-- đặt lại khiếu nại sau khi đổi: dòng của chính người gửi (cùng ngày, cùng ca, cùng vai) → gắn vào đó; không còn dòng → cv_kn_giu
create or replace function public.app__kn258_dat(p_kn jsonb, p_why text) returns void language plpgsql security definer set search_path to 'public' as $f$
declare x jsonb; emp bigint; v_vai text; tx text; d text; s text; kid bigint; k public.shift_covers; ra text;
begin
  for x in select z from jsonb_array_elements(coalesce(p_kn, '[]'::jsonb)) z loop
    emp := (x ->> 'emp')::bigint; v_vai := x ->> 'vai'; tx := x ->> 'text'; ra := x ->> 'ra';
    -- dòng cũ còn lại mà không còn là của người gửi: bỏ chữ khiếu nại khỏi dòng đó (đã chuyển đi)
    if v_vai = 'nghi' then
      update public.shift_covers set complaint_absent = null, complaint_absent_at = null where id = (x ->> 'cover')::bigint and absent_id is distinct from emp and complaint_absent = tx;
    else
      update public.shift_covers set complaint_helper = null, complaint_helper_at = null where id = (x ->> 'cover')::bigint and helper_id is distinct from emp and complaint_helper = tx;
    end if;
    select work_date, shift into d, s from public.shift_reports where id = (x ->> 'report')::bigint;
    kid := null;
    select k2.id into kid from public.shift_covers k2 join public.shift_reports r on r.id = k2.report_id
     where r.work_date = d and r.shift = s and case when v_vai = 'nghi' then k2.absent_id = emp else k2.helper_id = emp end
     order by (k2.id = (x ->> 'cover')::bigint) desc, (case when v_vai = 'nghi' then k2.complaint_absent else k2.complaint_helper end = tx) desc nulls last, k2.id limit 1;
    if kid is not null then
      select * into k from public.shift_covers where id = kid;
      if (v_vai = 'nghi' and position(tx in coalesce(k.complaint_absent, '')) > 0) or (v_vai = 'thay' and position(tx in coalesce(k.complaint_helper, '')) > 0) then continue; end if;   -- đã có (dòng cũ đã dọn ở trên)
      if v_vai = 'nghi' then
        update public.shift_covers set complaint_absent = case when complaint_absent is null then tx else complaint_absent || E'\n' || tx end,
               complaint_absent_at = greatest(coalesce(complaint_absent_at, ''), coalesce(x ->> 'at', '')),
               resolved_by = case when ra is null then null when complaint_absent is null and complaint_helper is null and resolved_at is null then (x ->> 'rb')::bigint else resolved_by end,
               resolved_at = case when ra is null then null when complaint_absent is null and complaint_helper is null and resolved_at is null then ra else resolved_at end,
               resolve_note = case when ra is null then resolve_note when complaint_absent is null and complaint_helper is null and resolved_at is null then x ->> 'rn' else resolve_note end
         where id = kid;
      else
        update public.shift_covers set complaint_helper = case when complaint_helper is null then tx else complaint_helper || E'\n' || tx end,
               complaint_helper_at = greatest(coalesce(complaint_helper_at, ''), coalesce(x ->> 'at', '')),
               resolved_by = case when ra is null then null when complaint_absent is null and complaint_helper is null and resolved_at is null then (x ->> 'rb')::bigint else resolved_by end,
               resolved_at = case when ra is null then null when complaint_absent is null and complaint_helper is null and resolved_at is null then ra else resolved_at end,
               resolve_note = case when ra is null then resolve_note when complaint_absent is null and complaint_helper is null and resolved_at is null then x ->> 'rn' else resolve_note end
         where id = kid;
      end if;
    elsif not exists (select 1 from public.cv_kn_giu g where g.employee_id = emp and g.vai = v_vai and g.work_date = d and g.shift = s and g.noi_dung = tx) then
      insert into public.cv_kn_giu(employee_id, vai, work_date, shift, report_id, noi_dung, gui_at, thao_tac, created_at, created_by, resolved_by, resolved_at, resolve_note)
      values (emp, v_vai, d, s, (x ->> 'report')::bigint, tx, x ->> 'at', p_why, public.vn_now_text(), (public.app_account()).id, (x ->> 'rb')::bigint, ra, x ->> 'rn');
    end if;
  end loop;
end $f$;
revoke all on function public.app__kn258_lay(bigint[]), public.app__kn258_dat(jsonb, text) from public, anon, authenticated;

-- ba thao tác đổi dòng: chụp trước, đặt lại sau
select pg_temp.va258('app_cv_bo_dong_chuyen', 'declare a public.accounts; c public.shift_covers; r public.shift_reports;', 'declare a public.accounts; c public.shift_covers; r public.shift_reports; kn258 jsonb;');
select pg_temp.va258('app_cv_bo_dong_chuyen', E'  if c.helper_id is not null and public.app__cv_con_thay(c.report_id, c.helper_id, c.x2)\n',
  E'  kn258 := public.app__kn258_lay(array[c.report_id]);   -- tệp 258\n  if c.helper_id is not null and public.app__cv_con_thay(c.report_id, c.helper_id, c.x2)\n');
select pg_temp.va258('app_cv_bo_dong_chuyen', E'  perform public.app_log(''bo_dong_nghi_chuyen_quan''', E'  perform public.app__kn258_dat(kn258, ''Đổi thành chuyển quán'');   -- tệp 258\n  perform public.app_log(''bo_dong_nghi_chuyen_quan''');

select pg_temp.va258('app_cv_doi_co_so', 'declare fa boolean := false;', 'declare kn258 jsonb; fa boolean := false;');
select pg_temp.va258('app_cv_doi_co_so', E'  bf := jsonb_build_object(''tru_cu'', tru,', E'  kn258 := public.app__kn258_lay(array[p_report_a, p_report_c]);   -- tệp 258\n  bf := jsonb_build_object(''tru_cu'', tru,');
select pg_temp.va258('app_cv_doi_co_so', E'  perform public.app_log(''doi_co_so_giu_trang_thai''', E'  perform public.app__kn258_dat(kn258, ''Đổi cơ sở'');   -- tệp 258\n  perform public.app_log(''doi_co_so_giu_trang_thai''');

select pg_temp.va258('app_cv_doi_lich', 'declare fa boolean := false;', 'declare kn258 jsonb; fa boolean := false;');
select pg_temp.va258('app_cv_doi_lich', E'  bf := jsonb_build_object(\n    ''lich''', E'  kn258 := public.app__kn258_lay(array[p_report_a, p_report_c]);   -- tệp 258\n  bf := jsonb_build_object(\n    ''lich''');
select pg_temp.va258('app_cv_doi_lich', E'  perform public.app_log(''doi_lich_nho_thay''', E'  perform public.app__kn258_dat(kn258, ''Đổi lịch'');   -- tệp 258\n  perform public.app_log(''doi_lich_nho_thay''');

-- Công của tôi: khiếu nại giữ lại + khiếu nại trên dòng của ca chưa duyệt lại
create or replace function public.app__kn258_mine(p_emp bigint, p_from text, p_to text) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(z order by z ->> 'date' desc), '[]'::jsonb) from (
    select jsonb_build_object('date', g.work_date, 'shift', g.shift, 'branch', (select coalesce(b.display_code, b.code) from public.shift_reports r join public.branches b on b.id = r.branch_id where r.id = g.report_id),
             'text', g.noi_dung, 'why', g.thao_tac, 'state', case when g.resolved_at is null then 'cho' else 'xong' end, 'note', g.resolve_note) z
      from public.cv_kn_giu g where g.employee_id = p_emp and g.work_date between p_from and p_to
    union all
    select jsonb_build_object('date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code),
             'text', case when c.absent_id = p_emp then c.complaint_absent else c.complaint_helper end, 'why', 'Ca đang được duyệt lại', 'state', 'cho', 'note', null)
      from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
     where r.work_date between p_from and p_to
       and ((c.absent_id = p_emp and c.complaint_absent is not null) or (c.helper_id = p_emp and c.complaint_helper is not null))
       and not exists (select 1 from public.shift_cover_reviews v where v.report_id = c.report_id and v.ok_at is not null)) q $f$;
revoke all on function public.app__kn258_mine(bigint, text, text) from public, anon, authenticated;
select pg_temp.va258('app_cong_mine', E'    ''covers'', coalesce((select jsonb_agg(public.app__cong_mine_loc(',
  E'    ''kn_khac'', public.app__kn258_mine(a.employee_id, f, t),   -- tệp 258\n    ''covers'', coalesce((select jsonb_agg(public.app__cong_mine_loc(');

-- Chờ duyệt: đếm + liệt kê khiếu nại giữ lại
create or replace function public.app__kn258_cho() returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', -g.id, 'branch', coalesce((select coalesce(b.display_code, b.code) from public.shift_reports r join public.branches b on b.id = r.branch_id where r.id = g.report_id), ''),
           'date', g.work_date, 'shift', g.shift, 'text', 'Khiếu nại (' || coalesce(g.thao_tac, 'dòng đã đổi') || '): ' || g.noi_dung,
           'by', (select e.code || ' – ' || e.name from public.employees e where e.id = g.employee_id),
           'amount', null, 'link', '#/quan-ly/bao-cao?tab=bang-cong&thang=' || left(g.work_date, 7)) order by g.work_date, g.id), '[]'::jsonb)
    from public.cv_kn_giu g where g.resolved_at is null $f$;
revoke all on function public.app__kn258_cho() from public, anon, authenticated;
select pg_temp.va258('app_duyet_cho', E'     where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null)), ''[]''));',
  E'     where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null)), ''[]'') || public.app__kn258_cho());   -- tệp 258');
select pg_temp.va258('app__duyet_counts', E'''kn'',   (select count(*) from public.shift_covers c where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null))',
  E'''kn'',   (select count(*) from public.shift_covers c where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null)) + (select count(*) from public.cv_kn_giu g where g.resolved_at is null)');

-- Bảng công: danh sách khiếu nại giữ lại của tháng + nút Đã xem (cùng quyền với Xử lý khiếu nại)
create or replace function public.app_kn258_list(p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts;
begin
  a := public.app__need(null);
  if not public.app__cv_classify_can() then return '[]'::jsonb; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'date', g.work_date, 'shift', g.shift,
            'branch', (select coalesce(b.display_code, b.code) from public.shift_reports r join public.branches b on b.id = r.branch_id where r.id = g.report_id),
            'who', (select e.code || ' – ' || e.name from public.employees e where e.id = g.employee_id), 'vai', g.vai, 'text', g.noi_dung, 'why', g.thao_tac,
            'resolved_at', g.resolved_at, 'resolve_note', g.resolve_note, 'resolved_by_name', public.app__acc_name(g.resolved_by)) order by g.resolved_at nulls first, g.work_date, g.id)
    from public.cv_kn_giu g where left(g.work_date, 7) = p_month), '[]'::jsonb);
end $f$;
create or replace function public.app_kn258_xong(p_id bigint, p_note text) returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts; g public.cv_kn_giu;
begin
  a := public.app__need(null);
  if not public.app__cv_classify_can() then raise exception 'Chỉ Quản lý tổng / Chủ xử lý khiếu nại.'; end if;
  select * into g from public.cv_kn_giu where id = p_id for update;
  if g.id is null then raise exception 'Không tìm thấy.'; end if;
  perform public.app__cua_minh_need(g.employee_id);
  update public.cv_kn_giu set resolved_by = a.id, resolved_at = public.vn_now_text(), resolve_note = nullif(trim(coalesce(p_note, '')), '') where id = p_id;
  perform public.app__notify_emp(g.employee_id, 'Đã xem khiếu nại ca ' || g.shift || ' ' || to_char(g.work_date::date, 'DD/MM'),
    coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Đã xem') || E'\nNgười xem: ' || public.app__acc_name(a.id), '/cua-toi/cong');
  perform public.app_log('xu_ly_khieu_nai_giu', 'id=' || p_id || ' nv=' || g.employee_id);
end $f$;
revoke all on function public.app_kn258_list(text), public.app_kn258_xong(bigint, text) from public, anon;
grant execute on function public.app_kn258_list(text), public.app_kn258_xong(bigint, text) to authenticated;

-- ===================== a6.17 — sửa / bỏ phạt khi xử lý khiếu nại =====================
create or replace function public.app_cv_resolve(p_cover bigint, p_x2 boolean, p_deduct numeric, p_note text, p_fine bigint)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts; c public.shift_covers; r public.shift_reports; t text; f0 bigint;
begin
  a := public.app__need(null);
  if not public.app__cv_classify_can() then raise exception 'Chỉ Quản lý tổng / Chủ xử lý khiếu nại.'; end if;
  select * into c from public.shift_covers where id = p_cover for update;
  if c.id is null then raise exception 'Không tìm thấy.'; end if;
  select * into r from public.shift_reports where id = c.report_id;
  perform public.app__luong_chan(r.work_date); perform public.app__cua_minh_need(c.absent_id);
  if p_deduct is not null and (p_deduct < 0 or p_deduct > 24) then raise exception 'Số giờ trừ không hợp lệ.'; end if;
  f0 := coalesce(c.fine, 0);
  if p_fine is not null and p_fine <> f0 then
    if p_fine not in (0, public.app__cv_fine()) then raise exception 'Tiền phạt chỉ là 0đ hoặc %đ.', replace(to_char(public.app__cv_fine(), 'FM999G999G999'), ',', '.'); end if;
    if c.absent_id is null or c.reason <> 'bo_ca' then raise exception 'Chỉ dòng "Bỏ ca" mới có phạt.'; end if;
    if p_fine > 0 and exists (select 1 from public.shift_covers k where k.report_id = c.report_id and k.absent_id = c.absent_id and k.id <> c.id and coalesce(k.fine, 0) > 0) then
      raise exception 'Người này đã bị phạt ở dòng khác của ca này.'; end if;
  end if;
  update public.shift_covers set x2 = coalesce(p_x2, x2) and (helper_id is not null or helper_name is not null), deduct_hours = coalesce(p_deduct, deduct_hours),
         fine = coalesce(p_fine, fine),
         resolved_by = a.id, resolved_at = public.vn_now_text(), resolve_note = nullif(trim(coalesce(p_note, '')), '') where id = p_cover;
  select * into c from public.shift_covers where id = p_cover;
  t := public.app__ca_title(r) || E'\nĐã xem khiếu nại: ' || coalesce(c.resolve_note, 'giữ nguyên / đã sửa') || E'\nNgười xem: ' || public.app__acc_name(a.id);
  if c.absent_id is not null then perform public.app__notify_emp(c.absent_id, 'Nghỉ ca: trừ ' || c.deduct_hours || ' giờ'
       || case when coalesce(c.fine, 0) > 0 then ', phạt ' || replace(to_char(c.fine, 'FM999G999G999'), ',', '.') || 'đ' when f0 > 0 then ', đã bỏ phạt' else '' end || ' (đã xem khiếu nại)', t, '/cua-toi/cong'); end if;
  if c.helper_id is not null then perform public.app__notify_emp(c.helper_id, 'Làm thay ca: ' || case when c.x2 then 'x2 lương' else 'lương thường' end || ' (đã xem khiếu nại)', t, '/cua-toi/cong'); end if;
  perform public.app_log('xu_ly_khieu_nai_lam_thay', 'cover=' || p_cover || case when coalesce(c.fine, 0) <> f0 then ' phat=' || f0 || '->' || coalesce(c.fine, 0) else '' end);
end $f$;
-- bản 4 ô cũ (web đang chạy) gọi bản mới, không đổi phạt
create or replace function public.app_cv_resolve(p_cover bigint, p_x2 boolean, p_deduct numeric, p_note text)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin perform public.app_cv_resolve(p_cover, p_x2, p_deduct, p_note, null::bigint); end $f$;
revoke all on function public.app_cv_resolve(bigint, boolean, numeric, text, bigint), public.app_cv_resolve(bigint, boolean, numeric, text) from public, anon;
grant execute on function public.app_cv_resolve(bigint, boolean, numeric, text, bigint), public.app_cv_resolve(bigint, boolean, numeric, text) to authenticated;
-- Lưu / duyệt lại ca: dòng Bỏ ca đã xử lý khiếu nại giữ số phạt đã quyết (trước luôn đặt lại 200.000đ)
select pg_temp.va258('app__cv_write(bigint,jsonb,boolean)', 'case when rs = ''bo_ca'' and dau then public.app__cv_fine() else 0 end) returning id into kid;',
  'case when rs = ''bo_ca'' and dau then coalesce((select (z ->> ''fine'')::bigint from jsonb_array_elements(coalesce(cuh, ''[]'')) z where z ->> ''resolved_by'' is not null and (z ->> ''absent_id'')::bigint = ab and z ->> ''reason'' = ''bo_ca'' and coalesce((z ->> ''fine'')::bigint, -1) in (0, public.app__cv_fine()) order by coalesce((z ->> ''fine'')::bigint, 0) desc limit 1), public.app__cv_fine()) else 0 end) returning id into kid;   -- tệp 258');

-- ===================== a8.14 — người dạy không phải Cấp 1 cũng chờ kiểm tra =====================
select pg_temp.va258('app_dt_mark', E'  cap1 := not checker and exists (select 1 from public.employees e where e.id = a.employee_id and e.rank = ''Cấp 1'');',
  E'  cap1 := not checker and not coalesce(a.system_role in (''chu'', ''ql_tong'', ''ql''), false)   -- tệp 258: mọi người dạy không phải HD chính / PTC / Quản lý (Cấp 1, Thử việc, Kế toán, chưa xếp cấp…)\n          and not exists (select 1 from public.employees e where e.id = a.employee_id and e.rank = ''Quản lý'');');

-- ===================== a7.12 — kho ảnh: chỉ người của cơ sở đó, QLT, Chủ tải thêm =====================
-- ảnh Fabi của ca đã gửi (quyền đối soát)
select pg_temp.va258('app__storage_ca_upload', 'where r.id = rid and r.status = ''hoan_thanh'' and not public.app__fin_locked(r.branch_id, r.work_date)) then',
  'where r.id = rid and r.status = ''hoan_thanh'' and not public.app__fin_locked(r.branch_id, r.work_date) and coalesce(public.app__tep_quan_minh(r.branch_id, r.work_date), false)) then   -- tệp 258');
-- ảnh nhận hàng: trang Hàng hoá (gh) + đường cũ nhan<id>/<tệp>
select pg_temp.va258('app__storage_hd_upload', 'and public.app__gh_branch_ok(i.branch_id, case when i.state = ''dang_chuyen'' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end)',
  'and public.app__gh_branch_ok(i.branch_id, case when i.state = ''dang_chuyen'' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end) and coalesce(public.app__tep_quan_minh(i.branch_id, case when i.state = ''dang_chuyen'' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end), false) /* tệp 258 */');
-- ảnh nhận hàng trong phiếu ca: quyền đối soát chỉ ở cơ sở của mình; người đang giữ phần nhận hàng giữ như cũ
select pg_temp.va258('app__storage_hd_upload', E'        and (public.app_can(''doi_soat'')\n          or (pt.claimed_by = a.id and pt.done_at is null))',
  E'        and ((public.app_can(''doi_soat'') and coalesce(public.app__tep_quan_minh(i.branch_id, r.work_date), false))   -- tệp 258\n          or (pt.claimed_by = a.id and pt.done_at is null))');
-- ảnh giao bù
select pg_temp.va258('app__storage_gb_upload', '     and public.app__gh_bu_branch_ok((regexp_match(p_name, ''^gb([0-9]+)/''))[1]::bigint)',
  '     and public.app__gh_bu_branch_ok((regexp_match(p_name, ''^gb([0-9]+)/''))[1]::bigint)
     and coalesce(public.app__tep_quan_minh((regexp_match(p_name, ''^gb([0-9]+)/''))[1]::bigint, public.app__nh_today()), false)   -- tệp 258');

insert into public.app_migrations(file) values ('258_vua_dot2_luong.sql') on conflict (file) do nothing;

  $m258$;
  t2 := clock_timestamp();
  foreach t in array ds loop execute format($q$insert into _so258 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  for t in select distinct left(work_date, 7) from public.shift_reports loop
    begin insert into _ng258 select 2, t, r ->> 'employee_id', (r ->> 'hours')::numeric, (r ->> 'x2_hours')::numeric, (r ->> 'deduct_hours')::numeric, (r ->> 'fine')::numeric, (r ->> 'absent')::numeric from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r;
    exception when others then insert into _so258 values (2, 'bảng công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  select count(*), string_agg(coalesce(a.b, b.b) || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(b.so, '-'), E'\n') into n, kq from (select * from _so258 where lan = 1) a full join (select * from _so258 where lan = 2) b on b.b = a.b where a.so is distinct from b.so;
  select count(*), string_agg(format('%s nv#%s giờ %s→%s x2 %s→%s trừ %s→%s phạt %s→%s nghỉ %s→%s', coalesce(a.thang, b.thang), coalesce(a.emp, b.emp), a.gio, b.gio, a.x2, b.x2, a.tru, b.tru, a.phat, b.phat, a.nghi, b.nghi), E'\n') into nn, ng
    from (select * from _ng258 where lan = 1) a full join (select * from _ng258 where lan = 2) b on b.thang = a.thang and b.emp = a.emp
   where (a.gio, a.x2, a.tru, a.phat, a.nghi) is distinct from (b.gio, b.x2, b.tru, b.phat, b.nghi);
  raise exception 'REPORT>> người × tháng so: % · đổi (phải 0): % % · bảng so % · đổi (phải 0): % % · khiếu nại đang mở: % · dòng Bỏ ca có phạt: % · mục đào tạo đang chờ kiểm tra: % · đọc số % ms · nạp tệp % ms',
    (select count(*) from _ng258 where lan = 1), nn, coalesce(E'\n' || ng, ''), (select count(*) from _so258 where lan = 1), n, coalesce(E'\n' || kq, ''),
    (select count(*) from public.shift_covers where resolved_at is null and (complaint_absent is not null or complaint_helper is not null)),
    (select count(*) from public.shift_covers where reason = 'bo_ca' and coalesce(fine, 0) > 0), (select count(*) from public.training_marks where cho_kiem_tra),
    round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000);
end $thu258$;
