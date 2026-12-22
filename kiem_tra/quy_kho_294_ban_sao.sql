-- Ý thử tệp 294 trên BẢN SAO (chạy qua quy_kho_294_ban_sao.sh). Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …".
-- 22/12: bỏ số ghi cứng ngày 08/12 (127.012.000, 37 khoản) — so với số tính thẳng từ dữ liệu, để bài vẫn đúng khi số liệu thật thay đổi.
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
select pg_temp.dat('T1 Kho nợ LHP = tổng các khoản nợ Kho tổng chưa thu của LHP', public.app__kho_no_lhp() = (select coalesce(sum(amount), 0) from public.shift_debts where grp = 'kho' and closed_at is null and branch_id = public.app__kho_lhp()) and public.app__kho_no_lhp() > 0,
  public.app__kho_no_lhp()::text || ' / ' || (select coalesce(sum(amount), 0) from public.shift_debts where grp = 'kho' and closed_at is null and branch_id = public.app__kho_lhp())::text);
select pg_temp.dat('T1 không còn khoản chi "Cho kho tổng mượn"', not exists (select 1 from public.fin_move_cats where kho_so is not null));
select pg_temp.dat('T1 khoản 925.000 ca 611 thành nợ Kho tổng', exists (select 1 from public.shift_debts where coalesce(report_id, mv_report) = 611 and grp = 'kho' and amount = 925000 and closed_at is null));
select pg_temp.dat('T1 bắt đầu 01/11', public.app__kho_start() = '2026-11-01', public.app__kho_start());
select pg_temp.dat('T1 lãi 5 cơ sở × T11/T12 và tồn quỹ giữ nguyên', pg_temp.lai_giu() is null, pg_temp.lai_giu());
select pg_temp.dat('T1 app_kho_ca_muon báo đã bỏ', pg_temp.loi($q$select public.app_kho_ca_muon(611, 'x')$q$) like '%Cho kho tổng mượn đã bỏ%', pg_temp.loi($q$select public.app_kho_ca_muon(611, 'x')$q$));

-- ===== Task 2: dấu "Đã lên phiếu nhập hàng"
select pg_temp.vai('chu');
select pg_temp.dat('T2 có khoản nợ Kho tổng chờ kế toán xác nhận (để thử tiếp)', (select count(*) from public.app__kho_cho_xn() where nguon = 'debt') > 0, (select count(*) from public.app__kho_cho_xn())::text);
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

-- ===== Task 3: ghi giao dịch · tồn tài khoản kho · kho trả LHP = thu nợ ở Công nợ · bù trừ đóng nợ
create or replace function pg_temp.lai_chi() returns text language sql as $f$ select string_agg(t.k || ' ' || t.v || '→' || n.v, '; ') from public._qk294_truoc t
  cross join lateral (select (public.app__fin_full(split_part(t.k, ':', 2)::bigint, split_part(t.k, ':', 3)) -> 'totals' ->> 'profit')::bigint v) n where t.k like 'lai:%' and n.v is distinct from t.v $f$;
create or replace function pg_temp.ck_lhp() returns bigint language sql as $f$ select public.app__fund_balance(public.app__kho_lhp(), 'chuyen_khoan', to_char(public.vn_now(), 'YYYY-MM-DD')) $f$;
create or replace function pg_temp.ghi(l text, so bigint, nd text default 'thử') returns bigint language sql as $f$
  select public.app_kho_ghi(jsonb_build_object('loai', l, 'so_tien', so::text, 'noi_dung', nd, 'ngay', to_char(public.vn_now(), 'YYYY-MM-DD'), 'xac_nhan', true)) $f$;
