-- 287 · Ghi rõ ca dưới mỗi phiếu (anh Tiến chốt 07/12/2026: "tiền trong ca phải hiện rõ ca tại tất cả các khoản tiền", chỉ tiền ngoài ca mới ghi "ngoài ca";
--        dòng ngay dưới phiếu gồm nơi · ai ghi · giờ ghi · loại tiền). Thiết kế: tai_lieu/superpowers/specs/2026-12-07-ghi-ro-ca-design.md
-- CHỈ THÊM TRƯỜNG CHỮ ĐỂ HIỆN (noi, noi_ca, ai, luc, sua_luc, luc_kieu): không đổi số tiền, không đổi ca / ca_id / report_id của khoản nào, không đổi quyền.
-- VÙNG KHOÁ 1 (đã báo anh trong thiết kế): app_stc_month, app_ca_get chỉ thêm trường chữ; phần cộng tiền, khoá, Hoàn thành giữ nguyên.
-- Chạy lại nhiều lần không sao.

-- ---------- hàm dùng chung (nội bộ, web không gọi) ----------
create or replace function public.app__ca_ten(p_report bigint) returns text
language sql stable security definer set search_path = public as $$
  select 'Ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM') from public.shift_reports r where r.id = p_report
$$;

create or replace function public.app__gio(p_ts text) returns text
language sql immutable set search_path = public as $$
  select case when p_ts ~ '^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}' then substr(p_ts, 12, 5) || ' ' || substr(p_ts, 9, 2) || '/' || substr(p_ts, 6, 2) end
$$;

create or replace function public.app__ai_ghi(p_acc bigint) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case a.system_role when 'chu' then 'Chủ ghi' when 'ql' then 'Quản lý ghi' when 'ql_tong' then 'Quản lý ghi' else 'Nhân viên ghi' end
                          || ' (' || public.app__acc_name(a.id) || ')'
                     from public.accounts a where a.id = p_acc), 'Web tự ghi')
$$;

-- ca mà tiền của khoản nợ ra / vào: phiếu ca → "Thành nợ" cũ → phiếu cho vay cũ gắn ca → xử lý lệch của ca → khoản gốc (tách / phần còn lại)
create or replace function public.app__no_ca(p_debt bigint) returns bigint
language plpgsql stable security definer set search_path = public as $$
declare d public.shift_debts; ca bigint; i int := 0; cur bigint := p_debt;
begin
  loop
    select * into d from public.shift_debts where id = cur;
    if d.id is null then return null; end if;
    ca := coalesce(d.report_id, d.mv_report,
                   (select l.report_id from public.branch_loans l where l.to_debt = d.id and l.report_id is not null order by l.id limit 1),
                   d.gap_report);
    if ca is not null then return ca; end if;
    cur := coalesce(d.split_from, d.rest_of);
    i := i + 1;
    if cur is null or i > 20 then return null; end if;
  end loop;
end $$;

create or replace function public.app__no_noi(p_debt bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'noi', coalesce(public.app__ca_ten(c.ca), 'Ngoài ca ' || to_char(left(d.created_at, 10)::date, 'DD/MM')),
           'noi_ca', c.ca, 'ai', public.app__ai_ghi(d.created_by), 'luc', left(d.created_at, 16), 'sua_luc', null, 'luc_kieu', 'ghi')
    from public.shift_debts d cross join lateral (select public.app__no_ca(d.id) ca) c where d.id = p_debt
$$;

revoke execute on function public.app__ca_ten(bigint) from public, anon, authenticated;
revoke execute on function public.app__gio(text) from public, anon, authenticated;
revoke execute on function public.app__ai_ghi(bigint) from public, anon, authenticated;
revoke execute on function public.app__no_ca(bigint) from public, anon, authenticated;
revoke execute on function public.app__no_noi(bigint) from public, anon, authenticated;

