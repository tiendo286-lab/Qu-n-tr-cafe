-- =====================================================================
-- BƯỚC 309: MỞ CA ĐẦU GIỜ — nhận việc tồn đọng + kiểm từng khách nợ (anh Tiến chốt 15/12/2026)
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-15-mo-ca-dau-gio-design.md
-- * Ca trước gửi phiếu chốt ca xong thì ca sau mới mở ca được.
-- * Người mở ca kiểm từng khoản khách nợ: "Khách còn ngồi" (từ lúc tích ca này chịu) / "Không thấy khách"
--   (ca đang chịu trước đó vẫn chịu). Mở xong có trang "Mở ca thành công" để mọi người chụp nộp HRM.
-- Chỉ THÊM 2 bảng + hàm mới; KHÔNG sửa hàm nào đang chạy, không đổi tiền / nợ / quyền.
-- Chạy lại nhiều lần không sao.
-- =====================================================================

create table if not exists public.ca_mo (
  report_id bigint primary key references public.shift_reports(id) on delete cascade,
  opened_by bigint,
  opened_at text not null,
  muon boolean not null default false,
  truoc_note text,
  viec_ids jsonb not null default '[]'::jsonb
);
alter table public.ca_mo enable row level security;
revoke all on public.ca_mo from public, anon, authenticated;

create table if not exists public.ca_no_nhan (
  id bigserial primary key,
  debt_id bigint not null references public.shift_debts(id) on delete cascade,
  report_id bigint not null references public.shift_reports(id) on delete cascade,
  kind text not null check (kind in ('ngoi', 'khong')),
  by_account bigint,
  at text not null,
  unique (debt_id, report_id)
);
create index if not exists ca_no_nhan_debt on public.ca_no_nhan(debt_id);
alter table public.ca_no_nhan enable row level security;
revoke all on public.ca_no_nhan from public, anon, authenticated;

-- Thứ tự một phiếu để so trước / sau
create or replace function public.app__ca_mo_ord(p_date text, p_shift text)
returns text language sql stable security definer set search_path = public as $$
  select p_date || ':' || lpad(coalesce(array_position(public.app__shifts(), p_shift), 0)::text, 2, '0')
$$;

