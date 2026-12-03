-- CHẠY THỬ tệp 281 trên máy chủ thật — TỰ HOÀN TÁC (khối cuối luôn báo lỗi REPORT>>).
-- Cách chạy (ngoài giờ giao ca): python3 kiem_tra/chay_thu_281_chay.py  — ghép supabase/281_chot_thang_sua_het.sql (nạp 2 lần) + khối dưới, gửi MỘT lần.
-- Ca thử LHP tháng 11 (đã Hoàn thành): 534 (30/11 Chiều) · 98 (06/11 Chiều, phiếu chi CK cũ 9 + 10). Nợ mở 408 (ca 474). Khoản ngoài ca 89, 451.
-- Không in tên người, không in ghi chú.
do $thu81$
declare uchu text; uql text; uqlt text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); kq text := ''; d1 jsonb; d2 jsonb; x jsonb; b record;
        mk text; mkck text; qbr bigint; qca bigint; nd bigint; cnt0 text; cnt1 text; lcmk text; c record;
begin
  select a.auth_user_id::text into uqlt from public.accounts a where a.system_role = 'ql_tong' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  select a.auth_user_id::text into uchu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  for c in select a.auth_user_id::text u, br.id bid from public.accounts a cross join public.branches br where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null and br.status = 'Đang hoạt động' order by a.id, br.id loop
    perform set_config('request.jwt.claims', json_build_object('sub', c.u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', c.u, true);
    if coalesce(public.app__stc_can(c.bid), false) then uql := c.u; qbr := c.bid; exit; end if;
  end loop;
  select r.id into qca from public.shift_reports r join public.stc_ca_done d on d.report_id = r.id where r.branch_id = qbr and r.work_date between '2026-11-20' and '2026-11-30' order by r.work_date desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uchu, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uchu, true);
  d1 := (select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
      '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '3 TM nay', public.app__fund_balance(br.id, 'tien_mat', nay),
      '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay), '5 lai T11', (public.app__fin_full(br.id, '2026-11') #>> '{totals,profit}')::bigint,
      '7 tien cac ca T11 vao quy', (select coalesce(sum(f.amount), 0) from public.app__fund_ca_all(br.id, '2026-11-01', '2026-11-30') f)::bigint))
   from public.branches br where br.status = 'Đang hoạt động');
  select t.mkey into mk from public.app__tc_moves_x(1, '2026-11-30', '2026-11-30') t where t.report_id = 534 and t.pay = 'tien_mat' and t.amount = -555000 and t.auto is null limit 1;
  select t.mkey into mkck from public.app__tc_moves_x(1, '2026-11-30', '2026-11-30') t where t.report_id = 534 and t.pay = 'chuyen_khoan' and t.amount = -48000 and t.auto is null limit 1;
  kq := 'TRƯỚC ca 534: lệch ' || public.app__gap238_tien(534)::text || ' · ca 98: lệch ' || public.app__gap238_tien(98)::text || ' · có khoản 555k ' || (mk is not null) || ' · khoản CK 48k ' || (mkck is not null);
  cnt0 := (select count(*) from public.shift_debts)::text || '/' || (select count(*) from public.fin_entries) || '/' || (select count(*) from public.gap_decisions) || '/' || (select md5(data::text) from public.shift_report_recon where report_id = 534);

  -- 1) xem trước: khoản chi TM 555k → Nợ Kho tổng — số ca không đổi, không ghi gì
  x := public.app_fin_ca_sua(534, 'mv_no', jsonb_build_object('mkey', mk, 'person_id', 1, 'grp', 'kho'), null, true);
  cnt1 := (select count(*) from public.shift_debts)::text || '/' || (select count(*) from public.fin_entries) || '/' || (select count(*) from public.gap_decisions) || '/' || (select md5(data::text) from public.shift_report_recon where report_id = 534);
  kq := kq || chr(10) || '1 xem mv_no: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu') || ' · không ghi gì: ' || (cnt0 = cnt1) || ' · cờ sau: "' || coalesce(current_setting('app.sua_thang', true), '') || '"';
  -- 2) lưu thật
  x := public.app_fin_ca_sua(534, 'mv_no', jsonb_build_object('mkey', mk, 'person_id', 1, 'grp', 'kho'), 'thử', false);
  nd := (x ->> 'kq')::bigint;
  kq := kq || chr(10) || '2 mv_no: nợ mới ' || coalesce(nd::text, '?') || ' (' || (select kind || ' ' || amount || ' grp ' || grp from public.shift_debts where id = nd) || ') · lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi')
      || ' · khoản 555k còn: ' || exists (select 1 from public.app__tc_moves_x(1, '2026-11-30', '2026-11-30') t where t.report_id = 534 and t.mkey = mk) || ' · Hoàn thành giữ: ' || exists (select 1 from public.stc_ca_done where report_id = 534);
  -- 3) nợ → khoản chi lại
  x := public.app_fin_ca_sua(534, 'no_chi', jsonb_build_object('debt', nd), 'thử', false);
  kq := kq || chr(10) || '3 no_chi: khoản mới ' || coalesce(x ->> 'kq', '?') || ' · lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu') || ' · nợ còn: ' || exists (select 1 from public.shift_debts where id = nd);
  -- 4) thêm luân chuyển TM → CK 100k, rồi xoá
  x := public.app_fin_ca_sua(534, 'lc_them', jsonb_build_object('out_kind', 'tien_mat', 'amount', 100000, 'note', 'thử'), 'thử', false);
  lcmk := x ->> 'kq';
  kq := kq || chr(10) || '4 lc_them: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  x := public.app_fin_ca_sua(534, 'lc_xoa', jsonb_build_object('mkey', (select t.mkey from public.app__tc_moves_x(1, '2026-11-30', '2026-11-30') t where t.report_id = 534 and t.amount = -100000 and t.pay = 'tien_mat' limit 1)), 'thử', false);
  kq := kq || chr(10) || '5 lc_xoa: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  -- 6) khoản chi CK 48k → luân chuyển (xem trước)
  x := public.app_fin_ca_sua(534, 'mv_lc', jsonb_build_object('mkey', mkck), null, true);
  kq := kq || chr(10) || '6 xem mv_lc: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  -- 7) thu nợ cũ 408 (355k TM) vào ca 534, rồi bỏ
  x := public.app_fin_ca_sua(534, 'thu_no', jsonb_build_object('debt', 408, 'kind', 'tien_mat', 'amount', 355000), 'thử', false);
  kq := kq || chr(10) || '7 thu_no: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu') || ' · nợ 408 đóng ở ca ' || coalesce((select closed_report_id::text from public.shift_debts where id = 408), 'chưa');
  x := public.app_fin_ca_sua(534, 'bo_thu_no', jsonb_build_object('debt', 408), 'thử', false);
  kq := kq || chr(10) || '8 bo_thu_no: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu') || ' · nợ 408 mở lại: ' || (select closed_at is null from public.shift_debts where id = 408);
  -- 9) phiếu chi CK cũ 2.55tr (ca 98) → chi phí quán; 10) xoá phiếu 27k
  x := public.app_fin_ca_sua(98, 'ck_doi', jsonb_build_object('out', 9, 'loai', 'chi', 'amount', 2550000, 'note', 'thử'), 'thử', false);
  kq := kq || chr(10) || '9 ck_doi → chi: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu') || ' · phiếu 9 còn: ' || exists (select 1 from public.shift_bank_outs where id = 9);
  x := public.app_fin_ca_sua(98, 'ck_xoa', jsonb_build_object('out', 10), null, true);
  kq := kq || chr(10) || '10 xem ck_xoa 27k: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  -- 11) thêm nợ Kho tổng CK 50k trong ca (xem) · thêm khoản thu mới vào ca (xem)
  x := public.app_fin_ca_sua(534, 'no_them', jsonb_build_object('kind', 'ck', 'amount', '50000', 'person_id', '1', 'grp', 'kho'), null, true);
  kq := kq || chr(10) || '11 xem no_them: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  x := public.app_fin_ca_sua(534, 'move', jsonb_build_object('kind', 'tien_mat', 'amount', 20000, 'note', 'thử'), null, true);
  kq := kq || chr(10) || '12 xem thêm khoản thu: lệch ' || (x ->> 'lech_cu') || ' → ' || (x ->> 'lech_moi') || ' · bù ' || (x ->> 'bu');
  -- 13) đường cũ (không cờ) vẫn chặn ca đã Hoàn thành
  begin perform public.app_stc_ca_debt_save(534, null, jsonb_build_object('kind', 'ck', 'amount', '50000', 'person_id', '1', 'grp', 'kho'), 'thử'); kq := kq || chr(10) || '13a nợ trong ca không cờ: KHÔNG CHẶN !!!';
  exception when others then kq := kq || chr(10) || '13a nợ trong ca không cờ: chặn — ' || sqlerrm; end;
  begin perform public.app_stc_move_exchange(534, mkck, 'thử'); kq := kq || chr(10) || '13b luân chuyển không cờ: KHÔNG CHẶN !!!';
  exception when others then kq := kq || chr(10) || '13b luân chuyển không cờ: chặn — ' || sqlerrm; end;
  begin perform public.app_ca_bank_out_delete(10, 'thử'); kq := kq || chr(10) || '13c xoá phiếu CK không cờ: KHÔNG CHẶN !!!';
  exception when others then kq := kq || chr(10) || '13c xoá phiếu CK không cờ: chặn — ' || sqlerrm; end;
  begin perform set_config('app.ds_moi', '1', true); perform public.app_ca_recon_debt_collect(534, 408, 'tien_mat', 355000, 'thử'); kq := kq || chr(10) || '13d thu nợ không cờ: KHÔNG CHẶN !!!';
  exception when others then kq := kq || chr(10) || '13d thu nợ không cờ: chặn — ' || sqlerrm; end;
  perform set_config('app.ds_moi', '', true);
  -- 14) quản lý (của quán qbr, ca qca): trước Chốt tiền được (xem), sau Chốt tiền bị chặn; Quản lý tổng trước Chốt tiền được
  if uql is null or qca is null then kq := kq || chr(10) || '14 không tìm được quản lý / ca để thử';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', uql, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uql, true);
    begin x := public.app_fin_ca_sua(qca, 'move', jsonb_build_object('kind', 'tien_mat', 'amount', 20000, 'note', 'thử'), null, true); kq := kq || chr(10) || '14a quản lý trước Chốt tiền (quán ' || qbr || ', ca ' || qca || '): được (xem)';
    exception when others then kq := kq || chr(10) || '14a quản lý trước Chốt tiền: LỖI !!! ' || sqlerrm; end;
    begin
      insert into public.fin_money_closes(branch_id, month, note) values (qbr, '2026-11', 'thử');
      begin perform public.app_fin_ca_sua(qca, 'move', jsonb_build_object('kind', 'tien_mat', 'amount', 20000, 'note', 'thử'), 'thử', false); kq := kq || chr(10) || '14b quản lý sau Chốt tiền: KHÔNG CHẶN !!!';
      exception when others then kq := kq || chr(10) || '14b quản lý sau Chốt tiền: chặn — ' || sqlerrm; end;
      begin perform public.app_fin_ca_sua(qca, 'lc_them', jsonb_build_object('out_kind', 'tien_mat', 'amount', 1000), 'thử', false); kq := kq || chr(10) || '14c quản lý sau Chốt tiền (luân chuyển): KHÔNG CHẶN !!!';
      exception when others then kq := kq || chr(10) || '14c quản lý sau Chốt tiền (luân chuyển): chặn — ' || sqlerrm; end;
      perform set_config('request.jwt.claims', json_build_object('sub', uchu, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uchu, true);
      begin x := public.app_fin_ca_sua(qca, 'lc_them', jsonb_build_object('out_kind', 'tien_mat', 'amount', 1000), 'thử', false); kq := kq || chr(10) || '14d Chủ sau Chốt tiền: được · nhật ký chu_sua ' || (select count(*) from public.fin_money_close_log l where l.branch_id = qbr and l.month = '2026-11' and l.action = 'chu_sua');
      exception when others then kq := kq || chr(10) || '14d Chủ sau Chốt tiền: LỖI !!! ' || sqlerrm; end;
      raise exception 'thoi81';
    exception when others then if sqlerrm <> 'thoi81' then kq := kq || chr(10) || '14 LỖI: ' || sqlerrm; end if; end;
    perform set_config('request.jwt.claims', json_build_object('sub', uqlt, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uqlt, true);
    begin x := public.app_fin_ca_sua(qca, 'move', jsonb_build_object('kind', 'tien_mat', 'amount', 20000, 'note', 'thử'), null, true); kq := kq || chr(10) || '14e Quản lý tổng trước Chốt tiền: được (xem)';
    exception when others then kq := kq || chr(10) || '14e Quản lý tổng: LỖI !!! ' || sqlerrm; end;
    perform set_config('request.jwt.claims', json_build_object('sub', uchu, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', uchu, true);
  end if;
  -- 15) khoản ngoài ca → nợ / luân chuyển (rồi hoàn tác từng cái)
  begin
    nd := public.app_fin_ngoai_doi(89, 'no', jsonb_build_object('name', 'Kho tổng', 'grp', 'kho'), 'thử');
    kq := kq || chr(10) || '15a ngoài ca → nợ: ' || (select kind || ' ' || amount || ' ' || grp || ' quỹ ' || fund_out || ' ngày ' || left(created_at, 10) from public.shift_debts where id = nd) || ' · khoản 89 còn: ' || exists (select 1 from public.fin_entries where id = 89)
       || ' · TM LHP 30/11 ' || public.app__fund_balance(1, 'tien_mat', '2026-11-30');
    raise exception 'thoi81';
  exception when others then if sqlerrm <> 'thoi81' then kq := kq || chr(10) || '15a LỖI: ' || sqlerrm; end if; end;
  begin
    nd := public.app_fin_ngoai_doi(451, 'lc', '{}'::jsonb, 'thử');
    kq := kq || chr(10) || '15b ngoài ca → luân chuyển: ' || (select direction || ' ' || amount || ' ' || tdate from public.fund_transfers where id = nd) || ' · TM LHP 30/11 ' || public.app__fund_balance(1, 'tien_mat', '2026-11-30');
    raise exception 'thoi81';
  exception when others then if sqlerrm <> 'thoi81' then kq := kq || chr(10) || '15b LỖI: ' || sqlerrm; end if; end;
  -- 16) kiểm cuối giao dịch
  begin perform public.app__gap238_kiem(); kq := kq || chr(10) || '16 app__gap238_kiem: không báo lỗi';
  exception when others then kq := kq || chr(10) || '16 app__gap238_kiem: LỖI !!! ' || sqlerrm; end;
  -- 17) tồn quỹ / lãi (đang giữ: ca 534 chi 555k → nợ → chi lại; ca 98 phiếu CK 2.55tr → khoản chi CK)
  d2 := (select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
      '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '3 TM nay', public.app__fund_balance(br.id, 'tien_mat', nay),
      '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay), '5 lai T11', (public.app__fin_full(br.id, '2026-11') #>> '{totals,profit}')::bigint,
      '7 tien cac ca T11 vao quy', (select coalesce(sum(f.amount), 0) from public.app__fund_ca_all(br.id, '2026-11-01', '2026-11-30') f)::bigint))
   from public.branches br where br.status = 'Đang hoạt động');
  kq := kq || chr(10) || 'SỐ QUÁN (trước → sau, đang giữ bước 2–3 + 9):';
  for b in select coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(k2 || ' ' || (d1 -> b.ma ->> k2) || case when (d1 -> b.ma ->> k2) is distinct from (d2 -> b.ma ->> k2) then ' → ' || coalesce(d2 -> b.ma ->> k2, '?') else '' end, ' · ')
      from jsonb_object_keys(d1 -> b.ma) k2);
  end loop;
  raise exception 'REPORT>> %', kq;
end $thu81$;
