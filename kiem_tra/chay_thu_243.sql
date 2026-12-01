-- CHẠY THỬ tệp 243 trên máy chủ thật: nạp nguyên tệp, so tiền tháng / từng phiếu / món / món nợ / lần bù / lần trả trước – sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- Sinh từ supabase/243_hang_hoa_phan_7.sql: sửa tệp đó thì sinh lại. Chạy ngoài giờ giao ca, lúc không ai đang nhận hàng.
set local lock_timeout = '3s'; set local statement_timeout = '60s';
do $thu243$
declare u text; n int; tong int; kq text := ''; r record; t0 timestamptz := clock_timestamp();
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _so243(lan int, khoa text, so text) on commit drop;
  insert into _so243 select 1, 'tiền ' || b.id || ' ' || m, public.app__nh_month_total(b.id, m)::text from public.branches b, (select distinct left(work_date, 7) m from public.delivery_invoices) t;
  insert into _so243 select 1, 'phải trả / đã trả ' || m || ' cn ' || (z ->> 'branch_id'), (z - 'code')::text from (select distinct left(work_date, 7) m from public.delivery_invoices where work_date ~ '^\d{4}-(0[1-9]|1[0-2])') t, lateral jsonb_array_elements(public.app_hh_month(t.m) -> 'rows') z;
  insert into _so243 select 1, 'phiếu ' || id, md5(to_jsonb(i)::text) from public.delivery_invoices i;
  insert into _so243 select 1, 'món ' || id, md5((to_jsonb(l) - 'doi_tu')::text) from public.delivery_lines l;
  insert into _so243 select 1, 'nợ ' || id, md5(to_jsonb(f)::text) from public.delivery_followups f;
  insert into _so243 select 1, 'bù ' || id, md5(to_jsonb(f)::text) from public.delivery_bu_items f;
  insert into _so243 select 1, 'trả ' || id, md5((to_jsonb(p) - 'huy_at' - 'huy_by' - 'huy_ly_do' - 'thay_cho')::text) from public.hh_month_payments p;
  insert into _so243 select 1, 'ảnh / tệp / chốt', (select count(*) from public.delivery_receipt_photos) || '/' || (select count(*) from public.delivery_invoice_files) || '/' || (select count(*) from public.hh_month_closes) || '/' || (select count(*) from public.delivery_events);
  execute $m243$
-- 243 — HÀNG HOÁ, PHẦN 7 (anh Tiến chốt 01/12/2026). Chạy lại nhiều lần không sao. Không đổi số / trạng thái dữ liệu đang có, không đổi cách tính tiền hàng tháng.
-- C20, C21 thu hồi hàm cũ web không còn gọi; khoá ở bảng: ảnh / tệp gốc / ngày phiếu đã đối soát, kế toán xong, đã chốt tháng.
-- C22 nhân viên không nhận tệp hd<id>/ (có giá); ảnh đang được phiếu đã khoá dùng thì không ai xoá khỏi kho tệp.
-- C23 tháng tài chính đã chốt: không tải / thay / xoá / ghép / đổi ngày / mở lại đối soát phiếu kho. C24 chỉ chốt hàng hoá tháng đã qua.
-- C25 huỷ / sửa lần trả kho. C26 phần bù từ hàng thừa: chặn xoá phiếu nguồn, gỡ được phần bù "ma". C27 nhân viên chỉ làm hàng quán mình.
-- C28 nhân viên đổi số sau khi soát → phải soát lại; số đổi → mất dấu khớp của kế toán. Kèm V2 V3 V6 V7 V9 V11 T1 T3.
-- Hàm đang có được VÁ bằng thay chuỗi trên bản đang chạy (pg_temp.va243): không tìm thấy chỗ cần vá thì báo lỗi, dừng cả tệp.

