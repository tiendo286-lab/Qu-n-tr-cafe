-- CHẠY THỬ tệp 238 trên máy chủ thật: nạp nguyên tệp rồi so lệch / xử lý / chi phí / lãi / tồn từng cơ sở và bảng công trước – sau, đếm dữ liệu đang sai (mã ca + số tiền, không tên người).
-- Khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC hết. Sinh từ supabase/238_tru_luong_phan_2.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca (trong lúc chạy, vài bảng ca bị giữ khoá).
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $t238$
declare j jsonb; f jsonb; m text; c text; u text; b record; t0 timestamptz := clock_timestamp(); t1 timestamptz; t2 timestamptz; n int; tong int; kq text; am text; s1 text; s2 text; s3 text; n1 int; n2 int; n3 int;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so238(lan int, noi text, muc text, so text) on commit drop;

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
      f := public.app__fin_full(b.id, m);
      insert into _so238 values
        (1, b.ma || ' ' || m, 'lệch + xử lý từng ca', (select count(*) || ' dòng · lệch ' || coalesce(sum(g.lech), 0) || ' · trừ lương ' || coalesce(sum(g.tl), 0) || ' · quyết định ' || coalesce(sum(g.dcs), 0) || ' · ghép ' || coalesce(sum(g.mt), 0) || ' · còn ' || coalesce(sum(g.remain), 0) || ' · ' || coalesce(left(md5(string_agg(g::text, '|' order by g.report_id, g.item)), 8), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (1, b.ma || ' ' || m, 'chi phí + lãi', coalesce(f #>> '{totals,chi}', f ->> 'chi', '-') || ' · ' || coalesce(f #>> '{totals,profit}', f ->> 'profit', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (1, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c));
    end loop;
    j := public.app_bang_cong(m);
    insert into _so238 select 1, m, 'bảng công mã ' || (r ->> 'employee_id'), left(md5((r - 'tru_am' - 'am')::text), 8) from jsonb_array_elements(j -> 'rows') r where (r ->> $q$hours$q$)::numeric <> 0 or (r ->> $q$shifts$q$)::int <> 0 or (r ->> $q$absent$q$)::int <> 0;
  end loop;
  t1 := clock_timestamp();
  execute $m238$
-- 238 — TRỪ LƯƠNG VÀ CHÊNH LỆCH CA, PHẦN 2 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao, không đổi dữ liệu đang có. Đụng VÙNG KHOÁ 1 (tiền đối soát) + 2 (lương).
-- N1   Ca đã xử lý chênh lệch (trừ lương / quán chịu / thu khác / ghép / đang đề nghị) thì không lưu được thao tác nào làm đổi số lệch của ca đó, kể cả thao tác ở ca khác.
--      Cách làm: trước mỗi lần ghi chụp số lệch của ca bị ảnh hưởng (trigger a0_gap238), lúc lưu xong tính lại (trigger hoãn z_gap238); khác thì từ chối cả lượt lưu.
--      Số của ca = phần tự lệch (không gồm lệch giao ca chưa chọn ca chịu) → nhân viên ca sau gửi phiếu không bị kẹt.
-- C4 tổng trừ ≤ số thiếu, người trong ca · C5 mở lại phiếu · C8 lệch giao ca chưa chọn ca chịu · C13 duyệt ghép · câu 2 không nộp bù · 2b cột Trừ âm tiền · 8.1 người được tích · khoá lương tệp 237.

-- số lệch phần ca tự chịu
create or replace function public.app__gap238_tien(p_report bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare m jsonb := public.app__ca_money(p_report); hg bigint := coalesce((m ->> 'handover_gap')::bigint, 0);
begin
  if m is null then return null; end if;
  if hg <> 0 and exists (select 1 from public.stc_open_blame b join public.shift_reports n on n.id = b.report_id join public.shift_reports r on r.id = p_report
                          where n.branch_id = r.branch_id and n.work_date = r.work_date and n.shift = public.app__ca_next_shift(r.shift)) then hg := 0; end if;   -- đã chọn ca chịu (kiểu cũ): giữ trong số của ca
  return jsonb_build_object('tien_mat', (m ->> 'tm_left')::bigint - hg, 'chuyen_khoan', (m ->> 'ck_left')::bigint);
end $$;
-- các phần đã xử lý (không kể phiếu lệch nhỏ web tự tạo)
create or replace function public.app__gap238_xl(p_report bigint) returns table(item text, cach text, so bigint) language sql stable security definer set search_path to 'public' as $$
  select s.item, 'tl', sum(s.amount)::bigint from public.shift_shortfalls s where s.report_id = p_report and s.item in ('tien_mat', 'chuyen_khoan') and s.status <> 'huy' group by 1
  union all select g.item, g.kind, sum(g.amount)::bigint from public.gap_decisions g where g.report_id = p_report and not coalesce(g.auto, false) group by 1, 2
  union all select q.item, 'cho_qc', sum(q.amount)::bigint from public.stc_gap_requests q where q.report_id = p_report and q.status = 'cho_duyet' group by 1
  union all select m.item, m.status, sum(m.amount)::bigint from public.gap_matches m where (m.short_report = p_report or m.over_report = p_report) and m.status in ('da_duyet', 'cho_duyet') group by 1, 2
$$;
create or replace function public.app__gap238_loi(p_report bigint, p_item text) returns text language plpgsql stable security definer set search_path to 'public' as $$
declare r public.shift_reports; a public.accounts; xem boolean := false; t text;
begin
  select * into r from public.shift_reports where id = p_report;
  begin a := public.app_account(); xem := a.id is not null and public.app__gap_role(r.branch_id) is not null and coalesce(public.app__ca_auto_ok(a, r.branch_id), false); exception when others then xem := false; end;
  if xem then   -- cách + số tiền: chỉ người được xử lý chênh lệch của cơ sở
    select string_agg(case z.cach when 'tl' then 'đã trừ lương ' when 'quan_chiu' then 'đã cho quán chịu ' when 'thu_khac' then 'đã ghi thu khác ' when 'treo' then 'đã xử lý khoản treo ' when 'cho_qc' then 'đang đề nghị quán chịu ' when 'da_duyet' then 'đã ghép với ca khác ' else 'đang đề nghị ghép ' end || public.app__vnd(z.so), ', ')
      into t from public.app__gap238_xl(p_report) z where p_item is null or z.item = p_item;
  end if;
  return 'Ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') || ' ' || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = r.branch_id), '') || ' '
    || coalesce(t, 'đã xử lý chênh lệch') || ' — quản lý Huỷ xử lý trước rồi sửa.';
end $$;
-- chụp số lệch trước khi ghi. Khoá nhẹ dòng phiếu: chờ người đang bấm xử lý xong rồi mới ghi (không chờ nhau giữa các lượt chốt ca)
create or replace function public.app__gap238_chup(p_ids bigint[]) returns void language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb; i bigint; n jsonb; x jsonb;
begin
  if not exists (select 1 from unnest(p_ids) u where u is not null and not j ? u::text) then return; end if;
  for i in select r.id from public.shift_reports r where r.id in (select u from unnest(p_ids) u where u is not null and not j ? u::text) order by r.id for key share loop
    n := null; x := null;
    if exists (select 1 from public.app__gap238_xl(i)) or exists (select 1 from public.stc_ca_done d where d.report_id = i) then
      n := public.app__gap238_tien(i); select jsonb_object_agg(z.item, true) into x from public.app__gap238_xl(i) z;
    end if;
    j := j || jsonb_build_object(i::text, jsonb_build_object('n', n, 'x', coalesce(x, '{}'::jsonb), 't', (select jsonb_object_agg(z.item, public.app__gap238_loi(i, z.item)) from (select distinct item from public.app__gap238_xl(i)) z)));
  end loop;
  perform set_config('app.gap238', j::text, true);
end $$;
create or replace function public.app__gap238_kiem() returns void language plpgsql security definer set search_path to 'public' as $$
declare j jsonb := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb; k text; v jsonb; n jsonb; it text;
begin
  if j = '{}'::jsonb then return; end if;
  perform set_config('app.gap238', '', true);
  for k, v in select * from jsonb_each(j) loop
    continue when v -> 'n' is null or jsonb_typeof(v -> 'n') <> 'object';
    n := public.app__gap238_tien(k::bigint);
    continue when n is not distinct from v -> 'n';
    for it in select jsonb_object_keys(v -> 'x') loop
      if n -> it is distinct from v -> 'n' -> it then raise exception '%', v -> 't' ->> it using hint = 'gap238'; end if;
    end loop;
    -- ca đã Hoàn thành, số đổi: phiếu lệch nhỏ web tự tạo tính lại theo số mới
    if exists (select 1 from public.stc_ca_done d where d.report_id = k::bigint) then
      begin
        perform public.app__gap_auto_clear(k::bigint);
        perform public.app__gap_auto_small(k::bigint, (select d.by_account from public.stc_ca_done d where d.report_id = k::bigint));
      exception when others then
        begin perform public.app_log('lech_nho_loi', 'report=' || k || ' tinh lai: ' || sqlerrm); exception when others then null; end;
      end;
    end if;
  end loop;
end $$;
create or replace function public.app__gap238_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; ids bigint[]; z jsonb;
begin
  if TG_TABLE_NAME = 'shift_reports' then
    if TG_OP = 'UPDATE' and (o ->> 'branch_id', o ->> 'work_date', o ->> 'shift', o ->> 'status', o ->> 'cash_mode', o ->> 'ql_counted', o ->> 'cash_counted', o ->> 'opening_cash', o ->> 'pos_cash', o ->> 'pos_transfer', o ->> 'reported_transfer', o ->> 'total_revenue', o ->> 'ipos_opening', o ->> 'pos_debt')
       is not distinct from (n ->> 'branch_id', n ->> 'work_date', n ->> 'shift', n ->> 'status', n ->> 'cash_mode', n ->> 'ql_counted', n ->> 'cash_counted', n ->> 'opening_cash', n ->> 'pos_cash', n ->> 'pos_transfer', n ->> 'reported_transfer', n ->> 'total_revenue', n ->> 'ipos_opening', n ->> 'pos_debt') then return NEW; end if;
    ids := array[(o ->> 'id')::bigint, (n ->> 'id')::bigint];
    select ids || array_agg(p.id) into ids from jsonb_array_elements(jsonb_build_array(o, n)) e(v) join public.shift_reports p on p.branch_id = (v ->> 'branch_id')::bigint and p.work_date = v ->> 'work_date' and p.shift = public.app__ca_prev_shift(v ->> 'shift');
  else
    if TG_OP = 'UPDATE' and o = n then return NEW; end if;
    foreach z in array array[o, n] loop
      continue when z is null;
      ids := ids || array[(z ->> 'report_id')::bigint, (z ->> 'closed_report_id')::bigint, (z ->> 'origin_report_id')::bigint, (z ->> 'arrived_report_id')::bigint, (z ->> 'prev_report')::bigint];
      if TG_TABLE_NAME = 'fabi_shifts' and z ->> 'report_id' is null then
        ids := ids || array(select r.id from public.shift_reports r where r.branch_id = (z ->> 'branch_id')::bigint and r.work_date = z ->> 'work_date' and r.shift = z ->> 'shift'); end if;
    end loop;
    if TG_TABLE_NAME in ('shift_report_recon', 'stc_open_blame') then   -- tiền mở ca của ca này đụng số của ca liền trước
      ids := ids || array(select p.id from public.shift_reports r join public.shift_reports p on p.branch_id = r.branch_id and p.work_date = r.work_date and p.shift = public.app__ca_prev_shift(r.shift) where r.id = any(ids)); end if;
  end if;
  perform public.app__gap238_chup(ids);
  if TG_OP = 'DELETE' then return OLD; end if; return NEW;
end $$;
create or replace function public.app__gap238_kiem_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin perform public.app__gap238_kiem(); return null; end $$;
do $$ declare t text; begin
  foreach t in array array['shift_reports', 'shift_report_recon', 'shift_report_moves', 'shift_report_staff', 'shift_debts', 'bank_account_balances', 'bank_late_receipts', 'fabi_shifts', 'stc_open_blame'] loop
    if not exists (select 1 from pg_trigger where tgrelid = ('public.' || t)::regclass and tgname = 'a0_gap238') then
      execute format('create trigger a0_gap238 before insert or update or delete on public.%I for each row execute function public.app__gap238_trg()', t);
      execute format('create constraint trigger z_gap238 after insert or update or delete on public.%I deferrable initially deferred for each row execute function public.app__gap238_kiem_trg()', t);
    end if;
  end loop;
end $$;

-- còn được xử lý bao nhiêu. p_tl: trừ cả phần đã trừ lương · p_bo_tl: bỏ qua phiếu trừ lương đang sửa · p_thay: khoản trừ mặc định sắp được thay · p_bo_ghep: bỏ qua đề nghị ghép đang duyệt
create or replace function public.app__gap_con(p_report bigint, p_item text, p_kind text, p_tl boolean, p_bo_tl bigint, p_thay boolean default false, p_bo_ghep bigint default null) returns bigint
 language plpgsql stable security definer set search_path to 'public' as $$
declare v bigint; dung bigint;
begin
  if not exists (select 1 from public.shift_reports r where r.id = p_report and r.status = 'hoan_thanh') then return 0; end if;
  v := (public.app__gap238_tien(p_report) ->> p_item)::bigint;
  if v is null or (p_kind = 'thieu') <> (v < 0) or v = 0 then return 0; end if;
  if abs(v) <= 5000 and not exists (select 1 from public.gap_decisions g where g.report_id = p_report and g.item = p_item) and p_bo_tl is null and not p_thay then return 0; end if;   -- lệch nhỏ: web tự tạo phiếu lúc Hoàn thành
  dung := coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = p_item), 0)
    + coalesce((select sum(m.amount) from public.gap_matches m where m.item = p_item and m.status in ('da_duyet', 'cho_duyet') and m.id is distinct from p_bo_ghep and ((v < 0 and m.short_report = p_report) or (v > 0 and m.over_report = p_report))), 0)
    + coalesce((select sum(q.amount) from public.stc_gap_requests q where q.report_id = p_report and q.item = p_item and q.status = 'cho_duyet'), 0);
  if v < 0 then
    dung := dung + coalesce((select sum(d.amount) from public.shift_debts d where d.gap_report = p_report and d.gap_item = p_item and d.closed_at is not null), 0);
    if p_tl then dung := dung + coalesce((select sum(s.amount) from public.shift_shortfalls s where s.report_id = p_report and s.item = p_item and s.status <> 'huy' and s.id is distinct from p_bo_tl), 0); end if;
  end if;
  return greatest(abs(v) - dung, 0);
end $$;
create or replace function public.app__gap_nguoi(p_report bigint, p_emp bigint) returns void language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from jsonb_array_elements(public.app__ca_staff(p_report)) s where (s ->> 'employee_id')::bigint = p_emp and coalesce((s ->> 'worked')::boolean, true)) then
    raise exception 'Người chịu khoản thiếu phải là người làm ca này.'; end if;
end $$;
-- đã xử lý NHIỀU HƠN số lệch (dữ liệu cũ, trước tệp này)
create or replace function public.app__gap238_du(p_report bigint) returns table(item text, lech bigint, done bigint) language sql stable security definer set search_path to 'public' as $$
  with v as (select i.item, coalesce((t.j ->> i.item)::bigint, 0) lech from (select public.app__gap238_tien(p_report) j) t cross join (values ('tien_mat'), ('chuyen_khoan')) i(item)
              where exists (select 1 from public.app__gap238_xl(p_report) z where z.item = i.item)),
  w as (select v.item, v.lech,
      coalesce((select sum(s.amount) from public.shift_shortfalls s where s.report_id = p_report and s.item = v.item and s.status <> 'huy'), 0)
      + coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = v.item and not coalesce(g.auto, false) and (g.kind = 'quan_chiu' or (g.kind = 'treo' and v.lech <= 0))), 0)
      + coalesce((select sum(m.amount) from public.gap_matches m where m.short_report = p_report and m.item = v.item and m.status in ('da_duyet', 'cho_duyet')), 0)
      + coalesce((select sum(q.amount) from public.stc_gap_requests q where q.report_id = p_report and q.item = v.item and q.status = 'cho_duyet'), 0) thieu,
      coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = v.item and not coalesce(g.auto, false) and (g.kind = 'thu_khac' or (g.kind = 'treo' and v.lech > 0))), 0)
      + coalesce((select sum(m.amount) from public.gap_matches m where m.over_report = p_report and m.item = v.item and m.status in ('da_duyet', 'cho_duyet')), 0) du from v)
  select w.item, w.lech, (w.thieu + w.du)::bigint from w where w.thieu > greatest(-w.lech, 0) or w.du > greatest(w.lech, 0)
