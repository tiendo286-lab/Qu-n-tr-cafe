-- Bài thử 239 (CSDL cục bộ, tự hoàn tác): mật khẩu tạm, đăng nhập trùng tên, nhật ký, cùng cơ sở, xem phiếu, C3 ở phân loại nghỉ. Dữ liệu giả.
DO $$
declare ra text := ''; h int := 0; t text; uid uuid := '00000000-0000-0000-0000-000000000005'; q uuid := '00000000-0000-0000-0000-000000000002'; x jsonb; rid bigint := 997001;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  insert into auth.users(id, email, encrypted_password) values (uid, 'a5@milano.invalid', 'H1') on conflict (id) do update set encrypted_password = 'H1';
  update public.accounts set must_change = 1, has_password = 1, password_set_at = 'x1', auth_email = 'a5@milano.invalid' where id = 5;
  -- 1 chặn hàm, 2 cho app_me, 3 chưa đổi thật
  perform set_config('request.path', '/rest/v1/rpc/app_ca_lich', true);
  begin perform public.app__pre_request(); h := h + 1; ra := ra || E'\nHỎNG 1: mật khẩu tạm vẫn gọi được hàm'; exception when others then if sqlerrm not like '%mật khẩu tạm%' then h := h + 1; ra := ra || E'\nHỎNG 1 ' || sqlerrm; end if; end;
  perform set_config('request.path', '/rest/v1/accounts', true);
  begin perform public.app__pre_request(); h := h + 1; ra := ra || E'\nHỎNG 1b: mật khẩu tạm vẫn đọc bảng'; exception when others then null; end;
  foreach t in array array['app_me', 'app_password_changed', 'app_touch_login', 'app_login_email'] loop perform set_config('request.path', '/rpc/' || t, true); perform public.app__pre_request(); end loop;
  begin perform public.app_password_changed(); h := h + 1; ra := ra || E'\nHỎNG 3: bỏ dấu mà chưa đổi'; exception when others then if sqlerrm not like '%chưa đổi%' then h := h + 1; ra := ra || E'\nHỎNG 3 ' || sqlerrm; end if; end;
  if not public.app__phai_doi_mk() then h := h + 1; ra := ra || E'\nHỎNG 3b'; end if;
  -- 4 đổi thật → bỏ dấu, hết chặn
  update auth.users set encrypted_password = 'H2' where id = uid; perform public.app_password_changed();
  perform set_config('request.path', '/rpc/app_ca_lich', true); perform public.app__pre_request();
  if (select must_change from public.accounts where id = 5) <> 0 or exists (select 1 from public.account_temp_pw where account_id = 5) then h := h + 1; ra := ra || E'\nHỎNG 4'; end if;
  -- 5 cấp lại (đang must_change = 0 → 1) thì nhớ dấu mới
  update auth.users set encrypted_password = 'H3' where id = uid; update public.accounts set must_change = 1, password_set_at = 'x2' where id = 5;
  begin perform public.app_password_changed(); h := h + 1; ra := ra || E'\nHỎNG 5'; exception when others then null; end;
  update public.accounts set password_set_at = 'x3' where id = 5; update auth.users set encrypted_password = 'H4' where id = uid; perform public.app_password_changed();
  -- 6 chưa đăng nhập, must_change = 0: không chặn
  perform set_config('request.jwt.claims', '{}', true); perform public.app__pre_request();
  -- 6b tài khoản chưa có mật khẩu (must_change mặc định 1) không bị chặn nhầm
  perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000000006', 'role', 'authenticated')::text, true);
  update public.accounts set must_change = 1, has_password = 0 where id = 6; perform public.app__pre_request();
  -- 7 mã nhân viên trùng tên đăng nhập riêng
  insert into public.accounts(id, login_name, system_role, locked, has_password, auth_email) values (9901, 'ChuThu', 'chu', 0, 1, 'rieng@x.invalid');
  begin insert into public.employees(code, name) values ('chuTHU', 'x'); h := h + 1; ra := ra || E'\nHỎNG 7'; exception when others then if sqlerrm not like '%trùng tên đăng nhập%' then h := h + 1; ra := ra || E'\nHỎNG 7 ' || sqlerrm; end if; end;
  begin update public.employees set code = 'CHUTHU' where id = 6; h := h + 1; ra := ra || E'\nHỎNG 7b'; exception when others then null; end;
  update public.employees set name = name where id = 6;
  perform set_config('session_replication_role', 'replica', true); update public.employees set code = 'chuthu' where id = 5; perform set_config('session_replication_role', 'origin', true);
  if public.app_login_email('chuthu') ->> 'email' <> 'rieng@x.invalid' then h := h + 1; ra := ra || E'\nHỎNG 8: không ưu tiên tài khoản riêng'; end if;
  -- 9 hàm máy chủ (gọi lồng) ghi nhật ký được mọi thao tác: ở đây gọi từ khối DO = lồng
  perform set_config('request.jwt.claims', json_build_object('sub', q, 'role', 'authenticated')::text, true);
  perform public.app_log('thao_tac_noi_bo', 'x');
  -- 10 nợ khác cơ sở
  if position('không thuộc cơ sở của phiếu' in pg_get_functiondef('public.app_ca_debt_collect(bigint,bigint,text,text)'::regprocedure)) = 0 then h := h + 1; ra := ra || E'\nHỎNG 10'; end if;
  -- 11 công của tôi: bỏ phạt / khiếu nại của người khác, giữ của mình
  x := '{"absent_id":5,"helper_id":6,"fine":200000,"complaint_absent":"a","complaint_helper":"b","x2":true}';
  if public.app__cong_mine_loc(x, 6) ->> 'fine' <> '0' or public.app__cong_mine_loc(x, 6) ->> 'complaint_absent' is not null or public.app__cong_mine_loc(x, 6) ->> 'complaint_helper' <> 'b'
     or public.app__cong_mine_loc(x, 5) ->> 'fine' <> '200000' or public.app__cong_mine_loc(x, 5) ->> 'complaint_helper' is not null then h := h + 1; ra := ra || E'\nHỎNG 11'; end if;
  -- 12 bảng bật RLS
  if exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relname in ('gap_matches','gap_decisions','fund_transfers','pc_sched','account_temp_pw') and not relrowsecurity) then h := h + 1; ra := ra || E'\nHỎNG 12'; end if;
  -- 13 QL tổng không tự bớt phạt bỏ ca của mình khi phân loại lại; Chủ được
  perform set_config('session_replication_role', 'replica', true);
  insert into public.shift_reports(id, branch_id, work_date, shift, status) values (rid, 1, '2026-11-20', 'Sáng', 'dang_chot');
  insert into public.shift_report_staff(report_id, employee_id, source, worked) values (rid, 2, 'lich', 0);
  insert into public.shift_covers(report_id, absent_id, reason, hours, x2, deduct_hours, fine) values (rid, 2, 'bo_ca', 0, false, 0, 200000);
  perform set_config('session_replication_role', 'origin', true);
  begin perform public.app__cv_write(rid, '[{"absent_id":2,"reason":"tu_tim"}]'); h := h + 1; ra := ra || E'\nHỎNG 13'; exception when others then if sqlerrm not like '%chính mình%' then h := h + 1; ra := ra || E'\nHỎNG 13 ' || sqlerrm; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
  begin perform public.app__cv_write(rid, '[{"absent_id":2,"reason":"tu_tim"}]'); exception when others then h := h + 1; ra := ra || E'\nHỎNG 13b ' || sqlerrm; end;
  raise exception 'REPORT>> % %', case when h = 0 then 'ĐẠT 17 điều' else 'HỎNG ' || h end, ra;
end $$;
