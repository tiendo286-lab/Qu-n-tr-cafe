-- Bài thử tệp 345 (tiền của quán: chỉ người có ca ở quán đó ngày đó mới thấy) trên BẢN SAO máy chủ:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/quyen_345_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" / "HỎNG …". Cả bài tự hoàn tác (không để lại gì trong CSDL).
-- Dữ liệu tự dựng, tên bịa, số tiền bịa (mọi số bí mật có dạng 3450xxxx, số điện thoại 0900345xxx, chữ "MAT345") —
-- nhờ vậy soi được "bản trả cho người ngoài có lọt số nào không" bằng một lần quét chữ (pg_temp.lo).
-- Ngày thử = hôm nay + 60 / + 61 ngày để không đụng phiếu thật của bản sao.
-- Chạy trên bản CHƯA có tệp 345: phải HỎNG các ý L1–L7, X1–X6, O1, O2, O3, O5, O6, G1, G1b, G2b, G4, G5, G9, G10, D1, D5, W1, W4, W5, W6
-- (hàm chưa có / chưa ẩn); các ý còn lại (đối chứng, người được xem, chuỗi lưu) ĐẠT cả trước lẫn sau.
\set ON_ERROR_STOP 0
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then raise notice 'ĐẠT %', p_ten; else raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
-- chạy một câu hỏi đúng / sai; hàm chưa có (bản chưa chạy 345) → trả chữ lỗi thay vì làm hỏng cả bài
create or replace function pg_temp.hoi(p_sql text) returns text language plpgsql as $f$
declare v text; begin execute 'select (' || p_sql || ')::text' into v; return coalesce(v, 'null'); exception when others then return 'LỖI: ' || sqlerrm; end $f$;
-- gọi 3 hàm dưới một vai; lỗi → {"loi": …}
create or replace function pg_temp.ca(p_vai bigint, p_id bigint) returns jsonb language plpgsql as $f$
begin perform pg_temp.vai_id(p_vai); return public.app_ca_get(p_id); exception when others then return jsonb_build_object('loi', sqlerrm); end $f$;
create or replace function pg_temp.ov(p_vai bigint, p_date text) returns jsonb language plpgsql as $f$
begin perform pg_temp.vai_id(p_vai); return public.app_ca_overview(p_date); exception when others then return jsonb_build_object('loi', sqlerrm); end $f$;
create or replace function pg_temp.dw(p_vai bigint, p_branch bigint, p_from text, p_to text) returns jsonb language plpgsql as $f$
begin perform pg_temp.vai_id(p_vai); return public.app_ca_debt_week(p_branch, p_from, p_to); exception when others then return jsonb_build_object('loi', sqlerrm); end $f$;
-- dòng của một quán + ca trong kết quả app_ca_overview
create or replace function pg_temp.dong(p_ov jsonb, p_branch bigint, p_shift text) returns jsonb language sql as $f$
  select r from jsonb_array_elements(case when jsonb_typeof(p_ov) = 'array' then p_ov else '[]'::jsonb end) r where (r ->> 'branch_id')::bigint = p_branch and r ->> 'shift' = p_shift limit 1 $f$;
-- số / chữ bí mật đầu tiên còn lọt trong một kết quả (null = không lọt gì)
create or replace function pg_temp.lo(p jsonb) returns text language sql as $f$
  select (regexp_match(p::text, '3450\d{4}|0900345\d{3}|MAT345[^"]*'))[1] $f$;
-- bản trả cho NGƯỜI NGOÀI đã ẩn đủ chưa: null = đủ; khác null = chỗ đầu tiên chưa ẩn
create or replace function pg_temp.an_du(o jsonb) returns text language plpgsql as $f$
declare k text;
begin
  if o ? 'loi' then return 'lỗi: ' || (o ->> 'loi'); end if;
  if coalesce((o ->> 'an_tien')::boolean, false) is not true then return 'không có an_tien'; end if;
  if coalesce((o ->> 'an_bot')::boolean, false) is not true or coalesce((o ->> 'an_doanh_thu')::boolean, false) is not true then return 'thiếu an_bot / an_doanh_thu'; end if;
  foreach k in array array['moves', 'debts', 'open_debts', 'recon_debts'] loop
    if o -> k is distinct from '[]'::jsonb then return k || ' chưa rỗng'; end if;
  end loop;
  if jsonb_typeof(o -> 'move_notes') = 'array' and o -> 'move_notes' <> '[]'::jsonb then return 'move_notes chưa rỗng'; end if;
  if o -> 'results' is distinct from '{}'::jsonb then return 'results chưa rỗng'; end if;
  foreach k in array array['rev_start', 'rev_end', 'total_revenue', 'pos_cash', 'pos_transfer', 'pos_debt', 'pos_diff', 'reported_transfer', 'cash_counted', 'opening_cash', 'ipos_opening', 'cups'] loop
    if jsonb_typeof(o -> k) is distinct from 'null' then return k || ' chưa trống'; end if;
  end loop;
  if exists (select 1 from jsonb_array_elements(o -> 'staff') s where s ->> 'cash_paid' is not null or s ->> 'time_in' is not null or s ->> 'time_out' is not null
                or coalesce(s ->> 'pay_cash', '0') not in ('0', 'false') or coalesce(s ->> 'name', '') = '') then return 'staff còn lương tiền mặt / giờ, hoặc mất tên'; end if;
  if pg_temp.lo(o) is not null then return 'còn lọt: ' || pg_temp.lo(o); end if;
  return null;
