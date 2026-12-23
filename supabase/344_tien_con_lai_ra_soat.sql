-- Tệp 344 — rà soát 23/12/2026, hạng mục 2 TIỀN, phần còn lại. KHÔNG đổi tiền, KHÔNG đổi ai được sửa / xoá / chốt.
-- (bảng lỗi dòng 14) Xoá / đổi khoản nợ ghi trong ca ở Sổ thu chi: nhật ký lưu thêm ĐỦ dòng cũ (trước chỉ lưu mã, loại, tên, số tiền).
--      Dòng đủ nằm ở khoá con 'dong' của nhật ký đang có (shift_recon_log.before, stc_edits.old); 4 khoá cũ giữ nguyên nên mọi chỗ đang đọc không đổi.
-- Chạy lại nhiều lần không sao.

-- ===== B. Nhật ký xoá / đổi khoản nợ ghi trong ca: lưu thêm đủ dòng cũ ở khoá con 'dong'
CREATE OR REPLACE FUNCTION public.app_stc_ca_debt_delete(p_report bigint, p_debt bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; d public.shift_debts; rs text; old jsonb;
begin
  r := public.app__stc_ca_debt_gate(p_report);
  rs := public.app__stc_reason(p_reason);
  d := public.app__stc_ca_debt_pick(r.id, p_debt);
  old := jsonb_build_object('id', d.id, 'kind', d.kind, 'table_name', d.table_name, 'amount', d.amount, 'dong', to_jsonb(d));   -- tệp 344: 'dong' = đủ dòng cũ
  delete from public.shift_debts where id = d.id;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (r.id, 'bao_no_xoa', null, old, null, 'Sổ thu chi: ' || rs, a.id);
  perform public.app__stc_untick(r.id, array['ld', 'sau_tm', 'sau_ck']);
  perform public.app__stc_log(r.branch_id, 'debt', 'cd:' || d.id, 'xoa', old, null, rs);
  perform public.app_log('stc_xoa_no_ca', 'report=' || r.id || ' debt=' || d.id || ' ' || d.kind || ' ' || d.amount);
end $function$;

CREATE OR REPLACE FUNCTION public.app_stc_ca_debt_to_exchange(p_report bigint, p_debt bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; d public.shift_debts; rs text; k uuid := gen_random_uuid(); old jsonb; mv jsonb; snap jsonb;
begin
  r := public.app__stc_ca_debt_gate(p_report);
  rs := public.app__stc_reason(p_reason);
  d := public.app__stc_ca_debt_pick(r.id, p_debt);
  if d.kind <> 'muon' then raise exception 'Chỉ khoản nợ tiền mặt (khách mượn) mới đổi thành Luân chuyển TM – CK.'; end if;
  snap := jsonb_build_object('id', d.id, 'kind', d.kind, 'table_name', d.table_name, 'amount', d.amount, 'dong', to_jsonb(d));   -- tệp 344: 'dong' = đủ dòng cũ
  delete from public.shift_debts where id = d.id;
  insert into public.shift_report_recon(report_id, data, updated_by) values (r.id, public.app__recon_snapshot(r.id), a.id) on conflict (report_id) do nothing;
  select data into old from public.shift_report_recon where report_id = r.id for update;
  mv := coalesce(old -> 'moves', '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object('kind', 'tien_mat', 'amount', -d.amount, 'note', 'Khách CK rút tiền mặt – ' || d.table_name, 'exchange_key', k),
    jsonb_build_object('kind', 'chuyen_khoan', 'amount', d.amount, 'note', 'Khách CK rút tiền mặt – ' || d.table_name, 'exchange_key', k));
  perform public.app__ca_validate_exchanges(mv);
  update public.shift_report_recon set data = jsonb_set(data, '{moves}', mv), updated_by = a.id, updated_at = public.vn_now_text() where report_id = r.id;
  perform public.app__ca_exchange_cats(r.id, a.id);
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (r.id, 'bao_no_xoa', 'luan_chuyen', snap, null, 'Sổ thu chi: ' || rs, a.id),
         (r.id, 'sua', 'moves', old -> 'moves', mv, 'Sổ thu chi: ' || rs, a.id);
  perform public.app__stc_untick(r.id, array['ld', 'sau_tm', 'sau_ck']);
  perform public.app__stc_log(r.branch_id, 'debt', 'cd:' || d.id, 'doi', snap, null, rs);
  perform public.app_log('stc_no_ca_thanh_luan_chuyen', 'report=' || r.id || ' debt=' || d.id || ' ' || d.amount);
end $function$;

insert into public.app_migrations(file) values ('344_tien_con_lai_ra_soat.sql') on conflict (file) do nothing;
