-- Bài thử CỤC BỘ cho supabase/153_sua_so_fabi.sql (bước 173 đợt C — máy Fabi ghi sai: quản lý gửi số đúng, Chủ duyệt / từ chối).
-- Từ tệp 261 (anh Tiến 02/12, a6b.9): quản lý sửa THẲNG, hiệu lực ngay, báo Chủ kiểm tra — các ý (1)–(8), (10) đã đổi theo luật mới. Ý (10) hỏng sẵn từ trước tệp 261 (base19).
-- Chạy trên Postgres cục bộ đã có tệp 150–152. REPORT>> tự hoàn tác.
--   PG_DIR=<thư mục> sh kiem_tra/may_chu_cuc_bo/dat.sh <pgv>/bin/python kiem_tra/sua_so_fabi_153_cuc_bo.sql
do $$
declare chu public.accounts; ql public.accounts; nv public.accounts; rep text := ''; it text; t text; n int; q1 bigint; q2 bigint; q3 bigint; s jsonb; e jsonb; m0 bigint; m1 bigint; j jsonb;
  F constant bigint := 993001; G constant bigint := 993002;
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  -- quản lý (không phải Chủ) đối soát được cơ sở 1
  select * into ql from public.accounts x where coalesce(x.system_role, '') <> 'chu' and x.auth_user_id is not null and coalesce(x.locked, 0) = 0
     and public.app__ca_auto_ok(x, 1) order by (x.system_role = 'ql') desc, x.id limit 1;
  select * into nv from public.accounts where system_role = 'nv' and auth_user_id is not null order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- ca F: máy Fabi ghi doanh thu 500.000 (TM 300.000 + CK 200.000) nhưng thật là 520.000 (TM 320.000); nhân viên ghi 480.000 (TM 280.000)
  -- ca G: máy ghi tiền mở ca 1.000.000 nhưng thật là 950.000 (nhân viên ghi đúng 950.000); máy ghi nợ bill 0, thật 30.000 (nhân viên ghi 30.000)
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode, ql_counted,
      opening_cash, ipos_opening, total_revenue, pos_cash, pos_transfer, pos_debt, cash_counted, reported_transfer)
  values (F, 1, '2026-11-16', 'Tối', 'hoan_thanh', 'chua', 'ca', 1300000, 1000000, 1000000, 480000, 280000, 200000, 0, 1300000, 200000),
         (G, 1, '2026-11-17', 'Tối', 'hoan_thanh', 'chua', 'ca', 1300000, 950000, 950000, 530000, 300000, 200000, 30000, 1300000, 200000);
  insert into public.fabi_stores(store_name, branch_id) values ('Cửa hàng thử 153', 1) on conflict do nothing;
  insert into public.bank_accounts(id, branch_id, account_no, active) values (993001, 1, 'thu-153', 1);
  insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, dau, net, tm, ck, no, report_id) values
    ('thu-153-F', 'Cửa hàng thử 153', 1, '2026-11-16', 'Tối', 1000000, 500000, 300000, 200000, 0, F),
    ('thu-153-G', 'Cửa hàng thử 153', 1, '2026-11-17', 'Tối', 1000000, 500000, 300000, 200000, 0, G);
  insert into public.bank_account_balances(report_id, account_id, opening, closing)
  select q.id, k.id, 0, case when k.id = 993001 then 200000 else 0 end from public.bank_accounts k, (values (F), (G)) q(id) where k.branch_id = 1 and k.active = 1;

  s := public.app__stc_ds_state(F);
  rep := rep || format(E'\n    ca F trước khi sửa: ô doanh thu %s', s ->> 'dt');

  -- tệp 261 (a6b.9, anh Tiến 02/12) ĐỔI LUẬT: quản lý sửa số Fabi là SỬA THẲNG, hiệu lực ngay, báo Chủ kiểm tra (bỏ bước chờ Chủ duyệt).
  -- Các ý (1)–(8), (10) dưới đây kiểm luật mới; ý (6b) kiểm yêu cầu "chờ duyệt" cũ còn sót vẫn duyệt / từ chối được.
  -- (1) quản lý sửa ô Doanh thu (TM 320.000, CK 200.000) → có hiệu lực ngay: ô xanh, phiếu theo số mới, Chủ nhận thông báo kiểm tra
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  m0 := (public.app__ca_money(F) ->> 'tm_left')::bigint;
  n := (select count(*) from public.notifications x where x.account_id = chu.id);
  q1 := public.app_stc_fix_request(F, 'dt', jsonb_build_object('tm', 320000, 'ck', 200000), 'Máy Fabi lỗi mất 1 hoá đơn 40.000');
  s := public.app__stc_ds_state(F); e := public.app__ca_eff(F); m1 := (public.app__ca_money(F) ->> 'tm_left')::bigint;
  rep := rep || E'\n' || case when (select status from public.stc_fix_requests where id = q1) = 'duyet' and (s ->> 'dt')::boolean and (e ->> 'pos_cash')::bigint = 320000
        and (e ->> 'total_revenue')::bigint = 520000 and m1 - m0 = -40000 and (s ->> 'fabi_rev')::bigint = 500000 then 'ĐẠT' else 'HỎNG' end
      || format(' (1) quản lý sửa thẳng doanh thu: trạng thái %s · ô %s · TM %s · doanh thu %s · TM dư %s → %s', (select status from public.stc_fix_requests where id = q1), s ->> 'dt', e ->> 'pos_cash', e ->> 'total_revenue', m0, m1);
  rep := rep || E'\n' || case when (select count(*) from public.notifications x where x.account_id = chu.id) = n + 1
        and exists (select 1 from public.notifications x where x.account_id = chu.id and x.title like '%Chủ kiểm tra%' and x.body like '%TM 280.000đ + CK 200.000đ → TM 320.000đ + CK 200.000đ%') then 'ĐẠT' else 'HỎNG' end
      || ' (2) Chủ nhận thông báo kiểm tra (số cũ → số mới): ' || coalesce((select body from public.notifications x where x.account_id = chu.id order by x.id desc limit 1), 'không có');
  rep := rep || E'\n' || case when exists (select 1 from public.audit_log l where l.action = 'stc_sua_so_fabi' and l.detail like '%→%quản lý sửa thẳng%') then 'ĐẠT' else 'HỎNG' end || ' (2b) LOG ghi số cũ → mới';

  -- (3) gửi lại đúng số đang có → báo "đã sửa đúng số này rồi"
  begin perform public.app_stc_fix_request(F, 'dt', jsonb_build_object('tm', 320000, 'ck', 200000), 'x'); t := 'GỬI ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t like '%đã sửa đúng số này%' then 'ĐẠT' else 'HỎNG' end || ' (3) sửa lại y số cũ: ' || t;

  -- (4) quản lý sửa lại số khác (số do quản lý sửa thì quản lý sửa lại được) → lần cũ thành bo, lần mới hiệu lực
  q2 := public.app_stc_fix_request(F, 'dt', jsonb_build_object('tm', 330000, 'ck', 200000), 'gõ nhầm, sửa lại');
  e := public.app__ca_eff(F);
  rep := rep || E'\n' || case when (select status from public.stc_fix_requests where id = q1) = 'bo' and (select status from public.stc_fix_requests where id = q2) = 'duyet' and (e ->> 'pos_cash')::bigint = 330000
        then 'ĐẠT' else 'HỎNG' end || ' (4) quản lý sửa lại số của mình: TM ' || (e ->> 'pos_cash');

  -- (5) quản lý Bỏ số của mình được; quản lý không duyệt / từ chối được
  perform public.app_stc_fix_cancel(q2);
  rep := rep || E'\n' || case when (select status from public.stc_fix_requests where id = q2) = 'bo' then 'ĐẠT' else 'HỎNG' end || ' (5) quản lý bỏ số mình đã sửa';
  begin perform public.app_stc_fix_decide(q2, true, null); t := 'DUYỆT ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t like '%Chỉ Chủ%' then 'ĐẠT' else 'HỎNG' end || ' (5b) quản lý bấm duyệt: ' || t;
  q3 := public.app_stc_fix_request(F, 'dt', jsonb_build_object('tm', 320000, 'ck', 200000), 'Đã xem camera: có hoá đơn 40.000');

  -- (6) Chủ sửa ô Tiền mở ca (ca G: 950.000) → hiệu lực ngay; quản lý không đổi / bỏ được số Chủ đã sửa
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  q1 := public.app_stc_fix_request(G, 'mo', jsonb_build_object('val', 950000), 'Máy nhập nhầm tiền đầu ca');
  s := public.app__stc_ds_state(G);
  rep := rep || E'\n' || case when (select status from public.stc_fix_requests where id = q1) = 'duyet' and (s ->> 'mo1')::boolean then 'ĐẠT' else 'HỎNG' end
      || format(' (6) Chủ sửa tiền mở ca → hiệu lực ngay · ô tiền mở ca %s', s ->> 'mo1');
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_stc_fix_request(G, 'mo', jsonb_build_object('val', 900000), 'x'); t := 'GỬI ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t like '%chỉ Chủ đổi được%' then 'ĐẠT' else 'HỎNG' end || ' (7) quản lý đổi số Chủ đã sửa: ' || t;
  begin perform public.app_stc_fix_cancel(q1); t := 'BỎ ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t like '%Chỉ Chủ%' then 'ĐẠT' else 'HỎNG' end || ' (8) quản lý bỏ số Chủ đã sửa: ' || t;

  -- (6b) yêu cầu "chờ Chủ duyệt" cũ (gửi trước tệp 261) vẫn duyệt / từ chối được như cũ
  insert into public.stc_fix_requests(report_id, field, old_val, new_val, reason, status, created_by) values (G, 'dt', '{"tm":300000,"ck":200000}', '{"tm":300000,"ck":210000}', 'yêu cầu cũ', 'cho', ql.id) returning id into q2;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_stc_fix_decide(q2, false, 'Xem lại camera');
  rep := rep || E'\n' || case when (select status || '|' || decide_note from public.stc_fix_requests where id = q2) = 'tu_choi|Xem lại camera' then 'ĐẠT' else 'HỎNG' end || ' (6b) Chủ từ chối yêu cầu cũ còn chờ';
  update public.stc_fix_requests set status = 'bo' where id = q2;

  -- (16) kế toán tải lại file Fabi (máy vẫn ghi 500.000) → số đã sửa trên phiếu giữ nguyên, ô vẫn xanh
  perform public.app__fabi_apply('thu-153-F');
  e := public.app__ca_eff(F); s := public.app__stc_ds_state(F);
  rep := rep || E'\n' || case when (e ->> 'total_revenue')::bigint = 520000 and (e ->> 'pos_cash')::bigint = 320000 and (s ->> 'dt')::boolean then 'ĐẠT' else 'HỎNG' end
      || format(' (16) tải lại file Fabi: doanh thu phiếu %s · TM %s · ô doanh thu %s', e ->> 'total_revenue', e ->> 'pos_cash', s ->> 'dt');

  -- (10) ô Nợ bill (ca G: máy 0, thật 30.000) — quản lý sửa thẳng → ô xanh, nợ bill trên phiếu 30.000
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  q2 := public.app_stc_fix_request(G, 'no', jsonb_build_object('val', 30000), 'Máy không ghi nợ bàn 4');
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  s := public.app__stc_ds_state(G);
  rep := rep || E'\n' || case when (s ->> 'no')::boolean and (public.app__ca_eff(G) ->> 'pos_debt')::bigint = 30000 then 'ĐẠT' else 'HỎNG' end || ' (10) ô Nợ bill theo số quản lý sửa: ' || (s ->> 'no');

  -- (11) mọi ô xanh nhờ số đã duyệt → Xác nhận Fabi không còn bị chặn vì số sửa (ca F)
  begin perform public.app_stc_ds_close(F); t := 'XÁC NHẬN ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t = 'XÁC NHẬN ĐƯỢC' or (t not like '%Chủ%' and t not like '%ô đỏ%') then 'ĐẠT' else 'HỎNG' end || ' (11) Xác nhận Fabi sau khi Chủ duyệt: ' || t;

  -- (12) đã Xác nhận Fabi thì không gửi sửa số nữa (phải Mở lại xác nhận trước)
  begin perform public.app_stc_fix_request(F, 'mo', jsonb_build_object('val', 1), 'x'); t := 'GỬI ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t like '%Mở lại%' then 'ĐẠT' else 'HỎNG' end || ' (12) gửi sửa sau Xác nhận Fabi: ' || t;

  -- (13) sổ tháng: ca có danh sách yêu cầu sửa số theo ô
  select c -> 'fixes' into j from jsonb_array_elements(public.app_stc_month(1, '2026-11') -> 'cas') c where (c ->> 'id')::bigint = G;
  rep := rep || E'\n' || case when j -> 'mo' ->> 'status' = 'duyet' and j -> 'no' ->> 'status' = 'duyet' and (j -> 'no' -> 'new' ->> 'val')::bigint = 30000 and coalesce(j -> 'no' ->> 'by', '') <> ''
        then 'ĐẠT' else 'HỎNG' end || ' (13) sổ tháng › fixes: ' || coalesce(left(j::text, 200), 'không có');

  -- (14) Chủ bỏ số đã duyệt (ô Nợ bill ca G) → bo, ô về đỏ (số phiếu khác máy)
  perform public.app_stc_fix_cancel(q2);
  s := public.app__stc_ds_state(G);
  rep := rep || E'\n' || case when (select status from public.stc_fix_requests where id = q2) = 'bo' and not (s ->> 'no')::boolean then 'ĐẠT' else 'HỎNG' end || ' (14) Chủ bỏ số đã duyệt → ô nợ bill ' || (s ->> 'no');

  -- (15) nhân viên không gửi được
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_stc_fix_request(G, 'dt', jsonb_build_object('tm', 1, 'ck', 1), 'x'); t := 'GỬI ĐƯỢC'; exception when others then t := sqlerrm; end;
  rep := rep || E'\n' || case when t <> 'GỬI ĐƯỢC' and t not like '%does not exist%' then 'ĐẠT' else 'HỎNG' end || ' (15) nhân viên gửi: ' || t;

  raise exception 'REPORT>> %', rep;
end $$;