do $$ declare t0 bigint; n0 bigint; c0 bigint; id1 bigint; d1 bigint; begin
  begin
    perform pg_temp.vai('kt'); t0 := public.app__kho_ton(); n0 := public.app__kho_no_lhp(); c0 := pg_temp.ck_lhp();
    id1 := pg_temp.ghi('muon_ck', 200000);
    d1 := (select debt_id from public.kho_quy where id = id1);
    perform pg_temp.dat('T3 LHP chuyển vào TK kho: tồn +200k, nợ +200k, quỹ CK LHP −200k, có nợ Kho tổng kèm',
      public.app__kho_ton() = t0 + 200000 and public.app__kho_no_lhp() = n0 + 200000 and pg_temp.ck_lhp() = c0 - 200000
      and exists (select 1 from public.shift_debts where id = d1 and grp = 'kho' and amount = 200000 and kind = 'ck' and fund_out = 0 and report_id is null),
      format('tồn %s→%s nợ %s→%s ck %s→%s', t0, public.app__kho_ton(), n0, public.app__kho_no_lhp(), c0, pg_temp.ck_lhp()));
    perform pg_temp.vai('chu');
    perform public.app_kho_huy(id1, 'nhầm');   -- (gọi trước rồi mới so: Postgres không giữ thứ tự hai vế AND)
    perform pg_temp.dat('T3 huỷ khoản LHP chuyển vào → nợ kèm mất, tồn / nợ / quỹ CK về như cũ', not exists (select 1 from public.shift_debts where id = d1) and public.app__kho_no_lhp() = n0 and public.app__kho_ton() = t0 and pg_temp.ck_lhp() = c0,
      format('nợ %s tồn %s', public.app__kho_no_lhp(), public.app__kho_ton()));
    perform pg_temp.vai('kt'); id1 := pg_temp.ghi('muon_ck', 200000);
    perform pg_temp.ghi('chi', 50000, 'NCC sữa');
    perform pg_temp.dat('T3 Kho chi trả NCC: tồn −50k, chờ xác nhận', public.app__kho_ton() = t0 + 150000 and exists (select 1 from public.app__kho_cho_xn() where nguon = 'kho'));
    perform pg_temp.ghi('thu_khac', 30000, 'NCC hoàn'); perform pg_temp.ghi('chi_khac', 20000, 'phí chuyển');
    perform pg_temp.dat('T3 Kho thu khác +30k, Kho chi khác −20k, không chờ xác nhận', public.app__kho_ton() = t0 + 160000 and (select count(*) from public.app__kho_cho_xn() where nguon = 'kho') = 1, public.app__kho_ton()::text);
    perform pg_temp.dat('T3 thiếu nội dung → lỗi', pg_temp.loi($q$select pg_temp.ghi('chi_khac', 1000, '')$q$) like '%nội dung%', pg_temp.loi($q$select pg_temp.ghi('chi_khac', 1000, '')$q$));
    perform pg_temp.dat('T3 tra_lhp / muon_tra_ho không ghi tay', pg_temp.loi($q$select pg_temp.ghi('tra_lhp', 1000)$q$) like '%không ghi tay%' and pg_temp.loi($q$select pg_temp.ghi('muon_tra_ho', 1000)$q$) like '%không ghi tay%');
    perform pg_temp.vai('qlt');
    perform pg_temp.dat('T3 QL tổng không ghi được', pg_temp.loi($q$select pg_temp.ghi('thu_khac', 1000)$q$) is not null);
    perform pg_temp.vai('chu');
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T3a lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
do $$ declare t0 bigint; n0 bigint; x bigint; y bigint; r bigint; homnay text := to_char(public.vn_now(), 'YYYY-MM-DD'); begin
  begin
    insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account, at) values (public.app__kho_start(), coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0) + 100000000, 'thử: Quỹ kho đủ tiền', 1, public.vn_now_text());   -- tệp 337 (anh Tiến 22/12 duyệt): Quỹ kho không đủ thì không ghi kho trả LHP
    perform pg_temp.vai('chu'); t0 := public.app__kho_ton(); n0 := public.app__kho_no_lhp();
    x := (select id from public.shift_debts where grp = 'kho' and closed_at is null and amount = 925000 and report_id is null and mv_report = 611);
    perform public.app_cn_debt_collect(x, homnay, 'chuyen_khoan', 925000, null);
    perform pg_temp.dat('T3 thu nợ đủ khoản Kho tổng → nợ −925k, tồn −925k, sổ có Kho trả lại LHP', public.app__kho_no_lhp() = n0 - 925000 and public.app__kho_ton() = t0 - 925000
      and exists (select 1 from public.app__kho_da_tra() d where d.debt_id = x and d.so_tien = 925000), format('nợ %s tồn %s', public.app__kho_no_lhp(), public.app__kho_ton()));
    perform public.app_cn_debt_uncollect(x);
    perform pg_temp.dat('T3 bỏ thu → về như cũ', public.app__kho_no_lhp() = n0 and public.app__kho_ton() = t0);
    y := (select id from public.shift_debts where grp = 'kho' and closed_at is null and kind = 'ck' and amount > 2000000 order by id limit 1);
    perform public.app_cn_debt_collect(y, homnay, 'chuyen_khoan', 1000000, null);
    r := (select id from public.shift_debts where rest_of = y);
    perform pg_temp.dat('T3 thu một phần 1tr → nợ −1tr, tồn −1tr, phần còn lại vẫn là nợ Kho tổng', public.app__kho_no_lhp() = n0 - 1000000 and public.app__kho_ton() = t0 - 1000000
      and exists (select 1 from public.shift_debts where id = r and grp = 'kho' and closed_at is null), format('nợ %s tồn %s rest %s', public.app__kho_no_lhp(), public.app__kho_ton(), r));
    perform pg_temp.dat('T3 lãi 5 cơ sở giữ nguyên sau thu nợ', pg_temp.lai_chi() is null, pg_temp.lai_chi());
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T3b lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
do $$ declare t0 bigint; n0 bigint; ids bigint[]; tot bigint := 0; d1 record; v record; k bigint; rr bigint; begin
  begin
    insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account, at) values (public.app__kho_start(), coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0) + 100000000, 'thử: Quỹ kho đủ tiền', 1, public.vn_now_text());   -- tệp 337 (anh Tiến 22/12 duyệt): Quỹ kho không đủ thì không ghi kho trả LHP
    perform pg_temp.vai('chu'); t0 := public.app__kho_ton(); n0 := public.app__kho_no_lhp();
    select d.id, d.amount into d1 from public.shift_debts d left join public.shift_reports r on r.id = coalesce(d.report_id, d.mv_report)
     where d.grp = 'kho' and d.closed_at is null order by coalesce(r.work_date, left(d.created_at, 10)), d.id limit 1;
    for v in select i.id, i.total from public.delivery_invoices i where i.branch_id = public.app__kho_lhp() and i.total > 0 and public.app__hh_tt_ly_do(i) is null and public.app__hh_tra(i.id) is null order by i.total loop
      ids := ids || v.id; tot := tot + v.total; exit when tot > d1.amount; end loop;
    perform public.app_hh_tick(ids, true);
    k := public.app_kho_bu_tru(jsonb_build_object('ids', to_jsonb(ids), 'tong', tot::text, 'xac_nhan', true));
    perform pg_temp.dat('T3 bù trừ: nợ −tổng phiếu, tồn không đổi, khoản cũ nhất đóng "bu_tru"', public.app__kho_no_lhp() = n0 - tot and public.app__kho_ton() = t0
      and exists (select 1 from public.shift_debts where id = d1.id and collect_kind = 'bu_tru'), format('tot %s nợ %s→%s tồn %s→%s', tot, n0, public.app__kho_no_lhp(), t0, public.app__kho_ton()));
    rr := (select b.rest_id from public.kho_bu_no b where b.kho_id = k and b.rest_id is not null);
    perform pg_temp.dat('T3 bù trừ phủ một phần khoản cuối → tách phần còn lại', rr is not null and exists (select 1 from public.shift_debts where id = rr and grp = 'kho' and closed_at is null));
    perform pg_temp.dat('T3 lãi giữ nguyên sau bù trừ', pg_temp.lai_chi() is null, pg_temp.lai_chi());
    perform public.app_cn_debt_collect(rr, to_char(public.vn_now(), 'YYYY-MM-DD'), 'chuyen_khoan', (select amount from public.shift_debts where id = rr), null);
    perform pg_temp.dat('T3 huỷ bù trừ bị chặn khi phần còn lại đã thu', pg_temp.loi(format('select public.app_kho_huy(%s, %L)', k, 'nhầm')) like '%Phần còn lại đã thu%');
    perform public.app_cn_debt_uncollect(rr);
    perform public.app_kho_huy(k, 'nhầm');
    perform pg_temp.dat('T3 huỷ bù trừ → nợ về như cũ, phần tách bỏ', public.app__kho_no_lhp() = n0 and not exists (select 1 from public.shift_debts where id = rr)
      and exists (select 1 from public.shift_debts where id = d1.id and closed_at is null), format('nợ %s', public.app__kho_no_lhp()));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T3c lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== Task 4: app_kho_quy cho trang mới
