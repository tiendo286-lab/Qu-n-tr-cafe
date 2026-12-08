-- Ý thử tệp 295 trên BẢN SAO (chạy qua quy_kho_295_ban_sao.sh). Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …"; ý ghi dữ liệu tự hoàn tác.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai(p text) returns void language plpgsql as $f$
declare u uuid := (select auth_user_id from public.accounts where coalesce(locked, 0) = 0 and auth_user_id is not null and
          case p when 'kt' then login_name = 'KTTHU' when 'qlt' then system_role = 'ql_tong' else system_role = p end order by id limit 1);
begin perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, false); end $f$;

-- 1. Bù trừ: phần còn lại của khoản nợ cũ (tách ra hôm nay) vẫn xếp theo ngày của khoản gốc → được đóng trước khoản mới hơn
do $$ declare d1 record; d2 record; r1 bigint; begin
  begin
    perform pg_temp.vai('chu');
    select x.id, x.amount, coalesce(r.work_date, left(x.created_at, 10)) ngay into d1 from public.shift_debts x left join public.shift_reports r on r.id = coalesce(x.report_id, x.mv_report)
     where x.grp = 'kho' and x.closed_at is null and x.branch_id = public.app__kho_lhp() and x.amount > 2000 order by 3, 1 limit 1;
    perform public.app__kho_bu_dong(-1, d1.amount - 1000);
    r1 := (select id from public.shift_debts where rest_of = d1.id and closed_at is null);
    select x.id, coalesce(r.work_date, left(x.created_at, 10)) ngay into d2 from public.shift_debts x left join public.shift_reports r on r.id = coalesce(x.report_id, x.mv_report)
     where x.grp = 'kho' and x.closed_at is null and x.branch_id = public.app__kho_lhp() and x.rest_of is null order by 2, 1 limit 1;
    perform pg_temp.dat('B0 có khoản gốc cũ hơn khoản kế tiếp', r1 is not null and d1.ngay <= d2.ngay, format('gốc %s %s · kế %s %s · phần còn %s', d1.id, d1.ngay, d2.id, d2.ngay, r1));
    perform public.app__kho_bu_dong(-2, 1000);
    perform pg_temp.dat('B1 bù trừ lần sau đóng phần còn lại của khoản gốc cũ trước', (select collect_kind from public.shift_debts where id = r1) = 'bu_tru'
      and (select closed_at from public.shift_debts where id = d2.id) is null, format('phần còn %s: %s · khoản kế %s: %s', r1, (select collect_kind from public.shift_debts where id = r1), d2.id, (select collect_kind from public.shift_debts where id = d2.id)));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG B lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- 2. Chốt tháng: khoản nợ tạo kèm "LHP chuyển vào tài khoản kho" không bị báo nghi trùng với nợ Kho tổng trong ca cùng ngày cùng số
do $$ declare c record; k bigint; dn bigint; j jsonb; begin
  begin
    perform pg_temp.vai('chu');
    select d.id, d.amount, d.table_name, o.work_date into c from public.shift_debts d join public.shift_reports o on o.id = d.report_id
     where d.grp = 'kho' and d.branch_id = public.app__kho_lhp() and o.work_date >= '2026-12-01' order by o.work_date desc, d.id desc limit 1;
    k := public.app_kho_ghi(jsonb_build_object('loai', 'muon_ck', 'ngay', c.work_date, 'so_tien', c.amount, 'noi_dung', 'thử 295', 'xac_nhan', true));
    dn := (select debt_id from public.kho_quy where id = k);
    update public.shift_debts set table_name = c.table_name, created_at = c.work_date || ' 09:00:00' where id = dn;   -- cùng tên, cùng ngày, cùng số với nợ trong ca
    j := public.app__fin_rut(public.app__kho_lhp(), left(c.work_date, 7), '[]'::jsonb) -> 'dups';
    perform pg_temp.dat('C1 nợ của "LHP chuyển vào TK kho" không bị báo nghi trùng', not exists (select 1 from jsonb_array_elements(coalesce(j, '[]')) v where (v ->> 'debt_id')::bigint = dn),
      coalesce(j::text, 'null'));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG C lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
