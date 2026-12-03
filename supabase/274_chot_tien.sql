-- 274 — Luật chốt tiền, đợt 2 (anh Tiến chốt 03/12/2026, luật 4): quản lý bấm CHỐT TIỀN ở Chốt tháng trước khi Chủ chốt tháng. Áp dụng từ tháng 11/2026.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md (Đợt 2 + phần "lệch quỹ cuối tháng" của Đợt 1b). VÙNG KHOÁ 1 (tiền đối soát).
-- PHẢI chạy SAU tệp 273.
--  1. Bảng fin_money_closes (một dòng = quán + tháng đã Chốt tiền; giữ tổng sổ quỹ tiền mặt / tài khoản của tháng lúc chốt) + nhật ký fin_money_close_log.
--  2. Điều kiện Chốt tiền (app__tien_dk) là DANH SÁCH VIỆC cùng dạng (app__tien_viec), Chốt tiền kiểm bằng chính danh sách đó: mọi ca dự kiến có phiếu + đã gửi (thiếu phiếu chưa ghi Quán nghỉ / lý do, phiếu chốt dở đều chặn);
--     mọi ca đã gửi Hoàn thành đối soát (đếm theo stc_ca_done); không còn nợ khách của tháng chưa xử lý; không còn khoản chưa xếp hạng mục; không còn chênh lệch ca đang chờ xử lý; tháng đã hết. Lúc bấm quản lý xác nhận đã rút hết tiền mặt và tài khoản.
--     app_fin_tien_xem (đọc), app_fin_tien_chot (chốt — kiểm lại trong cùng giao dịch), app_fin_tien_mo (mở lại, lý do bắt buộc, trước khi Chủ chốt tháng).
--  3. Khoá: tháng đã Chốt tiền thì quản lý / Quản lý tổng / kế toán không sửa được tiền của tháng đó (app__stc_ds_need + trigger z_tien_khoa):
--     khoản ngoài ca, phiếu rút, xếp hạng mục bị chặn hẳn; các bảng khác chỉ chặn khi làm đổi sổ quỹ của tháng (như khoá tháng đã chốt của tệp 268).
--     Chủ sửa được: dấu Chốt tiền GIỮ, nhật ký 'chu_sua', báo người đã Chốt tiền (Q3). Đường hệ thống: cờ phiên app.tien_he_thong (đợt 4 dùng).
--  4. Lệch quỹ cuối tháng (theo sổ − tổng các phiếu rút cuối tháng) chỉ thành dòng lệch khi quản lý Chốt tiền. Tháng ≤ 11/2026 giữ cách của tệp 267
--     (có phiếu rút cuối tháng là có dòng lệch) để tồn quỹ tháng 11 đã về 0 không đổi.
--  5. Khung rút tiền của Chốt tháng trả danh sách nhiều phiếu (slips[]), kèm dấu Chốt tiền. Chủ chốt tháng: phải có Chốt tiền.
-- Chạy lại nhiều lần không sao. Không đổi dữ liệu có sẵn.
set local lock_timeout = '3s';

create table if not exists public.fin_money_closes (
  branch_id bigint not null references public.branches(id),
  month text not null,
  by_account bigint, at text not null default public.vn_now_text(), note text,
  rows_tm bigint not null default 0, rows_ck bigint not null default 0,   -- tổng các dòng sổ quỹ (gốc) của tháng — đổi thì là có người sửa tiền của tháng
  primary key (branch_id, month));
create table if not exists public.fin_money_close_log (
  id bigserial primary key,
  branch_id bigint not null, month text not null,
  action text not null check (action in ('chot', 'mo', 'tu_mo', 'chu_sua')),
  by_account bigint, at text not null default public.vn_now_text(), detail jsonb);
alter table public.fin_money_closes enable row level security;
alter table public.fin_money_close_log enable row level security;
revoke all on public.fin_money_closes, public.fin_money_close_log from public, anon, authenticated;
revoke all on sequence public.fin_money_close_log_id_seq from public, anon, authenticated;

-- ===== 3. Khoá =====
create or replace function public.app__tien_he_thong() returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(current_setting('app.tien_he_thong', true), '') = '1' $$;
-- tháng đã Chốt tiền mà người đang làm không được sửa (không phải Chủ, không phải đường hệ thống; phiên không có tài khoản = nạp / khôi phục dữ liệu → không chặn)
create or replace function public.app__tien_locked(p_branch bigint, p_date text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_branch is not null and p_date is not null
     and exists (select 1 from public.fin_money_closes c where c.branch_id = p_branch and c.month = left(p_date, 7))
     and not public.app__tien_he_thong()
     and coalesce((select coalesce(a.system_role, '') <> 'chu' from public.accounts a where a.id = (public.app_account()).id), false) $$;

create or replace function public.app__tien_tong(p_branch bigint, p_month text, out tm bigint, out ck bigint) language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(r.amount) filter (where r.method = 'tien_mat'), 0)::bigint, coalesce(sum(r.amount) filter (where r.method = 'chuyen_khoan'), 0)::bigint
    from public.app__fund_rows_goc(p_branch, p_month || '-01', public.app__thang_cuoi(p_month)) r $$;

