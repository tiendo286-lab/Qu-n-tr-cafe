-- 359 — Dọn sổ nhật ký việc tự chạy (anh Tiến chọn 24/12/2026: "Giữ 30 ngày gần nhất"; điểm 1 của Canh gác, tệp 347).
--  cron.job_run_details ghi mỗi lần chạy của mọi việc tự chạy, không bao giờ tự xoá (23/12: ~104.000 dòng, 17 MB, từ 10/11).
--  Thêm việc tự chạy 'don-so-viec-tu-chay' mỗi đêm 03:40 giờ VN (20:40 giờ máy chủ): xoá nhật ký bắt đầu cách đây quá 30 ngày.
--  Chỉ là nhật ký kỹ thuật — không đụng dữ liệu quán. Canh gác 07:07 (app__canh_gac_cron_xem) chỉ đọc lần chạy cuối + lỗi trong 24 giờ, không cần nhật ký cũ.
--  Chạy lại nhiều lần không sao (cron.schedule cùng tên thì cập nhật việc cũ, không tạo thêm).

create or replace function public.app__don_so_cron()
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare n integer;
begin
  if to_regclass('cron.job_run_details') is null then return 0; end if;
  delete from cron.job_run_details where start_time < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $function$;
revoke all on function public.app__don_so_cron() from public, anon, authenticated;

do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is not null then
    perform cron.schedule('don-so-viec-tu-chay', '40 20 * * *', 'select public.app__don_so_cron()');
  end if;
end $$;

insert into public.app_migrations(file) values ('359_don_so_viec_tu_chay.sql') on conflict (file) do nothing;
