-- Bài thử tệp 312 (sổ việc máy sửa trên HRM — đối soát HRM tuần phần 3). Chạy trên bản sao máy chủ trên Mac, TỰ HOÀN TÁC.
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hrm_sua_so_312_cuc_bo.sql   → đọc dòng "REPORT>> ĐẠT …"
-- Dùng tuần giả 03/03/2025 (tháng chưa chốt bảng công), nhân viên giả, dòng nghỉ / làm thay giả. Tài khoản: Chủ, Quản lý tổng, quản lý cơ sở đầu tiên.
DO $test$
declare chu public.accounts; qlt public.accounts; ql public.accounts; br bigint; ea bigint; eb bigint; ec bigint; ed bigint; rid bigint;
  c1 bigint; c2 bigint; c3 bigint; c4 bigint; c5 bigint; c6 bigint; ee bigint; v5 jsonb; v6 jsonb; i6 bigint; tw text := '2025-03-03'; nd text := '2025-03-05'; ok text[] := '{}'; bad text[] := '{}'; msg text; j jsonb;
  v1 jsonb; v2 jsonb; v3 jsonb; v4 jsonb; i1 bigint; i2 bigint; i3 bigint; i4 bigint; i5 bigint; n int; nhieu jsonb := '[]';
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5); mA text := 'mayA' || substr(md5(random()::text), 1, 10); mB text := 'mayB' || substr(md5(random()::text), 1, 10);
  v7 jsonb; c7 bigint; i7 bigint; i8 bigint;
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  select * into qlt from public.accounts where system_role = 'ql_tong' and locked = 0 and auth_user_id is not null order by id limit 1;
  select * into ql from public.accounts where system_role = 'ql' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null or qlt.id is null or ql.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ / Quản lý tổng / quản lý'; end if;
  if exists (select 1 from public.luong_chot where month = '2025-03') or exists (select 1 from public.hrm_tuan where tu = tw::date) then raise exception 'REPORT>> tuần giả đã có dữ liệu'; end if;
  select id into br from public.branches where code = 'LHP';
  delete from public.hrm_may_giu;   -- máy thật đang giữ lượt: bỏ trong giao dịch thử (tự hoàn tác)
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;
  insert into public.employees(code, name, rank) values (dat || 'C', 'Thử C', '1') returning id into ec;
  insert into public.employees(code, name, rank) values (dat || 'D', 'Thử D', '1') returning id into ed;
  insert into public.employees(code, name, rank) values (dat || 'E', 'Thử E', '1') returning id into ee;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ea, 'tu_tim', eb, 5.75, true) returning id into c1;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ec, 'nho_ql', eb, 5.75, true) returning id into c2;
  insert into public.shift_covers(report_id, absent_id, reason, fine) values (rid, ed, 'bo_ca', 200000) returning id into c3;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, null, 'thieu_lich', ea, 3, true) returning id into c4;
  insert into public.shift_covers(report_id, absent_id, reason, fine) values (rid, ee, 'bo_ca', 200000) returning id into c5;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, helper_name, hours, x2) values (rid, ed, 'tu_tim', null, 'Người ngoài thử', 3, true) returning id into c6;
  insert into public.shift_covers(report_id, absent_id, reason, fine) values (rid, ec, 'bo_ca', 200000) returning id into c7;
  v1 := jsonb_build_object('k', 'x2:' || c1, 'loai', 'cong', 'nguon', 'x2', 'e', eb, 'ma', 'T1', 'ten', 'Thử B', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'x2 thử');
  v2 := jsonb_build_object('k', 'tru:' || c2, 'loai', 'tru', 'nguon', 'tru', 'e', ec, 'ma', 'T2', 'ten', 'Thử C', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'trừ thử');
  v3 := jsonb_build_object('k', 'lich:' || c3, 'loai', 'lich', 'nguon', 'phat', 'e', ed, 'ma', 'T3', 'ten', 'Thử D', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000, 'gc', 'thêm lịch thử');
  v5 := jsonb_build_object('k', 'lich:' || c5, 'loai', 'lich', 'nguon', 'phat', 'e', ee, 'ma', 'T5', 'ten', 'Thử E', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000, 'gc', 'thêm lịch thử 2');
  v6 := jsonb_build_object('k', 'x2:' || c6, 'loai', 'cong', 'nguon', 'x2', 'e', ea, 'ma', 'T6', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 60000, 'gc', 'x2 người ngoài');
  v7 := jsonb_build_object('k', 'lich:' || c7, 'loai', 'lich', 'nguon', 'phat', 'e', ec, 'ma', 'T7', 'ten', 'Thử C', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 200000, 'gc', 'thêm lịch thử 3');
  v4 := jsonb_build_object('k', 'x2:' || c4, 'loai', 'cong', 'nguon', 'x2', 'e', ea, 'ma', 'T4', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 60000, 'gc', 'x2 thử 2');

  -- (a) Quản lý tổng: xem được, không Đồng ý / Hoàn lại / tự lập được · quản lý cơ sở: không xem được sổ tuần
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_ds(tw); exception when others then msg := sqlerrm; end;
  if msg is null then ok := ok || 'a1 QLT xem được'::text; else bad := bad || ('a1 QLT: ' || msg)::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ đồng ý cho máy sửa trên HRM.' then ok := ok || 'a2 QLT không Đồng ý được'::text; else bad := bad || ('a2 QLT Đồng ý: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_tu_lap(true); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ bật / tắt tự lập.' then ok := ok || 'a3 QLT không bật tự lập được'::text; else bad := bad || ('a3 QLT tự lập: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_ds(tw); exception when others then msg := sqlerrm; end;
  if msg like 'Chỉ Chủ / Quản lý tổng%' then ok := ok || 'a4 quản lý cơ sở không xem sổ tuần'::text; else bad := bad || ('a4 ql: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (b) Chủ: tuần chưa chốt → chặn
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false); exception when others then msg := sqlerrm; end;
  if msg like 'Tuần này chưa chốt%' then ok := ok || 'b1 tuần chưa chốt bị chặn'::text; else bad := bad || ('b1: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (tw::date, public.vn_now_text(), chu.id, true);

  -- (c) quá 60 việc · ngày ngoài tuần · không khớp dòng nghỉ · thiếu tiền · tự lập chưa bật
  for n in 1..61 loop nhieu := nhieu || jsonb_build_array(v1); end loop;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, nhieu, null, false); exception when others then msg := sqlerrm; end;
  if msg like 'Quá 60 việc%' then ok := ok || 'c1 61 việc bị chặn'::text; else bad := bad || ('c1: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1 || '{"d":"2025-03-10"}'), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%không thuộc tuần%' then ok := ok || 'c2 ngày ngoài tuần bị chặn'::text; else bad := bad || ('c2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1 || jsonb_build_object('e', ea)), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp dòng nghỉ%' then ok := ok || 'c3 sai người bị chặn'::text; else bad := bad || ('c3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1 || '{"ca":"Tối"}'), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp dòng nghỉ%' then ok := ok || 'c4 sai ca bị chặn'::text; else bad := bad || ('c4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1 || '{"tien":0}'), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%chưa có số tiền%' then ok := ok || 'c5 thiếu tiền bị chặn'::text; else bad := bad || ('c5: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v2 || '{"loai":"cong"}'), null, false); exception when others then msg := sqlerrm; end;
  if msg like 'Việc không hợp lệ%' then ok := ok || 'c6 trừ ghi thành cộng bị chặn'::text; else bad := bad || ('c6: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, true); exception when others then msg := sqlerrm; end;
  if msg like 'Chưa bật%' then ok := ok || 'c7 máy tự đồng ý khi chưa bật tự lập bị chặn'::text; else bad := bad || ('c7: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  if not exists (select 1 from public.hrm_sua_so where tu = tw::date) then ok := ok || 'c8 bị chặn thì không ghi gì'::text; else bad := bad || 'c8 bị chặn mà vẫn ghi sổ'::text; end if;

  -- (d) Đồng ý 3 việc, Đồng ý lại cùng việc → vẫn 3 dòng
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1, v2, v3), null, false);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1, v2, v3), null, false);
  select count(*) into n from public.hrm_sua_so where tu = tw::date;
  if n = 3 and jsonb_array_length(j -> 'so') = 3 and (select bool_and(trang = 'cho' and dong_y_boi = chu.id and not dong_y_may) from public.hrm_sua_so where tu = tw::date)
     and (select dong_y_boi from public.hrm_tuan where tu = tw::date) = chu.id
  then ok := ok || 'd1 Đồng ý hai lần → 3 dòng chờ'::text; else bad := bad || ('d1 số dòng ' || n)::text; end if;
  select id into i1 from public.hrm_sua_so where k = v1 ->> 'k'; select id into i2 from public.hrm_sua_so where k = v2 ->> 'k'; select id into i3 from public.hrm_sua_so where k = v3 ->> 'k';

  -- (e) máy (thẻ Milano đăng nhập Quản lý tổng): thấy việc chờ, báo kết quả đủ hướng · quản lý cơ sở (không xem được bảng công) không gọi được
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_hrm_may_viec(mA);
  if (select count(*) from jsonb_array_elements(j -> 'lam') x where (x ->> 'id')::bigint in (i1, i2, i3)) = 3 then ok := ok || 'e1 máy thấy 3 việc chờ'::text; else bad := bad || ('e1 ' || (j -> 'lam')::text)::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v4), null, false); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ đồng ý cho máy sửa trên HRM.' then ok := ok || 'e2 Quản lý tổng không tạo việc được'::text; else bad := bad || ('e2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  perform set_config('request.jwt.claim.sub', ql.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_may_viec(mA); exception when others then msg := sqlerrm; end;
  if msg = 'Không có quyền.' then ok := ok || 'e2b quản lý cơ sở không gọi việc máy được'::text; else bad := bad || ('e2b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  perform public.app_hrm_may_ket(i1, true, null, mA);
  perform public.app_hrm_may_ket(i2, false, 'HRM báo 1 dòng lỗi', mA);
  perform public.app_hrm_may_ket(i3, true, 'co_san', mA);
  if (select trang from public.hrm_sua_so where id = i1) = 'da_lam' and (select trang || '|' || loi from public.hrm_sua_so where id = i2) = 'loi|HRM báo 1 dòng lỗi'
     and (select trang = 'da_lam' and co_san from public.hrm_sua_so where id = i3)
  then ok := ok || 'e3 chờ → đã làm / lỗi / lịch có sẵn'::text; else bad := bad || 'e3 kết quả sai'::text; end if;
  msg := null; begin perform public.app_hrm_may_ket(i1, true, null, mA); exception when others then msg := sqlerrm; end;
  if msg like '%không còn chờ máy%' then ok := ok || 'e4 báo hai lần bị chặn'::text; else bad := bad || ('e4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  n := public.app_hrm_may_thay(array[i1, i3]);
  if n = 2 and (select trang from public.hrm_sua_so where id = i1) = 'da_thay' then ok := ok || 'e5 đã làm → đã thấy'::text; else bad := bad || ('e5 ' || n)::text; end if;

  -- (f) Chủ Đồng ý lại: việc lỗi làm lại · p_xoa: chờ → huỷ, đã thấy → chờ xoá, lịch có sẵn → hoàn lại luôn (không gỡ)
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v4), null, false);
  select id into i4 from public.hrm_sua_so where k = v4 ->> 'k' and trang = 'cho';
  if (select trang from public.hrm_sua_so where id = i2) = 'cho' and (select loi from public.hrm_sua_so where id = i2) is null and i4 is not null
  then ok := ok || 'f1 Đồng ý lại: lỗi → chờ, thêm việc mới'::text; else bad := bad || 'f1 việc lỗi không về chờ'::text; end if;
  j := public.app_hrm_so_dong_y(tw, null, array[i4, i1, i3], false);
  if (select trang from public.hrm_sua_so where id = i4) = 'huy' and (select trang from public.hrm_sua_so where id = i1) = 'cho_xoa' and (select trang from public.hrm_sua_so where id = i3) = 'da_hoan'
  then ok := ok || 'f2 xoá: chờ → huỷ, đã thấy → chờ xoá, lịch có sẵn → hoàn lại'::text; else bad := bad || 'f2 xoá sai'::text; end if;
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false);
  select id into i5 from public.hrm_sua_so where k = v1 ->> 'k' and trang = 'cho';
  if i5 is not null and i5 <> i1 then ok := ok || 'f3 việc cùng khoá chèn được khi dòng cũ đang chờ xoá'::text; else bad := bad || 'f3 không chèn được'::text; end if;

  -- (g) máy: chờ xoá → đã hoàn lại / xoá lỗi; lỗi → đã thấy
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_hrm_may_viec(mA);
  if exists (select 1 from jsonb_array_elements(j -> 'xoa') x where (x ->> 'id')::bigint = i1) then ok := ok || 'g1 máy thấy việc chờ gỡ'::text; else bad := bad || 'g1 không thấy việc chờ gỡ'::text; end if;
  perform public.app_hrm_may_ket(i1, true, null, mA);
  perform public.app_hrm_may_ket(i2, false, 'lỗi lần 2', mA);
  n := public.app_hrm_may_thay(array[i2]);
  if (select trang from public.hrm_sua_so where id = i1) = 'da_hoan' and n = 1 and (select trang from public.hrm_sua_so where id = i2) = 'da_thay'
  then ok := ok || 'g2 chờ xoá → đã hoàn lại; lỗi mà file thấy → đã thấy'::text; else bad := bad || 'g2 sai'::text; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_hoan(i2);
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  perform public.app_hrm_may_ket(i2, false, 'không tìm thấy phiếu', mA);
  if (select trang from public.hrm_sua_so where id = i2) = 'loi_xoa' then ok := ok || 'g3 Hoàn lại → chờ xoá → xoá lỗi'::text; else bad := bad || 'g3 sai'::text; end if;
  msg := null; begin perform public.app_hrm_so_hoan(i5); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ hoàn lại việc máy đã làm trên HRM.' then ok := ok || 'g4 Quản lý tổng không Hoàn lại được'::text; else bad := bad || ('g4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (h) tự lập: Chủ bật; máy tự đồng ý khi thẻ đăng nhập Chủ; QLT thì không
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_tu_lap(true);
  j := public.app_hrm_so_dong_y(tw, null, null, true);
  if (select dong_y_may from public.hrm_tuan where tu = tw::date) and (select trang from public.hrm_sua_so where id = i2) = 'cho_xoa'
  then ok := ok || 'h1 máy tự đồng ý (Chủ, đã bật): xoá lỗi → chờ xoá lại'::text; else bad := bad || 'h1 sai'::text; end if;
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_dong_y(tw, null, null, true); exception when others then msg := sqlerrm; end;
  if msg = 'Chỉ Chủ đồng ý cho máy sửa trên HRM.' then ok := ok || 'h2 QLT không tự đồng ý được'::text; else bad := bad || ('h2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_hrm_may_viec(mA);
  if (j ->> 'tu_lap')::boolean and exists (select 1 from jsonb_array_elements(j -> 'tuan_tu_lap') x where x ->> 'tu' = tw) is false
  then ok := ok || 'h3 tuần quá 8 tuần không vào danh sách tự lập'::text; else bad := bad || ('h3 ' || (j -> 'tuan_tu_lap')::text)::text; end if;
  -- tuần gần đây (2 tuần trước) đã chốt mà chưa đồng ý → vào danh sách tự lập, cần tính ngay; đồng ý sau lần chốt → còn trong danh sách nhưng không cần tính ngay
  i4 := null; insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot)
    values (public.vn_now()::date - (extract(isodow from public.vn_now()::date)::int - 1) - 14, '2026-01-01 00:00:00', chu.id, true) on conflict (tu) do nothing;
  update public.hrm_tuan set dang_chot = true, chot_luc = '2026-01-01 00:00:00', dong_y_luc = null where tu = public.vn_now()::date - (extract(isodow from public.vn_now()::date)::int - 1) - 14;
  j := public.app_hrm_may_viec(mA);
  if exists (select 1 from jsonb_array_elements(j -> 'tuan_tu_lap') x where (x ->> 'moi')::boolean
             and x ->> 'tu' = to_char(public.vn_now()::date - (extract(isodow from public.vn_now()::date)::int - 1) - 14, 'YYYY-MM-DD'))
  then ok := ok || 'h4 tuần gần đã chốt chưa đồng ý → máy tính ngay'::text; else bad := bad || ('h4 ' || (j -> 'tuan_tu_lap')::text)::text; end if;
  update public.hrm_tuan set dong_y_luc = '2026-01-02 00:00:00' where tu = public.vn_now()::date - (extract(isodow from public.vn_now()::date)::int - 1) - 14;
  j := public.app_hrm_may_viec(mA);
  if exists (select 1 from jsonb_array_elements(j -> 'tuan_tu_lap') x where not (x ->> 'moi')::boolean
             and x ->> 'tu' = to_char(public.vn_now()::date - (extract(isodow from public.vn_now()::date)::int - 1) - 14, 'YYYY-MM-DD'))
  then ok := ok || 'h5 đã đồng ý sau lần chốt → không cần tính ngay'::text; else bad := bad || ('h5 ' || (j -> 'tuan_tu_lap')::text)::text; end if;

  -- (i) tuần mở lại: việc chờ không làm; tháng chốt bảng công: không làm, không đồng ý được
  update public.hrm_tuan set dang_chot = false where tu = tw::date;
  j := public.app_hrm_may_viec(mA);
  if not exists (select 1 from jsonb_array_elements(j -> 'lam') x where (x ->> 'id')::bigint = i5) and exists (select 1 from jsonb_array_elements(j -> 'xoa') x where (x ->> 'id')::bigint = i2)
  then ok := ok || 'i1 tuần mở lại: việc chờ dừng, việc gỡ vẫn làm'::text; else bad := bad || 'i1 sai'::text; end if;
  update public.hrm_tuan set dang_chot = true where tu = tw::date;
  insert into public.luong_chot(month) values ('2025-03');
  j := public.app_hrm_may_viec(mA);
  if not exists (select 1 from jsonb_array_elements(j -> 'lam') x where (x ->> 'id')::bigint = i5) and not exists (select 1 from jsonb_array_elements(j -> 'xoa') x where (x ->> 'id')::bigint = i2)
  then ok := ok || 'i2 tháng đã chốt bảng công: máy không làm'::text; else bad := bad || 'i2 sai'::text; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v4), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%đã chốt bảng công%' then ok := ok || 'i3 tháng đã chốt: không đồng ý việc mới'::text; else bad := bad || ('i3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  if (public.app_hrm_so_ds(tw) -> 'thang_dong') = '["2025-03"]'::jsonb then ok := ok || 'i4 trang biết tháng đã chốt'::text; else bad := bad || 'i4 sai'::text; end if;
  delete from public.luong_chot where month = '2025-03';

  -- (j) Bảng lương theo ngày đọc sổ của tháng
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_hrm_so_thang('2025-03');
  if j -> 'tuan_chot' = jsonb_build_array(tw) and (select count(*) from jsonb_array_elements(j -> 'so')) = (select count(*) from public.hrm_sua_so where left(ngay, 7) = '2025-03' and trang <> 'huy')
     and not exists (select 1 from jsonb_array_elements(j -> 'so') x where x ->> 'trang' = 'huy')
  then ok := ok || 'j1 sổ của tháng + tuần đã chốt'::text; else bad := bad || ('j1 ' || j::text)::text; end if;
  n := public.app_hrm_may_nk('tinh_lai', '2025-03', null, 'thử');
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  if n > 0 and exists (select 1 from jsonb_array_elements(public.app_hrm_so_ds(tw) -> 'nk') x where (x ->> 'id')::bigint = n)
  then ok := ok || 'j2 nhật ký máy hiện ở trang tuần'::text; else bad := bad || 'j2 sai'::text; end if;

  -- (l) máy thêm lịch xong, báo "đã làm" không kèm lỗi → đã làm (máy thêm, Hoàn lại gỡ được) · x2 của người ngoài (dòng không có helper_id) không gắn cho nhân viên nào
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v5), null, false);
  select id into i6 from public.hrm_sua_so where k = v5 ->> 'k' and trang = 'cho';
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_may_ket(i6, true, null, mA); exception when others then msg := sqlerrm; end;
  if msg is null and (select trang = 'da_lam' and not co_san and loi is null from public.hrm_sua_so where id = i6)
  then ok := ok || 'l1 máy thêm lịch xong → đã làm, không phải có sẵn'::text; else bad := bad || ('l1: ' || coalesce(msg, 'trạng thái sai'))::text; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v6), null, false); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp dòng nghỉ%' then ok := ok || 'l2 x2 người ngoài không gắn được cho nhân viên'::text; else bad := bad || ('l2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (m) rà soát: chỉ một máy giữ lượt (I3) · Chủ huỷ lúc máy đang làm (I3) · máy thêm lịch lần trước rồi đứt (I4) · dòng chờ mà file đã thấy (C2) · nhật ký theo tháng (I2)
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  j := public.app_hrm_may_viec(mA);
  if j ->> 'ban' is null then ok := ok || 'm1 máy A giữ lượt'::text; else bad := bad || ('m1 ' || (j ->> 'ban'))::text; end if;
  j := public.app_hrm_may_viec(mB);
  if j ->> 'ban' like 'Máy khác đang sửa HRM%' and jsonb_array_length(j -> 'lam') = 0 and jsonb_array_length(j -> 'xoa') = 0 then ok := ok || 'm2 máy B chờ, không nhận việc'::text; else bad := bad || ('m2 ' || j::text)::text; end if;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v7), null, false);
  select id into i7 from public.hrm_sua_so where k = v7 ->> 'k' and trang = 'cho';
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_may_ket(i7, true, null, mB); exception when others then msg := sqlerrm; end;
  if msg like 'Máy khác đang giữ lượt%' and (select trang from public.hrm_sua_so where id = i7) = 'cho' then ok := ok || 'm3 máy không giữ lượt không báo kết quả được'::text; else bad := bad || ('m3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_may_bat(i7, mB); exception when others then msg := sqlerrm; end;
  if msg like 'Máy khác đang giữ lượt%' then ok := ok || 'm3b máy không giữ lượt không bắt đầu việc được'::text; else bad := bad || ('m3b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  update public.hrm_may_giu set luc = now() - interval '31 minutes';
  j := public.app_hrm_may_viec(mB);
  if j ->> 'ban' is null and exists (select 1 from jsonb_array_elements(j -> 'lam') x where (x ->> 'id')::bigint = i7) then ok := ok || 'm4 máy A im quá 30 phút → máy B nhận lượt'::text; else bad := bad || ('m4 ' || j::text)::text; end if;
  -- I4: lần 1 máy thêm lịch rồi báo lỗi (lịch có thể đã lưu) → Đồng ý lại → lần 2 HRM đã có → coi là máy đã thêm (Hoàn lại gỡ được)
  n := public.app_hrm_may_bat(i7, mB);
  perform public.app_hrm_may_ket(i7, false, 'mất mạng sau khi lưu lịch', mB);
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, null, null, false);
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  n := public.app_hrm_may_bat(i7, mB);
  perform public.app_hrm_may_ket(i7, true, 'co_san', mB);
  if n = 2 and (select trang = 'da_lam' and not co_san from public.hrm_sua_so where id = i7) then ok := ok || 'm5 lần thử thứ hai thấy lịch có sẵn → máy đã thêm, Hoàn lại gỡ được'::text; else bad := bad || ('m5 lần ' || n)::text; end if;
  -- I3: Chủ Hoàn lại (chờ → huỷ) đúng lúc máy đang làm → máy báo xong → chờ máy gỡ
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false);
  select id into i8 from public.hrm_sua_so where k = v1 ->> 'k' and trang = 'cho';
  j := public.app_hrm_so_hoan(i8);
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; begin perform public.app_hrm_may_ket(i8, true, null, mB); exception when others then msg := sqlerrm; end;
  if msg is null and (select trang from public.hrm_sua_so where id = i8) = 'cho_xoa' then ok := ok || 'm6 Chủ huỷ lúc máy đang làm → máy đã lập → chờ máy gỡ'::text; else bad := bad || ('m6: ' || coalesce(msg, (select trang from public.hrm_sua_so where id = i8)))::text; end if;
  -- I3: Chủ huỷ trước khi máy bắt đầu việc → máy bỏ qua việc đó (bat trả 0), không dừng cả lượt
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false);
  select id into i8 from public.hrm_sua_so where k = v1 ->> 'k' and trang = 'cho';
  j := public.app_hrm_so_hoan(i8);
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  msg := null; n := null; begin n := public.app_hrm_may_bat(i8, mB); exception when others then msg := sqlerrm; end;
  if msg is null and n = 0 and (select trang = 'huy' and thu_lan = 0 from public.hrm_sua_so where id = i8) then ok := ok || 'm9 việc Chủ đã huỷ → máy bỏ qua (0), không lỗi'::text; else bad := bad || ('m9: ' || coalesce(msg, n::text, 'null'))::text; end if;
  -- C2: dòng còn chờ mà file đã có phiếu mang mã sổ → đã thấy
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  j := public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false);
  select id into i8 from public.hrm_sua_so where k = v1 ->> 'k' and trang = 'cho';
  perform set_config('request.jwt.claim.sub', qlt.auth_user_id::text, true);
  n := public.app_hrm_may_thay(array[i8]);
  if n = 1 and (select trang from public.hrm_sua_so where id = i8) = 'da_thay' then ok := ok || 'm7 dòng chờ mà file đã thấy → đã thấy'::text; else bad := bad || ('m7 ' || n)::text; end if;
  -- I2: máy biết lần tính lại / lấy file gần nhất của từng tháng
  n := public.app_hrm_may_nk('tinh_lai', '2025-03', null, 'thử'); n := public.app_hrm_may_nk('lay_file', '2025-03', null, 'thử');
  j := public.app_hrm_may_viec(mB);
  if j -> 'nk_thang' -> '2025-03' ->> 'tinh' is not null and j -> 'nk_thang' -> '2025-03' ->> 'lay' >= j -> 'nk_thang' -> '2025-03' ->> 'tinh' then ok := ok || 'm8 máy biết lần tính lại / lấy file của tháng'::text; else bad := bad || ('m8 ' || coalesce((j -> 'nk_thang')::text, 'null'))::text; end if;
  j := public.app_hrm_so_ds(tw);
  if j -> 'nk_thang' -> '2025-03' ->> 'tinh' is not null and j -> 'nk_thang' -> '2025-03' ->> 'lay' >= j -> 'nk_thang' -> '2025-03' ->> 'tinh' then ok := ok || 'm8b sổ tuần cũng có lần tính lại / lấy file (khung nhắc chờ file)'::text; else bad := bad || ('m8b ' || coalesce((j -> 'nk_thang')::text, 'null'))::text; end if;

  -- (k) quyền: bảng và hàm phụ không cho web; hàm trang / máy cho người đăng nhập, không cho khách
  if not has_table_privilege('authenticated', 'public.hrm_sua_so', 'select') and not has_table_privilege('anon', 'public.hrm_sua_so', 'select')
     and not has_table_privilege('authenticated', 'public.hrm_may_nk', 'insert')
     and not has_function_privilege('authenticated', 'public.app__hrm_la_chu()', 'execute') and not has_function_privilege('authenticated', 'public.app__hrm_tu(text)', 'execute')
     and has_function_privilege('authenticated', coalesce(to_regprocedure('public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean,bigint[])'), to_regprocedure('public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean)')), 'execute')
     and not has_function_privilege('anon', coalesce(to_regprocedure('public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean,bigint[])'), to_regprocedure('public.app_hrm_so_dong_y(text,jsonb,bigint[],boolean)')), 'execute')   -- tệp 314 thêm p_lai
     and has_function_privilege('authenticated', 'public.app_hrm_may_ket(bigint,boolean,text,text,jsonb)', 'execute') and not has_function_privilege('anon', 'public.app_hrm_may_viec(text)', 'execute')
     and has_function_privilege('authenticated', 'public.app_hrm_may_bat(bigint,text)', 'execute') and not has_function_privilege('authenticated', 'public.app__hrm_giu(text)', 'execute')
     and not has_table_privilege('authenticated', 'public.hrm_may_giu', 'select') and not has_function_privilege('authenticated', 'public.app__hrm_nk_thang()', 'execute')
  then ok := ok || 'k1 quyền đúng'::text; else bad := bad || 'k1 quyền sai'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
