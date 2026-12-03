-- CHẠY THỬ tệp 278 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_278_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Nạp tệp: app_ca_ve_quy của mọi ca từ 01/11 (bỏ phần thêm của tệp 278) phải Y NGUYÊN.
-- 2) Phiếu chi cũ có loan_id: đếm theo quán / tháng + nợ đi kèm còn mở / đã trả.
-- 3) Thử Xoá phiếu 3 (khối con, hoàn tác): ca thiếu thêm đúng số tiền, nợ ngoài ca + cho vay đi kèm gỡ.
-- 4) Thử nợ đi kèm đã trả một phần (giả trong khối con): Xoá / Sửa bị chặn.
-- 5) Sửa phiếu 3 + 4 thành Trả hộ Kho tổng (vai Chủ): ca VẪN thiếu như cũ, Kho tổng vẫn nợ quán đủ số (nay là nợ của ca);
--    tồn TM / TK + lãi T11 / T12 của 5 quán: so trước / sau (ca chưa Hoàn thành → tồn TK của quán tạm khác; tạm coi ca Hoàn thành thì phải Y NGUYÊN).
set local lock_timeout = '3s'; set local statement_timeout = '175s';
do $thu78$
declare u text; b record; d1 jsonb; d2 jsonb; k text; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; e text; t text;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s78(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _v78(lan int, id bigint, v jsonb) on commit drop;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s78 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  begin
    insert into public.stc_ca_done(report_id, by_account) values (54, null);
    d1 := (select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
              '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay)))
             from public.branches br where br.status = 'Đang hoạt động');
    raise exception 'thoi78';
  exception when others then if sqlerrm <> 'thoi78' then kq := kq || chr(10) || 'đo khi ca Hoàn thành LỖI: ' || sqlerrm; end if; end;
  insert into _v78 select 1, x.id, public.app_ca_ve_quy(x.id) from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  kq := 'Sổ tháng bank_ca LHP T11 trước: ' || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31'))) || ' mục' || chr(10) || 'TRƯỚC — ' || 'ca 54: còn chuyển khoản ' || coalesce(public.app__ca_money(54) ->> 'ck_left', '?') || ' · tiền mặt ' || coalesce(public.app__ca_money(54) ->> 'tm_left', '?')
      || ' · Nợ CK của ca ' || coalesce(public.app__ca_money(54) ->> 'ck_new', '?') || ' · NH nhận ' || coalesce(public.app__ca_money(54) ->> 'bank_received', '?')
      || ' · chuyển ra TK ' || coalesce((select string_agg(x.account_id || ':' || coalesce(x.transfers_out, 0), ',') from public.bank_account_balances x where x.report_id = 54 and coalesce(x.transfers_out, 0) <> 0), '0')
      || ' · Kho tổng nợ quán (còn mở) ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d join public.debt_people p on p.id = d.person_id
            where d.branch_id = (select branch_id from public.shift_reports where id = 54) and p.grp = 'kho' and d.closed_at is null and d.amount > 0 and not exists (select 1 from public.shift_debts z where z.split_from = d.id))
      || ' (trong đó của ca ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d where d.report_id = 54 and d.kind = 'ck' and d.grp = 'kho') || ')'
      || ' · phiếu cũ còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = 54)
      || ' · nợ ngoài ca 71/72 còn ' || (select count(*) from public.shift_debts d where d.id in (71, 72))
      || ' · cho vay 14/15 còn ' || (select count(*) from public.branch_loans l where l.id in (14, 15))
      || ' · tiền CK của ca trong sổ (khi Hoàn thành) ' || coalesce((select f.amount from public.app__fund_ca_all((select branch_id from public.shift_reports where id = 54), '2026-11-02', '2026-11-02') f where f.report_id = 54 and f.pm = 'chuyen_khoan'), 0);
  execute $nap1$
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