$$;
create or replace function public.app__gap238_du_txt(p_report bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select string_agg(public.app__ca_item_label(d.item) || ': đã xử lý ' || public.app__vnd(d.done) || ' nhưng số lệch nay là ' || public.app__vnd(d.lech) || ' — bấm Huỷ ở dòng Chênh lệch rồi xử lý lại theo số mới', ' · ') from public.app__gap238_du(p_report) d
$$;
create or replace function public.app__gap238_du_thang(p_branch bigint, p_f text, p_t text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with c as (select r.id, r.work_date, r.shift from public.shift_reports r where r.branch_id = p_branch and r.status = 'hoan_thanh' and r.work_date between p_f and p_t
      and (exists (select 1 from public.shift_shortfalls s where s.report_id = r.id and s.status <> 'huy') or exists (select 1 from public.gap_decisions g where g.report_id = r.id) or exists (select 1 from public.gap_matches m where m.short_report = r.id or m.over_report = r.id) or exists (select 1 from public.stc_gap_requests q where q.report_id = r.id)))
  select coalesce(jsonb_agg(jsonb_build_object('ca_id', c.id, 'date', c.work_date, 'shift', c.shift, 'pm', case d.item when 'tien_mat' then 'tm' else 'ck' end, 'item', d.item, 'lech', d.lech, 'done', d.done,
      'tl', (select jsonb_agg(jsonb_build_object('id', s.id, 'name', e.name, 'amount', s.amount, 'status', s.status) order by s.id) from public.shift_shortfalls s left join public.employees e on e.id = s.employee_id where s.report_id = c.id and s.item = d.item and s.status <> 'huy'),
      'decisions', (select jsonb_agg(jsonb_build_object('id', g.id, 'kind', g.kind, 'amount', g.amount) order by g.id) from public.gap_decisions g where g.report_id = c.id and g.item = d.item and not coalesce(g.auto, false)),
      'matches', (select jsonb_agg(jsonb_build_object('id', m.id, 'amount', m.amount, 'status', m.status, 'with', (select 'ca ' || o.shift || ' ' || to_char(o.work_date::date, 'DD/MM') from public.shift_reports o where o.id = case when m.short_report = c.id then m.over_report else m.short_report end)) order by m.id) from public.gap_matches m where m.item = d.item and (m.short_report = c.id or m.over_report = c.id)),
      'qc_wait', (select jsonb_agg(jsonb_build_object('id', q.id, 'amount', q.amount, 'by', public.app__acc_name(q.created_by)) order by q.id) from public.stc_gap_requests q where q.report_id = c.id and q.item = d.item and q.status = 'cho_duyet')) order by c.work_date, c.id, d.item), '[]'::jsonb)
    from c cross join lateral public.app__gap238_du(c.id) d
$$;
create or replace function public.app__stc_gap_undo_need(p_report bigint) returns void language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); r public.shift_reports;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or public.app__gap_role(r.branch_id) is null then raise exception 'Bạn không được xử lý lệch tiền của cơ sở này.'; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT nên không xử lý được.'; end if;
  if public.app__stc_final(p_report) and coalesce(current_setting('app.stc_treo', true), '') not like p_report::text || ':%' then
    raise exception 'Ca % % đã CHỐT CA (khoá vĩnh viễn) nên không xử lý lệch được.', r.shift, to_char(r.work_date::date, 'DD/MM'); end if;
end $$;
-- khoá lương (tệp 237): phiếu trừ lương của tháng đã khoá không tạo / sửa / huỷ được; nhân viên xem, giải trình vẫn được
create or replace function public.app__luong_khoa_am_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; x text;
begin
  if TG_OP = 'UPDATE' and o - 'seen_at' - 'reply' - 'reply_at' = n - 'seen_at' - 'reply' - 'reply_at' then return NEW; end if;
  foreach x in array array[o ->> 'report_id', n ->> 'report_id'] loop
    if x is not null then perform public.app__luong_chan((select r.work_date from public.shift_reports r where r.id = x::bigint)); end if;
  end loop;
  if TG_OP = 'DELETE' then return OLD; end if; return NEW;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.shift_shortfalls'::regclass and tgname = 'a_luong_khoa') then
    create trigger a_luong_khoa before insert or update or delete on public.shift_shortfalls for each row execute function public.app__luong_khoa_am_trg(); end if;
end $$;
revoke all on function public.app__gap238_tien(bigint), public.app__gap238_xl(bigint), public.app__gap238_loi(bigint, text), public.app__gap238_chup(bigint[]), public.app__gap238_kiem(), public.app__gap238_trg(), public.app__gap238_kiem_trg(),
  public.app__gap_con(bigint, text, text, boolean, bigint, boolean, bigint), public.app__gap_nguoi(bigint, bigint), public.app__gap238_du(bigint), public.app__gap238_du_txt(bigint), public.app__gap238_du_thang(bigint, text, text),
  public.app__stc_gap_undo_need(bigint), public.app__luong_khoa_am_trg() from public, anon, authenticated;

-- ===== Các hàm đang chạy, vá thêm (lấy nguyên bản bằng pg_get_functiondef) =====
create or replace function public.app__stc_gap_avail(p_report bigint, p_item text, p_kind text) returns bigint language sql stable security definer set search_path to 'public' as $$
  select public.app__gap_con(p_report, p_item, p_kind, true, null)
$$;

CREATE OR REPLACE FUNCTION public.app_stc_gap_tl(p_report bigint, p_item text, p_people jsonb, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tot bigint;
begin
  perform 1 from public.shift_reports where id = p_report for update;   -- tệp 238: hai người bấm cùng lúc
  perform public.app__stc_gap_need(p_report); perform public.app__stc_reason(p_reason);
  select coalesce(sum((x ->> 'amount')::bigint), 0) into tot from jsonb_array_elements(coalesce(p_people, '[]'::jsonb)) x;
  if tot > public.app__stc_gap_avail(p_report, p_item, 'thieu') then
    raise exception 'Tổng trừ lương lớn hơn phần còn chờ xử lý (%).', public.app__vnd(public.app__stc_gap_avail(p_report, p_item, 'thieu'));
  end if;
  perform public.app_gap_tl(p_report, p_item, p_people, p_reason);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_gap_thu(p_report bigint, p_item text, p_amount bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform 1 from public.shift_reports where id = p_report for update;   -- tệp 238: hai người bấm cùng lúc
  perform public.app__stc_gap_need(p_report);
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if p_amount > public.app__stc_gap_avail(p_report, p_item, 'du') then raise exception 'Chỉ còn % chờ xử lý.', public.app__vnd(public.app__stc_gap_avail(p_report, p_item, 'du')); end if;
  perform public.app_gap_decide(p_report, p_item, 'thu_khac', p_amount, public.app__stc_reason(p_reason));
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_gap_qc(p_report bigint, p_item text, p_amount bigint, p_reason text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); rs text := public.app__stc_reason(p_reason);
begin
  perform 1 from public.shift_reports where id = p_report for update;   -- tệp 238: hai người bấm cùng lúc
  perform public.app__stc_gap_need(p_report);
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if p_amount > public.app__stc_gap_avail(p_report, p_item, 'thieu') then raise exception 'Chỉ còn % chờ xử lý.', public.app__vnd(public.app__stc_gap_avail(p_report, p_item, 'thieu')); end if;
  if a.system_role = 'chu' then perform public.app_gap_decide(p_report, p_item, 'quan_chiu', p_amount, rs); return 'ok'; end if;
  insert into public.stc_gap_requests(report_id, item, kind, amount, reason, created_by) values (p_report, p_item, 'qc', p_amount, rs, a.id);
  perform public.app_log('stc_quan_chiu_cho_duyet', 'report=' || p_report || ' ' || p_item || ' ' || p_amount);
  return 'cho_duyet';
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_gap_match(p_short bigint, p_over bigint, p_item text, p_amount bigint, p_reason text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); rs public.shift_reports; ro public.shift_reports; why text := public.app__stc_reason(p_reason);
begin
  perform 1 from public.shift_reports where id in (p_short, p_over) order by id for update;   -- tệp 238
  rs := public.app__stc_gap_need(p_short); ro := public.app__stc_gap_need(p_over);
  if rs.branch_id <> ro.branch_id then raise exception 'Chỉ ghép ca cùng cơ sở.'; end if;
  if abs(rs.work_date::date - ro.work_date::date) > 3 then raise exception 'Chỉ ghép ca cách nhau tối đa 3 ngày.'; end if;
  if exists (select 1 from public.shift_shortfalls s where s.report_id = p_short and s.item = p_item and s.status <> 'huy') then
    raise exception 'Đã tạo phiếu trừ tiền — huỷ phiếu trừ tiền trước khi ghép.';
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền ghép lớn hơn 0.'; end if;
  if p_amount > public.app__stc_gap_avail(p_short, p_item, 'thieu') then raise exception 'Ca thiếu chỉ còn % để ghép.', public.app__vnd(public.app__stc_gap_avail(p_short, p_item, 'thieu')); end if;
  if p_amount > public.app__stc_gap_avail(p_over, p_item, 'du') then raise exception 'Ca dư chỉ còn % để ghép.', public.app__vnd(public.app__stc_gap_avail(p_over, p_item, 'du')); end if;
  if a.system_role = 'chu' then perform public.app_gap_match(p_short, p_over, p_item, p_amount, why); return 'ok'; end if;
  insert into public.gap_matches(branch_id, item, short_report, over_report, amount, reason, status, created_by)
  values (rs.branch_id, p_item, p_short, p_over, p_amount, why, 'cho_duyet', a.id);
  perform public.app_log('stc_ghep_cho_duyet', p_item || ' ' || p_amount || ' ' || p_short || '<-' || p_over);
  return 'cho_duyet';
end $function$
;

CREATE OR REPLACE FUNCTION public.app_gap_tl(p_report bigint, p_item text, p_people jsonb, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; g record; x jsonb; tot bigint := 0; why text := nullif(trim(coalesce(p_reason, '')), ''); emps bigint[] := '{}'; e bigint; ea bigint;
begin
  select * into r from public.shift_reports where id = p_report for update;   -- tệp 213: chặn bấm trùng
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if public.app__gap_role(r.branch_id) is null then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý cơ sở được gán trừ lương.'; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng đã CHỐT.'; end if;
  select * into g from public.app__gap_rows(r.branch_id, r.work_date, r.work_date) z where z.report_id = p_report and z.item = p_item and z.kind = 'thieu';
  if g.report_id is null and public.app__gap_con(p_report, p_item, 'thieu', true, null) = 0 then raise exception 'Ca này không còn thiếu %.', public.app__ca_item_label(p_item); end if;
  if why is null then raise exception 'Ghi lý do.'; end if;
  if jsonb_typeof(coalesce(p_people, '[]')) <> 'array' or jsonb_array_length(coalesce(p_people, '[]')) = 0 then raise exception 'Chọn nhân viên chịu.'; end if;
  for x in select * from jsonb_array_elements(p_people) loop
    e := (x ->> 'employee_id')::bigint; ea := coalesce((x ->> 'amount')::bigint, 0);
    perform public.app__gap_nguoi(p_report, e);
    if e = any(emps) then raise exception 'Mỗi nhân viên chỉ chọn một lần.'; end if;
    if ea <= 0 then raise exception 'Số tiền của từng nhân viên phải lớn hơn 0.'; end if;
    emps := emps || e; tot := tot + ea;
  end loop;
  if tot > public.app__gap_con(p_report, p_item, 'thieu', true, null) then raise exception 'Tổng trừ lương (%) lớn hơn số còn thiếu (%).', public.app__vnd(tot), public.app__vnd(public.app__gap_con(p_report, p_item, 'thieu', true, null)); end if;   -- tệp 238
  for x in select * from jsonb_array_elements(p_people) loop
    insert into public.shift_shortfalls(report_id, item, employee_id, amount, reason, created_by, status, auto_tru, status_note, status_by, status_at)
    values (p_report, p_item, (x ->> 'employee_id')::bigint, (x ->> 'amount')::bigint, why, a.id, 'tru_luong', true, 'Mặc định trừ lương (tab Âm tiền)', a.id, public.vn_now_text());
    perform public.app__notify_emp((x ->> 'employee_id')::bigint, 'Bạn có khoản âm — mặc định trừ lương',
      public.app__ca_title(r) || ' · ' || public.app__ca_item_label(p_item) || ': bạn chịu ' || public.app__vnd((x ->> 'amount')::bigint)
      || E'\nLý do: ' || why || E'\nNgười gán: ' || public.app__acc_name(a.id)
      || E'\nMặc định: TRỪ LƯƠNG. Không đồng ý thì gửi giải trình ở mục Khoản âm của tôi.', '/cua-toi/khoan-am');
  end loop;
  perform public.app_log('am_tien_tru_luong', 'report=' || p_report || ' ' || p_item || ' ' || tot);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_gap_match(p_short bigint, p_over bigint, p_item text, p_amount bigint, p_reason text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); rs public.shift_reports; ro public.shift_reports; role text; gs record; go record; why text := nullif(trim(coalesce(p_reason, '')), ''); nid bigint;
begin
  perform 1 from public.shift_reports where id in (p_short, p_over) order by id for update;   -- tệp 213: chặn bấm trùng
  select * into rs from public.shift_reports where id = p_short; select * into ro from public.shift_reports where id = p_over;
  if rs.id is null or ro.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if rs.branch_id <> ro.branch_id then raise exception 'Chỉ ghép ca cùng cơ sở.'; end if;
  role := public.app__gap_role(rs.branch_id);
  if role is null then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý cơ sở được ghép.'; end if;
  if p_item not in ('tien_mat', 'chuyen_khoan') then raise exception 'Loại tiền không hợp lệ.'; end if;
  if why is null then raise exception 'Ghi lý do ghép (vd: khách CK tối 13 về sáng 14).'; end if;
  if public.app__fin_locked(rs.branch_id, rs.work_date) or public.app__fin_locked(ro.branch_id, ro.work_date) then raise exception 'Tháng đã CHỐT nên không ghép được.'; end if;
  select * into gs from public.app__gap_rows(rs.branch_id, rs.work_date, rs.work_date) x where x.report_id = p_short and x.item = p_item and x.kind = 'thieu';
  select * into go from public.app__gap_rows(ro.branch_id, ro.work_date, ro.work_date) x where x.report_id = p_over and x.item = p_item and x.kind = 'du';
  if gs.report_id is null and public.app__gap_con(p_short, p_item, 'thieu', false, null) = 0 then raise exception 'Ca thiếu không còn thiếu % (lệch ≤ 5.000).', public.app__ca_item_label(p_item); end if;
  if go.report_id is null and public.app__gap_con(p_over, p_item, 'du', false, null) = 0 then raise exception 'Ca dư không còn dư % (lệch ≤ 5.000).', public.app__ca_item_label(p_item); end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền ghép lớn hơn 0.'; end if;
  -- ca thiếu: ghép được cả phần đã trừ lương (ghép xong sẽ huỷ / giảm trừ lương)
  if p_amount > public.app__gap_con(p_short, p_item, 'thieu', false, null) then raise exception 'Ca thiếu chỉ còn % để ghép.', public.app__vnd(public.app__gap_con(p_short, p_item, 'thieu', false, null)); end if;
  if p_amount > public.app__gap_con(p_over, p_item, 'du', false, null) then raise exception 'Ca dư chỉ còn % để ghép.', public.app__vnd(public.app__gap_con(p_over, p_item, 'du', false, null)); end if;
  insert into public.gap_matches(branch_id, item, short_report, over_report, amount, reason, status, created_by, approved_by, approved_at)
  values (rs.branch_id, p_item, p_short, p_over, p_amount, why, case when role = 'admin' then 'da_duyet' else 'cho_duyet' end, a.id,
          case when role = 'admin' then a.id end, case when role = 'admin' then public.vn_now_text() end) returning id into nid;
  if role = 'admin' then perform public.app__gap_after(nid); end if;
  perform public.app_log('am_tien_ghep', 'match=' || nid || ' ' || p_item || ' ' || p_amount || ' ' || p_short || '<-' || p_over);
  return nid;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_gap_decide(p_report bigint, p_item text, p_kind text, p_amount bigint, p_reason text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; g record; role text; cat bigint; eid bigint; nid bigint; why text := trim(coalesce(p_reason, ''));
begin
  select * into r from public.shift_reports where id = p_report for update;   -- tệp 208: chặn bấm trùng
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  role := public.app__gap_role(r.branch_id);
  if role is null then raise exception 'Bạn không dùng được tab Âm tiền.'; end if;
  if p_kind not in ('quan_chiu', 'thu_khac') then raise exception 'Chọn Quán chịu hoặc Thu khác.'; end if;
  if p_kind = 'quan_chiu' and role <> 'admin' then raise exception 'Chỉ Chủ / Quản lý tổng bấm Quán chịu.'; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng đã CHỐT.'; end if;
  select * into g from public.app__gap_rows(r.branch_id, r.work_date, r.work_date) z
   where z.report_id = p_report and z.item = p_item and z.kind = case when p_kind = 'quan_chiu' then 'thieu' else 'du' end;
  if g.report_id is null and public.app__gap_con(p_report, p_item, case when p_kind = 'quan_chiu' then 'thieu' else 'du' end, true, null) = 0 then raise exception 'Ca này không còn % %.', case when p_kind = 'quan_chiu' then 'thiếu' else 'dư' end, public.app__ca_item_label(p_item); end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if p_amount > public.app__gap_con(p_report, p_item, case when p_kind = 'quan_chiu' then 'thieu' else 'du' end, true, null) then raise exception 'Chỉ còn % chưa xử lý.', public.app__vnd(public.app__gap_con(p_report, p_item, case when p_kind = 'quan_chiu' then 'thieu' else 'du' end, true, null)); end if;   -- tệp 238
  select id into cat from public.fin_categories where kind = case when p_kind = 'quan_chiu' then 'chi' else 'thu' end
     and name = case when p_kind = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end order by id limit 1;
  if cat is null then raise exception 'Chưa có nhóm "%". Vào Cài đặt › Loại & nhóm thu chi tạo nhóm này.', case when p_kind = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end; end if;
  insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
  values (r.branch_id, r.work_date, case when p_kind = 'quan_chiu' then 'chi' else 'thu' end, cat, p_amount,
          case when p_kind = 'quan_chiu' then 'Âm tiền ' else 'Tiền dư ' end || public.app__ca_item_label(p_item) || ' – ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM')
          || case when why <> '' then ' · ' || why else '' end, p_item, a.id, a.id, true) returning id into eid;
  insert into public.gap_decisions(report_id, item, kind, amount, reason, fin_entry_id, created_by)
  values (p_report, p_item, p_kind, p_amount, why, eid, a.id) returning id into nid;
  perform public.app_log('am_tien_' || p_kind, 'report=' || p_report || ' ' || p_item || ' ' || p_amount);
  return nid;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ka_edit(p_id bigint, p_employee bigint, p_amount bigint, p_status text, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; s public.shift_shortfalls; r public.shift_reports; st text := coalesce(p_status, 'tru_luong');
        nt text := nullif(trim(coalesce(p_note, '')), ''); lbl text;
begin
  perform 1 from public.shift_reports where id = (select x.report_id from public.shift_shortfalls x where x.id = p_id) for update;   -- tệp 238
  select * into s from public.shift_shortfalls where id = p_id for update;
  if s.id is null or s.status = 'huy' then raise exception 'Không tìm thấy phiếu (có thể đã bị xóa).'; end if;
  select * into r from public.shift_reports where id = s.report_id;
  a := public.app__tc_need(r.branch_id);
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã chốt nên không sửa được.', left(r.work_date, 7); end if;
  if st = 'da_bu' then raise exception 'Nhân viên không nộp bù — chọn Trừ lương hoặc Miễn.'; end if;   -- tệp 238
  if s.status = 'da_bu' then raise exception 'Phiếu cũ đã nộp bù: giữ nguyên để xem, chỉ Huỷ được.'; end if;
  if st not in ('tru_luong', 'mien') then raise exception 'Chọn Trừ lương hoặc Miễn.'; end if;
  if st = 'mien' and nt is null then raise exception 'Miễn khoản âm phải ghi lý do.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Số tiền phải lớn hơn 0.'; end if;
  if p_employee is null or not exists (select 1 from public.employees where id = p_employee) then raise exception 'Chọn nhân viên chịu khoản này.'; end if;
  if s.item in ('tien_mat', 'chuyen_khoan') then   -- tệp 238: người trong ca, tổng không quá số thiếu
    perform public.app__gap_nguoi(s.report_id, p_employee);
    if p_amount > public.app__gap_con(s.report_id, s.item, 'thieu', true, p_id) then
      raise exception 'Số tiền trừ (%) lớn hơn phần còn được trừ của ca (%).', public.app__vnd(p_amount), public.app__vnd(public.app__gap_con(s.report_id, s.item, 'thieu', true, p_id)); end if;
  end if;
  lbl := case st when 'da_bu' then 'Đã bù' when 'tru_luong' then 'Trừ lương' else 'Miễn' end;
  update public.shift_shortfalls set employee_id = p_employee, amount = p_amount, status = st, auto_tru = false,
         status_note = nt, status_by = a.id, status_at = case when status = st and status_at is not null then status_at else public.vn_now_text() end,
         seen_at = case when employee_id = p_employee and amount = p_amount then seen_at end
   where id = p_id;
  if s.employee_id <> p_employee then
    perform public.app__notify_emp(s.employee_id, 'Khoản âm đã chuyển cho người khác',
      public.app__ca_title(r) || ' · ' || public.app__vnd(s.amount) || ': quản lý đã bỏ khoản này khỏi bạn.', '/cua-toi/khoan-am');
  end if;
  perform public.app__notify_emp(p_employee, 'Khoản âm: ' || lbl,
    public.app__ca_title(r) || ' · ' || public.app__ca_item_label(s.item) || ': ' || public.app__vnd(p_amount) || ' → ' || lbl
    || coalesce(E'\n' || nt, '') || E'\nNgười sửa: ' || public.app__acc_name(a.id), '/cua-toi/khoan-am');
  perform public.app_log('khoan_am_sua', 'id=' || p_id || ' report=' || s.report_id || ' ' || p_amount || ' ' || st);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ka_set_status(p_id bigint, p_status text, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; s public.shift_shortfalls; r public.shift_reports; lbl text;
begin
  a := public.app__need('doi_soat');
  if p_status = 'da_bu' then raise exception 'Nhân viên không nộp bù — chọn Trừ lương hoặc Miễn.'; end if;   -- tệp 238
  if exists (select 1 from public.shift_shortfalls x where x.id = p_id and x.status = 'da_bu') then raise exception 'Phiếu cũ đã nộp bù: giữ nguyên để xem, chỉ Huỷ được.'; end if;
  if p_status not in ('chua_xu_ly', 'tru_luong', 'mien') then raise exception 'Tình trạng không hợp lệ.'; end if;
  if p_status = 'mien' and trim(coalesce(p_note, '')) = '' then raise exception 'Miễn khoản âm phải ghi lý do.'; end if;
  update public.shift_shortfalls set status = p_status, auto_tru = false, status_note = nullif(trim(coalesce(p_note, '')), ''), status_by = a.id, status_at = public.vn_now_text()
   where id = p_id and status <> 'huy' returning * into s;
  if s.id is null then raise exception 'Không tìm thấy khoản âm.'; end if;
  select * into r from public.shift_reports where id = s.report_id;
  lbl := case p_status when 'da_bu' then 'Đã bù' when 'tru_luong' then 'Trừ lương' when 'mien' then 'Miễn' else 'Chưa xử lý' end;
  perform public.app__notify_emp(s.employee_id, 'Khoản âm: ' || lbl,
    public.app__ca_title(r) || ' · ' || public.app__vnd(s.amount) || ' → ' || lbl || coalesce(E'\n' || nullif(trim(coalesce(p_note, '')), ''), ''), '/cua-toi/khoan-am');
  perform public.app_log('khoan_am_tinh_trang', 'report=' || s.report_id || ' ' || p_status);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ka_delete(p_id bigint, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; s public.shift_shortfalls; r public.shift_reports; nt text := coalesce(nullif(trim(coalesce(p_note, '')), ''), 'Quản lý xóa phiếu');
begin
  select * into s from public.shift_shortfalls where id = p_id for update;
  if s.id is null or s.status = 'huy' then return; end if;
  select * into r from public.shift_reports where id = s.report_id;
  a := public.app__tc_need(r.branch_id);
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã chốt nên không xóa được.', left(r.work_date, 7); end if;
  perform set_config('app.gap_undo', '1', true);   -- tệp 238: luôn huỷ được, kể cả ca đang chờ kế toán
  update public.shift_shortfalls set status = 'huy', auto_tru = false, status_note = nt, status_by = a.id, status_at = public.vn_now_text() where id = p_id;
  perform set_config('app.gap_undo', '', true);
  perform public.app__notify_emp(s.employee_id, 'Khoản âm đã được hủy',
    public.app__ca_title(r) || ' · ' || public.app__ca_item_label(s.item) || ': khoản ' || public.app__vnd(s.amount) || ' đã hủy. ' || nt, '/cua-toi/khoan-am');
  -- bước 68: huỷ hết người chịu của khoản "Âm tiền" ghi trên phiếu ca → khoản đó trở lại chờ gán
  if s.move_mkey is not null and not exists (select 1 from public.shift_shortfalls x where x.report_id = s.report_id and x.move_mkey = s.move_mkey and x.status <> 'huy') then
    delete from public.fin_move_cats where report_id = s.report_id and mkey = s.move_mkey;
  end if;
  perform public.app_log('khoan_am_xoa', 'id=' || p_id || ' report=' || s.report_id || ' ' || s.amount);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ca_result_set(p_id bigint, p_item text, p_result text, p_amount bigint, p_reason text, p_people jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; m jsonb; amt bigint; why text := nullif(trim(coalesce(p_reason, '')), '');
        x jsonb; tot bigint := 0; emps bigint[] := '{}'; e bigint; ea bigint; comp bigint; basis text;
begin
  a := public.app__need('doi_soat');
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status <> 'hoan_thanh' then raise exception 'Nhân viên chưa hoàn thành phiếu này.'; end if;
  if r.recon_status = 'hoan_thanh' then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  if public.app__fin_locked(r.branch_id,r.work_date) then raise exception 'Tháng đã chốt — không sửa được.'; end if;
  if exists(select 1 from jsonb_array_elements(public.app__ca_eff(p_id)->'moves') v where nullif(v->>'exchange_key','') is not null and (coalesce((v->>'amount')::bigint,0)=0 or trim(coalesce(v->>'note',''))='')) then raise exception 'Điền đủ số tiền và nội dung phiếu đổi tiền trước khi duyệt.'; end if;
  if not (p_item = any(public.app__ca_money_items())) then raise exception 'Hạng mục không hợp lệ.'; end if;
  if p_result not in ('khop', 'thieu', 'thua') then raise exception 'Chọn KHỚP, THIẾU hoặc THỪA.'; end if;
  amt := case when p_result = 'khop' then 0 else coalesce(p_amount, 0) end;
  if p_result <> 'khop' and amt <= 0 then raise exception 'Nhập số tiền % (lớn hơn 0).', case when p_result = 'thieu' then 'thiếu' else 'thừa' end; end if;
  if p_result <> 'khop' and why is null then raise exception 'Ghi lý do % tiền.', case when p_result = 'thieu' then 'thiếu' else 'thừa' end; end if;
  if exists (select 1 from public.shift_shortfalls where report_id = p_id and item = p_item and status in ('da_bu', 'tru_luong', 'mien') and not (status = 'tru_luong' and auto_tru)) then
    raise exception 'Khoản âm của hạng mục này đã được xử lý (đã bù / trừ lương / miễn) nên không đổi được kết quả.';
  end if;
  -- bước 71: tiền mặt / chuyển khoản THIẾU được để tab Âm tiền xử lý (không chọn người) — CK = Chờ tiền về, TM = Chờ gán
  if p_result = 'thieu' and p_item in ('tien_mat', 'chuyen_khoan') and jsonb_array_length(coalesce(p_people, '[]')) = 0 then
    p_people := '[]'; emps := '{}';
  elsif p_result = 'thieu' and not exists (select 1 from public.shift_report_checks c where c.report_id = p_id and c.item = 'nhan_su') then
    raise exception 'Đối soát bước Nhân sự trước (biết đủ người làm ca) rồi mới chọn THIẾU để chia tiền âm.';
  end if;
  if p_result = 'thieu' and not (p_item in ('tien_mat', 'chuyen_khoan') and jsonb_array_length(coalesce(p_people, '[]')) = 0) then
    if jsonb_typeof(coalesce(p_people, '[]')) <> 'array' or jsonb_array_length(coalesce(p_people, '[]')) = 0 then
      raise exception 'Chọn nhân viên chịu khoản thiếu.';
    end if;
    for x in select * from jsonb_array_elements(p_people) loop
      e := (x ->> 'employee_id')::bigint; ea := coalesce((x ->> 'amount')::bigint, 0);
      perform public.app__gap_nguoi(p_id, e);   -- tệp 238
      if e = any(emps) then raise exception 'Mỗi nhân viên chỉ chọn một lần.'; end if;
      if ea <= 0 then raise exception 'Số tiền của từng nhân viên phải lớn hơn 0.'; end if;
      emps := emps || e; tot := tot + ea;
    end loop;
    if tot <> amt then raise exception 'Tổng tiền chia cho nhân viên (%) phải bằng số tiền thiếu (%).', public.app__vnd(tot), public.app__vnd(amt); end if;
    if p_item in ('tien_mat', 'chuyen_khoan') and tot > public.app__gap_con(p_id, p_item, 'thieu', false, null, true) then   -- tệp 238 (khoản trừ mặc định cũ được thay bằng danh sách này)
      raise exception 'Tổng trừ lương (%) lớn hơn số thiếu của ca (%).', public.app__vnd(tot), public.app__vnd(public.app__gap_con(p_id, p_item, 'thieu', false, null, true)); end if;
  end if;
  m := public.app__ca_money(p_id);
  comp := case p_item when 'tien_mat' then (m ->> 'tm_left')::bigint when 'chuyen_khoan' then (m ->> 'ck_left')::bigint end;
  basis := case when p_item = 'chuyen_khoan' then m ->> 'ck_basis' end;
  -- khoản âm: thay danh sách chưa xử lý bằng danh sách mới
  perform public.app__ca_drop_shortfalls(p_id, p_item, emps, 'Quản lý đã đổi kết quả đối soát.');
  if p_result = 'thieu' then
    for x in select * from jsonb_array_elements(p_people) loop
      insert into public.shift_shortfalls(report_id, item, employee_id, amount, reason, created_by, status, auto_tru, status_note, status_by, status_at)
      values (p_id, p_item, (x ->> 'employee_id')::bigint, (x ->> 'amount')::bigint, why, a.id,
              'tru_luong', true, 'Mặc định trừ lương khi đối soát', a.id, public.vn_now_text());
      perform public.app__notify_emp((x ->> 'employee_id')::bigint, 'Bạn có khoản âm — mặc định trừ lương',
        public.app__ca_title(r) || ' · ' || public.app__ca_item_label(p_item) || ': bạn chịu ' || public.app__vnd((x ->> 'amount')::bigint)
        || E'\nLý do: ' || why || E'\nNgười đối soát: ' || public.app__acc_name(a.id)
        || E'\nMặc định: TRỪ LƯƠNG. Không đồng ý thì gửi giải trình ở mục Khoản âm của tôi.', '/cua-toi/khoan-am');
    end loop;
  end if;
  insert into public.shift_report_results(report_id, item, result, amount, computed, basis, reason, by_account, at)
  values (p_id, p_item, p_result, amt, comp, basis, why, a.id, public.vn_now_text())
  on conflict (report_id, item) do update set result = excluded.result, amount = excluded.amount, computed = excluded.computed, basis = excluded.basis,
         reason = excluded.reason, by_account = excluded.by_account, at = excluded.at;
  insert into public.shift_report_checks(report_id, item, checked_by, checked_at) values (p_id, p_item, a.id, public.vn_now_text())
  on conflict (report_id, item) do update set checked_by = excluded.checked_by, checked_at = excluded.checked_at;
  insert into public.shift_recon_log(report_id, action, field, after, reason, by_account)
  values (p_id, 'ket_qua', p_item, jsonb_build_object('result', p_result, 'amount', amt, 'people', coalesce(p_people, '[]')), why, a.id);
  perform public.app__ca_auto_finish(p_id, a.id);
  perform public.app_log('doi_soat_ket_qua', 'report=' || p_id || ' ' || p_item || '=' || p_result || ' ' || amt);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ca_submit_unified(p_id bigint, p_categories jsonb DEFAULT '[]'::jsonb, p_gaps jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; x record; q jsonb; c jsonb; m jsonb;
 it text; comp bigint; used bigint[] := '{}'; cat_row record; self_close boolean; cat_id bigint; is_excluded boolean; choice text; people jsonb; employee_row record; n_people int; allocation bigint; remaining bigint;
begin
 a := public.app__need('chot_ca');
 select * into r from public.shift_reports where id=p_id for update;
 if r.id is null or r.status <> 'dang_chot' then raise exception 'Phiếu đã gửi hoặc không tồn tại. Tải lại trang.'; end if;
 if public.app__fin_locked(r.branch_id,r.work_date) then raise exception 'Tháng đã chốt — không sửa được.'; end if;
 if exists(select 1 from unnest(array['tien','nhan_su']) k where not exists(select 1 from public.shift_report_parts p where p.report_id=p_id and p.part=k and p.claimed_by=a.id)) then
   raise exception 'Chỉ người nhận cả phần tiền và nhân sự được gửi phiếu này.';
 end if;
 if exists(select 1 from public.shift_report_moves where report_id=p_id and (amount=0 or trim(note)='')) then raise exception 'Mỗi khoản phải có nội dung và số tiền khác 0.'; end if;
 self_close := coalesce(public.app_can('doi_soat'),false)
   and coalesce((public.app__ca_kt_state(p_id)->>'ready')::boolean,false);
 perform public.app_ca_part_done(p_id,'tien',true);
 perform public.app_ca_part_done(p_id,'nhan_su',true);
 select * into r from public.shift_reports where id=p_id;
 if r.status <> 'hoan_thanh' then raise exception 'Còn phần nhận hàng của phiếu cũ chưa hoàn thành.'; end if;
 perform public.app__ca_exchange_cats(p_id,a.id);
 if self_close then
   for x in select * from public.app__tc_moves_x(r.branch_id,r.work_date,r.work_date) where report_id=p_id and auto is null order by ord loop
     c := null;
     for cat_row in select v, ord from jsonb_array_elements(coalesce(p_categories,'[]')) with ordinality as t(v,ord) where not ord=any(used) order by ord loop
       q:=cat_row.v;
       if q->>'kind'=x.pay and (q->>'amount')::bigint=x.amount and coalesce(q->>'note','')=x.note then c:=q; used:=array_append(used,cat_row.ord); exit; end if;
     end loop;
     if nullif(c->>'category','') is null then raise exception 'Chọn nhóm cho khoản: %',x.note; end if;
     is_excluded := c->>'category'='x'; cat_id := case when is_excluded then null else (c->>'category')::bigint end;
     perform public.app_tc_check(p_id,x.mkey,cat_id,is_excluded,true);
   end loop;
   update public.shift_reports set self_reconciled=true where id=p_id;
   perform set_config('app.ca_self_submit',p_id::text,true);
   insert into public.shift_report_checks(report_id,item,checked_by,checked_at)
   select p_id,k,a.id,public.vn_now_text() from unnest(public.app__ca_check_items()) k
   where not (k=any(public.app__ca_money_items())) on conflict(report_id,item) do nothing;
   m := public.app__ca_money(p_id);
   foreach it in array public.app__ca_money_items() loop
     comp := case it when 'tien_mat' then (m->>'tm_left')::bigint when 'chuyen_khoan' then (m->>'ck_left')::bigint else 0 end;
     if comp is null then raise exception 'Chưa đủ số liệu %.',it; end if;
     if exists(select 1 from public.shift_report_checks c join public.shift_report_results v on v.report_id=c.report_id and v.item=c.item where c.report_id=p_id and c.item=it) then continue; end if;
     if (select recon_status from public.shift_reports where id=p_id)='hoan_thanh' then exit; end if;
     choice := coalesce(p_gaps->it->>'action','sau'); people:='[]';
     if choice not in ('sau','qc','chia') then raise exception 'Cách xử lý lệch không hợp lệ.'; end if;
     if choice <> 'sau' and (p_gaps->it->>'expected')::bigint is distinct from comp then raise exception 'Số lệch đã thay đổi. Kiểm tra lại trước khi gửi.'; end if;
     if choice='chia' then
       if comp>=0 then raise exception 'Chỉ chia khoản thiếu cho người làm ca.'; end if;
       -- tệp 238 (anh Tiến 8.1): chỉ trừ người được tích, đúng số đã chia trên màn hình; không tự trừ cả ca
       people := coalesce(p_gaps->it->'people','[]');
       if jsonb_typeof(people)<>'array' or jsonb_array_length(people)=0 then raise exception 'Tích người phải chịu khoản thiếu %, rồi gửi lại.', public.app__ca_item_label(it); end if;
     end if;
     perform public.app_ca_result_set(p_id,it,case when comp<0 then 'thieu' when comp>0 then 'thua' else 'khop' end,abs(comp),
       case when choice='chia' then 'Quản lý tự chốt — trừ lương người được tích' else 'Quản lý tự chốt ca; lệch còn lại theo dõi tại Lệch tiền ca' end, people);
     if choice='qc' and comp<>0 then
       perform public.app_gap_decide(p_id,it,case when comp<0 then 'quan_chiu' else 'thu_khac' end,abs(comp),'Quản lý tự chốt — chọn xử lý lệch');
     end if;
   end loop;
   perform public.app__ca_auto_finish(p_id,a.id);
   perform set_config('app.ca_self_submit','',true);
   insert into public.shift_recon_log(report_id,action,reason,by_account) values(p_id,'ql_tu_lam','Quản lý tự chốt; nghỉ/làm thay theo dõi riêng trong Công việc',a.id);
 end if;
 perform public.app__pc_tick();
 return jsonb_build_object('completed',true,'self_reconciled',self_close);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ca_reopen(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts;
begin
  a := public.app__need('mo_lai_phieu_ca');
  perform 1 from public.shift_reports where id = p_id for update;   -- tệp 238 (C5): đã xử lý chênh lệch thì Huỷ trước
  if exists (select 1 from public.app__gap238_xl(p_id)) then raise exception '%', public.app__gap238_loi(p_id, null); end if;
  if exists (select 1 from public.shift_shortfalls s where s.report_id = p_id and s.status <> 'huy') then raise exception 'Ca này còn phiếu trừ lương — Huỷ xử lý trước rồi mở lại phiếu (%).', public.app__ca_title((select r from public.shift_reports r where r.id = p_id)); end if;
  update public.shift_reports set status = 'dang_chot', recon_status = 'chua', recon_by = null, recon_at = null,
         completed_at = null, completed_by = null, updated_by = a.id, updated_at = public.vn_now_text()
   where id = p_id and status = 'hoan_thanh';
  if not found then raise exception 'Phiếu chưa hoàn thành hoặc không tồn tại.'; end if;
  perform public.app__ca_drop_shortfalls(p_id, null, null, 'Phiếu ca được mở lại cho nhân viên sửa — sẽ đối soát lại.');
  delete from public.shift_report_results where report_id = p_id;
  delete from public.shift_report_checks where report_id = p_id;
  delete from public.shift_report_recon where report_id = p_id;
  update public.shift_report_parts set done_at = null, done_by = null, done_ql = false where report_id = p_id;  -- bước 32: các phần phải bấm Xong lại
  insert into public.shift_recon_log(report_id, action, by_account) values (p_id, 'lam_lai', a.id);
  perform public.app_log('mo_lai_phieu_ca', 'report=' || p_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_gap_undo(p_kind text, p_id bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid bigint; rs text := public.app__stc_reason(p_reason);
begin
  rid := case p_kind when 'tl' then (select report_id from public.shift_shortfalls where id = p_id)
                     when 'decision' then (select report_id from public.gap_decisions where id = p_id)
                     when 'match' then (select short_report from public.gap_matches where id = p_id)
                     when 'qc' then (select report_id from public.stc_gap_requests where id = p_id)
                     when 'debt' then (select closed_report_id from public.shift_debts where id = p_id and close_note like 'Gán nợ khách trả%') end;
  if rid is null then raise exception 'Không tìm thấy khoản cần huỷ.'; end if;
  if p_kind = 'debt' then perform public.app__stc_gap_need(rid);
  else   -- tệp 238: Huỷ không cần ca đang đủ dấu / đủ nguồn kế toán / còn lệch (nếu không thì phần xử lý cũ kẹt lại)
    perform public.app__stc_gap_undo_need(rid); perform set_config('app.gap_undo', '1', true);
  end if;
  if p_kind = 'tl' then perform public.app_ka_delete(p_id, rs);
  elsif p_kind = 'decision' then perform public.app_gap_decision_delete(p_id);
  elsif p_kind = 'debt' then perform public.app__stc_debt_unassign(p_id, rs);
  elsif p_kind = 'match' then perform public.app_gap_match_delete(p_id);
  else delete from public.stc_gap_requests where id = p_id and status = 'cho_duyet'; end if;
  perform set_config('app.gap_undo', '', true);
  perform public.app_log('stc_huy_xu_ly_lech', p_kind || '=' || p_id || ' · ' || rs);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_gap_match_approve(p_id bigint, p_ok boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sh bigint; ov bigint; rs public.shift_reports; ro public.shift_reports; mm public.gap_matches; a public.accounts := public.app_account();
begin
  select short_report, over_report into sh, ov from public.gap_matches where id = p_id;
  perform 1 from public.shift_reports where id in (sh, ov) order by id for update;   -- tệp 238 (C13)
  select * into mm from public.gap_matches where id = p_id for update;
  if mm.id is null then raise exception 'Không tìm thấy khoản ghép.'; end if;
  if coalesce(public.app__gap_role(mm.branch_id), '') <> 'admin' then raise exception 'Chỉ Chủ / Quản lý tổng duyệt ghép.'; end if;
  if mm.status <> 'cho_duyet' then raise exception 'Khoản ghép này đã duyệt rồi.'; end if;
  if coalesce(p_ok, false) then
    select * into rs from public.shift_reports where id = mm.short_report; select * into ro from public.shift_reports where id = mm.over_report;
    if public.app__fin_locked(rs.branch_id, rs.work_date) or public.app__fin_locked(ro.branch_id, ro.work_date)
       or mm.amount > public.app__gap_con(mm.short_report, mm.item, 'thieu', true, null, false, p_id) or mm.amount > public.app__gap_con(mm.over_report, mm.item, 'du', true, null, false, p_id) then
      raise exception 'Số đã đổi (hoặc tháng đã chốt) nên không duyệt ghép % được — bấm Từ chối để quản lý làm lại.', public.app__vnd(mm.amount); end if;
    update public.gap_matches set status = 'da_duyet', approved_by = a.id, approved_at = public.vn_now_text() where id = p_id;
    perform public.app__gap_after(p_id);
  else
    perform set_config('app.gap_undo', '1', true);   -- tệp 238: Từ chối luôn làm được
    delete from public.gap_matches where id = p_id; perform set_config('app.gap_undo', '', true);
  end if;
  perform public.app_log(case when p_ok then 'am_tien_duyet_ghep' else 'am_tien_tu_choi_ghep' end, 'match=' || p_id);
end $function$
;

CREATE OR REPLACE FUNCTION public.app__ca_gap_source_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid bigint; rid2 bigint;
begin
  if coalesce(current_setting('app.gap_undo', true), '') = '1' then if TG_OP = 'DELETE' then return OLD; elsif TG_OP = 'UPDATE' then return NEW; end if; end if;   -- tệp 238: đang Huỷ xử lý
  if TG_TABLE_NAME='gap_matches' then
    rid:=case when TG_OP='DELETE' then OLD.short_report else NEW.short_report end;
    rid2:=case when TG_OP='DELETE' then OLD.over_report else NEW.over_report end;
  else rid:=case when TG_OP='DELETE' then OLD.report_id else NEW.report_id end; end if;
  if rid is not null and exists(select 1 from public.shift_reports r where r.id=rid and r.status='hoan_thanh') then perform public.app__ca_recon_require_ready(rid); end if;
  if rid2 is not null and rid2 is distinct from rid and exists(select 1 from public.shift_reports r where r.id=rid2 and r.status='hoan_thanh') then perform public.app__ca_recon_require_ready(rid2); end if;
  return case when TG_OP='DELETE' then OLD else NEW end;
end $function$
;

CREATE OR REPLACE FUNCTION public.app__ds2_no_gap(p_report bigint)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if exists (select 1 from public.shift_shortfalls s where s.report_id = p_report and s.item in ('tien_mat', 'chuyen_khoan') and s.status <> 'huy')
     or exists (select 1 from public.gap_decisions g where g.report_id = p_report and not coalesce(g.auto, false))
     or exists (select 1 from public.gap_matches m where (m.short_report = p_report or m.over_report = p_report) and m.status in ('da_duyet', 'cho_duyet')) then
    raise exception 'Ca đã xử lý chênh lệch (phiếu chênh lệch / trừ lương / ghép ca) — bấm Huỷ ở dòng Chênh lệch trước khi sửa số này.';
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_ds2_finish(p_report bigint, p_parts text[], p_ticks text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; it text; left_parts text[]; m jsonb; v bigint; res text;
begin
  perform set_config('app.ds_moi', '1', true);
  r := public.app__stc_ds_need(p_report, false);
  perform 1 from public.shift_reports where id = p_report for update;
  if exists (select 1 from public.stc_ca_done where report_id = p_report) then
    return jsonb_build_object('done', true, 'recon_status', r.recon_status, 'already', true);
  end if;
  it := public.app__gap238_du_txt(p_report); if it is not null then raise exception '%', it; end if;   -- tệp 238
  perform public.app_ds2_work_ok(p_report, p_parts);
  left_parts := array(select public.app__ca_item_label(q.u) from unnest(array['nhan_su', 'ban_giao', 'nhap_hang']) with ordinality q(u, o)
                       where not exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = q.u)
                         and (q.u <> 'nhap_hang' or exists (select 1 from public.delivery_invoices d where d.received_report_id = p_report))
                       order by q.o);
  if cardinality(left_parts) > 0 then raise exception 'Phần việc chưa duyệt: %', array_to_string(left_parts, ', '); end if;
  if not coalesce((public.app__stc_ds_state(p_report) ->> 'done')::boolean, false) then
    perform public.app_stc_ds_close(p_report);
  else   -- đã đủ 4 mục tiền từ trước: ghi lại tiền mặt / chuyển khoản theo số mới khi khác (như Xác nhận Fabi cũ ghi),
         -- trừ mục web tự duyệt (khoá, chỉ Chủ mở) và mục đã xử lý lệch (giữ như trang cũ)
    m := public.app__ca_money(p_report);
    foreach it in array array['tien_mat', 'chuyen_khoan'] loop
      v := (m ->> case it when 'tien_mat' then 'tm_left' else 'ck_left' end)::bigint;
      res := case when coalesce(v, 0) = 0 then 'khop' when v < 0 then 'thieu' else 'thua' end;
      continue when exists (select 1 from public.shift_report_results x where x.report_id = p_report and x.item = it
                     and ((x.result = res and coalesce(x.amount, 0) = abs(coalesce(v, 0))) or (x.result = 'khop' and abs(coalesce(v, 0)) <= 5000)));
      continue when exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = it and c.auto = 1);
      continue when exists (select 1 from public.shift_shortfalls s where s.report_id = p_report and s.item = it and s.status <> 'huy')
                 or exists (select 1 from public.gap_decisions g where g.report_id = p_report and g.item = it)
                 or exists (select 1 from public.gap_matches mm where mm.item = it and (mm.short_report = p_report or mm.over_report = p_report) and mm.status in ('da_duyet', 'cho_duyet'));
      perform public.app_ca_result_set(p_report, it, res, abs(coalesce(v, 0)),
        case when res = 'khop' then null else 'Hoàn thành (trang đối soát ca mới) — ghi lại theo số mới, lệch xử lý ở phiếu chênh lệch' end, '[]'::jsonb);
    end loop;
    -- tệp 200: đường này (đã đủ 4 mục tiền từ trước, vd web tự đóng) trước đây bỏ sót dấu Thời gian doanh thu + Doanh thu mà Xác nhận Fabi
    --   (app_stc_ds_close) vẫn đóng → ca Hoàn thành xong vẫn treo "thiếu dấu Doanh thu". Nay đóng như app_stc_ds_close.
    foreach it in array array['thoi_gian', 'doanh_thu'] loop
      if not exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = it) then
        perform public.app_ca_check(p_report, it, true);
      end if;
    end loop;
  end if;
  foreach it in array coalesce(p_ticks, '{}'::text[]) loop
    if it = any(array['anh', 'sot', 'that', 'goi']) then perform public.app_stc_tick(p_report, it, true); end if;
  end loop;
  perform public.app_stc_ds_done(p_report);
  select * into r from public.shift_reports where id = p_report;
  perform public.app_log('ds2_hoan_thanh', 'report=' || p_report);
  return jsonb_build_object('done', true, 'recon_status', r.recon_status);
end $function$
;

CREATE OR REPLACE FUNCTION public.app__stc_ds_missing(p_report bigint)
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; s jsonb; m jsonb; ca jsonb; its jsonb; out text[] := '{}'; tk text[]; last_ca boolean; nx public.shift_reports; ns jsonb;
  chi_n int; chi_nocat int; chi_big int; thu_no int; pm text; pend int; big_gap int; n_sort int;
begin
  select * into r from public.shift_reports where id = p_report;
  s := public.app__stc_ds_state(p_report);
  if not coalesce((s ->> 'done')::boolean, false) then return array['Chưa Xác nhận Fabi']; end if;
  m := public.app_stc_month(r.branch_id, left(r.work_date, 7));
  select c into ca from jsonb_array_elements(m -> 'cas') c where (c ->> 'id')::bigint = p_report;
  select coalesce(jsonb_agg(i), '[]') into its from jsonb_array_elements(m -> 'items') i
   where (i ->> 'ca_id')::bigint = p_report and not coalesce((i ->> 'void')::boolean, false);
  select coalesce(array_agg(item), '{}') into tk from public.stc_ca_ticks where report_id = p_report;
  -- bước 1
  if not ((s ->> 'mo1')::boolean and (s ->> 'mo2')::boolean) then out := array_append(out, 'Tiền mở ca chưa khớp'::text); end if;
  if not (s ->> 'dt')::boolean then out := array_append(out, 'Doanh thu chưa khớp máy Fabi'::text); end if;
  if not (s ->> 'no')::boolean then out := array_append(out, 'Nợ bill chưa khớp máy Fabi'::text); end if;
  -- bước 172: nợ mới của ca còn tiền chưa thu mà chưa xếp người + nhóm công nợ (tính cả nợ tách kiểu cũ: gốc đã thu, con chưa thu)
  with recursive tree as (
    select g.id root, g.id, g.closed_at from public.shift_debts g
     where g.report_id = p_report and g.split_from is null and g.amount > 0 and g.sorted_at is null and coalesce(g.grp, 'khach') <> 'khach'
    union all
    select t.root, c.id, c.closed_at from public.shift_debts c join tree t on c.split_from = t.id)
  select count(distinct t.root) into n_sort from tree t where t.closed_at is null;
  if n_sort > 0 then out := array_append(out, format('Còn %s khoản nợ mới chưa xếp người + nhóm công nợ', n_sort)); end if;
  if coalesce((ca -> 'fabi' ->> 'edited_bills')::int, 0) > 0 and not ('hd' = any(tk)) then out := array_append(out, 'Chưa tích: đã hỏi về hoá đơn bị sửa / xoá'::text); end if;
  if not ('anh' = any(tk)) then out := array_append(out, 'Chưa tích: ảnh phiếu Fabi đúng với số máy'::text); end if;
  -- bước 2
  select o.* into nx from public.shift_reports o
   where o.branch_id = r.branch_id and o.work_date = r.work_date and o.status = 'hoan_thanh'
     and array_position(public.app__shifts(), o.shift) > array_position(public.app__shifts(), r.shift)
   order by array_position(public.app__shifts(), o.shift) limit 1;
  last_ca := nx.id is null;
  if coalesce(r.cash_mode, 'ngay') = 'ca' and r.ql_counted is null then out := array_append(out, 'Chưa nhập tiền mặt quản lý đếm két'::text); end if;
  if coalesce(r.cash_mode, 'ngay') = 'ca' or last_ca then
    if not ('goi' = any(tk)) then out := array_append(out, 'Chưa tích: két để lại đúng 1.000.000 cho ca sau'::text); end if;
  else
    ns := public.app__stc_ds_state(nx.id);
    if not ((ns ->> 'mo1')::boolean and (ns ->> 'mo2')::boolean) then out := array_append(out, 'Tiền đóng ca này chưa bằng tiền mở ca sau'::text); end if;
  end if;
  if ca ->> 'bank_ck' is null or coalesce((ca ->> 'kt_wait')::boolean, false) then out := array_append(out, 'Chuyển khoản chưa có số ngân hàng'::text); end if;
  -- bước 3
  select count(*) into thu_no from jsonb_array_elements(its) i where i ->> 'book' = 'thu' and i ->> 'col' = 'no';
  if thu_no > 0 and not ('tn' = any(tk)) then out := array_append(out, 'Chưa tích: thu nợ đúng khách'::text); end if;
  if not ('sot' = any(tk)) then out := array_append(out, 'Chưa tích: không sót khoản thu'::text); end if;
  -- bước 4
  select count(*), count(*) filter (where coalesce(i ->> 'cat', '') = ''), count(*) filter (where (i ->> 'amount')::numeric >= 300000)
    into chi_n, chi_nocat, chi_big from jsonb_array_elements(its) i where i ->> 'book' = 'chi' and i ->> 'col' = 'chi';
  if chi_nocat > 0 then out := array_append(out, format('Còn %s khoản chi chưa chọn nhóm', chi_nocat)); end if;
  if chi_n > 0 and not ('that' = any(tk)) then out := array_append(out, 'Chưa tích: khoản chi có thật'::text); end if;
  if chi_big > 0 and not ('lon' = any(tk)) then out := array_append(out, 'Chưa tích: đã xem khoản từ 300.000'::text); end if;
  -- bước 5: dòng Chênh lệch — xong khi chữ trạng thái không còn "chờ", hoặc đang chờ Chủ duyệt, hoặc đã bấm Để sau
  foreach pm in array array['tm', 'ck'] loop
    select count(*) into pend from jsonb_array_elements(its) i
     where i ->> 'col' = 'lech' and i ->> 'pm' = pm and coalesce((i ->> 'gross')::numeric, (i ->> 'amount')::numeric, 0) <> 0
       and case when coalesce(i ->> 'status', '') <> '' then (i ->> 'status') ~* 'chờ' and not (i ->> 'status') ~* 'chờ Chủ duyệt'
                else i -> 'gap' is not null and jsonb_typeof(i -> 'gap') <> 'null' end;
    if pend > 0 and not (('sau_' || pm) = any(tk)) then
      out := array_append(out, case pm when 'tm' then 'Tiền mặt' else 'Chuyển khoản' end || ' lệch chưa chọn cách xử lý');
    end if;
  end loop;
  select count(*) into big_gap from jsonb_array_elements(its) i
   where i ->> 'col' = 'lech' and coalesce((i ->> 'gross')::numeric, (i ->> 'amount')::numeric, 0) <> 0 and not coalesce(i ->> 'status', '') ~ 'Lệch nhỏ';
  if big_gap > 0 and not ('ld' = any(tk)) then out := array_append(out, 'Chưa tích: đã hỏi lý do thiếu / thừa'::text); end if;
  if public.app__gap238_du_txt(p_report) is not null then out := array_append(out, public.app__gap238_du_txt(p_report)); end if;   -- tệp 238
  return out;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_ds_close(p_report bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; s jsonb; m jsonb; it text; v bigint; res text;
begin
  r := public.app__stc_ds_need(p_report, true);
  s := public.app__stc_ds_state(p_report);
  if public.app__gap238_du_txt(p_report) is not null then raise exception '%', public.app__gap238_du_txt(p_report); end if;   -- tệp 238
  -- bước 173: số sửa (máy Fabi ghi sai) đang chờ Chủ duyệt / bị Chủ từ chối → chưa xác nhận được
  if exists (select 1 from public.stc_fix_requests q where q.report_id = p_report and q.status = 'cho') then
    raise exception 'Còn số sửa chờ Chủ duyệt — Chủ duyệt xong mới xác nhận.';
  end if;
  if exists (select 1 from (select distinct on (q.field) q.status from public.stc_fix_requests q where q.report_id = p_report order by q.field, q.id desc) z where z.status = 'tu_choi') then
    raise exception 'Chủ đã từ chối số sửa — sửa lại số hoặc bấm "Bỏ sửa, lấy số máy Fabi" rồi mới xác nhận.';
  end if;
  if not (s ->> 'has_fabi')::boolean or not (s ->> 'kt_ready')::boolean then raise exception 'Chờ kế toán (file Fabi / số ngân hàng) rồi mới xác nhận.'; end if;
  if not ((s ->> 'mo1')::boolean and (s ->> 'mo2')::boolean and (s ->> 'dt')::boolean and (s ->> 'no')::boolean) then
    raise exception 'Còn ô đỏ ở ① (tiền mở ca / doanh thu / nợ) — sửa xong mới xác nhận.';
  end if;
  if (s ->> 'need_tm')::boolean then raise exception 'Nhập tiền mặt thực nhận ở ② trước.'; end if;
  m := public.app__ca_money(p_report);
  foreach it in array array['tien_mat', 'chuyen_khoan'] loop
    v := (m ->> case it when 'tien_mat' then 'tm_left' else 'ck_left' end)::bigint;
    res := case when coalesce(v, 0) = 0 then 'khop' when v < 0 then 'thieu' else 'thua' end;
    if exists (select 1 from public.shift_report_results x where x.report_id = p_report and x.item = it
                 and ((x.result = res and coalesce(x.amount, 0) = abs(coalesce(v, 0))) or (x.result = 'khop' and abs(coalesce(v, 0)) <= 5000))) then continue; end if;
    -- tệp 204: mục THIẾU đã chia trừ lương và chênh lệch đã xử lý hết (số lệch không vượt quá phần đã xử lý) → ghi lại kết quả + dấu mà KHÔNG huỷ
    --   các khoản trừ lương. (app_ca_result_set luôn huỷ khoản trừ lương mặc định rồi chờ chia lại → ca đã Mở lại phần tiền bấm Hoàn thành thì
    --   bị xoá phần đã chia và báo "lệch chưa chọn cách xử lý", không bao giờ hoàn thành được.) Số lệch đã đổi thì vẫn đi đường cũ.
    if res = 'thieu' and exists (select 1 from public.app__gap_rows(r.branch_id, r.work_date, r.work_date) g
                                  where g.report_id = p_report and g.item = it and g.tl > 0 and g.tl + g.dcs + g.mt <= g.total /* tệp 238: mới xử lý một phần cũng không huỷ phần đã chia */) then
      if exists (select 1 from jsonb_array_elements(public.app__ca_eff(p_report) -> 'moves') mv where nullif(mv ->> 'exchange_key', '') is not null
                   and (coalesce((mv ->> 'amount')::bigint, 0) = 0 or trim(coalesce(mv ->> 'note', '')) = '')) then
        raise exception 'Điền đủ số tiền và nội dung phiếu đổi tiền trước khi duyệt.';
      end if;
      insert into public.shift_report_results(report_id, item, result, amount, computed, basis, reason, by_account, at)
      values (p_report, it, res, abs(v), v, case when it = 'chuyen_khoan' then m ->> 'ck_basis' end,
              'Xác nhận Fabi (Sổ thu chi) — lệch đã xử lý ở phiếu chênh lệch, giữ nguyên phần trừ lương đã chia', (public.app_account()).id, public.vn_now_text())
      on conflict (report_id, item) do update set result = excluded.result, amount = excluded.amount, computed = excluded.computed, basis = excluded.basis,
             reason = excluded.reason, by_account = excluded.by_account, at = excluded.at;
      insert into public.shift_report_checks(report_id, item, checked_by, checked_at) values (p_report, it, (public.app_account()).id, public.vn_now_text())
      on conflict (report_id, item) do update set checked_by = excluded.checked_by, checked_at = excluded.checked_at;
      insert into public.shift_recon_log(report_id, action, field, after, reason, by_account)
      values (p_report, 'ket_qua', it, jsonb_build_object('result', res, 'amount', abs(v), 'people', 'giữ nguyên'), 'Xác nhận lại — giữ nguyên phần trừ lương đã chia', (public.app_account()).id);
      continue;
    end if;
    perform public.app_ca_result_set(p_report, it, res, abs(coalesce(v, 0)), case when res = 'khop' then null else 'Xác nhận Fabi (Sổ thu chi) — lệch xử lý ở phiếu chênh lệch' end, '[]'::jsonb);
  end loop;
  -- bước 152 (137): Thời gian doanh thu + Doanh thu đã so với Fabi ở phần A → duyệt luôn (trang Đối soát ca không còn bước tiền)
  foreach it in array array['thoi_gian', 'doanh_thu'] loop
    if not exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = it) then
      perform public.app_ca_check(p_report, it, true);
    end if;
  end loop;
  -- bước 152: trang Đối soát ca không còn phần tiền → Thu chi / Công nợ coi như khớp khi xác nhận Fabi (lệch xử lý ở Sổ thu chi, Chốt ca khoá)
  foreach it in array array['thu_chi', 'cong_no'] loop
    if not exists (select 1 from public.shift_report_results x where x.report_id = p_report and x.item = it) then
      perform public.app_ca_result_set(p_report, it, 'khop', 0, null, '[]'::jsonb);
    end if;
  end loop;
  -- bước 171: Hoàn thành đối soát do app_stc_ds_done (bấm ở bước 6), không tự làm ở đây   -- xong cả phần việc thì tự Hoàn thành đối soát
  -- chặng 6.5: ca đã bấm Hoàn thành từ trước (lúc còn thiếu dấu Thu chi / Công nợ) → xác nhận xong thì tự Hoàn thành đối soát
  if exists (select 1 from public.stc_ca_done dn where dn.report_id = p_report) then
    perform public.app__ca_auto_finish(p_report, (public.app_account()).id);
  end if;
  perform public.app_log('stc_chot_tien_ca', 'report=' || p_report);
  return jsonb_build_object('tm', (m ->> 'tm_left')::bigint, 'ck', (m ->> 'ck_left')::bigint);
end $function$
;

CREATE OR REPLACE FUNCTION public.app__gap_auto_small(p_report bigint, p_by bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; m jsonb; it text; v bigint; k text; cat bigint; eid bigint; n int := 0;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null or r.status <> 'hoan_thanh' then return 0; end if;
  if not exists (select 1 from public.stc_ca_done d where d.report_id = p_report) then return 0; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then return 0; end if;
  m := public.app__ca_money(p_report);
  foreach it in array array['tien_mat', 'chuyen_khoan'] loop
    v := (public.app__gap238_tien(p_report) ->> it)::bigint;   -- tệp 238: phần lệch giao ca chưa chọn ca chịu không tự tạo phiếu
    continue when v is null or v = 0 or abs(v) > 5000;
    continue when exists (select 1 from public.gap_decisions g where g.report_id = p_report and g.item = it)
               or exists (select 1 from public.shift_shortfalls s where s.report_id = p_report and s.item = it and s.status <> 'huy')
               or exists (select 1 from public.gap_matches mm where mm.item = it and (mm.short_report = p_report or mm.over_report = p_report) and mm.status in ('da_duyet', 'cho_duyet'))
               or exists (select 1 from public.stc_gap_requests q where q.report_id = p_report and q.item = it and q.status = 'cho_duyet')
               or exists (select 1 from public.shift_debts d where d.gap_report = p_report and d.gap_item = it);
    k := case when v < 0 then 'quan_chiu' else 'thu_khac' end;
    select id into cat from public.fin_categories where kind = case when k = 'quan_chiu' then 'chi' else 'thu' end
       and name = case when k = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end order by id limit 1;
    continue when cat is null;
    insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
    values (r.branch_id, r.work_date, case when k = 'quan_chiu' then 'chi' else 'thu' end, cat, abs(v),
            case when k = 'quan_chiu' then 'Âm tiền ' else 'Tiền dư ' end || public.app__ca_item_label(it) || ' – ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM')
            || ' · lệch nhỏ, web tự tạo khi Hoàn thành đối soát', it, p_by, p_by, true) returning id into eid;
    insert into public.gap_decisions(report_id, item, kind, amount, reason, fin_entry_id, created_by, auto)
    values (p_report, it, k, abs(v), 'Lệch nhỏ ≤ 5.000 — web tự tạo phiếu khi Hoàn thành đối soát', eid, p_by, true);
    n := n + 1;
  end loop;
  if n > 0 then perform public.app_log('lech_nho_tu_tao', 'report=' || p_report || ' n=' || n); end if;
  return n;
end $function$
;

CREATE OR REPLACE FUNCTION public.app__kt_bank_open_sync(p_report bigint, p_acc bigint, p_by bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; x public.bank_account_balances; pv jsonb; nw bigint; why text; keep text;
begin
  select * into r from public.shift_reports where id = p_report;
  select * into x from public.bank_account_balances where report_id = p_report and account_id = p_acc;
  if r.id is null or x.report_id is null or x.opening_manual then return false; end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then return false; end if;
  pv := public.app__kt_prev_closing_acc(r, p_acc);
  if pv is null then return false; end if;
  nw := (pv ->> 'closing')::bigint;
  if nw is not distinct from x.opening then return false; end if;

  if exists (select 1 from public.app__gap238_xl(p_report) z where z.item = 'chuyen_khoan') then raise exception '%', public.app__gap238_loi(p_report, 'chuyen_khoan') using hint = 'gap238'; end if;   -- tệp 238
  if coalesce(r.recon_status, '') = 'hoan_thanh'
     or exists (select 1 from public.stc_ca_done d where d.report_id = p_report)
     or exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = 'chuyen_khoan')
     or exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'chuyen_khoan') then
    why := 'Số dư cuối ca trước đổi nên số dư đầu ca này đổi theo (' || coalesce(x.opening::text, 'trống') || ' → ' || nw
           || ') — web tự mở lại Chuyển khoản, cần xem lại rồi Hoàn thành lại';
    keep := coalesce(current_setting('app.ca_auto', true), '');
    perform 1 from public.shift_reports where id = p_report for update;
    perform public.app__stc_undone_sys(p_report);
    begin
      perform public.app__ca_item_reopen(p_report, 'chuyen_khoan', p_by, why);
    exception when others then
      perform set_config('app.ca_auto', keep, true);
      raise exception 'Không đổi được: ca sau (% ngày %) phải đổi số dư đầu theo nhưng không mở lại được — %', r.shift, to_char(r.work_date::date, 'DD/MM'), sqlerrm;
    end;
    perform set_config('app.ca_auto', keep, true);
    delete from public.stc_gap_requests where report_id = p_report and item = 'chuyen_khoan' and status = 'cho_duyet';
  end if;

  update public.bank_account_balances set opening = nw where report_id = p_report and account_id = p_acc;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (p_report, 'ke_toan', 'bank_opening', to_jsonb(x.opening), to_jsonb(nw), 'Tự cập nhật: số dư đầu = số dư cuối ca trước', p_by);
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_fabi_upload(p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare hint_ text; msg_ text; a public.accounts; x jsonb; bid bigint; op text; out jsonb := '[]'; res jsonb; ma text; nm text; pay jsonb; ck bigint; tm bigint; no_ bigint; oth bigint;
begin
  a := public.app__need('ke_toan');
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'Chưa có file nào.'; end if;
  if jsonb_array_length(p_rows) > 100 then raise exception 'Mỗi lần tải tối đa 100 file.'; end if;
  for x in select * from jsonb_array_elements(p_rows) loop
    ma := trim(coalesce(x ->> 'ma_ca', '')); nm := trim(coalesce(x ->> 'store', ''));
    if ma = '' or nm = '' then raise exception 'File thiếu mã ca hoặc tên cửa hàng.'; end if;
    select branch_id into bid from public.fabi_stores where lower(store_name) = lower(nm);
    op := public.app__fabi_ts(x ->> 'open');
    pay := coalesce(x -> 'pay', '[]');
    select coalesce(sum((p ->> 'amount')::bigint) filter (where lower(p ->> 'name') like '%chuyển khoản%'), 0),
           coalesce(sum((p ->> 'amount')::bigint) filter (where lower(trim(p ->> 'name')) = 'tiền mặt'), 0),
           coalesce(sum((p ->> 'amount')::bigint) filter (where lower(trim(p ->> 'name')) = 'nợ'), 0),
           coalesce(sum((p ->> 'amount')::bigint) filter (where lower(p ->> 'name') not like '%chuyển khoản%' and lower(trim(p ->> 'name')) not in ('tiền mặt', 'nợ')), 0)
      into ck, tm, no_, oth from jsonb_array_elements(pay) p;
    -- bước 98: số ghép từ D05 + danh sách ca — có khoá 'tm' / 'ck' / 'no' thì dùng đúng số đó (để trống = không so, không sửa theo Fabi)
    if x ? 'tm' then tm := nullif(x ->> 'tm', '')::bigint; end if;
    if x ? 'ck' then ck := nullif(x ->> 'ck', '')::bigint; end if;
    if x ? 'no' then no_ := nullif(x ->> 'no', '')::bigint; end if;
    -- tệp 238: từng file lưu riêng — ca đã xử lý chênh lệch mà file làm đổi số lệch thì chỉ bỏ file đó
    begin
    insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, open_at, close_at, dau, cuoi, net, ck, tm, no, other, hd, tong, pay, tra_no, sua, bills, uploaded_by, uploaded_at, items, groups)
    values (ma, nm, bid, left(op, 10), public.app__fabi_shift(op), op, public.app__fabi_ts(x ->> 'close'),
            nullif(x ->> 'dau', '')::bigint, nullif(x ->> 'cuoi', '')::bigint, nullif(x ->> 'net', '')::bigint, ck, tm, no_, oth,
            nullif(x ->> 'hd', '')::int, nullif(x ->> 'tong', '')::bigint, pay, coalesce(x -> 'tra_no', '[]'), coalesce(x -> 'sua', '[]'), coalesce(x -> 'bills', '[]'),
            a.id, public.vn_now_text(), coalesce(x -> 'items', '[]'), coalesce(x -> 'groups', '[]'))
    on conflict (ma_ca) do update set store_name = excluded.store_name, branch_id = excluded.branch_id, work_date = excluded.work_date, shift = excluded.shift,
      open_at = excluded.open_at, close_at = excluded.close_at, dau = excluded.dau, cuoi = excluded.cuoi, net = excluded.net, ck = excluded.ck, tm = excluded.tm,
      no = excluded.no, other = excluded.other, hd = excluded.hd, tong = excluded.tong, pay = excluded.pay, tra_no = excluded.tra_no, sua = excluded.sua, bills = excluded.bills,
      uploaded_by = excluded.uploaded_by, uploaded_at = excluded.uploaded_at, items = excluded.items, groups = excluded.groups;
    res := public.app__fabi_apply(ma);
    perform public.app__fabi_cups(ma);   -- bước 49
    perform public.app__gap238_kiem();
    exception when raise_exception then
      get stacked diagnostics hint_ = pg_exception_hint, msg_ = message_text;
      if coalesce(hint_, '') <> 'gap238' or jsonb_array_length(p_rows) = 1 then raise; end if;   -- tải một file (nút chọn file, tiện ích Chrome): báo lỗi thẳng
      out := out || jsonb_build_object('status', 'bi_chan', 'error', msg_, 'ma_ca', ma, 'store', nm, 'branch_code', (select code from public.branches where id = bid), 'work_date', left(op, 10), 'shift', public.app__fabi_shift(op));
      continue;
    end;
    if res ->> 'status' = 'chua_phieu' then
      perform public.app__notify_doi_soat('Ca có trên Fabi nhưng chưa có phiếu chốt ca',
        (select code from public.branches where id = bid) || ' · ca ' || public.app__fabi_shift(op) || ' ' || to_char(left(op, 10)::date, 'DD/MM') || ' (mã ca ' || ma || ').', '/ca?ngay=' || left(op, 10));
    end if;
    out := out || (jsonb_build_object('cups', (select cups from public.fabi_shifts where ma_ca = ma), 'cups_unknown', (select cups_unknown from public.fabi_shifts where ma_ca = ma),
                   'ma_ca', ma, 'store', nm, 'branch_code', (select code from public.branches where id = bid), 'work_date', left(op, 10),
                   'shift', public.app__fabi_shift(op)) || coalesce(res, '{}'::jsonb));
  end loop;
  perform public.app_log('tai_file_fabi', jsonb_array_length(p_rows) || ' ca');
  return out;
end $function$
;

CREATE OR REPLACE FUNCTION public.app_stc_month(p_branch bigint, p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); st text := public.app__fund_start(); d0 text; d1 text; br record; res jsonb;
begin
  if a.id is null then raise exception 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'; end if;
  if not coalesce(public.app__stc_can(p_branch), false) then raise exception 'Bạn không được xem thu chi của cơ sở này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  d0 := greatest(p_month || '-01', st);
  d1 := to_char((p_month || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
  select b.id, coalesce(b.display_code, b.code) code, b.name into br from public.branches b where b.id = p_branch and b.status = 'Đang hoạt động';
  if br.id is null then raise exception 'Không tìm thấy cơ sở.'; end if;

  with r as materialized (   -- mỗi phiếu tính bản đối soát, ngân hàng, kế toán đúng 1 lần
    select x.id, x.work_date, x.shift, x.cash_mode, x.ql_counted, x.ipos_opening, x.opening_cash, x.total_revenue, x.pos_debt,
           public.app__ca_eff(x.id) e, public.app__kt_bank_sum(x) b, public.app__ca_kt_state(x.id) kt,   -- tệp 171: bản gọn (chỉ dùng received / entered / account_count)
           (select to_jsonb(f) from public.fabi_shifts f
             where f.report_id = x.id or (f.report_id is null and f.branch_id = x.branch_id and f.work_date = x.work_date and f.shift = x.shift)
             order by (f.report_id = x.id) desc nulls last limit 1) fb,
           ((select count(distinct s.item) from public.shift_report_results s where s.report_id = x.id and s.item = any(public.app__ca_money_items()))
            >= cardinality(public.app__ca_money_items())) mdone   -- chặng 6.5: đủ 4 mục tiền
      from public.shift_reports x
     where x.branch_id = p_branch and x.status = 'hoan_thanh' and x.work_date between st and d1),
  mv as (   -- khoản thu chi của phiếu (cùng cách đặt khoá mkey như app__tc_moves_x để nối nhóm / đối soát)
    select r.id rid, r.work_date, t.ord, (t.v ->> 'kind') pay, (t.v ->> 'amount')::bigint amt, coalesce(t.v ->> 'note', '') note,
           md5((t.v ->> 'kind') || '|' || (t.v ->> 'amount') || '|' || coalesce(t.v ->> 'note', '')) || '#'
             || row_number() over (partition by r.id, md5((t.v ->> 'kind') || '|' || (t.v ->> 'amount') || '|' || coalesce(t.v ->> 'note', '')) order by t.ord) mkey,
           case when nullif(t.v ->> 'exchange_key', '') is not null then 'doi_tien' else t.v ->> 'auto' end auto
      from r cross join lateral jsonb_array_elements(coalesce(r.e -> 'moves', '[]'::jsonb)) with ordinality t(v, ord)
     where coalesce((t.v ->> 'amount')::bigint, 0) <> 0),
  it as (
    -- doanh thu (phần khách trả tiền mặt / chuyển khoản)
    select r.work_date d, r.id ca, 'thu' book, p.pm, 'dt' col, p.amt amount, 'Doanh thu ca ' || r.shift title,
           case when r.fb is null then 'Theo phiếu (chưa có file Fabi)' else 'Theo phiếu đã đối soát / Fabi' end meta,
           null::text cat, null::bigint cat_type, true checked, false no_cost, null::text status, null::text src_from, false to_qn, null::text recv,
           'f:' || r.id || ':' || p.pm id, 'dt' src
      from r cross join lateral (values ('tm', coalesce((r.e ->> 'pos_cash')::bigint, 0)), ('ck', coalesce((r.e ->> 'pos_transfer')::bigint, 0))) p(pm, amt)
     where p.amt > 0
    union all   -- khoản thu chi phiếu ca
    select mv.work_date, mv.rid, case when mv.amt < 0 then 'chi' else 'thu' end, case when mv.pay = 'chuyen_khoan' then 'ck' else 'tm' end,
           case when mv.auto = 'doi_tien' then 'lc' when mv.auto = 'muon' or dl.id is not null or ln.id is not null then 'no' when mv.amt < 0 then 'chi' else 'khac' end,
           abs(mv.amt), mv.note,
           case when mv.auto = 'luong' then 'Lương trả tiền mặt' when mv.auto = 'muon' then 'Khách mượn tiền két (Nợ TM)' when dl.id is not null then 'Đã thành nợ'
                when ln.id is not null then 'Đã thành cho vay' else 'Phiếu ca' end,
           c.name, c.type_id, coalesce(fc.checked, 0) = 1 or mv.auto in ('doi_tien', 'muon'), coalesce(fc.excluded, case when mv.amt > 0 then 1 else 0 end) = 1,
           null, null, false, null, 'm:' || mv.rid || ':' || mv.mkey, 'move'
      from mv left join public.fin_move_cats fc on fc.report_id = mv.rid and fc.mkey = mv.mkey
      left join public.fin_categories c on c.id = fc.category_id
      left join lateral (select d.id from public.shift_debts d where d.mv_report = mv.rid and d.mv_key = mv.mkey order by d.id limit 1) dl on true
      left join lateral (select l.id from public.branch_loans l where l.report_id = mv.rid and l.mkey = mv.mkey order by l.id limit 1) ln on true
    union all   -- nợ chuyển khoản phát sinh trong ca (cho nợ CK)
    select r.work_date, r.id, 'chi', 'ck', 'no', d.amount, 'Nợ CK – ' || d.table_name, 'Phiếu ca', null, null, true, true, null, null, false, null, 'dn:' || d.id, 'debt'
      from r join public.shift_debts d on d.report_id = r.id and d.kind = 'ck' and d.amount > 0
    union all   -- khách trả nợ trong ca
    select r.work_date, r.id, 'thu', case when d.collect_kind = 'chuyen_khoan' then 'ck' else 'tm' end, 'no', d.amount, d.table_name, case when d.close_note like 'Gán nợ khách trả%' then 'Gán nợ khách trả (quản lý)' else 'Khách trả nợ trong ca' end,
           null, null, true, true, null,
           (select 'ca ' || x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') from public.shift_reports x where x.id = d.report_id), false, null, 'dc:' || d.id, 'debt'
      from r join public.shift_debts d on d.closed_report_id = r.id and d.collect_kind in ('tien_mat', 'chuyen_khoan')
    union all   -- tệp 216: Fabi ghi khách trả nợ trong ca nhưng web chưa gắn khoản nợ nào → tiền phải có của ca
    select r.work_date, r.id, 'thu', fv.pm, 'no', fv.amt, 'Khách trả nợ theo Fabi (chưa gắn khoản nợ)', 'Fabi ghi khách trả nợ trong ca',
           null, null, true, true, null, null, false, null, 'fn:' || r.id || ':' || fv.pm, 'fabi_no'
      from r cross join lateral (select public.app__ca_fabi_no(r.id) j) fq
      cross join lateral (values ('tm', (fq.j ->> 'tm')::bigint), ('ck', (fq.j ->> 'ck')::bigint)) fv(pm, amt)
     where fv.amt > 0
    union all   -- quản lý thu nợ ngoài ca
    select left(d.closed_at, 10), null, 'thu', case when d.collect_kind = 'chuyen_khoan' then 'ck' else 'tm' end, 'no', d.amount, d.table_name, 'Quản lý thu ngoài ca',
           null, null, true, true, null,
           (select 'ca ' || x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') from public.shift_reports x where x.id = d.report_id), false, null, 'dc:' || d.id, 'debt'
      from public.shift_debts d
     where d.branch_id = p_branch and d.closed_at is not null and d.closed_report_id is null and d.collect_kind in ('tien_mat', 'chuyen_khoan') and left(d.closed_at, 10) between st and d1
    union all   -- công nợ quản lý ghi, tiền đưa từ quỹ
    select left(d.created_at, 10), null, 'chi', case when d.kind = 'ck' then 'ck' else 'tm' end, 'no', d.amount,
           (case when d.kind = 'ck' then 'Nợ CK: ' else 'Nợ TM: ' end) || d.table_name, 'Quản lý ghi, tiền đưa từ quỹ', null, null, true, true, null, null, false, null, 'dn:' || d.id, 'debt'
      from public.shift_debts d where d.branch_id = p_branch and d.fund_out = 1 and d.report_id is null and left(d.created_at, 10) between st and d1
    union all   -- cho vay cũ (từ quỹ) và lần trả
    select l.loan_date, null, 'chi', case when l.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'no', l.amount,
           case when l.kind = 'tra_ho' then 'Trả hộ Kho tổng' else 'Cho vay: ' || p.name end, 'Cho vay (cũ)', null, null, true, true, null, null, false, null, 'l:' || l.id, 'loan'
      from public.branch_loans l join public.loan_people p on p.id = l.person_id
     where l.branch_id = p_branch and l.report_id is null and l.from_debt is null and l.loan_date between st and d1
    union all
    select y.pay_date, null, 'thu', case when y.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'no', y.amount, 'Trả nợ vay: ' || p.name, 'Cho vay (cũ)',
           null, null, true, true, null, null, false, null, 'lp:' || y.id, 'loan'
      from public.branch_loan_payments y join public.branch_loans l on l.id = y.loan_id join public.loan_people p on p.id = l.person_id
     where l.branch_id = p_branch and y.pay_date between st and d1
    union all   -- khoản quản lý tạo (kể cả phiếu chi chuyển khoản, điều chỉnh kiểm quỹ); quán chịu / thu khác từ lệch không đổi quỹ nên bỏ
    select e.entry_date, null, case when e.kind = 'chi' then 'chi' else 'thu' end, case when e.pay_method = 'chuyen_khoan' then 'ck' else 'tm' end,
           case when e.kind = 'chi' then 'chi' else 'khac' end, e.amount, e.note,
           case when bo.rid is not null then 'Phiếu chi chuyển khoản · ca ' || bo.shift || ' ' || to_char(bo.wd::date, 'DD/MM') else 'Quản lý tạo' end,
           c.name, c.type_id, true, false, null, null, false, null, 'e:' || e.id, 'entry'
      from public.fin_entries e left join public.fin_categories c on c.id = e.category_id
      left join lateral (select o.report_id rid, x.shift, x.work_date wd from public.shift_bank_outs o join public.shift_reports x on x.id = o.report_id
                          where o.fin_entry_id = e.id limit 1) bo on true
     where e.branch_id = p_branch and e.entry_date between st and d1 and not coalesce(e.no_fund, false)
    union all   -- nhân viên nộp bù khoản âm (tiền mặt)
    select left(s.status_at, 10), null, 'thu', 'tm', 'khac', s.amount, 'NV bù khoản âm: ' || coalesce(em.code || ' – ' || em.name, '?'), 'Nộp bù',
           null, null, true, true, null, null, false, null, 'k:' || s.id, 'shortfall'
      from public.shift_shortfalls s join public.shift_reports x on x.id = s.report_id left join public.employees em on em.id = s.employee_id
     where x.branch_id = p_branch and s.status = 'da_bu' and left(s.status_at, 10) between st and d1
    union all   -- luân chuyển quỹ tiền mặt ↔ tài khoản: 2 vế
    select t.tdate, null, v.book, v.pm, 'lc', t.amount,
           case when t.direction = 'tm_tk' then 'Nộp tiền mặt vào tài khoản' else 'Rút tài khoản ra tiền mặt' end || case when t.note <> '' then ' · ' || t.note else '' end,
           'Luân chuyển quỹ', null, null, true, true, null, null, false, null, 't:' || t.id || ':' || v.book, 'transfer'
      from public.fund_transfers t
      cross join lateral (values ('chi', case when t.direction = 'tm_tk' then 'tm' else 'ck' end), ('thu', case when t.direction = 'tm_tk' then 'ck' else 'tm' end)) v(book, pm)
     where t.branch_id = p_branch and t.tdate between st and d1
    union all   -- phiếu rút cũ = chuyển về Quỹ ngoài
    select w.wdate, null, 'chi', case when w.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', w.amount,
           'Chuyển về Quỹ ngoài' || case when w.note <> '' then ' · ' || w.note else '' end,
           case when w.kind = 'cuoi_thang' then 'Phiếu rút cuối tháng (cũ)' else 'Phiếu rút giữ hộ (cũ)' end,
           null, null, true, true, case when w.status = 'da_nhan' then 'Chủ đã nhận · khoá' else 'Chờ Chủ nhận' end, null, true,
           case when w.status = 'da_nhan' then 'da' else 'cho' end, 'w:' || w.id, 'withdrawal'
      from public.fund_withdrawals w where w.branch_id = p_branch and w.wdate between st and d1
  ),
  g as (   -- chênh lệch mỗi ca từ khoản ở trên
    select r.id, r.work_date, r.shift,
           (r.e ->> 'opening_cash')::bigint start_tm,
           case when r.cash_mode = 'ca' and r.ql_counted is not null then r.ql_counted + public.app__stc_handover_adj(r.id) else (r.e ->> 'cash_counted')::bigint end real_tm,
           case when coalesce((r.b ->> 'account_count')::int, 0) > 0 and (r.b ->> 'entered')::int = (r.b ->> 'account_count')::int then (r.b ->> 'received')::bigint end real_ck,
           coalesce((select sum(case when it.book = 'thu' then it.amount else -it.amount end) from it where it.ca = r.id and it.pm = 'tm'), 0) net_tm,
           coalesce((select sum(case when it.book = 'thu' then it.amount else -it.amount end) from it where it.ca = r.id and it.pm = 'ck'), 0) net_ck
      from r),
  gs as (select * from public.app__gap_rows(p_branch, d0, d1)),
  lech as (
    select g.work_date d, g.id ca, case when v.gap > 0 then 'thu' else 'chi' end book, v.pm, 'lech' col, greatest(abs(v.gap) - coalesce((select sum(mm.amount) from public.gap_matches mm where mm.status = 'da_duyet' and mm.item = case when v.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end
                     and ((v.gap < 0 and mm.short_report = g.id) or (v.gap > 0 and mm.over_report = g.id))), 0), 0) amount,
           case when v.gap > 0 then 'Ca dư tiền' else 'Ca thiếu tiền' end title,
           case when v.pm = 'tm' then 'Tiền mặt thực tế ' || public.app__vnd(g.real_tm) else 'Ngân hàng nhận ' || public.app__vnd(g.real_ck) end meta,
           null::text cat, null::bigint cat_type, true checked, true no_cost,
           coalesce((select case gs.state when 'xong' then 'Đã xử lý' when 'du' then 'Chờ xử lý (dư)' when 'cho_no' then 'Chờ khách trả nợ'
                                 when 'cho_tien' then 'Chờ tiền về' else 'Chờ xử lý · chưa làm phiếu trừ tiền' end
                       from gs where gs.report_id = g.id and gs.item = case when v.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end limit 1),
                    case when abs(v.gap) <= 5000 then 'Lệch nhỏ ≤ 5.000 (coi như khớp)' else null end)
           || case when exists (select 1 from public.gap_matches mm where mm.status = 'cho_duyet' and mm.item = case when v.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end and (mm.short_report = g.id or mm.over_report = g.id))
                     or exists (select 1 from public.stc_gap_requests q where q.status = 'cho_duyet' and q.report_id = g.id and q.item = case when v.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end)
                   then ' · ⏳ chờ Chủ duyệt' else '' end status,
           null::text src_from, false to_qn, null::text recv, 'g:' || g.id || ':' || v.pm id, 'gap' src
      from g cross join lateral (values ('tm', g.real_tm - g.start_tm - g.net_tm), ('ck', g.real_ck - g.net_ck)) v(pm, gap)
     where v.gap is not null and v.gap <> 0),
  allit as (select * from it union all select * from lech),
  ed as (select e.*, public.app__acc_name(e.by_account) by_name from public.stc_edits e where e.branch_id = p_branch),
  vd as (   -- khoản cũ đã bị sửa / xoá: hiện gạch ngang, không cộng
    select v.*, ed.action v_action, ed.by_name v_by, ed.at v_at, ed.reason v_reason
      from ed cross join lateral (
        select ed.old ->> 'entry_date' d, null::bigint ca, case when ed.old ->> 'kind' = 'chi' then 'chi' else 'thu' end book,
               case when ed.old ->> 'pay_method' = 'chuyen_khoan' then 'ck' else 'tm' end pm, case when ed.old ->> 'kind' = 'chi' then 'chi' else 'khac' end col,
               (ed.old ->> 'amount')::bigint amount, ed.old ->> 'note' title, 'Quản lý tạo' meta, ed.old ->> 'category' cat, 'v:' || ed.id id, 'entry' src
         where ed.kind = 'entry'
        union all
        select ed.old ->> 'tdate', null, l.book, l.pm, 'lc', (ed.old ->> 'amount')::bigint,
               case when ed.old ->> 'direction' = 'tm_tk' then 'Nộp tiền mặt vào tài khoản' else 'Rút tài khoản ra tiền mặt' end || case when coalesce(ed.old ->> 'note', '') <> '' then ' · ' || (ed.old ->> 'note') else '' end,
               'Luân chuyển quỹ', null, 'v:' || ed.id || ':' || l.book, 'transfer'
          from (values ('chi', case when ed.old ->> 'direction' = 'tm_tk' then 'tm' else 'ck' end), ('thu', case when ed.old ->> 'direction' = 'tm_tk' then 'ck' else 'tm' end)) l(book, pm)
         where ed.kind = 'transfer'
        union all
        select left(ed.old ->> 'created_at', 10), null, 'chi', case when ed.old ->> 'kind' = 'ck' then 'ck' else 'tm' end, 'no', (ed.old ->> 'amount')::bigint,
               (case when ed.old ->> 'kind' = 'ck' then 'Nợ CK: ' else 'Nợ TM: ' end) || (ed.old ->> 'table_name'), 'Quản lý ghi, tiền đưa từ quỹ', null, 'v:' || ed.id, 'debt'
         where ed.kind = 'debt'
        union all
        select coalesce((select x.work_date from public.shift_reports x where x.id = (ed.old ->> 'closed_report_id')::bigint), left(ed.old ->> 'closed_at', 10)), (ed.old ->> 'closed_report_id')::bigint,
               'thu', case when ed.old ->> 'collect_kind' = 'chuyen_khoan' then 'ck' else 'tm' end, 'no', (ed.old ->> 'amount')::bigint,
               ed.old ->> 'table_name', case when ed.old ->> 'closed_report_id' is not null then 'Gán nợ khách trả (quản lý)' else 'Quản lý thu ngoài ca' end, null, 'v:' || ed.id, 'debt'
         where ed.kind = 'collect'
        union all
        select ed.old ->> 'date', (ed.old ->> 'ca_id')::bigint, ed.old ->> 'book', ed.old ->> 'pm', ed.old ->> 'col', (ed.old ->> 'amount')::bigint,
               ed.old ->> 'title', 'Phiếu ca', ed.old ->> 'cat', 'v:' || ed.id, 'move'
         where ed.kind = 'move') v
     where ed.action in ('sua', 'xoa') and ed.old is not null),
  oldf as (   -- Sổ quỹ cũ: số dư cuối mỗi ngày (để so)
    select f.d, sum(f.amount) filter (where f.method = 'tien_mat') tm, sum(f.amount) filter (where f.method = 'chuyen_khoan') ck
      from public.app__fund_rows(p_branch, st, least(d1, to_char(public.vn_now(), 'YYYY-MM-DD'))) f group by f.d)
  select jsonb_build_object(
    'branch', jsonb_build_object('id', br.id, 'code', br.code, 'name', br.name),
    'branches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code)) order by b.sort_order)
                            from public.branches b where b.status = 'Đang hoạt động' and coalesce(public.app__stc_can(b.id), false)), '[]'),
    'owner', a.system_role = 'chu',
    'month', p_month, 'from', d0, 'to', d1, 'locked', coalesce(public.app__fin_locked(p_branch, d0), false),
    'opening', jsonb_build_object(
       'tm', coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = 'tien_mat'), 0)
             + coalesce((select sum(case when x.book = 'thu' then x.amount else -x.amount end) from allit x where x.pm = 'tm' and x.d < d0), 0),
       'ck', coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = 'chuyen_khoan'), 0)
             + coalesce((select sum(case when x.book = 'thu' then x.amount else -x.amount end) from allit x where x.pm = 'ck' and x.d < d0), 0)),
    'cas', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'date', r.work_date, 'shift', r.shift,
        'staff', (select string_agg(em.name, ', ' order by em.code) from jsonb_array_elements(coalesce(r.e -> 'staff', '[]'::jsonb)) s
                    join public.employees em on em.id = (s ->> 'employee_id')::bigint where coalesce((s ->> 'worked')::boolean, true)),
        'cash_mode', coalesce(r.cash_mode, 'ngay'), 'ql_counted', r.ql_counted, 'nv_counted', (r.e ->> 'cash_counted')::bigint,
        'start_tm', g.start_tm, 'real_tm', g.real_tm,
        'nv', jsonb_build_object('opening', coalesce((r.e ->> 'ipos_opening')::bigint, (r.e ->> 'opening_cash')::bigint), 'revenue', (r.e ->> 'total_revenue')::bigint, 'debt', coalesce((r.e ->> 'pos_debt')::bigint, 0)),
        'nv_raw', jsonb_build_object('opening', coalesce(r.ipos_opening, r.opening_cash), 'revenue', r.total_revenue, 'debt', coalesce(r.pos_debt, 0)),
        'blame', (select to_jsonb(ob) || jsonb_build_object('by', public.app__acc_name(ob.by_account)) from public.stc_open_blame ob where ob.report_id = r.id),
        'fabi', jsonb_build_object('has', r.fb is not null, 'opening', (r.fb ->> 'dau')::bigint, 'revenue', (r.fb ->> 'net')::bigint,
                  'tm', (r.fb ->> 'tm')::bigint, 'ck', (r.fb ->> 'ck')::bigint, 'debt', coalesce((r.fb ->> 'no')::bigint, 0),
                  'edited_bills', coalesce(jsonb_array_length(case when jsonb_typeof(r.fb -> 'sua') = 'array' then r.fb -> 'sua' end), 0)),
        'bank_ck', g.real_ck, 'kt_wait', not coalesce((r.kt ->> 'ready')::boolean, true), 'kt_missing', r.kt -> 'missing',
        'recon_money_done', r.mdone,
        'fixes', public.app__stc_fix_json(r.id), 'ticks', coalesce((select jsonb_agg(tk.item order by tk.item) from public.stc_ca_ticks tk where tk.report_id = r.id), '[]'::jsonb),
        'done', case when r.mdone then (select jsonb_build_object('by', coalesce(public.app__acc_name(dn.by_account), ''), 'at', dn.at) from public.stc_ca_done dn where dn.report_id = r.id) end) order by r.work_date, array_position(public.app__shifts(), r.shift))
      from r join g on g.id = r.id where r.work_date >= d0), '[]'),
    'shortfalls', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'report_id', s.report_id, 'date', x.work_date, 'shift', x.shift,
        'item', s.item, 'employee_id', s.employee_id, 'name', coalesce(em.name, '?'), 'amount', s.amount, 'status', s.status, 'reply', s.reply,
        'reason', s.reason, 'note', s.status_note, 'move_mkey', s.move_mkey) order by x.work_date, s.id)
      from public.shift_shortfalls s join public.shift_reports x on x.id = s.report_id left join public.employees em on em.id = s.employee_id
     where x.branch_id = p_branch and x.work_date between d0 and d1 and s.status <> 'huy'), '[]'),
    'ca_debts', coalesce((with recursive cr as (
          select x.id from public.shift_reports x where x.branch_id = p_branch and x.work_date between d0 and d1),
        tree as (
          select g.id root, g.id, g.amount, g.closed_at from public.shift_debts g
           where g.report_id in (select id from cr) and g.split_from is null and g.amount > 0
          union all
          select t.root, c.id, c.amount, c.closed_at from public.shift_debts c join tree t on c.split_from = t.id)
      select jsonb_agg(q.z order by q.rid, q.t, q.did) from (
        select jsonb_build_object('report_id', g.report_id, 't', 'moi', 'id', g.id, 'who', g.table_name, 'kind', coalesce(g.kind, 'bill'),
                 'amount', s.amt, 'left', s.lft, 'pm', null, 'from', null, 'grp', g.grp, 'person_id', g.person_id, 'sorted', (g.sorted_at is not null or g.grp = 'khach'), 'content', g.content,
                   'edit', (select jsonb_build_object('action', case l.action when 'bao_no_them' then 'them' else 'sua' end, 'by', coalesce(public.app__acc_name(l.by_account), ''),
                                    'at', l.at, 'reason', regexp_replace(coalesce(l.reason, ''), '^Sổ thu chi: ', ''),
                                    'old_amount', (l.before ->> 'amount')::bigint, 'old_kind', l.before ->> 'kind')
                              from public.shift_recon_log l
                             where l.report_id = g.report_id and l.action in ('bao_no_sua', 'bao_no_them') and l.reason like 'Sổ thu chi: %' and (l.after ->> 'id')::bigint = g.id
                             order by l.id desc limit 1)) z, g.report_id rid, 'moi' t, g.id did
          from public.shift_debts g
          join (select root, sum(amount) amt, coalesce(sum(amount) filter (where closed_at is null), 0) lft from tree group by root) s on s.root = g.id
        union all
        select jsonb_build_object('report_id', g.closed_report_id, 't', 'tra', 'id', g.id, 'who', g.table_name, 'kind', coalesce(g.kind, 'bill'),
                 'amount', g.amount, 'left', 0, 'pm', g.collect_kind,
                 'from', case when o.id is not null then 'ca ' || o.shift || ' ' || to_char(o.work_date::date, 'DD/MM') else 'quản lý ghi' end),
               g.closed_report_id, 'tra', g.id
          from public.shift_debts g left join public.shift_reports o on o.id = g.report_id
         where g.closed_report_id in (select id from cr) and coalesce(g.report_id, 0) <> g.closed_report_id and g.amount > 0
          union all
          select jsonb_build_object('report_id', l.report_id, 't', 'xoa', 'id', (l.before ->> 'id')::bigint, 'who', l.before ->> 'table_name', 'kind', coalesce(l.before ->> 'kind', 'bill'),
                   'amount', (l.before ->> 'amount')::bigint, 'left', 0, 'pm', null, 'from', null,
                   'edit', jsonb_build_object('action', case when l.field = 'luan_chuyen' then 'doi' else 'xoa' end, 'by', coalesce(public.app__acc_name(l.by_account), ''),
                                              'at', l.at, 'reason', regexp_replace(coalesce(l.reason, ''), '^Sổ thu chi: ', ''))),
                 l.report_id, 'xoa', (l.before ->> 'id')::bigint
            from public.shift_recon_log l
           where l.report_id in (select id from cr) and l.action = 'bao_no_xoa' and l.reason like 'Sổ thu chi: %') q), '[]'),
    'debt_paid', coalesce((select jsonb_object_agg(g.id::text, jsonb_build_object('date', coalesce(x.work_date, left(g.closed_at, 10)), 'shift', x.shift, 'pm', g.collect_kind))
        from public.shift_debts g left join public.shift_reports x on x.id = g.closed_report_id left join public.shift_reports o on o.id = g.report_id
       where g.branch_id = p_branch and g.closed_at is not null
         and (left(g.closed_at, 10) >= d0 or coalesce(o.work_date, left(g.created_at, 10)) >= d0)), '{}'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'date', v.d, 'ca_id', v.ca, 'book', v.book, 'pm', v.pm, 'col', v.col, 'amount', v.amount,
        'title', v.title, 'meta', v.meta, 'cat', v.cat, 'void', true, 'src', v.src,
        'void_info', jsonb_build_object('action', v.v_action, 'by', v.v_by, 'at', v.v_at, 'reason', v.v_reason)) order by v.d, v.id)
      from vd v where v.d >= d0 and v.amount > 0), '[]')
      || coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'date', x.d, 'ca_id', x.ca, 'book', x.book, 'pm', x.pm, 'col', x.col, 'amount', x.amount,
        'title', x.title, 'meta', x.meta, 'cat', x.cat, 'cat_type', x.cat_type, 'checked', x.checked, 'no_cost', x.no_cost, 'status', x.status,
        'from', x.src_from, 'who', null, 'to_qn', x.to_qn, 'recv', x.recv, 'src', x.src,
        'edit', (select jsonb_build_object('action', e.action, 'by', e.by_name, 'at', e.at, 'reason', e.reason, 'old_amount', (e.old ->> 'amount')::bigint)
                   from ed e where e.ref = case when x.id like 'm:%' then x.id else split_part(x.id, ':', 1) || ':' || split_part(x.id, ':', 2) end and e.action in ('them', 'sua') order by e.id desc limit 1),

        'gross', case when x.col = 'lech' then x.amount + coalesce((select sum(mm.amount) from public.gap_matches mm where mm.status = 'da_duyet' and mm.item = case when x.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end
                   and ((x.book = 'chi' and mm.short_report = x.ca) or (x.book = 'thu' and mm.over_report = x.ca))), 0) end,
        'gap', case when x.col = 'lech' then (select jsonb_build_object('item', s.item, 'kind', s.kind, 'total', s.total, 'remain', s.remain,
            'avail', public.app__gap_con(x.ca, s.item, s.kind, true, null),   -- tệp 238: trừ phần lệch giao ca chưa chọn ca chịu
            'people', (select jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'rank', e.rank, 'role', st.role, 'chot', e.id = (select ac.employee_id from public.shift_reports cr join public.accounts ac on ac.id = cr.completed_by where cr.id = x.ca)) order by e.code) from public.shift_report_staff st join public.employees e on e.id = st.employee_id
                        where st.report_id = x.ca and coalesce(st.worked, 1) = 1),
            'tl', (select jsonb_agg(jsonb_build_object('id', sf.id, 'name', e.name, 'amount', sf.amount, 'status', sf.status, 'reply', sf.reply) order by sf.id) from public.shift_shortfalls sf
                     left join public.employees e on e.id = sf.employee_id where sf.report_id = x.ca and sf.item = s.item and sf.status <> 'huy'),
            'decisions', (select jsonb_agg(jsonb_build_object('id', gd.id, 'kind', gd.kind, 'amount', gd.amount, 'auto', coalesce(gd.auto, false)) order by gd.id) from public.gap_decisions gd where gd.report_id = x.ca and gd.item = s.item),
            'matches', (select jsonb_agg(jsonb_build_object('id', mm.id, 'amount', mm.amount, 'status', mm.status, 'side', case when mm.short_report = x.ca then 'thieu' else 'du' end,
                          'with', (select 'ca ' || o.shift || ' ' || to_char(o.work_date::date, 'DD/MM') from public.shift_reports o where o.id = case when mm.short_report = x.ca then mm.over_report else mm.short_report end)) order by mm.id)
                        from public.gap_matches mm where mm.item = s.item and (mm.short_report = x.ca or mm.over_report = x.ca)),
            'qc_wait', (select jsonb_agg(jsonb_build_object('id', q.id, 'amount', q.amount, 'by', public.app__acc_name(q.created_by))) from public.stc_gap_requests q
                         where q.report_id = x.ca and q.item = s.item and q.status = 'cho_duyet'),
            'cands', (select jsonb_agg(jsonb_build_object('report', o.report_id, 'label', 'ca ' || o.shift || ' ' || to_char(o.work_date::date, 'DD/MM'),
                         'amount', greatest(o.remain - o.mp - coalesce((select sum(q.amount) from public.stc_gap_requests q where q.report_id = o.report_id and q.item = o.item and q.status = 'cho_duyet'), 0), 0)) order by o.work_date, o.report_id)
                       from gs o where o.item = s.item and o.kind <> s.kind and o.report_id <> x.ca and abs(o.work_date::date - s.work_date::date) <= 3 and o.remain > 0),
            'has_tl', exists (select 1 from public.shift_shortfalls sf where sf.report_id = x.ca and sf.item = s.item and sf.status <> 'huy'),
            'has_thu', exists (select 1 from public.gap_decisions gd where gd.report_id = x.ca and gd.item = s.item and gd.kind = 'thu_khac'),
            'debts', (select jsonb_agg(jsonb_build_object('id', d.id, 'who', d.table_name, 'amount', d.amount) order by d.id) from public.shift_debts d
                       where d.closed_report_id = x.ca and d.collect_kind = s.item and d.close_note like 'Gán nợ khách trả%'))
          from gs s where s.report_id = x.ca and s.item = case when x.pm = 'tm' then 'tien_mat' else 'chuyen_khoan' end limit 1) end,
        'can_edit', x.ca is null and not coalesce(public.app__fin_locked(p_branch, x.d), false)
                    and (x.src = 'transfer' or (x.src = 'entry' and x.meta = 'Quản lý tạo') or (x.src = 'debt' and (x.id like 'dn:%' or x.id like 'dc:%')))
         or (x.src = 'debt' and x.id like 'dc:%' and x.meta = 'Gán nợ khách trả (quản lý)' and not coalesce(public.app__fin_locked(p_branch, x.d), false))
         or (x.src = 'move' and x.meta = 'Phiếu ca' and x.col in ('chi', 'khac') and not coalesce(public.app__fin_locked(p_branch, x.d), false)
             and exists (select 1 from r where r.id = x.ca and r.mdone))) order by x.d, x.ca nulls last, x.id)
      from allit x where x.d >= d0 and (x.amount > 0 or x.col = 'lech')), '[]'),
    'people', coalesce((select jsonb_agg(jsonb_build_object('name', p.name, 'no_remind', p.nr, 'open', p.open, 'n', p.n) order by p.nr desc, p.name)
      from (select min(trim(d.table_name)) name, bool_or(d.grp <> 'khach') nr,
                   coalesce(sum(d.amount) filter (where d.closed_at is null), 0) open, count(*) filter (where d.closed_at is null) n
              from public.shift_debts d where d.branch_id = p_branch and trim(coalesce(d.table_name, '')) <> ''
               and (d.closed_at is null or d.grp <> 'khach') group by lower(trim(d.table_name))) p), '[]'),
    'open_debts', coalesce((select jsonb_agg(jsonb_build_object('id', 'd:' || d.id, 'who', d.table_name, 'kind', coalesce(d.kind, 'bill'), 'amount', d.amount, 'left', d.amount,
        'date', coalesce(x.work_date, left(d.created_at, 10)),
        'from', case when x.id is not null then 'ca ' || x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') else 'quản lý ghi' end,
        'no_remind', coalesce(d.family, 0) = 1 or coalesce(d.grp, 'khach') <> 'khach') order by coalesce(x.work_date, left(d.created_at, 10)))
      from public.shift_debts d left join public.shift_reports x on x.id = d.report_id
     where d.branch_id = p_branch and d.closed_at is null and d.amount > 0
       and not exists (select 1 from public.shift_debts z where z.split_from = d.id)), '[]'),
    'compare', jsonb_build_object(
       'fund_days', coalesce((select jsonb_agg(jsonb_build_object('date', q.d, 'tm', q.tm, 'ck', q.ck) order by q.d)
          from (select o.d,
                       coalesce((select f.amount from public.fund_openings f where f.branch_id = p_branch and f.method = 'tien_mat'), 0) + sum(coalesce(o.tm, 0)) over w tm,
                       coalesce((select f.amount from public.fund_openings f where f.branch_id = p_branch and f.method = 'chuyen_khoan'), 0) + sum(coalesce(o.ck, 0)) over w ck
                  from oldf o window w as (order by o.d rows between unbounded preceding and current row)) q
         where q.d >= d0), '[]'),
       'gaps', coalesce((select jsonb_agg(jsonb_build_object('ca_id', gs.report_id, 'pm', case when gs.item = 'tien_mat' then 'tm' else 'ck' end, 'lech', gs.lech, 'state', gs.state)) from gs), '[]'))
  ) into res;
  return res || jsonb_build_object('gap_du', public.app__gap238_du_thang(p_branch, d0, d1));   -- tệp 238: phần đã xử lý nhiều hơn số lệch
