-- 370: Đối soát lương HRM (rà soát 31/12/2026 lần 9 + lần 10) — nhật ký máy theo tháng (app__hrm_nk_thang) thêm 'tinh_khop':
--   lần máy bấm Tính lại lương cuối cùng mà SAU đó máy lấy file HRM khớp với file trên web — lần lấy ghi "Lấy file HRM tháng MM/YYYY: đã lưu số liệu mới."
--   (vừa lưu file mới) hoặc "…: HRM không đổi so với bản đang lưu." (giữ file cũ vì y hệt). BỎ lần "…: tháng đã chốt bảng công — không ghi đè." (lượt tự chạy
--   gặp tháng đã Chốt bảng công mà HRM đã KHÁC: web không lưu file mới — hrm_nap.js / hrm_chrome/worker.js).
-- Vì sao giờ Tính lại mà không phải giờ lấy (rà soát lần 10): HRM chỉ đổi số Báo cáo lương khi bấm Tính lại lương (gỡ / thêm lịch, bù giờ, phiếu — README tiện ích;
--   app__bln_file_moi / fileCuNgay cũng đòi Tính lại). Tháng đã Chốt tháng thì máy KHÔNG bấm Tính lại (choTinhLai ở hrm_may.js) — lấy file "HRM không đổi" lúc đó
--   chỉ nói file trên web y hệt số của lần Tính lại cuối, có thể từ TRƯỚC lúc máy lỗi. Lần 9 tính giờ lấy → việc máy lỗi thành "không phải làm gì" sai.
-- Trang Đối soát lương HRM dùng tinh_khop (cùng giờ lưu file) để biết file đang so có số HRM SAU lúc máy báo lỗi hay chưa (gioFile / fileSau ở bln_ngay_tinh.js).
--   null = có khoá mà chưa lần Tính lại nào được lấy file khớp sau đó → trang chỉ dùng giờ lưu file.
-- 'tinh', 'lay' GIỮ NGUYÊN (máy dùng để biết file đủ mới — app__bln_file_moi, fileCuNgay, lay_lai của tệp 328 / 363).
-- KHÔNG đổi tiền, không đổi dữ liệu, không đổi quyền (hàm nội bộ, web đọc qua app_bln_thang / app_hrm_may_viec như cũ). Chạy lại nhiều lần không sao.

create or replace function public.app__hrm_nk_thang() returns jsonb
language sql stable security definer set search_path = public as $$
  with g as (
    select n.thang, max(n.luc) filter (where n.loai = 'tinh_lai') tinh, max(n.luc) filter (where n.loai = 'lay_file') lay,
           max(n.luc) filter (where n.loai = 'lay_file'
             and (strpos(coalesce(n.ghi, ''), 'đã lưu số liệu mới') > 0 or strpos(coalesce(n.ghi, ''), 'HRM không đổi so với bản đang lưu') > 0)) khop
      from public.hrm_may_nk n where n.thang is not null group by n.thang)
  select coalesce(jsonb_object_agg(g.thang, jsonb_build_object('tinh', g.tinh, 'lay', g.lay,
           'tinh_khop', (select max(t.luc) from public.hrm_may_nk t where t.thang = g.thang and t.loai = 'tinh_lai' and t.luc <= g.khop))), '{}'::jsonb)
    from g
$$;
revoke all on function public.app__hrm_nk_thang() from public, anon, authenticated;

insert into public.app_migrations(file) values ('370_hrm_tinh_khop.sql') on conflict (file) do nothing;
