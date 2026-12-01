-- CHẠY THỬ tệp 239 trên máy chủ thật: nạp nguyên tệp rồi so quyền xem của từng tài khoản (chỉ MÃ SỐ, không tên) trước – sau.
-- Kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC hết. Sinh từ supabase/239_quyen_dang_nhap.sql (sửa tệp đó thì sinh lại). Chạy NGOÀI giờ giao ca: trong lúc chạy bảng nhân viên / tài khoản bị giữ khoá.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $t239$
declare x record; y record; k text; ngay_z text := left(public.vn_now_text(), 10); ngay_a text := to_char(public.vn_now()::date - 7, 'YYYY-MM-DD'); kq text := ''; n int; t text; t0 timestamptz := clock_timestamp();
begin
  create temp table _so239(lan int, acc bigint, vai text, ham text, kq text) on commit drop;
  for x in select a.id, a.auth_user_id u, a.system_role from public.accounts a left join public.employees e on e.id = a.employee_id where coalesce(a.locked, 0) = 0 and a.auth_user_id is not null and (a.employee_id is null or e.status = 'Đang làm') and (a.system_role in ('chu', 'ql_tong', 'ql', 'ke_toan') or a.id in (select q.id from public.accounts q where q.system_role = 'nv' and q.locked = 0 and q.auth_user_id is not null order by q.id limit 2)) order by a.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', x.u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', x.u::text, true);
    for y in select h || coalesce(' cs' || b, '') ten, replace(h, '$b', coalesce(b::text, '')) q, b from (
        select h, null::bigint b from unnest(array['app_tc_list(null,$a,$z)', 'app_ds_todo(null)', 'app_ca_overview($z)', 'app_ca_day($z)', 'app_ca_kt_wait()', 'app_ca_loans_open()', 'app_ca_debt_marks($z)', 'app_fabi_list($a,$z)', 'app_kt_accounts()', 'app_cong_mine($m)']) h
        union all select h, b.id from unnest(array['app_cn_book($b)', 'app_fund_branch($b,$m)', 'app_stc_month($b,$m)']) h cross join public.branches b where b.status = 'Đang hoạt động'
        union all select 'app_ca_get(' || r.id || ')', null from (select distinct on (branch_id) id, branch_id from public.shift_reports where status = 'hoan_thanh' order by branch_id, work_date desc) r) z loop
      begin execute 'select md5(public.' || replace(replace(replace(y.q, '$a', quote_literal(ngay_a)), '$z', quote_literal(ngay_z)), '$m', quote_literal(left(ngay_z, 7))) || '::text)' into k; k := 'ĐƯỢC ' || k;
      exception when others then k := 'CHẶN ' || left(sqlerrm, 60); end;
      insert into _so239 values (1, x.id, x.system_role, y.ten, k);
    end loop;
  end loop;

  execute $tep239$
-- 239 — Phần 6: quyền và đăng nhập (anh Tiến chốt C2, C3, C32, C33, C46).
-- Quản lý cơ sở chỉ xem / ghi tiền, nợ, quỹ, chênh lệch, trừ lương, đối soát của cơ sở ĐƯỢC GIAO (Bảng phân công, hoặc được giao ở Chốt tháng);
-- Chủ, Quản lý tổng, Kế toán như cũ. Không ai (trừ Chủ) đụng phạt / điểm / trừ lương của chính mình.
-- Gỡ quyền ghi thẳng bảng + thu hồi hàm web không gọi (KHÔNG xoá hàm). Mật khẩu tạm: máy chủ bắt đổi. Không đổi dữ liệu. Chạy lại không sao.