end $function$
;

CREATE OR REPLACE FUNCTION public.app_bang_cong(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f text; t text; j jsonb;
begin
  a := public.app__need(null);
  if not (public.app_can('bao_cao') or public.app__cv_classify_can()) then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  j := jsonb_build_object('month', p_month, 'can_resolve', public.app__cv_classify_can(), 'is_owner', a.system_role = 'chu',
    'khoa', (select jsonb_build_object('qua_han', to_char(public.vn_now(), 'YYYY-MM-DD') > to_char(f::date + interval '1 month' + interval '4 days', 'YYYY-MM-DD'), 'mo', k.month is not null, 'ly_do', k.reason, 'boi', public.app__acc_name(k.by_account), 'luc', k.at)
               from (select 1) z left join public.luong_mo_khoa k on k.month = p_month),   -- tệp 237
    'rows', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t)),
      tn as materialized (select * from public.app__cv_tinh(f, t)),   -- tệp 237: dòng còn khớp, giờ thật
      tm as materialized (select d.report_id, d.employee_id from public.app__tm_dien(f, t) d where not d.hrm),   -- tệp 233
      tt as materialized (select c.report_id, c.employee_id, sum(c.amount) tien from public.app__tm_ct(f, t) c where c.con group by 1, 2)
      select jsonb_agg(x order by x ->> 'code') from (
        select jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash, 'status', e.status,
          'shifts', count(*) filter (where w.worked and not w.ft_phu), 'hours', coalesce(sum(w.hours) filter (where w.worked), 0),   -- tệp 227
          'red_hours', coalesce(sum(w.hours) filter (where w.worked and w.red), 0), 'red', count(*) filter (where w.worked and w.red),
          'pending', count(*) filter (where w.worked and not w.official),
          'cash_paid', coalesce(sum(w.cash) filter (where w.worked), 0)   -- bước 90: + khoản Chi lương tiền mặt gán cho người này ở Thu chi
             + coalesce((select sum(abs(m.amount)) from public.app__tc_moves_x(null, f, t) m join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
                          where fc.employee_id = e.id and m.pay = 'tien_mat' and m.amount < 0), 0),
          'absent', count(*) filter (where not w.worked and not w.swapped and not w.moved),   -- 194, tệp 228
          'x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0),
          'deduct_hours', coalesce((select sum(c.deduct_hours) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0),
          'fine', coalesce((select sum(c.fine) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0))
          || jsonb_build_object('tm_ca', count(*) filter (where w.worked and w.tm), 'tm_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm), 0), 'tm_paid', case when public.app__cv_approve_can() then coalesce(sum(w.tm_tien) filter (where w.worked and w.tm), 0) end,   -- số tiền: chỉ Chủ / Quản lý tổng
               'tm_thieu_ca', count(*) filter (where w.worked and w.tm and w.tm_tien = 0), 'tm_thieu_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm and w.tm_tien = 0), 0),
               'thu_lai', case when public.app__cv_approve_can() then coalesce(jsonb_agg(jsonb_build_object('report_id', w.rid, 'date', w.ngay, 'shift', w.ca, 'branch', w.quan, 'tien', w.cash) order by w.ngay, w.rid) filter (where w.worked and w.cash > 0 and not w.tm and w.ngay >= '2026-11-01'), '[]'::jsonb) else '[]'::jsonb end,   -- tệp 237: ca qua HRM mà còn ô tiền mặt: phải thu lại (số tiền: chỉ Chủ / Quản lý tổng)
               'tm_x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                         join tm on tm.report_id = c.report_id and tm.employee_id = c.helper_id where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0)) x
          from public.employees e
          join (select (s ->> 'employee_id')::bigint eid, r.id rid, r.work_date ngay, r.shift ca, (select coalesce(bq.display_code, bq.code) from public.branches bq where bq.id = r.branch_id) quan, coalesce((s ->> 'worked')::boolean, true) worked, coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')) hours,
                       coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,
                       (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)
                        and exists (select 1 from gn g2 where g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id and g2.employee_id = (s ->> 'employee_id')::bigint)
                        and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                         where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason <> 'doi_ca')) moved,
                       coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) cash,
                       exists (select 1 from tm where tm.report_id = r.id and tm.employee_id = (s ->> 'employee_id')::bigint) tm,   -- tệp 233: ca trả tiền mặt và tiền đã ghép
                       coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> 'employee_id')::bigint), 0) + coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) tm_tien,
                       exists (select 1 from public.shift_report_checks k where k.report_id = r.id and k.item = 'nhan_su') official,
                       exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason = 'doi_ca') swapped   -- 194
                  from public.shift_reports r cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                  left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
                 where r.status = 'hoan_thanh' and r.work_date between f and t) w on w.eid = e.id
         group by e.id) q), '[]'),
    'covers', coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('date', r.work_date, 'shift', r.shift,
                  'branch', coalesce(b.display_code, b.code), 'approved', v.ok_at is not null, 'open', public.app__cv_open(r.work_date), 'nghi_tinh', tn.nghi, 'thay_tinh', tn.thay,   -- tệp 237
                  'hours', tn.gio, 'x2', c.x2 and tn.thay, 'deduct_hours', case when tn.nghi then c.deduct_hours else 0 end, 'fine', case when tn.nghi then c.fine else 0 end) order by r.work_date, r.shift, c.id)
                from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
                join public.app__cv_tinh(f, t) tn on tn.id = c.id left join public.shift_cover_reviews v on v.report_id = c.report_id
               where r.work_date between f and t), '[]'));
  -- tệp 238 (2b): Trừ âm tiền — mọi phiếu trừ lương còn hiệu lực của tháng (theo ngày của ca), mọi cơ sở
  return jsonb_set(j, '{rows}', coalesce((
    with am as materialized (select s.employee_id e, sum(s.amount)::bigint tien, jsonb_agg(jsonb_build_object('report_id', r.id, 'date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code), 'item', public.app__ca_item_label(s.item), 'tien', s.amount) order by r.work_date, r.id, s.id) ct
        from public.shift_shortfalls s join public.shift_reports r on r.id = s.report_id join public.branches b on b.id = r.branch_id
       where s.status = 'tru_luong' and r.work_date between f and t group by 1),
    g as (select x, (x ->> 'employee_id')::bigint e from jsonb_array_elements(j -> 'rows') x),
    h as (select g.x || jsonb_build_object('tru_am', coalesce(am.tien, 0), 'am', coalesce(am.ct, '[]'::jsonb)) x from g left join am on am.e = g.e
      union all   -- bị trừ nhưng tháng này không có ca nào
      select jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash, 'status', e.status, 'shifts', 0, 'hours', 0, 'red_hours', 0, 'red', 0, 'pending', 0, 'cash_paid', 0, 'absent', 0, 'x2_hours', 0, 'deduct_hours', 0, 'fine', 0,
          'tm_ca', 0, 'tm_hours', 0, 'tm_paid', case when public.app__cv_approve_can() then 0 end, 'tm_thieu_ca', 0, 'tm_thieu_hours', 0, 'thu_lai', '[]'::jsonb, 'tm_x2_hours', 0, 'tru_am', am.tien, 'am', am.ct)
        from am join public.employees e on e.id = am.e where not exists (select 1 from g where g.e = am.e))
    select jsonb_agg(h.x order by h.x ->> 'code') from h), '[]'::jsonb));
end $function$
;

insert into public.app_migrations(file) values ('238_tru_luong_phan_2.sql') on conflict (file) do nothing;

  $m238$;
  t2 := clock_timestamp();

  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    for b in select id, coalesce(display_code, code) ma from public.branches order by id loop
      c := to_char((m || '-01')::date + interval '1 month' - interval '1 day', 'YYYY-MM-DD');
      f := public.app__fin_full(b.id, m);
      insert into _so238 values
        (2, b.ma || ' ' || m, 'lệch + xử lý từng ca', (select count(*) || ' dòng · lệch ' || coalesce(sum(g.lech), 0) || ' · trừ lương ' || coalesce(sum(g.tl), 0) || ' · quyết định ' || coalesce(sum(g.dcs), 0) || ' · ghép ' || coalesce(sum(g.mt), 0) || ' · còn ' || coalesce(sum(g.remain), 0) || ' · ' || coalesce(left(md5(string_agg(g::text, '|' order by g.report_id, g.item)), 8), '-') from public.app__gap_rows(b.id, m || '-01', c) g)),
        (2, b.ma || ' ' || m, 'chi phí + lãi', coalesce(f #>> '{totals,chi}', f ->> 'chi', '-') || ' · ' || coalesce(f #>> '{totals,profit}', f ->> 'profit', '-') || ' · ' || left(md5((f - 'at')::text), 8)),
        (2, b.ma || ' ' || m, 'tồn quỹ', public.app__fund_balance(b.id, 'tien_mat', c) || ' · ' || public.app__fund_balance(b.id, 'chuyen_khoan', c));
    end loop;
    j := public.app_bang_cong(m);
    insert into _so238 select 2, m, 'bảng công mã ' || (r ->> 'employee_id'), left(md5((r - 'tru_am' - 'am')::text), 8) from jsonb_array_elements(j -> 'rows') r where (r ->> $q$hours$q$)::numeric <> 0 or (r ->> $q$shifts$q$)::int <> 0 or (r ->> $q$absent$q$)::int <> 0;
  end loop;
  select count(*), string_agg(coalesce(a.noi, d.noi) || ' ' || coalesce(a.muc, d.muc) || ': ' || coalesce(a.so, '-') || ' → ' || coalesce(d.so, '-'), E'\n') into n, kq
    from (select * from _so238 where lan = 1) a full join (select * from _so238 where lan = 2) d on d.noi = a.noi and d.muc = a.muc where a.so is distinct from d.so;
  select count(*) into tong from _so238 where lan = 1;
  -- cột Trừ âm tiền (mã nhân viên, không tên) so với bảng phiếu trừ lương
  for m in select unnest(array['2026-10', '2026-11', '2026-12']) loop
    j := public.app_bang_cong(m);
    am := coalesce(am || E'\n', '') || m || ': cột ' || coalesce((select sum((r ->> 'tru_am')::bigint) from jsonb_array_elements(j -> 'rows') r), 0) || ' · bảng phiếu ' || coalesce((select sum(s.amount) from public.shift_shortfalls s join public.shift_reports q on q.id = s.report_id where s.status = 'tru_luong' and left(q.work_date, 7) = m), 0)
      || ' · từng mã: ' || coalesce((select string_agg((r ->> 'employee_id') || '=' || (r ->> 'tru_am'), ', ' order by (r ->> 'employee_id')::bigint) from jsonb_array_elements(j -> 'rows') r where (r ->> 'tru_am')::bigint <> 0), 'không có');
  end loop;
  -- dữ liệu đang sai
  select count(*), string_agg('ca ' || r.id || ' (' || coalesce(q.display_code, q.code) || ' ' || r.work_date || ' ' || r.shift || ') ' || d.item || ': lệch ' || d.lech || ', đã xử lý ' || d.done, E'\n' order by r.work_date, r.id) into n1, s1
    from public.shift_reports r join public.branches q on q.id = r.branch_id cross join lateral public.app__gap238_du(r.id) d where r.status = 'hoan_thanh';
  select count(*), string_agg('ca ' || r.id || ' ' || r.work_date || ' ' || s.item || ' ' || s.amount || ' ' || s.status, E'\n' order by r.work_date, r.id) into n2, s2
    from public.shift_shortfalls s join public.shift_reports r on r.id = s.report_id where s.status <> 'huy' and s.item in ('tien_mat', 'chuyen_khoan')
     and not exists (select 1 from jsonb_array_elements(public.app__ca_staff(r.id)) e where (e ->> 'employee_id')::bigint = s.employee_id and coalesce((e ->> 'worked')::boolean, true));
  select count(*), string_agg('ca ' || r.id || ' ' || r.work_date || ' ' || s.item || ' ' || s.amount, E'\n' order by r.work_date, r.id) into n3, s3 from public.shift_shortfalls s join public.shift_reports r on r.id = s.report_id where s.status = 'da_bu';
  raise exception 'REPORT>> so % dòng, khác % · đọc trước % ms, nạp 238 % ms, đọc sau % ms%', tong, n, round(extract(epoch from t1 - t0) * 1000), round(extract(epoch from t2 - t1) * 1000), round(extract(epoch from clock_timestamp() - t2) * 1000),
    E'\n' || coalesce(kq, '(không số nào đổi)') || E'\nTRỪ ÂM TIỀN\n' || am || E'\nXỬ LÝ NHIỀU HƠN SỐ LỆCH: ' || n1 || E'\n' || coalesce(s1, '-') || E'\nTRỪ NGƯỜI KHÔNG CÓ TRONG CA: ' || n2 || E'\n' || coalesce(s2, '-') || E'\nĐÃ NỘP BÙ (cũ): ' || n3 || E'\n' || coalesce(s3, '-');
end $t238$;
