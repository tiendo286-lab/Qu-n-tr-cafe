-- Bài thử tệp 330 (rà soát giao hàng — đợt 2) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_hang_dot2_330_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
-- Vai: quản lý cơ sở 1 (system_role ql), nhân viên được gán cơ sở 1, kế toán + Chủ tạo tạm trong khối. Món "… thử", phiếu XNBTHU325….
-- Mục: C huỷ món thiếu (lý do rõ + lịch sử) · K khoá Kiểm soát · R "Đã giao bù" bấm tay · G ghép tên · M mở lại / bỏ ghép · Q quyền theo cơ sở.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
-- dựng một phiếu đã nhận (nhân viên ghi số, có ảnh); p_mon = [[mã, tên, đơn vị, số phiếu, số nhận], …]; p_doc null = lần nhận không hoá đơn
create or replace function pg_temp.dung(p_doc text, p_mon jsonb, p_nv bigint, p_cs bigint default 1) returns bigint language plpgsql as $f$
declare x bigint; m jsonb; lid bigint; nhan jsonb := '[]'; k int := 0;
begin
  insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
    values (p_cs, public.app__nh_today(), 'hoa_don', 'dang_chuyen', p_doc, 100000, 'thu325/' || coalesce(p_doc, 'khd') || '.jpg', public.vn_now_text()) returning id into x;
  for m in select * from jsonb_array_elements(p_mon) loop
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount)
      values (x, k, m ->> 0, m ->> 1, m ->> 2, (m ->> 3)::numeric, 10000, 10000 * (m ->> 3)::numeric) returning id into lid;
    nhan := nhan || jsonb_build_array(jsonb_build_object('id', lid, 'qty', (m ->> 4)::numeric));
  end loop;
  perform pg_temp.vai_id(p_nv);
  perform public.app_gh_receive(x, nhan, null);
  insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu325/' || coalesce(p_doc, 'khd' || x) || '_anh.jpg', p_nv);
  insert into public.delivery_photo_lines(photo_id, line_id) select p.id, l.id from public.delivery_receipt_photos p join public.delivery_lines l on l.invoice_id = x where p.invoice_id = x;
  return x;
end $f$;
-- phiếu cho bài ghép tên: món p_ma trên phiếu xuất 5 nhận 3 + món p_ma||'X' nhân viên tự thêm (phiếu xuất không có) nhận 2
create or replace function pg_temp.dung_g(p_doc text, p_ma text, p_ten text, p_nv bigint) returns bigint language plpgsql as $f$
declare x bigint;
begin
  x := pg_temp.dung(p_doc, jsonb_build_array(jsonb_build_array(p_ma, p_ten, 'Gói', 5, 3), jsonb_build_array(p_ma || 'X', p_ten || ' gõ sai', 'Gói', 0, 2)), p_nv);
  update public.delivery_lines set qty_invoice = null, price = null, amount = null where invoice_id = x and code = p_ma || 'X';
  return x;
end $f$;
create or replace function pg_temp.line(p_inv bigint, p_code text) returns bigint language sql as $f$
  select id from public.delivery_lines where invoice_id = p_inv and code = p_code $f$;
-- quản lý soát hết + xác nhận xong; kế toán chọn số + soát xong (p_kt null = dừng ở quản lý)
create or replace function pg_temp.soat(p_inv bigint, p_ql bigint, p_kt bigint) returns void language plpgsql as $f$
declare l bigint;
begin
  perform pg_temp.vai_id(p_ql);
  for l in select id from public.delivery_lines where invoice_id = p_inv order by id loop perform public.app_nh_check(l, null, null); end loop;
  perform public.app_gh_recon_done(p_inv);
  if p_kt is null then return; end if;
  perform pg_temp.vai_id(p_kt);
  for l in select id from public.delivery_lines where invoice_id = p_inv order by id loop perform public.app_ivt_kt_chon(l, null, null); end loop;
  perform public.app_gh_kt_done(p_inv);
end $f$;
create or replace function pg_temp.fu(p_inv bigint, p_code text) returns public.delivery_followups language sql as $f$
  select f.* from public.delivery_followups f join public.delivery_lines l on l.id = f.line_id where f.invoice_id = p_inv and l.code = p_code order by f.id desc limit 1 $f$;
create or replace function pg_temp.ev(p_inv bigint, p_kind text) returns jsonb language sql as $f$
  select data from public.delivery_events where invoice_id = p_inv and kind = p_kind order by id desc limit 1 $f$;
-- chạy một câu, trả lỗi (null = chạy được)
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

