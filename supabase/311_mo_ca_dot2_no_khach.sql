-- =====================================================================
-- 311: Mở ca đầu giờ — ĐỢT 2: ai chịu khoản khách nợ + đề nghị Quán chịu (anh Tiến chốt 15/12/2026 tối: "chốt, làm đi").
-- VÙNG KHOÁ 1 + 2 (trừ lương khách không trả). Chạy SAU 309. Chạy lại nhiều lần không sao.
--  * Ca đang chịu một khoản khách nợ = ca của lần tích "Khách còn ngồi" mới nhất lúc mở ca (tính cả phần còn lại sau khi trả thiếu);
--    chưa ai tích "còn ngồi" thì là ca phát sinh nợ (app__no_goc) — như cũ.
--  * "Khách không trả → Trừ lương" (app_cn_tl, app_cn_tl_xem, app_cn_tl_huy qua app__no_tl_need) chọn người làm CA ĐANG CHỊU.
--    Điều kiện "nợ khách phát sinh trong ca" vẫn xét ca phát sinh như cũ. Ca đang chịu chưa gửi phiếu chốt ca thì chưa trừ lương được.
--  * Quán chịu: quản lý được giao / Quản lý tổng ĐỀ NGHỊ (lý do + hạng mục chi) → Chủ sửa hạng mục, Duyệt (gọi đúng app_cn_quan_chiu đang có)
--    hoặc Từ chối (ghi lời). Người đề nghị tự rút được. Không gửi thông báo. Chủ vẫn bấm Quán chịu thẳng như cũ.
--  * Đang chờ duyệt thì khoản nợ không đóng được bằng đường nào (thu nợ, trừ lương, quán chịu thẳng…) — trigger cn_qc_chan.
--  * app_cn_mo_info: thông tin cho khung "Ai còn nợ" (ca đang chịu, các lần tích, đề nghị đang chờ).
-- =====================================================================

create table if not exists public.cn_qc_de_nghi (
  id bigserial primary key,
  debt_id bigint not null references public.shift_debts(id) on delete cascade,
  category_id bigint references public.fin_categories(id),
  reason text not null,
  by_account bigint not null references public.accounts(id),
  at text not null default public.vn_now_text(),
  status text not null default 'cho' check (status in ('cho', 'duyet', 'tu_choi', 'rut')),
  decided_by bigint references public.accounts(id),
  decided_at text,
  decided_note text
);
create unique index if not exists cn_qc_de_nghi_cho on public.cn_qc_de_nghi(debt_id) where status = 'cho';
create index if not exists cn_qc_de_nghi_debt on public.cn_qc_de_nghi(debt_id);
alter table public.cn_qc_de_nghi enable row level security;
revoke all on table public.cn_qc_de_nghi from public, anon, authenticated;
revoke all on sequence public.cn_qc_de_nghi_id_seq from public, anon, authenticated;

-- Ca đang chịu khoản nợ (id phiếu ca). Dò cả chuỗi phần còn lại (rest_of / split_from) vì lần tích ghi theo khoản lúc mở ca.
create or replace function public.app__no_chiu(p_debt bigint) returns bigint
language sql stable security definer set search_path = public as $$
  with recursive t as (select d.id, coalesce(d.rest_of, d.split_from) cha, 0 n from public.shift_debts d where d.id = p_debt
    union all select d.id, coalesce(d.rest_of, d.split_from), t.n + 1 from public.shift_debts d join t on d.id = t.cha where t.n < 50)
  select coalesce((select n.report_id from public.ca_no_nhan n join public.shift_reports r on r.id = n.report_id
                    where n.debt_id in (select id from t) and n.kind = 'ngoi'
                    order by public.app__ca_mo_ord(r.work_date, r.shift) desc, n.id desc limit 1),
                  public.app__no_goc(p_debt))
$$;

