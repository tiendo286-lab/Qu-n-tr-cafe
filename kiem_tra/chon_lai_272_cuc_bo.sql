-- Bài thử cho supabase/272_chon_lai_mon_dung.sql (mở phiếu nhận cũ gõ sai tên ra chọn lại món đúng). Dữ liệu giả, REPORT>> tự hoàn tác.
-- Chạy trên Postgres cục bộ (sau tệp 271, 272): PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/chon_lai_272_cuc_bo.sql
create or replace function pg_temp.khd_cu(p_branch bigint, p_lines jsonb, p_note text) returns bigint language plpgsql as $kc$
declare a public.accounts := public.app_account(); r bigint;
begin
  if not coalesce(public.app__gh_branch_ok(p_branch, public.app__nh_today()), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, receive_note)
  values (p_branch, public.app__nh_today(), a.id, 'khong_hd', 'cho_hoa_don', a.id, public.vn_now_text(), public.app__nh_today(), nullif(trim(coalesce(p_note, '')), '')) returning id into r;
  return public.app_gh_receipt_save(r, p_branch, p_lines, p_note);
end $kc$;
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 265 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
create or replace function pg_temp.la(p text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where login_name = p), 'role', 'authenticated')::text, true); end $$;
create or replace function pg_temp.goi(p text, q text) returns text language plpgsql as $$   -- giữ kết quả
declare r text; begin perform pg_temp.la(p); begin execute 'select (' || q || ')::text' into r; return 'OK ' || coalesce(r, ''); exception when others then return 'CHẶN ' || sqlerrm; end; end $$;
create or replace function pg_temp.thu(p text, q text) returns text language plpgsql as $$   -- luôn hoàn lại
declare n int; begin perform pg_temp.la(p); begin execute q; get diagnostics n = row_count; raise exception 'HOAN_LAI%', n; exception when others then return case when sqlerrm like 'HOAN_LAI%' then 'OK' else 'CHẶN ' || sqlerrm end; end; end $$;
-- lần nhận không hoá đơn: Cam 3 Kg, "cốt xả" 2 hộp, "sữa tươi" 2 hộp (có ảnh + hoá đơn giao)
create or replace function pg_temp.nhan() returns bigint language plpgsql as $$
declare r bigint; begin perform pg_temp.la('chu');
  r := pg_temp.khd_cu(1, jsonb_build_array(jsonb_build_object('name', 'Cam', 'unit', 'Kg', 'qty', 3), jsonb_build_object('name', 'cốt xả', 'unit', 'hộp', 'qty', 2),
       jsonb_build_object('name', 'sữa tươi', 'unit', 'hộp', 'qty', 2)), null);
  perform public.app_gh_photo_add(r, 'gh' || r || '/a.jpg', array(select id from public.delivery_lines where invoice_id = r));
  perform public.app_gh_deliv(r, 'gh' || r || '/hd.jpg', null); return r; end $$;
-- phiếu xuất của kho: Cam 3, NƯỚC CỐT SẢ 2 Chai, SỮA TƯƠI VINAMILK 2 Hộp
create or replace function pg_temp.px(d text, r bigint, pairs jsonb) returns text language plpgsql as $$
begin return pg_temp.goi('kt', format('public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 1, 'doc_no', d, 'ship_at', public.app__nh_today() || ' 07:00', 'total', 190000, 'merge_id', r, 'pairs', pairs,
  'lines', '[{"code":"C1","name":"Cam","unit":"Kg","qty":3,"price":30000,"amount":90000},{"code":"S1","name":"NƯỚC CỐT SẢ","unit":"Chai","qty":2,"price":30000,"amount":60000},{"code":"V1","name":"SỮA TƯƠI VINAMILK","unit":"Hộp","qty":2,"price":20000,"amount":40000}]'::jsonb))); end $$;
create or replace function pg_temp.soat(i bigint) returns text language plpgsql as $$
begin perform pg_temp.la('ql1'); perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = i and l.checked_at is null; return pg_temp.goi('ql1', format('public.app_gh_recon_done(%s)', i)); end $$;
create or replace function pg_temp.ln(i bigint, nm text) returns bigint language sql as $$ select id from public.delivery_lines where invoice_id = i and name = nm order by id limit 1 $$;
create or replace function pg_temp.mon(i bigint) returns text language sql as $$
  select string_agg(name || ' ' || coalesce(qty_invoice::int::text, '∅') || '/' || coalesce(qty_received::int::text, '∅') || '/' || coalesce(qty_checked::int::text, '∅'), ', ' order by name) from public.delivery_lines where invoice_id = i $$;
