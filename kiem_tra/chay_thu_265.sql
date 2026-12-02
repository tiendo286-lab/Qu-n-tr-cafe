-- CHẠY THỬ tệp 265 trên máy chủ thật: đọc số trước, nạp nguyên tệp, đọc số sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- So: tiền mỗi ca (lệch TM / CK theo app__ca_money), tiền hàng mỗi cơ sở × tháng (app__nh_month_total), giờ công / x2 / trừ / phạt / ca nghỉ từng người × tháng (app_bang_cong),
--   dấu vân các bảng tiền / hàng. Lúc nạp tệp KHÔNG được đổi số nào (luật mới chỉ áp cho thao tác MỚI). Kèm số dòng thật sẽ khác nếu làm lại theo luật mới.
-- Sinh từ supabase/265_thap_quyet_tien.sql (kiem_tra: python gen) — sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '90s';
do $thu265$
declare ds text[] := array['shift_reports', 'shift_report_recon', 'shift_debts', 'fin_move_cats', 'stc_ca_ticks', 'stc_fix_requests', 'stc_edits', 'delivery_invoices', 'delivery_lines', 'delivery_followups',
                           'bank_late_receipts', 'fund_transfers', 'shift_shortfalls', 'shift_report_results', 'shift_report_checks', 'stc_ca_done', 'notifications'];
  t text; u text; r record; kq text := ''; n1 int; n2 int; n3 int; n4 int; n5 int; n6 int; n7 int; n8 int; t0 timestamptz; t1 timestamptz;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so265(lan int, k text, so text) on commit drop;
  -- số dòng thật bị luật mới ảnh hưởng (chỉ đếm, không sửa)
  -- a1.22: lần chia trừ lương cũ (cùng ca + mục + khoản) mà chia kiểu cũ (tròn nghìn) khác kiểu mới (tới từng đồng)
  select count(*) into n1 from (select s.report_id, s.item, coalesce(s.move_mkey, ''), coalesce(s.debt_id, 0), count(*) n, sum(s.amount) t,
           array_agg(s.amount order by s.amount desc) a from public.shift_shortfalls s where s.status <> 'huy' group by 1, 2, 3, 4 having count(*) > 1) g
   where floor(g.t / g.n / 1000) * 1000 <> floor(g.t / g.n);
  -- a4.28: lần nhận đã ghép phiếu kho mà tháng ngày nhận khác tháng ngày xuất kho (nếu ghép theo luật mới sẽ sang tháng xuất kho)
  select count(*) into n2 from public.delivery_invoices i where i.matched_at is not null and i.doc_no is not null and left(i.work_date, 7) <> left(i.ship_at, 7);
  select count(*) into n3 from public.delivery_invoices i where i.matched_at is not null and i.doc_no is not null and i.work_date <> left(i.ship_at, 10);
  -- a4b.3: phiếu con hàng thừa khác ngày phiếu gốc
  select count(*) into n4 from public.delivery_invoices c join public.delivery_invoices g on g.id = c.split_from where c.work_date <> g.work_date;
  -- a6b.9: yêu cầu sửa số còn "chờ Chủ duyệt" (gửi trước tệp 265 — vẫn chờ Chủ như cũ)
  select count(*) into n5 from public.stc_fix_requests where status = 'cho';
  -- a2.18: phiếu đang mở lại cho nhân viên sửa mà còn dấu tích đối soát cũ
  select count(distinct t.report_id) into n6 from public.stc_ca_ticks t join public.shift_reports x on x.id = t.report_id where x.status <> 'hoan_thanh';
  -- a2b.12: tiền về chậm có dòng trùng (cùng tài khoản, số tiền, ngày gốc)
  select count(*) into n7 from (select l.account_id, l.amount, o.work_date from public.bank_late_receipts l join public.shift_reports o on o.id = l.origin_report_id group by 1, 2, 3 having count(*) > 1) z;
  -- a9b.7: giờ đến / về đang lưu sai dạng (lưu lại sẽ bị hỏi sửa)
  select count(*) into n8 from public.shift_report_staff s where (coalesce(s.time_in, '') <> '' and s.time_in !~ '^(([01]?\d|2[0-3]):[0-5]\d|24:00)(:00)?$') or (coalesce(s.time_out, '') <> '' and s.time_out !~ '^(([01]?\d|2[0-3]):[0-5]\d|24:00)(:00)?$');
  kq := format(E'\nẢnh hưởng (chỉ đếm, KHÔNG sửa dữ liệu cũ): a1.22 lần chia trừ lương cũ sẽ chia khác nếu làm lại: %s · a4.28 phiếu đã ghép khác tháng xuất kho: %s (khác ngày: %s) · a4b.3 phiếu con khác ngày phiếu gốc: %s · a6b.9 yêu cầu sửa số còn chờ Chủ: %s · a2.18 phiếu đang sửa còn dấu tích cũ: %s · a2b.12 nhóm tiền về chậm trùng: %s · a9b.7 dòng giờ sai dạng: %s',
         n1, n2, n3, n4, n5, n6, n7, n8);
  -- trước
  foreach t in array ds loop execute format($q$insert into _so265 select 1, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so265 select 1, 'ca ' || x.id, coalesce(m ->> 'tm_left', '-') || '/' || coalesce(m ->> 'ck_left', '-') from public.shift_reports x, lateral (select public.app__ca_money(x.id) m) z where x.work_date >= '2026-11-01';
  insert into _so265 select 1, 'hàng ' || b.id || ' ' || mo, public.app__nh_month_total(b.id, mo)::text from public.branches b, (values ('2026-11'), ('2026-12')) v(mo);
  for t in select distinct left(work_date, 7) from public.shift_reports where work_date >= '2026-10-01' loop
    begin insert into _so265 select 1, 'công ' || t || ' ' || (r2 ->> 'employee_id'), concat_ws('/', r2 ->> 'hours', r2 ->> 'x2_hours', r2 ->> 'deduct_hours', r2 ->> 'fine', r2 ->> 'absent') from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r2;
    exception when others then insert into _so265 values (1, 'công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  t0 := clock_timestamp();
  execute $m265$
-- Tệp 265 — lỗi mức THẤP phần TIỀN / HÀNG HOÁ theo quyết định anh Tiến 02/12 (tai_lieu: quyết định lỗi Thấp).
-- Có ĐỔI LUẬT (anh đã chốt): a6b.9 quản lý sửa thẳng số Fabi (bỏ chờ Chủ duyệt, báo Chủ kiểm tra) · a4.28 phiếu kho ghép lần nhận tính tiền theo NGÀY XUẤT KHO
--   · a4b.3 phiếu con hàng thừa lấy ngày phiếu gốc · a4.25 đơn giá lưu số lẻ · a4.29 đối soát / mở lại / xoá phiếu nhận chỉ cơ sở mình.
-- Chỉ áp dụng cho thao tác MỚI, không sửa số / phiếu đã có. Chạy lại nhiều lần không sao (vá theo đoạn: đã vá thì bỏ qua, không thấy đoạn thì báo lỗi).

create or replace function pg_temp.va265(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 265: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a2.17 — xoá khoản nợ sinh từ khoản chi của ca → trả khoản chi về như trước (được tính lại chi phí, chờ phân loại)
select pg_temp.va265('app_cn_debt_delete',
  E'  if public.app__cn_fix_chan(old) is not null then',
  E'  if old.mv_report is not null and old.rest_of is null then perform public.app_tc_move_undebt(old.mv_report, old.mv_key); return; end if;   -- tệp 265 (a2.17)\n  if public.app__cn_fix_chan(old) is not null then');
select pg_temp.va265('app_cn_debt_fix',
  E'  t := public.app__cn_fix_chan(d); if t is not null then raise exception ''%'', t; end if;',
  E'  if p_amount is null and d.mv_report is not null and d.closed_at is null and d.rest_of is null then   -- tệp 265 (a2.17): khoản chi về như trước\n    perform public.app_tc_move_undebt(d.mv_report, d.mv_key);\n    perform public.app_log(''khach_no_xoa'', ''debt='' || d.id || '' '' || d.amount || '' · khoản chi của ca trả về như trước · '' || rs); return;\n  end if;\n  t := public.app__cn_fix_chan(d); if t is not null then raise exception ''%'', t; end if;');

-- ===== a2.18 — mở lại phiếu ca cho nhân viên sửa → xoá dấu tích đối soát (số mới phải tích lại)
select pg_temp.va265('app_ca_reopen',
  E'  delete from public.shift_report_recon where report_id = p_id;',
  E'  delete from public.shift_report_recon where report_id = p_id;\n  delete from public.stc_ca_ticks where report_id = p_id;   -- tệp 265 (a2.18)');

-- ===== a9b.5 — ghi LOG khi bỏ tích mục đối soát / huỷ đề nghị Quán chịu (kèm số tiền)
select pg_temp.va265('app_stc_tick',
  E'    delete from public.stc_ca_ticks where report_id = p_report and item = p_item;',
  E'    delete from public.stc_ca_ticks where report_id = p_report and item = p_item;\n    if found then perform public.app_log(''stc_bo_tich'', ''report='' || p_report || '' '' || p_item || '' · '' || public.app__ca_title(r)); end if;   -- tệp 265 (a9b.5)');
select pg_temp.va265('app_stc_gap_undo',
  E'  else delete from public.stc_gap_requests where id = p_id and status = ''cho_duyet''; end if;',
  E'  else\n    perform public.app_log(''stc_huy_quan_chiu'', coalesce((select ''qc='' || g.id || '' · '' || public.app__ca_title(x) || '' · '' || case g.item when ''tien_mat'' then ''Tiền mặt'' else ''Chuyển khoản'' end || '' · '' || public.app__vnd(g.amount) || '' · '' || rs\n      from public.stc_gap_requests g join public.shift_reports x on x.id = g.report_id where g.id = p_id and g.status = ''cho_duyet''), ''qc='' || p_id));   -- tệp 265 (a9b.5)\n    delete from public.stc_gap_requests where id = p_id and status = ''cho_duyet''; end if;');

-- ===== a2b.6 — Khôi phục Luân chuyển quỹ / Cho nợ ngoài ca / Huỷ thu nợ ngoài ca đã bị gạch (dựng lại y hệt từ bản đã xoá)
create or replace function public.app_stc_restore(p_edit bigint, p_reason text) returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare e public.stc_edits; o jsonb; rs text := public.app__stc_reason(p_reason); tag text; nid bigint; d public.shift_debts;
begin
  select * into e from public.stc_edits where id = p_edit for update;
  if e.id is null or e.action <> 'xoa' or e.old is null or e.kind not in ('transfer', 'debt', 'collect') then raise exception 'Không khôi phục được dòng này ở đây.'; end if;
  tag := 'Khôi phục phiếu đã xoá (#' || e.id || ')';
  if exists (select 1 from public.stc_edits x where x.action = 'them' and x.reason like tag || '%') then raise exception 'Dòng này đã được khôi phục rồi.'; end if;
  o := e.old;
  if e.kind = 'transfer' then
    nid := public.app_stc_transfer_save(null, jsonb_build_object('branch_id', o ->> 'branch_id', 'date', o ->> 'tdate', 'direction', o ->> 'direction',
             'amount', o ->> 'amount', 'note', coalesce(o ->> 'note', ''), 'xac_nhan', true), tag || ' · ' || rs);
  elsif e.kind = 'debt' then
    nid := public.app_stc_debt_save(null, jsonb_build_object('branch_id', o ->> 'branch_id', 'name', o ->> 'table_name', 'amount', o ->> 'amount', 'note', coalesce(o ->> 'note', ''),
             'phone', coalesce(o ->> 'phone', ''), 'kind', o ->> 'kind', 'grp', o ->> 'grp', 'date', left(o ->> 'created_at', 10), 'xac_nhan', true), tag || ' · ' || rs);
  else
    if o ->> 'closed_report_id' is not null then raise exception 'Lần thu nợ này ghi trong ca — làm lại ở trang đối soát của ca.'; end if;
    select * into d from public.shift_debts where id = (o ->> 'id')::bigint;
    if d.id is null then raise exception 'Khoản nợ gốc không còn — không khôi phục được.'; end if;
    if d.closed_at is not null then raise exception 'Khoản nợ này đã được thu lại rồi.'; end if;
    if exists (select 1 from public.shift_debts x where x.rest_of = d.id) then raise exception 'Lần thu cũ có phần còn thiếu ghi nợ mới — làm lại bằng nút Thu nợ.'; end if;
    perform public.app_stc_collect(d.id, jsonb_build_object('date', left(o ->> 'closed_at', 10), 'kind', o ->> 'collect_kind', 'amount', d.amount,
             'note', coalesce(o ->> 'close_note', '')), tag || ' · ' || rs);
    nid := d.id;
  end if;
  perform public.app_log('stc_khoi_phuc', e.kind || ' edit=' || e.id || ' → ' || nid || ' · ' || rs);
  return nid;
end $$;
revoke all on function public.app_stc_restore(bigint, text) from public, anon;
grant execute on function public.app_stc_restore(bigint, text) to authenticated;

-- dòng đã gạch: cho web biết đã khôi phục chưa (ẩn nút, tránh thêm trùng)
select pg_temp.va265('app_stc_month',
  E'''title'', v.title, ''meta'', v.meta, ''cat'', v.cat, ''void'', true, ''src'', v.src,',
  E'''title'', v.title, ''meta'', v.meta, ''cat'', v.cat, ''void'', true, ''src'', v.src,\n        ''restored'', exists (select 1 from public.stc_edits q2 where q2.action = ''them'' and q2.reason like ''Khôi phục phiếu đã xoá (#'' || split_part(v.id, '':'', 2) || '')%''),   -- tệp 265 (a2b.6)');

-- ===== a2b.12 / a3.11 — tiền về chậm: trùng số tiền + ngày thì hỏi lại; thêm / xoá sau khi đã xác nhận tài khoản thì tự mở lại Chuyển khoản
create or replace function public.app__kt_late_mo_lai(p_report bigint, p_by bigint, p_why text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare r public.shift_reports; keep text;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null or public.app__fin_locked(r.branch_id, r.work_date) then return; end if;
  if not (exists (select 1 from public.stc_ca_done d where d.report_id = p_report)
          or exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = 'chuyen_khoan')
          or exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'chuyen_khoan')) then return; end if;
  keep := coalesce(current_setting('app.ca_auto', true), '');
  perform public.app__stc_undone_sys(p_report);
  perform public.app__ca_item_reopen(p_report, 'chuyen_khoan', p_by, p_why);
  perform set_config('app.ca_auto', keep, true);
  delete from public.stc_gap_requests where report_id = p_report and item = 'chuyen_khoan' and status = 'cho_duyet';
  perform public.app__notify_doi_soat('Tiền về chậm đổi — mở lại Chuyển khoản', public.app__ca_title(r) || ': ' || p_why, '/ca/doi-soat?id=' || p_report);
end $$;
revoke all on function public.app__kt_late_mo_lai(bigint, bigint, text) from public, anon, authenticated;

drop function if exists public.app_kt_late_add(bigint, bigint, text, text, bigint, text);
create or replace function public.app_kt_late_add(p_arrived bigint, p_account bigint, p_origin_date text, p_origin_shift text, p_amount bigint, p_note text, p_ok boolean default false)
 returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; y public.shift_reports; x public.shift_reports; k public.bank_accounts; nid bigint; tr public.bank_late_receipts;
begin
  a := public.app__need('ke_toan');
  select * into y from public.shift_reports where id = p_arrived;
  select * into k from public.bank_accounts where id = p_account;
  if y.id is null or k.id is null or k.branch_id <> y.branch_id then raise exception 'Tài khoản không thuộc chi nhánh của ca này.'; end if;
  select * into x from public.shift_reports where branch_id = y.branch_id and work_date = p_origin_date and shift = p_origin_shift;
  if x.id is null then raise exception 'Không có phiếu ca % ngày % ở chi nhánh này.', p_origin_shift, p_origin_date; end if;
  if (x.work_date, array_position(public.app__shifts(), x.shift)) >= (y.work_date, array_position(public.app__shifts(), y.shift)) then
    raise exception 'Ca gốc phải là ca trước ca tiền thực về.';
  end if;
  if coalesce(p_amount, 0) <= 0 then raise exception 'Nhập số tiền về chậm.'; end if;
  if x.recon_status = 'hoan_thanh' or y.recon_status = 'hoan_thanh' then
    raise exception 'Ca gốc hoặc ca tiền về đã HOÀN THÀNH ĐỐI SOÁT nên số liệu đã khóa. Cần quản lý mở lại đối soát.';
  end if;
  -- tệp 265 (a2b.12 / a3.11): đã có dòng cùng tài khoản, cùng số tiền, cùng ngày gốc → hỏi lại (web gửi lại với p_ok)
  select l.* into tr from public.bank_late_receipts l join public.shift_reports o on o.id = l.origin_report_id
   where l.account_id = k.id and l.amount = p_amount and o.work_date = x.work_date order by l.id limit 1;
  if tr.id is not null and not coalesce(p_ok, false) then
    raise exception 'TRUNG>> Đã có dòng tiền về chậm giống hệt (% · ca gốc % · về ở %). Vẫn ghi thêm dòng nữa?', public.app__vnd(p_amount),
      public.app__ca_title((select o from public.shift_reports o where o.id = tr.origin_report_id)), public.app__ca_title((select o from public.shift_reports o where o.id = tr.arrived_report_id));
  end if;
  insert into public.bank_late_receipts(account_id, origin_report_id, arrived_report_id, amount, note, created_by)
  values (k.id, x.id, y.id, p_amount, nullif(trim(coalesce(p_note, '')), ''), a.id) returning id into nid;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account) values
    (x.id, 'ke_toan', 'bank_late_in', null, to_jsonb(p_amount), 'TK ' || k.bank || ' ' || k.account_no || ' · về ở ' || public.app__ca_title(y), a.id),
    (y.id, 'ke_toan', 'bank_late_out', null, to_jsonb(p_amount), 'TK ' || k.bank || ' ' || k.account_no || ' · thuộc ' || public.app__ca_title(x), a.id);
  perform public.app__kt_late_mo_lai(x.id, a.id, 'Kế toán thêm tiền về chậm ' || public.app__vnd(p_amount) || ' (về ở ' || public.app__ca_title(y) || ') — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại');
  perform public.app__kt_late_mo_lai(y.id, a.id, 'Kế toán thêm tiền về chậm ' || public.app__vnd(p_amount) || ' (thuộc ' || public.app__ca_title(x) || ') — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại');
  perform public.app_log('ke_toan_tien_ve_cham', 'report=' || x.id || ' từ report=' || y.id || ' · ' || p_amount || case when tr.id is not null then ' · trùng dòng ' || tr.id || ', đã hỏi lại' else '' end);
  return nid;
end $function$;
revoke all on function public.app_kt_late_add(bigint, bigint, text, text, bigint, text, boolean) from public, anon;
grant execute on function public.app_kt_late_add(bigint, bigint, text, text, bigint, text, boolean) to authenticated;

select pg_temp.va265('app_kt_late_del',
  E'    (l.arrived_report_id, ''ke_toan'', ''bank_late_out'', to_jsonb(l.amount), null, a.id);',
  E'    (l.arrived_report_id, ''ke_toan'', ''bank_late_out'', to_jsonb(l.amount), null, a.id);\n  perform public.app__kt_late_mo_lai(l.origin_report_id, a.id, ''Kế toán xoá tiền về chậm '' || public.app__vnd(l.amount) || '' — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại'');   -- tệp 265\n  perform public.app__kt_late_mo_lai(l.arrived_report_id, a.id, ''Kế toán xoá tiền về chậm '' || public.app__vnd(l.amount) || '' — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại'');\n  perform public.app_log(''ke_toan_tien_ve_cham_xoa'', ''late='' || l.id || '' report='' || l.origin_report_id || '' từ report='' || l.arrived_report_id || '' · '' || l.amount);');

-- ===== a3b.11 — web tự xét lại (vd khách trả nợ trên Fabi đổi) mà ca bị MỞ LẠI → báo quản lý như khi đổi số tiền
select pg_temp.va265('app__ca_auto_green',
  E'      values (p_id, ''mo_lai_hoan_thanh'', ''Web xét lại: mục tiền không còn khớp → bỏ dấu Hoàn thành, quản lý xem lại bước 2 rồi Hoàn thành lại'', null);\n    end if;\n  end if;',
  E'      values (p_id, ''mo_lai_hoan_thanh'', ''Web xét lại: mục tiền không còn khớp → bỏ dấu Hoàn thành, quản lý xem lại bước 2 rồi Hoàn thành lại'', null);\n    end if;\n    if r.recon_status = ''mo_lai'' or not exists (select 1 from public.stc_ca_done dn where dn.report_id = p_id) then   -- tệp 265 (a3b.11)\n      perform public.app__notify_doi_soat(''Ca mở lại đối soát'', public.app__ca_title(r) || '': '' || (select string_agg(public.app__ca_item_label(x), '', '') from unnest(dropped) x)\n        || '' không còn khớp file Fabi / ngân hàng (vd khách trả nợ đổi) — xem lại rồi Hoàn thành lại.'', ''/ca/doi-soat?id='' || p_id);\n    end if;\n  end if;');

-- ===== a4.25 — đơn giá lẻ (35,5 đ/g) lưu đúng số lẻ
do $$ begin
  if (select data_type from information_schema.columns where table_schema = 'public' and table_name = 'delivery_lines' and column_name = 'price') = 'bigint' then
    alter table public.delivery_lines alter column price type numeric; end if;
  if (select data_type from information_schema.columns where table_schema = 'public' and table_name = 'delivery_followups' and column_name = 'price') = 'bigint' then
    alter table public.delivery_followups alter column price type numeric; end if;
end $$;
select pg_temp.va265('app_nh_create', E'nullif(x ->> ''price'', '''')::numeric::bigint', E'nullif(x ->> ''price'', '''')::numeric /*265*/');
select pg_temp.va265('app_nh_replace', E'nullif(x ->> ''price'', '''')::numeric::bigint', E'nullif(x ->> ''price'', '''')::numeric /*265*/');

-- ===== a4.28 — ghép phiếu kho vào lần nhận: tiền hàng tính theo NGÀY XUẤT KHO (ngày nhận vẫn giữ ở received_date)
select pg_temp.va265('app_nh_create',
  E'  perform public.app__gh_fin_need(br, left(sa, 10)) where mid is null;',
  E'  perform public.app__gh_fin_need(br, left(sa, 10));   -- tệp 265 (a4.28): tháng của ngày xuất kho phải chưa chốt');
select pg_temp.va265('app_nh_create',
  E'  update public.delivery_invoices set kind = ''hoa_don'', state = ''da_nhan'', doc_no = dn,',
  E'  update public.delivery_invoices set work_date = left(sa, 10), received_date = coalesce(received_date, work_date), kind = ''hoa_don'', state = ''da_nhan'', doc_no = dn, /*265 a4.28*/');
select pg_temp.va265('app_gh_unmatch',
  E'  update public.delivery_invoices set kind = ''khong_hd'', state = ''cho_hoa_don'', doc_no = null,',
  E'  update public.delivery_invoices set work_date = coalesce((select x.work_date from public.shift_reports x where x.id = i.received_report_id), (select g.work_date from public.delivery_invoices g where g.id = i.split_from), i.received_date, i.work_date),   -- tệp 265 (a4.28): về ngày nhận\n         kind = ''khong_hd'', state = ''cho_hoa_don'', doc_no = null,');

-- ===== a4b.3 — phiếu con (hàng thừa) lấy ngày của phiếu gốc
select pg_temp.va265('app__nh_split',
  E'      values (i.branch_id, coalesce(i.received_date, i.work_date), i.recon_by,',
  E'      values (i.branch_id, i.work_date /*265 a4b.3*/, i.recon_by,');

-- ===== a4.29 — đối soát / mở lại / xoá phiếu nhận, giao bù: chỉ quản lý cơ sở đó, Quản lý tổng, Chủ (kế toán như cũ)
create or replace function public.app__hh_cs_need(p_branch bigint) returns void
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if p_branch is not null and not coalesce(public.app__cs_ok(p_branch), false) then
    raise exception 'Phiếu này của cơ sở khác — chỉ quản lý cơ sở đó, Quản lý tổng hoặc Chủ làm được.'; end if;
end $$;
revoke all on function public.app__hh_cs_need(bigint) from public, anon, authenticated;
select pg_temp.va265('app_nh_check', E'  a := public.app__need(''doi_soat'');',
  E'  a := public.app__need(''doi_soat'');\n  perform public.app__hh_cs_need((select i2.branch_id from public.delivery_lines l2 join public.delivery_invoices i2 on i2.id = l2.invoice_id where l2.id = p_line));   -- tệp 265 (a4.29)');
select pg_temp.va265('app_gh_bu_link_set', E'  a := public.app__need(''doi_soat'');',
  E'  a := public.app__need(''doi_soat'');\n  perform public.app__hh_cs_need((select i2.branch_id from public.delivery_lines l2 join public.delivery_invoices i2 on i2.id = l2.invoice_id where l2.id = p_line));   -- tệp 265 (a4.29)');
select pg_temp.va265(f, E'  a := public.app__need(''doi_soat'');',
  E'  a := public.app__need(''doi_soat'');\n  perform public.app__hh_cs_need((select i2.branch_id from public.delivery_invoices i2 where i2.id = p_id));   -- tệp 265 (a4.29)')
  from unnest(array['app_gh_recon_done', 'app_gh_recon_reopen', 'app_gh_receipt_delete']) f;
select pg_temp.va265(f, E'  a := public.app__need(''doi_soat'');',
  E'  a := public.app__need(''doi_soat'');\n  perform public.app__hh_cs_need((select f2.branch_id from public.delivery_bu_items x2 join public.delivery_followups f2 on f2.id = x2.followup_id where x2.id = p_item));   -- tệp 265 (a4.29)')
  from unnest(array['app_gh_bu_check', 'app_gh_bu_uncheck']) f;

-- ===== a4.30 — xoá phiếu hàng: LOG đủ món + tổng tiền; ảnh / tệp giữ 30 ngày rồi mới xoá khỏi kho tệp
create table if not exists public.gh_anh_cho_xoa (path text primary key, xoa_sau text not null, phieu text, at text not null default public.vn_now_text());
alter table public.gh_anh_cho_xoa enable row level security;
revoke all on public.gh_anh_cho_xoa from anon, authenticated;

select pg_temp.va265('app_nh_delete', E'declare a public.accounts; i public.delivery_invoices; paths jsonb;', E'declare a public.accounts; i public.delivery_invoices; paths jsonb; mon text; b public.branches;   -- tệp 265');
select pg_temp.va265('app_nh_delete',
  E'  delete from public.delivery_invoices where id=p_id;\n  perform public.app_log(''nhap_hang_xoa_hoa_don'',''id=''||p_id||'' ''||coalesce(i.doc_no,'''')||'' ''||coalesce(i.state,''''));\n  return paths;',
  E'  -- tệp 265 (a4.30): ghi đủ món + tổng vào LOG; tệp ảnh giữ 30 ngày (web không xoá ngay)\n  select * into b from public.branches where id = i.branch_id;\n  select string_agg(l.name || '' '' || public.app__gh_so(coalesce(l.qty_invoice, l.qty_checked, l.qty_received, 0)) || coalesce('' '' || l.unit, '''') || coalesce('' = '' || l.amount, ''''), '', '' order by l.sort, l.id) into mon\n    from public.delivery_lines l where l.invoice_id = p_id;\n  insert into public.gh_anh_cho_xoa(path, xoa_sau, phieu) select x #>> ''{}'', to_char(public.vn_now()::date + 30, ''YYYY-MM-DD''), coalesce(i.doc_no, ''id='' || p_id) from jsonb_array_elements(paths) x on conflict (path) do nothing;\n  delete from public.delivery_invoices where id=p_id;\n  perform public.app_log(''nhap_hang_xoa_hoa_don'', ''id='' || p_id || '' '' || coalesce(i.doc_no, '''') || '' '' || coalesce(i.state, '''') || '' · '' || coalesce(b.display_code, b.code, '''') || '' · ngày '' || coalesce(i.work_date, '''')\n    || '' · tổng '' || coalesce(public.app__vnd(i.total), ''(không có)'') || '' · món: '' || coalesce(mon, ''(không có)'') || '' · ảnh giữ 30 ngày'');\n  return ''[]''::jsonb;');
select pg_temp.va265('app_gh_receipt_delete',
  E'  delete from public.delivery_invoices where id = p_id;',
  E'  insert into public.gh_anh_cho_xoa(path, xoa_sau, phieu) select x #>> ''{}'', to_char(public.vn_now()::date + 30, ''YYYY-MM-DD''), ''phiếu nhận id='' || p_id from jsonb_array_elements(paths) x on conflict (path) do nothing;   -- tệp 265 (a4.30)\n  paths := ''[]''::jsonb;\n  delete from public.delivery_invoices where id = p_id;');
select pg_temp.va265('app_gh_receipt_delete',
  E'    || '' · lý do: '' || rs || '' · món: '' || coalesce(mon, ''(không có)''));',
  E'    || '' · lý do: '' || rs || '' · món: '' || coalesce(mon, ''(không có)'') || '' · ảnh giữ 30 ngày'');');

-- tệp đã quá 30 ngày → trả về để web xoá khỏi kho tệp (bỏ qua tệp còn phiếu nào dùng)
create or replace function public.app_gh_anh_het_han() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app__need(null); r jsonb;
begin
  if not (coalesce(a.system_role, '') = 'chu' or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then return '[]'::jsonb; end if;
  with d as (delete from public.gh_anh_cho_xoa g where g.xoa_sau <= to_char(public.vn_now(), 'YYYY-MM-DD') returning g.path)
  select coalesce(jsonb_agg(d.path), '[]') into r from d
   where not exists (select 1 from public.delivery_receipt_photos o where o.path = d.path)
     and not exists (select 1 from public.delivery_invoice_files o where o.path = d.path)
     and not exists (select 1 from public.delivery_invoices o where o.deliv_path = d.path or o.bu_path = d.path);
  return r;
end $$;
revoke all on function public.app_gh_anh_het_han() from public, anon;
grant execute on function public.app_gh_anh_het_han() to authenticated;

-- ===== a6b.9 — ĐỔI LUẬT: quản lý sửa số Fabi (tiền mở ca, doanh thu TM / CK, nợ) là SỬA THẲNG, hiệu lực ngay, báo Chủ kiểm tra
create or replace function public.app__stc_fix_so(p_field text, v jsonb) returns text language sql immutable as $$
  select case when v is null then 'trống' when p_field = 'dt' then 'TM ' || public.app__vnd((v ->> 'tm')::bigint) || ' + CK ' || public.app__vnd((v ->> 'ck')::bigint)
              else public.app__vnd((v ->> 'val')::bigint) end
$$;
revoke all on function public.app__stc_fix_so(text, jsonb) from public, anon, authenticated;

select pg_temp.va265('app_stc_fix_request',
  E'nid bigint; acc record; v1 bigint; v2 bigint;',
  E'nid bigint; acc record; v1 bigint; v2 bigint; cu jsonb;   -- tệp 265');
select pg_temp.va265('app_stc_fix_request',
  E'    if not chu then raise exception ''Chủ đã duyệt số cho ô % — chỉ Chủ bỏ được.'', public.app__stc_fix_label(p_field); end if;',
  E'    if not chu and exists (select 1 from public.stc_fix_requests q join public.accounts x on x.id = q.decided_by where q.report_id = p_report and q.field = p_field and q.status = ''duyet'' and x.system_role = ''chu'') then\n      raise exception ''Chủ đã sửa / duyệt số cho ô % — chỉ Chủ đổi được.'', public.app__stc_fix_label(p_field); end if;   -- tệp 265: số quản lý sửa thì quản lý sửa lại được\n    if exists (select 1 from public.stc_fix_requests q where q.report_id = p_report and q.field = p_field and q.status = ''duyet'' and (q.new_val - ''total'') = nv) then\n      raise exception ''Ô % đã sửa đúng số này rồi.'', public.app__stc_fix_label(p_field); end if;');
select pg_temp.va265('app_stc_fix_request',
  E'  values (p_report, p_field, public.app__stc_fix_cur(p_report, p_field), nv, rs, case when chu then ''duyet'' else ''cho'' end, a.id,\n          case when chu then a.id end, case when chu then public.vn_now_text() end)',
  E'  values (p_report, p_field, public.app__stc_fix_cur(p_report, p_field), nv, rs, ''duyet'', a.id, a.id, public.vn_now_text())   -- tệp 265 (a6b.9): sửa thẳng');
select pg_temp.va265('app_stc_fix_request',
  E'  values (p_report, case when chu then ''sua_so_fabi_duyet'' else ''sua_so_fabi_gui'' end, p_field, public.app__stc_fix_cur(p_report, p_field), nv, rs, a.id);\n  if chu then\n    perform public.app__stc_fix_apply(nid);\n  else\n    for acc in select x.id from public.accounts x where x.system_role = ''chu'' and coalesce(x.locked, 0) = 0 loop\n      perform public.app__notify(acc.id, ''Số sửa chờ Chủ duyệt'',\n        format(''%s ca %s %s: %s · lý do: %s'', public.app__stc_fix_label(p_field), r.shift, to_char(r.work_date::date, ''DD/MM''), coalesce(a.login_name, ''''), rs),\n        ''#/quan-ly/so-thu-chi?tab=doi-soat&cn='' || r.branch_id || ''&thang='' || left(r.work_date, 7) || ''&ds='' || r.id || ''&b=1'');\n    end loop;\n  end if;',
  E'  values (p_report, ''sua_so_fabi_duyet'', p_field, public.app__stc_fix_cur(p_report, p_field), nv, rs, a.id);\n  cu := public.app__stc_fix_cur(p_report, p_field);\n  perform public.app__stc_fix_apply(nid);   -- tệp 265 (a6b.9): ai sửa cũng có hiệu lực ngay\n  if not chu then\n    for acc in select x.id from public.accounts x where x.system_role = ''chu'' and coalesce(x.locked, 0) = 0 loop\n      perform public.app__notify(acc.id, ''Quản lý đã sửa số Fabi — Chủ kiểm tra'',\n        format(''%s ca %s %s: %s → %s · %s · lý do: %s'', public.app__stc_fix_label(p_field), r.shift, to_char(r.work_date::date, ''DD/MM''), public.app__stc_fix_so(p_field, cu), public.app__stc_fix_so(p_field, nv), coalesce(a.login_name, ''''), rs),\n        ''#/ca/doi-soat?id='' || r.id || ''&tab=tien'');\n    end loop;\n  end if;');
select pg_temp.va265('app_stc_fix_request',
  E'nv::text || case when chu then '' · Chủ tự duyệt'' else '' · chờ Chủ'' end);',
  E'coalesce(cu::text, ''trống'') || '' → '' || nv::text || case when chu then '' · Chủ sửa'' else '' · quản lý sửa thẳng, đã báo Chủ'' end);   -- tệp 265');

select pg_temp.va265('app_stc_fix_cancel',
  E'  if q.status = ''duyet'' and coalesce(a.system_role, '''') <> ''chu'' then raise exception ''Chỉ Chủ bỏ được số Chủ đã duyệt.''; end if;',
  E'  if q.status = ''duyet'' and coalesce(a.system_role, '''') <> ''chu'' and exists (select 1 from public.accounts x where x.id = q.decided_by and x.system_role = ''chu'') then raise exception ''Chỉ Chủ bỏ được số Chủ đã sửa / duyệt.''; end if;   -- tệp 265');
select pg_temp.va265('app__stc_fix_apply',
  E'''Chủ duyệt số sửa (máy Fabi ghi sai): ''',
  E'''Sửa số Fabi (máy Fabi ghi sai — tệp 265): ''');
select pg_temp.va265('app__stc_fix_json',
  E'''decided_at'', q.decided_at, ''note'', q.decide_note)',
  E'''decided_at'', q.decided_at, ''note'', q.decide_note, ''chu'', coalesce((select x2.system_role = ''chu'' from public.accounts x2 where x2.id = q.decided_by), false)) /*265*/');
-- luật tệp 257 (gửi lại phiếu phải khớp số đã sửa): số quản lý sửa thẳng nay cũng là "số đúng mới" → chỉ đổi chữ báo lỗi
select pg_temp.va265('app__stc_fix_giu', E', Chủ đã duyệt %s''', E', số đã sửa ở đối soát %s''');
select pg_temp.va265('app__stc_fix_giu', E', Chủ đã duyệt tiền mặt %s', E', số đã sửa ở đối soát: tiền mặt %s');
select pg_temp.va265('app__stc_fix_giu',
  E'''Số trên phiếu khác số Chủ đã duyệt trước khi phiếu được mở lại%. Sửa lại đúng số Chủ đã duyệt rồi gửi. Nếu số mới mới là số đúng: gửi theo số đã duyệt, rồi báo Chủ sửa lại số ở trang đối soát của ca (số Chủ đã duyệt chỉ Chủ đổi được).''',
  E'''Số trên phiếu khác số đã sửa ở đối soát trước khi phiếu được mở lại%. Sửa lại đúng số đó rồi gửi. Nếu số mới mới là số đúng: gửi theo số đã sửa, rồi báo quản lý / Chủ sửa lại số ở trang đối soát của ca (tệp 265).''');

-- ===== a9b.7 — kiểm số nhập vào phiếu / bản đối soát ở máy chủ (không đổi cách tính): giờ HH:MM, số nguyên đồng, không âm, không quá lớn
create or replace function public.app__ca_so_kiem(p jsonb) returns void
language plpgsql immutable set search_path to 'public' as $$
declare k text; v text; x jsonb; nm text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return; end if;
  foreach k in array array['total_revenue', 'pos_cash', 'pos_transfer', 'reported_transfer', 'cash_counted', 'opening_cash', 'cups', 'ipos_opening', 'pos_debt', 'pos_diff'] loop
    v := btrim(coalesce(p ->> k, ''));
    if v = '' then continue; end if;
    nm := case k when 'total_revenue' then 'Doanh thu' when 'pos_cash' then 'Bán tiền mặt' when 'pos_transfer' then 'Bán chuyển khoản' when 'reported_transfer' then 'Chuyển khoản báo'
               when 'cash_counted' then 'Tiền két đếm' when 'opening_cash' then 'Tiền đầu ca' when 'cups' then 'Số ly' when 'ipos_opening' then 'Số dư đầu Fabi' when 'pos_debt' then 'Nợ' else 'Tiền chênh lệch' end;
    if v !~ '^-?\d+(\.0+)?$' then raise exception 'Ô "%" phải là số nguyên đồng (đang là "%").', nm, left(v, 30); end if;
    if abs(v::numeric) > 1000000000000 then raise exception 'Ô "%" quá lớn — kiểm tra lại số.', nm; end if;
    if v::numeric < 0 and k not in ('opening_cash', 'pos_diff') then raise exception 'Ô "%" không được âm.', nm; end if;
  end loop;
  for x in select * from jsonb_array_elements(case when jsonb_typeof(p -> 'staff') = 'array' then p -> 'staff' else '[]' end) loop
    foreach k in array array['time_in', 'time_out'] loop
      v := btrim(coalesce(x ->> k, ''));
      if v <> '' and v !~ '^(([01]?\d|2[0-3]):[0-5]\d|24:00)(:00)?$' then raise exception '% "%" không hợp lệ — ghi giờ:phút, vd 07:30.', case k when 'time_in' then 'Giờ đến' else 'Giờ về' end, left(v, 20); end if;
    end loop;
  end loop;
  for x in select * from jsonb_array_elements(case when jsonb_typeof(p -> 'moves') = 'array' then p -> 'moves' else '[]' end) loop
    v := btrim(coalesce(x ->> 'amount', ''));
    if v = '' then continue; end if;
    if v !~ '^-?\d+(\.0+)?$' then raise exception 'Số tiền thu chi "%" phải là số nguyên đồng.', left(v, 30); end if;
    if abs(v::numeric) > 1000000000000 then raise exception 'Số tiền thu chi quá lớn — kiểm tra lại số.'; end if;
    if coalesce(x ->> 'kind', '') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Dòng thu chi "%" chưa chọn tiền mặt hay chuyển khoản.', coalesce(x ->> 'note', ''); end if;
  end loop;
  for x in select * from jsonb_array_elements(case when jsonb_typeof(p -> 'debts') = 'array' then p -> 'debts' else '[]' end) loop
    v := btrim(coalesce(x ->> 'amount', ''));
    if v <> '' and (v !~ '^\d+(\.0+)?$' or abs(v::numeric) > 1000000000000) then raise exception 'Số tiền nợ "%" phải là số nguyên đồng, không âm.', left(v, 30); end if;
  end loop;
end $$;
revoke all on function public.app__ca_so_kiem(jsonb) from public, anon, authenticated;
select pg_temp.va265('app_ca_recon_save',
  E'  a := public.app__need(''doi_soat''); perform public.app__cs_phieu(p_id);',
  E'  a := public.app__need(''doi_soat''); perform public.app__cs_phieu(p_id);\n  perform public.app__ca_so_kiem(p);   -- tệp 265 (a9b.7)');
select pg_temp.va265('app_ca_save',
  E'  r := public.app__ca_need_edit(p_id);',
  E'  r := public.app__ca_need_edit(p_id);\n  perform public.app__ca_so_kiem(p);   -- tệp 265 (a9b.7)');

insert into public.app_migrations(file) values ('265_thap_quyet_tien.sql') on conflict (file) do nothing;

$m265$;
  t1 := clock_timestamp();
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  foreach t in array ds loop execute format($q$insert into _so265 select 2, %L, count(*) || ' · ' || coalesce(md5(string_agg(md5(to_jsonb(x)::text), '' order by md5(to_jsonb(x)::text))), '') from public.%I x$q$, t, t); end loop;
  insert into _so265 select 2, 'ca ' || x.id, coalesce(m ->> 'tm_left', '-') || '/' || coalesce(m ->> 'ck_left', '-') from public.shift_reports x, lateral (select public.app__ca_money(x.id) m) z where x.work_date >= '2026-11-01';
  insert into _so265 select 2, 'hàng ' || b.id || ' ' || mo, public.app__nh_month_total(b.id, mo)::text from public.branches b, (values ('2026-11'), ('2026-12')) v(mo);
  for t in select distinct left(work_date, 7) from public.shift_reports where work_date >= '2026-10-01' loop
    begin insert into _so265 select 2, 'công ' || t || ' ' || (r2 ->> 'employee_id'), concat_ws('/', r2 ->> 'hours', r2 ->> 'x2_hours', r2 ->> 'deduct_hours', r2 ->> 'fine', r2 ->> 'absent') from jsonb_array_elements(public.app_bang_cong(t) -> 'rows') r2;
    exception when others then insert into _so265 values (2, 'công ' || t, 'lỗi ' || sqlerrm); end;
  end loop;
  raise exception 'REPORT>> ca so: % · tiền ca đổi (phải 0): % · hàng cơ sở×tháng đổi (phải 0): % · người×tháng so: % · công đổi (phải 0): % · bảng đổi dấu vân: % (delivery_lines đổi kiểu cột đơn giá là bình thường) % · nạp tệp % ms%',
    (select count(*) from _so265 where lan = 1 and k like 'ca %'),
    (select count(*) from _so265 a join _so265 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k like 'ca %' and a.so is distinct from b.so),
    (select count(*) from _so265 a join _so265 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k like 'hàng %' and a.so is distinct from b.so),
    (select count(*) from _so265 where lan = 1 and k like 'công %'),
    (select count(*) from _so265 a full join (select * from _so265 where lan = 2) b on b.k = a.k where coalesce(a.lan, 1) = 1 and coalesce(a.k, b.k) like 'công %' and a.so is distinct from b.so),
    (select string_agg(a.k, ', ') from _so265 a join _so265 b on b.k = a.k and b.lan = 2 where a.lan = 1 and a.k = any(ds) and a.so is distinct from b.so),
    (select string_agg(a.k || ': ' || a.so || ' → ' || b.so, ' · ') from _so265 a join _so265 b on b.k = a.k and b.lan = 2 where a.lan = 1 and (a.k like 'ca %' or a.k like 'hàng %') and a.so is distinct from b.so),
    round(extract(epoch from t1 - t0) * 1000), kq;
end $thu265$;
