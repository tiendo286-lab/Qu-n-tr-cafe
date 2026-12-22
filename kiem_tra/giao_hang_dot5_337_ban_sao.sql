-- Bài thử tệp 337 (rà soát giao hàng đợt 5 — nhóm tiền / quyền) trên BẢN SAO máy chủ: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_hang_dot5_337_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Mỗi khối tự hoàn tác — không để lại dữ liệu.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
create or replace function pg_temp.loi(p_sql text) returns text language plpgsql as $f$
begin execute p_sql; return null; exception when others then return sqlerrm; end $f$;

-- ===== K: ngày trả kho không lùi trước lần trả gần nhất (mục 19)
do $$ declare homnay text := to_char(public.vn_now(), 'YYYY-MM-DD'); lui text; k bigint; e text; begin
  begin
    lui := greatest((homnay::date - 25)::text, public.app__kho_start());
    insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, trang_thai, created_by) values ('tra_kho', homnay, 1000, 'thử 336', 'chuyen_khoan', 'cho_nhan', 1) returning id into k;
    perform pg_temp.vai_id(1);
    e := pg_temp.loi(format('select public.app_kho_tra(%L::jsonb)', jsonb_build_object('ids', '[]'::jsonb, 'tong', '0', 'ngay', lui, 'hinh_thuc', 'chuyen_khoan', 'xac_nhan', true)));
    perform pg_temp.dat('K1 đã trả kho hôm nay → chọn ngày lùi tháng trước bị chặn', e like 'Đã có lần trả kho ngày%ghi lùi%', e);
    update public.kho_quy set huy_at = public.vn_now_text() where id = k;
    e := pg_temp.loi(format('select public.app_kho_tra(%L::jsonb)', jsonb_build_object('ids', '[]'::jsonb, 'tong', '0', 'ngay', lui, 'hinh_thuc', 'chuyen_khoan', 'xac_nhan', true)));
    perform pg_temp.dat('K2 lần trả đó đã huỷ → không chặn vì ngày (đi tiếp tới bước chọn phiếu)', e is not null and e not like '%ghi lùi%', e);
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG K lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== Q: Quỹ kho không âm khi ghi Kho tổng trả LHP ở Công nợ (mục 21)
do $$ declare homnay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x bigint; xa bigint; y bigint; ya bigint; t0 bigint; e text; begin
  begin
    perform pg_temp.vai_id(1); t0 := public.app__kho_ton();
    select id, amount into x, xa from public.shift_debts where grp = 'kho' and closed_at is null and branch_id = public.app__kho_lhp() order by amount, id limit 1;
    select id, amount into y, ya from public.shift_debts where grp = 'kho' and closed_at is null and branch_id = public.app__kho_lhp() and id <> x order by amount, id limit 1;
    -- đưa tồn về 0 cho chắc (bản sao có thể khác máy thật)
    insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account, at) values (public.app__kho_start(), (select so_du from public.kho_quy_dau order by id desc limit 1) - t0, 'thử 336 về 0', 1, public.vn_now_text());
    perform pg_temp.dat('Q0 tồn Quỹ kho = 0', public.app__kho_ton() = 0, public.app__kho_ton()::text);
    e := pg_temp.loi(format('select public.app_cn_debt_collect(%s, %L, %L, %s, null)', x, homnay, 'chuyen_khoan', xa));
    perform pg_temp.dat('Q1 Quỹ kho 0đ → ghi Kho tổng trả LHP bị chặn', e like 'Quỹ kho chỉ còn 0%', e);
    perform pg_temp.dat('Q2 bị chặn thì khoản nợ vẫn mở, tồn vẫn 0', (select closed_at from public.shift_debts where id = x) is null and public.app__kho_ton() = 0);
    insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account, at) values (public.app__kho_start(), (select so_du from public.kho_quy_dau order by id desc limit 1) + xa + 1, 'thử 336 đủ tiền', 1, public.vn_now_text());
    e := pg_temp.loi(format('select public.app_cn_debt_collect(%s, %L, %L, %s, null)', x, homnay, 'chuyen_khoan', xa));
    perform pg_temp.dat('Q3 Quỹ kho đủ → ghi được, tồn còn 1đ', e is null and public.app__kho_ton() = 1, coalesce(e, public.app__kho_ton()::text));
    e := pg_temp.loi(format('select public.app_cn_debt_collect(%s, %L, %L, %s, null)', y, homnay, 'chuyen_khoan', least(ya, 2)));
    perform pg_temp.dat('Q4 khoản tiếp theo vượt tồn → chặn', e like 'Quỹ kho chỉ còn 1%', e);
    e := pg_temp.loi(format('select public.app_cn_debt_collect(%s, %L, %L, %s, null)', y, homnay, 'chuyen_khoan', 1));
    perform pg_temp.dat('Q5 thu một phần đúng bằng tồn → được, tồn về 0', e is null and public.app__kho_ton() = 0, coalesce(e, public.app__kho_ton()::text));
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG Q lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== T: khoá trả kho chặn cả THÊM dòng / chuyển dòng sang phiếu đã tích (mục 21)
do $$ declare homnay text := public.app__nh_today(); x bigint; z bigint; lz bigint; e text; begin
  begin
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total) values (1, homnay, 'hoa_don', 'da_nhan', 'XNBTHU336T', 1000) returning id into x;
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total) values (1, homnay, 'hoa_don', 'da_nhan', 'XNBTHU336Z', 1000) returning id into z;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, price, amount) values (z, 1, 'Món Z 336', 'Cái', 1, 1000, 1000) returning id into lz;
    insert into public.hh_ticks(invoice_id, by_account, at) values (x, 1, public.vn_now_text());
    e := pg_temp.loi(format('insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, price, amount) values (%s, 1, %L, %L, 1, 500, 500)', x, 'Món thêm 336', 'Cái'));
    perform pg_temp.dat('T1 phiếu Chủ đã tích → thêm dòng bị chặn', e like 'Chủ đã tích phiếu XNBTHU336T%', e);
    e := pg_temp.loi(format('update public.delivery_lines set invoice_id = %s where id = %s', x, lz));
    perform pg_temp.dat('T2 chuyển dòng sang phiếu đã tích → chặn', e like 'Chủ đã tích phiếu XNBTHU336T%', e);
    e := pg_temp.loi(format('insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, price, amount) values (%s, 2, %L, %L, 1, 500, 500)', z, 'Món thêm Z', 'Cái'));
    perform pg_temp.dat('T3 phiếu chưa tích → thêm dòng bình thường', e is null, e);
    delete from public.hh_ticks where invoice_id = x;
    e := pg_temp.loi(format('insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, price, amount) values (%s, 1, %L, %L, 1, 500, 500)', x, 'Món thêm 336', 'Cái'));
    perform pg_temp.dat('T4 bỏ tích rồi → thêm được', e is null, e);
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG T lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== B: giao bù một phần — kế toán huỷ phần còn lại (A6)
do $$ declare homnay text := public.app__nh_today(); y bigint; l bigint; f bigint; h bigint; p bigint; it2 bigint; e text; r public.delivery_followups; begin
  begin
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, received_at, deliv_path) values (1, homnay, 'hoa_don', 'da_nhan', 'XNBTHU336B', 10000, public.vn_now_text(), 'thu336/hd.jpg') returning id into y;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, qty_received, qty_checked, price, amount) values (y, 1, 'Cam thử 336', 'Kg', 10, 0, 0, 1000, 10000) returning id into l;
    update public.delivery_invoices set recon_at = public.vn_now_text(), kt_at = public.vn_now_text() where id = y;
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status) values (1, y, l, 'bu', 'Cam thử 336', 'Kg', 10, 1000, 10000, 'cho') returning id into f;
    insert into public.delivery_bu_photos(branch_id, path, created_by) values (1, 'gb1/thu336.jpg', 1) returning id into p;
    insert into public.delivery_bu_items(photo_id, followup_id, invoice_id, line_id, qty, received_by, received_at, received_date, qty_checked, checked_by, checked_at, kt_qty, kt_by, kt_at)
      values (p, f, y, l, 6, 1, public.vn_now_text(), homnay, 6, 1, public.vn_now_text(), 6, 9, public.vn_now_text());
    update public.delivery_bu_items set kt_at = null where followup_id = f;
    perform pg_temp.dat('B0a quản lý đã soát, kế toán chưa chốt → bu_kt_wait = 1 (web ẩn nút Huỷ phần còn lại)', (select (public.app__gh_fu_json(x) ->> 'bu_kt_wait')::int = 1 from public.delivery_followups x where x.id = f));
    update public.delivery_bu_items set kt_at = public.vn_now_text() where followup_id = f;
    perform pg_temp.dat('B0b kế toán chốt rồi → bu_kt_wait = 0', (select (public.app__gh_fu_json(x) ->> 'bu_kt_wait')::int = 0 from public.delivery_followups x where x.id = f));
    perform pg_temp.vai_id(9);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', y));
    perform pg_temp.dat('B0 trước khi sửa: về 6/10 → chưa nhập kho IVT được (còn món thiếu)', e like 'Còn 1 món thiếu%', e);
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', f, '.'));
    perform pg_temp.dat('B1 huỷ phần còn lại cần lý do rõ', e like 'Ghi lý do huỷ phần còn lại%', e);
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', f, 'kho trừ tiền phần còn lại'));
    select * into r from public.delivery_followups where id = f;
    select id into h from public.delivery_followups where tach_tu = f;
    perform pg_temp.dat('B2 huỷ phần còn lại → món gốc còn 6, đóng "đã nhận bù"', e is null and r.qty = 6 and r.status = 'xong' and r.resolved_how = 'nhan_bu' and r.amount = 6000, coalesce(e, r.qty || ' ' || r.status || ' ' || coalesce(r.resolved_how, '')));
    perform pg_temp.dat('B3 dòng huỷ riêng 4 Kg, có lý do, có người huỷ, tiền tạm tính 4.000', (select qty = 4 and status = 'huy' and note = 'kho trừ tiền phần còn lại' and resolved_by = 9 and amount = 4000 from public.delivery_followups where id = h));
    perform pg_temp.dat('B4 lịch sử phiếu có dòng huỷ phần còn lại, không có dòng thừa "chờ giao bù 4"', exists (select 1 from public.delivery_events v where v.invoice_id = y and v.kind = 'bu_huy_con')
      and not exists (select 1 from public.delivery_events v where v.invoice_id = y and v.kind = 'fu_tao' and (v.data ->> 'sl')::numeric = 4));
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', y));
    perform pg_temp.dat('B5 hết món thiếu chờ → nhập kho IVT được', e is null, e);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', h));
    perform pg_temp.dat('B6 đã tích IVT → không hoàn tác được', e like 'Kế toán đã tích "Đã nhập kho IVT"%', e);
    perform public.app_ivt_nhap(y, true);
    e := pg_temp.loi(format('select public.app_gh_fu_undo(%s)', h));
    select * into r from public.delivery_followups where id = f;
    perform pg_temp.dat('B7 hoàn tác dòng huỷ → gộp lại 10, món gốc mở lại chờ giao bù, dòng huỷ mất', e is null and r.qty = 10 and r.status = 'cho' and r.amount = 10000 and not exists (select 1 from public.delivery_followups where id = h), coalesce(e, r.qty || ' ' || r.status));
    insert into public.delivery_bu_items(photo_id, followup_id, invoice_id, line_id, qty, received_by, received_at, received_date) values (p, f, y, l, 1, 1, public.vn_now_text(), homnay) returning id into it2;
    e := pg_temp.loi(format('select public.app_gh_fu_cancel(%s, %L)', f, 'kho trừ tiền phần còn lại'));
    perform pg_temp.dat('B8 còn lần nhận bù chưa chốt → không huỷ phần còn lại (như cũ)', e like 'Món này đã có lần nhận hàng giao bù%', e);
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG B lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== R: quản lý / kế toán / Chủ không ghi đè số nhân viên đếm (A4)
do $$ declare homnay text := public.app__nh_today(); z bigint; l bigint; e text;
  nv bigint := (select a.id from public.accounts a join public.employee_branches eb on eb.employee_id = a.employee_id where a.system_role = 'nv' and eb.branch_id = 1 and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1);
  ql bigint := (select a.id from public.accounts a where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null and exists (select 1 from public.accounts b where b.id = a.id) order by a.id limit 1);
