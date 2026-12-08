-- 292 — Thanh toán kho tổng theo từng phiếu + phiếu xuất cũ (trước 15/11/2026) nhập bù (anh Tiến chốt 08/12/2026).
--  1. Phiếu xuất có NGÀY XUẤT trước 15/11/2026, tải lên mới (không phải ghép), tự thành "phiếu cũ": coi như đã nhận đủ (số nhận = số phiếu),
--     quản lý + kế toán đã đối soát, không sinh hàng lệch, không báo nhân viên. Kế toán xoá được phiếu cũ khi Chủ chưa tích.
--  2. Chủ tích từng phiếu ĐỦ BƯỚC (app__hh_step_left = null, có số hoá đơn kho) — dấu tích lưu ở máy chủ.
--  3. Trả kho (Quỹ kho, chỉ Chủ) = đúng tổng các phiếu đã tích, vẫn qua Quỹ ngoài → kế toán Đã nhận; ghi lần trả gồm phiếu nào.
--     Tiền trả ghi rõ "lấy từ tiền đã thu về của quán" (dòng tiền anh Tiến 08/12: tiền thu về vẫn là tiền quán, chưa tách quỹ).
--     Bù trừ (Chủ + Kế toán) cũng theo phiếu LHP đã tích, không quá số kho đang nợ LHP.
--  4. Bỏ chốt tháng hàng hoá: phiếu đã tích / đã nằm trong lần trả thì khoá theo phiếu (trigger), huỷ lần trả thì phiếu về "Đã tích".
-- VÙNG KHOÁ tiền (Quỹ kho). Không đổi cách tính tiền hàng tháng (app__fin_kho_tong). Chạy lại nhiều lần không sao. Cần tệp 225, 242, 243.

-- chặn an toàn (soát mã 08/12): bỏ chốt tháng hàng hoá chỉ đúng khi chưa có tháng nào chốt và mọi lần trả theo tháng đều đi qua Quỹ kho
do $$ begin
  if exists (select 1 from public.hh_month_closes) then raise exception '292: còn tháng hàng hoá đã chốt — mở lại hết trước khi chạy (sau tệp này không mở lại được nữa).'; end if;
  if exists (select 1 from public.hh_month_payments p where p.huy_at is null and not exists (select 1 from public.kho_quy_tra t where t.payment_id = p.id)) then
    raise exception '292: còn lần trả kho theo tháng không qua Quỹ kho — huỷ / xử lý trước khi chạy.'; end if;
end $$;

alter table public.delivery_invoices add column if not exists cu_at text;
alter table public.delivery_invoices add column if not exists cu_by bigint;
create table if not exists public.hh_ticks (
  invoice_id bigint primary key references public.delivery_invoices(id) on delete cascade,
  by_account bigint, at text not null default public.vn_now_text());
create table if not exists public.kho_quy_phieu (
  kho_id bigint not null references public.kho_quy(id),
  invoice_id bigint not null references public.delivery_invoices(id) on delete cascade,
  amount bigint not null, primary key (kho_id, invoice_id));
create index if not exists kho_quy_phieu_inv on public.kho_quy_phieu(invoice_id);
alter table public.hh_ticks enable row level security;
alter table public.kho_quy_phieu enable row level security;
revoke all on public.hh_ticks, public.kho_quy_phieu from public, anon, authenticated;

