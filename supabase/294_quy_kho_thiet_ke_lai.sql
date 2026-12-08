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

insert into public.app_migrations(file) values ('294_quy_kho_thiet_ke_lai.sql') on conflict (file) do nothing;
