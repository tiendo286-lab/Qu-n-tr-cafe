-- 269 — Chốt tháng: xác nhận tiền nguyên liệu kho tổng + khoản "anh trả ngoài" của một quán (anh Tiến chốt 03/12/2026).
--  1. Chủ bấm "Xác nhận đã đủ" tiền hàng kho tổng giao cho quán trong tháng; chưa xác nhận (hoặc số đã đổi sau khi xác nhận) thì chưa chốt tháng được.
--  2. Khoản Quỹ ngoài tính cho MỘT quán (tiền nhà anh trả ngoài…) chỉ bị khoá khi chính quán đó đã chốt tháng — trước đây cứ có một quán chốt là khoá cả tháng,
--     nên chốt xong quán đầu là không thêm được tiền nhà cho quán sau. Khoản chia cho nhiều quán giữ luật cũ.
-- VÙNG KHOÁ tiền (chốt tháng). Chạy lại nhiều lần không sao. Cần tệp 267 chạy trước.

create table if not exists public.fin_kho_ok (
  branch_id bigint not null references public.branches(id), month text not null, total bigint not null,
  by_account bigint, at text not null default public.vn_now_text(), primary key (branch_id, month));
alter table public.fin_kho_ok enable row level security;
revoke all on public.fin_kho_ok from public, anon, authenticated;

create or replace function public.app__fin_kho_tong(p_branch bigint, p_month text) returns bigint language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(i.total), 0)::bigint from public.delivery_invoices i
   where i.branch_id = p_branch and i.doc_no is not null and i.work_date between p_month || '-01' and public.app__thang_cuoi(p_month) $$;

create or replace function public.app_fin_kho_ok(p_branch bigint, p_month text, p_ok boolean)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app__fin_need(p_branch);
begin
  perform public.app__fin_month_ok(p_month);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ xác nhận tiền nguyên liệu kho tổng.'; end if;
  if public.app__fin_locked(p_branch, p_month || '-01') then raise exception 'Tháng này đã chốt.'; end if;
  if p_month >= to_char(public.vn_now(), 'YYYY-MM') then raise exception 'Hết tháng mới xác nhận được.'; end if;
  delete from public.fin_kho_ok where branch_id = p_branch and month = p_month;
  if coalesce(p_ok, false) then
    insert into public.fin_kho_ok(branch_id, month, total, by_account) values (p_branch, p_month, public.app__fin_kho_tong(p_branch, p_month), a.id);
  end if;
  perform public.app_log('chot_thang_kho_ok', 'branch=' || p_branch || ' ' || p_month || ' ' || case when coalesce(p_ok, false) then 'xac_nhan' else 'bo' end);
end $$;

do $$ declare d text; cu text := $v$'rut', public.app__fin_rut(p_branch, p_month, j -> 'moves'),$v$; begin
  d := pg_get_functiondef('public.app_fin_month(bigint,text)'::regprocedure);
  if position('fin_kho_ok' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '269: không thấy đoạn cần vá trong app_fin_month (cần tệp 267 trước).'; end if;
  execute replace(d, cu, cu || $v$
    'kho_ok', (select jsonb_build_object('total', k.total, 'by', public.app__acc_name(k.by_account), 'at', k.at, 'khop', k.total = public.app__fin_kho_tong(p_branch, p_month))
                 from public.fin_kho_ok k where k.branch_id = p_branch and k.month = p_month),   -- tệp 269$v$);
end $$;

do $$ declare d text; cu text := '  perform public.app__fin_lech_ghi(p_branch, p_month, p_lech, a.id);'; begin
  d := pg_get_functiondef('public.app_fin_close(bigint,text,text,jsonb)'::regprocedure);
  if position('fin_kho_ok' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '269: không thấy đoạn cần vá trong app_fin_close (cần tệp 267 trước).'; end if;
  execute replace(d, cu, $v$  if not exists (select 1 from public.fin_kho_ok k where k.branch_id = p_branch and k.month = p_month and k.total = public.app__fin_kho_tong(p_branch, p_month)) then   -- tệp 269
    raise exception 'Chưa xác nhận tiền nguyên liệu kho tổng của tháng (đang là %). Chủ bấm "Xác nhận đã đủ" ở khung Thu chi theo hạng mục; số đổi sau khi xác nhận thì xác nhận lại.', public.app__vnd(public.app__fin_kho_tong(p_branch, p_month));
  end if;
$v$ || cu);
end $$;

-- Quỹ ngoài: khoản tính cho một quán khoá theo quán đó
create or replace function public.app__ext_khoa(p_month text, p_mode text, p_branch bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select case when p_mode = 'mot' and p_branch is not null then public.app__fin_locked(p_branch, p_month || '-01') else public.app__ext_month_locked(p_month) end $$;

do $$ declare d text; begin
  d := pg_get_functiondef('public.app_ext_entry_save(bigint,jsonb)'::regprocedure);
  if position('app__ext_khoa' in d) = 0 then
    if position('public.app__ext_month_locked(left(old.entry_date, 7))' in d) = 0 or position('public.app__ext_month_locked(left(d, 7))' in d) = 0 then
      raise exception '269: không thấy đoạn cần vá trong app_ext_entry_save.'; end if;
    d := replace(d, 'public.app__ext_month_locked(left(old.entry_date, 7))', 'public.app__ext_khoa(left(old.entry_date, 7), old.alloc_mode, old.alloc_branch)');
    d := replace(d, 'public.app__ext_month_locked(left(d, 7))', 'public.app__ext_khoa(left(d, 7), md, ab)');
    execute d;
  end if;
  d := pg_get_functiondef('public.app_ext_entry_delete(bigint)'::regprocedure);
  if position('app__ext_khoa' in d) = 0 then
    if position('public.app__ext_month_locked(left(e.entry_date, 7))' in d) = 0 then raise exception '269: không thấy đoạn cần vá trong app_ext_entry_delete.'; end if;
    execute replace(d, 'public.app__ext_month_locked(left(e.entry_date, 7))', 'public.app__ext_khoa(left(e.entry_date, 7), e.alloc_mode, e.alloc_branch)');
  end if;
end $$;

-- khoản một quán được sửa sau khi quán khác đã chốt: bỏ số chia đã giữ cố định của riêng khoản đó (tính lại = trọn cho quán được chọn)
create or replace function public.app__ext_mot_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if NEW.alloc_mode = 'mot' then delete from public.ext_alloc_fixed f where f.entry_id = NEW.id; end if;
  return null;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.ext_entries'::regclass and tgname = 'z_ext_mot') then
    create trigger z_ext_mot after update on public.ext_entries for each row execute function public.app__ext_mot_trg();
  end if; end $$;

revoke execute on function public.app__fin_kho_tong(bigint, text), public.app__ext_khoa(text, text, bigint), public.app__ext_mot_trg() from public, anon, authenticated;
revoke execute on function public.app_fin_kho_ok(bigint, text, boolean) from public, anon;
grant execute on function public.app_fin_kho_ok(bigint, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('269_chot_thang_hang_muc.sql') on conflict (file) do nothing;