select pg_temp.vai('ql');
select pg_temp.dat('T4 QL cơ sở không xem được Quỹ kho', pg_temp.loi($q$select public.app_kho_quy(null)$q$) = 'Bạn không có quyền xem Quỹ kho.', pg_temp.loi($q$select public.app_kho_quy(null)$q$));
select pg_temp.vai('qlt');
select pg_temp.dat('T4 QL tổng: xem được, không dòng nào Huỷ được', (select bool_and(not (x ->> 'can_huy')::boolean) from jsonb_array_elements(public.app_kho_quy('2026-11') -> 'so') x)
  and public.app_kho_quy('2026-11') ->> 'role' = 'qlt');
select pg_temp.vai('kt');
select pg_temp.dat('T4 tháng 11 đủ các dòng LHP trả hộ', (select count(*) from jsonb_array_elements(public.app_kho_quy('2026-11') -> 'so') x where x ->> 'loai' = 'tra_ho')
  = (select count(*) from public.app__kho_can_xn() where nguon = 'debt' and ngay like '2026-11%'), (select count(*) from jsonb_array_elements(public.app_kho_quy('2026-11') -> 'so') x where x ->> 'loai' = 'tra_ho')::text);
select pg_temp.dat('T4 no_lhp = Kho nợ LHP, cho_xn đủ mọi khoản chờ, có ton / no / cho_nhan / dau', (public.app_kho_quy(null) ->> 'no_lhp')::bigint = public.app__kho_no_lhp()
  and jsonb_array_length(public.app_kho_quy(null) -> 'cho_xn') = (select count(*) from public.app__kho_cho_xn()) and public.app_kho_quy(null) ?& array['ton', 'no', 'cho_nhan', 'dau', 'start', 'lhp', 'today', 'month']);
