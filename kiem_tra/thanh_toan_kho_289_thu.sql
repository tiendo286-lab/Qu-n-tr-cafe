-- Bài thử tệp 292 (thanh toán kho theo phiếu + phiếu cũ). Đoạn PL/pgSQL nối kết quả vào biến `o`, chạy SAU tệp 292 trong khối tự hoàn tác:
--   ~/Milano_tien_ich/thu_sql.sh supabase/292_thanh_toan_kho_theo_phieu.sql kiem_tra/thanh_toan_kho_289_thu.sql   (máy thật, tự hoàn tác)
--   hoặc bản sao trên Mac: kiem_tra/thu_bs.sh <tên bản sao> <tệp> <tệp này>
-- Không ghi tên / mã người thật: tài khoản lấy theo vai lúc chạy.
declare
  u_chu uuid; u_kt uuid; br bigint; lhp bigint; v_cu bigint; v_moi bigint; v_lhp bigint; k bigint; k2 bigint; t bigint; tl bigint; s text; dn text := 'THU289-' || floor(random() * 1e6)::text;
  hom text := to_char(public.vn_now(), 'YYYY-MM-DD');
  procedure_ok boolean; ri public.delivery_invoices;
begin
  select a.auth_user_id into u_chu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  select a.auth_user_id into u_kt from public.account_perms x join public.accounts a on a.id = x.account_id
   where x.perm = 'ke_toan' and coalesce(a.locked, 0) = 0 and a.system_role <> 'chu' and a.auth_user_id is not null order by a.id limit 1;
  lhp := public.app__kho_lhp();
  select id into br from public.branches where id <> lhp order by id limit 1;
  -- không để "xem như" của Chủ làm lệch bài thử
  delete from public.view_as where true;

  -- 1. phiếu cũ (ngày xuất 03/11) → đủ bước, không hàng lệch
  perform set_config('request.jwt.claims', json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  v_cu := public.app_nh_create(jsonb_build_object('branch_id', br, 'doc_no', dn || 'A', 'ship_at', '2026-11-03 08:00', 'total', 300000,
            'lines', jsonb_build_array(jsonb_build_object('name', 'Món thử A', 'unit', 'kg', 'qty', 2, 'price', 100000, 'amount', 200000),
                                       jsonb_build_object('name', 'Món thử B', 'unit', 'chai', 'qty', 1, 'price', 100000, 'amount', 100000))));
  o := o || ' | 1 ' || case when (select cu_at is not null and state = 'da_nhan' and recon_at is not null and kt_at is not null and public.app__hh_step_left(i) is null from public.delivery_invoices i where id = v_cu)
                          and not exists (select 1 from public.delivery_lines l where l.invoice_id = v_cu and (l.qty_received is distinct from l.qty_invoice or l.qty_checked is distinct from l.qty_invoice))
                          and not exists (select 1 from public.delivery_followups f where f.invoice_id = v_cu)
                          and (select string_agg(kind, ',' order by id) from public.delivery_events where invoice_id = v_cu) = 'tao,phieu_cu'
                        then 'ĐẠT' else 'HỎNG phiếu cũ chưa đủ bước' end;
  -- 2. phiếu mới (ngày xuất hôm nay) → hàng đang tới như cũ
  v_moi := public.app_nh_create(jsonb_build_object('branch_id', br, 'doc_no', dn || 'B', 'ship_at', hom || ' 08:00', 'total', 50000,
            'lines', jsonb_build_array(jsonb_build_object('name', 'Món thử C', 'unit', 'kg', 'qty', 1, 'price', 50000, 'amount', 50000))));
  o := o || ' | 2 ' || case when (select cu_at is null and state = 'dang_chuyen' from public.delivery_invoices where id = v_moi) then 'ĐẠT' else 'HỎNG phiếu mới bị coi là cũ' end;
  -- 1c. JSON phiếu cho web: có cu_at, không báo thiếu ảnh
  o := o || ' | 1c ' || case when (select (j ->> 'cu_at') is not null and (j ->> 'n_unphoto')::int = 0 and jsonb_array_length(j -> 'missing') = 0
                                    from (select public.app__nh_json(i, true) j from public.delivery_invoices i where i.id = v_cu) z) then 'ĐẠT' else 'HỎNG JSON phiếu cũ' end;
  -- 1b. tải lại cùng số phiếu
  begin perform public.app_nh_create(jsonb_build_object('branch_id', br, 'doc_no', dn || 'A', 'ship_at', '2026-11-03 08:00', 'total', 1, 'lines', jsonb_build_array(jsonb_build_object('name', 'x', 'qty', 1))));
    o := o || ' | 1b HỎNG tải trùng được'; exception when others then o := o || ' | 1b ' || case when sqlerrm like '%đã tải lên rồi%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;

  -- 3. tích: kế toán không được, Chủ tích phiếu cũ được, phiếu đang tới thì không
  begin perform public.app_hh_tick(array[v_cu], true); o := o || ' | 3a HỎNG kế toán tích được';
  exception when others then o := o || ' | 3a ' || case when sqlerrm like 'Chỉ Chủ%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_chu, 'role', 'authenticated')::text, true);
  perform public.app_hh_tick(array[v_cu], true);
  o := o || ' | 3b ' || case when exists (select 1 from public.hh_ticks where invoice_id = v_cu) then 'ĐẠT' else 'HỎNG chưa tích' end;
  begin perform public.app_hh_tick(array[v_moi], true); o := o || ' | 3c HỎNG tích phiếu đang tới';
  exception when others then o := o || ' | 3c ' || case when sqlerrm like '%Chưa nhận hàng%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;

  -- 4. dữ liệu thẻ
  s := public.app_hh_tt(null, br)::text;
  o := o || ' | 4 ' || case when (select bool_or((r ->> 'id')::bigint = v_cu and (r ->> 'cu')::boolean and (r ->> 'tick')::boolean)
                                    and bool_or((r ->> 'id')::bigint = v_moi and r ->> 'ly_do' = 'Chưa nhận hàng') from jsonb_array_elements(s::jsonb -> 'rows') r)
                        then 'ĐẠT' else 'HỎNG ' || left(s, 200) end;

  -- 5. trả kho: tổng sai, phiếu chưa tích, rồi đúng
  begin perform public.app_kho_tra(jsonb_build_object('ids', jsonb_build_array(v_cu), 'tong', 1, 'ngay', hom)); o := o || ' | 5a HỎNG tổng sai vẫn trả';
  exception when others then o := o || ' | 5a ' || case when sqlerrm like 'Số vừa thay đổi%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  begin perform public.app_kho_tra(jsonb_build_object('ids', jsonb_build_array(v_moi), 'tong', 50000, 'ngay', hom)); o := o || ' | 5b HỎNG phiếu chưa tích vẫn trả';
  exception when others then o := o || ' | 5b ' || case when sqlerrm like '%chưa tích%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  k := public.app_kho_tra(jsonb_build_object('ids', jsonb_build_array(v_cu), 'tong', 300000, 'ngay', hom, 'hinh_thuc', 'chuyen_khoan'));
  o := o || ' | 5c ' || case when (select loai = 'tra_kho' and trang_thai = 'cho_nhan' and so_tien = 300000 and noi_dung like '%lấy từ tiền đã thu về của quán%' from public.kho_quy where id = k)
                          and (select count(*) from public.kho_quy_phieu where kho_id = k and invoice_id = v_cu) = 1
                          and (select count(*) from public.kho_quy_tra where kho_id = k and month = '2026-11' and amount = 300000) = 1
                        then 'ĐẠT' else 'HỎNG lần trả ghi sai' end;

  -- 6. trả lần hai cùng phiếu
  begin perform public.app_kho_tra(jsonb_build_object('ids', jsonb_build_array(v_cu), 'tong', 300000, 'ngay', hom)); o := o || ' | 6 HỎNG trả trùng';
  exception when others then o := o || ' | 6 ' || case when sqlerrm like '%đã nằm trong lần trả kho%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;

  -- 7. khoá: phiếu đã trả không xoá / bỏ tích được; phiếu đã tích (chưa trả) kế toán không xoá được
  begin delete from public.delivery_invoices where id = v_cu; o := o || ' | 7a HỎNG xoá được phiếu đã trả';
  exception when others then o := o || ' | 7a ' || case when sqlerrm like '%huỷ lần trả%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  begin perform public.app_hh_tick(array[v_cu], false); o := o || ' | 7b HỎNG bỏ tích phiếu đã trả';
  exception when others then o := o || ' | 7b ' || case when sqlerrm like '%huỷ lần trả%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  v_lhp := public.app_nh_create(jsonb_build_object('branch_id', lhp, 'doc_no', dn || 'C', 'ship_at', '2026-11-05 08:00', 'total', 120000,
            'lines', jsonb_build_array(jsonb_build_object('name', 'Món thử D', 'unit', 'kg', 'qty', 1, 'price', 120000, 'amount', 120000))));
  perform set_config('request.jwt.claims', json_build_object('sub', u_chu, 'role', 'authenticated')::text, true);
  perform public.app_hh_tick(array[v_lhp], true);
  perform set_config('request.jwt.claims', json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  begin perform public.app_hh_cu_xoa(v_lhp, 'thử'); o := o || ' | 7c HỎNG xoá được phiếu đã tích';
  exception when others then o := o || ' | 7c ' || case when sqlerrm like '%bỏ tích trước%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  begin update public.delivery_invoices set total = 1 where id = v_lhp; o := o || ' | 7d HỎNG sửa tiền phiếu đã tích';
  exception when others then o := o || ' | 7d ' || case when sqlerrm like '%bỏ tích trước%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;

  -- 8. kế toán Đã nhận → phiếu Đã trả; Chủ huỷ → về Đã tích
  perform public.app_kho_nhan(k);
  o := o || ' | 8a ' || case when public.app__hh_tra(v_cu) ->> 'trang_thai' = 'xong'
                          and exists (select 1 from public.hh_month_payments p where p.month = '2026-11' and p.branch_id = br and p.amount = 300000 and p.huy_at is null and p.note = 'Trả kho #' || k)
                        then 'ĐẠT' else 'HỎNG chưa ghi đã trả' end;
  perform set_config('request.jwt.claims', json_build_object('sub', u_chu, 'role', 'authenticated')::text, true);
  perform public.app_kho_huy(k, 'thử huỷ');
  o := o || ' | 8b ' || case when public.app__hh_tra(v_cu) is null and exists (select 1 from public.hh_ticks where invoice_id = v_cu)
                          and not exists (select 1 from public.hh_month_payments p where p.note = 'Trả kho #' || k and p.huy_at is null)
                          and (select string_agg(kind, ',' order by id) from public.delivery_events where invoice_id = v_cu) like '%tt_tich,tt_tra,tt_xong,tt_huy'
                        then 'ĐẠT' else 'HỎNG huỷ chưa trả phiếu về' end;

  -- 9. bỏ chốt tháng hàng hoá
  begin perform public.app_hh_month_lock('2026-11'); o := o || ' | 9a HỎNG còn chốt tháng';
  exception when others then o := o || ' | 9a ' || case when sqlerrm like 'Đã bỏ chốt tháng hàng hoá%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  begin perform public.app_hh_month_pay('2026-11', br, 1000, 'x', null); o := o || ' | 9b HỎNG trả tay theo tháng được';
  exception when others then o := o || ' | 9b ' || case when sqlerrm like '%thẻ Thanh toán kho%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;

  -- 10. bù trừ theo phiếu LHP: vượt số kho nợ thì chặn, đủ thì ghi
  tl := public.app__kho_no_lhp();
  if tl < 120000 then
    begin perform public.app_kho_bu_tru(jsonb_build_object('ids', jsonb_build_array(v_lhp), 'tong', 120000)); o := o || ' | 10a HỎNG bù trừ quá số nợ';
    exception when others then o := o || ' | 10a ' || case when sqlerrm like 'Bù trừ nhiều nhất%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
    perform public.app_kho_ghi(jsonb_build_object('loai', 'muon_ck', 'so_tien', 120000 - tl, 'ngay', hom, 'noi_dung', 'thử 289'));
  else o := o || ' | 10a BỎ QUA (kho đang nợ LHP đủ)'; end if;
  begin perform public.app_kho_bu_tru(jsonb_build_object('ids', jsonb_build_array(v_cu), 'tong', 300000)); o := o || ' | 10b HỎNG bù trừ phiếu quán khác';
  exception when others then o := o || ' | 10b ' || case when sqlerrm like 'Bù trừ chỉ dùng cho phiếu của%' then 'ĐẠT' else 'HỎNG ' || sqlerrm end; end;
  k2 := public.app_kho_bu_tru(jsonb_build_object('ids', jsonb_build_array(v_lhp), 'tong', 120000));
  o := o || ' | 10c ' || case when (select loai = 'bu_tru' and so_tien = 120000 from public.kho_quy where id = k2) and public.app__hh_tra(v_lhp) ->> 'loai' = 'bu_tru'
                          and exists (select 1 from public.hh_month_payments p where p.branch_id = lhp and p.month = '2026-11' and p.amount = 120000 and p.huy_at is null)
                        then 'ĐẠT' else 'HỎNG bù trừ ghi sai' end;
  -- 11. kế toán xoá phiếu cũ chưa tích được
  perform set_config('request.jwt.claims', json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', br, 'doc_no', dn || 'E', 'ship_at', '2026-11-07 08:00', 'total', 10000, 'lines', jsonb_build_array(jsonb_build_object('name', 'Món thử E', 'qty', 1, 'price', 10000, 'amount', 10000))));
  select id into t from public.delivery_invoices where doc_no = dn || 'E';
  perform public.app_hh_cu_xoa(t, 'tải nhầm');
  o := o || ' | 11 ' || case when not exists (select 1 from public.delivery_invoices where id = t) then 'ĐẠT' else 'HỎNG chưa xoá' end;
  -- 12. phiếu chưa có tổng tiền (0 / trống) không tích được — tránh lỗi ràng buộc lúc trả (soát mã 08/12)
  select * into ri from public.delivery_invoices where id = v_cu; ri.total := 0;
  o := o || ' | 12 ' || case when public.app__hh_tt_ly_do(ri) = 'Phiếu chưa có tổng tiền' then 'ĐẠT' else 'HỎNG ' || coalesce(public.app__hh_tt_ly_do(ri), 'null') end;
  ri.total := null; o := o || ' | 12b ' || case when public.app__hh_tt_ly_do(ri) = 'Phiếu chưa có tổng tiền' then 'ĐẠT' else 'HỎNG tổng trống vẫn tích được' end;
  -- 13. Chốt tháng tài chính không còn việc "Chốt tháng hàng hoá"
  o := o || ' | 13 ' || case when public.app__tien_dk(br, '2026-11')::text not like '%hh_chot%' then 'ĐẠT' else 'HỎNG còn việc hh_chot' end;
end;