end $f$;
-- nhân viên thử + tài khoản (máy chủ tự tạo tài khoản khi thêm nhân viên) → mã tài khoản
create or replace function pg_temp.nv(p_ma text, p_vai text) returns bigint language plpgsql as $f$
declare e bigint; a bigint;
begin
  insert into public.employees(code, name, rank, pay_cash) values (p_ma, 'NV thử 345 ' || right(p_ma, 1), case when p_vai = 'ql' then 'Quản lý' else 'Cấp 1' end, true) returning id into e;
  update public.accounts set system_role = p_vai, auth_user_id = gen_random_uuid(), must_change = 0 where employee_id = e returning id into a;
  if a is null then
    insert into public.accounts(employee_id, employee_code, system_role, auth_user_id, must_change) values (e, p_ma, p_vai, gen_random_uuid(), 0) returning id into a;
  end if;
  return a;
end $f$;
create or replace function pg_temp.emp(p_acc bigint) returns bigint language sql as $f$ select employee_id from public.accounts where id = p_acc $f$;
create or replace function pg_temp.tk(p_acc bigint) returns text language sql as $f$
  select format('(select a from public.accounts a where a.id = %s)', p_acc) $f$;
-- xếp lịch một người ở một quán một ngày (tự thêm tuần nếu bản sao chưa có tuần đó)
create or replace function pg_temp.lich(p_emp bigint, p_branch bigint, p_date text, p_shift text, p_state text) returns void language plpgsql as $f$
declare w public.weeks; t2 date := date_trunc('week', p_date::date)::date;
begin
  select * into w from public.weeks where start_date <= p_date and end_date >= p_date;
  if w.id is null then
    insert into public.weeks(start_date, end_date) values (to_char(t2, 'YYYY-MM-DD'), to_char(t2 + 6, 'YYYY-MM-DD')) returning * into w;
  end if;
  insert into public.weekly_schedule_entries(week_id, employee_id, weekday, shift, base_status, state, branch_id, role, source)
  values (w.id, p_emp, p_date::date - w.start_date::date, p_shift, case when p_state = 'NGHỈ' then 'NGHỈ' else 'ĐI LÀM ĐƯỢC' end, p_state, p_branch, 'Pha chế', 'MANUAL');
end $f$;
-- chụp mọi dòng của một phiếu trong CSDL (để so trước – sau khi lưu)
create or replace function pg_temp.chup(p_id bigint) returns jsonb language sql as $f$
  select jsonb_build_object(
    'phieu', (select to_jsonb(r) - 'updated_at' - 'updated_by' from public.shift_reports r where r.id = p_id),
    'moves', (select jsonb_agg(jsonb_build_object('kind', m.kind, 'amount', m.amount, 'note', m.note, 'chieu', m.chieu, 'exchange_key', m.exchange_key) order by m.sort_order, m.id)
                from public.shift_report_moves m where m.report_id = p_id),
    'debts', (select jsonb_agg(to_jsonb(d) order by d.id) from public.shift_debts d where d.report_id = p_id),
    'staff', (select jsonb_agg(to_jsonb(s) - 'id' order by s.employee_id) from public.shift_report_staff s where s.report_id = p_id)) $f$;
-- nội dung gửi lên khi bấm Lưu, dựng từ bản vừa đọc — đúng các ô trang chốt ca gửi (payload() trong docs/js/chot_ca_moi.js)
create or replace function pg_temp.goi_luu(o jsonb) returns jsonb language sql as $f$
  select jsonb_build_object('rev_start', o -> 'rev_start', 'rev_end', o -> 'rev_end', 'total_revenue', o -> 'total_revenue', 'pos_cash', o -> 'pos_cash',
      'pos_transfer', o -> 'pos_transfer', 'cash_counted', o -> 'cash_counted', 'ipos_opening', o -> 'ipos_opening', 'opening_cash', o -> 'ipos_opening',
      'pos_debt', o -> 'pos_debt', 'pos_diff', o -> 'pos_diff', 'opening_note', o -> 'opening_note', 'reported_transfer', o -> 'reported_transfer',
      'transfer_note', o -> 'transfer_note', 'cups', o -> 'cups', 'diff_note', o -> 'diff_note')
    || jsonb_build_object(
      'moves', coalesce((select jsonb_agg(jsonb_build_object('kind', m -> 'kind', 'amount', m -> 'amount', 'note', m -> 'note', 'exchange_key', m -> 'exchange_key', 'chieu', m -> 'chieu'))
                           from jsonb_array_elements(o -> 'moves') m), '[]'::jsonb),
      'staff', coalesce((select jsonb_agg(jsonb_build_object('employee_id', s -> 'employee_id', 'source', s -> 'source', 'role', s -> 'role', 'worked', coalesce((s ->> 'worked')::int, 1) = 1,
                           'time_in', s -> 'time_in', 'time_out', s -> 'time_out', 'absent_reason', s -> 'absent_reason', 'note', s -> 'note', 'cash_paid', s -> 'cash_paid'))
                           from jsonb_array_elements(o -> 'staff') s), '[]'::jsonb),
      'handover', coalesce((select jsonb_agg(jsonb_build_object('id', h -> 'id', 'content', h -> 'content')) from jsonb_array_elements(o -> 'handover') h where h ->> 'task_id' is null), '[]'::jsonb),
      'debts', coalesce((select jsonb_agg(jsonb_build_object('id', d -> 'id', 'table_name', d -> 'table_name', 'amount', d -> 'amount', 'note', coalesce(d ->> 'note', ''), 'kind', coalesce(d ->> 'kind', 'bill'), 'grp', coalesce(d ->> 'grp', 'khach')))
                           from jsonb_array_elements(o -> 'debts') d), '[]'::jsonb),
      'goods', '[]'::jsonb, 'goods_status', o -> 'goods_status', 'goods_note', o -> 'goods_note') $f$;

