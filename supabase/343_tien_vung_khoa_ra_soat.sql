-- Tệp 343 — rà soát 23/12/2026, hạng mục 2 TIỀN (vùng khoá tiền đối soát; anh Tiến duyệt từng điểm 23/12):
--   1. Tiền chuyển ra khỏi tài khoản trong ca KHÔNG gõ tay được nữa: chỉ sinh từ phiếu (Chuyển tiền về quỹ / phiếu chi chuyển khoản / Nợ kho tổng).
--   2. Một ca một số lệch tiền mặt: phần ca sau nhận két lệch mà CHƯA chọn ai chịu không cộng vào số của ca giao (vẫn trả riêng ở handover_gap để web nhắc).
--   3. Ca trước Thu theo ngày để lại hơn tiền gối đầu, ca sau mở đúng tiền gối đầu: phần dư = nộp quỹ khi giao ca, tiền mở ca coi là khớp (như phiếu nhân viên).
--   4. "Ca trước ghi sai" / "Hai ca cùng chịu": ca trước đã Hoàn thành đối soát thì chặn, phải Mở lại ca trước.
--   5. Sửa thẳng ở Chốt tháng làm ca đang khớp thành lệch quá 5.000 mà chưa có xử lý nào: ca tự mở lại (không để ca Hoàn thành treo lệch).
--   6. Nhắc "quỹ tiền mặt quá mức" chạy thật: gọi khi một ca Hoàn thành đối soát (trước chỉ gắn vào 2 bảng đã bỏ).
--   7. Tổng hợp các quán ở Chốt tháng: thêm số lệch tiền rút về (cùng số với trang từng quán).
--   8. Danh sách việc Chốt tiền: hai con số nhắc việc đếm đúng (không đổi điều kiện chặn).
-- Chạy lại nhiều lần không sao.

CREATE OR REPLACE FUNCTION public.app_kt_bank_save_accounts(p_report bigint, p_rows jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; e jsonb; acc public.bank_accounts; old public.bank_account_balances; cu jsonb; moi jsonb; g jsonb;
  v_open bigint; v_close bigint; v_out bigint; v_note text; v_man boolean; pv jsonb; k text; o jsonb; n jsonb; tag text;
begin
  a := public.app__need('ke_toan');
  select * into r from public.shift_reports where id = p_report for update;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  if r.recon_status = 'hoan_thanh' then raise exception 'Quản lý đã HOÀN THÀNH ĐỐI SOÁT ca này nên số liệu kế toán đã khóa. Cần quản lý mở lại đối soát.'; end if;
  if jsonb_typeof(coalesce(p_rows, '[]')) <> 'array' then raise exception 'Dữ liệu không hợp lệ.'; end if;
  for e in select * from jsonb_array_elements(coalesce(p_rows, '[]')) loop
    select * into acc from public.bank_accounts where id = (e ->> 'account_id')::bigint;
    if acc.id is null or acc.branch_id <> r.branch_id then raise exception 'Tài khoản không thuộc chi nhánh của phiếu ca này.'; end if;
    select * into old from public.bank_account_balances where report_id = p_report and account_id = acc.id;
    -- tệp 240: khoá nào không có trong gói thì giữ nguyên số đang có (gói cũ gửi đủ khoá vẫn nhận như trước)
    v_open := case when e ? 'opening' then (e ->> 'opening')::bigint else old.opening end;
    v_close := case when e ? 'closing' then (e ->> 'closing')::bigint else old.closing end;
    -- tệp 343: tiền chuyển ra không gõ tay — giữ số đang có (số này tự cộng / trừ theo phiếu của ca)
    v_out := coalesce(old.transfers_out, 0);
    if e ? 'transfers_out' and coalesce(nullif(e ->> 'transfers_out', '')::bigint, 0) <> v_out then
      raise exception 'Tiền chuyển ra không gõ tay được nữa. Tiền rời tài khoản thì làm phiếu ở trang đối soát của ca: Chuyển tiền về quỹ, phiếu chi chuyển khoản hoặc Nợ kho tổng — số này tự cộng theo phiếu.';
    end if;
    v_note := nullif(trim(coalesce(case when e ? 'note' then e ->> 'note' else old.note end, '')), '');
    v_man := coalesce(case when e ? 'opening_manual' or e ? 'opening' then (e ->> 'opening_manual')::boolean else old.opening_manual end, false);
    if v_open < 0 or v_close < 0 then raise exception 'Số dư không được âm (tài khoản %).', acc.account_no; end if;   -- tệp 259
    if v_out < 0 then raise exception 'Tiền chuyển ra không được âm (tài khoản %).', acc.account_no; end if;
    -- tệp 240: số trên máy chủ đã khác lúc mở trang (đúng ô đang sửa) → không ghi đè
    g := e -> 'goc';
    if jsonb_typeof(g) = 'object' then
      cu := jsonb_build_object('opening', old.opening, 'closing', old.closing, 'transfers_out', coalesce(old.transfers_out, 0), 'note', coalesce(old.note, ''), 'opening_manual', coalesce(old.opening_manual, false));
      moi := jsonb_build_object('opening', v_open, 'closing', v_close, 'transfers_out', v_out, 'note', coalesce(v_note, ''), 'opening_manual', v_man);
      for k in select jsonb_object_keys(g) loop
        if cu ? k and cu -> k is distinct from g -> k and cu -> k is distinct from moi -> k then
          raise exception 'Vừa có người sửa % của tài khoản % % ở ca này — tải lại trang rồi nhập lại (số của bạn chưa được lưu).',
            case k when 'closing' then 'số dư đóng ca' when 'transfers_out' then 'tiền chuyển ra' when 'note' then 'ghi chú' else 'số dư đầu ca' end, acc.bank, acc.account_no;
        end if;
      end loop;
    end if;
    if e ? 'closing' then delete from public.kt_bank_nhap where report_id = p_report and account_id = acc.id and (by_account = a.id or v_close is distinct from old.closing); end if;
    -- chưa nhập gì cho tài khoản này (chỉ có số đầu điền sẵn) → không lưu
    if old.report_id is null and v_close is null and v_out = 0 and v_note is null and not v_man and not (g is not null and e ? 'opening' and v_open is not null) then continue; end if;
    if old.report_id is null and acc.active <> 1 then raise exception 'Tài khoản % đã ngừng dùng.', acc.account_no; end if;
    pv := public.app__kt_prev_closing_acc(r, acc.id);
    if not v_man and pv is not null then v_open := (pv ->> 'closing')::bigint; end if;
    insert into public.bank_account_balances(report_id, account_id, opening, closing, transfers_out, note, opening_manual, updated_by, updated_at)
    values (p_report, acc.id, v_open, v_close, v_out, v_note, v_man, a.id, public.vn_now_text())
    on conflict (report_id, account_id) do update set opening = excluded.opening, closing = excluded.closing, transfers_out = excluded.transfers_out,
      note = excluded.note, opening_manual = excluded.opening_manual, updated_by = excluded.updated_by, updated_at = excluded.updated_at
    where (bank_account_balances.opening, bank_account_balances.closing, bank_account_balances.transfers_out, bank_account_balances.note, bank_account_balances.opening_manual)
      is distinct from (excluded.opening, excluded.closing, excluded.transfers_out, excluded.note, excluded.opening_manual);
    tag := 'TK ' || acc.bank || ' ' || acc.account_no;
    foreach k in array array['opening', 'closing', 'transfers_out', 'note'] loop
      o := case k when 'opening' then to_jsonb(old.opening) when 'closing' then to_jsonb(old.closing) when 'transfers_out' then to_jsonb(old.transfers_out) else to_jsonb(old.note) end;
      n := case k when 'opening' then to_jsonb(v_open) when 'closing' then to_jsonb(v_close) when 'transfers_out' then to_jsonb(v_out) else to_jsonb(v_note) end;
      if o is distinct from n and not (old.report_id is null and (n = 'null'::jsonb or (k = 'transfers_out' and n = '0'::jsonb))) then
        insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account) values (p_report, 'ke_toan', 'bank_' || k, o, n, tag, a.id);
      end if;
    end loop;
  end loop;
  perform public.app_log('ke_toan_so_du', 'report=' || p_report);
