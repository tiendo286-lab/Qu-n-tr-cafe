-- Bài thử cho supabase/243_hang_hoa_phan_7.sql (anh Tiến chốt 01/12/2026). Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 243):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_phan_7_243_cuc_bo.sql
-- tệp 255: xác nhận xong phải đủ ảnh — dựng ảnh cho món chưa có
-- tệp 271 bỏ cách nhân viên tự gõ món nhận hàng không hoá đơn (máy chủ chặn tạo mới) → bài thử dựng sẵn lần nhận kiểu cũ (như dữ liệu cũ còn trên máy chủ) rồi lưu món bằng hàm thật
create or replace function pg_temp.khd_cu(p_branch bigint, p_lines jsonb, p_note text) returns bigint language plpgsql as $kc$
declare a public.accounts := public.app_account(); r bigint;
begin
  if not coalesce(public.app__gh_branch_ok(p_branch, public.app__nh_today()), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, receive_note)
  values (p_branch, public.app__nh_today(), a.id, 'khong_hd', 'cho_hoa_don', a.id, public.vn_now_text(), public.app__nh_today(), nullif(trim(coalesce(p_note, '')), '')) returning id into r;
  return public.app_gh_receipt_save(r, p_branch, p_lines, p_note);
end $kc$;
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 265 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
create or replace function pg_temp.du_anh(i bigint) returns void language plpgsql as $$
declare p bigint; begin
  if not exists (select 1 from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id)) then return; end if;
  insert into public.delivery_receipt_photos(invoice_id, path) values (i, 'gh' || i || '/dung255.jpg') returning id into p;
  insert into public.delivery_photo_lines(photo_id, line_id) select p, l.id from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id); end $$;
create or replace function pg_temp.la(p text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where login_name = p), 'role', 'authenticated')::text, true); end $$;
create or replace function pg_temp.goi(p text, q text) returns text language plpgsql as $$   -- 'OK …' hoặc 'CHẶN …'; lệnh được thì GIỮ kết quả
declare r text; begin perform pg_temp.la(p); begin execute 'select (' || q || ')::text' into r; return 'OK ' || coalesce(r, ''); exception when others then return 'CHẶN ' || sqlerrm; end; end $$;
create or replace function pg_temp.thu(p text, q text) returns text language plpgsql as $$   -- như goi nhưng luôn hoàn lại
declare r text; begin perform pg_temp.la(p); begin execute q; raise exception 'HOAN_LAI'; exception when others then return case when sqlerrm = 'HOAN_LAI' then 'OK' else 'CHẶN ' || sqlerrm end; end; end $$;
create or replace function pg_temp.phieu(d text, br bigint, ngay text, tong text, l jsonb) returns bigint language plpgsql as $$
begin perform pg_temp.la('kt'); return public.app_nh_create(jsonb_build_object('branch_id', br, 'doc_no', d, 'ship_at', ngay || ' 07:00', 'total', tong, 'lines', l)); end $$;
create or replace function pg_temp.nhan(i bigint, q jsonb) returns void language plpgsql as $$
begin perform pg_temp.la('nv1');
  perform public.app_gh_photo_add(i, 'gh' || i || '/a.jpg', array(select id from public.delivery_lines where invoice_id = i order by id limit 4));
  perform public.app_gh_deliv(i, 'gh' || i || '/hd.jpg', null);
  perform public.app_gh_receive(i, (select jsonb_agg(jsonb_build_object('id', id, 'qty', coalesce(q ->> code, qty_invoice::text))) from public.delivery_lines where invoice_id = i), 'thử'); end $$;
create or replace function pg_temp.soat(i bigint) returns void language plpgsql as $$
begin perform pg_temp.la('ql1'); perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = i and l.checked_at is null; perform pg_temp.du_anh(i); perform public.app_gh_recon_done(i); end $$;
create or replace function pg_temp.ktx(i bigint) returns void language plpgsql as $$
begin perform pg_temp.la('kt'); perform public.app_gh_kt_check(l.id) from public.delivery_lines l where l.invoice_id = i; perform public.app_gh_kt_done(i); end $$;
create or replace function pg_temp.so(i bigint, c text) returns numeric language sql as $$ select coalesce(qty_checked, qty_received) from public.delivery_lines where invoice_id = i and code = c limit 1 $$;
do $$
declare ok int := 0; rep text := ''; n int; a bigint; b bigint; c bigint; d bigint; l bigint; f bigint; it bigint; pid bigint; s text; j jsonb; v text; nm text; x text;
  t text := public.app__nh_today(); t0 text := to_char(date_trunc('month', public.app__nh_today()::date) - interval '1 day', 'YYYY-MM-DD'); m0 text; w bigint; gia text;
  kq boolean;
  one constant jsonb := '[{"code":"C1","name":"Cam","unit":"Kg","qty":5,"price":50000,"amount":250000}]';
