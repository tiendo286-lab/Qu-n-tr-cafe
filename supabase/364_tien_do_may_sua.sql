-- 364_tien_do_may_sua.sql — Thanh tiến độ máy sửa HRM ở trang ngày của Đối soát lương HRM (anh Tiến 28/12/2026: "nên có thanh kiểm tra tiến độ thời gian sửa"
-- → chọn nút: số việc + giờ lượt kế tiếp). CHỈ ĐỌC: app_bln_ngay_doc trả thêm 'may_hoi' = lần cuối máy sửa HRM hỏi việc (hrm_may_giu.luc, giờ Việt Nam).
-- Viết lại NGUYÊN VĂN bản đang chạy (tệp 363), chỉ thêm dòng ghi "tệp 364". Chạy nhiều lần không lỗi. Không đổi dữ liệu, không đổi quyền.

CREATE OR REPLACE FUNCTION public.app_bln_ngay_doc(p_ngay text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.'; end if;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return jsonb_build_object('d', p_ngay,
    'so', coalesce((select jsonb_agg(to_jsonb(s) order by s.id) from public.bln_ngay_so s where s.ngay = p_ngay), '[]'::jsonb),
    'ls', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'luc', l.luc, 'loai', l.loai, 'boi_ten', public.app__hrm_ten(l.boi), 'dong', l.dong, 'ghi', l.ghi, 'so', l.so) order by l.id)
                      from public.bln_ngay_ls l where l.ngay = p_ngay), '[]'::jsonb),
    'may', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.id) from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh'), '[]'::jsonb),
    -- tệp 363: dòng đang khoá vì máy đã nhận việc sửa trước khi chốt ngày
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('dong', k.dong, 'ks', to_jsonb(k.ks), 'luc', k.luc, 'boi_ten', public.app__hrm_ten(k.boi)) order by k.dong)
                        from public.bln_dong_khoa k where k.ngay = p_ngay), '[]'::jsonb),
    -- tệp 364: lần cuối máy sửa HRM hỏi việc (giờ Việt Nam) — thanh tiến độ ước lượt kế tiếp (máy hỏi 15 phút một lần)
    'may_hoi', (select to_char(g.luc at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS') from public.hrm_may_giu g where g.id = 1));
end $function$;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('364_tien_do_may_sua.sql') on conflict (file) do nothing;
