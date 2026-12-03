-- Tệp 281 — Luật chốt tiền (tiếp đợt 3): ở Chốt tháng sửa thẳng MỌI loại thu chi của tháng (anh Tiến chọn 03/12/2026):
--   khoản của ca đã Hoàn thành: đổi thành nợ / luân chuyển, thêm khoản mới, thêm thu nợ, sửa / xoá nợ – thu nợ – luân chuyển của ca,
--   sửa / xoá / đổi loại phiếu chi chuyển khoản cũ; khoản ngoài ca: đổi thành nợ / luân chuyển.
-- VÙNG KHOÁ 1 (đã báo anh trong chat 03/12). Cách làm như tệp 279: hàm bọc kiểm quyền + lý do, đặt cờ app.sua_thang, gọi lại lệnh của bước ② đối soát ca,
-- phần chênh của ca tự ghi dòng bù, ca GIỮ dấu Hoàn thành. Các lệnh bước ② chỉ bỏ chặn "ca đã Hoàn thành" KHI CÓ CỜ — đường thường y nguyên.
-- Phần "mở cửa có cờ" chép từ định nghĩa đang chạy (pg_get_functiondef 03/12/2026), chỉ thêm "and not public.app__sua_thang()".
-- Chạy lại nhiều lần không sao.

-- ===== app__stc_ds_need (tệp 279 → 281): có cờ sửa thẳng thì để hàm bọc kiểm Chốt tiền =====
create or replace function public.app__stc_ds_need(p_report bigint, p_open boolean) returns public.shift_reports
 language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); r public.shift_reports;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if r.status <> 'hoan_thanh' then raise exception 'Nhân viên chưa gửi phiếu ca này.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or not coalesce(public.app__ca_auto_ok(a, r.branch_id), false) then
    raise exception 'Chỉ Chủ, Quản lý tổng hoặc quản lý đối soát của cơ sở này đối soát tiền được.';
  end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;
  if public.app__tien_locked(r.branch_id, r.work_date) and not public.app__sua_thang() then   -- tệp 274: tháng đã Chốt tiền (tệp 281: sửa thẳng ở Chốt tháng — hàm bọc tự kiểm, Chủ được sửa)
    raise exception 'Tháng % đã CHỐT TIỀN — quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.', to_char(r.work_date::date, 'MM/YYYY');
  end if;
  if p_open and public.app__sua_thang() then null;   -- tệp 279: sửa thẳng ở Chốt tháng — không cần Mở lại, ca giữ dấu Hoàn thành
  elsif p_open and public.app__ds_moi() then   -- tệp 173: luật mới (trang đối soát ca mới) — sửa tự do tới khi Hoàn thành
    if exists (select 1 from public.stc_ca_done where report_id = p_report) then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
  elsif p_open and coalesce((public.app__stc_ds_state(p_report) ->> 'done')::boolean, false) then
    raise exception 'Ca đã chốt tiền — bấm "Mở lại chốt" trước khi sửa.';
  end if;
  return r;
end $f$;

-- ===== app__stc_ca_debt_gate: nợ trong ca — ca đã Hoàn thành vẫn sửa được khi sửa thẳng ở Chốt tháng =====
CREATE OR REPLACE FUNCTION public.app__stc_ca_debt_gate(p_report bigint)
 RETURNS shift_reports
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports;
begin
  r := public.app__stc_ds_need(p_report, false);
  perform 1 from public.shift_reports where id = p_report for update;
  if exists (select 1 from public.stc_ca_done where report_id = p_report) and not public.app__sua_thang() then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
  if public.app__stc_final(p_report) then raise exception 'Ca đã 🔒 Chốt — không sửa được.'; end if;
  return r;
end $function$;

