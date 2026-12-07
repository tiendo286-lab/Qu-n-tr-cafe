-- 286 — Quản lý tự sửa / xoá được phiếu trừ lương của CHÍNH MÌNH (anh Tiến chốt 07/12/2026: "bỏ chặn cho mọi quản lý").
-- Luật cũ (tệp 239, C3): trừ Chủ, không ai đụng phạt / điểm / trừ lương của chính mình.
-- Nay: riêng phiếu trừ lương (bảng shift_shortfalls — thiếu tiền ca, chi chuyển trừ lương, nợ khách trừ lương) thì người chịu
-- là quản lý được tự Sửa / Xoá / Miễn / Huỷ phiếu của mình. Phạt, điểm, giờ trừ vẫn chặn như cũ (app__cua_minh_need không đổi).
-- Khoản của người khác vẫn theo cấp: của Quản lý tổng chỉ Chủ (hoặc chính người đó); của quản lý cơ sở: Quản lý tổng, Chủ.
-- Chỉ đổi đúng một dòng kiểm tra trong 4 hàm (app_ka_edit, app_ka_delete, app_tc_move_ka_undo, app_cn_tl_huy); không đổi dữ liệu. Chạy lại không sao.

create or replace function public.app__tl_minh_need(p_emp bigint) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if p_emp is not null and p_emp = (public.app_account()).employee_id then return; end if;   -- phiếu của chính mình: được
  perform public.app__cua_minh_need(p_emp);
