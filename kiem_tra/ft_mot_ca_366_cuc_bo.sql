-- Bài thử cục bộ cho supabase/366_ft_mot_ca_nghi_han.sql (ca FULL TIME tính một lần · Nghỉ hẳn · Chủ chọn tiền · chặn Chốt ngày).
-- CHỈ chạy trên bản sao trên Mac (dữ liệu giả: quán thử, nhân viên thử; tài khoản Chủ / Quản lý tổng lấy theo vai):
--   ~/Milano_tien_ich/ban_sao/lay.sh ft --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh ft supabase/366_ft_mot_ca_nghi_han.sql
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh ft kiem_tra/ft_mot_ca_366_cuc_bo.sql      → mong đợi: REPORT>> ĐẠT …
-- Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC.
DO $test$
declare chu public.accounts; qlt public.accounts; b1 bigint; ea bigint; eb bigint; ec bigint; h1 bigint; h2 bigint; hb bigint; w bigint; d1 text := '2026-12-16'; d2 text := '2026-12-17';
  r1 bigint; r2 bigint; r3 bigint; r4 bigint; ok text[] := '{}'; bad text[] := '{}'; msg text; j jsonb; k jsonb; n int; acc_a bigint; acc_h2 bigint; cid bigint;
  f1 bigint; f2 bigint; t1 numeric; t2 numeric; s1 text; s2 text;