-- p_cung: chặn mọi thay đổi (khoản ngoài ca, phiếu rút, xếp hạng mục); không cứng: chỉ chặn khi sổ quỹ của tháng đổi
create or replace function public.app__tien_kiem(p_branch bigint, p_date text, p_cung boolean, p_bang text, p_cu jsonb, p_moi jsonb)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare m text := left(p_date, 7); c public.fin_money_closes; t record; a public.accounts := public.app_account(); k text;
begin
  if p_branch is null or p_date is null or p_date !~ '^\d{4}-\d{2}' then return; end if;
  select * into c from public.fin_money_closes x where x.branch_id = p_branch and x.month = m;
  if c.branch_id is null then return; end if;
  t := public.app__tien_tong(p_branch, m);
  if public.app__tien_locked(p_branch, p_date) then
    if p_cung or t.tm <> c.rows_tm or t.ck <> c.rows_ck then
      raise exception 'Tháng % của cơ sở này đã CHỐT TIỀN nên không sửa được tiền của tháng đó. Quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.',
        to_char((m || '-01')::date, 'MM/YYYY');
    end if;
    return;
  end if;
  -- Chủ / hệ thống: dấu Chốt tiền giữ, cập nhật tổng sổ quỹ; Chủ sửa thì ghi nhật ký và báo người đã Chốt tiền (Q3)
  if t.tm <> c.rows_tm or t.ck <> c.rows_ck then
    update public.fin_money_closes set rows_tm = t.tm, rows_ck = t.ck where branch_id = p_branch and month = m;
  end if;
  if a.id is not null and coalesce(a.system_role, '') = 'chu' and not public.app__tien_he_thong() then
    insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
    values (p_branch, m, 'chu_sua', a.id, jsonb_build_object('bang', p_bang, 'cu', p_cu, 'moi', p_moi,
            'quy_tm', jsonb_build_array(c.rows_tm, t.tm), 'quy_ck', jsonb_build_array(c.rows_ck, t.ck)));
    k := 'app.tien_bao_' || p_branch || '_' || replace(m, '-', '_');
    if coalesce(current_setting(k, true), '') <> '1' and c.by_account is not null and c.by_account <> a.id then
      perform set_config(k, '1', true);
      perform public.app__notify(c.by_account, 'Chủ sửa tiền tháng ' || to_char((m || '-01')::date, 'MM/YYYY') || ' sau khi bạn Chốt tiền',
        'Cơ sở ' || coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = p_branch), '') || ': dấu Chốt tiền giữ nguyên. Xem nhật ký Chốt tiền ở Chốt tháng.',
        '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || m);
    end if;
  end if;
end $$;

create or replace function public.app__tien_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare x jsonb; o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end; r record; b bigint; d text;
begin
  if not exists (select 1 from public.fin_money_closes) then return null; end if;
  foreach x in array array[o, n] loop
    continue when x is null;
    b := null; d := null;
    if TG_TABLE_NAME in ('fin_entries') then b := (x ->> 'branch_id')::bigint; d := x ->> 'entry_date';
    elsif TG_TABLE_NAME = 'fund_withdrawals' then b := (x ->> 'branch_id')::bigint; d := x ->> 'wdate';
    elsif TG_TABLE_NAME = 'fund_transfers' then b := (x ->> 'branch_id')::bigint; d := x ->> 'tdate';
    elsif TG_TABLE_NAME = 'kho_quy' then b := (x ->> 'branch_id')::bigint; d := x ->> 'ngay';
    elsif TG_TABLE_NAME = 'branch_loans' then b := (x ->> 'branch_id')::bigint; d := x ->> 'loan_date';
    elsif TG_TABLE_NAME = 'branch_loan_payments' then b := (select l.branch_id from public.branch_loans l where l.id = (x ->> 'loan_id')::bigint); d := x ->> 'pay_date';
    elsif TG_TABLE_NAME = 'shift_debts' then
      perform public.app__tien_kiem((x ->> 'branch_id')::bigint, left(x ->> 'closed_at', 10), false, TG_TABLE_NAME, o, n);
      b := (x ->> 'branch_id')::bigint; d := left(x ->> 'created_at', 10);
    else   -- gắn với phiếu ca: shift_shortfalls (theo ngày bù), bank_account_balances, shift_bank_outs, stc_ca_done, fin_move_cats (theo ngày ca)
      select s.branch_id, s.work_date into r from public.shift_reports s where s.id = (x ->> 'report_id')::bigint;
      b := r.branch_id; d := case when TG_TABLE_NAME = 'shift_shortfalls' then left(x ->> 'status_at', 10) else r.work_date end;
    end if;
    perform public.app__tien_kiem(b, d, TG_TABLE_NAME in ('fin_entries', 'fund_withdrawals', 'fin_move_cats'), TG_TABLE_NAME, o, n);
  end loop;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['fin_entries', 'fund_withdrawals', 'fin_move_cats', 'stc_ca_done', 'fund_transfers', 'kho_quy', 'branch_loans', 'branch_loan_payments',
                           'shift_debts', 'shift_shortfalls', 'bank_account_balances', 'shift_bank_outs'] loop
    if not exists (select 1 from pg_trigger where tgrelid = ('public.' || t)::regclass and tgname = 'z_tien_khoa') then
      execute format('create trigger z_tien_khoa after insert or update or delete on public.%I for each row execute function public.app__tien_trg()', t);
    end if;
  end loop; end $$;

