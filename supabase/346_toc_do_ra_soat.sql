-- 346 — Tốc độ (hạng mục 9, kiểm tra toàn bộ 23/12/2026). CHỈ đổi cách tính cho nhanh — kết quả trả về giữ nguyên từng số, không đổi luật, không đổi quyền.
--   1. Chốt tiền (app__tien_ngan_hang): sổ quỹ chuyển khoản dựng một lần thay vì dựng lại cho từng ngày.
--   2. Hàng hoá (app__nh_json, app_nh_list): tra tên một lần mỗi tài khoản / phiếu; danh sách "còn thiếu bước" lọc trước rồi mới dựng phiếu;
--      quyền xem theo cơ sở hỏi một lần mỗi cơ sở.
--   Thân hàm lấy từ máy chủ sau tệp 343 (pg_get_functiondef, 23/12/2026), chỉ sửa đúng chỗ ghi "346".
--   Bài so trước / sau (md5 từng lệnh, mọi cơ sở × tháng × mọi vai): kiem_tra/toc_do/t05_toc_do_346.sql.
--   Không tạo bảng, không tạo chỉ mục, không đổi quyền gọi. Chạy lại nhiều lần không sao.

-- Chốt an toàn khi nhiều phiên cùng làm: ba hàm dưới đây phải đang là bản mà tệp này dựa vào (hoặc đã là bản 346 — chạy lại).
--   Nếu tệp khác vừa sửa một trong ba hàm thì DỪNG, không đè — ghép tay phần "346" vào thân hàm mới rồi sửa mã md5 ở đây.
do $$
declare x record;
begin
  for x in select * from (values
      ('app__tien_ngan_hang', '833898bfca18c17f3fbc2c3376e03caf', 'e38f0e8bfbbc9170de5da00ceda79561'),
      ('app__nh_json',        'c6aa584e4f46933a0036956221b8c706', '78cbb084907703904bfccce723df7a5e'),
      ('app_nh_list',         'f5507e278c39084e8ee6624a6a50a839', 'aa82ed4629c058dea9aa36ce2ad1cdfb')) v(ten, cu, moi) loop
    if not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = x.ten and md5(p.prosrc) in (x.cu, x.moi)) then
      raise exception '346: hàm % trên máy chủ không còn là bản tệp 346 dựa vào (tệp khác vừa sửa?) — ghép tay rồi mới chạy.', x.ten;
    end if;
  end loop;
end $$;

