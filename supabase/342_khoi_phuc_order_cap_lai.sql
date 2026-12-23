-- 342 — Nút "Khôi phục order đã xoá" (trang Order, a5.31 tệp 266) bấm báo lỗi vì tệp 239 (01/12, dọn hàm không dùng)
-- đã thu hồi quyền gọi app_order_restore khỏi web, trong khi tệp 266 lại dùng hàm này cho nút khôi phục.
-- Cấp lại quyền gọi cho người đã đăng nhập. Hàm vẫn tự kiểm quyền 'sua_order_sau_han' và chặn tuần ĐÃ CHỐT như cũ.
-- (Phát hiện ở đợt kiểm tra toàn bộ 23/12/2026, Phần 1 mục F18.) Chạy lại nhiều lần không sao.
revoke all on function public.app_order_restore(bigint) from public, anon;
grant execute on function public.app_order_restore(bigint) to authenticated;

insert into public.app_migrations(file) values ('342_khoi_phuc_order_cap_lai.sql') on conflict (file) do nothing;
