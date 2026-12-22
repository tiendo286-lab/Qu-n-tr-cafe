-- Bài thử tệp 336 (rà soát giao hàng đợt 4) trên BẢN SAO máy chủ: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_hang_dot4_336_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác — không để lại dữ liệu.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare cs bigint := 1; homnay text := public.app__nh_today(); x bigint; y bigint; e text; n0 int; n1 int; i public.delivery_invoices;
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
begin
  begin
    -- X: phiếu có hoá đơn kho, đang chuyển — nhân viên thêm món ngoài phiếu
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at) values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU335', 70000, 'thu335/hd.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'T335A', 'SỮA ĐẶC Thử 335', 'Hộp', 5, 10000, 50000), (x, 2, 'T335B', 'Quất thử 335', 'Kg', 0.5, 40000, 20000);
    perform pg_temp.vai_id(nv);
    select count(*) into n0 from public.delivery_lines where invoice_id = x;
    e := pg_temp.loi(format('select public.app_gh_extra_add(%s, %L::jsonb)', x, '[{"name":"  sữa đặc   thử 335 ","unit":"Hộp","qty":2}]'));
    perform pg_temp.dat('E1 món ngoài phiếu trùng tên (khác hoa thường, thừa khoảng trắng) → chặn', e like '%đã có trong phiếu%', e);
    e := pg_temp.loi(format('select public.app_gh_extra_add(%s, %L::jsonb)', x, '[{"name":"Tên khác 335","code":"t335b","unit":"Kg","qty":1}]'));
    perform pg_temp.dat('E2 trùng mã món → chặn', e like '%đã có trong phiếu%', e);
    e := pg_temp.loi(format('select public.app_gh_extra_add(%s, %L::jsonb)', x, '[{"name":"Món lạ 335","unit":"Kg0,5","qty":1}]'));
    perform pg_temp.dat('E3 ĐVT có chữ số → chặn', e like '%ĐVT chỉ ghi chữ%', e);
    e := pg_temp.loi(format('select public.app_gh_extra_add(%s, %L::jsonb)', x, '[{"name":"Món lạ 335","unit":"Kg","qty":1},{"name":"món lạ 335","unit":"Kg","qty":1}]'));
    perform pg_temp.dat('E4 hai dòng cùng tên trong một lần → chặn', e like '%đã có trong phiếu%', e);
    select count(*) into n1 from public.delivery_lines where invoice_id = x;
    perform pg_temp.dat('E5 bị chặn thì không thêm dòng nào', n1 = n0, n0 || ' → ' || n1);
    e := pg_temp.loi(format('select public.app_gh_extra_add(%s, %L::jsonb)', x, '[{"name":"Món lạ 335","unit":"Kg","qty":1}]'));
    perform pg_temp.dat('E6 món ngoài phiếu hợp lệ vẫn thêm được', e is null and (select count(*) from public.delivery_lines where invoice_id = x) = n0 + 1, e);
    perform set_config('request.jwt.claims', '', false);
    -- Chữ lý do
    insert into public.delivery_invoices(branch_id, work_date, kind, state, received_at) values (cs, homnay, 'khong_hd', 'cho_hoa_don', public.vn_now_text()) returning * into i;
    perform pg_temp.dat('L1 không hoá đơn kho, chưa soát, không có hoá đơn giao → chờ kế toán tải hoá đơn bù', public.app__hh_tt_ly_do(i) like 'Chờ kế toán tải hoá đơn bù%', public.app__hh_tt_ly_do(i));
    i.deliv_path := 'thu335/x.jpg';
    perform pg_temp.dat('L2 không hoá đơn kho, chưa soát, có hoá đơn giao → chưa quản lý đối soát', public.app__hh_tt_ly_do(i) = 'Chưa quản lý đối soát', public.app__hh_tt_ly_do(i));
    i.recon_at := public.vn_now_text();
    perform pg_temp.dat('L3 không hoá đơn kho, đã soát → chờ kế toán ghép hoá đơn kho (như cũ)', public.app__hh_tt_ly_do(i) = 'Chờ kế toán ghép hoá đơn kho', public.app__hh_tt_ly_do(i));
    i.state := 'dang_chuyen'; i.recon_at := null;
    perform pg_temp.dat('L4 đang chuyển → như cũ', public.app__hh_tt_ly_do(i) = 'Hàng đang tới, chưa có hoá đơn kho', public.app__hh_tt_ly_do(i));
    select * into i from public.delivery_invoices where id = x; i.state := 'da_nhan'; i.deliv_path := null; i.bu_path := null; i.recon_at := null;
    perform pg_temp.dat('L5 có hoá đơn kho, chưa soát, không hoá đơn giao → chờ kế toán tải hoá đơn bù', public.app__hh_step_left(i) like 'Chờ kế toán tải hoá đơn bù%', public.app__hh_step_left(i));
    i.bu_path := 'thu335/bu.jpg';
    perform pg_temp.dat('L6 có hoá đơn bù → chưa quản lý đối soát (như cũ)', public.app__hh_step_left(i) = 'Chưa quản lý đối soát', public.app__hh_step_left(i));
    raise exception 'HOANTAC';
  exception when others then
    if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG LỖI CHẠY — %', sqlerrm; end if;
  end;
end $$;
