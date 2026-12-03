-- CHẠY THỬ tệp 276 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_276_sinh.py. Chạy ngoài giờ giao ca.
-- 1) Trước → sau khi nạp tệp: tồn TM / TK 30/11 và hôm nay, lãi T11 / T12 từng quán (phải Y NGUYÊN); app_ca_ve_quy của mọi ca từ 01/11 (bỏ phần mới) phải Y NGUYÊN.
-- 2) Phiếu chi chuyển khoản hiện đủ ở 'outs' (đếm theo quán, tháng 11).
-- 3) Ca ca tạm hạ số dư 800000 → thiếu chuyển khoản: phiếu về quỹ lớn hơn phần thiếu bị chặn; đúng phần thiếu thì lưu được, ca hết thiếu; ca không thiếu bị chặn.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu75$
declare ca bigint; u text; b record; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; e text; oid bigint; n int; acc bigint; t0 bigint; t1 bigint; br bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s75(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _v75(lan int, id bigint, v jsonb) on commit drop;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s75 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  insert into _v75 select 1, x.id, public.app_ca_ve_quy(x.id) - 'thieu' - 'outs' - 'can' from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  execute $nap1$
-- Tệp 276 — Luật chốt tiền, đợt "tiền chuyển khoản đi ra trong ca" (anh Tiến chốt 03/12/2026 tối, bấm chọn). VÙNG KHOÁ 1. PHẢI chạy SAU tệp 273.
-- Một chỗ ghi tiền chuyển khoản đi ra ở bước ② Tiền của trang đối soát ca, 3 loại:
--   chi phí quán      → khoản chi chuyển khoản CỦA CA (app_stc_move_save như mọi khoản chi của ca — anh chọn, thay phiếu chi cũ ngoài ca)
--   trả hộ Kho tổng   → Nợ Kho tổng (Nợ CK) của ca (app_stc_ca_debt_save — như cũ)
--   chuyển về quỹ     → phiếu Chuyển tiền về quỹ (tệp 273). Anh chọn: làm được cả khi ca THIẾU chuyển khoản (không chỉ khi ngân hàng nhận âm);
--                        số tiền phiếu không quá phần thiếu (lớn hơn của: phần âm còn lại, phần chuyển khoản còn thiếu).
-- Tệp này chỉ đổi:
--   1. app_ca_ve_quy: trả thêm 'thieu' (phần chuyển khoản còn thiếu theo số ngân hàng) và 'outs' (MỌI phiếu chi chuyển khoản của ca, cả phiếu cũ) — để trang hiện đủ.
--   2. app_ca_ve_quy_save: điều kiện "không còn phần âm thì không làm phiếu" → "không thiếu, không âm thì không làm phiếu" + chặn số tiền lớn hơn phần thiếu.
-- Không đổi cách tính tiền của ca / tồn quỹ (phiếu về quỹ vẫn cộng vào phần chuyển ra của tài khoản như tệp 273).

-- ===== 1. Đọc =====
do $d276$ declare d text; n int;
  a text := $v$    'need', coalesce((am ->> 'con')::bigint, 0) < 0 and r.work_date >= '2026-12-01', 'can', can,$v$;
begin
  d := pg_get_functiondef('public.app_ca_ve_quy(bigint)'::regprocedure);
  if position('ckra_276' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '276: app_ca_ve_quy đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, a || $v$
    -- ckra_276: phần chuyển khoản còn thiếu (theo số ngân hàng, đã tính Nợ CK / phiếu chi / phiếu về quỹ) + mọi phiếu chi chuyển khoản của ca
    'thieu', (select case when coalesce((q.x ->> 'bank_ok')::boolean, false) then greatest(-(q.x ->> 'ck_left')::bigint, 0) end from (select public.app__ca_money(r.id) x) q),
    'outs', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'amount', o.amount, 'note', o.note,
        'category', (select c.name from public.fin_categories c where c.id = o.category_id),
        'account', k.bank || ' ' || k.account_no, 've_quy', w.for_month is not null,
        'month', coalesce(w.for_month, left(w.wdate, 7)), 'status', w.status, 'loan', o.loan_id is not null,
        'by', public.app__acc_name(o.created_by), 'at', o.created_at) order by o.id)
      from public.shift_bank_outs o left join public.fund_withdrawals w on w.id = o.fund_withdrawal_id left join public.bank_accounts k on k.id = o.account_id
     where o.report_id = r.id), '[]'),$v$);
end $d276$;

-- ===== 2. Lưu phiếu về quỹ: làm được khi ca thiếu chuyển khoản =====
do $d276$ declare d text; n int;
  a text := $v$  if rec >= 0 then raise exception 'Ngân hàng ca này không còn phần âm chưa có phiếu — không cần phiếu chuyển tiền về quỹ.'; end if;$v$;
