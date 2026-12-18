-- Bài thử tệp 321 (hộp Trả kho báo trước tháng đã trả) trên BẢN SAO máy chủ đã chạy 319:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/kho_tra_thang_321_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác — không để lại dữ liệu.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare homnay text := to_char(public.vn_now(), 'YYYY-MM-DD'); thang text := left(to_char(public.vn_now(), 'YYYY-MM-DD'), 7);
  chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  nv bigint := (select a.id from public.accounts a where a.system_role = 'nv' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  k1 bigint; r text; e text;
begin
  begin
    delete from public.kho_quy where loai = 'tra_kho' and left(ngay, 7) = thang;   -- bản sao: dọn tháng này để thử từ đầu (tự hoàn tác)
    perform pg_temp.vai_id(chu);
    r := public.app_kho_tra_thang(homnay);
    perform pg_temp.dat('K1 tháng chưa trả → trống', r is null, r);
    insert into public.kho_quy(loai, ngay, so_tien, trang_thai, created_by) values ('tra_kho', thang || '-01', 100000, 'cho_nhan', chu) returning id into k1;
    r := public.app_kho_tra_thang(homnay);
    perform pg_temp.dat('K2 tháng đã có lần trả → ngày lần trả', r = thang || '-01', r);
    r := public.app_kho_tra_thang(to_char(public.vn_now() - interval '1 month', 'YYYY-MM-DD'));
    perform pg_temp.dat('K3 tháng khác không bị ảnh hưởng', r is null or left(r, 7) <> thang, r);
    update public.kho_quy set huy_at = public.vn_now_text(), huy_by = chu, huy_ly_do = 'thử' where id = k1;
    r := public.app_kho_tra_thang(homnay);
    perform pg_temp.dat('K4 lần trả đã huỷ không tính', r is null, r);
    r := public.app_kho_tra_thang('abc');
    perform pg_temp.dat('K5 ngày sai dạng → trống, không lỗi', r is null, r);
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_kho_tra_thang(%L)', homnay));
    perform pg_temp.dat('K6 nhân viên không xem được', e like 'Bạn không có quyền%', e);
    raise exception 'HOANTAC';
  exception when others then
    if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa bài: %', sqlerrm; end if;
  end;
end $$;