-- dòng dưới của một khoản trong Sổ thu chi tháng (app_stc_month): đọc theo mã khoản (id) — KHÔNG đụng số
--   p_ca = ca của khoản trong sổ (null = khoản không gắn ca trong phép cộng); nơi hiện có thể là một ca dù p_ca null (vd phiếu chi CK của ca, nợ "Thành nợ" cũ)
create or replace function public.app__stc_dong(p_id text, p_ca bigint, p_d text, p_title text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare k text := split_part(p_id, ':', 1); n text := split_part(p_id, ':', 2); ca bigint := p_ca; ai text; luc text; sua text; kieu text := 'ghi';
        r public.shift_reports; e public.stc_edits; hash text; j jsonb;
begin
  if k in ('f', 'fn', 'g', 'lt') then   -- doanh thu, Fabi ghi khách trả nợ, chênh lệch ca, lệch quỹ cuối tháng: web tự tính
    ai := 'Web tự ghi'; kieu := null;
  elsif k = 'm' then   -- dòng thu chi của phiếu ca
    ca := n::bigint;
    select * into e from public.stc_edits x where x.kind = 'move' and x.ref = p_id and x.action in ('them', 'sua') order by x.id limit 1;
    if e.id is not null and e.action = 'them' then
      ai := public.app__ai_ghi(e.by_account); luc := left(e.at, 16);
    elsif exists (select 1 from public.stc_edits x where x.kind = 'move' and x.action = 'luan_chuyen'
                   and (x.ref = p_id or ((x.new ->> 'ca_id')::bigint = ca and x.new ->> 'title' = p_title))) then   -- quản lý đổi thành luân chuyển (cả 2 vế)
      select public.app__ai_ghi(x.by_account) || ', đổi thành luân chuyển', left(x.at, 16) into ai, luc from public.stc_edits x
       where x.kind = 'move' and x.action = 'luan_chuyen' and (x.ref = p_id or ((x.new ->> 'ca_id')::bigint = ca and x.new ->> 'title' = p_title)) order by x.id desc limit 1;
    else
      select * into r from public.shift_reports x where x.id = ca;
      hash := split_part(split_part(p_id, ':', 3), '#', 1);
      if p_title like 'Chi lương – %' or p_title like 'Khách mượn – %'
         or exists (select 1 from public.shift_report_moves sm where sm.report_id = ca and md5(sm.kind || '|' || sm.amount || '|' || coalesce(sm.note, '')) = hash) then
        ai := public.app__ai_ghi(coalesce(r.completed_by, r.created_by)); luc := left(coalesce(r.completed_at, r.created_at), 16); kieu := 'gui_phieu';
      else   -- không có trong phiếu nhân viên gửi: quản lý ghi ở đối soát (không lưu người / giờ từng dòng)
        ai := 'Quản lý ghi ở đối soát'; kieu := null;
      end if;
    end if;
    select left(x.at, 16) into sua from public.stc_edits x where x.kind = 'move' and x.ref = p_id and x.action = 'sua' order by x.id desc limit 1;
  elsif k in ('dn', 'd') then   -- khoản nợ (dn: trong sổ; d: ô Người nợ)
    j := public.app__no_noi(n::bigint);
    if j is not null then return j; end if;
  elsif k = 'dc' then   -- thu nợ
    select x.closed_report_id, public.app__ai_ghi(x.closed_by), left(x.closed_at, 16) into ca, ai, luc from public.shift_debts x where x.id = n::bigint;
  elsif k = 'l' then
    select x.report_id, public.app__ai_ghi(x.created_by), left(x.created_at, 16) into ca, ai, luc from public.branch_loans x where x.id = n::bigint;
  elsif k = 'lp' then
    select public.app__ai_ghi(x.created_by), left(x.created_at, 16) into ai, luc from public.branch_loan_payments x where x.id = n::bigint;
  elsif k = 'e' then
    select coalesce(p_ca, (select o.report_id from public.shift_bank_outs o where o.fin_entry_id = x.id order by o.id limit 1)), public.app__ai_ghi(x.created_by),
           left(x.created_at, 16), case when x.updated_at is not null and x.updated_at <> x.created_at then left(x.updated_at, 16) end
      into ca, ai, luc, sua from public.fin_entries x where x.id = n::bigint;
  elsif k = 'k' then
    select public.app__ai_ghi(x.status_by), left(x.status_at, 16) into ai, luc from public.shift_shortfalls x where x.id = n::bigint;
  elsif k = 't' then
    select public.app__ai_ghi(x.created_by), left(x.created_at, 16) into ai, luc from public.fund_transfers x where x.id = n::bigint;
  elsif k = 'w' then
    select coalesce(p_ca, x.report_id), public.app__ai_ghi(x.created_by), left(x.created_at, 16),
           case when x.updated_at is not null and x.updated_at <> x.created_at then left(x.updated_at, 16) end
      into ca, ai, luc, sua from public.fund_withdrawals x where x.id = n::bigint;
  elsif k = 'kq' then
    select public.app__ai_ghi(x.created_by), left(x.created_at, 16) into ai, luc from public.kho_quy x where x.id = n::bigint;
  elsif k = 'v' then   -- khoản đã sửa / xoá (gạch ngang): người + giờ của bản cũ nếu bản cũ có lưu
    select * into e from public.stc_edits x where x.id = n::bigint;
    if e.old ? 'created_by' then ai := public.app__ai_ghi((e.old ->> 'created_by')::bigint); end if;
    luc := left(e.old ->> 'created_at', 16);
    if e.kind = 'move' then ca := coalesce(p_ca, (e.old ->> 'ca_id')::bigint); end if;
  end if;
  return jsonb_build_object('noi', coalesce(public.app__ca_ten(ca), 'Ngoài ca ' || to_char(left(p_d, 10)::date, 'DD/MM')), 'noi_ca', ca,
                            'ai', ai, 'luc', luc, 'sua_luc', sua, 'luc_kieu', case when luc is null then null else kieu end);
end $$;
revoke execute on function public.app__stc_dong(text, bigint, text, text) from public, anon, authenticated;

-- ---------- Sổ thu chi tháng: bản đang chạy (lấy bằng pg_get_functiondef 07/12/2026) + 4 chỗ thêm "|| app__stc_dong / app__no_noi" (đánh dấu tệp 287) ----------
create or replace function public.app_stc_month(p_branch bigint, p_month text)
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
           md5((t.v ->> 'kind') || '|' || (t.v ->> 'amount') || '|' || coalesce(t.v ->> 'knote', t.v ->> 'note', '')) || '#'
             || row_number() over (partition by r.id, md5((t.v ->> 'kind') || '|' || (t.v ->> 'amount') || '|' || coalesce(t.v ->> 'knote', t.v ->> 'note', '')) order by t.ord) mkey,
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
           c.name, c.type_id, coalesce(fc.checked, 0) = 1 or mv.auto in ('doi_tien', 'muon'), coalesce(mv.auto, '') = 'muon' or coalesce(fc.excluded, case when mv.amt > 0 then 1 else 0 end) = 1,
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
    union all   -- tệp 242: Quỹ kho tổng
    select k.ngay, null, case when k.loai = 'tra_lhp' then 'thu' else 'chi' end, case when k.hinh_thuc = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', k.so_tien,
           public.app__kho_ten(k.loai) || case when k.noi_dung <> '' then ' · ' || k.noi_dung else '' end, 'Quỹ kho tổng', null, null, true, true, null, null, false, null, 'kq:' || k.id, 'kho'
      from public.kho_quy k where k.branch_id = p_branch and k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and k.huy_at is null and k.ngay between st and d1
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
  allit as (select * from it union all select * from lech
    union all   -- tệp 267: lệch quỹ cuối tháng (thiếu = ra khỏi quỹ, thừa = vào quỹ)
    select l.d, null::bigint, case when l.gap > 0 then 'chi' else 'thu' end, case when l.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'lc', abs(l.gap),
           'Lệch quỹ cuối tháng ' || to_char(l.d::date, 'MM/YYYY') || case when l.gap > 0 then ' · thiếu' else ' · thừa' end,
           'Theo sổ ' || public.app__vnd(l.book) || ' · thực tế rút ' || public.app__vnd(l.actual), null::text, null::bigint, true, true, null::text, null::text, false, null::text,
           'lt:' || l.month || ':' || case when l.method = 'chuyen_khoan' then 'ck' else 'tm' end, 'lech_thang'
      from public.app__fund_lech(p_branch) l where l.gap <> 0 and l.d <= d1),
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
    'chot_tien', (select jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at) from public.fin_money_closes c where c.branch_id = p_branch and c.month = p_month),   -- 283
    'ct_can', coalesce(public.app__fin_can(p_branch), false),
    'month', p_month, 'from', d0, 'to', d1, 'locked', coalesce(public.app__fin_locked(p_branch, d0), false),
    'opening', jsonb_build_object(
       'tm', coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = 'tien_mat'), 0)
             + coalesce((select sum(case when x.book = 'thu' then x.amount else -x.amount end) from allit x where x.pm = 'tm' and x.d < d0 and (x.ca is null or exists (select 1 from public.stc_ca_done dn where dn.report_id = x.ca))), 0),
       'ck', coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = 'chuyen_khoan'), 0)
             + coalesce((select sum(case when x.book = 'thu' then x.amount else -x.amount end) from allit x where x.pm = 'ck' and x.d < d0 and (x.ca is null or exists (select 1 from public.stc_ca_done dn where dn.report_id = x.ca))), 0)),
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
                 'from', case when o.id is not null then 'ca ' || o.shift || ' ' || to_char(o.work_date::date, 'DD/MM') else 'quản lý ghi' end) || public.app__no_noi(g.id),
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
        'restored', exists (select 1 from public.stc_edits q2 where q2.action = 'them' and q2.reason like 'Khôi phục phiếu đã xoá (#' || split_part(v.id, ':', 2) || ')%'),   -- tệp 265 (a2b.6)
        'void_info', jsonb_build_object('action', v.v_action, 'by', v.v_by, 'at', v.v_at, 'reason', v.v_reason))
        || public.app__stc_dong(v.id, v.ca, v.d, v.title)   -- tệp 287: dòng dưới (chỉ để hiện)
        || coalesce((select jsonb_build_object('khong_tinh', true, 'khong_tinh_ly_do', q.old ->> 'ly_do') from public.stc_edits q where v.src = 'move' and q.id = substr(v.id, 3)::bigint and (q.old ->> 'no_cost')::boolean), '{}')   -- tệp 254
        order by v.d, v.id)
      from vd v where v.d >= d0 and v.amount > 0), '[]')
      || coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'date', x.d, 'ca_id', x.ca, 'book', x.book, 'pm', x.pm, 'col', x.col, 'amount', x.amount,
        'title', x.title, 'meta', x.meta, 'cat', x.cat, 'cat_type', x.cat_type, 'checked', x.checked, 'no_cost', x.no_cost, 'status', x.status,
        'from', x.src_from, 'who', case when x.col = 'no' then public.app__stc_no_nguoi(x.id, x.title) end, 'to_qn', x.to_qn, 'recv', x.recv, 'src', x.src,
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
             and exists (select 1 from r where r.id = x.ca and r.mdone))) || public.app__stc_dong(x.id, x.ca, x.d, x.title) order by x.d, x.ca nulls last, x.id)   -- tệp 287: dòng dưới (chỉ để hiện)
      from allit x where x.d >= d0 and (x.amount > 0 or x.col = 'lech')), '[]'),
    'people', coalesce((select jsonb_agg(jsonb_build_object('name', p.name, 'no_remind', p.nr, 'open', p.open, 'n', p.n) order by p.nr desc, p.name)
      from (select min(trim(d.table_name)) name, bool_or(d.grp <> 'khach') nr,
                   coalesce(sum(d.amount) filter (where d.closed_at is null), 0) open, count(*) filter (where d.closed_at is null) n
              from public.shift_debts d where d.branch_id = p_branch and trim(coalesce(d.table_name, '')) <> ''
               and (d.closed_at is null or d.grp <> 'khach') group by lower(trim(d.table_name))) p), '[]'),
    'open_debts', coalesce((select jsonb_agg(jsonb_build_object('id', 'd:' || d.id, 'who', d.table_name, 'kind', coalesce(d.kind, 'bill'), 'amount', d.amount, 'left', d.amount,
        'date', coalesce(x.work_date, left(d.created_at, 10)),
        'from', case when x.id is not null then 'ca ' || x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') else 'quản lý ghi' end,
        'no_remind', coalesce(d.family, 0) = 1 or coalesce(d.grp, 'khach') <> 'khach') || public.app__no_noi(d.id) order by coalesce(x.work_date, left(d.created_at, 10)))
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
  return res || jsonb_build_object('ca_cho', coalesce((select jsonb_agg(x.id order by x.work_date, x.id) from public.shift_reports x
      where x.branch_id = p_branch and x.status = 'hoan_thanh' and x.work_date between d0 and d1
        and not exists (select 1 from public.stc_ca_done dn where dn.report_id = x.id)), '[]'::jsonb)) || jsonb_build_object('bank_ca', public.app__bank_out_map(p_branch, d0, d1), 'kho_lhp', public.app__kho_lhp() = p_branch and public.app__kho_start() <= d1, 'kho_ca', public.app__kho_ca_keys(p_branch, d0, d1)) || jsonb_build_object('khong_tinh', coalesce((   -- tệp 240: lý do chọn Không tính
    select jsonb_object_agg('m:' || fc.report_id || ':' || fc.mkey, jsonb_build_object('ly_do', fc.ly_do, 'by', public.app__acc_name(fc.by_account), 'at', fc.at))
    from public.fin_move_cats fc join public.shift_reports x on x.id = fc.report_id
    where x.branch_id = p_branch and x.work_date between d0 and d1 and fc.excluded = 1 and fc.ly_do is not null), '{}'::jsonb)) || jsonb_build_object('fabi_cho', coalesce((   -- tệp 240: ca còn file Fabi chờ chọn
    select jsonb_agg(distinct x.id) from public.fabi_phu p join public.shift_reports x on x.branch_id = p.branch_id and x.work_date = p.work_date and x.shift = p.shift
    where p.cho and p.branch_id = p_branch and p.work_date between d0 and d1), '[]'::jsonb)) || jsonb_build_object('gap_du', public.app__gap238_du_thang(p_branch, d0, d1));   -- tệp 238: phần đã xử lý nhiều hơn số lệch
end $function$;

-- thu nợ: nơi / người / giờ của lần thu (khoản chưa thu: không có trường thu_*)
create or replace function public.app__no_thu(p_debt bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object(
           'thu_noi', coalesce(public.app__ca_ten(d.closed_report_id), 'Ngoài ca ' || to_char(left(d.closed_at, 10)::date, 'DD/MM')),
           'thu_noi_ca', d.closed_report_id, 'thu_ai', public.app__ai_ghi(d.closed_by), 'thu_luc', left(d.closed_at, 16))
    from public.shift_debts d where d.id = p_debt and d.closed_at is not null), '{}'::jsonb)
$$;
revoke execute on function public.app__no_thu(bigint) from public, anon, authenticated;

-- ---------- app_cn_book: bản đang chạy (pg_get_functiondef 07/12/2026) + thêm "|| app__no_noi / app__no_thu" (tệp 287, chỉ để hiện) ----------
create or replace function public.app_cn_book(p_branch bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare since text := to_char(public.vn_now()::date - 180, 'YYYY-MM-DD');
begin
  perform public.app__tc_need(p_branch);
  return jsonb_build_object('can_edit', coalesce(public.app__cn_can(p_branch), false), 'today', left(public.vn_now_text(), 10),
    'branches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code), 'name', b.name) order by b.sort_order)
                 from public.branches b where b.status = 'Đang hoạt động' and public.app__tc_can(b.id)), '[]'),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
              'id', d.id, 'grp', d.grp, 'kind', coalesce(d.kind, 'bill'), 'name', d.table_name, 'phone', d.phone, 'amount', d.amount, 'note', d.note,
              'date', coalesce(o.work_date, left(d.created_at, 10)), 'shift', o.shift, 'report_id', d.report_id, 'by_ql', d.report_id is null,
              'by', public.app__acc_name(d.created_by), 'split', d.split_from is not null, 'fund_out', d.fund_out = 1,
              'gap_report', d.gap_report, 'gap_ca', (select x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') from public.shift_reports x where x.id = d.gap_report),
              'mv_report', d.mv_report, 'mv_ca', (select x.shift || ' ' || to_char(x.work_date::date, 'DD/MM') from public.shift_reports x where x.id = d.mv_report),
              'closed', d.closed_at is not null, 'paid_date', coalesce(cr.work_date, left(d.closed_at, 10)), 'paid_shift', cr.shift, 'paid_report', d.closed_report_id,
              'paid_kind', d.collect_kind, 'paid_by', public.app__acc_name(d.closed_by), 'paid_note', d.close_note,
              'can_fix', public.app__cn_fix_chan(d) is null, 'goc_ca', case when d.report_id is null then (select g.shift || ' ' || to_char(g.work_date::date, 'DD/MM') from public.shift_reports g where g.id = public.app__no_goc(d.id)) end,   -- tệp 242
              'can_tl', d.closed_at is null and coalesce(d.grp, 'khach') = 'khach' and d.gap_report is null and d.mv_report is null and d.from_loan is null and public.app__no_goc(d.id) is not null,
              'tl', case when d.collect_kind = 'tru_luong' then (select jsonb_agg(jsonb_build_object('name', e.name, 'amount', s.amount, 'employee_id', s.employee_id) order by s.id) from public.shift_shortfalls s join public.employees e on e.id = s.employee_id where s.debt_id = d.id and s.status <> 'huy') end,
              'can_unthu', d.closed_at is not null and d.closed_report_id is null and coalesce(d.collect_kind, '') in ('tien_mat', 'chuyen_khoan')
                           and not public.app__fin_locked(d.branch_id, left(d.closed_at, 10))) || public.app__no_noi(d.id) || public.app__no_thu(d.id)   -- tệp 287
              order by coalesce(o.work_date, left(d.created_at, 10)), d.id)
            from public.shift_debts d left join public.shift_reports o on o.id = d.report_id left join public.shift_reports cr on cr.id = d.closed_report_id
           where d.branch_id = p_branch
             and ((d.closed_at is null and (d.report_id is null or o.status = 'hoan_thanh')) or (d.closed_at is not null and left(d.closed_at, 10) >= since))), '[]'));
