-- CHẠY THỬ tệp 240 trên máy chủ thật: nạp nguyên tệp, so lãi / tồn / lệch / sổ / báo cáo / trạng thái từng ca trước – sau, đếm file đang có sẽ bị bộ kiểm mới từ chối, ca nhiều file, yêu cầu kẹt. Không in tên người.
-- Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Sinh từ supabase/240_doi_soat_fabi_phan_4.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $t240$
declare f jsonb; m text; c text; u text; b record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; kq text; n int; am text; s text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so240(lan int, noi text, muc text, so text) on commit drop;

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m);
      insert into _so240 values (1, b.ma || ' ' || m, 'chi phí + lãi + số chốt tháng', coalesce(f #>> '{totals,chi}', '-') || ' · ' || coalesce(f #>> '{totals,profit}', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (1, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (1, b.ma || ' ' || m, 'lệch từng ca', (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (1, b.ma || ' ' || m, 'sổ thu chi', case when m >= left(public.app__fund_start(), 7) then (select md5((public.app_stc_month(b.id, m) - 'khong_tinh' - 'fabi_cho')::text) where exists (select 1 from public.branches z where z.id = b.id and z.status = 'Đang hoạt động')) end);
    end loop;
  end loop;
  insert into _so240 select 1, 'báo cáo doanh thu', t::text, md5(public.app__sl_doanh_thu(t, d)::text) from (values ('2026-10-15', '2026-11-30'), ('2026-12-01', '2026-12-31')) v(t, d);
  insert into _so240 select 1, 'ca ' || r.id, 'trạng thái + kế toán + ngân hàng', md5(concat_ws('|', r.recon_status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__ca_kt_state(r.id), public.app__kt_bank_sum(r), public.app__ca_eff(r.id))) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _so240 select 1, 'ca ' || r.id, 'ô Doanh thu đã duyệt', public.app__stc_ds_state(r.id) ->> 'dt' from public.shift_reports r where exists (select 1 from public.stc_fix_requests q where q.report_id = r.id and q.status = 'duyet');
  insert into _so240 select 1, 'file Fabi', 'mọi dòng', count(*) || ' · ' || md5(string_agg(to_jsonb(fz)::text, '|' order by fz.ma_ca)) from public.fabi_shifts fz;
  t1 := clock_timestamp();
  execute $m240$
-- 240 — ĐỐI SOÁT, FABI, CHUYỂN KHOẢN — PHẦN 4 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao, không đổi số / trạng thái đang có. Đụng VÙNG KHOÁ 1 (tiền đối soát).
-- 4.1 duyệt số sửa thứ tự nào tổng doanh thu cũng đúng · 4.2 Trừ lương / Không tính là đã phân loại, Không tính phải ghi lý do
-- 4.3 chuyển khoản chỉ ghi ô vừa sửa, báo khi có người sửa · 4.4 nháp số đang gõ · 4.5 bộ kiểm file Fabi · 4.6 còn số sửa chờ / bị từ chối thì không Hoàn thành
-- 4.7 một ca nhiều file: bảng fabi_phu giữ từng file, fabi_shifts chỉ giữ MỘT dòng được tính của ca (cộng hoặc file được chọn) → mọi chỗ đọc fabi_shifts không phải đổi.
--     Ca đang có nhiều dòng từ trước: để nguyên tới khi kế toán chọn.
-- Hàm của phần khác chỉ vá bằng cách thay chuỗi trên bản đang chạy.

create or replace function pg_temp.va240(p_fn text, p_cu text, p_moi text, p_dau text default null) returns void language plpgsql as $va$
declare d text; o oid; n int;
begin
  select count(*), max(oid) into n, o from pg_proc where proname = p_fn and pronamespace = 'public'::regnamespace;
  if n <> 1 then raise exception '240: hàm % có % bản', p_fn, n; end if;
  d := pg_get_functiondef(o);
  if position(coalesce(p_dau, p_moi) in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception '240: hàm % có % chỗ "%"', p_fn, n, p_cu; end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ---------- bảng / cột mới ----------
alter table public.fin_move_cats add column if not exists ly_do text;
alter table public.bank_accounts add column if not exists tu_ngay text;
create table if not exists public.kt_bank_nhap(
  report_id bigint not null references public.shift_reports(id) on delete cascade, account_id bigint not null references public.bank_accounts(id) on delete cascade,
  by_account bigint not null, so bigint not null, at text, primary key (report_id, account_id, by_account));
create table if not exists public.fabi_phu(
  ma_ca text primary key, branch_id bigint not null, work_date text not null, shift text not null, goi jsonb not null,
  dung boolean, cho boolean not null default false, chon_by bigint, chon_at text);   -- dung: true = được tính · false = không tính (cho = chờ kế toán trả lời) · null = ca nhiều file từ trước, chưa chọn
create index if not exists fabi_phu_ca on public.fabi_phu(branch_id, work_date, shift);
alter table public.kt_bank_nhap enable row level security; revoke all on public.kt_bank_nhap from public, anon, authenticated;
alter table public.fabi_phu enable row level security; revoke all on public.fabi_phu from public, anon, authenticated;

-- ---------- 4.1 ----------
create or replace function public.app__stc_fix_ok(p_report bigint, p_field text, e jsonb) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.stc_fix_requests q where q.report_id = p_report and q.field = p_field and q.status = 'duyet'
    and case p_field when 'mo' then coalesce((e ->> 'ipos_opening')::bigint, (e ->> 'opening_cash')::bigint) is not distinct from (q.new_val ->> 'val')::bigint
      when 'no' then coalesce((e ->> 'pos_debt')::bigint, 0) = (q.new_val ->> 'val')::bigint
      else coalesce((e ->> 'pos_cash')::bigint, 0) = (q.new_val ->> 'tm')::bigint and coalesce((e ->> 'pos_transfer')::bigint, 0) = (q.new_val ->> 'ck')::bigint
        -- tệp 240: tổng cũng phải khớp (ca đã Hoàn thành từ trước thì giữ như cũ)
        and (coalesce((e ->> 'total_revenue')::bigint, 0) = (q.new_val ->> 'tm')::bigint + (q.new_val ->> 'ck')::bigint + coalesce((e ->> 'pos_debt')::bigint, 0)
          or exists (select 1 from public.stc_ca_done d where d.report_id = p_report)) end)
$$;
create or replace function public.app__stc_fix_tong(p_report bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare q public.stc_fix_requests; e jsonb; t bigint;
begin
  select * into q from public.stc_fix_requests where report_id = p_report and field = 'dt' and status = 'duyet' order by id desc limit 1;
  if q.id is null then return; end if;
  e := public.app__ca_eff(p_report);
  t := (q.new_val ->> 'tm')::bigint + (q.new_val ->> 'ck')::bigint + coalesce((e ->> 'pos_debt')::bigint, 0);
  update public.stc_fix_requests set new_val = new_val || jsonb_build_object('total', t) where id = q.id;
  if (e ->> 'total_revenue')::bigint is distinct from t then
    perform public.app_ca_recon_apply(p_report, jsonb_build_object('fields', jsonb_build_object('total_revenue', t)), 'Tính lại doanh thu theo số Chủ đã duyệt (nợ bill đổi)');
  end if;
end $$;
select pg_temp.va240('app__stc_fix_apply', $a$'Chủ duyệt số sửa (máy Fabi ghi sai): ' || coalesce(q.reason, ''));$a$,
  $a$'Chủ duyệt số sửa (máy Fabi ghi sai): ' || coalesce(q.reason, ''));
  if q.field = 'no' then perform public.app__stc_fix_tong(q.report_id); end if;   -- tệp 240$a$, 'app__stc_fix_tong');
select pg_temp.va240('app_stc_ds_fabi', $a$  perform public.app_log('stc_sua_theo_fabi',$a$,
  $a$  if p_field = 'no' then perform public.app__stc_fix_tong(p_report); end if;   -- tệp 240
  perform public.app_log('stc_sua_theo_fabi',$a$, 'app__stc_fix_tong');

-- ---------- 4.6 ----------
select pg_temp.va240('app__stc_ds_missing', $a$if public.app__gap238_du_txt(p_report) is not null then out$a$,
  $a$-- tệp 240: còn số sửa chờ duyệt / bị từ chối chưa xử lý
  if exists (select 1 from public.stc_fix_requests q where q.report_id = p_report and q.status = 'cho') then out := array_append(out, 'Còn số sửa chờ Chủ duyệt'::text); end if;
  if exists (select 1 from (select distinct on (q.field) q.status from public.stc_fix_requests q where q.report_id = p_report order by q.field, q.id desc) z where z.status = 'tu_choi') then
    out := array_append(out, 'Chủ đã từ chối số sửa — sửa lại số hoặc bấm "Bỏ sửa, lấy số máy Fabi"'::text); end if;
  if public.app__gap238_du_txt(p_report) is not null then out$a$, 'tệp 240: còn số sửa');
-- còn file Fabi chờ kế toán chọn Cộng / Thay (ca nhiều dòng có sẵn từ trước: cho = false, không chặn)
select pg_temp.va240('app__stc_ds_missing', $a$if public.app__gap238_du_txt(p_report) is not null then out$a$,
  $a$if exists (select 1 from public.fabi_phu p where p.cho and p.branch_id = r.branch_id and p.work_date = r.work_date and p.shift = r.shift) then
    out := array_append(out, 'Kế toán chọn Cộng hay Thay ở File ca Fabi (ca có nhiều file)'::text); end if;
  if public.app__gap238_du_txt(p_report) is not null then out$a$, 'Kế toán chọn Cộng hay Thay');
select pg_temp.va240('app_stc_month', $a$return res || jsonb_build_object($a$, $a$return res || jsonb_build_object('fabi_cho', coalesce((   -- tệp 240: ca còn file Fabi chờ chọn
    select jsonb_agg(distinct x.id) from public.fabi_phu p join public.shift_reports x on x.branch_id = p.branch_id and x.work_date = p.work_date and x.shift = p.shift
    where p.cho and p.branch_id = p_branch and p.work_date between d0 and d1), '[]'::jsonb)) || jsonb_build_object($a$, 'fabi_cho');
-- Từ chối / Bỏ một yêu cầu chưa duyệt không đổi số nào → làm được cả khi ca đã Hoàn thành hoặc đã xử lý chênh lệch
select pg_temp.va240('app_ds2_fix_decide', $a$perform public.app__ds2_no_gap((select q.report_id from public.stc_fix_requests q where q.id = p_req));$a$,
  $a$if coalesce(p_ok, false) then perform public.app__ds2_no_gap((select q.report_id from public.stc_fix_requests q where q.id = p_req)); end if;   -- tệp 240$a$, 'tệp 240');
select pg_temp.va240('app_stc_fix_decide', 'app__stc_ds_need(q.report_id, true)', 'app__stc_ds_need(q.report_id, coalesce(p_ok, false))');
select pg_temp.va240('app_ds2_fix_cancel', $a$perform public.app__ds2_no_gap((select q.report_id from public.stc_fix_requests q where q.id = p_req));$a$,
  $a$perform public.app__ds2_no_gap((select q.report_id from public.stc_fix_requests q where q.id = p_req and q.status = 'duyet'));   -- tệp 240$a$, 'tệp 240');
select pg_temp.va240('app_stc_fix_cancel', 'app__stc_ds_need(q.report_id, true)', $a$app__stc_ds_need(q.report_id, coalesce(q.status, '') = 'duyet')$a$);

-- ---------- 4.2 ----------
select pg_temp.va240('app__stc_ds_missing', $a$count(*) filter (where coalesce(i ->> 'cat', '') = '')$a$,
  $a$count(*) filter (where coalesce(i ->> 'cat', '') = '' and not coalesce((i ->> 'no_cost')::boolean, false) /* tệp 240: Trừ lương / Không tính là đã phân loại */)$a$, 'tệp 240: Trừ lương');
select pg_temp.va240('app_stc_month', $a$return res || jsonb_build_object($a$, $a$return res || jsonb_build_object('khong_tinh', coalesce((   -- tệp 240: lý do chọn Không tính
    select jsonb_object_agg('m:' || fc.report_id || ':' || fc.mkey, jsonb_build_object('ly_do', fc.ly_do, 'by', public.app__acc_name(fc.by_account), 'at', fc.at))
    from public.fin_move_cats fc join public.shift_reports x on x.id = fc.report_id
    where x.branch_id = p_branch and x.work_date between d0 and d1 and fc.excluded = 1 and fc.ly_do is not null), '{}'::jsonb)) || jsonb_build_object($a$, 'khong_tinh');
select pg_temp.va240('app_tc_list', $a$'excluded', coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1,$a$,
  $a$'excluded', coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1, 'ly_do', fc.ly_do,$a$);
-- lý do: khoản THU / CHI người ghi (không phải web tự đặt); khoản đã Không tính từ trước giữ nguyên thì không bắt
create or replace function public.app__kt_ly_do(p_report bigint, p_mkey text, p_amount bigint, p_auto text, p_ly_do text) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare v text := nullif(trim(coalesce(p_ly_do, '')), ''); o public.fin_move_cats;
begin
  if v is not null then return left(v, 300); end if;
  select * into o from public.fin_move_cats where report_id = p_report and mkey = p_mkey;
  if coalesce(o.excluded, 0) = 1 and (coalesce(o.checked, 0) = 1 or o.ly_do is not null) then return o.ly_do; end if;
  if p_auto is null then raise exception 'Chọn "Không tính" phải ghi lý do.'; end if;
  return null;
end $$;
do $$
declare d text;
begin
  if not exists (select 1 from pg_proc where proname = 'app_tc_check' and pronamespace = 'public'::regnamespace and pronargs = 6) then
    d := pg_get_functiondef('public.app_tc_check(bigint,text,bigint,boolean,boolean)'::regprocedure);
    d := replace(d, 'p_checked boolean)', 'p_checked boolean, p_ly_do text DEFAULT NULL::text)');
    d := replace(d, 'declare a public.accounts;', 'declare ld text; a public.accounts;');
    if position('  insert into public.fin_move_cats(report_id,mkey,category_id,excluded,by_account,at,checked,checked_by,checked_at)' in d) = 0 then raise exception '240: app_tc_check đã đổi'; end if;
    d := replace(d, '  insert into public.fin_move_cats(report_id,mkey,category_id,excluded,by_account,at,checked,checked_by,checked_at)',
      $a$  -- tệp 240: Không tính phải ghi lý do
  if ex and ok then ld := public.app__kt_ly_do(p_report, p_mkey, m.amount, (select t.auto from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey limit 1), p_ly_do); end if;
  insert into public.fin_move_cats(ly_do,report_id,mkey,category_id,excluded,by_account,at,checked,checked_by,checked_at)$a$);
    d := replace(d, 'values(p_report,p_mkey,case when ex', 'values(ld,p_report,p_mkey,case when ex');
    d := replace(d, 'do update set category_id=excluded.category_id,', 'do update set ly_do=excluded.ly_do,category_id=excluded.category_id,');
    if position('ly_do=excluded.ly_do' in d) = 0 or position('values(ld,' in d) = 0 or position('declare ld' in d) = 0 then raise exception '240: app_tc_check đã đổi'; end if;
    drop function public.app_tc_check(bigint, text, bigint, boolean, boolean); execute d;
  end if;
  if not exists (select 1 from pg_proc where proname = 'app_fin_move_set' and pronamespace = 'public'::regnamespace and pronargs = 5) then
    d := pg_get_functiondef('public.app_fin_move_set(bigint,text,bigint,boolean)'::regprocedure);
    d := replace(d, 'p_excluded boolean)', 'p_excluded boolean, p_ly_do text DEFAULT NULL::text)');
    d := replace(d, 'declare a public.accounts;', 'declare ld text; mv record; a public.accounts;');
    d := replace(d, 'insert into public.fin_move_cats(report_id,', $a$if coalesce(p_excluded, false) then   -- tệp 240: Không tính phải ghi lý do
    select * into mv from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey;
    ld := public.app__kt_ly_do(p_report, p_mkey, coalesce(mv.amount, -1), mv.auto, p_ly_do);
  end if;
  insert into public.fin_move_cats(ly_do, report_id,$a$);
    d := replace(d, 'values (p_report, p_mkey,', 'values (ld, p_report, p_mkey,');
    d := replace(d, 'do update set category_id = excluded.category_id,', 'do update set ly_do = excluded.ly_do, category_id = excluded.category_id,');
    if position('ly_do = excluded.ly_do' in d) = 0 or position('values (ld,' in d) = 0 or position('mv record' in d) = 0 then raise exception '240: app_fin_move_set đã đổi'; end if;
    drop function public.app_fin_move_set(bigint, text, bigint, boolean); execute d;
  end if;
  if not exists (select 1 from pg_proc where proname = 'app_kt_account_save' and pronamespace = 'public'::regnamespace and pronargs = 8) then
    d := pg_get_functiondef('public.app_kt_account_save(bigint,bigint,text,text,text,text,boolean)'::regprocedure);
    d := replace(d, 'p_active boolean)', 'p_active boolean, p_tu_ngay text DEFAULT NULL::text)');
    d := replace(d, $a$if p_branch is null or$a$, $a$if p_tu_ngay is not null and p_tu_ngay !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày bắt đầu dùng không đúng.'; end if;
  if p_branch is null or$a$);
    -- tệp 240: tài khoản thêm vào cơ sở đã có tài khoản → dùng từ ngày (mặc định hôm nay), ca trước đó không bị coi là thiếu số
    d := replace(d, 'insert into public.bank_accounts(branch_id,', 'insert into public.bank_accounts(tu_ngay, branch_id,');
    d := replace(d, 'values (p_branch, bk, no,', $a$values (coalesce(p_tu_ngay, case when exists (select 1 from public.bank_accounts z where z.branch_id = p_branch and z.active = 1) then left(public.vn_now_text(), 10) end), p_branch, bk, no,$a$);
    d := replace(d, 'updated_at = public.vn_now_text()' || E'\n', 'updated_at = public.vn_now_text(), tu_ngay = coalesce(p_tu_ngay, tu_ngay)' || E'\n');
    if position('insert into public.bank_accounts(tu_ngay' in d) = 0 or position('values (coalesce(p_tu_ngay' in d) = 0 or position('tu_ngay = coalesce' in d) = 0 then raise exception '240: app_kt_account_save đã đổi'; end if;
    drop function public.app_kt_account_save(bigint, bigint, text, text, text, text, boolean); execute d;
  end if;
end $$;
select pg_temp.va240('app_ca_submit_unified', 'app_tc_check(p_id,x.mkey,cat_id,is_excluded,true)', $a$app_tc_check(p_id,x.mkey,cat_id,is_excluded,true,c->>'ly_do')$a$);
select pg_temp.va240('app_tc_move_edit', $a$if not ex and cat is null then raise exception$a$,
  $a$if ex and k = 'chi' and why is null then raise exception 'Chọn "Không tính" phải ghi lý do.'; end if;   -- tệp 240
  if not ex and cat is null then raise exception$a$, 'tệp 240');
select pg_temp.va240('app_tc_move_edit', $a$if ex and k = 'chi' and why is null then$a$, $a$if ex and why is null then$a$);   -- khoản thu cũng bắt lý do
select pg_temp.va240('app_tc_check', $a$  if ex and ok then ld :=$a$, $a$  if ex and not ok then select f.ly_do into ld from public.fin_move_cats f where f.report_id = p_report and f.mkey = p_mkey; end if;   -- bỏ đối soát: giữ lý do
  if ex and ok then ld :=$a$, 'if ex and not ok then select');
select pg_temp.va240('app_tc_move_edit', $a$-- khoản vừa sửa: nhóm mới, tính là đã đối soát$a$,
  $a$update public.fin_move_cats f set ly_do = saved -> s2.key ->> 'ly_do' from jsonb_each(saved) s2
    where f.report_id = p_report and f.mkey = newk ->> s2.key and s2.key <> m.ord::text and saved -> s2.key ->> 'ly_do' is not null;
  -- khoản vừa sửa: nhóm mới, tính là đã đối soát$a$, 's2.key');
select pg_temp.va240('app_tc_move_edit', $a$-- người không phải quản trị (mục tiền$a$,
  $a$update public.fin_move_cats set ly_do = case when ex then why end where report_id = p_report and mkey = newk ->> m.ord::text;   -- tệp 240
  -- người không phải quản trị (mục tiền$a$, 'case when ex then why end');
select pg_temp.va240('app_kt_accounts', $a$'active', k.active = 1,$a$, $a$'active', k.active = 1, 'tu_ngay', k.tu_ngay,$a$);

-- ---------- tài khoản ngân hàng có ngày bắt đầu dùng (cũ: trống = từ đầu) ----------
select pg_temp.va240('app__ca_kt_state', '(k.active = 1 or x.report_id is not null)', '((k.active = 1 and coalesce(k.tu_ngay, '''') <= r.work_date) or x.report_id is not null)');
select pg_temp.va240('app__kt_bank_sum', '(k.active = 1 or x.report_id', '((k.active = 1 and coalesce(k.tu_ngay, '''') <= r.work_date) or x.report_id');
select pg_temp.va240('app__kt_bank_json', '(k.active = 1 or x.report_id', '((k.active = 1 and coalesce(k.tu_ngay, '''') <= r.work_date) or x.report_id');
select pg_temp.va240('app_ca_bank_outs', '(k.active = 1 or x.report_id', '((k.active = 1 and coalesce(k.tu_ngay, '''') <= r.work_date) or x.report_id');

-- ---------- 4.3 + 4.4 chuyển khoản thực nhận ----------
create or replace function public.app_kt_bank_save_accounts(p_report bigint, p_rows jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; r public.shift_reports; e jsonb; acc public.bank_accounts; old public.bank_account_balances; cu jsonb; moi jsonb; g jsonb;
  v_open bigint; v_close bigint; v_out bigint; v_note text; v_man boolean; pv jsonb; k text; o jsonb; n jsonb; tag text;
begin
  a := public.app__need('ke_toan');
  select * into r from public.shift_reports where id = p_report for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  if r.recon_status = 'hoan_thanh' then raise exception 'Quản lý đã HOÀN THÀNH ĐỐI SOÁT ca này nên số liệu kế toán đã khóa. Cần quản lý mở lại đối soát.'; end if;
  if jsonb_typeof(coalesce(p_rows, '[]')) <> 'array' then raise exception 'Dữ liệu không hợp lệ.'; end if;
  for e in select * from jsonb_array_elements(coalesce(p_rows, '[]')) loop
    select * into acc from public.bank_accounts where id = (e ->> 'account_id')::bigint;
    if acc.id is null or acc.branch_id <> r.branch_id then raise exception 'Tài khoản không thuộc chi nhánh của phiếu ca này.'; end if;
    select * into old from public.bank_account_balances where report_id = p_report and account_id = acc.id;
    -- tệp 240: khoá nào không có trong gói thì giữ nguyên số đang có (gói cũ gửi đủ khoá vẫn nhận như trước)
    v_open := case when e ? 'opening' then (e ->> 'opening')::bigint else old.opening end;
    v_close := case when e ? 'closing' then (e ->> 'closing')::bigint else old.closing end;
    v_out := coalesce(case when e ? 'transfers_out' then (e ->> 'transfers_out')::bigint else old.transfers_out end, 0);
    v_note := nullif(trim(coalesce(case when e ? 'note' then e ->> 'note' else old.note end, '')), '');
    v_man := coalesce(case when e ? 'opening_manual' or e ? 'opening' then (e ->> 'opening_manual')::boolean else old.opening_manual end, false);
    if v_out < 0 then raise exception 'Tiền chuyển ra không được âm (tài khoản %).', acc.account_no; end if;
    -- tệp 240: số trên máy chủ đã khác lúc mở trang (đúng ô đang sửa) → không ghi đè
    g := e -> 'goc';
    if jsonb_typeof(g) = 'object' then
      cu := jsonb_build_object('opening', old.opening, 'closing', old.closing, 'transfers_out', coalesce(old.transfers_out, 0), 'note', coalesce(old.note, ''), 'opening_manual', coalesce(old.opening_manual, false));
      moi := jsonb_build_object('opening', v_open, 'closing', v_close, 'transfers_out', v_out, 'note', coalesce(v_note, ''), 'opening_manual', v_man);
      for k in select jsonb_object_keys(g) loop
        if cu ? k and cu -> k is distinct from g -> k and cu -> k is distinct from moi -> k then
          raise exception 'Vừa có người sửa % của tài khoản % % ở ca này — tải lại trang rồi nhập lại (số của bạn chưa được lưu).',
            case k when 'closing' then 'số dư đóng ca' when 'transfers_out' then 'tiền chuyển ra' when 'note' then 'ghi chú' else 'số dư đầu ca' end, acc.bank, acc.account_no;
        end if;
      end loop;
    end if;
    if e ? 'closing' then delete from public.kt_bank_nhap where report_id = p_report and account_id = acc.id and (by_account = a.id or v_close is distinct from old.closing); end if;
    -- chưa nhập gì cho tài khoản này (chỉ có số đầu điền sẵn) → không lưu
    if old.report_id is null and v_close is null and v_out = 0 and v_note is null and not v_man and not (g is not null and e ? 'opening' and v_open is not null) then continue; end if;
    if old.report_id is null and acc.active <> 1 then raise exception 'Tài khoản % đã ngừng dùng.', acc.account_no; end if;
    pv := public.app__kt_prev_closing_acc(r, acc.id);
    if not v_man and pv is not null then v_open := (pv ->> 'closing')::bigint; end if;
    insert into public.bank_account_balances(report_id, account_id, opening, closing, transfers_out, note, opening_manual, updated_by, updated_at)
    values (p_report, acc.id, v_open, v_close, v_out, v_note, v_man, a.id, public.vn_now_text())
    on conflict (report_id, account_id) do update set opening = excluded.opening, closing = excluded.closing, transfers_out = excluded.transfers_out,
      note = excluded.note, opening_manual = excluded.opening_manual, updated_by = excluded.updated_by, updated_at = excluded.updated_at
    where (bank_account_balances.opening, bank_account_balances.closing, bank_account_balances.transfers_out, bank_account_balances.note, bank_account_balances.opening_manual)
      is distinct from (excluded.opening, excluded.closing, excluded.transfers_out, excluded.note, excluded.opening_manual);
    tag := 'TK ' || acc.bank || ' ' || acc.account_no;
    foreach k in array array['opening', 'closing', 'transfers_out', 'note'] loop
      o := case k when 'opening' then to_jsonb(old.opening) when 'closing' then to_jsonb(old.closing) when 'transfers_out' then to_jsonb(old.transfers_out) else to_jsonb(old.note) end;
      n := case k when 'opening' then to_jsonb(v_open) when 'closing' then to_jsonb(v_close) when 'transfers_out' then to_jsonb(v_out) else to_jsonb(v_note) end;
      if o is distinct from n and not (old.report_id is null and (n = 'null'::jsonb or (k = 'transfers_out' and n = '0'::jsonb))) then
        insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account) values (p_report, 'ke_toan', 'bank_' || k, o, n, tag, a.id);
      end if;
    end loop;
  end loop;
  perform public.app_log('ke_toan_so_du', 'report=' || p_report);
end $$;
-- nháp: số đang gõ dở, riêng từng người, không tính vào đâu
create or replace function public.app_kt_bank_nhap(p_report bigint, p_account bigint, p_so bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts;
begin
  a := public.app__need('ke_toan');
  if p_so is null then delete from public.kt_bank_nhap where report_id = p_report and account_id = p_account and by_account = a.id; return; end if;
  if p_so < 0 then raise exception 'Số dư không được âm.'; end if;
  if not exists (select 1 from public.shift_reports r join public.bank_accounts k on k.branch_id = r.branch_id where r.id = p_report and k.id = p_account and coalesce(r.recon_status, '') <> 'hoan_thanh') then
    raise exception 'Không ghi nháp được cho ca này.'; end if;
  insert into public.kt_bank_nhap(report_id, account_id, by_account, so, at) values (p_report, p_account, a.id, p_so, public.vn_now_text())
  on conflict (report_id, account_id, by_account) do update set so = excluded.so, at = excluded.at;
end $$;
create or replace function public.app_kt_bank_nhap_list(p_from text, p_to text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts;
begin
  a := public.app__need('ke_toan');
  return coalesce((select jsonb_agg(jsonb_build_object('report_id', n.report_id, 'account_id', n.account_id, 'so', n.so, 'at', n.at))
    from public.kt_bank_nhap n join public.shift_reports r on r.id = n.report_id where n.by_account = a.id and r.work_date between p_from and p_to and coalesce(r.recon_status, '') <> 'hoan_thanh'), '[]'::jsonb);
end $$;

-- ---------- 4.5 bộ kiểm file Fabi ở máy chủ ----------
create or replace function public.app__fabi_so_loi(v jsonb, p_ten text, p_bat boolean) returns text language sql immutable as $$
  select case when v is null or jsonb_typeof(v) = 'null' or (v #>> '{}') = '' then case when p_bat then 'thiếu ' || p_ten end
    when (v #>> '{}') ~ '^\d{1,15}$' then null
    when (v #>> '{}') ~ '^-\d+$' then p_ten || ' là số âm'
    when jsonb_typeof(v) = 'number' then p_ten || ' là số lẻ'
    else p_ten || ' không phải số' end
$$;
create or replace function public.app__fabi_gio_ok(p text) returns boolean language plpgsql immutable as $$
begin
  if coalesce(p, '') !~ '^\d{2}/\d{2}/\d{4} \d{2}:\d{2}' then return false; end if;
  perform make_timestamp(substr(p, 7, 4)::int, substr(p, 4, 2)::int, substr(p, 1, 2)::int, substr(p, 12, 2)::int, substr(p, 15, 2)::int, 0);
  return true;
exception when others then return false;
end $$;
create or replace function public.app__fabi_kiem(x jsonb) returns text[] language plpgsql immutable set search_path to 'public' as $$
declare out text[] := '{}'; d05 boolean := x ? 'tm' or x ? 'ck' or x ? 'no'; k record; p jsonb; t numeric := 0; s text;
begin
  if trim(coalesce(x ->> 'ma_ca', '')) = '' then out := out || 'thiếu mã ca'::text; end if;
  if trim(coalesce(x ->> 'store', '')) = '' then out := out || 'thiếu tên cửa hàng'::text; end if;
  if not public.app__fabi_gio_ok(x ->> 'open') then out := out || 'thiếu ngày / giờ mở ca (không biết ca nào)'::text; end if;
  -- số ghép từ D05 (có khoá tm / ck / no): ô để trống = không so, như bước 98
  if not d05 and not public.app__fabi_gio_ok(x ->> 'close') then out := out || 'thiếu giờ đóng ca (ca chưa đóng trên máy)'::text; end if;
  for k in select * from (values ('dau', 'Số dư đầu ca', not d05), ('cuoi', 'Số dư cuối ca', not d05), ('net', 'Doanh thu (net)', not d05), ('hd', 'Tổng số hoá đơn', false), ('tong', 'Tổng tiền đếm', false),
      ('tm', 'Tiền mặt', false), ('ck', 'Chuyển khoản', false), ('no', 'Nợ', false)) v(a, ten, bat) loop
    s := public.app__fabi_so_loi(x -> k.a, k.ten, k.bat); if s is not null then out := array_append(out, s); end if;
  end loop;
  for k in select * from (values ('pay', 'Phương thức thanh toán'), ('tra_no', 'Phiếu thanh toán nợ')) v(a, ten) loop
    continue when x -> k.a is null or jsonb_typeof(x -> k.a) = 'null';
    if jsonb_typeof(x -> k.a) <> 'array' then out := array_append(out, 'phần ' || k.ten || ' không đúng mẫu'); continue; end if;
    for p in select * from jsonb_array_elements(x -> k.a) loop
      s := public.app__fabi_so_loi(p -> 'amount', k.ten || ' "' || coalesce(p ->> 'name', p ->> 'method', '') || '"', true);
      if s is not null then out := array_append(out, s); elsif k.a = 'pay' then t := t + (p ->> 'amount')::numeric; end if;
    end loop;
  end loop;
  if not d05 then
    if coalesce(jsonb_typeof(x -> 'pay'), '') <> 'array' or (jsonb_array_length(x -> 'pay') = 0 and coalesce(x ->> 'net', '') <> '0') then out := out || 'thiếu phần Phương thức thanh toán'::text;
    elsif cardinality(out) = 0 and t <> (x ->> 'net')::numeric then out := array_append(out, 'tổng các phương thức thanh toán (' || public.app__vnd(t::bigint) || ') khác Doanh thu net (' || public.app__vnd((x ->> 'net')::bigint) || ')'); end if;
  end if;
  return out;
end $$;
-- số "khách trả nợ" trong file đã lưu: số lạ thì bỏ qua / làm tròn, không làm hỏng Sổ thu chi
create or replace function public.app__fabi_so(p text) returns bigint language sql immutable as $$ select case when p ~ '^-?\d{1,15}(\.\d+)?$' then round(p::numeric)::bigint else 0 end $$;
do $$
declare f text; d text;
begin
  foreach f in array array['app__ca_fabi_no', 'app__ca_green'] loop
    select pg_get_functiondef(oid) into d from pg_proc where proname = f and pronamespace = 'public'::regnamespace;
    if position('app__fabi_so(' in d) = 0 then
      if position($a$(t ->> 'amount')::bigint$a$ in d) = 0 then raise exception '240: % đã đổi', f; end if;
      execute replace(d, $a$(t ->> 'amount')::bigint$a$, $a$public.app__fabi_so(t ->> 'amount')$a$);
    end if;
  end loop;
end $$;

-- ---------- 4.7 nhiều file Fabi một ca ----------
create or replace function public.app__fabi_ghi(f public.fabi_shifts) returns void language sql security definer set search_path to 'public' as $$
  insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, open_at, close_at, dau, cuoi, net, ck, tm, no, other, hd, tong, pay, tra_no, sua, bills, uploaded_by, uploaded_at, items, groups)
  values (f.ma_ca, f.store_name, f.branch_id, f.work_date, f.shift, f.open_at, f.close_at, f.dau, f.cuoi, f.net, f.ck, f.tm, f.no, f.other, f.hd, f.tong, f.pay, f.tra_no, f.sua, f.bills, f.uploaded_by, f.uploaded_at, f.items, f.groups)
  on conflict (ma_ca) do update set store_name = excluded.store_name, branch_id = excluded.branch_id, work_date = excluded.work_date, shift = excluded.shift,
    open_at = excluded.open_at, close_at = excluded.close_at, dau = excluded.dau, cuoi = excluded.cuoi, net = excluded.net, ck = excluded.ck, tm = excluded.tm,
    no = excluded.no, other = excluded.other, hd = excluded.hd, tong = excluded.tong, pay = excluded.pay, tra_no = excluded.tra_no, sua = excluded.sua, bills = excluded.bills,
    uploaded_by = excluded.uploaded_by, uploaded_at = excluded.uploaded_at, items = excluded.items, groups = excluded.groups
$$;
-- đưa các dòng đang tính của ca vào bảng từng file (một dòng: đang được tính; nhiều dòng từ trước: để "chưa chọn")
create or replace function public.app__fabi_vao_nhom(p_branch bigint, p_date text, p_shift text) returns void language sql security definer set search_path to 'public' as $$
  insert into public.fabi_phu(ma_ca, branch_id, work_date, shift, goi, dung)
  select f.ma_ca, f.branch_id, f.work_date, f.shift, to_jsonb(f), case when count(*) over () = 1 then true end
  from public.fabi_shifts f where f.branch_id = p_branch and f.work_date = p_date and f.shift = p_shift
  on conflict (ma_ca) do nothing
$$;
-- dòng được tính của ca = cộng các file đang chọn
create or replace function public.app__fabi_nhom_ap(p_branch bigint, p_date text, p_shift text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare f public.fabi_shifts; m text; n int; res jsonb; rid bigint; xong boolean;
begin
  select count(*) into n from public.fabi_phu where branch_id = p_branch and work_date = p_date and shift = p_shift and dung;
  if n = 0 then return null; end if;
  select r.id, exists (select 1 from public.stc_ca_done d where d.report_id = r.id) into rid, xong from public.shift_reports r where r.branch_id = p_branch and r.work_date = p_date and r.shift = p_shift;
  select p.ma_ca into m from public.fabi_phu p where p.branch_id = p_branch and p.work_date = p_date and p.shift = p_shift and p.dung
    order by exists (select 1 from public.fabi_shifts z where z.ma_ca = p.ma_ca and z.branch_id = p_branch and z.work_date = p_date and z.shift = p_shift) desc, p.goi ->> 'open_at', p.ma_ca limit 1;
  with g as (select (jsonb_populate_record(null::public.fabi_shifts, p.goi)).*, p.ma_ca ma from public.fabi_phu p where p.branch_id = p_branch and p.work_date = p_date and p.shift = p_shift and p.dung),
  t as (select min(g.open_at) mo, max(g.close_at) dong, (array_agg(g.store_name order by g.open_at))[1] ten,
      (array_agg(g.dau order by g.open_at, g.ma))[1] dau, (array_agg(g.tong order by g.open_at desc, g.ma desc))[1] tong,
      case when bool_and(g.tong is not null and g.cuoi is not null) then sum(g.tong - g.cuoi) end chenh,
      case when bool_and(g.net is not null) then sum(g.net) end net, case when bool_and(g.tm is not null) then sum(g.tm) end tm, case when bool_and(g.ck is not null) then sum(g.ck) end ck,
      case when bool_and(g.no is not null) then sum(g.no) end no, case when bool_and(g.other is not null) then sum(g.other) end oth, case when bool_and(g.hd is not null) then sum(g.hd) end hd,
      (array_agg(g.uploaded_by order by g.uploaded_at desc))[1] ub, max(g.uploaded_at) ua, (array_agg(g.bills order by g.open_at desc, g.ma desc))[1] bills,
      (array_agg(g.cuoi order by g.open_at desc, g.ma desc))[1] cuoi from g)
  select m, t.ten, p_branch, p_date, p_shift, t.mo, t.dong, t.dau, case when n > 1 and t.chenh is not null then t.tong - t.chenh else t.cuoi end, t.net, t.ck, t.tm, t.no, t.oth, t.hd, t.tong,
    coalesce((select jsonb_agg(y.j) from (select jsonb_build_object('name', z ->> 'name', 'amount', sum((z ->> 'amount')::bigint)) j from g, jsonb_array_elements(coalesce(g.pay, '[]')) z group by z ->> 'name' order by 1) y), '[]'),
    coalesce((select jsonb_agg(z order by g.open_at, o) from g, jsonb_array_elements(coalesce(g.tra_no, '[]')) with ordinality z(z, o)), '[]'),
    coalesce((select jsonb_agg(z order by g.open_at, o) from g, jsonb_array_elements(coalesce(g.sua, '[]')) with ordinality z(z, o)), '[]'),
    t.bills, t.ub, t.ua,
    coalesce((select jsonb_agg(z order by g.open_at, o) from g, jsonb_array_elements(coalesce(g.items, '[]')) with ordinality z(z, o)), '[]'),
    coalesce((select jsonb_agg(z order by g.open_at, o) from g, jsonb_array_elements(coalesce(g.groups, '[]')) with ordinality z(z, o)), '[]')
  into f.ma_ca, f.store_name, f.branch_id, f.work_date, f.shift, f.open_at, f.close_at, f.dau, f.cuoi, f.net, f.ck, f.tm, f.no, f.other, f.hd, f.tong, f.pay, f.tra_no, f.sua, f.bills, f.uploaded_by, f.uploaded_at, f.items, f.groups
  from t;
  delete from public.fabi_shifts where branch_id = p_branch and work_date = p_date and shift = p_shift and ma_ca <> m;
  perform public.app__fabi_ghi(f);
  res := public.app__fabi_apply(m);
  perform public.app__fabi_cups(m);
  if xong and not exists (select 1 from public.stc_ca_done d where d.report_id = rid) and exists (select 1 from public.shift_reports r where r.id = rid and r.recon_status = 'hoan_thanh') then
    update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = rid;
    insert into public.shift_recon_log(report_id, action, reason, by_account) values (rid, 'mo_lai_doi_soat', 'Kế toán chọn lại file Fabi của ca', (public.app_account()).id);
  end if;
  return coalesce(res, '{}'::jsonb) || jsonb_build_object('nhom', n);
end $$;
create or replace function public.app__fabi_chon(p_branch bigint, p_date text, p_shift text, p_mas text[]) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare res jsonb; rid bigint; a public.accounts := public.app_account(); bad text;
begin
  perform pg_advisory_xact_lock(hashtext('fabi_nhom:' || p_branch || ':' || p_date || ':' || p_shift));
  if public.app__fin_locked(p_branch, p_date) then raise exception 'Tháng này đã CHỐT nên không đổi được file Fabi của ca.'; end if;
  select id into rid from public.shift_reports where branch_id = p_branch and work_date = p_date and shift = p_shift for update;
  if rid is not null and public.app__stc_final(rid) then raise exception 'Ca này đã CHỐT CA (khoá vĩnh viễn) nên không đổi được file Fabi.'; end if;
  perform public.app__fabi_vao_nhom(p_branch, p_date, p_shift);
  if coalesce(cardinality(p_mas), 0) = 0 then raise exception 'Chọn file được tính.'; end if;
  select u into bad from unnest(p_mas) u where not exists (select 1 from public.fabi_phu p where p.ma_ca = u and p.branch_id = p_branch and p.work_date = p_date and p.shift = p_shift) limit 1;
  if bad is not null then raise exception 'File % không thuộc ca này. Tải lại trang.', bad; end if;
  update public.fabi_phu p set dung = p.ma_ca = any(p_mas), cho = false, chon_by = a.id, chon_at = public.vn_now_text() where p.branch_id = p_branch and p.work_date = p_date and p.shift = p_shift;
  res := public.app__fabi_nhom_ap(p_branch, p_date, p_shift);
  perform public.app__gap238_kiem();
  perform public.app_log('fabi_chon_file', coalesce('report=' || rid || ' ', '') || p_date || ' ' || p_shift || ' ' || case when cardinality(p_mas) > 1 then 'cộng ' || cardinality(p_mas) || ' file' else 'chỉ dùng 1 file' end);
  return res;
end $$;
create or replace function public.app_fabi_chon(p_branch bigint, p_date text, p_shift text, p_mas text[]) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform public.app__need('ke_toan'); return public.app__fabi_chon(p_branch, p_date, p_shift, p_mas); end $$;
-- file mở 0h–5h: web xếp vào ca Sáng; kế toán chuyển về ca Tối hôm trước được khi ca Sáng có nhiều file
create or replace function public.app_fabi_doi_ca(p_ma text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; ph public.fabi_phu; d1 text; s1 text := (public.app__shifts())[cardinality(public.app__shifts())]; rid bigint; n int; res jsonb; c record;
begin
  a := public.app__need('ke_toan');
  select * into ph from public.fabi_phu where ma_ca = p_ma;
  if ph.ma_ca is null then   -- ca nhiều file từ trước
    insert into public.fabi_phu(ma_ca, branch_id, work_date, shift, goi) select f.ma_ca, f.branch_id, f.work_date, f.shift, to_jsonb(f) from public.fabi_shifts f
      where f.ma_ca = p_ma and f.branch_id is not null and exists (select 1 from public.fabi_shifts z where z.branch_id = f.branch_id and z.work_date = f.work_date and z.shift = f.shift and z.ma_ca <> f.ma_ca);
    select * into ph from public.fabi_phu where ma_ca = p_ma;
  end if;
  if ph.ma_ca is null then raise exception 'File này không trùng ca với file nào.'; end if;
  if substr(ph.goi ->> 'open_at', 12, 2) >= '05' or ph.work_date <> left(ph.goi ->> 'open_at', 10) then raise exception 'Chỉ file mở từ 0h đến 5h mới chuyển về ca Tối hôm trước được.'; end if;
  d1 := to_char(ph.work_date::date - 1, 'YYYY-MM-DD');
  for c in select * from (values (ph.work_date, ph.shift), (d1, s1)) v(d, s) loop
    perform pg_advisory_xact_lock(hashtext('fabi_nhom:' || ph.branch_id || ':' || c.d || ':' || c.s));
    if public.app__fin_locked(ph.branch_id, c.d) then raise exception 'Tháng này đã CHỐT nên không đổi được file Fabi của ca.'; end if;
    select id into rid from public.shift_reports where branch_id = ph.branch_id and work_date = c.d and shift = c.s for update;
    if rid is not null and public.app__stc_final(rid) then raise exception 'Ca này đã CHỐT CA (khoá vĩnh viễn) nên không đổi được file Fabi.'; end if;
  end loop;
  perform public.app__fabi_vao_nhom(ph.branch_id, d1, s1);
  n := (select count(*) from public.fabi_phu where branch_id = ph.branch_id and work_date = d1 and shift = s1);
  update public.fabi_phu set work_date = d1, shift = s1, dung = n = 0, cho = n > 0, chon_by = a.id, chon_at = public.vn_now_text() where ma_ca = p_ma;
  delete from public.fabi_shifts where ma_ca = p_ma;
  -- ca Sáng còn đúng một file thì file đó được tính
  if (select count(*) from public.fabi_phu where branch_id = ph.branch_id and work_date = ph.work_date and shift = ph.shift) = 1 then
    update public.fabi_phu set dung = true, cho = false where branch_id = ph.branch_id and work_date = ph.work_date and shift = ph.shift; end if;
  perform public.app__fabi_nhom_ap(ph.branch_id, ph.work_date, ph.shift);
  if n = 0 then res := public.app__fabi_nhom_ap(ph.branch_id, d1, s1); else res := jsonb_build_object('status', 'cho_chon'); end if;
  perform public.app__gap238_kiem();
  perform public.app_log('fabi_doi_ca', p_ma || ' → ' || s1 || ' ' || d1);
  return res || jsonb_build_object('work_date', d1, 'shift', s1);
end $$;
-- danh sách từng file (file đang chờ / bị thay cũng hiện, số của chính file đó)
create or replace function public.app__fabi_ds(p_from text, p_to text) returns setof public.fabi_shifts language sql stable security definer set search_path to 'public' as $$
  select f.* from public.fabi_shifts f where f.work_date between p_from and p_to and not exists (select 1 from public.fabi_phu p where p.ma_ca = f.ma_ca and p.dung is not null)
  union all
  select (jsonb_populate_record(null::public.fabi_shifts, p.goi || jsonb_build_object('work_date', p.work_date, 'shift', p.shift, 'report_id', case when p.dung then m.report_id end,
    'diff', case when p.dung then m.diff else '[]' end, 'fixed', case when p.dung then m.fixed else '[]' end,
    'cups', case when p.dung then m.cups end, 'cups_by', m.cups_by, 'cups_unknown', case when p.dung then m.cups_unknown else '[]' end))).*
  from public.fabi_phu p left join lateral (select z.* from public.fabi_shifts z where z.branch_id = p.branch_id and z.work_date = p.work_date and z.shift = p.shift limit 1) m on true
  where p.work_date between p_from and p_to and p.dung is not null
$$;
select pg_temp.va240('app_fabi_list', 'from public.fabi_shifts f left join public.branches b on b.id = f.branch_id left join public.shift_reports r', 'from public.app__fabi_ds(p_from, p_to) f left join public.branches b on b.id = f.branch_id left join public.shift_reports r');
select pg_temp.va240('app_fabi_list', $a$'nguoi_chot',$a$, $a$'branch_id', f.branch_id, 'nhom', (select case when p.cho then 'cho' when p.dung then 'tinh' when p.dung is null then 'cu' else 'bo' end from public.fabi_phu p where p.ma_ca = f.ma_ca),
      'gop', case when (select count(*) from public.fabi_phu p where p.dung and p.branch_id = f.branch_id and p.work_date = f.work_date and p.shift = f.shift) > 1 and exists (select 1 from public.fabi_phu p where p.ma_ca = f.ma_ca and p.dung)
        then (select jsonb_build_object('dau', z.dau, 'net', z.net, 'ck', z.ck, 'tm', z.tm, 'no', z.no, 'tong', z.tong, 'chenh', z.tong - z.cuoi) from public.fabi_shifts z where z.branch_id = f.branch_id and z.work_date = f.work_date and z.shift = f.shift limit 1) end,
      'nguoi_chot',$a$, $a$'nhom', (select$a$);
-- gán nhóm món: bỏ qua ca của tháng đã chốt
select pg_temp.va240('app_fabi_menu_set', $a$where exists (select 1 from jsonb_array_elements(f.items) y where y ->> 'name' = any(names)) loop$a$,
  $a$where exists (select 1 from jsonb_array_elements(f.items) y where y ->> 'name' = any(names)) and not (f.branch_id is not null and coalesce(public.app__fin_locked(f.branch_id, f.work_date), false)) /* tệp 240 */ loop$a$);

create or replace function public.app_fabi_upload(p_rows jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare hint_ text; msg_ text; st_ text; a public.accounts; x jsonb; bid bigint; op text; out jsonb := '[]'; res jsonb; ma text; nm text; ten text; loi text[]; f public.fabi_shifts; ph public.fabi_phu; moi boolean;
  pay jsonb; mas text[];
begin
  a := public.app__need('ke_toan');
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'Chưa có file nào.'; end if;
  if jsonb_array_length(p_rows) > 100 then raise exception 'Mỗi lần tải tối đa 100 file.'; end if;
  for x in select * from jsonb_array_elements(p_rows) loop
    ma := trim(coalesce(x ->> 'ma_ca', '')); nm := trim(coalesce(x ->> 'store', '')); bid := null; op := null; res := null; f := null; ph := null; st_ := null;
    ten := coalesce(nullif(trim(coalesce(x ->> 'ten_file', '')), ''), nullif('mã ca ' || ma, 'mã ca '), 'không rõ tên');
    -- từng file lưu riêng: file hỏng / bị chặn thì chỉ bỏ file đó
    begin
      loi := public.app__fabi_kiem(x);   -- tệp 240
      select branch_id into bid from public.fabi_stores where lower(store_name) = lower(nm);
      if public.app__fabi_gio_ok(x ->> 'open') then op := public.app__fabi_ts(x ->> 'open'); end if;
      if cardinality(loi) > 0 then raise exception 'File % (%): %. File này KHÔNG được nhận.', ten,
        case when op is null then 'không rõ ca' else 'ca ' || public.app__fabi_shift(op) || ' ' || to_char(left(op, 10)::date, 'DD/MM') end || coalesce(' · ' || nullif(nm, ''), ''), array_to_string(loi, '; ') using hint = 'fabi240'; end if;
      pay := coalesce(x -> 'pay', '[]'); if jsonb_typeof(pay) <> 'array' then pay := '[]'; end if;
      select coalesce(sum((p ->> 'amount')::bigint) filter (where lower(p ->> 'name') like '%chuyển khoản%'), 0),
        coalesce(sum((p ->> 'amount')::bigint) filter (where lower(trim(p ->> 'name')) = 'tiền mặt'), 0),
        coalesce(sum((p ->> 'amount')::bigint) filter (where lower(trim(p ->> 'name')) = 'nợ'), 0),
        coalesce(sum((p ->> 'amount')::bigint) filter (where lower(p ->> 'name') not like '%chuyển khoản%' and lower(trim(p ->> 'name')) not in ('tiền mặt', 'nợ')), 0)
        into f.ck, f.tm, f.no, f.other from jsonb_array_elements(pay) p;
      -- bước 98: số ghép từ D05 + danh sách ca — có khoá 'tm' / 'ck' / 'no' thì dùng đúng số đó (để trống = không so, không sửa theo Fabi)
      if x ? 'tm' then f.tm := nullif(x ->> 'tm', '')::bigint; end if;
      if x ? 'ck' then f.ck := nullif(x ->> 'ck', '')::bigint; end if;
      if x ? 'no' then f.no := nullif(x ->> 'no', '')::bigint; end if;
      f.ma_ca := ma; f.store_name := nm; f.branch_id := bid; f.work_date := left(op, 10); f.shift := public.app__fabi_shift(op); f.open_at := op; f.close_at := public.app__fabi_ts(x ->> 'close');
      f.dau := nullif(x ->> 'dau', '')::bigint; f.cuoi := nullif(x ->> 'cuoi', '')::bigint; f.net := nullif(x ->> 'net', '')::bigint; f.hd := nullif(x ->> 'hd', '')::int; f.tong := nullif(x ->> 'tong', '')::bigint;
      f.pay := pay; f.tra_no := coalesce(nullif(x -> 'tra_no', 'null'), '[]'); f.sua := coalesce(nullif(x -> 'sua', 'null'), '[]'); f.bills := coalesce(nullif(x -> 'bills', 'null'), '[]');
      f.items := coalesce(nullif(x -> 'items', 'null'), '[]'); f.groups := coalesce(nullif(x -> 'groups', 'null'), '[]'); f.uploaded_by := a.id; f.uploaded_at := public.vn_now_text();
      if bid is not null then perform pg_advisory_xact_lock(hashtext('fabi_nhom:' || bid || ':' || f.work_date || ':' || f.shift)); end if;
      select * into ph from public.fabi_phu where ma_ca = ma;
      if ph.ma_ca is not null then
        if f.branch_id is distinct from ph.branch_id or f.work_date is distinct from left(ph.goi ->> 'open_at', 10) or f.shift is distinct from public.app__fabi_shift(ph.goi ->> 'open_at') then
          raise exception 'File %: giờ mở ca / cơ sở khác lần tải trước trong khi ca này có nhiều file — báo Chủ kiểm tra.', ten; end if;
        update public.fabi_phu set goi = to_jsonb(f) where ma_ca = ma;
        if ph.dung then res := public.app__fabi_nhom_ap(ph.branch_id, ph.work_date, ph.shift);
        elsif ph.dung is null then perform public.app__fabi_ghi(f); res := public.app__fabi_apply(ma); perform public.app__fabi_cups(ma);
        else res := jsonb_build_object('status', case when ph.cho then 'cho_chon' else 'da_thay' end); end if;
      elsif bid is not null and not exists (select 1 from public.fabi_shifts z where z.ma_ca = ma) and exists (select 1 from public.fabi_shifts z where z.branch_id = bid and z.work_date = f.work_date and z.shift = f.shift) then
        -- tệp 240: ca này đã có file khác mã → chờ kế toán chọn Cộng hay Thay, giữ số cũ
        perform public.app__fabi_vao_nhom(bid, f.work_date, f.shift);
        insert into public.fabi_phu(ma_ca, branch_id, work_date, shift, goi, dung, cho) values (ma, bid, f.work_date, f.shift, to_jsonb(f), false, true);
        if x ->> 'chon_ca' = 'cong' then
          select array_agg(p.ma_ca) into mas from public.fabi_phu p where p.branch_id = bid and p.work_date = f.work_date and p.shift = f.shift and (coalesce(p.dung, true) or p.ma_ca = ma);
          res := public.app__fabi_chon(bid, f.work_date, f.shift, mas);
        elsif x ->> 'chon_ca' = 'thay' then res := public.app__fabi_chon(bid, f.work_date, f.shift, array[ma]);
        else res := jsonb_build_object('status', 'cho_chon'); end if;
      else
        perform public.app__fabi_ghi(f);
        res := public.app__fabi_apply(ma);
        perform public.app__fabi_cups(ma);   -- bước 49
      end if;
      perform public.app__gap238_kiem();
    exception when others then
      get stacked diagnostics hint_ = pg_exception_hint, msg_ = message_text, st_ = returned_sqlstate;
      if left(st_, 2) in ('40', '53', '55', '57') then raise; end if;   -- khoá / quá giờ: huỷ cả lượt để bấm lại
      if st_ <> 'P0001' then msg_ := 'File ' || ten || ': có số không đọc được (' || msg_ || ').'; end if;
      if jsonb_array_length(p_rows) = 1 then raise exception '%', msg_ using hint = coalesce(hint_, ''); end if;   -- tải một file (nút chọn file, tiện ích Chrome): báo lỗi thẳng
      out := out || jsonb_build_object('status', case when hint_ = 'gap238' then 'bi_chan' else 'khong_nhan' end, 'error', case when hint_ in ('gap238') or msg_ not like 'File %' then 'File ' || ten || ': ' || msg_ else msg_ end,
        'ten_file', x ->> 'ten_file', 'ma_ca', ma, 'store', nm, 'branch_code', (select code from public.branches where id = bid), 'work_date', left(op, 10), 'shift', public.app__fabi_shift(op));
      continue;
    end;
    if res ->> 'status' = 'chua_phieu' then
      perform public.app__notify_doi_soat('Ca có trên Fabi nhưng chưa có phiếu chốt ca',
        (select code from public.branches where id = bid) || ' · ca ' || public.app__fabi_shift(op) || ' ' || to_char(left(op, 10)::date, 'DD/MM') || ' (mã ca ' || ma || ').', '/ca?ngay=' || left(op, 10));
    end if;
    out := out || (jsonb_build_object('cups', (select cups from public.fabi_shifts where ma_ca = ma), 'cups_unknown', (select cups_unknown from public.fabi_shifts where ma_ca = ma),
      'ma_ca', ma, 'ten_file', x ->> 'ten_file', 'store', nm, 'branch_id', bid, 'branch_code', (select code from public.branches where id = bid), 'work_date', coalesce(ph.work_date, left(op, 10)),
      'shift', coalesce(ph.shift, public.app__fabi_shift(op)), 'open', op, 'close', f.close_at,
      'canh_bao', to_jsonb(array_remove(array[case when f.tong is null then 'không có phần Thông tin tờ tiền' end, case when f.hd is null then 'không có số hoá đơn' end], null))) || coalesce(res, '{}'::jsonb));
  end loop;
  perform public.app_log('tai_file_fabi', jsonb_array_length(p_rows) || ' ca');
  return out;
end $$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__stc_fix_tong', 'app__stc_fix_ok', 'app__kt_ly_do', 'app__fabi_so_loi', 'app__fabi_gio_ok', 'app__fabi_kiem',
      'app__fabi_so', 'app__fabi_ghi', 'app__fabi_vao_nhom', 'app__fabi_nhom_ap', 'app__fabi_chon', 'app__fabi_ds') loop
    execute 'revoke execute on function ' || f || ' from public, anon, authenticated';
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_tc_check', 'app_fin_move_set', 'app_kt_account_save', 'app_kt_bank_save_accounts', 'app_kt_bank_nhap',
      'app_kt_bank_nhap_list', 'app_fabi_chon', 'app_fabi_doi_ca', 'app_fabi_upload') loop
    execute 'revoke execute on function ' || f || ' from public, anon'; execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;

insert into public.app_migrations(file) values ('240_doi_soat_fabi_phan_4.sql') on conflict (file) do nothing;

$m240$;
  t2 := clock_timestamp();

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD'); f := public.app__fin_full(b.id, m);
      insert into _so240 values (2, b.ma || ' ' || m, 'chi phí + lãi + số chốt tháng', coalesce(f #>> '{totals,chi}', '-') || ' · ' || coalesce(f #>> '{totals,profit}', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (2, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (2, b.ma || ' ' || m, 'lệch từng ca', (select coalesce(md5(string_agg(g::text, '|' order by g.report_id, g.item)), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (2, b.ma || ' ' || m, 'sổ thu chi', case when m >= left(public.app__fund_start(), 7) then (select md5((public.app_stc_month(b.id, m) - 'khong_tinh' - 'fabi_cho')::text) where exists (select 1 from public.branches z where z.id = b.id and z.status = 'Đang hoạt động')) end);
    end loop;
  end loop;
  insert into _so240 select 2, 'báo cáo doanh thu', t::text, md5(public.app__sl_doanh_thu(t, d)::text) from (values ('2026-10-15', '2026-11-30'), ('2026-12-01', '2026-12-31')) v(t, d);
  insert into _so240 select 2, 'ca ' || r.id, 'trạng thái + kế toán + ngân hàng', md5(concat_ws('|', r.recon_status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__ca_kt_state(r.id), public.app__kt_bank_sum(r), public.app__ca_eff(r.id))) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _so240 select 2, 'ca ' || r.id, 'ô Doanh thu đã duyệt', public.app__stc_ds_state(r.id) ->> 'dt' from public.shift_reports r where exists (select 1 from public.stc_fix_requests q where q.report_id = r.id and q.status = 'duyet');
  insert into _so240 select 2, 'file Fabi', 'mọi dòng', count(*) || ' · ' || md5(string_agg(to_jsonb(fz)::text, '|' order by fz.ma_ca)) from public.fabi_shifts fz;

  select count(*), string_agg(x, E'\n   ') into n, am from (select a.noi || ' · ' || a.muc || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(z.so, '-') x from _so240 a full join _so240 z on z.lan = 2 and z.noi = a.noi and z.muc = a.muc where a.lan = 1 and a.so is distinct from z.so limit 40) q;
  kq := E'\nSố đổi trước – sau (phải 0): ' || n || coalesce(E'\n   ' || am, '') || E'\nSố mục đã so: ' || (select count(*) from _so240 where lan = 1);
  -- file đang có: dựng lại gói từ dòng đã lưu rồi cho qua bộ kiểm mới. Dòng TM / CK / Nợ khác tổng phần phương thức = số ghép từ D05
  create temp table _f240 on commit drop as select q0.ma_ca, q0.branch_id, q0.work_date, d05, public.app__fabi_kiem(g || case when d05 then jsonb_build_object('tm', q0.tm, 'ck', q0.ck, 'no', q0.no) else '{}'::jsonb end) loi from (
    select fz.*, coalesce(fz.pay, '[]') = '[]' or fz.tm is null or fz.ck is null d05, jsonb_build_object('ma_ca', fz.ma_ca, 'store', fz.store_name, 'open', to_char(left(fz.open_at, 10)::date, 'DD/MM/YYYY') || substr(fz.open_at, 11, 6), 'close', to_char(left(fz.close_at, 10)::date, 'DD/MM/YYYY') || substr(fz.close_at, 11, 6),
      'dau', fz.dau, 'cuoi', fz.cuoi, 'net', fz.net, 'hd', fz.hd, 'tong', fz.tong, 'pay', fz.pay, 'tra_no', fz.tra_no) g from public.fabi_shifts fz) q0;
  kq := kq || E'\nFile Fabi đang có: ' || (select count(*) || ' (trong đó kiểu D05: ' || count(*) filter (where d05) || ') · bộ kiểm mới sẽ từ chối nếu tải lại: ' || count(*) filter (where cardinality(loi) > 0) from _f240);
  for b in select regexp_replace(regexp_replace(l, '"[^"]*"', '"…"'), '\([\d.]+đ?\)', '(…)', 'g') ly, count(*) sl, min(work_date) tu, max(work_date) den, bool_or(d05) d5 from _f240, unnest(loi) l group by 1 order by 2 desc loop
    kq := kq || E'\n   ' || b.sl || ' file · ' || b.ly || ' · từ ' || coalesce(b.tu, '?') || ' tới ' || coalesce(b.den, '?') || case when b.d5 then ' · có kiểu D05' else '' end; end loop;
  kq := kq || E'\nCảnh báo (vẫn nhận): thiếu tờ tiền ' || (select count(*) from public.fabi_shifts where tong is null) || ' · thiếu số hoá đơn ' || (select count(*) from public.fabi_shifts where hd is null);
  select count(*), string_agg(x, ', ') into n, s from (select coalesce(bz.display_code, bz.code) || ' ' || fz.work_date || ' ' || fz.shift || ' (' || count(*) || ' file)' x from public.fabi_shifts fz join public.branches bz on bz.id = fz.branch_id where fz.work_date is not null group by bz.id, fz.work_date, fz.shift having count(*) > 1 order by fz.work_date) q;
  kq := kq || E'\nCa có hơn một file (giữ nguyên, chờ kế toán chọn): ' || n || coalesce(' → ' || s, '') || E'\nFile mở 0h–5h: ' || (select count(*) from public.fabi_shifts where substr(open_at, 12, 2) < '05');
  select count(*), string_agg('yêu cầu ' || q.id || ' ca ' || q.report_id || ' ' || q.status, ', ') into n, s from public.stc_fix_requests q where (q.status = 'cho' or (q.status = 'tu_choi' and not exists (select 1 from public.stc_fix_requests z where z.report_id = q.report_id and z.field = q.field and z.id > q.id))) and exists (select 1 from public.stc_ca_done d where d.report_id = q.report_id);
  kq := kq || E'\nYêu cầu sửa số kẹt ở ca đã Hoàn thành: ' || n || coalesce(' → ' || s, '') || E'\nYêu cầu chờ / bị từ chối ở ca chưa xong (nay chặn Hoàn thành): ' || (select count(*) from public.stc_fix_requests q where (q.status = 'cho' or (q.status = 'tu_choi' and not exists (select 1 from public.stc_fix_requests z where z.report_id = q.report_id and z.field = q.field and z.id > q.id))) and not exists (select 1 from public.stc_ca_done d where d.report_id = q.report_id));
  kq := kq || E'\nCa bị chặn Hoàn thành vì file Fabi chờ chọn (phải 0 lúc mới nạp): ' || (select count(*) from public.fabi_phu where cho);
  kq := kq || E'\nKhoản chi đang Không tính: ' || (select count(*) from public.fin_move_cats where excluded = 1) || ' · khách trả nợ số lạ trong file: ' || (select count(*) from public.fabi_shifts fz, jsonb_array_elements(case when jsonb_typeof(fz.tra_no) = 'array' then fz.tra_no else '[]' end) t where coalesce(t ->> 'amount', '') !~ '^-?\d+$')
    || ' · tài khoản có ngày bắt đầu: ' || (select count(*) from public.bank_accounts where tu_ngay is not null)
    || E'\nỞ ca CHƯA xong, ô Doanh thu đã duyệt chuyển đỏ vì tổng không khớp: ' || (select count(*) from _so240 a join _so240 z using (noi, muc) where a.lan = 1 and z.lan = 2 and a.muc = 'ô Doanh thu đã duyệt' and a.so = 'true' and z.so = 'false');
  kq := kq || E'\nHàm nội bộ lộ cho web (phải trống): ' || coalesce((select string_agg(p.proname, ', ') from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app__stc_fix_tong', 'app__kt_ly_do', 'app__fabi_kiem', 'app__fabi_so_loi', 'app__fabi_gio_ok', 'app__fabi_so', 'app__fabi_ghi', 'app__fabi_vao_nhom', 'app__fabi_nhom_ap', 'app__fabi_chon', 'app__fabi_ds') and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))), '');
  raise exception 'REPORT>> so trước % ms · nạp % ms · cả lượt % ms%', round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), round(extract(epoch from clock_timestamp() - t0) * 1000), kq;
end $t240$;