end $$;
revoke execute on function public.app__tl_minh_need(bigint) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_ka_edit(p_id bigint, p_employee bigint, p_amount bigint, p_status text, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; s public.shift_shortfalls; r public.shift_reports; st text := coalesce(p_status, 'tru_luong');
        nt text := nullif(trim(coalesce(p_note, '')), ''); lbl text;
begin
  perform 1 from public.shift_reports where id = (select x.report_id from public.shift_shortfalls x where x.id = p_id) for update;   -- tệp 238
  select * into s from public.shift_shortfalls where id = p_id for update;
  if s.id is null or s.status = 'huy' then raise exception 'Không tìm thấy phiếu (có thể đã bị xóa).'; end if;
  select * into r from public.shift_reports where id = s.report_id;
  a := public.app__tc_need(r.branch_id); perform public.app__tl_minh_need(s.employee_id);   -- tệp 286
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã chốt nên không sửa được.', public.app__thang_vn(r.work_date); end if;
  if st = 'da_bu' then raise exception 'Nhân viên không nộp bù — chọn Trừ lương hoặc Miễn.'; end if;   -- tệp 238
  if s.status = 'da_bu' then raise exception 'Phiếu cũ đã nộp bù: giữ nguyên để xem, chỉ Huỷ được.'; end if;
  if st not in ('tru_luong', 'mien') then raise exception 'Chọn Trừ lương hoặc Miễn.'; end if;
  if st = 'mien' and nt is null then raise exception 'Miễn khoản âm phải ghi lý do.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Số tiền phải lớn hơn 0.'; end if;
  if p_employee is null or not exists (select 1 from public.employees where id = p_employee) then raise exception 'Chọn nhân viên chịu khoản này.'; end if;
  if s.item in ('tien_mat', 'chuyen_khoan') then   -- tệp 238: người trong ca, tổng không quá số thiếu
    perform public.app__gap_nguoi(s.report_id, p_employee);
    if p_amount > public.app__gap_con(s.report_id, s.item, 'thieu', true, p_id) then
      raise exception 'Số tiền trừ (%) lớn hơn phần còn được trừ của ca (%).', public.app__vnd(p_amount), public.app__vnd(public.app__gap_con(s.report_id, s.item, 'thieu', true, p_id)); end if;
  end if;
  lbl := case st when 'da_bu' then 'Đã bù' when 'tru_luong' then 'Trừ lương' else 'Miễn' end;
  update public.shift_shortfalls set employee_id = p_employee, amount = p_amount, status = st, auto_tru = false,
         status_note = nt, status_by = a.id, status_at = case when status = st and status_at is not null then status_at else public.vn_now_text() end,
         seen_at = case when employee_id = p_employee and amount = p_amount then seen_at end
   where id = p_id;
  if s.employee_id <> p_employee then
    perform public.app__notify_emp(s.employee_id, 'Khoản âm đã chuyển cho người khác',
      public.app__ca_title(r) || ' · ' || public.app__vnd(s.amount) || ': quản lý đã bỏ khoản này khỏi bạn.', '/cua-toi/khoan-am');
  end if;
  perform public.app__notify_emp(p_employee, 'Khoản âm: ' || lbl,
    public.app__ca_title(r) || ' · ' || public.app__ca_item_label(s.item) || ': ' || public.app__vnd(p_amount) || ' → ' || lbl
    || coalesce(E'\n' || nt, '') || E'\nNgười sửa: ' || public.app__acc_name(a.id), '/cua-toi/khoan-am');
  perform public.app_log('khoan_am_sua', 'id=' || p_id || ' report=' || s.report_id || ' ' || p_amount || ' ' || st);
end $function$;

CREATE OR REPLACE FUNCTION public.app_ka_delete(p_id bigint, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; s public.shift_shortfalls; r public.shift_reports; nt text := coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Quản lý xóa phiếu');
begin
  select * into s from public.shift_shortfalls where id = p_id for update;
  if s.id is null or s.status = 'huy' then return; end if;
  select * into r from public.shift_reports where id = s.report_id;
  a := public.app__tc_need(r.branch_id); perform public.app__tl_minh_need(s.employee_id);   -- tệp 286
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã chốt nên không xóa được.', public.app__thang_vn(r.work_date); end if;
  perform set_config('app.gap_undo', '1', true);   -- tệp 238: luôn huỷ được, kể cả ca đang chờ kế toán
  update public.shift_shortfalls set status = 'huy', auto_tru = false, status_note = nt, status_by = a.id, status_at = public.vn_now_text() where id = p_id;
  perform set_config('app.gap_undo', '', true);
  perform public.app__notify_emp(s.employee_id, 'Khoản âm đã được hủy',
    public.app__ca_title(r) || ' · ' || public.app__ca_item_label(s.item) || ': khoản ' || public.app__vnd(s.amount) || ' đã hủy. ' || nt, '/cua-toi/khoan-am');
  -- bước 68: huỷ hết người chịu của khoản "Âm tiền" ghi trên phiếu ca → khoản đó trở lại chờ gán
  if s.move_mkey is not null and not exists (select 1 from public.shift_shortfalls x where x.report_id = s.report_id and x.move_mkey = s.move_mkey and x.status <> 'huy') then
    delete from public.fin_move_cats where report_id = s.report_id and mkey = s.move_mkey;
  end if;
  perform public.app_log('khoan_am_xoa', 'id=' || p_id || ' report=' || s.report_id || ' ' || s.amount);
end $function$;

CREATE OR REPLACE FUNCTION public.app_tc_move_ka_undo(p_report bigint, p_mkey text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; s public.shift_shortfalls;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  a := public.app__tc_need(r.branch_id);
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT nên không sửa được.'; end if;
  perform public.app__tl_minh_need(x.employee_id) from public.shift_shortfalls x where x.report_id = p_report and x.move_mkey = p_mkey and x.status <> 'huy';
  if exists (select 1 from public.shift_shortfalls x where x.report_id = p_report and x.move_mkey = p_mkey and (x.status in ('da_bu', 'mien') or (x.status = 'tru_luong' and not x.auto_tru))) then
    raise exception 'Có người đã bù / đã xác nhận trừ lương / được miễn — sửa từng người ở dòng Âm tiền thay vì bỏ gán cả khoản.';
  end if;
  for s in select * from public.shift_shortfalls x where x.report_id = p_report and x.move_mkey = p_mkey and x.status <> 'huy' loop
    update public.shift_shortfalls set status = 'huy', auto_tru = false, status_note = 'Bỏ gán âm tiền', status_by = a.id, status_at = public.vn_now_text() where id = s.id;
    perform public.app__notify_emp(s.employee_id, 'Khoản âm đã được hủy', public.app__ca_title(r) || ' · Âm tiền: khoản ' || public.app__vnd(s.amount) || ' đã hủy.', '/cua-toi/khoan-am');
  end loop;
  delete from public.fin_move_cats where report_id = p_report and mkey = p_mkey;
  perform public.app_log('am_tien_bo_gan', 'report=' || p_report);
end $function$;

CREATE OR REPLACE FUNCTION public.app_cn_tl_huy(p_debt bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); d public.shift_debts; r public.shift_reports; s public.shift_shortfalls; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  select * into d from public.shift_debts where id = p_debt for update;
  r := public.app__no_tl_need(p_debt);
  if d.closed_at is null or coalesce(d.collect_kind, '') <> 'tru_luong' then raise exception 'Khoản nợ này không ở trạng thái đã trừ lương — tải lại trang.'; end if;
  if rs is null then raise exception 'Ghi lý do huỷ.'; end if;
  perform set_config('app.khach_no', '1', true);
  for s in select * from public.shift_shortfalls where debt_id = d.id and status <> 'huy' for update loop
    perform public.app__tl_minh_need(s.employee_id);   -- tệp 286
    update public.shift_shortfalls set status = 'huy', status_note = 'Huỷ: ' || rs, status_by = a.id, status_at = public.vn_now_text() where id = s.id;
    perform public.app__notify_emp(s.employee_id, 'Khoản trừ lương đã được huỷ', public.app__ca_title(r) || ' · Khách không trả nợ: khoản ' || public.app__vnd(s.amount) || ' đã huỷ. ' || rs, '/cua-toi/khoan-am');
  end loop;
  perform set_config('app.khach_no', '', true);
  update public.shift_debts set closed_at = null, closed_by = null, collect_kind = null, close_note = null where id = d.id;
  perform public.app_log('khach_no_tru_luong_huy', 'debt=' || d.id || ' ' || d.amount || ' · ' || rs);
end $function$;

insert into public.app_migrations(file) values ('286_tu_sua_tru_luong.sql') on conflict (file) do nothing;
