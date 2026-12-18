-- Bài thử tệp 317 (máy gỡ lịch HRM khi HRM tự phạt mà web không phạt — anh Tiến chốt 17/12/2026). TỰ HOÀN TÁC.
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hrm_go_lich_317_cuc_bo.sql   → đọc dòng "REPORT>> ĐẠT …"
-- Tuần giả 03/03/2025 (ngày 05/03), nhân viên giả: A nghỉ tự tìm (ca đã duyệt), C nhờ quản lý tìm, D bỏ ca (có phạt), E nghỉ ca chưa duyệt,
-- Q / R làm ở HS mà HRM có lịch ở LHP (đổi quán), Z web không ghi gì.
DO $test$
declare chu public.accounts; br bigint; br2 bigint; ea bigint; eb bigint; ec bigint; ed bigint; ee bigint; eq bigint; er bigint; ez bigint;
  r1 bigint; r2 bigint; r3 bigint; c1 bigint; c2 bigint; c3 bigint; c4 bigint; ig bigint; ic bigint; iq bigint; ir bigint; i5 bigint; i6 bigint;
  tw text := '2025-03-03'; nd text := '2025-03-05'; ok text[] := '{}'; bad text[] := '{}'; msg text; s public.hrm_sua_so; viec jsonb;
  dat text := 'DAT_' || substr(md5(random()::text), 1, 5); mA text := 'mayA' || substr(md5(random()::text), 1, 10);
  h1 jsonb := '[{"ca":"Ca Sáng","caGio":"06:45 - 12:30"}]'; h2 jsonb := '[{"ca":"Ca tối","caGio":"17:30 - 23:00"}]';
  vg jsonb; vc jsonb; vt jsonb; vq jsonb; vr jsonb;
