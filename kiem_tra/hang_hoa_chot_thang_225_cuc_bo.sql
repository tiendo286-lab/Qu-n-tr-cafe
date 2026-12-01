-- Bài thử cho supabase/225_hang_hoa_chot_thang.sql (anh Tiến duyệt mẫu 30/11/2026): chốt tháng tiền hàng, thanh toán, mở lại, khoá sửa.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 225):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_chot_thang_225_cuc_bo.sql
do $$
declare chu public.accounts; kt public.accounts; ql public.accounts; nv public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := to_char(date_trunc('month', public.app__nh_today()::date) - interval '1 day', 'YYYY-MM-DD');   -- tệp 243: chỉ chốt được tháng đã qua
  mo text := left(t, 7);
  r1 bigint; msg text; j jsonb; lhp jsonb;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into kt from public.accounts where login_name = 'kt';
  select * into ql from public.accounts where login_name = 'ql1';
  select * into nv from public.accounts where login_name = 'nv6';
  delete from public.hh_month_closes where month = mo;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXCT225', 'ship_at', t || ' 08:00', 'total', 250000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'C1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 50000, 'amount', 250000))));
  select id into r1 from public.delivery_invoices where doc_no = 'PXCT225';

  -- 1. quyền xem: kế toán / quản lý xem được, nhân viên không; quản lý không chốt được
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_hh_month(mo);
  if not (j ->> 'can_lock')::boolean and not (j ->> 'can_reopen')::boolean then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 quản lý có quyền chốt'; end if;
  begin perform public.app_hh_month_lock(mo); bad := bad + 1; rep := rep || ' ✗1b quản lý chốt được'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_month(mo); bad := bad + 1; rep := rep || ' ✗1c nhân viên xem được'; exception when others then ok := ok + 1; end;
  -- 2. còn lần nhận chưa nhận → chặn chốt, danh sách việc dở ghi đúng bước
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_hh_month(mo);
  if exists (select 1 from jsonb_array_elements(j -> 'not_done') x where (x ->> 'id')::bigint = r1 and x ->> 'step' = 'Chưa nhận hàng') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 việc dở ' || (j -> 'not_done')::text; end if;
  begin perform public.app_hh_month_lock(mo); bad := bad + 1; rep := rep || ' ✗2b chốt khi còn việc dở';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%chưa xong các bước%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2b ' || msg; end if; end;
  -- 3. làm xong 4 bước → kế toán chốt được; bảng tiền LHP có 250.000
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_gh_photo_add(r1, 'gh' || r1 || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r1));
  perform public.app_gh_deliv(r1, 'gh' || r1 || '/hd.jpg', null);
  perform public.app_gh_receive(r1, (select jsonb_agg(jsonb_build_object('id', id, 'qty', 5)) from public.delivery_lines where invoice_id = r1), null);
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = r1;
  perform public.app_gh_recon_done(r1);
  perform public.app_gh_kt_check(l.id) from public.delivery_lines l where l.invoice_id = r1;
  perform public.app_gh_kt_done(r1);
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_month_lock(mo); ok := ok + 1;
  exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗3 ' || msg; end;
  j := public.app_hh_month(mo);
  select x into lhp from jsonb_array_elements(j -> 'rows') x where (x ->> 'branch_id')::bigint = 1;
  if (j ->> 'locked')::boolean and (lhp ->> 'tot')::bigint >= 250000 and (lhp ->> 'owe')::bigint = (lhp ->> 'tot')::bigint then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3b bảng ' || coalesce(lhp::text, '∅'); end if;
  -- 4. đã chốt: kế toán mở lại bước kế toán bị chặn (tháng đã chốt); chốt lần hai bị chặn
  begin perform public.app_gh_kt_reopen(r1); bad := bad + 1; rep := rep || ' ✗4 sửa được lần nhận tháng đã chốt';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã chốt%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 ' || msg; end if; end;
  begin perform public.app_hh_month_lock(mo); bad := bad + 1; rep := rep || ' ✗4b chốt hai lần'; exception when others then ok := ok + 1; end;
  -- 5. thanh toán: quá số nợ bị chặn; trả 100.000 → còn nợ giảm; quản lý không trả được
  begin perform public.app_hh_month_pay(mo, 1, (lhp ->> 'owe')::bigint + 1, 'Chuyển khoản', null); bad := bad + 1; rep := rep || ' ✗5 trả quá số nợ';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Nhiều hơn số còn nợ%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 ' || msg; end if; end;
  perform public.app_hh_month_pay(mo, 1, 100000, 'Chuyển khoản', null);
  select x into lhp from jsonb_array_elements(public.app_hh_month(mo) -> 'rows') x where (x ->> 'branch_id')::bigint = 1;
  if (lhp ->> 'paid')::bigint = 100000 and (lhp ->> 'owe')::bigint = (lhp ->> 'tot')::bigint - 100000 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5b ' || lhp::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_month_pay(mo, 1, 1000, null, null); bad := bad + 1; rep := rep || ' ✗5c quản lý trả được'; exception when others then ok := ok + 1; end;
  -- 6. mở lại: kế toán không được; chủ thiếu lý do bị chặn; chủ có lý do → mở, lần đã trả giữ, lịch sử đủ 3 dòng; kế toán mở lại bước của mình được
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_month_reopen(mo, 'thử'); bad := bad + 1; rep := rep || ' ✗6 kế toán mở lại được'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_month_reopen(mo, '  '); bad := bad + 1; rep := rep || ' ✗6b không lý do';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%lý do%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6b ' || msg; end if; end;
  perform public.app_hh_month_reopen(mo, 'kho gửi lại hoá đơn');
  j := public.app_hh_month(mo);
  if not (j ->> 'locked')::boolean and jsonb_array_length(j -> 'log') = 3 and exists (select 1 from public.hh_month_payments where month = mo and amount = 100000) then ok := ok + 1;
  else bad := bad + 1; rep := rep || ' ✗6c sau mở lại ' || (j -> 'log')::text; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', kt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_kt_reopen(r1); ok := ok + 1;
  exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗6d ' || msg; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
