-- Tệp 310 — Đối soát chấm công hằng tuần, phần 1: CHỐT TUẦN (anh Tiến 15/12/2026). VÙNG KHOÁ 2 (đã báo anh: chỉ THÊM khoá sửa sau chốt, không đổi cách duyệt).
-- Quản lý tổng / Chủ duyệt xong tuần (thứ Hai – Chủ nhật) thì bấm Chốt tuần. Chốt rồi: không ghi / sửa / xoá nghỉ – làm hộ – x2 – trừ – phạt
-- (bảng shift_covers, shift_cover_reviews) của các ca trong tuần đó, tới khi Chủ Mở lại. Khoá bằng trigger trên 2 bảng → không sửa hàm app_cv_*.
-- Chốt chỉ được khi mọi buổi trong tuần đã duyệt xong (app__cv_state = khong_can / da_duyet).

create table if not exists public.hrm_tuan (
  tu date primary key check (extract(isodow from tu) = 1),   -- thứ Hai
  chot_luc text, chot_boi bigint,
  mo_lai_luc text, mo_lai_boi bigint,
  dang_chot boolean not null default false
);
alter table public.hrm_tuan enable row level security;
revoke all on public.hrm_tuan from anon, authenticated;

-- Ngày (YYYY-MM-DD) có nằm trong tuần đang chốt không
create or replace function public.app__hrm_tuan_khoa(p_ngay text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when coalesce(p_ngay, '') ~ '^\d{4}-\d{2}-\d{2}$' then exists (
    select 1 from public.hrm_tuan t where t.dang_chot and p_ngay::date between t.tu and t.tu + 6) else false end
$$;
revoke all on function public.app__hrm_tuan_khoa(text) from public, anon, authenticated;

create or replace function public.app__hrm_tuan_chan() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid bigint := case when tg_op = 'DELETE' then old.report_id else new.report_id end; d text;
begin
  select work_date into d from public.shift_reports where id = rid;
  if public.app__hrm_tuan_khoa(d) then
    raise exception 'Tuần có ngày % đã chốt (đối soát HRM). Nhờ Chủ mở lại tuần rồi mới sửa nghỉ / làm hộ / x2.', to_char(d::date, 'DD/MM');
  end if;
  if tg_op = 'UPDATE' and old.report_id <> new.report_id then
    select work_date into d from public.shift_reports where id = old.report_id;
    if public.app__hrm_tuan_khoa(d) then raise exception 'Tuần có ngày % đã chốt (đối soát HRM).', to_char(d::date, 'DD/MM'); end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function public.app__hrm_tuan_chan() from public, anon, authenticated;

drop trigger if exists hrm_tuan_chan on public.shift_covers;
create trigger hrm_tuan_chan before insert or update or delete on public.shift_covers
  for each row execute function public.app__hrm_tuan_chan();
drop trigger if exists hrm_tuan_chan on public.shift_cover_reviews;
create trigger hrm_tuan_chan before insert or update or delete on public.shift_cover_reviews
  for each row execute function public.app__hrm_tuan_chan();

-- Tình trạng một tuần: số buổi có nghỉ / làm hộ, số buổi chưa duyệt xong, có chốt chưa
create or replace function public.app__hrm_tuan_tt(p_tu date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t public.hrm_tuan; n int := 0; cd int := 0; x2 int := 0; tru int := 0; phat int := 0; r record; st text;
begin
  select * into t from public.hrm_tuan where tu = p_tu;
  for r in select id from public.shift_reports where work_date between to_char(p_tu, 'YYYY-MM-DD') and to_char(p_tu + 6, 'YYYY-MM-DD') loop
    st := public.app__cv_state(r.id);
    if st <> 'khong_can' then n := n + 1; end if;
    if st not in ('khong_can', 'da_duyet') then cd := cd + 1; end if;
  end loop;
  select count(*) filter (where c.x2), count(*) filter (where coalesce(c.deduct_hours, 0) > 0), count(*) filter (where c.reason = 'bo_ca')
    into x2, tru, phat
    from public.shift_covers c join public.shift_reports s on s.id = c.report_id
   where s.work_date between to_char(p_tu, 'YYYY-MM-DD') and to_char(p_tu + 6, 'YYYY-MM-DD');
  return jsonb_build_object('tu', to_char(p_tu, 'YYYY-MM-DD'), 'den', to_char(p_tu + 6, 'YYYY-MM-DD'),
    'buoi', n, 'chua_duyet', cd, 'x2', x2, 'tru', tru, 'phat', phat,
    'dang_chot', coalesce(t.dang_chot, false), 'chot_luc', t.chot_luc,
    'chot_boi', (select coalesce(e.name, a.display_name, 'Chủ') from public.accounts a left join public.employees e on e.id = a.employee_id where a.id = t.chot_boi),
    'mo_lai_luc', t.mo_lai_luc, 'mo_lai_boi', (select coalesce(e.name, a.display_name, 'Chủ') from public.accounts a left join public.employees e on e.id = a.employee_id where a.id = t.mo_lai_boi));
end $$;
revoke all on function public.app__hrm_tuan_tt(date) from public, anon, authenticated;

-- Danh sách 6 tuần gần nhất (tuần hiện tại trở về trước) cho khung Chốt tuần
create or replace function public.app_hrm_tuan_ds() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account(); hn date := public.vn_now()::date; t0 date; o jsonb := '[]';
begin
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem chốt tuần.'; end if;
  t0 := hn - (extract(isodow from hn)::int - 1);
  for i in 0..5 loop o := o || jsonb_build_array(public.app__hrm_tuan_tt(t0 - 7 * i)); end loop;
  return jsonb_build_object('tuan', o, 'la_chu', coalesce(a.system_role = 'chu', false), 'hom_nay', to_char(hn, 'YYYY-MM-DD'));
end $$;

create or replace function public.app_hrm_tuan_chot(p_tu text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d date; tt jsonb;
begin
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng chốt tuần.'; end if;
  if coalesce(p_tu, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày đầu tuần không hợp lệ.'; end if;
  d := p_tu::date;
  if extract(isodow from d) <> 1 then raise exception 'Tuần phải bắt đầu từ thứ Hai.'; end if;
  if d + 6 >= public.vn_now()::date then raise exception 'Tuần chưa hết (Chủ nhật % chưa qua).', to_char(d + 6, 'DD/MM'); end if;
  tt := public.app__hrm_tuan_tt(d);
  if (tt ->> 'chua_duyet')::int > 0 then raise exception 'Còn % buổi chưa duyệt xong trong tuần này.', tt ->> 'chua_duyet'; end if;
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (d, public.vn_now_text(), a.id, true)
    on conflict (tu) do update set chot_luc = excluded.chot_luc, chot_boi = excluded.chot_boi, dang_chot = true;
  perform public.app_log('hrm_chot_tuan', 'tu=' || p_tu);
  return public.app__hrm_tuan_tt(d);
end $$;

create or replace function public.app_hrm_tuan_mo(p_tu text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d date;
begin
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) <> 0 then raise exception 'Chỉ Chủ mở lại tuần đã chốt.'; end if;
  if coalesce(p_tu, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày đầu tuần không hợp lệ.'; end if;
  d := p_tu::date;
  update public.hrm_tuan set dang_chot = false, mo_lai_luc = public.vn_now_text(), mo_lai_boi = a.id where tu = d and dang_chot;
  if not found then raise exception 'Tuần này chưa chốt.'; end if;
  perform public.app_log('hrm_mo_tuan', 'tu=' || p_tu);
  return public.app__hrm_tuan_tt(d);
end $$;

revoke all on function public.app_hrm_tuan_ds() from public, anon;
revoke all on function public.app_hrm_tuan_chot(text) from public, anon;
revoke all on function public.app_hrm_tuan_mo(text) from public, anon;
grant execute on function public.app_hrm_tuan_ds() to authenticated;
grant execute on function public.app_hrm_tuan_chot(text) to authenticated;
grant execute on function public.app_hrm_tuan_mo(text) to authenticated;

insert into public.app_migrations(file) values ('310_hrm_chot_tuan.sql') on conflict (file) do nothing;
