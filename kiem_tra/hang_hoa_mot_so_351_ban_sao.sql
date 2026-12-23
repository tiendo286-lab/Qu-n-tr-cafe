-- Bài thử tệp 351 (rà soát Hàng hoá 23/12/2026) trên BẢN SAO máy chủ: ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hang_hoa_mot_so_351_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác — không để lại dữ liệu. Dữ liệu dựng trong bài là số giả.
--  K: tiền hàng tháng MỘT số — Kiểm soát (app__nh_month_total, app_gh_control) = Chốt tháng (app__fin_kho_tong) = Quỹ kho (app__kho_quan_no) = tổng phiếu kho, mọi cơ sở × mọi tháng đang có
--  G: dòng ghi "giao bù" nằm trên phiếu kho có tiền và hoá đơn bổ sung ghi tay KHÔNG đổi số phải trả; app_gh_control trả từng dòng để nhắc
--  D: bảng theo món của nguồn số liệu giao hàng — cùng mã hai đơn vị ra hai dòng, món không mã không dồn chung, tổng tiền giữ nguyên
--  F: dòng nhắc "Món Fabi chưa có nhóm" của kế toán ghi số ca đang trống số cốc
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;

do $$
declare cs bigint := (select id from public.branches where status = 'Đang hoạt động' order by sort_order, id limit 1);
  homnay text := public.app__nh_today(); thang text := left(public.app__nh_today(), 7); x bigint; y bigint; z bigint; lx bigint; ly bigint; lz bigint; f1 bigint; f2 bigint;
  chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  kt bigint := (select a.id from public.accounts a where coalesce(a.locked, 0) = 0 and a.auth_user_id is not null
                  and (a.system_role = 'ke_toan' or exists (select 1 from public.account_perms p where p.account_id = a.id and p.perm = 'ke_toan')) order by a.id limit 1);
  n int; n2 int; t0 bigint; t1 bigint; m jsonb; j jsonb; s text; tien0 numeric; tien1 numeric;