-- Ca trước của một phiếu: ca chuỗi (có phiếu riêng) bật ở cơ sở, liền trước cùng ngày; ca đầu ngày → ca cuối hôm trước.
create or replace function public.app__ca_mo_truoc(p_report bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r public.shift_reports; d text; sh text; t public.shift_reports;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then return null; end if;
  select s.name into sh from public.app__bs_ngay(r.branch_id, r.work_date) bs join public.shifts s on s.id = bs.shift_id
   where bs.enabled = 1 and public.app__ca_chain(s.name)
     and array_position(public.app__shifts(), s.name) < array_position(public.app__shifts(), r.shift)
   order by array_position(public.app__shifts(), s.name) desc limit 1;
  d := r.work_date;
  if sh is null then
    d := to_char(r.work_date::date - 1, 'YYYY-MM-DD');
    select s.name into sh from public.app__bs_ngay(r.branch_id, d) bs join public.shifts s on s.id = bs.shift_id
     where bs.enabled = 1 and public.app__ca_chain(s.name)
     order by array_position(public.app__shifts(), s.name) desc limit 1;
  end if;
  if sh is null then return null; end if;
  select * into t from public.shift_reports where branch_id = r.branch_id and work_date = d and shift = sh;
  return jsonb_build_object('shift', sh, 'work_date', d, 'id', t.id, 'status', t.status, 'completed_at', t.completed_at);
end $$;

-- Ca đang chịu một khoản nợ: lần tích "còn ngồi" của phiếu xếp sau cùng; không có thì ca ghi nợ (null = quản lý ghi ngoài ca)
create or replace function public.app__ca_no_chiu(p_debt bigint)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(
    (select n.report_id from public.ca_no_nhan n join public.shift_reports x on x.id = n.report_id
      where n.debt_id = p_debt and n.kind = 'ngoi' order by public.app__ca_mo_ord(x.work_date, x.shift) desc limit 1),
    (select d.report_id from public.shift_debts d where d.id = p_debt))
$$;

create or replace function public.app__ca_mo_nhan_ca(p_report bigint)
returns text language sql stable security definer set search_path = public as $$
  select case when p_report is null then 'Quản lý ghi ngoài ca'
    else (select 'Ca ' || x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') from public.shift_reports x where x.id = p_report) end
$$;

-- Khách đang nợ mà ca này phải kiểm khi mở ca
create or replace function public.app__ca_mo_nos(p_report bigint)
returns setof public.shift_debts language sql stable security definer set search_path = public as $$
  select d.* from public.shift_debts d
    join public.shift_reports r on r.id = p_report
    left join public.shift_reports o on o.id = d.report_id
   where d.branch_id = r.branch_id and coalesce(d.grp, 'khach') = 'khach' and d.closed_at is null
     and coalesce(d.report_id, 0) <> r.id
     and (d.report_id is null or public.app__ca_mo_ord(o.work_date, o.shift) < public.app__ca_mo_ord(r.work_date, r.shift))
   order by d.id
$$;

create or replace function public.app__ca_mo_no_json(d public.shift_debts, p_report bigint)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', d.id, 'table_name', d.table_name, 'amount', d.amount, 'kind', d.kind,
    'from_date', coalesce(o.work_date, left(d.created_at, 10)), 'from_shift', o.shift,
    'chiu_report', public.app__ca_no_chiu(d.id), 'chiu_label', public.app__ca_mo_nhan_ca(public.app__ca_no_chiu(d.id)),
    'closed', d.closed_at is not null,
    'truoc_kind', (select n.kind from public.ca_no_nhan n join public.shift_reports x on x.id = n.report_id
                    where n.debt_id = d.id and n.report_id <> p_report order by public.app__ca_mo_ord(x.work_date, x.shift) desc limit 1))
  from (select 1) one left join public.shift_reports o on o.id = d.report_id
$$;

create or replace function public.app_ca_mo_xem(p_report bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; r public.shift_reports; b public.branches; t jsonb; m public.ca_mo; cho boolean; st text; en text;
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  select * into b from public.branches where id = r.branch_id;
  select bs.start_time, bs.end_time into st, en from public.app__bs_ngay(r.branch_id, r.work_date) bs join public.shifts s on s.id = bs.shift_id where s.name = r.shift limit 1;
  t := public.app__ca_mo_truoc(r.id);
  cho := t is not null and (t ->> 'id') is not null and coalesce(t ->> 'status', '') <> 'hoan_thanh';
  select * into m from public.ca_mo where report_id = r.id;
  return jsonb_build_object(
    'report', jsonb_build_object('id', r.id, 'branch_id', r.branch_id, 'branch_code', coalesce(b.display_code, b.code), 'work_date', r.work_date,
                                 'shift', r.shift, 'start_time', st, 'end_time', en, 'status', r.status),
    'truoc', t, 'cho', cho,
    'bat_buoc', m.report_id is null and r.status = 'dang_chot' and r.work_date >= '2026-12-16'
                and r.work_date >= to_char(public.vn_now()::date - 1, 'YYYY-MM-DD'),
    'viec', case when cho then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'content', h.content, 'from_date', o.work_date, 'from_shift', o.shift,
                   'created_by_name', public.app__acc_name(h.created_by), 'done', h.done_at is not null) order by o.work_date, h.id)
              from public.handover_items h join public.shift_reports o on o.id = h.report_id
             where h.branch_id = r.branch_id and h.report_id <> r.id
               and case when m.report_id is not null then m.viec_ids @> to_jsonb(h.id)
                        else h.done_at is null and public.app__ca_mo_ord(o.work_date, o.shift) < public.app__ca_mo_ord(r.work_date, r.shift) end), '[]') end,
    'no', case when cho or m.report_id is not null then '[]'::jsonb
               else coalesce((select jsonb_agg(public.app__ca_mo_no_json(d, r.id) order by d.id) from public.app__ca_mo_nos(r.id) d), '[]') end,
    'mo', case when m.report_id is null then null else jsonb_build_object('opened_by_name', public.app__acc_name(m.opened_by), 'opened_at', m.opened_at,
               'muon', m.muon, 'truoc_note', m.truoc_note) end,
    'nhan', coalesce((select jsonb_agg(public.app__ca_mo_no_json(d, r.id) || jsonb_build_object('nhan', n.kind) order by d.id)
                       from public.ca_no_nhan n join public.shift_debts d on d.id = n.debt_id where n.report_id = r.id), '[]'));
end $$;

