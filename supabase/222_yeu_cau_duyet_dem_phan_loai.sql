-- 222: mục "Yêu cầu duyệt" — ô "Nghỉ & làm thay" đếm CẢ ca chờ phân loại (anh Tiến 30/11/2026: "cho phân loại luôn trong bảng này").
-- Trước (tệp 221): chỉ đếm ca đã phân loại, chờ duyệt. Nay bảng theo ca trong thẻ Yêu cầu duyệt hiện cả ca chờ phân loại / nhân sự đã đổi
-- → số đếm (ô + chấm số menu) lấy đúng tập ca của app_cv_todo: 60 ngày gần đây, ca đã gửi, còn chưa phân loại / lệch / chờ duyệt.
-- Chỉ đổi hàm ĐỌC app__duyet_counts; không đổi luật duyệt, quyền, tiền. Chạy lại nhiều lần không sao.

create or replace function public.app__duyet_counts(p_chu boolean) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'nghi', (select count(*) from public.shift_reports r
              where r.status = 'hoan_thanh' and (r.recon_status <> 'hoan_thanh' or r.self_reconciled)
                and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')
                and public.app__cv_state(r.id) in ('chua_phan_loai', 'lech', 'cho_duyet')),
    'phat', case when p_chu then (select count(*) from public.pc_penalties p where p.status = 'cho') end,
    'fabi', case when p_chu then (select count(*) from public.stc_fix_requests q where q.status = 'cho') end,
    'qc',   case when p_chu then (select count(*) from public.stc_gap_requests q where q.status = 'cho_duyet') end,
    'rut',  case when p_chu then (select count(*) from public.fund_withdrawals w where coalesce(w.status, '') <> 'da_nhan') end,
    'treo', case when p_chu then (select count(*) from public.stc_treo t join public.shift_reports o on o.id = t.report_id
                                   where t.status = 'mo' and t.kind = 'tien' and public.vn_now()::date - o.work_date::date > 3) end,
    'ghep', (select count(*) from public.gap_matches m where m.status = 'cho_duyet'),
    'kn',   (select count(*) from public.shift_covers c where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null))))
$$;
revoke all on function public.app__duyet_counts(boolean) from public, anon, authenticated;

insert into public.app_migrations(file) values ('222_yeu_cau_duyet_dem_phan_loai.sql') on conflict (file) do nothing;
