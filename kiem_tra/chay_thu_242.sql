-- CHẠY THỬ tệp 242 trên máy chủ thật: nạp nguyên tệp rồi so trước – sau TỪNG cơ sở × tháng 10–12: lãi, chi phí, phải rút, tồn quỹ; chênh tách theo ý 1 (khách mượn từng bị tính chi phí) / ý 4 (một công thức tồn) / khác (phải 0).
-- Đếm: nợ khách sẽ chặn chốt tháng 11, ca thiếu phiếu, ca dư để sau, khoản nhóm kho tổng ghi tay (N6: mã + số tiền). Không in tên người. Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Chạy ngoài giờ giao ca.
-- Sinh từ supabase/242_chot_thang_phan_5.sql: sửa tệp đó thì sinh lại.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $t242$
declare f jsonb; j jsonb; m text; c text; u text; b record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; kq text := ''; khac int := 0; s text; k jsonb;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s242(lan int, noi text, thang text, muc text, so bigint, ma text) on commit drop;
  -- ý 1 dự tính: khoản khách mượn / cho nợ đang bị tính là chi phí
  create temp table _y1 on commit drop as select coalesce(br.display_code, br.code) noi, left(t.work_date, 7) thang, -sum(t.amount)::bigint so, count(*) n
    from public.branches br cross join lateral public.app__tc_moves_x(br.id, '2026-10-01', '2026-12-31') t left join public.fin_move_cats fc on fc.report_id = t.report_id and fc.mkey = t.mkey
   where t.auto = 'muon' and coalesce(fc.excluded, 0) = 0 group by 1, 2;
  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma, status from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m); j := null;
      if m >= left(public.app__fund_start(), 7) and b.status = 'Đang hoạt động' then j := public.app_stc_month(b.id, m); end if;
      insert into _s242 values (1, b.ma, m, 'chi', (f #>> '{totals,chi}')::bigint, null), (1, b.ma, m, 'lãi', (f #>> '{totals,profit}')::bigint, null),
        (1, b.ma, m, 'phải rút', (f #>> '{recon,must}')::bigint, null), (1, b.ma, m, 'còn quỹ chốt tháng', (f #>> '{recon,closing}')::bigint, null),
        (1, b.ma, m, 'tồn TM', public.app__fund_balance(b.id, 'tien_mat', c), null), (1, b.ma, m, 'tồn CK', public.app__fund_balance(b.id, 'chuyen_khoan', c), null),
        (1, b.ma, m, 'Tổng TM', (j #>> '{opening,tm}')::bigint + (select coalesce(sum(case when i ->> 'book' = 'thu' then (i ->> 'amount')::bigint else -(i ->> 'amount')::bigint end), 0) from jsonb_array_elements(j -> 'items') i where i ->> 'pm' = 'tm' and not coalesce((i ->> 'void')::boolean, false)), null),
        (1, b.ma, m, 'Tổng CK', (j #>> '{opening,ck}')::bigint + (select coalesce(sum(case when i ->> 'book' = 'thu' then (i ->> 'amount')::bigint else -(i ->> 'amount')::bigint end), 0) from jsonb_array_elements(j -> 'items') i where i ->> 'pm' = 'ck' and not coalesce((i ->> 'void')::boolean, false)), null),
        (1, b.ma, m, 'lệch từng ca', null, (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (1, b.ma, m, 'sổ thu chi', null, md5(coalesce((j - 'compare' - 'items' - 'bank_ca' - 'kho_lhp' - 'kho_ca')::text, '') || coalesce((select string_agg((i - 'no_cost')::text, '|' order by i ->> 'id', i::text) from jsonb_array_elements(j -> 'items') i), '')));
    end loop;
  end loop;
  insert into _s242 select 1, 'bảng công', t, 'md5', null, md5((public.app_bang_cong(t) - 'at')::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  insert into _s242 select 1, 'ca', null, 'trạng thái + số ca', count(*), md5(string_agg(concat_ws('|', r.id, r.recon_status, r.status, public.app__ca_eff(r.id), exists (select 1 from public.stc_ca_done d where d.report_id = r.id)), '~' order by r.id)) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _s242 select 1, 'kiểm quỹ đã lưu', null, 'md5', count(*), md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by q.id), '')) from public.fund_counts q;
  insert into _s242 select 1, 'nợ', null, 'md5', count(*), md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by q.id), '')) from public.shift_debts q;
  insert into _s242 select 1, 'kho', t, 'md5', null, md5(public.app_hh_month(t)::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  t1 := clock_timestamp();
  execute $m242$
-- 242 — CHỐT THÁNG, SỔ QUỸ, CÔNG NỢ, QUỸ KHO TỔNG — PHẦN 5 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao; không sửa dòng dữ liệu nào đang có. Đụng VÙNG KHOÁ 1 và 2 (trừ lương).
-- 1 khách mượn / cho nợ không bao giờ là chi phí; khách không trả → Trừ lương · 2 khoản sinh từ phiếu chi CK của ca chỉ sửa ở ca · 3 Quỹ kho tổng
-- 4 một công thức tồn quỹ · 5 sửa số / xoá nợ ghi nhầm · 6 hỏi lại phiếu giống hệt trong 5 phút · 7 ca thiếu phiếu · 8 ca dư để sau chặn chốt tháng.
-- Hàm chung chỉ vá bằng cách thay chuỗi trên bản đang chạy. Chạy cả tệp trong MỘT giao dịch (một lần gửi).
set local lock_timeout = '3s'; set local statement_timeout = '90s';

create or replace function pg_temp.va242(p_fn text, p_cu text, p_moi text, p_dau text default null) returns void language plpgsql as $va$
declare d text; o oid; n int;
begin
  select count(*), max(oid) into n, o from pg_proc where proname = p_fn and pronamespace = 'public'::regnamespace;
  if n <> 1 then raise exception '242: hàm % có % bản', p_fn, n; end if;
  d := pg_get_functiondef(o);
  if position(coalesce(p_dau, p_moi) in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception '242: hàm % có % chỗ "%"', p_fn, n, p_cu; end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ---------- bảng / cột mới ----------
alter table public.shift_shortfalls add column if not exists debt_id bigint references public.shift_debts(id) on delete restrict;   -- khách không trả → trừ lương
create index if not exists shift_shortfalls_debt on public.shift_shortfalls(debt_id) where debt_id is not null;
alter table public.shift_debts drop constraint if exists shift_debts_collect_kind_check;
alter table public.shift_debts add constraint shift_debts_collect_kind_check check (collect_kind is null or collect_kind in ('tien_mat', 'chuyen_khoan', 'gia_dinh', 'tru_luong'));
create table if not exists public.luong_ten_cu(report_id bigint not null references public.shift_reports(id) on delete cascade, employee_id bigint not null, note text not null, at text not null default public.vn_now_text(), primary key (report_id, employee_id));
create table if not exists public.ca_thieu_phieu(branch_id bigint not null references public.branches(id), work_date text not null, shift text not null, kind text not null check (kind in ('nghi', 'ly_do')),
  reason text, by_account bigint, at text not null default public.vn_now_text(), primary key (branch_id, work_date, shift));
create table if not exists public.phieu_vua_ghi(bang text not null, id bigint not null, khoa text not null, at timestamptz not null default clock_timestamp(), primary key (bang, id));
create index if not exists phieu_vua_ghi_khoa on public.phieu_vua_ghi(khoa, at);
alter table public.fin_move_cats add column if not exists kho_so bigint;   -- két ca trả hộ kho tổng (Quỹ kho)
create table if not exists public.kho_quy(
  id bigint generated always as identity primary key, loai text not null check (loai in ('muon_ck', 'muon_tra_ho', 'chi', 'tra_lhp', 'tra_kho', 'bu_tru')),
  ngay text not null, so_tien bigint not null check (so_tien > 0), noi_dung text not null default '', hinh_thuc text not null default 'chuyen_khoan' check (hinh_thuc in ('tien_mat', 'chuyen_khoan')),
  branch_id bigint references public.branches(id), trang_thai text not null default 'xong' check (trang_thai in ('cho_nhan', 'xong')), nhan_ngay text, nhan_by bigint, nhan_at text, nhan_vai text,
  created_by bigint, created_at text not null default public.vn_now_text(), huy_at text, huy_by bigint, huy_ly_do text);
create table if not exists public.kho_quy_tra(
  id bigint generated always as identity primary key, kho_id bigint not null references public.kho_quy(id), branch_id bigint not null references public.branches(id), month text not null,
  amount bigint not null check (amount > 0), payment_id bigint);
create table if not exists public.kho_quy_dau(id bigint generated always as identity primary key, ngay text not null, so_du bigint not null, ly_do text, by_account bigint, at text not null default public.vn_now_text());   -- dòng mới nhất đang dùng, dòng trước là bản cũ
do $$ declare t text; begin
  foreach t in array array['luong_ten_cu', 'ca_thieu_phieu', 'phieu_vua_ghi', 'kho_quy', 'kho_quy_tra', 'kho_quy_dau'] loop
    execute 'alter table public.' || t || ' enable row level security'; execute 'revoke all on public.' || t || ' from public, anon, authenticated'; end loop;
end $$;
insert into public.settings(key, value) values ('kho_quy_co_so', 'LHP') on conflict (key) do nothing;

-- ==================== Ý 1a: khách mượn / cho nợ không bao giờ là chi phí; đổi tên nhân viên không mất nhóm ====================
select pg_temp.va242('app__fin_calc', $a$'mkey', m.mkey, 'category_id', fc.category_id, 'excluded', coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1,$a$,
  $a$'mkey', m.mkey, 'auto', m.auto, 'category_id', case when coalesce(m.auto, '') <> 'muon' then fc.category_id end, 'excluded', coalesce(m.auto, '') = 'muon' or coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1,   -- tệp 242$a$);
select pg_temp.va242('app__fin_calc', $a$select x.id as rid, x.work_date, x.shift, t.ord, t.v ->> 'kind' as kind,$a$,
  $a$select x.id as rid, x.work_date, x.shift, t.ord, t.v ->> 'auto' as auto, t.v ->> 'kind' as kind,$a$);
do $$ declare f text; d text; n int; begin   -- khoá dòng chi lương theo tên lúc ghi (luong_ten_cu), không theo tên mới
  foreach f in array array['app__fin_calc', 'app__tc_moves_x', 'app_stc_month'] loop
    d := pg_get_functiondef(('public.' || f)::regproc);
    if position($a$coalesce(t.v ->> 'knote', t.v ->> 'note', '')$a$ in d) > 0 then continue; end if;
    n := (length(d) - length(replace(d, $a$|| '|' || coalesce(t.v ->> 'note', ''))$a$, ''))) / length($a$|| '|' || coalesce(t.v ->> 'note', ''))$a$);
    if n <> 2 then raise exception '242: hàm % có % chỗ khoá', f, n; end if;
    execute replace(d, $a$|| '|' || coalesce(t.v ->> 'note', ''))$a$, $a$|| '|' || coalesce(t.v ->> 'knote', t.v ->> 'note', ''))$a$);
  end loop;
end $$;
select pg_temp.va242('app__ca_eff', $a$'auto', 'luong', 'employee_id', e.id) order by e.code)$a$,
  $a$'auto', 'luong', 'employee_id', e.id) || coalesce((select jsonb_build_object('knote', k.note) from public.luong_ten_cu k where k.report_id = p_id and k.employee_id = e.id), '{}'::jsonb) order by e.code)   -- tệp 242$a$);
create or replace function public.app__luong_ten_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if (OLD.code, OLD.name) is distinct from (NEW.code, NEW.name) then
    insert into public.luong_ten_cu(report_id, employee_id, note)
    select r.id, OLD.id, 'Chi lương – ' || OLD.code || ' – ' || OLD.name from public.shift_reports r
     where exists (select 1 from jsonb_array_elements(public.app__ca_staff(r.id)) s where (s ->> 'employee_id')::bigint = OLD.id and coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) > 0)
    on conflict do nothing;
  end if;
  return NEW;