do $$
declare
  ql bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'ql' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  kt bigint; chu bigint; x bigint; f public.delivery_followups; e text; d jsonb; ok boolean; t text;
  xk bigint; fk public.delivery_followups; kq bigint; xs bigint; fs2 public.delivery_followups;
  a5 bigint; b5 bigint; lb5 bigint; f5 public.delivery_followups; a6 bigint; b6 bigint; sp6 bigint; lsp6 bigint; f6 public.delivery_followups;
  xr bigint; fr public.delivery_followups; rb bigint; rc bigint; rd bigint; re bigint; lspc bigint; lspd bigint; lspe bigint; spe bigint; tong0 bigint; tong1 bigint;
  y bigint; g1 bigint; g2 bigint; g3 bigint; g4 bigint; fg1 public.delivery_followups; fg2 public.delivery_followups; fg3 public.delivery_followups;
  qx bigint; qq bigint; q2 bigint; lq1 bigint; lq2 bigint; qph bigint; qw bigint; qwd int; acc bigint; br bigint;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 325') returning id into kt;
    insert into public.accounts(system_role, auth_user_id, display_name) values ('chu', gen_random_uuid(), 'Chủ thử 325') returning id into chu;

    -- ===== C. Huỷ món thiếu: lý do rõ (≥ 3 chữ) + lịch sử đủ món / số / tiền =====
    begin
      ok := true; t := '';
      foreach e in array array['', '.', 'đã giao', 'ok ok', '. . .', '  a  b  '] loop
        if public.app__hh_ly_do_ro(e) then ok := false; t := t || ' sai-true:[' || e || ']'; end if;
      end loop;
      foreach e in array array['kho đã giao', 'nhân viên đếm nhầm', 'kho báo hết hàng', 'a, b, c'] loop
        if not public.app__hh_ly_do_ro(e) then ok := false; t := t || ' sai-false:[' || e || ']'; end if;
      end loop;
      perform pg_temp.dat('C1 lý do rõ = ít nhất 3 chữ (có dấu / dấu câu)', ok, t);
    exception when others then perform pg_temp.dat('C1 lý do rõ = ít nhất 3 chữ (có dấu / dấu câu)', false, sqlerrm);
    end;
    -- phiếu C: hạt điều phiếu 10 nhận 6 → kho còn nợ 4 (40.000đ)
    x := pg_temp.dung('XNBTHU325C', '[["T325A","Hạt điều thử","Gói",10,6],["T325B","Nho khô thử","Gói",5,5]]', nv);
    perform pg_temp.soat(x, ql, kt);
    f := pg_temp.fu(x, 'T325A');
    perform pg_temp.dat('C0 dựng: kho còn nợ 4 hạt điều, 40.000đ', f.id is not null and f.kind = 'bu' and f.status = 'cho' and f.qty = 4 and f.amount = 40000, row_to_json(f)::text);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', f.id, 'đã giao'));
    perform pg_temp.dat('C2 lý do 2 chữ "đã giao" → chặn, báo ít nhất 3 chữ', coalesce(e, '') like '%ít nhất 3 chữ%' and (select status from public.delivery_followups where id = f.id) = 'cho', coalesce(e, 'chạy được'));
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', f.id, 'kho đã trừ tiền'));
    d := pg_temp.ev(x, 'fu_huy');
    perform pg_temp.dat('C3 huỷ đủ lý do → Đã huỷ, lịch sử có món / số / đơn vị / tiền / lý do',
      e is null and (select status from public.delivery_followups where id = f.id) = 'huy' and d ->> 'name' = 'Hạt điều thử' and (d ->> 'sl')::numeric = 4
      and d ->> 'unit' = 'Gói' and (d ->> 'tien')::bigint = 40000 and d ->> 'note' = 'kho đã trừ tiền', coalesce(e, '') || ' ' || coalesce(d::text, 'không có sự kiện'));
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', f.id));
    d := pg_temp.ev(x, 'fu_hoan_tac');
    perform pg_temp.dat('C4 hoàn tác → lịch sử có số / tiền / từ "huy"', e is null and (d ->> 'sl')::numeric = 4 and (d ->> 'tien')::bigint = 40000 and d ->> 'tu' = 'huy',
      coalesce(e, '') || ' ' || coalesce(d::text, 'không có sự kiện'));

    -- ===== K. Khoá Kiểm soát sau IVT / Chủ tích / đã trả =====
    -- phiếu K: hạnh nhân phiếu 8 nhận 5 → kho nợ 3; kế toán huỷ (lý do rõ) rồi tích IVT, Chủ tích, trả kho
    xk := pg_temp.dung('XNBTHU325K', '[["T325K","Hạnh nhân thử","Gói",8,5]]', nv);
    perform pg_temp.soat(xk, ql, kt);
    fk := pg_temp.fu(xk, 'T325K');
    perform pg_temp.vai_id(kt);
    perform public.app_gh_fu_cancel(fk.id, 'kho đã trừ tiền');
    begin t := public.app__gh_fu_khoa(xk); ok := t is null; exception when others then ok := false; t := sqlerrm; end;
    perform pg_temp.dat('K1a chưa tích → không khoá', ok, t);
    perform public.app_ivt_nhap(xk, false);
    begin t := public.app__gh_fu_khoa(xk); exception when others then t := sqlerrm; end;
    perform pg_temp.dat('K1b tích IVT → câu khoá IVT', t = 'Kế toán đã tích "Đã nhập kho IVT" cho phiếu XNBTHU325K — kế toán bỏ tích trước.', t);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', fk.id));
    perform pg_temp.dat('K2 đã tích IVT → không hoàn tác được món đã huỷ', coalesce(e, '') like '%Đã nhập kho IVT%' and (select status from public.delivery_followups where id = fk.id) = 'huy', coalesce(e, 'chạy được'));
    perform pg_temp.vai_id(chu);
    perform public.app_hh_tick(array[xk], true);
    begin t := public.app__gh_fu_khoa(xk); exception when others then t := sqlerrm; end;
    perform pg_temp.dat('K1c Chủ tích → câu khoá Chủ tích', t = 'Chủ đã tích phiếu XNBTHU325K để trả kho — Chủ bỏ tích trước.', t);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', fk.id));
    perform pg_temp.dat('K4 Chủ tích → hoàn tác báo Chủ bỏ tích trước', coalesce(e, '') like '%Chủ bỏ tích trước%' and (select status from public.delivery_followups where id = fk.id) = 'huy', coalesce(e, 'chạy được'));
    begin
      insert into public.kho_quy(loai, ngay, so_tien, branch_id, created_by) values ('tra_kho', public.app__nh_today(), 30000, 1, chu) returning id into kq;
      insert into public.kho_quy_phieu(kho_id, invoice_id, amount) values (kq, xk, 30000);
      t := public.app__gh_fu_khoa(xk);
    exception when others then t := sqlerrm; end;
    perform pg_temp.dat('K1d đã trả → câu khoá đã trả (xét trước Chủ tích)', t = 'Phiếu XNBTHU325K đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.', t);
    -- phiếu S: món thừa kiểu cũ đang chờ hoá đơn bổ sung, phiếu đã tích IVT
    xs := pg_temp.dung('XNBTHU325S', '[["T325S","Mè thử","Gói",3,3]]', nv);
    perform pg_temp.soat(xs, ql, kt);
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount)
      values (1, xs, pg_temp.line(xs, 'T325S'), 'hd_bs', 'Mè thử', 'Gói', 1, 10000, 10000) returning * into fs2;
    perform pg_temp.vai_id(kt);
    perform public.app_ivt_nhap(xs, false);
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', fs2.id, 'kho không lên hoá đơn'));
    t := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, null, %L, 10000, null)', fs2.id, 'BS-325'));
    perform pg_temp.dat('K3 đã tích IVT → huỷ / ghi hoá đơn bổ sung món thừa bị chặn', coalesce(e, '') like '%Đã nhập kho IVT%' and coalesce(t, '') like '%Đã nhập kho IVT%'
      and (select status from public.delivery_followups where id = fs2.id) = 'cho', coalesce(e, 'huỷ chạy được') || ' / ' || coalesce(t, 'ghi HĐ chạy được'));
    -- phiếu A5 thiếu 2 hạt dẻ, đóng kiểu cũ (trước tệp 330) bằng dòng có trên phiếu xuất B5 — dựng thẳng; B5 tích IVT + Chủ tích
    a5 := pg_temp.dung('XNBTHU325A5', '[["T325P","Hạt dẻ thử","Gói",6,4]]', nv);
    perform pg_temp.soat(a5, ql, kt);
    f5 := pg_temp.fu(a5, 'T325P');
    b5 := pg_temp.dung('XNBTHU325B5', '[["T325P","Hạt dẻ thử","Gói",2,2]]', nv);
    perform pg_temp.soat(b5, ql, kt);
    lb5 := pg_temp.line(b5, 'T325P');
    update public.delivery_lines set bu_followup_id = f5.id where id = lb5;
    update public.delivery_followups set status = 'xong', resolved_invoice_id = b5, resolved_line_id = lb5, resolved_amount = 20000, resolved_month = left(public.app__nh_today(), 7),
           resolved_at = public.vn_now_text(), resolved_by = kt where id = f5.id;
    perform pg_temp.vai_id(kt); perform public.app_ivt_nhap(b5, false);
    perform pg_temp.vai_id(chu); perform public.app_hh_tick(array[b5], true);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', f5.id));
    perform pg_temp.dat('K5 phiếu CHỨA dòng hàng bù đã Chủ tích → hoàn tác "Đã giao bù" bị chặn', coalesce(e, '') like '%Chủ đã tích phiếu XNBTHU325B5%'
      and (select status from public.delivery_followups where id = f5.id) = 'xong' and (select bu_followup_id from public.delivery_lines where id = lb5) = f5.id, coalesce(e, 'chạy được'));
    begin d := public.app__gh_fu_json((select z from public.delivery_followups z where z.id = f5.id)); exception when others then d := jsonb_build_object('loi', sqlerrm); end;
    perform pg_temp.dat('K6a danh sách Kiểm soát có câu khoá', d ->> 'khoa' = 'Chủ đã tích phiếu XNBTHU325B5 để trả kho — Chủ bỏ tích trước.', coalesce(d ->> 'khoa', d::text));
    -- phiếu A6 thiếu 2 hạt bí, đóng bằng dòng của phiếu hàng thừa tách từ B6 (dựng thẳng); A6 tích IVT → xoá dòng hàng bù bị chặn
    a6 := pg_temp.dung('XNBTHU325A6', '[["T325Q","Hạt bí thử","Gói",5,3]]', nv);
    perform pg_temp.soat(a6, ql, kt);
    f6 := pg_temp.fu(a6, 'T325Q');
    b6 := pg_temp.dung('XNBTHU325B6', '[["T325Q","Hạt bí thử","Gói",1,3]]', nv);
    perform pg_temp.soat(b6, ql, kt);
    select l.id, l.invoice_id into lsp6, sp6 from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.split_from = b6 and l.code = 'T325Q';
    update public.delivery_lines set bu_followup_id = f6.id where id = lsp6;
    update public.delivery_followups set status = 'xong', resolved_invoice_id = sp6, resolved_line_id = lsp6, resolved_amount = null, resolved_month = left(public.app__nh_today(), 7),
           resolved_at = public.vn_now_text(), resolved_by = kt where id = f6.id;
    perform pg_temp.vai_id(kt); perform public.app_ivt_nhap(a6, false);
    -- đường nội bộ (như mở lại đối soát xoá phiếu hàng thừa): cờ app.gh_trong cho qua chặn ảnh / dòng của phiếu đã đối soát
    perform set_config('app.gh_trong', '1', true);
    e := pg_temp.loi(format('delete from public.delivery_lines where id = %s', lsp6));
    perform set_config('app.gh_trong', '', true);
    perform pg_temp.dat('K6b xoá dòng hàng bù khi phiếu thiếu đã tích IVT → chặn, món không tự mở lại', lsp6 is not null and coalesce(e, '') like '%Đã nhập kho IVT%'
      and (select status from public.delivery_followups where id = f6.id) = 'xong', coalesce(e, 'xoá được') || ' / ' || coalesce((select status from public.delivery_followups where id = f6.id), '?'));

    -- ===== R. "Đã giao bù" bấm tay: chỉ hàng nhận dư ngoài hoá đơn, cùng món, đủ số =====
    -- phiếu R thiếu 2 óc chó; RB có óc chó trên phiếu xuất (kiểu cũ); RC thừa 2 hạt sen (khác món); RD thừa 1 óc chó (không đủ); RE thừa 2 óc chó (đúng)
    xr := pg_temp.dung('XNBTHU325R', '[["T325R","Quả óc chó thử","Gói",6,4]]', nv); perform pg_temp.soat(xr, ql, kt); fr := pg_temp.fu(xr, 'T325R');
    rb := pg_temp.dung('XNBTHU325RB', '[["T325R","Quả óc chó thử","Gói",2,2]]', nv); perform pg_temp.soat(rb, ql, kt);
    rc := pg_temp.dung('XNBTHU325RC', '[["T325X","Hạt sen thử","Gói",1,3]]', nv); perform pg_temp.soat(rc, ql, kt);
    rd := pg_temp.dung('XNBTHU325RD', '[["T325R","Quả óc chó thử","Gói",1,2]]', nv); perform pg_temp.soat(rd, ql, kt);
    re := pg_temp.dung('XNBTHU325RE', '[["T325R","Quả óc chó thử","Gói",1,3]]', nv); perform pg_temp.soat(re, ql, kt);
    select l.id into lspc from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.split_from = rc;
    select l.id into lspd from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.split_from = rd;
    select l.id, l.invoice_id into lspe, spe from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.split_from = re;
    perform pg_temp.dat('R0 dựng: thiếu 2 óc chó; ba phiếu hàng thừa tách ra', fr.id is not null and fr.qty = 2 and lspc is not null and lspd is not null and lspe is not null,
      coalesce(fr.qty::text, '-') || ' ' || coalesce(lspc::text, '-') || ' ' || coalesce(lspd::text, '-') || ' ' || coalesce(lspe::text, '-'));
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, %s, null, null, null)', fr.id, pg_temp.line(rb, 'T325R')));
    perform pg_temp.dat('R1 dòng có trên phiếu xuất khác → chặn', coalesce(e, '') like '%hàng nhận dư ngoài hoá đơn%', coalesce(e, 'chạy được'));
    if e is null then perform public.app_gh_fu_undo(fr.id); end if;
    e := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, %s, null, null, null)', fr.id, lspc));
    perform pg_temp.dat('R2 hàng thừa khác món → chặn', coalesce(e, '') like '%không cùng món%', coalesce(e, 'chạy được'));
    if e is null then perform public.app_gh_fu_undo(fr.id); end if;
    e := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, %s, null, null, null)', fr.id, lspd));
    perform pg_temp.dat('R3 hàng thừa cùng món dư 1 mà thiếu 2 → chặn', coalesce(e, '') like '%không đủ%', coalesce(e, 'chạy được'));
    if e is null then perform public.app_gh_fu_undo(fr.id); end if;
    begin d := public.app_gh_bu_lines(fr.id); exception when others then d := jsonb_build_array(jsonb_build_object('loi', sqlerrm)); end;
    perform pg_temp.dat('R5 hộp chọn chỉ có dòng hàng dư hợp lệ (dư 2, chưa có phiếu xuất)', jsonb_array_length(d) = 1 and (d -> 0 ->> 'line_id')::bigint = lspe
      and (d -> 0 ->> 'du')::numeric = 2 and d -> 0 -> 'doc_no' = 'null'::jsonb and (d -> 0 ->> 'split')::boolean, d::text);
    tong0 := public.app__nh_month_total(1, left(public.app__nh_today(), 7));
    e := pg_temp.loi(format('select public.app_gh_fu_resolve(%s, %s, null, null, %L)', fr.id, lspe, 'hàng bù lẫn trong chuyến sau'));
    tong1 := public.app__nh_month_total(1, left(public.app__nh_today(), 7));
    select * into f from public.delivery_followups where id = fr.id;
    perform pg_temp.dat('R4 hàng thừa cùng món đủ số → đóng món thiếu, không đổi tiền', e is null and f.status = 'xong' and f.resolved_line_id = lspe and f.resolved_amount is null and tong0 = tong1,
      coalesce(e, '') || ' ' || f.status || ' ' || coalesce(f.resolved_amount::text, 'null') || ' tiền ' || tong0 || '→' || tong1);
    e := pg_temp.loi(format('select public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 1, 'doc_no', 'XNBTHU325RM', 'ship_at', public.app__nh_today() || ' 10:00', 'total', 20000,
      'merge_id', spe, 'lines', jsonb_build_array(jsonb_build_object('code', 'T325R', 'name', 'Quả óc chó thử', 'unit', 'Gói', 'qty', 2, 'price', 10000, 'amount', 20000)))));
    perform pg_temp.dat('R6a ghép phiếu xuất vào lần nhận có dòng đang là hàng bù → chặn', coalesce(e, '') like '%Hoàn tác ở Kiểm soát trước%'
      and (select doc_no from public.delivery_invoices where id = spe) is null, coalesce(e, 'ghép được'));
    if (select status from public.delivery_followups where id = fr.id) = 'xong' then perform public.app_gh_fu_undo(fr.id); end if;
    e := pg_temp.loi(format('select public.app_nh_create(%L::jsonb)', jsonb_build_object('branch_id', 1, 'doc_no', 'XNBTHU325RM', 'ship_at', public.app__nh_today() || ' 10:00', 'total', 20000,
      'merge_id', spe, 'lines', jsonb_build_array(jsonb_build_object('code', 'T325R', 'name', 'Quả óc chó thử', 'unit', 'Gói', 'qty', 2, 'price', 10000, 'amount', 20000)))));
    perform pg_temp.dat('R6b hoàn tác rồi → ghép phiếu xuất được', e is null and (select doc_no from public.delivery_invoices where id = spe) = 'XNBTHU325RM', coalesce(e, 'ghép được'));

    -- ===== G. Ghép tên (gộp món nhân viên gõ sai vào món trên phiếu) không làm mất hàng giao bù =====
    -- mỗi phiếu G: món trên phiếu xuất 5 nhận 3 (kho nợ 2) + món nhân viên tự thêm (gõ sai tên) nhận 2
    g1 := pg_temp.dung_g('XNBTHU325G1', 'T325G1', 'Bột cacao thử', nv); perform pg_temp.soat(g1, ql, null); fg1 := pg_temp.fu(g1, 'T325G1');
    perform pg_temp.vai_id(nv); perform public.app_gh_bu_receive(1, 'gb1/thu325_g1.jpg', jsonb_build_array(jsonb_build_object('followup_id', fg1.id, 'qty', 1)));
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.line(g1, 'T325G1X'), pg_temp.line(g1, 'T325G1')));
    perform pg_temp.dat('G1 món thiếu đã có lần nhận bù → không gộp tên, lần nhận bù còn', fg1.id is not null and coalesce(e, '') like '%giao bù%'
      and exists (select 1 from public.delivery_bu_items b where b.followup_id = fg1.id), coalesce(e, 'gộp được') || ' / còn ' || (select count(*) from public.delivery_bu_items b where b.followup_id = fg1.id) || ' lần nhận bù');
    g2 := pg_temp.dung_g('XNBTHU325G2', 'T325G2', 'Bột trà xanh thử', nv); perform pg_temp.soat(g2, ql, null); fg2 := pg_temp.fu(g2, 'T325G2');
    x := pg_temp.dung('XNBTHU325GL2', '[["T325G2","Bột trà xanh thử","Gói",1,3]]', nv);
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_link_set(pg_temp.line(x, 'T325G2'), fg2.id, 2);
    e := pg_temp.loi(format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.line(g2, 'T325G2X'), pg_temp.line(g2, 'T325G2')));
    perform pg_temp.dat('G2 món thiếu đang được tính là giao bù từ lần nhận khác → không gộp tên, liên kết còn', coalesce(e, '') like '%giao bù%'
      and exists (select 1 from public.delivery_bu_links b where b.followup_id = fg2.id), coalesce(e, 'gộp được') || ' / còn ' || (select count(*) from public.delivery_bu_links b where b.followup_id = fg2.id) || ' liên kết');
    g3 := pg_temp.dung_g('XNBTHU325G3', 'T325G3', 'Bột sữa thử', nv); perform pg_temp.soat(g3, ql, null); fg3 := pg_temp.fu(g3, 'T325G3');
    perform pg_temp.vai_id(kt); perform public.app_gh_fu_cancel(fg3.id, 'kho đã trừ tiền');
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.line(g3, 'T325G3X'), pg_temp.line(g3, 'T325G3')));
    perform pg_temp.dat('G3 món thiếu kế toán đã huỷ → không gộp tên, không tạo lại món thiếu', coalesce(e, '') like '%Hoàn tác ở Kiểm soát%'
      and not exists (select 1 from public.delivery_followups z where z.invoice_id = g3 and z.status = 'cho'), coalesce(e, 'gộp được'));
    g4 := pg_temp.dung_g('XNBTHU325G4', 'T325G4', 'Bột kem thử', nv); perform pg_temp.soat(g4, ql, null);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(pg_temp.line(g4, 'T325G4'), 2, 'kế toán thấy 2');
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_ghep_ten(%s, %s)', pg_temp.line(g4, 'T325G4X'), pg_temp.line(g4, 'T325G4')));
    perform pg_temp.dat('G4 kế toán đã chọn số cho món → không gộp tên', (select kt_qty from public.delivery_lines where id = pg_temp.line(g4, 'T325G4')) is not null
      and coalesce(e, '') like '%bỏ chọn số%', coalesce(e, 'gộp được') || ' kt_qty=' || coalesce((select kt_qty from public.delivery_lines where id = pg_temp.line(g4, 'T325G4'))::text, 'null'));

    -- ===== M. Mở lại đối soát / bỏ ghép không làm mất hàng giao bù =====
    -- M1: phiếu A thiếu 2 hạt lanh; lần nhận B (chưa đối soát) thừa 2, quản lý ghi "tính là giao bù" → mở lại A bị chặn, liên kết còn
    x := pg_temp.dung('XNBTHU325MA', '[["T325M","Hạt lanh thử","Gói",5,3]]', nv); perform pg_temp.soat(x, ql, null); f := pg_temp.fu(x, 'T325M');
    y := pg_temp.dung('XNBTHU325MB', '[["T325M","Hạt lanh thử","Gói",1,3]]', nv);
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_link_set(pg_temp.line(y, 'T325M'), f.id, 2);
    e := pg_temp.loi(format('select public.app_gh_recon_reopen(%s, null)', x));
    perform pg_temp.dat('M1 món thiếu đang được tính là giao bù ở lần nhận khác → mở lại đối soát bị chặn, nêu lần nhận đó', coalesce(e, '') like '%XNBTHU325MB%'
      and exists (select 1 from public.delivery_bu_links b where b.followup_id = f.id), coalesce(e, 'mở lại được') || ' / còn ' || (select count(*) from public.delivery_bu_links b where b.followup_id = f.id) || ' liên kết');
    -- M2: phiếu hàng thừa tách ra được ghép phiếu xuất (kho ghi 4, nhận 2 → thiếu 2); lần nhận khác ghi "tính là giao bù" → bỏ ghép bị chặn
    x := pg_temp.dung('XNBTHU325NP', '[["T325N","Hạt mắc ca thử","Gói",1,3]]', nv); perform pg_temp.soat(x, ql, null);
    select i.id into y from public.delivery_invoices i where i.split_from = x;
    perform pg_temp.vai_id(kt);
    perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'XNBTHU325N2', 'ship_at', public.app__nh_today() || ' 11:00', 'total', 40000, 'merge_id', y,
      'lines', jsonb_build_array(jsonb_build_object('code', 'T325N', 'name', 'Hạt mắc ca thử', 'unit', 'Gói', 'qty', 4, 'price', 10000, 'amount', 40000))));
    f := pg_temp.fu(y, 'T325N');
    x := pg_temp.dung('XNBTHU325NB', '[["T325N","Hạt mắc ca thử","Gói",1,3]]', nv);
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_link_set(pg_temp.line(x, 'T325N'), f.id, 2);
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_unmatch(%s, %L)', y, 'bỏ ghép để thử lại'));
    perform pg_temp.dat('M2 bỏ ghép phiếu có món thiếu đang được tính là giao bù → chặn, liên kết còn', f.id is not null and coalesce(e, '') like '%XNBTHU325NB%'
      and exists (select 1 from public.delivery_bu_links b where b.followup_id = f.id), coalesce(e, 'bỏ ghép được') || ' / còn ' || (select count(*) from public.delivery_bu_links b where b.followup_id = f.id) || ' liên kết');
    -- M3: dòng của phiếu hàng thừa (tách từ Y3) đang là hàng bù (Kiểm soát) → mở lại đối soát Y3 (sẽ xoá phiếu hàng thừa) bị chặn
    x := pg_temp.dung('XNBTHU325O3', '[["T325O","Hạt chia thử","Gói",4,2]]', nv); perform pg_temp.soat(x, ql, kt); f := pg_temp.fu(x, 'T325O');
    y := pg_temp.dung('XNBTHU325Y3', '[["T325O","Hạt chia thử","Gói",1,3]]', nv); perform pg_temp.soat(y, ql, null);
    perform pg_temp.vai_id(kt);
    perform public.app_gh_fu_resolve(f.id, (select l.id from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.split_from = y), null, null, null);
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_recon_reopen(%s, null)', y));
    perform pg_temp.dat('M3 lần nhận có phiếu hàng thừa đang là hàng bù → mở lại đối soát bị chặn, món thiếu vẫn đã giao bù', coalesce(e, '') like '%Hoàn tác ở Kiểm soát trước%'
      and (select status from public.delivery_followups where id = f.id) = 'xong', coalesce(e, 'mở lại được') || ' / ' || (select status from public.delivery_followups where id = f.id));
    -- M4: phiếu không dính giao bù → mở lại được như cũ
    x := pg_temp.dung('XNBTHU325M4', '[["T325W","Hạt điều rang thử","Gói",3,2]]', nv); perform pg_temp.soat(x, ql, null);
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_recon_reopen(%s, null)', x));
    perform pg_temp.dat('M4 phiếu không dính giao bù → mở lại đối soát được', e is null and (select recon_at from public.delivery_invoices where id = x) is null, coalesce(e, ''));

    -- ===== Q. Quản lý (ql) chỉ làm ở cơ sở được giao (hàm cũ) =====
    -- cơ sở X: có phiếu hàng; quản lý không gán, không lịch, không có tên phiếu ca hôm nay, không được giao việc hàng / Đối soát ca ở đó
    perform pg_temp.vai_id(ql);
    select b.id into qx from public.branches b
     where exists (select 1 from public.delivery_invoices i where i.branch_id = b.id)
       and not coalesce(public.app__hh_cs_ok(b.id), false) and not coalesce(public.app__tep_quan_minh(b.id, public.app__nh_today()), false)
     order by b.id limit 1;
    if qx is null then
      perform pg_temp.dat('Q0 dựng: có cơ sở X mà quản lý không liên quan', false, 'không tìm được cơ sở nào');
    else
      -- lần nhận Q1 ở X (Chủ nhận, có ảnh, Chủ soát 1 dòng) + phiếu Q2 ở X còn đang chuyển
      qq := pg_temp.dung('XNBTHU325Q1', '[["T325Q1","Bột cacao thử","Gói",4,4]]', chu, qx);
      lq1 := pg_temp.line(qq, 'T325Q1');
      select id into qph from public.delivery_receipt_photos where invoice_id = qq order by id limit 1;
      perform pg_temp.vai_id(chu); perform public.app_nh_check(lq1, null, null);
      insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
        values (qx, public.app__nh_today(), 'hoa_don', 'dang_chuyen', 'XNBTHU325Q2', 20000, 'thu325/XNBTHU325Q2.jpg', public.vn_now_text()) returning id into q2;
      insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount)
        values (q2, 1, 'T325Q2', 'Đường thử Q', 'Gói', 2, 10000, 20000) returning id into lq2;
      perform pg_temp.vai_id(ql);
      perform pg_temp.dat('Q1a quản lý không liên quan cơ sở X → không làm ở X', not coalesce(public.app__gh_branch_ok(qx, public.app__nh_today()), false), 'X=' || qx);
      e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', q2, jsonb_build_array(jsonb_build_object('id', lq2, 'qty', 2))));
      perform pg_temp.dat('Q1b quản lý không liên quan → nhận hàng ở X bị chặn', coalesce(e, '') like '%không làm ở cơ sở này%'
        and (select state from public.delivery_invoices where id = q2) = 'dang_chuyen', coalesce(e, 'nhận được'));
      e := pg_temp.loi(format('select public.app_nh_uncheck(%s)', lq1));
      perform pg_temp.dat('Q1c quản lý không liên quan → Bỏ soát ở X bị chặn', coalesce(e, '') like '%cơ sở khác%'
        and (select checked_at from public.delivery_lines where id = lq1) is not null, coalesce(e, 'bỏ soát được'));
      e := pg_temp.loi(format('select public.app_gh_photo_del(%s)', qph));
      perform pg_temp.dat('Q1d quản lý không liên quan → xoá ảnh nhận hàng ở X bị chặn', coalesce(e, '') like '%không làm ở cơ sở này%'
        and exists (select 1 from public.delivery_receipt_photos where id = qph), coalesce(e, 'xoá được'));
      ok := true; t := '';
      foreach e in array array['public.app_nh_photo_add(bigint,text,bigint[])', 'public.app_nh_photo_add(bigint,bigint,text,bigint[])', 'public.app_nh_photo_del(bigint)', 'public.app_nh_photo_tag(bigint,bigint[])'] loop
        if has_function_privilege('authenticated', e, 'execute') or has_function_privilege('anon', e, 'execute') then ok := false; t := t || ' mở:' || e; end if;
      end loop;
      perform pg_temp.dat('Q1e bốn hàm ảnh cũ (web không dùng) vẫn đóng với người đăng nhập / khách', ok, t);
      -- Q2: cùng quản lý được giao việc hàng (Bảng phân công việc 11) ở X → làm được
      update public.pc_assign set accounts = array_append(coalesce(accounts, '{}'::bigint[]), ql) where job = 11 and branch_id = qx;
      if not found then insert into public.pc_assign(job, branch_id, accounts) values (11, qx, array[ql]); end if;
      perform pg_temp.vai_id(chu); perform pg_temp.loi(format('select public.app_nh_check(%s, null, null)', lq1));
      perform pg_temp.vai_id(ql);
      e := pg_temp.loi(format('select public.app_nh_uncheck(%s)', lq1));
      t := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null)', q2, jsonb_build_array(jsonb_build_object('id', lq2, 'qty', 2))));
      perform pg_temp.dat('Q2 quản lý được giao việc hàng ở X (Bảng phân công) → nhận hàng, Bỏ soát ở X được',
        coalesce(public.app__gh_branch_ok(qx, public.app__nh_today()), false) and e is null and (select checked_at from public.delivery_lines where id = lq1) is null
        and t is null and (select state from public.delivery_invoices where id = q2) <> 'dang_chuyen', coalesce(e, '') || ' / ' || coalesce(t, ''));
      update public.pc_assign set accounts = array_remove(accounts, ql) where job = 11 and branch_id = qx;
      perform pg_temp.dat('Q2b quản lý ở cơ sở mình (cơ sở 1) → vẫn làm được', coalesce(public.app__gh_branch_ok(1, public.app__nh_today()), false), '');
      -- Q3: Chủ, Quản lý tổng, kế toán (tài khoản thật + tạm) → làm ở mọi cơ sở như cũ
      ok := true; t := '';
      for acc in select a.id from public.accounts a where coalesce(a.locked, 0) = 0 and a.auth_user_id is not null
                   and (a.system_role in ('chu', 'ql_tong') or a.id in (kt, chu) or exists (select 1 from public.account_perms ap where ap.account_id = a.id and ap.perm = 'ke_toan')) loop
        perform pg_temp.vai_id(acc);
        for br in select id from public.branches loop
          if not coalesce(public.app__gh_branch_ok(br, public.app__nh_today()), false) then ok := false; t := t || ' ' || acc || '@' || br; end if;
        end loop;
      end loop;
      perform pg_temp.dat('Q3 Chủ / Quản lý tổng / kế toán → vẫn làm ở mọi cơ sở', ok, t);
      -- Q4: quản lý có lịch làm (ĐÃ XẾP) ở X hôm nay → làm ở X được (như cũ)
      perform pg_temp.vai_id(ql);
      ok := not coalesce(public.app__gh_branch_ok(qx, public.app__nh_today()), false);
      select w.id, public.app__nh_today()::date - w.start_date::date into qw, qwd from public.weeks w
       where w.start_date <= public.app__nh_today() and w.end_date >= public.app__nh_today() order by w.id limit 1;
      begin
        insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, source, is_manual, updated_at)
          values (qw, (select employee_id from public.accounts where id = ql), qwd, 'Ca thử 325', 'ĐÃ XẾP', 'ĐÃ XẾP', qx, 'ORDER', 1, public.vn_now_text());
        perform pg_temp.dat('Q4 quản lý có lịch làm ở X hôm nay → làm ở X được', ok and coalesce(public.app__gh_branch_ok(qx, public.app__nh_today()), false),
          'trước khi có lịch: ' || case when ok then 'không làm được' else 'đã làm được' end);
        raise exception 'Q4XONG';
      exception when others then if sqlerrm <> 'Q4XONG' then perform pg_temp.dat('Q4 quản lý có lịch làm ở X hôm nay → làm ở X được', false, sqlerrm); end if;
      end;
    end if;

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
