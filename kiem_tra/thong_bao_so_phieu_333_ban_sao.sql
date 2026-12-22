-- Bài thử tệp 333 (thông báo nhận hàng ghi số phiếu — phiếu chưa có số hoá đơn ghi "không hoá đơn DD/MM") trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/thong_bao_so_phieu_333_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;

do $$
declare cs bigint := 1; homnay text := public.app__nh_today(); ma text := (select coalesce(display_code, code) from public.branches where id = 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  kt bigint; x bigint; y bigint; la bigint; lb bigint; n0 bigint := (select coalesce(max(id), 0) from public.notifications); t text;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 333') returning id into kt;
    -- X: phiếu giao không hoá đơn (chưa có số), nhân viên nhận đủ
    insert into public.delivery_invoices(branch_id, work_date, kind, state, plan_at, plan_by, deliv_path, deliv_at) values (cs, homnay, 'khong_hd', 'dang_chuyen', public.vn_now_text(), kt, 'thu333/hd0.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_plan) values (x, 1, 'Món thử 333', 'Hộp', 5) returning id into la;
    -- Y: phiếu có số hoá đơn, nhân viên nhận đủ — chữ giữ như cũ
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at) values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU333', 50000, 'thu333/hd.jpg', public.vn_now_text()) returning id into y;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (y, 1, 'T333', 'Món thử 333b', 'Hộp', 5, 10000, 50000) returning id into lb;
    perform pg_temp.vai_id(nv);
    perform public.app_gh_receive(x, jsonb_build_array(jsonb_build_object('id', la, 'qty', 5)), null);
    select title into t from public.notifications where id > n0 and link = '/hang-hoa/doi-soat?ds=' || x order by id limit 1;
    perform pg_temp.dat('T1 phiếu chưa có số: thông báo "Đã nhận hàng không hoá đơn DD/MM · quán"', t = 'Đã nhận hàng không hoá đơn ' || to_char(homnay::date, 'DD/MM') || ' · ' || ma, t);
    perform public.app_gh_receive(y, jsonb_build_array(jsonb_build_object('id', lb, 'qty', 4)), null);
    select title into t from public.notifications where id > n0 and link = '/hang-hoa/doi-soat?ds=' || y order by id limit 1;
    perform pg_temp.dat('T2 phiếu có số, nhận lệch: chữ như cũ "Nhận hàng lệch phiếu XNBTHU333 · quán"', t = 'Nhận hàng lệch phiếu XNBTHU333 · ' || ma, t);
    perform pg_temp.dat('T3 hàm vẫn cho web gọi (quyền giữ nguyên)', has_function_privilege('authenticated', 'public.app_gh_receive(bigint, jsonb, text, text)', 'execute')
      and not has_function_privilege('anon', 'public.app_gh_receive(bigint, jsonb, text, text)', 'execute'));
    perform pg_temp.dat('T4 thân hàm có dấu tệp 333 đúng 1 lần', (select (length(d) - length(replace(d, '/*tệp 333*/', ''))) / length('/*tệp 333*/') from (select pg_get_functiondef('public.app_gh_receive(bigint, jsonb, text, text)'::regprocedure) d) f) = 1);
    raise exception 'HOANTAC';
  exception when others then
    if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG LỖI CHẠY — %', sqlerrm; end if;
  end;
end $$;