end $function$;

CREATE OR REPLACE FUNCTION public.app__ca_money(p_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; nx public.shift_reports; d jsonb; b jsonb; tm_mv bigint; ck_mv bigint; debt_new bigint; col_tm bigint; col_ck bigint;
        cc bigint; op bigint; pc bigint; pt bigint; rt bigint; tot bigint; tm_left bigint; ck_nv bigint; ck_bank bigint; bank_ok boolean; ck_new bigint;
        nh jsonb; hg bigint := 0; ns text; fn jsonb := public.app__ca_fabi_no(p_id); fn_tm bigint; fn_ck bigint;   -- tệp 216
begin
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then return null; end if;
  d := public.app__ca_eff(p_id);
  b := public.app__kt_bank_sum(r);   -- tệp 169: chỉ cần received / entered / account_count
  select coalesce(sum((m ->> 'amount')::bigint) filter (where m ->> 'kind' = 'tien_mat'), 0),
         coalesce(sum((m ->> 'amount')::bigint) filter (where m ->> 'kind' = 'chuyen_khoan'), 0)
    into tm_mv, ck_mv from jsonb_array_elements(coalesce(d -> 'moves', '[]')) m;
  select coalesce(sum(amount), 0) into debt_new from public.shift_debts where report_id = p_id and coalesce(kind, 'bill') = 'bill';
  select coalesce(sum(amount), 0) into ck_new from public.shift_debts where report_id = p_id and kind = 'ck';   -- bước 84: Nợ CK
  select coalesce(sum(amount) filter (where collect_kind = 'tien_mat'), 0), coalesce(sum(amount) filter (where collect_kind = 'chuyen_khoan'), 0)
    into col_tm, col_ck from public.shift_debts where closed_report_id = p_id;
  cc := case when r.cash_mode = 'ca' and r.ql_counted is not null then r.ql_counted + public.app__stc_handover_adj(r.id) else (d ->> 'cash_counted')::bigint end; op := (d ->> 'opening_cash')::bigint; pc := (d ->> 'pos_cash')::bigint;
  pt := (d ->> 'pos_transfer')::bigint; rt := (d ->> 'reported_transfer')::bigint; tot := (d ->> 'total_revenue')::bigint;
  -- ca sau đếm nhận két lệch → khoản lệch tính cho ca này (ca giao)
  ns := public.app__ca_next_shift(r.shift);
  if ns is not null then
    select * into nx from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = ns;
    if nx.id is not null then nh := public.app__ca_hand(nx.id); hg := coalesce((nh ->> 'gap_eff')::bigint, 0);
      if exists (select 1 from public.stc_open_blame ob where ob.report_id = nx.id and ob.prev_amt is not null) then hg := 0; end if; end if;
  end if;
  fn_tm := coalesce((fn ->> 'tm')::bigint, 0); fn_ck := coalesce((fn ->> 'ck')::bigint, 0);
  tm_left := cc - op - pc - tm_mv - col_tm - fn_tm;
  ck_nv := rt - pt - ck_mv - col_ck - fn_ck + ck_new;
  bank_ok := coalesce((b ->> 'account_count')::int, 0) > 0 and (b ->> 'entered')::int = (b ->> 'account_count')::int;
  ck_bank := case when bank_ok then (b ->> 'received')::bigint - pt - ck_mv - col_ck - fn_ck + ck_new end;
  return jsonb_build_object('sum_gap', tot - pc - pt - debt_new, 'debt_new', debt_new, 'ck_new', ck_new, 'cash_mode', coalesce(r.cash_mode, 'ngay'), 'ql_counted', r.ql_counted, 'nv_counted', (d ->> 'cash_counted')::bigint, 'col_tm', col_tm, 'col_ck', col_ck,
    'tm_moves', tm_mv, 'ck_moves', ck_mv, 'tm_left_self', tm_left, 'handover_gap', hg, 'tm_left', tm_left,   -- tệp 343: không cộng phần nhận két lệch chưa chọn ai chịu
    'next_hand', case when nh is not null and nh ->> 'state' not in ('chua_dem', 'cho_ca_truoc') then jsonb_build_object('shift', ns, 'id', nx.id,
       'state', nh ->> 'state', 'counted', (nh ->> 'counted')::bigint, 'first_count', (nh ->> 'first_count')::bigint, 'gap', (nh ->> 'gap')::bigint,
       'giver', nh ->> 'giver', 'counted_by', nh ->> 'counted_by', 'counted_at', nh ->> 'counted_at', 'recount_at', nh ->> 'recount_at') end,
    'ck_left_nv', ck_nv, 'ck_left_bank', ck_bank,
    'bank_received', (b ->> 'received')::bigint, 'bank_ok', bank_ok,
    'ck_basis', case when bank_ok then 'ke_toan' else 'nhan_vien' end, 'ck_left', coalesce(ck_bank, ck_nv),
    'ck_expected', pt + ck_mv + col_ck + fn_ck - ck_new, 'fabi_no_tm', fn_tm, 'fabi_no_ck', fn_ck);   -- bước 119: chuyển khoản PHẢI NHẬN (ô Chuyển khoản ngân hàng ở bước Kiểm tra)
end $function$;

CREATE OR REPLACE FUNCTION public.app__gap238_tien(p_report bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m jsonb := public.app__ca_money(p_report);
begin
  if m is null then return null; end if;
  -- tệp 343: tm_left của app__ca_money đã là số của riêng ca (không còn cộng lệch nhận két chờ chọn) nên không trừ lại nữa
  return jsonb_build_object('tien_mat', (m ->> 'tm_left')::bigint, 'chuyen_khoan', (m ->> 'ck_left')::bigint);
end $function$;

CREATE OR REPLACE FUNCTION public.app__stc_exp_open(p_report bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.shift_reports; p public.shift_reports; fl bigint := coalesce(public.app__fund_set('fund_cash_float')::bigint, 1000000); rt bigint; opn bigint;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.shift = (public.app__shifts())[1] then return jsonb_build_object('exp', 1000000, 'prev', null); end if;
  select * into p from public.shift_reports where branch_id = r.branch_id and work_date = r.work_date and shift = public.app__ca_prev_shift(r.shift) and status = 'hoan_thanh';
  if p.id is null then return jsonb_build_object('exp', null, 'prev', null); end if;
  if p.cash_mode = 'ca' then return jsonb_build_object('exp', 1000000, 'prev', p.id); end if;
  rt := public.app__stc_real_tm(p.id); opn := (public.app__ca_eff(r.id) ->> 'opening_cash')::bigint;
  -- tệp 343 (anh Tiến 23/12): ca trước Thu theo ngày để lại hơn tiền gối đầu, ca này mở đúng tiền gối đầu → phần dư nộp quỹ khi giao ca, coi là khớp (như app__ca_hand 'rut_quy')
  if rt > fl and opn = fl then return jsonb_build_object('exp', fl, 'prev', p.id, 'rut', rt - fl); end if;
  return jsonb_build_object('exp', rt, 'prev', p.id);
end $function$;

CREATE OR REPLACE FUNCTION public.app_stc_ds_blame(p_report bigint, p_who text, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; s jsonb; rs text := public.app__stc_reason(p_reason);
  opn bigint; ex bigint; diff bigint; pa bigint; p public.shift_reports; d jsonb;
begin
  r := public.app__stc_ds_need(p_report, true);
  if exists (select 1 from public.stc_open_blame where report_id = p_report) then raise exception 'Đã chọn ca chịu lệch mở ca — huỷ trước khi chọn lại.'; end if;
  if coalesce(p_who, '') not in ('nay', 'truoc', 'doi') then raise exception 'Chọn ca chịu lệch: ca trước, ca này hoặc hai ca cùng chịu.'; end if;
  s := public.app__stc_ds_state(p_report);
  if not (s ->> 'mo1')::boolean then raise exception 'Số nhân viên ghi khác Fabi — bấm "Sửa theo Fabi" trước.'; end if;
  ex := (s ->> 'exp')::bigint; opn := coalesce((s ->> 'fabi_open')::bigint, (s ->> 'nv_open')::bigint);
  if ex is null then raise exception 'Chưa biết tiền mở ca phải là (ca trước chưa gửi phiếu).'; end if;
  diff := opn - ex;
  if diff = 0 then raise exception 'Tiền mở ca đã đúng — không cần chọn.'; end if;
  if p_who = 'doi' and diff > 0 then raise exception 'Hai ca cùng chịu chỉ dùng khi thiếu tiền lúc giao ca — thừa thì chọn một ca.'; end if;
  pa := case p_who when 'truoc' then diff when 'doi' then trunc(diff / 2.0)::bigint else 0 end;   -- chia đôi: ca này chịu phần lẻ
  if p_who in ('truoc', 'doi') then
    select * into p from public.shift_reports where id = (s ->> 'prev')::bigint;
    if p.id is null then raise exception 'Ca đầu ngày không có ca trước — chọn "Ca này ghi sai".'; end if;
    perform public.app__stc_ds_need(p.id, false);
    -- tệp 343 (anh Tiến 23/12): ca trước đã Hoàn thành đối soát thì không đổi tiền của ca đó từ đây — phải Mở lại ca trước
    if exists (select 1 from public.stc_ca_done dn where dn.report_id = p.id) or p.recon_status = 'hoan_thanh' then
      raise exception '% đã Hoàn thành đối soát nên không đổi được tiền của ca đó. Mở lại ca trước (trang đối soát của ca đó › Mở lại) rồi mới chọn "Ca trước ghi sai" / "Hai ca cùng chịu"; hoặc chọn "Ca này ghi sai".', public.app__ca_title(p);
    end if;
    if coalesce(p.cash_mode, 'ngay') <> 'ca' then
      -- ca trước Thu cuối ngày: sửa thẳng số đếm két của ca trước trong bản đối soát (không mở lại mục đã duyệt), ghi nhật ký
      select data into d from public.shift_report_recon where report_id = p.id;
      if d is null then
        insert into public.shift_report_recon(report_id, data, updated_by, updated_at) values (p.id, coalesce(public.app__recon_snapshot(p.id), '{}'::jsonb) || jsonb_build_object('cash_counted', public.app__stc_real_tm(p.id) + pa), a.id, public.vn_now_text());
      else
        update public.shift_report_recon set data = d || jsonb_build_object('cash_counted', public.app__stc_real_tm(p.id) + pa), updated_by = a.id, updated_at = public.vn_now_text() where report_id = p.id;
      end if;
    end if;   -- ca trước Thu theo ca: không đổi số quản lý đếm; phần chịu tính qua app__stc_handover_adj
    insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
    values (p.id, 'ca_sau_bao_lech_mo_ca', 'cash_counted', jsonb_build_object('cash_counted', public.app__stc_real_tm(p.id)), jsonb_build_object('cash_counted', public.app__stc_real_tm(p.id) + pa),
            'Ca sau mở ca ' || public.app__vnd(opn) || ' (phải là ' || public.app__vnd(ex) || ') — ' || case when p_who = 'doi' then 'hai ca cùng chịu' else 'ca trước ghi sai' end || ': ' || rs, a.id);
  end if;
  if p_who in ('nay', 'doi') then
    perform public.app_ca_recon_apply(p_report, jsonb_build_object('fields', jsonb_build_object('opening_cash', ex + pa)),
      case when p_who = 'doi' then 'Hai ca cùng chịu lệch mở ca: ' else 'Ca này ghi sai tiền mở ca: ' end || rs);
  end if;
  insert into public.stc_open_blame(report_id, who, diff, prev_report, reason, by_account, prev_amt) values (p_report, p_who, diff, (s ->> 'prev')::bigint, rs, a.id, pa);
  perform public.app_log('stc_lech_mo_ca', 'report=' || p_report || ' ' || p_who || ' ' || diff || ' · ca trước chịu ' || pa);
end $function$;

drop function if exists public.app__ct_ca_mo_lai(bigint, text);
CREATE OR REPLACE FUNCTION public.app__ct_ca_mo_lai(p_report bigint, p_why text, p_viec text DEFAULT 'Thêm khoản'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts := public.app_account(); r public.shift_reports; c public.fin_money_closes; b public.branches; dn public.stc_ca_done;
begin
  select * into r from public.shift_reports where id = p_report for update;
  select * into dn from public.stc_ca_done where report_id = p_report;
  if dn.report_id is null then return; end if;
  select * into b from public.branches where id = r.branch_id;
  select * into c from public.fin_money_closes where branch_id = r.branch_id and month = left(r.work_date, 7) for update;
  if c.branch_id is not null then
    delete from public.fin_money_closes where branch_id = c.branch_id and month = c.month;
    insert into public.fin_money_close_log(branch_id, month, action, by_account, detail)
    values (c.branch_id, c.month, 'tu_mo', a.id, jsonb_build_object('reason', p_viec || ' vào ' || public.app__ca_title(r)
              || ' ở Chốt tháng — ca tự mở lại nên dấu Chốt tiền tự bỏ. Hoàn thành lại ca rồi Chốt tiền lại. Lý do: ' || coalesce(p_why, ''),
              'report_id', p_report, 'nguon', 'chot_thang', 'chot_cu', jsonb_build_object('by', c.by_account, 'at', c.at, 'rows_tm', c.rows_tm, 'rows_ck', c.rows_ck)));
    if c.by_account is not null and c.by_account is distinct from a.id then
      perform public.app__notify(c.by_account, 'Chốt tiền ' || coalesce(b.display_code, b.code) || ' tháng ' || to_char((c.month || '-01')::date, 'MM/YYYY') || ' đã tự bỏ',
        public.app__acc_name(a.id) || ' ' || lower(p_viec) || ' vào ' || public.app__ca_title(r) || ' — ca tự mở lại. Hoàn thành lại ca rồi Chốt tiền lại.', '/ca/doi-soat?id=' || p_report);
    end if;
    perform public.app_log('tu_mo_chot_tien', 'branch=' || c.branch_id || ' ' || c.month || ' report=' || p_report || ' chot_thang');
  end if;
  delete from public.stc_ca_done where report_id = p_report;
  -- như nút Mở lại (app_stc_ds_undone) và đường kế toán đổi số (tệp 280): phiếu về trạng thái "mở lại" để Hoàn thành lại ghi được số mới
  update public.shift_reports set recon_status = 'mo_lai', recon_by = null, recon_at = null where id = p_report and recon_status = 'hoan_thanh';
  insert into public.shift_recon_log(report_id, action, reason, by_account)
  values (p_report, 'tu_mo_lai_them_khoan', p_viec || ' ở Chốt tháng — ca tự mở lại, chờ Hoàn thành đối soát lại. Lý do: ' || coalesce(p_why, ''), a.id);
  if dn.by_account is not null and dn.by_account is distinct from a.id and dn.by_account is distinct from c.by_account then
    perform public.app__notify(dn.by_account, public.app__ca_title(r) || ' tự mở lại',
      public.app__acc_name(a.id) || ' ' || lower(p_viec) || ' vào ca này ở Chốt tháng. Vào trang đối soát của ca xem lại rồi bấm Hoàn thành.', '/ca/doi-soat?id=' || p_report);
  end if;
end $function$;
revoke all on function public.app__ct_ca_mo_lai(bigint, text, text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app__sua_thang_bu()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare j jsonb := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb; k text; v jsonb; n jsonb; it text; r public.shift_reports; a public.accounts := public.app_account();
        why text := coalesce(nullif(current_setting('app.sua_thang_ly_do', true), ''), 'sửa thẳng ở Chốt tháng'); kq jsonb := '[]'::jsonb;
        lo bigint; ln bigint; h bigint; nh bigint; g public.gap_decisions; bo bigint; bn bigint; kd text; cat bigint; eid bigint; nt text; doi boolean; xl boolean; mo boolean;
begin
  if j = '{}'::jsonb then return kq; end if;
  for k, v in select * from jsonb_each(j) loop
    continue when v -> 'n' is null or jsonb_typeof(v -> 'n') <> 'object';
    n := public.app__gap238_tien(k::bigint);
    continue when n is null or n is not distinct from v -> 'n';
    select * into r from public.shift_reports where id = k::bigint;
    doi := false;
    foreach it in array array['tien_mat', 'chuyen_khoan'] loop
      lo := coalesce((v -> 'n' ->> it)::bigint, 0); ln := coalesce((n ->> it)::bigint, 0);
      continue when lo = ln;
      doi := true;
      g := null;
      select * into g from public.gap_decisions x where x.report_id = r.id and x.item = it and x.sua_thang order by x.id limit 1 for update;
      bo := case when g.id is null then 0 when g.kind = 'thu_khac' then g.amount else -g.amount end;
      xl := exists (select 1 from public.app__gap238_xl(r.id) z where z.item = it);
      if not xl then
        -- tệp 343 (anh Tiến 23/12 "Tự mở lại ca"): ca chưa có xử lý lệch nào mà sửa xong lệch quá 5.000 → ca tự mở lại, quản lý xử lý rồi Hoàn thành lại
        mo := abs(ln) > 5000 and exists (select 1 from public.stc_ca_done d where d.report_id = r.id);
        if mo then perform public.app__ct_ca_mo_lai(r.id, why, 'Sửa khoản'); end if;
        kq := kq || jsonb_build_array(jsonb_build_object('report_id', r.id, 'item', it, 'lech_cu', lo, 'lech_moi', ln, 'bu_cu', 0, 'bu_moi', 0, 'xu_ly', false, 'mo_lai', mo));
        continue;
      end if;
      h := public.app__sua_thang_h(r.id, it, lo);
      nh := h + case when abs(lo - h) <= 5000 then ln - lo else 0 end;
      nh := greatest(least(nh, greatest(0, ln)), least(0, ln));
      bn := bo + (nh - h);
      if bn = 0 then
        if g.id is not null then
          delete from public.gap_decisions where id = g.id;
          if g.fin_entry_id is not null then delete from public.fin_entries where id = g.fin_entry_id; end if;
        end if;
      elsif bn is distinct from bo or g.id is null then
        kd := case when bn > 0 then 'thu_khac' else 'quan_chiu' end;
        cat := public.app__fin_nhom(kd);
        if cat is null then raise exception 'Chưa có nhóm "%". Vào Cài đặt › Loại & nhóm thu chi tạo nhóm này.', case when kd = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end; end if;
        nt := case when kd = 'quan_chiu' then 'Âm tiền ' else 'Tiền dư ' end || public.app__ca_item_label(it) || ' – ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM')
              || ' · sửa thẳng ở Chốt tháng · ' || why;
        eid := g.fin_entry_id;
        if eid is not null and exists (select 1 from public.fin_entries e where e.id = eid) then
          update public.fin_entries set kind = case when kd = 'quan_chiu' then 'chi' else 'thu' end, category_id = cat, amount = abs(bn), note = nt, pay_method = it,
                 updated_by = a.id, updated_at = public.vn_now_text() where id = eid;
        else
          insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
          values (r.branch_id, r.work_date, case when kd = 'quan_chiu' then 'chi' else 'thu' end, cat, abs(bn), nt, it, a.id, a.id, true) returning id into eid;
        end if;
        if g.id is null then
          insert into public.gap_decisions(report_id, item, kind, amount, reason, fin_entry_id, created_by, sua_thang)
          values (r.id, it, kd, abs(bn), why, eid, a.id, true);
        else
          update public.gap_decisions set kind = kd, amount = abs(bn), reason = why, fin_entry_id = eid where id = g.id;
        end if;
      end if;
      kq := kq || jsonb_build_array(jsonb_build_object('report_id', r.id, 'item', it, 'lech_cu', lo, 'lech_moi', ln, 'bu_cu', bo, 'bu_moi', bn, 'xu_ly', true));
    end loop;
    -- như app__gap238_kiem: ca đã Hoàn thành, số đổi → phiếu lệch nhỏ web tự tạo tính lại theo số mới (chỉ mục chưa có xử lý)
    if doi and exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
      begin
        perform public.app__gap_auto_clear(r.id);
        perform public.app__gap_auto_small(r.id, (select d.by_account from public.stc_ca_done d where d.report_id = r.id));
      exception when others then
        begin perform public.app_log('lech_nho_loi', 'report=' || r.id || ' sua thang: ' || sqlerrm); exception when others then null; end;
      end;
    end if;
    j := jsonb_set(j, array[k], v || jsonb_build_object('n', public.app__gap238_tien(r.id),
           'x', coalesce((select jsonb_object_agg(z.item, true) from public.app__gap238_xl(r.id) z), '{}'::jsonb)));
  end loop;
  perform set_config('app.gap238', j::text, true);
  return kq;
end $function$;

CREATE OR REPLACE FUNCTION public.app__fund_alert_ca_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- tệp 343: nhắc quỹ tiền mặt quá mức mỗi khi một ca Hoàn thành đối soát (mỗi quán tối đa 1 lần / ngày — app__fund_alert tự chặn); lỗi nhắc không chặn Hoàn thành
  begin perform public.app__fund_alert((select x.branch_id from public.shift_reports x where x.id = NEW.report_id)); exception when others then null; end;
  return null;
end $function$;
revoke all on function public.app__fund_alert_ca_trg() from public, anon, authenticated;
drop trigger if exists fund_alert_ca on public.stc_ca_done;
create trigger fund_alert_ca after insert on public.stc_ca_done for each row execute function public.app__fund_alert_ca_trg();

CREATE OR REPLACE FUNCTION public.app_fin_overview(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare j jsonb := '[]'::jsonb; b record; x jsonb;
begin
  perform public.app__fin_month_ok(p_month);
  -- bước 128: vòng lặp → app__fin_full đúng 1 lần mỗi cơ sở (bản cũ "cross join lateral (select app__fin_full(…) as j)" bị gọi 6 lần / cơ sở)
  for b in select br.id, coalesce(br.display_code, br.code) code, br.name from public.branches br
            where br.status = 'Đang hoạt động' and public.app__fin_can(br.id) order by br.sort_order loop
    x := public.app__fin_full(b.id, p_month);
    j := j || jsonb_build_array(jsonb_build_object('branch_id', b.id, 'code', b.code, 'name', b.name,
           'revenue', x -> 'revenue', 'totals', x -> 'totals', 'cash', x -> 'cash', 'shortfalls', x -> 'shortfalls', 'closed', x -> 'closed', 'recon', x -> 'recon',
           -- tệp 343: số lệch tiền rút về của khung "Tiền rút về cuối tháng" (cùng hàm với trang từng quán) thay 2 cột công thức cũ
           'rut', (select jsonb_build_object('ready', t -> 'ready',
                     'tm', jsonb_build_object('gap', t -> 'tm' -> 'gap', 'gap_tam', t -> 'tm' -> 'gap_tam', 'book', t -> 'tm' -> 'book', 'n', jsonb_array_length(coalesce(t -> 'tm' -> 'slips', '[]'))),
                     'ck', jsonb_build_object('gap', t -> 'ck' -> 'gap', 'gap_tam', t -> 'ck' -> 'gap_tam', 'book', t -> 'ck' -> 'book', 'n', jsonb_array_length(coalesce(t -> 'ck' -> 'slips', '[]'))))
                     from (select public.app__fin_rut(b.id, p_month, x -> 'moves') t) q)));
  end loop;
  return j;
end $function$;

CREATE OR REPLACE FUNCTION public.app__tien_dk(p_branch bigint, p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d0 text := p_month || '-01'; d1 text := public.app__thang_cuoi(p_month); kk jsonb; ca jsonb; dp jsonb; tp jsonb; nk jsonb; xl jsonb; n_mv int; n_cat int; n_fe int; n_gap int; n_du int; n int; it jsonb := '[]'; xem jsonb := '[]';   -- lct6_277: xem = việc để xem, không chặn
begin
  kk := public.app__fin_chan(p_branch, p_month);
  -- 1. Phiếu chốt ca (anh Tiến chốt 03/12): ca dự kiến chưa có phiếu (chưa ghi "Quán nghỉ" / lý do — app__fin_chan.thieu_phieu)
  --    + phiếu đang chốt dở chưa gửi (như app__fin_missing.in_progress; ở đây lấy mọi phiếu chưa 'hoan_thanh' cho chắc)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_gui') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into dp from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status <> 'hoan_thanh';
  tp := coalesce(kk -> 'thieu_phieu', '[]');
  n := jsonb_array_length(dp) + jsonb_array_length(tp);
  it := it || public.app__tien_viec('phieu', 'Phiếu chốt ca', n, 'Mọi ca của tháng đã có phiếu chốt ca và đã gửi',
          concat_ws(' · ', case when jsonb_array_length(tp) > 0 then jsonb_array_length(tp) || ' ca chưa có phiếu (ghi "Quán nghỉ" / lý do nếu không mở)' end,
                           case when jsonb_array_length(dp) > 0 then jsonb_array_length(dp) || ' phiếu đang chốt dở chưa gửi' end),
          dp || (select coalesce(jsonb_agg(t || jsonb_build_object('state', 'thieu')), '[]') from jsonb_array_elements(tp) t));
  -- lct6_277: mục Phiếu chốt ca trả thêm chua_mo (quán chưa có phiếu nào đã gửi, tháng đã hết, còn ca thiếu → được bấm "Quán chưa mở cả tháng")
  --   và thang_ghi (số ca đã ghi bằng nút đó — để Bỏ ghi cả tháng)
  it := jsonb_set(it, array[(jsonb_array_length(it) - 1)::text], (it -> -1) || jsonb_build_object(
          'chua_mo', jsonb_array_length(tp) > 0 and p_month < to_char(public.vn_now(), 'YYYY-MM')
                     and not exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'),
          'thang_ghi', (select count(*) from public.ca_thieu_phieu c where c.branch_id = p_branch and c.work_date between d0 and d1 and c.ca_thang)));
  -- 2. Đối soát ca: ca đã gửi mà chưa có dấu Hoàn thành đối soát (stc_ca_done — không theo recon_status)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'date', r.work_date, 'shift', r.shift, 'state', 'chua_xong') order by r.work_date, array_position(public.app__shifts(), r.shift)), '[]')
    into ca from public.shift_reports r
   where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'
     and not exists (select 1 from public.stc_ca_done x where x.report_id = r.id);
  it := it || public.app__tien_viec('ca', 'Đối soát ca', jsonb_array_length(ca), 'Mọi ca đã gửi đều Hoàn thành đối soát',
          jsonb_array_length(ca) || ' ca chưa Hoàn thành đối soát', ca);
  -- 3. Nợ khách phát sinh trong tháng chưa xử lý (anh Tiến chốt 03/12; đếm như app__fin_chan.no_khach: chưa thu / chưa chuyển trừ lương)
  nk := coalesce(kk -> 'no_khach', '[]');
  it := it || public.app__tien_viec('no_khach', 'Nợ khách', jsonb_array_length(nk), 'Không còn nợ khách của tháng chưa xử lý',
          jsonb_array_length(nk) || ' khoản nợ khách chưa thu / chưa trừ lương · ' || public.app__vnd((select coalesce(sum((x ->> 'amount')::bigint), 0) from jsonb_array_elements(nk) x)::bigint), nk);
  -- 4. Xếp hạng mục: luân chuyển của ca chưa xếp + khoản trong ca chưa nhóm + khoản ngoài ca chưa nhóm
  select count(*) into n_mv from public.app__tc_moves_x(p_branch, d0, d1) m
    left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
   where coalesce(fc.checked, 0) = 0 and coalesce(m.auto, '') <> 'muon';
  select count(*) into n_fe from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null;
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'date', e.entry_date, 'amount', e.amount, 'note', e.note) order by e.entry_date, e.id), '[]')   -- khoản ngoài ca chưa nhóm (tối đa 200)
    into xl from (select * from public.fin_entries e where e.branch_id = p_branch and e.entry_date between d0 and d1 and e.category_id is null order by e.entry_date, e.id limit 200) e;
  n_cat := coalesce((public.app__fin_full(p_branch, p_month) -> 'totals' ->> 'uncat')::int, 0);
  -- tệp 343: đếm đúng số dòng của danh sách (trước cộng n_mv + n_cat nên một khoản vừa chưa xem vừa chưa có mục bị đếm 2 lần); n = 0 ⇔ số cũ = 0
  select count(*) into n from public.app__tc_moves_x(p_branch, d0, d1) m
    left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
   where coalesce(m.auto, '') <> 'muon' and (coalesce(fc.checked, 0) = 0 or (fc.category_id is null and coalesce(fc.excluded, 0) = 0));
  n := case when n_mv + n_cat + n_fe > 0 then greatest(n + n_fe, 1) else 0 end;
  select xl || coalesce(jsonb_agg(jsonb_build_object('report_id', m.report_id, 'mkey', m.mkey, 'date', m.work_date, 'shift', m.shift, 'amount', m.amount, 'note', m.note)
                           order by m.work_date, m.report_id, m.ord), '[]') into xl   -- tệp 282 (L3): khoản trong ca chưa xếp
    from (select m.* from public.app__tc_moves_x(p_branch, d0, d1) m
            left join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
           where coalesce(m.auto, '') <> 'muon'
             and (coalesce(fc.checked, 0) = 0 or (fc.category_id is null and coalesce(fc.excluded, 0) = 0 /* 290: cả khoản thu */))
           order by m.work_date, m.report_id, m.ord limit 200) m;
  it := it || public.app__tien_viec('xep', 'Xếp hạng mục', n, 'Mọi khoản thu chi đã xếp hạng mục', n || ' khoản thu chi chưa xếp hạng mục', xl);
  -- 5. Chênh lệch ca chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)
  n_gap := public.app__gap_pending(p_branch, d0, d1);
  n_du := jsonb_array_length(coalesce(kk -> 'ca_du', '[]'));
  -- tệp 343: con số ghi theo CA (trước đếm theo dòng: ca × loại tiền + đề nghị ghép); bằng 0 ⇔ số cũ bằng 0
  if n_gap + n_du > 0 then
    n_gap := greatest(1, (select count(distinct z.id)::int from (
        select g.report_id id from public.app__gap_rows(p_branch, d0, d1) g where g.kind = 'thieu' and g.state in ('cho_tien', 'cho_gan', 'cho_no')
        union select mm.short_report from public.gap_matches mm join public.shift_reports x on x.id = mm.short_report
               where mm.branch_id = p_branch and mm.status = 'cho_duyet' and x.work_date between d0 and d1
        union select (u ->> 'id')::bigint from jsonb_array_elements(coalesce(kk -> 'ca_du', '[]')) u) z));
    n_du := 0;
  end if;
  it := it || public.app__tien_viec('lech', 'Chênh lệch ca', n_gap + n_du, 'Không còn chênh lệch ca chờ xử lý',
          (n_gap + n_du) || ' ca còn chênh lệch chờ xử lý (chờ tiền về / chờ gán / ghép chờ duyệt / dư để sau)', coalesce(kk -> 'ca_du', '[]'));
  -- 6b. Tài khoản khớp ngân hàng (anh Tiến chốt 03/12): ngày lệch ĐẦU TIÊN + số lệch; list = mọi ngày lệch
  select coalesce(jsonb_agg(jsonb_build_object('date', g.d, 'so', g.so, 'bank', g.bank, 'lech', g.lech) order by g.d), '[]') into xl
    from public.app__tien_ngan_hang(p_branch, p_month) g where g.lech <> 0;
  it := it || public.app__tien_viec('ngan_hang', 'Tài khoản khớp ngân hàng', jsonb_array_length(xl), 'Tài khoản khớp số dư ngân hàng mọi ngày kế toán đã nhập',
          case when jsonb_array_length(xl) > 0 then 'Tài khoản lệch ngân hàng từ ngày ' || to_char((xl -> 0 ->> 'date')::date, 'DD/MM') || ': sổ '
            || case when (xl -> 0 ->> 'lech')::bigint < 0 then 'thiếu ' else 'thừa ' end || public.app__vnd(abs((xl -> 0 ->> 'lech')::bigint))
            || ' (sổ ' || public.app__vnd((xl -> 0 ->> 'so')::bigint) || ' · ngân hàng ' || public.app__vnd((xl -> 0 ->> 'bank')::bigint) || ')'
            || case when jsonb_array_length(xl) > 1 then ' · ' || jsonb_array_length(xl) || ' ngày lệch' else '' end end, xl);
  -- lct6_277: 7. Hàng kho tổng (anh Tiến chốt 03/12: phần của quản lý chặn Chốt tiền): hàng tới chưa nhận / quản lý chưa đối soát
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'date', k.d, 'doc_no', k.doc_no, 'buoc', k.buoc) order by k.d, k.id), '[]') into xl
    from public.app__tien_kho(p_branch, p_month) k where k.ai = 'ql';
  n := (select count(*) from jsonb_array_elements(xl) x where x ->> 'buoc' = 'chua_nhan');
  it := it || public.app__tien_viec('kho', 'Hàng kho tổng', jsonb_array_length(xl), 'Mọi lần hàng kho tổng giao trong tháng đã nhận và quản lý đã đối soát',
          concat_ws(' · ', case when n > 0 then n || ' lần hàng tới chưa nhận' end,
                           case when jsonb_array_length(xl) - n > 0 then (jsonb_array_length(xl) - n) || ' lần nhận chưa quản lý đối soát' end), xl);
  -- lct6_277: việc để xem (KHÔNG chặn Chốt tiền): kế toán, Chốt tháng hàng hoá, hàng thiếu chờ giao bù
  select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'date', k.d, 'doc_no', k.doc_no, 'buoc', k.buoc) order by k.d, k.id), '[]') into xl
    from public.app__tien_kho(p_branch, p_month) k where k.ai = 'kt';
  xem := xem || jsonb_build_array((public.app__tien_viec('kho_kt', 'Kế toán ghép hoá đơn và đối soát hàng', jsonb_array_length(xl), 'Kế toán đã xong mọi lần nhận hàng của tháng',
          jsonb_array_length(xl) || ' lần nhận hàng chờ kế toán (hoá đơn bù / ghép hoá đơn kho / đối soát)', xl) -> 0) || jsonb_build_object('ai', 'kt'));
  -- tệp 292: bỏ việc Chốt tháng hàng hoá (anh Tiến 08/12: trả kho theo từng phiếu)
  n := (select count(*) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id
         where i.branch_id = p_branch and f.kind = 'bu' and f.status = 'cho' and left(i.work_date, 7) <= p_month);
  xem := xem || jsonb_build_array((public.app__tien_viec('giao_bu', 'Hàng thiếu chờ kho giao bù', n, 'Không có hàng thiếu chờ kho giao bù',
          n || ' món thiếu chờ kho giao bù (kho luôn giao bù, không trừ tiền)') -> 0) || jsonb_build_object('ai', 'nhac'));
  -- 6. Tháng đã hết
  it := it || public.app__tien_viec('het', 'Hết tháng', case when p_month < to_char(public.vn_now(), 'YYYY-MM') then 0 else 1 end, 'Tháng đã kết thúc', 'Hết tháng mới Chốt tiền được');
  return jsonb_build_object('ok', not exists (select 1 from jsonb_array_elements(it) v where not (v ->> 'ok')::boolean), 'items', it, 'xem', xem);
end $function$;


insert into public.app_migrations(file) values ('343_tien_vung_khoa_ra_soat.sql') on conflict (file) do nothing;
