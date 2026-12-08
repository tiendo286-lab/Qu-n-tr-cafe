-- 295 · Quỹ kho — 2 việc nhỏ sau soát cuối (anh Tiến 08/12/2026: "làm luôn 3 việc nhỏ"). Không đổi số tiền nào.
-- 1) Bù trừ đóng nợ Kho tổng CŨ NHẤT trước, tính theo ngày của khoản GỐC (phần còn lại sau thu / bù trừ một phần không bị xếp thành khoản mới).
-- 2) Chốt tháng (app__fin_rut, L10): khoản nợ tạo kèm "LHP chuyển vào tài khoản kho" không bị báo nghi trùng với nợ Kho tổng trong ca.
-- Chạy lại nhiều lần không sao. Bài thử trên bản sao: kiem_tra/quy_kho_295_ban_sao.sh

-- khoản gốc của một khoản nợ (lần ngược rest_of / split_from tới khoản không có cha)
create or replace function public.app__no_goc_id(p_debt bigint) returns bigint
language sql stable security definer set search_path to 'public' as $$
  with recursive t as (select d.id, coalesce(d.rest_of, d.split_from) cha, 0 n from public.shift_debts d where d.id = p_debt
    union all select d.id, coalesce(d.rest_of, d.split_from), t.n + 1 from public.shift_debts d join t on d.id = t.cha where t.n < 50)
  select id from t order by n desc limit 1
$$;
revoke all on function public.app__no_goc_id(bigint) from public, anon, authenticated;

create or replace function public.app__kho_bu_dong(p_kho bigint, p_tong bigint) returns void
language plpgsql security definer set search_path to 'public' as $$
declare con bigint := p_tong; d record; rid bigint; a public.accounts := public.app_account();
begin
  for d in select x.* from public.shift_debts x
             left join public.shift_debts g on g.id = public.app__no_goc_id(x.id)
             left join public.shift_reports r on r.id = coalesce(g.report_id, g.mv_report)
            where x.grp = 'kho' and x.closed_at is null and x.branch_id = public.app__kho_lhp()
            order by coalesce(r.work_date, left(g.created_at, 10)), g.id, x.id for update of x loop   -- tệp 295: theo ngày khoản gốc
    exit when con <= 0;
    rid := null;
    update public.shift_debts set closed_at = public.vn_now_text(), closed_by = a.id, closed_report_id = null, collect_kind = 'bu_tru', close_note = 'Bù trừ Quỹ kho #' || p_kho where id = d.id;
    if d.amount > con then
      insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, grp, family, fund_out, rest_of)
      values (d.branch_id, null, d.table_name, d.amount - con, 'Còn lại sau bù trừ Quỹ kho #' || p_kho, d.phone, a.id, public.vn_now_text(), d.kind, 'kho', coalesce(d.family, 0), 0, d.id)
      returning id into rid;
    end if;
    insert into public.kho_bu_no(kho_id, debt_id, rest_id) values (p_kho, d.id, rid);
    con := con - least(con, d.amount);
  end loop;
  if con > 0 then raise exception 'Bù trừ vượt số kho đang nợ LHP — tải lại trang.'; end if;
end $$;
revoke all on function public.app__kho_bu_dong(bigint, bigint) from public, anon, authenticated;

create or replace function pg_temp.va295(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '295: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '295: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;
select pg_temp.va295('public.app__fin_rut(bigint, text, jsonb)'::regprocedure,
  $c$   where dd.branch_id = p_branch and dd.report_id is null and dd.rest_of is null and dd.split_from is null and left(dd.created_at, 10) between d0 and d1;$c$,
  $c$   where dd.branch_id = p_branch and dd.report_id is null and dd.rest_of is null and dd.split_from is null and left(dd.created_at, 10) between d0 and d1
     and not exists (select 1 from public.kho_quy z where z.debt_id = dd.id);   -- tệp 295: nợ tạo kèm "LHP chuyển vào tài khoản kho" không phải ghi trùng$c$,
  'tệp 295: nợ tạo kèm');

insert into public.app_migrations(file) values ('295_quy_kho_viec_nho.sql') on conflict (file) do nothing;
