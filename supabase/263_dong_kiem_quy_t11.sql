-- 263: Đóng 10 việc Kiểm quỹ tháng 11 còn dở (tuần 16/11 và 23/11, 5 cơ sở, chưa giao ai) — anh Tiến 02/12/2026: "Đóng luôn 10 việc".
-- Đi kèm tệp 262 (chỉ tính phạt từ tháng 12). Kiểm quỹ tính lại từ tuần 30/11: dời "từ ngày" của lịch Kiểm quỹ sang 2026-11-30
-- để web không tự mở lại việc tuần cũ (việc Kiểm quỹ tự mở lại khi tuần đó chưa có phiếu kiểm quỹ). Chạy lại nhiều lần không sao.

update public.pc_sched set from_date = '2026-11-30'
 where job = 10 and coalesce(from_date, '') < '2026-11-30';

update public.pc_steps ps set done_at = public.vn_now_text()
  from public.pc_tasks t
 where t.id = ps.task_id and t.job = 10 and t.done_at is null and ps.done_at is null
   and t.key ~ '^10:kq:\d+:\d{4}-\d{2}-\d{2}$' and split_part(t.key, ':', 4) < '2026-11-30';
update public.pc_tasks set done_at = public.vn_now_text(), done_note = 'Bỏ kiểm quỹ tháng 11 — tính từ tuần 30/11 (anh Tiến 02/12)'
 where job = 10 and done_at is null and key ~ '^10:kq:\d+:\d{4}-\d{2}-\d{2}$' and split_part(key, ':', 4) < '2026-11-30';

insert into public.app_migrations(file) values ('263_dong_kiem_quy_t11.sql') on conflict (file) do nothing;
