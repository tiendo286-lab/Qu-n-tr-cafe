-- 215: Quá hạn đọc nội quy / ký cam kết tự vào mục "Quá hạn & phạt" như các việc khác (anh Tiến chốt 29/11/2026).
--   · Mỗi nhân viên đang làm, có tài khoản: quá hạn mà chưa đọc đủ nội quy → 1 dòng (loại việc 31); quá hạn mà chưa ký cam kết → 1 dòng (loại việc 32).
--   · Hạn như tệp 209: đọc = mốc muộn nhất trong (ngày đăng bài, ngày vào làm, 29/11/2026) + 12; ký = app__tl_commit_due.
--   · Không tự trừ tiền: Chủ xác nhận phạt (mặc định 50.000đ) hoặc bỏ qua, như mọi dòng khác (app_pc_penalty_set không đổi).
--   · Đọc đủ / ký xong sau hạn: dòng vẫn còn, ghi "đã làm, trễ".
-- Chạy lại nhiều lần không sao.

create or replace function public.app__tl_penalty_tick() returns void
language plpgsql security definer set search_path = public as $$
declare today date := left(public.vn_now_text(), 10)::date;
begin
  -- quá hạn chưa đọc đủ nội quy
  insert into public.pc_penalties(key, src, ref_id, job, branch_id, account_id, title, step_name, due_at)
  select 'nq:' || x.eid || ':' || x.due, 'nq', null, 31, null, x.aid,
         'Đọc nội quy · mới đọc ' || (x.total - x.unread) || '/' || x.total || ' bài', null, x.due || ' 23:59:59'
    from (select e.id eid, (select min(a.id) from public.accounts a where a.employee_id = e.id) aid,
                 count(*) total, count(*) filter (where r.doc_id is null) unread,
                 (min(greatest(left(d.published_at, 10)::date, public.app__tl_commit_due(e) - 12)) filter (where r.doc_id is null) + 12)::text due
            from public.employees e
            join public.docs d on d.kind = 'noi_quy' and d.published_version > 0
            left join public.doc_reads r on r.doc_id = d.id and r.employee_id = e.id and r.version = d.published_version
           where e.status = 'Đang làm'
           group by e.id) x
   where x.aid is not null and x.unread > 0 and x.due::date < today
  on conflict (key) do nothing;
  -- quá hạn chưa ký cam kết
  insert into public.pc_penalties(key, src, ref_id, job, branch_id, account_id, title, step_name, due_at)
  select 'ck:' || e.id, 'ck', null, 32, null, (select min(a.id) from public.accounts a where a.employee_id = e.id),
         'Ký cam kết thực hiện nội quy', null, public.app__tl_commit_due(e)::text || ' 23:59:59'
    from public.employees e left join public.employee_commitments c on c.employee_id = e.id
   where e.status = 'Đang làm' and coalesce(c.status, 'chua_ky') <> 'da_ky_nop'
     and public.app__tl_commit_due(e) < today
     and exists (select 1 from public.accounts a where a.employee_id = e.id)
  on conflict (key) do nothing;
end $$;
revoke execute on function public.app__tl_penalty_tick() from public, anon, authenticated;

-- lúc nào người đó làm xong (để trang ghi "đã làm, trễ"); chưa xong thì null
create or replace function public.app__tl_penalty_end(p_key text) returns text
language sql stable security definer set search_path = public as $$
  select case split_part(p_key, ':', 1)
    when 'ck' then (select coalesce(c.signed_at::text, c.updated_at::text) from public.employee_commitments c
                     where c.employee_id = split_part(p_key, ':', 2)::bigint and c.status = 'da_ky_nop')
    when 'nq' then (select case when count(*) filter (where r.doc_id is null) = 0 then max(r.read_at::text) end
                      from public.docs d
                      left join public.doc_reads r on r.doc_id = d.id and r.employee_id = split_part(p_key, ':', 2)::bigint and r.version = d.published_version
                     where d.kind = 'noi_quy' and d.published_version > 0)
  end
$$;
revoke execute on function public.app__tl_penalty_end(text) from public, anon, authenticated;

-- vá app_pc_penalties (bản đang chạy): gọi hàm dò ở trên + lấy giờ làm xong cho 2 loại mới
do $$
declare d text; o1 text; n1 text; o2 text; n2 text;
begin
  d := pg_get_functiondef('public.app_pc_penalties(text)'::regprocedure);
  o1 := 'perform public.app__pc_tick_soon();';
  n1 := 'perform public.app__pc_tick_soon(); perform public.app__tl_penalty_tick();';
  o2 := $a$when 'pci' then (select done_at from public.pc_tasks where id = p.ref_id)$a$;
  n2 := o2 || $a$ when 'nq' then public.app__tl_penalty_end(p.key) when 'ck' then public.app__tl_penalty_end(p.key)$a$;
  if position('app__tl_penalty_tick' in d) = 0 then
    if position(o1 in d) = 0 then raise exception '215: không tìm thấy chỗ gọi app__pc_tick_soon trong app_pc_penalties'; end if;
    d := replace(d, o1, n1);
  end if;
  if position('app__tl_penalty_end' in d) = 0 then
    if position(o2 in d) = 0 then raise exception '215: không tìm thấy dòng end_at của pci trong app_pc_penalties'; end if;
    d := replace(d, o2, n2);
  end if;
  execute d;
end $$;

-- tự dò mỗi ngày lúc 00:10 giờ VN (để số trên menu và danh sách có sẵn, không chờ ai mở trang)
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('phat-noi-quy-cam-ket', '10 17 * * *', 'select public.app__tl_penalty_tick()');
  end if;
end $$;

insert into public.app_migrations(file) values ('215_phat_noi_quy_cam_ket.sql') on conflict (file) do nothing;