do $$
declare
  chu bigint := (select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
  x bigint; y bigint; d text := to_char(public.vn_now_text()::date + 61, 'YYYY-MM-DD'); d1 text := to_char(public.vn_now_text()::date + 60, 'YYYY-MM-DD');
  s1 text := (public.app__shifts())[1]; s2 text := (public.app__shifts())[2];
  ft text := coalesce((select name from public.shifts where status = 'Đang sử dụng' and not public.app__ca_chain(name) order by sort_order limit 1), 'FULL TIME');
  a_ bigint; b_ bigint; c_ bigint; e_ bigint; g_ bigint; h_ bigint; q_ bigint; qg bigint; kt1 bigint; kt2 bigint; qlt bigint;
  p1 bigint; p2 bigint; p3 bigint; p4 bigint; p5 bigint; p6 bigint;
  moi text; truoc jsonb := '{}'::jsonb; o jsonb; o2 jsonb; r jsonb; t text; v bigint; ph bigint; c0 jsonb; c1 jsonb; n int;
begin
  begin
    select id into x from public.branches where status = 'Đang hoạt động' order by sort_order, id limit 1;
    select id into y from public.branches where status = 'Đang hoạt động' and id <> x order by sort_order, id limit 1;
    if exists (select 1 from public.shift_reports where branch_id in (x, y) and work_date in (d, d1)) then raise exception 'Bản sao đã có phiếu ca ngày % / % — không dựng được dữ liệu thử.', d1, d; end if;

    -- ===== Dựng người =====
    a_ := pg_temp.nv('T345A', 'nv');   -- có lịch ở X ngày D
    b_ := pg_temp.nv('T345B', 'nv');   -- có tên trong phiếu P1
    c_ := pg_temp.nv('T345C', 'nv');   -- không liên quan, nhưng THUỘC X theo hồ sơ + có dòng lịch NGHỈ ở X ngày D
    e_ := pg_temp.nv('T345E', 'nv');   -- không liên quan, sẽ nhận phần
    g_ := pg_temp.nv('T345G', 'nv');   -- có lịch ca ngoài chuỗi chính (FULL TIME) ở X ngày D
    h_ := pg_temp.nv('T345H', 'nv');   -- người thứ hai trong các phiếu (không đóng vai)
    q_ := pg_temp.nv('T345Q', 'ql');   -- quản lý cơ sở CHƯA được giao quán nào (thuộc X theo hồ sơ)
    qg := pg_temp.nv('T345R', 'ql');   -- quản lý cơ sở được giao X trong Bảng phân công
    kt2 := pg_temp.nv('T345K', 'nv');  -- nhân viên có quyền Kế toán cộng thêm, thuộc X theo hồ sơ (như kế toán thật)
    insert into public.accounts(system_role, auth_user_id, display_name, must_change) values ('ke_toan', gen_random_uuid(), 'Kế toán thử 345', 0) returning id into kt1;
    insert into public.accounts(system_role, auth_user_id, display_name, must_change) values ('ql_tong', gen_random_uuid(), 'QLT thử 345', 0) returning id into qlt;
    insert into public.account_perms(account_id, perm) values (kt2, 'ke_toan');
    insert into public.employee_branches(employee_id, branch_id) values (pg_temp.emp(c_), x), (pg_temp.emp(q_), x), (pg_temp.emp(kt2), x), (pg_temp.emp(e_), y);
    update public.pc_assign set accounts = accounts || qg where job = 1 and branch_id = x;
    if not found then insert into public.pc_assign(job, branch_id, accounts) values (1, x, array[qg]); end if;
    perform pg_temp.lich(pg_temp.emp(a_), x, d, s1, 'ĐÃ XẾP');
    perform pg_temp.lich(pg_temp.emp(g_), x, d, ft, 'ĐÃ XẾP');
    perform pg_temp.lich(pg_temp.emp(c_), x, d, s1, 'NGHỈ');

    -- ===== Dựng phiếu =====
    -- P1: X ngày D ca đầu, ĐANG CHỐT — 2 dòng thu chi (một dòng lương), 1 khách nợ có SĐT, 2 người có lương tiền mặt
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, rev_start, rev_end, total_revenue, pos_cash, pos_transfer, reported_transfer,
        cash_counted, opening_cash, ipos_opening, cups, pos_debt, pos_diff, opening_note, diff_note, transfer_note)
      values (x, d, s1, 'dang_chot', chu, chu, d || ' 06:45', d || ' 14:03', 34501001, 34501002, 34501003, 34501004, 34501005, 1000000, 1000000, 71, 34501006, 0,
        'MAT345 đầu ca', 'MAT345 lệch', 'MAT345 chuyển khoản') returning id into p1;
    insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (p1, 'tien_mat', -34501007, 'MAT345 mua đá', 1), (p1, 'tien_mat', -34501008, 'MAT345 ứng lương', 2);
    insert into public.shift_debts(branch_id, report_id, table_name, amount, phone, created_by, kind, grp) values (x, p1, 'MAT345 khách A', 34501006, '0900345019', chu, 'bill', 'khach');
    insert into public.shift_report_staff(report_id, employee_id, source, role, worked, time_in, time_out, cash_paid)
      values (p1, pg_temp.emp(b_), 'lich', 'Pha chế', 1, '06:31', '14:02', 34501020), (p1, pg_temp.emp(h_), 'lich', 'Chạy bàn', 1, '06:32', '14:04', 34501021);
    -- P4: X ngày D ca hai, ĐANG CHỐT (để thử ô "két ca trước" của P1 không lọt qua phiếu ca sau)
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, opening_cash, ipos_opening, open_first_count)
      values (x, d, s2, 'dang_chot', chu, chu, 34501022, 34501022, 34501023) returning id into p4;
    -- P6: Y ngày D ca đầu, ĐANG CHỐT (kế toán thử không thuộc Y: phải giữ đúng kiểu ẩn cũ của phiếu đang chốt)
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, rev_start, total_revenue, cash_counted, opening_cash, ipos_opening)
      values (y, d, s1, 'dang_chot', chu, chu, d || ' 06:45', 34504001, 34504002, 1000000, 1000000) returning id into p6;
    insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (p6, 'tien_mat', -34504003, 'MAT345 lương Y2', 1);
    insert into public.shift_debts(branch_id, report_id, table_name, amount, phone, created_by, kind, grp) values (y, p6, 'MAT345 khách Y2', 34504004, '0900345045', chu, 'bill', 'khach');
    -- Ba phiếu ĐÃ GỬI dưới đây ghi thẳng vào bảng, tạm bỏ qua các cửa "chờ kế toán" (đòi file Fabi + số ngân hàng của ca — không thuộc bài thử)
    perform set_config('session_replication_role', 'replica', true);
    -- P2: X ngày D−1 ca đầu, ĐÃ GỬI — doanh thu, 1 kết quả thiếu, thu chi, khách nợ, lương tiền mặt, 2 khoản trừ (một của C)
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, completed_by, completed_at, rev_start, rev_end, total_revenue, pos_cash, pos_transfer,
        reported_transfer, cash_counted, opening_cash, ipos_opening, cups, pos_debt, pos_diff)
      values (x, d1, s1, 'hoan_thanh', chu, chu, chu, d1 || ' 14:10:00', d1 || ' 06:45', d1 || ' 14:07', 34502001, 34502002, 34502003, 34502004, 34502005, 1000000, 1000000, 62, 34502006, 0) returning id into p2;
    insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (p2, 'chuyen_khoan', 34502007, 'MAT345 thu khác', 1), (p2, 'tien_mat', -34502008, 'MAT345 trả lương', 2);
    insert into public.shift_debts(branch_id, report_id, table_name, amount, phone, created_by, kind, grp) values (x, p2, 'MAT345 khách B', 34502006, '0900345032', chu, 'bill', 'khach');
    insert into public.shift_report_staff(report_id, employee_id, source, role, worked, time_in, time_out, cash_paid) values (p2, pg_temp.emp(h_), 'lich', 'Pha chế', 1, '06:33', '14:06', 34502033);
    insert into public.shift_shortfalls(report_id, item, employee_id, amount, created_by) values (p2, 'tien_mat', pg_temp.emp(c_), 111222, chu), (p2, 'tien_mat', pg_temp.emp(h_), 34502035, chu);
    -- P5: X ngày D−1 ca hai, ĐÃ GỬI (két đầu ca = két ca trước → ô nhận két có số của P2)
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, completed_by, completed_at, rev_start, rev_end, total_revenue, cash_counted, opening_cash, ipos_opening, cups, ql_counted)
      values (x, d1, s2, 'hoan_thanh', chu, chu, chu, d1 || ' 18:10:00', d1 || ' 14:07', d1 || ' 18:05', 34502036, 34502037, 34502005, 34502005, 40, 34502038) returning id into p5;
    insert into public.shift_report_photos(report_id, path, created_by, kind) values (p2, 'MAT345/phieu-fabi.jpg', chu, 'ipos'), (p2, 'thu345/hang.jpg', chu, 'hang');
    -- P3: Y ngày D−1 ca đầu, ĐÃ GỬI (quán mà kế toán thử KHÔNG thuộc theo hồ sơ)
    insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by, completed_by, completed_at, rev_start, rev_end, total_revenue, pos_cash, cash_counted, opening_cash, ipos_opening, cups)
      values (y, d1, s1, 'hoan_thanh', chu, chu, chu, d1 || ' 14:10:00', d1 || ' 06:45', d1 || ' 14:08', 34503001, 34503002, 34503003, 1000000, 1000000, 55) returning id into p3;
    insert into public.shift_report_moves(report_id, kind, amount, note, sort_order) values (p3, 'tien_mat', -34503007, 'MAT345 lương Y', 1), (p3, 'tien_mat', -34503008, 'MAT345 mua ly', 2);
    insert into public.shift_debts(branch_id, report_id, table_name, amount, phone, created_by, kind, grp) values (y, p3, 'MAT345 khách Y', 34503006, '0900345043', chu, 'bill', 'khach');
    insert into public.shift_report_staff(report_id, employee_id, source, role, worked, time_in, time_out, cash_paid) values (p3, pg_temp.emp(h_), 'lich', 'Pha chế', 1, '06:34', '14:09', 34503044);
    insert into public.shift_report_results(report_id, item, result, amount, reason, by_account) values (p2, 'tien_mat', 'thieu', 34502009, 'MAT345 đếm thiếu', chu), (p3, 'tien_mat', 'thieu', 34503009, 'MAT345 thiếu Y', chu);
    perform set_config('session_replication_role', 'origin', true);

    -- ===== Chụp kết quả theo luật TRƯỚC tệp 345 (đặt tạm lại hàm lọc cũ, chụp, rồi trả hàm đang có) =====
    moi := pg_get_functiondef('public.app__ca_get_loc(jsonb, public.accounts, public.shift_reports)'::regprocedure);
    execute $cu$
