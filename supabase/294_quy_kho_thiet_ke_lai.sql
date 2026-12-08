-- 294 · Quỹ kho thiết kế lại (anh Tiến chốt 08/12/2026, trừ ô Tồn kho) — VÙNG KHOÁ 1, số trước–sau gửi anh trước khi chạy thật.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-08-quy-kho-thiet-ke-lai-design.md · kế hoạch: tai_lieu/superpowers/plans/2026-12-08-quy-kho-thiet-ke-lai.md
-- Chạy lại nhiều lần không sao. Bài thử trên bản sao: kiem_tra/quy_kho_294_ban_sao.sh
-- ===================== Phần 0: đổi cấu trúc bảng TRƯỚC mọi lệnh sửa dữ liệu (máy chủ chạy cả tệp trong một giao dịch:
-- ALTER TABLE shift_debts sau khi đã thêm / sửa dòng nợ sẽ lỗi "pending trigger events" — gặp lúc chạy thử 08/12)
alter table public.kho_quy drop constraint if exists kho_quy_loai_check;
alter table public.kho_quy add constraint kho_quy_loai_check check (loai in ('muon_ck', 'muon_tra_ho', 'chi', 'tra_lhp', 'tra_kho', 'bu_tru', 'chi_khac', 'thu_khac'));
alter table public.kho_quy add column if not exists debt_id bigint;   -- muon_ck: khoản nợ Kho tổng ngoài ca tạo kèm

alter table public.shift_debts drop constraint if exists shift_debts_collect_kind_check;
alter table public.shift_debts add constraint shift_debts_collect_kind_check
  check (collect_kind is null or collect_kind in ('tien_mat', 'chuyen_khoan', 'gia_dinh', 'tru_luong', 'quan_chiu', 'bu_tru'));   -- bu_tru: đóng bằng bù trừ Quỹ kho, không có tiền


do $$ begin   -- lần chạy đầu: không được còn giao dịch Quỹ kho kiểu cũ (sẽ thôi tính vào Kho nợ LHP)
  if not exists (select 1 from public.app_migrations where file = '294_quy_kho_thiet_ke_lai.sql')
     and exists (select 1 from public.kho_quy where huy_at is null and (loai in ('muon_tra_ho', 'tra_lhp', 'bu_tru') or (loai = 'muon_ck' and debt_id is null))) then
    raise exception 'Tệp 294 dừng: còn giao dịch Quỹ kho kiểu cũ (mượn / trả LHP / bù trừ) chưa huỷ — xem lại trước khi chạy.'; end if;
end $$;

-- ===================== Phần 1: Kho nợ LHP = nợ Kho tổng chưa thu · bỏ "Cho kho tổng mượn" · bắt đầu 01/11
-- Nguồn sự thật của "kho nợ <quán>" là các khoản nợ Kho tổng (shift_debts.grp = 'kho') chưa đóng — Quỹ kho và Công nợ luôn cùng số.
create or replace function public.app__kho_no_quan() returns table(branch_id bigint, so bigint)
language sql stable security definer set search_path = public as $$
  select d.branch_id, sum(d.amount)::bigint from public.shift_debts d where d.grp = 'kho' and d.closed_at is null group by d.branch_id $$;
revoke all on function public.app__kho_no_quan() from public, anon, authenticated;

create or replace function public.app__kho_no_lhp() returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce((select q.so from public.app__kho_no_quan() q where q.branch_id = public.app__kho_lhp()), 0)::bigint $$;

-- "Cho kho tổng mượn" trên khoản chi của ca: bỏ (anh 08/12). Khoản chi này bấm Thành nợ, chọn Kho tổng.
create or replace function public.app_kho_ca_muon(p_report bigint, p_mkey text) returns void
language plpgsql security definer set search_path = public as $$
begin
  raise exception 'Cho kho tổng mượn đã bỏ (08/12) — khoản chi này bấm Thành nợ, chọn Kho tổng.';
end $$;

-- Chuyển các khoản đã chọn "Cho kho tổng mượn" thành nợ Kho tổng của ca (đúng như Thành nợ), đóng vai Chủ.
do $$
declare f record; u uuid := (select auth_user_id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 and auth_user_id is not null order by id limit 1);
        cu text := current_setting('request.jwt.claims', true);
