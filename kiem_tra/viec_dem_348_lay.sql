-- Lấy số liệu cho bài so "số đỏ Việc" (tệp 348) với đúng cách hai trang đang đếm — chạy trên BẢN SAO máy chủ ở máy Mac, tự hoàn tác:
--   ~/Milano_tien_ich/pg17/bin/psql -h 127.0.0.1 -p 54317 -U postgres -X -At -q -d milano_<tên> -f kiem_tra/viec_dem_348_lay.sql > kiem_tra/_tam/viec_dem_that.json
--   rồi: jsc -m kiem_tra/viec_dem_348.mjs        (kiem_tra/_tam không vào git — trong tệp có tên người thật)
-- Với TỪNG tài khoản đăng nhập được: gọi app_viec_dem() và đúng các hàm mà trang Việc hôm nay / Việc của tôi gọi (hàm nào lỗi thì để trống, như trang).
begin;
-- bản sao không có kho sao lưu tự động → cho dòng "sao lưu hỏng" trả về bình thường để phần hồ sơ của Chủ chạy được
create or replace function public.app__backup_state() returns jsonb language sql stable as $f$ select '{"hong": false}'::jsonb $f$;
create function pg_temp.mem(p_goi text) returns jsonb language plpgsql as $f$
declare j jsonb; begin execute 'select public.' || p_goi into j; return j; exception when others then return null; end $f$;
delete from public.settings where key = 'pc_tick_at';
select public.app__pc_tick() \gset bo_
create temp table _kq(j jsonb) on commit drop;
do $$
declare r record;
begin
  for r in select a.id, a.auth_user_id, a.system_role, a.employee_id from public.accounts a
            where a.auth_user_id is not null and public.app__acc_dang_lam(a.id) order by a.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', r.auth_user_id, 'role', 'authenticated')::text, true);
    insert into _kq values (jsonb_build_object('id', r.id, 'role', r.system_role, 'emp', r.employee_id is not null, 'nv', coalesce(public.app_can('nhan_viec'), false),
      'dem', pg_temp.mem('app_viec_dem()'), 'dem0', pg_temp.mem('app_viec_dem(false)'), 'cu', pg_temp.mem('app_viec_reminder()') -> 'open',
      'today', pg_temp.mem('app_today_me()'), 'todo', pg_temp.mem('app_home_todo()'), 'pc', pg_temp.mem('app_pc_mine()'),
      'training', pg_temp.mem('app_dt_work_list(true)'), 'ka', pg_temp.mem('app_ka_mine()'), 'more', pg_temp.mem('app_today_more()')));
  end loop;
end $$;
select coalesce(jsonb_agg(j order by (j ->> 'id')::int), '[]') from _kq;
rollback;