-- ============ 1. Cửa quyền theo cơ sở ============
create or replace function public.app__cs_ok(p_branch bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((public.app_account()).system_role, '') <> 'ql' or coalesce(public.app__stc_can(p_branch), false)
$$;
create or replace function public.app__cs_need(p_branch bigint) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.app__cs_ok(p_branch) then raise exception 'Bạn không được giao cơ sở này nên không xem / sửa tiền và đối soát của cơ sở này được.'; end if;
end $$;
create or replace function public.app__cs_phieu(p_report bigint, p_kt boolean default false) returns void
language plpgsql stable security definer set search_path = public as $$
declare b bigint;
begin
  if p_kt and coalesce(public.app_can('ke_toan'), false) then return; end if;   -- quyền Kế toán: như cũ
  select branch_id into b from public.shift_reports where id = p_report;
  if found then perform public.app__cs_need(b); end if;   -- không thấy phiếu: để hàm gốc tự báo
end $$;

create or replace function public.app__tc_can(p_branch bigint) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account();   -- tệp 239: quản lý chỉ cơ sở được giao
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then return false; end if;
  return (coalesce(public.app_can('doi_soat'), false) and public.app__cs_ok(p_branch)) or coalesce(public.app__fin_can(p_branch), false);
end $$;

-- ============ 2. Của chính mình / của cấp trên ============
create or replace function public.app__cua_minh(p_emp bigint) returns text
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account(); r text;
begin
  if a.id is null or a.system_role = 'chu' or p_emp is null then return null; end if;
  if a.employee_id = p_emp then return 'Không tự sửa / xoá / miễn khoản phạt, điểm, trừ lương của chính mình được — nhờ Chủ.'; end if;
  select case when bool_or(system_role = 'chu') then 'chu' when bool_or(system_role = 'ql_tong') then 'ql_tong' when bool_or(system_role = 'ql') then 'ql' end into r
    from public.accounts where employee_id = p_emp;
  if r in ('chu', 'ql_tong') then return 'Khoản của Chủ / Quản lý tổng: chỉ Chủ sửa, xoá, miễn được.'; end if;
  if r = 'ql' and coalesce(a.system_role, '') <> 'ql_tong' then return 'Khoản của quản lý cơ sở: chỉ Quản lý tổng hoặc Chủ sửa, xoá, miễn được.'; end if;
  return null;
end $$;
create or replace function public.app__cua_minh_need(p_emp bigint) returns void
language plpgsql stable security definer set search_path = public as $$
declare t text := public.app__cua_minh(p_emp);
begin if t is not null then raise exception '%', t; end if; end $$;
-- web: danh sách nhân viên mà người đang đăng nhập không được đụng khoản phạt / điểm / trừ lương (để ẩn nút)
create or replace function public.app_khoa_minh() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(distinct x.employee_id), '[]'::jsonb) from public.accounts x
   where x.employee_id is not null and (x.id = (public.app_account()).id or x.system_role in ('ql', 'ql_tong', 'chu')) and public.app__cua_minh(x.employee_id) is not null
$$;

