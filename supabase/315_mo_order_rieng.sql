-- 315: Mở order lại cho người được chọn (anh Tiến chốt 17/12/2026).
-- Hết giờ order (hoặc tuần đã bắt đầu xếp lịch), người có quyền "Sửa order sau hạn" tích vài nhân viên
-- ở trang Order lịch làm rồi mở riêng cho họ tới một giờ đã chọn. Trong hạn đó người được mở tự order lại;
-- hết hạn / bị đóng / tuần đã chốt lịch thì khoá như cũ. Người không được chọn không đổi gì.
-- Chạy lại nhiều lần không sao.

create table if not exists public.order_mo_rieng (
  week_id     bigint    not null,
  employee_id bigint    not null,
  close_at    timestamp not null,          -- giờ Việt Nam, như vn_now()
  opened_by   bigint,                      -- accounts.id của người mở
  opened_at   timestamp not null,
  closed_at   timestamp,                   -- có giá trị = đã bị đóng sớm
  primary key (week_id, employee_id)
);
alter table public.order_mo_rieng enable row level security;
revoke all on public.order_mo_rieng from anon, authenticated;

-- Hạn mở riêng còn hiệu lực của một người trong một tuần (không có thì NULL).
create or replace function public.app__order_rieng(p_week bigint, p_emp bigint)
returns timestamp language sql stable security definer set search_path to 'public' as $$
  select m.close_at from public.order_mo_rieng m
   where m.week_id = p_week and m.employee_id = p_emp
     and m.closed_at is null and m.close_at > public.vn_now()
     and coalesce(public.app__week_status(p_week), '') <> 'ĐÃ CHỐT'
$$;
revoke all on function public.app__order_rieng(bigint, bigint) from public, anon, authenticated;

-- Tuần được chốt lịch → mọi lần mở riêng của tuần đó hết hẳn (Mở lại tuần để sửa cũng không sống lại; muốn thì mở lần mới).
create or replace function public.app__order_rieng_chot()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update public.order_mo_rieng set closed_at = public.vn_now()
   where week_id = new.week_id and closed_at is null;
  return new;
end $$;
revoke all on function public.app__order_rieng_chot() from public, anon, authenticated;
drop trigger if exists order_rieng_chot on public.schedule_closures;
create trigger order_rieng_chot after insert or update of status on public.schedule_closures
  for each row when (new.status = 'ĐÃ CHỐT') execute function public.app__order_rieng_chot();

