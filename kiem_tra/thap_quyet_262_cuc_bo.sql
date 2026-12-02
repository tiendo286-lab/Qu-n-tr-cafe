-- Bài thử cục bộ cho supabase/262_thap_quyet_tien.sql (CSDL thử có seed.sql, đã chạy tới 262). Dữ liệu giả (id 996xxx), tự hoàn tác, cuối luôn REPORT>> n/n ĐẠT.
-- Vai: chu · qlt · ql1 (giao cơ sở 1) · ql2 (giao cơ sở 2) · nv1 · kt. CHỈ chạy trên Postgres cục bộ (đổi đồng hồ vn_now trong bài).
create function pg_temp.dn(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', a.auth_user_id, 'role', 'authenticated')::text, true) from public.accounts a where a.login_name = p $$;
create function pg_temp.loi(w text, p text) returns text language plpgsql as $$ begin perform pg_temp.dn(w); execute p; return 'OK'; exception when others then return sqlerrm; end $$;
create function pg_temp.gio(p text) returns void language plpgsql as $$ begin
  execute format('create or replace function public.vn_now() returns timestamp language sql stable set search_path to ''public'' as $f$ select %L::timestamp $f$', p);
  execute format('create or replace function public.vn_now_text() returns text language sql stable set search_path to ''public'' as $f$ select %L::text $f$', p); end $$;
create temp table kq(i serial, ok boolean, m text);
create function pg_temp.ok(c boolean, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c, false), p) $$;
create function pg_temp.la(c text, mau text, p text) returns void language sql as $$ insert into kq(ok, m) values (coalesce(c like mau, false), p || ' → ' || coalesce(c, 'null')) $$;
insert into public.pc_assign(job, branch_id, accounts) select 1, v.b, array[a.id] from public.accounts a, (values (1, 'ql1'), (2, 'ql2')) v(b, n) where a.login_name = v.n
  on conflict (job, branch_id) do update set accounts = excluded.accounts;
do $thu$
declare R constant bigint := 996001; R2 constant bigint := 996002; Y constant bigint := 996003; X constant bigint := 996004; T1 constant bigint := 996011;
  s text; j jsonb; eid bigint; did bigint; inv bigint; lid bigint; v numeric; sh1 text;
