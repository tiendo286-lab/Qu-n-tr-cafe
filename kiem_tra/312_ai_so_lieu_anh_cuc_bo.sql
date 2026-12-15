-- Bài thử CỤC BỘ cho supabase/312_ai_so_lieu_anh_nhan_hang.sql (15/12/2026). Chạy sau seed.sql và tệp 312 ×2:
--   PG_DIR=<thư mục> sh kiem_tra/may_chu_cuc_bo/dat.sh <pgv>/bin/python kiem_tra/312_ai_so_lieu_anh_cuc_bo.sql
-- Dữ liệu giả: 1 phiếu đã nhận 2 món (món 1 có ảnh + QL đã soát, món 2 không ảnh, QL chưa soát) và 1 phiếu đủ hồ sơ. Tự hoàn tác (RAISE cuối bài).
do $t$
declare rep text := ''; d jsonb; h jsonb; h2 jsonb; m1 jsonb; m2 jsonb; th jsonb; i1 bigint; i2 bigint; l1 bigint; l2 bigint; l3 bigint; p1 bigint; p2 bigint;
  n_inv int; n_line int; n_ph int; q text := (select code from public.branches where id = 1);
begin
  select count(*) into n_inv from public.delivery_invoices; select count(*) into n_line from public.delivery_lines;
  select count(*) into n_ph from public.delivery_receipt_photos;
  insert into public.delivery_invoices(branch_id, work_date, doc_no, state, received_at, received_date, total)
    values (1, '2026-11-20', 'XNB-T1', 'da_nhan', '2026-11-20 09:00', '2026-11-20', 100) returning id into i1;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received, qty_checked, checked_at)
    values (i1, 1, 'M1', 'Sữa', 'hộp', 10, 9, 9, '2026-11-20 10:00') returning id into l1;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received)
    values (i1, 2, 'M2', 'Đường', 'kg', 5, 5) returning id into l2;
  insert into public.delivery_receipt_photos(invoice_id, path) values (i1, 'x/1.jpg') returning id into p1;
  insert into public.delivery_photo_lines(photo_id, line_id) values (p1, l1);
  insert into public.delivery_invoices(branch_id, work_date, doc_no, state, received_at, received_date, total)
    values (1, '2026-11-21', 'XNB-T2', 'da_nhan', '2026-11-21 09:00', '2026-11-21', 50) returning id into i2;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received, qty_checked, checked_at)
    values (i2, 1, 'M1', 'Sữa', 'hộp', 4, 4, 4, '2026-11-21 10:00') returning id into l3;
  insert into public.delivery_receipt_photos(invoice_id, path) values (i2, 'x/2.jpg') returning id into p2;
  insert into public.delivery_photo_lines(photo_id, line_id) values (p2, l3);
  update public.delivery_invoices set recon_at = '2026-11-21 11:00' where id = i2;
  select count(*) into n_inv from public.delivery_invoices; select count(*) into n_line from public.delivery_lines;
  select count(*) into n_ph from public.delivery_receipt_photos;

  d := public.app__sl_giao_hang('2026-11-19', '2026-11-22', q);
  select x into h from jsonb_array_elements(d -> 'hoa_don') x where x ->> 'so_hd' = 'XNB-T1';
  select x into h2 from jsonb_array_elements(d -> 'hoa_don') x where x ->> 'so_hd' = 'XNB-T2';
  m1 := h -> 'mon' -> 0; m2 := h -> 'mon' -> 1;
  select x into th from jsonb_array_elements(d -> 'theo_hang') x where x ->> 'ma_hang' = 'M1';
  rep := rep || E'\n' || case when (h ->> 'so_anh')::int = 1 and (h2 ->> 'so_anh')::int = 1 and h ->> 'ngay_nhan' = '2026-11-20' then 'ĐẠT' else 'HỎNG' end || ' (1) số ảnh từng phiếu, ngày nhận';
  rep := rep || E'\n' || case when (m1 ->> 'sl_hoa_don')::numeric = 10 and (m1 ->> 'sl_nv_nhan')::numeric = 9 and (m1 ->> 'sl_ql_xac_nhan')::numeric = 9 and (m1 ->> 'so_anh')::int = 1
                                and (m2 ->> 'sl_nv_nhan')::numeric = 5 and m2 -> 'sl_ql_xac_nhan' = 'null'::jsonb and (m2 ->> 'so_anh')::int = 0 then 'ĐẠT' else 'HỎNG' end
             || format(' (2) từng món: số HĐ / NV / QL / ảnh — %s %s', m1, m2);
  rep := rep || E'\n' || case when (h ->> 'thieu_ho_so')::boolean and h -> 'ho_so_thieu' @> '["Thiếu ảnh 1 món"]' and h -> 'ho_so_thieu' @> '["Chưa đối soát 1 món"]'
                                and not (h ->> 'da_doi_soat')::boolean then 'ĐẠT' else 'HỎNG' end || format(' (3) phiếu thiếu hồ sơ: %s', h -> 'ho_so_thieu');
  rep := rep || E'\n' || case when not (h2 ->> 'thieu_ho_so')::boolean and h2 -> 'ho_so_thieu' = '[]'::jsonb and (h2 ->> 'da_doi_soat')::boolean
                                and h2 ->> 'luc_doi_soat' = '2026-11-21 11:00' then 'ĐẠT' else 'HỎNG' end || ' (4) phiếu đủ hồ sơ, đã đối soát';
  rep := rep || E'\n' || case when (th ->> 'so_luong')::numeric = 14 and (th ->> 'sl_nv_nhan')::numeric = 13 and (th ->> 'sl_ql_xac_nhan')::numeric = 13
                                and (th ->> 'so_dong_ql_chua_soat')::int = 0 then 'ĐẠT' else 'HỎNG' end || format(' (5) tổng theo hàng: %s', th);
  rep := rep || E'\n' || case when d ? 'tu' and d ? 'den' and d ? 'nguon' and h ? 'tong_tien' and h ? 'da_nhan' and h ? 'trang_thai' and h ? 'loai' and th ? 'thanh_tien'
                                and not (m1 ? 'price') and not (m1 ? 'amount') then 'ĐẠT' else 'HỎNG' end || ' (6) giữ đủ khoá cũ; món không lộ giá';
  begin perform public.app__sl_giao_hang('2026-01-01', '2026-11-30'); rep := rep || E'\nHỎNG (7) không chặn khoảng > 62 ngày'; exception when others then rep := rep || E'\nĐẠT (7) chặn khoảng > 62 ngày'; end;
  rep := rep || E'\n' || case when not has_function_privilege('anon', 'public.app__sl_giao_hang(text,text,text)', 'execute')
                                and not has_function_privilege('authenticated', 'public.app__sl_giao_hang(text,text,text)', 'execute')
                                and has_function_privilege('service_role', 'public.app__sl_giao_hang(text,text,text)', 'execute') then 'ĐẠT' else 'HỎNG' end || ' (8) quyền: chỉ service_role';
  rep := rep || E'\n' || case when (select count(*) from public.delivery_invoices) = n_inv and (select count(*) from public.delivery_lines) = n_line
                                and (select count(*) from public.delivery_receipt_photos) = n_ph then 'ĐẠT' else 'HỎNG' end || ' (9) gọi hàm không thêm / xoá dòng nào (chỉ đọc)';
  raise exception 'REPORT>> %', rep;
end $t$;
