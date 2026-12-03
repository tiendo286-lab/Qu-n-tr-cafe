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
