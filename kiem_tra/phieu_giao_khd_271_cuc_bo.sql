-- Bài thử cho supabase/271_phieu_giao_khong_hd.sql (phiếu giao không hoá đơn tạo trước, danh sách hàng hoá, mang trước một phần). Dữ liệu giả, REPORT>> tự hoàn tác.
-- Chạy trên Postgres cục bộ (sau tệp 271): PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/phieu_giao_khd_271_cuc_bo.sql
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- ql1 quản lý cơ sở 1 (tự hoàn tác cùng bài)
create or replace function pg_temp.la(p text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where login_name = p), 'role', 'authenticated')::text, true); end $$;
create or replace function pg_temp.goi(p text, q text) returns text language plpgsql as $$   -- giữ kết quả
declare r text; begin perform pg_temp.la(p); begin execute 'select (' || q || ')::text' into r; return 'OK ' || coalesce(r, ''); exception when others then return 'CHẶN ' || sqlerrm; end; end $$;
create or replace function pg_temp.thu(p text, q text) returns text language plpgsql as $$   -- luôn hoàn lại
declare n int; begin perform pg_temp.la(p); begin execute q; get diagnostics n = row_count; raise exception 'HOAN_LAI%', n; exception when others then return case when sqlerrm like 'HOAN_LAI%' then 'OK' else 'CHẶN ' || sqlerrm end; end; end $$;
create or replace function pg_temp.ln(i bigint, nm text) returns bigint language sql as $$ select id from public.delivery_lines where invoice_id = i and name = nm order by id limit 1 $$;
create or replace function pg_temp.mon(i bigint) returns text language sql as $$
  select string_agg(name || ' ' || coalesce(qty_plan::int::text, '∅') || '/' || coalesce(qty_invoice::int::text, '∅') || '/' || coalesce(qty_received::int::text, '∅'), ', ' order by name) from public.delivery_lines where invoice_id = i $$;
create or replace function pg_temp.khd(nguoi text, cs bigint, lines jsonb, wd text default null) returns text language sql as $$
  select pg_temp.goi(nguoi, format('public.app_hh_khd_save(null, %L::jsonb)', jsonb_build_object('branch_id', cs, 'work_date', coalesce(wd, public.app__nh_today()), 'note', 'thử', 'lines', lines))) $$;