-- Trừ lương khách không trả: kiểm như cũ ở ca phát sinh, nhưng trả về CA ĐANG CHỊU (người chịu phải làm ca đó, phiếu trừ lương ghi vào ca đó).
create or replace function public.app__no_tl_need(p_debt bigint) returns public.shift_reports
language plpgsql stable security definer set search_path = public as $$
declare d public.shift_debts; g public.shift_reports; r public.shift_reports; a public.accounts := public.app_account();
begin
  select * into d from public.shift_debts where id = p_debt;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or public.app__gap_role(d.branch_id) is null then raise exception 'Chỉ Chủ, Quản lý tổng, Quản lý được giao cơ sở này được làm.'; end if;
  select * into g from public.shift_reports where id = public.app__no_goc(p_debt);
  if coalesce(d.grp, 'khach') <> 'khach' or g.id is null or g.status <> 'hoan_thanh' or d.gap_report is not null or d.mv_report is not null or d.from_loan is not null then
    raise exception 'Chỉ trừ lương được nợ khách hàng phát sinh trong ca.'; end if;
  if public.app__fin_locked(g.branch_id, g.work_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại tháng rồi mới làm được.', right(left(g.work_date, 7), 2) || '/' || left(g.work_date, 4); end if;
  select * into r from public.shift_reports where id = public.app__no_chiu(p_debt);
  if r.id is null then r := g; end if;
  if r.id <> g.id then
    if r.status <> 'hoan_thanh' then
      raise exception '% đang chịu khoản nợ này (nhận lúc mở ca: khách còn ngồi) nhưng chưa gửi phiếu chốt ca — chờ ca đó gửi phiếu rồi mới trừ lương.', public.app__ca_mo_nhan_ca(r.id); end if;
    if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % đã CHỐT. Chủ mở lại tháng rồi mới làm được.', right(left(r.work_date, 7), 2) || '/' || left(r.work_date, 4); end if;
  end if;
  perform public.app__luong_chan(r.work_date);
  return r;
end $$;

-- Đang chờ Chủ duyệt Quán chịu thì không đóng khoản nợ bằng đường nào khác.
create or replace function public.app__cn_qc_chan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.closed_at is null and new.closed_at is not null and coalesce(current_setting('app.qc_duyet', true), '') <> '1'
     and exists (select 1 from public.cn_qc_de_nghi q where q.debt_id = new.id and q.status = 'cho') then
    raise exception 'Khoản nợ này đang chờ Chủ duyệt Quán chịu — người đề nghị rút đề nghị, hoặc Chủ bấm Duyệt / Từ chối trước.';
  end if;
  return new;
end $$;
drop trigger if exists cn_qc_chan on public.shift_debts;
create trigger cn_qc_chan before update of closed_at on public.shift_debts for each row execute function public.app__cn_qc_chan();

-- Khoản nợ đề nghị được: như điều kiện của app_cn_quan_chiu (nợ khách, chưa đóng, không phải nợ sinh từ đối soát / thu chi / cho vay cũ).
create or replace function public.app__cn_qc_no(p_debt bigint) returns public.shift_debts
language plpgsql security definer set search_path = public as $$
declare d public.shift_debts; g public.shift_reports; ngay text;
begin
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if d.closed_at is not null then raise exception 'Khoản nợ này đã thu hoặc đã xử lý rồi — tải lại trang.'; end if;
  if coalesce(d.grp, 'khach') <> 'khach' or coalesce(d.family, 0) = 1 then raise exception 'Chỉ nợ nhóm Khách hàng mới Quán chịu được.'; end if;
  if d.gap_report is not null or d.mv_report is not null or d.from_loan is not null or coalesce(d.amount, 0) <= 0 then raise exception 'Khoản này không xử lý ở đây.'; end if;
  select * into g from public.shift_reports where id = public.app__no_goc(d.id);
  ngay := coalesce(g.work_date, left(d.created_at, 10));
  if public.app__fin_locked(d.branch_id, ngay) then raise exception 'Tháng % đã CHỐT. Chủ mở lại chốt tháng rồi mới làm được.', to_char(ngay::date, 'MM/YYYY'); end if;
  return d;
end $$;

create or replace function public.app_cn_qc_de_nghi(p_debt bigint, p_category bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d public.shift_debts; rs text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then raise exception 'Chưa đăng nhập.'; end if;
  select * into d from public.shift_debts where id = p_debt;
  if d.id is null then raise exception 'Không tìm thấy khoản nợ.'; end if;
  if coalesce(a.system_role, '') = 'chu' then raise exception 'Chủ bấm Quán chịu thẳng, không cần đề nghị.'; end if;
  if public.app__gap_role(d.branch_id) is null then raise exception 'Chỉ Quản lý tổng, Quản lý được giao cơ sở này được đề nghị.'; end if;
  d := public.app__cn_qc_no(p_debt);
  if rs is null then raise exception 'Ghi lý do quán chịu.'; end if;
  if p_category is null or not exists (select 1 from public.fin_categories c where c.id = p_category and c.kind = 'chi' and coalesce(c.active, 1) = 1) then
    raise exception 'Chọn hạng mục chi cho khoản quán chịu.'; end if;
  if exists (select 1 from public.cn_qc_de_nghi q where q.debt_id = d.id and q.status = 'cho') then raise exception 'Khoản này đã có đề nghị Quán chịu đang chờ Chủ duyệt.'; end if;
  insert into public.cn_qc_de_nghi(debt_id, category_id, reason, by_account) values (d.id, p_category, rs, a.id);
  perform public.app_log('khach_no_qc_de_nghi', 'debt=' || d.id || ' ' || d.amount || ' · ' || rs);
end $$;

create or replace function public.app_cn_qc_rut(p_debt bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); q public.cn_qc_de_nghi;
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then raise exception 'Chưa đăng nhập.'; end if;
  select * into q from public.cn_qc_de_nghi where debt_id = p_debt and status = 'cho' for update;
  if q.id is null then raise exception 'Không còn đề nghị nào đang chờ — tải lại trang.'; end if;
  if q.by_account <> a.id then raise exception 'Chỉ người đề nghị rút được đề nghị này.'; end if;
  update public.cn_qc_de_nghi set status = 'rut', decided_by = a.id, decided_at = public.vn_now_text() where id = q.id;
  perform public.app_log('khach_no_qc_rut', 'debt=' || p_debt);
end $$;

create or replace function public.app_cn_qc_duyet(p_debt bigint, p_category bigint default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); q public.cn_qc_de_nghi; cat bigint; eid bigint;
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ duyệt Quán chịu được.'; end if;
  select * into q from public.cn_qc_de_nghi where debt_id = p_debt and status = 'cho' for update;
  if q.id is null then raise exception 'Không còn đề nghị nào đang chờ — tải lại trang.'; end if;
  cat := coalesce(p_category, q.category_id);
  perform set_config('app.qc_duyet', '1', true);
  eid := public.app_cn_quan_chiu(p_debt, cat, q.reason || ' (đề nghị: ' || public.app__acc_name(q.by_account) || ')');
  perform set_config('app.qc_duyet', '', true);
  update public.cn_qc_de_nghi set status = 'duyet', category_id = cat, decided_by = a.id, decided_at = public.vn_now_text() where id = q.id;
  perform public.app_log('khach_no_qc_duyet', 'debt=' || p_debt || ' entry=' || eid);
  return eid;
end $$;

create or replace function public.app_cn_qc_tu_choi(p_debt bigint, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); q public.cn_qc_de_nghi; nt text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if a.id is null or coalesce(a.locked, 0) = 1 or coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ Chủ từ chối được.'; end if;
  if nt is null then raise exception 'Ghi lời nhắn cho quản lý (vì sao từ chối).'; end if;
  select * into q from public.cn_qc_de_nghi where debt_id = p_debt and status = 'cho' for update;
  if q.id is null then raise exception 'Không còn đề nghị nào đang chờ — tải lại trang.'; end if;
  update public.cn_qc_de_nghi set status = 'tu_choi', decided_by = a.id, decided_at = public.vn_now_text(), decided_note = nt where id = q.id;
  perform public.app_log('khach_no_qc_tu_choi', 'debt=' || p_debt || ' · ' || nt);
end $$;

-- Khung "Ai còn nợ": thông tin thêm cho từng khoản khách nợ còn mở của cơ sở.
create or replace function public.app_cn_mo_info(p_branch bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts := public.app_account(); vai text;
begin
  perform public.app__tc_need(p_branch);
  vai := public.app__gap_role(p_branch);
  return jsonb_build_object('chu', coalesce(a.system_role, '') = 'chu', 'ds', coalesce((select jsonb_agg(x order by (x ->> 'id')::bigint) from (
    select jsonb_build_object('id', d.id,
      'chiu', public.app__ca_mo_nhan_ca(c.chiu), 'chiu_khac', c.chiu is distinct from c.goc,
      'nhan', coalesce((select jsonb_agg(jsonb_build_object('ca', public.app__ca_mo_nhan_ca(n.report_id), 'kind', n.kind) order by public.app__ca_mo_ord(r.work_date, r.shift), n.id)
                        from public.ca_no_nhan n join public.shift_reports r on r.id = n.report_id where n.debt_id in (select ch.id from public.app__no_chuoi(d.id) ch)), '[]'),
      'khong', coalesce((select n.kind = 'khong' from public.ca_no_nhan n join public.shift_reports r on r.id = n.report_id where n.debt_id in (select ch.id from public.app__no_chuoi(d.id) ch)
                         order by public.app__ca_mo_ord(r.work_date, r.shift) desc, n.id desc limit 1), false),
      'qc', (select jsonb_build_object('by', public.app__acc_name(q.by_account), 'mine', q.by_account = a.id, 'reason', q.reason, 'category_id', q.category_id,
                    'category', (select fc.name from public.fin_categories fc where fc.id = q.category_id), 'at', q.at)
               from public.cn_qc_de_nghi q where q.debt_id = d.id and q.status = 'cho'),
      'tu_choi', (select jsonb_build_object('note', q.decided_note, 'at', q.decided_at) from public.cn_qc_de_nghi q
                   where q.debt_id = d.id and q.status = 'tu_choi' and not exists (select 1 from public.cn_qc_de_nghi q2 where q2.debt_id = d.id and q2.id > q.id) order by q.id desc limit 1),
      'can_dn', vai is not null and coalesce(a.system_role, '') <> 'chu' and d.gap_report is null and d.mv_report is null and d.from_loan is null
                and coalesce(d.family, 0) = 0 and coalesce(d.amount, 0) > 0) x
    from public.shift_debts d cross join lateral (select public.app__no_chiu(d.id) chiu, public.app__no_goc(d.id) goc) c
    where d.branch_id = p_branch and coalesce(d.grp, 'khach') = 'khach' and d.closed_at is null) z), '[]'));
end $$;

-- Chuỗi một khoản nợ và các khoản cha (phần còn lại sau khi trả thiếu).
create or replace function public.app__no_chuoi(p_debt bigint) returns table(id bigint)
language sql stable security definer set search_path = public as $$
  with recursive t as (select d.id, coalesce(d.rest_of, d.split_from) cha, 0 n from public.shift_debts d where d.id = p_debt
    union all select d.id, coalesce(d.rest_of, d.split_from), t.n + 1 from public.shift_debts d join t on d.id = t.cha where t.n < 50)
  select t.id from t
$$;

do $q$
declare f text;
begin
  foreach f in array array['public.app__no_chiu(bigint)', 'public.app__no_tl_need(bigint)', 'public.app__cn_qc_chan()', 'public.app__cn_qc_no(bigint)', 'public.app__no_chuoi(bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['public.app_cn_qc_de_nghi(bigint,bigint,text)', 'public.app_cn_qc_rut(bigint)', 'public.app_cn_qc_duyet(bigint,bigint)',
                           'public.app_cn_qc_tu_choi(bigint,text)', 'public.app_cn_mo_info(bigint)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $q$;

insert into public.app_migrations(file) values ('311_mo_ca_dot2_no_khach.sql') on conflict (file) do nothing;
