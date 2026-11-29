-- Bài thử cho supabase/217_so_du_dau_ca_sau_mo_lai.sql (anh Tiến chốt 29/11/2026): số dư cuối ca trước đổi → ca sau ĐÃ HOÀN THÀNH
-- phải được web tự mở lại (bỏ dấu Hoàn thành), số dư đầu đổi theo, chuỗi số dư không còn lệch. REPORT>> tự hoàn tác.
-- Chạy trên máy chủ (sau khi đã có tệp 217): tự tìm một cặp ca liền nhau, ca sau đã Hoàn thành, tháng chưa chốt; không có thì báo "bỏ qua".
do $$
declare p record; rep text := ''; o1 bigint; d1 boolean; n int;
begin
  select a.report_id prev_id, b.report_id next_id, a.account_id acc, b.opening into p
    from public.bank_account_balances a
    join public.shift_reports ra on ra.id = a.report_id
    join public.bank_account_balances b on b.account_id = a.account_id and not b.opening_manual and b.opening = a.closing
    join public.shift_reports rb on rb.id = b.report_id and rb.branch_id = ra.branch_id and rb.work_date = ra.work_date
         and array_position(public.app__shifts(), rb.shift) = array_position(public.app__shifts(), ra.shift) + 1
   where exists (select 1 from public.stc_ca_done d where d.report_id = b.report_id)
     and exists (select 1 from public.shift_report_results s where s.report_id = b.report_id and s.item = 'chuyen_khoan')
     and not exists (select 1 from public.shift_shortfalls f where f.report_id = b.report_id and f.item = 'chuyen_khoan')
     and not public.app__fin_locked(rb.branch_id, rb.work_date)
   order by ra.work_date desc limit 1;
  if p.next_id is null then raise exception 'REPORT>> bỏ qua: không có cặp ca phù hợp để thử'; end if;

  update public.bank_account_balances set closing = closing + 1000 where report_id = p.prev_id and account_id = p.acc;
  select opening into o1 from public.bank_account_balances where report_id = p.next_id and account_id = p.acc;
  d1 := exists (select 1 from public.stc_ca_done d where d.report_id = p.next_id);
  rep := rep || E'\n1. số dư đầu ca sau đổi theo (+1000): ' || case when o1 = p.opening + 1000 then 'ĐẠT' else 'HỎNG ' || o1 end;
  rep := rep || E'\n2. ca sau bị bỏ dấu Hoàn thành: ' || case when not d1 then 'ĐẠT' else 'HỎNG' end;
  select count(*) into n from public.shift_recon_log where report_id = p.next_id and action = 'mo_lai_muc' and field = 'chuyen_khoan' and reason like 'Số dư cuối ca trước đổi%';
  rep := rep || E'\n3. có ghi lịch sử mở lại Chuyển khoản: ' || case when n >= 1 then 'ĐẠT' else 'HỎNG' end;
  rep := rep || E'\n4. chạy lại không đổi gì: ' || case when not public.app__kt_bank_open_sync(p.next_id, p.acc, null) then 'ĐẠT' else 'HỎNG' end;
  select count(*) into n from (
    select b.opening, b.opening_manual, lag(b.closing) over (partition by b.account_id order by r.work_date, array_position(public.app__shifts(), r.shift)) pc,
           public.app__fin_locked(r.branch_id, r.work_date) lk
      from public.bank_account_balances b join public.shift_reports r on r.id = b.report_id) z
   where not z.opening_manual and not z.lk and z.pc is not null and z.opening is distinct from z.pc;
  rep := rep || E'\n5. không còn ca nào lệch chuỗi số dư: ' || case when n = 0 then 'ĐẠT' else 'HỎNG ' || n end;
  raise exception 'REPORT>> %', rep;
end $$;
