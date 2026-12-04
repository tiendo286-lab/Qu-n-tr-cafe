-- 284 · Chốt tháng: sửa / xoá được khoản nợ sinh từ phiếu "cho vay" cũ + đọc đủ nội dung từng khoản nợ (anh Tiến duyệt 04/12/2026).
-- Gốc: mục Người vay đã bỏ (tệp 83) nhưng 3 khoản nợ LHP tháng 11 vẫn sinh từ phiếu cho vay (shift_debts.from_loan). app__cn_fix_chan chặn sửa
-- ("sinh từ chỗ khác"), còn app_loan_save / app_loan_delete cũ chỉ đụng branch_loans → chạy thử 04/12 trên máy thật: sửa số thì phiếu vay đổi
-- mà dòng nợ giữ số cũ; xoá phiếu thì dòng nợ nằm lại (mồ côi). Tệp này thêm MỘT lệnh sửa / xoá đi cả đôi, và một hàm chỉ đọc.
-- VÙNG KHOÁ 1 (tiền): phiếu vay ngoài ca trừ thẳng quỹ ngày vay (app__fund_rows_goc, dòng 'cho_vay') → sửa số / ngày / loại tiền = đổi tồn quỹ đúng phần đó.
--   Phiếu vay gắn ca (report_id): tiền đã ra khỏi két trong ca → chỉ sửa nội dung; × = bỏ khoản nợ, khoản trở lại thành khoản chi của ca
--   (y như app_tc_move_undebt của khoản "Thành nợ"; két của ca không đổi, chỉ lãi đổi). Không mở thêm quyền: cần cả app__tc_need lẫn app__cn_can
--   như app_tc_move_undebt. Khoá tháng / Chốt tiền: app__fin_locked + trigger z_tien_khoa có sẵn trên branch_loans, shift_debts.
-- Không đổi hàm nào đang chạy. Chạy lại nhiều lần không sao.

