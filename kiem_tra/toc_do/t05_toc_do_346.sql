-- KIỂM TRA tệp 346 (tốc độ Chốt tiền + Hàng hoá): kết quả phải GIỐNG HỆT bản cũ theo TỪNG LỆNH, TỪNG VAI; kèm thời gian cũ → mới.
-- Chạy trong begin … (tự hoàn tác vì cuối bài RAISE EXCEPTION 'REPORT>> …'). Không ghi gì.
-- Cách chạy: thay dòng đánh dấu TEP_MAY_CHU bên dưới bằng nội dung tệp supabase/346_toc_do_ra_soat.sql
--   (không thay = tự so bản cũ với chính nó; khi đó "đã áp tệp" = false). Ví dụ trên bản sao Mac:
--     awk -v f=supabase/346_toc_do_ra_soat.sql '/^-- TEP_MAY_CHU$/ { while ((getline l < f) > 0) print l; next } 1' kiem_tra/toc_do/t05_toc_do_346.sql > /tmp/t05.sql
--     ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên bản sao> /tmp/t05.sql
-- Nhóm lệnh (sửa dòng insert into _cfg để chọn):
--   tien  : app_fin_tien_xem (trang Chốt tiền) + app__tien_dk + từng dòng app__tien_ngan_hang — mọi cơ sở × các tháng trong _cfg.thang
--   nh    : app_nh_list theo tháng và theo khoảng ngày (3 loại ngày) — mọi cơ sở + "tất cả"
--   nhk   : các hàm khác đi qua app__nh_json: app_gh_inbox, app_gh_kt_todo, app_gh_lech_open, app_gh_bu_pending
--   nhj   : app__nh_json của TỪNG phiếu (có tiền / không tiền)
-- Vai: 1 Chủ, mọi quản lý tổng, mọi quản lý cơ sở, mọi kế toán (còn dùng được) và 1 nhân viên. Người không có quyền thì ra lỗi — lỗi cũng phải giống hệt.
-- Đạt: mọi nhóm khác=0 · đã áp tệp=true. Máy chủ thật: chạy NGOÀI giờ giao ca, nên chạy từng nhóm một
--   (nhóm tien bản cũ nặng: mỗi lệnh ~4 giây trên máy thật — chọn một tháng mỗi lần chạy, lan = 1).
begin isolation level repeatable read;   -- bản cũ và mới cùng đọc 1 bản chụp dữ liệu (máy chủ thật đang có người ghi)
create temp table _cfg (nhom text[], thang text[], lan int) on commit drop;
insert into _cfg values (array['tien', 'nh', 'nhk', 'nhj'], array['2026-11', '2026-12'], 2);   -- ← chọn nhóm / tháng / số lần đo (lấy lần nhanh nhất)

create temp table _vai on commit drop as
  (select a.id acc, a.auth_user_id::text uid, true chu from public.accounts a
    where a.system_role = 'chu' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id limit 1)
  union all
  select a.id, a.auth_user_id::text, false from public.accounts a
   where a.system_role in ('ql_tong', 'ql', 'ke_toan') and a.auth_user_id is not null and coalesce(a.locked, 0) = 0
  union all
  (select a.id, a.auth_user_id::text, false from public.accounts a
    where a.system_role = 'nv' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id limit 1);
create temp table _k (nhom text, acc bigint, uid text, lenh text) on commit drop;
-- tien
insert into _k select 'tien', v.acc, v.uid, format('public.app_fin_tien_xem(%s, %L)', b.id, m) from _vai v, public.branches b, _cfg c, unnest(c.thang) m;
insert into _k select 'tien', v.acc, v.uid, format('public.app__tien_dk(%s, %L)', b.id, m)
  from (select * from _vai where chu) v, public.branches b, _cfg c, unnest(c.thang) m;
insert into _k select 'tien', v.acc, v.uid, format('(select jsonb_agg(to_jsonb(t) order by t.d) from public.app__tien_ngan_hang(%s, %L) t)', b.id, m)
  from (select * from _vai where chu) v, public.branches b, _cfg c, unnest(c.thang) m;
-- nh
insert into _k select 'nh', v.acc, v.uid, format('public.app_nh_list(%L, %s)', m, coalesce(b.id::text, 'null'))
  from _vai v, (select id from public.branches union all select null) b, _cfg c, unnest(c.thang) m;
