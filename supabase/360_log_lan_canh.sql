-- 360 — Trang LOG › Tổng quan hiện "Lần canh việc tự chạy gần nhất" (anh Tiến chọn 24/12/2026: "Hiện ở trang LOG"; điểm "ai canh người canh" của Canh gác, tệp 347).
--  Nếu chính bộ hẹn giờ của máy chủ chết thì việc canh 07:07 cũng không chạy → web tự tô đỏ khi quá 26 giờ chưa canh / lần canh lỗi / việc canh bị tắt.
--  app_sys_overview trả thêm 'canh' = {co_viec, luc (giờ VN), trang_thai, gio (số giờ từ lần canh)}. Chỉ Chủ hệ thống xem (như cũ). Chạy lại nhiều lần không sao.

do $$
declare cur text := (select md5(prosrc) from pg_proc where oid = 'public.app_sys_overview'::regproc);
begin
  if cur <> '681c09bf48f23bf9d0acfc84a90cd04f' and not exists (select 1 from public.app_migrations where file = '360_log_lan_canh.sql') then
    raise exception 'Tệp 360 dừng: app_sys_overview trên máy chủ đã khác bản lúc soạn (md5 %) — ghép lại thay đổi trước khi chạy.', cur;
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.app_sys_overview()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare st jsonb; v jsonb; cg jsonb;
begin
  if not public.app_can('phan_quyen') then raise exception 'Chỉ Chủ hệ thống vào được.'; end if;
  select coalesce(jsonb_object_agg(bucket_id, jsonb_build_object('bytes', b, 'files', n)), '{}') into st
    from (select bucket_id, sum(coalesce((metadata ->> 'size')::bigint, 0)) b, count(*) n from storage.objects group by bucket_id) x;
  select to_jsonb(r) into v from public.app_releases r order by r.version desc limit 1;
  -- tệp 360: lần canh việc tự chạy gần nhất (tệp 347, mỗi sáng 07:07) — web: quá 26 giờ hoặc lỗi thì đỏ (anh Tiến chọn 24/12 "Hiện ở trang LOG")
  if to_regclass('cron.job_run_details') is not null then
    select jsonb_build_object('co_viec', exists (select 1 from cron.job j where j.jobname = 'canh-viec-tu-chay' and j.active),
             'luc', to_char(x.start_time at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI'), 'trang_thai', x.status,
             'gio', round((extract(epoch from (now() - x.start_time)) / 3600)::numeric, 1)) into cg
      from (select 1) z left join lateral (select r.start_time, r.status from cron.job_run_details r join cron.job j on j.jobid = r.jobid
                                            where j.jobname = 'canh-viec-tu-chay' order by r.start_time desc limit 1) x on true;
  end if;
  return jsonb_build_object(
    'plan', 'Free',
    'db_bytes', pg_database_size(current_database()), 'db_limit', 500 * 1024 * 1024,
    'storage', st, 'storage_bytes', (select coalesce(sum((x ->> 'bytes')::bigint), 0) from jsonb_each(st) e(k, x)), 'storage_limit', 1024 * 1024 * 1024,
    'ram', null, 'egress', null,
    'current', v,
    'canh', cg,
    'now', public.vn_now_text());
end $function$;

insert into public.app_migrations(file) values ('360_log_lan_canh.sql') on conflict (file) do nothing;