begin
  for f in select m.report_id, m.mkey from public.fin_move_cats m where m.kho_so is not null loop
    perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
    perform public.app_tc_move_to_debt(f.report_id, f.mkey, 'kho', 'Kho tổng', null, null);
    update public.fin_move_cats set kho_so = null, ly_do = null where report_id = f.report_id and mkey = f.mkey;
    perform set_config('request.jwt.claims', coalesce(cu, ''), true);
  end loop;
end $$;

-- Quỹ kho tính từ 01/11/2026 (giữ số dư của dòng mới nhất; Chủ sửa số dư trên trang)
insert into public.kho_quy_dau(ngay, so_du, ly_do, at)
select '2026-11-01', coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0), 'Tệp 294: lùi ngày bắt đầu về 01/11 (anh Tiến 08/12)', public.vn_now_text()
where coalesce(public.app__kho_start(), '') <> '2026-11-01';

-- ===================== Phần 2: dấu "Đã lên phiếu nhập hàng" (kế toán xác nhận từng khoản trả nhà cung cấp)
-- Khoản cần xác nhận: nợ Kho tổng gốc (không phải phần còn lại sau thu một phần) và Kho chi trả nhà cung cấp.
-- Dấu lưu kèm số tiền lúc bấm: khoản đổi số sau đó thì coi như chưa xác nhận.
create table if not exists public.kho_xac_nhan (
  nguon text not null check (nguon in ('debt', 'kho')), ref_id bigint not null, so_tien bigint not null,
  by_account bigint, at text not null default public.vn_now_text(), primary key (nguon, ref_id));
alter table public.kho_xac_nhan enable row level security;
revoke all on table public.kho_xac_nhan from anon, authenticated;

create or replace function public.app__kho_can_xn() returns table(nguon text, ref_id bigint, branch_id bigint, ngay text, report_id bigint, shift text,
  noi_dung text, so_tien bigint, hinh_thuc text, xn_by bigint, xn_at text, xn boolean)
language sql stable security definer set search_path = public as $$
  select 'debt', d.id, d.branch_id, coalesce(r.work_date, left(d.created_at, 10)), r.id, r.shift, coalesce(nullif(d.note, ''), d.table_name), d.amount,
         case when d.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end, x.by_account, x.at, x.so_tien is not distinct from d.amount and x.ref_id is not null
    from public.shift_debts d left join public.shift_reports r on r.id = coalesce(d.report_id, d.mv_report)
    left join public.kho_xac_nhan x on x.nguon = 'debt' and x.ref_id = d.id
   where d.grp = 'kho' and d.rest_of is null
     and not exists (select 1 from public.kho_quy z where z.debt_id = d.id)   -- khoản tạo kèm "LHP chuyển vào tài khoản kho": không phải trả nhà cung cấp
  union all
  select 'kho', k.id, null, k.ngay, null, null, k.noi_dung, k.so_tien, k.hinh_thuc, x.by_account, x.at, x.so_tien is not distinct from k.so_tien and x.ref_id is not null
    from public.kho_quy k left join public.kho_xac_nhan x on x.nguon = 'kho' and x.ref_id = k.id
   where k.loai = 'chi' and k.huy_at is null $$;
revoke all on function public.app__kho_can_xn() from public, anon, authenticated;

create or replace function public.app__kho_cho_xn() returns table(nguon text, ref_id bigint, branch_id bigint, ngay text, report_id bigint, shift text, noi_dung text, so_tien bigint, hinh_thuc text)
language sql stable security definer set search_path = public as $$
  select c.nguon, c.ref_id, c.branch_id, c.ngay, c.report_id, c.shift, c.noi_dung, c.so_tien, c.hinh_thuc from public.app__kho_can_xn() c where not c.xn order by c.ngay, c.ref_id $$;
revoke all on function public.app__kho_cho_xn() from public, anon, authenticated;

