-- CHẠY THỬ tệp 254 trên máy chủ thật: nạp nguyên tệp rồi so trước – sau mọi cơ sở × tháng 10–12 (lãi, chi phí, tồn, lệch, sổ thu chi, trạng thái ca, bảng công, trừ lương, phạt) — phải 0 chỗ đổi.
-- Đếm thêm: hai nhóm có khoá chưa, phiếu rút đang chờ theo tháng, khoản ngày tương lai / không có thật đang có, bản đối soát có người ghi hai dòng, dòng ghép lương nhớ được phiếu. Không in tên người. Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Chạy ngoài giờ giao ca.
-- Sinh từ supabase/254_tien_luong_muc_vua.sql: sửa tệp đó thì sinh lại.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu254$
declare f jsonb; j jsonb; m text; c text; u text; b record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; kq text; n int; tong int; dem text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s254(lan int, noi text, thang text, muc text, so text) on commit drop;
  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
    for b in select id, coalesce(display_code, code) ma, status from public.branches order by id loop
      f := public.app__fin_full(b.id, m); j := null;
      if m >= left(public.app__fund_start(), 7) and b.status = 'Đang hoạt động' then j := public.app_stc_month(b.id, m); end if;
      insert into _s254 values (1, b.ma, m, 'lãi + chi phí (totals)', md5((f -> 'totals')::text)), (1, b.ma, m, 'phải rút (recon)', md5((f -> 'recon')::text)),
        (1, b.ma, m, 'doanh thu + đếm ca', md5((f -> 'revenue')::text)),
        (1, b.ma, m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (1, b.ma, m, 'lệch từng ca', (select md5(coalesce(string_agg(g::text, '|' order by g.report_id, g.item), '')) from public.app__gap_rows(b.id, m || '-01', c) g)),
        (1, b.ma, m, 'sổ thu chi (không kể thứ tự)', md5(coalesce((select string_agg(k || '=' || case when jsonb_typeof(v) = 'array' then (select coalesce(string_agg(z::text, '|' order by z::text), '') from jsonb_array_elements(v) z) else v::text end, '~' order by k) from jsonb_each(j) e(k, v)), '')));
    end loop;
    insert into _s254 select 1, 'bảng công', m, 'giờ, ca, x2, trừ, phạt, tiền mặt', md5((select coalesce(string_agg(x::text, '|' order by x::text), '') from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') x));
    insert into _s254 select 1, 'trả tiền mặt', m, 'từng dòng ghép', md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by to_jsonb(q)::text), '')) from public.app__tm_ct(m || '-01', c) q;
  end loop;
  insert into _s254 select 1, 'ca', null, 'trạng thái', md5(string_agg(concat_ws('|', r.id, r.recon_status, r.status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__cv_state(r.id)), '~' order by r.id)) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _s254 select 1, 'trừ lương', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_shortfalls s;
  insert into _s254 select 1, 'nghỉ / làm thay', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_covers s;
  insert into _s254 select 1, 'duyệt nghỉ', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.report_id), '')) from public.shift_cover_reviews s;
  insert into _s254 select 1, 'phạt quá hạn', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.pc_penalties s;
  insert into _s254 select 1, 'phiếu ngoài ca', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.fin_entries s;
  insert into _s254 select 1, 'nợ', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_debts s;
  insert into _s254 select 1, 'nhóm thu chi', null, 'tên, loại', md5(coalesce(string_agg((to_jsonb(s) - 'sys_key')::text, '|' order by s.id), '')) from public.fin_categories s;
  t1 := clock_timestamp();
  execute $m254$
-- 254 — TIỀN VÀ LƯƠNG: các lỗi mức Vừa (anh Tiến chốt 02/12/2026). Chạy lại nhiều lần không sao; không sửa dòng tiền / lương nào đang có. Đụng VÙNG KHOÁ 1 và 2, KHÔNG đổi cách tính tiền, giờ công, quyền.
-- 1 ngày có thật · 2 thu nợ gộp gửi lại hỏi lại · 3 hai nhóm lệch tiền tìm theo khoá cố định · 4 chốt tháng chặn khi còn phiếu rút chờ · 5 người lưu sau bị chặn (bản đối soát, nhân sự, nghỉ / làm thay)
-- 6 lưu không đổi gì không mất duyệt · 7 khoản phạt đã quyết · 8 xoá ghi đủ bản cũ · 9 khôi phục khoản Không tính · 10 một người một dòng · 11 phiếu chi đã ghép bị sửa · 12 khiếu nại mới nhất · 13 gỡ dấu Hoàn thành thì mở lại.
-- Hàm chung chỉ vá bằng cách thay chuỗi trên bản đang chạy. Chạy cả tệp trong MỘT giao dịch (một lần gửi).
set local lock_timeout = '3s'; set local statement_timeout = '90s';