-- ===== 1. Chốt tiền (Chốt tháng từng quán) — app_fin_tien_xem → app__tien_dk → app__tien_ngan_hang =====
-- Trước: với MỖI ngày kế toán đã nhập đủ số dư ngân hàng, gọi app__fund_balance(quán, 'chuyen_khoan', ngày) — mỗi lần dựng lại
--   cả sổ quỹ từ ngày bắt đầu quỹ (app__fund_rows → app__fund_rows_goc + app__fund_lech), và gọi thêm app__fund_lech một lần nữa.
--   Một tháng ~19 ngày có số ngân hàng ⇒ app__fund_ca_all chạy ~80 lần (80% thời gian của trang).
-- Sau: dựng sổ quỹ MỘT lần tới cuối tháng (fr) rồi cộng dồn tới từng ngày; app__fund_lech một lần (fl).
--   Đúng bằng số cũ vì mọi dòng của app__fund_rows(quán, đầu quỹ, X) chỉ lọc theo ngày của chính dòng đó (<= X), không phụ thuộc X:
--   app__fund_rows(đầu quỹ, ngày) = các dòng có d <= ngày của app__fund_rows(đầu quỹ, cuối tháng), với ngày <= cuối tháng.
--   ⚠ Nếu sau này app__fund_rows / app__fund_rows_goc có dòng mà SỐ TIỀN phụ thuộc ngày kết thúc (p_to) thì phải xem lại chỗ này.
create or replace function public.app__tien_ngan_hang(p_branch bigint, p_month text)
returns table(d text, so bigint, bank bigint, lech bigint) language sql stable security definer set search_path = public as $$
  with k as (select p_month || '-01' d0, public.app__thang_cuoi(p_month) d1),
       cuoi as (select distinct on (r.work_date) r.* from public.shift_reports r, k
                 where r.branch_id = p_branch and r.work_date between k.d0 and k.d1
                 order by r.work_date, array_position(public.app__shifts(), r.shift) desc, r.id desc),
       nh as (select c.work_date d, c.id, public.app__kt_bank_sum(c) b from cuoi c),
       du as (select nh.d, (select sum(x.closing) from public.bank_account_balances x where x.report_id = nh.id and x.closing is not null)::bigint bank
                from nh where coalesce((nh.b ->> 'account_count')::int, 0) > 0 and (nh.b ->> 'entered')::int = (nh.b ->> 'account_count')::int),
       -- tiền CK từng ca (app__fund_ca_all): amount = số sổ tính, that = số ngân hàng thật của ca (null khi chưa có)
       ca as (select c.d, c.amount, c.that, exists (select 1 from public.stc_ca_done z where z.report_id = c.report_id) done
                from k, public.app__fund_ca_all(p_branch, public.app__fund_start(), k.d1) c where c.pm = 'chuyen_khoan'),
       -- 346: sổ quỹ chuyển khoản của quán từ đầu quỹ tới cuối tháng, dựng một lần (trước: app__fund_balance dựng lại cho từng ngày)
       mo as materialized (select coalesce((select o.amount from public.fund_openings o where o.branch_id = p_branch and o.method = 'chuyen_khoan'), 0) a),
       fr as materialized (select r.d, r.amount from k, public.app__fund_rows(p_branch, public.app__fund_start(), k.d1) r where r.method = 'chuyen_khoan'),
       fl as materialized (select l.d, l.gap from public.app__fund_lech(p_branch) l where l.method = 'chuyen_khoan' and l.gap <> 0 and l.d >= public.app__fund_start()),
       s as (select du.d, du.bank,
                    (((select mo.a from mo) + coalesce((select sum(fr.amount) from fr where fr.d <= du.d), 0))::bigint   -- 346: = app__fund_balance(p_branch, 'chuyen_khoan', du.d)
                     + coalesce((select sum(w.amount) from public.fund_withdrawals w left join public.shift_reports wr on wr.id = w.report_id
                                  where w.branch_id = p_branch and w.method = 'chuyen_khoan' and w.wdate <= du.d
                                    and ((w.report_id is not null and wr.work_date > du.d) or (w.report_id is null and w.kind = 'cuoi_thang' and w.wdate = du.d))), 0)
                     + coalesce((select sum(fl.gap) from fl where fl.d = du.d), 0)   -- 346: app__fund_lech gọi một lần (fl)
                     - coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date <= du.d and v.work_date > du.d), 0)
                     + coalesce((select sum(lr.amount) from public.bank_late_receipts lr join public.shift_reports o on o.id = lr.origin_report_id join public.shift_reports v on v.id = lr.arrived_report_id
                                  where o.branch_id = p_branch and o.work_date > du.d and v.work_date <= du.d), 0)
                     -- ghép ca qua ngày: ca đã Hoàn thành mà sổ tính khác ngân hàng thật của ca (lệch ghép bù ca ngày sau) → so theo số thật của ca
                     + coalesce((select sum(case when ca.done and ca.that is not null then ca.that - ca.amount else 0 end) from ca where ca.d <= du.d), 0)
                     -- ca đã gửi chưa Hoàn thành đối soát: sổ chưa tính (tệp 270) nhưng tiền đã vào ngân hàng → cộng số thật của ca (mục "Đối soát ca" đã chặn riêng)
                     + coalesce((select sum(case when not ca.done then coalesce(ca.that, 0) else 0 end) from ca where ca.d <= du.d), 0))::bigint so
               from du where du.d >= public.app__fund_start())
  select s.d, s.so, s.bank, (s.so - s.bank)::bigint from s order by s.d $$;
