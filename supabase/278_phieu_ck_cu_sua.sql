-- 278 — Phiếu chi chuyển khoản CŨ của ca: Xoá / Sửa ngay ở bước ② Tiền của trang đối soát ca (anh Tiến 03/12/2026 tối:
--       "T muốn có thể xoá và sửa tại bước này như luật đã chốt" — luật 2: quản lý sửa tự do tiền của ca tới khi Hoàn thành). VÙNG KHOÁ 1. Chạy SAU tệp 276.
-- Phiếu chi cũ (shift_bank_outs) có loại đã ĐỔI THÀNH CHO VAY (loan_id, 13/11) rồi tệp 83 đổi tiếp thành Nợ CK Kho tổng NGOÀI CA
-- (shift_debts.from_loan = branch_loans.id, branch_loans.to_debt = shift_debts.id). Trước tệp này: web ẩn nút Xoá, máy chủ cho xoá nhưng để lại nợ ngoài ca (nợ lẻ → ca thiếu sai).
--  1. Xoá (app_ca_bank_out_delete, lý do bắt buộc — như cũ): phiếu có loan_id nay gỡ CẢ khoản cho vay lẫn mọi dòng Nợ ngoài ca sinh từ nó
--     (kể cả dòng tách / phần còn thiếu), trừ lại phần chuyển ra của tài khoản. Chặn khi khoản nợ / cho vay đó đã có lần trả (một phần hay đủ),
--     đã gắn xử lý lệch / bù khoản âm. Phiếu có loan_id còn phải qua cửa đối soát ca (app__stc_ds_need: quyền đối soát cơ sở, ca chưa Hoàn thành,
--     tháng chưa chốt / chưa Chốt tiền) — hẹp hơn trước, không mở thêm quyền.
--  2. Sửa (app_ca_bank_out_doi, MỚI): trong MỘT giao dịch gỡ phiếu cũ như mục 1 rồi ghi lại đúng loại theo tệp 276:
--       chi  → khoản chi chuyển khoản của ca (app_stc_move_save) — nhóm "Nguyên liệu (kho tổng)" không cho ghi tay (như trigger kho_nhom của fin_entries);
--       kho  → Nợ Kho tổng CỦA CA (app_stc_ca_debt_save: kind ck, grp kho, người nợ Kho tổng của cơ sở);
--       quy  → phiếu Chuyển tiền về quỹ (app_ca_ve_quy_save, tệp 273 / 276).
--     Mỗi hàm ghi lại tự kiểm quyền / chặn của nó → quyền Sửa = giao của (đối soát ca) ∩ (xoá phiếu chi) ∩ (ghi loại mới). Lỗi ở bước ghi lại → cả lệnh hoàn tác, phiếu cũ còn nguyên.
--  3. app_ca_ve_quy 'outs' trả thêm account_id, category_id, no_tra (nợ đi kèm đã trả → không xoá / sửa được), no_tien (số Nợ ngoài ca còn mở đi kèm).
-- Không đổi công thức tiền của ca / tồn quỹ: Sửa phiếu "đã thành nợ ngoài ca" thành "Trả hộ Kho tổng" → ngân hàng nhận của ca bớt đúng số đó (bỏ phần chuyển ra),
-- Nợ CK của ca cộng đúng số đó → ca thiếu / thừa Y NGUYÊN; khoản cho vay ngoài ca (trừ tồn quỹ TK cùng ngày) mất, phần tiền của ca (khi Hoàn thành) bớt cùng số → tồn quỹ y nguyên.
-- Chạy lại nhiều lần không sao (đánh dấu pckcu_278 trong thân hàm).
set local lock_timeout = '3s';

