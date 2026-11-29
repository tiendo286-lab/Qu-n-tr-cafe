-- 213_cong_viec_chi_no_khach.sql
-- Anh Tiến 29/11/2026: tab Công việc của quản lý quá dài vì khối "Khách nợ" liệt kê cả nợ Kho tổng, nợ của Chủ, nợ người nhà.
--   → Khối "Khách nợ" ở Công việc (Việc của tôi, Tất cả công việc) CHỈ còn nợ khách hàng (nhóm ① — nhóm duy nhất phiếu chốt ca nhắc thu).
--   Nợ Kho tổng / Chủ / Người nhà / người quen vẫn xem và thu ở trang Công nợ như cũ.
-- Chỉ đổi DANH SÁCH HIỂN THỊ của app_pc_mine / app_pc_all (mục 'debts'). Không đổi bảng, không đổi tiền, không đổi quyền.
-- Cách làm: lấy đúng bản đang chạy của hai hàm rồi thêm điều kiện lọc (không chép lại cả hàm từ tệp cũ → không lỡ ghi đè bản mới hơn).
-- Chạy lại nhiều lần không sao: đã có điều kiện rồi thì bỏ qua.
do $mig$
declare
  fn text; src text; n int;
  old1 text := $q$d.kind in ('bill', 'ck', 'muon')$q$;
  new1 text := $q$d.kind in ('bill', 'ck', 'muon') and coalesce(d.grp, 'khach') = 'khach' and coalesce(d.family, 0) = 0$q$;
begin
  foreach fn in array array['app_pc_mine', 'app_pc_all'] loop
    select count(*) into n from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = fn;
    if n <> 1 then raise exception '213: hàm % phải có đúng 1 bản (thấy %)', fn, n; end if;
    select pg_get_functiondef(p.oid) into src from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = fn;
    if position(new1 in src) > 0 then continue; end if;   -- đã chạy rồi
    if position(old1 in src) = 0 then raise exception '213: hàm % không còn đoạn lọc nợ như dự kiến — xem lại tệp trước khi chạy', fn; end if;
    execute replace(src, old1, new1);
  end loop;
end $mig$;

insert into public.app_migrations(file) values ('213_cong_viec_chi_no_khach.sql') on conflict (file) do nothing;
