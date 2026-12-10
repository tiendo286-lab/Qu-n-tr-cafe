-- =====================================================================
-- BƯỚC 305: TỰ MỞ TUẦN ORDER THEO GIỜ ORDER (anh Tiến 10/12/2026)
-- Cài đặt › Order ca › 1. Giờ order có ô "Tự mở tuần order theo giờ trên" (chỉ Chủ đổi).
-- Bật: mỗi phút máy chủ xem — đang trong giờ order của tuần sau (giờ mở → hết hạn, theo luật hằng tuần)
--      mà tuần sau chưa tạo thì tự tạo (như bấm "Tạo tuần mới"). Mỗi tuần chỉ tự tạo MỘT lần:
--      tuần đã bị xoá tay thì không tự tạo lại.
-- Thông báo "Đã mở order tuần …" cho nhân viên: hẹn giờ có sẵn app__notify_tick_sys (mỗi phút) tự gửi khi tuần đang mở.
-- Mặc định TẮT. Chạy lại nhiều lần không sao.
-- =====================================================================

alter table public.order_cfg add column if not exists auto_week boolean not null default false;

-- Đọc cài đặt: thêm auto_week
create or replace function public.app_order_cfg() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; c public.order_cfg;
begin
  a := public.app__need(null);
  select * into c from public.order_cfg where id = 1;
  return jsonb_build_object(
    'note', coalesce(c.note, ''), 'quick_day', coalesce(c.quick_day, false), 'quick_copy', coalesce(c.quick_copy, false),
    'require_all', coalesce(c.require_all, true), 'edit_after', coalesce(c.edit_after, true),
    'auto_week', coalesce(c.auto_week, false),
    'can_edit', coalesce(a.system_role, '') = 'chu');
end $$;

-- Lưu cài đặt: CHỈ Chủ (như tệp 192) + auto_week (thiếu khoá thì giữ nguyên)
create or replace function public.app_order_cfg_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; od int; cd int; ot text; ct text; nt text;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ mới đổi được cài đặt Order ca.'; end if;
  nt := btrim(coalesce(p ->> 'note', ''));
  if length(nt) > 300 then raise exception 'Lời nhắn dài quá 300 chữ.'; end if;
  if p ? 'open_dow' then
    od := (p ->> 'open_dow')::int; cd := (p ->> 'close_dow')::int;
    ot := coalesce(p ->> 'open_time', ''); ct := coalesce(p ->> 'close_time', '');
    if od is null or cd is null or od not between 0 and 6 or cd not between 0 and 6
       or ot !~ '^([01]\d|2[0-3]):[0-5]\d$' or ct !~ '^([01]\d|2[0-3]):[0-5]\d$' then
      raise exception 'Giờ không hợp lệ. Nhập dạng giờ:phút, ví dụ 08:00.';
    end if;
    if cd < od or (cd = od and ct <= ot) then raise exception 'Giờ hết hạn phải sau giờ mở.'; end if;
    insert into public.settings(key, value) values
      ('order_open_dow', od::text), ('order_open_time', ot), ('order_close_dow', cd::text), ('order_close_time', ct)
    on conflict (key) do update set value = excluded.value;
  end if;
  update public.order_cfg set note = nt,
    quick_day = coalesce((p ->> 'quick_day')::boolean, false), quick_copy = coalesce((p ->> 'quick_copy')::boolean, false),
    require_all = coalesce((p ->> 'require_all')::boolean, true), edit_after = coalesce((p ->> 'edit_after')::boolean, true),
    auto_week = case when p ? 'auto_week' then coalesce((p ->> 'auto_week')::boolean, false) else auto_week end,
    updated_at = public.vn_now_text(), updated_by = a.id
  where id = 1;
  perform public.app_log('sua_cai_dat_order', left(p::text, 400));
  return public.app_order_cfg();
end $$;

-- Hẹn giờ: tự tạo tuần sau khi đang trong giờ order (hàm nội bộ, web không gọi được)
create or replace function public.app__order_auto_week() returns text
language plpgsql security definer set search_path = public as $$
declare now_ timestamp := public.vn_now(); cur date; nxt date; o timestamp; c timestamp; k text;
begin
  if not coalesce((select auto_week from public.order_cfg where id = 1), false) then return 'tat'; end if;
  cur := now_::date - (extract(isodow from now_)::int - 1);   -- thứ Hai tuần này
  nxt := cur + 7;
  o := (cur + public.app__setting('order_open_dow', '0')::int) + public.app__setting('order_open_time', '08:00')::time;
  c := (cur + public.app__setting('order_close_dow', '3')::int) + public.app__setting('order_close_time', '22:00')::time;
  if now_ < o or now_ >= c then return 'ngoai_gio'; end if;
  if exists (select 1 from public.weeks where start_date = nxt::text) then return 'da_co'; end if;
  k := 'tu_mo_tuan:' || nxt::text;
  insert into public.notification_events(event_key, created_at) values (k, public.vn_now_text()) on conflict do nothing;
  if not found then return 'da_tu_tao'; end if;   -- đã tự tạo một lần (rồi bị xoá tay) → không tạo lại
  insert into public.weeks(start_date, end_date) values (nxt::text, (nxt + 6)::text);
  insert into public.audit_log(account_id, action, detail) values (null, 'tao_tuan_tu_dong', nxt::text);
  return 'tao:' || nxt::text;
end $$;
revoke all on function public.app__order_auto_week() from public, anon, authenticated;

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tu-mo-tuan-order';
    perform cron.schedule('tu-mo-tuan-order', '* * * * *', 'select public.app__order_auto_week()');
  end if;
exception when others then
  raise notice 'Không bật được hẹn giờ pg_cron: %', sqlerrm;
end $cron$;

insert into public.app_migrations(file) values ('305_tu_mo_tuan_order.sql') on conflict (file) do nothing;
