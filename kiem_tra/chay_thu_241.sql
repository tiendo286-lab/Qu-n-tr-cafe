-- CHẠY THỬ tệp 241 trên máy chủ thật: nạp nguyên tệp, so lãi / tồn / lệch / sổ / báo cáo / trạng thái + người làm từng ca, bảng công trước – sau; đếm phiếu đang chốt cũ, phiếu trống, ô tiền mặt của HRM. Không in tên người.
-- Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Sinh từ supabase/241_chot_ca_phan_3.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $t241$
declare f jsonb; m text; c text; u text; b record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; kq text; n int; am text; s text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so241(lan int, noi text, muc text, so text) on commit drop;

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m);
      insert into _so241 values (1, b.ma || ' ' || m, 'chi phí + lãi + số chốt tháng', coalesce(f #>> '{totals,chi}', '-') || ' · ' || coalesce(f #>> '{totals,profit}', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (1, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (1, b.ma || ' ' || m, 'lệch từng ca', (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (1, b.ma || ' ' || m, 'sổ thu chi', case when m >= left(public.app__fund_start(), 7) then (select md5((public.app_stc_month(b.id, m) - 'khong_tinh' - 'fabi_cho')::text) where exists (select 1 from public.branches z where z.id = b.id and z.status = 'Đang hoạt động')) end);
    end loop;
  end loop;
  insert into _so241 select 1, 'báo cáo doanh thu', t::text, md5(public.app__sl_doanh_thu(t, d)::text) from (values ('2026-10-15', '2026-11-30'), ('2026-12-01', '2026-12-31')) v(t, d);
  insert into _so241 select 1, 'ca ' || r.id, 'trạng thái + kế toán + ngân hàng', md5(concat_ws('|', r.recon_status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__ca_kt_state(r.id), public.app__kt_bank_sum(r), public.app__ca_eff(r.id))) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _so241 select 1, 'ca ' || r.id, 'ô Doanh thu đã duyệt', public.app__stc_ds_state(r.id) ->> 'dt' from public.shift_reports r where exists (select 1 from public.stc_fix_requests q where q.report_id = r.id and q.status = 'duyet');
  insert into _so241 select 1, 'bảng công', t, md5((public.app_bang_cong(t) - 'at')::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  insert into _so241 select 1, 'file Fabi', 'mọi dòng', count(*) || ' · ' || md5(string_agg(to_jsonb(fz)::text, '|' order by fz.ma_ca)) from public.fabi_shifts fz;
  t1 := clock_timestamp();
  execute $m241$
-- 241 — CHỐT CA CỦA NHÂN VIÊN — PHẦN 3 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao, không đổi số / trạng thái đang có. Đụng VÙNG KHOÁ 1 (tiền ca) và 2 (ô lương tiền mặt).
-- 3.1 giữ chiều Thu / Chi của dòng chưa có số · 3.2 nháp phiếu đang chốt (bảng ca_nhap, không đụng bảng tiền nào) · 3.3 Xoá phiếu mở nhầm
-- 3.4 ai mở phiếu mới của ca nào · 1d ô lương tiền mặt chỉ cho người diện tiền mặt · lệch nhỏ khi quản lý tự chốt · trần giờ kết thúc doanh thu.
-- Hàm chung chỉ vá bằng cách thay chuỗi trên bản đang chạy.
-- Gửi cả tệp trong một lượt (một giao dịch) để thời hạn dưới đây có hiệu lực.
set local lock_timeout = '3s'; set local statement_timeout = '90s';

create or replace function pg_temp.va241(p_fn text, p_cu text, p_moi text, p_dau text default null) returns void language plpgsql as $va$
declare d text; o oid; n int;
begin
  select count(*), max(oid) into n, o from pg_proc where proname = p_fn and pronamespace = 'public'::regnamespace;
  if n <> 1 then raise exception '241: hàm % có % bản', p_fn, n; end if;
  d := pg_get_functiondef(o);
  if position(coalesce(p_dau, p_moi) in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception '241: hàm % có % chỗ "%"', p_fn, n, p_cu; end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ---------- bảng / cột mới ----------
alter table public.shift_report_moves add column if not exists chieu smallint;   -- 1 = thu, -1 = chi; chỉ ghi khi dòng chưa có số tiền
create table if not exists public.ca_nhap(
  report_id bigint not null references public.shift_reports(id) on delete cascade, account_id bigint not null references public.accounts(id) on delete cascade,
  data jsonb not null, goc text not null, at text not null, primary key (report_id, account_id));
create table if not exists public.ca_da_xoa(
  id bigint generated always as identity primary key, report_id bigint not null, branch_id bigint not null, work_date text not null, shift text not null,
  data jsonb not null, reason text not null, by_account bigint not null, at text not null);
alter table public.ca_nhap enable row level security; revoke all on public.ca_nhap from public, anon, authenticated;
alter table public.ca_da_xoa enable row level security; revoke all on public.ca_da_xoa from public, anon, authenticated;

-- ---------- 3.1 ----------
select pg_temp.va241('app__ca_save_core', $a$insert into public.shift_report_moves(report_id, kind, amount, note, sort_order, exchange_key)$a$,
  $a$insert into public.shift_report_moves(report_id, kind, amount, note, sort_order, exchange_key, chieu)$a$);
select pg_temp.va241('app__ca_save_core', $a$coalesce(x ->> 'note', ''), i, nullif(x->>'exchange_key','')::uuid);$a$,
  $a$coalesce(x ->> 'note', ''), i, nullif(x->>'exchange_key','')::uuid, case when coalesce(nullif(x ->> 'amount', '')::bigint, 0) = 0 and x ->> 'chieu' in ('1', '-1') then (x ->> 'chieu')::smallint end);$a$);
select pg_temp.va241('app_ca_save', $a$'note', m.note, 'exchange_key', m.exchange_key) order by$a$, $a$'note', m.note, 'exchange_key', m.exchange_key, 'chieu', m.chieu) order by$a$);