begin
  d := pg_get_functiondef('public.app_ca_ve_quy_save(bigint,jsonb)'::regprocedure);
  if position('ckra_276' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '276: app_ca_ve_quy_save đổi khác dự kiến (% chỗ)', n; end if;
  execute replace(d, a, $v$  -- ckra_276 (anh Tiến 03/12): làm được khi ngân hàng nhận âm HOẶC chuyển khoản của ca còn thiếu; không quá phần lớn hơn của hai phần đó
  rec := greatest(-rec, coalesce((select greatest(-(q.x ->> 'ck_left')::bigint, 0) from (select public.app__ca_money(p_report) x) q
                                  where coalesce((q.x ->> 'bank_ok')::boolean, false)), 0));
  if rec <= 0 then raise exception 'Chuyển khoản của ca này không thiếu và ngân hàng không nhận âm — không cần phiếu chuyển tiền về quỹ.'; end if;
  if amt > rec then raise exception 'Số tiền phiếu (%) lớn hơn phần chuyển khoản còn thiếu của ca (%).', public.app__vnd(amt), public.app__vnd(rec); end if;$v$);
end $d276$;

insert into public.app_migrations(file) values ('276_tien_ck_ra_trong_ca.sql') on conflict (file) do nothing;

$nap1$;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s75 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  insert into _v75 select 2, x.id, public.app_ca_ve_quy(x.id) - 'thieu' - 'outs' - 'can' from public.shift_reports x where x.work_date >= '2026-11-01' and x.status = 'hoan_thanh';
  kq := 'app_ca_ve_quy cũ ' || (select count(*) from _v75 where lan = 1) || ' ca, khác sau khi nạp: ' || (select count(*) from _v75 a join _v75 c on c.lan = 2 and c.id = a.id where a.lan = 1 and a.v is distinct from c.v);
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s75 a join _s75 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma)
      || chr(10) || '   phiếu chi CK của ca tháng 11 (outs): ' || (select coalesce(sum(jsonb_array_length(public.app_ca_ve_quy(r.id) -> 'outs')), 0) from public.shift_reports r where r.branch_id = b.id and left(r.work_date, 7) = '2026-11' and r.status = 'hoan_thanh')
      || ' · trong bảng: ' || (select count(*) from public.shift_bank_outs o join public.shift_reports r on r.id = o.report_id where r.branch_id = b.id and left(r.work_date, 7) = '2026-11');
  end loop;
  -- 3) ca thử: ca đầu tiên chưa Hoàn thành, đủ số liệu (quản lý làm phiếu được), không âm, không thiếu
  select r.id into ca from public.shift_reports r where r.status = 'hoan_thanh' and r.work_date >= '2026-11-01'
     and not exists (select 1 from public.stc_ca_done d where d.report_id = r.id)
     and coalesce((public.app_ca_ve_quy(r.id) ->> 'can')::boolean, false) and coalesce((public.app_ca_ve_quy(r.id) ->> 'thieu')::bigint, -1) = 0
     and coalesce((public.app_ca_ve_quy(r.id) ->> 'con')::bigint, -1) >= 0 order by r.work_date desc, r.id limit 1;
  if ca is null then raise exception 'REPORT>> % (không có ca thử)', kq; end if;
  select branch_id into br from public.shift_reports where id = ca;
  x := public.app_ca_ve_quy(ca);
  kq := kq || chr(10) || '--- ca ' || ca || ' lúc đầu: nhận ' || (x ->> 'received') || ' · còn âm ' || (x ->> 'con') || ' · thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · làm được ' || (x ->> 'can');
  begin perform public.app_ca_ve_quy_save(ca, jsonb_build_object('amount', 100000, 'month', '2026-12', 'xac_nhan', true)); kq := kq || chr(10) || '   ca không thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || '   ca không thiếu: chặn — ' || sqlerrm; end;
  select x2.account_id into acc from public.bank_account_balances x2 where x2.report_id = ca and x2.closing is not null order by x2.account_id limit 1;
  update public.bank_account_balances set closing = closing - 800000 where report_id = ca and account_id = acc;
  x := public.app_ca_ve_quy(ca);
  kq := kq || chr(10) || '   sau khi tạm hạ 800000: nhận ' || (x ->> 'received') || ' · còn âm ' || (x ->> 'con') || ' · thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · cần phiếu (chặn Hoàn thành) ' || (x ->> 'need');
  begin perform public.app_ca_ve_quy_save(ca, jsonb_build_object('amount', 800000 + 1000, 'month', '2026-12', 'xac_nhan', true)); kq := kq || chr(10) || '   lớn hơn phần thiếu: LƯU ĐƯỢC !!!';
  exception when others then kq := kq || chr(10) || '   lớn hơn phần thiếu: chặn — ' || sqlerrm; end;
  t0 := public.app__fund_balance(br, 'chuyen_khoan', nay);
  begin oid := public.app_ca_ve_quy_save(ca, jsonb_build_object('amount', 800000, 'month', '2026-12', 'xac_nhan', true));
    x := public.app_ca_ve_quy(ca); t1 := public.app__fund_balance(br, 'chuyen_khoan', nay);
    kq := kq || chr(10) || '   đúng phần thiếu: lưu phiếu ' || oid || ' · ca còn thiếu ' || coalesce(x ->> 'thieu', 'null') || ' · outs ' || jsonb_array_length(x -> 'outs') || ' (' || (x -> 'outs' -> 0 ->> 'kind') || ', về quỹ ' || (x -> 'outs' -> 0 ->> 've_quy') || ', tháng ' || (x -> 'outs' -> 0 ->> 'month') || ')'
      || ' · tồn TK hôm nay ' || t0 || ' → ' || t1 || ' (đổi ' || (t1 - t0) || '; ca chưa Hoàn thành nên chỉ phiếu rút trừ)';
  exception when others then kq := kq || chr(10) || '   đúng phần thiếu: LỖI !!! ' || sqlerrm; end;
  raise exception 'REPORT>> %', kq;
end $thu75$;
