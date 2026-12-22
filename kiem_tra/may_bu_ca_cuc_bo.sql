-- Bài thử tệp 339 (Máy bù cả ca thiếu chấm công — anh Tiến chốt 22/12/2026). TỰ HOÀN TÁC. CHỈ chạy trên bản sao trên Mac:
--   ~/Milano_tien_ich/ban_sao/lay.sh mbc --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh mbc supabase/339_bln_may_bu_ca.sql
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh mbc kiem_tra/may_bu_ca_cuc_bo.sql      → mong đợi: REPORT>> ĐẠT 14/14
-- Ngày giả 05/03/2025, nhân viên giả, phiếu ca giả HS Chiều 12:30 – 17:30. Không in tên / số tiền thật.
do $test$
declare chu public.accounts; br bigint; ea bigint; eb bigint; rid bigint; nd text := '2025-03-05'; ok text[] := '{}'; bad text[] := '{}'; msg text;
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5); s public.hrm_sua_so; v jsonb; g jsonb; kq text;
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  if exists (select 1 from public.luong_chot where month = '2025-03') or exists (select 1 from public.bln_ngay where ngay = nd) then raise exception 'REPORT>> ngày giả đã có dữ liệu'; end if;
  select id into br from public.branches where coalesce(display_code, code) = 'HS';
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Chiều', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out)
    select rid, e, 'lich', 1, '12:30', '17:30' from unnest(array[ea, eb]) e;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  g := '{"ben":"ca","vao":"12:30","ra":"17:30","phat":true,"ca_hrm":"Ca chiều","tg":"12:30 - 17:30"}';
  v := jsonb_build_object('k', 'ca:' || rid || ':' || ea, 'loai', 'gio', 'nguon', 'ca', 'e', ea, 'ma', 'T1', 'ten', 'Thử A', 'd', nd, 'ca', 'Chiều', 'cs', 'HS',
    'tien', 200000, 'gc', 'bù cả ca thử', 'gio', g || '{"rac":"x"}', 'dong', ea || '||HS|Chiều|lam');

  -- C1: nhận việc bù cả ca đúng phiếu ca / người / ca / quán / giờ; cột gio đủ 6 trường (bỏ trường lạ)
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v), null, chu.id, null); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where k = v ->> 'k' and trang = 'cho';
  if msg is null and s.id is not null and s.loai = 'gio' and s.nguon = 'ca' and s.emp = ea and s.tien = 200000 and s.ca = 'Chiều' and s.cs = 'HS' and s.gio = g and s.dong = v ->> 'dong'
  then ok := ok || 'C1 nhận việc bù cả ca, gio đủ 6 trường'::text; else bad := bad || ('C1: ' || coalesce(msg, coalesce(to_jsonb(s)::text, 'không có dòng')))::text; end if;
  if public.app__bln_viec_ten(s) = 'bù cả ca 12:30–17:30 · phạt quên 40.000đ' then ok := ok || 'C6 tên việc có phạt'::text; else bad := bad || ('C6: ' || coalesce(public.app__bln_viec_ten(s), 'null'))::text; end if;
  s.gio := s.gio || '{"phat":false}';
  if public.app__bln_viec_ten(s) = 'bù cả ca 12:30–17:30' then ok := ok || 'C6b tên việc không phạt'::text; else bad := bad || ('C6b: ' || coalesce(public.app__bln_viec_ten(s), 'null'))::text; end if;
  -- bấm hai lần: không thêm dòng
  begin perform public.app__bln_so_them(nd, jsonb_build_array(v), null, chu.id, null); exception when others then null; end;
  if (select count(*) from public.hrm_sua_so where k = v ->> 'k' and trang = 'cho') = 1 then ok := ok || 'C1b gửi lại cùng việc: giữ một dòng'::text; else bad := bad || 'C1b trùng dòng'::text; end if;

  -- C2: sai loại / sai ben / phat không phải true|false / tiền khác 200.000đ
  v := v || jsonb_build_object('k', 'ca:' || rid || ':' || eb, 'e', eb, 'ma', 'T2', 'ten', 'Thử B');
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || '{"loai":"lich"}'), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'C2a nguồn ca + loại lịch: chặn'::text; else bad := bad || ('C2a: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || jsonb_build_object('gio', g || '{"ben":"ra"}')), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%giờ bù không hợp lệ%' then ok := ok || 'C2b ben khác ca: chặn'::text; else bad := bad || ('C2b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || jsonb_build_object('gio', g || '{"phat":"co"}')), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%giờ bù không hợp lệ%' then ok := ok || 'C2c phat không phải true / false: chặn'::text; else bad := bad || ('C2c: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || '{"tien":40000}'), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'C2d tiền khác 200.000đ: chặn'::text; else bad := bad || ('C2d: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || '{"nguon":"quen"}'), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'C2e khoá ca: với nguồn quen: chặn'::text; else bad := bad || ('C2e: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- C3: giờ vào / ra khác phiếu ca, khác quán → chặn
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || jsonb_build_object('gio', g || '{"ra":"17:00"}')), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp phiếu ca%' then ok := ok || 'C3a giờ ra khác phiếu ca: chặn'::text; else bad := bad || ('C3a: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || '{"cs":"LHP"}'), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp phiếu ca%' then ok := ok || 'C3b khác quán: chặn'::text; else bad := bad || ('C3b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- C4: người trong khoá khác người việc → chặn
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(v || jsonb_build_object('e', ea)), null, chu.id, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'C4 người trong khoá khác: chặn'::text; else bad := bad || ('C4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- C5: khoá nút blq bị chặn ở ngày đã chốt (như blg); ngày chưa chốt thì lưu được
  kq := 'blq:' || ea || ':20250305:221:1';
  msg := null; begin perform public.app_bc_hrm_xong('2025-03', kq, true); exception when others then msg := sqlerrm; end;
  if msg is null and exists (select 1 from public.bc_hrm_xong where month = '2025-03' and k = kq) then ok := ok || 'C5a ngày chưa chốt: lưu khoá blq'::text; else bad := bad || ('C5a: ' || coalesce(msg, 'không lưu'))::text; end if;
  insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (nd, true, 'nut', public.vn_now_text(), chu.id);
  msg := null; begin perform public.app_bc_hrm_xong('2025-03', 'blq:' || ea || ':20250305:221:2', true); exception when others then msg := sqlerrm; end;
  if msg like '%đã chốt lương%' then ok := ok || 'C5b ngày đã chốt: khoá blq bị chặn'::text; else bad := bad || ('C5b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  raise exception 'REPORT>> % %/% — ĐẠT: % | HỎNG: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end, cardinality(ok), cardinality(ok) + cardinality(bad),
    array_to_string(ok, ' · '), array_to_string(bad, ' · ');
end $test$;