-- mọi thao tác đối soát ca (sửa tiền, tích, Hoàn thành, Mở lại…) đều qua app__stc_ds_need
do $$ declare d text; a text := $v$  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;$v$; n int; begin
  d := pg_get_functiondef('public.app__stc_ds_need(bigint,boolean)'::regprocedure);
  if position('app__tien_locked' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '274: app__stc_ds_need đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$
  if public.app__tien_locked(r.branch_id, r.work_date) then   -- tệp 274: tháng đã Chốt tiền
    raise exception 'Tháng % đã CHỐT TIỀN — quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.', to_char(r.work_date::date, 'MM/YYYY');
  end if;$v$);
end $$;

-- ===== 4. Lệch quỹ cuối tháng: chỉ khi đã Chốt tiền (tháng ≤ 11/2026 giữ cách tệp 267) =====
create or replace function public.app__fund_lech_thang(p_branch bigint) returns table(m text, method text) language sql stable security definer set search_path to 'public' as $$
  select c.month, x.method from public.fin_money_closes c cross join (values ('tien_mat'), ('chuyen_khoan')) x(method) where c.branch_id = p_branch
  union
  select left(w.wdate, 7), w.method from public.fund_withdrawals w where w.branch_id = p_branch and w.kind = 'cuoi_thang' and left(w.wdate, 7) <= '2026-11' $$;

create or replace function public.app__fund_lech(p_branch bigint)
 returns table(month text, method text, d text, book bigint, actual bigint, gap bigint)
 language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
declare st text := public.app__fund_start(); e0 text; dmax text;
begin
  return query select g.month, g.method, public.app__thang_cuoi(g.month), g.book, g.actual, g.gap from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(g.month)) into e0 from public.fin_month_gaps g where g.branch_id = p_branch;
  select max(public.app__thang_cuoi(t.m)) into dmax from public.app__fund_lech_thang(p_branch) t
   where public.app__thang_cuoi(t.m) >= st and (e0 is null or public.app__thang_cuoi(t.m) > e0);
  if dmax is null then return; end if;
  return query
  with t as (select t.m, t.method from public.app__fund_lech_thang(p_branch) t where public.app__thang_cuoi(t.m) >= st and (e0 is null or public.app__thang_cuoi(t.m) > e0)),
       w as (select t.m, t.method, coalesce((select sum(x.amount) from public.fund_withdrawals x where x.branch_id = p_branch and x.kind = 'cuoi_thang'
                                              and x.method = t.method and left(x.wdate, 7) = t.m), 0)::bigint actual from t),
       r as materialized (select y.d, y.method, y.amount
                            from public.app__fund_rows_goc(p_branch, case when e0 is null then st else to_char(e0::date + 1, 'YYYY-MM-DD') end, dmax) y),
       c as (select w.m, w.method, public.app__thang_cuoi(w.m) d, w.actual,
                    (case when e0 is null then coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = w.method), 0) else 0 end
                      + coalesce((select sum(r.amount) from r where r.method = w.method and r.d <= public.app__thang_cuoi(w.m)), 0))::bigint cum
               from w),
       k as (select c.*, c.cum - coalesce(lag(c.cum) over (partition by c.method order by c.m), 0) g from c)
  select k.m, k.method, k.d, (k.g + k.actual)::bigint, k.actual, k.g::bigint from k;
end $$;

-- ===== 2. Điều kiện Chốt tiền =====
-- Điều kiện Chốt tiền = DANH SÁCH VIỆC, mỗi việc một mục cùng dạng:
--   { k: khoá, ten: tên việc, ok, n: số còn lại, text: câu hiện cho quản lý, list: [từng ca / khoản còn lại] }
-- app_fin_tien_xem trả nguyên danh sách; app_fin_tien_chot kiểm bằng CHÍNH danh sách này (ok = mọi mục n = 0).
-- Thêm việc sau này: thêm một khối "it := it || public.app__tien_viec(...)" bên dưới, không phải sửa chỗ khác.