-- ---------- 3.2 nháp ----------
-- Dấu của lần lưu thật gần nhất: nháp dựng trên bản cũ hơn thì bỏ
create or replace function public.app__ca_goc(p_id bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select r.updated_at || '|' || coalesce(r.updated_by, 0) from public.shift_reports r where r.id = p_id
$$;
create or replace function public.app__ca_dang_giu(p_id bigint, p_acc bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.shift_reports r join public.shift_report_parts p on p.report_id = r.id where r.id = p_id and r.status = 'dang_chot' and p.part = 'tien' and p.claimed_by = p_acc and p.done_at is null)
$$;
create or replace function public.app_ca_nhap_luu(p_id bigint, p jsonb, p_goc text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; s text := public.vn_now_text();
begin
  a := public.app__need('chot_ca');
  perform 1 from public.shift_reports where id = p_id for update;   -- xếp hàng với lưu thật / nhận lại phần
  if not public.app__ca_dang_giu(p_id, a.id) then return jsonb_build_object('ok', false, 'ly_do', 'giu'); end if;
  if public.app__ca_goc(p_id) is distinct from p_goc then return jsonb_build_object('ok', false, 'ly_do', 'cu'); end if;
  if jsonb_typeof(p) is distinct from 'object' or length(p::text) > 200000 then raise exception 'Bản nháp không hợp lệ.'; end if;
  insert into public.ca_nhap(report_id, account_id, data, goc, at) values (p_id, a.id, p, p_goc, s)
  on conflict (report_id, account_id) do update set data = excluded.data, goc = excluded.goc, at = excluded.at;
  return jsonb_build_object('ok', true, 'at', s);
end $$;
create or replace function public.app_ca_nhap_doc(p_id bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts; g text;
begin
  a := public.app__need('chot_ca');
  if not public.app__ca_dang_giu(p_id, a.id) then return null; end if;
  g := public.app__ca_goc(p_id);
  return jsonb_build_object('goc', g, 'nhap', (select jsonb_build_object('data', n.data, 'at', n.at) from public.ca_nhap n where n.report_id = p_id and n.account_id = a.id and n.goc = g));
end $$;
select pg_temp.va241('app_ca_save', $a$return public.app__ca_save_core(p_id, q) || jsonb_build_object('parts', to_jsonb(mine));$a$,
  $a$q := public.app__ca_save_core(p_id, q);
  delete from public.ca_nhap where report_id = r.id;   -- tệp 241: đã lưu thật thì hết nháp
  return q || jsonb_build_object('parts', to_jsonb(mine), 'goc', public.app__ca_goc(p_id));$a$);

-- ---------- 3.3 Xoá phiếu mở nhầm ----------
-- Người trong danh sách: web tự đổ từ lịch, giờ đúng lịch / ca, chưa có gì khác → không tính là có số
create or replace function public.app__ca_nguoi_goc(p_id bigint, s jsonb) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(s ->> 'source', '') = 'lich' and coalesce(s ->> 'worked', 'true') in ('1', 'true') and coalesce(nullif(s ->> 'cash_paid', ''), '0') in ('0') and coalesce(trim(s ->> 'absent_reason'), '') = '' and coalesce(trim(s ->> 'note'), '') = ''
     and (coalesce(s ->> 'time_in', '') in ('', coalesce(left(x.j ->> 'start', 5), ''), coalesce(left(bs.start_time, 5), '')))
     and (coalesce(s ->> 'time_out', '') in ('', coalesce(left(x.j ->> 'end', 5), ''), coalesce(left(bs.end_time, 5), '')))
    from public.shift_reports r cross join lateral (select to_jsonb(public.app__ca_sched(r.id, (s ->> 'employee_id')::bigint)) j) x
    left join public.shifts sh on sh.name = r.shift left join public.branch_shifts bs on bs.branch_id = r.branch_id and bs.shift_id = sh.id
   where r.id = p_id
$$;
-- null = phiếu trống; khác null = có gì
create or replace function public.app__ca_co_so(p_id bigint) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare r public.shift_reports; t record; n boolean; d jsonb;
begin
  select * into r from public.shift_reports where id = p_id;
  if r.status <> 'dang_chot' or r.completed_at is not null then return 'phiếu đã gửi'; end if;
  if r.recon_status <> 'chua' or exists (select 1 from public.shift_report_parts where report_id = p_id and done_at is not null) then return 'có phần đã xong'; end if;
  if coalesce(r.total_revenue, 0) <> 0 or coalesce(r.pos_cash, 0) <> 0 or num_nonnulls(r.total_revenue, r.pos_cash, r.pos_transfer, r.reported_transfer, r.cash_counted, r.ipos_opening, r.pos_debt, r.pos_diff, r.cups, r.open_first_count, r.ql_counted) > 0
     or (r.opening_cash is not null and r.shift <> (public.app__shifts())[1]) then return 'đã có số tiền'; end if;
  if r.rev_end is not null or num_nonnulls(r.opening_note, r.diff_note, r.transfer_note, r.goods_note, r.cash_mode) > 0 or coalesce(r.goods_status, 'khong') <> 'khong' then return 'đã ghi giờ doanh thu hoặc ghi chú'; end if;
  if exists (select 1 from public.shift_report_staff s where s.report_id = p_id and not coalesce(public.app__ca_nguoi_goc(p_id, to_jsonb(s)), false)) then return 'đã sửa người làm / giờ / lương'; end if;
  if exists (select 1 from public.fabi_shifts f where f.branch_id = r.branch_id and f.work_date = r.work_date and f.shift = r.shift)
     or exists (select 1 from public.fabi_phu f where f.branch_id = r.branch_id and f.work_date = r.work_date and f.shift = r.shift) then return 'ca đã có file Fabi'; end if;
  -- mọi bảng gắn với phiếu (kể cả bảng thêm sau này)
  for t in select c.table_name tb, c.column_name col from information_schema.columns c join information_schema.tables z on z.table_schema = c.table_schema and z.table_name = c.table_name and z.table_type = 'BASE TABLE'
            where c.table_schema = 'public' and c.column_name in ('report_id', 'closed_report_id', 'done_report_id', 'pay_report_id', 'mv_report', 'prev_report', 'a_from_report', 'c_from_report') and c.table_name not in ('shift_report_staff', 'shift_report_parts', 'ca_nhap', 'ca_da_xoa')
           union select k.conrelid::regclass::text, at.attname::text from pg_constraint k join pg_attribute at on at.attrelid = k.conrelid and at.attnum = k.conkey[1]
            where k.confrelid = 'public.shift_reports'::regclass and k.contype = 'f' and k.conrelid::regclass::text not in ('shift_report_staff', 'shift_report_parts', 'ca_nhap')
  loop
    execute format('select exists (select 1 from public.%I where %I::text = $1)', t.tb, t.col) into n using p_id::text;
    if n then return case when t.col = 'done_report_id' then 'đã đánh dấu xong việc bàn giao' when t.tb = 'shift_report_photos' then 'đã có ảnh' when t.tb = 'shift_report_moves' then 'đã có khoản thu chi' when t.tb = 'shift_debts' then 'đã có khoản nợ'
      when t.tb = 'handover_items' then 'đã ghi bàn giao' when t.tb like 'bank%' or t.tb like 'kt_bank%' or t.tb = 'shift_bank_outs' then 'đã có số ngân hàng' when t.tb = 'delivery_invoices' or t.tb = 'shift_report_goods' then 'đã có phiếu hàng'
      when t.tb = 'eval_marks' then 'đã có đánh giá' when t.tb = 'fabi_shifts' then 'ca đã có file Fabi' else 'đã có dữ liệu khác gắn với phiếu (' || t.tb || ')' end; end if;
  end loop;
  for d in select n2.data from public.ca_nhap n2 where n2.report_id = p_id and n2.goc = public.app__ca_goc(p_id) and public.app__ca_dang_giu(p_id, n2.account_id) loop   -- người ĐANG giữ phần gõ dở
    if exists (select 1 from jsonb_each(case when jsonb_typeof(d -> 'f') = 'object' then d -> 'f' else '{}' end) e where e.value <> 'null') or coalesce(d ->> 'reported_transfer', d ->> 'cups', nullif(d ->> 'close', '')) is not null
       or coalesce(d ->> 'opening_note', '') || coalesce(d ->> 'transfer_note', '') || coalesce(d ->> 'diff_note', '') <> ''
       or jsonb_array_length(case when jsonb_typeof(d -> 'moves') = 'array' then d -> 'moves' else '[]' end) + jsonb_array_length(case when jsonb_typeof(d -> 'debts') = 'array' then d -> 'debts' else '[]' end) > 0
       or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(d -> 'handover') = 'array' then d -> 'handover' else '[]' end) h where trim(coalesce(h ->> 'content', '')) <> '')
       or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(d -> 'staff') = 'array' then d -> 'staff' else '[]' end) s where not coalesce(public.app__ca_nguoi_goc(p_id, s), false)) then return 'đang có bản nháp gõ dở'; end if;
  end loop;
  return null;