revoke all on function public.app__tien_ngan_hang(bigint, text) from public, anon, authenticated;

-- ===== 2. Hàng hoá — app_nh_list, app__nh_json =====
-- (a) app__nh_json: tên người (soát món, kế toán soát, chụp ảnh, tạo / nhận / đối soát phiếu…) trước gọi app__acc_name cho TỪNG dòng hàng
--     (Chủ mở Hàng hoá tháng 12: 8.408 lần tra tên). Nay tra một lần cho mỗi tài khoản có trong phiếu (v_ten) rồi lấy theo mã — vẫn là app__acc_name nên chữ y nguyên.
create or replace function public.app__nh_json(i public.delivery_invoices, p_money boolean) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare lines jsonb; photos jsonb; n_mis int; n_unph int; n_unchk int; n_lines int; miss text[] := '{}'; res text; today text := public.app__nh_today();
        v_ten jsonb;   -- 346: tên các tài khoản có trong phiếu này, tra MỘT lần (trước: app__acc_name cho từng dòng hàng, 2 lần mỗi dòng)
begin
  select jsonb_object_agg(x.id::text, public.app__acc_name(x.id)) into v_ten
    from (select l.checked_by id from public.delivery_lines l where l.invoice_id = i.id
          union select l.kt_checked_by from public.delivery_lines l where l.invoice_id = i.id
          union select p.created_by from public.delivery_receipt_photos p where p.invoice_id = i.id
          union select u from unnest(array[i.created_by, i.received_by, i.recon_by, i.deliv_by, i.kt_by, i.ivt_by, i.plan_by, i.truoc_by, i.truoc_recv_by]) u) x
   where x.id is not null;
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'sort', l.sort, 'code', l.code, 'name', l.name, 'unit', l.unit,
           'qty_invoice', l.qty_invoice, 'price', case when p_money then l.price end, 'amount', case when p_money then l.amount end,
           'qty_received', l.qty_received, 'qty_checked', l.qty_checked, 'qty', coalesce(l.qty_checked, l.qty_received),
           'check_note', l.check_note, 'checked_by', (v_ten ->> (l.checked_by)::text), 'checked_at', l.checked_at,
           'photos', (select count(*) from public.delivery_photo_lines pl where pl.line_id = l.id),
           'split_qty', l.split_qty, 'split_to', l.split_to, 'doi_tu', l.doi_tu, 'qty_plan', l.qty_plan, 'qty_truoc', l.qty_truoc, 'qty_truoc_nhan', l.qty_truoc_nhan,   -- tệp 271
           'bu_link', bk.bl, 'bu_co', public.app__gh_bu_co(i, l),   -- tệp 324
           'kt_checked_at', l.kt_checked_at, 'kt_checked_by', (v_ten ->> (l.kt_checked_by)::text), 'kt_qty', l.kt_qty, 'kt_note', l.kt_note, 'ql_qty', l.ql_qty, 'ql_note', l.ql_note) order by l.sort, l.id), '[]'),   -- tệp 223
         count(*),
         count(*) filter (where i.state <> 'dang_chuyen' and (case when l.split_qty is null then l.qty_invoice is distinct from (coalesce(l.qty_checked, l.qty_received) - bk.bl)
                                 else l.qty_invoice is not null and l.qty_invoice <> (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0) - bk.bl) end)
                           and not (l.qty_invoice is null and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0) - bk.bl) = 0)),   -- tệp 324: trừ phần đã ghi là hàng giao bù
         count(*) filter (where i.state <> 'dang_chuyen' and coalesce(l.qty_checked, l.qty_received, 0) > 0
                           and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id)),
         count(*) filter (where i.state <> 'dang_chuyen' and l.checked_at is null)
    into lines, n_lines, n_mis, n_unph, n_unchk
    from public.delivery_lines l
    cross join lateral (select public.app__gh_bu_link_eff(i, l) as bl) bk
   where l.invoice_id = i.id;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'path', p.path, 'by', (v_ten ->> (p.created_by)::text), 'at', p.created_at,
           'lines', coalesce((select jsonb_agg(pl.line_id) from public.delivery_photo_lines pl where pl.photo_id = p.id), '[]')) order by p.id), '[]')
    into photos from public.delivery_receipt_photos p where p.invoice_id = i.id;
  -- ⚠ 346: app_nh_list.open lọc trước bằng đúng 4 lý do "missing" dưới đây — thêm / đổi lý do thì sửa cả điều kiện lọc trước ở app_nh_list.
  if i.cu_at is not null then n_unph := 0; end if;   -- tệp 292: phiếu cũ nhập bù không có ảnh nhận hàng
  if i.state = 'dang_chuyen' and i.work_date < today then miss := miss || 'Chưa báo nhận hàng'::text; end if;
  if i.state = 'cho_hoa_don' then miss := miss || 'Thiếu hóa đơn'::text; end if;
  if n_unph > 0 then miss := miss || ('Thiếu ảnh ' || n_unph || ' món'); end if;
  if i.state <> 'dang_chuyen' and n_unchk > 0 then miss := miss || ('Chưa đối soát ' || n_unchk || ' món'); end if;
  res := case when i.state = 'dang_chuyen' then null when i.state = 'cho_hoa_don' then 'cho_hoa_don' when n_mis = 0 then 'du' else 'lech' end;
  return jsonb_build_object('id', i.id, 'kind', i.kind, 'state', i.state, 'result', res, 'doc_no', i.doc_no, 'branch_id', i.branch_id,
    'branch_code', (select coalesce(b.display_code, b.code) from public.branches b where b.id = i.branch_id),
    'work_date', i.work_date, 'ship_at', i.ship_at, 'kho_name', i.kho_name, 'ref', i.ref, 'src_creator', i.src_creator, 'note', i.note,
    'total', case when p_money then i.total end,
    'created_by', (v_ten ->> (i.created_by)::text), 'created_at', i.created_at,
    'received_by', (v_ten ->> (i.received_by)::text), 'received_by_id', i.received_by, 'received_at', i.received_at, 'received_date', i.received_date,
    'received_report_id', i.received_report_id, 'receive_note', i.receive_note,
    'received_shift', (select r.shift from public.shift_reports r where r.id = i.received_report_id),
    'recon_by', (v_ten ->> (i.recon_by)::text), 'recon_at', i.recon_at, 'matched_at', i.matched_at,
    'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and not exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.checked_at is not null),   -- tệp 318: nhân viên sửa tới khi quản lý soát món đầu
    'lines', lines, 'photos', photos, 'n_lines', n_lines, 'n_mismatch', n_mis, 'n_unphoto', n_unph, 'n_unchecked', case when i.state = 'dang_chuyen' then 0 else n_unchk end,
    'missing', to_jsonb(miss), 'complete', i.state = 'da_nhan' and n_unph = 0 and n_unchk = 0,
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.name, 'mime', f.mime, 'size', f.size) order by f.id)
                       from public.delivery_invoice_files f where f.invoice_id = i.id and coalesce(p_money, false)), '[]'))
    || jsonb_build_object('deliv_path', i.deliv_path, 'deliv_note', i.deliv_note, 'deliv_by', (v_ten ->> (i.deliv_by)::text), 'deliv_at', i.deliv_at,
         'bu_path', i.bu_path, 'bu_name', i.bu_name, 'bu_at', i.bu_at, 'has_doc', i.deliv_path is not null or i.bu_path is not null,
         'n_extra', case when i.doc_no is null then 0 else (select count(*) from public.delivery_lines l where l.invoice_id = i.id and l.qty_invoice is null
                          and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0) - public.app__gh_bu_link_eff(i, l)) > 0) end,   -- tệp 324
         'n_fu_done', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.status <> 'cho'))
    || jsonb_build_object('split_from', i.split_from, 'split_from_doc', (select o.doc_no from public.delivery_invoices o where o.id = i.split_from),   -- tệp 211
         'split_to', (select s.id from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1),
         'split_to_doc', (select s.doc_no from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1))
    || jsonb_build_object('kt_at', i.kt_at, 'kt_by', (v_ten ->> (i.kt_by)::text))
    || jsonb_build_object('sua_at', i.sua_at, 'ivt_at', i.ivt_at, 'ivt_by', (v_ten ->> (i.ivt_by)::text), 'ivt_tu_dong', i.ivt_at is not null and i.ivt_by is null,   -- tệp 318
         'kt_bat_dau', i.kt_at is not null or exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.kt_checked_at is not null),
         'thieu', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'got', public.app__gh_bu_got(f.id),
                    'cho_ql', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is null),
                    'cho_kt', (select count(*) from public.delivery_bu_items x where x.followup_id = f.id and x.checked_at is not null and x.kt_at is null),   -- tệp 322
                    'items', public.app__gh_bu_items(f.id)) order by f.id)
                  from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'cho'), '[]'),
         'bu_da', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'unit', f.unit, 'qty', f.qty, 'items', public.app__gh_bu_items(f.id)) order by f.id)   -- tệp 322: món đã nhận bù đủ (kế toán bỏ chốt được tới khi tích Nhập kho IVT)
                  from public.delivery_followups f where f.invoice_id = i.id and f.kind = 'bu' and f.status = 'xong' and f.resolved_how = 'nhan_bu'), '[]'))
    || jsonb_build_object('cu_at', i.cu_at, 'tt_tick', case when p_money then exists (select 1 from public.hh_ticks t where t.invoice_id = i.id) end,
          'tt_tra', case when p_money then public.app__hh_tra(i.id) end)   -- tệp 292
    || jsonb_build_object('plan_at', i.plan_at, 'plan_by', (v_ten ->> (i.plan_by)::text), 'plan_note', i.plan_note,   -- tệp 271
         'truoc_at', i.truoc_at, 'truoc_by', (v_ten ->> (i.truoc_by)::text), 'truoc_recv_at', i.truoc_recv_at, 'truoc_recv_by', (v_ten ->> (i.truoc_recv_by)::text));   -- tệp 223: kế toán đối soát xong
