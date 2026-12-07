-- Bài thử tệp 287_ghi_ro_ca.sql — chạy trên máy chủ thật, TỰ HOÀN TÁC (không lưu gì):
--   ~/Milano_tien_ich/thu_sql.sh supabase/287_ghi_ro_ca.sql kiem_tra/ghi_ro_ca_287_thu.sql
-- Mỗi dòng in "ĐẠT …" hoặc "HỎNG …". Nợ 74 / 83 / 84 (LHP) là 3 khoản anh Tiến đã xem 07/12: tiền ra trong ca nhưng trước đây ghi "quản lý ghi".
-- Khoản giả 9999xxxx dựng trong lượt thử để thử các liên kết chưa có trên máy thật (split_from, rest_of, gap_report); hoàn tác cùng lượt.
declare
  chk text;
  t_ac bigint;
  m jsonb; it jsonb; ex text;
begin
  -- 1. hàm dùng chung
  o := o || ' | ' || case when public.app__ca_ten(202) = 'Ca Chiều 14/11' then 'ĐẠT' else 'HỎNG' end || ' ca_ten(202)=' || coalesce(public.app__ca_ten(202), 'null');
  o := o || ' | ' || case when public.app__ca_ten(null) is null then 'ĐẠT' else 'HỎNG' end || ' ca_ten(null) là null';
  o := o || ' | ' || case when public.app__gio('2026-11-14 17:48:09') = '17:48 14/11' then 'ĐẠT' else 'HỎNG' end || ' gio=' || coalesce(public.app__gio('2026-11-14 17:48:09'), 'null');
  o := o || ' | ' || case when public.app__gio(null) is null then 'ĐẠT' else 'HỎNG' end || ' gio(null) là null';
  o := o || ' | ' || case when public.app__ai_ghi(null) = 'Web tự ghi' then 'ĐẠT' else 'HỎNG' end || ' ai_ghi(null)=' || coalesce(public.app__ai_ghi(null), 'null');
  for chk, t_ac in select r, (select a.id from public.accounts a where a.system_role = r order by a.id limit 1) from unnest(array['chu', 'ql_tong', 'ql', 'nv']) r loop
    o := o || ' | ' || case when public.app__ai_ghi(t_ac) = (case chk when 'chu' then 'Chủ ghi (' when 'nv' then 'Nhân viên ghi (' else 'Quản lý ghi (' end) || public.app__acc_name(t_ac) || ')'
                            then 'ĐẠT' else 'HỎNG' end || ' ai_ghi ' || chk || '=' || coalesce(public.app__ai_ghi(t_ac), 'null');
  end loop;

  -- 2. nơi của khoản nợ
  o := o || ' | ' || case when public.app__no_noi(83) ->> 'noi' = 'Ca Chiều 14/11' and (public.app__no_noi(83) ->> 'noi_ca')::bigint = 202 then 'ĐẠT' else 'HỎNG' end || ' nợ 83 (thành nợ cũ)=' || coalesce(public.app__no_noi(83)::text, 'null');
  o := o || ' | ' || case when public.app__no_noi(84) ->> 'noi' = 'Ca Sáng 12/11' and (public.app__no_noi(84) ->> 'noi_ca')::bigint = 45 then 'ĐẠT' else 'HỎNG' end || ' nợ 84=' || coalesce(public.app__no_noi(84) ->> 'noi', 'null');
  o := o || ' | ' || case when public.app__no_noi(74) ->> 'noi' = 'Ca Tối 03/11' and (public.app__no_noi(74) ->> 'noi_ca')::bigint = 57 then 'ĐẠT' else 'HỎNG' end || ' nợ 74 (cho vay cũ gắn ca)=' || coalesce(public.app__no_noi(74) ->> 'noi', 'null');
  o := o || ' | ' || case when public.app__no_noi(68) ->> 'noi' = 'Ngoài ca 02/11' and public.app__no_noi(68) ->> 'noi_ca' is null then 'ĐẠT' else 'HỎNG' end || ' nợ 68 (cho vay cũ ngoài ca)=' || coalesce(public.app__no_noi(68) ->> 'noi', 'null');
  o := o || ' | ' || case when public.app__no_noi(340) ->> 'noi' = 'Ngoài ca 03/11' then 'ĐẠT' else 'HỎNG' end || ' nợ 340 (ghi tay từ quỹ)=' || coalesce(public.app__no_noi(340) ->> 'noi', 'null');
  o := o || ' | ' || case when public.app__no_noi(83) ->> 'ai' = public.app__ai_ghi(1) and public.app__no_noi(83) ->> 'luc' = '2026-11-14 00:12' and public.app__no_noi(83) ->> 'luc_kieu' = 'ghi'
                          then 'ĐẠT' else 'HỎNG' end || ' nợ 83 ai/luc=' || coalesce(public.app__no_noi(83) ->> 'ai', 'null') || ' ' || coalesce(public.app__no_noi(83) ->> 'luc', 'null');
  -- khoản ghi ở phiếu ca: nơi = đúng ca của phiếu (kiểm cả bảng)
  select count(*)::text into chk from public.shift_debts d join public.shift_reports r on r.id = d.report_id
   where (public.app__no_noi(d.id) ->> 'noi_ca')::bigint is distinct from d.report_id or public.app__no_noi(d.id) ->> 'noi' is distinct from public.app__ca_ten(d.report_id);
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' nợ ghi ở phiếu ca lệch nơi: ' || chk;
  select count(*)::text into chk from public.shift_debts d where public.app__no_noi(d.id) ->> 'noi' is null;
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' nợ không có nơi: ' || chk;

  -- 3. liên kết chưa có trên máy thật: dựng khoản giả trong lượt thử
  insert into public.shift_debts(id, branch_id, table_name, amount, kind, report_id, created_by) values (99990001, 1, 'Thử gốc', 10000, 'muon', null, 1);
  update public.shift_debts set mv_report = 202 where id = 99990001;   -- gốc là khoản "Thành nợ" cũ của ca 202 (không ghi thẳng vào phiếu ca đã Hoàn thành)
  insert into public.shift_debts(id, branch_id, table_name, amount, kind, created_by) values (99990002, 1, 'Thử tách', 5000, 'muon', 1);
  update public.shift_debts set split_from = 99990001 where id = 99990002;   -- cửa chặn tách nợ chỉ chặn lúc thêm
  insert into public.shift_debts(id, branch_id, table_name, amount, kind, rest_of, created_by) values (99990003, 1, 'Thử còn lại', 5000, 'muon', 99990002, 1);
  insert into public.shift_debts(id, branch_id, table_name, amount, kind, gap_report, created_by) values (99990004, 1, 'Thử lệch', 5000, 'muon', 45, 1);
  o := o || ' | ' || case when (public.app__no_noi(99990002) ->> 'noi_ca')::bigint = 202 then 'ĐẠT' else 'HỎNG' end || ' tách (split_from) về ca gốc: ' || coalesce(public.app__no_noi(99990002) ->> 'noi', 'null');
  o := o || ' | ' || case when (public.app__no_noi(99990003) ->> 'noi_ca')::bigint = 202 then 'ĐẠT' else 'HỎNG' end || ' còn lại (rest_of → split_from) về ca gốc: ' || coalesce(public.app__no_noi(99990003) ->> 'noi', 'null');
  o := o || ' | ' || case when (public.app__no_noi(99990004) ->> 'noi_ca')::bigint = 45 then 'ĐẠT' else 'HỎNG' end || ' xử lý lệch (gap_report): ' || coalesce(public.app__no_noi(99990004) ->> 'noi', 'null');
  update public.shift_debts set created_by = null where id = 99990004;
  o := o || ' | ' || case when public.app__no_noi(99990004) ->> 'ai' = 'Web tự ghi' then 'ĐẠT' else 'HỎNG' end || ' người tạo trống → Web tự ghi';
  -- 4. Sổ thu chi tháng (app_stc_month): mỗi khoản có dòng dưới (đóng vai Chủ, LHP tháng 11)
  perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = 1), 'role', 'authenticated')::text, true);
  m := public.app_stc_month(1, '2026-11');
  select count(*)::text into chk from jsonb_array_elements(m -> 'items') x where coalesce(x ->> 'noi', '') = '' or not (x ? 'ai') or not (x ? 'luc');
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' sổ tháng: khoản thiếu noi/ai/luc: ' || chk;
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' like 'm:202:%' and lower(x ->> 'title') like 'mua sting%';
  ex := public.app__ai_ghi((select coalesce(completed_by, created_by) from public.shift_reports where id = 202));
  o := o || ' | ' || case when it ->> 'noi' = 'Ca Chiều 14/11' and (it ->> 'noi_ca')::bigint = 202 and it ->> 'luc_kieu' = 'gui_phieu' and it ->> 'ai' = ex
                            and it ->> 'luc' = (select left(coalesce(completed_at, created_at), 16) from public.shift_reports where id = 202)
                          then 'ĐẠT' else 'HỎNG' end || ' dòng phiếu ca NV ghi: ' || coalesce(it ->> 'noi', '-') || ' · ' || coalesce(it ->> 'luc_kieu', '-') || ' ' || coalesce(it ->> 'luc', '-');
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' = 'e:452';
  o := o || ' | ' || case when it ->> 'noi' = 'Ngoài ca 10/11' and it ->> 'noi_ca' is null and it ->> 'ai' = (select public.app__ai_ghi(created_by) from public.fin_entries where id = 452)
                            and it ->> 'luc' = (select left(created_at, 16) from public.fin_entries where id = 452) and it ->> 'luc_kieu' = 'ghi'
                          then 'ĐẠT' else 'HỎNG' end || ' khoản ngoài ca e:452: ' || coalesce(it ->> 'noi', '-') || ' · ' || coalesce(it ->> 'luc', '-');
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' = 'e:23';
  o := o || ' | ' || case when (it ->> 'noi_ca')::bigint = (select report_id from public.shift_bank_outs where fin_entry_id = 23 limit 1) and it ->> 'ca_id' is null and it ->> 'noi' like 'Ca Sáng 05/11'
                          then 'ĐẠT' else 'HỎNG' end || ' phiếu chi CK của ca e:23: ' || coalesce(it ->> 'noi', '-') || ' ca_id=' || coalesce(it ->> 'ca_id', 'null');
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' like 'f:%' limit 1;
  o := o || ' | ' || case when it ->> 'ai' = 'Web tự ghi' and it ->> 'luc' is null and it ->> 'noi' like 'Ca %' then 'ĐẠT' else 'HỎNG' end || ' doanh thu: ' || coalesce(it ->> 'noi', '-') || ' · ' || coalesce(it ->> 'ai', '-');
  select x into it from jsonb_array_elements(m -> 'open_debts') x where x ->> 'id' = 'd:83';
  o := o || ' | ' || case when it ->> 'noi' = 'Ca Chiều 14/11' and (it ->> 'noi_ca')::bigint = 202 and it ->> 'from' = 'quản lý ghi' then 'ĐẠT' else 'HỎNG' end || ' ô Người nợ nợ 83: ' || coalesce(it ->> 'noi', '-') || ' (from giữ nguyên: ' || coalesce(it ->> 'from', '-') || ')';
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' = 'w:46';
  o := o || ' | ' || case when it ->> 'noi' = coalesce(public.app__ca_ten((select report_id from public.fund_withdrawals where id = 46)), 'Ngoài ca 30/11') then 'ĐẠT' else 'HỎNG' end || ' phiếu rút w:46: ' || coalesce(it ->> 'noi', '-');
  select x into it from jsonb_array_elements(m -> 'items') x where x ->> 'id' like 't:%' limit 1;
  o := o || ' | ' || case when it ->> 'noi' like 'Ngoài ca %' and it ->> 'ai' not like 'Web%' then 'ĐẠT' else 'HỎNG' end || ' luân chuyển quỹ: ' || coalesce(it ->> 'noi', '-') || ' · ' || coalesce(it ->> 'ai', '-');
  select count(*)::text into chk from jsonb_array_elements(m -> 'items') x where (x ->> 'void')::boolean and coalesce(x ->> 'noi', '') = '';
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' khoản đã xoá thiếu nơi: ' || chk;
  select count(*)::text into chk from jsonb_array_elements(m -> 'items') x where x ->> 'id' like 'm:216:%' and lower(x ->> 'title') like 'sting%' and x ->> 'ai' like 'Quản lý ghi (%), đổi thành luân chuyển';
  o := o || ' | ' || case when chk = '2' then 'ĐẠT' else 'HỎNG' end || ' luân chuyển do quản lý đổi (ca 15/11, 2 vế): ' || chk;
  -- 5. các hàm đọc nợ khác (bước 3)
  m := public.app_cn_book(1);
  select x into it from jsonb_array_elements(m -> 'rows') x where (x ->> 'id')::bigint = 83;
  o := o || ' | ' || case when it ->> 'noi' = 'Ca Chiều 14/11' and (it ->> 'noi_ca')::bigint = 202 then 'ĐẠT' else 'HỎNG' end || ' Công nợ nợ 83: ' || coalesce(it ->> 'noi', '-');
  select count(*)::text into chk from jsonb_array_elements(m -> 'rows') x where coalesce(x ->> 'noi', '') = '' or ((x ->> 'closed')::boolean and coalesce(x ->> 'thu_noi', '') = '');
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' Công nợ dòng thiếu noi / thu_noi: ' || chk;
  select x into it from jsonb_array_elements(m -> 'rows') x join public.shift_debts d on d.id = (x ->> 'id')::bigint where d.closed_at is not null and d.closed_report_id is not null limit 1;
  o := o || ' | ' || case when it ->> 'thu_noi' = public.app__ca_ten((select closed_report_id from public.shift_debts where id = (it ->> 'id')::bigint)) then 'ĐẠT' else 'HỎNG' end || ' thu nợ trong ca: ' || coalesce(it ->> 'thu_noi', '-');
  select x into it from jsonb_array_elements(m -> 'rows') x join public.shift_debts d on d.id = (x ->> 'id')::bigint where d.closed_at is not null and d.closed_report_id is null limit 1;
  o := o || ' | ' || case when it ->> 'thu_noi' like 'Ngoài ca %' and it ->> 'thu_ai' is not null then 'ĐẠT' else 'HỎNG' end || ' thu nợ ngoài ca: ' || coalesce(it ->> 'thu_noi', '-');
  m := public.app_ca_get(216);
  select x into it from jsonb_array_elements(m -> 'open_debts') x where (x ->> 'id')::bigint = 83;
  o := o || ' | ' || case when it ->> 'noi' = 'Ca Chiều 14/11' then 'ĐẠT' else 'HỎNG' end || ' phiếu ca 15/11 thấy nợ 83: ' || coalesce(it ->> 'noi', '-');
  select count(*)::text into chk from jsonb_array_elements(m -> 'debts') x where coalesce(x ->> 'noi', '') <> 'Ca Chiều 15/11';
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' nợ ghi ở phiếu ca 15/11 sai nơi: ' || chk;
  m := public.app_ca_debt_week(1, '2026-11-01', '2026-11-30');
  select count(*)::text into chk from jsonb_array_elements(m) w, jsonb_array_elements(w -> 'thu') x where coalesce(x ->> 'noi', '') = '';
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' lịch Chốt ca: thu nợ thiếu nơi: ' || chk;
  select count(*)::text into chk from jsonb_array_elements(m) w, jsonb_array_elements(w -> 'tao') x where coalesce(x ->> 'noi', '') = '';
  o := o || ' | ' || case when chk = '0' then 'ĐẠT' else 'HỎNG' end || ' lịch Chốt ca: nợ mới thiếu nơi: ' || chk;
  -- 6. Chốt tháng: danh sách nợ của app_fin_tien_xem (khung Khách nợ / Nợ nội bộ)
  m := public.app_fin_tien_xem(1, '2026-11');
  select x into it from jsonb_array_elements(m -> 'no') x where (x ->> 'id')::bigint = 83;
  o := o || ' | ' || case when it ->> 'noi' = 'Ca Chiều 14/11' and (it ->> 'noi_ca')::bigint = 202 and it ->> 'ai' is not null then 'ĐẠT' else 'HỎNG' end || ' Chốt tháng nợ 83: ' || coalesce(it ->> 'noi', '-');
  select count(*)::text into chk from jsonb_array_elements(m -> 'no') x where coalesce(x ->> 'noi', '') = '' or (x ->> 'closed_at' is not null and coalesce(x ->> 'thu_noi', '') = '' and x ->> 'collect_kind' in ('tien_mat', 'chuyen_khoan'));
  o := o || ' | ' || case when chk = '0' and jsonb_array_length(m -> 'no') > 0 then 'ĐẠT' else 'HỎNG' end || ' Chốt tháng dòng nợ thiếu noi / thu_noi: ' || chk || '/' || jsonb_array_length(m -> 'no');
end;
