-- Bài thử: mọi luật đọc / ghi (policy) của mọi bảng — kể cả kho ảnh storage.objects — chỉ gọi hàm mà vai được áp luật chạy được.
-- Vì sao (tệp 369, 31/12/2026): tệp 367 cho luật kho 'tra-luong' gọi app__cv_approve_can() mà vai authenticated không được chạy
--   → máy chủ báo "permission denied for function" cho MỌI lần đọc / tải / xoá ảnh của MỌI kho (luật cùng loại gộp làm một),
--   từ 22:36 30/12 tới 00:36 31/12 không ai tải được ảnh, 4 ca Tối kẹt ở "đang chốt".
-- Luật kho ảnh muốn kiểm quyền thì dùng hàm riêng security definer + grant execute to authenticated (như app__ck_manage tệp 189, app__tra_luong_can tệp 369).
-- Chạy trên CSDL cục bộ (bản sao) hoặc chạy thử trên máy chủ thật (chỉ đọc, tự hoàn tác). Tệp SQL mới có "create policy" thì chạy bài này.
do $test$
declare n int; m int; s text; ok text[] := '{}'; bad text[] := '{}';
begin
  select count(*), count(*) filter (where not x.ok),
         coalesce(string_agg(distinct x.bang || '.' || x.polname || ' → ' || x.fn || ' (vai ' || x.vai || ')', ', ') filter (where not x.ok), '')
    into n, m, s
  from (
    select c.relname bang, pol.polname, d.refobjid::regprocedure::text fn,
           case when ro.oid = 0 then 'mọi vai' else ro.oid::regrole::text end vai,
           case when ro.oid = 0 then has_function_privilege('anon', d.refobjid, 'execute') and has_function_privilege('authenticated', d.refobjid, 'execute')
                else has_function_privilege(ro.oid, d.refobjid, 'execute') end ok
    from pg_policy pol
    join pg_class c on c.oid = pol.polrelid
    join pg_depend d on d.classid = 'pg_policy'::regclass and d.objid = pol.oid and d.refclassid = 'pg_proc'::regclass
    cross join lateral unnest(pol.polroles) ro(oid)
  ) x;
  if n = 0 then bad := bad || '(a) không dò được cặp luật–hàm nào (bản sao thiếu luật?)'::text;
  elsif m = 0 then ok := ok || ('(a) ' || n || ' cặp luật–hàm đều chạy được')::text;
  else bad := bad || ('(a) ' || m || '/' || n || ' cặp hỏng: ' || s)::text; end if;

  -- (b) kho trả lương: hàm kiểm quyền mở cho người đăng nhập, đóng với khách; hàm duyệt gốc vẫn đóng với web
  if to_regprocedure('public.app__tra_luong_can()') is null then bad := bad || '(b) thiếu hàm app__tra_luong_can (tệp 369)'::text;
  elsif has_function_privilege('authenticated', 'public.app__tra_luong_can()', 'execute') and not has_function_privilege('anon', 'public.app__tra_luong_can()', 'execute')
  then ok := ok || '(b) app__tra_luong_can: người đăng nhập chạy được, khách không'::text;
  else bad := bad || '(b) app__tra_luong_can sai quyền'::text; end if;
  if not has_function_privilege('authenticated', 'public.app__cv_approve_can()', 'execute') and not has_function_privilege('anon', 'public.app__cv_approve_can()', 'execute')
  then ok := ok || '(c) app__cv_approve_can vẫn đóng với web'::text; else bad := bad || '(c) app__cv_approve_can lộ cho web'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