CREATE OR REPLACE FUNCTION public.app__ca_get_loc(o jsonb, a accounts, r shift_reports)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(a.system_role, '') in ('chu', 'ql_tong') or coalesce(public.app__stc_can(r.branch_id), false) then return o; end if;
  if a.id in (coalesce(r.created_by, -1), coalesce(r.completed_by, -1))
     or exists (select 1 from public.shift_report_parts p where p.report_id = r.id and a.id in (coalesce(p.claimed_by, -1), coalesce(p.prev_by, -1), coalesce(p.done_by, -1)))
     or exists (select 1 from jsonb_array_elements(coalesce(o -> 'staff', '[]')) s where (s ->> 'employee_id')::bigint = a.employee_id)
     or (a.system_role is distinct from 'ql' and exists (select 1 from public.employee_branches b where b.employee_id = a.employee_id and b.branch_id = r.branch_id)) then return o; end if;
  o := o || jsonb_build_object('an_bot', true,
    'shortfalls', coalesce((select jsonb_agg(s) from jsonb_array_elements(o -> 'shortfalls') s where (s ->> 'employee_id')::bigint = a.employee_id), '[]'),
    'open_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'open_debts') d), '[]'),
    'recon_debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'recon_debts') d), '[]'));
  if r.status = 'hoan_thanh' then   -- phiếu đang chốt: giữ các dòng của phiếu để không lưu đè mất
    o := o || jsonb_build_object(
      'debts', coalesce((select jsonb_agg(d || '{"phone":null}') from jsonb_array_elements(o -> 'debts') d), '[]'),
      'staff', coalesce((select jsonb_agg(s || '{"pay_cash":0,"cash_paid":0}') from jsonb_array_elements(o -> 'staff') s), '[]'),
      'moves', coalesce((select jsonb_agg(m) from jsonb_array_elements(o -> 'moves') m where coalesce(m ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
      'move_notes', coalesce((select jsonb_agg(m) from jsonb_array_elements(case when jsonb_typeof(o -> 'move_notes') = 'array' then o -> 'move_notes' else '[]' end) m where coalesce(m ->> 'note', '') || coalesce(m -> 'before' ->> 'note', '') !~* 'lương|luong|lg\M'), '[]'),
      'results', coalesce((select jsonb_object_agg(k, v || '{"reason":null}') from jsonb_each(o -> 'results') e(k, v)), '{}'));
    o := o || jsonb_build_object('rev_start', null, 'rev_end', null, 'total_revenue', null, 'pos_cash', null, 'pos_transfer', null, 'reported_transfer', null,   -- tệp 266 (a7.19): doanh thu cơ sở khác
               'pos_debt', null, 'pos_diff', null, 'ipos_opening', null, 'an_doanh_thu', true)
         || case when jsonb_typeof(o -> 'prev') = 'object' then jsonb_build_object('prev', (o -> 'prev') || '{"rev_end":null}') else '{}'::jsonb end;
  end if;
  return o;
end $function$
    $cu$;
    foreach v in array array[chu, qlt, qg, kt2] loop
      foreach ph in array array[p1, p2, p3, p4, p5, p6] loop
        truoc := truoc || jsonb_build_object(v || ':' || ph, pg_temp.ca(v, ph));
      end loop;
    end loop;
    execute moi;

    -- ===== L: hàm gốc "có ca ở quán đó ngày đó" =====
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(a_), x, d));
    perform pg_temp.dat('L1a người có lịch ở X ngày D → đúng', t = 'true', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(a_), x, d1));
    perform pg_temp.dat('L1b cùng người, X ngày D−1 (không lịch) → sai', t = 'false', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(a_), y, d));
    perform pg_temp.dat('L1c cùng người, quán khác ngày D → sai', t = 'false', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(b_), x, d));
    perform pg_temp.dat('L2a người có tên trong phiếu X ngày D → đúng', t = 'true', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(b_), x, d1));
    perform pg_temp.dat('L2b cùng người, X ngày D−1 → sai', t = 'false', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(g_), x, d));
    perform pg_temp.dat('L3 lịch ca ngoài chuỗi chính (' || ft || ') ở X ngày D → đúng', t = 'true', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(c_), x, d));
    perform pg_temp.dat('L4 thuộc X theo hồ sơ + dòng lịch NGHỈ, không có ca → sai', t = 'false', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(chu), x, d));
    perform pg_temp.dat('L5 người mở phiếu (created_by) của X ngày D → đúng', t = 'true', t);
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(a_), x, '2026-02-30')) || ' / ' || pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, null)', pg_temp.tk(a_), x))
      || ' / ' || pg_temp.hoi(format('public.app__nv_ca_ngay(%s, null, %L)', pg_temp.tk(a_), d)) || ' / ' || pg_temp.hoi(format('public.app__nv_ca_ngay(null::public.accounts, %s, %L)', x, d));
    perform pg_temp.dat('L6 ngày sai / thiếu ngày / thiếu quán / không có tài khoản → sai, không lỗi', t = 'false / false / false / false', t);
    t := pg_temp.hoi($q$ (select count(*) from information_schema.routine_privileges where routine_schema = 'public' and routine_name in ('app__nv_ca_ngay', 'app__xem_tien_quan') and grantee in ('PUBLIC', 'anon', 'authenticated'))
                         || '/' || (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('app__nv_ca_ngay', 'app__xem_tien_quan')) $q$);
    perform pg_temp.dat('L7 hai hàm nội bộ mới: có đủ 2 hàm, web không gọi được', t = '0/2', t);

    -- ===== X: hàm "được xem tiền của quán ngày đó" theo từng vai =====
    perform pg_temp.vai_id(chu); t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', y, d1));
    perform pg_temp.vai_id(qlt); t := t || ' ' || pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', y, d1));
    perform pg_temp.dat('X1 Chủ, Quản lý tổng → đúng ở mọi quán', t = 'true true', t);
    perform pg_temp.vai_id(qg); t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d1)) || ' ' || pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', y, d1));
    perform pg_temp.dat('X2 quản lý được giao X → đúng ở X, sai ở quán khác', t = 'true false', t);
    perform pg_temp.vai_id(q_); t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d));
    perform pg_temp.dat('X3 quản lý chưa được giao (dù thuộc X theo hồ sơ) → sai', t = 'false', t);
    perform pg_temp.vai_id(kt1); t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', y, d1));
    perform pg_temp.vai_id(kt2); t := t || ' ' || pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', y, d1));
    perform pg_temp.dat('X4 vai Kế toán, nhân viên có quyền Kế toán cộng thêm → đúng', t = 'true true', t);
    perform pg_temp.vai_id(c_); t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d));
    perform pg_temp.vai_id(a_); t := t || ' ' || pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d)) || ' ' || pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d1));
    perform pg_temp.dat('X5 nhân viên: không ca → sai; có lịch → đúng ngày đó, sai ngày khác', t = 'false true false', t);
    perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, false);
    t := pg_temp.hoi(format('public.app__xem_tien_quan(%s, %L)', x, d));
    perform pg_temp.dat('X6 mã đăng nhập không khớp tài khoản nào → sai', t = 'false', t);

    -- ===== O: danh sách ca theo ngày (app_ca_overview) =====
    o := pg_temp.ov(c_, d1); r := pg_temp.dong(o, x, s1);
    perform pg_temp.dat('O1 nhân viên không ca xem ngày D−1: quán X bị ẩn 4 ô tiền, vẫn thấy trạng thái',
      (r ->> 'xem_tien')::boolean is false and jsonb_typeof(r -> 'revenue') = 'null' and jsonb_typeof(r -> 'cups') = 'null' and jsonb_typeof(r -> 'short_total') = 'null'
      and jsonb_typeof(r -> 'over_total') = 'null' and r ->> 'status' = 'hoan_thanh' and (r ->> 'report_id')::bigint = p2 and pg_temp.lo(o) is null, coalesce(pg_temp.lo(o), r::text));
    o := pg_temp.ov(chu, d1); r := pg_temp.dong(o, x, s1);
    perform pg_temp.dat('O2 Chủ: xem_tien đúng, có doanh thu, số cốc, tiền thiếu',
      (r ->> 'xem_tien')::boolean and (r ->> 'revenue')::bigint = 34502001 and (r ->> 'cups')::int = 62 and (r ->> 'short_total')::bigint = 34502009, r::text);
    o := pg_temp.ov(q_, d1); r := pg_temp.dong(o, x, s1);
    perform pg_temp.dat('O3 quản lý chưa được giao: như nhân viên không ca',
      (r ->> 'xem_tien')::boolean is false and jsonb_typeof(r -> 'revenue') = 'null' and jsonb_typeof(r -> 'short_total') = 'null' and r ->> 'status' = 'hoan_thanh' and pg_temp.lo(o) is null, coalesce(pg_temp.lo(o), r::text));
    o := pg_temp.ov(kt2, d1); r := pg_temp.dong(o, x, s1); o2 := pg_temp.ov(kt1, d1);
    perform pg_temp.dat('O4 kế toán (nhân viên + quyền Kế toán): thấy doanh thu như Chủ; vai Kế toán vẫn không vào được Chốt ca như trước',
      (r ->> 'revenue')::bigint = 34502001 and (r ->> 'short_total')::bigint = 34502009 and (pg_temp.dong(o, y, s1) ->> 'revenue')::bigint = 34503001
      and coalesce((r ->> 'xem_tien')::boolean, true) and o2 ->> 'loi' like '%không có quyền%', r::text || ' | ' || left(o2::text, 200));
    o := pg_temp.ov(a_, d); o2 := pg_temp.ov(a_, d1);
    perform pg_temp.dat('O5 người có lịch X ngày D: ngày D thấy, ngày D−1 ẩn; quán khác ẩn',
      (pg_temp.dong(o, x, s1) ->> 'xem_tien')::boolean and (pg_temp.dong(o, x, s2) ->> 'xem_tien')::boolean and (pg_temp.dong(o, y, s1) ->> 'xem_tien')::boolean is false
      and (pg_temp.dong(o2, x, s1) ->> 'xem_tien')::boolean is false and pg_temp.lo(o2) is null, pg_temp.dong(o, x, s1)::text || ' | ' || pg_temp.dong(o2, x, s1)::text);
    o := pg_temp.ov(qg, d1);
    perform pg_temp.dat('O6 quản lý được giao X: X thấy đủ, quán khác ẩn',
      (pg_temp.dong(o, x, s1) ->> 'revenue')::bigint = 34502001 and (pg_temp.dong(o, x, s1) ->> 'short_total')::bigint = 34502009
      and (pg_temp.dong(o, y, s1) ->> 'xem_tien')::boolean is false and jsonb_typeof(pg_temp.dong(o, y, s1) -> 'revenue') = 'null', pg_temp.dong(o, x, s1)::text || ' | ' || pg_temp.dong(o, y, s1)::text);

    -- ===== G: phiếu ca (app_ca_get) =====
    o := pg_temp.ca(chu, p4); o2 := pg_temp.ca(chu, p5); r := pg_temp.ca(chu, p2);
    perform pg_temp.dat('G0 đối chứng — bản của Chủ CÓ các số bí mật (két ca trước, nhận két, số đếm lần đầu, quản lý đếm, ảnh phiếu Fabi) nên máy soi lọt là soi thật',
      (o -> 'prev' ->> 'cash_counted')::bigint = 34501005 and (o ->> 'open_first_count')::bigint = 34501023 and (o2 -> 'cash_hand' ->> 'prev_cash')::bigint = 34502005
      and (o2 ->> 'ql_counted')::bigint = 34502038 and jsonb_array_length(r -> 'photos') = 2 and pg_temp.lo(r) is not null and pg_temp.lo(pg_temp.ca(chu, p1)) is not null
      and pg_temp.an_du(pg_temp.ca(chu, p1)) = 'không có an_tien', left(o2 -> 'cash_hand' #>> '{}', 200));
    o := pg_temp.ca(c_, p1);
    perform pg_temp.dat('G1 nhân viên không ca mở phiếu ĐANG CHỐT: ẩn hết phần tiền, còn đủ 2 tên',
      pg_temp.an_du(o) is null and jsonb_array_length(o -> 'staff') = 2 and o ->> 'status' = 'dang_chot', pg_temp.an_du(o));
    o := pg_temp.ca(c_, p4);
    perform pg_temp.dat('G1b cùng người mở phiếu ca sau cùng ngày: ẩn, số két ca trước không lọt', pg_temp.an_du(o) is null and jsonb_typeof(o -> 'prev' -> 'cash_counted') = 'null', pg_temp.an_du(o));
    o := pg_temp.ca(b_, p1);
    perform pg_temp.dat('G2 người có tên trong phiếu: thấy đủ (2 dòng thu chi, SĐT khách nợ, doanh thu)',
      not (o ? 'an_tien') and jsonb_array_length(o -> 'moves') = 2 and o -> 'debts' -> 0 ->> 'phone' = '0900345019' and (o ->> 'total_revenue')::bigint = 34501001, left(o::text, 300));
    o := pg_temp.ca(b_, p4); o2 := pg_temp.ca(b_, p2);
    perform pg_temp.dat('G2b cùng người: phiếu ca khác cùng quán cùng ngày thấy đủ; phiếu ngày hôm trước (không ca) ẩn',
      not (o ? 'an_tien') and (o -> 'prev' ->> 'cash_counted')::bigint = 34501005 and pg_temp.an_du(o2) is null, coalesce(pg_temp.an_du(o2), left(o::text, 300)));
    o := pg_temp.ca(a_, p1); o2 := pg_temp.ca(g_, p1);
    perform pg_temp.dat('G3 người có lịch (chưa có tên trong phiếu), kể cả lịch ca ngoài chuỗi chính: thấy đủ',
      not (o ? 'an_tien') and jsonb_array_length(o -> 'moves') = 2 and not (o2 ? 'an_tien') and jsonb_array_length(o2 -> 'moves') = 2, left(o::text, 200) || ' | ' || left(o2::text, 200));
    o := pg_temp.ca(c_, p2); o2 := pg_temp.ca(c_, p5);
    perform pg_temp.dat('G4 nhân viên không ca mở phiếu ĐÃ GỬI: ẩn như G1; khoản trừ chỉ còn của chính mình',
      pg_temp.an_du(o) is null and pg_temp.an_du(o2) is null and jsonb_array_length(o -> 'shortfalls') = 1 and (o -> 'shortfalls' -> 0 ->> 'amount')::bigint = 111222 and o2 -> 'cash_hand' = 'null'::jsonb
      and jsonb_array_length(o -> 'photos') = 1 and o -> 'photos' -> 0 ->> 'kind' = 'hang',
      coalesce(pg_temp.an_du(o), pg_temp.an_du(o2), (o -> 'shortfalls')::text || (o -> 'photos')::text));
    o := pg_temp.ca(q_, p1); o2 := pg_temp.ca(q_, p2);
    perform pg_temp.dat('G5 quản lý chưa được giao mở phiếu đang chốt / đã gửi: ẩn', pg_temp.an_du(o) is null and pg_temp.an_du(o2) is null, coalesce(pg_temp.an_du(o), pg_temp.an_du(o2)));
    t := null;
    foreach v in array array[chu, qlt, qg, kt2] loop
      foreach ph in array array[p1, p2, p3, p4, p5, p6] loop
        if v = qg and ph in (p3, p6) then continue; end if;   -- quản lý được giao X mở phiếu quán Y: xét riêng ở G9
        if pg_temp.ca(v, ph) is distinct from truoc -> (v || ':' || ph) then t := coalesce(t || ', ', '') || 'vai ' || v || ' phiếu ' || ph; end if;
      end loop;
    end loop;
    perform pg_temp.dat('G6 Chủ, Quản lý tổng, quản lý được giao (phiếu quán mình), kế toán: 6 phiếu (đang chốt + đã gửi, 2 quán) GIỐNG HỆT trước tệp 345', t is null, t);
    o := pg_temp.ca(kt2, p2); o2 := pg_temp.ca(kt2, p3); r := pg_temp.ca(kt2, p6);
    perform pg_temp.dat('G7 kế toán: quán mình thuộc thấy đủ; quán khác vẫn ẩn bớt kiểu cũ (không phải an_tien), phiếu đang chốt quán khác còn đủ dòng',
      not (o ? 'an_bot') and (o ->> 'total_revenue')::bigint = 34502001 and jsonb_array_length(o -> 'moves') = 2
      and (o2 ->> 'an_bot')::boolean and not (o2 ? 'an_tien') and jsonb_array_length(o2 -> 'moves') = 1 and o2 -> 'debts' -> 0 ->> 'table_name' = 'MAT345 khách Y'
      and (r ->> 'an_bot')::boolean and not (r ? 'an_tien') and jsonb_array_length(r -> 'moves') = 1 and (r ->> 'total_revenue')::bigint = 34504001, left(o2::text, 300));
    o := pg_temp.ca(kt1, p2);
    perform pg_temp.dat('G8 vai Kế toán vẫn không mở được phiếu ca (như trước)', o ->> 'loi' like '%không có quyền%', left(o::text, 200));
    o := pg_temp.ca(qg, p3); o2 := pg_temp.ca(qg, p6);
    perform pg_temp.dat('G9 quản lý được giao X mở phiếu quán Y (đã gửi / đang chốt): ẩn', pg_temp.an_du(o) is null and pg_temp.an_du(o2) is null, coalesce(pg_temp.an_du(o), pg_temp.an_du(o2)));
    o := pg_temp.ca(e_, p3);
    perform pg_temp.dat('G10 nhân viên thuộc Y theo hồ sơ, không ca: phiếu Y cũng ẩn', pg_temp.an_du(o) is null, pg_temp.an_du(o));

    -- ===== D: chuỗi lưu đè — người ngoài mở phiếu đang chốt → nhận phần → đọc lại → lưu =====
    c0 := pg_temp.chup(p1);
    o := pg_temp.ca(e_, p1);
    perform pg_temp.dat('D1 người đi hỗ trợ (không lịch, chưa có tên) mở phiếu đang chốt: bị ẩn', pg_temp.an_du(o) is null, pg_temp.an_du(o));
    r := public.app_ca_save(p1, pg_temp.goi_luu(o));   -- chưa nhận phần mà gửi Lưu từ bản đã ẩn
    perform pg_temp.dat('D0 chưa nhận phần mà gọi Lưu bằng bản đã ẩn: máy chủ bỏ qua, CSDL không đổi', (r ->> 'skipped')::boolean and pg_temp.chup(p1) = c0, r::text);
    perform public.app_ca_part_claim(p1, 'tien', true); perform public.app_ca_part_claim(p1, 'nhan_su', true);
    o := pg_temp.ca(e_, p1);
    perform pg_temp.dat('D2 nhận phần Tiền + Nhân sự rồi mở lại: thấy đủ, hết an_tien',
      not (o ? 'an_tien') and not (o ? 'an_bot') and jsonb_array_length(o -> 'moves') = 2 and o -> 'debts' -> 0 ->> 'phone' = '0900345019' and (o ->> 'cash_counted')::bigint = 34501005
      and (select count(*) from jsonb_array_elements(o -> 'staff') s where (s ->> 'cash_paid')::bigint > 0 and s ->> 'time_in' is not null) = 2, left(o::text, 300));
    perform pg_temp.vai_id(e_);
    begin r := public.app_ca_save(p1, pg_temp.goi_luu(o)); t := null; exception when others then t := sqlerrm; end;
    perform pg_temp.dat('D3 lưu đúng nội dung vừa đọc: không lỗi, không bị bỏ qua', t is null and not coalesce((r ->> 'skipped')::boolean, false), coalesce(t, r::text));
    c1 := pg_temp.chup(p1);
    select count(*) into n from public.shift_report_moves where report_id = p1;
    perform pg_temp.dat('D4 sau lưu: 2 dòng thu chi, 1 khách nợ còn SĐT, 2 người còn lương tiền mặt — mọi dòng của phiếu trong CSDL y như trước',
      c1 = c0 and n = 2 and (select count(*) from public.shift_debts where report_id = p1 and phone = '0900345019') = 1
      and (select count(*) from public.shift_report_staff where report_id = p1 and cash_paid > 0 and time_in is not null) = 2,
      (select string_agg(k, ', ') from jsonb_object_keys(c0) k where c0 -> k is distinct from c1 -> k));
    t := pg_temp.hoi(format('public.app__nv_ca_ngay(%s, %s, %L)', pg_temp.tk(e_), x, d));
    o := pg_temp.ca(e_, p4);
    perform pg_temp.dat('D5 người vừa nhận phần = người có ca ở X ngày D (phiếu ca khác cùng ngày cũng thấy)', t = 'true' and not (o ? 'an_tien'), t);

    -- ===== W: khách nợ theo ngày / tuần (app_ca_debt_week) =====
    o := pg_temp.dw(c_, x, d, d);
    perform pg_temp.dat('W1 nhân viên không ca: không có dòng nào', o = '[]'::jsonb, left(o::text, 200));
    o := pg_temp.dw(b_, x, d, d);
    perform pg_temp.dat('W2 người có tên trong phiếu ngày D: có khách nợ của P1', jsonb_array_length(o) = 1 and (o -> 0 ->> 'report_id')::bigint = p1 and o -> 0 -> 'tao' -> 0 ->> 'name' = 'MAT345 khách A', left(o::text, 200));
    o := pg_temp.dw(chu, x, d1, d); o2 := pg_temp.dw(kt2, x, d1, d);
    perform pg_temp.dat('W3 Chủ, kế toán: đủ 2 phiếu của 2 ngày, giống nhau', jsonb_array_length(o) = 2 and o = o2, left(o2::text, 200));
    o := pg_temp.dw(b_, x, d1, d);
    perform pg_temp.dat('W4 người chỉ có ca ngày D hỏi cả 2 ngày: chỉ được ngày D', jsonb_array_length(o) = 1 and (o -> 0 ->> 'report_id')::bigint = p1 and o::text !~ 'khách B|3450200', left(o::text, 200));
    o := pg_temp.dw(qg, x, d1, d); o2 := pg_temp.dw(qg, y, d1, d);
    perform pg_temp.dat('W5 quản lý được giao X: X đủ 2 phiếu, quán khác không có', jsonb_array_length(o) = 2 and o2 = '[]'::jsonb, left(o2::text, 200));
    o := pg_temp.dw(q_, x, d1, d);
    perform pg_temp.dat('W6 quản lý chưa được giao: không có dòng nào', o = '[]'::jsonb, left(o::text, 200));

    raise exception 'HOANTAC';
  exception when others then if sqlerrm <> 'HOANTAC' then raise notice 'HỎNG lỗi giữa chừng — %', sqlerrm; end if; end;
end $$;
