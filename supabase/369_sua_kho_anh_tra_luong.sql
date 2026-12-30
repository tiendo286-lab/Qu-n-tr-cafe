-- 369: SỬA GẤP — từ lúc chạy tệp 367 (30/12/2026 22:36) web không đọc / tải / xoá được ảnh nào (anh Tiến chọn "Em sửa luôn" 31/12 00:3x).
-- Nguyên nhân: 3 luật kho ảnh 'tra-luong' (tệp 367) gọi public.app__cv_approve_can(), mà vai authenticated không được chạy hàm này (tệp 220 thu quyền).
--   Máy chủ kiểm quyền chạy hàm ngay khi dựng biểu thức luật, và luật cùng loại (đọc / thêm / xoá) của mọi kho gộp làm một,
--   nên MỌI lần đọc / tải / xoá ảnh của người đăng nhập (phiếu ca, hoá đơn, cam kết, tài liệu…) đều lỗi
--   "permission denied for function app__cv_approve_can". Ca Tối 30/12 cả 4 quán kẹt ở "đang chốt" vì không tải được ảnh iPOS.
-- Sửa theo cách tệp 189 (app__ck_manage): hàm kiểm quyền riêng cho kho, cho vai authenticated chạy; 3 luật dùng hàm đó.
-- KHÔNG đổi ai được làm gì: vẫn chỉ Chủ / Quản lý tổng (tài khoản không khoá) đọc / thêm / xoá ảnh kho 'tra-luong'.
-- KHÔNG đổi tiền, không đổi dữ liệu. app__cv_approve_can vẫn đóng với web (bài thử x2_qlt_ngang_chu_cuc_bo (g) giữ nguyên).
-- Chạy lại nhiều lần không sao.

create or replace function public.app__tra_luong_can() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app__cv_approve_can(), false)
$$;
revoke all on function public.app__tra_luong_can() from public, anon;
grant execute on function public.app__tra_luong_can() to authenticated;   -- luật kho tệp gọi hàm này với vai authenticated

drop policy if exists tra_luong_doc on storage.objects;
drop policy if exists tra_luong_them on storage.objects;
drop policy if exists tra_luong_xoa on storage.objects;
create policy tra_luong_doc on storage.objects for select to authenticated using (bucket_id = 'tra-luong' and (select public.app__tra_luong_can()));
create policy tra_luong_them on storage.objects for insert to authenticated with check (bucket_id = 'tra-luong' and name ~ '^qlt/' and (select public.app__tra_luong_can()));
create policy tra_luong_xoa on storage.objects for delete to authenticated using (bucket_id = 'tra-luong' and (select public.app__tra_luong_can()));

insert into public.app_migrations(file) values ('369_sua_kho_anh_tra_luong.sql') on conflict (file) do nothing;