begin
  begin
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, received_at, received_by, received_date, deliv_path) values (1, homnay, 'hoa_don', 'da_nhan', 'XNBTHU336R', 5000, public.vn_now_text(), nv, homnay, 'thu336/r.jpg') returning id into z;
    insert into public.delivery_lines(invoice_id, sort, name, unit, qty_invoice, qty_received, price, amount) values (z, 1, 'Sữa thử 336', 'Hộp', 5, 5, 1000, 5000) returning id into l;
    perform pg_temp.vai_id(1);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, null)', z, jsonb_build_array(jsonb_build_object('id', l, 'qty', 4))));
    perform pg_temp.dat('R1 Chủ (không phải người nhận) đổi số nhân viên đếm → chặn', e like 'Số nhân viên đếm chỉ người nhận hàng sửa%', e);
    perform pg_temp.vai_id(9);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, null)', z, jsonb_build_array(jsonb_build_object('id', l, 'qty', 4))));
    perform pg_temp.dat('R2 kế toán (không phải người nhận) đổi số → chặn', e like 'Số nhân viên đếm chỉ người nhận hàng sửa%', e);
    perform pg_temp.vai_id(1);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, %L, null)', z, jsonb_build_array(jsonb_build_object('id', l, 'qty', 5)), 'ghi chú'));
    perform pg_temp.dat('R3 gửi lại đúng số cũ (chỉ sửa ghi chú) → được', e is null, e);
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, null)', z, jsonb_build_array(jsonb_build_object('id', l, 'qty', 4))));
    perform pg_temp.dat('R4 chính nhân viên nhận sửa số → được', e is null and (select qty_received from public.delivery_lines where id = l) = 4, e);
    update public.delivery_invoices set received_at = null, received_by = null, state = 'dang_chuyen' where id = z;
    perform pg_temp.vai_id(9);
    e := pg_temp.loi(format('select public.app_gh_receive(%s, %L::jsonb, null, null)', z, jsonb_build_array(jsonb_build_object('id', l, 'qty', 3))));
    perform pg_temp.dat('R5 chưa ai báo nhận → kế toán báo nhận được (như cũ)', e is null or e not like 'Số nhân viên đếm%', e);
    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG R lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;