create or replace function pg_temp.va243(p_ham text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text; n int;
begin
  select count(*), max(p.oid::bigint)::oid into n, o from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_ham;
  if n <> 1 then raise exception '243: hàm % có % bản', p_ham, n; end if;
  d := pg_get_functiondef(o);
  if strpos(d, p_moi) > 0 then return; end if;
  if strpos(d, p_cu) = 0 then raise exception '243: không thấy chỗ cần vá trong % : %', p_ham, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== Cột mới =====
alter table public.delivery_lines add column if not exists doi_tu numeric;   -- C28: số nhân viên ghi lúc quản lý soát, trước khi nhân viên đổi (chờ soát lại)
alter table public.hh_month_payments add column if not exists huy_at text;
alter table public.hh_month_payments add column if not exists huy_by bigint;
alter table public.hh_month_payments add column if not exists huy_ly_do text;
alter table public.hh_month_payments add column if not exists thay_cho bigint;   -- lần trả này là bản sửa của lần trả nào

-- ===== Hàm giúp =====
create or replace function public.app__gh_so(p numeric) returns text language sql immutable as $$   -- V7: số lẻ in đủ, dấu phẩy
  select replace(rtrim(to_char(p, 'FM999999999990.999'), '.'), '.', ',')
$$;
create or replace function public.app__gh_ngay_ok(p text) returns boolean language plpgsql immutable as $$   -- T3: ngày có thật (không phải 2026-30-11)
begin
  if coalesce(p, '') !~ '^\d{4}-\d{2}-\d{2}' then return false; end if;
  return to_char(make_date(left(p, 4)::int, substr(p, 6, 2)::int, substr(p, 9, 2)::int), 'YYYY-MM-DD') = left(p, 10);
exception when others then return false;
end $$;
create or replace function public.app__gh_phieu_ok(p jsonb) returns void language plpgsql immutable as $$   -- T1, T3
declare x jsonb; k text;
begin
  if not public.app__gh_ngay_ok(p ->> 'ship_at') then raise exception 'File không có Thời gian xuất hợp lệ (ngày/tháng/năm).'; end if;
  for x in select * from jsonb_array_elements(coalesce(p -> 'lines', '[]')) loop
    foreach k in array array['qty', 'price', 'amount'] loop
      if nullif(x ->> k, '') is not null and not ((x ->> k)::numeric >= 0 and (x ->> k)::numeric < 1e12) then
        raise exception 'Món "%": % không hợp lệ (số âm hoặc không đọc được).', x ->> 'name', case k when 'qty' then 'số lượng' when 'price' then 'đơn giá' else 'thành tiền' end;
      end if;
    end loop;
  end loop;
  if nullif(p ->> 'total', '') is not null and not ((p ->> 'total')::numeric >= 0 and (p ->> 'total')::numeric < 1e12) then raise exception 'Tổng tiền của phiếu không hợp lệ (số âm hoặc không đọc được).'; end if;
end $$;
-- C27: "quán mình" của người đang đăng nhập vào ngày p_date: quán được gán, hoặc có lịch / có tên phiếu ca ở quán đó. Quản lý, kế toán: mọi quán. Tài khoản không gắn nhân viên: như cũ.
create or replace function public.app__gh_branch_ok(p_branch bigint, p_date text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)
      or (me.id is not null and me.employee_id is null)
      or exists (select 1 from public.employee_branches eb where eb.employee_id = me.employee_id and eb.branch_id = p_branch)
      or exists (select 1 from public.weeks w join public.weekly_schedule_entries e on e.week_id = w.id and e.weekday = (p_date::date - w.start_date::date)
                  where w.start_date <= p_date and w.end_date >= p_date and e.employee_id = me.employee_id and e.branch_id = p_branch and e.state = 'ĐÃ XẾP')
      or exists (select 1 from public.shift_reports r join public.shift_report_staff s on s.report_id = r.id
                  where r.work_date = p_date and r.branch_id = p_branch and s.employee_id = me.employee_id)
  from (select (public.app_account()).*) me
$$;
create or replace function public.app__gh_bu_branch_ok(p_branch bigint) returns boolean
language sql stable security definer set search_path = public as $$ select public.app__gh_branch_ok(p_branch, public.app__nh_today()) $$;
create or replace function public.app__gh_my_branches() returns jsonb   -- quán được gán + quán có lịch / có tên phiếu ca hôm nay (cho thanh chọn cơ sở của nhân viên)
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(b.id order by b.id), '[]') from public.branches b, (select (public.app_account()).*) me
   where exists (select 1 from public.employee_branches eb where eb.employee_id = me.employee_id and eb.branch_id = b.id)
      or (me.employee_id is not null and not coalesce(public.app_can('doi_soat'), false) and not coalesce(public.app_can('ke_toan'), false) and public.app__gh_branch_ok(b.id, public.app__nh_today()))
$$;
create or replace function public.app__gh_fin_need(p_branch bigint, p_date text) returns void   -- C23
language plpgsql stable security definer set search_path = public as $$
begin
  if public.app__fin_locked(p_branch, p_date) then
    raise exception 'Tháng % của cơ sở này đã chốt sổ tài chính — báo Chủ mở lại tháng (trang Chốt tháng) rồi mới sửa phiếu kho.', to_char((left(p_date, 7) || '-01')::date, 'MM/YYYY');
  end if;
end $$;
create or replace function public.app__gh_khoa(i public.delivery_invoices) returns text   -- lý do phiếu đang khoá (ảnh, tệp, ngày), null = chưa khoá
language sql stable security definer set search_path = public as $$
  select case when i.id is null then null
              when public.app__hh_locked(i.work_date) then 'Tháng ' || left(i.work_date, 7) || ' hàng hoá đã chốt — Chủ mở lại tháng trước khi sửa.'
              when public.app__fin_locked(i.branch_id, i.work_date) then 'Tháng của phiếu này đã chốt sổ tài chính — báo Chủ mở lại tháng trước khi sửa.'
              when i.kt_at is not null then 'Kế toán đã đối soát xong lần nhận này — kế toán bấm Mở lại trước khi sửa.'
              when i.recon_at is not null then 'Quản lý đã đối soát hàng này nên không sửa / xoá ảnh, tệp, ngày được nữa — mở lại đối soát trước.' end
$$;
create or replace function public.app__gh_duong() returns boolean language sql stable as $$ select coalesce(current_setting('app.gh_trong', true), '') = '1' $$;   -- hàm nội bộ đang tự dọn / tách / gộp
revoke all on function public.app__gh_so(numeric), public.app__gh_ngay_ok(text), public.app__gh_phieu_ok(jsonb), public.app__gh_branch_ok(bigint, text), public.app__gh_bu_branch_ok(bigint),
  public.app__gh_my_branches(), public.app__gh_fin_need(bigint, text), public.app__gh_khoa(public.delivery_invoices), public.app__gh_duong() from public, anon, authenticated;

