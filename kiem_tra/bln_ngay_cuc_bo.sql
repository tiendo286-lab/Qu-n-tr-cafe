-- Bài thử CSDL cục bộ cho tệp A + B + C (Chốt lương theo ngày — khoá ngày; máy theo ngày, Kiểm tra, báo Chủ; khoản ngoài ca đẩy lên HRM). CHỈ chạy trên bản sao trên Mac:
--   ~/Milano_tien_ich/ban_sao/lay.sh bla --moi && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla supabase/327_bln_ngay_khoa.sql && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla supabase/328_bln_ngay_may.sql
--     && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla supabase/329_bln_khoan_day.sql && ~/Milano_tien_ich/ban_sao/sql_bs.sh bla supabase/333_bln_tien_khong_khoa_ngay.sql
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh bla kiem_tra/bln_ngay_cuc_bo.sql      → mong đợi: REPORT>> … ĐẠT 24/24 nhóm (K1–K9 tệp A — K8: tuần Chốt tuần cũ được mở khoá, K10 tệp 333, M1–M10 tệp B, Q1–Q4 tệp C)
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
  j0 jsonb; j1 jsonb; tn text;
  K2 text[]; q text;
  dK text; vC bigint; vU bigint; vK bigint; vL bigint; eB bigint; nt0 int; nt1 int; n_chu int; fa text; jm jsonb; jq jsonb; kB text;
  csK text; jk jsonb; kq bigint; kq2 bigint; vQ bigint; u_q4 uuid; uq uuid;   -- nhóm Q (tệp C)
  dt333 bigint; ng333 text;   -- K10 (tệp 333)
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

  -- ===== K10 (tệp 333, sửa sau rà soát 22/12): tiền đối soát ca KHÔNG khoá theo ngày — ngày đã chốt lương vẫn ghi / gỡ được trừ lương thiếu tiền
  --        (shift_shortfalls: đối soát ca, nợ khách chuyển trừ lương, thiếu quỹ cuối tháng) và trừ lương nợ khách (app__no_tl_need) không báo "đã chốt lương" =====
  k := '';
  m := pg_temp.loi(format('insert into public.shift_shortfalls(report_id, item, employee_id, amount, reason) values (%s, ''thu_333'', %s, 1000, ''thử 333'')', r1, e1));
  if m <> '' then k := k || ' [ghi trừ lương thiếu tiền ở ngày đã chốt: ' || left(m, 160) || ']'; end if;
  m := pg_temp.loi(format('delete from public.shift_shortfalls where report_id = %s and item = ''thu_333''', r1));
  if m <> '' then k := k || ' [gỡ trừ lương thiếu tiền ở ngày đã chốt: ' || left(m, 160) || ']'; end if;
  select x.id into dt333 from public.shift_debts x join public.shift_reports g on g.id = public.app__no_goc(x.id)
   where coalesce(x.grp, 'khach') = 'khach' and g.status = 'hoan_thanh' and x.gap_report is null and x.mv_report is null and x.from_loan is null
     and not public.app__fin_locked(g.branch_id, g.work_date) order by x.id desc limit 1;
  if dt333 is not null then
    insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc)
      select r.work_date, true, 'nut', public.vn_now_text() from public.shift_reports r where r.id = coalesce(public.app__no_chiu(dt333), public.app__no_goc(dt333))
      on conflict (ngay) do nothing returning ngay into ng333;
    m := pg_temp.loi(format('select public.app__no_tl_need(%s)', dt333));
    if m ~ 'đã chốt lương' then k := k || ' [trừ lương nợ khách bị chặn theo ngày: ' || left(m, 160) || ']'; end if;
    if ng333 is not null then delete from public.bln_ngay where ngay = ng333; end if;
  else o := o || ' (K10: không có nợ khách để thử app__no_tl_need)'; end if;
  o := o || case when k = '' then ' · ĐẠT K10' else ' · LỖI K10' || k end; dat := dat + (k = '')::int;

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

  -- ===== K8: tuần đang Chốt tuần (tệp 310) → lên bản mới thì MỞ KHOÁ, không thành ngày đã chốt =====
  --   (anh Tiến chốt 19/12: "Mở khoá, chốt từng ngày" — máy chưa sửa HRM việc nào của tuần đó; 7 ngày chọn và Chốt ngày như mọi ngày)
  k := '';
  select count(*) into n from public.hrm_tuan where dang_chot;
  if n > 0 then k := k || ' [còn ' || n || ' tuần đang Chốt tuần]'; end if;
  if exists (select 1 from public.hrm_tuan where chot_luc is not null and mo_lai_luc is null) then k := k || ' [tuần đã chốt mà không ghi lúc mở]'; end if;
  if exists (select 1 from public.bln_ngay where nguon is distinct from 'nut') then k := k || ' [còn ngày chốt không bằng nút]'; end if;
  if to_regprocedure('public.app__bln_tuan_doi()') is not null then k := k || ' [còn hàm đổi tuần]'; end if;
  if to_regprocedure('public.app_bln_ngay_so_bu(text,jsonb)') is not null then k := k || ' [còn hàm lấy số bù]'; end if;
  -- ngày của tuần từng Chốt tuần (tháng còn mở, chưa chốt ngày): sửa nghỉ được như ngày thường
  select c.id, r.work_date into c1, tn from public.shift_covers c join public.shift_reports r on r.id = c.report_id
    join public.hrm_tuan t on r.work_date::date between t.tu and t.tu + 6
   where t.chot_luc is not null and public.app__thang_open(r.work_date) and not exists (select 1 from public.bln_ngay z where z.ngay = r.work_date)
   order by r.work_date, c.id limit 1;
  if c1 is null then k := k || ' [số thật không có dòng nghỉ nào ở tuần từng Chốt tuần — không thử được sửa]';
  else
    m := pg_temp.loi(format('update public.shift_covers set deduct_hours = coalesce(deduct_hours, 0) + 0.25 where id = %s', c1));
    if m <> '' then k := k || ' [sửa nghỉ ngày ' || tn || ' ở tuần từng Chốt tuần: ' || m || ']'; end if;
  end if;
  m := pg_temp.loi(format('select public.app_hrm_tuan_chot(%L)', to_char(date_trunc('week', public.vn_now())::date, 'YYYY-MM-DD')));
  if m !~ 'Chốt ngày' then k := k || ' [Chốt tuần cũ: ' || m || ']'; end if;
  m := pg_temp.loi(format('select public.app_hrm_tuan_mo(%L)', to_char(date_trunc('week', public.vn_now())::date, 'YYYY-MM-DD')));
  if m !~ 'Chốt ngày' or m ~ 'Mở lại từng ngày' then k := k || ' [Mở lại tuần cũ: ' || m || ']'; end if;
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

  -- ======================= TỆP B =======================
  -- ===== M1: máy chỉ nhận việc của ngày đã chốt =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (d1, true, 'nut', '2000-01-01 00:00:00', acc_chu) on conflict (ngay) do update set dang_chot = true;
    insert into public.bln_ngay(ngay, dang_chot) values (d2, false) on conflict (ngay) do update set dang_chot = false;
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
      values (d2::date - (extract(isodow from d2::date)::int - 1), 'x2:999999905', 'cong', 'x2', e1, 'X', d2, ca1, cs1, 1000, 'thử', 'cho') returning id into vU;
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
      values (d1::date - (extract(isodow from d1::date)::int - 1), 'x2:999999906', 'cong', 'x2', e1, 'X', d1, ca1, cs1, 1000, 'thử', 'cho') returning id into vC;
    jm := public.app_hrm_may_viec('may-thu-01');
    if not exists (select 1 from jsonb_array_elements(jm -> 'lam') z where (z ->> 'id')::bigint = vC) then k := k || ' [việc ngày đã chốt không giao]'; end if;
    if exists (select 1 from jsonb_array_elements(jm -> 'lam') z where (z ->> 'id')::bigint = vU) then k := k || ' [việc ngày chưa chốt vẫn giao]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M1' else ' · LỖI M1' || k end; dat := dat + (k = '')::int;

  -- ===== M2: việc khoản ngoài ca (kh) giao dù ngày chưa chốt; ngay_nut có ngày chốt bằng nút; hết tự lập =====
  k := '';
  begin
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ngay, ca, cs, tien, gc, trang)
      values (d2::date - (extract(isodow from d2::date)::int - 1), 'kh:999999907', 'cong', 'kh', e1, 'X', d2, null, cs1, 1000, 'thử', 'cho') returning id into vK;
    jm := public.app_hrm_may_viec('may-thu-01');
    if not exists (select 1 from jsonb_array_elements(jm -> 'lam') z where (z ->> 'id')::bigint = vK) then k := k || ' [việc kh không giao]'; end if;
    if jsonb_typeof(jm -> 'ngay_nut') is distinct from 'array' or not ((jm -> 'ngay_nut') ? d1) then k := k || ' [ngay_nut: ' || coalesce(left((jm -> 'ngay_nut')::text, 80), 'null') || ']'; end if;
    if coalesce(jm -> 'tuan_tu_lap', '[]'::jsonb) <> '[]'::jsonb then k := k || ' [còn tự lập]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M2' else ' · LỖI M2' || k end; dat := dat + (k = '')::int;

  -- ===== M3: Kiểm tra — còn việc chờ thì báo; hết việc thì ghi yêu cầu + lịch sử, máy thấy tháng cần lấy lại file =====
  k := '';
  begin
    perform pg_temp.vai(u_qlt);
    m := pg_temp.loi(format('select public.app_bln_kiem_yc(%L)', d1));
    if m !~ 'Máy đang làm [0-9]+/[0-9]+ việc — chờ máy làm xong' then k := k || ' [còn việc chờ: ' || m || ']'; end if;
    update public.hrm_sua_so set trang = 'da_lam' where ngay = d1 and trang = 'cho';
    update public.hrm_sua_so set trang = 'da_hoan' where ngay = d1 and trang = 'cho_xoa';
    m := pg_temp.loi(format('select public.app_bln_kiem_yc(%L)', d1));
    if m <> '' then k := k || ' [hết việc: ' || m || ']'; end if;
    if (select kiem_yc_luc from public.bln_ngay where ngay = d1) is null then k := k || ' [không ghi yêu cầu]'; end if;
    if not exists (select 1 from public.bln_ngay_ls where ngay = d1 and loai = 'kiem' and ghi like '%bấm Kiểm tra%') then k := k || ' [lịch sử kiểm]'; end if;
    perform pg_temp.vai(u_chu);
    jm := public.app_hrm_may_viec('may-thu-01');
    if not (coalesce(jm -> 'lay_lai', '[]'::jsonb) ? th1) then k := k || ' [lay_lai: ' || coalesce((jm -> 'lay_lai')::text, 'null') || ']'; end if;
    perform pg_temp.vai(u_ql);
    m := pg_temp.loi(format('select public.app_bln_kiem_yc(%L)', d1));
    if m !~ 'Chỉ Chủ / Quản lý tổng' then k := k || ' [QL cơ sở: ' || m || ']'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M3' else ' · LỖI M3' || k end; dat := dat + (k = '')::int;

  -- ===== M4: ghi kết quả so — 1 dòng đỏ + 1 dòng số → 2 dòng lịch sử, báo mỗi Chủ đúng 1 lần; gọi lại cùng file không ghi thêm =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    select count(*) into n_chu from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0;
    fa := to_char(public.vn_now() + interval '1 minute', 'YYYY-MM-DD HH24:MI:SS');
    select count(*) into nt0 from public.notifications where title = 'HRM đổi sau chốt lương';
    q := format('select public.app_bln_kiem_ghi(%L, %L, %L::jsonb)', th1, fa, jsonb_build_array(jsonb_build_object('d', d1, 'trang', 'doi', 'do_n', 1,
           'dong', jsonb_build_array(jsonb_build_object('dong', 'M4|a', 'loai', 'doi', 'so', jsonb_build_object('phat', 200000), 'ghi', 'HRM phạt lại'),
                                     jsonb_build_object('dong', 'M4|b', 'loai', 'so', 'so', jsonb_build_object('gio', 15), 'ghi', 'máy bù giờ ra 22:00')),
           'kiem', jsonb_build_object('ghi', 'File HRM thử', 'so', jsonb_build_object('doi', 1)))));
    m := pg_temp.loi(q); if m <> '' then k := k || ' [ghi: ' || m || ']'; end if;
    if (select count(*) from public.bln_ngay_ls where ngay = d1 and dong in ('M4|a', 'M4|b')) <> 2 then k := k || ' [số dòng lịch sử]'; end if;
    select count(*) into nt1 from public.notifications where title = 'HRM đổi sau chốt lương';
    if nt1 - nt0 <> n_chu then k := k || ' [thông báo: ' || (nt1 - nt0) || ' / ' || n_chu || ' Chủ]'; end if;
    if (select count(*) from public.bln_ngay_ls where ngay = d1 and loai = 'thong_bao') <> 1 then k := k || ' [lịch sử thông báo]'; end if;
    if (select trang || '/' || do_n || '/' || coalesce(kiem_luc, '') from public.bln_ngay where ngay = d1) is distinct from 'doi/1/' || fa then k := k || ' [mục ngày]'; end if;
    if (select kiem_yc_luc from public.bln_ngay where ngay = d1) is not null then k := k || ' [yêu cầu Kiểm tra chưa xoá]'; end if;
    n := (select count(*) from public.bln_ngay_ls where ngay = d1);
    m := pg_temp.loi(q); if m <> '' then k := k || ' [ghi lại: ' || m || ']'; end if;
    if (select count(*) from public.bln_ngay_ls where ngay = d1) <> n or (select count(*) from public.notifications where title = 'HRM đổi sau chốt lương') <> nt1 then k := k || ' [gọi lại cùng file vẫn ghi]'; end if;
    -- file mới hơn mà số không đổi: chỉ thêm dòng Kiểm tra, không thêm dòng số, không báo lại
    m := pg_temp.loi(replace(q, fa, to_char(public.vn_now() + interval '2 minute', 'YYYY-MM-DD HH24:MI:SS')));
    if (select count(*) from public.bln_ngay_ls where ngay = d1) <> n + 1 or (select count(*) from public.notifications where title = 'HRM đổi sau chốt lương') <> nt1 then k := k || ' [file mới cùng số]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M4' else ' · LỖI M4' || k end; dat := dat + (k = '')::int;

  -- ===== M5: chỉ Chủ cho máy sửa lại =====
  k := '';
  perform pg_temp.vai(u_qlt);
  m := pg_temp.loi(format('select public.app_bln_viec(%L, ''[]''::jsonb, ''{}''::bigint[])', d1));
  if m !~ 'Chỉ Chủ' then k := k || ' [QLT: ' || m || ']'; end if;
  o := o || case when k = '' then ' · ĐẠT M5' else ' · LỖI M5' || k end; dat := dat + (k = '')::int;

  -- ===== M6: máy báo xong → lịch sử "máy" của ngày + "Máy làm xong 1/1 việc" =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    select to_char(x, 'YYYY-MM-DD') into dK from generate_series((th1 || '-01')::date, public.vn_now()::date - 1, interval '1 day') x
     where to_char(x, 'YYYY-MM-DD') not in (d1, d2) and not exists (select 1 from public.hrm_sua_so s where s.ngay = to_char(x, 'YYYY-MM-DD')) order by x limit 1;
    insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi) values (dK, true, 'nut', '2000-01-01 00:00:00', acc_chu) on conflict (ngay) do update set dang_chot = true;
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, ca, cs, tien, gc, trang)
      values (dK::date - (extract(isodow from dK::date)::int - 1), 'x2:999999908', 'cong', 'x2', e1, 'X', 'Người thử', dK, ca1, cs1, 115000, 'thử', 'cho') returning id into vL;
    m := pg_temp.loi(format('select public.app_hrm_may_ket(%s, true, null, ''may-thu-01'')', vL)); if m <> '' then k := k || ' [kết: ' || m || ']'; end if;
    if not exists (select 1 from public.bln_ngay_ls where ngay = dK and loai = 'may' and ghi ~ '^[0-9]{2}:[0-9]{2} · lập phiếu cộng · Người thử · .+ · 115\.000đ · xong$') then
      k := k || ' [dòng máy: ' || coalesce((select string_agg(ghi, ' | ') from public.bln_ngay_ls where ngay = dK), '-') || ']'; end if;
    if not exists (select 1 from public.bln_ngay_ls where ngay = dK and loai = 'may' and ghi = 'Máy làm xong 1/1 việc') then k := k || ' [dòng làm xong]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M6' else ' · LỖI M6' || k end; dat := dat + (k = '')::int;

  -- ===== M7: việc lỗi → Thử lại (app_bln_viec p_lai) → về chờ máy, có lịch sử sửa lại =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    update public.hrm_sua_so set trang = 'loi', loi = 'thử lỗi' where id = vC;
    m := pg_temp.loi(format('select public.app_bln_viec(%L, ''[]''::jsonb, ''{}''::bigint[], array[%s]::bigint[])', d1, vC));
    if m <> '' then k := k || ' [thử lại: ' || m || ']'; end if;
    if (select trang from public.hrm_sua_so where id = vC) is distinct from 'cho' then k := k || ' [không về chờ]'; end if;
    if not exists (select 1 from public.bln_ngay_ls where ngay = d1 and loai = 'sua_lai') then k := k || ' [lịch sử sửa lại]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M7' else ' · LỖI M7' || k end; dat := dat + (k = '')::int;

  -- ===== M8: (thêm) "Máy gỡ lịch" kiểu B — web không ghi người này cả ngày: việc gq chỉ nhận khi có dấu anh chọn (b) =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    select e.id into eB from public.employees e where not coalesce(e.is_outsider, false)
       and not exists (select 1 from public.app__gio_ngay(d1, d1, e.id) g where g.employee_id = e.id)
       and not exists (select 1 from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id where s2.work_date = d1 and (c.absent_id = e.id or c.helper_id = e.id))
     order by e.id limit 1;
    kB := 'gq:' || eB || ':' || dn1 || ':' || cs1;
    jq := jsonb_build_array(jsonb_build_object('k', kB, 'loai', 'lich', 'nguon', 'gq', 'e', eB, 'ma', 'X', 'ten', 'Người thử B', 'd', d1, 'ca', '', 'cs', cs1, 'tien', 200000, 'gc', 'thử kiểu B'));
    m := pg_temp.loi(format('select public.app_bln_viec(%L, %L::jsonb, ''{}''::bigint[])', d1, jq));
    if m !~ 'không khớp ca web' then k := k || ' [không dấu b: ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_bln_viec(%L, %L::jsonb, ''{}''::bigint[])', d1, jsonb_set(jq, '{0,b}', 'true')));
    if m <> '' then k := k || ' [có dấu b: ' || m || ']'; end if;
    if not exists (select 1 from public.hrm_sua_so s9 where s9.k = kB and s9.trang = 'cho') then k := k || ' [không vào sổ]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M8' else ' · LỖI M8' || k end; dat := dat + (k = '')::int;

  -- ===== M9: (thêm) "Cho máy sửa lại" việc đã thấy trên HRM → dòng cũ 'lam_lai', việc mới cùng khoá vào sổ, mang khoá dòng =====
  k := '';
  begin
    perform pg_temp.vai(u_chu);
    update public.hrm_sua_so s9 set trang = 'da_thay' where s9.k = kB and s9.trang = 'cho' returning s9.id into v4;
    m := pg_temp.loi(format('select public.app_bln_viec(%L, %L::jsonb, ''{}''::bigint[])', d1, jsonb_set(jsonb_set(jq, '{0,b}', 'true'), '{0,dong}', '"M9|dong"')));
    if m <> '' then k := k || ' [làm lại: ' || m || ']'; end if;
    if (select trang from public.hrm_sua_so where id = v4) is distinct from 'lam_lai' then k := k || ' [dòng cũ: ' || coalesce((select trang from public.hrm_sua_so where id = v4), '?') || ']'; end if;
    execute 'select count(*) from public.hrm_sua_so where k = $1 and trang = ''cho'' and dong = ''M9|dong''' into n using kB;
    if n <> 1 then k := k || ' [việc mới: ' || n || ']'; end if;
    if ((public.app__bln_ngay_j(d1) -> 'may' ->> 'tong')::int) <> (select count(*) from public.hrm_sua_so where ngay = d1 and nguon <> 'kh' and trang not in ('huy', 'lam_lai')) then k := k || ' [đếm việc]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M9' else ' · LỖI M9' || k end; dat := dat + (k = '')::int;

  -- ===== M10: (thêm) "Anh tự sửa trên HRM" — Chủ / Quản lý tổng bật / tắt trên một dòng của ngày đã chốt;
  --        dòng mới (lúc chốt không có) thì thêm dòng tối thiểu, tắt thì bỏ dòng đó =====
  k := '';
  begin
    insert into public.bln_ngay_so(ngay, dong, emp, ma, cs, ca, kieu, web, hrm, dich, cach)
      values (d1, 'M10|co', e1, 'X', cs1, ca1, 'lam', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb, 'khop') on conflict (ngay, dong) do nothing;
    perform pg_temp.vai(u_ql);
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, true)', d1, 'M10|co'));
    if m !~ 'Chỉ Chủ / Quản lý tổng' then k := k || ' [QL cơ sở: ' || m || ']'; end if;
    perform pg_temp.vai(u_qlt);
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, true)', d1, 'M10|co')); if m <> '' then k := k || ' [bật: ' || m || ']'; end if;
    if (select tu_sua_luc from public.bln_ngay_so where ngay = d1 and dong = 'M10|co') is null then k := k || ' [không đặt tu_sua_luc]'; end if;
    if not exists (select 1 from public.bln_ngay_ls where ngay = d1 and loai = 'tu_sua' and dong = 'M10|co') then k := k || ' [lịch sử tự sửa]'; end if;
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, true)', d1, 'M10|moi')); if m <> '' then k := k || ' [dòng mới: ' || m || ']'; end if;
    if (select tu_sua_luc from public.bln_ngay_so where ngay = d1 and dong = 'M10|moi') is null then k := k || ' [dòng mới không có]'; end if;
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, false)', d1, 'M10|moi')); if m <> '' then k := k || ' [tắt dòng mới: ' || m || ']'; end if;
    if exists (select 1 from public.bln_ngay_so where ngay = d1 and dong = 'M10|moi') then k := k || ' [dòng mới còn sau khi tắt]'; end if;
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, false)', d1, 'M10|co')); if m <> '' then k := k || ' [tắt: ' || m || ']'; end if;
    if (select tu_sua_luc from public.bln_ngay_so where ngay = d1 and dong = 'M10|co') is not null then k := k || ' [tắt không xoá]'; end if;
    if not exists (select 1 from public.bln_ngay_so where ngay = d1 and dong = 'M10|co') then k := k || ' [tắt xoá mất dòng lúc chốt]'; end if;
    m := pg_temp.loi(format('select public.app_bln_dong_tu_sua(%L, %L, true)', d2, 'M10|co'));
    if m !~ 'chưa chốt' then k := k || ' [ngày chưa chốt: ' || m || ']'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT M10' else ' · LỖI M10' || k end; dat := dat + (k = '')::int;

  -- ===== Q1 (tệp C): thêm khoản (máy chủ không tự tích — R6) rồi đẩy → sổ có kh:<id> chờ máy, dấu dkt bật; đẩy lần hai không thêm việc;
  --        máy nhận việc khoản dù ngày của khoản chưa chốt (Review Focus 4); bỏ tích khi việc còn chờ → huỷ, tắt dkt;
  --        việc lỗi + tích lại → về chờ (nút Thử lại); sửa khoản khi việc còn chờ → huỷ việc, bỏ tích (khoản đổi thì đẩy lại) =====
  k := '';
  begin
    perform pg_temp.vai(u_qlt);
    select b.code into csK from public.branches b order by b.id limit 1;
    jk := public.app_bc_hrm_khoan_save(null, e1, d2, csK, true, 123000, 'Thưởng thử Q');
    kq := (jk ->> 'id')::bigint;
    if exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq) then k := k || ' [thêm đã tự tích]'; end if;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq, '{"ma": "X", "ten": "Người thử Q"}'));
    if m <> '' then k := k || ' [đẩy: ' || m || ']'; end if;
    if (select count(*) from public.hrm_sua_so z where z.k = 'kh:' || kq and z.trang = 'cho' and z.nguon = 'kh' and z.loai = 'cong' and z.tien = 123000
          and z.emp = e1 and z.cs = csK and z.ngay = d2 and z.ma = 'X' and z.gc = 'Thưởng thử Q') <> 1 then k := k || ' [sổ không có việc kh chờ đúng số]'; end if;
    if not exists (select 1 from public.bc_hrm_xong x where x.month = left(d2, 7) and x.k = 'dkt:' || kq) then k := k || ' [dkt chưa bật]'; end if;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq, '{"ma": "X"}'));
    if m <> '' then k := k || ' [đẩy lần hai: ' || m || ']'; end if;
    if (select count(*) from public.hrm_sua_so z where z.k = 'kh:' || kq) <> 1 then k := k || ' [đẩy hai lần thành hai việc]'; end if;
    perform pg_temp.vai(u_chu);
    jm := public.app_hrm_may_viec('may-thu-01');
    if not exists (select 1 from jsonb_array_elements(coalesce(jm -> 'lam', '[]'::jsonb)) e where e ->> 'k' = 'kh:' || kq) then k := k || ' [máy không nhận việc khoản]'; end if;
    perform pg_temp.vai(u_qlt);
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, false, null)', kq));
    if m <> '' then k := k || ' [bỏ tích: ' || m || ']'; end if;
    if (select z.trang from public.hrm_sua_so z where z.k = 'kh:' || kq order by z.id desc limit 1) is distinct from 'huy' then k := k || ' [bỏ tích: việc không huỷ]'; end if;
    if exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq) then k := k || ' [bỏ tích: dkt còn]'; end if;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq, '{"ma": "X"}'));
    select z.id into vQ from public.hrm_sua_so z where z.k = 'kh:' || kq and z.trang = 'cho';
    if m <> '' or vQ is null then k := k || ' [tích lại: ' || m || ']'; end if;
    update public.hrm_sua_so z set trang = 'loi', loi = 'thử lỗi' where z.id = vQ;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq, '{"ma": "X"}'));
    if m <> '' or (select z.trang from public.hrm_sua_so z where z.id = vQ) is distinct from 'cho'
       or (select count(*) from public.hrm_sua_so z where z.k = 'kh:' || kq and z.trang <> 'huy') <> 1 then k := k || ' [việc lỗi không về chờ: ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_bc_hrm_khoan_save(%s, %s, %L, %L, true, 124000, %L)', kq, e1, d2, csK, 'Thưởng thử Q'));
    if m <> '' then k := k || ' [sửa: ' || m || ']'; end if;
    if exists (select 1 from public.hrm_sua_so z where z.k = 'kh:' || kq and z.trang = 'cho') then k := k || ' [sửa: việc cũ còn chờ]'; end if;
    if exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq) then k := k || ' [sửa: còn tích]'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT Q1' else ' · LỖI Q1' || k end; dat := dat + (k = '')::int;

  -- ===== Q2 (tệp C): việc khoản đã lên HRM (đã làm / đã thấy) → bỏ tích lỗi, sửa lỗi; xoá khoản → việc 'da_hoan' (anh đã tự xoá phiếu trên HRM), tắt dkt;
  --        xoá khoản khi việc còn chờ → huỷ việc =====
  k := '';
  begin
    perform pg_temp.vai(u_qlt);
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq, '{"ma": "X"}'));
    vQ := null;
    update public.hrm_sua_so z set trang = 'da_thay' where z.k = 'kh:' || kq and z.trang = 'cho' returning z.id into vQ;
    if vQ is null then k := k || ' [không có việc để thử: ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, false, null)', kq));
    if m !~ 'Khoản đã lên HRM — không bỏ tích được' then k := k || ' [bỏ tích (đã thấy): ' || m || ']'; end if;
    update public.hrm_sua_so z set trang = 'da_lam' where z.id = vQ;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, false, null)', kq));
    if m !~ 'Khoản đã lên HRM — không bỏ tích được' then k := k || ' [bỏ tích (đã làm): ' || m || ']'; end if;
    m := pg_temp.loi(format('select public.app_bc_hrm_khoan_save(%s, %s, %L, %L, true, 125000, %L)', kq, e1, d2, csK, 'Thưởng thử Q'));
    if m !~ 'Khoản đã lên HRM — không sửa được\. Muốn bỏ: anh tự xoá phiếu trên HRM rồi bấm Xoá\.' then k := k || ' [sửa: ' || m || ']'; end if;
    if (select tien from public.bc_hrm_khoan where id = kq) is distinct from 124000 then k := k || ' [sửa vẫn đổi số]'; end if;
    m := pg_temp.loi(format('select public.app_bc_hrm_khoan_del(%s)', kq));
    if m <> '' then k := k || ' [xoá: ' || m || ']'; end if;
    if (select z.trang || '|' || coalesce(z.loi, '') from public.hrm_sua_so z where z.id = vQ) is distinct from 'da_hoan|Anh xoá khoản — đã tự xoá phiếu trên HRM' then
      k := k || ' [xoá: việc ' || coalesce((select z.trang || '|' || coalesce(z.loi, '') from public.hrm_sua_so z where z.id = vQ), '?') || ']'; end if;
    if exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq) then k := k || ' [xoá: dkt còn]'; end if;
    if exists (select 1 from public.bc_hrm_khoan where id = kq) then k := k || ' [xoá: khoản còn]'; end if;
    jk := public.app_bc_hrm_khoan_save(null, e1, d2, csK, false, 60000, 'Trừ thử Q2'); kq2 := (jk ->> 'id')::bigint;
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq2, '{"ma": "X"}'));
    m := m || pg_temp.loi(format('select public.app_bc_hrm_khoan_del(%s)', kq2));
    if m <> '' or (select z.trang from public.hrm_sua_so z where z.k = 'kh:' || kq2 order by z.id desc limit 1) is distinct from 'huy'
       or exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq2) then k := k || ' [xoá khi còn chờ: ' || m || ']'; end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT Q2' else ' · LỖI Q2' || k end; dat := dat + (k = '')::int;

  -- ===== Q3 (tệp C): tháng đã Chốt tháng → không đẩy được, không vào sổ =====
  k := '';
  begin
    perform pg_temp.vai(u_qlt);
    jk := public.app_bc_hrm_khoan_save(null, e1, d2, csK, false, 50000, 'Trừ thử Q3'); kq2 := (jk ->> 'id')::bigint;
    insert into public.luong_chot(month) values (left(d2, 7));
    m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq2, '{"ma": "X"}'));
    if m !~ 'đã chốt bảng công' then k := k || ' [tháng đã chốt: ' || m || ']'; end if;
    if exists (select 1 from public.hrm_sua_so z where z.k = 'kh:' || kq2) or exists (select 1 from public.bc_hrm_xong x where x.k = 'dkt:' || kq2) then k := k || ' [vẫn vào sổ / tích]'; end if;
    delete from public.luong_chot where month = left(d2, 7);
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT Q3' else ' · LỖI Q3' || k end; dat := dat + (k = '')::int;

  -- ===== Q4 (tệp C): QL cơ sở (không có quyền khoản) → không đẩy / bỏ tích được =====
  k := '';
  begin
    u_q4 := null;
    for uq in select a.auth_user_id from public.accounts a where a.system_role = 'ql' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id loop
      perform pg_temp.vai(uq);
      if not coalesce(public.app__bc_hrm_can(), false) then u_q4 := uq; exit; end if;
    end loop;
    if u_q4 is null then k := k || ' [không có QL cơ sở thiếu quyền để thử]';
    else
      m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, true, %L::jsonb)', kq2, '{"ma": "X"}'));
      if m !~ 'không có quyền' then k := k || ' [đẩy: ' || m || ']'; end if;
      m := pg_temp.loi(format('select public.app_bln_khoan_day(%s, false, null)', kq2));
      if m !~ 'không có quyền' then k := k || ' [bỏ tích: ' || m || ']'; end if;
    end if;
  exception when others then k := k || ' [lỗi: ' || sqlerrm || ']'; end;
  o := o || case when k = '' then ' · ĐẠT Q4' else ' · LỖI Q4' || k end; dat := dat + (k = '')::int;

  raise exception 'REPORT>> %', format('D1=%s D2=%s%s · %s%s/24 nhóm', d1, d2, o, case when dat = 24 then 'ĐẠT ' else 'HỎNG — ĐẠT ' end, dat);
end $bai$;