-- Tài khoản khớp ngân hàng (anh Tiến chốt 03/12): mỗi ngày của tháng mà kế toán đã nhập ĐỦ số dư ngân hàng ở ca CUỐI ngày
-- (bank_account_balances — số dư cuối ngày thật, như app__kt_bank_sum: entered = account_count) → so tổng số dư cuối các tài khoản
-- với tồn quỹ tài khoản của sổ cuối ngày đó (app__fund_balance ... 'chuyen_khoan'). Chỉ so cuối ngày (ca lệch trong ngày đã ghép bù nhau thì không tính).
-- Sổ cộng lại phần tiền đã ghi rút khỏi quỹ nhưng CHƯA rời ngân hàng ở cuối ngày đó: phiếu rút tài khoản làm ở một ca sau ngày đó (report_id),
-- phiếu rút cuối tháng không gắn ca có ngày rút = đúng ngày đó (tiền còn trong tài khoản tới khi chuyển), và dòng "Lệch quỹ cuối tháng" tài khoản của ngày cuối tháng;
-- tiền CK của ca: ca đã Hoàn thành có lệch ghép bù qua ngày → dùng số ngân hàng thật của ca; ca chưa Hoàn thành → cộng số thật (sổ chưa tính);
-- tiền về muộn (bank_late_receipts) qua ngày: sổ tính cho ca gốc, ngân hàng có ở ngày tiền về → trừ phần của ca gốc ≤ ngày đó mà về sau ngày đó, cộng phần về ≤ ngày đó của ca gốc sau ngày đó.
-- Ngày chưa nhập đủ số ngân hàng: không so (việc của kế toán). Chỉ tài khoản, không so tiền mặt.
create or replace function public.app__tien_ngan_hang(p_branch bigint, p_month text)
 returns table(d text, so bigint, bank bigint, lech bigint) language sql stable security definer set search_path to 'public' as $$
  with k as (select p_month || '-01' d0, public.app__thang_cuoi(p_month) d1),
       cuoi as (select distinct on (r.work_date) r.* from public.shift_reports r, k
                 where r.branch_id = p_branch and r.work_date between k.d0 and k.d1
                 order by r.work_date, array_position(public.app__shifts(), r.shift) desc, r.id desc),
       nh as (select c.work_date d, c.id, public.app__kt_bank_sum(c) b from cuoi c),
       du as (select nh.d, (select sum(x.closing) from public.bank_account_balances x where x.report_id = nh.id and x.closing is not null)::bigint bank
                from nh where coalesce((nh.b ->> 'account_count')::int, 0) > 0 and (nh.b ->> 'entered')::int = (nh.b ->> 'account_count')::int),
       -- tiền CK từng ca (app__fund_ca_all): amount = số sổ tính, that = số ngân hàng thật của ca (null khi chưa có)
       ca as (select c.d, c.amount, c.that, exists (select 1 from public.stc_ca_done z where z.report_id = c.report_id) done
                from k, public.app__fund_ca_all(p_branch, public.app__fund_start(), k.d1) c where c.pm = 'chuyen_khoan'),
       s as (select du.d, du.bank,
                    (public.app__fund_balance(p_branch, 'chuyen_khoan', du.d)
                     + coalesce((select sum(w.amount) from public.fund_withdrawals w left join public.shift_reports wr on wr.id = w.report_id
                                  where w.branch_id = p_branch and w.method = 'chuyen_khoan' and w.wdate <= du.d
                                    and ((w.report_id is not null and wr.work_date > du.d) or (w.report_id is null and w.kind = 'cuoi_thang' and w.wdate = du.d))), 0)
                     + coalesce((select sum(l.gap) from public.app__fund_lech(p_branch) l where l.method = 'chuyen_khoan' and l.d = du.d and l.gap <> 0 and l.d >= public.app__fund_start()), 0)
                     - coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date <= du.d and v.work_date > du.d), 0)
                     + coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date > du.d and v.work_date <= du.d), 0)
                     -- ghép ca qua ngày: ca đã Hoàn thành mà sổ tính khác ngân hàng thật của ca (lệch ghép bù ca ngày sau) → so theo số thật của ca
                     + coalesce((select sum(case when ca.done and ca.that is not null then ca.that - ca.amount else 0 end) from ca where ca.d <= du.d), 0)
                     -- ca đã gửi chưa Hoàn thành đối soát: sổ chưa tính (tệp 270) nhưng tiền đã vào ngân hàng → cộng số thật của ca (mục "Đối soát ca" đã chặn riêng)
                     + coalesce((select sum(case when not ca.done then coalesce(ca.that, 0) else 0 end) from ca where ca.d <= du.d), 0))::bigint so
               from du where du.d >= public.app__fund_start())
  select s.d, s.so, s.bank, (s.so - s.bank)::bigint from s order by s.d $$;