-- ---------------------------------------------------------------- tiện ích
-- lần trả còn hiệu lực của một phiếu (null = chưa trả)
create or replace function public.app__hh_tra(p_inv bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('kho_id', k.id, 'loai', k.loai, 'trang_thai', k.trang_thai, 'ngay', k.ngay, 'nhan_ngay', k.nhan_ngay)
    from public.kho_quy_phieu p join public.kho_quy k on k.id = p.kho_id
   where p.invoice_id = p_inv and k.huy_at is null order by k.id desc limit 1 $$;

-- lý do chưa tích được (null = tích được)
create or replace function public.app__hh_tt_ly_do(i public.delivery_invoices) returns text language sql stable security definer set search_path to 'public' as $$
  select case when i.doc_no is null then 'Chưa có hoá đơn kho' when coalesce(i.total, 0) <= 0 then 'Phiếu chưa có tổng tiền' else public.app__hh_step_left(i) end $$;

create or replace function public.app__hh_cu_mark(p_id bigint, p_by bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare t text := public.vn_now_text();
begin
  perform set_config('app.gh_trong', '1', true);
  update public.delivery_lines set qty_received = qty_invoice, qty_checked = qty_invoice, checked_by = p_by, checked_at = t, kt_checked_by = p_by, kt_checked_at = t
   where invoice_id = p_id;
  update public.delivery_invoices set state = 'da_nhan', received_date = work_date, received_at = t, received_by = p_by, recon_at = t, recon_by = p_by, kt_at = t, kt_by = p_by,
         deliv_note = 'Phiếu cũ — hàng nhận trước khi dùng web', cu_at = t, cu_by = p_by, updated_at = t
   where id = p_id;
  perform set_config('app.gh_trong', '', true);
  -- lịch sử: các dòng tự sinh (nhận / soát / đối soát xong) không đúng sự thật → chỉ giữ "tao" + một dòng phiếu cũ
  delete from public.delivery_events where invoice_id = p_id and kind <> 'tao';
  perform public.app__gh_ev(p_id, 'phieu_cu', '{}');
end $$;

-- ---------------------------------------------------------------- 1. tải phiếu cũ: vá app_nh_create (chỉ nhánh tạo mới)
do $$ declare d text; neo text := $v$    perform public.app__nh_notify(br, 'Hàng kho tổng đang chuyển tới '$v$; begin
  d := pg_get_functiondef('public.app_nh_create(jsonb)'::regprocedure);
  if position('app__hh_cu_mark' in d) > 0 then return; end if;
  if position(neo in d) = 0 then raise exception '292: không thấy đoạn cần vá trong app_nh_create.'; end if;
  execute replace(d, neo, $v$    if left(sa, 10) < '2026-11-15' then   -- tệp 292: phiếu cũ, nhập bù
      perform public.app__hh_cu_mark(nid, a.id);
      perform public.app_log('nhap_hang_phieu_cu', 'id=' || nid || ' ' || dn);
      return nid;
    end if;
$v$ || neo);
end $$;

-- JSON phiếu cho web: thêm cu_at + trạng thái thanh toán (người thấy giá); phiếu cũ không có ảnh nhận hàng thì không báo "Thiếu ảnh"
do $$ declare d text; a1 text := $v$  if i.state = 'dang_chuyen' and i.work_date < today then miss$v$;
                      a2 text := $v$    || jsonb_build_object('kt_at', i.kt_at, 'kt_by', public.app__acc_name(i.kt_by))$v$; begin
  d := pg_get_functiondef('public.app__nh_json(public.delivery_invoices,boolean)'::regprocedure);
  if position('tệp 292' in d) > 0 then return; end if;
  if position(a1 in d) = 0 or position(a2 in d) = 0 then raise exception '292: không thấy đoạn cần vá trong app__nh_json.'; end if;
  d := replace(d, a1, $v$  if i.cu_at is not null then n_unph := 0; end if;   -- tệp 292: phiếu cũ nhập bù không có ảnh nhận hàng
$v$ || a1);
  d := replace(d, a2, a2 || $v$
    || jsonb_build_object('cu_at', i.cu_at, 'tt_tick', case when p_money then exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) end,
          'tt_tra', case when p_money then public.app__hh_tra(i.id) end)   -- tệp 292$v$);
  execute d;
end $$;

-- ---------------------------------------------------------------- 2. tích / bỏ tích (chỉ Chủ)
create or replace function public.app_hh_tick(p_ids bigint[], p_on boolean) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); i public.delivery_invoices; v bigint; n int := 0; m text;
begin
  if not public.app__hh_is_chu() then raise exception 'Chỉ Chủ tích phiếu để trả kho.'; end if;
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  foreach v in array coalesce(p_ids, '{}'::bigint[]) loop
    select * into i from public.delivery_invoices where id = v for update;
    if i.id is null then raise exception 'Không tìm thấy phiếu #%.', v; end if;
    if public.app__hh_tra(v) is not null then raise exception 'Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.', coalesce(i.doc_no, '#' || v); end if;
    if coalesce(p_on, false) then
      m := public.app__hh_tt_ly_do(i);
      if m is not null then raise exception 'Phiếu % chưa tích được: %.', coalesce(i.doc_no, '#' || v), m; end if;
      insert into public.hh_ticks(invoice_id, by_account) values (v, a.id) on conflict (invoice_id) do nothing;
      if found then n := n + 1; perform public.app__gh_ev(v, 'tt_tich', jsonb_build_object('so_tien', i.total)); end if;
    else
      delete from public.hh_ticks where invoice_id = v;
      if found then n := n + 1; perform public.app__gh_ev(v, 'tt_bo', '{}'); end if;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'n', n);
