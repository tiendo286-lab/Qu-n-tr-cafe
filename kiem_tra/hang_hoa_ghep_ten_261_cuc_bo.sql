-- Bài thử cho supabase/261_hang_hoa_ghep_ten_mon.sql (nhân viên gõ sai tên món). Dữ liệu giả, REPORT>> tự hoàn tác.
-- Chạy trên Postgres cục bộ (sau tệp 261): PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_ghep_ten_261_cuc_bo.sql
-- tệp 271 bỏ cách nhân viên tự gõ món nhận hàng không hoá đơn (máy chủ chặn tạo mới) → bài thử dựng sẵn lần nhận kiểu cũ (như dữ liệu cũ còn trên máy chủ) rồi lưu món bằng hàm thật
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
declare s text; a bigint; b bigint; c bigint; kid bigint; n int; rep text;
begin
  create temp table _k(ten text, dat boolean, ghi text) on commit drop;

  -- (1) chọn đúng món ngay lúc ghép phiếu xuất
  a := pg_temp.nhan();
  s := pg_temp.px('G261-A', a, jsonb_build_array(jsonb_build_object('line_id', pg_temp.ln(a, 'cốt xả'), 'code', 'S1', 'name', 'NƯỚC CỐT SẢ', 'unit', 'Chai'),
                                                 jsonb_build_object('line_id', pg_temp.ln(a, 'sữa tươi'), 'code', 'V1', 'name', 'SỮA TƯƠI VINAMILK', 'unit', 'Hộp')));
  insert into _k values ('1 ghép kèm cặp tên: chạy được', s like 'OK %', s);
  s := pg_temp.mon(a); insert into _k values ('1 ba món đều khớp phiếu, không còn món ngoài phiếu', s = 'Cam 3/3/∅, NƯỚC CỐT SẢ 2/2/∅, SỮA TƯƠI VINAMILK 2/2/∅', s);
  select count(*) into n from public.delivery_events where invoice_id = a and kind = 'ghep_ten'; insert into _k values ('1 lịch sử phiếu ghi 2 lần ghép tên', n = 2, n::text);
  s := pg_temp.soat(a); insert into _k values ('1 quản lý đối soát xong', s like 'OK %', s);
  select count(*) into n from public.delivery_invoices where split_from = a; insert into _k values ('1 không tách phiếu hàng thừa', n = 0, n::text);
  select count(*) into n from public.delivery_followups where invoice_id = a and status = 'cho'; insert into _k values ('1 không có món thiếu', n = 0, n::text);

  -- cặp sai: dòng không thuộc lần nhận / thiếu tên → chặn, không ghép nửa vời
  b := pg_temp.nhan();
  s := pg_temp.px('G261-X', b, jsonb_build_array(jsonb_build_object('line_id', pg_temp.ln(a, 'Cam'), 'code', 'S1', 'name', 'NƯỚC CỐT SẢ', 'unit', 'Chai')));
  insert into _k values ('cặp trỏ dòng của lần nhận khác: chặn', s like 'CHẶN %không còn trong lần nhận này%', s);
  s := pg_temp.px('G261-Y', b, jsonb_build_array(jsonb_build_object('line_id', pg_temp.ln(b, 'cốt xả'), 'code', 'S1', 'name', ' ', 'unit', 'Chai')));
  insert into _k values ('cặp thiếu tên món: chặn', s like 'CHẶN %Chưa chọn món%', s);
  select count(*) into n from public.delivery_invoices where id = b and doc_no is null and state = 'cho_hoa_don'; insert into _k values ('bị chặn thì lần nhận vẫn chờ ghép', n = 1, n::text);

  -- (2) ghép như cũ (không chọn) → tách hàng thừa + thiếu; kế toán gộp tên sau
  s := pg_temp.px('G261-B', b, null); insert into _k values ('2 ghép không cặp: như cũ', s like 'OK %', s);
  s := pg_temp.soat(b); insert into _k values ('2 quản lý đối soát xong', s like 'OK %', s);
  select id into kid from public.delivery_invoices where split_from = b; s := pg_temp.mon(kid);
  insert into _k values ('2 tách phiếu hàng thừa 2 món (như lỗi thật)', s = 'cốt xả ∅/2/2, sữa tươi ∅/2/2', coalesce(s, '∅'));
  select count(*) into n from public.delivery_followups where invoice_id = b and status = 'cho' and kind = 'bu'; insert into _k values ('2 hai món thiếu', n = 2, n::text);
  -- chặn
  s := pg_temp.thu('ql2', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('quản lý quán khác không gộp được (tệp 272: quản lý quán mình gộp được)', s like 'CHẶN %', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('nhân viên không gộp được', s like 'CHẶN %', s);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'sữa tươi'))); insert into _k values ('đích không có trên phiếu: chặn', s like 'CHẶN %có trên phiếu xuất%', s);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'Cam'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('món có trên phiếu không gộp đi được', s like 'CHẶN %phiếu xuất không có%', s);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(a, 'NƯỚC CỐT SẢ'))); insert into _k values ('khác lần nhận: chặn', s like 'CHẶN %không cùng một lần nhận%', s);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(kid, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('dòng ở phiếu hàng thừa: chặn', s like 'CHẶN %', s);
  -- kế toán đã đối soát xong → phải Mở lại
  perform pg_temp.la('kt'); perform public.app_gh_kt_check(l.id) from public.delivery_lines l where l.invoice_id = b and (l.qty_invoice is not null or coalesce(l.qty_checked, l.qty_received, 0) > 0);
  s := pg_temp.goi('kt', format('public.app_gh_kt_done(%s)', b)); insert into _k values ('kế toán đối soát xong (chuẩn bị)', s like 'OK %', s);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('kế toán đã xong: chặn, bảo Mở lại', s like 'CHẶN %bấm Mở lại%', s);
  s := pg_temp.goi('kt', format('public.app_gh_kt_reopen(%s)', b)); insert into _k values ('kế toán Mở lại', s like 'OK %', s);
  -- gộp món thứ nhất
  s := pg_temp.goi('kt', format('public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'cốt xả'), pg_temp.ln(b, 'NƯỚC CỐT SẢ'))); insert into _k values ('2 gộp cốt xả → NƯỚC CỐT SẢ', s like 'OK %"bo_phieu_thua": false%', s);
  s := pg_temp.mon(b); insert into _k values ('2 lần nhận gốc: sả nhận 2, quản lý chốt 2, dòng sai bỏ', s = 'Cam 3/3/3, NƯỚC CỐT SẢ 2/2/2, SỮA TƯƠI VINAMILK 2/0/0, sữa tươi ∅/2/2', s);
  s := pg_temp.mon(kid); insert into _k values ('2 phiếu hàng thừa còn 1 món', s = 'sữa tươi ∅/2/2', coalesce(s, '∅'));
  select count(*) into n from public.delivery_followups where invoice_id = b and status = 'cho' and kind = 'bu'; insert into _k values ('2 còn 1 món thiếu', n = 1, n::text);
  select count(*) into n from public.delivery_photo_lines where line_id = pg_temp.ln(b, 'NƯỚC CỐT SẢ'); insert into _k values ('2 ảnh chuyển sang món đúng', n = 1, n::text);
  -- gộp món thứ hai → hết hàng thừa, xoá phiếu hàng thừa
  s := pg_temp.goi('kt', format('public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(b, 'sữa tươi'), pg_temp.ln(b, 'SỮA TƯƠI VINAMILK'))); insert into _k values ('2 gộp sữa tươi → bỏ phiếu hàng thừa', s like 'OK %"bo_phieu_thua": true%', s);
  select count(*) into n from public.delivery_invoices where id = kid; insert into _k values ('2 phiếu hàng thừa đã xoá', n = 0, n::text);
  select count(*) into n from public.delivery_followups where invoice_id = b and status = 'cho'; insert into _k values ('2 hết món thiếu', n = 0, n::text);
  select count(*) into n from public.delivery_events where invoice_id = b and kind = 'ghep_ten'; insert into _k values ('2 lịch sử ghi 2 lần gộp', n = 2, n::text);
  select count(*) into n from public.delivery_lines where invoice_id = b and kt_checked_at is null and qty_invoice is not null; insert into _k values ('2 món vừa gộp mất dấu khớp của kế toán (xem lại)', n = 2, n::text);
  perform pg_temp.la('kt'); perform public.app_gh_kt_check(l.id) from public.delivery_lines l where l.invoice_id = b and l.kt_checked_at is null;
  s := pg_temp.goi('kt', format('public.app_gh_kt_done(%s)', b)); insert into _k values ('2 kế toán đối soát xong lại', s like 'OK %', s);
  select total::text into s from public.delivery_invoices where id = b; insert into _k values ('2 tiền hoá đơn kho không đổi', s = '190000', s);

  -- gộp xong nhiều hơn phiếu (quản lý đã đối soát) → chặn
  c := pg_temp.nhan();
  perform pg_temp.la('chu'); perform public.app_gh_receipt_save(c, 1, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'Cam'), 'name', 'Cam', 'unit', 'Kg', 'qty', 3), jsonb_build_object('id', pg_temp.ln(c, 'cốt xả'), 'name', 'cốt xả', 'unit', 'hộp', 'qty', 2),
       jsonb_build_object('id', pg_temp.ln(c, 'sữa tươi'), 'name', 'sữa tươi', 'unit', 'hộp', 'qty', 2), jsonb_build_object('name', 'NƯỚC CỐT SẢ', 'unit', 'Chai', 'qty', 1)), null);
  perform public.app_gh_photo_add(c, 'gh' || c || '/b.jpg', array(select id from public.delivery_lines where invoice_id = c and name = 'NƯỚC CỐT SẢ'));
  s := pg_temp.px('G261-C', c, null); s := s || ' / ' || pg_temp.soat(c);
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(c, 'cốt xả'), pg_temp.ln(c, 'NƯỚC CỐT SẢ'))); insert into _k values ('gộp xong thừa hơn phiếu: chặn', s like 'CHẶN %nhiều hơn phiếu xuất%', s);
  -- phiếu hàng thừa đã ghép phiếu xuất → chặn
  select id into kid from public.delivery_invoices where split_from = c;
  s := pg_temp.goi('kt', format('public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 1, 'doc_no', 'G261-C2', 'ship_at', public.app__nh_today() || ' 08:00', 'total', 40000, 'merge_id', kid,
       'lines', '[{"code":"V1","name":"sữa tươi","unit":"hộp","qty":2,"price":20000,"amount":40000}]'::jsonb)));
  s := pg_temp.thu('kt', format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.ln(c, 'sữa tươi'), pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'))); insert into _k values ('hàng thừa đã ghép phiếu xuất: chặn, bảo Bỏ ghép', s like 'CHẶN %Bỏ ghép%', s);

  -- quyền
  insert into _k select 'hàm nội bộ ' || p.proname, not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname = 'app__gh_ghep_ten_doi';
  insert into _k select 'anon không gọi ' || p.proname, not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname = 'app_gh_ghep_ten';
  select string_agg(ten || ' :: ' || ghi, E'\n'), count(*) into rep, n from _k where not coalesce(dat, false);
  raise exception 'REPORT>> đạt %/% %', (select count(*) from _k where dat), (select count(*) from _k), coalesce(E'\nHỎNG:\n' || rep, '');
end $$;