begin
  m0 := left(t0, 7);
  delete from public.employee_branches where employee_id = (select employee_id from public.accounts where login_name = 'nv6');
  insert into public.employee_branches(employee_id, branch_id) select employee_id, 2 from public.accounts where login_name = 'nv6';
  create temp table _k(ten text, dat boolean, ghi text) on commit drop;

  -- C20, C21: hàm cũ không còn gọi được từ web (đúng vai authenticated), hàm đang dùng vẫn gọi được
  insert into _k select 'C20 thu hồi ' || p.oid::regprocedure, not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'), ''
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_hd_for_report', 'app_hd_receive', 'app_hd_photo_add', 'app_hd_photo_del', 'app_kt_invoice_save', 'app_kt_invoice_delete', 'app_kt_invoice_file_del', 'app_kt_invoices',
      'app_nh_for_report', 'app_nh_receive', 'app_nh_receipt_save', 'app_nh_photo_add', 'app_nh_photo_del', 'app_nh_photo_tag');
  insert into _k select 'giữ ' || p.proname, has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'), ''
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_kt_invoice_file_add', 'app_gh_receive', 'app_gh_receipt_save', 'app_hh_month_pay_fix', 'app_gh_bu_go_ma', 'app_nh_check', 'app_nh_create', 'app_nh_replace', 'app_nh_delete', 'app_nh_uncheck', 'app_nh_list');
  insert into _k select 'hàm nội bộ ' || p.proname, not has_function_privilege('authenticated', p.oid, 'execute'), '' from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in ('app__gh_khoa', 'app__gh_duong', 'app__gh_gop', 'app__gh_gop_nv', 'app__gh_branch_ok', 'app__gh_seen', 'app__gh_bu_ma', 'app__gh_khoa_anh', 'app__gh_khoa_inv', 'app__gh_soat_lai', 'app__gh_fin_need', 'app__gh_phieu_ok');
  a := pg_temp.phieu('P7-K1', 1, t, '250000', one); perform pg_temp.la('kt'); perform public.app_kt_invoice_file_add(a, 'hd' || a || '/x.xlsx', 'x', null, 1);
  perform pg_temp.nhan(a, '{}'); select id into pid from public.delivery_receipt_photos where invoice_id = a; select id into l from public.delivery_lines where invoice_id = a;
  insert into _k values ('trước đối soát: nv xoá ảnh được', pg_temp.thu('nv1', format('select public.app_gh_photo_del(%s)', pid)) = 'OK', '');
  perform pg_temp.soat(a);
  foreach v in array array['QL xong', 'KT xong'] loop
    if v = 'KT xong' then perform pg_temp.ktx(a); end if;
    foreach x in array array['select public.app_hd_photo_del(' || pid || ')', 'delete from public.delivery_receipt_photos where id = ' || pid, 'update public.delivery_receipt_photos set path = ''x'' where id = ' || pid,
      'delete from public.delivery_photo_lines where photo_id = ' || pid, 'insert into public.delivery_receipt_photos(invoice_id, path) values (' || a || ', ''gh/z'')', 'delete from public.delivery_invoice_files where invoice_id = ' || a,
      'update public.delivery_invoices set work_date = ''' || t0 || ''' where id = ' || a, 'update public.delivery_invoices set deliv_path = null where id = ' || a, 'select public.app_kt_invoice_save(' || a || ', 1, ''' || t0 || ''', null)',
      'select public.app_gh_bu_file(' || a || ', ''hd' || a || '/z.pdf'', ''z'')', 'select public.app_kt_invoice_file_del((select id from public.delivery_invoice_files where invoice_id = ' || a || '))'] loop
      s := pg_temp.thu('chu', x); insert into _k values ('khoá bảng · ' || v || ' · ' || left(x, 70), s like 'CHẶN %đối soát%', s);
    end loop;
  end loop;

  -- C22: nhân viên không thấy tệp gốc; kho tệp
  b := pg_temp.phieu('P7-K2', 1, t, '250000', one); perform pg_temp.la('kt'); perform public.app_kt_invoice_file_add(b, 'hd' || b || '/x.xlsx', 'x', null, 1);
  update public.delivery_invoices set bu_path = 'hd' || b || '/bu.jpg' where id = b;
  foreach v in array array['nv1', 'nv6', 'ql1', 'qlt', 'kt', 'chu'] loop
    perform pg_temp.la(v); if v = 'kt' then j := public.app_nh_list(left(t, 7), null); else j := public.app_gh_inbox(null); end if;
    select jsonb_array_length(y -> 'files') into n from jsonb_array_elements(j -> 'rows') y where (y ->> 'id')::bigint = b;
    insert into _k values ('C22 files · ' || v, n = case when v like 'nv%' then 0 else 1 end, n::text);
  end loop;
  insert into public.accounts(login_name, employee_id, system_role, auth_user_id, locked) select 'nvkt7', null, 'nv', '00000000-0000-0000-0000-0000000000a7', 0;
  insert into public.account_perms(account_id, perm) select id, 'ke_toan' from public.accounts where login_name = 'nvkt7';
  execute 'alter table storage.objects enable row level security'; execute 'grant usage on schema storage, public to authenticated'; execute 'grant select, insert, delete on storage.objects to authenticated';
  insert into storage.objects(bucket_id, name, owner_id) select 'hoa-don', z, (select auth_user_id::text from public.accounts where login_name = 'nv1')
    from unnest(array['hd' || b || '/x.xlsx', 'hd' || b || '/bu.jpg', 'gh' || b || '/a.jpg', 'gb1/a.jpg', 'gh' || a || '/a.jpg', 'gh' || a || '/hd.jpg', 'hd' || a || '/x.xlsx', 'gh' || a || '/mo-coi.jpg', 'nhan' || a || '/z.jpg']) z;
  foreach v in array array['nv1', 'nv6', 'ql1', 'qlt', 'kt', 'chu', 'nvkt7'] loop
    foreach nm in array array['hd' || b || '/x.xlsx', 'hd' || b || '/bu.jpg', 'gh' || b || '/a.jpg', 'gb1/a.jpg', 'nhan' || a || '/z.jpg'] loop
      perform pg_temp.la(v); set local role authenticated; select count(*) into n from storage.objects where bucket_id = 'hoa-don' and name = nm; reset role;
      insert into _k values ('C22 đọc ' || regexp_replace(nm, '\d+', '') || ' · ' || v, n = case when nm like '%x.xlsx' and v in ('nv1', 'nv6') then 0 else 1 end, n::text);
    end loop;
    foreach nm in array array['gh' || a || '/a.jpg', 'gh' || a || '/hd.jpg', 'hd' || a || '/x.xlsx'] loop   -- phiếu a: QL + KT xong
      begin perform pg_temp.la(v); set local role authenticated; delete from storage.objects where bucket_id = 'hoa-don' and name = nm; get diagnostics n = row_count; reset role; raise exception 'HL%', n;
      exception when others then reset role; insert into _k values ('C22 không xoá tệp đã khoá ' || regexp_replace(nm, '\d+', '') || ' · ' || v, sqlerrm = 'HL0', sqlerrm); end;
    end loop;
  end loop;
  begin perform pg_temp.la('ql1'); set local role authenticated; delete from storage.objects where name = 'gh' || a || '/mo-coi.jpg'; get diagnostics n = row_count; reset role; raise exception 'HL%', n;
  exception when others then reset role; insert into _k values ('C22 tệp không phiếu nào dùng: quản lý dọn được', sqlerrm = 'HL1', sqlerrm); end;

  -- C23: tháng tài chính đã chốt
  c := pg_temp.phieu('P7-T1', 1, t0, '250000', one); perform pg_temp.nhan(c, '{}'); perform pg_temp.soat(c);
  d := pg_temp.phieu('P7-T2', 1, t0, '100000', one);
  perform pg_temp.la('nv1'); it := pg_temp.khd_cu(1, '[{"code":"C1","name":"Cam","unit":"Kg","qty":5}]', null);
  perform set_config('app.gh_trong', '1', true); update public.delivery_invoices set work_date = t0 where id = it; perform set_config('app.gh_trong', '', true);
  insert into public.fin_month_closes(branch_id, month, snapshot, closed_by) values (1, m0, '{}', 1);
  foreach x in array array[format('select public.app_nh_create(''{"branch_id":1,"doc_no":"P7-T3","ship_at":"%s 07:00","total":1,"lines":[{"name":"a","qty":1}]}'')', t0),
     format('select public.app_nh_create(''{"branch_id":1,"doc_no":"P7-T4","ship_at":"%s 07:00","total":1,"merge_id":%s,"lines":[{"name":"a","qty":1}]}'')', t, it),
     format('select public.app_nh_replace(%s, ''{"doc_no":"P7-T2","ship_at":"%s 07:00","total":100000,"lines":[{"name":"a","qty":1}]}'')', d, t0),
     format('select public.app_nh_replace(%s, ''{"doc_no":"P7-T2","ship_at":"%s 07:00","total":1,"lines":[{"name":"a","qty":1}]}'')', d, t),
     format('select public.app_nh_replace(%s, ''{"doc_no":"P7-K2","ship_at":"%s 07:00","total":1,"lines":[{"name":"a","qty":1}]}'')', b, t0),
     format('select public.app_nh_delete(%s)', c), format('select public.app_nh_delete(%s)', d), format('select public.app_gh_recon_reopen(%s)', c),
     format('update public.delivery_invoices set total = 1 where id = %s', d), format('update public.delivery_invoices set work_date = %L where id = %s', t, d), format('delete from public.delivery_invoices where id = %s', d)] loop
    s := pg_temp.thu('chu', x); insert into _k values ('C23 · ' || left(x, 60), s like 'CHẶN %đã chốt sổ tài chính — báo Chủ mở lại%', s);
  end loop;
  insert into _k values ('C23 cơ sở khác chưa chốt vẫn tải được', pg_temp.thu('kt', format('select public.app_nh_create(''{"branch_id":2,"doc_no":"P7-T5","ship_at":"%s 07:00","total":1,"lines":[{"name":"a","qty":1}]}'')', t0)) = 'OK', '');
  s := pg_temp.thu('nv1', format('select public.app_gh_deliv(%s, null, ''x'')', d)); insert into _k values ('C23 nhận hàng (không đổi tiền) vẫn được', s = 'OK', s);
  s := pg_temp.thu('nv1', format('do $x$ begin perform public.app_gh_photo_add(%s, ''gh%s/n.jpg'', array(select id from public.delivery_lines where invoice_id = %s)); end $x$', d, d, d)); insert into _k values ('C23 thêm ảnh nhận hàng vẫn được', s = 'OK', s);
  s := pg_temp.thu('chu', format('delete from public.delivery_receipt_photos where invoice_id = %s', c)); insert into _k values ('C23 không xoá ảnh phiếu đã đối soát', s like 'CHẶN%', s);
  delete from public.fin_month_closes where branch_id = 1 and month = m0;
  s := pg_temp.thu('chu', format('select public.app_gh_recon_reopen(%s)', c)); insert into _k values ('C23 mở lại tháng rồi thì làm được', s = 'OK', s);

  -- C24
  foreach x in array array[left(t, 7), to_char(t::date + interval '2 month', 'YYYY-MM'), '2026-99', '2026-00', 'abc'] loop
    s := pg_temp.thu('chu', format('select public.app_hh_month_lock(%L)', x)); insert into _k values ('C24 không chốt được ' || x, s like 'CHẶN %tháng đã kết thúc%' or s like 'CHẶN Tháng không hợp lệ%', s);
  end loop;
  perform pg_temp.la('chu'); insert into _k values ('C24 da_qua', (public.app_hh_month(m0) ->> 'da_qua')::boolean and not (public.app_hh_month(left(t, 7)) ->> 'da_qua')::boolean, '');

  -- C25: làm cho tháng trước chốt được
  perform pg_temp.ktx(c); perform pg_temp.nhan(d, '{}'); perform pg_temp.soat(d); perform pg_temp.ktx(d); perform pg_temp.la('chu'); perform public.app_nh_delete(it);
  s := pg_temp.goi('kt', format('public.app_hh_month_lock(%L)', m0)); insert into _k values ('C24 tháng đã qua chốt được', s like 'OK%', s);
  s := pg_temp.goi('kt', format('public.app_hh_month_pay(%L, 1, 300000, ''Tiền mặt'', null)', m0)); insert into _k values ('ghi trả 300.000', s like 'OK%', s);
  select id into pid from public.hh_month_payments where month = m0 order by id desc limit 1;
  foreach v in array array['nv1', 'ql1', 'qlt'] loop s := pg_temp.thu(v, format('select public.app_hh_month_pay_fix(%s, null, null, ''x'')', pid)); insert into _k values ('C25 chặn ' || v, s like 'CHẶN Chỉ Chủ hoặc Kế toán%', s); end loop;
  s := pg_temp.thu('kt', format('select public.app_hh_month_pay_fix(%s, null, null, ''  '')', pid)); insert into _k values ('C25 thiếu lý do', s like 'CHẶN Ghi lý do%', s);
  s := pg_temp.thu('kt', format('select public.app_hh_month_pay_fix(%s, 350001, null, ''x'')', pid)); insert into _k values ('C25 sửa quá số nợ', s like 'CHẶN Nhiều hơn%350.000đ%', s);
  s := pg_temp.goi('kt', format('public.app_hh_month_pay_fix(%s, 350000, ''Chuyển khoản'', ''gõ nhầm'')', pid)); insert into _k values ('C25 kt sửa 300 → 350', s like 'OK%', s);
  j := public.app_hh_month(m0);
  insert into _k values ('C25 bản cũ còn, gạch, có lý do', exists (select 1 from jsonb_array_elements(j -> 'pays') y where (y ->> 'id')::bigint = pid and y ->> 'huy_at' is not null and y ->> 'huy_ly_do' = 'gõ nhầm' and (y ->> 'amount')::bigint = 300000 and (y ->> 'sua_thanh')::bigint = 350000), '');
  insert into _k select 'C25 đã trả 350.000, còn nợ 0', (y ->> 'paid')::bigint = 350000 and (y ->> 'owe')::bigint = 0, y::text from jsonb_array_elements(j -> 'rows') y where (y ->> 'branch_id')::bigint = 1;
  s := pg_temp.thu('chu', format('select public.app_hh_month_pay_fix(%s, null, null, ''x'')', pid)); insert into _k values ('C25 không huỷ lần đã sửa', s like 'CHẶN%rồi%', s);
  select id into pid from public.hh_month_payments where month = m0 and huy_at is null;
  s := pg_temp.goi('chu', format('public.app_hh_month_pay_fix(%s, null, null, ''chưa trả'')', pid)); insert into _k values ('C25 chủ huỷ', s like 'OK%', s);
  insert into _k select 'C25 sau huỷ: trả 0, nợ 350.000', (y ->> 'paid')::bigint = 0 and (y ->> 'owe')::bigint = 350000, y::text from jsonb_array_elements(public.app_hh_month(m0) -> 'rows') y where (y ->> 'branch_id')::bigint = 1;
  s := pg_temp.thu('kt', format('select public.app_hh_month_pay(%L, 1, 350000, null, null)', m0)); insert into _k values ('C25 ghi lại đủ được', s = 'OK', s);
  insert into _k values ('C25 lịch sử', (select string_agg(kind, ',' order by id) from public.hh_month_log where month = m0) = 'chot,tra,sua_tra,huy_tra', (select string_agg(kind, ',' order by id) from public.hh_month_log where month = m0));
  s := pg_temp.thu('chu', format('delete from public.delivery_receipt_photos where invoice_id = %s', c)); insert into _k values ('khoá ảnh tháng hàng hoá đã chốt', s like 'CHẶN %hàng hoá đã chốt%', s);

  -- C26
  a := pg_temp.phieu('P7-A', 1, t, '336000', '[{"code":"CF","name":"Cà phê","unit":"Kg","qty":12,"price":28000,"amount":336000}]');
  perform pg_temp.nhan(a, '{"CF":9.5}'); perform pg_temp.soat(a); select id into f from public.delivery_followups where invoice_id = a;
  b := pg_temp.phieu('P7-B', 1, t, '28000', '[{"code":"CF","name":"Cà phê","unit":"Kg","qty":1,"price":28000,"amount":28000}]');
  perform pg_temp.nhan(b, '{"CF":4}'); select id into l from public.delivery_lines where invoice_id = b; perform pg_temp.la('ql1'); perform public.app_nh_check(l, null, null);
  s := pg_temp.thu('ql1', format('select public.app_gh_bu_link_set(%s, %s, 3)', l, f)); insert into _k values ('V7 số lẻ in đủ', s like '%tối đa 2,5 (%', s);
  perform public.app_gh_bu_link_set(l, f, 2.5); perform public.app_gh_recon_done(b);
  insert into _k values ('C26 nợ A đóng', (select status || resolved_how from public.delivery_followups where id = f) = 'xongnhan_bu', '');
  s := pg_temp.thu('chu', format('select public.app_nh_delete(%s)', b)); insert into _k values ('C26 chặn xoá B', s like 'CHẶN %giao bù cho phiếu P7-A%Mở lại đối soát%', s);
  s := pg_temp.goi('ql1', format('public.app_gh_recon_reopen(%s)', b)); insert into _k values ('C26 mở lại B được', s like 'OK%', s);
  insert into _k values ('C26 A về thiếu', (select status from public.delivery_followups where id = f) = 'cho' and public.app__gh_bu_got(f) = 0, '');
  s := pg_temp.thu('chu', format('select public.app_nh_delete(%s)', b)); insert into _k values ('C26 bỏ bù rồi xoá B được', s = 'OK', s);
  perform pg_temp.la('ql1'); perform public.app_gh_recon_done(b); select id into it from public.delivery_bu_items where followup_id = f;
  s := pg_temp.thu('chu', format('select public.app_gh_bu_go_ma(%s, ''x'')', it)); insert into _k values ('C26 còn phiếu nguồn thì không gỡ tắt', s like 'CHẶN %còn phiếu nguồn%', s);
  -- dựng lại dữ liệu đã kẹt: B bị xoá như trước tệp 243
  alter table public.delivery_invoices disable trigger gh_khoa_inv; delete from public.delivery_invoices where id = b; alter table public.delivery_invoices enable trigger gh_khoa_inv;
  perform pg_temp.la('chu');
  insert into _k select 'C26 web thấy phần bù ma', (y -> 'items' -> 0 ->> 'ma')::boolean and (y -> 'items' -> 0 ->> 'can_ma')::boolean, y::text from jsonb_array_elements(public.app_gh_bu_of(a)) y;
  foreach v in array array['ql1', 'qlt', 'kt', 'nv1'] loop s := pg_temp.thu(v, format('select public.app_gh_bu_go_ma(%s, ''x'')', it)); insert into _k values ('C26 gỡ ma chặn ' || v, s like 'CHẶN Chỉ Chủ%', s); end loop;
  s := pg_temp.thu('chu', format('select public.app_gh_bu_go_ma(%s, '''')', it)); insert into _k values ('C26 gỡ ma cần lý do', s like 'CHẶN Ghi lý do%', s);
  s := pg_temp.goi('chu', format('public.app_gh_bu_go_ma(%s, ''phiếu B đã xoá'')', it)); insert into _k values ('C26 Chủ gỡ ma', s like 'OK%', s);
  insert into _k values ('C26 A về thiếu 2,5', (select status from public.delivery_followups where id = f) = 'cho' and not exists (select 1 from public.delivery_bu_items where followup_id = f), '');
  s := pg_temp.thu('ql1', format('select public.app_gh_recon_reopen(%s)', a)); insert into _k values ('C26 A mở lại được', s = 'OK', s);

  -- C27
  a := pg_temp.phieu('P7-Q1', 1, t, '250000', one); select id into l from public.delivery_lines where invoice_id = a;
  foreach x in array array[format('select public.app_gh_photo_add(%s, ''gh%s/z.jpg'', null)', a, a), format('select public.app_gh_deliv(%s, null, ''x'')', a), format('select public.app_gh_extra_add(%s, ''[{"name":"z","qty":1}]'')', a),
     'select pg_temp.khd_cu(1, ''[{"name":"z","qty":1}]'', null)', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null)', a, l)] loop
    s := pg_temp.thu('nv6', x); insert into _k values ('C27 nv cơ sở khác bị chặn · ' || left(x, 40), s like 'CHẶN Bạn không làm ở cơ sở này%', s);
  end loop;
  insert into _k values ('C27 kho tệp gh chặn', not (select public.app__storage_hd_upload('gh' || a || '/z.jpg') from (select pg_temp.la('nv6')) q), '');
  perform pg_temp.la('nv6'); insert into _k values ('C27 không nhận bù quán khác', not public.app__gh_bu_branch_ok(1), '');
  foreach v in array array['nv1', 'ql1', 'ql2', 'qlt', 'chu'] loop s := pg_temp.thu(v, format('select public.app_gh_deliv(%s, null, ''x'')', a)); insert into _k values ('C27 vẫn được: ' || v, s = 'OK', s); end loop;
  insert into public.weeks(start_date, end_date) select to_char(date_trunc('week', t::date), 'YYYY-MM-DD'), to_char(date_trunc('week', t::date) + interval '6 day', 'YYYY-MM-DD') where not exists (select 1 from public.weeks where start_date <= t and end_date >= t);
  select id into w from public.weeks where start_date <= t and end_date >= t limit 1;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id) select w, (select employee_id from public.accounts where login_name = 'nv6'), t::date - (select start_date from public.weeks where id = w)::date, 'Tối', 'Có thể làm', 'ĐÃ XẾP', 1;
  perform pg_temp.la('nv6'); insert into _k values ('C27 có lịch hôm nay: được, thanh cơ sở có quán 1', public.app__gh_branch_ok(1, t) and (public.app_gh_inbox(null) -> 'my_branches') @> '1', (public.app_gh_inbox(null) -> 'my_branches')::text);
  insert into _k values ('C27 lịch hôm nay không mở ngày khác', not public.app__gh_branch_ok(1, to_char(t::date - 1, 'YYYY-MM-DD')), '');
  delete from public.weekly_schedule_entries where week_id = w and employee_id = (select employee_id from public.accounts where login_name = 'nv6');
  perform pg_temp.la('nv6'); insert into _k values ('C27 hết lịch: chặn lại', not public.app__gh_branch_ok(1, t), '');
  insert into public.shift_reports(branch_id, work_date, shift, status) values (1, t, 'Tối', 'dang_chot') returning id into c;
  insert into public.shift_report_staff(report_id, employee_id, source, worked) select c, employee_id, 'ho_tro', 1 from public.accounts where login_name = 'nv6';
  insert into _k values ('C27 có tên phiếu ca: được', public.app__gh_branch_ok(1, t), '');

  -- C28, V4
  perform pg_temp.nhan(a, '{}'); perform pg_temp.la('ql1'); perform public.app_nh_check(l, null, null);
  perform pg_temp.la('nv1'); perform public.app_gh_receive(a, jsonb_build_array(jsonb_build_object('id', l, 'qty', 5)), 'y');
  insert into _k values ('C28 gửi lại đúng số cũ: giữ dấu soát', (select checked_at is not null from public.delivery_lines where id = l), '');
  perform public.app_gh_receive(a, jsonb_build_array(jsonb_build_object('id', l, 'qty', 2)), 'y');
  select to_jsonb(q) into j from public.delivery_lines q where id = l;
  insert into _k values ('C28 bỏ dấu soát, nhớ 5 → 2', j ->> 'checked_at' is null and j ->> 'qty_checked' is null and (j ->> 'doi_tu')::numeric = 5 and (j ->> 'qty_received')::numeric = 2, j::text);
  select y into j from jsonb_array_elements(public.app_gh_inbox(1) -> 'rows') y where (y ->> 'id')::bigint = a; insert into _k values ('C28 web nhận doi_tu', (j -> 'lines' -> 0 ->> 'doi_tu')::numeric = 5, '');
  s := pg_temp.thu('ql1', format('select public.app_gh_recon_done(%s)', a)); insert into _k values ('C28 chưa soát lại không xong được', s like 'CHẶN Còn 1 món chưa đối soát%', s);
  perform pg_temp.la('ql1'); perform public.app_nh_check(l, null, null); insert into _k values ('C28 soát lại: hết dấu', (select doi_tu is null and qty_checked = 2 from public.delivery_lines where id = l), '');
  perform public.app_gh_recon_done(a); insert into _k values ('C28 thiếu 3 được theo dõi', (select qty from public.delivery_followups where invoice_id = a and status = 'cho') = 3, '');
  perform pg_temp.la('kt'); perform public.app_gh_kt_check(l); perform pg_temp.la('ql1'); perform public.app_gh_recon_reopen(a);
  perform public.app_nh_check(l, null, null); insert into _k values ('V4 mở lại: gỡ dấu khớp kế toán (tệp 255)', (select kt_checked_at is null from public.delivery_lines where id = l), '');
  perform public.app_nh_check(l, 1, 'đếm lại'); insert into _k values ('V4 QL đổi số: mất dấu khớp kế toán', (select kt_checked_at is null from public.delivery_lines where id = l), '');
  perform public.app_gh_recon_done(a); s := pg_temp.thu('kt', format('select public.app_gh_kt_done(%s)', a)); insert into _k values ('V4 kt phải xem lại', s like 'CHẶN Còn 1 món chưa xem%', s);

  -- V2, V3
  a := pg_temp.phieu('P7-V3', 1, t, '250000', one); select id into l from public.delivery_lines where invoice_id = a;
  perform pg_temp.la('nv1'); perform public.app_gh_deliv(a, null, 'x'); perform public.app_gh_receive(a, jsonb_build_array(jsonb_build_object('id', l, 'qty', 4)), 'thiếu 1', '');
  s := pg_temp.thu('ql1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null, '''')', a, l)); insert into _k values ('V3 người sau bị báo tải lại', s like 'CHẶN %Có người vừa sửa lúc%tải lại%', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null, %L)', a, l, (select received_at from public.delivery_invoices where id = a))); insert into _k values ('V3 tự sửa lại được', s = 'OK', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null)', a, l)); insert into _k values ('V3 web cũ (không gửi giờ) như trước', s = 'OK', s);
  perform public.app_gh_extra_add(a, '[{"name":"Đá","qty":1}]');
  s := pg_temp.thu('nv1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null, %L)', a, l, (select received_at from public.delivery_invoices where id = a))); insert into _k values ('V3 báo món người khác thêm', s like 'CHẶN %vừa thêm món "Đá"%tải lại%', s);
  perform pg_temp.la('nv1'); c := pg_temp.khd_cu(1, '[{"name":"Đường","qty":2}]', null); update public.delivery_invoices set received_at = t || ' 08:00:00' where id = c;
  s := pg_temp.thu('nv1', format('select public.app_gh_receipt_save(%s, 1, ''[{"name":"Đường","qty":2},{"name":"Cam","qty":3}]'', null, %L)', c, t || ' 07:00:00')); insert into _k values ('V2 người sau bị báo tải lại', s like 'CHẶN %tải lại%', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_receipt_save(%s, 1, ''[{"name":"Đường","qty":2}]'', null, %L)', c, t || ' 08:00:00')); insert into _k values ('V2 đúng giờ thì lưu được', s = 'OK', s);

  -- V6, T1, T3
  foreach x in array array['1234567.5', '300000.00000000006', '227699.99999999997', '250000'] loop
    s := pg_temp.thu('kt', format('select public.app_nh_create(''{"branch_id":1,"doc_no":"P7-V6","ship_at":"%s 07:00","total":%s,"lines":[{"name":"a","qty":1}]}'')', t, x)); insert into _k values ('V6 tổng ' || x, s = 'OK', s); end loop;
  foreach x in array array['"qty":-1', '"qty":1,"price":-5', '"qty":1,"amount":-5', '"qty":"NaN"'] loop
    s := pg_temp.thu('kt', format('select public.app_nh_create(''{"branch_id":1,"doc_no":"P7-T1x","ship_at":"%s 07:00","total":1,"lines":[{"name":"a",%s}]}'')', t, x)); insert into _k values ('T1 ' || x, s like 'CHẶN %không hợp lệ%', s); end loop;
  foreach x in array array['2026-30-11', '2026-02-30', '2026-11', ''] loop
    s := pg_temp.thu('kt', format('select public.app_nh_create(''{"branch_id":1,"doc_no":"P7-T3x","ship_at":"%s 07:00","total":1,"lines":[{"name":"a","qty":1}]}'')', x)); insert into _k values ('T3 ' || x, s like 'CHẶN File không có Thời gian xuất hợp lệ%', s); end loop;
  insert into _k values ('V7 hàm in số', public.app__gh_so(2.5) = '2,5' and public.app__gh_so(0.4) = '0,4' and public.app__gh_so(0) = '0' and public.app__gh_so(12) = '12' and public.app__gh_so(1.125) = '1,125', '');
  insert into _k select 'V7 không còn mẫu .###', not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and prosrc like '%FM999999990.###%'), '';

  -- V9
  perform pg_temp.la('nv1'); c := pg_temp.khd_cu(1, '[{"code":"C1","name":"Cam","unit":"Kg","qty":10}]', null); perform public.app_gh_deliv(c, 'gh' || c || '/hd.jpg', null); perform pg_temp.soat(c);
  perform pg_temp.la('kt'); perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'P7-V9a', 'ship_at', t || ' 07:00', 'total', 500000, 'merge_id', c, 'lines',
    '[{"code":"C1","name":"Cam","unit":"Kg","qty":6,"price":50000,"amount":300000},{"code":"C1","name":"Cam","unit":"Kg","qty":4,"price":50000,"amount":200000}]'::jsonb));
  insert into _k values ('V9 phiếu 6 + 4, nv 10: đủ, không nợ, không thừa', not exists (select 1 from public.delivery_followups where invoice_id = c) and not exists (select 1 from public.delivery_invoices where split_from = c)
     and (select qty_invoice = 10 and amount = 500000 and price = 50000 from public.delivery_lines where invoice_id = c), (select jsonb_agg(to_jsonb(q))::text from public.delivery_lines q where invoice_id = c));
  perform pg_temp.la('nv1'); c := pg_temp.khd_cu(1, '[{"code":"C1","name":"Cam","unit":"Kg","qty":5},{"code":"C1","name":"Cam","unit":"Kg","qty":5},{"name":"Đá","qty":1}]', null);
  perform public.app_gh_photo_add(c, 'gh' || c || '/1.jpg', array(select id from public.delivery_lines where invoice_id = c order by id limit 1)), public.app_gh_photo_add(c, 'gh' || c || '/2.jpg', array(select id from public.delivery_lines where invoice_id = c order by id limit 1 offset 1));
  perform public.app_gh_deliv(c, 'gh' || c || '/hd.jpg', null); perform pg_temp.soat(c);
  perform pg_temp.la('kt'); perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'P7-V9b', 'ship_at', t || ' 07:00', 'total', 500000, 'merge_id', c, 'lines',
    '[{"code":"C1","name":"Cam","unit":"Kg","qty":6,"price":50000,"amount":300000},{"code":"C1","name":"Cam","unit":"Kg","qty":4,"price":50000,"amount":200000},{"name":"Đá","qty":1}]'::jsonb));
  insert into _k values ('V9 nv ghi 2 dòng 5 + 5, đã soát: gộp 10, giữ 2 ảnh, giữ dấu soát, không lệch', not exists (select 1 from public.delivery_followups where invoice_id = c) and not exists (select 1 from public.delivery_invoices where split_from = c)
     and (select qty_received = 10 and qty_checked = 10 and checked_at is not null and (select count(*) from public.delivery_photo_lines pl where pl.line_id = q.id) = 2 from public.delivery_lines q where invoice_id = c and code = 'C1'), (select jsonb_agg(to_jsonb(q))::text from public.delivery_lines q where invoice_id = c));
  perform pg_temp.la('nv1'); c := pg_temp.khd_cu(1, '[{"name":"Nước","unit":"Thùng","qty":2},{"name":"Nước","unit":"Lon","qty":5}]', null);
  perform pg_temp.la('kt'); perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'P7-V9c', 'ship_at', t || ' 07:00', 'total', 1, 'merge_id', c, 'lines', '[{"name":"Nước","unit":"Thùng","qty":2},{"name":"Nước","unit":"Lon","qty":5}]'::jsonb));
  insert into _k values ('V9 khác đơn vị: không gộp', (select count(*) from public.delivery_lines where invoice_id = c) = 2, '');

  -- luồng thường vẫn chạy: thừa tự tách (phiếu con có ảnh), mở lại gỡ phiếu con, bỏ ghép gỡ tệp
  a := pg_temp.phieu('P7-LT', 1, t, '250000', one); perform pg_temp.nhan(a, '{"C1":7.5}'); perform pg_temp.soat(a);
  insert into _k values ('tách thừa 2,5 có ảnh', (select count(*) from public.delivery_receipt_photos p join public.delivery_invoices i on i.id = p.invoice_id where i.split_from = a) = 1, '');
  s := pg_temp.goi('ql1', format('public.app_gh_recon_reopen(%s)', a)); insert into _k values ('mở lại đối soát', s like 'OK%' and not exists (select 1 from public.delivery_invoices where split_from = a), s);
  perform pg_temp.la('kt'); select id into c from public.delivery_invoices where doc_no = 'P7-V9a'; perform public.app_kt_invoice_file_add(c, 'hd' || c || '/p.xlsx', 'p', null, 1);
  s := pg_temp.goi('kt', format('public.app_gh_unmatch(%s, ''ghép nhầm'')', c)); insert into _k values ('bỏ ghép phiếu đã đối soát (gỡ tệp)', s like 'OK%p.xlsx%', s);

  select count(*) filter (where dat), string_agg(E'\n ✗ ' || ten || ' — ' || coalesce(ghi, ''), '') filter (where dat is distinct from true) into ok, rep from _k;
  raise exception 'REPORT>> % — % đạt, % hỏng%', case when rep is null then 'ĐẠT' else 'HỎNG' end, ok, (select count(*) from _k) - ok, coalesce(rep, '');
end $$;
