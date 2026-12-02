-- 262: Bỏ phạt quá hạn tháng 11, chỉ tính phạt từ tháng 12/2026 (anh Tiến 02/12/2026: "xoá việc phạt quá hạn tháng 11, bắt đầu tính từ tháng 12").
-- 1) Chốt chặn: không ghi lượt phạt nào có hạn trước 01/12/2026 (mọi nguồn: việc phân công, giao việc, nội quy, cam kết).
-- 2) Xoá các lượt phạt ĐANG CHỜ xác nhận có hạn trước 01/12/2026 (chưa trừ tiền ai). Lượt đã xác nhận / bỏ qua thì giữ nguyên.
-- Chạy lại nhiều lần không sao.

create or replace function public.app__pc_pen_tu_t12() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if coalesce(new.due_at, '') < '2026-12-01' then return null; end if;   -- hạn trước 01/12 → không ghi
  return new;
end $f$;
revoke all on function public.app__pc_pen_tu_t12() from public, anon, authenticated;

drop trigger if exists pc_pen_tu_t12 on public.pc_penalties;
create trigger pc_pen_tu_t12 before insert on public.pc_penalties for each row execute function public.app__pc_pen_tu_t12();

delete from public.pc_penalties where status = 'cho' and coalesce(due_at, '') < '2026-12-01';

insert into public.app_migrations(file) values ('262_phat_tu_thang_12.sql') on conflict (file) do nothing;
