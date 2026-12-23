-- Bài thử tệp 349 (đăng xuất rồi thì mã phiên cũ hết dùng ngay) trên BẢN SAO có lược đồ auth:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/phien_349_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" / "HỎNG …"; dòng "ĐO …" là số đo để báo. Cả bài tự hoàn tác.
-- Phiên thử TỰ DỰNG (dòng auth.sessions mới của tài khoản Chủ đầu tiên) — không dùng mã phiên thật nào.
-- Bản sao không có PostgREST: đóng vai lời gọi bằng request.jwt.claims + request.path rồi gọi thẳng app__pre_request().
-- Chưa chạy tệp 349 thì hỏng: P2, P7, P8c, P8d, P13b (mã phiên chết vẫn chạy) và các ý cần hàm app__phien_con_song (T1, P11, P14, P15, P18).
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
-- Gọi app__pre_request như PostgREST gọi trước mỗi lời gọi. Trả 'OK' hoặc '<mã lỗi> <câu>'.
create or replace function pg_temp.goi(p_claims text, p_path text default '/rpc/app_me') returns text language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', coalesce(p_claims, ''), true);
  perform set_config('request.path', p_path, true);
  perform public.app__pre_request();
  return 'OK';
exception when others then return sqlstate || ' ' || sqlerrm;
end $f$;
-- Gọi thẳng app__phien_con_song(): 'true' / 'false' / '<mã lỗi> <câu>' (chưa có hàm thì ra lỗi → ý đó hỏng)
create or replace function pg_temp.song(p_claims text) returns text language plpgsql as $f$
declare r boolean;
begin
  perform set_config('request.jwt.claims', coalesce(p_claims, ''), true);
  execute 'select public.app__phien_con_song()' into r;
  return r::text;
exception when others then return sqlstate || ' ' || sqlerrm;
end $f$;

do $$
declare uid uuid; chu bigint; nv bigint; nv_uid uuid;
  s1 uuid := gen_random_uuid(); s2 uuid := gen_random_uuid(); s3 uuid := gen_random_uuid(); s4 uuid := gen_random_uuid();
  c1 text; c2 text; c3 text; c4 text; e text; e2 text; ms numeric; ms2 numeric; t0 timestamptz;
  HET constant text := 'PT401 Phiên đăng nhập đã hết — hãy đăng nhập lại.';