create or replace function public.app_ca_mo(p_report bigint, p_nhan jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts; r public.shift_reports; t jsonb; ids bigint[]; got jsonb := coalesce(p_nhan, '[]'::jsonb); thieu int; la int;
        luc text := to_char(public.vn_now(), 'YYYY-MM-DD HH24:MI:SS'); st text; moc timestamp;
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_report for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  if exists (select 1 from public.ca_mo where report_id = r.id) then return public.app_ca_mo_xem(r.id); end if;
  if r.status <> 'dang_chot' then raise exception 'Phiếu chốt ca này đã gửi, không mở ca được nữa.'; end if;
  t := public.app__ca_mo_truoc(r.id);
  if t is not null and (t ->> 'id') is not null and coalesce(t ->> 'status', '') <> 'hoan_thanh' then
    raise exception 'Ca % chưa gửi phiếu chốt ca — chờ ca trước gửi rồi mới mở ca.', t ->> 'shift'; end if;
  if jsonb_typeof(got) <> 'array' then raise exception 'Dữ liệu kiểm khách nợ không đúng.'; end if;
  select coalesce(array_agg(d.id), '{}') into ids from public.app__ca_mo_nos(r.id) d;
  select count(*) into la from jsonb_array_elements(got) x
   where not ((x ->> 'debt_id')::bigint = any(ids)) or coalesce(x ->> 'kind', '') not in ('ngoi', 'khong');
  if la > 0 then raise exception 'Danh sách khách nợ đã đổi — tải lại trang rồi kiểm lại.'; end if;
  select count(*) into thieu from unnest(ids) i where not exists (select 1 from jsonb_array_elements(got) x where (x ->> 'debt_id')::bigint = i);
  if thieu > 0 then raise exception 'Còn % khoản khách nợ chưa kiểm.', thieu; end if;
  insert into public.ca_no_nhan(debt_id, report_id, kind, by_account, at)
  select distinct on ((x ->> 'debt_id')::bigint) (x ->> 'debt_id')::bigint, r.id, x ->> 'kind', a.id, luc from jsonb_array_elements(got) x
  on conflict (debt_id, report_id) do nothing;
  select bs.start_time into st from public.app__bs_ngay(r.branch_id, r.work_date) bs join public.shifts s on s.id = bs.shift_id where s.name = r.shift limit 1;
  moc := greatest(case when st ~ '^\d{1,2}:\d{2}' then r.work_date::date + st::time end,
                  case when (t ->> 'completed_at') ~ '^\d{4}-\d{2}-\d{2}' then (t ->> 'completed_at')::timestamp end);
  insert into public.ca_mo(report_id, opened_by, opened_at, muon, truoc_note, viec_ids)
  values (r.id, a.id, luc, moc is not null and public.vn_now() > moc + interval '30 minutes',
          case when t is null then null when (t ->> 'id') is null then 'Ca ' || (t ->> 'shift') || ' ' || to_char((t ->> 'work_date')::date, 'DD/MM') || ' không có phiếu chốt ca' end,
          coalesce((select jsonb_agg(h.id order by h.id) from public.handover_items h join public.shift_reports o on o.id = h.report_id
                     where h.branch_id = r.branch_id and h.report_id <> r.id and h.done_at is null
                       and public.app__ca_mo_ord(o.work_date, o.shift) < public.app__ca_mo_ord(r.work_date, r.shift)), '[]'))
  on conflict (report_id) do nothing;
  perform public.app_log('mo_ca', 'report=' || r.id);
  return public.app_ca_mo_xem(r.id);
end $$;

create or replace function public.app_ca_mo_ngay(p_date text, p_branch bigint default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a public.accounts;
begin
  a := public.app__need('chot_ca');
  return jsonb_build_object('tu', '2026-12-16', 'ds', coalesce((select jsonb_agg(jsonb_build_object(
      'report_id', r.id, 'branch_id', r.branch_id, 'shift', r.shift, 'opened_at', m.opened_at, 'opened_by_name', public.app__acc_name(m.opened_by),
      'muon', coalesce(m.muon, false), 'n_khong', (select count(*) from public.ca_no_nhan n where n.report_id = r.id and n.kind = 'khong'),
      'cho', coalesce((select (t ->> 'id') is not null and coalesce(t ->> 'status', '') <> 'hoan_thanh' from (select public.app__ca_mo_truoc(r.id) t) z), false)))
    from public.shift_reports r left join public.ca_mo m on m.report_id = r.id
   where r.work_date = p_date and (p_branch is null or r.branch_id = p_branch) and public.app__ca_chain(r.shift)), '[]'));
end $$;

do $q$
declare f text;
begin
  foreach f in array array['public.app__ca_mo_ord(text,text)', 'public.app__ca_mo_truoc(bigint)', 'public.app__ca_no_chiu(bigint)', 'public.app__ca_mo_nhan_ca(bigint)',
                           'public.app__ca_mo_nos(bigint)', 'public.app__ca_mo_no_json(public.shift_debts,bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.app_ca_mo_xem(bigint)', 'public.app_ca_mo(bigint,jsonb)', 'public.app_ca_mo_ngay(text,bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $q$;

insert into public.app_migrations(file) values ('309_mo_ca_dau_gio.sql') on conflict (file) do nothing;