do $$
declare s text; a bigint; b bigint; kid bigint; n int; rep text;
begin
  create temp table _k(ten text, dat boolean, ghi text) on commit drop;
  -- danh sách hàng hoá: lấy từ một hoá đơn kho có sẵn (cơ sở 2)
  s := pg_temp.goi('kt', format('public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 2, 'doc_no', 'G272-DS', 'ship_at', public.app__nh_today() || ' 06:00', 'total', 90000,
       'lines', '[{"code":"S1","name":"NƯỚC CỐT SẢ","unit":"Chai","qty":1,"price":30000,"amount":30000},{"code":"V1","name":"SỮA TƯƠI VINAMILK","unit":"Hộp","qty":1,"price":20000,"amount":20000},{"code":"D1","name":"ĐƯỜNG BẮP","unit":"Can","qty":1,"price":40000,"amount":40000}]'::jsonb)));
  insert into _k values ('dựng hoá đơn kho làm danh sách', s like 'OK %', s);

  -- (A) lần nhận không hoá đơn kiểu cũ, quản lý đã đối soát, chưa ghép phiếu xuất → chọn lại món đúng
  a := pg_temp.nhan(); s := pg_temp.soat(a); insert into _k values ('A quản lý đối soát xong lần nhận cũ', s like 'OK %', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'cốt xả'), 'S1')); insert into _k values ('A nhân viên không chọn lại được', s like 'CHẶN %', s);
  s := pg_temp.thu('ql2', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'cốt xả'), 'S1')); insert into _k values ('A quản lý quán khác không chọn lại được', s like 'CHẶN %', s);
  s := pg_temp.goi('ql1', format('public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'cốt xả'), 'S1')); insert into _k values ('A quản lý quán mình chọn "cốt xả" = NƯỚC CỐT SẢ', s like 'OK %', s);
  select count(*) into n from public.delivery_lines where invoice_id = a and code = 'S1' and name = 'NƯỚC CỐT SẢ' and unit = 'Chai' and qty_received = 2 and qty_checked = 2;
  insert into _k values ('A đổi mã / tên / đơn vị, số nhận + số đối soát giữ nguyên', n = 1, n::text);
  select count(*) into n from public.delivery_photo_lines pl join public.delivery_lines l on l.id = pl.line_id where l.invoice_id = a and l.code = 'S1'; insert into _k values ('A ảnh giữ nguyên', n = 1, n::text);
  s := pg_temp.thu('kt', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'sữa tươi'), 'S1')); insert into _k values ('A chọn trùng món đã có: chặn', s like 'CHẶN %đã có món%', s);
  s := pg_temp.thu('kt', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'sữa tươi'), 'KHONG_CO')); insert into _k values ('A món không có trong danh sách: chặn', s like 'CHẶN %Danh sách hàng hoá%', s);
  perform pg_temp.goi('chu', 'public.app_hh_item_off(''D1'', true)');
  s := pg_temp.thu('kt', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'Cam'), 'D1')); insert into _k values ('A món ngừng dùng: chặn', s like 'CHẶN %ngừng dùng%', s);
  s := pg_temp.goi('kt', format('public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'sữa tươi'), 'V1')); insert into _k values ('A kế toán chọn "sữa tươi" = SỮA TƯƠI VINAMILK', s like 'OK %', s);
  s := pg_temp.thu('chu', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'SỮA TƯƠI VINAMILK'), 'V1')); insert into _k values ('A chọn lại món đã đúng: báo đã đúng', s like 'CHẶN %đã đúng%', s);
  select count(*) into n from public.delivery_events where invoice_id = a and kind = 'ghep_ten' and data ->> 'luc' = 'chon_lai'; insert into _k values ('A lịch sử ghi 2 lần chọn lại', n = 2, n::text);
  -- hoá đơn kho tới: ghép không cần chọn cặp → khớp hết, không tách hàng thừa
  s := pg_temp.px('G272-A', a, null); insert into _k values ('A ghép phiếu xuất', s like 'OK %', s);
  s := pg_temp.mon(a); insert into _k values ('A ba món đều khớp phiếu', s = 'Cam 3/3/3, NƯỚC CỐT SẢ 2/2/2, SỮA TƯƠI VINAMILK 2/2/2', s);
  select count(*) into n from public.delivery_invoices where split_from = a; insert into _k values ('A không tách phiếu hàng thừa', n = 0, n::text);
  s := pg_temp.thu('kt', format('select public.app_gh_chon_lai(%s, %L)', pg_temp.ln(a, 'Cam'), 'S1')); insert into _k values ('A đã ghép phiếu xuất: chặn, bảo dùng Món gõ sai tên', s like 'CHẶN %Món gõ sai tên%', s);

  -- (B) đã ghép phiếu xuất, món gõ sai thành hàng thừa → Gộp nay mở cho Quản lý quán (quán mình), Chủ, QLT
  b := pg_temp.nhan(); s := pg_temp.soat(b); s := pg_temp.px('G272-B', b, null); insert into _k values ('B ghép không cặp → tách hàng thừa', s like 'OK %', s);
  select id into kid from public.delivery_invoices where split_from = b; insert into _k values ('B có phiếu hàng thừa', kid is not null, coalesce(kid::text, ''));
  s := pg_temp.thu('nv1', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('B nhân viên không gộp được', s like 'CHẶN %', s);
  s := pg_temp.thu('ql2', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('B quản lý quán khác không gộp được', s like 'CHẶN %', s);
  s := pg_temp.goi('ql1', format('public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('B quản lý quán mình gộp được', s like 'OK %', s);
  s := pg_temp.goi('qlt', format('public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'sữa tươi'), pg_temp.ln(b, 'SỮA TƯƠI VINAMILK'))); insert into _k values ('B quản lý tổng gộp được', s like 'OK %', s);
  select count(*) into n from public.delivery_invoices where id = kid; insert into _k values ('B hết món thừa → bỏ phiếu hàng thừa', n = 0, n::text);

  -- quyền
  insert into _k select 'anon không gọi ' || p.proname, not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname = 'app_gh_chon_lai';
  insert into _k select 'web gọi được ' || p.proname, has_function_privilege('authenticated', p.oid, 'execute'), '' from pg_proc p where p.proname = 'app_gh_chon_lai';
  select string_agg(ten || ' :: ' || ghi, E'\n'), count(*) into rep, n from _k where not coalesce(dat, false);
  raise exception 'REPORT>> đạt %/% %', (select count(*) from _k where dat), (select count(*) from _k), coalesce(E'\nHỎNG:\n' || rep, '');
end $$;
