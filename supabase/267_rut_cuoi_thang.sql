-- 267 — Rút tiền cuối tháng trong Chốt tháng (anh Tiến chốt 03/12/2026).
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-03-rut-tien-cuoi-thang-design.md
--  1. Sổ quỹ: mỗi (tháng, loại tiền) có phiếu rút cuối tháng thì có dòng "Lệch quỹ cuối tháng" = theo sổ − thực tế, quỹ cuối tháng về 0.
--  2. Phiếu rút cuối tháng: ghi ngày cuối tháng, mỗi quán / tháng / loại tiền một phiếu, cho nhập 0.
--  3. Chốt tháng: chỉ Chủ; phải có phiếu cuối tháng của cả tiền mặt lẫn tài khoản (Chủ đã nhận); còn lệch thì phải chọn Quán chịu / Quản lý chịu.
--  4. Mở lại tháng: gỡ cách xử lý lệch (khoản trừ lương đã khoá lương thì bị chặn).
-- VÙNG KHOÁ: tiền (sổ quỹ, chốt tháng) + lương (khoản trừ lương của quản lý). Chạy lại nhiều lần không sao.

create table if not exists public.fin_month_gaps (
  branch_id bigint not null references public.branches(id),
  month text not null,
  method text not null check (method in ('tien_mat', 'chuyen_khoan')),
  book bigint not null, actual bigint not null, gap bigint not null,
  quan_chiu bigint not null default 0, reason text, fin_entry_id bigint,
  rows_sum bigint not null default 0,   -- tổng các dòng sổ quỹ (gốc) của tháng lúc chốt — tệp 268 dùng để chặn ghi lùi
  by_account bigint, at text not null default public.vn_now_text(),
  primary key (branch_id, month, method));
create table if not exists public.fin_month_gap_people (
  id bigserial primary key,
  branch_id bigint not null, month text not null, method text not null,
  employee_id bigint not null, amount bigint not null check (amount > 0), shortfall_id bigint);
alter table public.fin_month_gaps enable row level security;
alter table public.fin_month_gap_people enable row level security;
revoke all on public.fin_month_gaps, public.fin_month_gap_people from public, anon, authenticated;
revoke all on sequence public.fin_month_gap_people_id_seq from public, anon, authenticated;

-- phiếu rút cuối tháng được nhập 0 (không có tiền để rút vẫn phải ghi)
alter table public.fund_withdrawals drop constraint if exists fund_withdrawals_amount_check;
alter table public.fund_withdrawals add constraint fund_withdrawals_amount_check check (amount >= 0);

insert into public.fin_categories(kind, name, sort_order, active, sys_key)
select 'chi', 'Lệch quỹ cuối tháng', 96, 1, 'lech_thang'
 where not exists (select 1 from public.fin_categories where sys_key = 'lech_thang');

