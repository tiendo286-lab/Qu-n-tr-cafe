-- Bài thử tệp 325 (rà soát giao hàng — đợt 2) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_hang_dot2_325_ban_sao.sql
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

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
