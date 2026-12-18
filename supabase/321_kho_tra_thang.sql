-- 321_kho_tra_thang.sql — Hộp Trả kho báo trước khi tháng đã có lần trả kho (lỗi nhỏ để sau của đợt 2 + 3, anh Tiến 18/12/2026 "làm luôn mấy lỗi nhỏ đi").
--  Hàm CHỈ ĐỌC: cho một ngày trả, trả về ngày của lần trả kho còn hiệu lực đầu tiên trong cùng tháng (null nếu chưa có) — cùng điều kiện
--  với luật "mỗi tháng trả một lần" trong app_kho_tra (tệp 319: loai 'tra_kho', chưa huỷ, cùng tháng theo ngày trả). Web khoá nút Ghi trước;
--  máy chủ vẫn chặn lúc ghi như cũ. Không đổi tiền, không ghi gì. Chạy lại nhiều lần không sao.
create or replace function public.app_kho_tra_thang(p_ngay text) returns text
language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if public.app__kho_role() is null then raise exception 'Bạn không có quyền xem Quỹ kho.'; end if;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' then return null; end if;
  return (select min(k.ngay) from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and left(k.ngay, 7) = left(p_ngay, 7));
end $function$;
revoke all on function public.app_kho_tra_thang(text) from public, anon;
grant execute on function public.app_kho_tra_thang(text) to authenticated;

insert into public.app_migrations(file) values ('321_kho_tra_thang.sql') on conflict (file) do nothing;