end $$;
drop trigger if exists luong_ten_cu on public.employees;
create trigger luong_ten_cu before update of code, name on public.employees for each row execute function public.app__luong_ten_trg();
do $$ declare f text; begin
  foreach f in array array['app_fin_close', 'app__fin_missing'] loop
    perform pg_temp.va242(f, $a$from public.app__tc_moves(p_branch, p_month || '-01', p_month || '-31') m$a$, $a$from public.app__tc_moves_x(p_branch, p_month || '-01', p_month || '-31') m$a$);
    perform pg_temp.va242(f, $a$where coalesce(fc.checked, 0) = 0;$a$, $a$where coalesce(fc.checked, 0) = 0 and coalesce(m.auto, '') <> 'muon';$a$);
  end loop;
end $$;
select pg_temp.va242('app_stc_month', $a$coalesce(fc.excluded, case when mv.amt > 0 then 1 else 0 end) = 1,
           null, null, false, null, 'm:'$a$, $a$coalesce(mv.auto, '') = 'muon' or coalesce(fc.excluded, case when mv.amt > 0 then 1 else 0 end) = 1,
           null, null, false, null, 'm:'$a$);

-- ==================== Ý 1b: khách không trả → Trừ lương (không két, không lệch, không chi phí, không đụng đối soát ca) ====================
select pg_temp.va242('app__ca_item_label', $a$when 'am_tien' then$a$, $a$when 'khach_no' then 'Khách không trả nợ' when 'am_tien' then$a$);
select pg_temp.va242('app__fin_calc', $a$and s.status <> 'huy';

  -- tổng chi / thu$a$, $a$and s.status <> 'huy' and s.item <> 'khach_no';
  ka := ka || jsonb_build_object('khach_no', (select coalesce(sum(s.amount), 0) from public.shift_shortfalls s join public.shift_reports x on x.id = s.report_id
    where x.branch_id = p_branch and x.work_date between d0::text and d1::text and s.status <> 'huy' and s.item = 'khach_no'));   -- tệp 242: khách không trả, không thuộc tiền thiếu của ca

  -- tổng chi / thu$a$, $a$'khach_no'$a$);
select pg_temp.va242('app__ca_gap_source_guard', $a$declare rid bigint; rid2 bigint;
begin$a$, $a$declare rid bigint; rid2 bigint;
begin
  if TG_TABLE_NAME = 'shift_shortfalls' and coalesce(to_jsonb(NEW) ->> 'item', to_jsonb(OLD) ->> 'item') = 'khach_no' then return case when TG_OP = 'DELETE' then OLD else NEW end; end if;   -- tệp 242: không thuộc đối soát ca$a$);
create or replace function public.app__khach_no_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end;
begin
  if coalesce(o ->> 'item', n ->> 'item') = 'khach_no' and coalesce(current_setting('app.khach_no', true), '') <> '1'
     and (TG_OP <> 'UPDATE' or o - 'seen_at' - 'reply' - 'reply_at' is distinct from n - 'seen_at' - 'reply' - 'reply_at') then
    raise exception 'Khoản khách không trả nợ: ghi / huỷ ở trang Công nợ.';
  end if;
  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $$;
drop trigger if exists khach_no on public.shift_shortfalls;
create trigger khach_no before insert or update or delete on public.shift_shortfalls for each row execute function public.app__khach_no_trg();
-- ca gốc của khoản nợ (phần còn thiếu khi trả nợ / khoản tách thuộc ca của khoản đầu tiên)
create or replace function public.app__no_goc(p_debt bigint) returns bigint language sql stable security definer set search_path to 'public' as $$
  with recursive t as (select d.id, d.report_id, coalesce(d.rest_of, d.split_from) cha, 0 n from public.shift_debts d where d.id = p_debt
    union all select d.id, d.report_id, coalesce(d.rest_of, d.split_from), t.n + 1 from public.shift_debts d join t on d.id = t.cha where t.report_id is null and t.n < 50)
  select report_id from t where report_id is not null order by n limit 1
$$;
create or replace function public.app__no_tl_need(p_debt bigint) returns public.shift_reports language plpgsql stable security definer set search_path to 'public' as $$
declare d public.shift_debts; r public.shift_reports; a public.accounts := public.app_account();
begin
  select * into d from public.shift_debts where id = p_debt;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or public.app__gap_role(d.branch_id) is null then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này được làm.'; end if;
  select * into r from public.shift_reports where id = public.app__no_goc(p_debt);
  if coalesce(d.grp, 'khach') <> 'khach' or r.id is null or r.status <> 'hoan_thanh' or d.gap_report is not null or d.mv_report is not null or d.from_loan is not null then
    raise exception 'Chỉ trừ lương được nợ khách hàng phát sinh trong ca.'; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại tháng rồi mới làm được.', right(left(r.work_date, 7), 2) || '/' || left(r.work_date, 4); end if;
  perform public.app__luong_chan(r.work_date);
  return r;
end $$;
create or replace function public.app_cn_tl_xem(p_debt bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r public.shift_reports; d public.shift_debts;
begin
  r := public.app__no_tl_need(p_debt); select * into d from public.shift_debts where id = p_debt;
  return jsonb_build_object('id', d.id, 'amount', d.amount, 'closed', d.closed_at is not null, 'shift', r.shift, 'date', r.work_date,
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'role', s ->> 'role', 'rank', e.rank, 'chot', e.id = (select ac.employee_id from public.accounts ac where ac.id = r.completed_by)) order by e.code)
      from jsonb_array_elements(public.app__ca_staff(r.id)) s join public.employees e on e.id = (s ->> 'employee_id')::bigint where coalesce((s ->> 'worked')::boolean, true)), '[]'));
end $$;
create or replace function public.app_cn_tl(p_debt bigint, p_people jsonb, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); d public.shift_debts; r public.shift_reports; x jsonb; e bigint; ea bigint; emps bigint[] := '{}'; tot bigint := 0; rs text := nullif(trim(coalesce(p_reason, '')), ''); nt text;
begin
  select * into d from public.shift_debts where id = p_debt for update;
  r := public.app__no_tl_need(p_debt);
  if d.closed_at is not null then raise exception 'Khoản nợ này đã thu hoặc đã xử lý rồi — tải lại trang.'; end if;
  if rs is null then raise exception 'Ghi lý do.'; end if;
  if jsonb_typeof(coalesce(p_people, 'null')) <> 'array' or jsonb_array_length(p_people) = 0 then raise exception 'Chọn nhân viên chịu.'; end if;
  for x in select * from jsonb_array_elements(p_people) loop
    if coalesce(x ->> 'amount', '') !~ '^[0-9]{1,15}$' or coalesce(x ->> 'employee_id', '') !~ '^[0-9]{1,15}$' then raise exception 'Số tiền của từng nhân viên phải lớn hơn 0.'; end if;
    e := (x ->> 'employee_id')::bigint; ea := (x ->> 'amount')::bigint;
    perform public.app__gap_nguoi(r.id, e);
    if e = any(emps) then raise exception 'Mỗi nhân viên chỉ chọn một lần.'; end if;
    if ea <= 0 then raise exception 'Số tiền của từng nhân viên phải lớn hơn 0.'; end if;
    emps := emps || e; tot := tot + ea;
  end loop;
  if tot <> d.amount then raise exception 'Tổng trừ lương (%) phải bằng đúng số nợ còn lại (%).', public.app__vnd(tot), public.app__vnd(d.amount); end if;
  nt := 'Không trả, đã trừ lương ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM');
  perform set_config('app.khach_no', '1', true);
  for x in select * from jsonb_array_elements(p_people) loop
    insert into public.shift_shortfalls(report_id, item, employee_id, amount, reason, created_by, status, auto_tru, status_note, status_by, status_at, debt_id)
    values (r.id, 'khach_no', (x ->> 'employee_id')::bigint, (x ->> 'amount')::bigint, 'Khách không trả nợ: ' || d.table_name || ' · ' || rs, a.id, 'tru_luong', false, 'Khách không trả nợ', a.id, public.vn_now_text(), d.id);
    perform public.app__notify_emp((x ->> 'employee_id')::bigint, 'Bạn có khoản trừ lương — khách không trả nợ',
      public.app__ca_title(r) || ': bạn chịu ' || public.app__vnd((x ->> 'amount')::bigint) || E'\nLý do: ' || rs || E'\nNgười ghi: ' || public.app__acc_name(a.id) || E'\nKhách trả sau thì tiền đưa bạn, không cho vào két.', '/cua-toi/khoan-am');
  end loop;
  perform set_config('app.khach_no', '', true);
  update public.shift_debts set closed_at = public.vn_now_text(), closed_by = a.id, closed_report_id = null, collect_kind = 'tru_luong', close_note = nt where id = d.id;
  perform public.app_log('khach_no_tru_luong', 'debt=' || d.id || ' report=' || r.id || ' ' || tot);
end $$;
create or replace function public.app_cn_tl_huy(p_debt bigint, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); d public.shift_debts; r public.shift_reports; s public.shift_shortfalls; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  select * into d from public.shift_debts where id = p_debt for update;
  r := public.app__no_tl_need(p_debt);
  if d.closed_at is null or coalesce(d.collect_kind, '') <> 'tru_luong' then raise exception 'Khoản nợ này không ở trạng thái đã trừ lương — tải lại trang.'; end if;
  if rs is null then raise exception 'Ghi lý do huỷ.'; end if;
  perform set_config('app.khach_no', '1', true);
  for s in select * from public.shift_shortfalls where debt_id = d.id and status <> 'huy' for update loop
    perform public.app__cua_minh_need(s.employee_id);
    update public.shift_shortfalls set status = 'huy', status_note = 'Huỷ: ' || rs, status_by = a.id, status_at = public.vn_now_text() where id = s.id;
    perform public.app__notify_emp(s.employee_id, 'Khoản trừ lương đã được huỷ', public.app__ca_title(r) || ' · Khách không trả nợ: khoản ' || public.app__vnd(s.amount) || ' đã huỷ. ' || rs, '/cua-toi/khoan-am');
  end loop;
  perform set_config('app.khach_no', '', true);
  update public.shift_debts set closed_at = null, closed_by = null, collect_kind = null, close_note = null where id = d.id;
  perform public.app_log('khach_no_tru_luong_huy', 'debt=' || d.id || ' ' || d.amount || ' · ' || rs);
end $$;
-- nợ khách hàng phát sinh trong tháng (theo ngày ca; không có ca thì theo ngày ghi) còn chưa thu / chưa trừ lương
create or replace function public.app__ca_thieu(p_branch bigint, p_month text) returns table(d text, shift text, so int, kind text, reason text, by_account bigint, at text) language sql stable security definer set search_path to 'public' as $$
  with k as (select (p_month || '-01')::date d0, (p_month || '-01')::date + interval '1 month' - interval '1 day' d1, to_char(public.vn_now(), 'YYYY-MM-DD') nay),
  x as (select to_char(g, 'YYYY-MM-DD') d, s.name, s.sort_order from k, generate_series(k.d0, k.d1, interval '1 day') g, public.branch_shifts bs join public.shifts s on s.id = bs.shift_id
    where bs.branch_id = p_branch and bs.enabled = 1 and s.status = 'Đang sử dụng' and public.app__ca_chain(s.name) and to_char(g, 'YYYY-MM-DD') < k.nay)
  select x.d, x.name, x.sort_order::int, c.kind, c.reason, c.by_account, c.at from x left join public.ca_thieu_phieu c on c.branch_id = p_branch and c.work_date = x.d and c.shift = x.name
   where not exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date = x.d and r.shift = x.name and r.status in ('hoan_thanh', 'dang_chot'))
