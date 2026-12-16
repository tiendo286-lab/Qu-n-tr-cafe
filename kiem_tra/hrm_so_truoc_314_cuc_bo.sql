-- Bài thử tệp 314 (sổ máy sửa trên HRM: lưu số HRM trước khi máy làm + chỉ làm lại việc lỗi đã tích — anh Tiến chốt 16/12/2026). TỰ HOÀN TÁC.
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hrm_so_truoc_314_cuc_bo.sql   → đọc dòng "REPORT>> ĐẠT …"
-- Tuần giả 03/03/2025, nhân viên giả, dòng nghỉ / làm thay giả.
DO $test$
declare chu public.accounts; br bigint; ea bigint; eb bigint; ec bigint; ed bigint; rid bigint; c1 bigint; c2 bigint; c3 bigint;
  v1 jsonb; v2 jsonb; v3 jsonb; i1 bigint; i2 bigint; i3 bigint; tw text := '2025-03-03'; nd text := '2025-03-05'; ok text[] := '{}'; bad text[] := '{}'; msg text; n int;
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5); t0 jsonb := '{"cong":0,"tru":0,"phat":200000,"gio":0,"luong":0,"pc":0,"thuc":-200000}';
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  if exists (select 1 from public.luong_chot where month = '2025-03') or exists (select 1 from public.hrm_tuan where tu = tw::date) then raise exception 'REPORT>> tuần giả đã có dữ liệu'; end if;
  select id into br from public.branches where code = 'LHP';
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;
  insert into public.employees(code, name, rank) values (dat || 'C', 'Thử C', '1') returning id into ec;
  insert into public.employees(code, name, rank) values (dat || 'D', 'Thử D', '1') returning id into ed;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ea, 'tu_tim', eb, 5.75, true) returning id into c1;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ec, 'nho_ql', eb, 5.75, true) returning id into c2;
  insert into public.shift_covers(report_id, absent_id, reason, fine) values (rid, ed, 'bo_ca', 200000) returning id into c3;
  v1 := jsonb_build_object('k', 'x2:' || c1, 'loai', 'cong', 'nguon', 'x2', 'e', eb, 'ma', 'T1', 'ten', 'Thử B', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'x2 thử', 'truoc', t0);
  v2 := jsonb_build_object('k', 'tru:' || c2, 'loai', 'tru', 'nguon', 'tru', 'e', ec, 'ma', 'T2', 'ten', 'Thử C', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'trừ thử', 'truoc', 'chữ');
  v3 := jsonb_build_object('k', 'lich:' || c3, 'loai', 'lich', 'nguon', 'phat', 'e', ed, 'ma', 'T3', 'ten', 'Thử D', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000, 'gc', 'lịch thử',
    'truoc', jsonb_build_object('rac', repeat('x', 2500)));
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (tw::date, public.vn_now_text(), chu.id, true);

  -- (a) lưu số trước: object → giữ nguyên · không phải object / quá 2000 byte → bỏ (vẫn nhận việc)
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1, v2, v3), null, false, null);
  select id into i1 from public.hrm_sua_so where tu = tw::date and k = 'x2:' || c1;
  select id into i2 from public.hrm_sua_so where tu = tw::date and k = 'tru:' || c2;
  select id into i3 from public.hrm_sua_so where tu = tw::date and k = 'lich:' || c3;
  if (select truoc from public.hrm_sua_so where id = i1) = t0 then ok := ok || 'a1 lưu số trước'::text; else bad := bad || ('a1 truoc: ' || coalesce((select truoc::text from public.hrm_sua_so where id = i1), 'null'))::text; end if;
  if i2 is not null and i3 is not null and (select truoc from public.hrm_sua_so where id = i2) is null and (select truoc from public.hrm_sua_so where id = i3) is null
  then ok := ok || 'a2 số trước sai dạng / quá dài: bỏ, việc vẫn vào sổ'::text; else bad := bad || 'a2 truoc sai dạng'::text; end if;
  if (public.app_hrm_so_ds(tw) -> 'so') @> jsonb_build_array(jsonb_build_object('id', i1, 'truoc', t0)) then ok := ok || 'a3 sổ trả về số trước'::text; else bad := bad || 'a3 sổ không có truoc'::text; end if;

  -- (b) chỉ làm lại việc lỗi đã tích (p_lai) · p_lai rỗng = không làm lại · p_lai bỏ trống (tự lập, bản web cũ) = làm lại hết
  update public.hrm_sua_so set trang = 'loi', loi = 'thử lỗi' where id in (i1, i2, i3);
  perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, null, false, array[i1]);
  if (select trang from public.hrm_sua_so where id = i1) = 'cho' and (select trang from public.hrm_sua_so where id = i2) = 'loi' and (select trang from public.hrm_sua_so where id = i3) = 'loi'
  then ok := ok || 'b1 chỉ làm lại việc đã tích'::text; else bad := bad || 'b1 p_lai'::text; end if;
  perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, null, false, '{}'::bigint[]);
  if (select trang from public.hrm_sua_so where id = i2) = 'loi' then ok := ok || 'b2 p_lai rỗng: không làm lại'::text; else bad := bad || 'b2 p_lai rỗng'::text; end if;
  perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, null, false);
  if (select count(*) from public.hrm_sua_so where id in (i2, i3) and trang = 'cho') = 2 then ok := ok || 'b3 gọi kiểu cũ (4 tham số): làm lại hết như trước'::text; else bad := bad || 'b3 kiểu cũ'::text; end if;

  -- (c) đếm 60 việc theo việc lỗi đã tích, không theo mọi việc lỗi của tuần
  update public.hrm_sua_so set trang = 'loi' where id in (i1, i2, i3);
  for n in 1..60 loop
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, trang) values (tw::date, 'x2:' || (900000000 + n), 'cong', 'x2', eb, 'T1', nd, 'Sáng', 'LHP', 1000, 'loi');
  end loop;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, null, false, array[i2]); exception when others then msg := sqlerrm; end;
  if msg is null and (select trang from public.hrm_sua_so where id = i2) = 'cho' then ok := ok || 'c1 tích 1 việc lỗi giữa 63 việc lỗi: được'::text; else bad := bad || ('c1: ' || coalesce(msg, 'không làm lại'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, null, false, null); exception when others then msg := sqlerrm; end;
  if msg like 'Quá 60 việc%' then ok := ok || 'c2 làm lại hết 62 việc lỗi: chặn quá 60'::text; else bad := bad || ('c2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (d) quyền: hàm mới cho authenticated, không cho anon; hàm 4 tham số cũ đã bỏ
  if has_function_privilege('authenticated', 'public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean,bigint[])', 'execute')
     and not has_function_privilege('anon', 'public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean,bigint[])', 'execute')
     and to_regprocedure('public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean)') is null
     and not has_column_privilege('authenticated', 'public.hrm_sua_so', 'truoc', 'select')
  then ok := ok || 'd1 quyền đúng'::text; else bad := bad || 'd1 quyền sai'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
