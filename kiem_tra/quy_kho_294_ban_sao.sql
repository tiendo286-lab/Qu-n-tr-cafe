-- Ý thử tệp 294 trên BẢN SAO (chạy qua quy_kho_294_ban_sao.sh). Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …".
-- Ý có ghi dữ liệu chạy trong khối tự hoàn tác (raise 'HOANTAC' rồi bắt) để các ý sau thấy dữ liệu gốc.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai(p text) returns void language plpgsql as $f$
declare u uuid := (select auth_user_id from public.accounts where coalesce(locked, 0) = 0 and auth_user_id is not null and
          case p when 'kt' then login_name = 'KTTHU' when 'qlt' then system_role = 'ql_tong' else system_role = p end order by id limit 1);
begin perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;
create or replace function pg_temp.lai_giu() returns text language sql as $f$
  select string_agg(t.k || ' ' || t.v || '→' || coalesce(n.v::text, '?'), '; ') from public._qk294_truoc t
  left join lateral (select case when t.k like 'lai:%' then (public.app__fin_full(split_part(t.k, ':', 2)::bigint, split_part(t.k, ':', 3)) -> 'totals' ->> 'profit')::bigint
                                 else public.app__fund_balance(split_part(t.k, ':', 2)::bigint, split_part(t.k, ':', 3), to_char(public.vn_now(), 'YYYY-MM-DD')) end v) n on true
  where n.v is distinct from t.v $f$;

-- ===== Task 1: Kho nợ LHP = nợ Kho tổng chưa thu · bỏ Cho kho tổng mượn · bắt đầu 01/11
select pg_temp.vai('chu');
select pg_temp.dat('T1 Kho nợ LHP = 127.012.000', public.app__kho_no_lhp() = 127012000, public.app__kho_no_lhp()::text);
select pg_temp.dat('T1 không còn khoản chi "Cho kho tổng mượn"', not exists (select 1 from public.fin_move_cats where kho_so is not null));
select pg_temp.dat('T1 khoản 925.000 ca 611 thành nợ Kho tổng', exists (select 1 from public.shift_debts where coalesce(report_id, mv_report) = 611 and grp = 'kho' and amount = 925000 and closed_at is null));
select pg_temp.dat('T1 bắt đầu 01/11', public.app__kho_start() = '2026-11-01', public.app__kho_start());
select pg_temp.dat('T1 lãi 5 cơ sở × T11/T12 và tồn quỹ giữ nguyên', pg_temp.lai_giu() is null, pg_temp.lai_giu());
select pg_temp.dat('T1 app_kho_ca_muon báo đã bỏ', pg_temp.loi($q$select public.app_kho_ca_muon(611, 'x')$q$) like '%Cho kho tổng mượn đã bỏ%', pg_temp.loi($q$select public.app_kho_ca_muon(611, 'x')$q$));
