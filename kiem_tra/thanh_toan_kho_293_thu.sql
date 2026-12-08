-- Bài thử tệp 293 (thẻ Thanh toán kho hiện hết lần nhận): chạy SAU tệp 293, nối kết quả vào o. Dùng: kiem_tra/thu_bs.sh <bản sao> supabase/293_thanh_toan_kho_hien_het.sql kiem_tra/thanh_toan_kho_293_thu.sql
declare u_chu uuid; j jsonb; n_khd int; n_web int; th int;
begin
  select a.auth_user_id into u_chu from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u_chu, 'role', 'authenticated')::text, true);
  j := public.app_hh_tt(null, null);
  n_khd := (select count(*) from public.delivery_invoices where doc_no is null);
  n_web := (select count(*) from jsonb_array_elements(j -> 'rows') r where r ->> 'doc_no' is null);
  o := o || ' | 1 ' || case when n_web = n_khd then 'ĐẠT (' || n_web || ' lần nhận chưa có hoá đơn)' else 'HỎNG web ' || n_web || ' / có ' || n_khd end;
  o := o || ' | 2 ' || case when not exists (select 1 from jsonb_array_elements(j -> 'rows') r where r ->> 'doc_no' is null and coalesce(r ->> 'ly_do', '') = '') then 'ĐẠT (đều có lý do, không tích được)' else 'HỎNG có lần nhận chưa hoá đơn không lý do' end;
  th := (select count(distinct f.invoice_id) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id where f.kind = 'bu' and f.status = 'cho' and coalesce(public.app__hh_tra(i.id) ->> 'trang_thai', 'chua') <> 'xong');
  o := o || ' | 3 ' || case when (select count(*) from jsonb_array_elements(j -> 'rows') r where (r ->> 'thieu')::int > 0) = th then 'ĐẠT (' || th || ' phiếu còn thiếu chờ giao bù)' else 'HỎNG số phiếu còn thiếu' end;
  o := o || ' | 4 ' || case when (j -> 'tong') is not null and jsonb_array_length(j -> 'tong') >= 0 then 'ĐẠT bảng tổng vẫn chạy' else 'HỎNG' end;
end;
