-- 280 — Luật chốt tiền ĐỢT 4 (luật 6): kế toán đổi tệp Fabi / số dư ngân hàng / tiền về muộn làm đổi số của một ca
--       (anh Tiến 03/12/2026, bấm chọn "Tự mở lại Chốt tiền" + "Chặn hẳn"; thiết kế tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md mục Đợt 4).
--       VÙNG KHOÁ 1. Chạy SAU tệp 274 / 279.
-- Luật:
--   * quản lý CHƯA Chốt tiền → ca tự mở lại (các đường đang có: app__stc_fabi_tick, app__ca_auto_green, app__kt_bank_open_sync, app__kt_late_mo_lai);
--     thêm: ca đã Hoàn thành mà số tiền của ca (lệch TM / CK của tệp 238 + tiền vào quỹ của ca) thật sự đổi thì cũng tự mở lại.
--   * quản lý ĐÃ Chốt tiền → ca tự mở lại VÀ bỏ dấu Chốt tiền (xoá fin_money_closes, nhật ký 'tu_mo', báo người đã chốt + Chủ),
--     chạy dưới cờ app.tien_he_thong để qua khoá Chốt tiền (tệp 274).
--   * Chủ ĐÃ chốt tháng → CHẶN HẲN (Fabi / số dư ngân hàng / tiền về muộn của tháng đó). Tải nhiều tệp Fabi: tệp của tháng đã chốt bị bỏ qua
--     và liệt kê ra (app_fabi_upload đã bắt lỗi từng tệp), tệp khác vẫn nạp.
--   * Mọi lần nhận thay đổi: một dòng ca_doi_so (ai, lúc nào, số cũ / mới) → khung vàng ở trang đối soát ca + nhãn ở Chốt ca + chuông;
--     ca Hoàn thành lại thì dòng ghi xong_at (chuyển vào lịch sử ca).
-- Không đổi cách tính tiền / tồn quỹ / lãi; không mở thêm quyền; không xoá dữ liệu cũ. Chạy lại nhiều lần không sao.
set local lock_timeout = '3s';

-- ===== 0. Bảng =====
create table if not exists public.ca_doi_so (
  id bigserial primary key,
  report_id bigint not null references public.shift_reports(id) on delete cascade,
  nguon text not null check (nguon in ('fabi', 'ngan_hang', 'tien_ve_muon')),
  by_account bigint,
  at text not null default public.vn_now_text(),
  cu jsonb, moi jsonb,                         -- số của ca trước / sau (đủ các khoá của app__doi_so_so; web chỉ hiện khoá đổi)
  da_mo_lai boolean not null default false,    -- ca đang Hoàn thành bị tự mở lại
  bo_chot_tien boolean not null default false, -- dấu Chốt tiền của tháng bị bỏ
  thang_bo text,                               -- tháng bị bỏ dấu Chốt tiền (YYYY-MM)
  ghi_chu text,
  xong_at text);                               -- ca Hoàn thành lại → chuyển vào lịch sử
create index if not exists ca_doi_so_cho on public.ca_doi_so(report_id) where xong_at is null;
alter table public.ca_doi_so enable row level security;
revoke all on public.ca_doi_so from public, anon, authenticated;
revoke all on sequence public.ca_doi_so_id_seq from public, anon, authenticated;

