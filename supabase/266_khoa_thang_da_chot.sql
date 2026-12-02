-- 266 — Tháng đã chốt thì không ghi lùi được nữa (anh Tiến chốt 03/12/2026, rà soát phần tiền điểm 2).
-- Trước đây chốt tháng chỉ khoá phiếu ca, đối soát, khoản thêm tay, phiếu rút. Còn ghi lùi được: luân chuyển tiền mặt – tài khoản, nợ quản lý ghi tay / thu nợ ngoài ca,
-- cho vay / trả vay, quỹ kho tổng mượn trả, nhân viên bù khoản âm, số ngân hàng kế toán nhập, tồn đầu, phiếu xuất kho tổng.
-- Cách chặn: lúc chốt, tệp 265 lưu tổng các dòng sổ quỹ của tháng (fin_month_gaps.rows_sum). Sau mỗi lần ghi vào các bảng trên mà dòng có ngày thuộc tháng đã chốt,
-- tính lại tổng đó; khác thì báo lỗi (thao tác bị hoàn lại). Thao tác không làm đổi quỹ của tháng (vd: tách khoản nợ để thu một phần hôm nay) vẫn qua.
-- VÙNG KHOÁ tiền. Chạy lại nhiều lần không sao.

create or replace function public.app__fin_khoa_kiem(p_branch bigint, p_date text)
 returns void language plpgsql security definer set search_path to 'public' as $$
declare g record; s bigint; m text := left(p_date, 7);
begin
  if p_branch is null or p_date is null or p_date !~ '^\d{4}-\d{2}-\d{2}' then return; end if;
  if not exists (select 1 from public.fin_month_gaps x where x.branch_id = p_branch and x.month = m) then return; end if;
  for g in select * from public.fin_month_gaps x where x.branch_id = p_branch and x.month = m loop
    select coalesce(sum(r.amount), 0) into s from public.app__fund_rows_goc(p_branch, m || '-01', public.app__thang_cuoi(m)) r where r.method = g.method;
    if s <> g.rows_sum then
      raise exception 'Tháng % của cơ sở này đã CHỐT: thao tác này làm đổi quỹ % của tháng đó (%). Chủ mở lại tháng (ghi lý do) trước khi sửa.',
        to_char((m || '-01')::date, 'MM/YYYY'), case when g.method = 'tien_mat' then 'tiền mặt' else 'tài khoản' end, case when s > g.rows_sum then '+' else '−' end || public.app__vnd(abs(s - g.rows_sum));
    end if;
  end loop;
end $$;

create or replace function public.app__fin_khoa_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare x jsonb; b bigint; r record;
begin
  foreach x in array array[case when TG_OP <> 'INSERT' then to_jsonb(OLD) end, case when TG_OP <> 'DELETE' then to_jsonb(NEW) end] loop
    continue when x is null;
    if TG_TABLE_NAME = 'fund_transfers' then perform public.app__fin_khoa_kiem((x ->> 'branch_id')::bigint, x ->> 'tdate');
    elsif TG_TABLE_NAME = 'kho_quy' then perform public.app__fin_khoa_kiem((x ->> 'branch_id')::bigint, x ->> 'ngay');
    elsif TG_TABLE_NAME = 'branch_loans' then perform public.app__fin_khoa_kiem((x ->> 'branch_id')::bigint, x ->> 'loan_date');
    elsif TG_TABLE_NAME = 'branch_loan_payments' then
      perform public.app__fin_khoa_kiem((select l.branch_id from public.branch_loans l where l.id = (x ->> 'loan_id')::bigint), x ->> 'pay_date');
    elsif TG_TABLE_NAME = 'shift_debts' then
      perform public.app__fin_khoa_kiem((x ->> 'branch_id')::bigint, left(x ->> 'created_at', 10));
      perform public.app__fin_khoa_kiem((x ->> 'branch_id')::bigint, left(x ->> 'closed_at', 10));
    else   -- bảng gắn với phiếu ca: shift_shortfalls (bù khoản âm tính theo ngày bù), bank_account_balances, shift_bank_outs (tính theo ngày ca)
      select s.branch_id, s.work_date into r from public.shift_reports s where s.id = (x ->> 'report_id')::bigint;
      perform public.app__fin_khoa_kiem(r.branch_id, case when TG_TABLE_NAME = 'shift_shortfalls' then left(x ->> 'status_at', 10) else r.work_date end);
    end if;
  end loop;
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['fund_transfers', 'kho_quy', 'branch_loans', 'branch_loan_payments', 'shift_debts', 'shift_shortfalls', 'bank_account_balances', 'shift_bank_outs'] loop
    if not exists (select 1 from pg_trigger where tgrelid = ('public.' || t)::regclass and tgname = 'z_fin_khoa') then
      execute format('create trigger z_fin_khoa after insert or update or delete on public.%I for each row execute function public.app__fin_khoa_trg()', t);
    end if;
  end loop; end $$;

-- tồn đầu quỹ: quán đã có tháng chốt thì không đổi
create or replace function public.app__fin_khoa_dau_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare b bigint := case when TG_OP = 'DELETE' then OLD.branch_id else NEW.branch_id end;
begin
  if TG_OP = 'UPDATE' and OLD.amount = NEW.amount and OLD.branch_id = NEW.branch_id and OLD.method = NEW.method then return NEW; end if;
  if exists (select 1 from public.fin_month_closes c where c.branch_id = b) then
    raise exception 'Cơ sở này đã có tháng CHỐT nên không đổi tồn đầu quỹ được. Chủ mở lại tháng (ghi lý do) trước khi sửa.';
  end if;
  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.fund_openings'::regclass and tgname = 'z_fin_khoa_dau') then
    create trigger z_fin_khoa_dau before insert or update or delete on public.fund_openings for each row execute function public.app__fin_khoa_dau_trg();
  end if; end $$;

-- phiếu xuất kho tổng (tiền hàng tính vào chi phí của tháng): tháng đã chốt thì không đổi cơ sở / ngày / số tiền / số phiếu
create or replace function public.app__fin_khoa_hd_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if TG_OP = 'UPDATE' and (OLD.branch_id, OLD.work_date, coalesce(OLD.total, 0), OLD.doc_no) is not distinct from (NEW.branch_id, NEW.work_date, coalesce(NEW.total, 0), NEW.doc_no) then return NEW; end if;
  if (TG_OP <> 'INSERT' and OLD.doc_no is not null and public.app__fin_locked(OLD.branch_id, OLD.work_date))
     or (TG_OP <> 'DELETE' and NEW.doc_no is not null and public.app__fin_locked(NEW.branch_id, NEW.work_date)) then
    raise exception 'Tháng % của cơ sở này đã CHỐT nên không đổi được phiếu xuất kho tổng của tháng đó. Chủ mở lại tháng (ghi lý do) trước khi sửa.',
      to_char((left(case when TG_OP = 'INSERT' then NEW.work_date else OLD.work_date end, 7) || '-01')::date, 'MM/YYYY');
  end if;
  return case when TG_OP = 'DELETE' then OLD else NEW end;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.delivery_invoices'::regclass and tgname = 'z_fin_khoa_hd') then
    create trigger z_fin_khoa_hd before insert or update or delete on public.delivery_invoices for each row execute function public.app__fin_khoa_hd_trg();
  end if; end $$;

revoke execute on function public.app__fin_khoa_kiem(bigint, text), public.app__fin_khoa_trg(), public.app__fin_khoa_dau_trg(), public.app__fin_khoa_hd_trg() from public, anon, authenticated;

insert into public.app_migrations(file) values ('266_khoa_thang_da_chot.sql') on conflict (file) do nothing;