end $function$;

-- ---------- app_ca_debt_week: bản đang chạy (pg_get_functiondef 07/12/2026) + thêm "|| app__no_noi / app__no_thu" (tệp 287, chỉ để hiện) ----------
create or replace function public.app_ca_debt_week(p_branch bigint, p_from text, p_to text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.app__need('chot_ca');
  if p_from !~ '^\d{4}-\d{2}-\d{2}$' or p_to !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Khoảng ngày không hợp lệ.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('report_id', r.id,
      'tao', coalesce((select jsonb_agg(jsonb_build_object('name', d.table_name, 'amount', d.amount, 'kind', d.kind, 'paid', d.closed_at is not null,
                  'collect_kind', d.collect_kind, 'paid_date', c.work_date, 'paid_shift', c.shift) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                from public.shift_debts d left join public.shift_reports c on c.id = d.closed_report_id
               where d.report_id = r.id or d.gap_report = r.id), '[]'),
      'thu', coalesce((select jsonb_agg(jsonb_build_object('name', d.table_name, 'amount', d.amount, 'kind', d.kind, 'collect_kind', d.collect_kind,
                  'from_date', coalesce(o.work_date, left(d.created_at, 10)), 'from_shift', o.shift) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
               where d.closed_report_id = r.id), '[]')))
    from public.shift_reports r
   where r.branch_id = p_branch and r.work_date between p_from and p_to
     and (exists (select 1 from public.shift_debts d where d.report_id = r.id or d.gap_report = r.id or d.closed_report_id = r.id))), '[]');