create or replace function public.app__tien_viec(p_k text, p_ten text, p_n int, p_ok_text text, p_todo_text text, p_list jsonb default '[]')
 returns jsonb language sql immutable set search_path to 'public' as $$
  select jsonb_build_array(jsonb_build_object('k', p_k, 'ten', p_ten, 'ok', coalesce(p_n, 0) = 0, 'n', coalesce(p_n, 0),
    'text', case when coalesce(p_n, 0) = 0 then p_ok_text else p_todo_text end, 'list', coalesce(p_list, '[]')));
$$;

create or replace function public.app__tien_dk(p_branch bigint, p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); kk jsonb; ca jsonb; dp jsonb; tp jsonb; nk jsonb; xl jsonb; n_mv int; n_cat int; n_fe int; n_gap int; n_du int; n int; it jsonb := '[]';
begin
  kk := public.app__fin_chan(p_branch, p_month);
  -- 1. Phiếu chốt ca (anh Tiến chốt 03/12): ca dự kiến chưa có phiếu (chưa ghi "Quán nghỉ" / lý do — app__fin_chan.thieu_phieu)
  --    + phiếu đang chốt dở chưa gửi (như app__fin_missing.in_progress; ở đây lấy mọi phiếu chưa 'hoan_thanh' cho chắc)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_gui') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into dp from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status <> 'hoan_thanh';
  tp := coalesce(kk -> 'thieu_phieu', '[]');
  n := jsonb_array_length(dp) + jsonb_array_length(tp);
  it := it || public.app__tien_viec('phieu', 'Phiếu chốt ca', n, 'Mọi ca của tháng đã có phiếu chốt ca và đã gửi',
          concat_ws(' · ', case when jsonb_array_length(tp) > 0 then jsonb_array_length(tp) || ' ca chưa có phiếu (ghi "Quán nghỉ" / lý do nếu không mở)' end,
                           case when jsonb_array_length(dp) > 0 then jsonb_array_length(dp) || ' phiếu đang chốt dở chưa gửi' end),
          dp || (select coalesce(jsonb_agg(t || jsonb_build_object('state', 'thieu')), '[]') from jsonb_array_elements(tp) t));
  -- 2. Đối soát ca: ca đã gửi mà chưa có dấu Hoàn thành đối soát (stc_ca_done — không theo recon_status)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_xong') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into ca from public.shift_reports r
   where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'
     and not exists (select 1 from public.stc_ca_done x where x.report_id = r.id);
  it := it || public.app__tien_viec('ca', 'Đối soát ca', jsonb_array_length(ca), 'Mọi ca đã gửi đều Hoàn thành đối soát',
          jsonb_array_length(ca) || ' ca chưa Hoàn thành đối soát', ca);
  -- 3. Nợ khách phát sinh trong tháng chưa xử lý (anh Tiến chốt 03/12; đếm như app__fin_chan.no_khach: chưa thu / chưa chuyển trừ lương)
  nk := coalesce(kk -> 'no_khach', '[]');
  it := it || public.app__tien_viec('no_khach', 'Nợ khách', jsonb_array_length(nk), 'Không còn nợ khách của tháng chưa xử lý',
          jsonb_array_length(nk) || ' khoản nợ khách chưa thu / chưa trừ lương · ' || public.app__vnd((select coalesce(sum((x ->> 'amount')::bigint), 0) from jsonb_array_elements(nk) x)::bigint), nk);
  -- 4. Xếp hạng mục: luân chuyển của ca chưa xếp + khoản trong ca chưa nhóm + khoản ngoài ca chưa nhóm
  select count(*) into n_mv from public.app__tc_moves_x(p_branch, d0, d1) m
    left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
   where coalesce(fc.checked, 0) = 0 and coalesce(m.auto, '') <> 'muon';
  select count(*) into n_fe from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null;
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'date', e.entry_date, 'amount', e.amount, 'note', e.note) order by e.entry_date, e.id), '[]')   -- khoản ngoài ca chưa nhóm (tối đa 200)
    into xl from (select * from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null order by e.entry_date, e.id limit 200) e;
  n_cat := coalesce((public.app__fin_full(p_branch, p_month) -> 'totals' ->> 'uncat')::int, 0);
  n := n_mv + n_cat + n_fe;
  it := it || public.app__tien_viec('xep', 'Xếp hạng mục', n, 'Mọi khoản thu chi đã xếp hạng mục', n || ' khoản thu chi chưa xếp hạng mục', xl);
  -- 5. Chênh lệch ca chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)
  n_gap := public.app__gap_pending(p_branch, d0, d1);
  n_du := jsonb_array_length(coalesce(kk -> 'ca_du', '[]'));
  it := it || public.app__tien_viec('lech', 'Chênh lệch ca', n_gap + n_du, 'Không còn chênh lệch ca chờ xử lý',
          (n_gap + n_du) || ' ca còn chênh lệch chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)', coalesce(kk -> 'ca_du', '[]'));
  -- 6b. Tài khoản khớp ngân hàng (anh Tiến chốt 03/12): ngày lệch ĐẦU TIÊN + số lệch; list = mọi ngày lệch
  select coalesce(jsonb_agg(jsonb_build_object('date', g.d, 'so', g.so, 'bank', g.bank, 'lech', g.lech) order by g.d), '[]') into xl
    from public.app__tien_ngan_hang(p_branch, p_month) g where g.lech <> 0;
  it := it || public.app__tien_viec('ngan_hang', 'Tài khoản khớp ngân hàng', jsonb_array_length(xl), 'Tài khoản khớp số dư ngân hàng mọi ngày kế toán đã nhập',
          case when jsonb_array_length(xl) > 0 then 'Tài khoản lệch ngân hàng từ ngày ' || to_char((xl -> 0 ->> 'date')::date, 'DD/MM') || ': sổ '
            || case when (xl -> 0 ->> 'lech')::bigint < 0 then 'thiếu ' else 'thừa ' end || public.app__vnd(abs((xl -> 0 ->> 'lech')::bigint))
            || ' (sổ ' || public.app__vnd((xl -> 0 ->> 'so')::bigint) || ' · ngân hàng ' || public.app__vnd((xl -> 0 ->> 'bank')::bigint) || ')'
            || case when jsonb_array_length(xl) > 1 then ' · ' || jsonb_array_length(xl) || ' ngày lệch' else '' end end, xl);
  -- 6. Tháng đã hết
  it := it || public.app__tien_viec('het', 'Hết tháng', case when p_month < to_char(public.vn_now(), 'YYYY-MM') then 0 else 1 end, 'Tháng đã kết thúc', 'Hết tháng mới Chốt tiền được');
  return jsonb_build_object('ok', not exists (select 1 from jsonb_array_elements(it) v where not (v ->> 'ok')::boolean), 'items', it);