do $$
declare s text; a bigint; b bigint; c bigint; n int; rep text; j jsonb; t text := public.app__nh_today();
begin
  create temp table _k(ten text, dat boolean, ghi text) on commit drop;
  -- hoá đơn kho cũ đã tải (nguồn của danh sách hàng hoá): SẢ, SỮA, ĐƯỜNG
  perform pg_temp.la('kt');
  c := public.app_nh_create(jsonb_build_object('branch_id', 2, 'doc_no', 'K270-0', 'ship_at', t || ' 06:00', 'total', 300000,
         'lines', '[{"code":"s1","name":"NƯỚC CỐT SẢ","unit":"Chai","qty":2,"price":30000,"amount":60000},{"code":"V1","name":"SỮA TƯƠI VINAMILK","unit":"Hộp","qty":10,"price":20000,"amount":200000},{"code":"D1","name":"ĐƯỜNG BẮP","unit":"Can","qty":1,"price":40000,"amount":40000}]'::jsonb));

  -- ===== danh sách hàng hoá
  s := pg_temp.goi('kt', 'public.app_hh_items()'); j := substr(s, 4)::jsonb;
  insert into _k values ('ds: kế toán thấy 3 món từ hoá đơn kho', jsonb_array_length(j -> 'items') >= 3 and (j ->> 'can_edit')::boolean, s);
  insert into _k values ('ds: mã viết hoa làm khoá (s1 → S1)', exists (select 1 from jsonb_array_elements(j -> 'items') x where x ->> 'key' = 'S1' and x ->> 'name' = 'NƯỚC CỐT SẢ'), '');
  s := pg_temp.goi('ql1', 'public.app_hh_items()'); insert into _k values ('ds: quản lý quán xem được (để chọn món), không sửa', s like 'OK %' and not (substr(s, 4)::jsonb ->> 'can_edit')::boolean, left(s, 80));
  s := pg_temp.goi('nv1', 'public.app_hh_items()'); insert into _k values ('ds: nhân viên không xem', s like 'CHẶN %', s);
  s := pg_temp.thu('ql1', 'select public.app_hh_item_off(''D1'', true)'); insert into _k values ('ds: quản lý quán không ngừng dùng được', s like 'CHẶN %', s);
  s := pg_temp.thu('ql1', 'select public.app_hh_item_add(''SIRO VẢI'', null, ''Chai'')'); insert into _k values ('ds: quản lý quán không thêm tay được', s like 'CHẶN %', s);
  s := pg_temp.goi('qlt', 'public.app_hh_item_add(''siro vải'', null, ''Chai'')'); insert into _k values ('ds: QLT thêm tay món chưa có hoá đơn', s = 'OK TAY:' || public.app__nh_norm('SIRO VẢI'), s);
  s := pg_temp.goi('kt', 'public.app_hh_item_add(''Nước cốt sả'', null, ''Chai'')'); insert into _k values ('ds: thêm trùng tên món đã có: chặn', s like 'CHẶN %đã có%', s);
  s := pg_temp.goi('kt', 'public.app_hh_item_add(''Siro đào'', null, '''')'); insert into _k values ('ds: thiếu đơn vị: chặn', s like 'CHẶN %đơn vị%', s);
  s := pg_temp.goi('chu', 'public.app_hh_item_off(''D1'', true)'); insert into _k values ('ds: chủ ngừng dùng ĐƯỜNG BẮP', s like 'OK%', s);

  -- ===== phiếu giao không hoá đơn
  s := pg_temp.khd('nv1', 1, '[{"key":"S1","qty":4}]'); insert into _k values ('phiếu: nhân viên không tạo được', s like 'CHẶN %', s);
  s := pg_temp.khd('ql1', 2, '[{"key":"S1","qty":4}]'); insert into _k values ('phiếu: quản lý quán khác không tạo được', s like 'CHẶN %cơ sở khác%', s);
  s := pg_temp.khd('ql1', 1, '[{"key":"D1","qty":1}]'); insert into _k values ('phiếu: món ngừng dùng: chặn', s like 'CHẶN %ngừng dùng%', s);
  s := pg_temp.khd('ql1', 1, '[{"key":"XX9","qty":1}]'); insert into _k values ('phiếu: món ngoài danh sách: chặn', s like 'CHẶN %không có trong danh sách%', s);
  s := pg_temp.khd('ql1', 1, '[{"key":"S1","qty":0}]'); insert into _k values ('phiếu: số lượng 0: chặn', s like 'CHẶN %số lượng%', s);
  s := pg_temp.khd('ql1', 1, '[{"key":"S1","qty":1},{"key":"S1","qty":2}]'); insert into _k values ('phiếu: một món hai dòng: chặn', s like 'CHẶN %hai lần%', s);
  s := pg_temp.khd('ql1', 1, '[{"key":"S1","qty":1}]', to_char(t::date - 1, 'YYYY-MM-DD')); insert into _k values ('phiếu: ngày giao trước hôm nay: chặn', s like 'CHẶN %trước hôm nay%', s);
  s := pg_temp.khd('ql1', 1, jsonb_build_array(jsonb_build_object('key', 'S1', 'qty', 4), jsonb_build_object('key', 'V1', 'qty', 24), jsonb_build_object('key', 'TAY:' || public.app__nh_norm('SIRO VẢI'), 'qty', 2)));
  insert into _k values ('phiếu: quản lý quán tạo phiếu quán mình', s like 'OK %', s); a := substr(s, 4)::bigint;
  s := pg_temp.mon(a); insert into _k values ('phiếu: món lấy đúng tên kho, số trên phiếu, chưa có số hoá đơn', s = 'NƯỚC CỐT SẢ 4/∅/∅, SIRO VẢI 2/∅/∅, SỮA TƯƠI VINAMILK 24/∅/∅', s);
  select count(*) into n from public.delivery_invoices where id = a and kind = 'khong_hd' and state = 'dang_chuyen' and plan_at is not null; insert into _k values ('phiếu: đang chuyển, không hoá đơn', n = 1, n::text);
  s := pg_temp.goi('nv1', 'public.app_gh_inbox(1)'); insert into _k values ('phiếu: nhân viên thấy trong hàng đang tới, có số trên phiếu',
    exists (select 1 from jsonb_array_elements(substr(s, 4)::jsonb -> 'rows') r, jsonb_array_elements(r -> 'lines') l where (r ->> 'id')::bigint = a and r ->> 'plan_at' is not null and (l ->> 'qty_plan')::numeric = 24), left(s, 60));
  s := pg_temp.goi('kt', format('public.app_hh_khd_save(%s, %L::jsonb)', a, jsonb_build_object('work_date', t, 'lines', jsonb_build_array(jsonb_build_object('key', 'S1', 'qty', 5), jsonb_build_object('key', 'V1', 'qty', 24), jsonb_build_object('key', 'TAY:' || public.app__nh_norm('SIRO VẢI'), 'qty', 2)))));
  insert into _k values ('phiếu: kế toán sửa được khi chưa nhận', s like 'OK %' and pg_temp.mon(a) like 'NƯỚC CỐT SẢ 5/%', s);
  s := pg_temp.thu('ql1', format('select public.app_hh_khd_cancel(%s, '''')', a)); insert into _k values ('phiếu: huỷ không lý do: chặn', s like 'CHẶN %lý do%', s);
  -- bỏ cách cũ
  s := pg_temp.goi('nv1', 'public.app_gh_receipt_save(null, 1, ''[{"name":"Cam","unit":"Kg","qty":3}]''::jsonb, null)'); insert into _k values ('cũ: nhân viên tự gõ món nhận không hoá đơn: chặn', s like 'CHẶN %tạo "Phiếu giao không hoá đơn"%', s);
  s := pg_temp.goi('nv1', format('public.app_gh_receipt_save(%s, 1, ''[{"name":"Cam","unit":"Kg","qty":3}]''::jsonb, null)', a)); insert into _k values ('cũ: lưu kiểu cũ vào phiếu tạo trước: chặn', s like 'CHẶN %', s);

  -- nhân viên nhận theo phiếu: chụp ảnh, hoá đơn giao, gửi (sữa đếm thiếu 2)
  perform pg_temp.la('nv1');
  perform public.app_gh_photo_add(a, 'gh' || a || '/a.jpg', array(select id from public.delivery_lines where invoice_id = a));
  s := pg_temp.thu('ql1', format('select public.app_hh_khd_save(%s, %L::jsonb)', a, jsonb_build_object('work_date', t, 'lines', '[{"key":"S1","qty":1}]'::jsonb)));
  insert into _k values ('phiếu: đã có ảnh nhận thì không sửa được', s like 'CHẶN %đã bắt đầu nhận%', s);
  s := pg_temp.thu('chu', format('select public.app_hh_khd_cancel(%s, ''nhầm'')', a)); insert into _k values ('phiếu: đã có ảnh nhận thì không huỷ được', s like 'CHẶN %đã bắt đầu nhận%', s);
  perform pg_temp.la('nv1'); perform public.app_gh_deliv(a, 'gh' || a || '/hd.jpg', null);
  s := pg_temp.goi('nv1', format('public.app_gh_receive(%s, %L::jsonb, null)', a,
       jsonb_build_array(jsonb_build_object('id', pg_temp.ln(a, 'NƯỚC CỐT SẢ'), 'qty', 5), jsonb_build_object('id', pg_temp.ln(a, 'SỮA TƯƠI VINAMILK'), 'qty', 22), jsonb_build_object('id', pg_temp.ln(a, 'SIRO VẢI'), 'qty', 2))));
  insert into _k values ('nhận: nhân viên gửi báo nhận như hàng có hoá đơn, đếm 1 món lệch phiếu', s = 'OK {"mismatch": 1}', s);
  select count(*) into n from public.delivery_invoices where id = a and state = 'cho_hoa_don' and kind = 'khong_hd'; insert into _k values ('nhận: xong thì chờ kế toán ghép hoá đơn', n = 1, n::text);
  s := pg_temp.goi('nv1', format('public.app_gh_receive(%s, %L::jsonb, null)', a,
       jsonb_build_array(jsonb_build_object('id', pg_temp.ln(a, 'NƯỚC CỐT SẢ'), 'qty', 5), jsonb_build_object('id', pg_temp.ln(a, 'SỮA TƯƠI VINAMILK'), 'qty', 23), jsonb_build_object('id', pg_temp.ln(a, 'SIRO VẢI'), 'qty', 2))));
  insert into _k values ('nhận: trong ngày sửa lại số được (vẫn chờ hoá đơn)', s like 'OK %' and (select state from public.delivery_invoices where id = a) = 'cho_hoa_don', s);
  -- kế toán ghép hoá đơn kho: SẢ, SỮA khớp theo mã; SIRO VẢI (thêm tay) chọn cặp như "gõ sai tên"
  s := pg_temp.goi('kt', format('public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 1, 'doc_no', 'K270-1', 'ship_at', t || ' 07:00', 'total', 640000, 'merge_id', a,
       'pairs', jsonb_build_array(jsonb_build_object('line_id', pg_temp.ln(a, 'SIRO VẢI'), 'code', 'SV9', 'name', 'SIRO VẢI ĐÓNG CHAI', 'unit', 'Chai')),
       'lines', '[{"code":"S1","name":"NƯỚC CỐT SẢ","unit":"Chai","qty":5,"price":30000,"amount":150000},{"code":"V1","name":"SỮA TƯƠI VINAMILK","unit":"Hộp","qty":24,"price":20000,"amount":480000},{"code":"SV9","name":"SIRO VẢI ĐÓNG CHAI","unit":"Chai","qty":2,"price":5000,"amount":10000}]'::jsonb)));
  insert into _k values ('ghép: kế toán ghép hoá đơn kho chạy được', s like 'OK %', s);
  s := pg_temp.mon(a); insert into _k values ('ghép: cả 3 món khớp, không món ngoài phiếu', s = 'NƯỚC CỐT SẢ 5/5/5, SIRO VẢI ĐÓNG CHAI 2/2/2, SỮA TƯƠI VINAMILK 24/24/23', s);
  select count(*) into n from public.delivery_invoices where id = a and kind = 'hoa_don' and state = 'da_nhan' and doc_no = 'K270-1'; insert into _k values ('ghép: thành phiếu có hoá đơn, chờ quản lý đối soát', n = 1, n::text);
  s := pg_temp.goi('qlt', 'public.app_hh_items()'); insert into _k values ('ds: món thêm tay có hoá đơn rồi thì không hiện trùng (hiện tên kho)',
    not exists (select 1 from jsonb_array_elements(substr(s, 4)::jsonb -> 'items') x where x ->> 'key' like 'TAY:%' and x ->> 'name' = 'SIRO VẢI')
    and exists (select 1 from jsonb_array_elements(substr(s, 4)::jsonb -> 'items') x where x ->> 'key' = 'SV9'), '');
  perform pg_temp.la('ql1'); perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = a and l.checked_at is null;
  s := pg_temp.goi('ql1', format('public.app_gh_recon_done(%s)', a)); insert into _k values ('ghép: quản lý đối soát xong', s like 'OK %', s);
  select count(*) into n from public.delivery_followups where invoice_id = a and status = 'cho' and kind = 'bu'; insert into _k values ('ghép: sữa thiếu 1 → chờ kho giao bù', n = 1, n::text);
  -- huỷ phiếu chưa nhận
  s := pg_temp.khd('kt', 2, '[{"key":"V1","qty":3}]'); b := substr(s, 4)::bigint;
  s := pg_temp.thu('ql1', format('select public.app_hh_khd_cancel(%s, ''nhầm'')', b)); insert into _k values ('huỷ: quản lý quán khác không huỷ được', s like 'CHẶN %', s);
  s := pg_temp.goi('kt', format('public.app_hh_khd_cancel(%s, ''kho đổi ngày'')', b)); insert into _k values ('huỷ: kế toán huỷ phiếu chưa nhận', s like 'OK%' and not exists (select 1 from public.delivery_invoices where id = b), s);

  -- ===== mang trước một phần (hàng có hoá đơn kho K270-0 của cơ sở 2: SẢ 2, SỮA 10, ĐƯỜNG 1)
  s := pg_temp.thu('nv1', format('select public.app_hh_truoc_set(%s, %L::jsonb)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4))));
  insert into _k values ('trước: nhân viên không chọn được', s like 'CHẶN %', s);
  s := pg_temp.thu('ql1', format('select public.app_hh_truoc_set(%s, %L::jsonb)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4))));
  insert into _k values ('trước: quản lý quán khác không chọn được', s like 'CHẶN %cơ sở khác%', s);
  s := pg_temp.goi('qlt', format('public.app_hh_truoc_set(%s, %L::jsonb)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 11))));
  insert into _k values ('trước: nhiều hơn hoá đơn: chặn', s like 'CHẶN %nhiều hơn%', s);
  s := pg_temp.goi('qlt', format('public.app_hh_truoc_set(%s, %L::jsonb)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4), jsonb_build_object('id', pg_temp.ln(c, 'NƯỚC CỐT SẢ'), 'qty', 2))));
  insert into _k values ('trước: QLT chọn sữa 4, sả 2 mang trước', s like 'OK%' and (select truoc_at from public.delivery_invoices where id = c) is not null, s);
  s := pg_temp.goi('nv6', format('public.app_hh_truoc_nhan(%s, %L::jsonb, null)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4))));
  insert into _k values ('trước: thiếu số của một món mang trước: chặn', s like 'CHẶN %tất cả các món mang trước%' or s like 'CHẶN %không làm ở cơ sở%', s);
  perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where login_name = 'chu'), 'role', 'authenticated')::text, true);
  s := pg_temp.goi('chu', format('public.app_hh_truoc_nhan(%s, %L::jsonb, null)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4), jsonb_build_object('id', pg_temp.ln(c, 'NƯỚC CỐT SẢ'), 'qty', 2))));
  insert into _k values ('trước: nhận phần mang trước', s like 'OK%', s);
  select count(*) into n from public.delivery_invoices where id = c and state = 'dang_chuyen' and truoc_recv_at is not null; insert into _k values ('trước: vẫn đang chuyển (chờ phần còn lại)', n = 1, n::text);
  s := pg_temp.goi('qlt', format('public.app_hh_truoc_set(%s, %L::jsonb)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 5))));
  insert into _k values ('trước: đã nhận phần trước thì không đổi được', s like 'CHẶN %đã nhận phần mang trước%', s);
  s := pg_temp.goi('chu', format('public.app_hh_truoc_nhan(%s, %L::jsonb, null)', c, jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 4), jsonb_build_object('id', pg_temp.ln(c, 'NƯỚC CỐT SẢ'), 'qty', 2))));
  insert into _k values ('trước: nhận phần trước hai lần: chặn', s like 'CHẶN %đã nhận rồi%', s);
  perform pg_temp.la('chu'); perform public.app_gh_deliv(c, 'gh' || c || '/hd.jpg', null);
  s := pg_temp.goi('chu', format('public.app_gh_receive(%s, %L::jsonb, null)', c,
       jsonb_build_array(jsonb_build_object('id', pg_temp.ln(c, 'SỮA TƯƠI VINAMILK'), 'qty', 10), jsonb_build_object('id', pg_temp.ln(c, 'NƯỚC CỐT SẢ'), 'qty', 2), jsonb_build_object('id', pg_temp.ln(c, 'ĐƯỜNG BẮP'), 'qty', 1))));
  insert into _k values ('trước: nhận nốt phần còn lại trên cùng phiếu, đủ hoá đơn', s = 'OK {"mismatch": 0}' and (select state from public.delivery_invoices where id = c) = 'da_nhan', s);
  s := pg_temp.goi('qlt', format('public.app_hh_truoc_set(%s, ''[]''::jsonb)', a)); insert into _k values ('trước: phiếu không ở trạng thái đang chuyển: chặn', s like 'CHẶN %', s);

  -- quyền gọi hàm
  insert into _k select 'hàm nội bộ ' || p.proname, not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname in ('app__hh_ds_can', 'app__hh_plan_need');
  insert into _k select 'anon không gọi ' || p.proname, not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname like 'app_hh_%' and p.proname in ('app_hh_items', 'app_hh_item_off', 'app_hh_item_add', 'app_hh_khd_save', 'app_hh_khd_cancel', 'app_hh_truoc_set', 'app_hh_truoc_nhan');
  select string_agg(ten || ' :: ' || ghi, E'\n'), count(*) into rep, n from _k where not coalesce(dat, false);
  raise exception 'REPORT>> đạt %/% %', (select count(*) from _k where dat), (select count(*) from _k), coalesce(E'\nHỎNG:\n' || rep, '');
end $$;
