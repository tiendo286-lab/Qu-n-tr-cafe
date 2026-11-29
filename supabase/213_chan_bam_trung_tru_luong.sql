-- 213: chặn bấm trùng khi ghi "Trừ lương" cho ca thiếu tiền, kèm ghép ca và gán nợ khách trả (anh Tiến chốt 29/11/2026).
-- Lỗi gặp: 23/11 có 2 ca bị ghi đôi khoản trừ lương trong cùng một giây —
--   LHP ca Chiều 04/11 (phiếu 68, chuyển khoản thiếu 64.000): 2 người, mỗi người 32.000 nhưng ghi 2 lần;
--   LL ca Chiều 05/11 (phiếu 111, chuyển khoản thiếu 40.000): 1 người 40.000 ghi 2 lần. Tổng trừ thừa 104.000.
-- Gốc rễ (giống tệp 208): app_gap_tl xem "ca còn thiếu bao nhiêu" rồi mới ghi, nhưng không giữ khoá dòng phiếu ca;
--   2 lần bấm tới cùng lúc đều thấy "còn thiếu" nên cả 2 đều ghi.
-- Sửa: (1) app_gap_tl, app_gap_match, app_stc_gap_debt khoá dòng phiếu ca (FOR UPDATE) trước khi xem phần còn lại —
--          lần bấm sau phải chờ lần trước ghi xong, lúc đó phần còn lại đã hết nên bị từ chối.
--          Không đổi quyền, không đổi cách tính tiền.
--      (2) xoá 3 khoản trừ lương trùng (giữ mỗi người một khoản) — chỉ xoá khi dữ liệu đúng y như lúc tra 29/11.
-- Vá bằng thay chuỗi trên bản đang chạy (không chép lại cả hàm, tránh đè thay đổi khác). Chạy lại nhiều lần không sao.

do $$
declare d text; i int;
  fn  constant text[] := array['public.app_gap_tl(bigint, text, jsonb, text)',
                               'public.app_gap_match(bigint, bigint, text, bigint, text)',
                               'public.app_stc_gap_debt(bigint, text, bigint, bigint, text)'];
  cu  constant text[] := array['select * into r from public.shift_reports where id = p_report;',
                               'select * into rs from public.shift_reports where id = p_short; select * into ro from public.shift_reports where id = p_over;',
                               'r := public.app__stc_gap_need(p_report);'];
  -- ghép ca khoá 2 phiếu theo thứ tự mã (hai lượt ghép ngược chiều không kẹt nhau)
  moi constant text[] := array['select * into r from public.shift_reports where id = p_report for update;   -- tệp 213: chặn bấm trùng',
                               'perform 1 from public.shift_reports where id in (p_short, p_over) order by id for update;   -- tệp 213: chặn bấm trùng' || E'\n  '
                                 || 'select * into rs from public.shift_reports where id = p_short; select * into ro from public.shift_reports where id = p_over;',
                               'r := public.app__stc_gap_need(p_report);' || E'\n  '
                                 || 'perform 1 from public.shift_reports where id = p_report for update;   -- tệp 213: chặn bấm trùng'];
begin
  for i in 1 .. 3 loop
    d := pg_get_functiondef(fn[i]::regprocedure);
    if position('tệp 213: chặn bấm trùng' in d) > 0 then
      raise notice '213: % đã có khoá — bỏ qua', fn[i];
    elsif position(cu[i] in d) = 0 then
      raise exception '213: không thấy câu cần vá trong % — dừng, xem lại bản đang chạy', fn[i];
    else
      execute replace(d, cu[i], moi[i]);
    end if;
  end loop;
end $$;

-- (2) dữ liệu: bỏ 3 khoản trừ lương trùng. Giữ 109, 108 (khoản có phản hồi của nhân viên), 122; xoá 107, 110, 123.
do $$
declare ok boolean;
begin
  select count(*) = 6
     and array_agg(s.id order by s.id) = array[107, 108, 109, 110, 122, 123]::bigint[]
     and bool_and(s.item = 'chuyen_khoan' and s.status = 'tru_luong' and coalesce(s.auto_tru, false)
                  and s.status_note = 'Mặc định trừ lương (tab Âm tiền)' and s.created_at like '2026-11-23 %')
     and bool_and(s.amount = case when s.report_id = 68 then 32000 else 40000 end)
     and count(*) filter (where s.report_id = 68) = 4 and count(distinct s.employee_id) filter (where s.report_id = 68) = 2
     and count(*) filter (where s.report_id = 111) = 2 and count(distinct s.employee_id) filter (where s.report_id = 111) = 1
     and (select count(distinct x.employee_id) from public.shift_shortfalls x where x.id in (107, 109)) = 1
     and (select count(distinct x.employee_id) from public.shift_shortfalls x where x.id in (108, 110)) = 1
     and bool_and(s.reply is null) filter (where s.id in (107, 110, 123))
    into ok
    from public.shift_shortfalls s
   where s.report_id in (68, 111) and s.item = 'chuyen_khoan' and s.status <> 'huy';
  if not coalesce(ok, false) then
    raise notice '213: khoản trừ lương của phiếu 68 / 111 không còn đúng như lúc tra — không xoá gì';
    return;
  end if;
  if (select count(*) from public.shift_reports r
       where (r.id = 68 and r.work_date = '2026-11-04' and r.shift = 'Chiều') or (r.id = 111 and r.work_date = '2026-11-05' and r.shift = 'Chiều')) <> 2 then
    raise notice '213: phiếu 68 / 111 không phải ca Chiều 04/11 và ca Chiều 05/11 — không xoá gì';
    return;
  end if;
  delete from public.shift_shortfalls where id in (107, 110, 123);
  -- ghi thẳng nhật ký (app_log bỏ qua khi không có người đăng nhập — tệp này chạy bằng quyền quản trị)
  insert into public.audit_log(action, detail) values ('am_tien_bo_trung_213', 'bo 3 khoan tru luong trung: shift_shortfalls 107, 110 (report 68, 32000 moi khoan), 123 (report 111, 40000)');
end $$;

insert into public.app_migrations(file) values ('213_chan_bam_trung_tru_luong.sql') on conflict (file) do nothing;
