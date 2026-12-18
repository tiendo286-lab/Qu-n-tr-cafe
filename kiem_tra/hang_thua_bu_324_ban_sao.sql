-- Bài thử tệp 324 (hàng thừa trừ phần là hàng giao bù: bu_link · bu_co · n_mismatch trong app__nh_json) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hang_thua_bu_324_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
-- Vai: quản lý cơ sở 1 (system_role ql), nhân viên được gán cơ sở 1, kế toán tạo tạm trong khối.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
-- một món trong app__nh_json của phiếu
create or replace function pg_temp.mon(p_inv bigint, p_line bigint) returns jsonb language sql as $f$
  select x from jsonb_array_elements(public.app__nh_json((select d from public.delivery_invoices d where d.id = p_inv), false) -> 'lines') x where (x ->> 'id')::bigint = p_line $f$;
create or replace function pg_temp.phieu(p_inv bigint) returns jsonb language sql as $f$
  select public.app__nh_json((select d from public.delivery_invoices d where d.id = p_inv), false) $f$;
-- dựng một phiếu đã nhận (nhân viên ghi số, có ảnh); p_mon = [[mã, tên, đơn vị, số phiếu, số nhận], …]
create or replace function pg_temp.dung(p_doc text, p_mon jsonb, p_nv bigint, p_cs bigint default 1) returns bigint language plpgsql as $f$
declare x bigint; m jsonb; lid bigint; nhan jsonb := '[]'; k int := 0;
begin
  insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
    values (p_cs, public.app__nh_today(), 'hoa_don', 'dang_chuyen', p_doc, 100000, 'thu324/' || p_doc || '.jpg', public.vn_now_text()) returning id into x;
  for m in select * from jsonb_array_elements(p_mon) loop
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount)
      values (x, k, m ->> 0, m ->> 1, m ->> 2, (m ->> 3)::numeric, 10000, 10000 * (m ->> 3)::numeric) returning id into lid;
    nhan := nhan || jsonb_build_array(jsonb_build_object('id', lid, 'qty', (m ->> 4)::numeric));
  end loop;
  perform pg_temp.vai_id(p_nv);
  perform public.app_gh_receive(x, nhan, null);
  insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu324/' || p_doc || '_anh.jpg', p_nv);
  insert into public.delivery_photo_lines(photo_id, line_id) select p.id, l.id from public.delivery_receipt_photos p join public.delivery_lines l on l.invoice_id = x where p.invoice_id = x;
  return x;
end $f$;
create or replace function pg_temp.line(p_inv bigint, p_code text) returns bigint language sql as $f$
  select id from public.delivery_lines where invoice_id = p_inv and code = p_code $f$;