begin
  select * into chu from public.accounts where system_role = 'chu' and locked = 0 and auth_user_id is not null order by id limit 1;
  if chu.id is null then raise exception 'REPORT>> THIẾU tài khoản Chủ'; end if;
  if exists (select 1 from public.luong_chot where month = '2025-03') or exists (select 1 from public.hrm_tuan where tu = tw::date) then raise exception 'REPORT>> tuần giả đã có dữ liệu'; end if;
  delete from public.hrm_may_giu;   -- máy thật đang giữ lượt: bỏ trong giao dịch thử (tự hoàn tác)
  select id into br from public.branches where code = 'LHP';
  select id into br2 from public.branches where code = 'HS';
  insert into public.employees(code, name, rank) values (dat || 'A', 'Thử A', '1') returning id into ea;
  insert into public.employees(code, name, rank) values (dat || 'B', 'Thử B', '1') returning id into eb;
  insert into public.employees(code, name, rank) values (dat || 'C', 'Thử C', '1') returning id into ec;
  insert into public.employees(code, name, rank) values (dat || 'D', 'Thử D', '1') returning id into ed;
  insert into public.employees(code, name, rank) values (dat || 'E', 'Thử E', '1') returning id into ee;
  insert into public.employees(code, name, rank) values (dat || 'Q', 'Thử Q', '1') returning id into eq;
  insert into public.employees(code, name, rank) values (dat || 'R', 'Thử R', '1') returning id into er;
  insert into public.employees(code, name, rank) values (dat || 'Z', 'Thử Z', '1') returning id into ez;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Tối', 'hoan_thanh', chu.id) returning id into r1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br, nd, 'Sáng', 'hoan_thanh', chu.id) returning id into r2;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (br2, nd, 'Chiều', 'hoan_thanh', chu.id) returning id into r3;
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out) values (r1, eb, 'lich', 1, '17:30', '23:00');
  insert into public.shift_report_staff(report_id, employee_id, source, worked, time_in, time_out)
    select r3, e, 'lich', 1, '12:30', '17:30' from unnest(array[eq, er]) e;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, fine) values (r1, ea, 'tu_tim', eb, 5.5, false, 0) returning id into c1;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, fine) values (r1, ec, 'nho_ql', null, 5.5, false, 0) returning id into c2;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, fine) values (r1, ed, 'bo_ca', null, 5.5, false, 200000) returning id into c3;
  insert into public.shift_covers(report_id, absent_id, reason, helper_id, hours, x2, fine) values (r2, ee, 'tu_tim', null, 5.75, false, 0) returning id into c4;
  insert into public.shift_cover_reviews(report_id, ok_by, ok_at) values (r1, chu.id, public.vn_now_text());
  perform set_config('request.jwt.claim.sub', chu.auth_user_id::text, true);
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (tw::date, public.vn_now_text(), chu.id, true);
  vg := jsonb_build_object('k', 'go:' || c1, 'loai', 'lich', 'nguon', 'go', 'e', ea, 'ma', 'T1', 'ten', 'Thử A', 'd', nd, 'ca', 'Tối', 'cs', 'LHP', 'tien', 200000, 'gc', 'gỡ lịch thử');
  vc := vg || jsonb_build_object('k', 'go:' || c2, 'e', ec, 'ma', 'T3', 'ten', 'Thử C');
  vt := jsonb_build_object('k', 'tru:' || c2, 'loai', 'tru', 'nguon', 'tru', 'e', ec, 'ma', 'T3', 'ten', 'Thử C', 'd', nd, 'ca', 'Tối', 'cs', 'LHP', 'tien', 100000, 'gc', 'trừ thử');
  vq := jsonb_build_object('k', 'gq:' || eq || ':20250305:LHP', 'loai', 'lich', 'nguon', 'gq', 'e', eq, 'ma', 'TQ', 'ten', 'Thử Q', 'd', nd, 'ca', '', 'cs', 'LHP', 'tien', 200000, 'gc', 'gỡ mọi lịch thử');
  vr := vq || jsonb_build_object('k', 'gq:' || er || ':20250305:LHP', 'e', er, 'ma', 'TR', 'ten', 'Thử R', 'tien', 400000);

  -- (a) Đồng ý việc gỡ lịch: nghỉ đã duyệt không phạt (go), nhờ quản lý tìm (go + trừ), đổi quán (gq, ca rỗng, tiền tròn 200.000đ)
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg, vc, vt, vq, vr), null, false, null);
  select id into ig from public.hrm_sua_so where tu = tw::date and k = vg ->> 'k';
  select id into ic from public.hrm_sua_so where tu = tw::date and k = vc ->> 'k';
  select id into iq from public.hrm_sua_so where tu = tw::date and k = vq ->> 'k';
  select id into ir from public.hrm_sua_so where tu = tw::date and k = vr ->> 'k';
  if (select count(*) from public.hrm_sua_so where tu = tw::date and trang = 'cho') = 5
     and (select loai = 'lich' and nguon = 'go' and ca = 'Tối' and tien = 200000 and go is null from public.hrm_sua_so where id = ig)
     and (select loai = 'lich' and nguon = 'gq' and coalesce(ca, '') = '' and tien = 200000 from public.hrm_sua_so where id = iq)
     and (select tien = 400000 from public.hrm_sua_so where id = ir)
  then ok := ok || 'a1 nhận 4 việc gỡ lịch (go nghỉ đã duyệt, go nhờ QL kèm trừ, gq đổi quán ca rỗng) + 1 việc trừ'::text;
  else bad := bad || ('a1: ' || coalesce((select jsonb_agg(to_jsonb(z) - 'gc')::text from public.hrm_sua_so z where z.tu = tw::date), 'không có dòng'))::text; end if;

  -- (b) từ chối: phạt có thật, chưa duyệt, sai người / ca / quán; đổi quán mà web không ghi gì / có ca ở quán đó / tiền lẻ / sai khoá; phiếu cộng chênh cũ
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || jsonb_build_object('k', 'go:' || c3, 'e', ed)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b1 bỏ ca có phạt → không gỡ'::text; else bad := bad || ('b1: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || jsonb_build_object('k', 'go:' || c4, 'e', ee, 'ca', 'Sáng')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b2 ca chưa duyệt → không gỡ'::text; else bad := bad || ('b2: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || jsonb_build_object('k', 'go:' || c1 || '', 'e', eb)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b3 sai người'::text; else bad := bad || ('b3: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || '{"ca":"Sáng"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b4 sai ca'::text; else bad := bad || ('b4: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || '{"cs":"HS"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b5 sai quán'::text; else bad := bad || ('b5: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vg || '{"tien":100000}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b6 gỡ một ca phải đúng 200.000đ'::text; else bad := bad || ('b6: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('k', 'gq:' || ez || ':20250305:LHP', 'e', ez)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b7 đổi quán mà web không ghi người này ở quán nào → không gỡ (kiểu B)'::text; else bad := bad || ('b7: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('k', 'gq:' || eq || ':20250305:HS', 'cs', 'HS')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b8 có ca web ở chính quán đó → không gỡ'::text; else bad := bad || ('b8: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('k', 'gq:' || ea || ':20250305:HS', 'e', ea, 'cs', 'HS')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg is null and exists (select 1 from public.hrm_sua_so where tu = tw::date and k = 'gq:' || ea || ':20250305:HS' and trang = 'cho') then ok := ok || 'b8b người nghỉ ở LHP mà HRM phạt ở HS (web không ghi gì ở HS) → nhận gỡ mọi lịch ở HS'::text;
  else bad := bad || ('b8b: ' || coalesce(msg, 'không có dòng'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('k', 'gq:' || ea || ':20250305:LHP', 'e', ea)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không khớp%' then ok := ok || 'b8c có dòng nghỉ ở chính quán đó → không gỡ mọi lịch (việc gỡ một ca lo)'::text; else bad := bad || ('b8c: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || '{"tien":300000}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b9 tiền không tròn 200.000đ'::text; else bad := bad || ('b9: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('e', er)), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b10 người trong khoá khác người việc'::text; else bad := bad || ('b10: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || jsonb_build_object('k', 'gq:' || eq || ':20250306:LHP')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b11 ngày trong khoá khác ngày việc'::text; else bad := bad || ('b11: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vq || '{"ca":"Sáng"}'), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b12 gỡ mọi lịch không có ca'::text; else bad := bad || ('b12: ' || coalesce(msg, 'nhận'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vt || jsonb_build_object('k', 'bu:' || c2, 'loai', 'cong', 'nguon', 'bu')), null, false, null); exception when others then msg := sqlerrm; end;
  if msg like '%không hợp lệ%' then ok := ok || 'b13 không nhận phiếu cộng chênh (bu) mới'::text; else bad := bad || ('b13: ' || coalesce(msg, 'nhận'))::text; end if;

  -- (c) máy: gỡ lịch mà HRM không có lịch (lần thử đầu) → có sẵn; Hoàn lại → đã hoàn lại, máy không thêm lại
  viec := public.app_hrm_may_viec(mA);
  perform public.app_hrm_may_bat(ig, mA);
  perform public.app_hrm_may_ket(ig, true, 'co_san', mA);
  select * into s from public.hrm_sua_so where id = ig;
  if s.trang = 'da_lam' and s.co_san and s.loi = 'HRM không có lịch này — máy không gỡ' then ok := ok || 'c1 gỡ lịch mà HRM không có → "HRM không có lịch này — máy không gỡ"'::text;
  else bad := bad || ('c1: ' || s.trang || ' ' || coalesce(s.loi, '-'))::text; end if;
  perform public.app_hrm_so_hoan(ig);
  select * into s from public.hrm_sua_so where id = ig;
  if s.trang = 'da_hoan' and s.loi = 'HRM không có lịch lúc gỡ — máy không thêm lại' then ok := ok || 'c2 Hoàn lại việc có sẵn → đã hoàn lại, máy không thêm lại'::text;
  else bad := bad || ('c2: ' || s.trang || ' ' || coalesce(s.loi, '-'))::text; end if;
  -- lần thử thứ hai mà "có sẵn" = lượt trước đã gỡ rồi đứt → đã làm bình thường; Hoàn lại (qua Đồng ý) → chờ máy thêm lại
  perform public.app_hrm_may_bat(ic, mA);
  perform public.app_hrm_may_bat(ic, mA);
  perform public.app_hrm_may_ket(ic, true, 'co_san', mA);
  select * into s from public.hrm_sua_so where id = ic;
  if s.trang = 'da_lam' and not s.co_san and s.loi is null then ok := ok || 'c3 "có sẵn" ở lần thử thứ hai = đã gỡ'::text; else bad := bad || ('c3: ' || s.trang || ' ' || s.co_san || ' ' || coalesce(s.loi, '-'))::text; end if;
  perform public.app_hrm_so_dong_y(tw, null, array[ic], false, null);
  select * into s from public.hrm_sua_so where id = ic;
  if s.trang = 'cho_xoa' then ok := ok || 'c4 Hoàn lại việc gỡ đã làm → chờ máy thêm lại'::text; else bad := bad || ('c4: ' || s.trang)::text; end if;

  -- (d) đổi quán: lỗi giữa chừng ghi hàng đã gỡ (bỏ hàng thiếu giờ); anh tích làm lại → không làm lại (rà soát cuối I3); Hoàn lại → chờ máy thêm lại đúng hàng đã gỡ
  perform public.app_hrm_may_bat(iq, mA);
  perform public.app_hrm_may_ket(iq, false, 'Mã TQ đã chấm công ca này trên HRM — không gỡ được.', mA, h1 || '[{"ca":"Ca rác"}, "x"]'::jsonb);
  select * into s from public.hrm_sua_so where id = iq;
  if s.trang = 'loi' and s.go = h1 then ok := ok || 'd1 lỗi giữa chừng → ghi lỗi + hàng đã gỡ (bỏ hàng thiếu giờ)'::text; else bad := bad || ('d1: ' || s.trang || ' ' || coalesce(s.go::text, '-'))::text; end if;
  msg := null; begin perform public.app_hrm_so_dong_y(tw, null, null, false, array[iq]); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where id = iq;
  if msg like '%gỡ một phần rồi lỗi%' and s.trang = 'loi' and s.go = h1 then ok := ok || 'd2 anh tích làm lại việc gỡ dở → báo rõ, không làm lại'::text;
  else bad := bad || ('d2: ' || coalesce(msg, s.trang))::text; end if;
  msg := null; begin perform public.app_hrm_so_hoan(iq); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where id = iq;
  if msg is null and s.trang = 'cho_xoa' then ok := ok || 'd3 Hoàn lại đổi quán → chờ máy thêm lại'::text; else bad := bad || ('d3: ' || coalesce(msg, s.trang))::text; end if;
  viec := public.app_hrm_may_viec(mA);
  if exists (select 1 from jsonb_array_elements(viec -> 'xoa') e where (e ->> 'id')::bigint = iq and case when jsonb_typeof(e -> 'go') = 'array' then jsonb_array_length(e -> 'go') end = 1) then ok := ok || 'd4 máy nhận việc thêm lại kèm đúng hàng đã gỡ'::text;
  else bad := bad || ('d4: ' || coalesce((viec -> 'xoa')::text, '-'))::text; end if;
  perform public.app_hrm_may_ket(iq, true, null, mA, h1);
  select * into s from public.hrm_sua_so where id = iq;
  if s.trang = 'da_hoan' and s.go = h1 then ok := ok || 'd5 thêm lại xong → đã hoàn lại (giữ hàng đã gỡ để tra)'::text; else bad := bad || ('d5: ' || s.trang)::text; end if;

  -- (e) đổi quán lỗi trước khi gỡ hàng nào → Hoàn lại: không có gì để thêm lại
  perform public.app_hrm_may_bat(ir, mA);
  perform public.app_hrm_may_ket(ir, false, 'Lịch làm việc LHP có hàng ca không đọc được giờ ("Ca linh hoạt") — máy không gỡ lịch, anh xem.', mA, '[]'::jsonb);
  perform public.app_hrm_so_hoan(ir);
  select * into s from public.hrm_sua_so where id = ir;
  if s.trang = 'da_hoan' and s.loi like 'Máy không có hàng lịch đã gỡ%' then ok := ok || 'e1 chưa gỡ hàng nào → Hoàn lại xong ngay'::text; else bad := bad || ('e1: ' || s.trang || ' ' || coalesce(s.loi, '-'))::text; end if;

  -- (f) Chủ huỷ đúng lúc máy đang gỡ mọi lịch: máy gỡ xong → chờ thêm lại; máy gỡ một phần rồi lỗi → chờ thêm lại phần đã gỡ
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vr), null, false, null);
  select id into i5 from public.hrm_sua_so where tu = tw::date and k = vr ->> 'k' and trang = 'cho';
  perform public.app_hrm_may_bat(i5, mA);
  perform public.app_hrm_so_hoan(i5);
  perform public.app_hrm_may_ket(i5, true, null, mA, h1);
  select * into s from public.hrm_sua_so where id = i5;
  if s.trang = 'cho_xoa' and s.go = h1 and s.loi like '%sẽ thêm lại' then ok := ok || 'f1 huỷ lúc máy đang gỡ, máy gỡ xong → chờ máy thêm lại'::text; else bad := bad || ('f1: ' || s.trang || ' ' || coalesce(s.loi, '-'))::text; end if;
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vr), null, false, null);
  select id into i6 from public.hrm_sua_so where tu = tw::date and k = vr ->> 'k' and trang = 'cho';
  perform public.app_hrm_may_bat(i6, mA);
  perform public.app_hrm_so_hoan(i6);
  perform public.app_hrm_may_ket(i6, false, 'Mất mạng.', mA, h2);
  select * into s from public.hrm_sua_so where id = i6;
  if s.trang = 'cho_xoa' and s.go = h2 and s.loi like '%một phần%' then ok := ok || 'f2 huỷ lúc máy đang gỡ, máy gỡ một phần rồi lỗi → chờ máy thêm lại phần đã gỡ'::text; else bad := bad || ('f2: ' || s.trang || ' ' || coalesce(s.loi, '-'))::text; end if;
  -- web cũ gọi 4 tham số vẫn chạy (không trùng hàm)
  msg := null; begin perform public.app_hrm_may_ket(i6, true, null, mA); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where id = i6;
  if msg is null and s.trang = 'da_hoan' then ok := ok || 'f3 gọi 4 tham số (web cũ) vẫn chạy'::text; else bad := bad || ('f3: ' || coalesce(msg, s.trang))::text; end if;

  -- (g) việc gỡ mọi lịch đã gỡ một phần rồi lỗi (rà soát cuối I3): KHÔNG làm lại (tiền việc là quỹ phạt cũ, kẹt chỉ mục duy nhất) — chỉ Hoàn lại
  perform public.app_hrm_so_dong_y(tw, jsonb_build_array(vr), null, false, null);
  select id into i6 from public.hrm_sua_so where tu = tw::date and k = vr ->> 'k' and trang = 'cho';
  perform public.app_hrm_may_bat(i6, mA);
  perform public.app_hrm_may_ket(i6, false, 'Mất mạng.', mA, h1);
  msg := null; begin perform public.app_hrm_so_dong_y(tw, null, null, false, array[i6]); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where id = i6;
  if msg like '%gỡ một phần rồi lỗi%Hoàn lại%' and s.trang = 'loi' and s.go = h1 then ok := ok || 'g1 anh tích làm lại việc gỡ dở → báo rõ, giữ lỗi, chỉ Hoàn lại'::text; else bad := bad || ('g1: ' || coalesce(msg, s.trang))::text; end if;
  perform public.app_hrm_so_dong_y(tw, null, null, false, null);
  select * into s from public.hrm_sua_so where id = i6;
  if s.trang = 'loi' then ok := ok || 'g2 làm lại mọi việc lỗi (tự lập) bỏ qua việc gỡ dở'::text; else bad := bad || ('g2: ' || s.trang)::text; end if;
  msg := null; begin perform public.app_hrm_so_hoan(i6); exception when others then msg := sqlerrm; end;
  select * into s from public.hrm_sua_so where id = i6;
  if msg is null and s.trang = 'cho_xoa' and s.go = h1 then ok := ok || 'g3 Hoàn lại việc gỡ dở → máy thêm lại đúng hàng đã gỡ'::text; else bad := bad || ('g3: ' || coalesce(msg, s.trang))::text; end if;

  raise exception 'REPORT>> % %/% · đạt: % · hỏng: %', case when cardinality(bad) = 0 then 'ĐẠT' else 'HỎNG' end,
    cardinality(ok), cardinality(ok) + cardinality(bad), array_to_string(ok, ' | '), array_to_string(bad, ' | ');
end $test$;
