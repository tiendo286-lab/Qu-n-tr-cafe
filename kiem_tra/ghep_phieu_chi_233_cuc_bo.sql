-- Bài thử cục bộ cho supabase/233_ghep_phieu_chi_luong.sql (CSDL thử có seed.sql, đã chạy tới 233). Tự hoàn tác; mỗi tình huống hoàn tác riêng (raise 'RB').
DO $test$
declare chu public.accounts; qlt public.accounts; bx bigint; NG bigint; CU bigint; MOI bigint; PC bigint; DL bigint; x bigint; i int; d text := to_char(public.vn_now()::date - 3, 'YYYY-MM-DD'); d8 text := to_char(public.vn_now()::date - 12, 'YYYY-MM-DD');
  d9 text := to_char(public.vn_now()::date - 2, 'YYYY-MM-DD'); d0 text := to_char(public.vn_now()::date - 80, 'YYYY-MM-DD'); m text; j jsonb; k jsonb; b0 jsonb; b1 jsonb; n int; r1 bigint; r2 bigint; r8 bigint; r9 bigint; f text; t text;
  k230 text; k150 text; k394 text; kthu text; kdup text; kdup2 text; ok text[] := '{}'; bad text[] := '{}'; msg text; pos text; s0 text; s1 text; q text;
