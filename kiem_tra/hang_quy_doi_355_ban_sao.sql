-- Bài thử tệp 355 (quy đổi đơn vị, 23/12/2026) trên BẢN SAO máy chủ: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hang_quy_doi_355_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác — không để lại dữ liệu. Dữ liệu dựng trong bài là số giả.
--  H: hệ số đổi / hai đơn vị / soát đơn vị chọn
--  P: phiếu giao không hoá đơn lưu đúng đơn vị người tạo chọn; đơn vị lạ bị chặn
--  B: nhân viên báo nhận giao bù theo ML → máy ghi theo Can (đơn vị món nợ); đơn vị lạ bị chặn; quá số nợ bị chặn
--  S: hàng dư khác đơn vị không còn tự ghép giao bù; cùng đơn vị vẫn ghép
--  T: bảng theo món của số liệu giao hàng — món có quy đổi gộp một dòng ở đơn vị nhỏ, tổng tiền giữ nguyên
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;

do $$
declare cs bigint := (select id from public.branches where status = 'Đang hoạt động' order by sort_order, id limit 1);
  homnay text := public.app__nh_today();
  chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  inv bigint; l1 bigint; l2 bigint; lx bigint; f1 bigint; pid bigint; nid bigint; j jsonb; e text; q numeric; n0 int; n1 int; t0 numeric; t1 numeric; ok boolean;
