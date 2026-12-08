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

-- ===== Task 2: dấu "Đã lên phiếu nhập hàng"
select pg_temp.vai('chu');
select pg_temp.dat('T2 37 khoản nợ Kho tổng chờ xác nhận', (select count(*) from public.app__kho_cho_xn() where nguon = 'debt') = 37, (select count(*) from public.app__kho_cho_xn())::text);
do $$ declare x bigint := (select ref_id from public.app__kho_cho_xn() where nguon = 'debt' order by ngay limit 1); begin
  begin
    perform pg_temp.vai('kt'); perform public.app_kho_xac_nhan('debt', x);
    perform pg_temp.dat('T2 kế toán xác nhận → khoản biến khỏi danh sách chờ', not exists (select 1 from public.app__kho_cho_xn() where nguon = 'debt' and ref_id = x));
    perform public.app_kho_xac_nhan('debt', x);
    perform pg_temp.dat('T2 bấm hai lần → một dấu, không lỗi', (select count(*) from public.kho_xac_nhan where nguon = 'debt' and ref_id = x) = 1);
    update public.shift_debts set amount = amount + 1000 where id = x;
    perform pg_temp.dat('T2 khoản đổi số sau khi xác nhận → quay lại chờ', exists (select 1 from public.app__kho_cho_xn() where nguon = 'debt' and ref_id = x));
    perform public.app_kho_xac_nhan('debt', x); perform public.app_kho_xac_nhan('debt', x, true);
    perform pg_temp.dat('T2 Bỏ xác nhận → quay lại chờ', exists (select 1 from public.app__kho_cho_xn() where nguon = 'debt' and ref_id = x));
    perform pg_temp.vai('qlt');
    perform pg_temp.dat('T2 QL tổng không xác nhận được', pg_temp.loi(format('select public.app_kho_xac_nhan(%L, %s)', 'debt', x)) is not null);
    perform pg_temp.vai('ql');
    perform pg_temp.dat('T2 QL cơ sở không xác nhận được', pg_temp.loi(format('select public.app_kho_xac_nhan(%L, %s)', 'debt', x)) is not null);
    perform pg_temp.vai('chu');
    perform pg_temp.dat('T2 nguồn / id sai → Không tìm thấy khoản', pg_temp.loi($q$select public.app_kho_xac_nhan('debt', -1)$q$) like 'Không tìm thấy khoản%'
                         and pg_temp.loi($q$select public.app_kho_xac_nhan('abc', 1)$q$) like 'Không tìm thấy khoản%', pg_temp.loi($q$select public.app_kho_xac_nhan('debt', -1)$q$));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T2 lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
