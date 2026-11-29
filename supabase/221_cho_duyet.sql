-- 221: tab "Chờ Chủ duyệt" — hai hàm CHỈ ĐỌC gom mọi việc đang chờ duyệt (anh Tiến chốt 29/11/2026).
-- app_duyet_cho():       số đếm + danh sách 8 loại trong một lần gọi. Chủ thấy đủ 8; Quản lý tổng chỉ 3 loại mình duyệt được (nghi, ghep, kn).
-- app_duyet_cho_count(): tổng số việc chờ cho chấm số ở menu (vai khác trả 0, không báo lỗi).
-- Không ghi gì, không tạo bảng, không đổi luật duyệt: bấm duyệt vẫn gọi các hàm sẵn có của từng loại.
-- Chạy lại nhiều lần không sao.

-- Phần đếm dùng chung cho hai hàm (hàm nội bộ, web không gọi được).
create or replace function public.app__duyet_counts(p_chu boolean) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    -- nghỉ & làm thay: cùng tập ca với app_cv_todo; lọc trước bằng "đã phân loại, chưa duyệt" cho nhẹ rồi mới hỏi trạng thái
    'nghi', (select count(*) from public.shift_reports r
              where r.status = 'hoan_thanh' and (r.recon_status <> 'hoan_thanh' or r.self_reconciled)
                and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')
                and exists (select 1 from public.shift_covers c where c.report_id = r.id)
                and not exists (select 1 from public.shift_cover_reviews v where v.report_id = r.id and v.ok_at is not null)
                and public.app__cv_state(r.id) = 'cho_duyet'),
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

-- Số sửa Fabi lưu dạng {val} (tiền mở ca) hoặc {total, tm, ck, no} (doanh thu / nợ) → viết thành chữ dễ đọc.
create or replace function public.app__duyet_fix_text(j jsonb) returns text
language sql immutable set search_path to 'public' as $$
  select case
    when j is null or jsonb_typeof(j) = 'null' then 'máy không có số'
    when jsonb_typeof(j) <> 'object' then trim(both '"' from j::text)
    when j ? 'val' and (j ->> 'val') ~ '^-?\d+$' then public.app__vnd((j ->> 'val')::bigint)
    else coalesce((select string_agg(case e.k when 'total' then 'tổng ' when 'tm' then 'tiền mặt ' when 'ck' then 'chuyển khoản ' when 'no' then 'nợ ' else e.k || ' ' end
                                     || public.app__vnd(e.v::bigint), ' · ' order by coalesce(array_position(array['total', 'tm', 'ck', 'no'], e.k), 9), e.k)
                     from jsonb_each_text(j) e(k, v) where e.v ~ '^-?\d+$'), j::text)
  end
$$;
revoke all on function public.app__duyet_fix_text(jsonb) from public, anon, authenticated;

create or replace function public.app_duyet_cho_count() returns int
language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account();
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') not in ('chu', 'ql_tong') then return 0; end if;
  return coalesce((select sum(value::int) from jsonb_each_text(public.app__duyet_counts(a.system_role = 'chu'))), 0);
end $$;