insert into _k select 'nh', v.acc, v.uid, format('public.app_nh_list(null, %s, %L, %L, %L)', coalesce(b.id::text, 'null'), m || '-01', public.app__thang_cuoi(m), k)
  from _vai v, (select id from public.branches union all select null) b, _cfg c, unnest(c.thang) m, unnest(array['giao', 'nhan', 'ds']) k;
-- nhk
insert into _k select 'nhk', v.acc, v.uid, l.l from _vai v,
  (select format('public.app_gh_inbox(%s)', coalesce(b.id::text, 'null')) l from (select id from public.branches union all select null) b
   union all select format('public.app_gh_kt_todo(%s)', coalesce(b.id::text, 'null')) from (select id from public.branches union all select null) b
   union all select format('public.app_gh_lech_open(%s)', coalesce(b.id::text, 'null')) from (select id from public.branches union all select null) b
   union all select 'public.app_gh_bu_pending()') l;
-- nhj
insert into _k select 'nhj', v.acc, v.uid, format('(select public.app__nh_json(i, %s) from public.delivery_invoices i where i.id = %s)', t, i.id)
  from (select * from _vai where chu) v, public.delivery_invoices i, unnest(array['true', 'false']) t;
delete from _k using _cfg c where not (_k.nhom = any(c.nhom));

create temp table _o (nhom text, acc bigint, lenh text, v text, ms numeric) on commit drop;
create temp table _n (nhom text, acc bigint, lenh text, v text, ms numeric) on commit drop;
create temp table _src on commit drop as
  select p.proname, md5(p.prosrc) m from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__tien_ngan_hang', 'app__nh_json', 'app_nh_list');

create or replace function pg_temp.chay(p_bang text) returns int language plpgsql as $$
declare g record; t0 timestamptz; best numeric; m text; k int; d numeric; n int := 0; lan int := (select c.lan from _cfg c);
begin
  for g in select * from _k order by nhom, acc, lenh loop
    perform set_config('request.jwt.claim.sub', g.uid, true), set_config('request.jwt.claims', json_build_object('sub', g.uid, 'role', 'authenticated')::text, true);
    best := null;
    for k in 1 .. lan loop
      t0 := clock_timestamp();
      begin
        execute 'select md5((' || g.lenh || ')::text)' into m;
      exception when others then m := 'LOI: ' || sqlerrm; end;
      d := extract(epoch from clock_timestamp() - t0) * 1000;
      if best is null or d < best then best := d; end if;
      exit when m like 'LOI: %';
    end loop;
    execute format('insert into %I values ($1, $2, $3, $4, $5)', p_bang) using g.nhom, g.acc, g.lenh, coalesce(m, 'NULL'), round(best, 1);
    n := n + 1;
  end loop;
  return n;
end $$;

select pg_temp.chay('_o');   -- bản đang chạy

-- TEP_MAY_CHU

select pg_temp.chay('_n');   -- bản mới (nếu đã thay dòng đánh dấu)

do $$
declare o text := ''; g record; ap boolean;
begin
  ap := (select count(*) = 3 from _src s join pg_proc p on p.pronamespace = 'public'::regnamespace and p.proname = s.proname and md5(p.prosrc) <> s.m);
  for g in select a.nhom, count(*) n, count(*) filter (where a.v is distinct from b.v) khac, count(*) filter (where a.v like 'LOI: %') loi,
                  round(sum(a.ms)) cu, round(sum(b.ms)) moi
             from _o a join _n b using (nhom, acc, lenh) group by 1 order by 1 loop
    o := o || format(' | %s: %s lệnh · khác=%s · lỗi (không quyền)=%s · %s ms → %s ms', g.nhom, g.n, g.khac, g.loi, g.cu, g.moi);
  end loop;
  for g in select a.acc, a.lenh from _o a join _n b using (nhom, acc, lenh) where a.v is distinct from b.v order by 1, 2 limit 8 loop
    o := o || format(' | KHÁC: tài khoản %s · %s', g.acc, g.lenh);
  end loop;
  raise exception 'REPORT>> đã áp tệp=% · số vai=% %', ap, (select count(*) from _vai), o;
end $$;
rollback;