create or replace function public.app_kho_xac_nhan(p_nguon text, p_id bigint, p_bo boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app__kho_need(array['chu', 'kt']); c record;
begin
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  select * into c from public.app__kho_can_xn() x where x.nguon = p_nguon and x.ref_id = p_id;
  if c.ref_id is null then raise exception 'Không tìm thấy khoản cần xác nhận — tải lại trang.'; end if;
  if coalesce(p_bo, false) then
    delete from public.kho_xac_nhan where nguon = p_nguon and ref_id = p_id;
  else
    insert into public.kho_xac_nhan(nguon, ref_id, so_tien, by_account, at) values (p_nguon, p_id, c.so_tien, a.id, public.vn_now_text())
    on conflict (nguon, ref_id) do update set so_tien = excluded.so_tien, by_account = excluded.by_account, at = excluded.at
      where public.kho_xac_nhan.so_tien is distinct from excluded.so_tien;
  end if;
  perform public.app_log('kho_quy_xac_nhan', p_nguon || '=' || p_id || ' ' || c.so_tien || case when coalesce(p_bo, false) then ' (bỏ)' else '' end);
end $$;
revoke all on function public.app_kho_xac_nhan(text, bigint, boolean) from public, anon;
grant execute on function public.app_kho_xac_nhan(text, bigint, boolean) to authenticated;

-- ===================== Phần 3: ghi giao dịch · tồn tài khoản kho · kho trả LHP = thu nợ ở Công nợ · bù trừ đóng nợ Kho tổng

create table if not exists public.kho_bu_no (   -- bù trừ đã đóng những khoản nợ Kho tổng nào (để huỷ bù trừ mở lại đúng)
  kho_id bigint not null, debt_id bigint not null, rest_id bigint, primary key (kho_id, debt_id));
alter table public.kho_bu_no enable row level security;
revoke all on table public.kho_bu_no from anon, authenticated;

create or replace function public.app__kho_ten(p text) returns text language sql immutable as $$
  select case p when 'muon_ck' then 'LHP chuyển vào tài khoản kho' when 'muon_tra_ho' then 'LHP trả hộ nhà cung cấp (cũ)' when 'tra_lhp' then 'Kho trả lại LHP (cũ)'
    when 'chi' then 'Kho chi trả nhà cung cấp' when 'chi_khac' then 'Kho chi khác' when 'thu_khac' then 'Kho thu khác' when 'tra_kho' then 'Quán trả kho' when 'bu_tru' then 'Bù trừ nợ kho' else p end $$;

-- Tiền kho đã trả LHP = các khoản nợ Kho tổng đã THU (tiền mặt / chuyển khoản) ở Công nợ hoặc trong ca, từ ngày bắt đầu Quỹ kho.
-- Thu một phần: số đã trả = số nợ − phần còn lại tách ra.
create or replace function public.app__kho_da_tra() returns table(debt_id bigint, branch_id bigint, ngay text, so_tien bigint, kind text, noi_dung text)
language sql stable security definer set search_path = public as $$
  select d.id, d.branch_id, left(d.closed_at, 10), (d.amount - coalesce((select sum(c.amount) from public.shift_debts c where c.rest_of = d.id), 0))::bigint, d.collect_kind,
         coalesce(nullif(d.note, ''), d.table_name)
    from public.shift_debts d
   where d.grp = 'kho' and d.closed_at is not null and d.collect_kind in ('tien_mat', 'chuyen_khoan') and left(d.closed_at, 10) >= coalesce(public.app__kho_start(), '9999') $$;
revoke all on function public.app__kho_da_tra() from public, anon, authenticated;

create or replace function public.app__kho_ton() returns bigint
language sql stable security definer set search_path = public as $$
  select (coalesce((select so_du from public.kho_quy_dau order by id desc limit 1), 0)
    + coalesce((select sum(case when k.loai in ('muon_ck', 'tra_kho', 'thu_khac') then k.so_tien when k.loai in ('chi', 'chi_khac', 'tra_lhp') then -k.so_tien else 0 end)
                  from public.kho_quy k where k.huy_at is null and k.trang_thai = 'xong'), 0)
    - coalesce((select sum(t.so_tien) from public.app__kho_da_tra() t where t.branch_id = public.app__kho_lhp()), 0))::bigint $$;

create or replace function public.app_kho_ghi(p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare a public.accounts; l text := p ->> 'loai'; amt bigint := case when p ->> 'so_tien' ~ '^[0-9]{1,15}$' then (p ->> 'so_tien')::bigint end;
        nd text := trim(coalesce(p ->> 'noi_dung', '')); lhp bigint := public.app__kho_lhp(); d text; nid bigint; did bigint;
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu', 'kt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  if l in ('muon_tra_ho', 'tra_lhp') then raise exception 'Loại này không ghi tay nữa: LHP trả hộ ghi ở trang đối soát ca; kho trả LHP thì thu nợ Kho tổng ở Công nợ.'; end if;
  if coalesce(l, '') not in ('chi', 'muon_ck', 'chi_khac', 'thu_khac') then raise exception 'Chọn loại giao dịch.'; end if;
  if coalesce(amt, 0) <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if nd = '' and l <> 'muon_ck' then raise exception 'Ghi nội dung.'; end if;
  if l = 'muon_ck' and lhp is null then raise exception 'Chưa có cơ sở cho mượn trong cài đặt.'; end if;
  d := public.app__kho_ngay(p ->> 'ngay', case when l = 'muon_ck' then lhp end);
  if l in ('chi', 'chi_khac') and amt > public.app__kho_ton() then raise exception 'Quỹ kho chỉ còn % — không đủ. Thiếu tiền thì ghi LHP chuyển vào tài khoản kho trước.', public.app__vnd(public.app__kho_ton()); end if;
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, branch_id, created_by)
  values (l, d, amt, nd, 'chuyen_khoan', case when l = 'muon_ck' then lhp end, a.id) returning id into nid;
  if l = 'muon_ck' then   -- kho nợ LHP = nợ Kho tổng: tạo kèm khoản nợ ngoài ca (không đụng quỹ — quỹ LHP giảm qua dòng kho_quy như cũ)
    insert into public.shift_debts(branch_id, report_id, table_name, amount, note, created_by, created_at, kind, grp, family, fund_out)
    values (lhp, null, 'Kho tổng', amt, 'LHP chuyển vào tài khoản kho #' || nid || case when nd <> '' then ' · ' || nd else '' end, a.id, d || substr(public.vn_now_text(), 11), 'ck', 'kho', 0, 0)
    returning id into did;
    update public.kho_quy set debt_id = did where id = nid;
  end if;
  perform public.app_log('kho_quy_ghi', 'id=' || nid || ' ' || l || ' ' || amt);
  return nid;
end $$;

create or replace function public.app_kho_huy(p_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts; k public.kho_quy; rs text := nullif(trim(coalesce(p_reason, '')), ''); t record; b record;
begin
  a := public.app__kho_need(array['chu', 'kt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  select * into k from public.kho_quy where id = p_id for update;
  if k.id is null then raise exception 'Không tìm thấy giao dịch.'; end if;
  if k.huy_at is not null then raise exception 'Giao dịch này đã huỷ rồi.'; end if;
  if k.loai = 'tra_kho' then perform public.app__kho_need(array['chu']); end if;
  if rs is null then raise exception 'Ghi lý do huỷ.'; end if;
  if k.loai in ('muon_ck', 'muon_tra_ho', 'tra_lhp') and public.app__fin_locked(k.branch_id, k.ngay) then raise exception 'Tháng này của cơ sở cho mượn đã CHỐT — Chủ mở lại tháng trước.'; end if;
  if k.loai = 'tra_kho' and public.app__ext_month_locked(left(k.ngay, 7)) then raise exception 'Tháng % của Quỹ ngoài đã có cơ sở chốt — mở lại tháng trước.', public.app__thang_vn(k.ngay); end if;
  if (k.loai in ('muon_ck', 'thu_khac') or (k.loai = 'tra_kho' and k.trang_thai = 'xong')) and public.app__kho_ton() < k.so_tien then
    raise exception 'Tiền này Quỹ kho đã dùng (chỉ còn %) — huỷ khoản chi trước.', public.app__vnd(public.app__kho_ton()); end if;
  if k.loai = 'muon_ck' and k.debt_id is not null then
    perform 1 from public.shift_debts where id = k.debt_id for update;
    if exists (select 1 from public.shift_debts where id = k.debt_id and collect_kind = 'bu_tru') then raise exception 'Khoản này đã được bù trừ — huỷ lần bù trừ trước.'; end if;
    if exists (select 1 from public.shift_debts where id = k.debt_id and closed_at is not null) then raise exception 'Kho đã trả khoản này — bỏ thu nợ ở Công nợ trước.'; end if;
    delete from public.shift_debts where id = k.debt_id and closed_at is null;
  end if;
  if k.loai = 'bu_tru' then   -- mở lại các nợ Kho tổng bù trừ đã đóng, bỏ phần tách
    perform 1 from public.shift_debts where id in (select debt_id from public.kho_bu_no where kho_id = k.id union select rest_id from public.kho_bu_no where kho_id = k.id) for update;
    if exists (select 1 from public.kho_bu_no x join public.shift_debts r on r.id = x.rest_id where x.kho_id = k.id and r.collect_kind = 'bu_tru') then
      raise exception 'Phần còn lại đã nằm trong một lần bù trừ sau — huỷ lần bù trừ sau trước.'; end if;
    if exists (select 1 from public.kho_bu_no x join public.shift_debts r on r.id = x.rest_id where x.kho_id = k.id and r.closed_at is not null) then
      raise exception 'Phần còn lại đã thu — bỏ thu ở Công nợ trước rồi mới huỷ bù trừ.'; end if;
    for b in select * from public.kho_bu_no where kho_id = k.id loop
      if b.rest_id is not null then delete from public.shift_debts where id = b.rest_id and closed_at is null; end if;
      update public.shift_debts set closed_at = null, closed_by = null, collect_kind = null, close_note = null where id = b.debt_id and collect_kind = 'bu_tru';
    end loop;
  end if;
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

-- Bù trừ: sau phần Hàng hoá như cũ, đóng nợ Kho tổng của LHP cũ nhất trước (collect_kind 'bu_tru' — không phải tiền, không vào Phải rút về / két / tài khoản ca).
create or replace function public.app__kho_bu_dong(p_kho bigint, p_tong bigint) returns void
language plpgsql security definer set search_path = public as $$
declare con bigint := p_tong; d record; rid bigint; a public.accounts := public.app_account();
begin
  for d in select x.* from public.shift_debts x left join public.shift_reports r on r.id = coalesce(x.report_id, x.mv_report)
            where x.grp = 'kho' and x.closed_at is null and x.branch_id = public.app__kho_lhp()
            order by coalesce(r.work_date, left(x.created_at, 10)), x.id for update of x loop
    exit when con <= 0;
    rid := null;
    update public.shift_debts set closed_at = public.vn_now_text(), closed_by = a.id, closed_report_id = null, collect_kind = 'bu_tru', close_note = 'Bù trừ Quỹ kho #' || p_kho where id = d.id;
    if d.amount > con then
      insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, grp, family, fund_out, rest_of)
      values (d.branch_id, null, d.table_name, d.amount - con, 'Còn lại sau bù trừ Quỹ kho #' || p_kho, d.phone, a.id, public.vn_now_text(), d.kind, 'kho', coalesce(d.family, 0), 0, d.id)
      returning id into rid;
    end if;
    insert into public.kho_bu_no(kho_id, debt_id, rest_id) values (p_kho, d.id, rid);
    con := con - least(con, d.amount);
  end loop;
  if con > 0 then raise exception 'Bù trừ vượt số kho đang nợ LHP — tải lại trang.'; end if;
end $$;
revoke all on function public.app__kho_bu_dong(bigint, bigint) from public, anon, authenticated;

create or replace function pg_temp.va294(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '294: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '294: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;
select pg_temp.va294('public.app_kho_bu_tru(jsonb)'::regprocedure,
$a$perform public.app_log('kho_quy_bu_tru',$a$,
$a$perform public.app__kho_bu_dong(nid, tot);   -- tệp 294: đóng nợ Kho tổng cũ nhất trước
  perform public.app_log('kho_quy_bu_tru',$a$, 'tệp 294: đóng nợ Kho tổng');

-- ===================== Phần 4: app_kho_quy cho trang mới (Chủ, Kế toán; Quản lý tổng chỉ xem; quản lý cơ sở không xem)
create or replace function public.app_kho_quy(p_month text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ro text := public.app__kho_role(); m text := coalesce(p_month, to_char(public.vn_now(), 'YYYY-MM')); lhp bigint := public.app__kho_lhp();
begin
  if ro is null then raise exception 'Bạn không có quyền xem Quỹ kho.'; end if;
  if m !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  return jsonb_build_object('role', ro, 'start', public.app__kho_start(), 'month', m, 'today', to_char(public.vn_now(), 'YYYY-MM-DD'),
    'lhp', (select jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code)) from public.branches b where b.id = lhp),
    'ton', public.app__kho_ton(), 'no_lhp', public.app__kho_no_lhp(), 'bu_max', public.app__kho_bu_toi_da(),
    'no_quan', coalesce((select jsonb_agg(jsonb_build_object('branch_id', q.branch_id, 'code', coalesce(b.display_code, b.code), 'so', q.so) order by b.sort_order, b.id)
                 from public.app__kho_no_quan() q join public.branches b on b.id = q.branch_id where q.branch_id is distinct from lhp), '[]'),
    'no', coalesce((select jsonb_agg(jsonb_build_object('branch_id', q.branch_id, 'code', coalesce(b.display_code, b.code), 'month', q.month, 'tong', q.tong, 'da', q.da, 'cho', q.cho, 'con', q.tong - q.da - q.cho) order by b.sort_order, b.id, q.month)
                 from public.app__kho_quan_no() q join public.branches b on b.id = q.branch_id where q.tong - q.da <> 0), '[]'),
    'cho_xn', coalesce((select jsonb_agg(jsonb_build_object('nguon', c.nguon, 'ref_id', c.ref_id, 'ngay', c.ngay, 'code', coalesce(b.display_code, b.code), 'report_id', c.report_id, 'shift', c.shift,
                 'noi_dung', c.noi_dung, 'so_tien', c.so_tien, 'hinh_thuc', c.hinh_thuc) order by c.ngay, c.ref_id)
                 from public.app__kho_cho_xn() c left join public.branches b on b.id = c.branch_id), '[]'),
    'cho_nhan', coalesce((select jsonb_agg(to_jsonb(k) || jsonb_build_object('by', public.app__acc_name(k.created_by), 'rows', public.app__kho_rows(k.id)) order by k.id)
                 from public.kho_quy k where k.trang_thai = 'cho_nhan' and k.huy_at is null), '[]'),
    'dau', (select jsonb_agg(jsonb_build_object('ngay', d.ngay, 'so_du', d.so_du, 'ly_do', d.ly_do, 'by', public.app__acc_name(d.by_account), 'at', d.at) order by d.id desc) from public.kho_quy_dau d),
    'so', coalesce((select jsonb_agg(x.j order by x.d desc, x.o, x.i desc) from (
      -- giao dịch tài khoản kho
      select coalesce(k.nhan_ngay, k.ngay) d, 1 o, k.id i, jsonb_build_object('id', k.id, 'nguon', 'kho', 'ref_id', k.id, 'loai', k.loai, 'ten', public.app__kho_ten(k.loai), 'ngay', coalesce(k.nhan_ngay, k.ngay),
          'so_tien', k.so_tien, 'noi_dung', k.noi_dung, 'hinh_thuc', k.hinh_thuc, 'trang_thai', k.trang_thai, 'rows', public.app__kho_rows(k.id),
          'quy', case when k.huy_at is not null or k.trang_thai = 'cho_nhan' then 0 when k.loai in ('muon_ck', 'tra_kho', 'thu_khac') then 1 when k.loai in ('chi', 'chi_khac', 'tra_lhp') then -1 else 0 end,
          'no', case when k.huy_at is not null then 0 when k.loai in ('muon_ck', 'muon_tra_ho') then 1 when k.loai in ('bu_tru', 'tra_lhp') then -1 else 0 end,
          'xn', case when k.loai = 'chi' and k.huy_at is null then case when c.xn then 'da' else 'cho' end end, 'xn_by', public.app__acc_name(c.xn_by), 'xn_at', c.xn_at,
          'by', public.app__acc_name(k.created_by), 'nhan', public.app__acc_name(k.nhan_by), 'nhan_vai', k.nhan_vai, 'nhan_at', k.nhan_at,
          'huy_at', k.huy_at, 'huy', public.app__acc_name(k.huy_by), 'huy_ly_do', k.huy_ly_do,
          'can_huy', k.huy_at is null and (ro = 'chu' or (ro = 'kt' and k.loai <> 'tra_kho'))) j
        from public.kho_quy k left join public.app__kho_can_xn() c on c.nguon = 'kho' and c.ref_id = k.id
       where left(coalesce(k.nhan_ngay, k.ngay), 7) = m
      union all   -- LHP trả hộ (nợ Kho tổng ghi trong ca / ngoài ca; trừ khoản tạo kèm "LHP chuyển vào tài khoản kho")
      select c.ngay, 2, c.ref_id, jsonb_build_object('id', null, 'nguon', 'debt', 'ref_id', c.ref_id, 'loai', 'tra_ho', 'ten', coalesce(b.display_code, b.code, 'LHP') || ' trả hộ', 'ngay', c.ngay,
          'so_tien', c.so_tien, 'noi_dung', c.noi_dung, 'hinh_thuc', c.hinh_thuc, 'report_id', c.report_id, 'shift', c.shift, 'quy', 0, 'no', 1,
          'xn', case when c.xn then 'da' else 'cho' end, 'xn_by', public.app__acc_name(c.xn_by), 'xn_at', c.xn_at, 'can_huy', false)
        from public.app__kho_can_xn() c left join public.branches b on b.id = c.branch_id
       where c.nguon = 'debt' and left(c.ngay, 7) = m and not exists (select 1 from public.kho_quy z where z.debt_id = c.ref_id)
      union all   -- Kho trả lại LHP = thu nợ Kho tổng (Công nợ / trong ca)
      select t.ngay, 3, t.debt_id, jsonb_build_object('id', null, 'nguon', 'tra', 'ref_id', t.debt_id, 'loai', 'tra_lhp', 'ten', 'Kho trả lại LHP', 'ngay', t.ngay, 'so_tien', t.so_tien,
          'noi_dung', 'Thu nợ ở Công nợ · ' || coalesce(t.noi_dung, ''), 'hinh_thuc', t.kind, 'quy', -1, 'no', -1, 'can_huy', false)
        from public.app__kho_da_tra() t where left(t.ngay, 7) = m) x), '[]'));
end $$;

-- ===================== Phần 5: khoản nợ tạo từ "LHP chuyển vào tài khoản kho" chỉ sửa / huỷ ở Quỹ kho (soát cuối 08/12)
create or replace function public.app__cn_fix_chan(d public.shift_debts) returns text
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if d.report_id is not null then return 'Khoản nợ này ghi ở phiếu ca — sửa ở trang đối soát của ca.'; end if;
  if exists (select 1 from public.kho_quy k where k.debt_id = d.id and k.huy_at is null) then return 'Khoản này tạo từ Quỹ kho (LHP chuyển vào tài khoản kho) — sửa / huỷ ở Quỹ kho.'; end if;   -- tệp 294
  if d.closed_at is not null then return case when d.collect_kind = 'tru_luong' then 'Khoản nợ đã trừ lương — Huỷ trừ lương trước.' else 'Khoản nợ đã thu — Huỷ thu (Bỏ đã thu) trước.' end; end if;
  if d.rest_of is not null then return 'Đây là phần còn thiếu của một lần trả nợ — Bỏ đã thu ở khoản gốc.'; end if;
  if d.from_loan is not null or d.split_from is not null or d.gap_report is not null or d.mv_report is not null then return 'Khoản này sinh từ chỗ khác nên không sửa ở đây.'; end if;
  if public.app__fin_locked(d.branch_id, left(d.created_at, 10)) then return 'Tháng của khoản nợ này đã CHỐT — Chủ mở lại tháng trước.'; end if;
  return null;
end $$;
revoke all on function public.app__cn_fix_chan(public.shift_debts) from public, anon, authenticated;
select pg_temp.va294('public.app_cn_debt_save(bigint, jsonb)'::regprocedure,
  $c$    if old.closed_at is not null then raise exception 'Khoản nợ đã thu — không sửa được.'; end if;$c$,
  $c$    if old.closed_at is not null then raise exception 'Khoản nợ đã thu — không sửa được.'; end if;
    if exists (select 1 from public.kho_quy k where k.debt_id = old.id and k.huy_at is null) then raise exception 'Khoản này tạo từ Quỹ kho (LHP chuyển vào tài khoản kho) — sửa / huỷ ở Quỹ kho.'; end if;   -- tệp 294: khoản Quỹ kho$c$,
  'tệp 294: khoản Quỹ kho');
select pg_temp.va294('public.app_cn_debt_to_family(bigint, bigint)'::regprocedure,
  $c$  if d.closed_at is not null then raise exception 'Khoản nợ này đã trả / đã chuyển rồi.'; end if;$c$,
  $c$  if d.closed_at is not null then raise exception 'Khoản nợ này đã trả / đã chuyển rồi.'; end if;
  if exists (select 1 from public.kho_quy k where k.debt_id = d.id and k.huy_at is null) then raise exception 'Khoản này tạo từ Quỹ kho (LHP chuyển vào tài khoản kho) — sửa / huỷ ở Quỹ kho.'; end if;   -- tệp 294: khoản Quỹ kho$c$,
  'tệp 294: khoản Quỹ kho');

insert into public.app_migrations(file) values ('294_quy_kho_thiet_ke_lai.sql') on conflict (file) do nothing;