-- ===== app_stc_move_exchange: như trên =====
CREATE OR REPLACE FUNCTION public.app_stc_move_exchange(p_report bigint, p_mkey text, p_reason text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; m record; d jsonb; mv jsonb; n int; rs text := public.app__stc_reason(p_reason);
        k text := gen_random_uuid()::text; other text; nmv jsonb; snap_old jsonb;
begin
  select * into r from public.shift_reports where id = p_report for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  a := public.app__stc_need(r.branch_id);
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT nên không sửa được.'; end if;
  if not public.app__ds_moi()   -- tệp 173: luật mới — không cần đã xác nhận Fabi (ca đã Hoàn thành vẫn chặn ở dưới)
     and not (exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'tien_mat')
          and exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'chuyen_khoan')) then
    raise exception 'Ca chưa xác nhận Fabi — xác nhận ở trang đối soát của ca (tab ② Phần tiền) trước rồi mới đổi khoản.';
  end if;
  if exists (select 1 from public.stc_ca_done dn where dn.report_id = p_report) and not public.app__sua_thang() then
    raise exception 'Ca đã hoàn thành đối soát — Mở lại ở tab ③ Hoàn thành của trang đối soát ca mới đổi được.';
  end if;
  insert into public.shift_report_recon(report_id, data, updated_by) values (p_report, public.app__recon_snapshot(p_report), a.id) on conflict (report_id) do nothing;
  select data into d from public.shift_report_recon where report_id = p_report for update;
  n := jsonb_array_length(coalesce(d -> 'moves', '[]'));
  select * into m from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey;
  if m.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi làm lại.'; end if;
  if m.auto is not null or m.ord > n then raise exception 'Khoản tự động (chi lương / khách mượn / đã là luân chuyển) — không đổi được.'; end if;
  mv := d -> 'moves' -> (m.ord - 1)::int;
  if mv ->> 'kind' is distinct from m.pay or (mv ->> 'amount')::bigint is distinct from m.amount then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi làm lại.'; end if;
  if nullif(mv ->> 'exchange_key', '') is not null then raise exception 'Khoản này đã là Luân chuyển TM – CK.'; end if;
  if m.pay not in ('tien_mat', 'chuyen_khoan') or coalesce(m.amount, 0) = 0 then raise exception 'Khoản này không đổi được.'; end if;
  if public.app__tc_move_ka(p_report, p_mkey) then raise exception 'Khoản này đã chuyển trừ lương — bỏ chuyển trước khi đổi.'; end if;
  if exists (select 1 from public.branch_loans l where l.report_id = p_report and l.mkey = p_mkey)
     or exists (select 1 from public.shift_debts x where x.mv_report = p_report and x.mv_key = p_mkey) then
    raise exception 'Khoản này đã thành nợ / cho vay — sửa ở Công nợ.';
  end if;
  other := case when m.pay = 'tien_mat' then 'chuyen_khoan' else 'tien_mat' end;
  nmv := jsonb_build_object('kind', other, 'amount', -m.amount, 'note', coalesce(mv ->> 'note', ''), 'exchange_key', k);
  d := jsonb_set(d, array['moves', (m.ord - 1)::text], mv || jsonb_build_object('exchange_key', k));
  d := jsonb_set(d, '{moves}', (d -> 'moves') || jsonb_build_array(nmv));
  perform public.app__ca_validate_exchanges(d -> 'moves');
  update public.shift_report_recon set data = d, updated_by = a.id, updated_at = public.vn_now_text() where report_id = p_report;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (p_report, 'sua', 'moves', mv, jsonb_build_array(mv || jsonb_build_object('exchange_key', k), nmv), 'Sổ thu chi: đổi thành Luân chuyển TM – CK · ' || rs, a.id);
  delete from public.fin_move_cats where report_id = p_report and mkey = p_mkey;   -- bỏ nhóm chi phí cũ
  perform public.app__ca_exchange_cats(p_report, a.id);                                -- 2 vế: Không tính, đã đối soát
  snap_old := jsonb_build_object('date', r.work_date, 'ca_id', r.id, 'book', case when m.amount < 0 then 'chi' else 'thu' end,
    'pm', case when m.pay = 'chuyen_khoan' then 'ck' else 'tm' end, 'col', case when m.amount < 0 then 'chi' else 'khac' end, 'amount', abs(m.amount), 'title', m.note);
  perform public.app__stc_log(r.branch_id, 'move', 'm:' || p_report || ':' || p_mkey, 'luan_chuyen', snap_old,
    snap_old || jsonb_build_object('col', 'lc', 'exchange_key', k, 'pm2', case when other = 'chuyen_khoan' then 'ck' else 'tm' end), rs);
  perform public.app_log('stc_doi_luan_chuyen', 'report=' || p_report || ' ' || m.pay || ' ' || m.amount);
  return k;
end $function$;

-- ===== app_stc_move_exchange_delete: như trên =====
CREATE OR REPLACE FUNCTION public.app_stc_move_exchange_delete(p_report bigint, p_mkey text, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; m record; x record; y record; d jsonb; mv jsonb; nm jsonb; pair jsonb; n int;
        rs text := public.app__stc_reason(p_reason); k text; h text; num int;
begin
  select * into r from public.shift_reports where id = p_report for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  a := public.app__stc_need(r.branch_id);
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT nên không sửa được.'; end if;
  if not public.app__ds_moi()   -- tệp 173: luật mới — không cần đã xác nhận Fabi (ca đã Hoàn thành vẫn chặn ở dưới)
     and not (exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'tien_mat')
          and exists (select 1 from public.shift_report_results s where s.report_id = p_report and s.item = 'chuyen_khoan')) then
    raise exception 'Ca chưa xác nhận Fabi — xác nhận ở bước ② Tiền của trang đối soát ca trước rồi mới xoá phiếu luân chuyển.';
  end if;
  if exists (select 1 from public.stc_ca_done dn where dn.report_id = p_report) and not public.app__sua_thang() then
    raise exception 'Ca đã hoàn thành đối soát — Mở lại ở tab ③ Hoàn thành mới xoá được.';
  end if;
  insert into public.shift_report_recon(report_id, data, updated_by) values (p_report, public.app__recon_snapshot(p_report), a.id) on conflict (report_id) do nothing;
  select data into d from public.shift_report_recon where report_id = p_report for update;
  n := jsonb_array_length(coalesce(d -> 'moves', '[]'));
  select * into m from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey;
  if m.report_id is null then raise exception 'Phiếu này vừa thay đổi. Tải lại trang rồi làm lại.'; end if;
  if m.auto is distinct from 'doi_tien' or m.ord > n then raise exception 'Khoản này không phải phiếu Luân chuyển TM – CK của ca.'; end if;
  mv := d -> 'moves' -> (m.ord - 1)::int;
  k := nullif(mv ->> 'exchange_key', '');
  if k is null or mv ->> 'kind' is distinct from m.pay or (mv ->> 'amount')::bigint is distinct from m.amount then
    raise exception 'Phiếu này vừa thay đổi. Tải lại trang rồi làm lại.';
  end if;

  -- hai vế của phiếu: bỏ nhóm chi phí, dồn số các khoản giống hệt đứng sau, ghi lịch sử Sổ thu chi (hiện gạch ngang)
  for x in select t.mkey, t.pay, t.amount, t.note from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t
            where t.report_id = p_report and t.ord <= n and d -> 'moves' -> (t.ord - 1)::int ->> 'exchange_key' = k order by t.ord
  loop
    h := split_part(x.mkey, '#', 1); num := split_part(x.mkey, '#', 2)::int;
    delete from public.fin_move_cats where report_id = p_report and mkey = x.mkey;
    for y in select fc.mkey from public.fin_move_cats fc where fc.report_id = p_report and fc.mkey like h || '#%' and split_part(fc.mkey, '#', 2)::int > num
              order by split_part(fc.mkey, '#', 2)::int
    loop
      update public.fin_move_cats set mkey = h || '#' || (split_part(y.mkey, '#', 2)::int - 1) where report_id = p_report and mkey = y.mkey;
    end loop;
    perform public.app__stc_log(r.branch_id, 'move', 'm:' || p_report || ':' || x.mkey, 'xoa',
      jsonb_build_object('date', r.work_date, 'ca_id', r.id, 'book', case when x.amount < 0 then 'chi' else 'thu' end,
        'pm', case when x.pay = 'chuyen_khoan' then 'ck' else 'tm' end, 'col', 'lc', 'amount', abs(x.amount), 'title', x.note, 'exchange_key', k), null, rs);
  end loop;

  select coalesce(jsonb_agg(t.v order by t.ord) filter (where t.v ->> 'exchange_key' is distinct from k), '[]'::jsonb),
         jsonb_agg(t.v order by t.ord) filter (where t.v ->> 'exchange_key' = k)
    into nm, pair from jsonb_array_elements(d -> 'moves') with ordinality t(v, ord);
  d := jsonb_set(d, '{moves}', nm);
  perform public.app__ca_validate_exchanges(nm);
  update public.shift_report_recon set data = d, updated_by = a.id, updated_at = public.vn_now_text() where report_id = p_report;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (p_report, 'xoa', 'moves', pair, null, 'Sổ thu chi: xoá Luân chuyển TM – CK · ' || rs, a.id);
  perform public.app__ca_exchange_cats(p_report, a.id);   -- phiếu luân chuyển còn lại: vẫn "Không tính", đã đối soát
  perform public.app_log('stc_xoa_luan_chuyen', 'report=' || p_report || ' ' || m.pay || ' ' || m.amount);