end $$;
create or replace function public.app_ca_xoa_nham(p_id bigint, p_ly_do text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; r public.shift_reports; why text := nullif(trim(coalesce(p_ly_do, '')), ''); co text;
begin
  a := public.app__need('chot_ca');
  if coalesce(a.system_role, '') not in ('chu', 'ql_tong') then raise exception 'Chỉ Chủ / Quản lý tổng xoá được phiếu mở nhầm.'; end if;
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca (có thể đã xoá rồi).'; end if;
  if why is null then raise exception 'Ghi lý do xoá phiếu.'; end if;
  co := public.app__ca_co_so(p_id);
  if co is not null then raise exception 'Không xoá được: %. Chỉ xoá phiếu đang chốt còn trống.', co; end if;
  insert into public.ca_da_xoa(report_id, branch_id, work_date, shift, data, reason, by_account, at)
  values (r.id, r.branch_id, r.work_date, r.shift, jsonb_build_object('phieu', to_jsonb(r),
    'nguoi', coalesce((select jsonb_agg(to_jsonb(s)) from public.shift_report_staff s where s.report_id = p_id), '[]'),
    'phan', coalesce((select jsonb_agg(to_jsonb(p)) from public.shift_report_parts p where p.report_id = p_id), '[]')), why, a.id, public.vn_now_text());
  delete from public.shift_reports where id = p_id;
  perform public.app_log('xoa_phieu_mo_nham', 'report=' || r.id || ' ' || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = r.branch_id), '') || ' ' || r.work_date || ' ' || r.shift || ' · ' || why);
