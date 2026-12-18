-- Bài thử tệp 323 (rà soát tệp 322: câu báo lỗi khi kế toán đã chốt hàng giao bù; hàng bù tính từ hàng thừa) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_bu_323_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
-- Vai: quản lý cơ sở 1 (system_role ql), nhân viên được gán cơ sở 1, kế toán + Chủ tạo tạm trong khối.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare cs bigint := 1; homnay text := public.app__nh_today();
  ql bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'ql' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  kt bigint; chu bigint; x bigint; la bigint; fu bigint; it1 bigint; ph1 bigint; x2 bigint; lc bigint; fu2 bigint; y bigint; ly bigint; itt bigint; e text;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 323') returning id into kt;
    insert into public.accounts(system_role, auth_user_id, display_name) values ('chu', gen_random_uuid(), 'Chủ thử 323') returning id into chu;
    -- phiếu X: món A phiếu 12 nhận 10 → kho còn nợ 2
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU323', 120000, 'thu323/hd_giao.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'T323A', 'Món A thử', 'Hộp', 12, 10000, 120000) returning id into la;
    perform pg_temp.vai_id(nv);
    perform public.app_gh_receive(x, jsonb_build_array(jsonb_build_object('id', la, 'qty', 10)), null);
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu323/anh1.jpg', nv);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, la from public.delivery_receipt_photos p where p.invoice_id = x;
    perform pg_temp.vai_id(ql); perform public.app_nh_check(la, null, null); perform public.app_gh_recon_done(x);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(la, null, null); perform public.app_gh_kt_done(x);
    select id into fu from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho';
    -- nhân viên nhận bù 2 → quản lý ✓ → kế toán chốt 2 → món thiếu xong
    perform pg_temp.vai_id(nv);
    ph1 := public.app_gh_bu_receive(cs, 'gb1/thu323a.jpg', jsonb_build_array(jsonb_build_object('followup_id', fu, 'qty', 2)));
    select id into it1 from public.delivery_bu_items where photo_id = ph1;
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_check(it1, null, null);
    perform pg_temp.vai_id(kt); perform public.app_gh_bu_kt_chon(it1, null, null);
    perform pg_temp.dat('M0 dựng: kế toán chốt đủ 2 → món thiếu xong', (select status from public.delivery_followups where id = fu) = 'xong'
      and (select kt_at from public.delivery_bu_items where id = it1) is not null);

    -- M1 xoá lần nhận bù kế toán đã chốt → câu báo nhắc kế toán bỏ chốt
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_bu_del(%s)', ph1));
    perform pg_temp.dat('M1 xoá lần nhận bù đã chốt → nhắc kế toán bỏ chốt', e like 'Kế toán đã chốt%bỏ chốt%', e);
    -- M2 Hoàn tác món đóng bằng giao bù → nhắc kế toán Bỏ chốt (quản lý không Bỏ được nữa)
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', fu));
    perform pg_temp.dat('M2 Hoàn tác món đóng bằng giao bù → nhắc kế toán Bỏ chốt', e like '%kế toán đã chốt%Bỏ chốt%' and e not like '%quản lý bấm Bỏ%', e);
    -- M5 kế toán đổi số món của phiếu có hàng giao bù đã chốt → nhắc kế toán bỏ chốt
    e := pg_temp.loi(format('select public.app__ivt_doi_so(%s, %s, 9, %L, false)', x, la, 'thử'));
    perform pg_temp.dat('M5 đổi số phiếu có giao bù đã chốt → nhắc kế toán bỏ chốt', e like '%kế toán đã chốt%bỏ chốt%', e);
    -- M6 mở lại bước quản lý của phiếu có giao bù đã chốt → nhắc kế toán bỏ chốt
    e := pg_temp.loi(format('select public.app__gh_mo_lai_ql(%s, %s)', x, kt));
    perform pg_temp.dat('M6 mở lại phiếu có giao bù đã chốt → nhắc kế toán bỏ chốt', e like '%kế toán đã chốt%bỏ chốt%', e);
    -- M7 bỏ ghép phiếu có giao bù đã chốt (món thiếu đã đóng bằng giao bù) → nhắc kế toán bỏ chốt, không bảo "Hoàn tác ở Kiểm soát"
    perform set_config('session_replication_role', 'replica', true);   -- dựng: phiếu đã kế toán soát thì trigger khoá sửa phiếu — tạm tắt để ghi dấu ghép
    update public.delivery_invoices set matched_at = public.vn_now_text() where id = x;
    perform set_config('session_replication_role', 'origin', true);
    e := pg_temp.loi(format('select public.app_gh_unmatch(%s, %L)', x, 'thử bỏ ghép'));
    perform pg_temp.dat('M7 bỏ ghép phiếu có giao bù đã chốt → nhắc kế toán bỏ chốt', e like '%kế toán đã chốt%bỏ chốt%' and e not like '%Kiểm soát%', e);
    perform set_config('session_replication_role', 'replica', true);
    update public.delivery_invoices set matched_at = null where id = x;
    perform set_config('session_replication_role', 'origin', true);

    -- kế toán bỏ chốt → món thiếu mở lại (còn lần nhận bù quản lý đã xác nhận)
    perform public.app_gh_bu_kt_chon(it1, null, null, true);
    -- M3 / M4 giải quyết / huỷ món còn lần nhận bù → hướng dẫn: quản lý xác nhận, kế toán chốt số
    e := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, null, null, null, null)', fu));
    perform pg_temp.dat('M3 giải quyết món còn lần nhận bù → hướng dẫn kế toán chốt số', e like '%kế toán chốt số%' and e like '%Hàng thiếu%', e);
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', fu, 'thử huỷ'));
    perform pg_temp.dat('M4 huỷ món còn lần nhận bù → hướng dẫn kế toán chốt số', e like '%kế toán chốt số%' and e like '%Hàng thiếu%', e);
    -- M8 chưa chốt thì câu cũ giữ nguyên (quản lý bỏ xác nhận / xoá)
    e := pg_temp.loi(format('select public.app__gh_mo_lai_ql(%s, %s)', x, kt));
    perform pg_temp.dat('M8 chưa chốt: mở lại phiếu vẫn nhắc xoá / bỏ xác nhận phần giao bù', e like 'Phiếu này đã có hàng giao bù — xoá / bỏ xác nhận%', e);
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_bu_del(%s)', ph1));
    perform pg_temp.dat('M9 chưa chốt: xoá lần nhận bù vẫn nhắc quản lý bấm Bỏ', e like 'Quản lý đã xác nhận%', e);

    -- ===== hàng bù tính từ hàng thừa của lần nhận khác (tệp 224) =====
    -- phiếu X2: món C phiếu 4 nhận 2 → kho còn nợ 2
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU323C', 40000, 'thu323/hd_c.jpg', public.vn_now_text()) returning id into x2;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x2, 1, 'T323C', 'Món C thử', 'Gói', 4, 10000, 40000) returning id into lc;
    perform pg_temp.vai_id(nv);
    perform public.app_gh_receive(x2, jsonb_build_array(jsonb_build_object('id', lc, 'qty', 2)), null);
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x2, 'thu323/anhc.jpg', nv);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, lc from public.delivery_receipt_photos p where p.invoice_id = x2;
    perform pg_temp.vai_id(ql); perform public.app_nh_check(lc, null, null); perform public.app_gh_recon_done(x2);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(lc, null, null); perform public.app_gh_kt_done(x2);
    select id into fu2 from public.delivery_followups where invoice_id = x2 and line_id = lc and kind = 'bu' and status = 'cho';
    -- phiếu Y: món C phiếu 3 nhận 5 → thừa 2; quản lý tính 2 là hàng giao bù cho X2 rồi đối soát xong → lần nhận bù tạo tự động
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU323Y', 30000, 'thu323/hd_y.jpg', public.vn_now_text()) returning id into y;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (y, 1, 'T323C', 'Món C thử', 'Gói', 3, 10000, 30000) returning id into ly;
    perform pg_temp.vai_id(nv);
    perform public.app_gh_receive(y, jsonb_build_array(jsonb_build_object('id', ly, 'qty', 5)), 'dư');
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (y, 'thu323/anhy.jpg', nv);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, ly from public.delivery_receipt_photos p where p.invoice_id = y;
    perform pg_temp.vai_id(ql); perform public.app_nh_check(ly, null, null);
    perform public.app_gh_bu_link_set(ly, fu2, 2);
    perform public.app_gh_recon_done(y);
    select id into itt from public.delivery_bu_items where followup_id = fu2 and src_line_id = ly;
    perform pg_temp.dat('T0 dựng: lần nhận bù tính từ hàng thừa phiếu Y (quản lý đã xác nhận, chờ kế toán)', itt is not null
      and (select checked_at is not null and kt_at is null from public.delivery_bu_items where id = itt), coalesce(itt::text, 'không có'));

    -- T1 kế toán chốt số khác số tính từ hàng thừa → chặn
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, 1, %L)', itt, 'thử số khác'));
    perform pg_temp.dat('T1 hàng bù từ hàng thừa: chốt số khác → chặn', e like '%chỉ chốt đúng số đó%', e);
    -- T2 kế toán ✓ Đúng → món thiếu X2 xong
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null)', itt));
    perform pg_temp.dat('T2 hàng bù từ hàng thừa: ✓ Đúng → món thiếu xong', e is null and (select status from public.delivery_followups where id = fu2) = 'xong', coalesce(e, (select status from public.delivery_followups where id = fu2)));
    -- M10 kế toán đổi số món của phiếu Y (hàng thừa đã tính bù, kế toán đã chốt) → nhắc kế toán bỏ chốt ở phiếu X2
    e := pg_temp.loi(format('select public.app__ivt_doi_so(%s, %s, 4, %L, false)', y, ly, 'thử'));
    perform pg_temp.dat('M10 đổi số phiếu hàng thừa đã tính bù (kế toán đã chốt) → nhắc kế toán bỏ chốt', e like '%kế toán đã chốt%bỏ chốt%XNBTHU323C%', e);
    -- T3 quản lý mở lại đối soát phiếu Y (hàng thừa) → chặn, nhắc kế toán bỏ chốt; lần nhận bù còn nguyên
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_recon_reopen(%s, %L)', y, 'thử mở lại'));
    perform pg_temp.dat('T3 mở lại phiếu hàng thừa khi kế toán đã chốt → chặn, nhắc bỏ chốt', e like 'Kế toán đã chốt số hàng giao bù%bỏ chốt%'
      and exists (select 1 from public.delivery_bu_items where id = itt and kt_at is not null) and (select recon_at from public.delivery_invoices where id = y) is not null, e);
    -- T4 Chủ gỡ phần bù "ma" (phiếu nguồn mất) khi kế toán đã chốt → chặn
    delete from public.delivery_bu_links where bu_item_id = itt;
    perform pg_temp.vai_id(chu);
    e := pg_temp.loi(format('select public.app_gh_bu_go_ma(%s, %L)', itt, 'thử gỡ'));
    perform pg_temp.dat('T4 Chủ gỡ phần bù ma khi kế toán đã chốt → chặn, nhắc bỏ chốt', e like 'Kế toán đã chốt số hàng giao bù%' and exists (select 1 from public.delivery_bu_items where id = itt), e);
    -- T5 kế toán bỏ chốt → Chủ gỡ được
    perform pg_temp.vai_id(kt); perform public.app_gh_bu_kt_chon(itt, null, null, true);
    perform pg_temp.vai_id(chu);
    e := pg_temp.loi(format('select public.app_gh_bu_go_ma(%s, %L)', itt, 'thử gỡ'));
    perform pg_temp.dat('T5 bỏ chốt rồi Chủ gỡ phần bù ma được', e is null and not exists (select 1 from public.delivery_bu_items where id = itt), e);

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
