-- Bài thử cục bộ cho supabase/275_thap_con_lai.sql (CSDL thử có seed.sql, đã chạy tới 275). Dữ liệu giả, tự hoàn tác, cuối luôn REPORT>> n/n ĐẠT.
-- CHỈ chạy trên Postgres cục bộ (đổi đồng hồ vn_now trong bài). Phần "deadlock" (a3b.12) thử bằng hai kết nối song song, xem ghi chú cuối tệp.
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
create function pg_temp.tep(p text) returns jsonb language sql as $$
  select jsonb_build_object('ma_ca', 'T275-' || md5(p), 'store', 'Quán thử 275', 'open', p, 'close', '05/11/2026 11:00', 'dau', 900000, 'cuoi', 1600000, 'net', 1000000, 'hd', 20, 'tong', 1700000,
    'pay', jsonb_build_array(jsonb_build_object('name', 'Tiền mặt', 'amount', 700000), jsonb_build_object('name', 'Chuyển khoản', 'amount', 300000)), 'items', '[]'::jsonb, 'groups', '[]'::jsonb) $$;
do $thu$
declare s text; n int; f text;
begin
  perform pg_temp.gio('2026-12-03 10:00:00');

  -- ===== a10.14 tháng 11/2026
  perform pg_temp.ok(public.app__thang_vn('2026-11-05') = '11/2026' and public.app__thang_vn('2026-11') = '11/2026', 'app__thang_vn: 2026-11-05 → 11/2026');
  foreach f in array array['app__hh_lock_inv', 'app__hh_lock_line', 'app_dg_add', 'app_dg_delete', 'app_dg_edit', 'app_dg_resolve', 'app_dg_restore', 'app_ext_entry_save',
      'app_ka_delete', 'app_ka_edit', 'app_kho_huy', 'app_kho_tra', 'app_hh_month_lock'] loop
    select count(*) into n from pg_proc p where p.proname = f and pg_get_functiondef(p.oid) ~ 'raise exception ''[^'']*%[^'']*'', left\([^)]*, 7\)';
    perform pg_temp.ok(n = 0 and exists (select 1 from pg_proc p where p.proname = f and pg_get_functiondef(p.oid) like '%app__thang_vn(%'), f || ': câu báo tháng dùng 11/2026');
  end loop;
  insert into public.hh_month_closes(month) values ('2026-10') on conflict do nothing;
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_hh_month_lock(''2026-10'')'), '%Tháng 10/2026 đã chốt rồi%', 'chốt tháng hàng hoá lần 2: câu báo 10/2026');
  -- tiền ở app_hh_month_pay đã dùng app__vnd (1.234.567đ)
  perform pg_temp.ok(pg_get_functiondef('public.app_hh_month_pay'::regproc) like '%app__vnd(owe)%' and public.app__vnd(1234567) = '1.234.567đ', 'app_hh_month_pay: tiền kiểu 1.234.567đ');

  -- ===== a10.15 không còn chỉ tới menu đã bỏ
  foreach f in array array['Quản lý ca › Âm tiền', 'Thu chi › Công nợ', 'Cài đặt › Người vay', 'tab Đối soát Fabi', 'ở Đối soát Fabi', 'tab Đối soát tiền', 'Hàng hoá › Đối soát',
      'Hàng hóa › Kiểm soát', 'Chốt tháng › Sổ quỹ', 'Hàng hoá › Nhận hàng.', 'Hàng hoá › Nhận hàng ('] loop
    select count(*) into n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and position(f in pg_get_functiondef(p.oid)) > 0;
    perform pg_temp.ok(n = 0, 'không còn câu chỉ tới "' || f || '" (còn ' || n || ' hàm)');
  end loop;
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_loan_save(null, ''{}''::jsonb)'), '%Quản lý ca › Công nợ%', 'thêm khoản vay (đã bỏ): chỉ tới Quản lý ca › Công nợ');

  -- ===== a10.16 tên mục thay mã
  perform pg_temp.ok(public.app__recon_field_label('pos_cash') = 'Tiền mặt theo Fabi' and public.app__recon_field_label('la') = 'la', 'tên mục số liệu: pos_cash → Tiền mặt theo Fabi');
  perform pg_temp.ok(pg_get_functiondef('public.app_ca_recon_save'::regproc) like '%không được âm.'', public.app__recon_field_label(k)%'
    and pg_get_functiondef('public.app_ca_submit_unified'::regproc) like '%Chưa đủ số liệu %.'', public.app__ca_item_label(it)%', 'app_ca_recon_save / app_ca_submit_unified: báo tên mục');

  -- ===== a3.10 ngày file Fabi
  perform pg_temp.ok(public.app__fabi_ngay_chuan('5/11/2026 6:30') = '05/11/2026 06:30', 'd/m/yyyy h:mm → 05/11/2026 06:30');
  perform pg_temp.ok(public.app__fabi_ngay_chuan('05/11/2026 06:30:15') = '05/11/2026 06:30:15', 'dd/mm/yyyy giữ nguyên');
  perform pg_temp.ok(public.app__fabi_ngay_chuan('46331.270833') = '05/11/2026 06:30', 'số ngày Excel 46331.270833 → 05/11/2026 06:30 (được ' || coalesce(public.app__fabi_ngay_chuan('46331.270833'), 'null') || ')');
  perform pg_temp.ok(public.app__fabi_ngay_chuan('5/11/2026') = '5/11/2026' and public.app__fabi_ngay_chuan('abc') = 'abc', 'chỉ có ngày / chữ lạ: giữ nguyên (để chặn)');
  insert into public.fabi_stores(store_name, branch_id) values ('Quán thử 275', 1) on conflict do nothing;
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fabi_upload(jsonb_build_array(%L::jsonb))', pg_temp.tep('5/11/2026 6:30'))), 'OK', 'tải file ngày d/m/yyyy: nhận');
  perform pg_temp.ok((select work_date || ' ' || shift || ' ' || open_at from public.fabi_shifts where ma_ca = 'T275-' || md5('5/11/2026 6:30')) = '2026-11-05 Sáng 2026-11-05 06:30', 'file d/m/yyyy lưu đúng ngày 2026-11-05, ca Sáng');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fabi_upload(jsonb_build_array(%L::jsonb))', pg_temp.tep('46331.6875'))), 'OK', 'tải file ngày số Excel: nhận');
  perform pg_temp.ok((select work_date || ' ' || shift from public.fabi_shifts where ma_ca = 'T275-' || md5('46331.6875')) = '2026-11-05 Tối', 'file số Excel lưu đúng ngày 2026-11-05, ca Tối (16:30)');
  s := pg_temp.loi('chu', format('select public.app_fabi_upload(jsonb_build_array(%L::jsonb))', pg_temp.tep('Thứ năm 5 tháng 11')));
  perform pg_temp.la(s, '%không đọc được ngày / giờ mở ca%KHÔNG được nhận%', 'ngày mở không đọc được: CHẶN, báo rõ');
  perform pg_temp.ok(not exists (select 1 from public.fabi_shifts where ma_ca = 'T275-' || md5('Thứ năm 5 tháng 11')), 'file bị chặn: không lưu');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_fabi_upload(jsonb_build_array(%L::jsonb))', pg_temp.tep(''))), '%thiếu ngày / giờ mở ca%', 'thiếu ngày mở: chặn như cũ');
  -- nhiều file một lượt (một file hỏng): file tốt vẫn nhận, file hỏng báo riêng
  perform pg_temp.dn('chu');
  select string_agg(x ->> 'status', ',' order by x ->> 'ma_ca') into s from jsonb_array_elements(public.app_fabi_upload(jsonb_build_array(pg_temp.tep('6/11/2026 12:30'), pg_temp.tep('xx/11/2026')))) x;
  perform pg_temp.ok(s like '%khong_nhan%' and exists (select 1 from public.fabi_shifts where ma_ca = 'T275-' || md5('6/11/2026 12:30') and work_date = '2026-11-06'), 'hai file một lượt: file tốt nhận, file hỏng bị chặn (' || coalesce(s, '') || ')');

  -- ===== a3b.12 khoá theo thứ tự cố định (thử song song ở ngoài; ở đây kiểm có đoạn khoá trước)
  perform pg_temp.ok(pg_get_functiondef('public.app_fabi_upload'::regproc) like '%for k275 in select distinct hashtext(''fabi_nhom:''%order by 1 loop%order by r.id loop%', 'app_fabi_upload: khoá nhóm ca + phiếu ca theo thứ tự trước khi ghi');

  -- ===== a2.22 Chốt ca vĩnh viễn: web không gọi được nữa
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.app_stc_ca_final(bigint)', 'execute') and not has_function_privilege('anon', 'public.app_stc_ca_final(bigint)', 'execute'), 'app_stc_ca_final: đã thu hồi quyền gọi từ web');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.app__fabi_ngay_chuan(text)', 'execute') and not has_function_privilege('authenticated', 'public.app__thang_vn(text)', 'execute'), 'hàm phụ mới: web không gọi được');
  perform pg_temp.ok(exists (select 1 from public.app_migrations where file = '275_thap_con_lai.sql'), 'sổ tệp đã ghi 275');

  raise exception 'REPORT>> %/% ĐẠT%', (select count(*) from kq where ok), (select count(*) from kq),
    (select string_agg(E'\n' || case when ok then 'ĐẠT ' else 'HỎNG ' end || k.i || '. ' || k.m, '' order by k.i) from kq k);
end $thu$;
-- a3b.12 thử song song (ngoài tệp này): hai kết nối cùng tải hai file của hai ca, thứ tự ngược nhau, có trễ 0,5 giây sau mỗi file —
-- trước tệp 275: một bên "deadlock detected"; sau tệp 275: cả hai xong (bên sau chờ bên trước).