end $$;

-- ---------- 3.4 mở phiếu mới ----------
create or replace function public.app__ca_mo_duoc(p_branch bigint, p_date text, p_shift text) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare d date; st text; nay date := public.vn_now()::date;
begin
  begin d := p_date::date; exception when others then return 'Ngày không có thật.'; end;
  if d > nay then return 'Chưa tới ngày làm việc này.'; end if;
  select bs.start_time into st from public.app__bs_ngay(p_branch, p_date) bs join public.shifts s on s.id = bs.shift_id where s.name = p_shift limit 1;   -- giờ ca của ngày đó (tệp 237)
  if st ~ '^\d{1,2}:\d{2}' and public.vn_now() < d + st::time - interval '60 minutes' then
    return 'Chưa tới giờ ca ' || p_shift || ' — mở phiếu được từ ' || to_char(d + st::time - interval '60 minutes', 'HH24:MI DD/MM') || '.'; end if;
  if d < nay - 1 and not (coalesce(public.app_can('doi_soat'), false) and coalesce(public.app__cs_ok(p_branch), false)) then
    return 'Nhân viên chỉ mở phiếu mới của hôm nay và hôm qua. Ca cũ hơn nhờ quản lý cơ sở, Quản lý tổng hoặc Chủ mở.'; end if;
  return null;