-- ===== 0. Nợ ngoài ca đi kèm một khoản cho vay (tệp 83) =====
-- ids: mọi dòng shift_debts sinh từ khoản vay (from_loan) + dòng tách / phần còn thiếu của chúng; tien: phần còn mở; tra: đã có lần trả / đã gắn chỗ khác
create or replace function public.app__pck_no(p_loan bigint) returns jsonb
 language sql stable security definer set search_path to 'public' as $f$
  with recursive t(id) as (
    select d.id from public.shift_debts d where p_loan is not null and d.from_loan = p_loan
    union select x.id from public.shift_debts x join t on x.split_from = t.id or x.rest_of = t.id)
  select jsonb_build_object(
    'ids', coalesce((select jsonb_agg(t.id order by t.id) from t), '[]'::jsonb),
    'tien', coalesce((select sum(d.amount) from public.shift_debts d where d.id in (select t.id from t) and d.closed_at is null and d.amount > 0), 0),
    'tra', exists (select 1 from public.branch_loan_payments y where y.loan_id = p_loan)
        or exists (select 1 from public.shift_debts d where d.id in (select t.id from t)
                    and (d.closed_at is not null or d.closed_report_id is not null or d.gap_report is not null or coalesce(d.collect_kind, '') <> ''))
        or exists (select 1 from public.shift_shortfalls s where s.debt_id in (select t.id from t)))
$f$;
revoke all on function public.app__pck_no(bigint) from public, anon, authenticated;