begin
  select * into chu from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  select * into qlt from public.accounts where system_role = 'ql_tong' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null or qlt.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ / Quản lý tổng'; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  select id into w from public.weeks where start_date <= d1 and end_date >= d2 limit 1;
  if w is null then raise exception 'REPORT>> THIẾU tuần chứa % – %', d1, d2; end if;
  insert into public.branches(code, name, sort_order) values ('T366_' || substr(gen_random_uuid()::text, 1, 5), 'Quán thử 366', 966) returning id into b1;
  insert into public.branch_shifts(branch_id, shift_id, enabled, start_time, end_time, sort_order)
    select b1, q.id, 1, v.a, v.b, 1 from (values ('Sáng', '06:45', '12:30'), ('Chiều', '12:30', '17:30'), ('Tối', '17:30', '23:00'), ('FULL TIME CA TỐI', '15:00', '23:00')) v(n, a, b)
      join public.shifts q on q.name = v.n
    on conflict (branch_id, shift_id) do update set enabled = 1, start_time = excluded.start_time, end_time = excluded.end_time;
  insert into public.employees(code, name, rank, status) values ('T366A', 'NV thử FULL TIME A', '1', 'Đang làm') returning id into ea;
  insert into public.employees(code, name, rank, status) values ('T366B', 'NV thử FULL TIME B', '1', 'Đang làm') returning id into eb;
  insert into public.employees(code, name, rank, status) values ('T366C', 'NV thử FULL TIME C', '1', 'Đang làm') returning id into ec;
  insert into public.employees(code, name, rank, status) values ('T366H1', 'NV thử Chiều', '1', 'Đang làm') returning id into h1;
  insert into public.employees(code, name, rank, status) values ('T366H2', 'NV thử Tối', '1', 'Đang làm') returning id into h2;
  insert into public.employees(code, name, rank, status) values ('T366HB', 'NV thử Tối 2', '1', 'Đang làm') returning id into hb;
  select id into acc_a from public.accounts where employee_id = ea; select id into acc_h2 from public.accounts where employee_id = h2;
  -- lịch: A, B, C FULL TIME CA TỐI; H1 Chiều; H2, HB Tối (hai ngày)
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, slot, source, is_manual, updated_at)
    select w, v.e, (x.d::date - (select start_date::date from public.weeks where id = w)), v.s, 'ĐÃ XẾP', 'ĐÃ XẾP', b1, 'Pha chế', 1, 'tay', 1, public.vn_now_text()
      from (values (ea, 'FULL TIME CA TỐI'), (eb, 'FULL TIME CA TỐI'), (ec, 'FULL TIME CA TỐI'), (h1, 'Chiều'), (h2, 'Tối'), (hb, 'Tối')) v(e, s) cross join (values (d1), (d2)) x(d);
  -- ngày 1: A nghỉ cả hai phần
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d1, 'Chiều', 'hoan_thanh', chu.id) returning id into r1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d1, 'Tối', 'hoan_thanh', chu.id) returning id into r2;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (r1, ea, 'lich', 0, 'Nghỉ thử'), (r2, ea, 'lich', 0, 'Nghỉ thử');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (r1, h1, 'lich', 1, '12:30', '17:30'), (r2, h2, 'lich', 1, '17:30', '23:00');
  -- ngày 2: B — phiếu Chiều ghi làm 15:00–23:00, phiếu Tối ghi nghỉ (lệch); C — làm 15:00–17:30 rồi về (phần Tối nghỉ thật, không lệch)
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d2, 'Chiều', 'hoan_thanh', chu.id) returning id into r3;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (b1, d2, 'Tối', 'hoan_thanh', chu.id) returning id into r4;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (r3, eb, 'lich', 1, '15:00', '23:00'), (r3, ec, 'lich', 1, '15:00', '17:30'), (r3, h1, 'lich', 1, '12:30', '17:30'),
    (r4, h2, 'lich', 1, '17:30', '23:00'), (r4, hb, 'lich', 1, '17:30', '23:00');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, absent_reason) values (r4, eb, 'lich', 0, 'Nghỉ thử'), (r4, ec, 'lich', 0, 'Nghỉ thử');

  -- N1. nhóm phiếu FULL TIME
  if public.app__ft_nhom(r1, ea) = array[r1, r2] and public.app__ft_nhom(r2, ea) = array[r1, r2] and public.app__ft_nhom(r1, h1) is null
  then ok := ok || 'N1 nhóm phiếu FULL TIME đúng'::text; else bad := bad || ('N1 nhóm: ' || coalesce(public.app__ft_nhom(r1, ea)::text, 'null') || ' / ' || coalesce(public.app__ft_nhom(r1, h1)::text, 'null'))::text; end if;

  -- F1. Duyệt phần Chiều: A Bỏ ca → phần Tối tự theo (Bỏ ca, không phạt thêm)
  msg := null; begin perform public.app_cv_approve(r1, jsonb_build_array(jsonb_build_object('absent_id', ea, 'reason', 'bo_ca')), ''); exception when others then msg := sqlerrm; end;
  select coalesce(sum(fine) filter (where report_id = r1), 0), coalesce(sum(fine) filter (where report_id = r2), 0), max(reason) filter (where report_id = r2) into f1, f2, s2 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and f1 = 200000 and f2 = 0 and s2 = 'bo_ca' and public.app__cv_state(r1) = 'da_duyet' and public.app__cv_state(r2) = 'cho_duyet'
  then ok := ok || 'F1 duyệt Chiều Bỏ ca → Tối theo, phạt một lần'::text; else bad := bad || ('F1 ' || coalesce(msg, format('phạt %s/%s lý do Tối %s trạng thái %s/%s', f1, f2, s2, public.app__cv_state(r1), public.app__cv_state(r2))))::text; end if;
  -- F2. Duyệt phần Tối cùng Bỏ ca: vẫn chỉ phạt một lần (ở phần Chiều), A chỉ nhận một thông báo bị phạt
  msg := null; begin perform public.app_cv_approve(r2, jsonb_build_array(jsonb_build_object('absent_id', ea, 'reason', 'bo_ca', 'helper_id', h2, 'x2', true)), ''); exception when others then msg := sqlerrm; end;
  select coalesce(sum(fine) filter (where report_id = r1), 0), coalesce(sum(fine) filter (where report_id = r2), 0) into f1, f2 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  select count(*) into n from public.notifications where account_id = acc_a and title like 'Bỏ ca: bị phạt%';
  if msg is null and f1 = 200000 and f2 = 0 and n = 1 and public.app__cv_state(r2) = 'da_duyet'
  then ok := ok || 'F2 duyệt Tối Bỏ ca: tổng phạt 200.000đ, một thông báo'::text; else bad := bad || ('F2 ' || coalesce(msg, format('phạt %s/%s thông báo %s', f1, f2, n)))::text; end if;
  -- X1. thông báo người làm thay x2 có lý do x2
  if exists (select 1 from public.notifications where account_id = acc_h2 and title = 'Làm thay ca: được x2 lương' and body like '%Lý do x2: làm hộ T366A – NV thử FULL TIME A (bỏ ca)%')
  then ok := ok || 'X1 thông báo x2 ghi lý do'::text; else bad := bad || ('X1 thông báo x2: ' || coalesce((select body from public.notifications where account_id = acc_h2 order by id desc limit 1), 'không có'))::text; end if;
  -- F3. Đổi lý do ở phần Tối sang Nhờ quản lý tìm → phần Chiều theo, trừ cả ca (2,5 + 5,5 giờ), hết phạt
  msg := null; begin perform public.app_cv_approve(r2, jsonb_build_array(jsonb_build_object('absent_id', ea, 'reason', 'nho_ql', 'helper_id', h2, 'x2', true)), ''); exception when others then msg := sqlerrm; end;
  select coalesce(sum(deduct_hours) filter (where report_id = r1), 0), coalesce(sum(deduct_hours) filter (where report_id = r2), 0), coalesce(sum(fine), 0), max(reason) filter (where report_id = r1) into t1, t2, f1, s1
    from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and t1 = 2.5 and t2 = 5.5 and f1 = 0 and s1 = 'nho_ql' and public.app__cv_state(r1) = 'da_duyet'
  then ok := ok || 'F3 đổi lý do Tối → Chiều theo, trừ 2,5 + 5,5 giờ'::text; else bad := bad || ('F3 ' || coalesce(msg, format('trừ %s/%s phạt %s lý do Chiều %s', t1, t2, f1, s1)))::text; end if;
  -- G1. tình trạng phần kia cho trang duyệt
  j := public.app_cv_get(r2) -> 'ft';
  if jsonb_array_length(j) = 1 and (j -> 0 ->> 'employee_id')::bigint = ea and j -> 0 ->> 'ft' = 'FULL TIME CA TỐI' and j -> 0 -> 'loi' = 'null'::jsonb
     and (j -> 0 -> 'parts' -> 0 ->> 'report_id')::bigint = r1 and j -> 0 -> 'parts' -> 0 ->> 'reason' = 'nho_ql' and (j -> 0 -> 'parts' -> 0 ->> 'deduct_hours')::numeric = 2.5 and (j -> 0 -> 'parts' -> 0 ->> 'duyet')::boolean
  then ok := ok || 'G1 app_cv_get có tình trạng phần kia'::text; else bad := bad || ('G1 ft: ' || coalesce(j::text, 'null'))::text; end if;

  -- H1. Nghỉ hẳn ở phần Chiều → phần Tối theo, 0đ chờ Chủ chọn, A Ngừng làm từ ngày của ca, không báo A
  select count(*) into n from public.notifications where account_id = acc_a;
  msg := null; begin perform public.app_cv_approve(r1, jsonb_build_array(jsonb_build_object('absent_id', ea, 'reason', 'nghi_han')), ''); exception when others then msg := sqlerrm; end;
  select coalesce(sum(fine), 0), coalesce(sum(deduct_hours), 0), string_agg(distinct reason, ',') into f1, t1, s1 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and f1 = 0 and t1 = 0 and s1 = 'nghi_han' and (select status = 'Ngừng làm' and stopped_at = d1 || ' 00:00:00' from public.employees where id = ea)
     and (select count(*) from public.notifications where account_id = acc_a) = n
  then ok := ok || 'H1 Nghỉ hẳn: cả ca 0đ chờ Chủ, Ngừng làm từ ngày của ca'::text; else bad := bad || ('H1 ' || coalesce(msg, format('phạt %s trừ %s lý do %s trạng thái %s', f1, t1, s1, (select status || ' ' || coalesce(stopped_at, '') from public.employees where id = ea))))::text; end if;
  -- H2. danh sách nghỉ hẳn ở Đối soát lương HRM
  j := public.app_cv_nghi_han_ds(d1, d1);
  select z into k from jsonb_array_elements(j) z where (z ->> 'employee_id')::bigint = ea;
  cid := (k ->> 'id')::bigint;
  if k is not null and (k ->> 'ft')::boolean and jsonb_array_length(k -> 'parts') = 2 and (k ->> 'gio')::numeric = 8 and k -> 'nh_chon' = 'null'::jsonb
     and cid = (select min(id) from public.shift_covers where report_id = r1 and absent_id = ea)
  then ok := ok || 'H2 danh sách nghỉ hẳn: một dòng cả ca FULL TIME 8 giờ'::text; else bad := bad || ('H2 ' || coalesce(k::text, j::text))::text; end if;
  -- H3. chưa chọn tiền thì không Chốt ngày
  msg := null; begin insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (d1, true, 'nut', public.vn_now_text(), chu.id)
    on conflict (ngay) do update set dang_chot = true; exception when others then msg := sqlerrm; end;
  if msg like 'Còn ca nghỉ hẳn chưa chọn tiền%' then ok := ok || 'H3 chặn Chốt ngày khi chưa chọn'::text; else bad := bad || ('H3 Chốt ngày: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  -- H4. Quản lý tổng không chọn được
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_cv_nghi_han_chon(cid, 'phat'); exception when others then msg := sqlerrm; end;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if msg = 'Chỉ Chủ chọn tiền ca nghỉ hẳn.' then ok := ok || 'H4 Quản lý tổng không chọn tiền được'::text; else bad := bad || ('H4 QLT: ' || coalesce(msg, 'chọn ĐƯỢC'))::text; end if;
  -- H5. Chủ chọn Phạt: một lần 200.000đ ở phần đầu ca
  msg := null; begin k := public.app_cv_nghi_han_chon(cid, 'phat'); exception when others then msg := sqlerrm; end;
  select coalesce(sum(fine) filter (where report_id = r1), 0), coalesce(sum(fine) filter (where report_id = r2), 0), string_agg(distinct reason || '/' || nh_chon, ',') into f1, f2, s1
    from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and f1 = 200000 and f2 = 0 and s1 = 'bo_ca/phat' and k ->> 'nh_chon' = 'phat' and (k ->> 'fine')::bigint = 200000
  then ok := ok || 'H5 Chủ chọn Phạt: 200.000đ một lần'::text; else bad := bad || ('H5 ' || coalesce(msg, format('phạt %s/%s %s', f1, f2, s1)))::text; end if;
  -- H6. đã chọn thì Chốt ngày được
  msg := null; begin insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (d1, true, 'nut', public.vn_now_text(), chu.id)
    on conflict (ngay) do update set dang_chot = true; update public.bln_ngay set dang_chot = false where ngay = d1; exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'H6 chọn xong thì Chốt ngày được'::text; else bad := bad || ('H6 ' || msg)::text; end if;
  -- H7. Chủ đổi sang Trừ cả ca: 2,5 + 5,5 giờ, hết phạt
  msg := null; begin k := public.app_cv_nghi_han_chon(cid, 'tru'); exception when others then msg := sqlerrm; end;
  select coalesce(sum(deduct_hours) filter (where report_id = r1), 0), coalesce(sum(deduct_hours) filter (where report_id = r2), 0), coalesce(sum(fine), 0), string_agg(distinct reason || '/' || nh_chon, ',') into t1, t2, f1, s1
    from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and t1 = 2.5 and t2 = 5.5 and f1 = 0 and s1 = 'nho_ql/tru' then ok := ok || 'H7 Trừ cả ca 8 giờ'::text; else bad := bad || ('H7 ' || coalesce(msg, format('trừ %s/%s phạt %s %s', t1, t2, f1, s1)))::text; end if;
  -- H8. duyệt lại phần Tối, web gửi "nghi_han": giữ lựa chọn của Chủ
  msg := null; begin perform public.app_cv_approve(r2, jsonb_build_array(jsonb_build_object('absent_id', ea, 'reason', 'nghi_han', 'helper_id', h2, 'x2', true)), ''); exception when others then msg := sqlerrm; end;
  select coalesce(sum(deduct_hours), 0), string_agg(distinct reason || '/' || nh_chon, ',') into t1, s1 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and t1 = 8 and s1 = 'nho_ql/tru' then ok := ok || 'H8 duyệt lại giữ lựa chọn của Chủ'::text; else bad := bad || ('H8 ' || coalesce(msg, format('trừ %s %s', t1, s1)))::text; end if;
  -- H9. Không trừ, rồi bỏ chọn → về chờ Chủ chọn
  msg := null; begin perform public.app_cv_nghi_han_chon(cid, 'khong'); select coalesce(sum(fine), 0) + coalesce(sum(deduct_hours), 0), string_agg(distinct reason || '/' || nh_chon, ',') into t1, s1 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
    perform public.app_cv_nghi_han_chon(cid, null); exception when others then msg := sqlerrm; end;
  select string_agg(distinct reason || '/' || coalesce(nh_chon, '-'), ',') into s2 from public.shift_covers where absent_id = ea and report_id in (r1, r2);
  if msg is null and t1 = 0 and s1 = 'ma_chay/khong' and s2 = 'nghi_han/-' then ok := ok || 'H9 Không trừ, bỏ chọn về chờ Chủ'::text; else bad := bad || ('H9 ' || coalesce(msg, format('%s %s / %s', t1, s1, s2)))::text; end if;

  -- L1. lệch: phiếu Chiều ghi B làm 15:00–23:00, phiếu Tối ghi B nghỉ → chặn duyệt Tối
  msg := null; begin perform public.app_cv_approve(r4, jsonb_build_array(jsonb_build_object('absent_id', eb, 'reason', 'ma_chay'), jsonb_build_object('absent_id', ec, 'reason', 'ma_chay')), ''); exception when others then msg := sqlerrm; end;
  if msg like 'Ca FULL TIME của T366B – NV thử FULL TIME B: phiếu Ca Chiều ghi có làm 15:00–23:00, phiếu Ca Tối ghi nghỉ.%' and public.app__cv_state(r4) <> 'da_duyet'
     and (select (z ->> 'loi') is not null from jsonb_array_elements(public.app_cv_get(r4) -> 'ft') z where (z ->> 'employee_id')::bigint = eb)
  then ok := ok || 'L1 chặn duyệt khi hai phiếu lệch'::text; else bad := bad || ('L1 ' || coalesce(msg, 'KHÔNG chặn'))::text; end if;
  -- L2. C về sớm thật (giờ làm không trùm sang phần Tối): không lệch
  if public.app__ft_loi(r4, ec) is null then ok := ok || 'L2 về sớm thật không bị coi là lệch'::text; else bad := bad || ('L2 ' || public.app__ft_loi(r4, ec))::text; end if;

  -- Q1. hàm phụ không cho web gọi; hàm cho web có quyền
  if not has_function_privilege('authenticated', 'public.app__ft_dong_bo(bigint, bigint[])', 'execute') and not has_function_privilege('anon', 'public.app__nh_ds(text, text, bigint)', 'execute')
     and has_function_privilege('authenticated', 'public.app_cv_nghi_han_chon(bigint, text)', 'execute') and not has_function_privilege('anon', 'public.app_cv_nghi_han_ds(text, text)', 'execute')
  then ok := ok || 'Q1 quyền gọi hàm đúng'::text; else bad := bad || 'Q1 quyền gọi hàm sai'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
