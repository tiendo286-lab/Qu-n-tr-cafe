-- Bài thử CSDL cục bộ cho tệp A (Chốt lương theo ngày — khoá ngày). CHỈ chạy trên bản sao trên Mac:
--   ~/Milano_tien_ich/ban_sao/lay.sh bla --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla supabase/3A_bln_ngay_khoa.sql
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh bla kiem_tra/bln_ngay_cuc_bo.sql      → mong đợi: REPORT>> … ĐẠT 9/9 nhóm
-- Một khối DO, tự hoàn tác (RAISE EXCEPTION 'REPORT>> …' cuối khối). Ngày thử chọn tự động từ số thật; báo cáo chỉ in ngày và ĐẠT / LỖI,
-- không in tên / số tiền thật. Số trong "số lúc chốt" giả là số bịa.
do $bai$
declare
  o text := ''; dat int := 0; k text; m text; j jsonb; n int; b boolean;
  u_chu uuid; u_qlt uuid; u_ql uuid; acc_chu bigint;
  hn text; d1 text; d2 text; th1 text; dn1 text; thang_dong text; thang_tr text;
  r1 bigint; c1 bigint; e1 bigint; cs1 text; ca1 text; caB text;
  rA bigint; rC bigint; eA bigint; eC bigint; rR bigint; snap jsonb;
  so_ok jsonb; so_cho jsonb; v1 bigint; v2 bigint; v3 bigint; v4 bigint;
  j0 jsonb; j1 jsonb; tuan_gia date;
  K2 text[]; q text;