-- ===== 1. Số của một ca dùng để so trước / sau =====
-- tiền của ca = lệch TM / CK (app__gap238_tien, như tệp 238) + tiền vào quỹ (app__fund_ca_all — cùng công thức sổ quỹ); thêm số Fabi / ngân hàng để hiện.
create or replace function public.app__doi_so_so(p_report bigint) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
declare v_r public.shift_reports; v_e jsonb; v_b jsonb; v_g jsonb; v_tm bigint; v_ck bigint;
begin
  select * into v_r from public.shift_reports where id = p_report;
  if v_r.id is null or v_r.status <> 'hoan_thanh' then return null; end if;
  v_e := public.app__ca_eff(p_report);
  v_b := public.app__kt_bank_sum(v_r);
  v_g := public.app__gap238_tien(p_report);
  select sum(f.amount) filter (where f.pm = 'tien_mat'), sum(f.amount) filter (where f.pm = 'chuyen_khoan') into v_tm, v_ck
    from public.app__fund_ca_all(v_r.branch_id, v_r.work_date, v_r.work_date) f where f.report_id = p_report;
  return jsonb_build_object(
    'dt', nullif(v_e ->> 'total_revenue', '')::bigint, 'tm_fabi', nullif(v_e ->> 'pos_cash', '')::bigint, 'ck_fabi', nullif(v_e ->> 'pos_transfer', '')::bigint,
    'no', nullif(v_e ->> 'pos_debt', '')::bigint,
    'nh', case when coalesce((v_b ->> 'account_count')::int, 0) > 0 and (v_b ->> 'entered')::int = (v_b ->> 'account_count')::int then (v_b ->> 'received')::bigint end,
    'lech_tm', (v_g ->> 'tien_mat')::bigint, 'lech_ck', (v_g ->> 'chuyen_khoan')::bigint, 'quy_tm', v_tm, 'quy_ck', v_ck);
end $f$;
revoke all on function public.app__doi_so_so(bigint) from public, anon, authenticated;

-- tiền của ca có đổi không (chỉ các khoá tiền, không tính doanh thu / số Fabi để hiện)
create or replace function public.app__doi_so_tien(p_cu jsonb, p_moi jsonb) returns boolean
 language sql immutable set search_path to 'public' as $f$
  select exists (select 1 from unnest(array['lech_tm', 'lech_ck', 'quy_tm', 'quy_ck']) k where p_cu -> k is distinct from p_moi -> k) $f$;
revoke all on function public.app__doi_so_tien(jsonb, jsonb) from public, anon, authenticated;

-- dòng chữ "Lệch tiền mặt: −10.000 → −30.000; …" (chuông, nhật ký)
create or replace function public.app__doi_so_chu(p_cu jsonb, p_moi jsonb) returns text
 language sql stable security definer set search_path to 'public' as $f$
  select string_agg(l.t || ': ' || coalesce(public.app__vnd((p_cu ->> l.k)::bigint), 'trống') || ' → ' || coalesce(public.app__vnd((p_moi ->> l.k)::bigint), 'trống'), '; ' order by l.o)
    from (values (1, 'lech_tm', 'Lệch tiền mặt'), (2, 'lech_ck', 'Lệch chuyển khoản'), (3, 'quy_tm', 'Tiền mặt vào quỹ'), (4, 'quy_ck', 'Chuyển khoản vào quỹ'),
                 (5, 'nh', 'Ngân hàng nhận'), (6, 'dt', 'Doanh thu Fabi'), (7, 'tm_fabi', 'Bán tiền mặt Fabi'), (8, 'ck_fabi', 'Bán chuyển khoản Fabi'), (9, 'no', 'Nợ Fabi')) l(o, k, t)
   where p_cu -> l.k is distinct from p_moi -> l.k $f$;
revoke all on function public.app__doi_so_chu(jsonb, jsonb) from public, anon, authenticated;

create or replace function public.app__doi_so_nguon_ten(p text) returns text
 language sql immutable set search_path to 'public' as $f$
  select case p when 'fabi' then 'tệp Fabi' when 'ngan_hang' then 'số dư ngân hàng' when 'tien_ve_muon' then 'tiền về muộn' else coalesce(p, '') end $f$;
revoke all on function public.app__doi_so_nguon_ten(text) from public, anon, authenticated;

