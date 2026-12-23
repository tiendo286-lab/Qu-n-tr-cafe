-- Bài thử tệp 352 (rà soát lương & nhân sự 23/12/2026). Chạy trên bản sao máy chủ trên Mac, TỰ HOÀN TÁC:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/luong_ra_soat_352_cuc_bo.sql   → đọc dòng "REPORT>> ĐẠT …"
-- (Trên CSDL giả seed của kiem_tra/may_chu_cuc_bo chỉ phần A, B chạy được; phần C cần giờ ca / file lương như bản sao máy chủ.)
-- Dùng ngày giả 05/03/2025 (tháng chưa chốt bảng công), nhân viên giả, phiếu ca giả, file lương HRM giả của tháng 2025-03.
--   A. Bảng công: người hỗ trợ ghi "không làm" không đếm là ca nghỉ; absent_cho / nghi_chua_pl theo trạng thái phân loại – duyệt.
--   B. app_ca_recon_save: chặn lưu giờ gõ ngược (dòng mới / dòng vừa đổi giờ); ca Tối về tới 02:00 hợp lệ; dòng cũ không đụng thì không chặn.
--   C. app__bln_so_them: việc cộng x2 / trừ / phạt của ca chưa duyệt, sai số tiền → từ chối; đúng số máy chủ tự tính → nhận.
DO $test$
declare chu public.accounts; br bigint; ea bigint; eb bigint; ec bigint; ed bigint; ee bigint; rid bigint; rt bigint; c1 bigint; c2 bigint; c3 bigint; c4 bigint;
  nd text := '2025-03-05'; th text := '2025-03'; ok text[] := '{}'; bad text[] := '{}'; msg text; j jsonb; x jsonb; st jsonb; n int;
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5);
  viec jsonb;
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  if exists (select 1 from public.luong_chot where month = th) or exists (select 1 from public.shift_reports where work_date = nd) then raise exception 'REPORT>> ngày giả đã có dữ liệu'; end if;
  select id into br from public.branches order by (code = 'LHP') desc, id limit 1;   -- CSDL giả (seed) không có mã LHP: lấy cơ sở đầu tiên
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;   -- trong lịch, nghỉ
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;   -- hỗ trợ, có làm (làm thay A)
  insert into public.employees(code, name, rank) values (dat || 'C', 'Thử C', '1') returning id into ec;   -- hỗ trợ, ghi "không làm"
  insert into public.employees(code, name, rank) values (dat || 'D', 'Thử D', '1') returning id into ed;   -- trong lịch, có làm
  insert into public.employees(code, name, rank) values (dat || 'E', 'Thử E', '1') returning id into ee;   -- trong lịch, nghỉ (bỏ ca)
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out, absent_reason) values
    (rid, ea, 'lich', 0, null, null, 'ốm'), (rid, eb, 'ho_tro', 1, '06:45', '12:30', null), (rid, ec, 'ho_tro', 0, null, null, 'thêm nhầm'),
    (rid, ed, 'lich', 1, '06:45', '12:30', null), (rid, ee, 'lich', 0, null, null, 'không báo');
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  -- ===== A. Bảng công =====
  j := public.app_bang_cong(th);
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = ec;
  if (x ->> 'absent')::int = 0 and (x ->> 'absent_cho')::int = 0 and jsonb_array_length(x -> 'nghi_chua_pl') = 0 then ok := ok || 'A1 hỗ trợ "không làm" không đếm nghỉ'::text; else bad := bad || ('A1: ' || coalesce(x::text, 'không có dòng'))::text; end if;
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = ea;
  if (x ->> 'absent')::int = 1 and (x ->> 'absent_cho')::int = 1 and jsonb_array_length(x -> 'nghi_chua_pl') = 1 and (x #>> '{nghi_chua_pl,0,report_id}')::bigint = rid
  then ok := ok || 'A2 nghỉ chưa phân loại: đếm nghỉ + chờ + có trong danh sách chưa phân loại'::text; else bad := bad || ('A2: ' || coalesce(x::text, 'không có dòng'))::text; end if;
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = eb;
  if (x ->> 'absent')::int = 0 and (x ->> 'shifts')::int = 1 and (x ->> 'hours')::numeric = 5.75 then ok := ok || 'A3 người làm thay: giờ / số ca như cũ'::text; else bad := bad || ('A3: ' || coalesce(x::text, 'không có dòng'))::text; end if;
  -- phân loại (chưa duyệt): A tự tìm, B làm thay x2; E bỏ ca phạt 200.000đ
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ea, 'nho_ql', eb, 5.75, true) returning id into c1;
  insert into public.shift_covers(report_id, absent_id, reason, fine) values (rid, ee, 'bo_ca', 200000) returning id into c2;
  insert into public.shift_cover_reviews(report_id, set_by, set_at) values (rid, chu.id, public.vn_now_text());
  j := public.app_bang_cong(th);
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = ea;
  if (x ->> 'absent')::int = 1 and (x ->> 'absent_cho')::int = 1 and jsonb_array_length(x -> 'nghi_chua_pl') = 0 then ok := ok || 'A4 đã phân loại, chờ duyệt: vẫn tính chờ, hết "chưa phân loại"'::text; else bad := bad || ('A4: ' || coalesce(x::text, '?'))::text; end if;

  -- ===== C (phần 1). Ca CHƯA duyệt: việc x2 / trừ / phạt bị từ chối =====
  insert into public.bc_hrm_file(month, loai, data, ten) values (th, 'luong', jsonb_build_object('nv', jsonb_build_object(upper(dat || 'B'),
    jsonb_build_object('ma', dat || 'B', 'ngay', jsonb_build_object(nd, 20000), 'luong', jsonb_build_object('20000', 3, '30000', 1)))), 'thử 352');
  viec := jsonb_build_object('k', 'x2:' || c1, 'loai', 'cong', 'nguon', 'x2', 'e', eb, 'ma', dat || 'B', 'ten', 'Thử B', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'x2 thử');
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(viec), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%chưa duyệt nghỉ / làm thay%' then ok := ok || 'C1 x2 của ca chưa duyệt: từ chối'::text; else bad := bad || ('C1: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'lich:' || c2, 'loai', 'lich', 'nguon', 'phat', 'e', ee, 'ma', dat || 'E', 'ten', 'Thử E', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%chưa duyệt nghỉ / làm thay%' then ok := ok || 'C2 phạt của ca chưa duyệt: từ chối'::text; else bad := bad || ('C2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- duyệt ca
  update public.shift_cover_reviews set ok_by = chu.id, ok_at = public.vn_now_text() where report_id = rid;
  j := public.app_bang_cong(th);
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = ea;
  if (x ->> 'absent')::int = 1 and (x ->> 'absent_cho')::int = 0 then ok := ok || 'A5 đã duyệt: tính nghỉ, hết chờ'::text; else bad := bad || ('A5: ' || coalesce(x::text, '?'))::text; end if;
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = eb;
  if (x ->> 'x2_hours')::numeric = 5.75 then ok := ok || 'A6 x2 của người làm thay như cũ (5,75 giờ)'::text; else bad := bad || ('A6: ' || coalesce(x::text, '?'))::text; end if;
  select r into x from jsonb_array_elements(j -> 'rows') r where (r ->> 'employee_id')::bigint = ee;
  if (x ->> 'fine')::numeric = 200000 and (x ->> 'absent')::int = 1 then ok := ok || 'A7 phạt bỏ ca như cũ'::text; else bad := bad || ('A7: ' || coalesce(x::text, '?'))::text; end if;

  -- ===== C (phần 2). Ca đã duyệt: kiểm số tiền =====
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(viec || '{"tien":9999999}'), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%không bằng%giờ x2%' then ok := ok || 'C3 x2 tiền bừa: từ chối'::text; else bad := bad || ('C3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(viec || '{"tien":172500}'), null, chu.id); exception when others then msg := sqlerrm; end;   -- 5,75 × 30.000 (mức khác, không phải mức của ngày)
  if msg like '%không bằng%giờ x2%' then ok := ok || 'C4 x2 theo mức lương không phải của ngày đó: từ chối'::text; else bad := bad || ('C4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin n := public.app__bln_so_them(nd, jsonb_build_array(viec), null, chu.id); exception when others then msg := sqlerrm; end;   -- 5,75 × 20.000 = 115.000
  if msg is null and n = 1 then ok := ok || 'C5 x2 đúng số (giờ × lương giờ của ngày): nhận'::text; else bad := bad || ('C5: ' || coalesce(msg, 'n=' || n))::text; end if;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'tru:' || c1, 'loai', 'tru', 'nguon', 'tru', 'e', ea, 'ma', dat || 'A', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 150000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%không bằng%giờ x2%' then ok := ok || 'C6 trừ "nhờ quản lý tìm" khi người thay có x2 mà gửi 150.000đ: từ chối'::text; else bad := bad || ('C6: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin n := public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'tru:' || c1, 'loai', 'tru', 'nguon', 'tru', 'e', ea, 'ma', dat || 'A', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg is null and n = 1 then ok := ok || 'C7 trừ bằng đúng tiền x2 của người thay: nhận'::text; else bad := bad || ('C7: ' || coalesce(msg, 'n=' || n))::text; end if;
  msg := null; begin n := public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'lich:' || c2, 'loai', 'lich', 'nguon', 'phat', 'e', ee, 'ma', dat || 'E', 'ten', 'Thử E', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg is null and n = 1 then ok := ok || 'C8 phạt bỏ ca 200.000đ của ca đã duyệt: nhận'::text; else bad := bad || ('C8: ' || coalesce(msg, 'n=' || n))::text; end if;
  -- không x2: trừ đúng 150.000đ
  update public.shift_covers set x2 = false where id = c1; delete from public.hrm_sua_so where k = 'tru:' || c1;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'tru:' || c1, 'loai', 'tru', 'nguon', 'tru', 'e', ea, 'ma', dat || 'A', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%150.000đ%' then ok := ok || 'C9 người thay không x2 mà gửi số khác 150.000đ: từ chối'::text; else bad := bad || ('C9: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin n := public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'tru:' || c1, 'loai', 'tru', 'nguon', 'tru', 'e', ea, 'ma', dat || 'A', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 150000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg is null and n = 1 then ok := ok || 'C10 người thay không x2, trừ 150.000đ: nhận'::text; else bad := bad || ('C10: ' || coalesce(msg, 'n=' || n))::text; end if;
  -- người nghỉ nay ghi có làm (dòng không còn khớp): phạt bị từ chối
  update public.shift_report_staff set worked = 1, time_in = '06:45', time_out = '12:30' where report_id = rid and employee_id = ee; delete from public.hrm_sua_so where k = 'lich:' || c2;
  msg := null; begin perform public.app__bln_so_them(nd, jsonb_build_array(jsonb_build_object('k', 'lich:' || c2, 'loai', 'lich', 'nguon', 'phat', 'e', ee, 'ma', dat || 'E', 'ten', 'Thử E', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000)), null, chu.id); exception when others then msg := sqlerrm; end;
  if msg like '%không còn tính nghỉ%' then ok := ok || 'C11 phạt của người nay ghi có làm: từ chối'::text; else bad := bad || ('C11: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- ===== B. app_ca_recon_save chặn giờ gõ ngược =====
  st := public.app__ca_staff(rid);
  -- B1: đổi giờ D thành 12:30 → 06:45 (gõ đảo)
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ed then s || '{"time_in":"12:30","time_out":"06:45"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg like 'Giờ về phải sau giờ đến:%' and msg like '%' || dat || 'D%' then ok := ok || 'B1 giờ gõ đảo: chặn, có tên người'::text; else bad := bad || ('B1: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  if (select public.app__hours(g.time_in, g.time_out) from public.app__gio_ngay(nd, nd, ed) g where g.report_id = rid) = 5.75 then ok := ok || 'B2 giờ của người đó còn nguyên 5,75'::text; else bad := bad || 'B2 giờ đã đổi'::text; end if;
  -- B3: giờ về = giờ đến
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ed then s || '{"time_in":"12:30","time_out":"12:30"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg like 'Giờ về phải sau giờ đến:%' then ok := ok || 'B3 giờ về bằng giờ đến: chặn'::text; else bad := bad || ('B3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  -- B4: ca Sáng về 00:30 (không phải ca Tối): chặn
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ed then s || '{"time_in":"06:45","time_out":"00:30"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg like 'Giờ về phải sau giờ đến:%' then ok := ok || 'B4 ca Sáng về 00:30: chặn'::text; else bad := bad || ('B4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  -- B5: sửa giờ hợp lệ: lưu được
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ed then s || '{"time_in":"07:00","time_out":"12:30"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg is null and (select g.gio_tinh from public.app__gio_ngay(nd, nd, ed) g where g.report_id = rid) = 5.5 then ok := ok || 'B5 giờ hợp lệ: lưu được (5,5 giờ)'::text; else bad := bad || ('B5: ' || coalesce(msg, 'giờ không đổi'))::text; end if;
  -- B6: người NGHỈ còn giờ cũ đảo: không xét
  st := public.app__ca_staff(rid);
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ea then s || '{"time_in":"12:30","time_out":"06:45","note":"thử"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'B6 người nghỉ có giờ cũ: không xét'::text; else bad := bad || ('B6: ' || msg)::text; end if;
  -- B7: dòng CŨ đã đảo giờ sẵn (ghi thẳng vào bản đối soát) mà lần lưu này không đụng tới: không chặn; đổi sang giờ đảo khác: chặn
  update public.shift_report_recon set data = jsonb_set(data, '{staff}', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = eb then s || '{"time_in":"12:30","time_out":"06:45"}' else s end) from jsonb_array_elements(data -> 'staff') s)) where report_id = rid;
  st := public.app__ca_staff(rid);
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = ed then s || '{"time_in":"06:45","time_out":"12:30"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'B7 dòng cũ đảo giờ không đụng tới: không chặn lần lưu của người khác'::text; else bad := bad || ('B7: ' || msg)::text; end if;
  st := public.app__ca_staff(rid);
  msg := null; begin perform public.app_ca_recon_save(rid, jsonb_build_object('staff', (select jsonb_agg(case when (s ->> 'employee_id')::bigint = eb then s || '{"time_in":"12:30","time_out":"07:00"}' else s end) from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg like 'Giờ về phải sau giờ đến:%' then ok := ok || 'B8 đổi dòng cũ sang giờ đảo khác: chặn'::text; else bad := bad || ('B8: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  -- B9 / B10: ca Tối — về 00:30 và 02:00 hợp lệ, 02:01 chặn
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Tối', 'hoan_thanh', chu.id) returning id into rt;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (rt, ed, 'lich', 1, '17:30', '23:00');
  st := public.app__ca_staff(rt);
  msg := null; begin perform public.app_ca_recon_save(rt, jsonb_build_object('staff', (select jsonb_agg(s || '{"time_in":"17:30","time_out":"00:30"}') from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg is null and (select g.gio_tinh from public.app__gio_ngay(nd, nd, ed) g where g.report_id = rt) = 7 then ok := ok || 'B9 ca Tối về 00:30: lưu được (7 giờ)'::text; else bad := bad || ('B9: ' || coalesce(msg, 'giờ sai'))::text; end if;
  st := public.app__ca_staff(rt);
  msg := null; begin perform public.app_ca_recon_save(rt, jsonb_build_object('staff', (select jsonb_agg(s || '{"time_in":"17:30","time_out":"02:01"}') from jsonb_array_elements(st) s)), 'thử 352'); exception when others then msg := sqlerrm; end;
  if msg like 'Giờ về phải sau giờ đến:%' then ok := ok || 'B10 ca Tối về 02:01: chặn'::text; else bad := bad || ('B10: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