begin
  begin
    -- ===== K: một số, trên dữ liệu đang có =====
    select count(*) into n from public.branches b cross join (select distinct left(work_date, 7) mo from public.delivery_invoices) t
     where public.app__nh_month_total(b.id, t.mo) is distinct from public.app__fin_kho_tong(b.id, t.mo)
        or public.app__nh_month_total(b.id, t.mo) is distinct from coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = t.mo and i.doc_no is not null), 0);
    perform pg_temp.dat('K1 Kiểm soát = Chốt tháng = tổng phiếu kho, mọi cơ sở × mọi tháng', n = 0, n || ' ô lệch');
    select count(*) into n from public.app__kho_quan_no() q where q.tong is distinct from public.app__nh_month_total(q.branch_id, q.month);
    perform pg_temp.dat('K2 Kiểm soát = Quỹ kho (tiền hàng cơ sở × tháng)', n = 0, n || ' ô lệch');
    select count(*) into n from (select distinct left(work_date, 7) mo from public.delivery_invoices) t
     where public.app__nh_month_total(null, t.mo) is distinct from (select coalesce(sum(public.app__nh_month_total(b.id, t.mo)), 0) from public.branches b);
    perform pg_temp.dat('K3 số cả hệ thống = cộng các cơ sở', n = 0, n || ' tháng lệch');
    perform pg_temp.vai_id(chu);
    select count(*) into n from public.branches b cross join (select distinct left(work_date, 7) mo from public.delivery_invoices where work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')) t
      cross join lateral (select public.app_gh_control(b.id, t.mo) -> 'money' mm) g
     where b.status = 'Đang hoạt động' and ((g.mm ->> 'payable')::numeric is distinct from (g.mm ->> 'invoices')::numeric or (g.mm ->> 'mot_so') is distinct from 'true'
        or (g.mm ->> 'bu')::numeric is distinct from coalesce((select sum((r ->> 'amount')::numeric) from jsonb_array_elements(g.mm -> 'bu_ds') r), 0)
        or (g.mm ->> 'hd_bs')::numeric is distinct from coalesce((select sum((r ->> 'amount')::numeric) from jsonb_array_elements(g.mm -> 'hd_bs_ds') r), 0));
    perform pg_temp.dat('K4 app_gh_control: payable = tổng phiếu; từng dòng nhắc cộng lại = tổng nhắc (60 ngày gần đây)', n = 0, n || ' ô lệch');

    -- ===== G: dữ liệu giả — giao bù ghi vào dòng có tiền + hoá đơn bổ sung ghi tay =====
    t0 := public.app__nh_month_total(cs, thang);
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at, received_at, received_date, recon_at) values
      (cs, homnay, 'hoa_don', 'da_nhan', 'XNBTHU351A', 300000, 'thu351/a.jpg', public.vn_now_text(), public.vn_now_text(), homnay, public.vn_now_text()) returning id into x;
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at, received_at, received_date, recon_at) values
      (cs, homnay, 'hoa_don', 'da_nhan', 'XNBTHU351B', 500000, 'thu351/b.jpg', public.vn_now_text(), public.vn_now_text(), homnay, public.vn_now_text()) returning id into y;
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at, received_at, received_date, recon_at) values
      (cs, homnay, 'hoa_don', 'da_nhan', 'XNBTHU351C', 200000, 'thu351/c.jpg', public.vn_now_text(), public.vn_now_text(), homnay, public.vn_now_text()) returning id into z;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (x, 1, 'T351M', 'Trà thử 351', 'Can', 2, 50000, 100000, 0, 0) returning id into lx;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (x, 2, 'T351D', 'Đường thử 351', 'Kg', 4, 50000, 200000, 4, 4);
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (y, 1, 'T351M', 'Trà thử 351', 'Can', 2, 50000, 100000, 2, 2) returning id into ly;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (y, 2, 'T351M', 'Trà thử 351', 'ML', 4000, 100, 400000, 4000, 4000);
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (z, 1, 't351m', 'Trà thử 351', 'can ', 4, 50000, 200000, 4, 4);
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (z, 2, null, 'Sả thử 351', null, null, null, null, 2, 2) returning id into lz;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount, qty_received, qty_checked) values (z, 3, null, 'Gừng  thử 351', null, null, null, null, 1, 1);
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, price, amount, status, resolved_invoice_id, resolved_line_id, resolved_amount, resolved_month, resolved_at, resolved_by)
      values (cs, x, lx, 'bu', 'Trà thử 351', 'Can', 2, 50000, 100000, 'xong', y, ly, 100000, thang, public.vn_now_text(), chu) returning id into f1;
    update public.delivery_lines set bu_followup_id = f1 where id = ly;
    insert into public.delivery_followups(branch_id, invoice_id, line_id, kind, name, unit, qty, status, resolved_ref, resolved_amount, resolved_month, resolved_at, resolved_by)
      values (cs, z, lz, 'hd_bs', 'Sả thử 351', null, 2, 'xong', 'HDBSTHU351', 30000, thang, public.vn_now_text(), chu) returning id into f2;
    t1 := public.app__nh_month_total(cs, thang);
    perform pg_temp.dat('G1 thêm 3 phiếu giả 1.000.000đ (có 100.000đ ghi giao bù, 30.000đ hoá đơn bổ sung ghi tay) → số phải trả tăng đúng 1.000.000đ', t1 - t0 = 1000000, (t1 - t0)::text);
    perform pg_temp.dat('G2 vẫn bằng Chốt tháng', t1 = public.app__fin_kho_tong(cs, thang), t1 || ' / ' || public.app__fin_kho_tong(cs, thang));
    perform pg_temp.vai_id(chu);
    m := public.app_gh_control(cs, thang) -> 'money';
    perform pg_temp.dat('G3 app_gh_control: payable = invoices = số trên', (m ->> 'payable')::bigint = t1 and (m ->> 'invoices')::bigint = t1, m ->> 'payable');
    select r into j from jsonb_array_elements(m -> 'bu_ds') r where r ->> 'doc_no' = 'XNBTHU351B';
    perform pg_temp.dat('G4 bu_ds có dòng giao bù có tiền: phiếu sau, phiếu gốc, món, số tiền', j ->> 'goc_doc' = 'XNBTHU351A' and (j ->> 'amount')::bigint = 100000 and j ->> 'name' = 'Trà thử 351' and (j ->> 'qty')::numeric = 2, j::text);
    select r into j from jsonb_array_elements(m -> 'hd_bs_ds') r where r ->> 'ref' = 'HDBSTHU351';
    perform pg_temp.dat('G5 hd_bs_ds có hoá đơn bổ sung ghi tay: số ghi, phiếu gốc, số tiền', j ->> 'goc_doc' = 'XNBTHU351C' and (j ->> 'amount')::bigint = 30000, j::text);
    perform pg_temp.dat('G6 tổng nhắc tăng đúng phần giả', (m ->> 'bu')::bigint >= 100000 and (m ->> 'hd_bs')::bigint >= 30000, m ->> 'bu');

    -- ===== D: bảng theo món — hai đơn vị không cộng lẫn =====
    j := public.app__sl_giao_hang(homnay, homnay, (select code from public.branches where id = cs));
    select count(*), string_agg((r ->> 'dvt') || '=' || (r ->> 'so_luong') || '/' || (r ->> 'thanh_tien'), ' · ' order by r ->> 'dvt') into n, s
      from jsonb_array_elements(j -> 'theo_hang') r where upper(r ->> 'ma_hang') = 'T351M';
    perform pg_temp.dat('D1 mã T351M hai đơn vị → hai dòng (Can gộp cả "can " và mã viết thường), không cộng lẫn', n = 2 and s ~ '^Can=8\.000/400000 · ML=4000\.000/400000$', s);
    select count(*) into n from jsonb_array_elements(j -> 'theo_hang') r where r ->> 'ma_hang' is null and r ->> 'hang' in ('Sả thử 351', 'Gừng  thử 351');
    perform pg_temp.dat('D2 hai món không mã khác tên → hai dòng riêng', n = 2, n::text);
    select sum((r ->> 'thanh_tien')::numeric) into tien1 from jsonb_array_elements(j -> 'theo_hang') r;
    select coalesce(sum(l.amount), 0) into tien0 from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id where i.branch_id = cs and i.work_date = homnay;
    perform pg_temp.dat('D3 cộng tiền bảng theo món = cộng tiền mọi dòng hàng', tien1 = tien0, tien1 || ' / ' || tien0);
    perform pg_temp.dat('D4 ghi chú có câu về đơn vị tính', j ->> 'ghi_chu' like '%MỘT đơn vị tính%', '');

    -- ===== F: dòng nhắc món Fabi chưa có nhóm =====
    if kt is null then raise notice 'BỎ QUA F — bản sao không có tài khoản kế toán';
    else
      insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, items, cups, cups_unknown)
        values ('THU351-1', 'Thử 351', cs, homnay, 'Sáng', '[{"name":"Món lạ thử 351","qty":1,"amount":1000}]', null, '["Món lạ thử 351"]');
      select count(*) into n2 from public.fabi_shifts f where f.cups is null and jsonb_array_length(coalesce(f.cups_unknown, '[]')) > 0;
      perform pg_temp.vai_id(kt);
      select r into j from jsonb_array_elements(public.app__cv_home_legacy() -> 'items') r where r ->> 'key' = 'mon';
      perform pg_temp.dat('F1 còn ca trống số cốc → dòng nhắc ghi số ca', j ->> 'label' like '%— ' || n2 || ' ca đang trống số cốc' and (j ->> 'n')::int >= 1 and j ->> 'link' = '/cai-dat/nhom-mon', j::text);
      update public.fabi_shifts set cups = 0 where cups is null and jsonb_array_length(coalesce(cups_unknown, '[]')) > 0;
      select r into j from jsonb_array_elements(public.app__cv_home_legacy() -> 'items') r where r ->> 'key' = 'mon';
      perform pg_temp.dat('F2 không còn ca trống → dòng nhắc như cũ, không có "ca đang trống"', j ->> 'label' = 'Món Fabi chưa có nhóm (chưa tính được số cốc)', j ->> 'label');
    end if;
    raise exception 'HOANTAC';
  exception when others then
    if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG LỖI CHẠY — %', sqlerrm; end if;
  end;
end $$;