end $function$;

-- ===== app_ca_recon_debt_collect: thu nợ trong ca — như trên =====
CREATE OR REPLACE FUNCTION public.app_ca_recon_debt_collect(p_report bigint, p_debt bigint, p_kind text, p_amount bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; d public.shift_debts; o public.shift_reports; v_item text;
begin
  perform public.app__need('doi_soat'); perform public.app__cs_phieu(p_report);
  perform public.app__ca_gap_mark(p_report);
  a := public.app_account();
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  if r.status <> 'hoan_thanh' then raise exception 'Nhân viên chưa gửi phiếu này.'; end if;
  -- bước 119: ca đã hoàn thành vẫn sửa được (Sửa thẳng); app__ca_direct_guard chặn nếu làm đổi số lệch đã duyệt
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Ghi lý do (vd: khách trả nhưng nhân viên không biết).'; end if;
  if coalesce(p_kind, '') not in ('tien_mat', 'chuyen_khoan') then raise exception 'Chọn khách trả bằng tiền mặt hay chuyển khoản.'; end if;
  v_item := p_kind;
  if public.app__ds_moi() then   -- tệp 173: luật mới — mục tiền đã xác nhận vẫn ghi được; ca đã Hoàn thành / đã xử lý lệch thì chặn
    if exists (select 1 from public.stc_ca_done where report_id = p_report) and not public.app__sua_thang() then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
    perform public.app__ds2_no_gap(p_report);
  elsif exists (select 1 from public.shift_report_results x where x.report_id = p_report and x.item = v_item)
     or exists (select 1 from public.shift_report_checks x where x.report_id = p_report and x.item = v_item) then
    raise exception 'Mục % đã đối soát — bấm Sửa ở mục đó để mở lại trước.', case when v_item = 'tien_mat' then 'Tiền mặt' else 'Chuyển khoản' end;
  end if;
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null or d.closed_at is not null then raise exception 'Khoản nợ này đã được thu hoặc không còn.'; end if;
  if d.branch_id <> r.branch_id then raise exception 'Khoản nợ không thuộc cơ sở của ca này.'; end if;
  if coalesce(d.report_id, 0) = p_report then raise exception 'Đây là nợ phát sinh trong chính ca này.'; end if;
  if d.report_id is not null then
    select * into o from public.shift_reports where id = d.report_id;
    if (o.work_date, array_position(public.app__shifts(), o.shift)) >= (r.work_date, array_position(public.app__shifts(), r.shift)) then
      raise exception 'Khoản nợ ghi ở ca sau ca này.';
    end if;
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Nhập số tiền khách trả lớn hơn 0.'; end if;
  if p_amount > d.amount then raise exception 'Khách trả nhiều hơn số nợ (%).', public.app__vnd(d.amount); end if;
  if p_amount < d.amount then   -- trả một phần: phần còn lại thành khoản nợ riêng
    insert into public.shift_debts(branch_id, report_id, table_name, amount, note, phone, created_by, created_at, kind, split_from, gap_report, gap_item, family, from_loan, fund_out)
    values (d.branch_id, d.report_id, d.table_name, d.amount - p_amount, d.note, d.phone, d.created_by, d.created_at, d.kind, d.id, d.gap_report, d.gap_item, d.family, d.from_loan, d.fund_out);
    update public.shift_debts set amount = p_amount where id = d.id;
  end if;
  update public.shift_debts set closed_at = public.vn_now_text(), closed_by = a.id, closed_report_id = p_report, collect_kind = p_kind,
         close_note = 'Quản lý ghi khi đối soát: ' || trim(p_reason)
   where id = p_debt;
  perform public.app_log('doi_soat_thu_no', 'report=' || p_report || ' debt=' || p_debt || ' ' || p_kind || ' ' || p_amount || ' · ' || trim(p_reason));
  perform public.app__ca_direct_guard(p_report);
end $function$;

-- ===== app_ca_recon_debt_uncollect (bản 1): như trên =====
CREATE OR REPLACE FUNCTION public.app_ca_recon_debt_uncollect(p_report bigint, p_debt bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; d public.shift_debts; rest public.shift_debts;
begin
  perform public.app__need('doi_soat'); perform public.app__cs_phieu(p_report);
  perform public.app__ca_gap_mark(p_report);
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  -- bước 119: ca đã hoàn thành vẫn sửa được (Sửa thẳng); app__ca_direct_guard chặn nếu làm đổi số lệch đã duyệt
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;
  select * into d from public.shift_debts where id = p_debt for update;
  if d.id is null or d.closed_report_id is distinct from p_report or coalesce(d.close_note, '') not like 'Quản lý ghi khi đối soát:%' then
    raise exception 'Chỉ bỏ được khoản quản lý ghi khi đối soát ca này.';
  end if;
  if public.app__ds_moi() then   -- tệp 173: luật mới
    if exists (select 1 from public.stc_ca_done where report_id = p_report) and not public.app__sua_thang() then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
    perform public.app__ds2_no_gap(p_report);
  elsif exists (select 1 from public.shift_report_results x where x.report_id = p_report and x.item = d.collect_kind)
     or exists (select 1 from public.shift_report_checks x where x.report_id = p_report and x.item = d.collect_kind) then
    raise exception 'Mục % đã đối soát — bấm Sửa ở mục đó để mở lại trước.', case when d.collect_kind = 'tien_mat' then 'Tiền mặt' else 'Chuyển khoản' end;
  end if;
  -- trả một phần trước đó: gộp lại phần còn nợ (chưa ai thu)
  select * into rest from public.shift_debts where split_from = d.id and closed_at is null order by id limit 1;
  if rest.id is not null then
    update public.shift_debts set amount = d.amount + rest.amount where id = d.id;
    delete from public.shift_debts where id = rest.id;
  end if;
  update public.shift_debts set closed_at = null, closed_by = null, closed_report_id = null, collect_kind = null, close_note = null where id = p_debt;
  perform public.app_log('doi_soat_bo_thu_no', 'report=' || p_report || ' debt=' || p_debt);
  perform public.app__ca_direct_guard(p_report);
end $function$;

-- ===== app_ca_recon_debt_uncollect (bản 2): như trên =====
CREATE OR REPLACE FUNCTION public.app_ca_recon_debt_uncollect(p_report bigint, p_debt bigint, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; d public.shift_debts; rest public.shift_debts; why text:=trim(coalesce(p_reason,''));
begin
  perform public.app__need('doi_soat'); perform public.app__cs_phieu(p_report);
  perform public.app__ca_gap_mark(p_report);
  select * into r from public.shift_reports where id=p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  -- bước 119: ca đã hoàn thành vẫn sửa được (Sửa thẳng); app__ca_direct_guard chặn nếu làm đổi số lệch đã duyệt
  if public.app__fin_locked(r.branch_id,r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;
  if why='' then raise exception 'Ghi lý do sửa hoặc xoá khoản khách trả.'; end if;
  select * into d from public.shift_debts where id=p_debt for update;
  if d.id is null or d.closed_report_id is distinct from p_report then raise exception 'Khoản khách trả không thuộc ca này.'; end if;
  if public.app__ds_moi() then   -- tệp 173: luật mới
    if exists (select 1 from public.stc_ca_done where report_id = p_report) and not public.app__sua_thang() then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
    perform public.app__ds2_no_gap(p_report);
  elsif exists(select 1 from public.shift_report_results x where x.report_id=p_report and x.item=d.collect_kind)
     or exists(select 1 from public.shift_report_checks x where x.report_id=p_report and x.item=d.collect_kind) then
    raise exception 'Mục % đã đối soát — bấm Sửa ở mục đó để mở lại trước.',case when d.collect_kind='tien_mat' then 'Tiền mặt' else 'Chuyển khoản' end;
  end if;
  select * into rest from public.shift_debts where split_from=d.id and closed_at is null order by id limit 1;
  if rest.id is not null then
    update public.shift_debts set amount=d.amount+rest.amount where id=d.id;
    delete from public.shift_debts where id=rest.id;
  end if;
  update public.shift_debts set closed_at=null,closed_by=null,closed_report_id=null,collect_kind=null,close_note=null where id=p_debt;
  perform public.app_log('doi_soat_bo_thu_no','report='||p_report||' debt='||p_debt||' · '||why);
  perform public.app__ca_direct_guard(p_report);
end $function$;

-- ===== app_ca_bank_out_delete: phiếu chi chuyển khoản cũ — như trên =====
CREATE OR REPLACE FUNCTION public.app_ca_bank_out_delete(p_out bigint, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; o public.shift_bank_outs; r public.shift_reports; rs text := nullif(trim(coalesce(p_reason, '')), ''); rid bigint;
begin
  a := public.app__need(null);
  select report_id into rid from public.shift_bank_outs where id = p_out;
  select * into r from public.shift_reports where id = rid for update;
  select * into o from public.shift_bank_outs where id = p_out for update;
  if o.id is null then raise exception 'Không tìm thấy phiếu chi (có thể đã bị xoá).'; end if;
  if not public.app__bank_out_xoa(r.branch_id) then raise exception 'Chỉ Chủ, Quản lý tổng, Kế toán, Quản lý được giao cơ sở này xoá phiếu chi ở đây.'; end if;
  if rs is null then raise exception 'Ghi lý do xoá phiếu chi.'; end if;
  if (r.recon_status = 'hoan_thanh' or exists (select 1 from public.stc_ca_done d where d.report_id = r.id)) and not public.app__sua_thang() then raise exception 'Ca đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại" ở trang đối soát ca rồi mới xoá phiếu chi.'; end if;
  if o.fund_withdrawal_id is not null and exists (select 1 from public.fund_withdrawals w where w.id = o.fund_withdrawal_id and w.status = 'da_nhan') then
    raise exception 'Chủ đã xác nhận phiếu rút này nên không xoá được.'; end if;
  if o.loan_id is not null and exists (select 1 from public.branch_loan_payments y where y.loan_id = o.loan_id) then
    raise exception 'Phiếu chi này đã đổi thành cho vay và người vay đã trả nợ — xoá các lần trả trước.'; end if;
  if o.loan_id is not null then   -- pckcu_278: phiếu đã thành cho vay → Nợ Kho tổng ngoài ca (tệp 83)
    perform set_config('app.ds_moi', '1', true);
    perform public.app__stc_ds_need(o.report_id, true);   -- quyền đối soát ca, ca chưa Hoàn thành, tháng chưa chốt / chưa Chốt tiền
    if coalesce((public.app__pck_no(o.loan_id) ->> 'tra')::boolean, false) then
      raise exception 'Phiếu chi này đã thành Nợ Kho tổng ngoài ca và khoản nợ đó đã được trả (một phần hoặc đủ) hoặc đã gắn chỗ khác — Huỷ thu khoản nợ ở Công nợ trước rồi mới xoá / sửa phiếu.'; end if;
  end if;
  insert into public.shift_recon_log(report_id, action, field, before, reason, by_account)
  values (o.report_id, 'xoa_phieu_chi', 'bank_transfers_out', to_jsonb(o) || jsonb_build_object('khoan', (select to_jsonb(e) from public.fin_entries e where e.id = o.fin_entry_id), 'phieu_rut', (select to_jsonb(w) from public.fund_withdrawals w where w.id = o.fund_withdrawal_id),
      'cho_vay', (select to_jsonb(l) from public.branch_loans l where l.id = o.loan_id),
      'no_ngoai_ca', (select jsonb_agg(to_jsonb(x) order by x.id) from public.shift_debts x where x.id in (select (j #>> '{}')::bigint from jsonb_array_elements(public.app__pck_no(o.loan_id) -> 'ids') j))),
    'Xoá phiếu chi ' || public.app__vnd(o.amount) || ': ' || coalesce(o.note, '') || case when o.loan_id is not null then ' (gỡ cả Nợ Kho tổng ngoài ca đi kèm)' else '' end || ' · lý do: ' || rs, a.id);
  perform set_config('app.bank_out', '1', true);
  delete from public.fin_entries where id = o.fin_entry_id;
  if o.loan_id is not null then   -- pckcu_278: gỡ cả Nợ ngoài ca sinh từ khoản cho vay, không để nợ lẻ
    update public.shift_bank_outs set loan_id = null where id = o.id;
    delete from public.shift_debts where id in (select (j #>> '{}')::bigint from jsonb_array_elements(public.app__pck_no(o.loan_id) -> 'ids') j);
    delete from public.branch_loans where id = o.loan_id;
  end if;
  delete from public.fund_withdrawals where id = o.fund_withdrawal_id;
  perform set_config('app.bank_out', '', true);
  delete from public.shift_bank_outs where id = p_out;
  update public.bank_account_balances set transfers_out = greatest(coalesce(transfers_out, 0) - o.amount, 0), updated_by = a.id, updated_at = public.vn_now_text()
   where report_id = o.report_id and account_id = o.account_id;
  perform public.app_log('phieu_chi_ck_xoa', 'out=' || p_out || ' report=' || o.report_id || ' ' || o.amount || ' · ' || rs);
end $function$;

-- ===== app__ds2_no_gap: có cờ sửa thẳng thì không chặn (dòng bù lo phần chênh) =====
CREATE OR REPLACE FUNCTION public.app__ds2_no_gap(p_report bigint)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if public.app__sua_thang() then return; end if;   -- tệp 281: sửa thẳng ở Chốt tháng — phần chênh tự ghi dòng bù
  if exists (select 1 from public.shift_shortfalls s where s.report_id = p_report and s.item in ('tien_mat', 'chuyen_khoan') and s.status <> 'huy')
     or exists (select 1 from public.gap_decisions g where g.report_id = p_report and not coalesce(g.auto, false))
     or exists (select 1 from public.gap_matches m where (m.short_report = p_report or m.over_report = p_report) and m.status in ('da_duyet', 'cho_duyet')) then
    raise exception 'Ca đã xử lý chênh lệch (phiếu chênh lệch / trừ lương / ghép ca) — bấm Huỷ ở dòng Chênh lệch trước khi sửa số này.';
  end if;
end $function$;

-- ===== app__ca_direct_guard: như trên =====
CREATE OR REPLACE FUNCTION public.app__ca_direct_guard(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare g0 jsonb; m jsonb; it text; it2 text; was bigint; cur bigint; a public.accounts;
begin
  if public.app__sua_thang() then return; end if;   -- tệp 281: sửa thẳng ở Chốt tháng — giữ dấu soát, phần chênh thành dòng bù
  g0 := nullif(current_setting('app.gap0_' || p_id, true), '')::jsonb;
  if g0 is null then return; end if;
  m := public.app__ca_money(p_id);
  foreach it in array array['tien_mat', 'chuyen_khoan'] loop
    if not exists (select 1 from public.shift_report_results where report_id = p_id and item = it) then continue; end if;
    was := (g0 ->> it)::bigint; cur := (m ->> case it when 'tien_mat' then 'tm_left' else 'ck_left' end)::bigint;
    if cur is distinct from was then
      if public.app__ds_moi() then   -- tệp 199: trang mới — tự mở lại hai mục tiền thay vì chặn
        a := public.app_account();
        foreach it2 in array array['tien_mat', 'chuyen_khoan'] loop
          if exists (select 1 from public.shift_report_checks c where c.report_id = p_id and c.item = it2) then
            perform public.app__ca_item_reopen(p_id, it2, a.id,
              'Tự mở lại mục tiền: số lệch ' || case it when 'tien_mat' then 'tiền mặt' else 'chuyển khoản' end
              || ' đổi sau khi sửa (' || public.app__vnd(was) || ' → ' || public.app__vnd(cur) || ')');
          end if;
        end loop;
        return;
      end if;
      raise exception 'Số lệch % đã đổi (% → %). Bấm "Sửa phần tiền" → "Mở lại phần tiền" rồi duyệt lại.',
        case it when 'tien_mat' then 'tiền mặt' else 'chuyển khoản' end, public.app__vnd(was), public.app__vnd(cur);
    end if;
  end loop;
end $function$;

-- ===== Hàm bọc chung: sửa thẳng MỌI loại thu chi của một ca đã Hoàn thành đối soát, ở Chốt tháng =====
-- Cùng luật tệp 279: Chủ mọi lúc trước chốt tháng; quản lý (app__stc_can) khi tháng chưa Chốt tiền; ca phải đã Hoàn thành; lý do bắt buộc (trừ xem trước).
-- Gọi lại đúng lệnh của bước ② đối soát ca (không viết lại cách tính); phần chênh của ca tự ghi dòng bù (app__sua_thang_bu); ca GIỮ dấu Hoàn thành.
-- p_op: move · no_them · no_sua · no_xoa · mv_no · no_chi · mv_lc · lc_them · lc_xoa · thu_no · bo_thu_no · ck_doi · ck_xoa · bo_no_cu
create or replace function public.app_fin_ca_sua(p_report bigint, p_op text, p jsonb, p_reason text, p_xem boolean default false) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); r public.shift_reports; chu boolean; why text := nullif(trim(coalesce(p_reason, '')), ''); th text;
        cu jsonb; moi jsonb; bu jsonb; kq jsonb; res jsonb; mo record; dn public.shift_debts; op text := coalesce(p_op, '');
        mk text := nullif(p ->> 'mkey', ''); did bigint := case when (p ->> 'debt') ~ '^[0-9]+$' then (p ->> 'debt')::bigint end;
        oid_ bigint := case when (p ->> 'out') ~ '^[0-9]+$' then (p ->> 'out')::bigint end; amt bigint; t text;
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then raise exception 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'; end if;
  if op not in ('move', 'no_them', 'no_sua', 'no_xoa', 'mv_no', 'no_chi', 'mv_lc', 'lc_them', 'lc_xoa', 'thu_no', 'bo_thu_no', 'ck_doi', 'ck_xoa', 'bo_no_cu') then
    raise exception 'Thao tác không hợp lệ.'; end if;
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  chu := coalesce(a.system_role, '') = 'chu';
  if not chu and not coalesce(public.app__stc_can(r.branch_id), false) then raise exception 'Bạn không được sửa thu chi của cơ sở này.'; end if;
  th := to_char(r.work_date::date, 'MM/YYYY');
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % của cơ sở này đã CHỐT — Chủ mở lại chốt tháng (ghi lý do) rồi mới sửa.', th; end if;
  if not chu and exists (select 1 from public.fin_money_closes c where c.branch_id = r.branch_id and c.month = left(r.work_date, 7)) then
    raise exception 'Tháng % đã Chốt tiền — Mở lại Chốt tiền trước (nút "Mở lại Chốt tiền" ở Chốt tháng, ghi lý do) rồi mới sửa.', th;
  end if;
  if r.status <> 'hoan_thanh' or not exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
    raise exception 'Ca % % chưa Hoàn thành đối soát — sửa ở trang đối soát của ca.', r.shift, to_char(r.work_date::date, 'DD/MM');
  end if;
  if why is null and not coalesce(p_xem, false) then raise exception 'Ghi lý do sửa.'; end if;
  if op in ('ck_doi', 'ck_xoa') and not exists (select 1 from public.shift_bank_outs o where o.id = oid_ and o.report_id = r.id) then
    raise exception 'Không tìm thấy phiếu chi của ca này (có thể đã bị xoá). Tải lại trang.'; end if;
  cu := public.app__gap238_tien(r.id);
  perform set_config('app.sua_thang', '1', true);
  perform set_config('app.ds_moi', '1', true);
  perform set_config('app.sua_thang_ly_do', coalesce(why, 'xem trước'), true);
  begin
    -- ---- làm việc (cùng một khối cho xem trước và lưu thật) ----
    if op = 'move' then
      res := to_jsonb(public.app_stc_move_save(r.id, mk, p - 'mkey', coalesce(why, 'xem trước')));
    elsif op = 'no_them' then
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, null, p, coalesce(why, 'xem trước')));
    elsif op = 'no_sua' then
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, did, p - 'debt', coalesce(why, 'xem trước')));
    elsif op = 'no_xoa' then
      perform public.app_stc_ca_debt_delete(r.id, did, coalesce(why, 'xem trước'));
    elsif op = 'mv_no' then   -- khoản chi của ca → nợ trong ca cùng số, cùng hình thức (tiền mặt = nợ TM, chuyển khoản = nợ CK)
      select * into mo from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x where x.report_id = r.id and x.mkey = mk;
      if mo.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.'; end if;
      if coalesce(mo.amount, 0) >= 0 then raise exception 'Chỉ khoản chi mới đổi thành nợ được.'; end if;
      perform public.app_stc_move_save(r.id, mk, '{"delete": true}'::jsonb, coalesce(why, 'xem trước'));
      res := to_jsonb(public.app_stc_ca_debt_save(r.id, null, jsonb_build_object('kind', case when mo.pay = 'chuyen_khoan' then 'ck' else 'muon' end,
               'amount', (-mo.amount)::text, 'person_id', p ->> 'person_id', 'grp', p ->> 'grp', 'note', coalesce(nullif(btrim(coalesce(p ->> 'note', '')), ''), mo.note)),
               'Đổi khoản chi thành nợ: ' || coalesce(why, 'xem trước')));
    elsif op = 'no_chi' then   -- nợ trong ca → khoản chi của ca cùng số, cùng hình thức
      dn := public.app__stc_ca_debt_pick(r.id, did);
      perform public.app_stc_ca_debt_delete(r.id, did, coalesce(why, 'xem trước'));
      res := to_jsonb(public.app_stc_move_save(r.id, null, jsonb_build_object('kind', case when dn.kind = 'ck' then 'chuyen_khoan' else 'tien_mat' end, 'amount', -dn.amount,
               'note', coalesce(nullif(btrim(coalesce(p ->> 'note', '')), ''), nullif(dn.note, ''), 'Nợ ' || coalesce(dn.table_name, '')), 'category_id', nullif(p ->> 'category_id', '')),
               'Đổi nợ thành khoản chi: ' || coalesce(why, 'xem trước')));
    elsif op = 'mv_lc' then
      res := to_jsonb(public.app_stc_move_exchange(r.id, mk, coalesce(why, 'xem trước')));
    elsif op = 'lc_them' then
      amt := case when (p ->> 'amount') ~ '^[0-9]+$' then (p ->> 'amount')::bigint end;
      res := to_jsonb(public.app_stc_move_lc(r.id, p ->> 'out_kind', amt, p ->> 'note', coalesce(why, 'xem trước')));
    elsif op = 'lc_xoa' then
      perform public.app_stc_move_exchange_delete(r.id, mk, coalesce(why, 'xem trước'));
    elsif op = 'thu_no' then
      amt := case when (p ->> 'amount') ~ '^[0-9]+$' then (p ->> 'amount')::bigint end;
      perform public.app_ca_recon_debt_collect(r.id, did, p ->> 'kind', amt, coalesce(why, 'xem trước'));
    elsif op = 'bo_thu_no' then
      perform public.app_ca_recon_debt_uncollect(r.id, did, coalesce(why, 'xem trước'));
    elsif op = 'ck_doi' then
      res := public.app_ca_bank_out_doi(oid_, p - 'out', coalesce(why, 'xem trước'));
    elsif op = 'ck_xoa' then
      perform public.app_ca_bank_out_delete(oid_, coalesce(why, 'xem trước'));
    elsif op = 'bo_no_cu' then
      perform public.app_tc_move_undebt(r.id, mk);
    end if;
    perform set_config('app.ds_moi', '1', true);   -- lệnh con (vd app_ca_bank_out_doi) có thể đã tự bỏ cờ
    bu := public.app__sua_thang_bu(); moi := public.app__gap238_tien(r.id);
    kq := jsonb_build_object('xem', coalesce(p_xem, false), 'kq', res, 'lech_cu', cu, 'lech_moi', moi, 'bu', coalesce(bu, '[]'::jsonb));
    if coalesce(p_xem, false) then raise exception using errcode = 'ZX281', message = 'sua_thang_xem'; end if;
  exception when sqlstate 'ZX281' then null;
  end;
  if not coalesce(p_xem, false) then
    insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
    values (r.id, 'sua_thang_chot_thang', op, jsonb_build_object('lech', cu), jsonb_build_object('p', p, 'kq', res, 'lech', moi, 'bu', bu), 'Sửa thẳng ở Chốt tháng: ' || why, a.id);
    perform public.app__tien_kiem(r.branch_id, r.work_date, false, 'shift_report_recon', jsonb_build_object('ca', r.id, 'op', op, 'lech', cu),
      jsonb_build_object('ca', r.id, 'op', op, 'p', p, 'lech', moi, 'ly_do', why));
    perform public.app_log('sua_thang_chot_thang', 'report=' || r.id || ' ' || op || ' ' || left(p::text, 200));
  end if;
  perform set_config('app.sua_thang', '', true); perform set_config('app.sua_thang_ly_do', '', true); perform set_config('app.ds_moi', '', true);
  return kq;
end $f$;
revoke all on function public.app_fin_ca_sua(bigint, text, jsonb, text, boolean) from public, anon;
grant execute on function public.app_fin_ca_sua(bigint, text, jsonb, text, boolean) to authenticated;

-- tệp 279 giữ chữ ký, nay đi qua hàm bọc chung (một chỗ kiểm quyền / dòng bù / nhật ký)
create or replace function public.app_fin_ca_move_save(p_report bigint, p_mkey text, p jsonb, p_reason text, p_xem boolean default false) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare kq jsonb; oc public.fin_move_cats; nk text;
begin
  if p_mkey is not null then select * into oc from public.fin_move_cats f where f.report_id = p_report and f.mkey = p_mkey; end if;
  kq := public.app_fin_ca_sua(p_report, 'move', coalesce(p, '{}'::jsonb) || jsonb_build_object('mkey', p_mkey), p_reason, p_xem);
  nk := kq ->> 'kq';
  -- khoản chi đang "Không tính" (có lý do, tệp 240 / 254): sửa mà không chọn nhóm thì giữ "Không tính" (như tệp 279)
  if not coalesce(p_xem, false) and nk is not null and oc.report_id is not null and oc.category_id is null and coalesce(oc.excluded, 0) = 1
     and nullif(p ->> 'category_id', '') is null and coalesce(nullif(p ->> 'amount', '')::bigint, -1) < 0 then
    update public.fin_move_cats set excluded = 1, checked = 1, checked_by = (public.app_account()).id, checked_at = public.vn_now_text(), ly_do = oc.ly_do where report_id = p_report and mkey = nk;
  end if;
  return kq || jsonb_build_object('mkey', nk);
end $f$;
revoke all on function public.app_fin_ca_move_save(bigint, text, jsonb, text, boolean) from public, anon;
grant execute on function public.app_fin_ca_move_save(bigint, text, jsonb, text, boolean) to authenticated;

-- ===== Khoản ngoài ca (thêm tay ở Chốt tháng / Sổ thu chi) → nợ ngoài ca hoặc luân chuyển quỹ, cùng một lần lưu =====
-- p_op 'no': p = { person_name | name, grp, note } — nợ "tiền đưa từ quỹ" cùng ngày, cùng số, cùng hình thức (TM = muon, CK = ck)
-- p_op 'lc': chỉ khoản CHI — tiền ra khỏi quỹ này vào quỹ kia: chi TM → luân chuyển TM sang TK (tm_tk); chi CK → tk_tm
-- Quyền + Chốt tiền: theo lệnh Sổ thu chi có sẵn và trigger z_tien_khoa (quản lý bị chặn khi tháng đã Chốt tiền mà quỹ đổi).
create or replace function public.app_fin_ngoai_doi(p_entry bigint, p_op text, p jsonb, p_reason text) returns bigint
 language plpgsql security definer set search_path to 'public' as $f$
declare e public.fin_entries; why text := nullif(trim(coalesce(p_reason, '')), ''); nid bigint;
begin
  select * into e from public.fin_entries where id = p_entry for update;
  if e.id is null then raise exception 'Không tìm thấy khoản này (có thể đã bị xoá). Tải lại trang.'; end if;
  if coalesce(p_op, '') not in ('no', 'lc') then raise exception 'Thao tác không hợp lệ.'; end if;
  if why is null then raise exception 'Ghi lý do đổi.'; end if;
  if exists (select 1 from public.shift_bank_outs o where o.fin_entry_id = e.id) then raise exception 'Phiếu chi chuyển khoản của ca — đổi bằng nút Sửa của phiếu đó.'; end if;
  if e.kind <> 'chi' then raise exception 'Chỉ khoản chi mới đổi được.'; end if;
  perform public.app__stc_need(e.branch_id);
  if public.app__fin_locked(e.branch_id, e.entry_date) then raise exception 'Tháng này đã CHỐT nên không sửa được.'; end if;
  perform public.app_fin_entry_delete(e.id, 'Đổi thành ' || case when p_op = 'no' then 'nợ' else 'luân chuyển' end || ': ' || why);
  if p_op = 'no' then
    nid := public.app_stc_debt_save(null, jsonb_build_object('branch_id', e.branch_id, 'kind', case when e.pay_method = 'chuyen_khoan' then 'ck' else 'muon' end,
             'amount', e.amount, 'date', e.entry_date, 'name', coalesce(p ->> 'name', ''), 'grp', p ->> 'grp',
             'note', coalesce(nullif(btrim(coalesce(p ->> 'note', '')), ''), e.note), 'xac_nhan', 'true'), why);
  else
    nid := public.app_stc_transfer_save(null, jsonb_build_object('branch_id', e.branch_id, 'date', e.entry_date, 'amount', e.amount,
             'direction', case when e.pay_method = 'chuyen_khoan' then 'tk_tm' else 'tm_tk' end, 'note', e.note, 'xac_nhan', 'true'), why);
  end if;
  perform public.app_log('chot_thang_doi_ngoai_ca', 'entry=' || e.id || ' -> ' || p_op || ' ' || nid || ' · ' || why);
  return nid;
end $f$;
revoke all on function public.app_fin_ngoai_doi(bigint, text, jsonb, text) from public, anon;
grant execute on function public.app_fin_ngoai_doi(bigint, text, jsonb, text) to authenticated;

-- ===== app__bank_out_map (tệp 278): thêm số phiếu ('out') để Chốt tháng gọi Sửa / Xoá phiếu chi chuyển khoản cũ — các khoá cũ giữ nguyên =====
create or replace function public.app__bank_out_map(p_branch bigint, p_from text, p_to text) returns jsonb
 language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_object_agg(q.k, jsonb_build_object('id', r.id, 'shift', r.shift, 'date', r.work_date, 'out', q.out_id, 'amount', q.amount)), '{}') from (
    select 'e:' || o.fin_entry_id k, o.report_id, o.id out_id, o.amount from public.shift_bank_outs o where o.fin_entry_id is not null
    union select 'w:' || o.fund_withdrawal_id, o.report_id, o.id, o.amount from public.shift_bank_outs o where o.fund_withdrawal_id is not null
    union select 'l:' || o.loan_id, o.report_id, o.id, o.amount from public.shift_bank_outs o where o.loan_id is not null) q
    join public.shift_reports r on r.id = q.report_id where r.branch_id = p_branch and r.work_date between p_from and p_to
$f$;
revoke all on function public.app__bank_out_map(bigint, text, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('281_chot_thang_sua_het.sql') on conflict (file) do nothing;
