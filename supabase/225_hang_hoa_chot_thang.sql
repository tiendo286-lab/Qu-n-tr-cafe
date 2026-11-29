-- Hàng hoá một trang — đợt 4: thẻ Chốt tháng tiền hàng kho tổng (anh Tiến duyệt mẫu 30/11/2026).
--  * Chốt MỘT lần mỗi tháng cho cả 4 cơ sở. Chặn chốt khi còn: lần nhận của tháng chưa xong các bước (chưa nhận / chưa quản lý đối soát /
--    chưa có hoá đơn kho / chưa kế toán đối soát) — gồm cả hàng thừa chưa có hoá đơn. Hàng thiếu chờ giao bù KHÔNG chặn (không ảnh hưởng tiền).
--  * Bảng theo cơ sở: Hoá đơn kho · Hoá đơn hàng thừa · Tổng tiền hàng · Đã trả · Còn nợ. Tổng tiền hàng = tổng hoá đơn kho có ngày giao
--    trong tháng (đúng số Chốt tháng tài chính đang lấy — không đổi cách tính tiền).
--  * Chốt xong: lần nhận của tháng không sửa được (máy chủ chặn); nhận hàng giao bù vẫn được.
--  * Thanh toán (sau khi chốt): ghi số đã trả kho theo cơ sở, nhiều lần, không quá số còn nợ. Chỉ ghi nhận ở đây (không tự tạo phiếu Sổ thu chi).
--  * Quyền: Chốt & Thanh toán = Chủ hoặc Kế toán; Mở lại = chỉ Chủ, bắt buộc lý do. Quản lý xem.
--  Chạy lại nhiều lần không lỗi.

create table if not exists public.hh_month_closes (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  locked_at text not null default public.vn_now_text(),
  locked_by bigint,
  totals jsonb not null default '{}'                       -- số đứng yên lúc chốt: {branch_id: tổng tiền hàng}
);
create table if not exists public.hh_month_payments (
  id bigserial primary key,
  month text not null, branch_id bigint not null references public.branches(id),
  amount bigint not null check (amount > 0), how text, note text,
  created_by bigint, created_at text not null default public.vn_now_text()
);
create index if not exists hh_month_payments_m on public.hh_month_payments(month, branch_id);
create table if not exists public.hh_month_log (
  id bigserial primary key,
  month text not null, kind text not null,                  -- chot · tra · mo_lai
  branch_id bigint, amount bigint, note text,
  created_by bigint, created_at text not null default public.vn_now_text()
);
create index if not exists hh_month_log_m on public.hh_month_log(month, id);
alter table public.hh_month_closes enable row level security;
alter table public.hh_month_payments enable row level security;
alter table public.hh_month_log enable row level security;
revoke all on public.hh_month_closes, public.hh_month_payments, public.hh_month_log from anon, authenticated;