begin
  -- H
  perform pg_temp.dat('H1 1 Can = 2.500 ML', public.app__nh_hs('NVL049', 'Can', 'ML') = 2500);
  perform pg_temp.dat('H2 ML → Can = 1/2.500, không phân biệt hoa thường', public.app__nh_hs('nvl049', 'ml', 'can') = 0.0004);
  perform pg_temp.dat('H3 thuốc lá 1 Cây = 10 Bao; cốt cúc 1 Chai = 2.000 ML; hazelnut 1 Chai = 1.000 ML',
    public.app__nh_hs('NVL001', 'Cây', 'Bao') = 10 and public.app__nh_hs('NVL051', 'Chai', 'ML') = 2000 and public.app__nh_hs('NVL050', 'Chai', 'ML') = 1000);
  perform pg_temp.dat('H4 cặp không có trong bảng → không đổi được', public.app__nh_hs('NVL001', 'Cây', 'ML') is null and public.app__nh_hs('ZZZ', 'Kg', 'Gói') is null);
  perform pg_temp.dat('H5 cùng đơn vị → 1 (kể cả mã không có trong bảng)', public.app__nh_hs('ZZZ', 'Kg', 'kg') = 1);
  j := public.app__nh_dv('NVL049', 'can');
  perform pg_temp.dat('H6 hai đơn vị: Can trước, ML sau', j -> 0 ->> 'unit' = 'Can' and j -> 1 ->> 'unit' = 'ML' and (j -> 1 ->> 'hs')::numeric = 0.0004, j::text);
  perform pg_temp.dat('H7 món không quy đổi → null', public.app__nh_dv('ZZZ', 'Kg') is null);

  perform pg_temp.vai_id(chu);
  -- P: phiếu giao không hoá đơn
  insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, doc_no, total, created_at) values (cs, homnay, chu, 'hoa_don', 'da_nhan', 'QD355GIA', 0, public.vn_now_text()) returning id into inv;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (inv, 1, 'NVL049', 'CAFE ĐEN THỬ 355', 'Can', 3, 0, 0) returning id into l1;
  j := (select y from jsonb_array_elements(public.app_hh_items() -> 'items') y where y ->> 'code' = 'NVL049' limit 1);
  perform pg_temp.dat('P1 danh sách hàng có units cho NVL049', jsonb_array_length(j -> 'units') = 2, coalesce(j::text, 'không thấy món'));
  nid := public.app_hh_khd_save(null, jsonb_build_object('branch_id', cs, 'work_date', homnay, 'lines', jsonb_build_array(jsonb_build_object('key', j ->> 'key', 'qty', 1500, 'unit', 'ml'))));
  perform pg_temp.dat('P2 lưu phiếu với ML → dòng ghi ML (chữ chuẩn), 1500',
    exists (select 1 from public.delivery_lines where invoice_id = nid and unit = 'ML' and qty_plan = 1500), (select string_agg(unit || ' ' || qty_plan, ',') from public.delivery_lines where invoice_id = nid));
  nid := public.app_hh_khd_save(null, jsonb_build_object('branch_id', cs, 'work_date', homnay, 'lines', jsonb_build_array(jsonb_build_object('key', j ->> 'key', 'qty', 2))));
  perform pg_temp.dat('P3 không chọn đơn vị → giữ đơn vị danh sách', exists (select 1 from public.delivery_lines where invoice_id = nid and unit = j ->> 'unit'));
  e := null; begin perform public.app_hh_khd_save(null, jsonb_build_object('branch_id', cs, 'work_date', homnay, 'lines', jsonb_build_array(jsonb_build_object('key', j ->> 'key', 'qty', 1, 'unit', 'Kg')))); exception when others then e := sqlerrm; end;
  perform pg_temp.dat('P4 đơn vị lạ bị chặn', e like '%không dùng được đơn vị "Kg"%', e);

  -- B: báo nhận giao bù theo ML
  insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status, created_at)
  values (cs, inv, l1, 'bu', 'CAFE ĐEN THỬ 355', 'Can', 2, 0, 0, 'cho', public.vn_now_text()) returning id into f1;
  j := (select y from jsonb_array_elements(public.app_gh_bu_inbox(cs) -> 'owed') y where (y ->> 'followup_id')::bigint = f1);
  perform pg_temp.dat('B1 kho còn nợ trả units Can / ML', j -> 'units' -> 1 ->> 'unit' = 'ML', coalesce(j::text, 'không thấy'));
  e := null; begin perform public.app_gh_bu_receive(cs, 'gb' || cs || '/qd355a.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 6000, 'unit', 'ML'))); exception when others then e := sqlerrm; end;
  perform pg_temp.dat('B2 6.000 ML (= 2,4 Can) quá số nợ → chặn', e like '%kho chỉ còn nợ%', e);
  e := null; begin perform public.app_gh_bu_receive(cs, 'gb' || cs || '/qd355b.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1, 'unit', 'Kg'))); exception when others then e := sqlerrm; end;
  perform pg_temp.dat('B3 đơn vị lạ (Kg) bị chặn', e like '%không đổi được Kg sang Can%', e);
  pid := public.app_gh_bu_receive(cs, 'gb' || cs || '/qd355c.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 2500, 'unit', 'ML')));
  q := (select qty from public.delivery_bu_items where photo_id = pid);
  perform pg_temp.dat('B4 2.500 ML → ghi 1 Can', q = 1, q::text);
  pid := public.app_gh_bu_receive(cs, 'gb' || cs || '/qd355d.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1)));
  perform pg_temp.dat('B5 không gửi đơn vị → hiểu theo Can như cũ', (select qty from public.delivery_bu_items where photo_id = pid) = 1);

  -- S: tự ghép giao bù chỉ khi cùng đơn vị
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (inv, 2, 'NVL049', 'CAFE ĐEN THỬ 355', 'ML', 5000, 0, 0) returning id into l2;
  insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (inv, 3, 'NVL049', 'CAFE ĐEN THỬ 355', 'can', 1, 0, 0) returning id into lx;
  perform pg_temp.dat('S1 dư 5.000 ML không tự ghép vào nợ Can',
    not public.app__gh_bu_same((select f from public.delivery_followups f where id = f1), (select l from public.delivery_lines l where id = l2)));
  perform pg_temp.dat('S2 cùng đơn vị (can / Can) vẫn ghép',
    public.app__gh_bu_same((select f from public.delivery_followups f where id = f1), (select l from public.delivery_lines l where id = lx)));

  -- T: bảng theo món
  j := public.app__sl_giao_hang(homnay, homnay, (select code from public.branches where id = cs));
  n1 := (select count(*) from jsonb_array_elements(j -> 'theo_hang') y where y ->> 'ma_hang' = 'NVL049');
  q := (select (y ->> 'so_luong')::numeric from jsonb_array_elements(j -> 'theo_hang') y where y ->> 'ma_hang' = 'NVL049');
  perform pg_temp.dat('T1 NVL049 hôm nay ra MỘT dòng ML: 3 Can + 5.000 ML + 1 can (+ phiếu giao không có số HĐ) = 15.000 ML',
    n1 = 1 and q = 15000 and (select y ->> 'dvt' from jsonb_array_elements(j -> 'theo_hang') y where y ->> 'ma_hang' = 'NVL049') = 'ML', n1 || ' dòng, ' || coalesce(q::text, 'null'));
  t0 := (select sum(coalesce(amount, 0)) from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.work_date = homnay and i.branch_id = cs);
  t1 := (select sum((y ->> 'thanh_tien')::numeric) from jsonb_array_elements(j -> 'theo_hang') y);
  perform pg_temp.dat('T2 tổng tiền bảng theo món = tổng tiền dòng phiếu', t0 = t1, t0 || ' / ' || t1);

  raise exception 'HOAN_TAC';
exception when others then
  if sqlerrm <> 'HOAN_TAC' then raise notice 'HỎNG lỗi giữa bài: %', sqlerrm; end if;
end $$;
