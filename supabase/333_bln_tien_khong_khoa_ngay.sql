-- 333 — Chốt lương theo ngày, sửa sau rà soát (22/12): tiền đối soát ca KHÔNG khoá theo ngày đã chốt lương.
-- Bản thiết kế 2026-12-18 (mục khoá): "Không khoá: tiền đối soát ca (vùng khoá 1)". Tệp 327 cho app__luong_chan chặn cả ngày đã chốt,
-- mà hai cửa dưới đây dùng app__luong_chan → sau Chốt ngày:
--   · trigger app__luong_khoa_am_trg (bảng shift_shortfalls): trừ lương thiếu tiền khi đối soát ca (app_gap_tl, app_ca_result_set),
--     nợ khách chuyển trừ lương (app_cn_tl), thiếu quỹ cuối tháng chia quản lý (app__fin_lech_ghi — ghi vào ca cuối tháng) và gỡ khi mở lại tháng;
--   · app__no_tl_need: trừ lương nợ khách hàng của ca.
-- → bị chặn "Ngày … đã chốt lương" dù tiền đối soát ca phải sửa được tới Chốt tháng. Sửa: hai cửa này chỉ xét Chốt tháng (như trước tệp 327).
-- Trừ âm tiền ghi sau Chốt ngày không nằm trong số lúc chốt của ngày — so ở Cuối tháng bước 7 như khoản ngoài ca (web: bln_ngay_tinh.js khoanDong).
-- Vùng khoá 1 + 2: chỉ đổi cửa khoá về như cũ, KHÔNG đổi số tiền, không đổi quyền. Chạy lại nhiều lần không sao.

-- cửa khoá chỉ theo tháng (phần đầu của app__luong_chan, trước khi tệp 327 thêm khoá ngày)
create or replace function public.app__luong_chan_thang(p_date text) returns void
 language plpgsql stable security definer set search_path to 'public' as $$
begin
  if p_date is null then return; end if;
  if not public.app__thang_open(p_date) then
    raise exception 'Tháng % đã chốt bảng công. Chủ bấm Mở lại ở Chốt tháng › Đối soát lương HRM rồi mới sửa được.', right(left(p_date, 7), 2) || '/' || left(p_date, 4);
  end if;
end $$;
revoke all on function public.app__luong_chan_thang(text) from public, anon, authenticated;

-- shift_shortfalls: như bản đang chạy (tệp 238), chỉ đổi app__luong_chan → app__luong_chan_thang
create or replace function public.app__luong_khoa_am_trg() returns trigger
 language plpgsql security definer set search_path to 'public' as $function$
declare o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; x text;
begin
  if TG_OP = 'UPDATE' and o - 'seen_at' - 'reply' - 'reply_at' = n - 'seen_at' - 'reply' - 'reply_at' then return NEW; end if;
  foreach x in array array[o ->> 'report_id', n ->> 'report_id'] loop
    if x is not null then perform public.app__luong_chan_thang((select r.work_date from public.shift_reports r where r.id = x::bigint)); end if;
  end loop;
  if TG_OP = 'DELETE' then return OLD; end if; return NEW;
end $function$;
revoke all on function public.app__luong_khoa_am_trg() from public, anon, authenticated;

-- trừ lương nợ khách hàng: như bản đang chạy (tệp 311), chỉ đổi app__luong_chan → app__luong_chan_thang
create or replace function public.app__no_tl_need(p_debt bigint) returns public.shift_reports
 language plpgsql stable security definer set search_path to 'public' as $function$
declare d public.shift_debts; g public.shift_reports; r public.shift_reports; a public.accounts := public.app_account();
begin
  select * into d from public.shift_debts where id = p_debt;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or public.app__gap_role(d.branch_id) is null then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này được làm.'; end if;
  select * into g from public.shift_reports where id = public.app__no_goc(p_debt);
  if coalesce(d.grp, 'khach') <> 'khach' or g.id is null or g.status <> 'hoan_thanh' or d.gap_report is not null or d.mv_report is not null or d.from_loan is not null then
    raise exception 'Chỉ trừ lương được nợ khách hàng phát sinh trong ca.'; end if;
  if public.app__fin_locked(g.branch_id, g.work_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại tháng rồi mới làm được.', right(left(g.work_date, 7), 2) || '/' || left(g.work_date, 4); end if;
  select * into r from public.shift_reports where id = public.app__no_chiu(p_debt);
  if r.id is null then r := g; end if;
  if r.id <> g.id then
    if r.status <> 'hoan_thanh' then
      raise exception '% đang chịu khoản nợ này (nhận lúc mở ca: khách còn ngồi) nhưng chưa gửi phiếu chốt ca — chờ ca đó gửi phiếu rồi mới trừ lương.', public.app__ca_mo_nhan_ca(r.id); end if;
    if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại tháng rồi mới làm được.', right(left(r.work_date, 7), 2) || '/' || left(r.work_date, 4); end if;
  end if;
  perform public.app__luong_chan_thang(r.work_date);
  return r;
end $function$;
revoke all on function public.app__no_tl_need(bigint) from public, anon, authenticated;

insert into public.app_migrations(file) values ('333_bln_tien_khong_khoa_ngay.sql') on conflict (file) do nothing;
