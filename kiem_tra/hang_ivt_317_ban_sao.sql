-- Bài thử tệp 317 (hàng hoá theo phiếu IVT đợt 2) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hang_ivt_317_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
-- Vai: Chủ (id nhỏ nhất system_role chu), quản lý cơ sở 1 (system_role ql), nhân viên được gán cơ sở 1, kế toán tạo tạm trong khối.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare cs bigint := 1; homnay text := public.app__nh_today();
  chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  ql bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'ql' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  kt bigint; x bigint; y bigint; la bigint; lb bigint; lc bigint; sp bigint; fu bigint; e text; j jsonb; r public.delivery_lines;
  z bigint; w bigint; lz bigint; lw bigint; fz bigint;
  nhan jsonb;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 317') returning id into kt;
    -- phiếu X: A phiếu 12 nhận 10 (thiếu 2) · B phiếu 5 nhận 7 (thừa 2) · C phiếu 3 nhận 3
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU317', 200000, 'thu317/hd_giao.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'T317A', 'Món A thử', 'Hộp', 12, 10000, 120000) returning id into la;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 2, 'T317B', 'Món B thử', 'Kg', 5, 10000, 50000) returning id into lb;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 3, 'T317C', 'Món C thử', 'Gói', 3, 10000, 30000) returning id into lc;
    nhan := jsonb_build_array(jsonb_build_object('id', la, 'qty', 9), jsonb_build_object('id', lb, 'qty', 7), jsonb_build_object('id', lc, 'qty', 3));

    -- N1 nhân viên sửa tới khi quản lý soát món đầu
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', x, nhan));
    perform pg_temp.dat('N1a nhân viên nhận hàng', e is null and (select state from public.delivery_invoices where id = x) = 'da_nhan', e);
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu317/anh1.jpg', nv);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, l.id from public.delivery_receipt_photos p, public.delivery_lines l where p.invoice_id = x and l.invoice_id = x;
    nhan := jsonb_set(nhan, '{0,qty}', '10');
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', x, nhan));
    perform pg_temp.dat('N1b nhân viên sửa số khi quản lý chưa soát', e is null and (select qty_received from public.delivery_lines where id = la) = 10, e);
    perform pg_temp.vai_id(ql); perform public.app_nh_check(lc, null, null);
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', x, nhan));
    perform pg_temp.dat('N1c quản lý soát món đầu → nhân viên không sửa được', e like '%Quản lý đã bắt đầu soát%', e);

    -- N2 staff_edit
    j := public.app__nh_json((select i from public.delivery_invoices i where i.id = x), false);
    perform pg_temp.dat('N2 staff_edit = false khi đã có món soát', (j ->> 'staff_edit')::boolean = false, j ->> 'staff_edit');

    -- N3 quản lý soát xong → thiếu A 2, thừa B tách phiếu
    perform pg_temp.vai_id(ql); perform public.app_nh_check(la, null, null); perform public.app_nh_check(lb, null, null);
    perform public.app_gh_recon_done(x);
    select id into fu from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho';
    select id into sp from public.delivery_invoices where split_from = x;
    perform pg_temp.dat('N3 xong soát: thiếu A 2 + phiếu tách hàng thừa', fu is not null and (select qty from public.delivery_followups where id = fu) = 2 and sp is not null);

    -- N4 kế toán soát món A theo số hiện tại
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, null, null)', la));
    select * into r from public.delivery_lines where id = la;
    perform pg_temp.dat('N4 kế toán soát món (số giữ nguyên)', e is null and r.kt_checked_at is not null and r.kt_qty is null, e);

    -- N5 quản lý không tự mở lại khi kế toán đã soát món
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_recon_reopen(%s)', x));
    perform pg_temp.dat('N5a quản lý mở lại bị chặn', e like '%Kế toán đã bắt đầu soát%', e);
    e := pg_temp.loi(format('select public.app_hh_mo_lai(%s, %L, %L)', x, 'ql', 'thử'));
    perform pg_temp.dat('N5b quản lý gọi mở lại có lý do cũng bị chặn', e like '%chỉ kế toán hoặc Chủ%', e);
    perform pg_temp.vai_id(chu);
    e := pg_temp.loi(format('select public.app_hh_mo_lai(%s, %L, %L)', x, 'ql', ' '));
    perform pg_temp.dat('N5c Chủ mở lại không ghi lý do bị chặn', e like '%Ghi lý do%', e);

    -- N6 kế toán chọn số khác cho B: 7 → 5 (hết thừa)
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 5, %L)', lb, 'ảnh chỉ thấy 5'));
    select * into r from public.delivery_lines where id = lb;
    perform pg_temp.dat('N6 kế toán chốt B = 5: số quản lý giữ ở ql_qty, hết phiếu tách', e is null and r.qty_checked = 5 and r.ql_qty = 7 and r.kt_qty = 5 and r.kt_checked_at is not null
      and not exists (select 1 from public.delivery_invoices where split_from = x), coalesce(e, r.qty_checked || '/' || r.ql_qty || '/' || r.kt_qty));

    -- N7 số khác bắt buộc ghi chú; A 10 → 11: thiếu còn 1
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 11, null)', la));
    perform pg_temp.dat('N7a số khác không ghi chú bị chặn', e like '%ghi chú%', e);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 11, %L)', la, 'đếm lại trong ảnh'));
    perform pg_temp.dat('N7b A = 11 → thiếu còn 1', e is null and (select qty from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho') = 1, e);

    -- N8 Bỏ món B → trả số quản lý, phiếu tách có lại
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, null, null, true)', lb));
    select * into r from public.delivery_lines where id = lb;
    select id into sp from public.delivery_invoices where split_from = x;
    perform pg_temp.dat('N8 Bỏ B → về 7, phiếu tách có lại, chưa soát', e is null and r.qty_checked = 7 and r.kt_qty is null and r.ql_qty is null and r.kt_checked_at is null and sp is not null, e);

    -- N9 phiếu tách đã ghép phiếu xuất → không đổi số được
    update public.delivery_invoices set doc_no = 'XNBTHU317T', total = 20000 where id = sp;
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 5, %L)', lb, 'x'));
    perform pg_temp.dat('N9 hàng thừa đã ghép → đổi số bị chặn', e like '%Bỏ ghép%', e);

    -- N10 tích Đã nhập kho IVT
    perform public.app_ivt_kt_chon(lb, null, null); perform public.app_ivt_kt_chon(lc, null, null);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', x));
    perform pg_temp.dat('N10a chưa soát xong → chưa tích được', e like '%chưa soát xong%', e);
    perform public.app_gh_kt_done(x);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', x));
    perform pg_temp.dat('N10b còn món thiếu → chưa tích được', e like '%món thiếu%', e);
    select id into fu from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho';   -- món thiếu tính lại ở N7b → mã mới
    perform public.app_gh_fu_cancel(fu, 'kho hết hàng (thử)');
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', x));
    perform pg_temp.dat('N10c đủ điều kiện → tích được', e is null and (select ivt_at from public.delivery_invoices where id = x) is not null, e);
    j := public.app__nh_json((select i from public.delivery_invoices i where i.id = x), false);
    perform pg_temp.dat('N10d dữ liệu phiếu có ivt_at, ivt_by, kt_bat_dau, món có kt_qty', j ->> 'ivt_at' is not null and j ->> 'ivt_by' = 'Kế toán thử 317' and (j ->> 'kt_bat_dau')::boolean
      and exists (select 1 from jsonb_array_elements(j -> 'lines') q where (q ->> 'id')::bigint = la and (q ->> 'kt_qty')::numeric = 11 and (q ->> 'ql_qty')::numeric = 10), left(j::text, 200));

    -- N11 quản lý không tích được
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s, true)', x));
    perform pg_temp.dat('N11 quản lý không tích / bỏ tích', e like '%Chỉ kế toán%', e);

    -- N12 đã tích → không mở lại
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_kt_reopen(%s)', x));
    perform pg_temp.dat('N12a kế toán mở lại khi đã tích → chặn', e like '%bỏ tích%', e);

    -- N13 Chủ tích trả → kế toán không bỏ tích nhập kho
    perform pg_temp.vai_id(chu); perform public.app_hh_tick(array[x], true);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s, true)', x));
    perform pg_temp.dat('N13a Chủ đã tích trả → bỏ tích nhập kho bị chặn', e like '%Chủ đã tích%', e);
    perform pg_temp.vai_id(chu); perform public.app_hh_tick(array[x], false);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s, true)', x));
    perform pg_temp.dat('N13b Chủ bỏ tích → kế toán bỏ tích nhập kho được', e is null and (select ivt_at from public.delivery_invoices where id = x) is null, e);

    -- N14 kế toán trả lại quản lý soát lại (có lý do)
    perform public.app_gh_fu_undo(fu);
    update public.delivery_invoices set doc_no = null, total = null where id = sp;
    e := pg_temp.loi(format('select public.app_hh_mo_lai(%s, %L, %L)', x, 'ql', 'soát lại ảnh món A'));
    select * into r from public.delivery_lines where id = la;
    perform pg_temp.dat('N14a kế toán mở lại bước quản lý', e is null and (select kt_at is null and recon_at is null from public.delivery_invoices where id = x)
      and not exists (select 1 from public.delivery_lines where invoice_id = x and kt_checked_at is not null), e);
    perform pg_temp.dat('N14b số kế toán chọn trả về số quản lý', r.qty_checked = 10 and r.kt_qty is null and r.ql_qty is null, r.qty_checked || '/' || coalesce(r.kt_qty::text, '-'));
    perform pg_temp.dat('N14c lịch sử ghi mở lại kèm lý do', exists (select 1 from public.delivery_events v where v.invoice_id = x and v.kind = 'mo_lai' and v.data ->> 'ly_do' = 'soát lại ảnh món A'));

    -- N15 quản lý trả lại nhân viên sửa (kế toán chưa soát → không cần lý do)
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_hh_mo_lai(%s, %L, null)', x, 'nv'));
    perform pg_temp.dat('N15a quản lý trả lại nhân viên', e is null and not exists (select 1 from public.delivery_lines where invoice_id = x and checked_at is not null), e);
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', x, jsonb_set(nhan, '{0,qty}', '12')));
    perform pg_temp.dat('N15b nhân viên sửa lại được', e is null and (select qty_received from public.delivery_lines where id = la) = 12, e);

    -- N16 phiếu cũ nhập bù / phiếu hàng thừa đã ghép: tích được không cần kế toán soát
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, cu_at, recon_at, received_at)
      values (cs, '2026-11-05', 'hoa_don', 'da_nhan', 'XNBTHU317C', 50000, public.vn_now_text(), public.vn_now_text(), public.vn_now_text()) returning id into y;
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', y));
    perform pg_temp.dat('N16a phiếu cũ tích được', e is null and (select ivt_at from public.delivery_invoices where id = y) is not null, e);
    e := pg_temp.loi(format('update public.delivery_invoices set total = 1 where id = %s', y));
    perform pg_temp.dat('N16b đổi tiền phiếu đã tích nhập kho → chặn (khoá mới)', e like '%bỏ tích%', e);
    e := pg_temp.loi(format('delete from public.delivery_invoices where id = %s', y));
    perform pg_temp.dat('N16c xoá phiếu đã tích nhập kho → chặn', e like '%bỏ tích%', e);

    -- N17 lúc lên web: phiếu đã tích trả / đã trả đều có ivt_at
    perform pg_temp.dat('N17 không còn phiếu đã tích trả / đã trả mà chưa có ivt_at',
      not exists (select 1 from public.delivery_invoices i where i.ivt_at is null and i.id not in (x, y) and (exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) or public.app__hh_tra(i.id) is not null)));

    -- N18 (rà soát 18/12) giao bù giữa hai phiếu: Z thiếu 2 món Z, phiếu W thừa 2 món Z được quản lý tính là giao bù cho Z
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, recon_at, received_at)
      values (cs, homnay, 'hoa_don', 'da_nhan', 'XNBTHU317Z', 100000, public.vn_now_text(), public.vn_now_text()) returning id into z;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received, qty_checked, checked_at, price, amount)
      values (z, 1, 'T317Z', 'Món Z thử', 'Hộp', 10, 8, 8, public.vn_now_text(), 10000, 100000) returning id into lz;
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty) values (cs, z, lz, 'bu', 'Món Z thử', 'Hộp', 2) returning id into fz;
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, recon_at, received_at)
      values (cs, homnay, 'hoa_don', 'da_nhan', 'XNBTHU317W', 50000, public.vn_now_text(), public.vn_now_text()) returning id into w;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, qty_received, qty_checked, checked_at, price, amount)
      values (w, 1, 'T317Z', 'Món Z thử', 'Hộp', 5, 7, 7, public.vn_now_text(), 10000, 50000) returning id into lw;
    insert into public.delivery_bu_links(line_id, followup_id, qty) values (lw, fz, 2);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 9, %L)', lz, 'đếm lại'));
    perform pg_temp.dat('N18a phiếu khác đang ghi giao bù cho món thiếu → đổi số bị chặn, liên kết giữ nguyên', e like '%đang ghi hàng giao bù%'
      and exists (select 1 from public.delivery_bu_links k where k.line_id = lw and k.followup_id = fz), e);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, 5, %L)', lw, 'đếm lại'));
    perform pg_temp.dat('N18b hàng thừa đã tính là giao bù cho phiếu khác → đổi số bị chặn', e like '%tính là hàng giao bù cho phiếu%', e);
    e := pg_temp.loi(format('select public.app_ivt_kt_chon(%s, null, null)', lz));
    perform pg_temp.dat('N18c soát giữ nguyên số vẫn được', e is null and (select kt_checked_at from public.delivery_lines where id = lz) is not null, e);

    -- N19 (rà soát 18/12) trang một phiếu cũ: nút Khớp đi qua app_ivt_kt_chon (khoá cả phiếu trước, cùng luật với trang mới)
    perform pg_temp.dat('N19a app_gh_kt_check gọi app_ivt_kt_chon', position('app_ivt_kt_chon' in pg_get_functiondef('public.app_gh_kt_check(bigint)'::regprocedure)) > 0);
    e := pg_temp.loi(format('select public.app_gh_kt_check(%s)', lw));
    perform pg_temp.dat('N19b app_gh_kt_check vẫn soát được món', e is null and (select kt_checked_at from public.delivery_lines where id = lw) is not null, e);

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