-- ============ 3. Xem phiếu ca: nhân viên không thuộc quán / ca (và quản lý không được giao, không làm ca) ============
create or replace function public.app__ca_get_loc(o jsonb, a public.accounts, r public.shift_reports) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce(a.system_role, '') in ('chu', 'ql_tong') or coalesce(public.app__stc_can(r.branch_id), false) then return o; end if;
  if a.id in (coalesce(r.created_by, -1), coalesce(r.completed_by, -1))
     or exists (select 1 from public.shift_report_parts p where p.report_id = r.id and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1)))
     or exists (select 1 from jsonb_array_elements(coalesce(o -> 'staff', '[]')) s where (s ->> 'employee_id')::bigint = a.employee_id)
     or (a.system_role is distinct from 'ql' and exists (select 1 from public.employee_branches b where b.employee_id = a.employee_id and b.branch_id = r.branch_id)) then return o; end if;
  o := o || jsonb_build_object('an_bot', true,
    'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),
    'open_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'open_debts') d), '[]'),
    'recon_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'recon_debts') d), '[]'));
  if r.status = 'hoan_thanh' then   -- phiếu đang chốt: giữ các dòng của phiếu để không lưu đè mất
    o := o || jsonb_build_object(
      'debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'debts') d), '[]'),
      'staff', coalesce((select jsonb_agg(s || '{"pay_cash":0,"cash_paid":0}') from jsonb_array_elements(o -> 'staff') s), '[]'),
      'moves', coalesce((select jsonb_agg(m) from jsonb_array_elements(o -> 'moves') m where coalesce(m ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
      'move_notes', coalesce((select jsonb_agg(m) from jsonb_array_elements(case when jsonb_typeof(o -> 'move_notes') = 'array' then o -> 'move_notes' else '[]' end) m where coalesce(m ->> 'note', '') || coalesce(m -> 'before' ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
      'results', coalesce((select jsonb_object_agg(k, v || '{"reason":null}') from jsonb_each(o -> 'results') e(k, v)), '{}'));
  end if;
  return o;
end $$;
create or replace function public.app__ca_day_loc(o jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(case when public.app__cs_ok((x ->> 'branch_id')::bigint) then x else x || '{"opening":null,"pos_cash":null,"moves_cash":null,"debt_cash":null,"rut_giao_ca":null,"last_counted":null,"has_debt":null,"counted":null,"note":null,"done_by":null,"done_at":null}' end order by n), '[]')
    from jsonb_array_elements(coalesce(o, '[]')) with ordinality t(x, n)
$$;
create or replace function public.app__cong_mine_loc(o jsonb, p_emp bigint) returns jsonb   -- bỏ phạt / khiếu nại của NGƯỜI KHÁC
language sql immutable set search_path = public as $$
  select case when (o ->> 'absent_id')::bigint = p_emp then o || '{"complaint_helper":null,"complaint_helper_at":null}'
              else o || '{"fine":0,"complaint_absent":null,"complaint_absent_at":null}' end
$$;

-- ============ 4. Vá các hàm đang chạy (thay chuỗi, giữ mọi bản vá khác) ============
create or replace function pg_temp.va(p_name text, p_old text, p_new text) returns void language plpgsql as $$
declare f record; d text; n int := 0;
begin
  for f in select oid from pg_proc where pronamespace = 'public'::regnamespace and proname = p_name loop
    n := n + 1; d := pg_get_functiondef(f.oid);
    continue when position(p_new in d) > 0;
    if position(p_old in d) = 0 then raise exception '239: hàm % khác bản đã biết (thiếu: %)', p_name, p_old; end if;
    d := overlay(d placing p_new from position(p_old in d) for length(p_old));
    execute d;
  end loop;
  if n = 0 then raise exception '239: thiếu hàm %', p_name; end if;
end $$;
do $va$
declare k text; f record; d text; o text;
begin
  foreach k in array array['app_ca_auto_locks','app_ca_check','app_ca_item_reopen','app_ca_recon','app_ca_recon_direct','app_ca_recon_handover_save','app_ca_recon_save','app_ca_recon_work',
                           'app_ca_result_set','app_ca_result_clear','app_fabi_for_report','app_ca_money','app_ca_cash_mode'] loop
    perform pg_temp.va(k, 'app__need(''doi_soat'');', 'app__need(''doi_soat''); perform public.app__cs_phieu(p_id);');
  end loop;
  foreach k in array array['app_ca_recon_debt_collect','app_ca_recon_debt_uncollect','app_ca_recon_debt_set','app_ca_recon_debt_remove'] loop
    perform pg_temp.va(k, 'app__need(''doi_soat'');', 'app__need(''doi_soat''); perform public.app__cs_phieu(p_report);');
  end loop;
  perform pg_temp.va('app_cv_get', '''ok_note'', rv.ok_note);', '''ok_note'', rv.ok_note) || case when public.app__cs_ok(r.branch_id) then ''{}''::jsonb else ''{"rows":[]}''::jsonb end;');   -- phạt / giờ trừ / x2 của cơ sở không được giao
  perform pg_temp.va('app_ca_day_save', 'app__need(''doi_soat'');', 'app__need(''doi_soat''); perform public.app__cs_need(p_branch);');
  perform pg_temp.va('app_ca_bank_outs', 'm := public.app__ca_money(p_id);', 'perform public.app__cs_phieu(p_id, true); m := public.app__ca_money(p_id);');
  perform pg_temp.va('app_kt_bank_get', 'return public.app__kt_bank_json(r);', 'perform public.app__cs_phieu(p_report, true); return public.app__kt_bank_json(r);');
  perform pg_temp.va('app_kt_accounts', 'on b.id = k.branch_id), ''[]'')', 'on b.id = k.branch_id where public.app_can(''ke_toan'') or public.app__cs_ok(k.branch_id)), ''[]'')');
  perform pg_temp.va('app_fabi_list', 'where f.work_date between p_from and p_to)', 'where f.work_date between p_from and p_to and (public.app_can(''ke_toan'') or public.app__cs_ok(f.branch_id)))');
  perform pg_temp.va('app_fabi_list', 'where r.work_date between p_from and p_to and public.app__ca_chain(r.shift)', 'where r.work_date between p_from and p_to and (public.app_can(''ke_toan'') or public.app__cs_ok(r.branch_id)) and public.app__ca_chain(r.shift)');
  perform pg_temp.va('app_ca_kt_wait', 'return public.app__ca_kt_list(to_char(public.vn_now()::date - 45, ''YYYY-MM-DD''), to_char(public.vn_now()::date, ''YYYY-MM-DD''));',
    'return (select coalesce(jsonb_agg(x order by n), ''[]'') from jsonb_array_elements(public.app__ca_kt_list(to_char(public.vn_now()::date - 45, ''YYYY-MM-DD''), to_char(public.vn_now()::date, ''YYYY-MM-DD''))) with ordinality t(x, n) where public.app_can(''ke_toan'') or public.app__cs_ok((x ->> ''branch_id'')::bigint));');
  perform pg_temp.va('app_ca_loans_open', 'where d.kind = ''muon'' and d.closed_at is null)', 'where d.kind = ''muon'' and d.closed_at is null and public.app__cs_ok(d.branch_id))');
  perform pg_temp.va('app_ca_debt_marks', 'where r.work_date = p_date) q', 'where r.work_date = p_date and public.app__cs_ok(r.branch_id)) q');
  perform pg_temp.va('app_ca_day', 'return out;', 'return public.app__ca_day_loc(out);');
  perform pg_temp.va('app_ca_overview', 'case when r.status = ''hoan_thanh'' and ds then', 'case when r.status = ''hoan_thanh'' and ds and public.app__cs_ok(b.id) then');
  perform pg_temp.va('app_ca_overview', 'case when r.id is not null and ds then', 'case when r.id is not null and ds and public.app__cs_ok(b.id) then');
  perform pg_temp.va('app_ca_overview', 'x.result = ''thieu''),', 'x.result = ''thieu'' and public.app__cs_ok(b.id)),');
  perform pg_temp.va('app_ca_overview', 'x.result = ''thua''),', 'x.result = ''thua'' and public.app__cs_ok(b.id)),');
  perform pg_temp.va('app_ka_all', 'where s.status <> ''huy''', 'where public.app__cs_ok(r.branch_id) and s.status <> ''huy''');
  perform pg_temp.va('app_ca_submit_unified', 'self_close := coalesce(public.app_can(''doi_soat''),false)', 'self_close := coalesce(public.app_can(''doi_soat''),false) and public.app__cs_ok(r.branch_id)');   -- quản lý làm ca ở quán không được giao: gửi như nhân viên
  perform pg_temp.va('app_ca_get', 'case when r.status = ''hoan_thanh'' and ds then', 'case when r.status = ''hoan_thanh'' and ds and public.app__cs_ok(r.branch_id) then');
  perform pg_temp.va('app_ca_get', 'return out;', 'return public.app__ca_get_loc(out, a, r);');
  perform pg_temp.va('app_cong_mine', 'jsonb_agg(public.app__cv_json(c) || jsonb_build_object(', 'jsonb_agg(public.app__cong_mine_loc(public.app__cv_json(c), a.employee_id) || jsonb_build_object(');
  -- nợ cùng cơ sở với phiếu
  perform pg_temp.va('app_ca_debt_collect', 'if p_kind is null then', 'if not exists (select 1 from public.shift_debts d join public.shift_reports r on r.id = p_report where d.id = p_debt and d.branch_id = r.branch_id) then raise exception ''Khoản nợ này không thuộc cơ sở của phiếu ca.''; end if;
  if p_kind is null then');
  -- C3
  perform pg_temp.va('app_ka_edit', 'a := public.app__tc_need(r.branch_id);', 'a := public.app__tc_need(r.branch_id); perform public.app__cua_minh_need(s.employee_id);');
  perform pg_temp.va('app_ka_delete', 'a := public.app__tc_need(r.branch_id);', 'a := public.app__tc_need(r.branch_id); perform public.app__cua_minh_need(s.employee_id);');
  perform pg_temp.va('app_tc_move_ka_undo', 'if exists (select 1 from public.shift_shortfalls x where', 'perform public.app__cua_minh_need(x.employee_id) from public.shift_shortfalls x where x.report_id = p_report and x.move_mkey = p_mkey and x.status <> ''huy'';
  if exists (select 1 from public.shift_shortfalls x where');
  foreach k in array array['app_dg_edit','app_dg_delete','app_dg_resolve'] loop
    perform pg_temp.va(k, 'if not public.app__dg_open(', 'perform public.app__cua_minh_need(m.employee_id);
  if not public.app__dg_open(');
  end loop;
  -- phân loại lại nghỉ / làm hộ: không tự bớt phạt, bớt giờ trừ của mình (Quản lý tổng)
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'app__cv_write' and p.pronargs = 3 loop
    d := pg_get_functiondef(f.oid); o := 'if coalesce(p_partial, false) then return; end if;';
    continue when position('app__cua_minh_need' in d) > 0;
    if position(o in d) = 0 then raise exception '239: app__cv_write khác bản đã biết'; end if;
    execute replace(d, o, 'perform public.app__cua_minh_need(c.ab) from (select (z ->> ''absent_id'')::bigint ab, sum(coalesce((z ->> ''fine'')::numeric, 0)) f, sum(coalesce((z ->> ''deduct_hours'')::numeric, 0)) g from jsonb_array_elements(coalesce(cuh, ''[]'')) z group by 1) c
   where c.ab is not null and (c.f > coalesce((select sum(coalesce(k.fine, 0)) from public.shift_covers k where k.report_id = p_id and k.absent_id = c.ab), 0)
      or c.g > coalesce((select sum(coalesce(k.deduct_hours, 0)) from public.shift_covers k where k.report_id = p_id and k.absent_id = c.ab), 0));   -- tệp 239
  ' || o);
  end loop;
  perform pg_temp.va('app_cv_resolve', 'perform public.app__luong_chan(r.work_date);', 'perform public.app__luong_chan(r.work_date); perform public.app__cua_minh_need(c.absent_id);');
end $va$;

-- ============ 5. Đăng nhập ============
do $$ begin
  -- hai tài khoản cùng tên: tài khoản riêng (không gắn hồ sơ nhân viên) được ưu tiên
  perform pg_temp.va('app_login_email', 'order by ac.employee_id nulls last limit 1', 'order by ac.employee_id nulls first limit 1');
end $$;
create or replace function public.app__emp_code_chan() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.accounts a where a.employee_id is null and a.login_name is not null and lower(btrim(a.login_name)) = lower(btrim(new.code))) then
    raise exception 'Mã nhân viên trùng tên đăng nhập của một tài khoản riêng — chọn mã khác.'; end if;
  return new;
end $$;
drop trigger if exists emp_code_chan_i on public.employees;
create trigger emp_code_chan_i before insert on public.employees for each row execute function public.app__emp_code_chan();
drop trigger if exists emp_code_chan_u on public.employees;
create trigger emp_code_chan_u before update of code on public.employees for each row when (old.code is distinct from new.code) execute function public.app__emp_code_chan();

-- Mật khẩu tạm: nhớ dấu của mật khẩu lúc cấp; chỉ bỏ "phải đổi" khi mật khẩu ở dịch vụ đăng nhập đã khác
create table if not exists public.account_temp_pw (account_id bigint primary key references public.accounts(id) on delete cascade, h text not null, at timestamptz not null default now());
alter table public.account_temp_pw enable row level security;
revoke all on public.account_temp_pw from public, anon, authenticated;
create or replace function public.app__pw_dau(p_uid uuid) returns text language plpgsql stable security definer set search_path = public as $$
declare h text;
begin
  select md5(to_jsonb(u) ->> 'encrypted_password') into h from auth.users u where u.id = p_uid; return h;
exception when others then return null;   -- không đọc được thì không chặn ai
end $$;
create or replace function public.app__pw_tam() returns trigger language plpgsql security definer set search_path = public as $$
declare h text;
begin
  if coalesce(new.must_change, 0) = 1 then
    h := public.app__pw_dau(new.auth_user_id);
    if h is not null then insert into public.account_temp_pw(account_id, h) values (new.id, h) on conflict (account_id) do update set h = excluded.h, at = now(); end if;
  else delete from public.account_temp_pw where account_id = new.id; end if;
  return null;
end $$;
drop trigger if exists acc_pw_tam on public.accounts;
create trigger acc_pw_tam after insert or update of must_change, password_set_at, auth_user_id on public.accounts for each row execute function public.app__pw_tam();
insert into public.account_temp_pw(account_id, h)
select a.id, public.app__pw_dau(a.auth_user_id) from public.accounts a where a.must_change = 1 and a.has_password = 1 and public.app__pw_dau(a.auth_user_id) is not null
on conflict (account_id) do nothing;
create or replace function public.app_password_changed() returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.accounts a join public.account_temp_pw t on t.account_id = a.id where a.auth_user_id = public.app__uid() and a.must_change = 1 and t.h = public.app__pw_dau(a.auth_user_id)) then
    raise exception 'Mật khẩu chưa đổi — hãy đặt mật khẩu mới khác mật khẩu tạm.'; end if;
  update public.accounts set must_change = 0, has_password = 1, password_set_at = public.vn_now_text(), password_set_by = id where auth_user_id = public.app__uid();
end $$;
-- người đang dùng mật khẩu tạm (đang có mật khẩu) — chỉ xét chính người đăng nhập, không xét người được "xem như"
create or replace function public.app__phai_doi_mk() returns boolean language plpgsql stable security definer set search_path = public as $$
declare a public.accounts;
begin
  a := public.app__real_account(); return coalesce(a.must_change = 1 and a.has_password = 1, false);
exception when others then return false;
end $$;
do $$ begin
  perform pg_temp.va('app__pre_request', 'if ro then perform', '-- tệp 239: mật khẩu tạm chỉ được đọc tài khoản của mình và đổi mật khẩu
  if coalesce(pg_catalog.current_setting(''request.path'', true), '''') !~ ''/rpc/app_(me|password_changed|touch_login|login_email)$'' and public.app__phai_doi_mk() then
    raise exception ''Bạn đang dùng mật khẩu tạm — hãy đổi mật khẩu trước khi dùng tiếp.''; end if;
  if ro then perform');
end $$;
-- kho ảnh không đi qua hàm chạy trước → chặn bằng luật riêng
drop policy if exists mk_tam_chan on storage.objects;
create policy mk_tam_chan on storage.objects as restrictive for all to authenticated using (not (select public.app__phai_doi_mk())) with check (not (select public.app__phai_doi_mk()));

-- nhật ký: người dùng gọi thẳng chỉ được ghi các thao tác web có ghi (hàm máy chủ gọi thì như cũ)
create or replace function public.app_log(p_action text, p_detail text default ''::text) returns void language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.app_staff() then return; end if;
  get diagnostics c = pg_context;
  if array_length(string_to_array(c, 'function '), 1) <= 2 and coalesce(p_action, '') not in ('xuat_du_lieu_zip', 'sua_chi_nhanh', 'them_chi_nhanh', 'sua_gio_order', 'sua_gio_order_tuan', 'them_lich_co_dinh') then
    raise exception 'Thao tác này không được tự ghi nhật ký.'; end if;
  insert into public.audit_log(account_id, action, detail) values ((public.app_account()).id, p_action, p_detail);
end $$;

-- ============ 6. Quyền bảng ============
do $$
declare t text; p record;
begin
  foreach t in array array['employees','employee_branches','employee_roles','employee_contacts','shifts','work_roles','staffing_history','role_permissions']
      || array(select relname::text from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r','p') and relname like 'evaluation\_%') loop
    execute format('revoke insert, update, delete, truncate on public.%I from public, anon, authenticated', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t and cmd in ('INSERT','UPDATE','DELETE') loop execute format('drop policy %I on public.%I', p.policyname, t); end loop;
  end loop;
  foreach t in array array['branches','branch_shifts','staffing_requirements','settings'] loop
    execute format('revoke delete, truncate on public.%I from public, anon, authenticated', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t and cmd = 'DELETE' loop execute format('drop policy %I on public.%I', p.policyname, t); end loop;
  end loop;
  foreach t in array array['gap_matches','gap_decisions','fund_transfers','pc_sched'] loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;
-- settings: web chỉ ghi order_open_dow / order_open_time / order_close_dow / order_close_time
drop policy if exists them on public.settings; drop policy if exists sua on public.settings;
create policy them on public.settings for insert to authenticated with check (key like 'order\_%' and ((select public.app_can('cai_gio_order')) or (select public.app_can('danh_gia'))));
create policy sua on public.settings for update to authenticated using (key like 'order\_%' and ((select public.app_can('cai_gio_order')) or (select public.app_can('danh_gia')))) with check (key like 'order\_%');

-- ============ 7. Hàm web không gọi: thu hồi quyền gọi (hàm vẫn còn, máy chủ gọi nội bộ vẫn chạy) ============
do $thu$
declare f record;
begin
  for f in select p.oid::regprocedure::text s from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any(regexp_split_to_array(btrim($ds$
    app_ca_auto_unlock app_ca_cash_mode app_ca_complete app_ca_debt_close app_ca_debt_kind app_ca_money
    app_ca_recon_apply app_ca_recon_debt app_ca_recon_debt_delete app_ca_recon_debt_remove app_ca_recon_debt_set app_ca_recon_debt_to_exchange
    app_ca_recon_debt_update app_ca_recon_finish app_ca_recon_photo_add app_ca_recon_photo_del app_ca_recon_reopen app_ca_report
    app_cn_debt_to_family app_dt_assign_board app_dt_assign_bulk app_dt_day_comment app_dt_day_confirm app_dt_list
    app_ext_kho app_ext_opening_set app_fund_day_set app_fund_opening_set app_fund_overview app_fund_transfer_delete
    app_fund_transfer_save app_gap_decide app_gap_decision_delete app_gap_list app_gap_match app_gap_match_delete
    app_gap_tl app_gio_buoi app_hd_for_report app_hd_photo_add app_hd_photo_del app_hd_receive
    app_import_begin app_import_employees app_import_finish app_import_rows app_import_tables app_ka_all
    app_ka_set_status app_kt_bank_get app_kt_bank_save app_kt_bank_week app_kt_invoice_delete app_kt_invoice_file_del
    app_kt_invoice_save app_kt_invoices app_loan_delete app_loan_pay app_loan_pay_delete app_loan_pay_save
    app_loan_save app_loans app_notify_tick app_order_form_import app_order_restore app_stc_finals
    app_stc_person_mark app_tc_bulk_cat app_tc_entry_delete app_tc_entry_save app_tc_move_edit app_tc_summary
    app_tc_to_loan app_viec_all app_viec_auto app_viec_delete app_viec_handover_close app_viec_meeting_delete
    app_viec_meeting_get app_viec_meeting_save app_viec_meetings app_viec_mine app_viec_pending app_viec_review
    app_viec_set_topic app_viec_update
  $ds$), '\s+')) loop
    execute 'revoke execute on function ' || f.s || ' from public, anon, authenticated';
  end loop;
  for f in select p.oid::regprocedure::text s from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__cs_ok','app__cs_need','app__cs_phieu','app__cua_minh','app__cua_minh_need','app__ca_get_loc','app__ca_day_loc','app__cong_mine_loc','app__emp_code_chan','app__pw_dau','app__pw_tam') loop
    execute 'revoke execute on function ' || f.s || ' from public, anon, authenticated';
  end loop;
end $thu$;
revoke execute on function public.app_khoa_minh() from public, anon; grant execute on function public.app_khoa_minh() to authenticated;
revoke execute on function public.app__phai_doi_mk() from public, anon; grant execute on function public.app__phai_doi_mk() to authenticated;   -- luật kho ảnh gọi

insert into public.app_migrations(file) values ('239_quyen_dang_nhap.sql') on conflict (file) do nothing;

$tep239$;
  for x in select a.id, a.auth_user_id u, a.system_role from public.accounts a left join public.employees e on e.id = a.employee_id where coalesce(a.locked, 0) = 0 and a.auth_user_id is not null and (a.employee_id is null or e.status = 'Đang làm') and (a.system_role in ('chu', 'ql_tong', 'ql', 'ke_toan') or a.id in (select q.id from public.accounts q where q.system_role = 'nv' and q.locked = 0 and q.auth_user_id is not null order by q.id limit 2)) order by a.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', x.u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', x.u::text, true);
    for y in select h || coalesce(' cs' || b, '') ten, replace(h, '$b', coalesce(b::text, '')) q, b from (
        select h, null::bigint b from unnest(array['app_tc_list(null,$a,$z)', 'app_ds_todo(null)', 'app_ca_overview($z)', 'app_ca_day($z)', 'app_ca_kt_wait()', 'app_ca_loans_open()', 'app_ca_debt_marks($z)', 'app_fabi_list($a,$z)', 'app_kt_accounts()', 'app_cong_mine($m)']) h
        union all select h, b.id from unnest(array['app_cn_book($b)', 'app_fund_branch($b,$m)', 'app_stc_month($b,$m)']) h cross join public.branches b where b.status = 'Đang hoạt động'
        union all select 'app_ca_get(' || r.id || ')', null from (select distinct on (branch_id) id, branch_id from public.shift_reports where status = 'hoan_thanh' order by branch_id, work_date desc) r) z loop
      begin execute 'select md5(public.' || replace(replace(replace(y.q, '$a', quote_literal(ngay_a)), '$z', quote_literal(ngay_z)), '$m', quote_literal(left(ngay_z, 7))) || '::text)' into k; k := 'ĐƯỢC ' || k;
      exception when others then k := 'CHẶN ' || left(sqlerrm, 60); end;
      insert into _so239 values (2, x.id, x.system_role, y.ten, k);
    end loop;
  end loop;

  select count(*), count(*) filter (where has_password = 1 and coalesce(locked, 0) = 0) into n, t from public.accounts where must_change = 1;
  kq := kq || E'\nTài khoản must_change = 1: ' || n || ' · trong đó có mật khẩu, không khoá (SẼ phải đổi mật khẩu mới dùng tiếp): ' || t
    || ' · mã số: ' || coalesce((select string_agg(id || '(' || system_role || ')', ', ' order by id) from public.accounts where must_change = 1 and has_password = 1 and coalesce(locked, 0) = 0), '-')
    || E'\nNhớ được dấu mật khẩu tạm: ' || (select count(*) from public.account_temp_pw)
    || E'\nMã nhân viên đang trùng tên tài khoản riêng: ' || (select count(*) from public.employees e join public.accounts a on a.employee_id is null and lower(a.login_name) = lower(e.code))
    || E'\nCơ sở chưa giao quản lý nào: ' || coalesce((select string_agg(coalesce(b.display_code, b.code), ', ') from public.branches b where b.status = 'Đang hoạt động' and coalesce(cardinality(public.app__pc_who(1, 'branch', b.id)), 0) = 0), '-');
  for x in select a.id, (select count(*) from public.branches b where b.status = 'Đang hoạt động' and a.id = any(coalesce(public.app__pc_who(1, 'branch', b.id), '{}'))) giao,
        (select count(*) from public.fin_branch_managers m where m.account_id = a.id) ct, exists (select 1 from public.account_perms p where p.account_id = a.id and p.perm = 'ke_toan') kt
      from public.accounts a left join public.employees e on e.id = a.employee_id where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and (a.employee_id is null or e.status = 'Đang làm') order by a.id loop
    kq := kq || E'\nQUẢN LÝ #' || x.id || ': được giao ' || x.giao || ' cơ sở' || case when x.ct > 0 then ', Chốt tháng ' || x.ct else '' end || case when x.kt then ', có quyền Kế toán' else '' end
      || coalesce(E'\n   chặn: ' || (select string_agg(s.ham, ' · ' order by s.ham) from _so239 t join _so239 s using (acc, ham) where t.lan = 1 and s.lan = 2 and acc = x.id and t.kq like 'ĐƯỢC%' and s.kq like 'CHẶN%'), '')
      || coalesce(E'\n   đổi kết quả: ' || (select string_agg(s.ham, ' · ' order by s.ham) from _so239 t join _so239 s using (acc, ham) where t.lan = 1 and s.lan = 2 and acc = x.id and t.kq like 'ĐƯỢC%' and s.kq like 'ĐƯỢC%' and s.kq <> t.kq), '')
      || coalesce(E'\n   MỞ THÊM (không được có): ' || (select string_agg(s.ham, ' · ') from _so239 t join _so239 s using (acc, ham) where t.lan = 1 and s.lan = 2 and acc = x.id and t.kq like 'CHẶN%' and s.kq like 'ĐƯỢC%'), '');
  end loop;
  select count(*), string_agg('#' || s.acc || ' ' || s.vai || ' ' || s.ham, ' · ') into n, t from _so239 t join _so239 s using (acc, ham) where t.lan = 1 and s.lan = 2 and s.vai <> 'ql' and s.kq <> t.kq and not (s.vai = 'nv' and s.ham ~ '^app_(ca_get|cong_mine)');
  kq := kq || E'\nChủ / QL tổng / Kế toán / nhân viên mẫu đổi kết quả (phải 0): ' || n || coalesce(' → ' || t, '');
  raise exception 'REPORT>> % ms%', round(extract(epoch from clock_timestamp() - t0) * 1000), kq;
end $t239$;