end $$;
select pg_temp.va241('app_ca_open', $a$  if p_date > to_char(public.vn_now() + interval '1 day', 'YYYY-MM-DD') then raise exception 'Chưa tới ngày làm việc này.'; end if;
$a$, $a$  if not exists (select 1 from public.shift_reports where branch_id = p_branch and work_date = p_date and shift = p_shift) then   -- tệp 241: phiếu đã có thì ai cũng mở xem / làm tiếp
    declare loi241 text := public.app__ca_mo_duoc(p_branch, p_date, p_shift); begin if loi241 is not null then raise exception '%', loi241; end if; end;
  end if;
$a$, 'app__ca_mo_duoc');

-- ---------- 1d ô lương tiền mặt ----------
-- diện tiền mặt của ca: đúng luật app__tm_dien (tệp 233 / 237); tháng đã khoá lương theo diện lúc khoá
create or replace function public.app__tm_duoc(p_id bigint, p_emp bigint, p_source text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select k.tm from public.luong_chot_ca k where k.report_id = p_id and k.employee_id = p_emp),
    coalesce(e.is_outsider, false) or coalesce(e.pay_cash, false) or (e.status = 'Ngừng làm' and coalesce(p_source, 'lich') <> 'lich' and r.work_date > left(coalesce(e.stopped_at, '9999-12-31'), 10)))
    from public.employees e, public.shift_reports r where e.id = p_emp and r.id = p_id
$$;
-- ghi mới / tăng cho người không thuộc diện → từ chối; giữ nguyên, giảm, xoá thì được
create or replace function public.app__tm_kiem(p_id bigint, p_cu jsonb, p_moi jsonb) returns void language plpgsql stable security definer set search_path to 'public' as $$
declare x record;
begin
  for x in select e.code, e.name, public.app__tm_duoc(p_id, e.id, m.s ->> 'source') ok, (m.s ->> 'cash_paid')::bigint moi,
                  coalesce((select max(nullif(c.s ->> 'cash_paid', '')::bigint) from jsonb_array_elements(case when jsonb_typeof(p_cu) = 'array' then p_cu else '[]' end) c(s) where (c.s ->> 'employee_id')::bigint = e.id), 0) cu
             from jsonb_array_elements(case when jsonb_typeof(p_moi) = 'array' then p_moi else '[]' end) m(s) join public.employees e on e.id = (m.s ->> 'employee_id')::bigint
            where coalesce((m.s ->> 'worked')::boolean, true) and coalesce(nullif(m.s ->> 'cash_paid', '')::bigint, 0) > 0 loop
    if x.moi > x.cu and not coalesce(x.ok, false) then
      raise exception '% – % trả lương theo bảng HRM nên không ghi "Đã trả lương tiền mặt" ở ca này. Ô này chỉ dành cho người ngoài, nhân viên cũ làm ngoài lịch và hồ sơ trả lương tiền mặt.', x.code, x.name; end if;
  end loop;