$$;
create or replace function public.app__ca_thieu_ghi(p_branch bigint, p_month text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('date', t.d, 'shift', t.shift, 'kind', t.kind, 'reason', t.reason, 'by', public.app__acc_name(t.by_account), 'at', t.at) order by t.d, t.so), '[]') from public.app__ca_thieu(p_branch, p_month) t where t.kind is not null
$$;
create or replace function public.app__fin_chan(p_branch bigint, p_month text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with k as (select p_month || '-01' d0, to_char((p_month || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD') d1)
  select jsonb_build_object(
    'no_khach', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'name', q.table_name, 'amount', q.amount, 'date', q.d, 'shift', q.shift, 'kind', coalesce(q.kind, 'bill')) order by q.d, q.id)
      from (select d.id, d.table_name, d.amount, d.kind, o.shift, coalesce(o.work_date, left(d.created_at, 10)) d from public.shift_debts d left join public.shift_reports o on o.id = public.app__no_goc(d.id)
             where d.branch_id = p_branch and d.closed_at is null and d.amount > 0 and coalesce(d.grp, 'khach') = 'khach' and coalesce(d.family, 0) = 0) q, k where q.d between k.d0 and k.d1), '[]'),
    'thieu_phieu', coalesce((select jsonb_agg(jsonb_build_object('date', t.d, 'shift', t.shift) order by t.d, t.so) from public.app__ca_thieu(p_branch, p_month) t where t.kind is null), '[]'),
    'thieu_ghi', public.app__ca_thieu_ghi(p_branch, p_month),
    'ca_du', coalesce((select jsonb_agg(jsonb_build_object('id', g.report_id, 'date', g.work_date, 'shift', g.shift, 'item', g.item, 'amount', g.remain) order by g.work_date, g.report_id) from k, public.app__gap_rows(p_branch, k.d0, k.d1) g where g.kind = 'du' and g.state = 'du'), '[]'))
$$;
select pg_temp.va242('app_fin_close', $a$declare a public.accounts; j jsonb;$a$, $a$declare kk jsonb; a public.accounts; j jsonb;$a$);
select pg_temp.va242('app_fin_close', $a$  if (j -> 'recon' ->> 'active')::boolean then$a$, $a$  kk := public.app__fin_chan(p_branch, p_month);   -- tệp 242
  n := jsonb_array_length(kk -> 'no_khach');
  if n > 0 then raise exception 'Còn % khoản nợ khách hàng phát sinh trong tháng chưa thu / chưa trừ lương (tổng %). Vào Công nợ: khách trả thì bấm Đã thu, khách không trả thì bấm "Khách không trả → Trừ lương". Tháng đã khoá lương thì Chủ bấm Mở khoá lương ở Bảng công trước.',
    n, public.app__vnd((select sum((x ->> 'amount')::bigint) from jsonb_array_elements(kk -> 'no_khach') x)::bigint); end if;
  n := jsonb_array_length(kk -> 'thieu_phieu');
  if n > 0 then raise exception 'Còn % ca dự kiến chưa có phiếu chốt ca. Ghi "Quán nghỉ" hoặc lý do ở khung "Còn thiếu để chốt tháng".', n; end if;
  n := jsonb_array_length(kk -> 'ca_du');
  if n > 0 then raise exception 'Còn % ca dư tiền đang "Để sau". Xử lý phiếu chênh lệch của ca rồi mới chốt tháng.', n; end if;
  if (j -> 'recon' ->> 'active')::boolean then$a$, $a$kk := public.app__fin_chan$a$);
select pg_temp.va242('app__fin_missing', $a$    'in_progress', prog, 'recon', rc);$a$, $a$    'in_progress', prog, 'recon', rc) || public.app__fin_chan(p_branch, p_month);$a$);

-- ==================== Ý 7: ca dự kiến thiếu phiếu ====================
create or replace function public.app_fin_thieu_ghi(p_branch bigint, p_ca jsonb, p_kind text, p_reason text) returns int language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app__fin_need(p_branch); x jsonb; rs text := nullif(trim(coalesce(p_reason, '')), ''); n int := 0;
begin
  if coalesce(p_kind, '') not in ('nghi', 'ly_do', 'bo') then raise exception 'Chọn Quán nghỉ hoặc ghi lý do.'; end if;
  if p_kind = 'ly_do' and rs is null then raise exception 'Ghi lý do ca không có phiếu.'; end if;
  if jsonb_typeof(coalesce(p_ca, 'null')) <> 'array' or jsonb_array_length(p_ca) = 0 then raise exception 'Chọn ca.'; end if;
  for x in select * from jsonb_array_elements(p_ca) loop
    if coalesce(x ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$' or not coalesce(x ->> 'shift', '') = any(public.app__shifts()) then raise exception 'Ca không hợp lệ.'; end if;
    if public.app__fin_locked(p_branch, x ->> 'date') then raise exception 'Tháng này đã CHỐT.'; end if;
    if p_kind = 'bo' then delete from public.ca_thieu_phieu where branch_id = p_branch and work_date = x ->> 'date' and shift = x ->> 'shift';
    else
      if not exists (select 1 from public.app__ca_thieu(p_branch, left(x ->> 'date', 7)) z where z.d = x ->> 'date' and z.shift = x ->> 'shift') then raise exception 'Ca % ngày % không phải ca thiếu phiếu.', x ->> 'shift', to_char((x ->> 'date')::date, 'DD/MM'); end if;
      insert into public.ca_thieu_phieu(branch_id, work_date, shift, kind, reason, by_account) values (p_branch, x ->> 'date', x ->> 'shift', p_kind, rs, a.id)
      on conflict (branch_id, work_date, shift) do update set kind = excluded.kind, reason = excluded.reason, by_account = excluded.by_account, at = public.vn_now_text();
    end if;
    n := n + 1;
  end loop;
  perform public.app_log('ca_thieu_phieu', 'branch=' || p_branch || ' ' || p_kind || ' ' || n || ' ca từ ' || (p_ca -> 0 ->> 'date') || coalesce(' · ' || rs, ''));
  return n;
end $$;

-- ==================== Ý 2: khoản sinh từ phiếu chi chuyển khoản / rút quỹ của ca chỉ sửa, xoá ở ca ====================
create or replace function public.app__bank_out_ca(p_out public.shift_bank_outs) returns text language sql stable security definer set search_path to 'public' as $$
  select 'ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') from public.shift_reports r where r.id = p_out.report_id
$$;
create or replace function public.app__bank_out_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare o public.shift_bank_outs; a jsonb := to_jsonb(OLD); b jsonb;
begin
  if coalesce(current_setting('app.bank_out', true), '') <> '1' then
    if TG_TABLE_NAME = 'fin_entries' then select * into o from public.shift_bank_outs where fin_entry_id = OLD.id limit 1;
    else select * into o from public.shift_bank_outs where fund_withdrawal_id = OLD.id limit 1; end if;
    if o.id is not null then
      if TG_OP = 'UPDATE' then b := to_jsonb(NEW); end if;
      if TG_OP = 'DELETE' or (a - 'updated_by' - 'updated_at' - 'status' - 'received_by' - 'received_at') is distinct from (b - 'updated_by' - 'updated_at' - 'status' - 'received_by' - 'received_at') then
        raise exception 'Khoản này sinh từ phiếu chi chuyển khoản của %. Mở % để sửa (xoá phiếu chi ở ca rồi ghi lại).', public.app__bank_out_ca(o), public.app__bank_out_ca(o); end if;
    end if;
  end if;
  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $$;