begin
  perform pg_temp.gio('2026-11-20 10:00:00');
  insert into public.branch_shifts(branch_id, shift_id, enabled) select 1, s.id, 1 from public.shifts s on conflict do nothing;
  sh1 := (public.app__shifts())[1];

  -- ===== a1.23 mở phiếu ca
  perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_ca_open(1, %L, %L)', '2026-11-21', sh1)), '%Chưa tới ngày%', 'NV mở ca ngày mai: chặn');
  perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_ca_open(1, %L, %L)', '2026-02-30', sh1)), '%không có thật%', 'NV mở ngày không có thật: chặn');
  perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_ca_open(1, %L, %L)', '2020-01-01', sh1)), '%nhờ quản lý%', 'NV mở ngày cũ: chặn, nhờ quản lý');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_ca_open(1, %L, %L)', '2026-11-10', sh1)), 'OK', 'quản lý cơ sở mở phiếu bổ sung ngày cũ: được');
  perform pg_temp.la(pg_temp.loi('nv1', format('select public.app_ca_open(1, %L, %L)', '2026-11-10', sh1)), 'OK', 'NV mở phiếu ngày cũ ĐÃ CÓ (xem để kiểm tra): được');

  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode, opening_cash, ipos_opening, total_revenue, pos_cash, pos_transfer, pos_debt, cash_counted, reported_transfer)
  values (R, 1, '2026-11-18', 'Sáng', 'hoan_thanh', 'chua', 'ngay', 1000000, 1000000, 2000000, 1000000, 1000000, 0, 2000000, 1000000),
         (R2, 1, '2026-11-18', 'Chiều', 'hoan_thanh', 'chua', 'ngay', 1000000, 1000000, 2000000, 1000000, 1000000, 0, 2000000, 1000000);

  -- ===== a2.17 xoá khoản nợ sinh từ khoản chi → khoản chi được tính lại
  insert into public.shift_debts(id, branch_id, report_id, table_name, amount, created_by, created_at, kind, grp, mv_report, mv_key)
  values (996101, 1, null, 'Người thử', 50000, 1, '2026-11-18 10:00:00', 'muon', 'khach', R, 'k-thu');
  insert into public.fin_move_cats(report_id, mkey, category_id, excluded, by_account, at, checked, checked_by, checked_at) values (R, 'k-thu', null, 1, 1, '2026-11-18 10:00:00', 1, 1, '2026-11-18 10:00:00');
  perform pg_temp.la(pg_temp.loi('chu', 'select public.app_cn_debt_delete(996101)'), 'OK', 'xoá khoản nợ sinh từ khoản chi: được');
  perform pg_temp.ok(not exists (select 1 from public.shift_debts where id = 996101) and (select excluded from public.fin_move_cats where report_id = R and mkey = 'k-thu') = 0,
    'khoản chi trở lại được tính (bỏ "Không tính")');

  -- ===== a2.18 mở lại phiếu cho nhân viên sửa → xoá dấu tích đối soát
  insert into public.stc_ca_ticks(report_id, item, by_account) values (R2, 'tn', 1), (R2, 'anh', 1);
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_reopen(%s)', R2)), 'OK', 'Chủ mở lại phiếu cho nhân viên sửa');
  perform pg_temp.ok(not exists (select 1 from public.stc_ca_ticks where report_id = R2), 'dấu tích đối soát của ca đã xoá');

  -- ===== a9b.5 LOG bỏ tích / huỷ Quán chịu
  perform pg_temp.ok(position('stc_bo_tich' in pg_get_functiondef('public.app_stc_tick'::regproc)) > 0, 'bỏ tích mục đối soát: ghi LOG');
  perform pg_temp.ok(position('stc_huy_quan_chiu' in pg_get_functiondef('public.app_stc_gap_undo'::regproc)) > 0, 'huỷ Quán chịu chờ duyệt: ghi LOG kèm ca + số tiền');

  -- ===== a2b.6 khôi phục Luân chuyển quỹ / Cho nợ ngoài ca / Huỷ thu nợ ngoài ca
  perform pg_temp.dn('chu');
  did := public.app_stc_transfer_save(null, jsonb_build_object('branch_id', 1, 'date', '2026-11-19', 'direction', 'tm_tk', 'amount', 300000, 'note', 'nộp thử'), 'thử');
  perform public.app_stc_transfer_delete(did, 'xoá nhầm');
  select id into eid from public.stc_edits where kind = 'transfer' and ref = 't:' || did and action = 'xoa';
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_restore(%s, ''xoá nhầm'')', eid)), 'OK', 'khôi phục luân chuyển quỹ');
  perform pg_temp.ok((select count(*) from public.fund_transfers where branch_id = 1 and tdate = '2026-11-19' and amount = 300000 and direction = 'tm_tk' and note = 'nộp thử') = 1, 'luân chuyển quỹ có lại y hệt');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_restore(%s, ''lần hai'')', eid)), '%đã được khôi phục%', 'khôi phục lần hai: chặn (không thêm trùng)');
  perform pg_temp.dn('chu');
  select it into j from jsonb_array_elements(public.app_stc_month(1, '2026-11') -> 'items') it where it ->> 'id' = 'v:' || eid || ':chi';
  perform pg_temp.ok((j ->> 'restored')::boolean, 'sổ tháng: dòng gạch có restored = true (web ẩn nút)');
  did := public.app_stc_debt_save(null, jsonb_build_object('branch_id', 1, 'name', 'Khách thử', 'amount', 70000, 'kind', 'muon', 'grp', 'khach', 'date', '2026-11-19'), 'thử');
  perform public.app_stc_debt_delete(did, 'xoá nhầm');
  select id into eid from public.stc_edits where kind = 'debt' and ref = 'dn:' || did and action = 'xoa';
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_restore(%s, ''xoá nhầm'')', eid)), 'OK', 'khôi phục cho nợ ngoài ca');
  perform pg_temp.ok((select count(*) from public.shift_debts where branch_id = 1 and table_name = 'Khách thử' and amount = 70000 and fund_out = 1 and closed_at is null) = 1, 'khoản cho nợ có lại');
  select id into did from public.shift_debts where table_name = 'Khách thử' and amount = 70000;
  perform pg_temp.dn('chu'); perform public.app_stc_collect(did, jsonb_build_object('date', '2026-11-19', 'kind', 'tien_mat', 'amount', 70000), 'thu');
  perform public.app_stc_uncollect(did, 'huỷ nhầm');
  select id into eid from public.stc_edits where kind = 'collect' and ref = 'dc:' || did and action = 'xoa';
  perform pg_temp.ok(pg_temp.loi('nv1', format('select public.app_stc_restore(%s, ''x'')', eid)) <> 'OK', 'nhân viên không khôi phục được');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_stc_restore(%s, ''huỷ nhầm'')', eid)), 'OK', 'khôi phục lần thu nợ đã huỷ');
  perform pg_temp.ok((select closed_at is not null and collect_kind = 'tien_mat' from public.shift_debts where id = did), 'khoản nợ thành đã thu lại');

  -- ===== a2b.12 / a3.11 tiền về chậm
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode) values (X, 1, '2026-11-17', 'Sáng', 'hoan_thanh', 'chua', 'ngay'), (Y, 1, '2026-11-17', 'Chiều', 'hoan_thanh', 'chua', 'ngay');
  insert into public.bank_accounts(id, branch_id, bank, account_no, active) values (T1, 1, 'NH thử', '996011', 1);
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_late_add(%s, %s, ''2026-11-17'', ''Sáng'', 50000, ''lần 1'')', Y, T1)), 'OK', 'ghi tiền về chậm lần 1');
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_late_add(%s, %s, ''2026-11-17'', ''Sáng'', 50000, ''lần 2'')', Y, T1)), 'TRUNG>>%giống hệt%Vẫn ghi%', 'ghi lần 2 giống hệt: hỏi lại');
  perform pg_temp.ok((select count(*) from public.bank_late_receipts where account_id = T1) = 1, 'chưa trả lời: chưa ghi dòng thứ hai');
  perform set_config('session_replication_role', 'replica', true);
  insert into public.shift_report_results(report_id, item, result, amount) values (X, 'chuyen_khoan', 'khop', 0);
  insert into public.shift_report_checks(report_id, item, checked_by, checked_at, auto) values (X, 'chuyen_khoan', 1, '2026-11-18', 0);
  perform set_config('session_replication_role', 'origin', true);
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_late_add(%s, %s, ''2026-11-17'', ''Sáng'', 50000, ''lần 2'', true)', Y, T1)), 'OK', 'trả lời "vẫn ghi": ghi được');
  perform pg_temp.ok((select count(*) from public.bank_late_receipts where account_id = T1) = 2, 'có 2 dòng');
  perform pg_temp.ok(not exists (select 1 from public.shift_report_results where report_id = X and item = 'chuyen_khoan') and not exists (select 1 from public.shift_report_checks where report_id = X and item = 'chuyen_khoan'),
    'ca gốc đã xác nhận Chuyển khoản → tự mở lại sau khi thêm tiền về chậm');
  perform set_config('session_replication_role', 'replica', true);
  insert into public.shift_report_results(report_id, item, result, amount) values (Y, 'chuyen_khoan', 'khop', 0);
  perform set_config('session_replication_role', 'origin', true);
  perform pg_temp.la(pg_temp.loi('kt', format('select public.app_kt_late_del(%s)', (select max(id) from public.bank_late_receipts where account_id = T1))), 'OK', 'xoá một dòng tiền về chậm');
  perform pg_temp.ok(not exists (select 1 from public.shift_report_results where report_id = Y and item = 'chuyen_khoan'), 'ca tiền về đã xác nhận → tự mở lại sau khi xoá');
  perform pg_temp.ok(exists (select 1 from public.audit_log where action = 'ke_toan_tien_ve_cham_xoa'), 'xoá tiền về chậm: có LOG');

  -- ===== a3b.11
  perform pg_temp.ok(position('Ca mở lại đối soát' in pg_get_functiondef('public.app__ca_auto_green'::regproc)) > 0, 'ca bị web mở lại (khách trả nợ đổi): có báo quản lý');

  -- ===== a3.14 quản lý cơ sở chỉ xem Fabi / tài khoản của cơ sở mình (có sẵn trên máy chủ, kiểm lại)
  insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, net) values ('thu-262-1', 'CS thử 1', 1, '2026-11-18', 'Sáng', 100), ('thu-262-2', 'CS thử 2', 2, '2026-11-18', 'Sáng', 200);
  perform pg_temp.dn('ql2'); j := public.app_fabi_list('2026-11-18', '2026-11-18');
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(j -> 'files') f where f ->> 'ma_ca' = 'thu-262-1') and exists (select 1 from jsonb_array_elements(j -> 'files') f where f ->> 'ma_ca' = 'thu-262-2'),
    'ql cơ sở 2: chỉ thấy file Fabi cơ sở 2');
  perform pg_temp.ok(not exists (select 1 from jsonb_array_elements(public.app_kt_accounts()) k where (k ->> 'branch_id')::bigint = 1), 'ql cơ sở 2: không thấy tài khoản ngân hàng cơ sở 1');
  perform pg_temp.ok(pg_temp.loi('ql2', format('select public.app_kt_bank_get(%s)', R)) <> 'OK', 'ql cơ sở 2 xem số ngân hàng ca cơ sở 1: chặn');
  perform pg_temp.dn('qlt'); j := public.app_fabi_list('2026-11-18', '2026-11-18');
  perform pg_temp.ok((select count(*) from jsonb_array_elements(j -> 'files') f where f ->> 'ma_ca' like 'thu-262-%') = 2, 'Quản lý tổng: thấy cả hai cơ sở');

  -- ===== a4.25 · a4.28 · a4b.3 · a4.29 · a4.30
  perform pg_temp.ok((select data_type from information_schema.columns where table_name = 'delivery_lines' and column_name = 'price') = 'numeric', 'cột đơn giá: lưu số lẻ được');
  perform pg_temp.dn('kt');
  inv := public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'THU262A', 'ship_at', '2026-11-19 07:00', 'total', '35500',
           'lines', jsonb_build_array(jsonb_build_object('code', 'G1', 'name', 'Bột thử', 'unit', 'g', 'qty', '1000', 'price', '35.5', 'amount', '35500'))));
  select price into v from public.delivery_lines where invoice_id = inv;
  perform pg_temp.ok(v = 35.5, 'đơn giá 35,5 đ/g lưu đúng: ' || v);
  perform pg_temp.gio('2026-12-01 09:00:00');
  insert into public.delivery_invoices(id, branch_id, work_date, created_by, kind, state, received_by, received_at, received_date)
  values (996201, 1, '2026-12-01', 1, 'khong_hd', 'cho_hoa_don', 5, '2026-12-01 09:00:00', '2026-12-01');
  insert into public.delivery_lines(invoice_id, sort, name, unit, qty_received) values (996201, 1, 'Sữa thử', 'hộp', 5);
  s := pg_temp.loi('kt', 'select public.app_nh_create(''{"branch_id":1,"doc_no":"THU262B","ship_at":"2026-11-30 18:00","total":"100000","merge_id":996201,"lines":[{"name":"Sữa thử","unit":"hộp","qty":"5","price":"20000","amount":"100000"}]}''::jsonb)');
  perform pg_temp.la(s, 'OK', 'ghép phiếu kho xuất 30/11 vào lần nhận 01/12');
  perform pg_temp.ok((select work_date || '|' || received_date from public.delivery_invoices where id = 996201) = '2026-11-30|2026-12-01', 'tính theo ngày xuất kho (30/11), ngày nhận giữ 01/12: ' || (select work_date || '|' || received_date from public.delivery_invoices where id = 996201));
  perform pg_temp.ok(public.app__nh_month_total(1, '2026-12') = 0, 'tiền hàng không rơi vào tháng 12');
  perform pg_temp.la(pg_temp.loi('kt', 'select public.app_gh_unmatch(996201, ''ghép nhầm'')'), 'OK', 'bỏ ghép');
  perform pg_temp.ok((select work_date from public.delivery_invoices where id = 996201) = '2026-12-01', 'bỏ ghép: về lại ngày nhận 01/12');
  perform pg_temp.ok(position('i.work_date /*262 a4b.3*/' in pg_get_functiondef('public.app__nh_split'::regproc)) > 0, 'phiếu con hàng thừa lấy ngày phiếu gốc');
  insert into public.delivery_receipt_photos(invoice_id, path, created_by, created_at) values (996201, 'gh996201/a.jpg', 5, '2026-12-01 09:00:00');
  select id into lid from public.delivery_lines where invoice_id = 996201 limit 1;
  perform pg_temp.la(pg_temp.loi('ql2', format('select public.app_nh_check(%s, 5, null)', lid)), '%cơ sở khác%', 'ql cơ sở 2 đối soát món phiếu cơ sở 1: chặn');
  perform pg_temp.la(pg_temp.loi('ql2', 'select public.app_gh_recon_done(996201)'), '%cơ sở khác%', 'ql cơ sở 2 xác nhận đối soát phiếu cơ sở 1: chặn');
  perform pg_temp.la(pg_temp.loi('ql2', 'select public.app_gh_receipt_delete(996201, ''x'')'), '%cơ sở khác%', 'ql cơ sở 2 xoá phiếu nhận cơ sở 1: chặn');
  perform pg_temp.la(pg_temp.loi('ql1', format('select public.app_nh_check(%s, 5, null)', lid)), 'OK', 'ql cơ sở 1 đối soát món phiếu cơ sở mình: được');
  perform pg_temp.la(pg_temp.loi('qlt', format('select public.app_nh_check(%s, 5, null)', lid)), 'OK', 'Quản lý tổng: được mọi cơ sở');
  perform pg_temp.dn('chu'); j := public.app_nh_delete(inv);
  perform pg_temp.ok(j = '[]'::jsonb, 'xoá phiếu kho: web không xoá tệp ngay');
  perform pg_temp.ok(exists (select 1 from public.audit_log where action = 'nhap_hang_xoa_hoa_don' and detail like '%THU262A%tổng 35.500%Bột thử 1000 g = 35500%'), 'LOG đủ món + tổng: '
    || coalesce((select detail from public.audit_log where action = 'nhap_hang_xoa_hoa_don' order by id desc limit 1), 'không có'));
  perform pg_temp.la(pg_temp.loi('ql1', 'select public.app_gh_receipt_delete(996201, ''nhân viên bấm nhầm'')'), 'OK', 'ql cơ sở 1 xoá phiếu nhận nhầm');
  perform pg_temp.ok((select xoa_sau from public.gh_anh_cho_xoa where path = 'gh996201/a.jpg') = '2026-12-31', 'ảnh của phiếu đã xoá giữ tới 31/12 (30 ngày)');
  perform pg_temp.dn('chu'); perform pg_temp.ok(public.app_gh_anh_het_han() = '[]'::jsonb, 'chưa đủ 30 ngày: chưa trả tệp để xoá');
  perform pg_temp.gio('2026-12-31 09:00:00'); perform pg_temp.dn('chu');
  j := public.app_gh_anh_het_han();
  perform pg_temp.ok(j ? 'gh996201/a.jpg' and not exists (select 1 from public.gh_anh_cho_xoa where path = 'gh996201/a.jpg'), 'đủ 30 ngày: trả tệp để web xoá khỏi kho');
  perform pg_temp.gio('2026-11-20 10:00:00');

  -- ===== a6b.9 (chi tiết ở sua_so_fabi_153_cuc_bo.sql) · a6b.10
  perform pg_temp.ok(position('''duyet'', a.id, a.id' in pg_get_functiondef('public.app_stc_fix_request'::regproc)) > 0 and position('Chủ kiểm tra' in pg_get_functiondef('public.app_stc_fix_request'::regproc)) > 0,
    'sửa số Fabi: ai sửa cũng có hiệu lực ngay, quản lý sửa thì báo Chủ kiểm tra');
  perform pg_temp.ok(position('app__gap_con(mm.short_report' in pg_get_functiondef('public.app_gap_match_approve'::regproc)) > 0, 'duyệt ghép: kiểm lại số còn lệch của hai ca lúc bấm (có sẵn từ tệp 238)');

  -- ===== a9b.7 kiểm số nhập
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"staff":[{"employee_id":5,"time_in":"25:99","time_out":"12:00"}]}'', ''x'')', R)), '%Giờ đến%không hợp lệ%', 'giờ đến 25:99: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"staff":[{"employee_id":5,"time_in":"abc"}]}'', ''x'')', R)), '%Giờ đến%không hợp lệ%', 'giờ đến "abc": chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"moves":[{"kind":"tien_mat","amount":"12.5","note":"lẻ"}]}'', ''x'')', R)), '%số nguyên đồng%', 'thu chi số lẻ: báo tiếng Việt');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"moves":[{"kind":"la","amount":5000,"note":"lạ"}]}'', ''x'')', R)), '%tiền mặt hay chuyển khoản%', 'thu chi loại lạ: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"cash_counted":9000000000000000000}'', ''x'')', R)), '%quá lớn%', 'số cực lớn: chặn');
  perform pg_temp.la(pg_temp.loi('chu', format('select public.app_ca_recon_save(%s, ''{"staff":[{"employee_id":5,"time_in":"07:30","time_out":"24:00"}]}'', ''x'')', R)), 'OK', 'giờ hợp lệ (07:30 – 24:00): vẫn lưu');
  perform pg_temp.ok(position('app__ca_so_kiem(p)' in pg_get_functiondef('public.app_ca_save'::regproc)) > 0, 'phiếu nháp (app_ca_save) cũng kiểm số');
  begin perform public.app__ca_so_kiem('{"pos_debt":-5000}'); s := 'OK'; exception when others then s := sqlerrm; end;
  perform pg_temp.la(s, '%không được âm%', 'phiếu nháp nợ âm: chặn');
  begin perform public.app__ca_so_kiem('{"opening_cash":-5000,"pos_diff":-200}'); s := 'OK'; exception when others then s := sqlerrm; end;
  perform pg_temp.la(s, 'OK', 'tiền đầu ca / chênh lệch âm: vẫn nhận như cũ');

  raise exception 'REPORT>> %/% ĐẠT%', (select count(*) from kq where ok), (select count(*) from kq),
    (select string_agg(E'\n' || case when ok then 'ĐẠT ' else 'HỎNG ' end || k.i || '. ' || k.m, '' order by k.i) from kq k);
end $thu$;