end $$;
revoke all on function public.app__nh_json(public.delivery_invoices, boolean) from public, anon, authenticated;

-- (b) app_nh_list.open ("phiếu còn thiếu bước", mọi tháng): trước dựng CẢ phiếu (app__nh_json) cho mọi phiếu chưa đối soát rồi mới bỏ phiếu không thiếu gì
--     (tháng 12: dựng 177 phiếu để giữ 11). Nay lọc trước bằng đúng điều kiện làm "missing" có dòng (xem app__nh_json), rồi mới dựng;
--     câu lọc cũ jsonb_array_length(j -> 'missing') > 0 vẫn giữ nguyên phía sau nên danh sách không thể dài hơn / khác thứ tự.
-- (c) quyền xem theo cơ sở app__hh_cs_ok(i.branch_id) trước hỏi cho TỪNG phiếu (quản lý cơ sở: 232 lần, mỗi lần tra bảng phân công) —
--     nay hỏi một lần cho mỗi cơ sở có phiếu (v_ok), cùng hàm đó nên ai thấy quán nào vẫn y như cũ.
create or replace function public.app_nh_list(p_month text, p_branch bigint, p_from text default null, p_to text default null, p_kind text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m boolean; rng boolean; mon text; today text := public.app__nh_today();   -- 346: today cho câu lọc trước của open
        v_ok bigint[];   -- 346: các cơ sở người này được xem (app__hh_cs_ok), hỏi MỘT lần cho mỗi cơ sở thay vì cho từng phiếu
begin
  if not (public.app_can('ke_toan') or public.app_can('doi_soat')) then raise exception 'Bạn không có quyền xem nhập hàng.'; end if;
  rng := public.app__nh_loc_check(p_from, p_to, p_kind);
  if rng then mon := coalesce(p_month, left(p_to, 7)); else mon := p_month; end if;
  perform public.app__fin_month_ok(mon);
  m := public.app__nh_money();
  v_ok := array(select x.b from (select distinct i.branch_id b from public.delivery_invoices i where i.branch_id is not null offset 0) x where public.app__hh_cs_ok(x.b));   -- offset 0: hỏi quyền SAU khi gom cơ sở
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(public.app__nh_json(i, m) order by public.app__nh_loc_date(i, case when rng then p_kind end) desc, i.id desc) from public.delivery_invoices i
                       where (p_branch is null or i.branch_id = p_branch) and (i.branch_id is null or i.branch_id = any(v_ok))   -- tệp 337: quản lý chỉ quán được giao; 346: = app__hh_cs_ok(i.branch_id)
                         and case when rng then public.app__nh_loc_date(i, p_kind) between p_from and p_to else left(i.work_date, 7) = mon end), '[]'),
    'open', coalesce((select jsonb_agg(j order by j ->> 'work_date', (j ->> 'id')::bigint) from (
                        select public.app__nh_json(i, m) j from public.delivery_invoices i where (p_branch is null or i.branch_id = p_branch) and (i.branch_id is null or i.branch_id = any(v_ok))   -- 346: = app__hh_cs_ok(i.branch_id)
                          and (i.state <> 'da_nhan' or i.recon_at is null or exists (select 1 from public.delivery_lines l where l.invoice_id = i.id and coalesce(l.qty_checked, l.qty_received, 0) > 0
                               and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id)))
                          -- 346: chỉ dựng phiếu mà "missing" chắc chắn có dòng — đúng 4 lý do trong app__nh_json:
                          --   Chưa báo nhận hàng · Thiếu hóa đơn · Thiếu ảnh n món (phiếu cũ nhập bù cu_at thì không tính) · Chưa đối soát n món
                          and ((i.state = 'dang_chuyen' and i.work_date < today)
                            or i.state = 'cho_hoa_don'
                            or (i.state <> 'dang_chuyen' and exists (select 1 from public.delivery_lines l where l.invoice_id = i.id
                                  and (l.checked_at is null
                                       or (i.cu_at is null and coalesce(l.qty_checked, l.qty_received, 0) > 0
                                           and not exists (select 1 from public.delivery_photo_lines pl where pl.line_id = l.id))))))
                          offset 0) z
                       where jsonb_array_length(j -> 'missing') > 0), '[]'),
    'by_branch', coalesce((select jsonb_agg(jsonb_build_object('branch_id', b.id, 'code', coalesce(b.display_code, b.code),
                       'total', case when m then (select coalesce(sum(i.total), 0) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = mon and i.doc_no is not null) end,
                       'count', (select count(*) from public.delivery_invoices i where i.branch_id = b.id and left(i.work_date, 7) = mon)) order by b.sort_order)
                     from public.branches b where b.status = 'Đang hoạt động' and public.app__hh_cs_ok(b.id)), '[]'),
    'money', m, 'kt', public.app_can('ke_toan'),
    'range', case when rng then jsonb_build_object('from', p_from, 'to', p_to, 'kind', coalesce(p_kind, 'giao')) end);
end $$;

insert into public.app_migrations(file) values ('346_toc_do_ra_soat.sql') on conflict (file) do nothing;