do $$
declare
  ql bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'ql' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  kt bigint; x bigint; y bigint; z bigint; lsx bigint; ldx bigint; lsy bigint; lcy bigint; ldz bigint; fs bigint; fd bigint; m jsonb; p jsonb; e text;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 324') returning id into kt;
    -- phiếu cũ X: sữa đặc phiếu 12 nhận 10, đường phiếu 6 nhận 5 → kho còn nợ 2 sữa + 1 đường
    x := pg_temp.dung('XNBTHU324X', '[["T324S","Sữa đặc thử","Hộp",12,10],["T324D","Đường thử","Kg",6,5]]', nv);
    lsx := pg_temp.line(x, 'T324S'); ldx := pg_temp.line(x, 'T324D');
    perform pg_temp.vai_id(ql); perform public.app_nh_check(lsx, null, null); perform public.app_nh_check(ldx, null, null); perform public.app_gh_recon_done(x);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(lsx, null, null); perform public.app_ivt_kt_chon(ldx, null, null); perform public.app_gh_kt_done(x);
    select id into fs from public.delivery_followups where invoice_id = x and line_id = lsx and kind = 'bu' and status = 'cho';
    select id into fd from public.delivery_followups where invoice_id = x and line_id = ldx and kind = 'bu' and status = 'cho';
    perform pg_temp.dat('D0 dựng: kho còn nợ 2 sữa + 1 đường', fs is not null and fd is not null);
    -- phiếu cũ X sau khi đối soát: món thiếu không có bu_co (chỉ món thừa mới có)
    m := pg_temp.mon(x, lsx);
    perform pg_temp.dat('D1 món thiếu: bu_link 0, bu_co 0', (m ->> 'bu_link')::numeric = 0 and (m ->> 'bu_co')::numeric = 0, m::text);

    -- phiếu W ở cơ sở khác thừa cùng món: kho nợ của cơ sở 1, không gợi ý ở cơ sở 2 → bu_co 0
    z := pg_temp.dung('XNBTHU324W', '[["T324S","Sữa đặc thử","Hộp",1,4]]', nv, 2);
    m := pg_temp.mon(z, pg_temp.line(z, 'T324S'));
    perform pg_temp.dat('H0 cơ sở khác thừa cùng món → bu_co 0', (m ->> 'bu_co')::numeric = 0, m::text);

    -- phiếu mới Y: sữa đặc phiếu 12 nhân viên đếm 14 (2 hộp kho bù lẫn trong thùng), cà phê 5 nhận 5
    y := pg_temp.dung('XNBTHU324Y', '[["T324S","Sữa đặc thử","Hộp",12,14],["T324C","Cà phê thử","Kg",5,5]]', nv);
    lsy := pg_temp.line(y, 'T324S'); lcy := pg_temp.line(y, 'T324C');
    m := pg_temp.mon(y, lsy);
    perform pg_temp.dat('H1 sữa thừa 2 trùng món kho nợ 2 → bu_co 2, bu_link 0', (m ->> 'bu_co')::numeric = 2 and (m ->> 'bu_link')::numeric = 0, m::text);
    m := pg_temp.mon(y, lcy);
    perform pg_temp.dat('H1b cà phê đủ → bu_co 0', (m ->> 'bu_co')::numeric = 0, m::text);
    p := pg_temp.phieu(y);
    perform pg_temp.dat('H2 chưa ghi hàng bù → vẫn 1 món lệch', (p ->> 'n_mismatch')::int = 1 and p ->> 'result' = 'lech', p ->> 'n_mismatch');

    -- quản lý ghi 2 là hàng giao bù (chưa đối soát xong)
    perform pg_temp.vai_id(ql);
    perform public.app_gh_bu_link_set(lsy, fs, 2);
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H3 ghi 2 là hàng bù → bu_link 2, bu_co 0', (m ->> 'bu_link')::numeric = 2 and (m ->> 'bu_co')::numeric = 0, m::text);
    perform pg_temp.dat('H4 ghi 2 là hàng bù → không còn món lệch (đủ như phiếu)', (p ->> 'n_mismatch')::int = 0 and p ->> 'result' = 'du', (p ->> 'n_mismatch') || ' ' || (p ->> 'result'));
    -- quản lý soát xong → không tách phiếu hàng thừa, lần nhận bù tạo tự động; số vẫn trừ đúng
    perform public.app_nh_check(lsy, null, null); perform public.app_nh_check(lcy, null, null); perform public.app_gh_recon_done(y);
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H5 đối soát xong: không tách phiếu hàng thừa', p -> 'split_to' = 'null'::jsonb and (m ->> 'split_qty') is null, (p ->> 'split_to') || ' / ' || coalesce(m ->> 'split_qty', '-'));
    perform pg_temp.dat('H6 đối soát xong: bu_link 2, bu_co 0, 0 món lệch', (m ->> 'bu_link')::numeric = 2 and (m ->> 'bu_co')::numeric = 0 and (p ->> 'n_mismatch')::int = 0, m::text || ' n_mis=' || (p ->> 'n_mismatch'));
    perform pg_temp.dat('H7 phiếu cũ: sữa đã có lần nhận bù 2 từ hàng thừa', exists (select 1 from public.delivery_bu_items where followup_id = fs and src_line_id = lsy and qty = 2));

    -- phiếu Z: đường phiếu 6 đếm 8 (thừa 2) mà kho chỉ nợ 1 → bu_co 1; ghi 1 → còn thừa 1 thật: vẫn lệch, đối soát xong tách 1
    z := pg_temp.dung('XNBTHU324Z', '[["T324D","Đường thử","Kg",6,8]]', nv);
    ldz := pg_temp.line(z, 'T324D');
    m := pg_temp.mon(z, ldz);
    perform pg_temp.dat('H8 thừa 2 mà kho nợ 1 → bu_co 1', (m ->> 'bu_co')::numeric = 1, m::text);
    perform pg_temp.vai_id(ql);
    perform public.app_gh_bu_link_set(ldz, fd, 1);
    m := pg_temp.mon(z, ldz); p := pg_temp.phieu(z);
    perform pg_temp.dat('H9 ghi 1 → bu_link 1, bu_co 0, vẫn 1 món lệch (thừa 1 thật)', (m ->> 'bu_link')::numeric = 1 and (m ->> 'bu_co')::numeric = 0 and (p ->> 'n_mismatch')::int = 1, m::text || ' n_mis=' || (p ->> 'n_mismatch'));
    perform public.app_nh_check(ldz, null, null); perform public.app_gh_recon_done(z);
    m := pg_temp.mon(z, ldz); p := pg_temp.phieu(z);
    perform pg_temp.dat('H10 đối soát xong: tách 1 sang phiếu hàng thừa, không còn lệch', (m ->> 'split_qty')::numeric = 1 and (p ->> 'n_mismatch')::int = 0, coalesce(m ->> 'split_qty', '-') || ' n_mis=' || (p ->> 'n_mismatch'));

    -- rà soát 324: bu_link là phần SẼ được tính lúc quản lý bấm Xác nhận xong (trigger tệp 224 cắt theo số thừa và phần kho còn nợ), không phải số ghi thô
    -- phiếu cũ Q: muối phiếu 5 nhận 3 → kho nợ 2; phiếu mới R: muối phiếu 5 đếm 7, quản lý ghi 2 là hàng bù
    x := pg_temp.dung('XNBTHU324Q', '[["T324M","Muối thử","Gói",5,3]]', nv);
    perform pg_temp.vai_id(ql); perform public.app_nh_check(pg_temp.line(x, 'T324M'), null, null); perform public.app_gh_recon_done(x);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(pg_temp.line(x, 'T324M'), null, null); perform public.app_gh_kt_done(x);
    select id into fs from public.delivery_followups where invoice_id = x and kind = 'bu' and status = 'cho';
    y := pg_temp.dung('XNBTHU324R', '[["T324M","Muối thử","Gói",5,7]]', nv);
    lsy := pg_temp.line(y, 'T324M');
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_link_set(lsy, fs, 2);
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H11 dựng: ghi 2 là hàng bù → bu_link 2, đủ như phiếu', fs is not null and (m ->> 'bu_link')::numeric = 2 and (p ->> 'n_mismatch')::int = 0, m::text);
    -- quản lý sửa "Sai — tôi thấy là 6" (thừa còn 1) → chỉ 1 được tính là hàng bù, vẫn đủ như phiếu
    perform public.app_nh_check(lsy, 6, 'thấy 6');
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H12 quản lý thấy 6 (thừa 1) → bu_link 1, không lệch', (m ->> 'bu_link')::numeric = 1 and (p ->> 'n_mismatch')::int = 0 and p ->> 'result' = 'du', m::text || ' n_mis=' || (p ->> 'n_mismatch'));
    perform public.app_nh_uncheck(lsy);
    m := pg_temp.mon(y, lsy);
    perform pg_temp.dat('H13 bỏ số quản lý (thừa 2 lại) → bu_link 2', (m ->> 'bu_link')::numeric = 2, m::text);
    -- nhân viên lỡ ghi lại 2 hộp đó ở trang Hàng giao bù → kho hết nợ → phần ghi ở R không còn được tính: hiện lại là hàng thừa (đúng như lúc Xác nhận xong)
    perform pg_temp.vai_id(nv); perform public.app_gh_bu_receive(1, 'gb1/thu324_r.jpg', jsonb_build_array(jsonb_build_object('followup_id', fs, 'qty', 2)));
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H14 nhân viên ghi lại hàng bù → bu_link 0, bu_co 0, món lệch (thừa 2)', (m ->> 'bu_link')::numeric = 0 and (m ->> 'bu_co')::numeric = 0 and (p ->> 'n_mismatch')::int = 1, m::text || ' n_mis=' || (p ->> 'n_mismatch'));
    perform pg_temp.vai_id(ql); perform public.app_nh_check(lsy, null, null); perform public.app_gh_recon_done(y);
    m := pg_temp.mon(y, lsy); p := pg_temp.phieu(y);
    perform pg_temp.dat('H15 xác nhận xong: máy chủ bỏ phần ghi, tách 2 thừa — khớp số đã hiện trước đó', (m ->> 'split_qty')::numeric = 2 and (m ->> 'bu_link')::numeric = 0 and (p ->> 'n_mismatch')::int = 0, coalesce(m ->> 'split_qty', '-') || ' ' || m::text);

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