$nap1$;
  insert into _v78 select 2, x.id, public.app_ca_ve_quy(x.id) from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  kq := kq || chr(10) || 'Sổ tháng bank_ca LHP T11: ' || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31'))) || ' mục, trong đó cho vay (l:) '
     || (select count(*) from jsonb_object_keys(public.app__bank_out_map(1, '2026-11-01', '2026-11-31')) k2 where k2 like 'l:%');
  kq := kq || chr(10) || 'Nạp tệp: app_ca_ve_quy ' || (select count(*) from _v78 where lan = 1) || ' ca, khác (bỏ phần thêm): '
     || (select count(*) from _v78 a join _v78 c on c.lan = 2 and c.id = a.id where a.lan = 1
           and ((a.v - 'outs') is distinct from (c.v - 'outs')
            or coalesce((select jsonb_agg(o - 'account_id' - 'category_id' - 'no_tra' - 'no_tien') from jsonb_array_elements(c.v -> 'outs') o), '[]') is distinct from coalesce(a.v -> 'outs', '[]')));
  kq := kq || chr(10) || 'Phiếu chi cũ có loan_id: ' || coalesce((select string_agg(q.s, ' · ') from (
       select coalesce(br.display_code, br.code) || ' ' || left(r.work_date, 7) || ': ' || count(*) || ' phiếu ' || sum(o.amount)
              || ' (ca ' || string_agg(r.id::text || case when exists (select 1 from public.stc_ca_done z where z.report_id = r.id) then ' đã HT' else ' chưa HT' end, ', ' order by o.id)
              || ') · nợ đi kèm còn mở ' || sum((public.app__pck_no(o.loan_id) ->> 'tien')::bigint) || ' · đã trả ' || count(*) filter (where (public.app__pck_no(o.loan_id) ->> 'tra')::boolean) s
         from public.shift_bank_outs o join public.shift_reports r on r.id = o.report_id join public.branches br on br.id = r.branch_id
        where o.loan_id is not null group by br.display_code, br.code, left(r.work_date, 7) order by 1) q), 'không có');
  x := public.app_ca_ve_quy(54);
  kq := kq || chr(10) || 'outs ca 54: ' || coalesce((select string_agg(o ->> 'id' || ' ' || (o ->> 'amount') || ' loan=' || (o ->> 'loan') || ' no_tien=' || coalesce(o ->> 'no_tien', '-') || ' no_tra=' || coalesce(o ->> 'no_tra', '-') || ' tk=' || coalesce(o ->> 'account_id', '-') || ' nhom=' || coalesce(o ->> 'category_id', '-'), ' | ') from jsonb_array_elements(x -> 'outs') o), '-');
  -- 3) thử Xoá phiếu 3
  begin
    perform public.app_ca_bank_out_delete(3, 'thử xoá');
    t := 'ca 54: còn chuyển khoản ' || coalesce(public.app__ca_money(54) ->> 'ck_left', '?') || ' · tiền mặt ' || coalesce(public.app__ca_money(54) ->> 'tm_left', '?')
      || ' · Nợ CK của ca ' || coalesce(public.app__ca_money(54) ->> 'ck_new', '?') || ' · NH nhận ' || coalesce(public.app__ca_money(54) ->> 'bank_received', '?')
      || ' · chuyển ra TK ' || coalesce((select string_agg(x.account_id || ':' || coalesce(x.transfers_out, 0), ',') from public.bank_account_balances x where x.report_id = 54 and coalesce(x.transfers_out, 0) <> 0), '0')
      || ' · Kho tổng nợ quán (còn mở) ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d join public.debt_people p on p.id = d.person_id
            where d.branch_id = (select branch_id from public.shift_reports where id = 54) and p.grp = 'kho' and d.closed_at is null and d.amount > 0 and not exists (select 1 from public.shift_debts z where z.split_from = d.id))
      || ' (trong đó của ca ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d where d.report_id = 54 and d.kind = 'ck' and d.grp = 'kho') || ')'
      || ' · phiếu cũ còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = 54)
      || ' · nợ ngoài ca 71/72 còn ' || (select count(*) from public.shift_debts d where d.id in (71, 72))
      || ' · cho vay 14/15 còn ' || (select count(*) from public.branch_loans l where l.id in (14, 15))
      || ' · tiền CK của ca trong sổ (khi Hoàn thành) ' || coalesce((select f.amount from public.app__fund_ca_all((select branch_id from public.shift_reports where id = 54), '2026-11-02', '2026-11-02') f where f.report_id = 54 and f.pm = 'chuyen_khoan'), 0);
    raise exception 'thoi78';
  exception when others then if sqlerrm = 'thoi78' then kq := kq || chr(10) || 'THỬ XOÁ 3 — ' || t; else kq := kq || chr(10) || 'THỬ XOÁ 3: LỖI !!! ' || sqlerrm; end if; end;
  begin
    perform public.app_ca_bank_out_delete(3, '  ');
    kq := kq || chr(10) || 'Xoá không lý do: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Xoá không lý do: chặn — ' || sqlerrm; end;
  -- 4) nợ đi kèm đã trả một phần (giả): chặn
  begin
    update public.shift_debts set closed_at = '2026-11-20 10:00:00', collect_kind = 'chuyen_khoan', closed_by = (select id from public.accounts where auth_user_id::text = u) where id = 72;
    begin perform public.app_ca_bank_out_delete(4, 'thử'); kq := kq || chr(10) || 'Nợ đi kèm đã trả — Xoá: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || 'Nợ đi kèm đã trả — Xoá: chặn — ' || sqlerrm; end;
    begin perform public.app_ca_bank_out_doi(4, '{"loai":"kho","amount":1560000}', 'thử'); kq := kq || chr(10) || 'Nợ đi kèm đã trả — Sửa: LƯU ĐƯỢC !!!';
    exception when others then kq := kq || chr(10) || 'Nợ đi kèm đã trả — Sửa: chặn — ' || sqlerrm; end;
    raise exception 'thoi78';
  exception when others then if sqlerrm <> 'thoi78' then kq := kq || chr(10) || 'thử nợ đã trả LỖI: ' || sqlerrm; end if; end;
  -- 4b) Sửa sai: thiếu lý do / nhóm kho tổng / số lớn hơn phần thiếu khi chuyển về quỹ → chặn, phiếu cũ còn nguyên
  begin perform public.app_ca_bank_out_doi(3, '{"loai":"kho","amount":3080000}', ''); kq := kq || chr(10) || 'Sửa không lý do: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa không lý do: chặn — ' || sqlerrm; end;
  begin perform public.app_ca_bank_out_doi(3, jsonb_build_object('loai', 'chi', 'amount', 3080000, 'note', 'thử', 'category_id', (select id from public.fin_categories where lower(name) = lower('Nguyên liệu (kho tổng)') limit 1)), 'thử'); kq := kq || chr(10) || 'Sửa → chi nhóm kho tổng: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa → chi nhóm kho tổng: chặn — ' || sqlerrm; end;
  begin perform public.app_ca_bank_out_doi(3, '{"loai":"quy","amount":9999999,"month":"2026-11"}', 'thử'); kq := kq || chr(10) || 'Sửa → về quỹ quá phần thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || 'Sửa → về quỹ quá phần thiếu: chặn — ' || sqlerrm; end;
  kq := kq || chr(10) || '   sau các lần bị chặn: phiếu cũ của ca còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = 54) || ', nợ 71/72 còn ' || (select count(*) from public.shift_debts where id in (71, 72));
  -- 4c) Sửa → Chi phí quán (khối con): ca y nguyên, khoản chi CK của ca
  begin
    x := public.app_ca_bank_out_doi(3, jsonb_build_object('loai', 'chi', 'amount', 3080000, 'note', 'thử chi phí', 'category_id', (select id from public.fin_categories where kind = 'chi' and active = 1 and lower(name) <> lower('Nguyên liệu (kho tổng)') order by id limit 1)), 'thử');
    t := 'kết quả ' || x::text || ' · ' || 'ca 54: còn chuyển khoản ' || coalesce(public.app__ca_money(54) ->> 'ck_left', '?') || ' · tiền mặt ' || coalesce(public.app__ca_money(54) ->> 'tm_left', '?')
      || ' · Nợ CK của ca ' || coalesce(public.app__ca_money(54) ->> 'ck_new', '?') || ' · NH nhận ' || coalesce(public.app__ca_money(54) ->> 'bank_received', '?')
      || ' · chuyển ra TK ' || coalesce((select string_agg(x.account_id || ':' || coalesce(x.transfers_out, 0), ',') from public.bank_account_balances x where x.report_id = 54 and coalesce(x.transfers_out, 0) <> 0), '0')
      || ' · Kho tổng nợ quán (còn mở) ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d join public.debt_people p on p.id = d.person_id
            where d.branch_id = (select branch_id from public.shift_reports where id = 54) and p.grp = 'kho' and d.closed_at is null and d.amount > 0 and not exists (select 1 from public.shift_debts z where z.split_from = d.id))
      || ' (trong đó của ca ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d where d.report_id = 54 and d.kind = 'ck' and d.grp = 'kho') || ')'
      || ' · phiếu cũ còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = 54)
      || ' · nợ ngoài ca 71/72 còn ' || (select count(*) from public.shift_debts d where d.id in (71, 72))
      || ' · cho vay 14/15 còn ' || (select count(*) from public.branch_loans l where l.id in (14, 15))
      || ' · tiền CK của ca trong sổ (khi Hoàn thành) ' || coalesce((select f.amount from public.app__fund_ca_all((select branch_id from public.shift_reports where id = 54), '2026-11-02', '2026-11-02') f where f.report_id = 54 and f.pm = 'chuyen_khoan'), 0);
    raise exception 'thoi78';
  exception when others then if sqlerrm = 'thoi78' then kq := kq || chr(10) || 'THỬ SỬA 3 → Chi phí quán — ' || t; else kq := kq || chr(10) || 'THỬ SỬA → chi: LỖI !!! ' || sqlerrm; end if; end;
  -- 5) Sửa 3 + 4 thành Trả hộ Kho tổng
  begin
    x := public.app_ca_bank_out_doi(3, jsonb_build_object('loai', 'kho', 'amount', 3080000, 'note', (select note from public.shift_bank_outs where id = 3)), 'chuyển thành Nợ Kho tổng của ca');
    x := public.app_ca_bank_out_doi(4, jsonb_build_object('loai', 'kho', 'amount', 1560000, 'note', (select note from public.shift_bank_outs where id = 4)), 'chuyển thành Nợ Kho tổng của ca');
    kq := kq || chr(10) || 'SAU SỬA 3 + 4 → Trả hộ Kho tổng — ' || 'ca 54: còn chuyển khoản ' || coalesce(public.app__ca_money(54) ->> 'ck_left', '?') || ' · tiền mặt ' || coalesce(public.app__ca_money(54) ->> 'tm_left', '?')
      || ' · Nợ CK của ca ' || coalesce(public.app__ca_money(54) ->> 'ck_new', '?') || ' · NH nhận ' || coalesce(public.app__ca_money(54) ->> 'bank_received', '?')
      || ' · chuyển ra TK ' || coalesce((select string_agg(x.account_id || ':' || coalesce(x.transfers_out, 0), ',') from public.bank_account_balances x where x.report_id = 54 and coalesce(x.transfers_out, 0) <> 0), '0')
      || ' · Kho tổng nợ quán (còn mở) ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d join public.debt_people p on p.id = d.person_id
            where d.branch_id = (select branch_id from public.shift_reports where id = 54) and p.grp = 'kho' and d.closed_at is null and d.amount > 0 and not exists (select 1 from public.shift_debts z where z.split_from = d.id))
      || ' (trong đó của ca ' || (select coalesce(sum(d.amount), 0) from public.shift_debts d where d.report_id = 54 and d.kind = 'ck' and d.grp = 'kho') || ')'
      || ' · phiếu cũ còn ' || (select count(*) from public.shift_bank_outs o where o.report_id = 54)
      || ' · nợ ngoài ca 71/72 còn ' || (select count(*) from public.shift_debts d where d.id in (71, 72))
      || ' · cho vay 14/15 còn ' || (select count(*) from public.branch_loans l where l.id in (14, 15))
      || ' · tiền CK của ca trong sổ (khi Hoàn thành) ' || coalesce((select f.amount from public.app__fund_ca_all((select branch_id from public.shift_reports where id = 54), '2026-11-02', '2026-11-02') f where f.report_id = 54 and f.pm = 'chuyen_khoan'), 0);
    x := public.app_ca_ve_quy(54);
    kq := kq || chr(10) || '   ve_quy ca 54: con ' || coalesce(x ->> 'con', '-') || ' · thiếu ' || coalesce(x ->> 'thieu', '-') || ' · outs ' || jsonb_array_length(x -> 'outs')
       || ' · nhật ký ca: ' || (select string_agg(action, ',' order by id) from public.shift_recon_log where report_id = 54 and id > (select coalesce(max(id), 0) - 6 from public.shift_recon_log where report_id = 54));
  exception when others then kq := kq || chr(10) || 'SỬA → kho: LỖI !!! ' || sqlerrm; end;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s78 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  begin
    insert into public.stc_ca_done(report_id, by_account) values (54, null);
    d2 := (select jsonb_object_agg(coalesce(br.display_code, br.code), jsonb_build_object('1 TM 30/11', public.app__fund_balance(br.id, 'tien_mat', '2026-11-30'),
              '2 TK 30/11', public.app__fund_balance(br.id, 'chuyen_khoan', '2026-11-30'), '4 TK nay', public.app__fund_balance(br.id, 'chuyen_khoan', nay)))
             from public.branches br where br.status = 'Đang hoạt động');
    raise exception 'thoi78';
  exception when others then if sqlerrm <> 'thoi78' then kq := kq || chr(10) || 'đo khi ca Hoàn thành LỖI: ' || sqlerrm; end if; end;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' (đổi ' || (c.so - a.so) || ') !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s78 a join _s78 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma)
      || chr(10) || '   tạm coi ca 54 Hoàn thành: ' || coalesce((select string_agg(k2 || ' ' || (d1 -> b.ma ->> k2) || case when (d1 -> b.ma ->> k2) is distinct from (d2 -> b.ma ->> k2) then ' → ' || coalesce(d2 -> b.ma ->> k2, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by k2)
           from jsonb_object_keys(coalesce(d1 -> b.ma, '{}')) k2), '?');
  end loop;
  raise exception 'REPORT>> %', kq;
end $thu78$;