end $$;

create or replace function public.app_fin_tien_xem(p_branch bigint, p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare c public.fin_money_closes;
begin
  perform public.app__fin_need(p_branch);
  perform public.app__fin_month_ok(p_month);
  select * into c from public.fin_money_closes where branch_id = p_branch and month = p_month;
  return jsonb_build_object('dk', public.app__tien_dk(p_branch, p_month),
    'chot', case when c.branch_id is null then null else jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at, 'note', c.note) end,
    'closed', exists (select 1 from public.fin_month_closes x where x.branch_id = p_branch and x.month = p_month),
    'can', coalesce(public.app__stc_can(p_branch), false),
    'log', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'by', public.app__acc_name(l.by_account), 'at', l.at,
                       'reason', coalesce(l.detail ->> 'reason', l.detail ->> 'note'), 'bang', l.detail ->> 'bang') order by l.id desc)
                     from public.fin_money_close_log l where l.branch_id = p_branch and l.month = p_month), '[]'));
end $$;

create or replace function public.app_fin_tien_chot(p_branch bigint, p_month text, p_note text, p_rut jsonb)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); dk jsonb; t record; nt text := nullif(trim(coalesce(p_note, '')), ''); b public.branches;
begin
  if not coalesce(public.app__stc_can(p_branch), false) then raise exception 'Bạn không được Chốt tiền cơ sở này.'; end if;
  perform public.app__fin_month_ok(p_month);
  perform 1 from public.branches where id = p_branch for update;   -- hai người bấm cùng lúc: người sau chờ rồi nhận lỗi rõ
  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này Chủ đã chốt.'; end if;
  if exists (select 1 from public.fin_money_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này đã Chốt tiền rồi.'; end if;
  dk := public.app__tien_dk(p_branch, p_month);
  if not (dk ->> 'ok')::boolean then
    raise exception 'Chưa Chốt tiền được: %.', (select string_agg(v ->> 'text', ' · ') from jsonb_array_elements(dk -> 'items') v where not (v ->> 'ok')::boolean);
  end if;
  if coalesce((p_rut ->> 'tm')::boolean, false) is not true or coalesce((p_rut ->> 'ck')::boolean, false) is not true then
    raise exception 'Xác nhận đã rút hết tiền mặt và tài khoản của tháng (không có tiền để rút vẫn tích).';
  end if;
  t := public.app__tien_tong(p_branch, p_month);
  insert into public.fin_money_closes(branch_id, month, by_account, note, rows_tm, rows_ck) values (p_branch, p_month, a.id, nt, t.tm, t.ck);
  insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
  values (p_branch, p_month, 'chot', a.id, jsonb_build_object('note', nt, 'rut', p_rut, 'quy_tm', t.tm, 'quy_ck', t.ck,
          'lech', (select jsonb_object_agg(l.method, l.gap) from public.app__fund_lech(p_branch) l where l.month = p_month)));
  select * into b from public.branches where id = p_branch;
  perform public.app__notify(u.id, 'Đã Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((p_month || '-01')::date, 'MM/YYYY'),
      public.app__acc_name(a.id) || ' đã soát và Chốt tiền' || case when nt is not null then ' · ' || nt else '' end || '. Anh chốt tháng được rồi.',
      '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || p_month)
    from public.accounts u where u.system_role = 'chu' and coalesce(u.locked, 0) = 0 and u.id <> a.id;
  perform public.app_log('chot_tien', 'branch=' || p_branch || ' ' || p_month);
end $$;

create or replace function public.app_fin_tien_mo(p_branch bigint, p_month text, p_reason text)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); rs text := nullif(trim(coalesce(p_reason, '')), ''); b public.branches;
begin
  if not coalesce(public.app__stc_can(p_branch), false) then raise exception 'Bạn không được mở lại Chốt tiền cơ sở này.'; end if;
  perform public.app__fin_month_ok(p_month);
  if rs is null then raise exception 'Ghi lý do mở lại Chốt tiền.'; end if;
  perform 1 from public.branches where id = p_branch for update;
  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then
    raise exception 'Chủ đã chốt tháng này — Chủ mở lại chốt tháng trước rồi mới mở lại Chốt tiền.'; end if;
  delete from public.fin_money_closes where branch_id = p_branch and month = p_month;
  if not found then raise exception 'Tháng này chưa Chốt tiền.'; end if;
  insert into public.fin_money_close_log(branch_id, month, action, by_account, detail) values (p_branch, p_month, 'mo', a.id, jsonb_build_object('reason', rs));
  select * into b from public.branches where id = p_branch;
  perform public.app__notify(u.id, 'Mở lại Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((p_month || '-01')::date, 'MM/YYYY'),
      public.app__acc_name(a.id) || ' mở lại Chốt tiền · lý do: ' || rs, '/quan-ly/chot-thang?cn=' || p_branch || '&thang=' || p_month)
    from public.accounts u where u.system_role = 'chu' and coalesce(u.locked, 0) = 0 and u.id <> a.id;
  perform public.app_log('mo_chot_tien', 'branch=' || p_branch || ' ' || p_month || ' · ' || rs);
end $$;

-- ===== 5. Khung rút tiền của Chốt tháng: nhiều phiếu + dấu Chốt tiền =====
create or replace function public.app__fin_rut(p_branch bigint, p_month text, p_moves jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); res jsonb := '{}'; m text; l record; sl jsonb; tot bigint; bk bigint; dups jsonb; c public.fin_money_closes;
begin
  foreach m in array array['tien_mat', 'chuyen_khoan'] loop
    select * into l from public.app__fund_lech(p_branch) x where x.month = p_month and x.method = m;
    select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'amount', w.amount, 'status', w.status, 'note', w.note,
             'by', public.app__acc_name(w.created_by), 'at', w.created_at, 'received_by', public.app__acc_name(w.received_by), 'received_at', w.received_at,
             'ca', case when o.report_id is not null then jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift) end) order by w.id), '[]'),
           coalesce(sum(w.amount), 0)
      into sl, tot
      from public.fund_withdrawals w
      left join public.shift_bank_outs o on o.fund_withdrawal_id = w.id
      left join public.shift_reports r on r.id = o.report_id
     where w.branch_id = p_branch and w.kind = 'cuoi_thang' and w.method = m and left(w.wdate, 7) = p_month;
    -- theo sổ = tồn hết ngày cuối tháng trước các phiếu rút cuối tháng (phiếu đã trừ trong sổ quỹ)
    bk := case when l.month is not null then l.book else public.app__fund_balance(p_branch, m, d1) + tot end;
    res := res || jsonb_build_object(case when m = 'tien_mat' then 'tm' else 'ck' end, jsonb_build_object(
      'book', bk, 'actual', case when l.month is not null then l.actual when jsonb_array_length(sl) > 0 then tot end, 'gap', l.gap,
      'gap_tam', bk - tot,   -- lệch nếu chốt bây giờ (chưa thành dòng lệch tới khi quản lý Chốt tiền)
      'slips', sl, 'slip', case when jsonb_array_length(sl) > 0 then sl -> 0 end));
  end loop;
  -- khoản nghi ghi trùng: cùng ngày, cùng số tiền, cùng loại tiền — một bên là chi, một bên là nợ quản lý ghi "tiền đưa từ quỹ"
  select coalesce(jsonb_agg(jsonb_build_object('debt_id', q.id, 'date', q.dd, 'amount', q.amount, 'pm', q.pm, 'no', q.table_name, 'chi', q.chi) order by q.dd, q.id), '[]') into dups
    from (select dd.id, left(dd.created_at, 10) dd, dd.amount, case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end pm, dd.table_name,
                 coalesce((select e.note from public.fin_entries e where e.branch_id = p_branch and e.kind = 'chi' and not coalesce(e.no_fund, false)
                            and e.entry_date = left(dd.created_at, 10) and e.amount = dd.amount
                            and e.pay_method = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end order by e.id limit 1),
                          (select v ->> 'note' from jsonb_array_elements(coalesce(p_moves, '[]')) v
                            where v ->> 'date' = left(dd.created_at, 10) and (v ->> 'amount')::bigint = -dd.amount
                              and v ->> 'kind' = case when dd.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end limit 1)) chi
            from public.shift_debts dd
           where dd.branch_id = p_branch and dd.fund_out = 1 and dd.report_id is null and left(dd.created_at, 10) between d0 and d1) q
   where q.chi is not null;
  select * into c from public.fin_money_closes where branch_id = p_branch and month = p_month;
  return res || jsonb_build_object(
    'ready', p_month < to_char(public.vn_now(), 'YYYY-MM'), 'date', d1,
    'bank_real', (public.app__fund_bank_actual(p_branch, d1) ->> 'amount')::bigint,
    'dups', dups,
    'managers', coalesce((select jsonb_agg(jsonb_build_object('employee_id', q.employee_id, 'name', q.name, 'cua_quan', q.cua_quan) order by q.cua_quan desc, q.name) from public.app__fin_ql(p_branch) q), '[]'),
    'can_close', coalesce((public.app_account()).system_role, '') = 'chu',
    'tien_can', coalesce(public.app__stc_can(p_branch), false),   -- tệp 274: được bấm Chốt tiền / Mở lại Chốt tiền
    'chot', case when c.branch_id is null then null else jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at, 'note', c.note) end,
    'xu_ly', coalesce((select jsonb_agg(jsonb_build_object('method', g.method, 'book', g.book, 'actual', g.actual, 'gap', g.gap, 'quan_chiu', g.quan_chiu, 'reason', g.reason,
                 'people', coalesce((select jsonb_agg(jsonb_build_object('employee_id', p.employee_id, 'name', (select e.name from public.employees e where e.id = p.employee_id), 'amount', p.amount) order by p.id)
                                       from public.fin_month_gap_people p where p.branch_id = g.branch_id and p.month = g.month and p.method = g.method), '[]')) order by g.method desc)
                         from public.fin_month_gaps g where g.branch_id = p_branch and g.month = p_month), '[]'));