end $$;
select pg_temp.va241('app__ca_save_core', $a$  delete from public.shift_report_staff where report_id = r.id;
$a$, $a$  perform public.app__tm_kiem(r.id, (select jsonb_agg(to_jsonb(s9) || jsonb_build_object('worked', s9.worked = 1)) from public.shift_report_staff s9 where s9.report_id = r.id), p -> 'staff');   -- tệp 241
  delete from public.shift_report_staff where report_id = r.id;
$a$, 'app__tm_kiem');
select pg_temp.va241('app__ca_save_core', $a$case when (x ->> 'worked')::boolean and exists (select 1 from public.employees e where e.id = (x ->> 'employee_id')::bigint and e.pay_cash)
                 then nullif$a$, $a$case when (x ->> 'worked')::boolean
                 then nullif$a$);
select pg_temp.va241('app_ca_recon_save', $a$    new := new || jsonb_build_object(k, v);
    if (old -> k) is distinct from v then$a$, $a$    if k = 'rev_end' and (old ->> k) is distinct from (v #>> '{}') then perform public.app__ca_gio_tran(r, v #>> '{}'); end if;
    new := new || jsonb_build_object(k, v);
    if (old -> k) is distinct from v then$a$, 'app__ca_gio_tran');
select pg_temp.va241('app_ca_recon_save', $a$    perform public.app__ca_exchange_cats(p_id, a.id);
$a$, $a$    perform public.app__tm_kiem(p_id, old -> 'staff', new -> 'staff');   -- tệp 241 (sau các cửa khoá có sẵn)
    perform public.app__ca_exchange_cats(p_id, a.id);
$a$, 'app__tm_kiem');

-- ---------- giờ kết thúc doanh thu ----------
create or replace function public.app__ca_gio_tran(r public.shift_reports, p_end text) returns void language plpgsql stable security definer set search_path to 'public' as $$
declare t text := to_char(public.app__ca_end_at(r) + interval '6 hours', 'YYYY-MM-DD HH24:MI');
begin
  if left(p_end, 16) > t then raise exception 'Giờ kết thúc doanh thu ca % ghi % — quá giờ hết ca hơn 6 tiếng. Kiểm tra lại ngày và giờ.', r.shift, to_char(p_end::timestamp, 'HH24:MI DD/MM/YYYY'); end if;
end $$;
select pg_temp.va241('app__ca_part_check', $a$    if r.rev_start is not null and r.rev_end is not null and r.rev_end <= r.rev_start then
$a$, $a$    perform public.app__ca_gio_tran(r, r.rev_end);   -- tệp 241
    if r.rev_end <= r.rev_start and public.app__ca_forced_start(r) is not null and r.shift <> (public.app__shifts())[1] then
      raise exception 'Ca % ghi giờ kết thúc doanh thu % nên ca % không gửi được (giờ kết thúc ca này phải sau giờ đó). Nếu ca % ghi sai, nhờ quản lý sửa giờ ở trang đối soát ca %.',
        public.app__ca_prev_shift(r.shift), to_char(r.rev_start::timestamp, 'HH24:MI DD/MM/YYYY'), r.shift, public.app__ca_prev_shift(r.shift), public.app__ca_prev_shift(r.shift);
    end if;
    if r.rev_start is not null and r.rev_end is not null and r.rev_end <= r.rev_start then
$a$, 'app__ca_gio_tran');

-- cửa Sửa giờ ở trang đối soát (app_ca_gio_save): chỉ khi người sửa sang giờ MỚI; giờ giữ nguyên (đã trả về ở trên) và giờ tự lấy theo file Fabi không qua trần
select pg_temp.va241('app__ca_gio_set', $a$  perform set_config('app.ca_gio', r.id::text, true);
  insert into public.shift_report_recon$a$, $a$  if p_action = 'sua_gio' then perform public.app__ca_gio_tran(r, p_end); end if;   -- tệp 241
  perform set_config('app.ca_gio', r.id::text, true);
  insert into public.shift_report_recon$a$, 'app__ca_gio_tran');

-- ---------- quản lý tự chốt, lệch nhỏ (≤ 5.000đ): web tự tạo phiếu khi Hoàn thành, bỏ qua lựa chọn xử lý ----------
select pg_temp.va241('app_ca_submit_unified', $a$     choice := coalesce(p_gaps->it->>'action','sau'); people:='[]';$a$,
  $a$     choice := case when abs(comp) <= 5000 then 'sau' else coalesce(p_gaps->it->>'action','sau') end; people:='[]';   -- tệp 241$a$, '-- tệp 241');

-- ---------- web đọc ----------
select pg_temp.va241('app_ca_get', $a$    'cash_hand', h,
$a$, $a$    'cash_hand', h,
    'tm_ids', coalesce((select jsonb_agg(distinct (s9 ->> 'employee_id')::bigint) from jsonb_array_elements(public.app__ca_staff(r.id)) s9 where public.app__tm_duoc(r.id, (s9 ->> 'employee_id')::bigint, s9 ->> 'source')), '[]'::jsonb),   -- tệp 241: ai được ghi ô lương tiền mặt
    'can_xoa_nham', coalesce(a.system_role, '') in ('chu', 'ql_tong') and r.status = 'dang_chot' and r.completed_at is null,
    'end_at', to_char(public.app__ca_end_at(r), 'YYYY-MM-DD HH24:MI'),
$a$, $a$'tm_ids'$a$);

do $$ declare f text; begin
  foreach f in array array['app__ca_goc(bigint)', 'app__ca_dang_giu(bigint,bigint)', 'app__ca_nguoi_goc(bigint,jsonb)', 'app__ca_co_so(bigint)', 'app__ca_mo_duoc(bigint,text,text)', 'app__tm_duoc(bigint,bigint,text)', 'app__tm_kiem(bigint,jsonb,jsonb)', 'app__ca_gio_tran(public.shift_reports,text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated'; end loop;
  foreach f in array array['app_ca_nhap_luu(bigint,jsonb,text)', 'app_ca_nhap_doc(bigint)', 'app_ca_xoa_nham(bigint,text)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated'; end loop;
end $$;

insert into public.app_migrations(file) values ('241_chot_ca_phan_3.sql') on conflict (file) do nothing;
$m241$;
  t2 := clock_timestamp();

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m);
      insert into _so241 values (2, b.ma || ' ' || m, 'chi phí + lãi + số chốt tháng', coalesce(f #>> '{totals,chi}', '-') || ' · ' || coalesce(f #>> '{totals,profit}', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (2, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (2, b.ma || ' ' || m, 'lệch từng ca', (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (2, b.ma || ' ' || m, 'sổ thu chi', case when m >= left(public.app__fund_start(), 7) then (select md5((public.app_stc_month(b.id, m) - 'khong_tinh' - 'fabi_cho')::text) where exists (select 1 from public.branches z where z.id = b.id and z.status = 'Đang hoạt động')) end);
    end loop;
  end loop;
  insert into _so241 select 2, 'báo cáo doanh thu', t::text, md5(public.app__sl_doanh_thu(t, d)::text) from (values ('2026-10-15', '2026-11-30'), ('2026-12-01', '2026-12-31')) v(t, d);
  insert into _so241 select 2, 'ca ' || r.id, 'trạng thái + kế toán + ngân hàng', md5(concat_ws('|', r.recon_status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__ca_kt_state(r.id), public.app__kt_bank_sum(r), public.app__ca_eff(r.id))) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _so241 select 2, 'ca ' || r.id, 'ô Doanh thu đã duyệt', public.app__stc_ds_state(r.id) ->> 'dt' from public.shift_reports r where exists (select 1 from public.stc_fix_requests q where q.report_id = r.id and q.status = 'duyet');
  insert into _so241 select 2, 'bảng công', t, md5((public.app_bang_cong(t) - 'at')::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  insert into _so241 select 2, 'file Fabi', 'mọi dòng', count(*) || ' · ' || md5(string_agg(to_jsonb(fz)::text, '|' order by fz.ma_ca)) from public.fabi_shifts fz;

  select count(*), string_agg(x, E'\n   ') into n, am from (select a.noi || ' · ' || a.muc || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(z.so, '-') x from _so241 a full join _so241 z on z.lan = 2 and z.noi = a.noi and z.muc = a.muc where a.lan = 1 and a.so is distinct from z.so limit 40) q;
  kq := E'\nSố đổi trước – sau (phải 0): ' || n || coalesce(E'\n   ' || am, '') || E'\nSố mục đã so: ' || (select count(*) from _so241 where lan = 1);
  kq := kq || E'\nPhiếu đang chốt: ' || (select count(*) || ' · của ngày trước hôm qua: ' || count(*) filter (where r.work_date < to_char(public.vn_now()::date - 1, 'YYYY-MM-DD')) || ' · còn TRỐNG (xoá được): ' || count(*) filter (where public.app__ca_co_so(r.id) is null) from public.shift_reports r where r.status = 'dang_chot');
  for b in select coalesce(x.display_code, x.code) ma, r.work_date, r.shift, coalesce(public.app__ca_co_so(r.id), 'TRỐNG') co from public.shift_reports r join public.branches x on x.id = r.branch_id where r.status = 'dang_chot' order by r.work_date limit 30 loop
    kq := kq || E'\n   ' || b.ma || ' ' || b.work_date || ' ' || b.shift || ' · ' || b.co; end loop;
  kq := kq || E'\nÔ Đã trả lương tiền mặt: ' || (select count(*) || ' ô · của nhân viên HRM (giữ nguyên, không ghi thêm được): ' || count(*) filter (where not coalesce(public.app__tm_duoc(q.id, q.emp, q.src), false)) || ' ô, ở ' || count(distinct q.id) filter (where not coalesce(public.app__tm_duoc(q.id, q.emp, q.src), false)) || ' ca, từ 01/11: ' || count(*) filter (where q.work_date >= '2026-11-01' and not coalesce(public.app__tm_duoc(q.id, q.emp, q.src), false)) || ' ô'
    from (select r.id, r.work_date, (z.s ->> 'employee_id')::bigint emp, z.s ->> 'source' src from public.shift_reports r cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) z(s) where coalesce((z.s ->> 'worked')::boolean, true) and coalesce(nullif(z.s ->> 'cash_paid', '')::bigint, 0) > 0) q);
  kq := kq || E'\nCa có giờ kết thúc doanh thu quá giờ hết ca 6 tiếng: ' || (select count(*) from public.shift_reports r where left(coalesce(public.app__ca_eff(r.id) ->> 'rev_end', r.rev_end), 16) > to_char(public.app__ca_end_at(r) + interval '6 hours', 'YYYY-MM-DD HH24:MI'));
  kq := kq || E'\nHàm nội bộ lộ cho web (phải trống): ' || coalesce((select string_agg(p.proname, ', ') from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__ca_goc', 'app__ca_dang_giu', 'app__ca_nguoi_goc', 'app__ca_co_so', 'app__ca_mo_duoc', 'app__tm_duoc', 'app__tm_kiem', 'app__ca_gio_tran') and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))), '');
  raise exception 'REPORT>> so trước % ms · nạp % ms · cả lượt % ms%', round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), round(extract(epoch from clock_timestamp() - t0) * 1000), kq;
end $t241$;
