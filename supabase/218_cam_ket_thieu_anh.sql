-- 218: Kế toán phải tải ảnh bản cam kết của MỌI người ký giấy; người ký trên web không cần ảnh (anh Tiến chốt 30/11/2026).
-- Thêm vào app_today_me (phần theo dõi của Kế toán / người quản lý nhân viên) số người đang làm đã ký GIẤY mà chưa có ảnh
-- → Việc hôm nay hiện "Tải ảnh bản cam kết". Chỉ vá bản đang chạy bằng thay chuỗi; không đổi phần khác. Chạy lại nhiều lần không sao.
do $$
declare d text; o text; n text;
begin
  d := pg_get_functiondef('public.app_today_me()'::regprocedure);
  if position('''photo'', (select count(*)' in d) > 0 then return; end if;
  o := 'follow := jsonb_build_object(';
  n := o || $a$'photo', (select count(*) from public.employees e join public.employee_commitments c on c.employee_id = e.id
        where e.status = 'Đang làm' and c.status = 'da_ky_nop' and coalesce(c.via, 'giay') <> 'web' and c.photo_path is null),$a$;
  if position(o in d) = 0 then raise exception '218: không tìm thấy phần follow trong app_today_me'; end if;
  d := replace(d, o, n);
  execute d;
end $$;

insert into public.app_migrations(file) values ('218_cam_ket_thieu_anh.sql') on conflict (file) do nothing;