-- ===== 1. Xoá: phiếu đã thành cho vay / nợ ngoài ca thì gỡ cả nợ đi kèm =====
do $d278$ declare d text; n int; a text; b text;
begin
  d := pg_get_functiondef('public.app_ca_bank_out_delete(bigint,text)'::regprocedure);
  if position('pckcu_278' in d) > 0 then return; end if;
  -- 1a. chặn: nợ đi kèm đã trả; phiếu có loan_id phải qua cửa đối soát ca
  a := $v$raise exception 'Phiếu chi này đã đổi thành cho vay và người vay đã trả nợ — xoá các lần trả trước.'; end if;$v$;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '278: app_ca_bank_out_delete đổi khác dự kiến (chặn: % chỗ)', n; end if;
  d := replace(d, a, a || $v$
  if o.loan_id is not null then   -- pckcu_278: phiếu đã thành cho vay → Nợ Kho tổng ngoài ca (tệp 83)
    perform set_config('app.ds_moi', '1', true);
    perform public.app__stc_ds_need(o.report_id, true);   -- quyền đối soát ca, ca chưa Hoàn thành, tháng chưa chốt / chưa Chốt tiền
    if coalesce((public.app__pck_no(o.loan_id) ->> 'tra')::boolean, false) then
      raise exception 'Phiếu chi này đã thành Nợ Kho tổng ngoài ca và khoản nợ đó đã được trả (một phần hoặc đủ) hoặc đã gắn chỗ khác — Huỷ thu khoản nợ ở Công nợ trước rồi mới xoá / sửa phiếu.'; end if;
  end if;$v$);
  -- 1b. nhật ký giữ cả khoản cho vay + nợ ngoài ca bị gỡ
  b := $v$'phieu_rut', (select to_jsonb(w) from public.fund_withdrawals w where w.id = o.fund_withdrawal_id))$v$;
  n := (length(d) - length(replace(d, b, ''))) / length(b);
  if n <> 1 then raise exception '278: app_ca_bank_out_delete đổi khác dự kiến (nhật ký: % chỗ)', n; end if;
  d := replace(d, b, $v$'phieu_rut', (select to_jsonb(w) from public.fund_withdrawals w where w.id = o.fund_withdrawal_id),
      'cho_vay', (select to_jsonb(l) from public.branch_loans l where l.id = o.loan_id),
      'no_ngoai_ca', (select jsonb_agg(to_jsonb(x) order by x.id) from public.shift_debts x where x.id in (select (j #>> '{}')::bigint from jsonb_array_elements(public.app__pck_no(o.loan_id) -> 'ids') j)))$v$);
  b := $v$': ' || o.note || ' · lý do: ' || rs$v$;
  n := (length(d) - length(replace(d, b, ''))) / length(b);
  if n <> 1 then raise exception '278: app_ca_bank_out_delete đổi khác dự kiến (chữ nhật ký: % chỗ)', n; end if;
  d := replace(d, b, $v$': ' || coalesce(o.note, '') || case when o.loan_id is not null then ' (gỡ cả Nợ Kho tổng ngoài ca đi kèm)' else '' end || ' · lý do: ' || rs$v$);
  -- 1c. gỡ: nợ ngoài ca đi kèm + khoản cho vay (trước đây chỉ gỡ khoản cho vay → nợ lẻ)
  b := $v$  if o.loan_id is not null then update public.shift_bank_outs set loan_id = null where id = o.id; delete from public.branch_loans where id = o.loan_id; end if;$v$;
  n := (length(d) - length(replace(d, b, ''))) / length(b);
  if n <> 1 then raise exception '278: app_ca_bank_out_delete đổi khác dự kiến (gỡ: % chỗ)', n; end if;
  d := replace(d, b, $v$  if o.loan_id is not null then   -- pckcu_278: gỡ cả Nợ ngoài ca sinh từ khoản cho vay, không để nợ lẻ
    update public.shift_bank_outs set loan_id = null where id = o.id;
    delete from public.shift_debts where id in (select (j #>> '{}')::bigint from jsonb_array_elements(public.app__pck_no(o.loan_id) -> 'ids') j);
    delete from public.branch_loans where id = o.loan_id;
  end if;$v$);
  execute d;
end $d278$;

-- ===== 2. Sửa: gỡ phiếu cũ + ghi lại đúng loại, một giao dịch =====
create or replace function public.app_ca_bank_out_doi(p_out bigint, p jsonb, p_reason text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $f278$
declare o public.shift_bank_outs; r public.shift_reports; rs text := nullif(btrim(coalesce(p_reason, '')), ''); k text := coalesce(p ->> 'loai', '');
        amt bigint := case when (p ->> 'amount') ~ '^[0-9]+$' then (p ->> 'amount')::bigint end; nt text := nullif(btrim(coalesce(p ->> 'note', '')), '');
        cat bigint := case when (p ->> 'category_id') ~ '^[0-9]+$' then (p ->> 'category_id')::bigint end; kp bigint; ten text; nid text;
begin
  -- pckcu_278
  select * into o from public.shift_bank_outs where id = p_out;
  if o.id is null then raise exception 'Không tìm thấy phiếu (có thể đã bị xoá).'; end if;
  if k not in ('chi', 'kho', 'quy') then raise exception 'Chọn loại: Chi phí của quán, Trả hộ Kho tổng hay Chuyển về quỹ.'; end if;
  if coalesce(amt, 0) <= 0 then raise exception 'Nhập số tiền lớn hơn 0.'; end if;
  if rs is null then raise exception 'Ghi lý do sửa phiếu.'; end if;
  perform set_config('app.ds_moi', '1', true);
  r := public.app__stc_ds_need(o.report_id, true);   -- quyền đối soát ca, ca chưa Hoàn thành, tháng chưa chốt / chưa Chốt tiền
  ten := case k when 'chi' then 'Chi phí của quán' when 'kho' then 'Trả hộ Kho tổng' else 'Chuyển về quỹ' end;
  if k = 'chi' then
    if nt is null then raise exception 'Ghi nội dung khoản chi.'; end if;
    if cat is not null and exists (select 1 from public.fin_categories c where c.id = cat and lower(c.name) = lower('Nguyên liệu (kho tổng)')) then
      raise exception 'Nhóm "Nguyên liệu (kho tổng)" không ghi tay — quán trả tiền thay Kho tổng thì chọn loại "Trả hộ Kho tổng".'; end if;
  elsif k = 'kho' then
    select x.id into kp from public.debt_people x where x.branch_id = r.branch_id and x.active = 1 and (x.grp = 'kho' or lower(btrim(x.name)) = 'kho tổng')
     order by (x.grp = 'kho') desc, x.id limit 1;
    if kp is null then raise exception 'Chưa có người nợ "Kho tổng" của cơ sở — thêm ở Sổ thu chi › Người nợ trước.'; end if;
  end if;
  -- 1) gỡ phiếu cũ + mọi thứ đi kèm (cùng quyền / cùng chặn như nút Xoá)
  perform public.app_ca_bank_out_delete(p_out, 'Sửa thành "' || ten || '": ' || rs);
  -- 2) ghi lại đúng loại — lỗi thì cả lệnh hoàn tác, phiếu cũ còn nguyên
  if k = 'chi' then
    nid := public.app_stc_move_save(o.report_id, null, jsonb_build_object('kind', 'chuyen_khoan', 'amount', -amt, 'note', nt, 'category_id', cat), rs);
  elsif k = 'kho' then
    nid := public.app_stc_ca_debt_save(o.report_id, null, jsonb_build_object('kind', 'ck', 'amount', amt::text, 'person_id', kp::text, 'grp', 'kho', 'note', nt), rs)::text;
  else
    nid := public.app_ca_ve_quy_save(o.report_id, jsonb_build_object('amount', amt, 'month', p ->> 'month', 'account_id', coalesce(nullif(p ->> 'account_id', ''), o.account_id::text),
                                                              'note', coalesce(nt, ''), 'xac_nhan', p ->> 'xac_nhan'))::text;
  end if;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (o.report_id, 'sua_phieu_chi', 'bank_transfers_out', to_jsonb(o), jsonb_build_object('loai', k, 'amount', amt, 'note', nt, 'category_id', cat, 'id', nid),
          'Sửa phiếu chi chuyển khoản ' || public.app__vnd(o.amount) || ' → ' || ten || ' ' || public.app__vnd(amt) || ' · lý do: ' || rs, (public.app_account()).id);
  perform public.app_log('phieu_chi_ck_sua', 'out=' || p_out || ' report=' || o.report_id || ' → ' || k || ' ' || amt || ' id=' || coalesce(nid, ''));
  return jsonb_build_object('loai', k, 'id', nid);
end $f278$;
revoke all on function public.app_ca_bank_out_doi(bigint, jsonb, text) from public, anon;
grant execute on function public.app_ca_bank_out_doi(bigint, jsonb, text) to authenticated;

-- ===== 3. Đọc: phiếu cũ trả thêm chỗ để điền sẵn hộp Sửa + nợ đi kèm =====
do $d278$ declare d text; n int;
  a text := $v$'loan', o.loan_id is not null,$v$;
begin
  d := pg_get_functiondef('public.app_ca_ve_quy(bigint)'::regprocedure);
  if position('pckcu_278' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '278: app_ca_ve_quy đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$ 'account_id', o.account_id, 'category_id', o.category_id,   -- pckcu_278
        'no_tra', o.loan_id is not null and coalesce((public.app__pck_no(o.loan_id) ->> 'tra')::boolean, false),
        'no_tien', case when o.loan_id is not null then (public.app__pck_no(o.loan_id) ->> 'tien')::bigint end,$v$);
end $d278$;

-- ===== 4. Sổ tháng: khoản cho vay sinh từ phiếu chi cũ cũng trỏ về ca (bank_ca 'l:<khoản vay>') =====
-- → Sổ thu chi hiện "Sinh từ phiếu chi chuyển khoản của ca — Mở ca để sửa" ở dòng cho vay đó; trang đối soát ca biết ca có phiếu cũ để hiện khung đủ
-- (trước chỉ có 'e:' khoản chi / 'w:' phiếu rút — phiếu đã thành cho vay không có, ca không thiếu thì trang không hỏi danh sách phiếu).
create or replace function public.app__bank_out_map(p_branch bigint, p_from text, p_to text) returns jsonb
 language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_object_agg(q.k, jsonb_build_object('id', r.id, 'shift', r.shift, 'date', r.work_date)), '{}') from (
    select 'e:' || o.fin_entry_id k, o.report_id from public.shift_bank_outs o where o.fin_entry_id is not null
    union select 'w:' || o.fund_withdrawal_id, o.report_id from public.shift_bank_outs o where o.fund_withdrawal_id is not null
    union select 'l:' || o.loan_id, o.report_id from public.shift_bank_outs o where o.loan_id is not null) q   -- pckcu_278
    join public.shift_reports r on r.id = q.report_id where r.branch_id = p_branch and r.work_date between p_from and p_to
$f$;
revoke all on function public.app__bank_out_map(bigint, text, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('278_phieu_ck_cu_sua.sql') on conflict (file) do nothing;