create or replace function pg_temp.va254(p_fn text, p_cu text, p_moi text, p_dau text default null, p_args int default null) returns void language plpgsql as $va$
declare d text; o oid; n int;
begin
  select count(*), max(oid) into n, o from pg_proc where proname = p_fn and pronamespace = 'public'::regnamespace and (p_args is null or pronargs = p_args);
  if n <> 1 then raise exception '254: hàm % có % bản', p_fn, n; end if;
  d := pg_get_functiondef(o);
  if position(coalesce(p_dau, p_moi) in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception '254: hàm % có % chỗ "%"', p_fn, n, p_cu; end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ==================== 1 (a2.13) ngày ====================
create or replace function public.app__ngay_ghi(p_d text, p_dau boolean, p_mai boolean) returns void language plpgsql stable set search_path to 'public' as $$
declare ok boolean := false; nay text := to_char(public.vn_now(), 'YYYY-MM-DD');
begin
  if p_d is null or p_d !~ '^\d{4}-\d{2}-\d{2}$' then return; end if;   -- trống / sai mẫu: hàm gốc tự báo
  begin ok := to_char(p_d::date, 'YYYY-MM-DD') = p_d; exception when others then ok := false; end;
  if not ok then raise exception 'Ngày % không có thật. Chọn lại ngày.', substr(p_d, 9, 2) || '/' || substr(p_d, 6, 2) || '/' || left(p_d, 4); end if;
  if p_dau and p_d < public.app__fund_start() then raise exception 'Sổ quỹ bắt đầu từ % nên không ghi ngày trước đó.', to_char(public.app__fund_start()::date, 'DD/MM/YYYY'); end if;
  if not p_mai and p_d > nay then raise exception 'Ngày % chưa tới. Chọn từ hôm nay trở về trước.', to_char(p_d::date, 'DD/MM/YYYY'); end if;
end $$;
-- Sổ thu chi: phiếu ngoài ca. Chốt tháng (app_fin_entry_save gọi thẳng) vẫn ghi được ngày cuối tháng đang chạy và tháng 10 như cũ, chỉ chặn ngày không có thật.
select pg_temp.va254('app_stc_entry_save', $a$  perform public.app__stc_need(br);
$a$, $a$  perform public.app__stc_need(br);
  if p_id is null or (p ->> 'entry_date') is distinct from (old ->> 'entry_date') then perform public.app__ngay_ghi(p ->> 'entry_date', true, false); end if;   -- tệp 254
$a$);
select pg_temp.va254('app_fin_entry_save', $a$  if k not in ('chi', 'thu') then$a$, $a$  if p_id is null or d is distinct from old.entry_date then perform public.app__ngay_ghi(d, false, true); end if;   -- tệp 254
  if k not in ('chi', 'thu') then$a$);
select pg_temp.va254('app_fund_transfer_save', $a$  if d < public.app__fund_start() then$a$, $a$  if p_id is null or d is distinct from old.tdate then perform public.app__ngay_ghi(d, true, false); end if;   -- tệp 254
  if d < public.app__fund_start() then$a$);
select pg_temp.va254('app_ext_entry_save', $a$  if d < public.app__fund_start() then$a$, $a$  if p_id is null or d is distinct from old.entry_date then perform public.app__ngay_ghi(d, true, false); end if;   -- tệp 254
  if d < public.app__fund_start() then$a$);
select pg_temp.va254('app_fund_withdraw_save', $a$  if d < public.app__fund_start() then$a$, $a$  if p_id is null or d is distinct from old.wdate then perform public.app__ngay_ghi(d, true, false); end if;   -- tệp 254
  if d < public.app__fund_start() then$a$);
-- nợ: ngày không đổi khi sửa; nợ cũ không đưa tiền từ quỹ (ghi lại nợ trước 01/11) vẫn ghi được
select pg_temp.va254('app_cn_debt_save', $a$  if fo = 1 and public.app__fin_locked(br, coalesce($a$, $a$  if p_id is null then perform public.app__ngay_ghi(d, fo = 1, false); end if;   -- tệp 254
  if fo = 1 and public.app__fin_locked(br, coalesce($a$);
select pg_temp.va254('app_cn_debt_collect', $a$  if p_amount is null or p_amount <= 0 or p_amount > d.amount then$a$, $a$  perform public.app__ngay_ghi(dt, true, false);   -- tệp 254
  if p_amount is null or p_amount <= 0 or p_amount > d.amount then$a$);

-- ==================== 2 (a2.14) thu nợ gộp gửi lại ====================
select pg_temp.va254('app_cn_collect_many', $a$  select count(distinct branch_id), coalesce(sum(amount), 0) into nb, tot$a$, $a$  perform public.app__thu_gop_kiem(p_ids, p_date, p_kind, p_amount, p_note);   -- tệp 254
  select count(distinct branch_id), coalesce(sum(amount), 0) into nb, tot$a$, null, 5);
create or replace function public.app__thu_gop_kiem(p_ids bigint[], p_date text, p_kind text, p_amount bigint, p_note text) returns void language plpgsql security definer set search_path to 'public' as $$
declare k text; x record; xn boolean := coalesce(current_setting('app.thu_gop_ok', true), '') = '1';
begin
  perform set_config('app.thu_gop_ok', '', true);
  k := md5('thu_gop' || jsonb_build_array((select jsonb_agg(distinct i order by i) from unnest(p_ids) i), p_date, p_kind, p_amount, trim(coalesce(p_note, '')))::text);
  perform pg_advisory_xact_lock(hashtextextended('trung:' || k, 0));   -- hai lệnh song song: lệnh sau chờ lệnh trước xong rồi mới xét
  select * into x from public.phieu_vua_ghi v where v.bang = 'thu_gop' and v.khoa = k and v.at > clock_timestamp() - interval '5 minutes' order by v.at desc limit 1;
  if found and not xn and exists (select 1 from public.shift_debts d where d.id = any(p_ids) and d.closed_at is not null) then   -- đã bỏ thu hết thì thu lại bình thường
    raise exception 'Vừa có phiếu giống lúc %, vẫn ghi?', to_char(x.at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI') using hint = 'trung_phieu'; end if;
  insert into public.phieu_vua_ghi(bang, id, khoa) values ('thu_gop', (select min(i) from unnest(p_ids) i), k) on conflict (bang, id) do update set khoa = excluded.khoa, at = clock_timestamp();
end $$;
create or replace function public.app_cn_collect_many(p_ids bigint[], p_date text, p_kind text, p_amount bigint, p_note text, p_xac_nhan boolean) returns integer language plpgsql security definer set search_path to 'public' as $$
begin
  perform set_config('app.thu_gop_ok', case when coalesce(p_xac_nhan, false) then '1' else '' end, true);
  return public.app_cn_collect_many(p_ids, p_date, p_kind, p_amount, p_note);
end $$;

-- ==================== 3 (a1.10 / a2b.10) hai nhóm của lệch tiền: khoá cố định ====================
alter table public.fin_categories add column if not exists sys_key text;
update public.fin_categories c set sys_key = k.key from (values ('quan_chiu', 'chi', 'Âm tiền – quán chịu'), ('thu_khac', 'thu', 'Thu khác')) k(key, kind, name)
 where c.id = (select min(z.id) from public.fin_categories z where z.kind = k.kind and z.name = k.name) and not exists (select 1 from public.fin_categories z where z.sys_key = k.key);
create unique index if not exists fin_categories_sys_key on public.fin_categories(sys_key);
create or replace function public.app__fin_nhom(p_key text) returns bigint language sql stable security definer set search_path to 'public' as $$
  select coalesce((select id from public.fin_categories where sys_key = p_key),
                  (select id from public.fin_categories where (kind, name) = (case p_key when 'quan_chiu' then 'chi' else 'thu' end, case p_key when 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end) order by id limit 1)) $$;
select pg_temp.va254('app__gap_auto_small', $a$    select id into cat from public.fin_categories where kind = case when k = 'quan_chiu' then 'chi' else 'thu' end
       and name = case when k = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end order by id limit 1;
$a$, $a$    cat := public.app__fin_nhom(k);   -- tệp 254
$a$);
select pg_temp.va254('app_gap_decide', $a$  select id into cat from public.fin_categories where kind = case when p_kind = 'quan_chiu' then 'chi' else 'thu' end
     and name = case when p_kind = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end order by id limit 1;
$a$, $a$  cat := public.app__fin_nhom(p_kind);   -- tệp 254
$a$);
select pg_temp.va254('app_fin_category_save', $a$declare nid bigint;$a$, $a$declare nid bigint; cu text;   -- tệp 254$a$);
select pg_temp.va254('app_fin_category_save', $a$    update public.fin_categories set name = trim(p_name)$a$, $a$    select name into cu from public.fin_categories where id = p_id;
    update public.fin_categories set name = trim(p_name)$a$);
select pg_temp.va254('app_fin_category_save', $a$  return nid;
$a$, $a$  if p_id is not null and cu is distinct from trim(p_name) then perform public.app_log('nhom_thu_chi_doi_ten', 'nhom=' || nid || ' ' || coalesce(cu, '') || ' → ' || trim(p_name)); end if;
  return nid;
$a$);

-- ==================== 4 (a6b.7) chốt tháng: còn phiếu rút quỹ chờ xác nhận ====================
select pg_temp.va254('app__fin_chan', $a$    'thieu_ghi', public.app__ca_thieu_ghi(p_branch, p_month),$a$, $a$    'thieu_ghi', public.app__ca_thieu_ghi(p_branch, p_month),
    'rut_cho', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'date', w.wdate, 'method', w.method, 'amount', w.amount, 'by', public.app__acc_name(w.created_by)) order by w.wdate, w.id) from public.fund_withdrawals w, k where w.branch_id = p_branch and w.status <> 'da_nhan' and w.wdate between k.d0 and k.d1), '[]'),   -- tệp 254$a$);
select pg_temp.va254('app_fin_close', $a$  n := jsonb_array_length(kk -> 'ca_du');$a$, $a$  n := jsonb_array_length(kk -> 'rut_cho');   -- tệp 254
  if n > 0 then raise exception 'Còn % phiếu rút quỹ chờ Chủ xác nhận đã nhận: %. Chủ bấm Đã nhận tiền (hoặc xoá phiếu ghi nhầm) ở Sổ thu chi › Tổng rồi mới chốt tháng.', n,
    (select string_agg('ngày ' || to_char((x ->> 'date')::date, 'DD/MM') || ' ' || case x ->> 'method' when 'tien_mat' then 'tiền mặt ' else 'chuyển khoản ' end || public.app__vnd((x ->> 'amount')::bigint), ', ') from jsonb_array_elements(kk -> 'rut_cho') x); end if;
  n := jsonb_array_length(kk -> 'ca_du');$a$);

-- ==================== 5 (a6.11, a6.12) người lưu sau bị chặn ====================
-- dấu phiên bản: web mới gửi kèm (_ver); không gửi thì chạy như cũ
create or replace function public.app__sua_truoc(p_luc text) returns void language plpgsql set search_path to 'public' as $$
begin raise exception 'Có người vừa sửa lúc % — tải lại trang rồi sửa tiếp.', coalesce(nullif(substr(p_luc, 12, 5), ''), to_char(public.vn_now(), 'HH24:MI')) using hint = 'sua_truoc'; end $$;
create or replace function public.app__recon_ver(p_id bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_object_agg(x.key, md5(x.value::text)) || jsonb_build_object('luc', (select q.updated_at from public.shift_report_recon q where q.report_id = p_id))
    from jsonb_each(public.app__recon_snapshot(p_id) || coalesce((select q.data from public.shift_report_recon q where q.report_id = p_id), '{}')) x $$;
create or replace function public.app__recon_ver_kiem(p_id bigint, p_ver jsonb, p_cu jsonb, p_moi jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if jsonb_typeof(p_ver) is distinct from 'object' then return; end if;
  if exists (select 1 from jsonb_object_keys(p_moi) k where p_ver ->> k is not null and (p_moi -> k) is distinct from (p_cu -> k) and p_ver ->> k <> md5(coalesce((p_cu -> k)::text, ''))) then
    perform public.app__sua_truoc((select q.updated_at from public.shift_report_recon q where q.report_id = p_id)); end if;
end $$;
select pg_temp.va254('app_ca_recon', $a$    'data', d,
$a$, $a$    'data', d, 'ver', public.app__recon_ver(p_id),   -- tệp 254
$a$);
select pg_temp.va254('app_ca_recon_work', $a$return jsonb_build_object('has', false);$a$, $a$return jsonb_build_object('has', false, 'ver', public.app__recon_ver(p_id));$a$);
select pg_temp.va254('app_ca_recon_work', $a$return jsonb_build_object('has', true, $a$, $a$return jsonb_build_object('ver', public.app__recon_ver(p_id), 'has', true, $a$);
select pg_temp.va254('app_ca_recon_save', $a$  perform public.app__ca_validate_exchanges(new->'moves');$a$, $a$  perform public.app__recon_ver_kiem(p_id, coalesce(p -> '_ver', jsonb_build_object('staff', p #> '{staff,0,_ver}')), old, new);   -- tệp 254 (web gửi dấu ở người đầu danh sách)
  perform public.app__ca_validate_exchanges(new->'moves');$a$);
-- 10 (a9b.6): một người chỉ một dòng trong một ca
select pg_temp.va254('app_ca_recon_save', $a$    elsif k = 'staff' then
$a$, $a$    elsif k = 'staff' then
      if p ? 'staff' and (select count(*) <> count(distinct (x ->> 'employee_id')::bigint) from jsonb_array_elements(coalesce(v, '[]')) x) then   -- tệp 254
        raise exception 'Một người bị ghi hai dòng trong ca (%). Bỏ bớt một dòng rồi lưu.', (select string_agg(coalesce(e.code || ' – ' || e.name, '?'), ', ') from (select (x ->> 'employee_id')::bigint i from jsonb_array_elements(v) x group by 1 having count(*) > 1) t left join public.employees e on e.id = t.i); end if;
$a$, 'bị ghi hai dòng trong ca');
select pg_temp.va254('app_cv_doi_lam', $a$perform public.app__luong_chan(r.work_date);$a$, $a$perform public.app__luong_chan(r.work_date);
  for x in select z from jsonb_array_elements(p_ca) z loop   -- tệp 254
    if x #>> '{_ver,staff}' is not null and x #>> '{_ver,staff}' is distinct from public.app__recon_ver((x ->> 'id')::bigint) ->> 'staff' then
      perform public.app__sua_truoc((select q.updated_at from public.shift_report_recon q where q.report_id = (x ->> 'id')::bigint)); end if;
  end loop;$a$);

create or replace function public.app__cv_dong(p_id bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select md5(coalesce(string_agg(t, '~' order by t), '')) from (select concat_ws('|', c.absent_id, '·', c.reason, '·', c.helper_id, '·', c.helper_name, '·', trim_scale(c.hours), c.x2, trim_scale(c.deduct_hours), coalesce(c.fine, 0), '·', c.note) t from public.shift_covers c where c.report_id = p_id) q $$;
create or replace function public.app__cv_ver(p_id bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select public.app__cv_dong(p_id) || coalesce((select case when v.set_at is not null then 's' else '' end || case when v.ok_at is not null then 'o' else '' end from public.shift_cover_reviews v where v.report_id = p_id), '') $$;
-- dấu nằm ở phần tử nào cũng được (khoá _ver); phần tử chỉ có dấu thì bỏ ra
create or replace function public.app__cv_ver_kiem(p_id bigint, p_items jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v text;
begin
  if jsonb_typeof(p_items) = 'object' then v := p_items ->> '_ver';
  elsif jsonb_typeof(p_items) = 'array' then select z ->> '_ver' into v from jsonb_array_elements(p_items) z where jsonb_typeof(z) = 'object' and z ? '_ver' limit 1; end if;
  if v is null then return p_items; end if;
  if v <> public.app__cv_ver(p_id) then perform public.app__sua_truoc((select greatest((select max(greatest(c.created_at, c.resolved_at)) from public.shift_covers c where c.report_id = p_id), (select greatest(r.set_at, r.ok_at) from public.shift_cover_reviews r where r.report_id = p_id)))); end if;
  if jsonb_typeof(p_items) = 'object' then return p_items - '_ver'; end if;
  return coalesce((select jsonb_agg(case when jsonb_typeof(z) = 'object' then z - '_ver' else z end order by o) from jsonb_array_elements(p_items) with ordinality t(z, o) where z is distinct from jsonb_build_object('_ver', v)), '[]');
end $$;
select pg_temp.va254('app_cv_get', $a$'open', public.app__cv_open(r.work_date),$a$, $a$'ver', public.app__cv_ver(p_id), 'open', public.app__cv_open(r.work_date),$a$);
select pg_temp.va254('app_cv_approve', $a$  perform public.app__luong_chan(r.work_date);$a$, $a$  perform public.app__luong_chan(r.work_date);
  p_items := public.app__cv_ver_kiem(p_id, p_items);   -- tệp 254$a$);

-- ==================== 6 (a6b.3) lưu không đổi gì: giữ duyệt ====================
create or replace function public.app__cv_y_nguyen(p_id bigint, p_cu text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.app__cv_dong(p_id) = p_cu and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null) and public.app__cv_state(p_id) = 'da_duyet' $$;
select pg_temp.va254('app_cv_save', $a$x bigint;$a$, $a$x bigint; dcu text;$a$);
select pg_temp.va254('app_cv_save', $a$  perform public.app__cv_write(p_id, p_items);
$a$, $a$  p_items := public.app__cv_ver_kiem(p_id, p_items); dcu := public.app__cv_dong(p_id);   -- tệp 254
  perform public.app__cv_write(p_id, p_items);
  if public.app__cv_y_nguyen(p_id, dcu) then return 'da_duyet'; end if;
$a$);
select pg_temp.va254('app_cv_save_one', $a$its jsonb;$a$, $a$its jsonb; dcu text;$a$);
select pg_temp.va254('app_cv_save_one', $a$  if jsonb_typeof(coalesce(p_item, 'null')) = 'array' then$a$, $a$  p_item := public.app__cv_ver_kiem(p_id, p_item); dcu := public.app__cv_dong(p_id);   -- tệp 254
  if jsonb_typeof(coalesce(p_item, 'null')) = 'array' then$a$);
select pg_temp.va254('app_cv_save_one', $a$  perform public.app__cv_write(p_id, keep || its, true);$a$, $a$  perform public.app__cv_write(p_id, keep || its, true);
  if public.app__cv_y_nguyen(p_id, dcu) then return 'da_duyet'; end if;   -- tệp 254$a$);

-- ==================== 7 (a6.19) khoản phạt đã quyết ====================
select pg_temp.va254('app_pc_penalty_set', $a$  update public.pc_penalties set status = p_status,$a$, $a$  select * into p from public.pc_penalties where id = p_id for update;   -- tệp 254
  if p.id is not null and p.status <> 'cho' and p_status <> 'cho' then
    raise exception 'Khoản này đã được quyết lúc % (%). Tải lại trang; muốn đổi thì bấm Huỷ ở Quá hạn & phạt rồi quyết lại.', coalesce(substr(p.decided_at, 12, 5) || ' ' || to_char(left(p.decided_at, 10)::date, 'DD/MM'), '?'), case p.status when 'phat' then 'phạt ' || public.app__vnd(p.amount) else 'bỏ qua' end; end if;
  update public.pc_penalties set status = p_status,$a$);

-- ==================== 8 (a9b.4 / a2b.5) xoá hẳn: nhật ký đủ bản cũ + lý do ====================
create or replace function public.app__xoa_chu(p_dau text, p_ngay text, p_co_so bigint, p_nhom bigint, p_hinh_thuc text, p_noi_dung text, p_them text) returns text language plpgsql security definer set search_path to 'public' as $$
declare rs text := nullif(trim(coalesce(current_setting('app.xoa_ly_do', true), '')), '');
begin
  perform set_config('app.xoa_ly_do', '', true);
  return p_dau || ' · ngày ' || coalesce(p_ngay, '?') || coalesce(' · cơ sở ' || (select coalesce(b.display_code, b.code) from public.branches b where b.id = p_co_so), '')
    || coalesce(' · nhóm ' || (select c.name from public.fin_categories c where c.id = p_nhom), '') || ' · ' || case p_hinh_thuc when 'chuyen_khoan' then 'chuyển khoản' else 'tiền mặt' end
    || ' · nội dung: ' || coalesce(nullif(p_noi_dung, ''), '(trống)') || coalesce(p_them, '') || ' · lý do xoá: ' || coalesce(rs, '(không ghi)');
end $$;
select pg_temp.va254('app_fund_withdraw_delete', $a$'id=' || p_id || ' ' || w.method || ' ' || w.amount);$a$, $a$public.app__xoa_chu('id=' || p_id || ' ' || w.method || ' ' || w.amount, w.wdate, w.branch_id, null, w.method, w.note, case w.kind when 'cuoi_thang' then ' · rút cuối tháng' else ' · rút giữa tháng' end || ' · người tạo ' || coalesce(public.app__acc_name(w.created_by), '?') || ' ' || w.created_at));$a$, null, 1);
select pg_temp.va254('app_fin_entry_delete', $a$'entry=' || p_id || ' ' || e.kind || ' ' || e.amount);$a$, $a$public.app__xoa_chu('entry=' || p_id || ' ' || e.kind || ' ' || e.amount, e.entry_date, e.branch_id, e.category_id, e.pay_method, e.note, ' · người tạo ' || coalesce(public.app__acc_name(e.created_by), '?') || ' ' || e.created_at));$a$, null, 1);
select pg_temp.va254('app_ext_entry_delete', $a$declare e public.ext_entries;$a$, $a$declare e public.ext_entries; ch text;$a$, null, 1);
select pg_temp.va254('app_ext_entry_delete', $a$  delete from public.ext_entries where id = p_id;$a$, $a$  ch := ' · cách chia: ' || case e.alloc_mode when 'doanh_thu' then 'theo doanh thu' when 'deu' then 'chia đều' when 'mot' then 'một cơ sở ' || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = e.alloc_branch), '?') when 'tu_nhap' then 'tự nhập' else 'kho tổng' end
    || coalesce(' (' || (select string_agg(coalesce(b.display_code, b.code) || ' ' || m.amount, ', ' order by b.sort_order, b.id) from public.ext_alloc_manual m join public.branches b on b.id = m.branch_id where m.entry_id = p_id) || ')', '') || ' · người tạo ' || coalesce(public.app__acc_name(e.created_by), '?') || ' ' || e.created_at;   -- tệp 254
  delete from public.ext_entries where id = p_id;$a$, null, 1);
select pg_temp.va254('app_ext_entry_delete', $a$'entry=' || p_id || ' ' || e.kind || ' ' || e.amount);$a$, $a$public.app__xoa_chu('entry=' || p_id || ' ' || e.kind || ' ' || e.amount, e.entry_date, null, e.category_id, e.pay_method, e.note, ch));$a$, null, 1);
do $$ declare f text; begin
  foreach f in array array['app_fund_withdraw_delete', 'app_fin_entry_delete', 'app_ext_entry_delete'] loop
    execute format('create or replace function public.%I(p_id bigint, p_reason text) returns void language plpgsql security definer set search_path to ''public'' as $f$ begin perform set_config(''app.xoa_ly_do'', coalesce(p_reason, ''''), true); perform public.%I(p_id); end $f$', f, f);
  end loop;
end $$;

-- ==================== 9 (a2b.4) khôi phục khoản Không tính ====================
do $$ declare c text; begin
  c := $a$'amount', abs(m.amount), 'title', m.note, 'cat', (select c.name from public.fin_categories c where c.id = oldcat));$a$;
  perform pg_temp.va254('app_stc_move_save', c, c || $a$
    if m.amount < 0 and oldcat is null then   -- tệp 254: nhớ khoản đang Không tính
      snap_old := snap_old || coalesce((select jsonb_build_object('no_cost', true, 'ly_do', fc.ly_do) from public.fin_move_cats fc where fc.report_id = p_report and fc.mkey = p_mkey and fc.excluded = 1), '{}'); end if;$a$);
end $$;
select pg_temp.va254('app_stc_move_save', $a$  if act <> 'xoa' then
$a$, $a$  if act = 'them' and cat is null and amt < 0 and coalesce((p ->> 'no_cost')::boolean, false) then   -- tệp 254: khôi phục khoản Không tính (phải có lý do, như tệp 240)
    insert into public.fin_move_cats(report_id, mkey, category_id, excluded, by_account, at, checked, checked_by, checked_at, ly_do)
    select p_report, t.mkey, null, 1, a.id, public.vn_now_text(), 1, a.id, public.vn_now_text(), left(coalesce(nullif(trim(p ->> 'ly_do'), ''), rs), 300) from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.ord = n + 1 on conflict do nothing;
  end if;
  if act <> 'xoa' then
$a$);
select pg_temp.va254('app_stc_month', $a$'void_info', jsonb_build_object('action', v.v_action, 'by', v.v_by, 'at', v.v_at, 'reason', v.v_reason))$a$,
  $a$'void_info', jsonb_build_object('action', v.v_action, 'by', v.v_by, 'at', v.v_at, 'reason', v.v_reason))
        || coalesce((select jsonb_build_object('khong_tinh', true, 'khong_tinh_ly_do', q.old ->> 'ly_do') from public.stc_edits q where v.src = 'move' and q.id = substr(v.id, 3)::bigint and (q.old ->> 'no_cost')::boolean), '{}')   -- tệp 254
       $a$, 'khong_tinh_ly_do');

-- ==================== 11 (a6.13) phiếu chi đã ghép trả lương bị sửa ngày sang tháng khác / nội dung / cơ sở ====================
-- nhớ phiếu lúc ghép ở bảng riêng (dòng ghép cũ nhớ theo phiếu hiện tại: kết quả cũ không đổi)
create table if not exists public.cv_tra_tien_goc(id bigint primary key references public.cv_tra_tien(id) on delete cascade, entry_date text not null, branch_id bigint not null, note text not null);
alter table public.cv_tra_tien_goc enable row level security;
revoke all on public.cv_tra_tien_goc from public, anon, authenticated;
insert into public.cv_tra_tien_goc(id, entry_date, branch_id, note)
select t.id, f.entry_date, f.branch_id, trim(coalesce(f.note, '')) from public.cv_tra_tien t join public.fin_entries f on t.mkey = 'so:' || f.id where t.pay_report_id = 0 on conflict (id) do nothing;
create or replace function public.app__tm_goc_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if NEW.pay_report_id = 0 then
    insert into public.cv_tra_tien_goc(id, entry_date, branch_id, note) select NEW.id, f.entry_date, f.branch_id, trim(coalesce(f.note, '')) from public.fin_entries f where NEW.mkey = 'so:' || f.id on conflict (id) do nothing; end if;
  return NEW;
end $$;
drop trigger if exists tm_goc on public.cv_tra_tien;
create trigger tm_goc after insert on public.cv_tra_tien for each row execute function public.app__tm_goc_trg();
create or replace function public.app__tm_khac(p_id bigint, p_date text, p_branch bigint, p_note text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.cv_tra_tien_goc g where g.id = p_id and (left(g.entry_date, 7) <> left(p_date, 7) or g.branch_id <> p_branch or g.note <> trim(coalesce(p_note, '')))) $$;
select pg_temp.va254('app__tm_ct', $a$so.id is not null and so.kind = 'chi' and so.amount = t.pay_amount$a$, $a$so.id is not null and so.kind = 'chi' and so.amount = t.pay_amount and not public.app__tm_khac(t.id, so.entry_date, so.branch_id, so.note)$a$);
select pg_temp.va254('app__tm_phieu', $a$filter (where dd.report_id is not null and t.pay_amount = m.amount)$a$, $a$filter (where dd.report_id is not null and t.pay_amount = m.amount and not (t.pay_report_id = 0 and public.app__tm_khac(t.id, m.work_date, m.branch_id, m.note)))$a$);
select pg_temp.va254('app__tm_phieu', $a$'mat', dd.report_id is null or t.pay_amount <> m.amount)$a$, $a$'mat', dd.report_id is null or t.pay_amount <> m.amount or (t.pay_report_id = 0 and public.app__tm_khac(t.id, m.work_date, m.branch_id, m.note)))$a$);

-- ==================== 12 (a6.18) Yêu cầu duyệt: hiện khiếu nại gửi sau cùng ====================
select pg_temp.va254('app_duyet_cho', $a$coalesce(c.complaint_absent, c.complaint_helper)$a$, $a$case when coalesce(c.complaint_helper_at, '') > coalesce(c.complaint_absent_at, '') then c.complaint_helper else coalesce(c.complaint_absent, c.complaint_helper) end$a$);
select pg_temp.va254('app_duyet_cho', $a$case when c.complaint_absent is not null then c.absent_id else c.helper_id end$a$, $a$case when c.complaint_absent is not null and not coalesce(c.complaint_helper_at, '') > coalesce(c.complaint_absent_at, '') then c.absent_id else c.helper_id end$a$);

-- ==================== 13 (a3b.3) file Fabi gỡ dấu Hoàn thành thì ca về Mở lại ====================
select pg_temp.va254('app__stc_fabi_tick', $a$    perform public.app__stc_undone_sys(rid);$a$, $a$    if exists (select 1 from public.stc_ca_done d where d.report_id = rid) then perform set_config('app.fabi_go_' || rid, '1', true); end if;   -- tệp 254
    perform public.app__stc_undone_sys(rid);$a$);
select pg_temp.va254('app__fabi_apply', $a$  perform public.app__ca_gio_fabi(r.id);$a$, $a$  if jsonb_array_length(v_fixed) = 0 and current_setting('app.fabi_go_' || r.id, true) = '1' and not public.app__fin_locked(r.branch_id, r.work_date) then   -- tệp 254: dấu Hoàn thành vừa bị gỡ
    update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = r.id and recon_status = 'hoan_thanh';
    if found then insert into public.shift_recon_log(report_id, action, reason, by_account) values (r.id, 'mo_lai_doi_soat', 'File Fabi tải lại khác lần trước (hoá đơn sửa / xoá) — xem lại rồi Hoàn thành lại', acc);
      perform public.app__notify_doi_soat('File Fabi tải lại khác lần trước', public.app__ca_title(r) || ': hoá đơn sửa / xoá đã đổi — ca đã MỞ LẠI đối soát.', '/quan-ly/doi-soat/ca?id=' || r.id); end if;
  end if;
  perform set_config('app.fabi_go_' || r.id, '', true);
  perform public.app__ca_gio_fabi(r.id);$a$, 'dấu Hoàn thành vừa bị gỡ');

-- ---------- quyền gọi ----------
do $$ declare o record; begin
  for o in select p.oid::regprocedure::text s, p.proname n from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'app__ngay_ghi', 'app__thu_gop_kiem', 'app_cn_collect_many', 'app__fin_nhom', 'app__sua_truoc', 'app__recon_ver', 'app__recon_ver_kiem', 'app__cv_dong', 'app__cv_ver', 'app__cv_ver_kiem', 'app__cv_y_nguyen',
    'app__xoa_chu', 'app_fund_withdraw_delete', 'app_fin_entry_delete', 'app_ext_entry_delete', 'app__tm_goc_trg', 'app__tm_khac') loop
    execute 'revoke execute on function ' || o.s || ' from public, anon, authenticated';
    if o.n not like 'app\_\_%' then execute 'grant execute on function ' || o.s || ' to authenticated'; end if;
  end loop;
end $$;

insert into public.app_migrations(file) values ('254_tien_luong_muc_vua.sql') on conflict (file) do nothing;

  $m254$;
  t2 := clock_timestamp();
  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
    for b in select id, coalesce(display_code, code) ma, status from public.branches order by id loop
      f := public.app__fin_full(b.id, m); j := null;
      if m >= left(public.app__fund_start(), 7) and b.status = 'Đang hoạt động' then j := public.app_stc_month(b.id, m); end if;
      insert into _s254 values (2, b.ma, m, 'lãi + chi phí (totals)', md5((f -> 'totals')::text)), (2, b.ma, m, 'phải rút (recon)', md5((f -> 'recon')::text)),
        (2, b.ma, m, 'doanh thu + đếm ca', md5((f -> 'revenue')::text)),
        (2, b.ma, m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' ' || public.app__fund_balance(b.id, 'chuyen_khoan', c)),
        (2, b.ma, m, 'lệch từng ca', (select md5(coalesce(string_agg(g::text, '|' order by g.report_id, g.item), '')) from public.app__gap_rows(b.id, m || '-01', c) g)),
        (2, b.ma, m, 'sổ thu chi (không kể thứ tự)', md5(coalesce((select string_agg(k || '=' || case when jsonb_typeof(v) = 'array' then (select coalesce(string_agg(z::text, '|' order by z::text), '') from jsonb_array_elements(v) z) else v::text end, '~' order by k) from jsonb_each(j) e(k, v)), '')));
    end loop;
    insert into _s254 select 2, 'bảng công', m, 'giờ, ca, x2, trừ, phạt, tiền mặt', md5((select coalesce(string_agg(x::text, '|' order by x::text), '') from jsonb_array_elements(public.app_bang_cong(m) -> 'rows') x));
    insert into _s254 select 2, 'trả tiền mặt', m, 'từng dòng ghép', md5(coalesce(string_agg(to_jsonb(q)::text, '|' order by to_jsonb(q)::text), '')) from public.app__tm_ct(m || '-01', c) q;
  end loop;
  insert into _s254 select 2, 'ca', null, 'trạng thái', md5(string_agg(concat_ws('|', r.id, r.recon_status, r.status, exists (select 1 from public.stc_ca_done d where d.report_id = r.id), public.app__cv_state(r.id)), '~' order by r.id)) from public.shift_reports r where r.work_date >= '2026-10-01';
  insert into _s254 select 2, 'trừ lương', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_shortfalls s;
  insert into _s254 select 2, 'nghỉ / làm thay', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_covers s;
  insert into _s254 select 2, 'duyệt nghỉ', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.report_id), '')) from public.shift_cover_reviews s;
  insert into _s254 select 2, 'phạt quá hạn', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.pc_penalties s;
  insert into _s254 select 2, 'phiếu ngoài ca', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.fin_entries s;
  insert into _s254 select 2, 'nợ', null, 'mọi dòng', md5(coalesce(string_agg(to_jsonb(s)::text, '|' order by s.id), '')) from public.shift_debts s;
  insert into _s254 select 2, 'nhóm thu chi', null, 'tên, loại', md5(coalesce(string_agg((to_jsonb(s) - 'sys_key')::text, '|' order by s.id), '')) from public.fin_categories s;
  select count(*), string_agg(coalesce(a.noi, b2.noi) || ' ' || coalesce(a.thang, b2.thang, '') || ' ' || coalesce(a.muc, b2.muc), '; ') into n, kq
    from (select * from _s254 where lan = 1) a full join (select * from _s254 where lan = 2) b2 on b2.noi = a.noi and b2.muc = a.muc and b2.thang is not distinct from a.thang where a.so is distinct from b2.so;
  select count(*) into tong from _s254 where lan = 1;
  dem := 'nhóm có khoá ' || (select count(*) from public.fin_categories where sys_key is not null) || '/2'
    || ' · phiếu rút chờ: ' || coalesce((select string_agg(t || ' ' || c2, ', ') from (select left(wdate, 7) t, count(*) c2 from public.fund_withdrawals where status <> 'da_nhan' group by 1 order by 1) q), 'không')
    || ' · ngày chưa tới: phiếu ngoài ca ' || (select count(*) from public.fin_entries where entry_date > to_char(public.vn_now(), 'YYYY-MM-DD')) || ', chuyển quỹ ' || (select count(*) from public.fund_transfers where tdate > to_char(public.vn_now(), 'YYYY-MM-DD')) || ', quỹ ngoài ' || (select count(*) from public.ext_entries where entry_date > to_char(public.vn_now(), 'YYYY-MM-DD'))
    || ' · một người hai dòng: ' || (select count(*) from public.shift_report_recon q where (select count(*) <> count(distinct x ->> 'employee_id') from jsonb_array_elements(case when jsonb_typeof(q.data -> 'staff') = 'array' then q.data -> 'staff' else '[]' end) x))
    || ' · dòng ghép nhớ phiếu ' || (select count(*) from public.cv_tra_tien_goc) || '/' || (select count(*) from public.cv_tra_tien where pay_report_id = 0)
    || ' · anon gọi được hàm mới: ' || (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_cn_collect_many', 'app_fin_entry_delete', 'app_ext_entry_delete', 'app_fund_withdraw_delete', 'app__cv_ver', 'app__recon_ver', 'app__fin_nhom') and has_function_privilege('anon', p.oid, 'execute'));
  raise exception 'REPORT>> %/% số so không đổi; ĐỔI %: % || % || chụp trước %s, nạp %s, chụp sau %s', tong - n, tong, n, coalesce(kq, 'không'), dem, round(extract(epoch from t1 - t0)::numeric, 1), round(extract(epoch from t2 - t1)::numeric, 1), round(extract(epoch from clock_timestamp() - t2)::numeric, 1);
end $thu254$;
