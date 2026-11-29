-- 220: Quản lý tổng duyệt nghỉ & làm thay (x2) NGANG QUYỀN Chủ (anh Tiến chốt 29/11/2026: "phần duyệt x2 này quản lý tổng và chủ ngang quyền nhau luôn").
-- Đổi: duyệt, sửa ca đã duyệt rồi duyệt lại — Chủ HOẶC Quản lý tổng. Quản lý cơ sở vẫn không duyệt được.
-- KHÔNG đổi: cách tính x2 / trừ giờ; quyền sửa tháng đã khoá (app__cv_open — vẫn chỉ Chủ); quyền phân loại (app__cv_classify_can).
-- Vá bằng thay chuỗi trên bản đang chạy (không chép lại cả hàm, tránh đè thay đổi khác). Chạy lại nhiều lần không sao.

create or replace function public.app__cv_approve_can() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select a.system_role in ('chu', 'ql_tong') and coalesce(a.locked, 0) = 0
                     from public.accounts a where a.id = (public.app_account()).id), false)
$$;
revoke all on function public.app__cv_approve_can() from public, anon, authenticated;

do $$
declare d text; i int; n int;
  fn  constant text[] := array['public.app_cv_approve(bigint, jsonb, text)', 'public.app_cv_get(bigint)',
                               'public.app_cv_save(bigint, jsonb)', 'public.app_cv_save_one(bigint, jsonb)'];
  cu  constant text[] := array[
    $q$if a.system_role <> 'chu' then raise exception 'Chỉ Chủ duyệt nghỉ / làm thay.'; end if;$q$,
    $q$'is_owner', a.system_role = 'chu',$q$,
    $q$for x in select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 loop$q$,
    $q$for x in select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 loop$q$];
  moi constant text[] := array[
    $q$if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'; end if;   -- tệp 220$q$,
    $q$'is_owner', public.app__cv_approve_can(),$q$,
    $q$for x in select id from public.accounts where system_role in ('chu', 'ql_tong') and coalesce(locked, 0) = 0 and id <> a.id loop   -- tệp 220$q$,
    $q$for x in select id from public.accounts where system_role in ('chu', 'ql_tong') and coalesce(locked, 0) = 0 and id <> a.id loop   -- tệp 220$q$];
  -- chữ trong thông báo (chỉ ở hai hàm lưu)
  chu_cu constant text := 'Quản lý tổng đã phân loại, Chủ duyệt thì phiếu mới hoàn thành đối soát.';
  chu_moi constant text := 'Quản lý tổng đã phân loại, Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát.';
begin
  for i in 1 .. 4 loop
    begin
      d := pg_get_functiondef(fn[i]::regprocedure);
    exception when undefined_function then
      raise exception '220: không thấy hàm % — dừng, xem lại chữ ký trên bản đang chạy', fn[i];
    end;
    if position(moi[i] in d) > 0 then
      raise notice '220: % đã vá — bỏ qua', fn[i];
    elsif position(cu[i] in d) = 0 then
      raise exception '220: không thấy câu cần vá trong % — dừng, xem lại bản đang chạy', fn[i];
    else
      n := (length(d) - length(replace(d, cu[i], ''))) / length(cu[i]);
      if n <> 1 then raise exception '220: câu cần vá xuất hiện % lần trong % — dừng', n, fn[i]; end if;
      execute replace(replace(d, cu[i], moi[i]), chu_cu, chu_moi);
    end if;
  end loop;
end $$;

insert into public.app_migrations(file) values ('220_x2_qlt_ngang_chu.sql') on conflict (file) do nothing;