drop trigger if exists a0_bank_out on public.fin_entries; create trigger a0_bank_out before update or delete on public.fin_entries for each row execute function public.app__bank_out_guard();
drop trigger if exists a0_bank_out on public.fund_withdrawals; create trigger a0_bank_out before update or delete on public.fund_withdrawals for each row execute function public.app__bank_out_guard();
create or replace function public.app__bank_out_xoa(p_branch bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.app__bank_out_can() or coalesce((public.app_account()).system_role = 'ql' and public.app__stc_can(p_branch), false)
$$;
drop function if exists public.app_ca_bank_out_delete(bigint);
create or replace function public.app_ca_bank_out_delete(p_out bigint, p_reason text default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; o public.shift_bank_outs; r public.shift_reports; rs text := nullif(trim(coalesce(p_reason, '')), ''); rid bigint;
begin
  a := public.app__need(null);
  select report_id into rid from public.shift_bank_outs where id = p_out;
  select * into r from public.shift_reports where id = rid for update;
  select * into o from public.shift_bank_outs where id = p_out for update;
  if o.id is null then raise exception 'Không tìm thấy phiếu chi (có thể đã bị xoá).'; end if;
  if not public.app__bank_out_xoa(r.branch_id) then raise exception 'Chỉ Chủ, Quản lý tổng, Kế toán, Quản lý được giao cơ sở này xoá phiếu chi ở đây.'; end if;
  if rs is null then raise exception 'Ghi lý do xoá phiếu chi.'; end if;
  if r.recon_status = 'hoan_thanh' or exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then raise exception 'Ca đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại" ở trang đối soát ca rồi mới xoá phiếu chi.'; end if;
  if o.fund_withdrawal_id is not null and exists (select 1 from public.fund_withdrawals w where w.id = o.fund_withdrawal_id and w.status = 'da_nhan') then
    raise exception 'Chủ đã xác nhận phiếu rút này nên không xoá được.'; end if;
  if o.loan_id is not null and exists (select 1 from public.branch_loan_payments y where y.loan_id = o.loan_id) then
    raise exception 'Phiếu chi này đã đổi thành cho vay và người vay đã trả nợ — xoá các lần trả trước.'; end if;
  insert into public.shift_recon_log(report_id, action, field, before, reason, by_account)
  values (o.report_id, 'xoa_phieu_chi', 'bank_transfers_out', to_jsonb(o) || jsonb_build_object('khoan', (select to_jsonb(e) from public.fin_entries e where e.id = o.fin_entry_id), 'phieu_rut', (select to_jsonb(w) from public.fund_withdrawals w where w.id = o.fund_withdrawal_id)),
    'Xoá phiếu chi ' || public.app__vnd(o.amount) || ': ' || o.note || ' · lý do: ' || rs, a.id);
  perform set_config('app.bank_out', '1', true);
  delete from public.fin_entries where id = o.fin_entry_id;
  if o.loan_id is not null then update public.shift_bank_outs set loan_id = null where id = o.id; delete from public.branch_loans where id = o.loan_id; end if;
  delete from public.fund_withdrawals where id = o.fund_withdrawal_id;
  perform set_config('app.bank_out', '', true);
  delete from public.shift_bank_outs where id = p_out;
  update public.bank_account_balances set transfers_out = greatest(coalesce(transfers_out, 0) - o.amount, 0), updated_by = a.id, updated_at = public.vn_now_text()
   where report_id = o.report_id and account_id = o.account_id;
  perform public.app_log('phieu_chi_ck_xoa', 'out=' || p_out || ' report=' || o.report_id || ' ' || o.amount || ' · ' || rs);
end $$;
select pg_temp.va242('app_ca_bank_outs', $a$    'ck_left', (m ->> 'ck_left')::bigint,$a$,
  $a$    'can_xoa', public.app__bank_out_xoa(r.branch_id) and r.status = 'hoan_thanh' and r.recon_status <> 'hoan_thanh' and not exists (select 1 from public.stc_ca_done d where d.report_id = p_id),   -- tệp 242
    'ck_left', (m ->> 'ck_left')::bigint,$a$);
create or replace function public.app__bank_out_map(p_branch bigint, p_from text, p_to text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_object_agg(q.k, jsonb_build_object('id', r.id, 'shift', r.shift, 'date', r.work_date)), '{}') from (
    select 'e:' || o.fin_entry_id k, o.report_id from public.shift_bank_outs o where o.fin_entry_id is not null
    union select 'w:' || o.fund_withdrawal_id, o.report_id from public.shift_bank_outs o where o.fund_withdrawal_id is not null) q
    join public.shift_reports r on r.id = q.report_id where r.branch_id = p_branch and r.work_date between p_from and p_to
$$;
select pg_temp.va242('app_stc_month', $a$  return res || jsonb_build_object('khong_tinh',$a$, $a$  return res || jsonb_build_object('bank_ca', public.app__bank_out_map(p_branch, d0, d1), 'kho_lhp', public.app__kho_lhp() = p_branch and public.app__kho_start() <= d1, 'kho_ca', public.app__kho_ca_keys(p_branch, d0, d1)) || jsonb_build_object('khong_tinh',$a$, $a$'bank_ca'$a$);
select pg_temp.va242('app_fin_month', $a$    'can_reopen',$a$, $a$    'bank_ca', public.app__bank_out_map(p_branch, p_month || '-01', p_month || '-31'), 'thieu_ghi', public.app__ca_thieu_ghi(p_branch, p_month),   -- tệp 242
    'can_reopen',$a$);

-- ==================== Ý 4: MỘT công thức tồn quỹ (như Sổ thu chi › Tổng): mỗi ca = tiền thật − tiền đầu ca; tiền thật = quản lý đếm, chưa đếm thì số nhân viên ====================
create or replace function public.app__fund_ca(p_branch bigint, p_from text, p_to text)
 returns table(d text, report_id bigint, shift text, pm text, amount bigint, that bigint, ql boolean) language sql stable security definer set search_path to 'public' as $$
  with r as materialized (
    select x.id, x.work_date, x.shift, x.cash_mode = 'ca' and x.ql_counted is not null ql, public.app__ca_eff(x.id) e, public.app__kt_bank_sum(x) b, public.app__ca_fabi_no(x.id) fn,
           case when x.cash_mode = 'ca' and x.ql_counted is not null then x.ql_counted + public.app__stc_handover_adj(x.id) end qlc
      from public.shift_reports x where x.branch_id = p_branch and x.status = 'hoan_thanh' and x.work_date between p_from and p_to),
  v as (
    select r.id, r.work_date, r.shift, r.ql, q.pm, case when q.pm = 'tien_mat' then (r.e ->> 'opening_cash')::bigint else 0 end dau,
           case when q.pm = 'tien_mat' then coalesce(r.qlc, (r.e ->> 'cash_counted')::bigint)
                when coalesce((r.b ->> 'account_count')::int, 0) > 0 and (r.b ->> 'entered')::int = (r.b ->> 'account_count')::int then (r.b ->> 'received')::bigint end that,
           greatest(coalesce((r.e ->> case when q.pm = 'tien_mat' then 'pos_cash' else 'pos_transfer' end)::bigint, 0), 0)
           + coalesce((select sum((m ->> 'amount')::bigint) from jsonb_array_elements(coalesce(r.e -> 'moves', '[]'::jsonb)) m where (m ->> 'kind' = 'chuyen_khoan') = (q.pm = 'chuyen_khoan')), 0)
           - case when q.pm = 'chuyen_khoan' then coalesce((select sum(dd.amount) from public.shift_debts dd where dd.report_id = r.id and dd.kind = 'ck' and dd.amount > 0), 0) else 0 end
           + coalesce((select sum(dd.amount) from public.shift_debts dd where dd.closed_report_id = r.id and dd.collect_kind = q.pm), 0)
           + greatest(coalesce((r.fn ->> case when q.pm = 'tien_mat' then 'tm' else 'ck' end)::bigint, 0), 0) net
      from r cross join (values ('tien_mat'), ('chuyen_khoan')) q(pm))
  select v.work_date, v.id, v.shift, v.pm, (v.net + case when v.that is null or v.dau is null then 0 else sign(v.that - v.dau - v.net) * greatest(abs(v.that - v.dau - v.net) - coalesce((
           select sum(mm.amount) from public.gap_matches mm where mm.status = 'da_duyet' and mm.item = v.pm and case when v.that - v.dau - v.net < 0 then mm.short_report = v.id else mm.over_report = v.id end), 0), 0) end)::bigint, v.that, v.ql
    from v
$$;
do $$ declare d text := pg_get_functiondef('public.app__fund_rows'::regproc); begin
  if position('app__fund_ca(' in d) = 0 then
    if (length(d) - length(replace(d, 'end loop;', ''))) / length('end loop;') <> 1 or position('for dd in select generate_series' in d) = 0 then raise exception '242: app__fund_rows lạ'; end if;
    d := left(d, position('  for dd in select generate_series' in d) - 1) || $a$  -- tệp 242: một công thức tồn quỹ (như Sổ thu chi › Tổng) — tiền thật mỗi ca trừ tiền đầu ca
  return query
    select c.d, c.pm, (case when c.pm = 'tien_mat' then 'nop_quy' else 'ck_ve' end)::text,
           case when c.pm = 'tien_mat' then 'Tiền mặt ca ' || c.shift || case when c.that is null then ' (chưa đếm)' else ' (' || case when c.ql then 'quản lý đếm ' else 'nhân viên đếm ' end || public.app__vnd(c.that) || ')' end
                else 'Chuyển khoản ca ' || c.shift || case when c.that is null then ' (theo phiếu, chưa có số ngân hàng)' else ' (ngân hàng thực nhận)' end end,
           c.amount, true, jsonb_build_object('report_id', c.report_id)
      from public.app__fund_ca(p_branch, f, p_to) c where c.amount <> 0;
  return query
    select t.tdate, m.method, 'luan_chuyen'::text,
           case when t.direction = 'tm_tk' then 'Luân chuyển: tiền mặt → tài khoản' else 'Luân chuyển: tài khoản → tiền mặt' end || case when t.note <> '' then ' · ' || t.note else '' end,
           case when (t.direction = 'tm_tk') = (m.method = 'tien_mat') then -t.amount else t.amount end, false, jsonb_build_object('transfer_id', t.id)
      from public.fund_transfers t cross join (values ('tien_mat'), ('chuyen_khoan')) m(method)
     where t.branch_id = p_branch and t.tdate between f and p_to;
  -- tệp 242: Quỹ kho tổng mượn / trả tiền của cơ sở cho mượn (không thu, không chi phí)
  return query
    select k.ngay, k.hinh_thuc, 'kho'::text, public.app__kho_ten(k.loai) || case when k.noi_dung <> '' then ' · ' || k.noi_dung else '' end,
           case when k.loai = 'tra_lhp' then k.so_tien else -k.so_tien end, false, jsonb_build_object('kho_id', k.id)
      from public.kho_quy k where k.branch_id = p_branch and k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and k.huy_at is null and k.ngay between f and p_to;
$a$ || substr(d, position('end loop;' in d) + length('end loop;'));
    execute d;
  end if;
end $$;
select pg_temp.va242('app__fund_last_count', $a$(public.app__ca_eff(r.id) ->> 'cash_counted')::bigint cc$a$, $a$public.app__stc_real_tm(r.id) cc$a$);
select pg_temp.va242('app_stc_month', $a$from public.fund_withdrawals w where w.branch_id = p_branch and w.wdate between st and d1
  ),$a$, $a$from public.fund_withdrawals w where w.branch_id = p_branch and w.wdate between st and d1
    union all   -- tệp 242: Quỹ kho tổng
    select k.ngay, null, case when k.loai = 'tra_lhp' then 'thu' else 'chi' end, case when k.hinh_thuc = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', k.so_tien,
           public.app__kho_ten(k.loai) || case when k.noi_dung <> '' then ' · ' || k.noi_dung else '' end, 'Quỹ kho tổng', null, null, true, true, null, null, false, null, 'kq:' || k.id, 'kho'
      from public.kho_quy k where k.branch_id = p_branch and k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and k.huy_at is null and k.ngay between st and d1
  ),$a$, $a$'kq:'$a$);
select pg_temp.va242('app__fin_full', $a$declare j jsonb; d0 text;$a$, $a$declare kho_q bigint; j jsonb; d0 text;$a$);
select pg_temp.va242('app__fin_full', $a$  cash_diff := dep -$a$, $a$  kho_q := coalesce((select sum(case when k.loai = 'tra_lhp' then k.so_tien else -k.so_tien end) from public.kho_quy k   -- tệp 242: kho tổng mượn / trả
    where k.branch_id = p_branch and k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and k.huy_at is null and k.ngay between greatest(d0, st) and d1), 0);
  must := must + kho_q;
  cash_diff := dep -$a$, $a$must := must + kho_q$a$);
select pg_temp.va242('app__fin_full', $a$'shortfalls', ka, 'bu', bu,$a$, $a$'shortfalls', ka, 'kho_quy', kho_q, 'bu', bu,$a$);

-- ==================== Ý 5: Công nợ — sửa số / xoá khoản ghi nhầm ====================
create or replace function public.app__cn_fix_chan(d public.shift_debts) returns text language plpgsql stable security definer set search_path to 'public' as $$
begin
  if d.report_id is not null then return 'Khoản nợ này ghi ở phiếu ca — sửa ở trang đối soát của ca.'; end if;
  if d.closed_at is not null then return case when d.collect_kind = 'tru_luong' then 'Khoản nợ đã trừ lương — Huỷ trừ lương trước.' else 'Khoản nợ đã thu — Huỷ thu (Bỏ đã thu) trước.' end; end if;
  if d.rest_of is not null then return 'Đây là phần còn thiếu của một lần trả nợ — Bỏ đã thu ở khoản gốc.'; end if;
  if d.from_loan is not null or d.split_from is not null or d.gap_report is not null or d.mv_report is not null then return 'Khoản này sinh từ chỗ khác nên không sửa ở đây.'; end if;
  if public.app__fin_locked(d.branch_id, left(d.created_at, 10)) then return 'Tháng của khoản nợ này đã CHỐT — Chủ mở lại tháng trước.'; end if;
  return null;
end $$;
create or replace function public.app_cn_debt_fix(p_id bigint, p_amount bigint, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare d public.shift_debts; rs text := nullif(trim(coalesce(p_reason, '')), ''); t text; nw jsonb;
begin   -- p_amount null = xoá
  select * into d from public.shift_debts where id = p_id for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ (có thể đã bị xoá).'; end if;
  if not coalesce(public.app__cn_can(d.branch_id), false) then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này sửa / xoá khoản nợ.'; end if;
  if rs is null then raise exception 'Ghi lý do.'; end if;
  t := public.app__cn_fix_chan(d); if t is not null then raise exception '%', t; end if;
  if p_amount is null then
    if exists (select 1 from public.shift_shortfalls s where s.debt_id = d.id) then raise exception 'Khoản nợ này từng được trừ lương (đã huỷ) nên giữ lại, không xoá.'; end if;
    delete from public.shift_debts where id = d.id;
  else
    if p_amount <= 0 then raise exception 'Nhập số tiền nợ lớn hơn 0.'; end if;
    if p_amount = d.amount then raise exception 'Số mới giống số cũ.'; end if;
    update public.shift_debts set amount = p_amount where id = d.id; select to_jsonb(x) into nw from public.shift_debts x where x.id = d.id;
  end if;
  perform public.app__stc_log(d.branch_id, case when d.fund_out = 1 then 'debt' else 'cong_no' end, 'dn:' || d.id, case when p_amount is null then 'xoa' else 'sua' end, to_jsonb(d), nw, rs);
  perform public.app_log(case when p_amount is null then 'khach_no_xoa' else 'khach_no_sua' end, 'debt=' || d.id || ' ' || d.amount || coalesce(' → ' || p_amount, '') || ' · ' || rs);
end $$;
select pg_temp.va242('app_cn_debt_delete', $a$  delete from public.shift_debts$a$, $a$  if public.app__cn_fix_chan(old) is not null then raise exception '%', public.app__cn_fix_chan(old); end if;   -- tệp 242
  delete from public.shift_debts$a$);
revoke execute on function public.app_cn_debt_delete(bigint) from public, anon, authenticated;   -- không lý do, không giữ bản cũ: chỉ hàm khác gọi
select pg_temp.va242('app_cn_debt_save', $a$    br := old.branch_id;$a$, $a$    if public.app__fin_locked(old.branch_id, left(old.created_at, 10)) and (old.amount is distinct from amt or k is distinct from coalesce(old.kind, 'bill')) then raise exception 'Tháng của khoản nợ này đã CHỐT — Chủ mở lại tháng trước.'; end if;   -- tệp 242
    br := old.branch_id;$a$);
select pg_temp.va242('app_cn_book', $a$              'can_unthu', d.closed_at$a$, $a$              'can_fix', public.app__cn_fix_chan(d) is null, 'goc_ca', case when d.report_id is null then (select g.shift || ' ' || to_char(g.work_date::date, 'DD/MM') from public.shift_reports g where g.id = public.app__no_goc(d.id)) end,   -- tệp 242
              'can_tl', d.closed_at is null and coalesce(d.grp, 'khach') = 'khach' and d.gap_report is null and d.mv_report is null and d.from_loan is null and public.app__no_goc(d.id) is not null,
              'tl', case when d.collect_kind = 'tru_luong' then (select jsonb_agg(jsonb_build_object('name', e.name, 'amount', s.amount, 'employee_id', s.employee_id) order by s.id) from public.shift_shortfalls s join public.employees e on e.id = s.employee_id where s.debt_id = d.id and s.status <> 'huy') end,
              'can_unthu', d.closed_at$a$, $a$'can_fix'$a$);

-- ==================== Ý 6: phiếu giống hệt trong 5 phút → hỏi lại (bắt cả khi gửi song song) ====================
create or replace function public.app__xac_nhan(p jsonb) returns void language sql as $$ select set_config('app.xac_nhan', case when p ->> 'xac_nhan' = 'true' then '1' else '' end, true) $$;
create or replace function public.app__trung_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare n jsonb := to_jsonb(NEW); k text; x record; con boolean;
begin
  if (public.app_account()).id is null then return NEW; end if;   -- nạp dữ liệu / khôi phục sao lưu
  if TG_TABLE_NAME = 'shift_debts' and (n ->> 'report_id' is not null or coalesce(n ->> 'rest_of', n ->> 'split_from', n ->> 'gap_report', n ->> 'mv_report', n ->> 'from_loan', n ->> 'closed_at') is not null) then return NEW; end if;
  if TG_TABLE_NAME = 'fin_entries' and ((n ->> 'no_fund')::boolean is true or n ->> 'note' like 'Điều chỉnh kiểm quỹ%') then return NEW; end if;
  if TG_TABLE_NAME = 'shift_debts' then n := n - 'created_at' || jsonb_build_object('ngay', left(n ->> 'created_at', 10)); end if;
  k := md5(TG_TABLE_NAME || (n - 'id' - 'created_at' - 'created_by' - 'updated_at' - 'updated_by' - 'book' - 'sorted_at' - 'sorted_by')::text);
  perform pg_advisory_xact_lock(hashtextextended('trung:' || k, 0));
  for x in select * from public.phieu_vua_ghi v where v.khoa = k and v.at > clock_timestamp() - interval '5 minutes' order by v.at desc loop
    execute format('select exists (select 1 from public.%I where id = $1)', TG_TABLE_NAME) into con using x.id;
    if con and coalesce(current_setting('app.xac_nhan', true), '') <> '1' then
      raise exception 'Vừa có phiếu giống lúc %, vẫn ghi?', to_char(x.at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI') using hint = 'trung_phieu'; end if;
  end loop;
  delete from public.phieu_vua_ghi v where v.at < clock_timestamp() - interval '1 day';
  insert into public.phieu_vua_ghi(bang, id, khoa) values (TG_TABLE_NAME, NEW.id, k) on conflict (bang, id) do update set khoa = excluded.khoa, at = clock_timestamp();
  return NEW;
end $$;
do $$ declare t text; f text; d text; begin
  foreach t in array array['fin_entries', 'fund_transfers', 'ext_entries', 'fund_counts', 'shift_debts', 'fund_withdrawals', 'kho_quy'] loop
    execute format('drop trigger if exists zz_trung on public.%I', t);
    execute format('create trigger zz_trung before insert on public.%I for each row execute function public.app__trung_trg()', t);
  end loop;
  foreach f in array array['app_stc_entry_save', 'app_fin_entry_save', 'app_tc_entry_save', 'app_stc_transfer_save', 'app_fund_transfer_save', 'app_stc_debt_save', 'app_cn_debt_save', 'app_ext_entry_save', 'app_fund_withdraw_save', 'app_ca_bank_out_save'] loop
    d := pg_get_functiondef(('public.' || f)::regproc);
    if position('app__xac_nhan(p)' in d) = 0 then
      if position(E'\nbegin\n' in d) = 0 then raise exception '242: hàm % không có begin', f; end if;
      execute left(d, position(E'\nbegin\n' in d)) || E'begin\n  perform public.app__xac_nhan(p);   -- tệp 242\n' || substr(d, position(E'\nbegin\n' in d) + 7);
    end if;
  end loop;
end $$;
drop function if exists public.app_fund_count_save(bigint, text, text, bigint, text);
create or replace function public.app_fund_count_save(p_branch bigint, p_method text, p_date text, p_counted bigint, p_note text, p_xac_nhan boolean default false) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; bk bigint; nt text := nullif(trim(coalesce(p_note, '')), ''); nid bigint;
begin
  a := public.app__tc_need(p_branch);
  if coalesce(p_method, '') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Chọn tiền mặt hay tài khoản.'; end if;
  if p_date is null or p_date !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày kiểm.'; end if;
  if p_date < public.app__fund_start() or p_date > to_char(public.vn_now(), 'YYYY-MM-DD') then raise exception 'Ngày kiểm không hợp lệ.'; end if;
  if p_counted is null or p_counted < 0 then raise exception 'Nhập số tiền thực tế.'; end if;
  bk := public.app__fund_balance(p_branch, p_method, p_date);
  if bk <> p_counted and nt is null then raise exception 'Lệch % so với sổ — ghi lý do.', public.app__vnd(p_counted - bk); end if;
  perform set_config('app.xac_nhan', case when p_xac_nhan then '1' else '' end, true);
  insert into public.fund_counts(branch_id, method, count_date, counted, book, note, created_by) values (p_branch, p_method, p_date, p_counted, bk, nt, a.id) returning id into nid;
  perform public.app_log('so_quy_kiem_quy', 'branch=' || p_branch || ' ' || p_method || ' sổ ' || bk || ' thực ' || p_counted);
  return jsonb_build_object('id', nid, 'book', bk, 'diff', p_counted - bk);
end $$;

-- ==================== Ý 3: QUỸ KHO TỔNG ====================
create or replace function public.app__kho_ten(p text) returns text language sql immutable as $$
  select case p when 'muon_ck' then 'Cho kho tổng mượn (chuyển vào tài khoản kho)' when 'muon_tra_ho' then 'Cho kho tổng mượn (trả hộ nhà cung cấp)' when 'tra_lhp' then 'Kho tổng trả tiền mượn'
    when 'chi' then 'Kho tổng chi' when 'tra_kho' then 'Quán trả kho tổng' when 'bu_tru' then 'Bù trừ nợ kho' else p end $$;
create or replace function public.app__kho_lhp() returns bigint language sql stable security definer set search_path to 'public' as $$
  select b.id from public.branches b where coalesce(public.app__fund_set('kho_quy_co_so'), 'LHP') in (b.display_code, b.code) order by coalesce(b.display_code = public.app__fund_set('kho_quy_co_so'), false) desc, b.id limit 1 $$;
create or replace function public.app__kho_start() returns text language sql stable security definer set search_path to 'public' as $$ select d.ngay from public.kho_quy_dau d order by d.id desc limit 1 $$;
create or replace function public.app__kho_role() returns text language sql stable security definer set search_path to 'public' as $$
  select case when coalesce(a.locked, 0) = 1 then null when a.system_role = 'chu' then 'chu' when a.system_role = 'ql_tong' then 'qlt' when a.id is not null and public.app_can('ke_toan') then 'kt' end from public.app_account() a $$;
create or replace function public.app__kho_need(p_role text[]) returns public.accounts language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not coalesce(public.app__kho_role() = any(p_role), false) then raise exception 'Chỉ % làm được việc này.', (select string_agg(case x when 'chu' then 'Chủ' when 'kt' then 'Kế toán' else 'Quản lý tổng' end, ', ') from unnest(p_role) x); end if;
  if public.app__kho_start() is null then raise exception 'Quỹ kho chưa hoạt động: Chủ nhập số dư đầu và ngày bắt đầu trước.'; end if;
  return public.app_account();
end $$;
-- két ca của cơ sở cho mượn trả hộ kho (khoản chi chọn "Cho kho tổng mượn")
create or replace function public.app__kho_ca() returns table(report_id bigint, mkey text, d text, shift text, amount bigint, note text, pay text) language sql stable security definer set search_path to 'public' as $$
  select r.id, t.mkey, r.work_date, r.shift, -t.amount, t.note, t.pay from public.fin_move_cats f join public.shift_reports r on r.id = f.report_id
    cross join lateral public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t
   where f.kho_so is not null and t.report_id = f.report_id and t.mkey = f.mkey and t.amount < 0 and r.work_date >= public.app__kho_start() $$;
create or replace function public.app__kho_ca_keys(p_branch bigint, p_from text, p_to text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg('m:' || f.report_id || ':' || f.mkey), '[]') from public.fin_move_cats f join public.shift_reports r on r.id = f.report_id where f.kho_so is not null and r.branch_id = p_branch and r.work_date between p_from and p_to $$;
create or replace function public.app__kho_ton() returns bigint language sql stable security definer set search_path to 'public' as $$
  select (coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0) + coalesce((select sum(case when k.loai in ('muon_ck', 'tra_kho') then k.so_tien when k.loai in ('chi', 'tra_lhp') then -k.so_tien else 0 end)
    from public.kho_quy k where k.huy_at is null and k.trang_thai = 'xong'), 0))::bigint $$;
create or replace function public.app__kho_no_lhp() returns bigint language sql stable security definer set search_path to 'public' as $$
  select (coalesce((select sum(case when k.loai in ('muon_ck', 'muon_tra_ho') then k.so_tien when k.loai in ('tra_lhp', 'bu_tru') then -k.so_tien else 0 end) from public.kho_quy k where k.huy_at is null), 0)
    + coalesce((select sum(c.amount) from public.app__kho_ca() c), 0))::bigint $$;
-- từng quán còn nợ kho theo tháng: cho = đang Chờ nhận; chot = tháng hàng hoá đã chốt (mới trả được)
create or replace function public.app__kho_quan_no() returns table(branch_id bigint, month text, tong bigint, da bigint, cho bigint, chot boolean) language sql stable security definer set search_path to 'public' as $$
  with h as (select i.branch_id, left(i.work_date, 7) m, sum(i.total)::bigint t from public.delivery_invoices i where i.doc_no is not null group by 1, 2)
  select h.branch_id, h.m, coalesce(h.t, 0), coalesce((select sum(p.amount) from public.hh_month_payments p where p.branch_id = h.branch_id and p.month = h.m and p.huy_at is null), 0)::bigint,
         coalesce((select sum(t.amount) from public.kho_quy_tra t join public.kho_quy k on k.id = t.kho_id where t.branch_id = h.branch_id and t.month = h.m and k.trang_thai = 'cho_nhan' and k.huy_at is null), 0)::bigint,
         exists (select 1 from public.hh_month_closes c where c.month = h.m) from h $$;
create or replace function public.app__kho_ngay(p text, p_branch bigint) returns text language plpgsql stable security definer set search_path to 'public' as $$
begin
  if coalesce(p, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày.'; end if;
  begin perform p::date; exception when others then raise exception 'Ngày không hợp lệ.'; end;
  if p > to_char(public.vn_now(), 'YYYY-MM-DD') then raise exception 'Không ghi cho ngày chưa tới.'; end if;
  if p < public.app__kho_start() then raise exception 'Quỹ kho bắt đầu từ %.', to_char(public.app__kho_start()::date, 'DD/MM/YYYY'); end if;
  if p_branch is not null and public.app__fin_locked(p_branch, p) then raise exception 'Tháng này của cơ sở cho mượn đã CHỐT — Chủ mở lại tháng trước.'; end if;
  return p;
end $$;
create or replace function public.app_kho_dau(p_ngay text, p_so bigint, p_ly_do text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); rs text := nullif(trim(coalesce(p_ly_do, '')), ''); o public.kho_quy_dau;
begin
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) = 1 then raise exception 'Chỉ Chủ nhập số dư đầu Quỹ kho.'; end if;
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày bắt đầu.'; end if;
  begin perform p_ngay::date; exception when others then raise exception 'Ngày không hợp lệ.'; end;
  if p_so is null or p_so < 0 then raise exception 'Nhập số dư đầu (0 trở lên).'; end if;
  if public.app__kho_lhp() is null then raise exception 'Chưa có cơ sở cho mượn trong cài đặt.'; end if;
  select * into o from public.kho_quy_dau order by id desc limit 1;
  if o.id is not null and rs is null then raise exception 'Ghi lý do sửa số dư đầu.'; end if;
  if o.id is not null and (o.ngay, o.so_du) = (p_ngay, p_so) then raise exception 'Chưa đổi gì.'; end if;
  if exists (select 1 from public.kho_quy k where k.huy_at is null and k.ngay < p_ngay)
     or exists (select 1 from public.fin_move_cats f join public.shift_reports r on r.id = f.report_id where f.kho_so is not null and r.work_date < p_ngay) then raise exception 'Đã có giao dịch Quỹ kho trước ngày % — không dời ngày bắt đầu qua đó được.', to_char(p_ngay::date, 'DD/MM/YYYY'); end if;
  insert into public.kho_quy_dau(ngay, so_du, ly_do, by_account) values (p_ngay, p_so, rs, a.id);
  perform public.app_log('kho_quy_so_dau', coalesce(o.ngay || ' ' || o.so_du || ' → ', '') || p_ngay || ' ' || p_so || coalesce(' · ' || rs, ''));
end $$;
create or replace function public.app_kho_ghi(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; l text := p ->> 'loai'; amt bigint := case when p ->> 'so_tien' ~ '^[0-9]{1,15}$' then (p ->> 'so_tien')::bigint end; nd text := trim(coalesce(p ->> 'noi_dung', '')); lhp bigint := public.app__kho_lhp(); d text; nid bigint; x bigint;
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu', 'kt', 'qlt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  if coalesce(l, '') not in ('muon_ck', 'muon_tra_ho', 'chi', 'tra_lhp') then raise exception 'Chọn loại giao dịch.'; end if;
  if coalesce(amt, 0) <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if nd = '' and l in ('chi', 'muon_tra_ho') then raise exception 'Ghi nội dung chi.'; end if;
  if l <> 'chi' and lhp is null then raise exception 'Chưa có cơ sở cho mượn trong cài đặt.'; end if;
  d := public.app__kho_ngay(p ->> 'ngay', case when l <> 'chi' then lhp end);
  if l in ('chi', 'tra_lhp') and amt > public.app__kho_ton() then raise exception 'Quỹ kho chỉ còn % — không đủ. Thiếu tiền thì ghi mượn trước.', public.app__vnd(public.app__kho_ton()); end if;
  if l = 'tra_lhp' then x := public.app__kho_no_lhp(); if amt > x then raise exception 'Kho chỉ còn nợ % — không trả quá số đó.', public.app__vnd(x); end if; end if;
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, branch_id, created_by)
  values (l, d, amt, nd, case when l = 'muon_tra_ho' and p ->> 'hinh_thuc' = 'tien_mat' then 'tien_mat' else 'chuyen_khoan' end, case when l <> 'chi' then lhp end, a.id) returning id into nid;
  perform public.app_log('kho_quy_ghi', 'id=' || nid || ' ' || l || ' ' || amt);
  return nid;
end $$;
create or replace function public.app_kho_tra(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; x jsonb; tot bigint := 0; nid bigint; d text; con bigint; ck boolean; k text; ks text[] := '{}'; m text; m0 text;
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  d := public.app__kho_ngay(p ->> 'ngay', null);
  if public.app__ext_month_locked(left(d, 7)) then raise exception 'Tháng % của Quỹ ngoài đã có cơ sở chốt — chọn ngày khác hoặc mở lại tháng.', left(d, 7); end if;
  if coalesce(p ->> 'hinh_thuc', 'chuyen_khoan') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Hình thức không hợp lệ.'; end if;
  if jsonb_typeof(coalesce(p -> 'rows', 'null')) <> 'array' or jsonb_array_length(p -> 'rows') = 0 then raise exception 'Nhập số trả của ít nhất một quán.'; end if;
  for x in select * from jsonb_array_elements(p -> 'rows') order by value ->> 'month' loop
    if coalesce(x ->> 'amount', '') !~ '^[0-9]{1,15}$' or (x ->> 'amount')::bigint <= 0 then raise exception 'Số tiền từng quán phải lớn hơn 0.'; end if;
    m := x ->> 'month'; k := (x ->> 'branch_id') || '|' || m;
    if k = any(ks) then raise exception 'Mỗi quán mỗi tháng chỉ một dòng.'; end if; ks := ks || k;
    if m is distinct from m0 then perform pg_advisory_xact_lock(hashtext('hh_month_' || coalesce(m, ''))); m0 := m; end if;
    select q.tong - q.da - q.cho, q.chot into con, ck from public.app__kho_quan_no() q where q.branch_id = (x ->> 'branch_id')::bigint and q.month = m;
    if con is null then raise exception 'Quán không có nợ kho tháng %.', m; end if;
    if not ck then raise exception 'Tháng % chưa chốt tháng hàng hoá — chốt rồi mới ghi trả kho.', right(m, 2) || '/' || left(m, 4); end if;
    if (x ->> 'amount')::bigint > con then raise exception 'Nhiều hơn số còn nợ tháng % (%).', right(m, 2) || '/' || left(m, 4), public.app__vnd(con); end if;
    tot := tot + (x ->> 'amount')::bigint;
  end loop;
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, trang_thai, created_by) values ('tra_kho', d, tot, trim(coalesce(p ->> 'noi_dung', '')), coalesce(p ->> 'hinh_thuc', 'chuyen_khoan'), 'cho_nhan', a.id) returning id into nid;
  insert into public.kho_quy_tra(kho_id, branch_id, month, amount) select nid, (z ->> 'branch_id')::bigint, z ->> 'month', (z ->> 'amount')::bigint from jsonb_array_elements(p -> 'rows') z;
  perform public.app__notify(o.id, 'Chủ chuyển ' || public.app__vnd(tot) || ' trả kho tổng — chờ nhận', 'Tiền vào tài khoản kho thì bấm "Đã nhận" ở Quỹ kho.', '/quan-ly/quy-kho')
    from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0;
  perform public.app_log('kho_quy_tra', 'id=' || nid || ' ' || tot);
  return nid;
end $$;
-- kho nợ cơ sở cho mượn không bao giờ âm: mọi đường làm mất khoản mượn (két ca, khoản mượn) xét lại lúc kết thúc giao dịch, có khoá chung với trả / bù trừ nên gửi song song cũng chặn
create index if not exists fin_move_cats_kho on public.fin_move_cats(report_id) where kho_so is not null;
create or replace function public.app__kho_am_kiem() returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  if public.app__kho_no_lhp() < 0 then
    raise exception 'Kho đã trả % — huỷ lần trả / bù trừ trước rồi mới sửa / xoá khoản cho kho mượn này.', public.app__vnd((select coalesce(sum(k.so_tien), 0) from public.kho_quy k where k.loai in ('tra_lhp', 'bu_tru') and k.huy_at is null)::bigint); end if;
end $$;
create or replace function public.app__kho_am_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; rid bigint;
begin
  if TG_TABLE_NAME = 'kho_quy' then
    if coalesce(n ->> 'loai', o ->> 'loai') in ('tra_lhp', 'bu_tru') and (TG_OP = 'DELETE' or n ->> 'huy_at' is not null) then return null; end if;   -- huỷ lần trả / bù trừ: không chặn
    perform public.app__kho_am_kiem(); return null;
  elsif TG_TABLE_NAME = 'fin_move_cats' then
    if o ->> 'kho_so' is not null then perform public.app__kho_am_kiem(); end if; return null;
  end if;
  rid := coalesce(n ->> case when TG_TABLE_NAME = 'shift_reports' then 'id' else 'report_id' end, o ->> case when TG_TABLE_NAME = 'shift_reports' then 'id' else 'report_id' end)::bigint;
  if exists (select 1 from public.fin_move_cats f where f.report_id = rid and f.kho_so is not null) then perform public.app__kho_am_kiem(); end if;
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['fin_move_cats', 'kho_quy', 'shift_report_recon', 'shift_report_moves', 'shift_reports'] loop
    execute format('drop trigger if exists z_kho_am on public.%I', t);
    execute format('create constraint trigger z_kho_am after insert or update or delete on public.%I deferrable initially deferred for each row execute function public.app__kho_am_trg()', t);
  end loop;
end $$;
create or replace function public.app_kho_nhan(p_id bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; k public.kho_quy; t record; pid bigint;
begin
  a := public.app__kho_need(array['kt', 'chu']);   -- Chủ bấm thay được, ghi rõ ai bấm
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  select * into k from public.kho_quy where id = p_id for update;
  if k.id is null or k.loai <> 'tra_kho' then raise exception 'Không tìm thấy lần trả kho.'; end if;
  if k.huy_at is not null then raise exception 'Lần trả này Chủ đã huỷ.'; end if;
  if k.trang_thai = 'xong' then raise exception 'Lần trả này đã nhận rồi.'; end if;
  for t in select * from public.kho_quy_tra where kho_id = k.id order by month, branch_id loop
    perform public.app_hh_month_pay(t.month, t.branch_id, t.amount, 'Quỹ kho', 'Trả kho #' || k.id);
    select max(id) into pid from public.hh_month_payments where month = t.month and branch_id = t.branch_id and amount = t.amount and huy_at is null;
    update public.kho_quy_tra set payment_id = pid where id = t.id;
  end loop;
  update public.kho_quy set trang_thai = 'xong', nhan_by = a.id, nhan_vai = public.app__kho_role(), nhan_at = public.vn_now_text(), nhan_ngay = greatest(to_char(public.vn_now(), 'YYYY-MM-DD'), ngay) where id = k.id;
  if public.app__kho_role() = 'chu' then
    perform public.app__notify(o.id, 'Chủ đã bấm Đã nhận thay: ' || public.app__vnd(k.so_tien) || ' trả kho tổng', 'Quỹ kho đã cộng, tiền hàng các quán đã ghi trả.', '/quan-ly/quy-kho') from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0;
  elsif k.created_by is not null then perform public.app__notify(k.created_by, 'Kế toán đã nhận ' || public.app__vnd(k.so_tien) || ' trả kho tổng', 'Quỹ kho đã cộng, tiền hàng các quán đã ghi trả.', '/quan-ly/quy-kho'); end if;
  perform public.app_log('kho_quy_nhan', 'id=' || k.id || ' ' || k.so_tien || case when public.app__kho_role() = 'chu' then ' (Chủ bấm thay kế toán)' else '' end);
end $$;
create or replace function public.app__kho_bu_toi_da() returns bigint language sql stable security definer set search_path to 'public' as $$
  select greatest(least(public.app__kho_no_lhp(), coalesce((select sum(greatest(q.tong - q.da - q.cho, 0)) from public.app__kho_quan_no() q where q.branch_id = public.app__kho_lhp() and q.chot), 0)), 0)::bigint $$;
create or replace function public.app_kho_bu_tru(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; amt bigint := case when p ->> 'so_tien' ~ '^[0-9]{1,15}$' then (p ->> 'so_tien')::bigint end; lhp bigint := public.app__kho_lhp(); mx bigint; q record; nid bigint; con bigint; s bigint; pid bigint; d text;
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu', 'kt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  if coalesce(amt, 0) <= 0 then raise exception 'Nhập số tiền bù trừ lớn hơn 0.'; end if;
  d := public.app__kho_ngay(coalesce(nullif(p ->> 'ngay', ''), to_char(public.vn_now(), 'YYYY-MM-DD')), null);
  for q in select month from public.app__kho_quan_no() z where z.branch_id = lhp and z.chot order by 1 loop perform pg_advisory_xact_lock(hashtext('hh_month_' || q.month)); end loop;
  mx := public.app__kho_bu_toi_da();
  if amt > mx then raise exception 'Bù trừ nhiều nhất % (không quá số kho nợ và số cơ sở nợ kho của các tháng hàng hoá đã chốt).', public.app__vnd(mx); end if;
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, branch_id, created_by) values ('bu_tru', d, amt, trim(coalesce(p ->> 'noi_dung', '')), lhp, a.id) returning id into nid;
  con := amt;
  for q in select * from public.app__kho_quan_no() z where z.branch_id = lhp and z.chot and z.tong - z.da - z.cho > 0 order by z.month loop
    exit when con <= 0; s := least(con, q.tong - q.da - q.cho);
    insert into public.hh_month_payments(month, branch_id, amount, how, note, created_by) values (q.month, lhp, s, 'Bù trừ', 'Bù trừ Quỹ kho #' || nid, a.id) returning id into pid;
    insert into public.hh_month_log(month, kind, branch_id, amount, note, created_by) values (q.month, 'tra', lhp, s, 'Bù trừ Quỹ kho', a.id);
    insert into public.kho_quy_tra(kho_id, branch_id, month, amount, payment_id) values (nid, lhp, q.month, s, pid);
    con := con - s;
  end loop;
  if con > 0 then raise exception 'Số nợ vừa thay đổi — tải lại trang.'; end if;
  perform public.app_log('kho_quy_bu_tru', 'id=' || nid || ' ' || amt);
  return nid;
end $$;
create or replace function public.app_kho_huy(p_id bigint, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; k public.kho_quy; rs text := nullif(trim(coalesce(p_reason, '')), ''); t record;
begin
  a := public.app__kho_need(array['chu', 'kt', 'qlt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  select * into k from public.kho_quy where id = p_id for update;
  if k.id is null then raise exception 'Không tìm thấy giao dịch.'; end if;
  if k.huy_at is not null then raise exception 'Giao dịch này đã huỷ rồi.'; end if;
  perform public.app__kho_need(case k.loai when 'tra_kho' then array['chu'] when 'bu_tru' then array['chu', 'kt'] else array['chu', 'kt', 'qlt'] end);
  if rs is null then raise exception 'Ghi lý do huỷ.'; end if;
  if k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and public.app__fin_locked(k.branch_id, k.ngay) then raise exception 'Tháng này của cơ sở cho mượn đã CHỐT — Chủ mở lại tháng trước.'; end if;
  if k.loai = 'tra_kho' and public.app__ext_month_locked(left(k.ngay, 7)) then raise exception 'Tháng % của Quỹ ngoài đã có cơ sở chốt — mở lại tháng trước.', left(k.ngay, 7); end if;
  if k.loai in ('muon_ck', 'muon_tra_ho') and public.app__kho_no_lhp() < k.so_tien then raise exception 'Kho đã trả % — huỷ lần trả / bù trừ trước rồi mới huỷ khoản mượn này.', public.app__vnd((select coalesce(sum(z.so_tien), 0) from public.kho_quy z where z.loai in ('tra_lhp', 'bu_tru') and z.huy_at is null)::bigint); end if;
  if (k.loai = 'muon_ck' or (k.loai = 'tra_kho' and k.trang_thai = 'xong')) and public.app__kho_ton() < k.so_tien then raise exception 'Tiền này Quỹ kho đã dùng (chỉ còn %) — huỷ khoản chi / trả trước.', public.app__vnd(public.app__kho_ton()); end if;
  perform set_config('app.kho_quy', '1', true);
  for t in select * from public.kho_quy_tra where kho_id = k.id and payment_id is not null order by month loop
    perform pg_advisory_xact_lock(hashtext('hh_month_' || t.month));
    update public.hh_month_payments set huy_at = public.vn_now_text(), huy_by = a.id, huy_ly_do = rs where id = t.payment_id and huy_at is null;
    insert into public.hh_month_log(month, kind, branch_id, amount, note, created_by) values (t.month, 'huy_tra', t.branch_id, t.amount, 'Huỷ ở Quỹ kho: ' || rs, a.id);
  end loop;
  perform set_config('app.kho_quy', '', true);
  update public.kho_quy set huy_at = public.vn_now_text(), huy_by = a.id, huy_ly_do = rs where id = k.id;
  perform public.app_log('kho_quy_huy', 'id=' || k.id || ' ' || k.loai || ' ' || k.so_tien || ' · ' || rs);
end $$;
create or replace function public.app__kho_pay_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(current_setting('app.kho_quy', true), '') <> '1' and exists (select 1 from public.kho_quy_tra t where t.payment_id = OLD.id) then raise exception 'Lần trả này ghi từ Quỹ kho — huỷ ở trang Quỹ kho.'; end if;
  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $$;
drop trigger if exists kho_pay on public.hh_month_payments; create trigger kho_pay before update or delete on public.hh_month_payments for each row execute function public.app__kho_pay_guard();
-- két ca trả hộ kho
create or replace function public.app__kho_move_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin   -- đổi nhóm / bỏ đối soát thì thôi là "Cho kho tổng mượn"
  if coalesce(current_setting('app.kho_quy', true), '') <> '1' and NEW.kho_so is not null then NEW.kho_so := null; end if;
  return NEW;
end $$;
drop trigger if exists kho_move on public.fin_move_cats; create trigger kho_move before insert or update of category_id, excluded, checked, ly_do on public.fin_move_cats for each row execute function public.app__kho_move_trg();
create or replace function public.app_kho_ca_muon(p_report bigint, p_mkey text) returns void language plpgsql security definer set search_path to 'public' as $$
declare r public.shift_reports; m record;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  if not public.app__fund_mover(r.branch_id) then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này chọn được.'; end if;
  if r.branch_id is distinct from public.app__kho_lhp() then raise exception 'Chỉ cơ sở cho mượn mới chọn được "Cho kho tổng mượn".'; end if;
  if coalesce(r.work_date < public.app__kho_start(), true) then raise exception 'Quỹ kho chưa hoạt động ở ngày này.'; end if;
  select * into m from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey;
  if m.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang.'; end if;
  if m.auto is not null or m.amount >= 0 or exists (select 1 from public.shift_debts d where d.mv_report = p_report and d.mv_key = p_mkey) then raise exception 'Chỉ chọn được cho khoản chi nhân viên ghi ở phiếu ca.'; end if;
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  perform public.app_tc_check(p_report, p_mkey, null, true, true, 'Cho kho tổng mượn');
  perform set_config('app.kho_quy', '1', true);
  update public.fin_move_cats set kho_so = -m.amount, ly_do = 'Cho kho tổng mượn' where report_id = p_report and mkey = p_mkey;
  perform set_config('app.kho_quy', '', true);
  perform public.app_log('kho_quy_ca_muon', 'report=' || p_report || ' ' || -m.amount);
end $$;
-- N6: nhóm kho tổng không dùng cho khoản chi thường
create or replace function public.app__kho_nhom_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare cu bigint; n jsonb := to_jsonb(NEW);
begin
  if TG_OP = 'UPDATE' then cu := OLD.category_id; end if;
  if NEW.category_id is not null and NEW.category_id is distinct from cu and coalesce(n ->> 'alloc_mode', '') <> 'kho_tong' and coalesce(current_setting('app.kho_nhom', true), '') <> '1'
     and (public.app_account()).id is not null and exists (select 1 from public.fin_categories c where c.id = NEW.category_id and lower(c.name) = lower('Nguyên liệu (kho tổng)')) then
    raise exception 'Nhóm "Nguyên liệu (kho tổng)" không ghi tay: tiền hàng kho đã tự tính theo phiếu kho. Trả tiền kho ghi ở Quỹ kho (nhóm Tiền).'; end if;
  return NEW;
end $$;
drop trigger if exists kho_nhom on public.fin_entries; create trigger kho_nhom before insert or update on public.fin_entries for each row execute function public.app__kho_nhom_trg();
drop trigger if exists kho_nhom on public.ext_entries; create trigger kho_nhom before insert or update on public.ext_entries for each row execute function public.app__kho_nhom_trg();
drop trigger if exists kho_nhom on public.fin_move_cats; create trigger kho_nhom before insert or update on public.fin_move_cats for each row execute function public.app__kho_nhom_trg();
-- Quỹ ngoài giảm khi Chủ ghi trả kho (không chia cho quán nào)
do $$ declare d text := pg_get_functiondef('public.app__ext_rows'::regproc); begin
  if position('kho_quy' in d) = 0 then
    execute regexp_replace(d, E'where e.entry_date between greatest\\(p_from, public.app__fund_start\\(\\)\\) and p_to', $a$where e.entry_date between greatest(p_from, public.app__fund_start()) and p_to
  union all   -- tệp 242
  select k.ngay, k.hinh_thuc, 'kho', 'Trả kho tổng' || case when k.noi_dung <> '' then ' · ' || k.noi_dung else '' end, -k.so_tien, jsonb_build_object('kho_id', k.id)
    from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and k.ngay between greatest(p_from, public.app__fund_start()) and p_to$a$);
  end if;
end $$;
select pg_temp.va242('app_stc_ext', $a$from public.ext_entries e left join public.fin_categories c on c.id = e.category_id where e.entry_date between st and d1)$a$,
  $a$from public.ext_entries e left join public.fin_categories c on c.id = e.category_id where e.entry_date between st and d1
    union all   -- tệp 242
    select k.ngay, 'chi', case when k.hinh_thuc = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', k.so_tien, 'Trả kho tổng' || case when k.noi_dung <> '' then ' · ' || k.noi_dung else '' end, 'Quỹ kho tổng', null, null, true, true,
           case when k.trang_thai = 'xong' then case when k.nhan_vai = 'chu' then 'Chủ đã nhận thay kế toán' else 'Kế toán đã nhận' end else 'Chờ kế toán nhận' end, null, false, null, null, 'kq:' || k.id, 'kho'
      from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and k.ngay between st and d1)$a$, $a$'kq:'$a$);
create or replace function public.app_kho_quy(p_month text default null) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); ro text := public.app__kho_role(); m text := coalesce(p_month, to_char(public.vn_now(), 'YYYY-MM')); j jsonb; lhp bigint := public.app__kho_lhp();
begin
  if a.id is null or (ro is null and not (coalesce(a.system_role, '') = 'ql' and coalesce(a.locked, 0) = 0)) then raise exception 'Bạn không có quyền xem Quỹ kho.'; end if;
  if m !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  j := jsonb_build_object('role', coalesce(ro, 'ql'), 'start', public.app__kho_start(), 'month', m, 'today', to_char(public.vn_now(), 'YYYY-MM-DD'), 'lhp', (select jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code)) from public.branches b where b.id = lhp),
    'no', coalesce((select jsonb_agg(jsonb_build_object('branch_id', q.branch_id, 'code', coalesce(b.display_code, b.code), 'month', q.month, 'tong', q.tong, 'da', q.da, 'cho', q.cho, 'con', q.tong - q.da - q.cho, 'chot', q.chot) order by b.sort_order, b.id, q.month)
      from public.app__kho_quan_no() q join public.branches b on b.id = q.branch_id where q.tong - q.da <> 0 and (ro is not null or coalesce(public.app__stc_can(q.branch_id), false))), '[]'));
  if ro is null then return j; end if;
  return j || jsonb_build_object('ton', public.app__kho_ton(), 'no_lhp', public.app__kho_no_lhp(), 'bu_max', public.app__kho_bu_toi_da(),
    'dau', (select jsonb_agg(jsonb_build_object('ngay', d.ngay, 'so_du', d.so_du, 'ly_do', d.ly_do, 'by', public.app__acc_name(d.by_account), 'at', d.at) order by d.id desc) from public.kho_quy_dau d),
    'cho', coalesce((select jsonb_agg(x.j order by x.id) from (select k.id, to_jsonb(k) || jsonb_build_object('by', public.app__acc_name(k.created_by), 'rows', public.app__kho_rows(k.id)) j from public.kho_quy k where k.trang_thai = 'cho_nhan' and k.huy_at is null) x), '[]'),
    'so', coalesce((select jsonb_agg(x.j order by x.d desc, x.id desc) from (
      select k.id, coalesce(k.nhan_ngay, k.ngay) d, to_jsonb(k) || jsonb_build_object('ten', public.app__kho_ten(k.loai), 'by', public.app__acc_name(k.created_by), 'nhan', public.app__acc_name(k.nhan_by), 'huy', public.app__acc_name(k.huy_by), 'rows', public.app__kho_rows(k.id),
               'quy', case when k.huy_at is not null or k.trang_thai = 'cho_nhan' then 0 when k.loai in ('muon_ck', 'tra_kho') then k.so_tien when k.loai in ('chi', 'tra_lhp') then -k.so_tien else 0 end,
               'can_huy', k.huy_at is null and (ro = 'chu' or (ro = 'kt' and k.loai <> 'tra_kho') or (ro = 'qlt' and k.loai not in ('tra_kho', 'bu_tru')))) j from public.kho_quy k where left(coalesce(k.nhan_ngay, k.ngay), 7) = m
      union all select 0, c.d, jsonb_build_object('id', null, 'loai', 'ca', 'ten', 'Két ca ' || c.shift || ' trả hộ kho', 'ngay', c.d, 'so_tien', c.amount, 'noi_dung', c.note, 'report_id', c.report_id, 'quy', 0, 'trang_thai', 'xong', 'can_huy', false) from public.app__kho_ca() c where left(c.d, 7) = m) x), '[]'));
end $$;
create or replace function public.app__kho_rows(p_id bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', coalesce(b.display_code, b.code), 'month', t.month, 'amount', t.amount) order by b.sort_order, t.month), '[]') from public.kho_quy_tra t join public.branches b on b.id = t.branch_id where t.kho_id = p_id $$;

-- ---------- quyền gọi ----------
do $$ declare o record; begin
  for o in select p.oid::regprocedure::text s, p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'app__luong_ten_trg', 'app__khach_no_trg', 'app__no_goc', 'app__no_tl_need', 'app__ca_thieu', 'app__ca_thieu_ghi', 'app_cn_tl_xem', 'app_cn_tl', 'app_cn_tl_huy', 'app__fin_chan', 'app_fin_thieu_ghi', 'app__bank_out_ca', 'app__bank_out_guard', 'app__bank_out_xoa',
    'app_ca_bank_out_delete', 'app__bank_out_map', 'app__fund_ca', 'app__cn_fix_chan', 'app_cn_debt_fix', 'app__xac_nhan', 'app__trung_trg', 'app_fund_count_save', 'app__kho_ten', 'app__kho_lhp', 'app__kho_start', 'app__kho_role', 'app__kho_need',
    'app__kho_ca', 'app__kho_ca_keys', 'app__kho_ton', 'app__kho_no_lhp', 'app__kho_quan_no', 'app__kho_ngay', 'app_kho_dau', 'app_kho_ghi', 'app_kho_tra', 'app_kho_nhan', 'app__kho_bu_toi_da', 'app_kho_bu_tru', 'app_kho_huy', 'app__kho_pay_guard',
    'app__kho_move_trg', 'app_kho_ca_muon', 'app__kho_nhom_trg', 'app_kho_quy', 'app__kho_rows', 'app__kho_am_kiem', 'app__kho_am_trg') loop
    execute 'revoke execute on function ' || o.s || ' from public, anon, authenticated';
    if o.n not like 'app\_\_%' then execute 'grant execute on function ' || o.s || ' to authenticated'; end if;
  end loop;
end $$;

insert into public.app_migrations(file) values ('242_chot_thang_phan_5.sql') on conflict (file) do nothing;
$m242$;
  t2 := clock_timestamp();
  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma, status from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m); j := null;
      if m >= left(public.app__fund_start(), 7) and b.status = 'Đang hoạt động' then j := public.app_stc_month(b.id, m); end if;
      insert into _s242 values (2, b.ma, m, 'chi', (f #>> '{totals,chi}')::bigint, null), (2, b.ma, m, 'lãi', (f #>> '{totals,profit}')::bigint, null),
        (2, b.ma, m, 'phải rút', (f #>> '{recon,must}')::bigint, null), (2, b.ma, m, 'còn quỹ chốt tháng', (f #>> '{recon,closing}')::bigint, null),
        (2, b.ma, m, 'tồn TM', public.app__fund_balance(b.id, 'tien_mat', c), null), (2, b.ma, m, 'tồn CK', public.app__fund_balance(b.id, 'chuyen_khoan', c), null),
        (2, b.ma, m, 'Tổng TM', (j #>> '{opening,tm}')::bigint + (select coalesce(sum(case when i ->> 'book' = 'thu' then (i ->> 'amount')::bigint else -(i ->> 'amount')::bigint end), 0) from jsonb_array_elements(j -> 'items') i where i ->> 'pm' = 'tm' and not coalesce((i ->> 'void')::boolean, false)), null),
        (2, b.ma, m, 'Tổng CK', (j #>> '{opening,ck}')::bigint + (select coalesce(sum(case when i ->> 'book' = 'thu' then (i ->> 'amount')::bigint else -(i ->> 'amount')::bigint end), 0) from jsonb_array_elements(j -> 'items') i where i ->> 'pm' = 'ck' and not coalesce((i ->> 'void')::boolean, false)), null),
        (2, b.ma, m, 'lệch từng ca', null, (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (2, b.ma, m, 'sổ thu chi', null, md5(coalesce((j - 'compare' - 'items' - 'bank_ca' - 'kho_lhp' - 'kho_ca')::text, '') || coalesce((select string_agg((i - 'no_cost')::text, '|' order by i ->> 'id', i::text) from jsonb_array_elements(j -> 'items') i), '')));
    end loop;
  end loop;
  insert into _s242 select 2, 'bảng công', t, 'md5', null, md5((public.app_bang_cong(t) - 'at')::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  insert into _s242 select 2, 'ca', null, 'trạng thái + số ca', count(*), md5(string_agg(concat_ws('|', r.id, r.recon_status, r.status, public.app__ca_eff(r.id), exists (select 1 from public.stc_ca_done d where d.report_id = r.id)), '~' order by r.id)) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _s242 select 2, 'kiểm quỹ đã lưu', null, 'md5', count(*), md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by q.id), '')) from public.fund_counts q;
  insert into _s242 select 2, 'nợ', null, 'md5', count(*), md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by q.id), '')) from public.shift_debts q;
  insert into _s242 select 2, 'kho', t, 'md5', null, md5(public.app_hh_month(t)::text) from unnest(array['2026-10', '2026-11', '2026-12']) t;
  for b in select a.noi, a.thang, a.muc, a.so s1, z.so s2, coalesce(y.so, 0) y1, (select t.so from _s242 t where t.lan = 1 and t.noi = a.noi and t.thang = a.thang and t.muc = replace(a.muc, 'tồn', 'Tổng')) tong
             from _s242 a join _s242 z on z.lan = 2 and z.noi = a.noi and z.thang is not distinct from a.thang and z.muc = a.muc left join _y1 y on y.noi = a.noi and y.thang = a.thang
            where a.lan = 1 and a.ma is null and a.muc not like 'Tổng%' order by 1, 2, 3 loop
    s := case when b.muc in ('lãi') then case when b.s2 - b.s1 = b.y1 then 'ý 1' else 'KHÁC' end when b.muc = 'chi' then case when b.s1 - b.s2 = b.y1 then 'ý 1' else 'KHÁC' end
              when b.muc like 'tồn%' then case when b.s2 = coalesce(b.tong, b.s1) then 'ý 4' else 'KHÁC' end
              when b.muc = 'phải rút' then 'ý 4 (tồn đầu tháng)' else 'ý 4' end;
    if b.muc = 'phải rút' and b.s1 is distinct from b.s2 and (b.s2 - b.s1) is distinct from (
      select sum(q.s2 - q.s1) from (select x1.so s1, x2.so s2 from _s242 x1 join _s242 x2 on x2.lan = 2 and x2.noi = x1.noi and x2.thang = x1.thang and x2.muc = x1.muc where x1.lan = 1 and x1.noi = b.noi and x1.muc in ('tồn TM', 'tồn CK') and x1.thang = to_char((b.thang || '-01')::date - 1, 'YYYY-MM')) q) then s := 'KHÁC'; end if;
    if b.muc = 'còn quỹ chốt tháng' and b.s1 is distinct from b.s2 and b.s2 is distinct from (select sum(x.so) from _s242 x where x.lan = 2 and x.noi = b.noi and x.thang = b.thang and x.muc in ('tồn TM', 'tồn CK')) then s := 'KHÁC'; end if;
    if s = 'KHÁC' then khac := khac + 1; end if;
    if b.s1 is distinct from b.s2 or s = 'KHÁC' then kq := kq || format(E'\n  %s %s · %s: %s → %s (%s) · %s', b.noi, b.thang, b.muc, b.s1, b.s2, b.s2 - b.s1, s); end if;
  end loop;
  for b in select a.noi, a.thang, a.muc from _s242 a join _s242 z on z.lan = 2 and z.noi = a.noi and z.thang is not distinct from a.thang and z.muc = a.muc where a.lan = 1 and (a.ma is distinct from z.ma or ((a.muc like 'Tổng%' or a.ma is not null) and a.so is distinct from z.so)) loop
    khac := khac + 1; kq := kq || format(E'\n  KHÁC: %s %s %s', b.noi, coalesce(b.thang, ''), b.muc); end loop;
  kq := kq || E'\n— Ý 1 dự tính (khoản khách mượn đang là chi phí): ' || coalesce((select string_agg(noi || ' ' || thang || ': ' || n || ' khoản ' || so, ' · ' order by noi, thang) from _y1), 'không có');
  kq := kq || E'\n— Sẽ chặn chốt tháng 11:';
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    k := public.app__fin_chan(b.id, '2026-11');
    kq := kq || format(E'\n  %s: nợ khách %s khoản (%s) · ca thiếu phiếu %s · ca dư để sau %s', b.ma, jsonb_array_length(k -> 'no_khach'), coalesce((select sum((x ->> 'amount')::bigint) from jsonb_array_elements(k -> 'no_khach') x), 0), jsonb_array_length(k -> 'thieu_phieu'), jsonb_array_length(k -> 'ca_du'));
  end loop;
  kq := kq || E'\n— N6 khoản nhóm kho tổng ghi tay: ' || coalesce((select string_agg(t, ' · ') from (
    select 'nhập thêm #' || e.id || ' ' || e.entry_date || ' ' || e.amount t from public.fin_entries e join public.fin_categories g on g.id = e.category_id where lower(g.name) = lower('Nguyên liệu (kho tổng)')
    union all select 'Quỹ ngoài #' || e.id || ' ' || e.entry_date || ' ' || e.amount from public.ext_entries e join public.fin_categories g on g.id = e.category_id where lower(g.name) = lower('Nguyên liệu (kho tổng)') and e.alloc_mode <> 'kho_tong'
    union all select 'phiếu ca ' || x.report_id || ' ' || x.work_date || ' ' || -x.amount from public.fin_move_cats fc join public.fin_categories g on g.id = fc.category_id join public.shift_reports r on r.id = fc.report_id
      cross join lateral public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x where lower(g.name) = lower('Nguyên liệu (kho tổng)') and x.report_id = fc.report_id and x.mkey = fc.mkey) q), 'không có');
  kq := kq || E'\n— Số quản lý sửa tay nộp quỹ / chuyển khoản theo ngày (ý 4 không dùng nữa, như Sổ thu chi › Tổng): ' || (select count(*) from public.fund_day_values where cash_amount is not null or bank_amount is not null) || E' ngày\n— Cơ sở cho kho mượn: ' || coalesce((select coalesce(display_code, code) from public.branches where id = public.app__kho_lhp()), 'CHƯA CÓ') || ' · Quỹ kho hoạt động từ: ' || coalesce(public.app__kho_start(), 'chưa nhập số dư đầu');
  raise exception 'REPORT>> % · khác = % (phải 0) · đo trước % giây, nạp % giây, đo sau % giây%', case when khac = 0 then 'ĐẠT' else 'HỎNG' end, khac, round(extract(epoch from t1 - t0)::numeric, 1), round(extract(epoch from t2 - t1)::numeric, 1), round(extract(epoch from clock_timestamp() - t2)::numeric, 1), kq;
end $t242$;
