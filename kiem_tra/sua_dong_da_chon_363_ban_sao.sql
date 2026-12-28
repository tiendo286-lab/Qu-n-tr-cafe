-- Bài thử cho supabase/363_sua_dong_da_chon.sql ("Sửa các dòng đã chọn" — Chủ cho máy sửa HRM trước khi Chốt ngày; anh Tiến chốt 28/12/2026).
-- Chạy trên BẢN SAO ở máy Mac (đã chạy tệp 363):  ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/sua_dong_da_chon_363_ban_sao.sql
-- Tự tìm hai ca bỏ ca có phạt 200.000đ ở hai ngày đã qua, chưa chốt, đã duyệt hết buổi, file HRM đã mới. REPORT>> tự hoàn tác; mọi ý phải "ok".
do $$
declare chu public.accounts; qlt public.accounts; c1 record; c2 record; o text := ''; j jsonb; msg text; n int; sid bigint; dg1 text; dg2 text; k1 text; k2 text; kk text;
  MAY constant text := 'bai-thu-363-may';
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null and coalesce(locked, 0) = 0 order by id limit 1;
  select * into qlt from public.accounts where system_role = 'ql_tong' and auth_user_id is not null and coalesce(locked, 0) = 0 order by id limit 1;
  select c.id, s.work_date d, s.shift ca, coalesce(b.display_code, b.code) cs, c.absent_id e, em.code ma into c1
    from public.shift_covers c join public.shift_reports s on s.id = c.report_id join public.branches b on b.id = s.branch_id join public.employees em on em.id = c.absent_id
   where c.fine = 200000 and s.work_date < to_char(public.vn_now()::date, 'YYYY-MM-DD') and public.app__thang_open(s.work_date) and not public.app__bln_ngay_khoa(s.work_date)
     and public.app__bln_file_moi(s.work_date) and (public.app__bln_ngay_tt(s.work_date) ->> 'chua_duyet')::int = 0
     and public.app__bln_viec_kiem(c.id, 'phat', 200000) is null
     and not exists (select 1 from public.hrm_sua_so z where z.k = 'lich:' || c.id)
   order by s.work_date, c.id limit 1;
  select c.id, s.work_date d, s.shift ca, coalesce(b.display_code, b.code) cs, c.absent_id e, em.code ma into c2
    from public.shift_covers c join public.shift_reports s on s.id = c.report_id join public.branches b on b.id = s.branch_id join public.employees em on em.id = c.absent_id
   where c.fine = 200000 and s.work_date < to_char(public.vn_now()::date, 'YYYY-MM-DD') and s.work_date > c1.d and public.app__thang_open(s.work_date) and not public.app__bln_ngay_khoa(s.work_date)
     and public.app__bln_file_moi(s.work_date) and (public.app__bln_ngay_tt(s.work_date) ->> 'chua_duyet')::int = 0
     and public.app__bln_viec_kiem(c.id, 'phat', 200000) is null
     and not exists (select 1 from public.hrm_sua_so z where z.k = 'lich:' || c.id)
   order by s.work_date, c.id limit 1;
  if c1.id is null or c2.id is null or chu.id is null or qlt.id is null then raise exception 'REPORT>> THIẾU DỮ LIỆU THỬ (cần 2 ca bỏ ca có phạt ở 2 ngày chưa chốt, 1 Chủ, 1 Quản lý tổng)'; end if;
  delete from public.hrm_may_giu;
  dg1 := c1.e || '||' || c1.cs || '|' || c1.ca || '|nghi'; dg2 := c2.e || '||' || c2.cs || '|' || c2.ca || '|nghi';
  k1 := 'bla:' || c1.e || ':' || replace(c1.d, '-', '') || ':121:3'; k2 := 'blb:' || replace(c1.d, '-', '') || ':123456';
  kk := 'bla:' || c1.e || ':' || replace(c1.d, '-', '') || ':122:3';   -- khoá của dòng khác: không bị khoá

  -- 1. Quản lý tổng không bấm được
  perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  begin
    perform public.app_bln_sua_som(c1.d, jsonb_build_array(jsonb_build_object('k', 'lich:' || c1.id, 'loai', 'lich', 'nguon', 'phat', 'd', c1.d, 'ca', c1.ca, 'cs', c1.cs, 'tien', 200000, 'e', c1.e, 'ma', c1.ma, 'ten', 'T', 'dong', dg1)), '[]'::jsonb);
    o := o || E'\n1 HỎNG: Quản lý tổng bấm được';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n1 ' || case when msg like 'Chỉ Chủ%' then 'ok' else 'HỎNG: ' || msg end; end;

  -- 2. Chủ: việc vào sổ, đánh dấu sửa trước, khoá dòng (bỏ khoá ngày khác / khoá sai dạng), có lịch sử
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_bln_sua_som(c1.d, jsonb_build_array(jsonb_build_object('k', 'lich:' || c1.id, 'loai', 'lich', 'nguon', 'phat', 'd', c1.d, 'ca', c1.ca, 'cs', c1.cs, 'tien', 200000, 'e', c1.e, 'ma', c1.ma, 'ten', 'T', 'dong', dg1)),
         jsonb_build_array(jsonb_build_object('dong', dg1, 'ks', jsonb_build_array(k1, k2, 'bla:1:20200101:121:3', 'sai dang')),
                           jsonb_build_object('dong', 'dong-khong-co-viec', 'ks', jsonb_build_array(kk))));
  select id into sid from public.hrm_sua_so where k = 'lich:' || c1.id and trang = 'cho' and som and dong = dg1;
  o := o || E'\n2a ' || case when sid is not null then 'ok' else 'HỎNG: việc không vào sổ / không đánh dấu' end;
  o := o || E'\n2b ' || case when (select ks from public.bln_dong_khoa where ngay = c1.d and dong = dg1) @> array[k1, k2]
                              and (select cardinality(ks) from public.bln_dong_khoa where ngay = c1.d and dong = dg1) = 2
                              and (select count(*) from public.bln_dong_khoa where ngay = c1.d) = 1 then 'ok' else 'HỎNG: khoá dòng sai' end;
  o := o || E'\n2c ' || case when (select count(*) from public.bln_ngay_ls where ngay = c1.d and loai = 'sua_som') = 2 then 'ok' else 'HỎNG: lịch sử' end;
  o := o || E'\n2d ' || case when (j -> 'may' ->> 'tong')::int >= 1 and j -> 'chot' = 'null'::jsonb then 'ok' else 'HỎNG: mục ngày ' || j::text end;
  o := o || E'\n2e ' || case when (public.app_bln_ngay_doc(c1.d) -> 'khoa' -> 0 ->> 'dong') = dg1 then 'ok' else 'HỎNG: doc.khoa' end;

  -- 3. máy nhận việc của ngày chưa chốt; ngày đó có trong ngay_nut
  j := public.app_hrm_may_viec(MAY);
  o := o || E'\n3a ' || case when exists (select 1 from jsonb_array_elements(j -> 'lam') z where (z ->> 'id')::bigint = sid) then 'ok' else 'HỎNG: máy không nhận việc' end;
  o := o || E'\n3b ' || case when j -> 'ngay_nut' ? c1.d then 'ok' else 'HỎNG: ngay_nut thiếu ngày' end;

  -- 4. khoá lựa chọn của dòng: không đổi được; khoá dòng khác vẫn đổi được
  begin perform public.app_bc_hrm_xong(left(c1.d, 7), k1, true); o := o || E'\n4a HỎNG: vẫn đổi được lựa chọn của dòng đã khoá';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n4a ' || case when msg like 'Dòng này máy đã nhận%' then 'ok' else 'HỎNG: ' || msg end; end;
  begin perform public.app_bc_hrm_xong(left(c1.d, 7), k2, false); o := o || E'\n4b HỎNG: vẫn bỏ được dấu của dòng đã khoá';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n4b ' || case when msg like 'Dòng này máy đã nhận%' then 'ok' else 'HỎNG: ' || msg end; end;
  begin perform public.app_bc_hrm_xong(left(c1.d, 7), kk, true); o := o || E'\n4c ok';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n4c HỎNG: ' || msg; end;

  -- 5. bấm lại cùng việc: không có việc mới
  begin
    perform public.app_bln_sua_som(c1.d, jsonb_build_array(jsonb_build_object('k', 'lich:' || c1.id, 'loai', 'lich', 'nguon', 'phat', 'd', c1.d, 'ca', c1.ca, 'cs', c1.cs, 'tien', 200000, 'e', c1.e, 'ma', c1.ma, 'ten', 'T', 'dong', dg1)), '[]'::jsonb);
    o := o || E'\n5 HỎNG: bấm lại vẫn nhận';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n5 ' || case when msg like 'Không có việc nào%' then 'ok' else 'HỎNG: ' || msg end; end;

  -- 6. máy báo xong: việc "đã làm", ghi lịch sử máy dù ngày chưa chốt
  perform public.app_hrm_may_ket(sid, true, null, MAY);
  o := o || E'\n6a ' || case when (select trang from public.hrm_sua_so where id = sid) = 'da_lam' then 'ok' else 'HỎNG: trạng thái việc' end;
  o := o || E'\n6b ' || case when (select count(*) from public.bln_ngay_ls where ngay = c1.d and loai = 'may') = 2 then 'ok' else 'HỎNG: lịch sử máy' end;

  -- 7. máy báo lỗi một việc khác rồi Chủ thử lại (ngày 2)
  j := public.app_bln_sua_som(c2.d, jsonb_build_array(jsonb_build_object('k', 'lich:' || c2.id, 'loai', 'lich', 'nguon', 'phat', 'd', c2.d, 'ca', c2.ca, 'cs', c2.cs, 'tien', 200000, 'e', c2.e, 'ma', c2.ma, 'ten', 'T', 'dong', dg2)),
         jsonb_build_array(jsonb_build_object('dong', dg2, 'ks', jsonb_build_array('bla:' || c2.e || ':' || replace(c2.d, '-', '') || ':121:3'))));
  select id into sid from public.hrm_sua_so where k = 'lich:' || c2.id and trang = 'cho' and som;
  perform public.app_hrm_may_ket(sid, false, 'thử lỗi', MAY);
  j := public.app_bln_sua_som(c2.d, '[]'::jsonb, '[]'::jsonb, array[sid]);
  o := o || E'\n7 ' || case when (select trang from public.hrm_sua_so where id = sid) = 'cho' then 'ok' else 'HỎNG: thử lại' end;

  -- 8. Mở lại dòng (ngày 2, việc còn chờ): Quản lý tổng không được; Chủ: việc huỷ, hết khoá, máy không còn nhận
  perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_bln_dong_mo(c2.d, dg2); o := o || E'\n8a HỎNG: Quản lý tổng mở được dòng';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n8a ' || case when msg like 'Chỉ Chủ%' then 'ok' else 'HỎNG: ' || msg end; end;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_bln_dong_mo(c2.d, dg2);
  o := o || E'\n8b ' || case when (select trang from public.hrm_sua_so where id = sid) = 'huy' and not exists (select 1 from public.bln_dong_khoa where ngay = c2.d)
                              and exists (select 1 from public.bln_ngay_ls where ngay = c2.d and loai = 'mo_dong' and dong = dg2) then 'ok' else 'HỎNG: mở lại dòng' end;
  j := public.app_hrm_may_viec(MAY);
  o := o || E'\n8c ' || case when not exists (select 1 from jsonb_array_elements(j -> 'lam') z where (z ->> 'id')::bigint = sid) and not (j -> 'ngay_nut' ? c2.d) then 'ok' else 'HỎNG: máy vẫn nhận việc đã huỷ' end;
  begin perform public.app_bln_dong_mo(c2.d, dg2); o := o || E'\n8d HỎNG: mở hai lần';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n8d ' || case when msg like 'Dòng này không khoá%' then 'ok' else 'HỎNG: ' || msg end; end;

  -- 9. Mở lại dòng đã làm (ngày 1): việc đã làm giữ nguyên, hết khoá → đổi lựa chọn được
  perform public.app_bln_dong_mo(c1.d, dg1);
  begin perform public.app_bc_hrm_xong(left(c1.d, 7), k1, true);
    o := o || E'\n9 ' || case when (select trang from public.hrm_sua_so where k = 'lich:' || c1.id and som) = 'da_lam' then 'ok' else 'HỎNG: việc đã làm bị đổi' end;
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n9 HỎNG: ' || msg; end;

  -- 10. Chốt ngày bỏ khoá dòng của ngày; ngày đã chốt thì không "sửa trước" nữa
  insert into public.bln_dong_khoa(ngay, dong, ks, luc) values (c2.d, dg2, array['bla:1:' || replace(c2.d, '-', '') || ':121:3'], public.vn_now_text());
  perform public.app_bln_ngay_chot(c2.d, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '{}'::bigint[], '[]'::jsonb);
  o := o || E'\n10a ' || case when not exists (select 1 from public.bln_dong_khoa where ngay = c2.d) then 'ok' else 'HỎNG: chốt ngày còn khoá dòng' end;
  begin
    perform public.app_bln_sua_som(c2.d, jsonb_build_array(jsonb_build_object('k', 'lich:' || c2.id, 'loai', 'lich', 'nguon', 'phat', 'd', c2.d, 'ca', c2.ca, 'cs', c2.cs, 'tien', 200000, 'e', c2.e, 'ma', c2.ma, 'ten', 'T', 'dong', dg2)), '[]'::jsonb);
    o := o || E'\n10b HỎNG: ngày đã chốt vẫn sửa trước được';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n10b ' || case when msg like '%đã chốt%' then 'ok' else 'HỎNG: ' || msg end; end;

  -- 11. ngày hôm nay / khoản ngoài ca / thiếu dòng: từ chối
  begin perform public.app_bln_sua_som(to_char(public.vn_now()::date, 'YYYY-MM-DD'), '[{"k":"lich:1","dong":"x"}]'::jsonb, '[]'::jsonb); o := o || E'\n11a HỎNG';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n11a ' || case when msg like 'Ngày chưa qua%' then 'ok' else 'HỎNG: ' || msg end; end;
  begin perform public.app_bln_sua_som(c1.d, '[{"k":"kh:1","nguon":"kh","dong":"x"}]'::jsonb, '[]'::jsonb); o := o || E'\n11b HỎNG';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n11b ' || case when msg like 'Việc không hợp lệ%' then 'ok' else 'HỎNG: ' || msg end; end;
  begin perform public.app_bln_sua_som(c1.d, '[{"k":"lich:1","nguon":"phat"}]'::jsonb, '[]'::jsonb); o := o || E'\n11c HỎNG';
  exception when others then get stacked diagnostics msg = message_text; o := o || E'\n11c ' || case when msg like 'Việc không hợp lệ%' then 'ok' else 'HỎNG: ' || msg end; end;

  raise exception 'REPORT>> %', o;
end $$;
