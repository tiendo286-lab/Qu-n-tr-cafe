-- 257 — lỗi mức Vừa đợt 2 (anh Tiến chốt): tiền đối soát + đăng nhập. Chạy lại nhiều lần không sao; lúc chạy KHÔNG đổi số tiền / phiếu nào.
--  a1.13  Quản lý tổng bấm "Quán chịu" (phiếu ca tự chốt, app_gap_decide) → chờ Chủ duyệt như Sổ thu chi; Chủ: hiệu lực ngay.
--  a3b.6  Chủ đã duyệt số sửa, phiếu bị mở lại, nhân viên gửi lại số khác → không cho gửi; giữ số Chủ duyệt (báo rõ cách xin duyệt lại).
--  a10.9  Luân chuyển TM ↔ CK trong ca: MỘT hàm máy chủ (app_stc_move_lc / app_ds2_move_lc) — đủ hai vế hoặc không vế nào.
--  a7.9 + a7.10  Đăng nhập: sai 5 lần (theo mã đăng nhập) thì chờ 15 phút; mã không có tài khoản trả địa chỉ cùng kiểu với mã thật.
--  (a7.14 nằm ở hàm Edge supabase/functions/admin/index.ts — triển khai riêng.)
create or replace function pg_temp.va257(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare d text;
begin
  select pg_get_functiondef(p.oid) into strict d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 257: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a1.13 — Quán chịu của người không phải Chủ → đề nghị chờ Chủ duyệt (stc_gap_requests, duyệt ở app_stc_gap_approve).
-- Phần đang chờ duyệt đã được app__gap_con tính là "đã dùng" → không bấm vượt số lệch còn lại.
select pg_temp.va257('app_gap_decide', '  cat := public.app__fin_nhom(p_kind);   -- tệp 254',
'  if p_kind = ''quan_chiu'' and coalesce(a.system_role, '''') <> ''chu'' then   -- tệp 257 (a1.13): Quản lý tổng → chờ Chủ duyệt, như Sổ thu chi
    insert into public.stc_gap_requests(report_id, item, kind, amount, reason, created_by) values (p_report, p_item, ''qc'', p_amount, nullif(why, ''''), a.id);
    perform public.app_log(''stc_quan_chiu_cho_duyet'', ''report='' || p_report || '' '' || p_item || '' '' || p_amount);
    return null;
  end if;
  cat := public.app__fin_nhom(p_kind);   -- tệp 254');

-- ===== a3b.6 — gửi lại phiếu đã mở lại: số phải khớp số Chủ đã duyệt (lần duyệt mới nhất của từng mục)
create or replace function public.app__stc_fix_giu() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare q record; sai text := ''; v bigint;
begin
  if not (old.status = 'dang_chot' and new.status = 'hoan_thanh') then return new; end if;
  for q in select distinct on (s.field) s.* from public.stc_fix_requests s where s.report_id = new.id and s.status = 'duyet' order by s.field, s.id desc loop
    if q.field = 'mo' then
      v := coalesce(new.ipos_opening, new.opening_cash);
      if v is distinct from (q.new_val ->> 'val')::bigint then sai := sai || format(' · %s: phiếu ghi %s, Chủ đã duyệt %s', public.app__stc_fix_label(q.field), coalesce(public.app__vnd(v), 'trống'), public.app__vnd((q.new_val ->> 'val')::bigint)); end if;
    elsif q.field = 'no' then
      if coalesce(new.pos_debt, 0) <> (q.new_val ->> 'val')::bigint then sai := sai || format(' · %s: phiếu ghi %s, Chủ đã duyệt %s', public.app__stc_fix_label(q.field), public.app__vnd(coalesce(new.pos_debt, 0)), public.app__vnd((q.new_val ->> 'val')::bigint)); end if;
    elsif q.field = 'dt' then
      if coalesce(new.pos_cash, 0) <> (q.new_val ->> 'tm')::bigint or coalesce(new.pos_transfer, 0) <> (q.new_val ->> 'ck')::bigint then
        sai := sai || format(' · %s: phiếu ghi tiền mặt %s / chuyển khoản %s, Chủ đã duyệt tiền mặt %s / chuyển khoản %s', public.app__stc_fix_label(q.field),
          public.app__vnd(coalesce(new.pos_cash, 0)), public.app__vnd(coalesce(new.pos_transfer, 0)), public.app__vnd((q.new_val ->> 'tm')::bigint), public.app__vnd((q.new_val ->> 'ck')::bigint));
      end if;
    end if;
  end loop;
  if sai <> '' then
    raise exception 'Số trên phiếu khác số Chủ đã duyệt trước khi phiếu được mở lại%. Sửa lại đúng số Chủ đã duyệt rồi gửi. Nếu số mới mới là số đúng: gửi theo số đã duyệt, rồi báo Chủ sửa lại số ở trang đối soát của ca (số Chủ đã duyệt chỉ Chủ đổi được).', sai;
  end if;
  return new;
end $f$;
drop trigger if exists a_fix257 on public.shift_reports;
create trigger a_fix257 before update of status on public.shift_reports for each row execute function public.app__stc_fix_giu();

-- ===== a10.9 — Luân chuyển TM ↔ CK trong ca: một lệnh (một giao dịch) → ghi vế ra rồi đổi thành cặp luân chuyển; lỗi ở đâu cũng hoàn tác cả hai.
-- Quyền / khoá / cờ app.ds_moi y như hai hàm cũ vì gọi đúng hai hàm đó.
create or replace function public.app_stc_move_lc(p_report bigint, p_out text, p_amount bigint, p_note text, p_reason text) returns text
language plpgsql security definer set search_path to 'public' as $f$
declare mk text;
begin
  if p_out is null or p_out not in ('tien_mat', 'chuyen_khoan') then raise exception 'Chọn chiều luân chuyển (tiền mặt → chuyển khoản hoặc ngược lại).'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  mk := public.app_stc_move_save(p_report, null, jsonb_build_object('kind', p_out, 'amount', -p_amount,
          'note', coalesce(nullif(btrim(coalesce(p_note, '')), ''), 'Luân chuyển TM ↔ CK'), 'category_id', null), p_reason);
  if mk is null then raise exception 'Không ghi được khoản luân chuyển.'; end if;
  return public.app_stc_move_exchange(p_report, mk, p_reason);
end $f$;
create or replace function public.app_ds2_move_lc(p_report bigint, p_out text, p_amount bigint, p_note text, p_reason text) returns text
language plpgsql security definer set search_path to 'public' as $f$
begin
  perform set_config('app.ds_moi', '1', true);   -- tệp 173: luật mới của trang đối soát ca mới
  return public.app_stc_move_lc(p_report, p_out, p_amount, p_note, p_reason);
end $f$;

-- ===== a7.9 / a7.10 — đăng nhập
create table if not exists public.login_fails (
  login text primary key,
  n int not null default 0,
  last_at timestamptz not null default now()
);
alter table public.login_fails enable row level security;
revoke all on public.login_fails from public, anon, authenticated;
grant select, delete on public.login_fails to service_role;   -- hàm Edge admin xoá đếm khi Chủ cấp lại mật khẩu

-- Mỗi lần hỏi địa chỉ đăng nhập = một lần thử; đăng nhập được (app_touch_login) thì xoá đếm. Quá 5 lần trong 15 phút → chờ.
-- Áp cho MỌI mã (có tài khoản hay không) nên câu báo không lộ mã nào có thật. Khoá chỉ 15 phút, không ai bị khoá vĩnh viễn.
select pg_temp.va257('app_login_email', '  select ac.*, e.status as emp_status into a',
'  if lg <> '''' then   -- tệp 257 (a7.9): đếm theo mã đăng nhập
    if exists (select 1 from public.login_fails f where f.login = left(lg, 60) and f.n >= 5 and f.last_at > now() - interval ''15 minutes'') then
      raise exception ''Đăng nhập sai quá 5 lần. Đợi 15 phút rồi thử lại, hoặc nhờ quản lý cấp lại mật khẩu.'';
    end if;
    insert into public.login_fails(login, n, last_at) values (left(lg, 60), 1, now())
    on conflict (login) do update set n = case when public.login_fails.last_at < now() - interval ''15 minutes'' then 1 else public.login_fails.n + 1 end, last_at = now();
    delete from public.login_fails where last_at < now() - interval ''1 day'';
  end if;
  select ac.*, e.status as emp_status into a');
-- a7.10: địa chỉ giả cùng kiểu địa chỉ thật (a<số>@<tên miền đang dùng>), số không trùng tài khoản nào
create or replace function public.app__login_gia(p_lg text) returns text language plpgsql stable security definer set search_path to 'public' as $f$
declare mx bigint; k bigint; n bigint; dom text; i int := 0;
begin
  select coalesce(max(id), 0) + 60 into mx from public.accounts;
  select split_part(auth_email, '@', 2) into dom from public.accounts where auth_email like 'a%@%' group by 1 order by count(*) desc, 1 limit 1;
  dom := coalesce(nullif(dom, ''), 'milano.invalid');
  k := abs(hashtext('milano:' || p_lg)::bigint) % mx;
  loop
    n := (k + i) % mx + 1;
    exit when not exists (select 1 from public.accounts x where x.id = n or x.auth_email like 'a' || n || '@%') or i > mx;
    i := i + 1;
  end loop;
  return 'a' || n || '@' || dom;
end $f$;
select pg_temp.va257('app_login_email', $c$return jsonb_build_object('email', 'a' || (1000 + abs(hashtext('milano:' || lg)) % 9000) || '@milano.invalid');$c$,
  $c$return jsonb_build_object('email', public.app__login_gia(lg));   -- tệp 257 (a7.10)$c$);
select pg_temp.va257('app_touch_login', '  update public.accounts set last_login_at = public.vn_now_text() where auth_user_id = public.app__uid();',
'  update public.accounts set last_login_at = public.vn_now_text() where auth_user_id = public.app__uid();
  delete from public.login_fails f where f.login in (   -- tệp 257 (a7.9): đăng nhập được thì xoá đếm sai của mã mình
    select lower(e.code) from public.accounts ac join public.employees e on e.id = ac.employee_id where ac.auth_user_id = public.app__uid()
    union select lower(ac.login_name) from public.accounts ac where ac.auth_user_id = public.app__uid() and ac.login_name is not null);');

-- ---------- quyền gọi ----------
do $$ declare o record; begin
  for o in select p.oid::regprocedure::text s, p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'app__stc_fix_giu', 'app_stc_move_lc', 'app_ds2_move_lc', 'app__login_gia') loop
    execute 'revoke execute on function ' || o.s || ' from public, anon, authenticated';
    if o.n not like 'app\_\_%' then execute 'grant execute on function ' || o.s || ' to authenticated'; end if;
  end loop;
end $$;

insert into public.app_migrations(file) values ('257_vua_dot2_tien.sql') on conflict (file) do nothing;