-- ===== L: danh sách của quản lý cơ sở chỉ quán được giao việc hàng (mục 25)
do $$ declare r record; j jsonb; n_all int; n_sai int; nc int; nq int; begin
  perform pg_temp.vai_id(1);
  nc := jsonb_array_length(public.app_nh_list('2026-12', null) -> 'rows');
  for r in select a.id from public.accounts a where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id loop
    perform pg_temp.vai_id(r.id);
    j := public.app_nh_list('2026-12', null);
    select count(*), count(*) filter (where not public.app__hh_cs_ok((x ->> 'branch_id')::bigint)) into n_all, n_sai from jsonb_array_elements(j -> 'rows') x;
    perform pg_temp.dat(format('L1 tk%s chỉ thấy phiếu quán được giao (%s / %s phiếu T12)', r.id, n_all, nc), n_sai = 0 and n_all < nc, n_sai || ' phiếu quán khác');
    select count(*) into nq from jsonb_array_elements(j -> 'open') x where not public.app__hh_cs_ok((x ->> 'branch_id')::bigint);
    perform pg_temp.dat(format('L2 tk%s "còn thiếu bước" không lẫn quán khác', r.id), nq = 0, nq::text);
    select count(*) into nq from jsonb_array_elements(j -> 'by_branch') x where not public.app__hh_cs_ok((x ->> 'branch_id')::bigint);
    perform pg_temp.dat(format('L3 tk%s tổng tiền theo quán chỉ quán được giao', r.id), nq = 0, nq::text);
    select count(*) into nq from jsonb_array_elements(public.app_gh_lech_open(null)) x where not public.app__hh_cs_ok((x ->> 'branch_id')::bigint);
    perform pg_temp.dat(format('L4 tk%s "Còn hàng lệch" chỉ quán được giao', r.id), nq = 0, nq::text);
  end loop;
  perform pg_temp.vai_id(1);
  perform pg_temp.dat('L5 Chủ vẫn thấy đủ mọi quán', jsonb_array_length(public.app_nh_list('2026-12', null) -> 'rows') = nc and nc > 0, nc::text);
  perform pg_temp.vai_id(9);
  perform pg_temp.dat('L6 kế toán vẫn thấy đủ mọi quán', jsonb_array_length(public.app_nh_list('2026-12', null) -> 'rows') = nc, '');
end $$;