do $$ declare x bigint; j jsonb; begin
  begin
    perform pg_temp.vai('chu');
    insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account, at) values (public.app__kho_start(), coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0) + 100000000, 'thử: Quỹ kho đủ tiền', 1, public.vn_now_text());   -- tệp 337 (anh Tiến 22/12 duyệt): Quỹ kho không đủ thì không ghi kho trả LHP
    x := (select id from public.shift_debts where grp = 'kho' and closed_at is null and mv_report = 611);
    perform public.app_cn_debt_collect(x, to_char(public.vn_now(), 'YYYY-MM-DD'), 'chuyen_khoan', 925000, null);
    j := (select r from jsonb_array_elements(public.app_kho_quy(to_char(public.vn_now(), 'YYYY-MM')) -> 'so') r where r ->> 'loai' = 'tra_lhp' limit 1);
    perform pg_temp.dat('T4 sau thu nợ: sổ có "Kho trả lại LHP" trừ tồn, trừ nợ, không Huỷ được', j ->> 'ten' = 'Kho trả lại LHP' and (j ->> 'quy')::int < 0 and (j ->> 'no')::int < 0
      and not (j ->> 'can_huy')::boolean and (j ->> 'so_tien')::bigint = 925000, coalesce(j::text, 'không có dòng'));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T4 lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== Sửa sau soát cuối (08/12): khoản nợ tạo từ "LHP chuyển vào tài khoản kho" không cần xác nhận, không sửa / xoá / chuyển được ở Công nợ
do $$ declare id1 bigint; dn bigint; n0 bigint := (select count(*) from public.app__kho_cho_xn()); e text; begin
  begin
    perform pg_temp.vai('kt'); id1 := pg_temp.ghi('muon_ck', 200000); dn := (select debt_id from public.kho_quy where id = id1);
    perform pg_temp.dat('S1 khoản nợ của "LHP chuyển vào TK kho" không vào Chờ kế toán', not exists (select 1 from public.app__kho_cho_xn() where nguon = 'debt' and ref_id = dn)
      and (select count(*) from public.app__kho_cho_xn()) = n0, (select count(*) from public.app__kho_cho_xn())::text || ' / trước ' || n0);
    perform pg_temp.vai('chu');
    e := pg_temp.loi(format('select public.app_cn_debt_fix(%s, 1000, %L)', dn, 'thử')); perform pg_temp.dat('S1 Công nợ: không sửa số được', e like '%Quỹ kho%', coalesce(e, 'không chặn'));
    e := pg_temp.loi(format('select public.app_cn_debt_fix(%s, null, %L)', dn, 'thử')); perform pg_temp.dat('S1 Công nợ: không xoá được (Sửa → Xoá)', e like '%Quỹ kho%', coalesce(e, 'không chặn'));
    e := pg_temp.loi(format('select public.app_cn_debt_delete(%s)', dn)); perform pg_temp.dat('S1 Công nợ: không xoá được', e like '%Quỹ kho%', coalesce(e, 'không chặn'));
    e := pg_temp.loi(format('select public.app_cn_debt_save(%s, %L::jsonb)', dn, json_build_object('branch_id', public.app__kho_lhp(), 'name', 'Kho tổng', 'amount', 1000, 'kind', 'ck', 'grp', 'kho', 'xac_nhan', true)));
    perform pg_temp.dat('S1 Công nợ: không sửa được (ô Sửa)', e like '%Quỹ kho%', coalesce(e, 'không chặn'));
    e := pg_temp.loi(format('select public.app_cn_debt_to_family(%s, 1)', dn)); perform pg_temp.dat('S1 Công nợ: không chuyển sang gia đình được', e like '%Quỹ kho%', coalesce(e, 'không chặn'));
    perform pg_temp.dat('S1 khoản nợ còn nguyên', exists (select 1 from public.shift_debts where id = dn and amount = 200000 and closed_at is null));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG S1 lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
