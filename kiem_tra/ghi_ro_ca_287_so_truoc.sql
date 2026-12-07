-- Bài so số tệp 287 (phần TRƯỚC, chạy trước tệp chính): chụp số của các hàm đọc tiền khi CHƯA có tệp 287. Dùng qua kiem_tra/ghi_ro_ca_287_so.sh.
select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1), 'role', 'authenticated')::text, true);
create or replace function pg_temp.bo(j jsonb) returns jsonb language plpgsql immutable as $f$
begin
  if jsonb_typeof(j) = 'object' then
    return coalesce((select jsonb_object_agg(k, pg_temp.bo(v)) from jsonb_each(j) t(k, v)
                      where k not in ('noi', 'noi_ca', 'ai', 'luc', 'sua_luc', 'luc_kieu', 'thu_noi', 'thu_noi_ca', 'thu_ai', 'thu_luc')), '{}'::jsonb);
  elsif jsonb_typeof(j) = 'array' then
    return coalesce((select jsonb_agg(pg_temp.bo(v) order by i) from jsonb_array_elements(j) with ordinality t(v, i)), '[]'::jsonb);
  end if;
  return j;
end $f$;
create temp table so_truoc(k text primary key, j jsonb);
create temp table so_keys as
  select b.id branch_id, m.month from public.branches b cross join (values ('2026-11'), ('2026-12')) m(month) where b.status = 'Đang hoạt động';
insert into so_truoc select 'stc:' || branch_id || ':' || month, public.app_stc_month(branch_id, month) from so_keys;
insert into so_truoc select 'fin:' || branch_id || ':' || month, public.app__fin_full(branch_id, month) from so_keys;
insert into so_truoc select 'cn:' || branch_id, public.app_cn_book(branch_id) from (select distinct branch_id from so_keys) q;
insert into so_truoc select 'tx:' || branch_id || ':' || month, public.app_fin_tien_xem(branch_id, month) from so_keys;   -- Chốt tháng (khung nợ)