end $function$;

-- ---------- app_ca_get: bản đang chạy (pg_get_functiondef 07/12/2026) + thêm "|| app__no_noi / app__no_thu" (tệp 287, chỉ để hiện) ----------
create or replace function public.app_ca_get(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; prev public.shift_reports; prev_shift text; b public.branches; out jsonb; pe jsonb;
        h jsonb; ds boolean := public.app_can('doi_soat'); hide_prev boolean; hide_own boolean := false; nx public.shift_reports; ns text;
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  select * into b from public.branches where id = r.branch_id;
  prev_shift := public.app__ca_prev_shift(r.shift);
  if prev_shift is not null then
    select * into prev from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = prev_shift;
    if prev.id is not null then pe := public.app__ca_eff(prev.id); end if;
  end if;
  h := public.app__ca_hand(r.id);
  -- chưa đếm nhận két → không cho nhân viên thấy số két ca trước khai
  hide_prev := false;   -- bước 41: bỏ đếm mù, không ẩn số két ca trước
  if h is not null and hide_prev then h := h || jsonb_build_object('prev_cash', null, 'gap', null, 'hidden', true); end if;
  -- phiếu đã hoàn thành mà ca sau chưa đếm nhận két → giấu số két (và ảnh phiếu iPOS) với người khác
  ns := public.app__ca_next_shift(r.shift);
  if r.status = 'hoan_thanh' and not ds and coalesce(r.completed_by, -1) <> a.id and ns is not null then
    select * into nx from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = ns;
    hide_own := false;   -- bước 41
  end if;
  out := to_jsonb(r) || jsonb_build_object(
    'branch_code', coalesce(b.display_code, b.code), 'branch_name', b.name,
    'first_shift', (public.app__shifts())[1], 'second_shift', (public.app__shifts())[2],
    'created_by_name', public.app__acc_name(r.created_by), 'completed_by_name', public.app__acc_name(r.completed_by),
    'recon_by_name', public.app__acc_name(r.recon_by), 'updated_by_name', public.app__acc_name(r.updated_by),
    'prev', case when prev_shift is null then null else jsonb_build_object(
        'shift', prev_shift, 'id', prev.id, 'status', prev.status,
        'cash_counted', case when hide_prev then null when prev.status = 'hoan_thanh' then (pe ->> 'cash_counted')::bigint else prev.cash_counted end,
        'rev_end', case when prev.status = 'hoan_thanh' then pe ->> 'rev_end' else prev.rev_end end) end,
    'cash_hand', h,
    'tm_ids', coalesce((select jsonb_agg(distinct (s9 ->> 'employee_id')::bigint) from jsonb_array_elements(public.app__ca_staff(r.id)) s9 where public.app__tm_duoc(r.id, (s9 ->> 'employee_id')::bigint, s9 ->> 'source')), '[]'::jsonb),   -- tệp 241: ai được ghi ô lương tiền mặt
    'can_xoa_nham', coalesce(a.system_role, '') in ('chu', 'ql_tong') and r.status = 'dang_chot' and r.completed_at is null,
    'end_at', to_char(public.app__ca_end_at(r), 'YYYY-MM-DD HH24:MI'),
    'moves', coalesce((select jsonb_agg(to_jsonb(m) order by m.sort_order, m.id) from public.shift_report_moves m where m.report_id = r.id), '[]'),
    'staff', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash,
                           'sched', public.app__ca_sched(r.id, s.employee_id))
                         order by s.source, e.code) from public.shift_report_staff s join public.employees e on e.id = s.employee_id
                        where s.report_id = r.id), '[]'),
    'handover', coalesce((select jsonb_agg(to_jsonb(h2) || jsonb_build_object('created_by_name', public.app__acc_name(h2.created_by)) order by h2.id)
                            from public.handover_items h2 where h2.report_id = r.id), '[]'),
    'carried', coalesce((select jsonb_agg(to_jsonb(h2) || jsonb_build_object(
                            'created_by_name', public.app__acc_name(h2.created_by), 'done_by_name', public.app__acc_name(h2.done_by),
                            'from_date', o.work_date, 'from_shift', o.shift) order by o.work_date, h2.id)
                           from public.handover_items h2 join public.shift_reports o on o.id = h2.report_id
                          where h2.branch_id = r.branch_id and h2.report_id <> r.id
                            and (o.work_date, array_position(public.app__shifts(), o.shift)) < (r.work_date, array_position(public.app__shifts(), r.shift))
                            and (h2.done_at is null or h2.done_report_id = r.id)), '[]'),
    'goods', coalesce((select jsonb_agg(to_jsonb(g) order by g.id) from public.shift_report_goods g where g.report_id = r.id), '[]'),
    'photos', coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from public.shift_report_photos p
                         where p.report_id = r.id and not (hide_own and p.kind = 'ipos')), '[]'),
    'debts', coalesce((select jsonb_agg(to_jsonb(d) || jsonb_build_object('paid_date', (select coalesce(x.work_date, left(d.closed_at, 10)) from (select 1) one left join public.shift_reports x on x.id = d.closed_report_id where d.closed_at is not null),
                 'paid_shift', (select x.shift from public.shift_reports x where x.id = d.closed_report_id)) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id) from public.shift_debts d where d.report_id = r.id), '[]'),
    'open_debts', coalesce((select jsonb_agg(to_jsonb(d) || jsonb_build_object('from_date', coalesce(o.work_date, left(d.created_at, 10)), 'from_shift', o.shift, 'by_ql', d.report_id is null, 'created_name', public.app__acc_name(d.created_by),
                            'closed_by_name', public.app__acc_name(d.closed_by)) || public.app__no_noi(d.id) || public.app__no_thu(d.id) order by d.id)
                           from public.shift_debts d left join public.shift_reports o on o.id = d.report_id
                          where d.branch_id = r.branch_id and coalesce(d.report_id, 0) <> r.id
                            and (d.report_id is null or (o.work_date, array_position(public.app__shifts(), o.shift)) < (r.work_date, array_position(public.app__shifts(), r.shift)))
                            and (d.closed_at is null or d.closed_report_id = r.id)), '[]'),
    'recon_debts', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.table_name, 'phone', d.phone, 'amount', d.amount, 'item', d.gap_item, 'note', d.note,
                       'closed', d.closed_at is not null, 'closed_report_id', d.closed_report_id, 'collect_kind', d.collect_kind, 'by', public.app__acc_name(d.created_by)) order by d.id)
                     from public.shift_debts d where d.gap_report = r.id), '[]'),
    'checks', coalesce((select jsonb_object_agg(c.item, jsonb_build_object('by', public.app__acc_name(c.checked_by), 'at', c.checked_at))
                          from public.shift_report_checks c where c.report_id = r.id), '{}'),
    'check_items', to_jsonb(public.app__ca_check_items()),
    'money_items', to_jsonb(public.app__ca_money_items()),
    'results', coalesce((select jsonb_object_agg(x.item, jsonb_build_object('result', x.result, 'amount', x.amount, 'computed', x.computed, 'basis', x.basis,
                           'reason', x.reason, 'by', public.app__acc_name(x.by_account), 'at', x.at))
                          from public.shift_report_results x where x.report_id = r.id), '{}'),
    'shortfalls', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'item', s.item, 'employee_id', s.employee_id, 'employee', e.code || ' – ' || e.name,
                           'amount', s.amount, 'status', s.status, 'status_note', s.status_note, 'seen_at', s.seen_at, 'reply', s.reply) order by s.id)
                          from public.shift_shortfalls s join public.employees e on e.id = s.employee_id
                         where s.report_id = r.id and s.status <> 'huy'), '[]'),
    'money', case when r.status = 'hoan_thanh' and ds and public.app__cs_ok(r.branch_id) then public.app__ca_money(r.id) end,
    'move_notes', case when r.status = 'hoan_thanh' then public.app__ca_move_notes(r.id) end,   -- bước 120: ghi chú sửa thu chi (nhân viên cũng xem)
    'forced_start', public.app__ca_forced_start(r),
    'tol', public.app__ca_tol(),
    'can_edit', r.status = 'dang_chot',
    'can_recon', ds and r.status = 'hoan_thanh' and public.app__ca_auto_ok(a, r.branch_id),
    'recon_note', case when ds and r.status = 'hoan_thanh' and not public.app__ca_auto_ok(a, r.branch_id) then 'Chỉ quản lý đối soát cơ sở này (Bảng phân công), Quản lý tổng hoặc Chủ kiểm tra / sửa được phiếu này.' end,
    'can_reopen', public.app_can('mo_lai_phieu_ca') and r.status = 'hoan_thanh');
  if hide_own then out := out || jsonb_build_object('cash_counted', null, 'cash_hidden', true); end if;
  out := public.app__ca_get_rieng(out, a, r);   -- tệp 256
  return public.app__ca_get_loc(out, a, r);
end $function$;

-- ===== Chốt tháng: khung Khách nợ / Nợ nội bộ (app_fin_tien_xem, mục 'no' của tệp 282) — thêm nơi · ai ghi · giờ, và nơi lần thu =====
-- Chỉ thêm khoá chữ vào mỗi khoản nợ; không đổi khoản nào, không đổi số. Vá tại chỗ (như tệp 282): chạy lại nhiều lần không sao.
create or replace function pg_temp.va287(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '287: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '287: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;
select pg_temp.va287('public.app_fin_tien_xem(bigint, text)'::regprocedure,
$a$'cu', left(q.d, 7) <> p_month) order by q.d, q.id)$a$,
$a$'cu', left(q.d, 7) <> p_month) || public.app__no_noi(q.id) || public.app__no_thu(q.id) order by q.d, q.id)$a$,
'public.app__no_noi(q.id)');

insert into public.app_migrations(file) values ('287_ghi_ro_ca.sql') on conflict (file) do nothing;