-- Mở riêng cho các nhân viên đã tích. Mở lại cho người đang được mở = đổi hạn.
create or replace function public.app_order_mo_rieng(p_week bigint, p_emps bigint[], p_close text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; w public.weeks; c timestamp; now_ timestamp := public.vn_now(); eid bigint; n int := 0; lab text;
begin
  a := public.app__need('sua_order_sau_han');
  w := public.app__week(p_week);
  if coalesce(public.app__week_status(p_week), '') = 'ĐÃ CHỐT' then
    raise exception 'Tuần này đã chốt lịch nên không mở lại order được.';
  end if;
  if p_emps is null or coalesce(array_length(p_emps, 1), 0) = 0 then raise exception 'Chưa tích nhân viên nào.'; end if;
  if array_length(p_emps, 1) > 500 then raise exception 'Dữ liệu không hợp lệ.'; end if;
  begin c := p_close::timestamp; exception when others then raise exception 'Giờ đóng không hợp lệ.'; end;
  if c is null then raise exception 'Giờ đóng không hợp lệ.'; end if;
  if c <= now_ then raise exception 'Giờ đóng phải sau giờ hiện tại.'; end if;
  if c >= w.start_date::date then raise exception 'Giờ đóng phải trước 00:00 Thứ Hai đầu tuần được order.'; end if;
  lab := to_char(w.start_date::date, 'DD/MM') || ' – ' || to_char(w.start_date::date + 6, 'DD/MM');
  for eid in select distinct x from unnest(p_emps) x loop
    if eid is null or not exists (select 1 from public.employees where id = eid and status = 'Đang làm') then
      raise exception 'Có nhân viên không còn đang làm. Tải lại trang rồi tích lại.';
    end if;
    insert into public.order_mo_rieng as m (week_id, employee_id, close_at, opened_by, opened_at, closed_at)
    values (p_week, eid, c, a.id, now_, null)
    on conflict (week_id, employee_id) do update
      set close_at = excluded.close_at, opened_by = excluded.opened_by, opened_at = excluded.opened_at, closed_at = null;
    perform public.app__notify_emp(eid, 'Đã mở order',
      'Bạn được mở lại order tuần ' || lab || ' tới ' || public.app__fmt_dt(c) || '. Vào Order lịch làm để chọn ca.', '/order');
    n := n + 1;
  end loop;
  perform public.app_log('mo_order_rieng', 'week=' || p_week || ' nguoi=' || n || ' toi=' || to_char(c, 'YYYY-MM-DD HH24:MI'));
  return jsonb_build_object('n', n, 'close_text', public.app__fmt_dt(c));
end $$;
revoke all on function public.app_order_mo_rieng(bigint, bigint[], text) from public, anon;
grant execute on function public.app_order_mo_rieng(bigint, bigint[], text) to authenticated;

-- Đóng sớm cho một người.
create or replace function public.app_order_dong_rieng(p_week bigint, p_emp bigint)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; n int;
begin
  a := public.app__need('sua_order_sau_han');
  perform public.app__week(p_week);
  update public.order_mo_rieng set closed_at = public.vn_now()
   where week_id = p_week and employee_id = p_emp and closed_at is null;
  get diagnostics n = row_count;
  if n > 0 then perform public.app_log('dong_order_rieng', 'week=' || p_week || ' emp=' || p_emp); end if;
  return n > 0;
end $$;
revoke all on function public.app_order_dong_rieng(bigint, bigint) from public, anon;
grant execute on function public.app_order_dong_rieng(bigint, bigint) to authenticated;

-- Danh sách người đang được mở riêng của một tuần (trang Order lịch làm của quản lý).
create or replace function public.app_order_mo_rieng_ds(p_week bigint)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform public.app__need('xem_tat_ca');
  return coalesce((
    select jsonb_agg(jsonb_build_object('employee_id', m.employee_id,
                                        'close', to_char(m.close_at, 'YYYY-MM-DD"T"HH24:MI'),
                                        'close_text', public.app__fmt_dt(m.close_at)) order by m.employee_id)
      from public.order_mo_rieng m
     where m.week_id = p_week and public.app__order_rieng(m.week_id, m.employee_id) is not null), '[]'::jsonb);
end $$;
revoke all on function public.app_order_mo_rieng_ds(bigint) from public, anon;
grant execute on function public.app_order_mo_rieng_ds(bigint) to authenticated;

-- Giờ order của tuần: giữ nguyên mọi trường cũ, thêm "rieng" = hạn mở riêng của CHÍNH người đang gọi (nếu có).
create or replace function public.app_order_window(p_week bigint)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare w public.weeks; o timestamp; c timestamp; custom boolean; st text; prev date; now_ timestamp := public.vn_now();
        a public.accounts; r timestamp; res jsonb;
begin
  select * into w from public.weeks where id = p_week;
  if not found then return null; end if;
  select open_at::timestamp, close_at::timestamp into o, c from public.week_order_windows where week_id = p_week;
  custom := found;
  if not custom then
    prev := w.start_date::date - 7;
    o := (prev + public.app__setting('order_open_dow', '0')::int) + public.app__setting('order_open_time', '08:00')::time;
    c := (prev + public.app__setting('order_close_dow', '3')::int) + public.app__setting('order_close_time', '22:00')::time;
  end if;
  st := case when now_ < o then 'chua_mo' when now_ <= c then 'dang_mo' else 'da_dong' end;
  res := jsonb_build_object('open', to_char(o, 'YYYY-MM-DD"T"HH24:MI'), 'close', to_char(c, 'YYYY-MM-DD"T"HH24:MI'),
                            'custom', custom, 'state', st, 'now', to_char(now_, 'YYYY-MM-DD"T"HH24:MI:SS'),
                            'open_text', public.app__fmt_dt(o), 'close_text', public.app__fmt_dt(c));
  a := public.app_account();
  if a.employee_id is not null then
    r := public.app__order_rieng(p_week, a.employee_id);
    if r is not null then
      res := res || jsonb_build_object('rieng', jsonb_build_object('close', to_char(r, 'YYYY-MM-DD"T"HH24:MI'), 'close_text', public.app__fmt_dt(r)));
    end if;
  end if;
  return res;
end $function$;

-- Nhân viên gửi order: người đang được mở riêng thì qua 3 cửa chặn (hết giờ, đã bắt đầu xếp lịch, đã gửi rồi).
-- Tuần đã bắt đầu xếp lịch: ô nào đổi thì cập nhật lịch đang xếp như khi quản lý sửa hộ.
create or replace function public.app_submit_order(p_week bigint, p_cells jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; win jsonb; shifts text[]; n_need int; n_ok int; first boolean; now_ text := public.vn_now_text();
        rieng timestamp; wst text; ch jsonb := '[]'::jsonb; x jsonb;
begin
  a := public.app__need('order_ca');
  if a.employee_id is null then raise exception 'Tài khoản này không gắn với nhân viên nào.'; end if;
  perform public.app__week(p_week);
  win := public.app_order_window(p_week);
  rieng := public.app__order_rieng(p_week, a.employee_id);
  wst := public.app__week_status(p_week);
  if rieng is null then
    if win ->> 'state' <> 'dang_mo' then raise exception 'Order tuần này đang không mở. Không lưu được.'; end if;
    if wst is not null then raise exception 'Tuần này đã bắt đầu xếp lịch nên không nhận order nữa. Muốn đổi thì báo quản lý.'; end if;   -- tệp 244
  end if;
  shifts := public.app__shifts();
  n_need := 7 * coalesce(array_length(shifts, 1), 0);
  select count(distinct (c ->> 'weekday') || '|' || (c ->> 'shift')) into n_ok
    from jsonb_array_elements(p_cells) c
   where (c ->> 'weekday')::int between 0 and 6 and (c ->> 'shift') = any(shifts) and (c ->> 'status') in ('ok', 'off');
  if n_ok < n_need and coalesce((select require_all from public.order_cfg where id = 1), true) then
    raise exception 'Còn % ô chưa chọn. Phải chọn đủ mới gửi được.', n_need - n_ok;
  end if;
  first := not public.app__has_submitted(p_week, a.employee_id);
  if n_ok = 0 then raise exception 'Chưa chọn ô nào. Hãy chọn ít nhất một ca rồi gửi.'; end if;
  if rieng is null
     and exists (select 1 from public.order_submissions s where s.week_id = p_week and s.employee_id = a.employee_id)
     and not coalesce((select edit_after from public.order_cfg where id = 1), true) then
    raise exception 'Bạn đã gửi order tuần này rồi. Muốn đổi thì nhờ quản lý sửa giúp.';
  end if;
  if wst is not null then   -- chỉ tới được đây khi đang được mở riêng: nhớ các ô sẽ đổi để cập nhật lịch đang xếp
    select coalesce(jsonb_agg(jsonb_build_object('d', t.wd, 's', t.sh, 'st', t.st)), '[]'::jsonb) into ch
      from (select distinct on ((c ->> 'weekday')::int, c ->> 'shift')
                   (c ->> 'weekday')::int wd, c ->> 'shift' sh, public.app__status_code(c ->> 'status') st
              from jsonb_array_elements(p_cells) c
             where (c ->> 'weekday')::int between 0 and 6 and (c ->> 'shift') = any(shifts) and (c ->> 'status') in ('ok', 'off')) t
     where not exists (select 1 from public.order_entries oe
                        where oe.week_id = p_week and oe.employee_id = a.employee_id and oe.weekday = t.wd and oe.shift = t.sh and oe.status = t.st);
  end if;
  insert into public.order_entries as oe (week_id, employee_id, weekday, shift, status, imported_at, is_manual)
  select distinct on ((c ->> 'weekday')::int, c ->> 'shift')
         p_week, a.employee_id, (c ->> 'weekday')::int, c ->> 'shift', public.app__status_code(c ->> 'status'), now_, 0
    from jsonb_array_elements(p_cells) c
   where (c ->> 'weekday')::int between 0 and 6 and (c ->> 'shift') = any(shifts) and (c ->> 'status') in ('ok', 'off')
  on conflict (week_id, employee_id, weekday, shift) do update
    set status = excluded.status, imported_at = excluded.imported_at,
        is_manual = case when oe.is_manual = 1 and oe.status = excluded.status then 1 else 0 end;
  insert into public.order_submissions(week_id, employee_id, submitted_at, updated_at) values (p_week, a.employee_id, now_, now_)
  on conflict (week_id, employee_id) do update set updated_at = excluded.updated_at;
  for x in select * from jsonb_array_elements(ch) loop
    perform public.app__sync_order_change(p_week, a.employee_id, (x ->> 'd')::int, x ->> 's', x ->> 'st');
  end loop;
  return jsonb_build_object('first', first, 'close_text', coalesce(public.app__fmt_dt(rieng), win ->> 'close_text'), 'rieng', rieng is not null);
end $function$;

insert into public.app_migrations(file) values ('315_mo_order_rieng.sql') on conflict (file) do nothing;