-- ---------------------------------------------------------------- tiện ích
create or replace function public.app__hh_locked(p_date text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_date is not null and exists (select 1 from public.hh_month_closes c where c.month = left(p_date, 7))
$$;
create or replace function public.app__hh_is_chu() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((public.app_account()).system_role = 'chu', false)
$$;
-- bước còn dở của một lần nhận (null = xong)
create or replace function public.app__hh_step_left(i public.delivery_invoices) returns text
language sql stable as $$
  select case when i.state = 'dang_chuyen' then 'Chưa nhận hàng'
              when i.recon_at is null then 'Chưa quản lý đối soát'
              when i.doc_no is null then case when i.split_from is not null then 'Hàng thừa chưa có hoá đơn kho' else 'Chưa ghép hoá đơn kho' end
              when i.split_from is null and i.kt_at is null then 'Chưa kế toán đối soát'
              else null end
$$;

-- ---------------------------------------------------------------- web đọc thẻ Chốt tháng
create or replace function public.app_hh_month(p_month text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.hh_month_closes; kt boolean := coalesce(public.app_can('ke_toan'), false); chu boolean := public.app__hh_is_chu();
begin
  if not (kt or chu or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  select * into c from public.hh_month_closes where month = p_month;
  return jsonb_build_object('month', p_month, 'locked', c.month is not null, 'locked_at', c.locked_at, 'locked_by', public.app__acc_name(c.locked_by),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('branch_id', b.id, 'code', coalesce(b.display_code, b.code),
               'hd', x.hd, 'th', x.th, 'tot', x.hd + x.th, 'paid', x.paid, 'owe', x.hd + x.th - x.paid) order by b.sort_order, b.id)
             from public.branches b
             cross join lateral (select
               coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = p_month and i.doc_no is not null and i.split_from is null), 0)::bigint hd,
               coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = p_month and i.doc_no is not null and i.split_from is not null), 0)::bigint th,
               coalesce((select sum(p.amount) from public.hh_month_payments p where p.branch_id = b.id and p.month = p_month), 0)::bigint paid) x
            where b.status = 'Đang hoạt động' or x.hd + x.th + x.paid > 0), '[]'),
    'not_done', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = i.branch_id),
               'date', i.work_date, 'doc_no', i.doc_no, 'step', public.app__hh_step_left(i), 'split_from', i.split_from) order by i.work_date, i.id)
             from public.delivery_invoices i where left(i.work_date, 7) = p_month and public.app__hh_step_left(i) is not null), '[]'),
    'wait_bu', (select count(*) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id
                 where f.kind = 'bu' and f.status = 'cho' and left(i.work_date, 7) <= p_month),
    'log', coalesce((select jsonb_agg(jsonb_build_object('kind', g.kind, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = g.branch_id),
               'amount', g.amount, 'note', g.note, 'by', public.app__acc_name(g.created_by), 'at', g.created_at) order by g.id desc)
             from public.hh_month_log g where g.month = p_month), '[]'),
    'can_lock', kt or chu, 'can_pay', kt or chu, 'can_reopen', chu);
end $$;

-- ---------------------------------------------------------------- chốt / thanh toán / mở lại
create or replace function public.app_hh_month_lock(p_month text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); n int; tot jsonb;
begin
  if not (coalesce(public.app_can('ke_toan'), false) or public.app__hh_is_chu()) then raise exception 'Chỉ Chủ hoặc Kế toán được chốt tháng hàng hoá.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  perform pg_advisory_xact_lock(hashtext('hh_month_' || p_month));
  if exists (select 1 from public.hh_month_closes where month = p_month) then raise exception 'Tháng % đã chốt rồi.', p_month; end if;
  select count(*) into n from public.delivery_invoices i where left(i.work_date, 7) = p_month and public.app__hh_step_left(i) is not null;
  if n > 0 then raise exception 'Còn % lần nhận của tháng chưa xong các bước (ảnh hưởng tiền) — xử lý xong rồi mới chốt.', n; end if;
  select coalesce(jsonb_object_agg(i.branch_id::text, s), '{}') into tot from (select branch_id, sum(total)::bigint s from public.delivery_invoices i
     where left(i.work_date, 7) = p_month and i.doc_no is not null group by branch_id) i;
  insert into public.hh_month_closes(month, locked_by, totals) values (p_month, a.id, tot);
  insert into public.hh_month_log(month, kind, amount, created_by) values (p_month, 'chot', (select coalesce(sum(value::bigint), 0) from jsonb_each_text(tot)), a.id);
  perform public.app_log('hang_hoa_chot_thang', p_month);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.app_hh_month_pay(p_month text, p_branch bigint, p_amount bigint, p_how text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); owe bigint;