begin
  -- công cụ: đổi vai, chạy một câu và lấy câu lỗi ('' = chạy được)
  create function pg_temp.vai(p uuid) returns void language plpgsql as $f$
  begin perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true); end $f$;
  create function pg_temp.loi(p_q text) returns text language plpgsql as $f$
  begin execute p_q; return ''; exception when others then return coalesce(nullif(sqlerrm, ''), 'lỗi không chữ'); end $f$;

  -- ===== chọn tài khoản + ngày thử từ số thật =====
  select auth_user_id, id into u_chu, acc_chu from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null
   order by last_login_at desc nulls last, id limit 1;
  select auth_user_id into u_qlt from public.accounts where system_role = 'ql_tong' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  select auth_user_id into u_ql from public.accounts where system_role = 'ql' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1;
  if u_chu is null or u_qlt is null or u_ql is null then raise exception 'REPORT>> thiếu tài khoản thử (chu / ql_tong / ql)'; end if;
  hn := to_char(public.vn_now()::date, 'YYYY-MM-DD');
  -- D1: ngày đã qua (trong 40 ngày), tháng còn mở, không thuộc tuần đã Chốt tuần, mọi ca Hoàn thành + duyệt xong,
  --     có dòng nghỉ, có ca hai cơ sở, có ca Hoàn thành đối soát
  select to_char(x, 'YYYY-MM-DD') into d1 from generate_series(public.vn_now()::date - 1, public.vn_now()::date - 40, interval '-1 day') x
   where public.app__cv_open(to_char(x, 'YYYY-MM-DD'))
     and not exists (select 1 from public.hrm_tuan t where t.dang_chot and x::date between t.tu and t.tu + 6)
     and exists (select 1 from public.shift_reports q where q.work_date = to_char(x, 'YYYY-MM-DD'))
     and not exists (select 1 from public.shift_reports q where q.work_date = to_char(x, 'YYYY-MM-DD')
                      and (q.status <> 'hoan_thanh' or public.app__cv_state(q.id) not in ('khong_can', 'da_duyet')))
     and exists (select 1 from public.shift_covers c join public.shift_reports q on q.id = c.report_id where q.work_date = to_char(x, 'YYYY-MM-DD') and c.absent_id is not null)
     and exists (select 1 from public.shift_reports q where q.work_date = to_char(x, 'YYYY-MM-DD') group by q.shift having count(distinct q.branch_id) >= 2)
     and exists (select 1 from public.shift_reports q where q.work_date = to_char(x, 'YYYY-MM-DD') and q.recon_status = 'hoan_thanh')
   order by x desc limit 1;
  -- D2: ngày đã qua, tháng còn mở, còn buổi chưa duyệt
  select to_char(x, 'YYYY-MM-DD') into d2 from generate_series(public.vn_now()::date - 1, public.vn_now()::date - 40, interval '-1 day') x
   where public.app__cv_open(to_char(x, 'YYYY-MM-DD'))
     and exists (select 1 from public.shift_reports q where q.work_date = to_char(x, 'YYYY-MM-DD') and public.app__cv_state(q.id) not in ('khong_can', 'da_duyet'))
   order by x desc limit 1;
  if d1 is null or d2 is null then raise exception 'REPORT>> thiếu ngày thử (D1 %, D2 %)', d1, d2; end if;
  th1 := left(d1, 7); dn1 := replace(d1, '-', '');
  select c.report_id, c.id, q.shift, coalesce(b.display_code, b.code) into r1, c1, ca1, cs1
    from public.shift_covers c join public.shift_reports q on q.id = c.report_id join public.branches b on b.id = q.branch_id
   where q.work_date = d1 and c.absent_id is not null order by c.id limit 1;
  select s.employee_id into e1 from public.shift_report_staff s where s.report_id = r1 order by s.id limit 1;
  select q1.id, q2.id into rA, rC from public.shift_reports q1 join public.shift_reports q2 on q2.work_date = q1.work_date and q2.shift = q1.shift and q2.branch_id <> q1.branch_id
   where q1.work_date = d1 order by q1.id, q2.id limit 1;
  select employee_id into eA from public.shift_report_staff where report_id = rA order by id limit 1;
  select employee_id into eC from public.shift_report_staff where report_id = rC and employee_id is distinct from eA order by id limit 1;
  select id into rR from public.shift_reports where work_date = d1 and recon_status = 'hoan_thanh' and id in (select report_id from public.shift_report_staff) order by id limit 1;
  select q.shift into caB from public.shift_reports q where q.work_date = d1
     and not exists (select 1 from public.app__gio_ngay(d1, d1) g where g.shift = q.shift and g.loi <> '[]'::jsonb) order by q.shift limit 1;
  select month into thang_dong from public.luong_chot c where not exists (select 1 from public.luong_mo_khoa z where z.month = c.month) order by month desc limit 1;
  thang_tr := to_char(date_trunc('month', public.vn_now()::date) - interval '1 month', 'YYYY-MM');
  so_ok := jsonb_build_array(jsonb_build_object('dong', e1 || '||' || cs1 || '|' || ca1 || '|lam', 'emp', e1, 'ma', '', 'cs', cs1, 'ca', ca1, 'kieu', 'lam',
    'web', jsonb_build_object('gio', 8, 'luong', 100000, 'cong', 0, 'tru', 0, 'phat', 0, 'tc', 0),
    'hrm', jsonb_build_object('gio', 8, 'luong', 100000, 'cong', 0, 'tru', 0, 'phat', 0, 'tc', 0, 'vao', '08:00', 'ra', '16:00', 'tu', 0),
    'dich', jsonb_build_object('gio', 8, 'cong', 0, 'tru', 0, 'phat', 0, 'tc', 0), 'cach', 'khop', 'viec', '[]'::jsonb, 'cho', false));
  so_cho := jsonb_set(so_ok, '{0,cho}', 'true');

  -- ===== K6: chốt sai điều kiện → đúng câu lỗi (chạy trước K1) =====
  k := '';
  perform pg_temp.vai(u_qlt);
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', hn, so_ok));
  if m !~ 'Ngày chưa qua' then k := k || ' [hôm nay: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', 'abc', so_ok));
  if m !~ 'Ngày không hợp lệ' then k := k || ' [ngày sai dạng: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', d2, so_ok));
  if m !~ 'Còn [0-9]+ buổi chưa duyệt xong' then k := k || ' [còn buổi chưa duyệt: ' || m || ']'; end if;
  if thang_dong is not null then
    m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', thang_dong || '-15', so_ok));
    if m !~ 'đã Chốt tháng' then k := k || ' [tháng đã chốt: ' || m || ']'; end if;
  end if;
  delete from public.hrm_may_nk where thang = th1;
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', d1, so_ok));
  if m !~ ('Chờ file HRM được Tính lại lương sau ngày ' || to_char(d1::date, 'DD/MM')) then k := k || ' [file cũ: ' || m || ']'; end if;
  insert into public.hrm_may_nk(luc, loai, thang, ghi) values (to_char(d1::date + 1, 'YYYY-MM-DD') || ' 08:31:00', 'tinh_lai', th1, 'thử'),
                                                         (to_char(d1::date + 1, 'YYYY-MM-DD') || ' 08:40:00', 'lay_file', th1, 'thử');
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', d1, so_cho));
  if m !~ 'Còn 1 chỗ chưa chọn cách xử lý' then k := k || ' [còn chỗ chưa chọn: ' || m || ']'; end if;
  perform pg_temp.vai(u_ql);
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', d1, so_ok));
  if m !~ 'Chỉ Chủ / Quản lý tổng chốt ngày' then k := k || ' [QL cơ sở chốt: ' || m || ']'; end if;
  if exists (select 1 from public.bln_ngay where ngay = d1 and dang_chot) then k := k || ' [lỗi mà vẫn chốt]'; end if;
  o := o || case when k = '' then ' · ĐẠT K6' else ' · LỖI K6' || k end; dat := dat + (k = '')::int;

  -- ===== K1: chốt được ngày đủ điều kiện =====
  -- dòng ghép phiếu chi giả của ca ngày D1 (tạo trước khi chốt — sau khi chốt thì chính khoá chặn), K2 thử bỏ ghép nó
  insert into public.cv_tra_tien(report_id, employee_id, pay_report_id, mkey, pay_amount, amount, by_account)
  values (r1, e1, r1, 'thu:1', 1000, 1000, acc_chu);
  k := '';
  perform pg_temp.vai(u_qlt);
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, %L::jsonb, ''[]'', ''{}'', ''[]'')', d1, so_ok,
                          jsonb_build_array(jsonb_build_object('dong', so_ok -> 0 ->> 'dong', 'cach', 'khop', 'chu', 'thử chọn'))));
  if m <> '' then k := k || ' [chốt: ' || m || ']'; end if;
  j := (select x from jsonb_array_elements(public.app_bln_thang(th1) -> 'ngay') x where x ->> 'd' = d1);
  if coalesce(j -> 'chot' ->> 'nguon', '') <> 'nut' then k := k || ' [app_bln_thang: ' || coalesce(j::text, 'không có ngày') || ']'; end if;
  if coalesce((j ->> 'so_n')::int, 0) <> 1 or coalesce(j ->> 'trang', '') <> 'khop' or coalesce((j ->> 'file_moi')::boolean, false) is not true then
    k := k || ' [mục ngày so_n / trang / file_moi: ' || coalesce(j ->> 'so_n', '?') || ' / ' || coalesce(j ->> 'trang', '?') || ' / ' || coalesce(j ->> 'file_moi', '?') || ']'; end if;
  if (select count(*) from public.bln_ngay_ls where ngay = d1 and loai = 'chot') <> 1 or (select count(*) from public.bln_ngay_ls where ngay = d1 and loai = 'chon') <> 1 then
    k := k || ' [lịch sử chốt / chọn]'; end if;
  j := public.app_bln_ngay_doc(d1);
  if jsonb_array_length(coalesce(j -> 'so', '[]')) <> 1 or jsonb_array_length(coalesce(j -> 'ls', '[]')) < 2 then k := k || ' [app_bln_ngay_doc]'; end if;
  -- chốt lần hai → "đã chốt"
  m := pg_temp.loi(format('select public.app_bln_ngay_chot(%L, %L::jsonb, ''[]'', ''[]'', ''{}'', ''[]'')', d1, so_ok));
  if m !~ 'đã chốt — tải lại trang' then k := k || ' [chốt lần hai: ' || m || ']'; end if;
  o := o || case when k = '' then ' · ĐẠT K1' else ' · LỖI K1' || k end; dat := dat + (k = '')::int;

  -- ===== K2: ngày đã chốt → mọi đường sửa bị chặn ("đã chốt lương") =====
  k := '';
  perform pg_temp.vai(u_chu);
  snap := public.app__recon_snapshot(rR);
  insert into public.bc_hrm_bu(report_id, employee_id, month, k) values (r1, e1, th1, 'lc:' || e1 || ':' || dn1 || ':9');
  K2 := array[
    format('select public.app_cv_save(%s, ''[]''::jsonb)', r1),
    format('select public.app_cv_save_one(%s, ''{}''::jsonb)', r1),
    format('select public.app_cv_approve(%s, ''[]''::jsonb, '''')', r1),
    format('select public.app_cv_approve_buoi(%L, %L, %L::jsonb)', d1, caB,
           (select jsonb_agg(jsonb_build_object('id', q.id, 'items', '[]'::jsonb)) from public.shift_reports q where q.work_date = d1 and q.shift = caB)),
    format('select public.app_cv_doi_lich(%s, %s, %s, %s, ''[]''::jsonb, ''thử'')', rA, eA, rC, eC),
    format('select public.app_cv_bo_dong_chuyen(%s)', c1),
    format('select public.app_ca_recon_direct(%s, %L::jsonb, ''thử'', array[''nhan_su''])', rR,
           jsonb_set(snap, '{staff}', coalesce((select jsonb_agg(z) from jsonb_array_elements(snap -> 'staff') with ordinality t(z, i) where i > 1), '[]'::jsonb))),
    format('select public.app_bc_hrm_bu(%L, %L, %s, %L, %L, %L, ''08:00'', ''12:00'')', th1, 'lc:' || e1 || ':' || dn1 || ':1', e1, d1, cs1, ca1),
    format('select public.app_bc_hrm_bo_bu(%L, %L)', th1, 'lc:' || e1 || ':' || dn1 || ':9'),
    format('select public.app_bc_ma_ghep_luu(%s, ''ZZ999'')', e1),
    format('select public.app_bc_ma_ghep_bo(%s)', e1),
    format('select public.app_tm_bo(''hrm'', %s, %s, null, null, true)', r1, e1),
    format('select public.app_tm_ghep(%s, ''thu:1'', ''[]''::jsonb, %L::jsonb)', r1, jsonb_build_array(jsonb_build_object('report_id', r1, 'employee_id', e1, 'amount', 1000))),
    format('insert into public.shift_covers(report_id) values (%s)', r1),
    format('insert into public.shift_report_staff(report_id, employee_id) values (%s, %s)', r1, e1)];
  foreach q in array array['bln:1:%s:1:1', 'blt:1:%s:1', 'blv:1:%s:1', 'blc:1:%s:111:0', 'blh:1:%s:111:1', 'bld:%s:1:1:1', 'bla:1:%s:111:1', 'blg:1:%s:111',
                           'blp:1:%s:111:1', 'blk:1:%s:111', 'blb:%s:123456789', 'bla:912345678:%s:111:1'] loop
    K2 := K2 || format('select public.app_bc_hrm_xong(%L, %L, true)', th1, format(q, dn1));
  end loop;
  foreach q in array K2 loop
    m := pg_temp.loi(q);
    if m !~ 'đã chốt lương' then k := k || ' [' || left(q, 60) || ': ' || left(m, 160) || ']'; end if;
  end loop;
  -- khiếu nại của nhân viên vẫn gửi được (như khoá tháng, tệp 237)
  m := pg_temp.loi(format('update public.shift_covers set complaint_absent = ''thử khiếu nại'' where id = %s', c1));
  if m <> '' then k := k || ' [khiếu nại bị chặn: ' || m || ']'; end if;
  -- dấu không thuộc trang lương theo ngày vẫn đổi được
  m := pg_temp.loi(format('select public.app_bc_hrm_xong(%L, ''tc:1:%s:1'', true)', th1, dn1));
  if m <> '' then k := k || ' [dấu tc: ' || m || ']'; end if;
  o := o || case when k = '' then ' · ĐẠT K2' else ' · LỖI K2' || k end; dat := dat + (k = '')::int;

  -- ===== K3: máy vẫn làm ở ngày đã chốt =====
  k := '';
  delete from public.hrm_may_giu;
  insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
    values (d1::date - (extract(isodow from d1::date)::int - 1), 'x2:999999901', 'cong', 'x2', e1, 'X', d1, ca1, cs1, 1000, 'thử', 'cho') returning id into v1;
  insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
    values (d1::date - (extract(isodow from d1::date)::int - 1), 'x2:999999902', 'cong', 'x2', e1, 'X', d1, ca1, cs1, 1000, 'thử', 'da_lam') returning id into v2;
  insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
    values (d1::date - (extract(isodow from d1::date)::int - 1), 'x2:999999903', 'cong', 'x2', e1, 'X', d1, ca1, cs1, 1000, 'thử', 'da_lam') returning id into v3;
  m := pg_temp.loi(format('select public.app_hrm_may_bat(%s, ''may-thu-01'')', v1)); if m <> '' then k := k || ' [bắt: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_hrm_may_ket(%s, true, null, ''may-thu-01'')', v1)); if m <> '' then k := k || ' [kết: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_hrm_may_thay(array[%s]::bigint[])', v2)); if m <> '' then k := k || ' [thấy: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_hrm_so_hoan(%s)', v3)); if m <> '' then k := k || ' [hoàn lại: ' || m || ']'; end if;
  if (select trang from public.hrm_sua_so where id = v1) <> 'da_lam' or (select trang from public.hrm_sua_so where id = v2) <> 'da_thay'
     or (select trang from public.hrm_sua_so where id = v3) not in ('cho_xoa', 'da_hoan') then k := k || ' [trạng thái việc]'; end if;
  o := o || case when k = '' then ' · ĐẠT K3' else ' · LỖI K3' || k end; dat := dat + (k = '')::int;

  -- ===== K7: lịch sử không sửa / xoá được =====
  k := '';
  m := pg_temp.loi(format('update public.bln_ngay_ls set ghi = ''x'' where ngay = %L', d1));
  if m !~ 'không sửa / xoá được' then k := k || ' [sửa: ' || m || ']'; end if;
  m := pg_temp.loi(format('delete from public.bln_ngay_ls where ngay = %L', d1));
  if m !~ 'không sửa / xoá được' then k := k || ' [xoá: ' || m || ']'; end if;
  o := o || case when k = '' then ' · ĐẠT K7' else ' · LỖI K7' || k end; dat := dat + (k = '')::int;

  -- ===== K4: Mở lại ngày =====
  k := '';
  perform pg_temp.vai(u_qlt);
  m := pg_temp.loi(format('select public.app_bln_ngay_mo(%L, ''thử'')', d1));
  if m !~ 'Chỉ Chủ' then k := k || ' [QLT mở: ' || m || ']'; end if;
  perform pg_temp.vai(u_chu);
  m := pg_temp.loi(format('select public.app_bln_ngay_mo(%L, ''  '')', d1));
  if m !~ 'lý do' then k := k || ' [thiếu lý do: ' || m || ']'; end if;
  if thang_dong is not null then
    insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (thang_dong || '-15', true, 'nut', '2000-01-01 00:00:00', acc_chu)
      on conflict (ngay) do update set dang_chot = true;
    m := pg_temp.loi(format('select public.app_bln_ngay_mo(%L, ''thử'')', thang_dong || '-15'));
    if m !~ 'đã Chốt tháng' then k := k || ' [mở ngày của tháng đã chốt: ' || m || ']'; end if;
  end if;
  m := pg_temp.loi(format('select public.app_bln_ngay_mo(%L, ''thử mở lại'')', d1));
  if m <> '' then k := k || ' [Chủ mở: ' || m || ']'; end if;
  if exists (select 1 from public.bln_ngay where ngay = d1 and dang_chot) then k := k || ' [vẫn đang chốt]'; end if;
  if not exists (select 1 from public.bln_ngay_ls where ngay = d1 and loai = 'mo' and ghi like '%thử mở lại%') then k := k || ' [lịch sử mở]'; end if;
  foreach q in array K2 loop
    m := pg_temp.loi(q);
    if m ~ 'đã chốt lương' then k := k || ' [vẫn chặn: ' || left(q, 60) || ']'; end if;
  end loop;
  o := o || case when k = '' then ' · ĐẠT K4' else ' · LỖI K4' || k end; dat := dat + (k = '')::int;

  -- ===== K5: Chốt / mở lại tháng vẫn chạy khi ngày 01 của tháng đang chốt =====
  k := '';
  insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (thang_tr || '-01', true, 'nut', '2000-01-01 00:00:00', acc_chu)
    on conflict (ngay) do update set dang_chot = true;
  perform pg_temp.vai(u_chu);
  if public.app__thang_open(thang_tr || '-01') then
    m := pg_temp.loi(format('select public.app_luong_khoa(%L)', thang_tr)); if m <> '' then k := k || ' [chốt tháng: ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_luong_mo(%L, ''thử'')', thang_tr)); if m <> '' then k := k || ' [mở tháng: ' || m || ']'; end if;
  else
    m := pg_temp.loi(format('select public.app_luong_mo(%L, ''thử'')', thang_tr)); if m <> '' then k := k || ' [mở tháng: ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_luong_khoa(%L)', thang_tr)); if m <> '' then k := k || ' [chốt tháng: ' || m || ']'; end if;
  end if;
  o := o || case when k = '' then ' · ĐẠT K5' else ' · LỖI K5' || k end; dat := dat + (k = '')::int;

  -- ===== K8: tuần đang Chốt tuần → 7 ngày nguồn 'tuan' =====
  k := '';
  select count(*) into n from public.hrm_tuan t where t.dang_chot
     and (select count(*) from public.bln_ngay z where z.dang_chot and z.nguon = 'tuan' and z.ngay::date between t.tu and t.tu + 6) <> 7;
  if n > 0 then k := k || ' [' || n || ' tuần đã chốt thiếu ngày]'; end if;
  tuan_gia := date_trunc('week', public.vn_now()::date - 70)::date;
  delete from public.bln_ngay where ngay::date between tuan_gia and tuan_gia + 6;
  insert into public.hrm_tuan(tu, chot_luc, chot_boi, dang_chot) values (tuan_gia, '2000-01-01 00:00:00', acc_chu, true)
    on conflict (tu) do update set dang_chot = true, chot_boi = excluded.chot_boi;
  perform public.app__bln_tuan_doi();
  if (select count(*) from public.bln_ngay where ngay::date between tuan_gia and tuan_gia + 6 and dang_chot and nguon = 'tuan') <> 7
     or (select count(*) from public.bln_ngay_ls where ngay::date between tuan_gia and tuan_gia + 6 and loai = 'chot' and ghi like 'Đổi từ Chốt tuần%') <> 7 then
    k := k || ' [đổi tuần giả]'; end if;
  perform public.app__bln_tuan_doi();   -- chạy lại: không thêm
  if (select count(*) from public.bln_ngay_ls where ngay::date between tuan_gia and tuan_gia + 6 and loai = 'chot') <> 7 then k := k || ' [chạy lại thêm dòng]'; end if;
  m := pg_temp.loi(format('select public.app_hrm_tuan_chot(%L)', to_char(tuan_gia, 'YYYY-MM-DD')));
  if m !~ 'Chốt ngày' then k := k || ' [Chốt tuần cũ: ' || m || ']'; end if;
  o := o || case when k = '' then ' · ĐẠT K8' else ' · LỖI K8' || k end; dat := dat + (k = '')::int;

  -- ===== K9: Bảng công từng người không đổi khi ngày bị chốt =====
  k := '';
  perform pg_temp.vai(u_chu);
  update public.bln_ngay set dang_chot = false where left(ngay, 7) = th1;
  j0 := public.app_bang_cong(th1) -> 'rows';
  insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi)
    select to_char(x, 'YYYY-MM-DD'), true, 'nut', '2000-01-01 00:00:00', acc_chu
      from generate_series((th1 || '-01')::date, least(public.vn_now()::date - 1, ((th1 || '-01')::date + interval '1 month' - interval '1 day')::date), interval '1 day') x
    on conflict (ngay) do update set dang_chot = true;
  j1 := public.app_bang_cong(th1) -> 'rows';
  if j0 is null or jsonb_array_length(j0) = 0 then k := k || ' [bảng công rỗng]';
  elsif j0 <> j1 then
    select count(*) into n from jsonb_array_elements(j0) a0
     where not exists (select 1 from jsonb_array_elements(j1) a1 where a1 = a0);
    k := k || ' [' || n || ' người khác số]';
  end if;
  o := o || case when k = '' then ' · ĐẠT K9 (' || jsonb_array_length(j0) || ' người)' else ' · LỖI K9' || k end; dat := dat + (k = '')::int;

  raise exception 'REPORT>> %', format('D1=%s D2=%s%s · %s%s/9 nhóm', d1, d2, o, case when dat = 9 then 'ĐẠT ' else 'HỎNG — ĐẠT ' end, dat);
end $bai$;
