-- Chụp số TRƯỚC khi chạy tệp 294 (bản sao): lãi 5 cơ sở × T11/T12, tồn quỹ TM/CK từng cơ sở. Bài quy_kho_294_ban_sao.sql so lại.
drop table if exists public._qk294_truoc;
create table public._qk294_truoc(k text primary key, v bigint);
insert into public._qk294_truoc
select 'lai:' || b.id || ':' || m, (public.app__fin_full(b.id, m) -> 'totals' ->> 'profit')::bigint from public.branches b, unnest(array['2026-11', '2026-12']) m
union all select 'quy:' || b.id || ':' || pm, public.app__fund_balance(b.id, pm, to_char(public.vn_now(), 'YYYY-MM-DD')) from public.branches b, unnest(array['tien_mat', 'chuyen_khoan']) pm;
-- tài khoản Kế toán để thử (bản sao không có kế toán đang mở)
insert into public.accounts(id, system_role, auth_user_id, login_name, display_name)
select (select max(id) + 1 from public.accounts), 'ke_toan', gen_random_uuid(), 'KTTHU', 'Kế toán thử' where not exists (select 1 from public.accounts where login_name = 'KTTHU');