-- ===== C20, C21, C22, C23: khoá ở bảng =====
-- Phiếu bị xoá (dòng cha không còn) thì ảnh / tệp xoá theo, không chặn ở đây: việc xoá phiếu đã có khoá riêng.
create or replace function public.app__gh_khoa_anh() returns trigger language plpgsql security definer set search_path = public as $$
declare i public.delivery_invoices; m text; v_id bigint; r record;
begin
  if public.app__gh_duong() then return coalesce(new, old); end if;
  for r in select (case when tg_op <> 'INSERT' then to_jsonb(old) end) o, (case when tg_op <> 'DELETE' then to_jsonb(new) end) n loop
    foreach v_id in array array_remove(array[
      case when tg_table_name = 'delivery_photo_lines' then (select p.invoice_id from public.delivery_receipt_photos p where p.id = (r.o ->> 'photo_id')::bigint) else (r.o ->> 'invoice_id')::bigint end,
      case when tg_table_name = 'delivery_photo_lines' then (select p.invoice_id from public.delivery_receipt_photos p where p.id = (r.n ->> 'photo_id')::bigint) else (r.n ->> 'invoice_id')::bigint end], null) loop
      select * into i from public.delivery_invoices where id = v_id;
      m := public.app__gh_khoa(i);
      -- tháng tài chính đã chốt mà phiếu chưa đối soát: vẫn nhận hàng, thêm ảnh được (không đổi tiền); xoá / sửa thì không
      if tg_op = 'INSERT' and tg_table_name <> 'delivery_invoice_files' and i.recon_at is null and i.kt_at is null and not public.app__hh_locked(i.work_date) then m := null; end if;
      -- tệp gốc của kho: quản lý đối soát rồi kế toán mới ghép (thêm tệp) là đúng luồng; chỉ cấm thêm khi kế toán đã xong / tháng đã chốt
      if m is not null and not (tg_table_name = 'delivery_invoice_files' and tg_op = 'INSERT' and i.kt_at is null and not public.app__hh_locked(i.work_date) and not public.app__fin_locked(i.branch_id, i.work_date)) then
        raise exception '%', m;
      end if;
    end loop;
  end loop;
  return coalesce(new, old);
end $$;
drop trigger if exists gh_khoa_anh on public.delivery_receipt_photos;
create trigger gh_khoa_anh before insert or update or delete on public.delivery_receipt_photos for each row execute function public.app__gh_khoa_anh();
drop trigger if exists gh_khoa_anh on public.delivery_photo_lines;
create trigger gh_khoa_anh before insert or update or delete on public.delivery_photo_lines for each row execute function public.app__gh_khoa_anh();
drop trigger if exists gh_khoa_anh on public.delivery_invoice_files;
create trigger gh_khoa_anh before insert or update or delete on public.delivery_invoice_files for each row execute function public.app__gh_khoa_anh();

create or replace function public.app__gh_khoa_inv() returns trigger language plpgsql security definer set search_path = public as $$
declare m text; x record;
begin
  if tg_op = 'INSERT' then
    if new.doc_no is not null then perform public.app__gh_fin_need(new.branch_id, new.work_date); end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    if old.doc_no is not null then perform public.app__gh_fin_need(old.branch_id, old.work_date); end if;
    for x in select f.branch_id, f.resolved_month from public.delivery_followups f where f.invoice_id = old.id and f.kind = 'hd_bs' and f.status = 'xong' and f.resolved_month is not null loop
      perform public.app__gh_fin_need(x.branch_id, x.resolved_month || '-01');   -- hoá đơn bổ sung tính vào tháng khác đã chốt
    end loop;
    -- C26: hàng thừa của phiếu này đang được tính là giao bù cho phiếu khác
    for x in select distinct d.id, d.doc_no from public.delivery_bu_items b join public.delivery_lines l on l.id = b.src_line_id join public.delivery_invoices d on d.id = b.invoice_id
              where l.invoice_id = old.id limit 1 loop
      raise exception 'Hàng thừa của phiếu này đã tính là hàng giao bù cho phiếu %. Vào phiếu này bấm "Mở lại đối soát" để bỏ phần bù trước rồi mới xoá.', coalesce(x.doc_no, '#' || x.id);
    end loop;
    return old;
  end if;
  if new.doc_no is distinct from old.doc_no or new.total is distinct from old.total or new.branch_id is distinct from old.branch_id or new.work_date is distinct from old.work_date then
    if old.doc_no is not null or new.doc_no is not null then
      perform public.app__gh_fin_need(old.branch_id, old.work_date); perform public.app__gh_fin_need(new.branch_id, new.work_date);
    end if;
  end if;
  if old.recon_at is not null and new.recon_at is null and old.doc_no is not null then perform public.app__gh_fin_need(old.branch_id, old.work_date); end if;
  if new.work_date is distinct from old.work_date or new.branch_id is distinct from old.branch_id or new.deliv_path is distinct from old.deliv_path or new.deliv_note is distinct from old.deliv_note
     or new.bu_path is distinct from old.bu_path or new.received_date is distinct from old.received_date then
    m := public.app__gh_khoa(old);
    if m is not null and (old.recon_at is not null or old.kt_at is not null) and not public.app__gh_duong() then raise exception '%', m; end if;
  end if;
  return new;
end $$;
drop trigger if exists gh_khoa_inv on public.delivery_invoices;
create trigger gh_khoa_inv before insert or update or delete on public.delivery_invoices for each row execute function public.app__gh_khoa_inv();

-- C28, V4: số đổi thì dấu soát / dấu khớp không còn đúng
create or replace function public.app__gh_soat_lai() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.app__gh_duong() then return new; end if;
  if new.qty_received is distinct from old.qty_received and old.checked_at is not null and new.checked_at is not distinct from old.checked_at then
    new.doi_tu := old.qty_received; new.qty_checked := null; new.check_note := null; new.checked_by := null; new.checked_at := null;
  elsif old.checked_at is null and new.checked_at is not null then new.doi_tu := null;
  end if;
  if old.kt_checked_at is not null and coalesce(new.qty_checked, new.qty_received) is distinct from coalesce(old.qty_checked, old.qty_received) then
    new.kt_checked_at := null; new.kt_checked_by := null;
  end if;
  return new;
end $$;
drop trigger if exists gh_soat_lai on public.delivery_lines;
create trigger gh_soat_lai before update on public.delivery_lines for each row execute function public.app__gh_soat_lai();
revoke all on function public.app__gh_khoa_anh(), public.app__gh_khoa_inv(), public.app__gh_soat_lai() from public, anon, authenticated;