end $$;

-- ===== Chủ chốt tháng: phải có Chốt tiền; ghi dòng lệch / gỡ khi mở lại là đường hệ thống (không ghi 'chu_sua') =====
do $$ declare d text; n int;
  a text := $v$  if exists (select 1 from public.fin_month_closes where branch_id = p_branch and month = p_month) then raise exception 'Tháng này đã chốt rồi.'; end if;$v$;
  b text := $v$  perform public.app__fin_lech_ghi(p_branch, p_month, p_lech, a.id);$v$;
begin
  d := pg_get_functiondef('public.app_fin_close(bigint,text,text,jsonb)'::regprocedure);
  if position('fin_money_closes' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 or (length(d) - length(replace(d, b, ''))) / length(b) <> 1 then raise exception '274: app_fin_close đổi khác dự kiến'; end if;
  d := replace(d, a, a || $v$
  if not exists (select 1 from public.fin_money_closes where branch_id = p_branch and month = p_month) then   -- tệp 274
    raise exception 'Quản lý chưa Chốt tiền tháng này. Quản lý soát rồi bấm "Chốt tiền" ở Chốt tháng, sau đó Chủ mới chốt tháng.';
  end if;$v$);
  d := replace(d, b, $v$  perform set_config('app.tien_he_thong', '1', true);   -- tệp 274
$v$ || b);
  execute d;
end $$;
do $$ declare d text; a text := $v$  perform public.app__fin_lech_go(p_branch, p_month);$v$; n int; begin
  d := pg_get_functiondef('public.app_fin_reopen(bigint,text,text)'::regprocedure);
  if position('tien_he_thong' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '274: app_fin_reopen đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$  perform set_config('app.tien_he_thong', '1', true);   -- tệp 274: dấu Chốt tiền giữ nguyên
$v$ || a || $v$
  perform set_config('app.tien_he_thong', '', true);$v$);
end $$;

revoke all on function public.app__tien_he_thong(), public.app__tien_locked(bigint, text), public.app__tien_tong(bigint, text), public.app__tien_kiem(bigint, text, boolean, text, jsonb, jsonb),
  public.app__tien_trg(), public.app__fund_lech_thang(bigint), public.app__fund_lech(bigint), public.app__tien_dk(bigint, text), public.app__tien_viec(text, text, int, text, text, jsonb), public.app__tien_ngan_hang(bigint, text), public.app__fin_rut(bigint, text, jsonb) from public, anon, authenticated;
revoke all on function public.app_fin_tien_xem(bigint, text), public.app_fin_tien_chot(bigint, text, text, jsonb), public.app_fin_tien_mo(bigint, text, text) from public, anon;
grant execute on function public.app_fin_tien_xem(bigint, text), public.app_fin_tien_chot(bigint, text, text, jsonb), public.app_fin_tien_mo(bigint, text, text) to authenticated;

insert into public.app_migrations(file) values ('274_chot_tien.sql') on conflict (file) do nothing;
