-- Bài thử tệp 367 (Quản lý tổng trả ngoài) trên CSDL CỤC BỘ / bản sao đã chạy tệp 367. Tự hoàn tác (RAISE cuối).
-- Chạy: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/quan_ly_tra_ngoai_367_cuc_bo.sql  → dòng "REPORT>> … 0 hỏng"
-- Bản sao không có storage.buckets thật: bài tự thêm tệp ảnh giả vào storage.objects.
do $t$
declare o text := ''; hong int := 0; dat int := 0; ch uuid; a jsonb; b jsonb; id1 bigint; st text; n0 int; n1 int; e text; anh text := 'qlt/thu/367.jpg';
  procedure_ok boolean;
begin
  select auth_user_id into ch from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', ch, 'role', 'authenticated')::text, true);
  insert into storage.objects(bucket_id, name) values ('tra-luong', anh);
  -- hai ca chưa trả của cùng tháng 12 (đang mở)
  select x into a from jsonb_array_elements(public.app__tm_nguoi('2026-12-01', '2026-12-31')) x where x ->> 'st' = 'chua' order by x ->> 'date' limit 1;
  select x into b from jsonb_array_elements(public.app__tm_nguoi('2026-12-01', '2026-12-31')) x where x ->> 'st' = 'chua' and x <> a order by x ->> 'date' limit 1;
  if a is null or b is null then raise exception 'REPORT>> không có đủ 2 ca chưa trả tháng 12 để thử'; end if;
  n0 := public.app__fin_tm_con((a ->> 'branch_id')::bigint, '2026-12');

  -- 1. chia lệch số tiền → từ chối
  begin perform public.app_tm_qlt_luu(null, '2026-12-30', 300000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗1 chia lệch vẫn lưu';
  exception when others then if sqlerrm like 'Phải chia đủ đúng%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗1 ' || sqlerrm; end if; end;
  -- 2. không có ảnh trong kho → từ chối
  begin perform public.app_tm_qlt_luu(null, '2026-12-30', 100000, 'qlt/khong/co.jpg', jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗2 không ảnh vẫn lưu';
  exception when others then if sqlerrm like 'Không thấy ảnh%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗2 ' || sqlerrm; end if; end;
  -- 3. ngày chuyển trước ngày ca → từ chối
  begin perform public.app_tm_qlt_luu(null, '2026-11-15', 100000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗3 ngày trước ca vẫn lưu';
  exception when others then if sqlerrm like 'Ngày chuyển khoản % trước ngày làm%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗3 ' || sqlerrm; end if; end;
  -- 4. ngày sau hôm nay → từ chối
  begin perform public.app_tm_qlt_luu(null, '2099-01-01', 100000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗4 ngày tương lai vẫn lưu';
  exception when others then if sqlerrm like '%sau hôm nay%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗4 ' || sqlerrm; end if; end;
  -- 5. người không phải diện trả ngoài → từ chối
  begin perform public.app_tm_qlt_luu(null, '2026-12-30', 100000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', -5, 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗5 người lạ vẫn lưu';
  exception when others then dat := dat + 1; end;

  -- 6. lưu đúng 2 ca → cả hai thành "da", đúng số tiền, đếm chặn Chốt tháng giảm
  id1 := public.app_tm_qlt_luu(null, '2026-12-30', 250000, anh, jsonb_build_array(
    jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000),
    jsonb_build_object('report_id', b -> 'report_id', 'employee_id', b -> 'employee_id', 'amount', 150000)), '[]');
  select x ->> 'st' || ':' || (x ->> 'tien') into st from jsonb_array_elements(public.app__tm_nguoi(a ->> 'date', a ->> 'date')) x where x -> 'report_id' = a -> 'report_id' and x -> 'employee_id' = a -> 'employee_id';
  if st = 'da:100000' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗6a ' || coalesce(st, 'null'); end if;
  select x ->> 'st' || ':' || (x ->> 'tien') into st from jsonb_array_elements(public.app__tm_nguoi(b ->> 'date', b ->> 'date')) x where x -> 'report_id' = b -> 'report_id' and x -> 'employee_id' = b -> 'employee_id';
  if st = 'da:150000' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗6b ' || coalesce(st, 'null'); end if;
  n1 := public.app__fin_tm_con((a ->> 'branch_id')::bigint, '2026-12');
  if n1 < n0 then dat := dat + 1; else hong := hong + 1; o := o || ' ✗6c đếm chặn ' || n0 || '→' || n1; end if;
  -- 7. app_tm_thang trả lần chuyển
  if (select count(*) from jsonb_array_elements(public.app_tm_thang('2026-12') -> 'qlt') q where (q ->> 'id')::bigint = id1 and (q ->> 'amount')::bigint = 250000 and jsonb_array_length(q -> 'dong') = 2) = 1 then dat := dat + 1; else hong := hong + 1; o := o || ' ✗7 qlt'; end if;
  -- 8. Ghép / Bỏ ghép thường không được đụng dòng Quản lý tổng
  begin perform public.app_tm_ghep(-1, 'qlt:' || id1, '[]', '[]'); hong := hong + 1; o := o || ' ✗8 bỏ ghép được dòng QLT';
  exception when others then if sqlerrm like 'Lần Quản lý tổng trả ngoài sửa ở khung%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗8 ' || sqlerrm; end if; end;
  -- 9. sửa với p_da_thay cũ → từ chối (hai máy)
  begin perform public.app_tm_qlt_luu(id1, '2026-12-30', 100000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000)), '[]');
    hong := hong + 1; o := o || ' ✗9 sửa không cần dòng đang thấy';
  exception when others then if sqlerrm like '%vừa được sửa ở máy khác%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗9 ' || sqlerrm; end if; end;
  -- 10. sửa đúng: chỉ còn ca a 120.000 → ca b về chưa
  perform public.app_tm_qlt_luu(id1, '2026-12-30', 120000, anh, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 120000)),
    jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 100000), jsonb_build_object('report_id', b -> 'report_id', 'employee_id', b -> 'employee_id', 'amount', 150000)));
  select x ->> 'st' into st from jsonb_array_elements(public.app__tm_nguoi(b ->> 'date', b ->> 'date')) x where x -> 'report_id' = b -> 'report_id' and x -> 'employee_id' = b -> 'employee_id';
  if st = 'chua' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗10 ca b ' || st; end if;
  -- 11. Tính lương HRM trên ca đã có Quản lý tổng trả → bị chặn như ca đã ghép
  begin perform public.app_tm_bo('hrm', (a ->> 'report_id')::bigint, (a ->> 'employee_id')::bigint, null, null, true);
    if (a ->> 'ngoai')::boolean then dat := dat + 1; else hong := hong + 1; o := o || ' ✗11 HRM được bật'; end if;
  exception when others then dat := dat + 1; end;
  -- 12. Chốt bảng công tháng 11 (đang mở lại) bị chặn khi còn ca chưa có nơi trả
  if exists (select 1 from jsonb_array_elements(public.app__tm_nguoi('2026-11-01', '2026-11-30')) x where x ->> 'st' in ('chua', 'doi')) then
    begin perform public.app_luong_khoa('2026-11'); hong := hong + 1; o := o || ' ✗12 chốt bảng công không bị chặn';
    exception when others then if sqlerrm like 'Còn % ca trả ngoài chưa có nơi trả%' then dat := dat + 1; else hong := hong + 1; o := o || ' ✗12 ' || sqlerrm; end if; end;
  else o := o || ' (12 bỏ qua: tháng 11 không còn ca chưa trả)'; end if;
  -- 13. xoá → về chưa, trả đường dẫn ảnh, bảng lần chuyển trống
  e := public.app_tm_qlt_xoa(id1, jsonb_build_array(jsonb_build_object('report_id', a -> 'report_id', 'employee_id', a -> 'employee_id', 'amount', 120000)));
  select x ->> 'st' into st from jsonb_array_elements(public.app__tm_nguoi(a ->> 'date', a ->> 'date')) x where x -> 'report_id' = a -> 'report_id' and x -> 'employee_id' = a -> 'employee_id';
  if st = 'chua' and e = anh and not exists (select 1 from public.tm_qlt where id = id1) and not exists (select 1 from public.cv_tra_tien where pay_report_id = -1) then dat := dat + 1; else hong := hong + 1; o := o || ' ✗13 ' || coalesce(st, 'null'); end if;
  -- 14. nhân viên thường không gọi được
  perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where system_role not in ('chu', 'ql_tong') and auth_user_id is not null order by id limit 1), 'role', 'authenticated')::text, true);
  begin perform public.app_tm_qlt_luu(null, '2026-12-30', 100000, anh, '[]', '[]'); hong := hong + 1; o := o || ' ✗14 người thường lưu được';
  exception when others then dat := dat + 1; end;
  raise exception 'REPORT>> % đạt, % hỏng%', dat, hong, o;
end $t$;
