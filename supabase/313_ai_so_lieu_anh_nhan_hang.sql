-- 313 — Công ty AI: công cụ "giao_hang" (Số liệu Milano, chỉ đọc) trả thêm bằng chứng nhận hàng (anh Tiến duyệt 15/12/2026: "Mở đi").
-- Mục đích: đối soát hàng nhận hằng tuần — Fabi ivt là số gốc, web Milano là bằng chứng ảnh.
-- Mỗi hoá đơn thêm: số ảnh, ngày nhận, đã đối soát (recon_at), hồ sơ còn thiếu (đúng danh sách "missing" mà trang
-- Kế toán › Hóa đơn giao hàng đang dùng — lấy từ app__nh_json, không viết lại luật), và từng món: số hoá đơn,
-- số nhân viên đếm, số quản lý xác nhận, số ảnh của món. Tổng theo mặt hàng thêm tổng số nhân viên nhận / quản lý xác nhận.
-- CHỈ ĐỌC: không ghi gì, không đổi bảng, không đổi quyền web; không trả tiền món, không trả tên người. Hàm Edge "ai-so-lieu" giữ nguyên.
-- Chạy lại nhiều lần không lỗi.

create or replace function public.app__sl_giao_hang(p_tu text, p_den text, p_quan text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare tu date := p_tu::date; den date := p_den::date;
begin
  if den < tu or den - tu > 62 then raise exception 'Khoảng ngày không hợp lệ (từ ≤ đến, tối đa 62 ngày).'; end if;
  return jsonb_build_object(
    'tu', to_char(tu, 'YYYY-MM-DD'), 'den', to_char(den, 'YYYY-MM-DD'), 'quan', coalesce(p_quan, 'tất cả'),
    'nguon', 'Hoá đơn giao hàng kho → quán trên web Milano',
    'ghi_chu', 'so_anh = số ảnh nhận hàng đã chụp (1 ảnh gắn tối đa 4 món). mon[].sl_nv_nhan = số nhân viên đếm lúc nhận; '
            || 'mon[].sl_ql_xac_nhan = số quản lý xác nhận khi soát ảnh (null = quản lý chưa soát món đó); mon[].so_anh = số ảnh có món đó. '
            || 'ho_so_thieu = các mục còn thiếu giống trang Kế toán › Hóa đơn giao hàng (Chưa báo nhận / Thiếu hóa đơn / Thiếu ảnh / Chưa đối soát); '
            || 'thieu_ho_so = true khi danh sách đó không rỗng. da_doi_soat = quản lý đã bấm đối soát cả phiếu. '
            || 'theo_hang: sl_ql_xac_nhan chỉ cộng các dòng quản lý đã soát; so_dong_ql_chua_soat = số dòng đã nhận mà quản lý chưa soát. '
            || 'Số null nghĩa là chưa ai nhập, KHÔNG phải 0.',
    'hoa_don', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', i.work_date, 'quan', b.code, 'so_hd', i.doc_no, 'loai', i.kind, 'trang_thai', i.state,
                                          'tong_tien', i.total, 'da_nhan', i.received_at is not null,
                                          'ngay_nhan', i.received_date,
                                          'so_anh', (select count(*) from delivery_receipt_photos p where p.invoice_id = i.id),
                                          'da_doi_soat', i.recon_at is not null, 'luc_doi_soat', i.recon_at,
                                          'ho_so_thieu', coalesce(j -> 'missing', '[]'::jsonb),
                                          'thieu_ho_so', jsonb_array_length(coalesce(j -> 'missing', '[]'::jsonb)) > 0,
                                          'mon', coalesce((
                                            select jsonb_agg(jsonb_build_object('ma_hang', l.code, 'hang', l.name, 'dvt', l.unit,
                                                     'sl_hoa_don', l.qty_invoice, 'sl_nv_nhan', l.qty_received, 'sl_ql_xac_nhan', l.qty_checked,
                                                     'so_anh', (select count(*) from delivery_photo_lines pl where pl.line_id = l.id))
                                                   order by l.sort, l.id)
                                              from delivery_lines l where l.invoice_id = i.id), '[]'::jsonb))
                       order by i.work_date, b.id, i.id)
        from delivery_invoices i join branches b on b.id = i.branch_id
        cross join lateral (select public.app__nh_json(i, false) j) z
       where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)), '[]'::jsonb),
    'theo_hang', coalesce((
      select jsonb_agg(jsonb_build_object('quan', x.quan, 'ma_hang', x.ma, 'hang', x.ten, 'dvt', x.dvt, 'so_luong', x.sl, 'thanh_tien', x.tien,
                                          'sl_nv_nhan', x.nv, 'sl_ql_xac_nhan', x.ql, 'so_dong_ql_chua_soat', x.chua)
                       order by x.bid, x.ten)
      from (select b.code quan, b.id bid, l.code ma, max(l.name) ten, max(l.unit) dvt, sum(l.qty_invoice) sl, sum(coalesce(l.amount, 0)) tien,
                   sum(l.qty_received) nv, sum(l.qty_checked) ql,
                   count(*) filter (where i.state <> 'dang_chuyen' and l.qty_checked is null) chua
              from delivery_lines l join delivery_invoices i on i.id = l.invoice_id join branches b on b.id = i.branch_id
             where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)
             group by b.code, b.id, l.code) x), '[]'::jsonb));
end $$;

revoke all on function public.app__sl_giao_hang(text, text, text) from public, anon, authenticated;
grant execute on function public.app__sl_giao_hang(text, text, text) to service_role;

insert into public.app_migrations(file) values ('313_ai_so_lieu_anh_nhan_hang.sql') on conflict (file) do nothing;
