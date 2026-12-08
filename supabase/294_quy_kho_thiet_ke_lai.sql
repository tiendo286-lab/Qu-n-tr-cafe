-- 294 · Quỹ kho thiết kế lại (anh Tiến chốt 08/12/2026, trừ ô Tồn kho) — VÙNG KHOÁ 1, số trước–sau gửi anh trước khi chạy thật.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-08-quy-kho-thiet-ke-lai-design.md · kế hoạch: tai_lieu/superpowers/plans/2026-12-08-quy-kho-thiet-ke-lai.md
-- Chạy lại nhiều lần không sao. Bài thử trên bản sao: kiem_tra/quy_kho_294_ban_sao.sh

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

insert into public.app_migrations(file) values ('294_quy_kho_thiet_ke_lai.sql') on conflict (file) do nothing;