create or replace function public.app_duyet_cho() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); chu boolean; items jsonb := '{}';
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') not in ('chu', 'ql_tong') then
    raise exception 'Trang này chỉ dành cho Chủ / Quản lý tổng.';
  end if;
  chu := a.system_role = 'chu';

  if chu then
    items := items || jsonb_build_object('phat', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'branch', coalesce(b.display_code, b.code), 'date', left(p.due_at, 10), 'shift', null,
               'text', coalesce(p.title, '') || case when coalesce(p.step_name, '') <> '' then ' — ' || p.step_name else '' end,
               'by', public.app__acc_name(p.account_id), 'amount', null, 'link', '#/cong-viec/qua-han') order by p.due_at, p.id)
        from public.pc_penalties p left join public.branches b on b.id = p.branch_id where p.status = 'cho'), '[]'));

    items := items || jsonb_build_object('fabi', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'branch', coalesce(b.display_code, b.code), 'date', r.work_date, 'shift', r.shift,
               'text', public.app__stc_fix_label(q.field) || ': ' || public.app__duyet_fix_text(q.old_val) || ' → ' || public.app__duyet_fix_text(q.new_val)
                       || case when coalesce(q.reason, '') <> '' then ' · ' || q.reason else '' end,
               'by', public.app__acc_name(q.created_by), 'amount', null, 'link', '#/ca/doi-soat?id=' || q.report_id) order by r.work_date, q.id)
        from public.stc_fix_requests q join public.shift_reports r on r.id = q.report_id join public.branches b on b.id = r.branch_id
       where q.status = 'cho'), '[]'));

    items := items || jsonb_build_object('qc', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'branch', coalesce(b.display_code, b.code), 'date', r.work_date, 'shift', r.shift,
               'text', 'Thiếu ' || public.app__ca_item_label(q.item) || case when coalesce(q.reason, '') <> '' then ' · ' || q.reason else '' end,
               'by', public.app__acc_name(q.created_by), 'amount', q.amount, 'link', '#/quan-ly/chenh-lech') order by r.work_date, q.id)
        from public.stc_gap_requests q join public.shift_reports r on r.id = q.report_id join public.branches b on b.id = r.branch_id
       where q.status = 'cho_duyet'), '[]'));

    items := items || jsonb_build_object('rut', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'branch', coalesce(b.display_code, b.code), 'date', w.wdate, 'shift', null,
               'text', 'Tiền rút về' || case when coalesce(w.note, '') <> '' then ' · ' || w.note else '' end,
               'by', public.app__acc_name(w.created_by), 'amount', w.amount,
               'link', '#/quan-ly/so-thu-chi?tab=tong&cn=' || w.branch_id || '&thang=' || left(w.wdate, 7)) order by w.wdate, w.id)
        from public.fund_withdrawals w join public.branches b on b.id = w.branch_id where coalesce(w.status, '') <> 'da_nhan'), '[]'));

    items := items || jsonb_build_object('treo', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'branch', coalesce(b.display_code, b.code), 'date', o.work_date, 'shift', o.shift,
               'text', 'Chờ tiền về quá 3 ngày · ' || public.app__ca_item_label(t.item),
               'by', public.app__acc_name(t.created_by), 'amount', t.amount,
               'link', '#/quan-ly/so-thu-chi?cn=' || o.branch_id || '&thang=' || left(o.work_date, 7)) order by o.work_date, t.id)
        from public.stc_treo t join public.shift_reports o on o.id = t.report_id join public.branches b on b.id = o.branch_id
       where t.status = 'mo' and t.kind = 'tien' and public.vn_now()::date - o.work_date::date > 3), '[]'));
  end if;

  items := items || jsonb_build_object('ghep', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'branch', coalesce(b.display_code, b.code), 'date', rs.work_date, 'shift', rs.shift,
             'text', 'Ghép ' || public.app__ca_item_label(m.item) || ': ca thiếu ' || rs.shift || ' ' || to_char(rs.work_date::date, 'DD/MM')
                     || ' với ca dư ' || ro.shift || ' ' || to_char(ro.work_date::date, 'DD/MM') || case when coalesce(m.reason, '') <> '' then ' · ' || m.reason else '' end,
             'by', public.app__acc_name(m.created_by), 'amount', m.amount, 'link', '#/quan-ly/chenh-lech') order by rs.work_date, m.id)
      from public.gap_matches m join public.shift_reports rs on rs.id = m.short_report join public.shift_reports ro on ro.id = m.over_report
      join public.branches b on b.id = m.branch_id where m.status = 'cho_duyet'), '[]'));

  items := items || jsonb_build_object('kn', coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'branch', coalesce(b.display_code, b.code), 'date', r.work_date, 'shift', r.shift,
             'text', 'Khiếu nại: ' || coalesce(c.complaint_absent, c.complaint_helper),
             'by', coalesce((select e.code || ' – ' || e.name from public.employees e
                              where e.id = case when c.complaint_absent is not null then c.absent_id else c.helper_id end), c.helper_name),
             'amount', null, 'link', '#/quan-ly/nghi-lam-thay?tab=xong&thang=' || left(r.work_date, 7)) order by r.work_date, c.id)
      from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
     where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null)), '[]'));

  return jsonb_build_object('role', a.system_role, 'counts', public.app__duyet_counts(chu), 'items', items);
end $$;

revoke all on function public.app_duyet_cho() from public, anon;
revoke all on function public.app_duyet_cho_count() from public, anon;
grant execute on function public.app_duyet_cho() to authenticated;
grant execute on function public.app_duyet_cho_count() to authenticated;

insert into public.app_migrations(file) values ('221_cho_duyet.sql') on conflict (file) do nothing;