create or replace function public.app__thang_cuoi(p_month text) returns text language sql immutable set search_path to 'public' as $$
  select to_char((p_month || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD') $$;

-- ===== 1. Sổ quỹ =====
-- thân hàm sổ quỹ hiện tại → app__fund_rows_goc (chỉ chép lần đầu)
do $$ declare d text; begin
  if not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'app__fund_rows_goc') then
    d := pg_get_functiondef('public.app__fund_rows(bigint,text,text)'::regprocedure);
    if position('FUNCTION public.app__fund_rows(' in d) = 0 then raise exception '267: không thấy đầu hàm app__fund_rows.'; end if;
    execute replace(d, 'FUNCTION public.app__fund_rows(', 'FUNCTION public.app__fund_rows_goc(');
  end if; end $$;

-- lệch quỹ cuối tháng của từng (tháng, loại tiền): tháng đã chốt lấy số đã lưu; tháng chưa chốt tính từ sổ
create or replace function public.app__fund_lech(p_branch bigint)
 returns table(month text, method text, d text, book bigint, actual bigint, gap bigint)
 language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
declare st text := public.app__fund_start(); e0 text; dmax text;
begin
  return query select g.month, g.method, public.app__thang_cuoi(g.month), g.book, g.actual, g.gap from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(g.month)) into e0 from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(left(w.wdate, 7))) into dmax from public.fund_withdrawals w
   where w.branch_id = p_branch and w.kind = 'cuoi_thang' and w.wdate >= st and (e0 is null or w.wdate > e0);
  if dmax is null then return; end if;
  return query
  with w as (select left(x.wdate, 7) m, x.method, sum(x.amount)::bigint actual from public.fund_withdrawals x
              where x.branch_id = p_branch and x.kind = 'cuoi_thang' and x.wdate >= st and (e0 is null or x.wdate > e0) group by 1, 2),
       r as materialized (select y.d, y.method, y.amount
                            from public.app__fund_rows_goc(p_branch, case when e0 is null then st else to_char(e0::date + 1, 'YYYY-MM-DD') end, dmax) y),
       c as (select w.m, w.method, public.app__thang_cuoi(w.m) d, w.actual,
                    (case when e0 is null then coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = w.method), 0) else 0 end
                      + coalesce((select sum(r.amount) from r where r.method = w.method and r.d <= public.app__thang_cuoi(w.m)), 0))::bigint cum
               from w),
       k as (select c.*, c.cum - coalesce(lag(c.cum) over (partition by c.method order by c.m), 0) g from c)
  select k.m, k.method, k.d, (k.g + k.actual)::bigint, k.actual, k.g::bigint from k;
end $$;

create or replace function public.app__fund_rows(p_branch bigint, p_from text, p_to text)
 returns table(d text, method text, typ text, label text, amount bigint, auto boolean, ref jsonb)
 language sql stable security definer set search_path to 'public' as $$
  select * from public.app__fund_rows_goc(p_branch, p_from, p_to)
  union all
  select l.d, l.method, 'lech_thang'::text,
         'Lệch quỹ cuối tháng ' || to_char(l.d::date, 'MM/YYYY') || case when l.gap > 0 then ' · thiếu' else ' · thừa' end
           || ' (theo sổ ' || public.app__vnd(l.book) || ' · thực tế rút ' || public.app__vnd(l.actual) || ')',
         -l.gap, true, jsonb_build_object('month', l.month)
    from public.app__fund_lech(p_branch) l
   where l.gap <> 0 and l.d between greatest(p_from, public.app__fund_start()) and p_to $$;

