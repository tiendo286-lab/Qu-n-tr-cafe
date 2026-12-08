-- 293 — Thẻ Thanh toán kho hiện HẾT các lần nhận (anh Tiến 08/12/2026: "làm theo ảnh 2, đưa lên web luôn").
--  * Thêm lần nhận CHƯA CÓ HOÁ ĐƠN KHO (hàng đang tới / chờ kế toán ghép hoá đơn): hiện mờ, không tích được (lý do rõ hơn).
--  * Mỗi phiếu kèm số món thiếu chờ kho giao bù (thieu) để web ghi "Còn N món thiếu chờ giao bù" — không đổi luật tích / trả, không đổi tiền.
--  Chạy lại nhiều lần không sao (chỉ create or replace).

create or replace function public.app__hh_tt_ly_do(i public.delivery_invoices) returns text language sql stable security definer set search_path to 'public' as $$
  select case when i.doc_no is null then case when i.state = 'dang_chuyen' then 'Hàng đang tới, chưa có hoá đơn kho' else 'Chờ kế toán ghép hoá đơn kho' end
              when coalesce(i.total, 0) <= 0 then 'Phiếu chưa có tổng tiền' else public.app__hh_step_left(i) end $$;
revoke all on function public.app__hh_tt_ly_do(public.delivery_invoices) from public, anon, authenticated;

create or replace function public.app_hh_tt(p_month text default null, p_branch bigint default null) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); ro text := public.app__kho_role(); lhp bigint := public.app__kho_lhp();
begin
  if a.id is null or not (ro is not null or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền xem.'; end if;
  if p_month is not null and p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  return jsonb_build_object(
    'can_tick', public.app__hh_is_chu(), 'can_bu', coalesce(ro in ('chu', 'kt'), false), 'today', to_char(public.vn_now(), 'YYYY-MM-DD'),
    'lhp', (select jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code)) from public.branches b where b.id = lhp),
    'no_lhp', case when ro in ('chu', 'kt') then public.app__kho_no_lhp() end,
    'rows', coalesce((select jsonb_agg(x.j order by x.d, x.id) from (
       select i.id, i.work_date d, jsonb_build_object('id', i.id, 'branch_id', i.branch_id, 'code', coalesce(b.display_code, b.code), 'work_date', i.work_date, 'doc_no', i.doc_no,
                'total', i.total, 'cu', i.cu_at is not null, 'tach', i.split_from is not null, 'ly_do', public.app__hh_tt_ly_do(i),
                'thieu', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho'),   -- tệp 293: món thiếu chờ giao bù
                'tick', exists (select 1 from public.hh_ticks t where t.invoice_id = i.id), 'tra', public.app__hh_tra(i.id)) j
         from public.delivery_invoices i join public.branches b on b.id = i.branch_id
        where (p_branch is null or i.branch_id = p_branch)   -- tệp 293: hiện cả lần nhận chưa có hoá đơn kho (mờ, không tích được)
          and (ro is not null or coalesce(public.app__stc_can(i.branch_id), false))
          and case when p_month is null then coalesce(public.app__hh_tra(i.id) ->> 'trang_thai', 'chua') <> 'xong' else left(i.work_date, 7) = p_month end) x), '[]'),
    'tong', coalesce((select jsonb_agg(jsonb_build_object('branch_id', q.branch_id, 'code', coalesce(b.display_code, b.code), 'month', q.month, 'tien', q.tong, 'da', q.da, 'cho', q.cho, 'con', q.tong - q.da - q.cho)
                      order by q.month, b.sort_order, b.id)
       from public.app__kho_quan_no() q join public.branches b on b.id = q.branch_id
      where (p_branch is null or q.branch_id = p_branch) and (ro is not null or coalesce(public.app__stc_can(q.branch_id), false))
        and case when p_month is null then q.tong - q.da <> 0 else q.month = p_month end), '[]'));
end $$;
revoke all on function public.app_hh_tt(text, bigint) from public, anon;
grant execute on function public.app_hh_tt(text, bigint) to authenticated;

insert into public.app_migrations(file) values ('293_thanh_toan_kho_hien_het.sql') on conflict (file) do nothing;