end $$;

-- ---------------------------------------------------------------- 3. dữ liệu thẻ Thanh toán kho
--  p_month null = mọi phiếu chưa trả xong (gồm phiếu chờ kế toán nhận tiền), cũ nhất trước; có tháng = mọi phiếu có ngày giao trong tháng.
create or replace function public.app_hh_tt(p_month text default null, p_branch bigint default null) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a public.accounts := public.app_account(); ro text := public.app__kho_role(); lhp bigint := public.app__kho_lhp();
begin
  if a.id is null or not (ro is not null or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền xem.'; end if;
  if p_month is not null and p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  return jsonb_build_object(
    'can_tick', public.app__hh_is_chu(), 'can_bu', coalesce(ro in ('chu', 'kt'), false), 'today', to_char(public.vn_now(), 'YYYY-MM-DD'),
    'lhp', (select jsonb_build_object('id', b.id, 'code', coalesce(b.display_code, b.code)) from public.branches b where b.id = lhp),
    'no_lhp', case when ro in ('chu', 'kt') then public.app__kho_no_lhp() end,
    'rows', coalesce((select jsonb_agg(x.j order by x.d, x.id) from (
       select i.id, i.work_date d, jsonb_build_object('id', i.id, 'branch_id', i.branch_id, 'code', coalesce(b.display_code, b.code), 'work_date', i.work_date, 'doc_no', i.doc_no,
                'total', i.total, 'cu', i.cu_at is not null, 'tach', i.split_from is not null, 'ly_do', public.app__hh_tt_ly_do(i),
                'tick', exists (select 1 from public.hh_ticks t where t.invoice_id = i.id), 'tra', public.app__hh_tra(i.id)) j
         from public.delivery_invoices i join public.branches b on b.id = i.branch_id
        where i.doc_no is not null and (p_branch is null or i.branch_id = p_branch)
          and (ro is not null or coalesce(public.app__stc_can(i.branch_id), false))
          and case when p_month is null then coalesce(public.app__hh_tra(i.id) ->> 'trang_thai', 'chua') <> 'xong' else left(i.work_date, 7) = p_month end) x), '[]'),
    'tong', coalesce((select jsonb_agg(jsonb_build_object('branch_id', q.branch_id, 'code', coalesce(b.display_code, b.code), 'month', q.month, 'tien', q.tong, 'da', q.da, 'cho', q.cho, 'con', q.tong - q.da - q.cho)
                      order by q.month, b.sort_order, b.id)
       from public.app__kho_quan_no() q join public.branches b on b.id = q.branch_id
      where (p_branch is null or q.branch_id = p_branch) and (ro is not null or coalesce(public.app__stc_can(q.branch_id), false))
        and case when p_month is null then q.tong - q.da <> 0 else q.month = p_month end), '[]'));
end $$;

-- ---------------------------------------------------------------- 4. khoá theo phiếu (thay khoá theo tháng hàng hoá)
create or replace function public.app__hh_tt_khoa() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v bigint; dn text;
begin
  if tg_table_name = 'delivery_lines' then
    if public.app__gh_duong() then return coalesce(new, old); end if;
    if tg_op = 'UPDATE' and new.invoice_id is not distinct from old.invoice_id and new.qty_invoice is not distinct from old.qty_invoice
       and new.price is not distinct from old.price and new.amount is not distinct from old.amount then return new; end if;
    v := old.invoice_id; select doc_no into dn from public.delivery_invoices where id = v;
  else
    if tg_op = 'UPDATE' and not (new.doc_no is distinct from old.doc_no or new.total is distinct from old.total or new.branch_id is distinct from old.branch_id
       or new.work_date is distinct from old.work_date or new.state is distinct from old.state
       or (old.kt_at is not null and new.kt_at is null) or (old.recon_at is not null and new.recon_at is null)) then return new; end if;
    v := old.id; dn := old.doc_no;
  end if;
  if public.app__hh_tra(v) is not null then raise exception 'Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.', coalesce(dn, '#' || v); end if;
  if exists (select 1 from public.hh_ticks t where t.invoice_id = v) then raise exception 'Chủ đã tích phiếu % để trả kho — Chủ bỏ tích trước.', coalesce(dn, '#' || v); end if;
  return coalesce(new, old);
end $$;
drop trigger if exists a_hh_tt_khoa on public.delivery_invoices;   -- tên bắt đầu bằng "a_" để chạy trước các khoá khác (câu báo rõ nhất)
create trigger a_hh_tt_khoa before update or delete on public.delivery_invoices for each row execute function public.app__hh_tt_khoa();
drop trigger if exists a_hh_tt_khoa on public.delivery_lines;
create trigger a_hh_tt_khoa before update or delete on public.delivery_lines for each row execute function public.app__hh_tt_khoa();

-- ---------------------------------------------------------------- 5. trả kho theo phiếu (thay app_kho_tra của tệp 242)
create or replace function public.app__hh_tt_ids(p jsonb) returns bigint[] language plpgsql immutable as $$
declare r bigint[];
begin
  if jsonb_typeof(coalesce(p -> 'ids', 'null')) <> 'array' or jsonb_array_length(p -> 'ids') = 0 then raise exception 'Tích ít nhất một phiếu.'; end if;
  begin select array_agg(distinct x::bigint order by x::bigint) into r from jsonb_array_elements_text(p -> 'ids') x;
  exception when others then raise exception 'Danh sách phiếu không hợp lệ.'; end;
  return r;
end $$;

-- kiểm từng phiếu: có thật, đã tích, đủ bước, chưa trả → tổng tiền; so với số web thấy (p.tong)
create or replace function public.app__hh_tt_kiem(p_ids bigint[], p_tong text) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare v bigint; i public.delivery_invoices; tot bigint := 0; m text;
begin
  foreach v in array p_ids loop
    select * into i from public.delivery_invoices where id = v for update;
    if i.id is null then raise exception 'Không tìm thấy phiếu #% — tải lại trang.', v; end if;
    if public.app__hh_tra(v) is not null then raise exception 'Phiếu % đã nằm trong lần trả kho khác — tải lại trang.', coalesce(i.doc_no, '#' || v); end if;
    if not exists (select 1 from public.hh_ticks t where t.invoice_id = v) then raise exception 'Phiếu % chưa tích — Chủ tích rồi mới trả.', coalesce(i.doc_no, '#' || v); end if;
    m := public.app__hh_tt_ly_do(i);
    if m is not null then raise exception 'Phiếu % chưa đủ bước: %.', coalesce(i.doc_no, '#' || v), m; end if;
    tot := tot + coalesce(i.total, 0);
  end loop;
  if coalesce(p_tong, '') !~ '^[0-9]{1,15}$' or p_tong::bigint <> tot then raise exception 'Số vừa thay đổi — tải lại trang.'; end if;
  if tot <= 0 then raise exception 'Tổng tiền các phiếu phải lớn hơn 0.'; end if;
  for m in select distinct left(work_date, 7) from public.delivery_invoices where id = any(p_ids) order by 1 loop perform pg_advisory_xact_lock(hashtext('hh_month_' || m)); end loop;
  return tot;
end $$;

create or replace function public.app__hh_tt_quan(p_ids bigint[]) returns text language sql stable security definer set search_path to 'public' as $$
  select string_agg(coalesce(b.display_code, b.code) || ' ' || public.app__vnd(z.s), ' · ' order by b.sort_order, b.id)
    from (select branch_id, sum(total)::bigint s from public.delivery_invoices where id = any(p_ids) group by 1) z join public.branches b on b.id = z.branch_id $$;

create or replace function public.app_kho_tra(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; ids bigint[]; tot bigint; nid bigint; d text; nd text := nullif(trim(coalesce(p ->> 'noi_dung', '')), '');
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  d := public.app__kho_ngay(p ->> 'ngay', null);
  if public.app__ext_month_locked(left(d, 7)) then raise exception 'Tháng % của Quỹ ngoài đã có cơ sở chốt — chọn ngày khác hoặc mở lại tháng.', public.app__thang_vn(d); end if;
  if coalesce(p ->> 'hinh_thuc', 'chuyen_khoan') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Hình thức không hợp lệ.'; end if;
  ids := public.app__hh_tt_ids(p);
  tot := public.app__hh_tt_kiem(ids, p ->> 'tong');
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, hinh_thuc, trang_thai, created_by)
  values ('tra_kho', d, tot, coalesce(nd, 'Trả kho ' || cardinality(ids) || ' phiếu') || ' — lấy từ tiền đã thu về của quán: ' || public.app__hh_tt_quan(ids),
          coalesce(p ->> 'hinh_thuc', 'chuyen_khoan'), 'cho_nhan', a.id) returning id into nid;
  insert into public.kho_quy_tra(kho_id, branch_id, month, amount)
  select nid, i.branch_id, left(i.work_date, 7), sum(i.total) from public.delivery_invoices i where i.id = any(ids) group by 2, 3;
  insert into public.kho_quy_phieu(kho_id, invoice_id, amount) select nid, i.id, i.total from public.delivery_invoices i where i.id = any(ids);
  perform public.app__gh_ev(i.id, 'tt_tra', jsonb_build_object('kho_id', nid, 'so_tien', i.total)) from public.delivery_invoices i where i.id = any(ids);
  perform public.app__notify(o.id, 'Chủ chuyển ' || public.app__vnd(tot) || ' trả kho tổng — chờ nhận', 'Tiền vào tài khoản kho thì bấm "Đã nhận" ở Quỹ kho.', '/quan-ly/quy-kho')
    from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0;
  perform public.app_log('kho_quy_tra', 'id=' || nid || ' ' || tot || ' · ' || cardinality(ids) || ' phiếu');
  return nid;
end $$;

-- kế toán Đã nhận → app_hh_month_pay chỉ còn chạy qua đường Quỹ kho
do $$ declare d text; cu text := $v$  if not exists (select 1 from public.hh_month_closes where month = p_month) then raise exception 'Chốt tháng trước rồi mới ghi thanh toán.'; end if;$v$; begin
  d := pg_get_functiondef('public.app_hh_month_pay(text,bigint,bigint,text,text)'::regprocedure);
  if position('tệp 292' in d) > 0 then return; end if;
  if position(cu in d) = 0 then raise exception '292: không thấy đoạn cần vá trong app_hh_month_pay.'; end if;
  execute replace(d, cu, $v$  if coalesce(current_setting('app.kho_quy', true), '') <> '1' then raise exception 'Trả kho ở Hàng hoá › thẻ Thanh toán kho (chọn phiếu).'; end if;   -- tệp 292$v$);
end $$;
do $$ declare d text; a1 text := $v$  for t in select * from public.kho_quy_tra where kho_id = k.id order by month, branch_id loop$v$;
                      a2 text := $v$  update public.kho_quy set trang_thai = 'xong'$v$; begin
  d := pg_get_functiondef('public.app_kho_nhan(bigint)'::regprocedure);
  if position('tệp 292' in d) > 0 then return; end if;
  if position(a1 in d) = 0 or position(a2 in d) = 0 then raise exception '292: không thấy đoạn cần vá trong app_kho_nhan.'; end if;
  d := replace(d, a1, $v$  perform set_config('app.kho_quy', '1', true);   -- tệp 292
$v$ || a1);
  d := replace(d, a2, $v$  perform set_config('app.kho_quy', '', true);
$v$ || a2);
  execute d;
end $$;

-- lịch sử phiếu khi lần trả được nhận / bị huỷ
create or replace function public.app__hh_tt_ev() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.huy_at is null and new.huy_at is not null then
    perform public.app__gh_ev(p.invoice_id, 'tt_huy', jsonb_build_object('kho_id', new.id, 'ly_do', new.huy_ly_do)) from public.kho_quy_phieu p where p.kho_id = new.id;
  elsif old.trang_thai is distinct from 'xong' and new.trang_thai = 'xong' then
    perform public.app__gh_ev(p.invoice_id, 'tt_xong', jsonb_build_object('kho_id', new.id)) from public.kho_quy_phieu p where p.kho_id = new.id;
  end if;
  return null;
end $$;
drop trigger if exists hh_tt_ev on public.kho_quy;
create trigger hh_tt_ev after update on public.kho_quy for each row execute function public.app__hh_tt_ev();

-- ---------------------------------------------------------------- 6. bù trừ theo phiếu LHP đã tích
create or replace function public.app__kho_bu_toi_da() returns bigint language sql stable security definer set search_path to 'public' as $$
  select greatest(public.app__kho_no_lhp(), 0)::bigint $$;

create or replace function public.app_kho_bu_tru(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; lhp bigint := public.app__kho_lhp(); ids bigint[]; tot bigint; nid bigint; d text; q record; pid bigint; nl bigint;
begin
  perform public.app__xac_nhan(p);
  a := public.app__kho_need(array['chu', 'kt']);
  perform pg_advisory_xact_lock(hashtext('kho_quy'));
  d := public.app__kho_ngay(coalesce(nullif(p ->> 'ngay', ''), to_char(public.vn_now(), 'YYYY-MM-DD')), null);
  ids := public.app__hh_tt_ids(p);
  if exists (select 1 from public.delivery_invoices i where i.id = any(ids) and i.branch_id is distinct from lhp) then
    raise exception 'Bù trừ chỉ dùng cho phiếu của %.', (select coalesce(b.display_code, b.code) from public.branches b where b.id = lhp); end if;
  tot := public.app__hh_tt_kiem(ids, p ->> 'tong');
  nl := public.app__kho_no_lhp();
  if tot > nl then raise exception 'Bù trừ nhiều nhất % (số kho đang nợ %) — bỏ bớt phiếu đã tích.', public.app__vnd(greatest(nl, 0)), (select coalesce(b.display_code, b.code) from public.branches b where b.id = lhp); end if;
  insert into public.kho_quy(loai, ngay, so_tien, noi_dung, branch_id, created_by)
  values ('bu_tru', d, tot, coalesce(nullif(trim(coalesce(p ->> 'noi_dung', '')), ''), 'Bù trừ ' || cardinality(ids) || ' phiếu'), lhp, a.id) returning id into nid;
  for q in select left(i.work_date, 7) m, sum(i.total)::bigint s from public.delivery_invoices i where i.id = any(ids) group by 1 order by 1 loop
    insert into public.hh_month_payments(month, branch_id, amount, how, note, created_by) values (q.m, lhp, q.s, 'Bù trừ', 'Bù trừ Quỹ kho #' || nid, a.id) returning id into pid;
    insert into public.hh_month_log(month, kind, branch_id, amount, note, created_by) values (q.m, 'tra', lhp, q.s, 'Bù trừ Quỹ kho', a.id);
    insert into public.kho_quy_tra(kho_id, branch_id, month, amount, payment_id) values (nid, lhp, q.m, q.s, pid);
  end loop;
  insert into public.kho_quy_phieu(kho_id, invoice_id, amount) select nid, i.id, i.total from public.delivery_invoices i where i.id = any(ids);
  perform public.app__gh_ev(i.id, 'tt_tra', jsonb_build_object('kho_id', nid, 'so_tien', i.total, 'bu_tru', true)) from public.delivery_invoices i where i.id = any(ids);
  perform public.app_log('kho_quy_bu_tru', 'id=' || nid || ' ' || tot || ' · ' || cardinality(ids) || ' phiếu');
  return nid;
end $$;

-- ---------------------------------------------------------------- 7. bỏ chốt tháng hàng hoá
create or replace function public.app__kho_quan_no() returns table(branch_id bigint, month text, tong bigint, da bigint, cho bigint, chot boolean) language sql stable security definer set search_path to 'public' as $$
  with h as (select i.branch_id, left(i.work_date, 7) m, sum(i.total)::bigint t from public.delivery_invoices i where i.doc_no is not null group by 1, 2)
  select h.branch_id, h.m, coalesce(h.t, 0), coalesce((select sum(p.amount) from public.hh_month_payments p where p.branch_id = h.branch_id and p.month = h.m and p.huy_at is null), 0)::bigint,
         coalesce((select sum(t.amount) from public.kho_quy_tra t join public.kho_quy k on k.id = t.kho_id where t.branch_id = h.branch_id and t.month = h.m and k.trang_thai = 'cho_nhan' and k.huy_at is null), 0)::bigint,
         true   -- tệp 292: không còn chốt tháng hàng hoá, trả theo phiếu
    from h $$;
create or replace function public.app_hh_month_lock(p_month text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin raise exception 'Đã bỏ chốt tháng hàng hoá — trả kho theo từng phiếu ở thẻ Thanh toán kho.'; end $$;
create or replace function public.app_hh_month_reopen(p_month text, p_reason text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin raise exception 'Đã bỏ chốt tháng hàng hoá — trả kho theo từng phiếu ở thẻ Thanh toán kho.'; end $$;
create or replace function public.app_hh_month_pay_fix(p_id bigint, p_amount bigint, p_how text, p_reason text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin raise exception 'Đã bỏ chốt tháng hàng hoá — huỷ lần trả ở trang Quỹ kho.'; end $$;

-- ---------------------------------------------------------------- 8. kế toán xoá phiếu cũ tải nhầm
create or replace function public.app_hh_cu_xoa(p_id bigint, p_reason text) returns void language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; i public.delivery_invoices; rs text := nullif(trim(coalesce(p_reason, '')), '');
begin
  a := public.app__need('ke_toan');
  select * into i from public.delivery_invoices where id = p_id for update;
  if i.id is null or i.cu_at is null then raise exception 'Chỉ xoá được phiếu cũ (nhập bù) ở đây.'; end if;
  if rs is null then raise exception 'Ghi lý do xoá.'; end if;
  if public.app__hh_tra(p_id) is not null then raise exception 'Phiếu % đã nằm trong lần trả kho — Chủ huỷ lần trả ở Quỹ kho trước.', i.doc_no; end if;
  if exists (select 1 from public.hh_ticks t where t.invoice_id = p_id) then raise exception 'Chủ đã tích phiếu % để trả kho — Chủ bỏ tích trước.', i.doc_no; end if;
  perform public.app__gh_fin_need(i.branch_id, i.work_date);
  perform set_config('app.gh_trong', '1', true); perform set_config('app.gh_kt', '1', true);
  update public.delivery_invoices set kt_at = null, kt_by = null where id = p_id;
  delete from public.delivery_invoices where id = p_id;
  perform set_config('app.gh_trong', '', true); perform set_config('app.gh_kt', '', true);
  perform public.app_log('hang_hoa_xoa_phieu_cu', 'id=' || p_id || ' ' || i.doc_no || ' ' || coalesce(i.total, 0) || ' · ' || rs);
end $$;

-- ---------------------------------------------------------------- quyền gọi
revoke all on function public.app__hh_tra(bigint), public.app__hh_tt_ly_do(public.delivery_invoices), public.app__hh_cu_mark(bigint, bigint), public.app__hh_tt_khoa(),
  public.app__hh_tt_ids(jsonb), public.app__hh_tt_kiem(bigint[], text), public.app__hh_tt_quan(bigint[]), public.app__hh_tt_ev() from public, anon, authenticated;
revoke all on function public.app_hh_tick(bigint[], boolean), public.app_hh_tt(text, bigint), public.app_hh_cu_xoa(bigint, text) from public, anon;
grant execute on function public.app_hh_tick(bigint[], boolean), public.app_hh_tt(text, bigint), public.app_hh_cu_xoa(bigint, text) to authenticated;

-- Chốt tháng tài chính: bỏ việc "Chốt tháng hàng hoá" (không còn chốt tháng hàng hoá — trả kho theo từng phiếu)
do $$ declare d text; a1 text := $v$  xem := xem || jsonb_build_array((public.app__tien_viec('hh_chot', 'Chốt tháng hàng hoá', case when exists (select 1 from public.hh_month_closes c where c.month = p_month) then 0 else 1 end,
          'Đã chốt tháng hàng hoá', 'Chưa chốt tháng hàng hoá (Chủ / kế toán bấm ở Hàng hoá, một lần cho mọi quán)') -> 0) || jsonb_build_object('ai', 'kt'));
$v$;
begin
  d := pg_get_functiondef('public.app__tien_dk(bigint,text)'::regprocedure);
  if position('tệp 292: bỏ việc Chốt tháng hàng hoá' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 then raise exception '292: app__tien_dk đổi khác dự kiến (hh_chot)'; end if;
  execute replace(d, a1, $v$  -- tệp 292: bỏ việc Chốt tháng hàng hoá (anh Tiến 08/12: trả kho theo từng phiếu)
$v$);
end $$;

insert into public.app_migrations(file) values ('292_thanh_toan_kho_theo_phieu.sql') on conflict (file) do nothing;
