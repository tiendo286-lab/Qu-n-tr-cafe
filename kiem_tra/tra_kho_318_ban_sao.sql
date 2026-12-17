-- Bài thử tệp 318 (luật trả kho mới — chỉ trả phiếu đã tích Đã nhập kho IVT, mỗi tháng một lần trả) trên BẢN SAO đã chạy 317:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/tra_kho_318_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" / "HỎNG …". Cả bài tự hoàn tác. Phiếu dựng ở cơ sở LHP (app__kho_lhp), ngày xuất trong tháng này.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;
create or replace function pg_temp.phieu(p_doc text, p_tien bigint) returns bigint language sql as $f$
  insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, received_at, recon_at, kt_at)
  values (public.app__kho_lhp(), to_char(public.vn_now(), 'YYYY-MM') || '-02', 'hoa_don', 'da_nhan', p_doc, p_tien, public.vn_now_text(), public.vn_now_text(), public.vn_now_text()) returning id $f$;
create or replace function pg_temp.tra(p_ids bigint[], p_tong bigint) returns text language sql as $f$
  select pg_temp.loi(format('select public.app_kho_tra(%L::jsonb)', jsonb_build_object('ids', p_ids, 'tong', p_tong::text, 'ngay', to_char(public.vn_now(), 'YYYY-MM-DD'),
    'hinh_thuc', 'chuyen_khoan', 'xac_nhan', true))) $f$;

do $$
declare chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  kt bigint; z1 bigint; z2 bigint; z3 bigint; sp bigint; e text; ly text; k1 bigint;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 318') returning id into kt;
    -- bỏ mọi lần trả kho có sẵn của tháng này (nếu có) để thử từ đầu
    update public.kho_quy set huy_at = public.vn_now_text() where loai = 'tra_kho' and huy_at is null and left(ngay, 7) = to_char(public.vn_now(), 'YYYY-MM');
    z1 := pg_temp.phieu('XNBTHU318A', 100000); z2 := pg_temp.phieu('XNBTHU318B', 200000); z3 := pg_temp.phieu('XNBTHU318C', 50000);

    -- M1 phiếu đủ bước nhưng chưa tích nhập kho IVT → chưa trả được
    perform pg_temp.vai_id(chu);
    select r ->> 'ly_do' into ly from jsonb_array_elements(public.app_hh_tt(to_char(public.vn_now(), 'YYYY-MM'), null) -> 'rows') r where (r ->> 'id')::bigint = z1;
    perform pg_temp.dat('M1 lý do "Chưa tích Đã nhập kho IVT"', ly = 'Chưa tích Đã nhập kho IVT', ly);
    e := pg_temp.loi(format('select public.app_hh_tick(array[%s]::bigint[], true)', z1));
    perform pg_temp.dat('M2 Chủ tích phiếu chưa nhập kho IVT → chặn', e like '%Chưa tích Đã nhập kho IVT%', e);

    -- M3 tích nhập kho → tích trả → trả được
    perform pg_temp.vai_id(kt); perform public.app_ivt_nhap(z1); perform public.app_ivt_nhap(z2); perform public.app_ivt_nhap(z3);
    perform pg_temp.vai_id(chu); perform public.app_hh_tick(array[z1, z2, z3], true);
    e := pg_temp.tra(array[z1], 100000);
    perform pg_temp.dat('M3 trả phiếu đã nhập kho IVT', e is null, e);
    select p.kho_id into k1 from public.kho_quy_phieu p join public.kho_quy k on k.id = p.kho_id where p.invoice_id = z1 and k.huy_at is null;

    -- M4 lần trả thứ hai cùng tháng → chặn
    e := pg_temp.tra(array[z2], 200000);
    perform pg_temp.dat('M4 lần trả thứ hai cùng tháng → chặn', e like '%mỗi tháng trả một lần%', e);

    -- M5 huỷ lần 1 → trả lại được (gộp cả hai phiếu)
    perform public.app_kho_huy(k1, 'trả lại gộp (thử)');
    e := pg_temp.tra(array[z1, z2], 300000);
    perform pg_temp.dat('M5 huỷ lần cũ → trả lại trong tháng được', e is null, e);

    -- M6 bù trừ sau lần trả trong tháng vẫn được
    e := pg_temp.loi(format('select public.app_kho_bu_tru(%L::jsonb)', jsonb_build_object('ids', array[z3], 'tong', '50000', 'xac_nhan', true)));
    perform pg_temp.dat('M6 bù trừ không tính là lần trả', e is null, e);

    -- M7 phiếu hàng thừa đã ghép + tích nhập kho → trả được
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, received_at, recon_at, split_from)
      values (public.app__kho_lhp(), to_char(public.vn_now(), 'YYYY-MM') || '-02', 'khong_hd', 'da_nhan', 'XNBTHU318T', 30000, public.vn_now_text(), public.vn_now_text(), z1) returning id into sp;
    perform pg_temp.vai_id(kt); perform public.app_ivt_nhap(sp);
    perform pg_temp.vai_id(chu);
    select r ->> 'ly_do' into ly from jsonb_array_elements(public.app_hh_tt(to_char(public.vn_now(), 'YYYY-MM'), null) -> 'rows') r where (r ->> 'id')::bigint = sp;
    perform pg_temp.dat('M7 phiếu hàng thừa đã ghép + nhập kho → trả được', ly is null, ly);

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
