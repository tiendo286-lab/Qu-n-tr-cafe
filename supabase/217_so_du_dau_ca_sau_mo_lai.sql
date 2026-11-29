-- Tệp 217 (anh Tiến chốt 29/11/2026, VÙNG KHOÁ — đã báo anh trong chat): số dư cuối ca trước đổi → số dư đầu ca sau LUÔN đổi theo.
-- Lỗi gặp thật: 28/11 sửa số dư cuối ca Chiều 19/11 (LHP), ca Tối đã đối soát xong nên app__kt_bank_next_sync bỏ qua trong im lặng
--   → số dư đầu ca Tối giữ số cũ, ca Tối báo thiếu chuyển khoản 28.000 không có thật; bấm Mở lại bằng tay cũng không lấy lại số dư đầu.
-- Luật mới (giống kế toán tải lại file Fabi — stc_fabi_tick):
--   * ca sau đã Hoàn thành / đã có kết quả Chuyển khoản → web tự bỏ dấu Hoàn thành + mở lại mục Chuyển khoản (kết quả cũ tính theo số dư đầu cũ),
--     xoá phiếu chênh lệch chuyển khoản còn CHỜ DUYỆT của ca đó (số lệch đã đổi), rồi cập nhật số dư đầu. Quản lý xem lại và bấm Hoàn thành lại.
--   * khoản âm chuyển khoản của ca sau đã xử lý (đã bù / trừ lương / miễn) → báo lỗi rõ, không lưu (không để chuỗi số dư lệch trong im lặng).
--   * tháng đã chốt (app__fin_locked) → vẫn bỏ qua như cũ. Số dư đầu nhập tay (opening_manual) → không đụng, như cũ.
-- Chạy lại nhiều lần không sao. Bài thử: kiem_tra/so_du_dau_217.sql (tự hoàn tác).

-- Đặt lại số dư đầu của MỘT ca theo số dư cuối ca trước (cùng tài khoản). Trả true nếu có đổi.
create or replace function public.app__kt_bank_open_sync(p_report bigint, p_acc bigint, p_by bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.shift_reports; x public.bank_account_balances; pv jsonb; nw bigint; why text; keep text;
begin
  select * into r from public.shift_reports where id = p_report;
  select * into x from public.bank_account_balances where report_id = p_report and account_id = p_acc;
  if r.id is null or x.report_id is null or x.opening_manual then return false; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then return false; end if;
  pv := public.app__kt_prev_closing_acc(r, p_acc);
  if pv is null then return false; end if;
  nw := (pv ->> 'closing')::bigint;
  if nw is not distinct from x.opening then return false; end if;

  if coalesce(r.recon_status, '') = 'hoan_thanh'
     or exists (select 1 from public.stc_ca_done d where d.report_id = p_report)
     or exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = 'chuyen_khoan')
     or exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'chuyen_khoan') then
    why := 'Số dư cuối ca trước đổi nên số dư đầu ca này đổi theo (' || coalesce(x.opening::text, 'trống') || ' → ' || nw
           || ') — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại';
    keep := coalesce(current_setting('app.ca_auto', true), '');
    perform 1 from public.shift_reports where id = p_report for update;
    perform public.app__stc_undone_sys(p_report);
    begin
      perform public.app__ca_item_reopen(p_report, 'chuyen_khoan', p_by, why);
    exception when others then
      perform set_config('app.ca_auto', keep, true);
      raise exception 'Không đổi được: ca sau (% ngày %) phải đổi số dư đầu theo nhưng không mở lại được — %', r.shift, to_char(r.work_date::date, 'DD/MM'), sqlerrm;
    end;
    perform set_config('app.ca_auto', keep, true);
    delete from public.stc_gap_requests where report_id = p_report and item = 'chuyen_khoan' and status = 'cho_duyet';
  end if;

  update public.bank_account_balances set opening = nw where report_id = p_report and account_id = p_acc;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (p_report, 'ke_toan', 'bank_opening', to_jsonb(x.opening), to_jsonb(nw), 'Tự cập nhật: số dư đầu = số dư cuối ca trước', p_by);
  return true;
end $$;
revoke all on function public.app__kt_bank_open_sync(bigint, bigint, bigint) from public, anon, authenticated;

-- Trigger cũ: tìm ca kế tiếp có dòng số dư của cùng tài khoản rồi đặt lại số dư đầu (bỏ đoạn "ca sau đã đối soát thì bỏ qua").
create or replace function public.app__kt_bank_next_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.shift_reports; nx bigint; sh text[] := public.app__shifts();
begin
  select * into r from public.shift_reports where id = new.report_id;
  if r.id is null then return null; end if;
  select x.report_id into nx
    from public.bank_account_balances x join public.shift_reports p on p.id = x.report_id
   where x.account_id = new.account_id and p.branch_id = r.branch_id and not x.opening_manual
     and (p.work_date > r.work_date or (p.work_date = r.work_date and array_position(sh, p.shift) > array_position(sh, r.shift)))
   order by p.work_date, array_position(sh, p.shift) limit 1;
  if nx is not null then perform public.app__kt_bank_open_sync(nx, new.account_id, new.updated_by); end if;
  return null;
end $$;
revoke all on function public.app__kt_bank_next_sync() from public, anon, authenticated;

-- Chạy bù: các ca đang lệch chuỗi số dư (lúc viết chỉ có ca Tối 19/11 LHP, lệch 28.000).
do $$
declare q record;
begin
  for q in
    select z.report_id, z.account_id from (
      select b.report_id, b.account_id, b.opening, b.opening_manual, p.work_date, p.shift,
             lag(b.closing) over (partition by b.account_id order by p.work_date, array_position(public.app__shifts(), p.shift)) pc
        from public.bank_account_balances b join public.shift_reports p on p.id = b.report_id) z
     where not z.opening_manual and z.pc is not null and z.opening is distinct from z.pc
     order by z.work_date, array_position(public.app__shifts(), z.shift)
  loop
    perform public.app__kt_bank_open_sync(q.report_id, q.account_id, null);
  end loop;
end $$;

insert into public.app_migrations(file) values ('217_so_du_dau_ca_sau_mo_lai.sql') on conflict (file) do nothing;