begin
  m := left(d, 7); f := m || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  select * into chu from public.accounts where login_name = 'chu'; select * into qlt from public.accounts where login_name = 'qlt';
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.branches(code, name, sort_order) values ('T233X', 'Thử X', 941) returning id into bx;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select bx, s.id, 1, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00')) v(nn, a, b) join public.shifts s on s.name = v.nn
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  insert into public.employees(code, name, rank, status, pay_cash, is_outsider) values ('T233_NG', 'Người Ngoài', 'Người ngoài', 'Ngừng làm', true, true) returning id into NG;
  insert into public.employees(code, name, rank) values ('T233_CU', 'Nhân Viên Cũ', '1') returning id into CU; insert into public.employees(code, name, rank) values ('T233_MOI', 'Vừa Nghỉ', '1') returning id into MOI;
  insert into public.employees(code, name, rank, pay_cash) values ('T233_PC', 'Trả Tiền Mặt', '1', true) returning id into PC; insert into public.employees(code, name, rank) values ('T233_DL', 'Đang Làm', '1') returning id into DL;
  -- trigger ngày ngừng làm
  if (select stopped_at from public.employees where id = NG) is not null and (select stopped_at from public.employees where id = DL) is null then ok := ok || 'thêm người ngoài: có ngày ngừng; người đang làm: không'::text; else bad := bad || 'ngày ngừng lúc thêm'::text; end if;
  update public.employees set status = 'Ngừng làm' where id in (CU, MOI);
  if (select left(stopped_at, 10) from public.employees where id = CU) = left(public.vn_now_text(), 10) then ok := ok || 'bấm Ngừng làm: ghi ngày'::text; else bad := bad || 'ngày ngừng khi đổi trạng thái'::text; end if;
  update public.employees set status = 'Đang làm' where id = MOI; if (select stopped_at from public.employees where id = MOI) is null then ok := ok || 'đi làm lại: xoá ngày'::text; else bad := bad || 'đi làm lại còn ngày'::text; end if;
  insert into public.employees(code, name, rank, status, stopped_at) values ('T233_KP', 'Khôi Phục', '1', 'Ngừng làm', '2026-01-02 03:04:05') returning id into x;   -- khôi phục từ bản sao lưu: gửi kèm ngày ngừng cũ
  if (select stopped_at from public.employees where id = x) = '2026-01-02 03:04:05' then ok := ok || 'khôi phục sao lưu: giữ ngày ngừng cũ'::text; else bad := bad || 'khôi phục đè ngày ngừng'::text; end if;
  update public.employees set status = 'Ngừng làm' where id = x; if (select stopped_at from public.employees where id = x) = '2026-01-02 03:04:05' then ok := ok || 'lưu lại hồ sơ đã ngừng: giữ ngày'::text; else bad := bad || 'lưu lại hồ sơ đè ngày ngừng'::text; end if;
  update public.employees set status = 'Ngừng làm' where id = MOI; update public.employees set stopped_at = d8 || ' 08:00:00' where id = CU; update public.employees set stopped_at = d || ' 20:00:00' where id = MOI;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Sáng', 'hoan_thanh', chu.id) returning id into r1; insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d, 'Chiều', 'hoan_thanh', chu.id) returning id into r2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d8, 'Tối', 'hoan_thanh', chu.id) returning id into r8; insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (bx, d9, 'Sáng', 'hoan_thanh', chu.id) returning id into r9;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values
    (r1, NG, 'ho_tro', 1, '06:45', '12:30'), (r1, CU, 'ho_tro', 1, '06:45', '12:30'), (r1, MOI, 'ho_tro', 1, '06:45', '12:30'), (r1, PC, 'lich', 1, '06:45', '12:30'), (r1, DL, 'ho_tro', 1, '06:45', '12:30'),
    (r2, CU, 'ho_tro', 1, '12:30', '17:30'), (r2, DL, 'lich', 1, '12:30', '17:30'), (r8, NG, 'ho_tro', 1, '17:30', '23:00'), (r9, CU, 'lich', 1, '06:45', '12:30'), (r9, NG, 'ho_tro', 1, '06:45', '12:30');
  insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (r1, 'tien_mat', -230000, 'lương ngoài + cũ', 1), (r2, 'tien_mat', -150000, 'trả cho cũ', 1), (r2, 'tien_mat', -394000, '90 tiền đá, 150 lương cũ sáng, 154 lương cũ chiều', 2),
    (r2, 'tien_mat', 500000, 'lương thu lại', 3), (r9, 'tien_mat', -120000, 'lương cũ', 1), (r9, 'tien_mat', -120000, 'lương cũ', 2), (r1, 'tien_mat', -70000, 'mua đá', 2);
  select mkey into k230 from public.app__tc_moves_x(bx, d, d) z where z.report_id = r1 and z.amount = -230000; select mkey into k150 from public.app__tc_moves_x(bx, d, d) z where z.report_id = r2 and z.amount = -150000;
  select mkey into k394 from public.app__tc_moves_x(bx, d, d) z where z.report_id = r2 and z.amount = -394000; select mkey into kthu from public.app__tc_moves_x(bx, d, d) z where z.report_id = r2 and z.amount = 500000;
  select min(mkey), max(mkey) into kdup, kdup2 from public.app__tc_moves_x(bx, d9, d9) z where z.report_id = r9;

  -- 1) ai là ca tiền mặt
  select string_agg(z.report_id::text || ':' || z.employee_id, ',' order by z.report_id, z.employee_id) into q from public.app__tm_dien(d, d9) z where z.branch_id = bx;
  if q = (select string_agg(v.a || ':' || v.b, ',' order by v.a, v.b) from (values (r1, NG), (r1, CU), (r1, PC), (r2, CU), (r9, NG)) v(a, b)) then ok := ok || 'ca tiền mặt: người ngoài, hồ sơ tiền mặt, nhân viên cũ ngoài lịch'::text; else bad := bad || ('diện: ' || coalesce(q, 'rỗng')); end if;
  if not exists (select 1 from public.app__tm_dien(d, d9) z where z.employee_id = MOI) then ok := ok || 'ngừng làm đúng / sau ngày của ca: vẫn tính HRM'::text; else bad := bad || 'người vừa nghỉ'::text; end if;
  begin
    update public.shift_reports set work_date = '2026-10-31' where id = r1;
    if not exists (select 1 from public.app__tm_dien('2026-10-01', '2026-10-31') z where z.report_id = r1) then ok := ok || 'trước 01/11/2026: không tính'::text; else bad := bad || 'trước 01/11'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('1b) ' || sqlerrm); end if; end;
  j := public.app_tm_ngay(d);
  if (select count(*) from jsonb_array_elements(j) z where (z ->> 'branch_id')::bigint = bx and z ->> 'st' = 'chua' and (z ->> 'tien')::bigint = 0) = 4 and (select (z ->> 'gio')::numeric from jsonb_array_elements(j) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU) = 5
  then ok := ok || 'xem ngày: bốn lượt chưa ghép'::text; else bad := bad || ('ngày: ' || left(j::text, 300)); end if;

  -- 2) tháng: hai danh sách
  j := public.app_tm_thang(m); select jsonb_agg(z) into k from jsonb_array_elements(j -> 'phieu') z where (z ->> 'branch_id')::bigint = bx;
  if jsonb_array_length(k) = 5 and not exists (select 1 from jsonb_array_elements(k) z where z ->> 'note' in ('mua đá', 'lương thu lại')) and exists (select 1 from jsonb_array_elements(k) z where z ->> 'note' = 'trả cho cũ' and not (z ->> 'luong')::boolean) and (j ->> 'open')::boolean
  then ok := ok || 'tháng: phiếu có chữ lương hoặc có tên người, không lấy thu / mua đá'::text; else bad := bad || ('phiếu tháng: ' || coalesce(k::text, 'rỗng')); end if;

  -- 3) ghép
  s0 := md5((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.shift_report_moves v where v.report_id in (r1, r2, r8, r9)) || public.app__ca_eff(r1)::text || public.app__ca_eff(r2)::text || coalesce((select string_agg(to_jsonb(c)::text, '|') from public.fin_move_cats c), ''));
  b0 := public.app_bang_cong(m);
  begin
    k := public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 130000), jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 100000)), '[]'::jsonb);
    j := public.app_tm_ngay(d);
    if (k ->> 'tong')::bigint = 230000 and (select z ->> 'st' || ':' || (z ->> 'tien') from jsonb_array_elements(j) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = CU) = 'da:100000'
       and (select z ->> 'st' || ':' || (z ->> 'tien') from jsonb_array_elements(j) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = NG) = 'da:130000' and (select jsonb_array_length(z #> '{phieu,0,dong}') from jsonb_array_elements(j) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = NG) = 2 then ok := ok || 'một phiếu chia hai người'::text; else bad := bad || ('ghép: ' || left(j::text, 300)); end if;
    k := public.app_tm_ghep(r2, k394, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 154000)), '[]'::jsonb);
    select z into k from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = k394;
    if (k ->> 'da_chia')::bigint = 154000 and jsonb_array_length(k -> 'dong') = 1 then ok := ok || 'phiếu lẫn khoản khác: chia một phần'::text; else bad := bad || ('lẫn khoản: ' || coalesce(k::text, '-')); end if;
    k := public.app_tm_ghep(r2, k394, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 154000), jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 150000)), jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 154000)));
    if (select (z ->> 'tien')::bigint from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = CU) = 250000 then ok := ok || 'một phiếu hai ca; một ca nhận hai phiếu thì cộng lại'::text; else bad := bad || 'hai phiếu một ca'::text; end if;
    -- bảng công (tệp 263 a6.22: trường mới da_tra = tổng đã trả, đổi theo ghép nên bỏ khỏi phép so)
    b1 := public.app_bang_cong(m);
    if (select jsonb_agg(z - array['tm_ca', 'tm_hours', 'tm_paid', 'tm_thieu_ca', 'tm_thieu_hours', 'tm_x2_hours', 'da_tra'] order by z ->> 'code') from jsonb_array_elements(b0 -> 'rows') z) = (select jsonb_agg(z - array['tm_ca', 'tm_hours', 'tm_paid', 'tm_thieu_ca', 'tm_thieu_hours', 'tm_x2_hours', 'da_tra'] order by z ->> 'code') from jsonb_array_elements(b1 -> 'rows') z)
       and b0 - 'rows' = b1 - 'rows' then ok := ok || 'bảng công: mọi trường cũ y nguyên'::text; else bad := bad || 'bảng công: trường cũ bị đổi'::text; end if;
    select z into k from jsonb_array_elements(b1 -> 'rows') z where (z ->> 'employee_id')::bigint = CU;
    -- CU: tháng này làm r1 (5,75, 250.000), r2 (5, 154.000), r9 trong lịch (5,75, HRM)
    if (k ->> 'tm_ca')::int = 2 and (k ->> 'tm_hours')::numeric = 10.75 and (k ->> 'tm_paid')::bigint = 404000 and (k ->> 'tm_thieu_ca')::int = 0 and (k ->> 'hours')::numeric = 16.5 then ok := ok || 'bảng công: giờ tiền mặt, số tiền, phần còn lại qua HRM'::text; else bad := bad || ('bảng công CU: ' || k::text); end if;
    select z into k from jsonb_array_elements(b1 -> 'rows') z where (z ->> 'employee_id')::bigint = PC;
    if (k ->> 'tm_ca')::int = 1 and (k ->> 'tm_thieu_ca')::int = 1 and (k ->> 'tm_thieu_hours')::numeric = 5.75 and (k ->> 'tm_paid')::bigint = 0 then ok := ok || 'bảng công: ca chưa ghép'::text; else bad := bad || ('bảng công PC: ' || k::text); end if;
    if (select (z ->> 'tm_ca')::int + (z ->> 'tm_hours')::numeric from jsonb_array_elements(b1 -> 'rows') z where (z ->> 'employee_id')::bigint = DL) = 0 then ok := ok || 'bảng công: người đang làm không có ca tiền mặt'::text; else bad := bad || 'bảng công DL'::text; end if;
    -- quản lý cơ sở có quyền Bảng công: thấy giờ, KHÔNG thấy số tiền
    insert into public.role_permissions(role, perm, allowed) values ('ql', 'bao_cao', 1) on conflict (role, perm) do update set allowed = 1;   -- bật tạm (máy chủ thật đang tắt): phòng khi Chủ bật quyền Báo cáo cho quản lý cơ sở
    perform set_config('request.jwt.claim.sub', (select a.auth_user_id::text from public.accounts a where a.login_name = 'ql1'), true);
    if public.app_can('bao_cao') then
      select z into k from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') z where (z ->> 'employee_id')::bigint = CU;
      if (k ->> 'tm_hours')::numeric = 10.75 and k -> 'tm_paid' = 'null'::jsonb then ok := ok || 'quản lý cơ sở: thấy giờ, không thấy số tiền'::text; else bad := bad || ('ql bảng công: ' || k::text); end if;
    else bad := bad || 'ql1 không có quyền bao_cao nên chưa thử được'::text; end if;
    perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
    -- x2 của ca tiền mặt
    insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, deduct_hours, fine) values (r1, null, 'thieu_lich', CU, 5.75, true, 0, 0), (r9, null, 'thieu_lich', CU, 5.75, true, 0, 0);
    insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at) values (r1, chu.id, d, chu.id, d), (r9, chu.id, d, chu.id, d);
    select z into k from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') z where (z ->> 'employee_id')::bigint = CU;
    if (k ->> 'x2_hours')::numeric = 11.5 and (k ->> 'tm_x2_hours')::numeric = 5.75 then ok := ok || 'bảng công: x2 của ca tiền mặt tách riêng'::text; else bad := bad || ('x2: ' || k::text); end if;
    s1 := md5((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.shift_report_moves v where v.report_id in (r1, r2, r8, r9)) || public.app__ca_eff(r1)::text || public.app__ca_eff(r2)::text || coalesce((select string_agg(to_jsonb(c)::text, '|') from public.fin_move_cats c), ''));
    if s0 = s1 then ok := ok || 'thu chi của ca không đổi gì'::text; else bad := bad || 'thu chi bị đổi'::text; end if;
    -- 4) phiếu bị sửa sau khi ghép
    update public.shift_report_moves set amount = -240000 where report_id = r1 and amount = -230000;
    j := public.app_tm_ngay(d); select z into k from jsonb_array_elements(j) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = NG;
    if k ->> 'st' = 'doi' and (k ->> 'tien')::bigint = 0 and (select (z ->> 'tm_paid')::bigint from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') z where (z ->> 'employee_id')::bigint = NG) = 0 then ok := ok || 'phiếu bị sửa: báo đã đổi, tiền cũ không tính'::text; else bad := bad || ('phiếu sửa: ' || k::text); end if;
    msg := null; begin perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1000)), (select jsonb_agg(jsonb_build_object('report_id', v.report_id, 'employee_id', v.employee_id, 'amount', v.amount)) from public.cv_tra_tien v where v.mkey = k230)); exception when others then msg := sqlerrm; end;
    if msg like 'Phiếu chi này vừa bị sửa hoặc xoá%' then ok := ok || 'ghép vào phiếu đã bị sửa: chặn'::text; else bad := bad || ('phiếu cũ: ' || coalesce(msg, 'không chặn')); end if;
    select mkey into q from public.app__tc_moves_x(bx, d, d) z where z.report_id = r1 and z.amount = -240000;
    perform public.app_tm_ghep(r1, q, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 140000)), '[]'::jsonb);
    select z into k from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = NG;
    if k ->> 'st' = 'da' and (k ->> 'tien')::bigint = 140000 and jsonb_array_length(k -> 'phieu') = 1 then ok := ok || 'ghép lại: dọn dòng của phiếu cũ'::text; else bad := bad || ('ghép lại: ' || k::text); end if;
    perform public.app_tm_ghep(r1, k230, '[]'::jsonb, (select coalesce(jsonb_agg(jsonb_build_object('report_id', v.report_id, 'employee_id', v.employee_id, 'amount', v.amount)), '[]') from public.cv_tra_tien v where v.mkey = k230));
    if not exists (select 1 from public.cv_tra_tien v where v.mkey = k230) then ok := ok || 'bỏ ghép phiếu không còn'::text; else bad := bad || 'bỏ ghép phiếu không còn'::text; end if;
    -- 5) bỏ người khỏi ca sau khi ghép
    delete from public.shift_report_staff where report_id = r1 and employee_id = NG;
    select z into k from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = q;
    if (k ->> 'da_chia')::bigint = 0 and (k #>> '{dong,0,mat}')::boolean and not exists (select 1 from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'employee_id')::bigint = NG) then ok := ok || 'người rời ca: phiếu lại là chưa có người'::text; else bad := bad || ('rời ca: ' || k::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('3-5) ' || sqlerrm); end if; end;

  -- 6) hai phiếu giống hệt nhau trong một ca
  begin
    perform public.app_tm_ghep(r9, kdup, jsonb_build_array(jsonb_build_object('report_id', r9, 'employee_id', NG, 'amount', 120000)), '[]'::jsonb); perform public.app_tm_ghep(r9, kdup2, jsonb_build_array(jsonb_build_object('report_id', r9, 'employee_id', NG, 'amount', 20000)), '[]'::jsonb);
    if kdup <> kdup2 and (select (z ->> 'tien')::bigint from jsonb_array_elements(public.app_tm_ngay(d9)) z where (z ->> 'report_id')::bigint = r9 and (z ->> 'employee_id')::bigint = NG) = 140000
       and (select count(*) from jsonb_array_elements(public.app_tm_khung(r9, NG, null, null) -> 'phieu') z where z ->> 'mkey' in (kdup, kdup2) and (z ->> 'da_chia')::bigint in (120000, 20000)) = 2 then ok := ok || 'hai phiếu giống hệt: ghép đúng từng phiếu'::text; else bad := bad || 'phiếu giống hệt'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('6) ' || sqlerrm); end if; end;

  -- 6b) phiếu chi NGOÀI CA (Sổ thu chi)
  begin
    insert into public.fin_entries(branch_id, entry_date, kind, amount, note, pay_method, created_by, created_at) values (bx, d, 'chi', 175000, 'Lương cũ ca chiều', 'tien_mat', chu.id, d) returning id into x;
    insert into public.fin_entries(branch_id, entry_date, kind, amount, note, pay_method, created_by, created_at) values (bx, d, 'thu', 90000, 'thu lương cũ', 'tien_mat', chu.id, d) returning id into i;
    select z into k from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = 'so:' || x;
    if (k ->> 'ngoai_ca')::boolean and (k ->> 'amount')::bigint = 175000 and k ->> 'shift' is null and (k ->> 'pay_report_id')::int = 0 and not exists (select 1 from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = 'so:' || i) then ok := ok || 'phiếu ngoài ca vào danh sách, khoản thu thì không'::text; else bad := bad || ('ngoài ca: ' || coalesce(k::text, '-')); end if;
    perform public.app_tm_ghep(0, 'so:' || x, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 175000)), '[]'::jsonb);
    select z into k from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU;
    if k ->> 'st' = 'da' and (k ->> 'tien')::bigint = 175000 and k #>> '{phieu,0,date}' = d and k #>> '{phieu,0,shift}' is null then ok := ok || 'ghép phiếu ngoài ca'::text; else bad := bad || ('ghép ngoài ca: ' || k::text); end if;
    j := public.app_tm_khung(null, null, 0, 'so:' || x); if jsonb_array_length(j -> 'phieu') = 1 and jsonb_array_length(j -> 'nguoi') >= 4 then ok := ok || 'khung từ phiếu ngoài ca'::text; else bad := bad || ('khung ngoài ca: ' || left(j::text, 200)); end if;
    msg := null; begin perform public.app_tm_ghep(0, 'so:' || i, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 1)), '[]'); exception when others then msg := sqlerrm; end; if msg = 'Chỉ ghép được phiếu chi.' then ok := ok || 'khoản thu ngoài ca: chặn'::text; else bad := bad || ('thu ngoài ca: ' || coalesce(msg, 'không chặn')); end if;
    msg := null; begin perform public.app_tm_ghep(0, 'so:999999', jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 1)), '[]'); exception when others then msg := sqlerrm; end; if msg like 'Phiếu chi này vừa bị sửa hoặc xoá%' then ok := ok || 'phiếu ngoài ca không có: chặn'::text; else bad := bad || ('ngoài ca không có: ' || coalesce(msg, 'không chặn')); end if;
    msg := null; begin perform public.app_tm_ghep(0, 'so:' || x, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 175001)), jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 175000))); exception when others then msg := sqlerrm; end; if msg like 'Chia quá%' then ok := ok || 'phiếu ngoài ca: chặn chia quá'::text; else bad := bad || ('ngoài ca quá: ' || coalesce(msg, 'không chặn')); end if;
    update public.fin_entries set amount = 170000 where id = x;
    if (select z ->> 'st' || (z ->> 'tien') from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU) = 'doi0' then ok := ok || 'phiếu ngoài ca bị sửa: báo đã đổi'::text; else bad := bad || 'phiếu ngoài ca bị sửa'::text; end if;
    -- phiếu ngoài ca giữ nguyên khoá khi sửa số tiền: dòng cũ hết hiệu lực, ghép thẳng lại được (gửi kèm các dòng đã thấy)
    select z into k from jsonb_array_elements(public.app_tm_khung(r2, CU, null, null) -> 'phieu') z where z ->> 'mkey' = 'so:' || x;
    if (k ->> 'da_chia')::bigint = 0 and (k #>> '{dong,0,mat}')::boolean then ok := ok || 'phiếu ngoài ca bị sửa: dòng cũ hết hiệu lực, không tính đã chia'::text; else bad := bad || ('dòng cũ ngoài ca: ' || k::text); end if;
    begin
      perform public.app_tm_ghep(0, 'so:' || x, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 170000)), k -> 'dong');
      if (select z ->> 'st' || (z ->> 'tien') || jsonb_array_length(z -> 'phieu') from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU) = 'da1700001' then ok := ok || 'ghép thẳng phiếu ngoài ca đã sửa'::text; else bad := bad || 'ghép thẳng phiếu ngoài ca'::text; end if;
      raise exception 'RB2';
    exception when others then if sqlerrm <> 'RB2' then bad := bad || ('ghép thẳng: ' || sqlerrm); end if; end;
    delete from public.fin_entries where id = x;
    if (select z ->> 'st' from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU) = 'doi' then ok := ok || 'phiếu ngoài ca bị xoá: báo đã đổi'::text; else bad := bad || 'phiếu ngoài ca bị xoá'::text; end if;
    perform public.app_tm_ghep(0, 'so:' || x, '[]'::jsonb, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 175000)));
    if (select z ->> 'st' from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r2 and (z ->> 'employee_id')::bigint = CU) = 'chua' then ok := ok || 'bỏ ghép phiếu ngoài ca đã xoá'::text; else bad := bad || 'bỏ ghép ngoài ca'::text; end if;
    insert into public.fin_entries(branch_id, entry_date, kind, amount, note, pay_method, created_by, created_at) values (bx, d, 'chi', 30000, 'lương gì đó', 'tien_mat', chu.id, d) returning id into x;
    perform public.app_tm_bo('khong_phai', null, null, 0, 'so:' || x, true);
    if (select (z ->> 'khong_phai')::boolean from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = 'so:' || x) then ok := ok || 'phiếu ngoài ca: Không phải trả ca'::text; else bad := bad || 'ngoài ca không phải'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('6b) ' || sqlerrm); end if; end;

  -- 7) khung ghép
  j := public.app_tm_khung(r1, CU, null, null);
  if exists (select 1 from jsonb_array_elements(j -> 'phieu') z where z ->> 'note' = 'mua đá') and exists (select 1 from jsonb_array_elements(j -> 'phieu') z where (z ->> 'pay_report_id')::bigint = r9) and exists (select 1 from jsonb_array_elements(j -> 'nguoi') z where (z ->> 'report_id')::bigint = r2)
     and not exists (select 1 from jsonb_array_elements(j -> 'phieu') z where (z ->> 'amount')::bigint < 0) then ok := ok || 'khung từ người: mọi khoản chi trong 7 ngày, kể cả quán khác'::text; else bad := bad || ('khung: ' || left(j::text, 300)); end if;
  j := public.app_tm_khung(null, null, r2, k394);
  if jsonb_array_length(j -> 'phieu') = 1 and exists (select 1 from jsonb_array_elements(j -> 'nguoi') z where (z ->> 'report_id')::bigint = r1) and not exists (select 1 from jsonb_array_elements(j -> 'nguoi') z where (z ->> 'report_id')::bigint in (r9, r8)) then ok := ok || 'khung từ phiếu: ca từ 7 ngày trước tới ngày phiếu'::text; else bad := bad || ('khung phiếu: ' || left(j::text, 300)); end if;

  -- 8) ngoại lệ
  begin
    perform public.app_tm_bo('hrm', r1, CU, null, null, true); perform public.app_tm_bo('hrm', r1, CU, null, null, true);
    select z into k from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') z where (z ->> 'employee_id')::bigint = CU;
    if (select z ->> 'st' from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = CU) = 'hrm' and (k ->> 'tm_ca')::int = 1 and (k ->> 'tm_hours')::numeric = 5 then ok := ok || 'Ca này tính lương HRM: bấm hai lần vẫn một, bảng công tính HRM'::text; else bad := bad || ('hrm: ' || k::text); end if;
    msg := null; begin perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 1000)), '[]'::jsonb); exception when others then msg := sqlerrm; end;
    if msg like '%đang được ghi "tính lương HRM"%' then ok := ok || 'ghép ca đang tính HRM: chặn'::text; else bad := bad || ('ghép hrm: ' || coalesce(msg, 'không chặn')); end if;
    perform public.app_tm_bo('hrm', r1, CU, null, null, false);
    if (select z ->> 'st' from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = CU) = 'chua' then ok := ok || 'bỏ ghi HRM: lại là ca tiền mặt'::text; else bad := bad || 'bỏ hrm'::text; end if;
    perform public.app_tm_bo('khong_phai', null, null, r1, k230, true);
    if (select (z ->> 'khong_phai')::boolean from jsonb_array_elements(public.app_tm_thang(m) -> 'phieu') z where z ->> 'mkey' = k230) then ok := ok || 'phiếu Không phải trả ca'::text; else bad := bad || 'không phải trả ca'::text; end if;
    perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 1000)), '[]'::jsonb);
    if not exists (select 1 from public.cv_tra_tien_bo o where o.mkey = k230) then ok := ok || 'ghép thì bỏ dấu Không phải trả ca'::text; else bad := bad || 'còn dấu'::text; end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8) ' || sqlerrm); end if; end;

  -- 8b) ô "Đã trả lương tiền mặt" kiểu cũ luôn thắng dấu HRM: đã đưa tiền thì không bao giờ nằm trong phần trả qua HRM
  begin
    perform public.app_tm_bo('hrm', r1, PC, null, null, true); update public.shift_report_staff set cash_paid = 50000 where report_id = r1 and employee_id = PC;
    select z into k from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') z where (z ->> 'employee_id')::bigint = PC;
    if (select z ->> 'st' from jsonb_array_elements(public.app_tm_ngay(d)) z where (z ->> 'report_id')::bigint = r1 and (z ->> 'employee_id')::bigint = PC) = 'cu' and (k ->> 'tm_ca')::int = 1 and (k ->> 'tm_hours')::numeric = 5.75 and (k ->> 'tm_paid')::bigint = 50000 and (k ->> 'tm_thieu_ca')::int = 0 then ok := ok || 'ô lương cũ thắng dấu HRM'::text; else bad := bad || ('ô cũ + HRM: ' || k::text); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8b) ' || sqlerrm); end if; end;
  begin
    update public.shift_report_staff set cash_paid = 50000 where report_id = r1 and employee_id = PC; msg := null; begin perform public.app_tm_bo('hrm', r1, PC, null, null, true); exception when others then msg := sqlerrm; end;
    if msg like '%đã ghi lương tiền mặt ở ô cũ%' and not exists (select 1 from public.cv_tra_tien_bo o where o.report_id = r1 and o.employee_id = PC) then ok := ok || 'đã ghi ô cũ: không đặt HRM được'::text; else bad := bad || ('HRM khi có ô cũ: ' || coalesce(msg, 'không chặn')); end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('8c) ' || sqlerrm); end if; end;

  -- 9) chặn: đúng lời, không đổi gì
  s0 := coalesce((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.cv_tra_tien v), '') || coalesce((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.cv_tra_tien_bo v), '');
  for i in 1 .. 22 loop
    begin
      msg := null; pos := null;
      begin
        if i = 1 then pos := 'Chia quá số tiền của phiếu%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 130000), jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 100001)), '[]');
        elsif i = 2 then pos := 'Số tiền trả cho %'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 0)), '[]');
        elsif i = 3 then pos := 'Số tiền trả cho %'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', -5)), '[]');
        elsif i = 4 then pos := 'Số tiền trả cho %'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 'abc')), '[]');
        elsif i = 5 then pos := '%được chọn hai lần%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1), jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 2)), '[]');
        elsif i = 6 then pos := '%không phải ca trả tiền mặt%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', DL, 'amount', 1)), '[]');
        elsif i = 7 then pos := '%không phải ca trả tiền mặt%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', MOI, 'amount', 1)), '[]');
        elsif i = 8 then pos := '%không phải ca trả tiền mặt%'; perform public.app_tm_ghep(r9, kdup, jsonb_build_array(jsonb_build_object('report_id', r9, 'employee_id', CU, 'amount', 1)), '[]');
        elsif i = 9 then pos := 'Chỉ ghép được phiếu chi.'; perform public.app_tm_ghep(r2, kthu, jsonb_build_array(jsonb_build_object('report_id', r2, 'employee_id', CU, 'amount', 1)), '[]');
        elsif i = 10 then pos := 'Phiếu chi này vừa bị sửa hoặc xoá%'; perform public.app_tm_ghep(r1, 'khong-co', jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1)), '[]');
        elsif i = 11 then pos := 'Phiếu này vừa được ghép ở máy khác%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1)), jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 5)));
        elsif i = 12 then pos := 'Phiếu chi ngày % chỉ ghép được ca%'; perform public.app_tm_ghep(r9, kdup, jsonb_build_array(jsonb_build_object('report_id', r8, 'employee_id', NG, 'amount', 1)), '[]');
        elsif i = 13 then pos := 'Phiếu chi ngày % chỉ ghép được ca%'; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r9, 'employee_id', NG, 'amount', 1)), '[]');
        elsif i = 14 then pos := '%đã ghi lương tiền mặt ở ô cũ%'; update public.shift_report_staff set cash_paid = 50000 where report_id = r1 and employee_id = NG; perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1)), '[]');
        elsif i = 15 then pos := 'Chỉ ghép được phiếu chi.'; update public.shift_report_staff set cash_paid = 50000 where report_id = r1 and employee_id = NG; select z.mkey into q from public.app__tc_moves_x(bx, d, d) z where z.report_id = r1 and z.auto = 'luong'; perform public.app_tm_ghep(r1, q, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', CU, 'amount', 1)), '[]');
        elsif i = 16 then pos := 'Người ngoài luôn trả tiền mặt%'; perform public.app_tm_bo('hrm', r1, NG, null, null, true);
        elsif i = 17 then pos := 'Ca này đang ghép phiếu chi%'; insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, amount) values (r1, CU, r1, k230, 230000, 5); perform public.app_tm_bo('hrm', r1, CU, null, null, true);
        elsif i = 18 then pos := 'Phiếu này đang được ghép%'; insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, amount) values (r1, CU, r1, k230, 230000, 5); perform public.app_tm_bo('khong_phai', null, null, r1, k230, true);
        elsif i = 19 then pos := 'Người này không phải ca trả tiền mặt%'; perform public.app_tm_bo('hrm', r1, DL, null, null, true);
        elsif i = 20 then pos := 'Phiếu chi này vừa bị sửa hoặc xoá%'; perform public.app_tm_bo('khong_phai', null, null, r1, 'khong-co', true);
        elsif i = 21 then pos := 'Tháng % đã khoá%'; update public.shift_reports set work_date = d0 where id in (r1, r2); perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true); perform public.app_tm_bo('hrm', r1, CU, null, null, true);
        else pos := 'Dữ liệu không hợp lệ.'; perform public.app_tm_bo('la', r1, CU, null, null, true); end if;
      exception when others then msg := sqlerrm; end;
      perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
      if msg like pos then ok := ok || ('chặn ' || i || ': ' || pos); else bad := bad || format('chặn %s (%s): %s', i, pos, coalesce(msg, 'không chặn')); end if;
      raise exception 'RB';
    exception when others then if sqlerrm <> 'RB' then bad := bad || format('9.%s) %s', i, sqlerrm); end if; end;
  end loop;
  s1 := coalesce((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.cv_tra_tien v), '') || coalesce((select string_agg(to_jsonb(v)::text, '|' order by v.id) from public.cv_tra_tien_bo v), '');
  if s0 = s1 then ok := ok || 'bị chặn thì không đổi gì'::text; else bad := bad || 'bị chặn mà vẫn đổi'::text; end if;
  -- tháng đã khoá: Quản lý tổng không ghép / không bỏ ghép được, Chủ được
  begin
    update public.shift_reports set work_date = '2026-11-02' where id in (r1, r2); perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
    if public.app__cv_open('2026-11-02') then ok := ok || '(tháng 11/2026 đang mở với Quản lý tổng: bỏ qua ý khoá)'::text;
    else
      msg := null; begin perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1)), '[]'); exception when others then msg := sqlerrm; end;
      if msg like 'Tháng % đã khoá%' then ok := ok || 'tháng khoá: Quản lý tổng bị chặn'::text; else bad := bad || ('tháng khoá: ' || coalesce(msg, 'không chặn')); end if;
    end if;
    raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('tháng: ' || sqlerrm); end if; end;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);

  -- 10) quyền
  begin perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true); perform public.app_tm_ghep(r1, k230, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', NG, 'amount', 1000)), '[]'); ok := ok || 'Quản lý tổng ghép được'::text; raise exception 'RB';
  exception when others then if sqlerrm <> 'RB' then bad := bad || ('qlt: ' || sqlerrm); end if; end;
  n := 0;
  for t in select a.auth_user_id::text from public.accounts a where a.system_role in ('ql', 'nv', 'ke_toan') and a.auth_user_id is not null loop
    perform set_config('request.jwt.claim.sub', t, true);
    begin perform public.app_tm_ngay(d); n := n + 1; exception when others then null; end; begin perform public.app_tm_thang(m); n := n + 1; exception when others then null; end; begin perform public.app_tm_khung(r1, CU, null, null); n := n + 1; exception when others then null; end;
    begin perform public.app_tm_ghep(r1, k230, '[]', '[]'); n := n + 1; exception when others then null; end; begin perform public.app_tm_bo('hrm', r1, CU, null, null, true); n := n + 1; exception when others then null; end;
  end loop;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if n = 0 and not has_function_privilege('anon', 'public.app_tm_ghep(bigint, text, jsonb, jsonb)', 'execute') and not has_function_privilege('anon', 'public.app_tm_thang(text)', 'execute') and not has_function_privilege('authenticated', 'public.app__tm_dien(text, text)', 'execute')
     and not has_table_privilege('authenticated', 'public.cv_tra_tien', 'select') and not has_table_privilege('authenticated', 'public.cv_tra_tien_bo', 'insert') and not has_sequence_privilege('authenticated', 'public.cv_tra_tien_id_seq', 'usage')
  then ok := ok || 'quản lý, nhân viên, kế toán, khách bị chặn'::text; else bad := bad || format('quyền: %s', n); end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