-- Sổ thu chi: thêm đúng dòng lệch đó (cột Luân chuyển để bản web cũ không vỡ; src = 'lech_thang')
do $$ declare d text; cu text := 'allit as (select * from it union all select * from lech),'; begin
  d := pg_get_functiondef('public.app_stc_month(bigint,text)'::regprocedure);
  if position('lech_thang' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '267: không thấy đoạn cần vá trong app_stc_month.'; end if;
  execute replace(d, cu, $v$allit as (select * from it union all select * from lech
    union all   -- tệp 267: lệch quỹ cuối tháng (thiếu = ra khỏi quỹ, thừa = vào quỹ)
    select l.d, null::bigint, case when l.gap > 0 then 'chi' else 'thu' end, case when l.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', abs(l.gap),
           'Lệch quỹ cuối tháng ' || to_char(l.d::date, 'MM/YYYY') || case when l.gap > 0 then ' · thiếu' else ' · thừa' end,
           'Theo sổ ' || public.app__vnd(l.book) || ' · thực tế rút ' || public.app__vnd(l.actual), null::text, null::bigint, true, true, null::text, null::text, false, null::text,
           'lt:' || l.month || ':' || case when l.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'lech_thang'
      from public.app__fund_lech(p_branch) l where l.gap <> 0 and l.d <= d1),$v$);
end $$;

-- tên người nợ của một dòng cột Nợ trong Sổ thu chi (để Chốt tháng gom "Nợ <tên>")
create or replace function public.app__stc_no_nguoi(p_id text, p_title text) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare k text := split_part(p_id, ':', 1); r text;
begin
  if k in ('dn', 'dc') then
    select coalesce(p.name, d.table_name) into r from public.shift_debts d left join public.debt_people p on p.id = d.person_id where d.id = nullif(split_part(p_id, ':', 2), '')::bigint;
  elsif k = 'l' then
    select case when l.kind = 'tra_ho' then 'Kho tổng' else p.name end into r from public.branch_loans l left join public.loan_people p on p.id = l.person_id where l.id = nullif(split_part(p_id, ':', 2), '')::bigint;
  elsif k = 'm' then
    select coalesce(p.name, d.table_name) into r from public.shift_debts d left join public.debt_people p on p.id = d.person_id
     where d.mv_report = nullif(split_part(p_id, ':', 2), '')::bigint and d.mv_key = substr(p_id, length(split_part(p_id, ':', 1) || ':' || split_part(p_id, ':', 2)) + 2) limit 1;
    if r is null then
      select case when l.kind = 'tra_ho' then 'Kho tổng' else p.name end into r from public.branch_loans l left join public.loan_people p on p.id = l.person_id
       where l.report_id = nullif(split_part(p_id, ':', 2), '')::bigint and l.mkey = substr(p_id, length(split_part(p_id, ':', 1) || ':' || split_part(p_id, ':', 2)) + 2) limit 1;
    end if;
    if r is null and p_title like 'Khách mượn – %' then r := substr(p_title, length('Khách mượn – ') + 1); end if;
  end if;
  return nullif(trim(coalesce(r, '')), '');
exception when others then return null;
end $$;

do $$ declare d text; cu text := $v$'who', null, 'to_qn', x.to_qn$v$; begin
  d := pg_get_functiondef('public.app_stc_month(bigint,text)'::regprocedure);
  if position('app__stc_no_nguoi' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '267: không thấy chỗ ghi tên người nợ trong app_stc_month.'; end if;
  execute replace(d, cu, $v$'who', case when x.col = 'no' then public.app__stc_no_nguoi(x.id, x.title) end, 'to_qn', x.to_qn$v$);
end $$;

-- ===== 2. Phiếu rút cuối tháng =====
do $$ declare d text; cu text := $v$  if amt is null or amt <= 0 then raise exception 'Nhập số tiền rút lớn hơn 0.'; end if;$v$; begin
  d := pg_get_functiondef('public.app_fund_withdraw_save(bigint,jsonb)'::regprocedure);
  if position($v$amt = 0 and k <> 'cuoi_thang'$v$ in d) > 0 then return; end if;   -- đã vá (dấu nhận không phụ thuộc số tệp)
  if position(cu in d) = 0 then raise exception '267: không thấy đoạn cần vá trong app_fund_withdraw_save.'; end if;
  execute replace(d, cu, $v$  if amt is null or amt < 0 or (amt = 0 and k <> 'cuoi_thang') then raise exception 'Nhập số tiền rút lớn hơn 0.'; end if;
  if k = 'cuoi_thang' then   -- tệp 267
    if d <> public.app__thang_cuoi(left(d, 7)) then raise exception 'Phiếu rút cuối tháng phải ghi ngày cuối tháng (%).', to_char(public.app__thang_cuoi(left(d, 7))::date, 'DD/MM/YYYY'); end if;
    if left(d, 7) >= to_char(public.vn_now(), 'YYYY-MM') then raise exception 'Hết tháng mới rút cuối tháng được.'; end if;
    if exists (select 1 from public.fund_withdrawals w where w.branch_id = br and w.kind = 'cuoi_thang' and w.method = m and left(w.wdate, 7) = left(d, 7) and w.id is distinct from p_id) then
      raise exception 'Tháng này đã có phiếu rút cuối tháng % — sửa phiếu đó, không tạo thêm.', case when m = 'tien_mat' then 'tiền mặt' else 'tài khoản' end;
    end if;
  end if;$v$);
end $$;

-- ===== 3. Chốt tháng =====
-- người có thể chịu phần thiếu: Quản lý / Quản lý tổng còn dùng, có hồ sơ nhân viên
create or replace function public.app__fin_ql(p_branch bigint) returns table(employee_id bigint, name text, cua_quan boolean)
 language sql stable security definer set search_path to 'public' as $$
  select a.employee_id, public.app__acc_name(a.id),
         exists (select 1 from public.fin_branch_managers m where m.account_id = a.id and m.branch_id = p_branch)
    from public.accounts a
   where coalesce(a.locked, 0) = 0 and a.employee_id is not null and a.system_role in ('ql', 'ql_tong') $$;

-- khối "rut" của trang Chốt tháng
create or replace function public.app__fin_rut(p_branch bigint, p_month text, p_moves jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); res jsonb := '{}'; m text; l record; w public.fund_withdrawals; bk bigint; dups jsonb;
begin
  foreach m in array array['tien_mat', 'chuyen_khoan'] loop
    select * into l from public.app__fund_lech(p_branch) x where x.month = p_month and x.method = m;
    select * into w from public.fund_withdrawals x where x.branch_id = p_branch and x.kind = 'cuoi_thang' and x.method = m and left(x.wdate, 7) = p_month order by x.id limit 1;
    bk := case when l.month is not null then l.book else public.app__fund_balance(p_branch, m, d1) end;
    res := res || jsonb_build_object(case when m = 'tien_mat' then 'tm' else 'ck' end, jsonb_build_object(
      'book', bk, 'actual', l.actual, 'gap', l.gap,
      'slip', case when w.id is null then null else jsonb_build_object('id', w.id, 'amount', w.amount, 'status', w.status, 'note', w.note,
                 'by', public.app__acc_name(w.created_by), 'at', w.created_at, 'received_by', public.app__acc_name(w.received_by), 'received_at', w.received_at) end));
  end loop;
  -- khoản nghi ghi trùng: cùng ngày, cùng số tiền, cùng loại tiền — một bên là chi, một bên là nợ quản lý ghi "tiền đưa từ quỹ"
  select coalesce(jsonb_agg(jsonb_build_object('debt_id', q.id, 'date', q.dd, 'amount', q.amount, 'pm', q.pm, 'no', q.table_name, 'chi', q.chi) order by q.dd, q.id), '[]') into dups
    from (select dd.id, left(dd.created_at, 10) dd, dd.amount, case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end pm, dd.table_name,
                 coalesce((select e.note from public.fin_entries e where e.branch_id = p_branch and e.kind = 'chi' and not coalesce(e.no_fund, false)
                            and e.entry_date = left(dd.created_at, 10) and e.amount = dd.amount
                            and e.pay_method = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end order by e.id limit 1),
                          (select v ->> 'note' from jsonb_array_elements(coalesce(p_moves, '[]')) v
                            where v ->> 'date' = left(dd.created_at, 10) and (v ->> 'amount')::bigint = -dd.amount
                              and v ->> 'kind' = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end limit 1)) chi
            from public.shift_debts dd
           where dd.branch_id = p_branch and dd.fund_out = 1 and dd.report_id is null and left(dd.created_at, 10) between d0 and d1) q
   where q.chi is not null;
  return res || jsonb_build_object(
    'ready', p_month < to_char(public.vn_now(), 'YYYY-MM'), 'date', d1,
    'bank_real', (public.app__fund_bank_actual(p_branch, d1) ->> 'amount')::bigint,
    'dups', dups,
    'managers', coalesce((select jsonb_agg(jsonb_build_object('employee_id', q.employee_id, 'name', q.name, 'cua_quan', q.cua_quan) order by q.cua_quan desc, q.name) from public.app__fin_ql(p_branch) q), '[]'),
    'can_close', coalesce((public.app_account()).system_role, '') = 'chu',
    'xu_ly', coalesce((select jsonb_agg(jsonb_build_object('method', g.method, 'book', g.book, 'actual', g.actual, 'gap', g.gap, 'quan_chiu', g.quan_chiu, 'reason', g.reason,
                 'people', coalesce((select jsonb_agg(jsonb_build_object('employee_id', p.employee_id, 'name', (select e.name from public.employees e where e.id = p.employee_id), 'amount', p.amount) order by p.id)
                                       from public.fin_month_gap_people p where p.branch_id = g.branch_id and p.month = g.month and p.method = g.method), '[]')) order by g.method desc)
                         from public.fin_month_gaps g where g.branch_id = p_branch and g.month = p_month), '[]'));
end $$;

do $$ declare d text; cu text := $v$  return public.app__fin_full(p_branch, p_month) || jsonb_build_object($v$; begin
  d := pg_get_functiondef('public.app_fin_month(bigint,text)'::regprocedure);
  if position('app__fin_rut' in d) > 0 then return; end if;
  if position(cu in d) = 0 or position('begin' || chr(10) in d) = 0 then raise exception '267: không thấy đoạn cần vá trong app_fin_month.'; end if;
  d := replace(d, 'AS $function$' || chr(10) || 'begin', 'AS $function$' || chr(10) || 'declare j jsonb;' || chr(10) || 'begin');
  d := replace(d, cu, $v$  j := public.app__fin_full(p_branch, p_month);
  return j || jsonb_build_object('rut', public.app__fin_rut(p_branch, p_month, j -> 'moves'),   -- tệp 267
$v$);
  execute d;
end $$;

-- ghi cách xử lý lệch lúc chốt tháng. p_lech = [{method, quan_chiu, reason, people: [{employee_id, amount}]}]
create or replace function public.app__fin_lech_ghi(p_branch bigint, p_month text, p_lech jsonb, p_by bigint)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare d1 text := public.app__thang_cuoi(p_month); m text; ten text; l record; lj jsonb; x jsonb; pp jsonb; ps bigint; qc bigint; rs text; rid bigint; sid bigint; eid bigint; fid bigint;
        thang text := to_char((p_month || '-01')::date, 'MM/YYYY');
begin
  select r.id into rid from public.shift_reports r where r.branch_id = p_branch and r.work_date between p_month || '-01' and d1 and r.status = 'hoan_thanh'
   order by r.work_date desc, array_position(public.app__shifts(), r.shift) desc limit 1;
  -- đọc lệch của cả hai loại tiền TRƯỚC khi lưu (lưu một dòng là tháng đó chuyển sang số đã lưu)
  select coalesce(jsonb_object_agg(q.method, to_jsonb(q)), '{}') into lj from public.app__fund_lech(p_branch) q where q.month = p_month;
  foreach m in array array['tien_mat', 'chuyen_khoan'] loop
    ten := case when m = 'tien_mat' then 'tiền mặt' else 'tài khoản' end;
    select v ->> 'month' as month, (v ->> 'book')::bigint as book, (v ->> 'actual')::bigint as actual, (v ->> 'gap')::bigint as gap into l from (select lj -> m as v) z;
    if l.month is null then
      raise exception 'Chưa nhập số rút cuối tháng của % — nhập ở bước ① Rút tiền cuối tháng (không có tiền để rút thì nhập 0).', ten;
    end if;
    select v into x from jsonb_array_elements(coalesce(p_lech, '[]')) v where v ->> 'method' = m limit 1;
    pp := coalesce(x -> 'people', '[]'); rs := nullif(trim(coalesce(x ->> 'reason', '')), ''); fid := null; qc := 0;
    select coalesce(sum((v ->> 'amount')::bigint), 0) into ps from jsonb_array_elements(pp) v;
    if l.gap <> 0 then
      if x is null then raise exception 'Quỹ % cuối tháng còn lệch % — chọn Quán chịu hay Quản lý chịu rồi mới chốt.', ten, public.app__vnd(abs(l.gap)); end if;
      if l.gap < 0 then   -- thừa: thu khác
        if ps <> 0 then raise exception 'Quỹ % thừa tiền thì không chọn Quản lý chịu.', ten; end if;
        if rs is null then raise exception 'Ghi lý do thừa quỹ %.', ten; end if;
        qc := l.gap;
        insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
        values (p_branch, d1, 'thu', public.app__fin_nhom('thu_khac'), -l.gap, 'Thừa quỹ ' || ten || ' cuối tháng ' || thang || ' · ' || rs, m, p_by, p_by, true) returning id into fid;
      else
        if exists (select 1 from jsonb_array_elements(pp) v where coalesce((v ->> 'amount')::bigint, 0) <= 0) then raise exception 'Số tiền từng người chịu phải lớn hơn 0.'; end if;
        if exists (select 1 from jsonb_array_elements(pp) v where not exists (select 1 from public.app__fin_ql(p_branch) q where q.employee_id = (v ->> 'employee_id')::bigint)) then
          raise exception 'Người chịu phải là Quản lý / Quản lý tổng đang làm.'; end if;
        if (select count(*) <> count(distinct v ->> 'employee_id') from jsonb_array_elements(pp) v) then raise exception 'Mỗi người chỉ ghi một dòng.'; end if;
        qc := coalesce((x ->> 'quan_chiu')::bigint, 0);
        if qc < 0 or ps + qc <> l.gap then
          raise exception 'Quỹ % thiếu %: phần quản lý chịu (%) cộng phần quán chịu (%) phải bằng đúng số thiếu.', ten, public.app__vnd(l.gap), public.app__vnd(ps), public.app__vnd(qc); end if;
        if rs is null then raise exception 'Ghi lý do thiếu quỹ %.', ten; end if;
        if ps > 0 and rid is null then raise exception 'Tháng này không có ca nào để gắn khoản trừ lương.'; end if;
        if qc > 0 then
          insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
          values (p_branch, d1, 'chi', (select id from public.fin_categories where sys_key = 'lech_thang'), qc, 'Thiếu quỹ ' || ten || ' cuối tháng ' || thang || ' — quán chịu · ' || rs, m, p_by, p_by, true)
          returning id into fid;
        end if;
      end if;
    end if;
    insert into public.fin_month_gaps(branch_id, month, method, book, actual, gap, quan_chiu, reason, fin_entry_id, by_account, rows_sum)
    values (p_branch, p_month, m, l.book, l.actual, l.gap, qc, rs, fid, p_by,
            coalesce((select sum(r.amount) from public.app__fund_rows_goc(p_branch, p_month || '-01', d1) r where r.method = m), 0));
    if l.gap > 0 then
      for x in select * from jsonb_array_elements(pp) loop
        eid := (x ->> 'employee_id')::bigint;
        insert into public.shift_shortfalls(report_id, item, employee_id, amount, reason, created_by, status, auto_tru, status_note, status_by, status_at)
        values (rid, 'quy_thang', eid, (x ->> 'amount')::bigint, 'Thiếu quỹ ' || ten || ' cuối tháng ' || thang || ' · ' || rs, p_by, 'tru_luong', false, 'Thiếu quỹ cuối tháng', p_by, public.vn_now_text())
        returning id into sid;
        insert into public.fin_month_gap_people(branch_id, month, method, employee_id, amount, shortfall_id) values (p_branch, p_month, m, eid, (x ->> 'amount')::bigint, sid);
        perform public.app__notify_emp(eid, 'Bạn có khoản trừ lương — thiếu quỹ cuối tháng ' || thang,
          'Quỹ ' || ten || ' cuối tháng ' || thang || ' thiếu ' || public.app__vnd(l.gap) || ': bạn chịu ' || public.app__vnd((x ->> 'amount')::bigint) || E'\nLý do: ' || rs, '/cua-toi/khoan-am');
      end loop;
    end if;
  end loop;
end $$;

-- gỡ cách xử lý lệch khi mở lại tháng (gọi SAU khi đã xoá fin_month_closes)
create or replace function public.app__fin_lech_go(p_branch bigint, p_month text)
 returns void language plpgsql security definer set search_path to 'public' as $$
begin
  delete from public.shift_shortfalls s using public.fin_month_gap_people p
   where p.branch_id = p_branch and p.month = p_month and s.id = p.shortfall_id;   -- lương tháng đã khoá: chốt chặn của bảng lương tự báo
  delete from public.fin_month_gap_people where branch_id = p_branch and month = p_month;
  delete from public.fin_entries e using public.fin_month_gaps g where g.branch_id = p_branch and g.month = p_month and e.id = g.fin_entry_id;
  delete from public.fin_month_gaps where branch_id = p_branch and month = p_month;
end $$;

-- app_fin_close: thêm p_lech, chỉ Chủ, thay "lệch thì ghi lý do" bằng xử lý lệch mới
do $$ declare d text;
  c1 text := 'FUNCTION public.app_fin_close(p_branch bigint, p_month text, p_note text)';
  c2 text := '  a := public.app__fin_need(p_branch);';
  c3a text := $v$  if (j -> 'recon' ->> 'active')::boolean then$v$;
  c3b text := $v$  -- giữ cố định số chia quỹ ngoài của tháng$v$;
  i int; k int;
begin
  if exists (select 1 from pg_proc where oid = to_regprocedure('public.app_fin_close(bigint,text,text,jsonb)')) then return; end if;
  d := pg_get_functiondef('public.app_fin_close(bigint,text,text)'::regprocedure);
  i := position(c3a in d); k := position(c3b in d);
  if position(c1 in d) = 0 or position(c2 in d) = 0 or i = 0 or k = 0 or k < i then raise exception '267: không thấy đoạn cần vá trong app_fin_close.'; end if;
  d := left(d, i - 1) || $v$  perform public.app__fin_lech_ghi(p_branch, p_month, p_lech, a.id);   -- tệp 267: quỹ cuối tháng về 0, lệch phải có người chịu
$v$ || substr(d, k);
  d := replace(d, c1, 'FUNCTION public.app_fin_close(p_branch bigint, p_month text, p_note text, p_lech jsonb DEFAULT NULL::jsonb)');
  d := replace(d, c2, c2 || chr(10) || $v$  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ được chốt tháng.'; end if;   -- tệp 267$v$);
  execute d;
  drop function public.app_fin_close(bigint, text, text);
end $$;

do $$ declare d text; cu text := $v$  if not found then raise exception 'Tháng này chưa chốt.'; end if;$v$; begin
  d := pg_get_functiondef('public.app_fin_reopen(bigint,text,text)'::regprocedure);
  if position('app__fin_lech_go' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '267: không thấy đoạn cần vá trong app_fin_reopen.'; end if;
  execute replace(d, cu, cu || chr(10) || '  perform public.app__fin_lech_go(p_branch, p_month);   -- tệp 267');
end $$;

revoke execute on function public.app__thang_cuoi(text), public.app__fund_rows_goc(bigint, text, text), public.app__fund_lech(bigint), public.app__fund_rows(bigint, text, text),
  public.app__stc_no_nguoi(text, text), public.app__fin_ql(bigint), public.app__fin_rut(bigint, text, jsonb), public.app__fin_lech_ghi(bigint, text, jsonb, bigint), public.app__fin_lech_go(bigint, text) from public, anon, authenticated;
revoke execute on function public.app_fin_close(bigint, text, text, jsonb) from public, anon;
grant execute on function public.app_fin_close(bigint, text, text, jsonb) to authenticated;

insert into public.app_migrations(file) values ('267_rut_cuoi_thang.sql') on conflict (file) do nothing;