begin
  -- P6a chưa từng có claims (việc tự chạy, gọi thẳng CSDL): phải chạy
  e2 := current_setting('request.jwt.claims', true);
  begin perform public.app__pre_request(); e := 'OK'; exception when others then e := sqlstate || ' ' || sqlerrm; end;
  perform pg_temp.dat('P6a chưa từng đặt claims → không lỗi', e = 'OK' and e2 is null, e || ' | claims=' || coalesce(e2, '(chưa đặt)'));
  begin
    select a.id, a.auth_user_id into chu, uid from public.accounts a join auth.users u on u.id = a.auth_user_id
     where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and coalesce(a.must_change, 0) = 0 order by a.id limit 1;
    if uid is null then raise exception 'Bản sao không có tài khoản Chủ nào còn đăng nhập được'; end if;
    insert into auth.sessions(id, user_id, created_at, updated_at) values (s1, uid, now(), now()), (s2, uid, now(), now());
    c1 := jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', s1)::text;
    c2 := jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', s2)::text;

    -- P1 phiên còn sống
    e := pg_temp.goi(c1);
    perform pg_temp.dat('P1 phiên còn trong auth.sessions → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', upper(s1::text))::text);
    perform pg_temp.dat('P1b mã phiên viết HOA vẫn nhận ra phiên sống', e = 'OK', e);

    -- T1 đo 1.000 lần gọi thật với claims hợp lệ (mỗi vòng gọi hàm một lần; lấy lượt nhanh nhất trong 3 lượt để bớt nhiễu khi máy bận)
    perform set_config('request.jwt.claims', c1, true); perform set_config('request.path', '/rpc/app_me', true);
    begin
      ms := null;
      for k in 1..3 loop
        t0 := clock_timestamp();
        for i in 1..1000 loop perform public.app__phien_con_song(); end loop;
        ms := least(ms, round((extract(epoch from clock_timestamp() - t0) * 1000)::numeric, 1));
      end loop;
      raise notice 'ĐO 1.000 lần gọi app__phien_con_song() với phiên sống: % ms', ms;
      perform pg_temp.dat('T1 1.000 lần gọi dưới 50 ms', ms < 50, ms::text || ' ms');
    exception when others then perform pg_temp.dat('T1 1.000 lần gọi dưới 50 ms', false, sqlerrm); end;
    ms2 := null;
    for k in 1..3 loop
      t0 := clock_timestamp();
      for i in 1..1000 loop perform public.app__pre_request(); end loop;
      ms2 := least(ms2, round((extract(epoch from clock_timestamp() - t0) * 1000)::numeric, 1));
    end loop;
    raise notice 'ĐO 1.000 lần gọi cả app__pre_request() (tài khoản Chủ, phiên sống): % ms', ms2;

    -- P2 xoá dòng phiên (= đăng xuất) → mã cũ bị từ chối, đúng mã lỗi PT401
    delete from auth.sessions where id = s1;
    e := pg_temp.goi(c1);
    perform pg_temp.dat('P2 phiên đã xoá → lỗi PT401 "Phiên đăng nhập đã hết"', e = HET, e);
    e := pg_temp.goi(c2);
    perform pg_temp.dat('P2b phiên khác của cùng người vẫn chạy', e = 'OK', e);

    -- P3–P6 không chắc thì cho qua
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'role', 'authenticated')::text);
    perform pg_temp.dat('P3 claims không có session_id → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', 'abc')::text);
    perform pg_temp.dat('P4 session_id không phải uuid → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', '')::text);
    perform pg_temp.dat('P4b session_id rỗng → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', 12345)::text);
    perform pg_temp.dat('P4c session_id là số → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('role', 'service_role', 'session_id', gen_random_uuid())::text);
    perform pg_temp.dat('P5 vai service_role + session_id lạ → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('role', 'anon', 'session_id', s1)::text);
    perform pg_temp.dat('P5b vai anon (trang đăng nhập) + session_id đã chết → không lỗi', e = 'OK', e);
    e := pg_temp.goi(jsonb_build_object('sub', uid, 'session_id', s1)::text);
    perform pg_temp.dat('P5c claims không có vai → không lỗi', e = 'OK', e);
    e := pg_temp.goi('');
    perform pg_temp.dat('P6 claims rỗng (việc tự chạy) → không lỗi', e = 'OK', e);
    e := pg_temp.goi('{day khong phai json');
    perform pg_temp.dat('P6b claims hỏng (không đọc được) → không lỗi', e = 'OK', e);
    e := pg_temp.goi('[1, 2]');
    perform pg_temp.dat('P6c claims không phải khung { } → không lỗi', e = 'OK', e);

    -- P8 đăng nhập lại khi máy còn giữ mã cũ: app_login_email không bị chặn (hộp "Phiên đã hết — đăng nhập lại" gọi nó bằng mã cũ)
    e := pg_temp.goi(c1, '/rpc/app_login_email');
    perform pg_temp.dat('P8a phiên chết gọi app_login_email → không lỗi', e = 'OK', e);
    e := pg_temp.goi(c1, '/rest/v1/rpc/app_login_email');
    perform pg_temp.dat('P8b đường dẫn có tiền tố /rest/v1 cũng vậy', e = 'OK', e);
    e := pg_temp.goi(c1, '/rpc/app_login_email_khac'); e2 := pg_temp.goi(c1, '/rpc/app_touch_login');
    perform pg_temp.dat('P8c phiên chết gọi hàm khác (kể cả tên gần giống) → PT401', e = HET and e2 = HET, e || ' | ' || e2);
    e := pg_temp.goi(c1, '/accounts');
    perform pg_temp.dat('P8d phiên chết đọc thẳng bảng → PT401', e = HET, e);

    -- P7 "Đăng xuất mọi nơi" / khoá tài khoản / cấp mật khẩu tạm đều gọi app_kill_sessions
    perform public.app_kill_sessions(uid);
    e := pg_temp.goi(c2);
    perform pg_temp.dat('P7 app_kill_sessions(uid) rồi gọi bằng claims cũ → PT401', e = HET, e);

    -- P11 hàm mới là hàm nội bộ; app__pre_request vẫn gọi được từ web
    begin
      perform pg_temp.dat('P11 web không gọi thẳng được app__phien_con_song',
        not has_function_privilege('anon', 'public.app__phien_con_song()', 'execute') and not has_function_privilege('authenticated', 'public.app__phien_con_song()', 'execute'), 'anon / authenticated còn quyền gọi');
    exception when others then perform pg_temp.dat('P11 web không gọi thẳng được app__phien_con_song', false, sqlerrm); end;
    perform pg_temp.dat('P12 anon và authenticated vẫn gọi được app__pre_request',
      has_function_privilege('anon', 'public.app__pre_request()', 'execute') and has_function_privilege('authenticated', 'public.app__pre_request()', 'execute'), 'mất quyền gọi');

    -- P13 chạy đúng vai của web (authenticated): hàm nội bộ vẫn được app__pre_request gọi hộ
    insert into auth.sessions(id, user_id, created_at, updated_at) values (s3, uid, now(), now());
    c3 := jsonb_build_object('sub', uid, 'role', 'authenticated', 'session_id', s3)::text;
    perform set_config('request.path', '/rpc/app_me', true);
    begin
      perform set_config('request.jwt.claims', c3, true); set local role authenticated; perform public.app__pre_request(); e := 'OK';
    exception when others then e := sqlstate || ' ' || sqlerrm; end;
    reset role;
    perform pg_temp.dat('P13a vai authenticated, phiên sống → không lỗi', e = 'OK', e);
    begin
      perform set_config('request.jwt.claims', c2, true); set local role authenticated; perform public.app__pre_request(); e := 'OK';
    exception when others then e := sqlstate || ' ' || sqlerrm; end;
    reset role;
    perform pg_temp.dat('P13b vai authenticated, phiên chết → PT401', e = HET, e);
    begin
      perform set_config('request.jwt.claims', jsonb_build_object('role', 'anon')::text, true); set local role anon; perform public.app__pre_request(); e := 'OK';
    exception when others then e := sqlstate || ' ' || sqlerrm; end;
    reset role;
    perform pg_temp.dat('P13c vai anon (chưa đăng nhập) → không lỗi', e = 'OK', e);

    -- P14 chủ hàm KHÔNG đọc được cả bảng (auth.sessions bật RLS, không có luật): thấy bảng rỗng → phải cho qua, không được khoá cả web
    begin
      create role thu349_khong_bo_qua_rls nologin;
      grant usage on schema auth to thu349_khong_bo_qua_rls; grant select on auth.sessions to thu349_khong_bo_qua_rls;
      alter function public.app__phien_con_song() owner to thu349_khong_bo_qua_rls;
      e := pg_temp.song(c3); e2 := pg_temp.song(c2);
      perform pg_temp.dat('P14 chủ hàm bị RLS che bảng phiên → cho qua (phiên sống lẫn phiên chết)', e = 'true' and e2 = 'true', e || ' | ' || e2);
      -- P15 chủ hàm không có quyền đọc bảng → lỗi bất ngờ → cho qua
      revoke select on auth.sessions from thu349_khong_bo_qua_rls;
      e := pg_temp.song(c3); e2 := pg_temp.song(c2);
      perform pg_temp.dat('P15 chủ hàm không có quyền đọc bảng phiên → cho qua', e = 'true' and e2 = 'true', e || ' | ' || e2);
      alter function public.app__phien_con_song() owner to postgres;
    exception when others then perform pg_temp.dat('P14–P15 chủ hàm không đọc được bảng phiên → cho qua', false, sqlerrm); end;

    -- P18 hàm tra phiên biến mất (ai đó xoá / đổi tên nhầm) → web vẫn chạy như trước tệp 349, không sập
    begin
      alter function public.app__phien_con_song() rename to app__phien_con_song_tam_349;
      e := pg_temp.goi(c3); e2 := pg_temp.goi(c2);
      alter function public.app__phien_con_song_tam_349() rename to app__phien_con_song;
      perform pg_temp.dat('P18 mất hàm app__phien_con_song → app__pre_request vẫn cho qua', e = 'OK' and e2 = 'OK', e || ' | ' || e2);
      e := pg_temp.goi(c2);
      perform pg_temp.dat('P18b có lại hàm → phiên chết lại bị từ chối', e = HET, e);
    exception when others then perform pg_temp.dat('P18 mất hàm app__phien_con_song → app__pre_request vẫn cho qua', false, sqlerrm); end;

    -- P16–P17 phần cũ của app__pre_request giữ nguyên
    select a.id, a.auth_user_id into nv, nv_uid from public.accounts a join auth.users u on u.id = a.auth_user_id
     left join public.employees em on em.id = a.employee_id
     where a.system_role <> 'chu' and a.locked = 0 and a.has_password = 1 and (a.employee_id is null or em.status = 'Đang làm') order by a.id limit 1;
    update public.accounts set must_change = 1 where id = nv;
    insert into auth.sessions(id, user_id, created_at, updated_at) values (s4, nv_uid, now(), now());
    c4 := jsonb_build_object('sub', nv_uid, 'role', 'authenticated', 'session_id', s4)::text;
    e := pg_temp.goi(c4, '/rpc/app_ca_get'); e2 := pg_temp.goi(c4, '/rpc/app_me');
    perform pg_temp.dat('P16 người đang dùng mật khẩu tạm vẫn bị chặn như cũ (trừ app_me)', e like 'P0001 Bạn đang dùng mật khẩu tạm%' and e2 = 'OK', e || ' | ' || e2);
    insert into public.view_as(session_id, owner_account_id, target_account_id, expires_at) values (s3::text, chu, nv, now() + interval '10 minutes');
    e := null; e2 := null;
    begin   -- khối con: đọc xong thì ném lỗi để giao dịch trở lại ghi được
      perform set_config('request.jwt.claims', c3, true); perform set_config('request.path', '/rpc/app_ca_get', true);
      perform public.app__pre_request(); e := current_setting('transaction_read_only');
      raise exception 'XONG_P17';
    exception when others then if sqlerrm <> 'XONG_P17' then e := sqlstate || ' ' || sqlerrm; end if; end;
    begin
      perform set_config('request.jwt.claims', c3, true); perform set_config('request.path', '/rpc/app_view_as_stop', true);
      perform public.app__pre_request(); e2 := current_setting('transaction_read_only');
      raise exception 'XONG_P17';
    exception when others then if sqlerrm <> 'XONG_P17' then e2 := sqlstate || ' ' || sqlerrm; end if; end;
    perform pg_temp.dat('P17 đang Xem như người khác vẫn bật chỉ đọc như cũ (trừ app_view_as_stop)', e = 'on' and e2 = 'off', coalesce(e, '') || ' | ' || coalesce(e2, ''));

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — % (%)', sqlerrm, sqlstate; end if; end;
end $$;