-- ===== 2. Bản chụp trong giao dịch (cờ phiên app.doi_so: {ca: {c: số cũ, d: đã Hoàn thành, x: đã có kết quả tiền, k: kế toán đổi, n: nguồn, b: ai, p: chờ xét, mo, bo}}) =====
create or replace function public.app__doi_so_chup(p_ids bigint[], p_nguon text, p_kt boolean) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare v_j jsonb := coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb; v_i bigint; v_a bigint; v_c jsonb; v_doi boolean := false;
begin
  begin v_a := (public.app_account()).id; exception when others then v_a := null; end;
  for v_i in select distinct u from unnest(p_ids) u where u is not null loop
    if v_j ? v_i::text then   -- đã chụp trong giao dịch này: giữ số cũ, đánh dấu chờ xét lại
      v_j := jsonb_set(v_j, array[v_i::text], (v_j -> v_i::text) || jsonb_build_object('p', true, 'k', coalesce((v_j #>> array[v_i::text, 'k'])::boolean, false) or p_kt));
      v_doi := true; continue;
    end if;
    v_c := public.app__doi_so_so(v_i);
    continue when v_c is null;   -- phiếu chưa gửi: không có gì để so
    v_j := v_j || jsonb_build_object(v_i::text, jsonb_build_object('c', v_c,
      'd', exists (select 1 from public.stc_ca_done d where d.report_id = v_i),
      'x', exists (select 1 from public.shift_report_results s where s.report_id = v_i and s.item in ('tien_mat', 'chuyen_khoan')),
      'k', p_kt, 'n', p_nguon, 'b', v_a, 'p', true));
    v_doi := true;
  end loop;
  if v_doi then perform set_config('app.doi_so', v_j::text, true); end if;
end $f$;
revoke all on function public.app__doi_so_chup(bigint[], text, boolean) from public, anon, authenticated;

create or replace function public.app__doi_so_dat(p_report bigint, p_them jsonb) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare v_j jsonb := coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb;
begin
  if not v_j ? p_report::text then return; end if;
  perform set_config('app.doi_so', jsonb_set(v_j, array[p_report::text], (v_j -> p_report::text) || p_them)::text, true);
end $f$;
revoke all on function public.app__doi_so_dat(bigint, jsonb) from public, anon, authenticated;

-- ===== 3. Ghi / gộp dòng ca_doi_so của một ca (một ca còn chờ chỉ MỘT dòng: đổi tiếp thì gộp, đổi về như cũ mà chưa mở lại gì thì xoá) =====
-- p_bao: lúc số đã là số cuối (bước xét cuối giao dịch) → ghi nhật ký ca + chuông, mỗi ca một lần trong giao dịch
create or replace function public.app__doi_so_ghi(p_report bigint, p_bao boolean) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare v_v jsonb := coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb -> p_report::text;
  v_moi jsonb; v_cu jsonb; v_row public.ca_doi_so; v_mo boolean; v_bo text; v_r public.shift_reports; v_chu text; v_x bigint; v_by bigint;
begin
  if v_v is null or v_v -> 'c' is null or jsonb_typeof(v_v -> 'c') <> 'object' then return; end if;
  v_moi := public.app__doi_so_so(p_report);
  if v_moi is null then return; end if;
  v_cu := v_v -> 'c'; v_mo := coalesce((v_v ->> 'mo')::boolean, false); v_bo := nullif(v_v ->> 'bo', ''); v_by := nullif(v_v ->> 'b', '')::bigint;
  select * into v_row from public.ca_doi_so where report_id = p_report and xong_at is null order by id desc limit 1 for update;
  if v_row.id is not null then
    v_cu := coalesce(v_row.cu, v_cu); v_mo := v_mo or v_row.da_mo_lai; v_bo := coalesce(v_bo, v_row.thang_bo);
    if v_cu = v_moi and not v_mo and v_bo is null then   -- đổi về như cũ, ca không bị mở lại → bỏ dòng (không để dòng rác)
      delete from public.ca_doi_so where id = v_row.id; return;
    end if;
    update public.ca_doi_so set moi = v_moi, at = public.vn_now_text(), by_account = coalesce(v_by, by_account),
           da_mo_lai = v_mo, bo_chot_tien = v_bo is not null, thang_bo = v_bo,
           ghi_chu = case when v_cu <> v_moi then null when v_row.moi is distinct from v_row.cu then 'Số đã về như cũ — chỉ cần Hoàn thành lại ca.'
                          else coalesce(v_row.ghi_chu, 'Số tiền không đổi — ' || public.app__doi_so_nguon_ten(v_row.nguon) || ' tải lại khác lần trước (vd hoá đơn sửa / xoá).') end
     where id = v_row.id;
  else
    -- dòng mới: số tiền của ca đổi (ca đã Hoàn thành, hoặc quản lý đã xác nhận tiền và đây là kế toán đổi), hoặc ca bị tự mở lại
    if not (v_mo or (public.app__doi_so_tien(v_cu, v_moi)
                     and (coalesce((v_v ->> 'd')::boolean, false) or (coalesce((v_v ->> 'k')::boolean, false) and coalesce((v_v ->> 'x')::boolean, false))))) then
      return;
    end if;
    insert into public.ca_doi_so(report_id, nguon, by_account, cu, moi, da_mo_lai, bo_chot_tien, thang_bo, ghi_chu)
    values (p_report, coalesce(v_v ->> 'n', 'fabi'), v_by, v_cu, v_moi, v_mo, v_bo is not null, v_bo,
            case when v_cu = v_moi then 'Số tiền không đổi — ' || public.app__doi_so_nguon_ten(v_v ->> 'n') || ' tải lại khác lần trước (vd hoá đơn sửa / xoá).' end);
  end if;
  if not p_bao or coalesce((v_v ->> 'bao')::boolean, false) then return; end if;
  perform public.app__doi_so_dat(p_report, '{"bao": true}');
  select * into v_r from public.shift_reports where id = p_report;
  v_chu := coalesce(public.app__doi_so_chu(v_cu, v_moi), 'số tiền không đổi');
  insert into public.shift_recon_log(report_id, action, before, after, reason, by_account)
  values (p_report, 'ke_toan_doi_so', v_cu, v_moi, 'Kế toán đổi ' || public.app__doi_so_nguon_ten(v_v ->> 'n') || ': ' || v_chu
          || case when v_mo then ' — ca tự mở lại' else '' end || case when v_bo is not null then ' — dấu Chốt tiền tháng ' || to_char((v_bo || '-01')::date, 'MM/YYYY') || ' tự bỏ' else '' end, v_by);
  -- chuông: Chủ, Quản lý tổng, quản lý đối soát của quán (Bảng phân công) — trừ người vừa đổi
  for v_x in select a.id from public.accounts a where coalesce(a.locked, 0) = 0 and a.id is distinct from v_by
      and (a.system_role in ('chu', 'ql_tong') or (a.system_role = 'ql' and a.id = any(public.app__pc_who(1, 'branch', v_r.branch_id)))) loop
    perform public.app__notify(v_x, 'Kế toán đổi số — ' || public.app__ca_title(v_r),
      v_chu || '.' || case when v_mo then ' Ca đã tự mở lại — xem lại rồi Hoàn thành lại.' else '' end
        || case when v_bo is not null then ' Dấu Chốt tiền tháng ' || to_char((v_bo || '-01')::date, 'MM/YYYY') || ' đã bỏ.' else '' end,
      '/ca/doi-soat?id=' || p_report);
  end loop;
end $f$;
revoke all on function public.app__doi_so_ghi(bigint, boolean) from public, anon, authenticated;

-- ===== 4. Bỏ dấu Hoàn thành do hệ thống (đường tự mở lại đang có) — thêm luật 6 khi đang trong lượt kế toán đổi số =====
create or replace function public.app__stc_undone_sys(p_report bigint) returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare v_ng text := coalesce(current_setting('app.doi_so_nguon', true), ''); v_r public.shift_reports; v_c public.fin_money_closes; v_keep text; v_b public.branches;
  v_by bigint; v_x bigint; v_j jsonb; v_sau boolean := false;
begin
  if not exists (select 1 from public.stc_ca_done where report_id = p_report) then return; end if;
  if v_ng = '' then delete from public.stc_ca_done where report_id = p_report; return; end if;   -- không phải kế toán đổi số: như cũ
  select * into v_r from public.shift_reports where id = p_report;
  v_j := coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb;
  if v_j ? p_report::text then v_sau := not coalesce((v_j #>> array[p_report::text, 'p'])::boolean, true);   -- bước xét cuối đã qua ca này → báo ngay
  else perform public.app__doi_so_chup(array[p_report], v_ng, true); end if;   -- ca sau đổi số dư đầu theo: chụp trước khi đổi
  v_by := nullif(coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb #>> array[p_report::text, 'b'], '')::bigint;
  v_keep := coalesce(current_setting('app.tien_he_thong', true), '');
  perform set_config('app.tien_he_thong', '1', true);
  select * into v_c from public.fin_money_closes where branch_id = v_r.branch_id and month = left(v_r.work_date, 7) for update;
  if v_c.branch_id is not null and not public.app__fin_locked(v_r.branch_id, v_r.work_date) then
    -- luật 6: quản lý đã Chốt tiền → tự bỏ dấu Chốt tiền
    delete from public.fin_money_closes where branch_id = v_c.branch_id and month = v_c.month;
    insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
    values (v_c.branch_id, v_c.month, 'tu_mo', v_by, jsonb_build_object('reason', 'Kế toán đổi ' || public.app__doi_so_nguon_ten(v_ng) || ' — ' || public.app__ca_title(v_r)
              || ' tự mở lại nên dấu Chốt tiền tự bỏ. Đối soát lại ca rồi Chốt tiền lại.', 'report_id', p_report, 'nguon', v_ng,
              'chot_cu', jsonb_build_object('by', v_c.by_account, 'at', v_c.at, 'rows_tm', v_c.rows_tm, 'rows_ck', v_c.rows_ck)));
    perform public.app__doi_so_dat(p_report, jsonb_build_object('bo', v_c.month));
    select * into v_b from public.branches where id = v_r.branch_id;
    for v_x in select a.id from public.accounts a where coalesce(a.locked, 0) = 0 and (a.id = v_c.by_account or a.system_role = 'chu') loop
      perform public.app__notify(v_x, 'Chốt tiền ' || coalesce(v_b.display_code, v_b.code) || ' tháng ' || to_char((v_c.month || '-01')::date, 'MM/YYYY') || ' đã tự bỏ',
        'Kế toán đổi ' || public.app__doi_so_nguon_ten(v_ng) || ' — ' || public.app__ca_title(v_r) || ' tự mở lại. Quản lý đối soát lại ca rồi Chốt tiền lại.',
        '/ca/doi-soat?id=' || p_report);
    end loop;
    perform public.app_log('tu_mo_chot_tien', 'branch=' || v_c.branch_id || ' ' || v_c.month || ' report=' || p_report || ' ' || v_ng);
  end if;
  delete from public.stc_ca_done where report_id = p_report;
  perform set_config('app.tien_he_thong', v_keep, true);
  perform public.app__doi_so_dat(p_report, jsonb_build_object('mo', true));
  perform public.app__doi_so_ghi(p_report, v_sau);   -- ghi ngay (bước xét cuối giao dịch cập nhật số mới, báo chuông)
end $f$;
revoke all on function public.app__stc_undone_sys(bigint) from public, anon, authenticated;

-- ===== 5. Trước khi ghi bảng của kế toán: chặn tháng đã chốt + chụp số + đánh dấu lượt kế toán đổi số =====
create or replace function public.app__doi_so_truoc() returns trigger
 language plpgsql security definer set search_path to 'public' as $f$
declare v_o jsonb := case when TG_OP <> 'INSERT' then to_jsonb(OLD) end; v_n jsonb := case when TG_OP <> 'DELETE' then to_jsonb(NEW) end;
  v_cols text[]; v_ng text; v_ids bigint[] := '{}'; v_z jsonb; v_kt boolean; v_rr record; v_done boolean;
begin
  if TG_TABLE_NAME = 'fabi_shifts' then v_ng := 'fabi';
    v_cols := array['branch_id', 'work_date', 'shift', 'dau', 'cuoi', 'net', 'ck', 'tm', 'no', 'other', 'hd', 'tong', 'pay', 'tra_no', 'sua', 'bills', 'items', 'groups'];
  elsif TG_TABLE_NAME = 'bank_account_balances' then v_ng := 'ngan_hang'; v_cols := array['report_id', 'account_id', 'opening', 'closing', 'transfers_out', 'opening_manual'];
  else v_ng := 'tien_ve_muon'; v_cols := array['account_id', 'origin_report_id', 'arrived_report_id', 'amount']; end if;
  -- chỉ đổi cột phụ (giờ tải, người tải, ghi chú, số cốc, kết quả so…) → không phải đổi số
  if TG_OP = 'UPDATE' and not exists (select 1 from unnest(v_cols) c where v_o -> c is distinct from v_n -> c) then return NEW; end if;
  -- "insert … on conflict do update": dòng đã có thì bước UPDATE ngay sau mới là đổi số thật (Postgres chạy trigger INSERT trước)
  if TG_OP = 'INSERT' and ((TG_TABLE_NAME = 'fabi_shifts' and exists (select 1 from public.fabi_shifts z where z.ma_ca = v_n ->> 'ma_ca'))
      or (TG_TABLE_NAME = 'bank_account_balances' and exists (select 1 from public.bank_account_balances z where z.report_id = (v_n ->> 'report_id')::bigint and z.account_id = (v_n ->> 'account_id')::bigint))) then
    return NEW;
  end if;
  foreach v_z in array array[v_o, v_n] loop
    continue when v_z is null;
    if TG_TABLE_NAME = 'fabi_shifts' then
      -- luật 6: tháng đã chốt → chặn hẳn (kể cả tệp chưa khớp phiếu ca)
      if public.app__fin_locked((v_z ->> 'branch_id')::bigint, v_z ->> 'work_date') then
        raise exception 'Tháng % của quán % đã CHỐT — không nhận tệp Fabi ca % %. Chủ mở lại chốt tháng trước rồi mới tải lại.',
          to_char((left(v_z ->> 'work_date', 7) || '-01')::date, 'MM/YYYY'), coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = (v_z ->> 'branch_id')::bigint), '?'),
          coalesce(v_z ->> 'shift', ''), to_char((v_z ->> 'work_date')::date, 'DD/MM') using hint = 'fin_khoa';
      end if;
      v_ids := v_ids || (v_z ->> 'report_id')::bigint
        || array(select r.id from public.shift_reports r where r.branch_id = (v_z ->> 'branch_id')::bigint and r.work_date = v_z ->> 'work_date' and r.shift = v_z ->> 'shift');
    elsif TG_TABLE_NAME = 'bank_account_balances' then v_ids := v_ids || (v_z ->> 'report_id')::bigint;
    else v_ids := v_ids || (v_z ->> 'origin_report_id')::bigint || (v_z ->> 'arrived_report_id')::bigint; end if;
  end loop;
  for v_rr in select s.id, s.branch_id, s.work_date, s.shift from public.shift_reports s where s.id = any(v_ids) and public.app__fin_locked(s.branch_id, s.work_date) loop
    raise exception 'Tháng % của quán % đã CHỐT — không đổi được % của ca % %. Chủ mở lại chốt tháng trước rồi mới đổi.',
      to_char((left(v_rr.work_date, 7) || '-01')::date, 'MM/YYYY'), coalesce((select coalesce(b.display_code, b.code) from public.branches b where b.id = v_rr.branch_id), '?'),
      public.app__doi_so_nguon_ten(v_ng), v_rr.shift, to_char(v_rr.work_date::date, 'DD/MM') using hint = 'fin_khoa';
  end loop;
  -- kế toán ĐỔI LẠI số đã có (không phải nhập lần đầu)? — tệp Fabi tải lại / chuyển ca; số dư ngân hàng đã nhập rồi sửa (chỉ đổi phần chuyển ra
  -- = phiếu quản lý làm trong ca, tệp 273 / 276 / 278 → không phải); tiền về muộn luôn là chỉnh lại. Ca đã Hoàn thành thì mọi lần đổi đều tính.
  v_kt := case TG_TABLE_NAME
            when 'fabi_shifts' then TG_OP <> 'INSERT'
            when 'bank_account_balances' then TG_OP = 'DELETE' or (TG_OP = 'UPDATE' and v_o ->> 'closing' is not null
              and (v_o -> 'opening', v_o -> 'closing', v_o -> 'opening_manual') is distinct from (v_n -> 'opening', v_n -> 'closing', v_n -> 'opening_manual'))
            else true end;
  v_done := exists (select 1 from public.stc_ca_done d where d.report_id = any(v_ids));
  if not v_kt and not v_done then if TG_OP = 'DELETE' then return OLD; end if; return NEW; end if;
  perform set_config('app.doi_so_nguon', v_ng, true);
  perform public.app__doi_so_chup(v_ids, v_ng, v_kt);
  -- số dư ngân hàng của ca đã Hoàn thành trong tháng đã Chốt tiền: mở lại ca + bỏ Chốt tiền NGAY (trước khoá z_tien_khoa của tệp 274)
  if TG_TABLE_NAME = 'bank_account_balances' then
    for v_rr in select s.id from public.shift_reports s where s.id = any(v_ids)
        and exists (select 1 from public.stc_ca_done d where d.report_id = s.id)
        and exists (select 1 from public.fin_money_closes c where c.branch_id = s.branch_id and c.month = left(s.work_date, 7)) loop
      perform public.app__stc_undone_sys(v_rr.id);
      update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = v_rr.id and recon_status = 'hoan_thanh';
      if found then insert into public.shift_recon_log(report_id, action, reason, by_account)
        values (v_rr.id, 'mo_lai_doi_soat', 'Kế toán đổi số dư ngân hàng — ca tự mở lại, dấu Chốt tiền của tháng tự bỏ', null); end if;
    end loop;
  end if;
  if TG_OP = 'DELETE' then return OLD; end if; return NEW;
end $f$;
revoke all on function public.app__doi_so_truoc() from public, anon, authenticated;

-- ===== 6. Cuối giao dịch: so số mới với bản chụp — tiền của ca đã Hoàn thành đổi thì tự mở lại; ghi ca_doi_so =====
create or replace function public.app__doi_so_kiem() returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare v_j jsonb := coalesce(nullif(current_setting('app.doi_so', true), ''), '{}')::jsonb; v_k text; v_v jsonb; v_moi jsonb; v_id bigint;
begin
  if v_j = '{}'::jsonb then return; end if;
  for v_k, v_v in select * from jsonb_each(v_j) loop
    continue when not coalesce((v_v ->> 'p')::boolean, false);
    v_id := v_k::bigint;
    perform public.app__doi_so_dat(v_id, '{"p": false}');
    begin
      v_moi := public.app__doi_so_so(v_id);
      if v_moi is not null and v_v -> 'c' is not null and jsonb_typeof(v_v -> 'c') = 'object' and public.app__doi_so_tien(v_v -> 'c', v_moi)
         and exists (select 1 from public.stc_ca_done d where d.report_id = v_id) then
        perform 1 from public.shift_reports where id = v_id for update;
        perform public.app__stc_undone_sys(v_id);   -- trong lượt kế toán: bỏ Chốt tiền nếu có, ghi ca_doi_so
        update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = v_id and recon_status = 'hoan_thanh';
        if found then insert into public.shift_recon_log(report_id, action, reason, by_account)
          values (v_id, 'mo_lai_doi_soat', 'Kế toán đổi ' || public.app__doi_so_nguon_ten(v_v ->> 'n') || ' làm đổi số tiền của ca — ca tự mở lại, xem lại rồi Hoàn thành lại', null); end if;
      end if;
      perform public.app__doi_so_ghi(v_id, true);
    exception when others then
      begin perform public.app_log('doi_so_loi', 'report=' || v_k || ': ' || sqlerrm); exception when others then null; end;
    end;
  end loop;
end $f$;
revoke all on function public.app__doi_so_kiem() from public, anon, authenticated;

create or replace function public.app__doi_so_kiem_trg() returns trigger
 language plpgsql security definer set search_path to 'public' as $f$
begin perform public.app__doi_so_kiem(); return null; end $f$;
revoke all on function public.app__doi_so_kiem_trg() from public, anon, authenticated;

-- ca Hoàn thành lại → dòng đổi số chuyển vào lịch sử
create or replace function public.app__doi_so_xong_trg() returns trigger
 language plpgsql security definer set search_path to 'public' as $f$
begin
  update public.ca_doi_so set xong_at = public.vn_now_text() where report_id = NEW.report_id and xong_at is null;
  return null;
end $f$;
revoke all on function public.app__doi_so_xong_trg() from public, anon, authenticated;

do $t$
declare v_t text;
begin
  foreach v_t in array array['fabi_shifts', 'bank_account_balances', 'bank_late_receipts'] loop
    execute format('drop trigger if exists a00_doi_so on public.%I', v_t);
    execute format('create trigger a00_doi_so before insert or update or delete on public.%I for each row execute function public.app__doi_so_truoc()', v_t);
    execute format('drop trigger if exists a1_doi_so on public.%I', v_t);
    -- tên a1_ để chạy TRƯỚC ca_auto_* / z_gap238 (cùng lúc cuối giao dịch, theo thứ tự tên)
    execute format('create constraint trigger a1_doi_so after insert or update or delete on public.%I deferrable initially deferred for each row execute function public.app__doi_so_kiem_trg()', v_t);
  end loop;
  drop trigger if exists zz_doi_so_xong on public.stc_ca_done;
  create trigger zz_doi_so_xong after insert on public.stc_ca_done for each row execute function public.app__doi_so_xong_trg();
end $t$;

-- ===== 7. Web đọc =====
-- trang đối soát ca: các lần kế toán đổi số của ca (còn chờ trước, rồi lịch sử)
create or replace function public.app_ca_doi_so(p_report bigint) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
declare v_a public.accounts := public.app_account(); v_r public.shift_reports;
begin
  select * into v_r from public.shift_reports where id = p_report;
  if v_r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if v_a.id is null or coalesce(v_a.locked, 0) = 1 or not coalesce(public.app__ca_auto_ok(v_a, v_r.branch_id), false) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'nguon', d.nguon, 'by', public.app__acc_name(d.by_account), 'at', d.at, 'cu', d.cu, 'moi', d.moi,
      'da_mo_lai', d.da_mo_lai, 'bo_chot_tien', d.bo_chot_tien, 'thang_bo', d.thang_bo, 'ghi_chu', d.ghi_chu, 'xong_at', d.xong_at)
      order by (d.xong_at is null) desc, d.id desc) from public.ca_doi_so d where d.report_id = p_report), '[]'::jsonb);
end $f$;
revoke all on function public.app_ca_doi_so(bigint) from public, anon;
grant execute on function public.app_ca_doi_so(bigint) to authenticated;

-- danh sách Chốt ca: ca nào của ngày còn "Kế toán đổi số" chưa xong (chỉ quán người xem đối soát được)
create or replace function public.app_ca_doi_so_ngay(p_date text) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
declare v_a public.accounts := public.app_account();
begin
  if v_a.id is null or coalesce(v_a.locked, 0) = 1 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(distinct d.report_id) from public.ca_doi_so d join public.shift_reports r on r.id = d.report_id
     where d.xong_at is null and r.work_date = p_date and coalesce(public.app__ca_auto_ok(v_a, r.branch_id), false)), '[]'::jsonb);
end $f$;
revoke all on function public.app_ca_doi_so_ngay(text) from public, anon;
grant execute on function public.app_ca_doi_so_ngay(text) to authenticated;

insert into public.app_migrations(file) values ('280_ke_toan_doi_so.sql') on conflict (file) do nothing;
