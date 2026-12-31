-- 370: Đối soát lương HRM (rà soát 31/12/2026 lần 9 + 10 + 11) — nhật ký máy theo tháng (app__hrm_nk_thang) thêm 'tinh_khop' và 'file_at':
--   tinh_khop = lần máy bấm Tính lại lương cuối cùng mà SAU đó máy lấy file HRM khớp với file trên web — lần lấy ghi "Lấy file HRM tháng MM/YYYY: đã lưu số liệu mới."
--   (vừa lưu file mới) hoặc "…: HRM không đổi so với bản đang lưu." (giữ file cũ vì y hệt). BỎ lần "…: tháng đã chốt bảng công — không ghi đè." (lượt tự chạy
--   gặp tháng đã Chốt bảng công mà HRM đã KHÁC: web không lưu file mới — hrm_nap.js / hrm_chrome/worker.js).
--   file_at = giờ lưu của file Báo cáo lương đang lưu trên web (bc_hrm_file, loai 'luong'), đọc CÙNG lúc với nhật ký.
-- Vì sao giờ Tính lại mà không phải giờ lấy / giờ lưu file (rà soát lần 10 + 11): HRM chỉ đổi số Báo cáo lương khi bấm Tính lại lương (gỡ / thêm lịch, bù giờ, phiếu
--   — README tiện ích; app__bln_file_moi / fileCuNgay cũng đòi Tính lại). Xuất file mà không Tính lại thì chỉ ra lại số của lần Tính lại trước. Tháng đã Chốt tháng
--   thì máy KHÔNG bấm Tính lại (choTinhLai ở hrm_may.js); máy bấm mà lỗi / quá 5 phút thì vẫn lấy file; anh tải file tay lên thì web không biết HRM đã Tính lại chưa.
--   Lần 9 tính giờ lấy, lần 10 còn tính giờ lưu file → việc máy lỗi thành "không phải làm gì" sai khi file đang so có số từ TRƯỚC lúc máy lỗi.
-- tinh_khop chỉ có khi file đang lưu là file mà lần lấy khớp đó đã thấy (file_at ≤ giờ lần lấy khớp cuối: "đã lưu" lưu file rồi mới ghi nhật ký, "không đổi" so với
--   file đang lưu). File lưu SAU lần lấy khớp cuối (anh tải tay lên…) → null: chưa biết số trong file mới tới đâu.
-- Trang Đối soát lương HRM (gioFile / fileSau ở bln_ngay_tinh.js): chỉ dùng tinh_khop khi file trang đang so đúng là file_at (hai lần đọc lệch nhau — máy vừa lưu
--   file mới giữa chừng — thì coi như chưa biết); null / lệch → coi như file cũ (việc máy lỗi vẫn đỏ, lời dẫn bảo anh làm gì) — thà báo đỏ còn hơn báo nhầm đã xong.
-- Tháng có file mà không có nhật ký (nhật ký quá 60 ngày tự xoá) cũng có mục (tinh / lay null — máy coi như tháng không có mục, fileCu / fileCuNgay đọc `x.tinh &&`).
-- 'tinh', 'lay' GIỮ NGUYÊN (máy dùng để biết file đủ mới — app__bln_file_moi, fileCuNgay, lay_lai của tệp 328 / 363).
-- KHÔNG đổi tiền, không đổi dữ liệu, không đổi quyền (hàm nội bộ, web đọc qua app_bln_thang / app_hrm_may_viec như cũ). Chạy lại nhiều lần không sao.

create or replace function public.app__hrm_nk_thang() returns jsonb
language sql stable security definer set search_path = public as $$
  with g as (
    select n.thang, max(n.luc) filter (where n.loai = 'tinh_lai') tinh, max(n.luc) filter (where n.loai = 'lay_file') lay,
           max(n.luc) filter (where n.loai = 'lay_file'
             and (strpos(coalesce(n.ghi, ''), 'đã lưu số liệu mới') > 0 or strpos(coalesce(n.ghi, ''), 'HRM không đổi so với bản đang lưu') > 0)) khop
      from public.hrm_may_nk n where n.thang is not null group by n.thang),
  f as (select b.month thang, b.at from public.bc_hrm_file b where b.loai = 'luong'),
  z as (select coalesce(g.thang, f.thang) thang, g.tinh, g.lay, g.khop, f.at file_at from g full join f on f.thang = g.thang)
  select coalesce(jsonb_object_agg(z.thang, jsonb_build_object('tinh', z.tinh, 'lay', z.lay, 'file_at', z.file_at,
           'tinh_khop', case when z.file_at is not null and z.khop is not null and z.file_at <= z.khop
             then (select max(t.luc) from public.hrm_may_nk t where t.thang = z.thang and t.loai = 'tinh_lai' and t.luc <= z.khop) end)), '{}'::jsonb)
    from z where z.thang is not null
$$;
revoke all on function public.app__hrm_nk_thang() from public, anon, authenticated;

insert into public.app_migrations(file) values ('370_hrm_tinh_khop.sql') on conflict (file) do nothing;
