-- Bài thử tệp 245 (csdl cục bộ đã nạp 245). Tự hoàn tác: kết thúc bằng REPORT>>.
do $$
declare u text; k jsonb; g bigint; t text; tr int; s text; x record; sai text := ''; n int := 0; nb int; tb0 int; a jsonb; r record;
begin
  select a.auth_user_id::text into u from public.accounts a where system_role = 'chu' and coalesce(locked,0)=0 order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  -- 1. gói: đủ bảng, md5 và số dòng khớp, có người ghi giữa chừng cũng không đổi
  k := public.app_backup_goi_tao(); g := (k ->> 'goi')::bigint;
  insert into public.audit_log(account_id, action, detail) values (1, 'thu', 'ghi giữa chừng');
  for t in select jsonb_object_keys(k -> 'bang') loop
    s := null; for tr in 0 .. (k #>> array['bang', t, 'trang'])::int - 1 loop s := concat_ws(E'\n', s, public.app_backup_goi_trang(g, t, tr)); end loop;
    n := n + 1; if md5(coalesce(s, '')) <> k #>> array['bang', t, 'md5'] then sai := sai || ' md5 ' || t; end if;
    if coalesce(cardinality(string_to_array(s, E'\n')), 0) <> (k #>> array['bang', t, 'dong'])::int then sai := sai || ' dòng ' || t; end if;
  end loop;
  if n <> (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r') - 4 then sai := sai || ' thiếu bảng'; end if;
  if k -> 'ngoai' <> '["account_temp_pw","ai_cai_dat","ai_tep","ai_thong_bao"]' then sai := sai || ' ngoài ' || (k ->> 'ngoai'); end if;
  for t in select unnest(array['pay_cash','is_outsider','outsider_hidden','stopped_at']) loop
    if not exists (select 1 from jsonb_array_elements_text(k #> '{cot,employees}') c where c like t || ' %') then sai := sai || ' thiếu cột ' || t; end if; end loop;
  begin perform public.app_backup_goi_trang(g, 'employees', 99); sai := sai || ' trang lạ không báo'; exception when raise_exception then null; end;
  -- 2. sao lưu tự động + tải lại đúng bản đó
  if public.app__auto_backup() like 'LỖI%' then sai := sai || ' tự động lỗi'; end if;
  a := public.app_backup_goi_tao((select max(id) from sao_luu.snapshots));
  k := public.app_backup_goi_tao();
  for t in select jsonb_object_keys(k -> 'bang') loop if a #>> array['bang', t, 'md5'] <> k #>> array['bang', t, 'md5'] then sai := sai || ' bản tự động khác ' || t; end if; end loop;
  if (public.app__backup_state() ->> 'hong')::boolean then sai := sai || ' vừa sao lưu mà báo hỏng'; end if;
  -- 3. báo Chủ: 25 giờ chưa báo, 27 giờ báo, 24 giờ một lần, vai khác không thấy
  delete from sao_luu.lan_bao;
  update sao_luu.snapshots set taken_at = to_char(public.vn_now() - interval '25 hours', 'YYYY-MM-DD HH24:MI:SS');
  if public.app__backup_canh() then sai := sai || ' 25h đã báo'; end if;
  update sao_luu.snapshots set taken_at = to_char(public.vn_now() - interval '27 hours', 'YYYY-MM-DD HH24:MI:SS');
  select count(*) into tb0 from public.notifications;
  if not public.app__backup_canh() then sai := sai || ' 27h không báo'; end if;
  if public.app__backup_canh() then sai := sai || ' báo dồn'; end if;
  if exists (select 1 from (select * from public.notifications order by id desc limit greatest((select count(*) from public.notifications) - tb0, 1)) q join public.accounts c on c.id = q.account_id where c.system_role <> 'chu') then sai := sai || ' báo nhầm vai'; end if;
  if (select count(*) from public.notifications) <= tb0 then sai := sai || ' không có thông báo'; end if;
  if not exists (select 1 from public.audit_log where action = 'sao_luu_hong') then sai := sai || ' không có LOG'; end if;
  update sao_luu.lan_bao set luc = to_char(public.vn_now() - interval '25 hours', 'YYYY-MM-DD HH24:MI:SS');
  if not public.app__backup_canh() then sai := sai || ' sau 24h không báo lại'; end if;
  for r in select id, system_role, auth_user_id::text uid from public.accounts where auth_user_id is not null loop
    perform set_config('request.jwt.claims', json_build_object('sub', r.uid, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', r.uid, true);
    if exists (select 1 from jsonb_array_elements(public.app_home_todo() -> 'items') i where i ->> 'key' = 'sao_luu_hong' and (i ->> 'n')::int > 0) <> (r.system_role = 'chu') then sai := sai || ' Việc hôm nay sai vai ' || r.system_role; end if;
    if r.system_role <> 'chu' then
      begin perform public.app_backup_goi_tao(); sai := sai || ' tải được vai ' || r.system_role; exception when raise_exception then null; end;
      begin perform public.app_backup_goi_trang(g, 'employees', 0); sai := sai || ' đọc trang được vai ' || r.system_role; exception when raise_exception then null; end;
    end if;
  end loop;
  -- 4. lần chạy lỗi: bảng hỏng → không có bản mới, ghi lỗi, báo tên bảng; chạy lại tốt thì hết báo
  update sao_luu.snapshots set taken_at = public.vn_now_text(); delete from sao_luu.lan_bao; select count(*) into nb from sao_luu.snapshots;
  create or replace function public.app__backup_doc() returns table(bang text, stt bigint, dong text) language plpgsql stable as $q$ begin raise exception 'Không đọc được bảng "employees": thử'; end $q$;
  s := public.app__auto_backup();
  if s not like 'LỖI%employees%' or (select count(*) from sao_luu.snapshots) <> nb or not (public.app__backup_state() ->> 'hong')::boolean or (select count(*) from sao_luu.lan_bao) <> 1 then sai := sai || ' lần lỗi: ' || s; end if;
  if has_function_privilege('authenticated', 'public.app__auto_backup()', 'execute') or has_function_privilege('authenticated', 'public.app__backup_canh()', 'execute') or has_function_privilege('anon', 'public.app_backup_goi_trang(bigint,text,int)', 'execute') or has_function_privilege('anon', 'public.app_backup_goi_tao(bigint)', 'execute') or has_function_privilege('authenticated', 'public.app__backup_state()', 'execute') or has_schema_privilege('authenticated', 'sao_luu', 'usage') then sai := sai || ' mở quyền thừa'; end if;
  raise exception 'REPORT>> % bảng · %', n, case when sai = '' then 'ĐẠT' else 'HỎNG:' || sai end;
end $$;
