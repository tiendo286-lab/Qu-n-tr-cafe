-- Bài thử tệp 322 (hàng giao bù: kế toán chốt số cuối) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/giao_bu_kt_322_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" hoặc "HỎNG …". Cả bài chạy trong một khối tự hoàn tác (raise 'HOANTAC' rồi bắt) — không để lại dữ liệu.
-- Vai: quản lý cơ sở 1 (system_role ql), nhân viên được gán cơ sở 1, kế toán tạo tạm trong khối.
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
  kt bigint; x bigint; la bigint; lb bigint; fu bigint; it1 bigint; it2 bigint; ph1 bigint; e text; j jsonb; t jsonb; n0 int; n1 int;
begin
  begin
    insert into public.accounts(system_role, auth_user_id, display_name) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 322') returning id into kt;
    -- phiếu X: A phiếu 12 nhận 10 (thiếu 2) · B phiếu 3 nhận 3
    insert into public.delivery_invoices(branch_id, work_date, kind, state, doc_no, total, deliv_path, deliv_at)
      values (cs, homnay, 'hoa_don', 'dang_chuyen', 'XNBTHU322', 150000, 'thu322/hd_giao.jpg', public.vn_now_text()) returning id into x;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 1, 'T322A', 'Món A thử', 'Hộp', 12, 10000, 120000) returning id into la;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_invoice, price, amount) values (x, 2, 'T322B', 'Món B thử', 'Gói', 3, 10000, 30000) returning id into lb;
    perform pg_temp.vai_id(nv);
    perform public.app_gh_receive(x, jsonb_build_array(jsonb_build_object('id', la, 'qty', 10), jsonb_build_object('id', lb, 'qty', 3)), null);
    insert into public.delivery_receipt_photos(invoice_id, path, created_by) values (x, 'thu322/anh1.jpg', nv);
    insert into public.delivery_photo_lines(photo_id, line_id) select p.id, l.id from public.delivery_receipt_photos p, public.delivery_lines l where p.invoice_id = x and l.invoice_id = x;
    perform pg_temp.vai_id(ql); perform public.app_nh_check(la, null, null); perform public.app_nh_check(lb, null, null); perform public.app_gh_recon_done(x);
    perform pg_temp.vai_id(kt); perform public.app_ivt_kt_chon(la, null, null); perform public.app_ivt_kt_chon(lb, null, null); perform public.app_gh_kt_done(x);
    select id into fu from public.delivery_followups where invoice_id = x and line_id = la and kind = 'bu' and status = 'cho';
    perform pg_temp.dat('K0 dựng: món A thiếu 2 chờ giao bù, kế toán soát xong phiếu', fu is not null and (select kt_at from public.delivery_invoices where id = x) is not null);

    -- nhân viên nhận bù A = 2
    perform pg_temp.vai_id(nv);
    ph1 := public.app_gh_bu_receive(cs, 'gb1/thu322a.jpg', jsonb_build_array(jsonb_build_object('followup_id', fu, 'qty', 2)));
    select id into it1 from public.delivery_bu_items where photo_id = ph1;

    -- K2 kế toán chốt khi quản lý chưa xác nhận → chặn
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null)', it1));
    perform pg_temp.dat('K2 kế toán chốt khi quản lý chưa xác nhận → chặn', e like '%Quản lý chưa xác nhận%', e);

    -- K10a quản lý đếm khác (1,5) → KHÔNG báo nhân viên nữa (báo khi kế toán chốt)
    select count(*) into n0 from public.notifications where account_id = nv;
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_bu_check(%s, 1.5, %L)', it1, 'đếm lại thấy 1,5'));
    select count(*) into n1 from public.notifications where account_id = nv;
    perform pg_temp.dat('K10a quản lý đếm khác không báo nhân viên', e is null and n1 = n0, coalesce(e, n0 || ' → ' || n1));
    perform public.app_gh_bu_uncheck(it1);

    -- K1 quản lý ✓ Đúng (2) → món thiếu vẫn chờ (chưa trừ nợ tới khi kế toán chốt)
    e := pg_temp.loi(format('select public.app_gh_bu_check(%s, null, null)', it1));
    perform pg_temp.dat('K1 quản lý xác nhận đủ → món thiếu vẫn chờ kế toán', e is null and (select status from public.delivery_followups where id = fu) = 'cho', coalesce(e, (select status from public.delivery_followups where id = fu)));

    -- K3 quản lý gọi chốt → chặn (chỉ kế toán)
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null)', it1));
    perform pg_temp.dat('K3 quản lý không chốt được', e like '%không có quyền%', e);

    -- K4 số khác số quản lý mà không ghi chú → chặn · K5 quá số còn nợ → chặn
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, 1.5, null)', it1));
    perform pg_temp.dat('K4 số khác không ghi chú → chặn', e like '%ghi chú%', e);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, 3, %L)', it1, 'thử quá'));
    perform pg_temp.dat('K5 chốt quá số còn nợ → chặn', e like '%còn nợ%', e);

    -- K6 kế toán chốt theo quản lý → món thiếu xong
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null)', it1));
    perform pg_temp.dat('K6 kế toán chốt theo quản lý → món thiếu xong', e is null and (select kt_qty from public.delivery_bu_items where id = it1) = 2
      and (select status || '/' || coalesce(resolved_how, '') from public.delivery_followups where id = fu) = 'xong/nhan_bu', e);
    perform pg_temp.dat('K6b lịch sử có dòng kế toán chốt giao bù', exists (select 1 from public.delivery_events v where v.invoice_id = x and v.kind = 'bu_kt'));

    -- K7 quản lý Bỏ / sửa sau khi kế toán chốt → chặn
    perform pg_temp.vai_id(ql);
    e := pg_temp.loi(format('select public.app_gh_bu_uncheck(%s)', it1));
    perform pg_temp.dat('K7a quản lý bỏ xác nhận sau khi kế toán chốt → chặn', e like '%Kế toán đã chốt%', e);
    e := pg_temp.loi(format('select public.app_gh_bu_check(%s, 1, %L)', it1, 'sửa'));
    perform pg_temp.dat('K7b quản lý sửa số sau khi kế toán chốt → chặn', e like '%Kế toán đã chốt%', e);

    -- K8 xoá lần nhận bù đã chốt (bất kỳ đường nào) → chặn
    e := pg_temp.loi(format('delete from public.delivery_bu_items where id = %s', it1));
    perform pg_temp.dat('K8 xoá lần nhận bù đã kế toán chốt → chặn', e like '%Kế toán đã chốt%', e);

    -- K9 đã tích Nhập kho IVT → bỏ chốt bị chặn; bỏ tích rồi bỏ chốt được → món thiếu chờ lại
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_ivt_nhap(%s)', x));
    perform pg_temp.dat('K9a đủ hàng bù đã chốt → tích Nhập kho IVT được', e is null and (select ivt_at from public.delivery_invoices where id = x) is not null, e);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null, true)', it1));
    perform pg_temp.dat('K9b đã tích Nhập kho IVT → bỏ chốt bị chặn', e ilike '%nhập kho IVT%', e);
    perform public.app_ivt_nhap(x, true);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null, true)', it1));
    perform pg_temp.dat('K9c bỏ tích rồi bỏ chốt → món thiếu chờ lại', e is null and (select kt_qty is null and kt_at is null from public.delivery_bu_items where id = it1)
      and (select status from public.delivery_followups where id = fu) = 'cho', e);

    -- K10b kế toán chốt 1,5 (ghi chú) → nhân viên được báo; kho còn nợ 0,5
    select count(*) into n0 from public.notifications where account_id = nv;
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, 1.5, %L)', it1, 'ảnh chỉ thấy 1,5'));
    select count(*) into n1 from public.notifications where account_id = nv;
    perform pg_temp.dat('K10b kế toán chốt số khác → báo nhân viên', e is null and n1 = n0 + 1, coalesce(e, n0 || ' → ' || n1));
    perform pg_temp.dat('K10c kho còn nợ 0,5 (tính theo số kế toán)', public.app__gh_bu_got(fu) = 1.5 and (select status from public.delivery_followups where id = fu) = 'cho', public.app__gh_bu_got(fu)::text);
    perform pg_temp.vai_id(nv);
    e := pg_temp.loi(format('select public.app_gh_bu_receive(%s, %L, %L::jsonb)', cs, 'gb1/thu322b.jpg', jsonb_build_array(jsonb_build_object('followup_id', fu, 'qty', 1))));
    perform pg_temp.dat('K10d nhận quá 0,5 → chặn', e like '%còn nợ%', e);
    e := pg_temp.loi(format('select public.app_gh_bu_receive(%s, %L, %L::jsonb)', cs, 'gb1/thu322b.jpg', jsonb_build_array(jsonb_build_object('followup_id', fu, 'qty', 0.5))));
    select id into it2 from public.delivery_bu_items where followup_id = fu and id <> it1;
    perform pg_temp.dat('K10e nhận đủ 0,5 còn lại', e is null and it2 is not null, e);

    -- K11 dữ liệu phiếu: thieu[] có từng lần nhận + chờ quản lý / chờ kế toán
    j := public.app__nh_json((select i from public.delivery_invoices i where i.id = x), false);
    t := j -> 'thieu' -> 0;
    perform pg_temp.dat('K11a thieu có items (nv / ql / kt / ảnh) và cho_ql = 1, cho_kt = 0',
      (t ->> 'cho_ql')::int = 1 and (t ->> 'cho_kt')::int = 0 and jsonb_array_length(t -> 'items') = 2
      and exists (select 1 from jsonb_array_elements(t -> 'items') q where (q ->> 'id')::bigint = it1 and (q ->> 'nv')::numeric = 2 and (q ->> 'ql')::numeric = 2 and (q ->> 'kt')::numeric = 1.5
                  and q ->> 'kt_note' = 'ảnh chỉ thấy 1,5' and q ->> 'path' = 'gb1/thu322a.jpg' and q ->> 'kt_by' = 'Kế toán thử 322' and q ->> 'kt_at' is not null),
      left(coalesce(t::text, j::text), 300));
    perform pg_temp.vai_id(ql); perform public.app_gh_bu_check(it2, null, null);
    j := public.app__nh_json((select i from public.delivery_invoices i where i.id = x), false);
    t := j -> 'thieu' -> 0;
    perform pg_temp.dat('K11b quản lý xác nhận lần 2 → cho_ql = 0, cho_kt = 1', (t ->> 'cho_ql')::int = 0 and (t ->> 'cho_kt')::int = 1, left(coalesce(t::text, ''), 200));

    -- K12 app_gh_bu_of có số kế toán chốt
    j := public.app_gh_bu_of(x);
    perform pg_temp.dat('K12 app_gh_bu_of có kt_qty từng lần nhận', exists (select 1 from jsonb_array_elements(j -> 0 -> 'items') q where (q ->> 'id')::bigint = it1 and (q ->> 'kt_qty')::numeric = 1.5 and q ->> 'kt_at' is not null), left(j::text, 300));

    -- K13 kế toán chốt lần 2 → đủ 2 → món thiếu xong
    perform pg_temp.vai_id(kt);
    e := pg_temp.loi(format('select public.app_gh_bu_kt_chon(%s, null, null)', it2));
    perform pg_temp.dat('K13 chốt lần 2 → đủ → món thiếu xong', e is null and (select status from public.delivery_followups where id = fu) = 'xong', e);

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