create or replace function public.app_ct_vay_cu_sua(p_debt bigint, p jsonb, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d public.shift_debts; l public.branch_loans; rs text := nullif(trim(coalesce(p_reason, '')), '');
        amt bigint; dt text; m text; nt text; nw jsonb; trong_ca boolean;
begin
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ (có thể đã bị xoá). Tải lại trang.'; end if;
  if d.from_loan is null then raise exception 'Khoản nợ này không sinh từ phiếu cho vay cũ.'; end if;
  select * into l from public.branch_loans where id = d.from_loan for update;
  if l.id is null then raise exception 'Không tìm thấy phiếu cho vay của khoản nợ này.'; end if;
  perform public.app__tc_need(d.branch_id);
  if not coalesce(public.app__cn_can(d.branch_id), false) then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này sửa / xoá khoản nợ.'; end if;
  if rs is null then raise exception 'Ghi lý do.'; end if;
  if d.closed_at is not null or exists (select 1 from public.shift_debts x where x.split_from = d.id or x.rest_of = d.id) then
    raise exception 'Khoản nợ đã thu (một phần) — bấm Bỏ thu nợ trước rồi mới sửa.'; end if;
  if exists (select 1 from public.branch_loan_payments where loan_id = l.id) then raise exception 'Phiếu cho vay này đã có lần trả nợ — xoá các lần trả trước.'; end if;
  if l.from_debt is not null then raise exception 'Khoản này chuyển từ công nợ gia đình — sửa ở trang Công nợ.'; end if;
  if public.app__fin_locked(d.branch_id, l.loan_date) then raise exception 'Tháng của khoản nợ này đã CHỐT — Chủ mở lại tháng trước.'; end if;
  trong_ca := l.report_id is not null;

  if p is null then   -- ===== XOÁ
    delete from public.shift_debts where id = d.id;
    delete from public.branch_loans where id = l.id;
    if trong_ca then   -- khoản trở lại thành khoản chi của ca (như app_tc_move_undebt)
      update public.fin_move_cats set excluded = 0, checked = 0, checked_by = null, checked_at = null where report_id = l.report_id and mkey = l.mkey;
    end if;
    perform public.app__stc_log(d.branch_id, 'cong_no', 'dn:' || d.id, 'xoa', to_jsonb(d) || jsonb_build_object('loan', to_jsonb(l)), null, rs);
    perform public.app_log('cho_vay_cu_xoa', 'debt=' || d.id || ' loan=' || l.id || ' ' || l.amount || case when trong_ca then ' (trả lại khoản chi phiếu ' || l.report_id || ')' else '' end || ' · ' || rs);
    return jsonb_build_object('ok', true, 'xoa', true);
  end if;

  -- ===== SỬA
  amt := coalesce(nullif(p ->> 'amount', '')::bigint, l.amount);
  dt := coalesce(nullif(p ->> 'date', ''), l.loan_date);
  m := coalesce(nullif(p ->> 'method', ''), l.method);
  nt := trim(coalesce(p ->> 'note', l.note, ''));
  if amt <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if dt !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày.'; end if;
  if m not in ('tien_mat', 'chuyen_khoan') then raise exception 'Chọn tiền mặt hay chuyển khoản.'; end if;
  if trong_ca and (amt <> l.amount or dt <> l.loan_date or m <> l.method) then
    raise exception 'Khoản này ghi từ phiếu ca — chỉ sửa nội dung. Sai số tiền: bấm × (khoản trở lại thành khoản chi của ca) rồi ghi lại ở trang đối soát ca.'; end if;
  if public.app__fin_locked(d.branch_id, dt) then raise exception 'Tháng của ngày mới đã CHỐT nên không chuyển khoản nợ sang được.'; end if;
  if amt = l.amount and dt = l.loan_date and m = l.method and nt = coalesce(l.note, '') then raise exception 'Chưa đổi gì.'; end if;
  update public.branch_loans set amount = amt, loan_date = dt, method = m, note = nt where id = l.id;
  update public.shift_debts set amount = amt, note = nt,
         kind = case when m = 'chuyen_khoan' then 'ck' else 'muon' end,
         created_at = case when trong_ca then created_at else dt || substr(created_at, 11) end
   where id = d.id;
  select to_jsonb(x) into nw from public.shift_debts x where x.id = d.id;
  perform public.app__stc_log(d.branch_id, 'cong_no', 'dn:' || d.id, 'sua', to_jsonb(d) || jsonb_build_object('loan', to_jsonb(l)), nw, rs);
  perform public.app_log('cho_vay_cu_sua', 'debt=' || d.id || ' loan=' || l.id || ' ' || l.amount || ' ' || l.loan_date || ' ' || l.method || ' → ' || amt || ' ' || dt || ' ' || m || ' · ' || rs);
  return jsonb_build_object('ok', true, 'xoa', false);
end $$;
revoke all on function public.app_ct_vay_cu_sua(bigint, jsonb, text) from public, anon;
grant execute on function public.app_ct_vay_cu_sua(bigint, jsonb, text) to authenticated;

-- Chỉ đọc: nội dung đầy đủ của các khoản nợ để trang Chốt tháng hiện ngay trên dòng (anh Tiến 04/12: dòng còn rộng thì hiện đủ, không bắt bấm mở).
-- nguon: vay_ngoai (phiếu cho vay ngoài ca) · vay_ca (phiếu cho vay gắn ca) · thanh_no (khoản chi bấm Thành nợ kiểu cũ) · null (nợ thường).
-- sua / xoa: máy chủ nhận lệnh sửa / xoá của khoản này không (cùng điều kiện với app_ct_vay_cu_sua / app_tc_move_undebt) — chỉ để web hiện nút.
create or replace function public.app_ct_no_them(p_branch bigint, p_ids bigint[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  perform public.app__fin_need(p_branch);
  ok := coalesce(public.app__tc_can(p_branch), false) and coalesce(public.app__cn_can(p_branch), false);
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', d.id,
      'note', coalesce(nullif(trim(d.note), ''), nullif(trim(d.content), ''), nullif(trim(l.note), '')),
      'by', public.app__acc_name(coalesce(l.created_by, d.created_by)),
      'at', coalesce(l.created_at, d.created_at),
      'method', case when l.id is not null then l.method when d.kind = 'ck' then 'chuyen_khoan' when d.kind = 'muon' then 'tien_mat' end,
      'nguon', case when l.id is not null and l.report_id is null then 'vay_ngoai' when l.id is not null then 'vay_ca' when d.mv_report is not null then 'thanh_no' end,
      'ca', case when l.report_id is not null then l.report_id else d.mv_report end,
      'ca_ten', (select r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') from public.shift_reports r where r.id = coalesce(l.report_id, d.mv_report)),
      'sua', ok and d.closed_at is null and l.id is not null and l.from_debt is null
             and not exists (select 1 from public.branch_loan_payments y where y.loan_id = l.id)
             and not exists (select 1 from public.shift_debts x where x.split_from = d.id or x.rest_of = d.id)
             and not public.app__fin_locked(p_branch, l.loan_date),
      'xoa', ok and d.closed_at is null and not exists (select 1 from public.shift_debts x where x.split_from = d.id or x.rest_of = d.id)
             and ((l.id is not null and l.from_debt is null and not exists (select 1 from public.branch_loan_payments y where y.loan_id = l.id)
                   and not public.app__fin_locked(p_branch, l.loan_date))
               or (l.id is null and d.mv_report is not null
                   and not public.app__fin_locked(p_branch, (select r.work_date from public.shift_reports r where r.id = d.mv_report))))
    ) order by d.id)
    from public.shift_debts d left join public.branch_loans l on l.id = d.from_loan
   where d.branch_id = p_branch and d.id = any(coalesce(p_ids, '{}'))), '[]'::jsonb);
end $$;
revoke all on function public.app_ct_no_them(bigint, bigint[]) from public, anon;
grant execute on function public.app_ct_no_them(bigint, bigint[]) to authenticated;

insert into public.app_migrations(file) values ('284_phieu_vay_cu_sua.sql') on conflict (file) do nothing;
