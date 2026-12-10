-- 301 — CHỐT BẢNG CÔNG THÁNG Ở ĐỐI SOÁT LƯƠNG HRM (anh Tiến chốt 10/12/2026: "Chuyển nút, bỏ tự khoá"). Chạy lại nhiều lần không sao. Đụng VÙNG KHOÁ 2 (lương).
-- Dùng lại khoá lương của tệp 237 (cửa chặn ở bảng giữ nguyên), chỉ đổi lúc nào tháng bị khoá:
--   · BỎ tự khoá sau ngày 5 tháng sau. Tháng chỉ khoá khi Chủ bấm "Chốt bảng công tháng" (bước ⑤ trang Đối soát lương HRM) = app_luong_khoa.
--   · "Mở lại" (chỉ Chủ, ghi lý do) = app_luong_mo, như cũ. Đã chốt rồi mở lại thì chốt lần sau chụp lại kết quả (như Khoá lại cũ).
--   · Tháng đã khoá = có trong luong_chot (bảng chụp kết quả lúc khoá) và không có trong luong_mo_khoa.
-- Trạng thái lúc chạy tệp giữ y nguyên: tháng đã tự khoá trước đây (đã có trong luong_chot) vẫn khoá; tháng Chủ đang mở vẫn mở; tháng chưa chụp vẫn mở.

-- Không còn tự chụp / tự khoá theo ngày (các trigger a_luong_chot vẫn gọi hàm này: nay không làm gì)
create or replace function public.app__luong_chot() returns void language plpgsql security definer set search_path to 'public' as $$
begin
  return;   -- tệp 301: bỏ tự khoá sau ngày 5 tháng sau; chụp kết quả lúc Chủ bấm Chốt bảng công tháng (app_luong_khoa)
end $$;

create or replace function public.app__cv_open(p_date text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select not exists (select 1 from public.luong_chot c where c.month = left(p_date, 7))   -- tệp 301: chưa chốt bảng công tháng
      or exists (select 1 from public.luong_mo_khoa k where k.month = left(p_date, 7))    -- đã chốt, Chủ đang mở lại
$$;

create or replace function public.app__luong_chan(p_date text) returns void language plpgsql stable security definer set search_path to 'public' as $$
begin
  if p_date is not null and not public.app__cv_open(p_date) then
    raise exception 'Tháng % đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.', right(left(p_date, 7), 2) || '/' || left(p_date, 4); end if;
end $$;

-- Chốt bảng công tháng (trước là "Khoá lại lương"): chỉ Chủ, chỉ tháng đã qua
create or replace function public.app_luong_khoa(p_month text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; k public.luong_mo_khoa;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ chốt bảng công tháng.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  if p_month >= to_char(public.vn_now(), 'YYYY-MM') then raise exception 'Chỉ chốt được tháng đã qua.'; end if;
  if not public.app__cv_open(p_month || '-01') then raise exception 'Tháng này đã chốt bảng công rồi — tải lại trang.'; end if;
  if exists (select 1 from public.luong_chot c where c.month = p_month) then   -- đã chốt, Chủ mở lại sửa → chụp lại kết quả rồi khoá
    perform public.app__luong_chot_ca(null, p_month, true);
    delete from public.luong_mo_khoa where month = p_month returning * into k;
    perform public.app_log('luong_khoa_lai', 'thang=' || p_month || ' mo_luc=' || coalesce(k.at, ''));
  else
    perform public.app__luong_chot_ca(null, p_month, false);
    insert into public.luong_chot(month) values (p_month) on conflict do nothing;
    perform public.app_log('bang_cong_chot', 'thang=' || p_month);
  end if;
end $$;

-- Mở lại (trước là "Mở khoá lương"): chỉ Chủ, ghi lý do
create or replace function public.app_luong_mo(p_month text, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; why text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ mở lại bảng công tháng đã chốt.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  if why is null then raise exception 'Ghi lý do mở lại.'; end if;
  if length(why) > 500 then raise exception 'Lý do quá dài.'; end if;
  if public.app__cv_open(p_month || '-01') then raise exception 'Tháng này chưa chốt bảng công nên không cần mở lại.'; end if;
  insert into public.luong_mo_khoa(month, reason, by_account, at) values (p_month, why, a.id, public.vn_now_text()) on conflict (month) do nothing;
  perform public.app_log('luong_mo_khoa', 'thang=' || p_month || ' ly_do=' || why);
end $$;

-- Bảng công: khoa.qua_han nay = "tháng đã chốt bảng công" (tên khoá giữ để web cũ không lỗi)
create or replace function pg_temp.va301(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '301: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '301: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;
select pg_temp.va301('public.app_bang_cong(text)'::regprocedure,
$a$'qua_han', to_char(public.vn_now(), 'YYYY-MM-DD') > to_char(f::date + interval '1 month' + interval '4 days', 'YYYY-MM-DD')$a$,
$a$'qua_han', exists (select 1 from public.luong_chot c where c.month = p_month) /* tệp 301: đã chốt bảng công */$a$,
'tệp 301: đã chốt bảng công');

insert into public.app_migrations(file) values ('301_chot_bang_cong_thang.sql') on conflict (file) do nothing;