begin
  if not (coalesce(public.app_can('ke_toan'), false) or public.app__hh_is_chu()) then raise exception 'Chỉ Chủ hoặc Kế toán được ghi thanh toán.'; end if;
  perform pg_advisory_xact_lock(hashtext('hh_month_' || coalesce(p_month, '')));
  if not exists (select 1 from public.hh_month_closes where month = p_month) then raise exception 'Chốt tháng trước rồi mới ghi thanh toán.'; end if;
  if not exists (select 1 from public.branches where id = p_branch) then raise exception 'Chọn cơ sở.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  select coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = p_branch and left(i.work_date, 7) = p_month and i.doc_no is not null), 0)
       - coalesce((select sum(p.amount) from public.hh_month_payments p where p.branch_id = p_branch and p.month = p_month), 0) into owe;
  if p_amount > owe then raise exception 'Nhiều hơn số còn nợ (% đ).', to_char(owe, 'FM999G999G999G990'); end if;
  insert into public.hh_month_payments(month, branch_id, amount, how, note, created_by) values (p_month, p_branch, p_amount, nullif(trim(coalesce(p_how, '')), ''), nullif(trim(coalesce(p_note, '')), ''), a.id);
  insert into public.hh_month_log(month, kind, branch_id, amount, note, created_by) values (p_month, 'tra', p_branch, p_amount, nullif(trim(coalesce(p_how, '')), ''), a.id);
  perform public.app_log('hang_hoa_tra_kho', p_month || ' cn=' || p_branch || ' ' || p_amount);
  return jsonb_build_object('ok', true, 'owe', owe - p_amount);
end $$;

create or replace function public.app_hh_month_reopen(p_month text, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not public.app__hh_is_chu() then raise exception 'Chỉ Chủ được mở lại tháng hàng hoá đã chốt.'; end if;
  if rs is null then raise exception 'Cần ghi lý do mở lại.'; end if;
  if not exists (select 1 from public.hh_month_closes where month = p_month) then raise exception 'Tháng này chưa chốt.'; end if;
  delete from public.hh_month_closes where month = p_month;   -- các lần đã trả giữ nguyên
  insert into public.hh_month_log(month, kind, note, created_by) values (p_month, 'mo_lai', rs, a.id);
  perform public.app_log('hang_hoa_mo_lai_thang', p_month || ': ' || rs);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- khoá: tháng đã chốt thì không đổi lần nhận / món của tháng đó
create or replace function public.app__hh_lock_inv() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and public.app__hh_locked(old.work_date) then
    raise exception 'Tháng % hàng hoá đã chốt — Chủ mở lại tháng trước khi sửa.', left(old.work_date, 7);
  end if;
  if tg_op in ('INSERT', 'UPDATE') and public.app__hh_locked(new.work_date) then
    raise exception 'Tháng % hàng hoá đã chốt — Chủ mở lại tháng trước khi sửa.', left(new.work_date, 7);
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists hh_lock_inv on public.delivery_invoices;
create trigger hh_lock_inv before insert or update or delete on public.delivery_invoices for each row execute function public.app__hh_lock_inv();

create or replace function public.app__hh_lock_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare w text;
begin
  select work_date into w from public.delivery_invoices where id = coalesce(new.invoice_id, old.invoice_id);
  if public.app__hh_locked(w) then raise exception 'Tháng % hàng hoá đã chốt — Chủ mở lại tháng trước khi sửa.', left(w, 7); end if;
  return coalesce(new, old);
end $$;
drop trigger if exists hh_lock_line on public.delivery_lines;
create trigger hh_lock_line before insert or update or delete on public.delivery_lines for each row execute function public.app__hh_lock_line();

revoke all on function public.app__hh_locked(text), public.app__hh_is_chu(), public.app__hh_step_left(public.delivery_invoices), public.app__hh_lock_inv(), public.app__hh_lock_line() from public, anon, authenticated;
revoke all on function public.app_hh_month(text), public.app_hh_month_lock(text), public.app_hh_month_pay(text, bigint, bigint, text, text), public.app_hh_month_reopen(text, text) from public, anon;
grant execute on function public.app_hh_month(text), public.app_hh_month_lock(text), public.app_hh_month_pay(text, bigint, bigint, text, text), public.app_hh_month_reopen(text, text) to authenticated;

insert into public.app_migrations(file) values ('225_hang_hoa_chot_thang.sql') on conflict (file) do nothing;
