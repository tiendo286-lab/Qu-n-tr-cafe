-- 208: chặn bấm trùng khi ghi "Tiền dư → Thu khác" / "Âm tiền → Quán chịu" của ca (anh Tiến chốt 29/11/2026).
-- Lỗi gặp: LHP ca Tối 10/11 thừa chuyển khoản 100.000 nhưng có 3 phiếu Tiền dư 100.000 ghi cùng một giây (22/11 16:23:18)
--   → Thu khác và lãi tạm tính của LHP tháng 11 cao hơn thật 200.000.
-- Gốc rễ: app_gap_decide xem "còn bao nhiêu chưa xử lý" rồi mới ghi, nhưng không giữ khoá dòng phiếu ca;
--   3 lần bấm tới cùng lúc đều thấy "còn 100.000" nên cả 3 đều ghi.
-- Sửa: (1) app_gap_decide khoá dòng phiếu ca (FOR UPDATE) ngay từ đầu — lần bấm sau phải chờ lần trước ghi xong,
--          lúc đó phần còn lại đã về 0 nên bị từ chối ("Chỉ còn 0 chưa xử lý").
--      (2) xoá 2 phiếu trùng của ca trên (giữ 1 phiếu 100.000) — chỉ xoá khi dữ liệu đúng y như lúc tra 29/11.
-- Vá bằng thay chuỗi trên bản đang chạy (không chép lại cả hàm, tránh đè thay đổi khác). Chạy lại nhiều lần không sao.

do $$
declare d text; cu constant text := 'select * into r from public.shift_reports where id = p_report;';
        moi constant text := 'select * into r from public.shift_reports where id = p_report for update;   -- tệp 208: chặn bấm trùng';
begin
  d := pg_get_functiondef('public.app_gap_decide(bigint, text, text, bigint, text)'::regprocedure);
  if position('where id = p_report for update;' in d) > 0 then
    raise notice '208: app_gap_decide đã có khoá — bỏ qua';
  elsif position(cu in d) = 0 then
    raise exception '208: không thấy câu cần vá trong app_gap_decide — dừng, xem lại bản đang chạy';
  else
    execute replace(d, cu, moi);
  end if;
end $$;

-- (2) dữ liệu: ca LHP Tối 10/11 (phiếu 146) — 3 phiếu Tiền dư chuyển khoản 100.000 giống hệt, số thừa thật 100.000 → bỏ 2 phiếu sau.
do $$
declare ids bigint[]; fes bigint[]; n int;
begin
  select array_agg(g.id order by g.id), array_agg(g.fin_entry_id order by g.id), count(*)
    into ids, fes, n
    from public.gap_decisions g
   where g.report_id = 146 and g.item = 'chuyen_khoan' and g.kind = 'thu_khac' and g.amount = 100000
     and g.created_at::text like '2026-11-22 16:23:18%' and coalesce(g.auto, false) = false;
  if coalesce(n, 0) <> 3 or ids <> array[56, 57, 58]::bigint[] or fes <> array[55, 56, 57]::bigint[] then
    raise notice '208: dữ liệu ca 146 không còn đúng 3 phiếu trùng (thấy %) — không xoá gì', coalesce(n, 0);
    return;
  end if;
  if not exists (select 1 from public.shift_reports r where r.id = 146 and r.branch_id = 1 and r.work_date = '2026-11-10' and r.shift = 'Tối') then
    raise notice '208: phiếu 146 không phải LHP Tối 10/11 — không xoá gì';
    return;
  end if;
  delete from public.gap_decisions where id in (57, 58);
  delete from public.fin_entries where id in (56, 57) and kind = 'thu' and amount = 100000 and branch_id = 1 and entry_date = '2026-11-10';
  -- ghi thẳng nhật ký (app_log bỏ qua khi không có người đăng nhập — tệp này chạy bằng quyền quản trị)
  insert into public.audit_log(action, detail) values ('am_tien_bo_trung_208', 'report=146 chuyen_khoan bo 2 phieu trung 100000 (gap_decisions 57, 58; fin_entries 56, 57)');
end $$;

insert into public.app_migrations(file) values ('208_chan_bam_trung_tien_du.sql') on conflict (file) do nothing;
