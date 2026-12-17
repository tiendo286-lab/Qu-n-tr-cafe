-- Bài thử tệp 316 (máy bù giờ quên chấm công trên HRM — anh Tiến chốt 17/12/2026). TỰ HOÀN TÁC.
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hrm_bu_gio_316_cuc_bo.sql   → đọc dòng "REPORT>> ĐẠT …"
-- Tuần giả 03/03/2025, nhân viên giả, phiếu ca giả (06:45 – 12:35).
DO $test$
declare chu public.accounts; br bigint; ea bigint; eb bigint; ec bigint; ed bigint; eg bigint; eh bigint; rid bigint; c1 bigint;
  g1 jsonb := '{"ben":"ra","gio":"12:35","cu":"06:55","ca_hrm":"Ca Sáng","tg":"06:45 - 12:30"}'; v1 jsonb; vc jsonb; vg jsonb; vh jsonb; vx jsonb;
  i1 bigint; i2 bigint; i3 bigint; i4 bigint; i5 bigint; i6 bigint; tw text := '2025-03-03'; nd text := '2025-03-05'; ok text[] := '{}'; bad text[] := '{}'; msg text;
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5); mA text := 'mayA' || substr(md5(random()::text), 1, 10); s public.hrm_sua_so;
  viec jsonb;
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  if exists (select 1 from public.luong_chot where month = '2025-03') or exists (select 1 from public.hrm_tuan where tu = tw::date) then raise exception 'REPORT>> tuần giả đã có dữ liệu'; end if;
  delete from public.hrm_may_giu;   -- máy thật đang giữ lượt: bỏ trong giao dịch thử (tự hoàn tác)
  select id into br from public.branches where code = 'LHP';
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;
  insert into public.employees(code, name, rank) values (dat || 'C', 'Thử C', '1') returning id into ec;
  insert into public.employees(code, name, rank) values (dat || 'D', 'Thử D', '1') returning id into ed;
  insert into public.employees(code, name, rank) values (dat || 'G', 'Thử G', '1') returning id into eg;
  insert into public.employees(code, name, rank) values (dat || 'H', 'Thử H', '1') returning id into eh;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Sáng', 'hoan_thanh', chu.id) returning id into rid;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out)
    select rid, e, 'lich', 1, '06:45', '12:35' from unnest(array[ea, ec, eg, eh]) e;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2) values (rid, ed, 'tu_tim', eb, 5.75, true) returning id into c1;
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (tw::date, public.vn_now_text(), chu.id, true);
  v1 := jsonb_build_object('k', 'gio:' || rid || ':' || ea, 'loai', 'gio', 'nguon', 'quen', 'e', ea, 'ma', 'T1', 'ten', 'Thử A', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP',
    'tien', 20000, 'gc', 'bù giờ thử', 'gio', g1 || '{"rac":"x"}');
  vc := v1 || jsonb_build_object('k', 'gio:' || rid || ':' || ec, 'e', ec, 'ma', 'T3', 'ten', 'Thử C');
  vg := v1 || jsonb_build_object('k', 'gio:' || rid || ':' || eg, 'e', eg, 'ma', 'T5', 'ten', 'Thử G');
  vh := v1 || jsonb_build_object('k', 'gio:' || rid || ':' || eh, 'e', eh, 'ma', 'T6', 'ten', 'Thử H');
  vx := jsonb_build_object('k', 'x2:' || c1, 'loai', 'cong', 'nguon', 'x2', 'e', eb, 'ma', 'T2', 'ten', 'Thử B', 'd', nd, 'ca', 'Sáng', 'cs', 'LHP', 'tien', 115000, 'gc', 'x2 thử');

  -- (a) Đồng ý việc bù giờ: kiểm ca web có thật + giờ việc = giờ phiếu ca
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1, vx), null, false, null);
  select * into s from public.hrm_sua_so where tu = tw::date and k = v1 ->> 'k';
  i1 := s.id;
  if s.id is not null and s.trang = 'cho' and s.loai = 'gio' and s.nguon = 'quen' and s.emp = ea and s.tien = 20000 and s.gio = g1
  then ok := ok || 'a1 nhận việc bù giờ, cột gio đủ 5 trường (bỏ trường lạ)'::text; else bad := bad || ('a1: ' || coalesce(to_jsonb(s)::text, 'không có dòng'))::text; end if;
  if exists (select 1 from public.hrm_sua_so where tu = tw::date and k = 'x2:' || c1 and trang = 'cho')
  then ok := ok || 'a5 việc x2 cũ vẫn nhận'::text; else bad := bad || 'a5 việc x2'::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || jsonb_build_object('gio', g1 || '{"gio":"12:40"}')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp phiếu ca%' then ok := ok || 'a2 giờ khác phiếu ca: chặn'::text; else bad := bad || ('a2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || jsonb_build_object('gio', g1 || '{"cu":"12:40"}')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%giờ bù không hợp lệ%' then ok := ok || 'a3 giờ ra không sau giờ đang có: chặn'::text; else bad := bad || ('a3: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || jsonb_build_object('gio', g1 || '{"ben":"vao","gio":"06:45","cu":"06:40"}')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%giờ bù không hợp lệ%' then ok := ok || 'a3b giờ vào không trước giờ đang có: chặn'::text; else bad := bad || ('a3b: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || '{"nguon":"x2"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'a4 loại gio + nguồn x2: chặn'::text; else bad := bad || ('a4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || jsonb_build_object('e', ea)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'a6 người trong khoá khác người việc: chặn'::text; else bad := bad || ('a6: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || '{"cs":"HS"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp phiếu ca%' then ok := ok || 'a7 khác quán: chặn'::text; else bad := bad || ('a7: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || '{"ca":"Chiều"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp phiếu ca%' then ok := ok || 'a8 khác ca: chặn'::text; else bad := bad || ('a8: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc || '{"gio":"12:35"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%giờ bù không hợp lệ%' then ok := ok || 'a9 cột gio không phải object: chặn'::text; else bad := bad || ('a9: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  if (public.app_hrm_so_ds(tw) -> 'so') @> jsonb_build_array(jsonb_build_object('id', i1, 'gio', g1)) then ok := ok || 'a10 sổ trả về cột gio'::text; else bad := bad || 'a10 sổ không có gio'::text; end if;

  -- (b) không có Hoàn lại cho bù giờ đã làm
  perform public.app_hrm_so_hoan(i1);
  if (select trang from public.hrm_sua_so where id = i1) = 'huy' then ok := ok || 'b1 bù giờ còn chờ: Hoàn lại = huỷ'::text; else bad := bad || 'b1 chờ → huỷ'::text; end if;
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(v1), null, false, null);
  select id into i2 from public.hrm_sua_so where tu = tw::date and k = v1 ->> 'k' and trang = 'cho';
  update public.hrm_sua_so set trang = 'da_lam', lam_luc = public.vn_now_text() where id = i2;
  msg := null; begin perform public.app_hrm_so_hoan(i2); exception when others then msg := sqlerrm; end;
  if msg like '%không hoàn lại được%' and (select trang from public.hrm_sua_so where id = i2) = 'da_lam' then ok := ok || 'b2 bù giờ đã làm: không hoàn lại, ghi rõ sửa tay'::text; else bad := bad || ('b2: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;
  perform public.app_hrm_so_dong_y(tw, '[]'::jsonb, array[i2], false, '{}'::bigint[]);
  if (select trang from public.hrm_sua_so where id = i2) = 'da_lam' then ok := ok || 'b3 xoá kèm Đồng ý: bù giờ đã làm giữ nguyên'::text; else bad := bad || 'b3 p_xoa đụng bù giờ đã làm'::text; end if;
  update public.hrm_sua_so set trang = 'loi', loi = 'thử lỗi' where id = i2;
  msg := null; begin perform public.app_hrm_so_hoan(i2); exception when others then msg := sqlerrm; end;
  if msg like '%không hoàn lại được%' then ok := ok || 'b4 bù giờ lỗi: không hoàn lại'::text; else bad := bad || ('b4: ' || coalesce(msg, 'KHÔNG bị chặn'))::text; end if;

  -- (c) máy báo kết quả
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vc), null, false, null);
  select id into i3 from public.hrm_sua_so where tu = tw::date and k = vc ->> 'k' and trang = 'cho';
  viec := public.app_hrm_may_viec(mA);
  if (viec -> 'lam') @> jsonb_build_array(jsonb_build_object('id', i3, 'gio', g1)) then ok := ok || 'c0 máy nhận việc bù giờ kèm giờ'::text; else bad := bad || 'c0 máy không thấy việc / giờ'::text; end if;
  perform public.app_hrm_may_bat(i3, mA);
  perform public.app_hrm_may_ket(i3, true, 'co_san', mA);
  select * into s from public.hrm_sua_so where id = i3;
  if s.trang = 'da_lam' and s.co_san and s.loi like '%giờ này sẵn%' then ok := ok || 'c1 HRM có sẵn đúng giờ (lần thử đầu): đã làm, có sẵn'::text; else bad := bad || ('c1: ' || to_jsonb(s)::text)::text; end if;
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg), null, false, null);
  select id into i4 from public.hrm_sua_so where tu = tw::date and k = vg ->> 'k' and trang = 'cho';
  perform public.app_hrm_may_bat(i4, mA);
  perform public.app_hrm_so_hoan(i4);   -- Chủ huỷ đúng lúc máy đang làm
  perform public.app_hrm_may_ket(i4, true, null, mA);
  select * into s from public.hrm_sua_so where id = i4;
  if s.trang = 'da_lam' and not s.co_san and s.loi like '%đã bù giờ%' then ok := ok || 'c2 Chủ huỷ lúc máy làm mà máy đã lưu: giữ đã làm, ghi rõ'::text; else bad := bad || ('c2: ' || to_jsonb(s)::text)::text; end if;
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vh), null, false, null);
  select id into i5 from public.hrm_sua_so where tu = tw::date and k = vh ->> 'k' and trang = 'cho';
  perform public.app_hrm_may_bat(i5, mA);
  perform public.app_hrm_so_hoan(i5);
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vh), null, false, null);   -- Chủ đồng ý lại → dòng chờ mới cùng khoá
  select id into i6 from public.hrm_sua_so where tu = tw::date and k = vh ->> 'k' and trang = 'cho';
  msg := null; begin perform public.app_hrm_may_ket(i5, true, null, mA); exception when others then msg := sqlerrm; end;
  if msg is null and (select trang from public.hrm_sua_so where id = i5) = 'huy' and (select loi from public.hrm_sua_so where id = i5) like '%đã bù giờ%' and (select trang from public.hrm_sua_so where id = i6) = 'cho'
  then ok := ok || 'c3 huỷ lúc máy làm mà đã có dòng chờ mới cùng khoá: dòng cũ giữ huỷ (ghi rõ), dòng mới chờ'::text; else bad := bad || ('c3: ' || coalesce(msg, to_jsonb((select x from public.hrm_sua_so x where x.id = i5))::text))::text; end if;
  perform public.app_hrm_may_bat(i6, mA);
  perform public.app_hrm_may_bat(i6, mA);   -- lần thử thứ hai: "có sẵn" = máy đã lưu ở lần trước rồi đứt
  perform public.app_hrm_may_ket(i6, true, 'co_san', mA);
  select * into s from public.hrm_sua_so where id = i6;
  if s.trang = 'da_lam' and not s.co_san and s.loi is null then ok := ok || 'c4 "có sẵn" ở lần thử sau: máy đã lưu lần trước → đã làm, không có sẵn'::text; else bad := bad || ('c4: ' || to_jsonb(s)::text)::text; end if;

  -- (d) quyền: cột mới không mở cho web
  if not has_column_privilege('authenticated', 'public.hrm_sua_so', 'gio', 'select') and not has_column_privilege('anon', 'public.hrm_sua_so', 'gio', 'select')
  then ok := ok || 'd1 cột gio không mở cho web'::text; else bad := bad || 'd1 quyền cột gio'::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