-- ===== V7: mọi chỗ in số lượng =====
do $v7$
declare r record; d text;
begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
            and p.proname in ('app_nh_check', 'app_gh_bu_receive', 'app_gh_bu_check', 'app__nh_split', 'app_gh_receipt_delete', 'app_gh_bu_link_set') and p.prosrc like '%FM999999990.###%' loop
    d := pg_get_functiondef(r.oid);
    d := regexp_replace(d, 'trim\(to_char\((.*?), ''FM999999990\.###''\)\)', 'public.app__gh_so(\1)', 'g');
    if d like '%.###%' then raise exception '243: % còn mẫu số cũ', r.proname; end if;
    execute d;
  end loop;
end $v7$;

-- ===== C22: nhân viên không nhận tệp gốc của kho =====
select pg_temp.va243('app__nh_json', $$from public.delivery_invoice_files f where f.invoice_id = i.id)$$, $$from public.delivery_invoice_files f where f.invoice_id = i.id and coalesce(p_money, false))$$);
select pg_temp.va243('app__nh_json', $$'split_qty', l.split_qty, 'split_to', l.split_to,$$, $$'split_qty', l.split_qty, 'split_to', l.split_to, 'doi_tu', l.doi_tu,$$);

create or replace function public.app__storage_hd_read(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select (public.app_account()).id is not null
     and (p_name !~* '^hd[0-9]+/' or coalesce(public.app__nh_money(), false) or coalesce((public.app_account()).system_role in ('chu', 'ql_tong'), false)
          or exists (select 1 from public.delivery_invoices i where i.bu_path = p_name))   -- hoá đơn bù: nhân viên vẫn xem như hoá đơn giao
$$;
-- ảnh / tệp còn được một phiếu đã đối soát / kế toán xong / tháng đã chốt (hoặc lần giao bù đã xác nhận) dùng thì không xoá khỏi kho tệp; tệp không phiếu nào dùng nữa thì xoá được
create or replace function public.app__storage_hd_khoa(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.delivery_invoices i where (i.deliv_path = p_name or i.bu_path = p_name) and public.app__gh_khoa(i) is not null)
      or exists (select 1 from public.delivery_receipt_photos p join public.delivery_invoices i on i.id = p.invoice_id where p.path = p_name and public.app__gh_khoa(i) is not null)
      or exists (select 1 from public.delivery_invoice_files f join public.delivery_invoices i on i.id = f.invoice_id where f.path = p_name and public.app__gh_khoa(i) is not null)
      or exists (select 1 from public.delivery_bu_photos p join public.delivery_bu_items b on b.photo_id = p.id where p.path = p_name and b.checked_at is not null)
$$;
revoke all on function public.app__storage_hd_read(text), public.app__storage_hd_khoa(text) from public, anon;
grant execute on function public.app__storage_hd_read(text), public.app__storage_hd_khoa(text) to authenticated;
drop policy if exists hoa_don_doc on storage.objects;
create policy hoa_don_doc on storage.objects for select to authenticated using (bucket_id = 'hoa-don' and public.app__storage_hd_read(name));
drop policy if exists hoa_don_xoa on storage.objects;
create policy hoa_don_xoa on storage.objects for delete to authenticated
  using (bucket_id = 'hoa-don' and not public.app__storage_hd_khoa(name) and (
    (name ~ '^hd[0-9]+/' and public.app_can('ke_toan'))
    or (name ~ '^(nhan|gh)[0-9]+/' and (owner_id = auth.uid()::text or public.app_can('doi_soat')
      or public.app_can('ke_toan') or public.app__storage_hd_upload(name)))
    or (name ~ '^gb[0-9]+/' and (owner_id = auth.uid()::text or public.app_can('doi_soat') or public.app__storage_gb_upload(name)))
  ));

-- ===== C27 =====
select pg_temp.va243('app__gh_can_edit', $$  if i.recon_at is not null then$$,
  $$  if not coalesce(public.app__gh_branch_ok(i.branch_id, case when i.state = 'dang_chuyen' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  if i.recon_at is not null then$$);
select pg_temp.va243('app__storage_hd_upload', $$where i.id = iid and i.recon_at is null
      and (public.app_can$$, $$where i.id = iid and i.recon_at is null
      and public.app__gh_branch_ok(i.branch_id, case when i.state = 'dang_chuyen' then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end)
      and (public.app_can$$);
select pg_temp.va243('app_gh_inbox', $$'my_branches', coalesce((select jsonb_agg(eb.branch_id) from public.employee_branches eb where eb.employee_id = me.employee_id), '[]'),$$, $$'my_branches', public.app__gh_my_branches(),$$);
select pg_temp.va243('app_gh_bu_inbox', $$'my_branches', coalesce((select jsonb_agg(eb.branch_id) from public.employee_branches eb where eb.employee_id = me.employee_id), '[]'),$$, $$'my_branches', public.app__gh_my_branches(),$$);

-- ===== C23 + V6 + V9 + T1 + T3: tải / ghép / thay phiếu =====
-- V9: gộp dòng trùng (cùng mã — không có mã thì cùng tên — và cùng đơn vị). Thành tiền cộng lại; đơn giá khác nhau thì lấy bình quân.
create or replace function public.app__gh_gop(p_lines jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(z.j order by z.o), '[]') from (
    select min(t.o) o, case when count(*) = 1 then (array_agg(t.x))[1]
        else (array_agg(t.x order by t.o))[1] || jsonb_build_object('qty', sum(coalesce(nullif(t.x ->> 'qty', '')::numeric, 0)),
          'amount', sum(nullif(t.x ->> 'amount', '')::numeric),
          'price', case when count(distinct t.x ->> 'price') <= 1 then max(nullif(t.x ->> 'price', '')::numeric)
                        else round(sum(nullif(t.x ->> 'amount', '')::numeric) / nullif(sum(coalesce(nullif(t.x ->> 'qty', '')::numeric, 0)), 0)) end) end j
      from jsonb_array_elements(p_lines) with ordinality t(x, o)
     group by coalesce('m:' || nullif(upper(trim(coalesce(t.x ->> 'code', ''))), ''), 't:' || public.app__nh_norm(t.x ->> 'name')), public.app__nh_norm(t.x ->> 'unit')) z
$$;
-- món nhân viên ghi nhiều dòng trùng với MỘT món của phiếu kho → dồn về dòng đầu (cộng số, giữ ảnh, giữ dấu soát nếu mọi dòng đã soát)
create or replace function public.app__gh_gop_nv(p_inv bigint, x jsonb) returns void language plpgsql security definer set search_path = public as $$
declare ids bigint[]; c text := nullif(upper(trim(coalesce(x ->> 'code', ''))), ''); cu text := coalesce(current_setting('app.gh_trong', true), '');
begin
  select array_agg(l.id order by l.id) into ids from public.delivery_lines l
   where l.invoice_id = p_inv and l.qty_invoice is null and l.bu_followup_id is null and l.split_qty is null
     and ((c is not null and upper(trim(coalesce(l.code, ''))) = c) or ((c is null or nullif(trim(coalesce(l.code, '')), '') is null) and public.app__nh_norm(l.name) = public.app__nh_norm(x ->> 'name')))
     and not exists (select 1 from public.delivery_bu_links k where k.line_id = l.id);
  if coalesce(array_length(ids, 1), 0) < 2 then return; end if;
  if (select count(distinct public.app__nh_norm(l.unit)) from public.delivery_lines l where l.id = any(ids)) > 1 then return; end if;
  perform set_config('app.gh_trong', '1', true);
  insert into public.delivery_photo_lines(photo_id, line_id) select distinct pl.photo_id, ids[1] from public.delivery_photo_lines pl where pl.line_id = any(ids[2:]) on conflict do nothing;
  perform public.app__gh_ev(p_inv, 'gop_mon', (select jsonb_build_object('name', min(l.name), 'unit', min(l.unit), 'sl', sum(coalesce(l.qty_received, 0)), 'n', count(*)) from public.delivery_lines l where l.id = any(ids)));
  update public.delivery_lines d set qty_received = s.qr,
         qty_checked = case when s.du then s.qc end, checked_at = case when s.du then d.checked_at end, checked_by = case when s.du then d.checked_by end,
         check_note = case when s.du then s.nt end
    from (select sum(coalesce(l.qty_received, 0)) qr, sum(coalesce(l.qty_checked, l.qty_received, 0)) qc, bool_and(l.checked_at is not null) du, string_agg(l.check_note, '; ' order by l.id) nt
            from public.delivery_lines l where l.id = any(ids)) s where d.id = ids[1];
  delete from public.delivery_lines where id = any(ids[2:]);
  perform set_config('app.gh_trong', cu, true);
end $$;
revoke all on function public.app__gh_gop(jsonb), public.app__gh_gop_nv(bigint, jsonb) from public, anon, authenticated;
select pg_temp.va243('app__gh_ev_line', E'begin\n  if tg_op = ''INSERT''', E'begin\n  if public.app__gh_duong() then return coalesce(new, old); end if;   -- tệp 243: gộp dòng trùng đã ghi một dòng riêng\n  if tg_op = ''INSERT''');

select pg_temp.va243('app_nh_create', $$  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then$$, $$  perform public.app__gh_phieu_ok(p);   -- tệp 243
  perform public.app__gh_fin_need(br, left(sa, 10)) where mid is null;
  perform public.app__gh_fin_need(d.branch_id, d.work_date) from public.delivery_invoices d where d.id = mid;
  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then$$);
select pg_temp.va243('app_nh_create', $$  for x in select * from jsonb_array_elements(p -> 'lines') loop
    k := k + 1; lid := null;$$, $$  for x in select * from jsonb_array_elements(public.app__gh_gop(p -> 'lines')) loop   -- tệp 243: gộp dòng trùng trước khi so
    perform public.app__gh_gop_nv(mid, x);
    k := k + 1; lid := null;$$);
select pg_temp.va243('app_nh_create', $$nullif(p ->> 'total', '')::bigint$$, $$round(nullif(p ->> 'total', '')::numeric)::bigint$$);
select pg_temp.va243('app_nh_replace', $$nullif(p ->> 'total', '')::bigint$$, $$round(nullif(p ->> 'total', '')::numeric)::bigint$$);
select pg_temp.va243('app_nh_replace', $$  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then$$, $$  perform public.app__gh_phieu_ok(p);   -- tệp 243
  perform public.app__gh_fin_need(i.branch_id, i.work_date); perform public.app__gh_fin_need(br, left(sa, 10));
  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then$$);
select pg_temp.va243('app_gh_recon_reopen', $$  if i.split_from is not null then$$, $$  if i.doc_no is not null then perform public.app__gh_fin_need(i.branch_id, i.work_date); end if;   -- tệp 243
  if i.split_from is not null then$$);
-- tách hàng thừa / bỏ ghép: web tự thêm, tự gỡ ảnh và tệp của phiếu đã đối soát
do $tach$
declare r record; d text;
begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'app__nh_split' and p.prosrc not like '%app.gh_trong%' loop
    d := pg_get_functiondef(r.oid);
    d := replace(d, $x$      if cp is null then insert into public.delivery_receipt_photos$x$, $x$      perform set_config('app.gh_trong', '1', true);   -- tệp 243
      if cp is null then insert into public.delivery_receipt_photos$x$);
    d := replace(d, $x$values (cp, nl) on conflict do nothing;$x$, $x$values (cp, nl) on conflict do nothing;
      perform set_config('app.gh_trong', '', true);$x$);
    if (length(d) - length(replace(d, 'app.gh_trong', ''))) / 12 <> 2 then raise exception '243: không vá được app__nh_split'; end if;
    execute d;
  end loop;
end $tach$;
select pg_temp.va243('app_gh_unmatch', $$  delete from public.delivery_invoice_files where invoice_id = p_id;$$, $$  if i.kt_at is null then perform set_config('app.gh_trong', '1', true); end if;   -- tệp 243
  delete from public.delivery_invoice_files where invoice_id = p_id;
  perform set_config('app.gh_trong', '', true);$$);
select pg_temp.va243('app_nh_delete', $$  select coalesce(jsonb_agg(distinct path),'[]') into paths$$, $$  if i.doc_no is not null then perform public.app__gh_fin_need(i.branch_id, i.work_date); end if;   -- tệp 243
  select coalesce(jsonb_agg(distinct path),'[]') into paths$$);

-- ===== V2, V3: hai người cùng ghi một lần nhận =====
-- Thêm p_seen = giờ báo nhận lúc người này mở trang ('' = chưa ai báo). Web cũ không gửi (null) → như trước.
do $v23$
declare d text; o oid;
begin
  select p.oid into o from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'app_gh_receive' and pronargs = 3;
  if o is not null then
    d := pg_get_functiondef(o);
    d := replace(d, 'p_note text)', 'p_note text, p_seen text DEFAULT NULL::text)');
    d := replace(d, $x$  if i.state = 'cho_hoa_don' then raise exception 'Phiếu nhận không hoá đơn$x$, $x$  perform public.app__gh_seen(i, p_lines, p_seen);   -- tệp 243
  if i.state = 'cho_hoa_don' then raise exception 'Phiếu nhận không hoá đơn$x$);
    if strpos(d, 'app__gh_seen') = 0 or strpos(d, 'p_seen text DEFAULT') = 0 then raise exception '243: không vá được app_gh_receive'; end if;
    drop function public.app_gh_receive(bigint, jsonb, text); execute d;
  end if;
  select p.oid into o from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'app_gh_receipt_save' and pronargs = 4;
  if o is not null then
    d := pg_get_functiondef(o);
    d := replace(d, 'p_note text)', 'p_note text, p_seen text DEFAULT NULL::text)');
    d := replace(d, $x$    if i.state <> 'cho_hoa_don' then raise$x$, $x$    perform public.app__gh_seen(i, null, p_seen);   -- tệp 243
    if i.state <> 'cho_hoa_don' then raise$x$);
    d := replace(d, $x$    if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;$x$, $x$    if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;
    if not coalesce(public.app__gh_branch_ok(b.id, public.app__nh_today()), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;$x$);
    if strpos(d, 'app__gh_seen') = 0 or strpos(d, 'p_seen text DEFAULT') = 0 or strpos(d, 'app__gh_branch_ok') = 0 then raise exception '243: không vá được app_gh_receipt_save'; end if;
    drop function public.app_gh_receipt_save(bigint, bigint, jsonb, text); execute d;
  end if;
end $v23$;
create or replace function public.app__gh_seen(i public.delivery_invoices, p_lines jsonb, p_seen text) returns void language plpgsql stable security definer set search_path = public as $$
declare n text;
begin
  if p_seen is null then return; end if;
  if coalesce(i.received_at, '') <> p_seen then
    raise exception '% đã ghi lần nhận này lúc % — tải lại trang để xem số của họ rồi mới sửa.', coalesce(public.app__acc_name(i.received_by), 'Người khác'), coalesce(substr(i.received_at, 12, 5), 'vừa xong');
  end if;
  if p_lines is null then return; end if;
  select l.name into n from public.delivery_lines l where l.invoice_id = i.id and not exists (select 1 from jsonb_array_elements(p_lines) y where (y ->> 'id')::bigint = l.id) order by l.id limit 1;
  if n is not null then raise exception 'Có người vừa thêm món "%" vào lần nhận này — tải lại trang rồi gửi.', n; end if;
end $$;
revoke all on function public.app__gh_seen(public.delivery_invoices, jsonb, text) from public, anon, authenticated;
revoke all on function public.app_gh_receive(bigint, jsonb, text, text), public.app_gh_receipt_save(bigint, bigint, jsonb, text, text) from public, anon;
grant execute on function public.app_gh_receive(bigint, jsonb, text, text), public.app_gh_receipt_save(bigint, bigint, jsonb, text, text) to authenticated;

-- ===== C26: gỡ phần bù "ma" (phiếu nguồn đã bị xoá) =====
create or replace function public.app__gh_bu_ma(it public.delivery_bu_items) returns boolean language sql stable security definer set search_path = public as $$
  select it.src_line_id is not null and not exists (select 1 from public.delivery_bu_links k where k.bu_item_id = it.id)
$$;
create or replace function public.app_gh_bu_go_ma(p_item bigint, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare it public.delivery_bu_items; f public.delivery_followups; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not public.app__hh_is_chu() then raise exception 'Chỉ Chủ được gỡ phần bù của phiếu đã xoá.'; end if;
  if rs is null then raise exception 'Ghi lý do gỡ.'; end if;
  select * into it from public.delivery_bu_items where id = p_item for update;
  if it.id is null then raise exception 'Không tìm thấy lần nhận giao bù.'; end if;
  if not public.app__gh_bu_ma(it) then raise exception 'Phần bù này vẫn còn phiếu nguồn — mở lại đối soát phiếu đó để bỏ.'; end if;
  select * into f from public.delivery_followups where id = it.followup_id for update;
  if f.status = 'huy' or (f.status = 'xong' and coalesce(f.resolved_how, '') <> 'nhan_bu') then raise exception 'Món này kế toán đã xử lý ở Kiểm soát — kế toán Hoàn tác trước.'; end if;
  perform set_config('app.gh_bu_link', '1', true); perform set_config('app.gh_reason', rs, true);
  delete from public.delivery_bu_items where id = it.id;
  delete from public.delivery_bu_photos p where p.id = it.photo_id and not exists (select 1 from public.delivery_bu_items z where z.photo_id = p.id);
  perform public.app__gh_bu_sync(f.id);
  perform set_config('app.gh_bu_link', '', true); perform set_config('app.gh_reason', '', true);
  perform public.app_log('hang_hoa_go_bu_ma', 'phiếu=' || it.invoice_id || ' ' || f.name || ' ' || public.app__gh_so(it.qty) || ' — ' || rs);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.app__gh_bu_ma(public.delivery_bu_items), public.app_gh_bu_go_ma(bigint, text) from public, anon, authenticated;
grant execute on function public.app_gh_bu_go_ma(bigint, text) to authenticated;
select pg_temp.va243('app_gh_bu_of', $$jsonb_build_object('id', x.id, 'qty', x.qty,$$, $$jsonb_build_object('id', x.id, 'ma', public.app__gh_bu_ma(x), 'can_ma', public.app__gh_bu_ma(x) and public.app__hh_is_chu(), 'tu_thua', x.src_line_id is not null,
                                  'src', (select sl.invoice_id from public.delivery_lines sl where sl.id = x.src_line_id), 'qty', x.qty,$$);

-- ===== C24, C25: chốt tháng hàng hoá, trả kho =====
select pg_temp.va243('app_hh_month_lock', $$  if coalesce(p_month, '') !~ '^\d{4}-\d{2}$' then raise exception 'Tháng không hợp lệ.'; end if;$$,
  $$  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  if p_month >= left(public.app__nh_today(), 7) then raise exception 'Chỉ chốt được tháng đã kết thúc.'; end if;   -- tệp 243$$);
select pg_temp.va243('app_hh_month', $$!~ '^\d{4}-\d{2}$'$$, $$!~ '^\d{4}-(0[1-9]|1[0-2])$'$$);
select pg_temp.va243('app_hh_month', $$p.branch_id = b.id and p.month = p_month)$$, $$p.branch_id = b.id and p.month = p_month and p.huy_at is null)$$);
select pg_temp.va243('app_hh_month', $$    'can_lock', kt or chu,$$, $$    'pays', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = p.branch_id), 'amount', p.amount, 'how', p.how,
               'by', public.app__acc_name(p.created_by), 'at', p.created_at, 'huy_at', p.huy_at, 'huy_by', public.app__acc_name(p.huy_by), 'huy_ly_do', p.huy_ly_do, 'thay_cho', p.thay_cho,
               'sua_thanh', (select n.amount from public.hh_month_payments n where n.thay_cho = p.id limit 1)) order by p.id desc)
             from public.hh_month_payments p where p.month = p_month), '[]'),   -- tệp 243
    'da_qua', p_month < left(public.app__nh_today(), 7),
    'can_lock', kt or chu,$$);
select pg_temp.va243('app_hh_month_pay', $$p.branch_id = p_branch and p.month = p_month)$$, $$p.branch_id = p_branch and p.month = p_month and p.huy_at is null)$$);
select pg_temp.va243('app_hh_month_pay', $$'Nhiều hơn số còn nợ (% đ).', to_char(owe, 'FM999G999G999G990')$$, $$'Nhiều hơn số còn nợ (%).', public.app__vnd(owe)$$);
-- Huỷ (p_amount null) hoặc sửa một lần trả: bắt lý do, bản cũ giữ nguyên và gạch ngang. Huỷ được cả khi tháng đang mở lại; sửa thì tháng phải đang chốt (như lúc ghi trả).
create or replace function public.app_hh_month_pay_fix(p_id bigint, p_amount bigint, p_how text, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); p public.hh_month_payments; rs text := nullif(trim(coalesce(p_reason, '')), ''); owe bigint; nid bigint;
begin
  if not (coalesce(public.app_can('ke_toan'), false) or public.app__hh_is_chu()) then raise exception 'Chỉ Chủ hoặc Kế toán được huỷ / sửa lần trả kho.'; end if;
  if rs is null then raise exception 'Ghi lý do huỷ / sửa.'; end if;
  select * into p from public.hh_month_payments where id = p_id;
  if p.id is null then raise exception 'Không tìm thấy lần trả kho.'; end if;
  perform pg_advisory_xact_lock(hashtext('hh_month_' || p.month));
  select * into p from public.hh_month_payments where id = p_id for update;
  if p.huy_at is not null then raise exception 'Lần trả này đã huỷ / sửa rồi — tải lại trang.'; end if;
  if p_amount is not null then
    if p_amount <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
    if not exists (select 1 from public.hh_month_closes where month = p.month) then raise exception 'Tháng đang mở lại — chốt tháng rồi mới sửa số đã trả (hoặc huỷ lần trả này).'; end if;
    if p_amount = p.amount and nullif(trim(coalesce(p_how, '')), '') is not distinct from p.how then raise exception 'Số mới giống số cũ.'; end if;
    select coalesce((select sum(i.total) from public.delivery_invoices i where i.branch_id = p.branch_id and left(i.work_date, 7) = p.month and i.doc_no is not null), 0)
         - coalesce((select sum(q.amount) from public.hh_month_payments q where q.branch_id = p.branch_id and q.month = p.month and q.huy_at is null and q.id <> p.id), 0) into owe;
    if p_amount > owe then raise exception 'Nhiều hơn số còn nợ (%).', public.app__vnd(owe); end if;
  end if;
  update public.hh_month_payments set huy_at = public.vn_now_text(), huy_by = a.id, huy_ly_do = rs where id = p.id;
  if p_amount is not null then
    insert into public.hh_month_payments(month, branch_id, amount, how, note, created_by, thay_cho) values (p.month, p.branch_id, p_amount, nullif(trim(coalesce(p_how, '')), ''), p.note, a.id, p.id) returning id into nid;
  end if;
  insert into public.hh_month_log(month, kind, branch_id, amount, note, created_by)
  values (p.month, case when nid is null then 'huy_tra' else 'sua_tra' end, p.branch_id, coalesce(p_amount, p.amount), case when nid is null then rs else 'từ ' || public.app__vnd(p.amount) || ' — ' || rs end, a.id);
  perform public.app_log(case when nid is null then 'hang_hoa_huy_tra_kho' else 'hang_hoa_sua_tra_kho' end,
    p.month || ' cn=' || p.branch_id || ' ' || p.amount || coalesce(' → ' || p_amount, '') || ' — ' || rs);
  return jsonb_build_object('ok', true, 'id', nid);
end $$;
revoke all on function public.app_hh_month_pay_fix(bigint, bigint, text, text) from public, anon;
grant execute on function public.app_hh_month_pay_fix(bigint, bigint, text, text) to authenticated;

-- ===== C20, C21: thu hồi hàm cũ =====
-- Web (docs/js), hàm mạng (supabase/functions), cong_cu và hàm SQL khác đều không gọi. Giữ app_kt_invoice_file_add.
do $thu$
declare r record;
begin
  for r in select p.oid::regprocedure f from pg_proc p where p.pronamespace = 'public'::regnamespace
            and p.proname in ('app_hd_for_report', 'app_hd_receive', 'app_hd_photo_add', 'app_hd_photo_del', 'app_kt_invoice_save', 'app_kt_invoice_delete', 'app_kt_invoice_file_del', 'app_kt_invoices',
              'app_nh_for_report', 'app_nh_receive', 'app_nh_receipt_save', 'app_nh_photo_add', 'app_nh_photo_del', 'app_nh_photo_tag',
              'app__gh_ev_bu', 'app__gh_ev_fu', 'app__gh_ev_inv', 'app__gh_ev_line', 'app__gh_ev_photo') loop
    execute format('revoke all on function %s from public, anon, authenticated', r.f);
  end loop;
end $thu$;

notify pgrst, 'reload schema';
insert into public.app_migrations(file) values ('243_hang_hoa_phan_7.sql') on conflict (file) do nothing;

$m243$;
  insert into _so243 select 2, 'tiền ' || b.id || ' ' || m, public.app__nh_month_total(b.id, m)::text from public.branches b, (select distinct left(work_date, 7) m from public.delivery_invoices) t;
  insert into _so243 select 2, 'phải trả / đã trả ' || m || ' cn ' || (z ->> 'branch_id'), (z - 'code')::text from (select distinct left(work_date, 7) m from public.delivery_invoices where work_date ~ '^\d{4}-(0[1-9]|1[0-2])') t, lateral jsonb_array_elements(public.app_hh_month(t.m) -> 'rows') z;
  insert into _so243 select 2, 'phiếu ' || id, md5(to_jsonb(i)::text) from public.delivery_invoices i;
  insert into _so243 select 2, 'món ' || id, md5((to_jsonb(l) - 'doi_tu')::text) from public.delivery_lines l;
  insert into _so243 select 2, 'nợ ' || id, md5(to_jsonb(f)::text) from public.delivery_followups f;
  insert into _so243 select 2, 'bù ' || id, md5(to_jsonb(f)::text) from public.delivery_bu_items f;
  insert into _so243 select 2, 'trả ' || id, md5((to_jsonb(p) - 'huy_at' - 'huy_by' - 'huy_ly_do' - 'thay_cho')::text) from public.hh_month_payments p;
  insert into _so243 select 2, 'ảnh / tệp / chốt', (select count(*) from public.delivery_receipt_photos) || '/' || (select count(*) from public.delivery_invoice_files) || '/' || (select count(*) from public.hh_month_closes) || '/' || (select count(*) from public.delivery_events);
  select count(*) into tong from _so243 where lan = 1;
  select count(*), string_agg(x.k, ', ') into n, kq from (select coalesce(a.khoa, b.khoa) k from (select * from _so243 where lan = 1) a full join (select * from _so243 where lan = 2) b using (khoa) where a.so is distinct from b.so limit 20) x;
  raise exception 'REPORT>> so % số, lệch % (%) | hàm cũ còn gọi được: % | phần bù ma đang có: % | lần trả kho: % | tài khoản nv đang mở không được gán quán nào (chỉ nhận hàng quán có lịch / phiếu ca): % | tháng hàng hoá chốt khi chưa hết tháng: % | % ms',
    tong, n, coalesce(kq, 'không'),
    (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('app_hd_photo_del', 'app_hd_photo_add', 'app_hd_receive', 'app_hd_for_report', 'app_kt_invoice_save', 'app_kt_invoice_delete', 'app_kt_invoice_file_del', 'app_nh_receive') and has_function_privilege('authenticated', p.oid, 'execute')),
    (select count(*) from public.delivery_bu_items i where public.app__gh_bu_ma(i)), (select count(*) from public.hh_month_payments),
    (select count(*) from public.accounts a where a.system_role = 'nv' and coalesce(a.locked, 0) = 0 and a.employee_id is not null and not exists (select 1 from public.employee_branches e where e.employee_id = a.employee_id)),
    (select count(*) from public.hh_month_closes c where c.month >= left(c.locked_at, 7)), round(extract(epoch from clock_timestamp() - t0) * 1000);
end $thu243$;
