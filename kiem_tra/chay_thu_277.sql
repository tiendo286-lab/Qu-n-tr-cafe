-- CHẠY THỬ tệp 277 trên máy chủ thật (tự hoàn tác). Sinh bằng kiem_tra/chay_thu_277_sinh.py. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '170s';
do $thu77$
declare u text; b record; kq text := ''; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); x jsonb; n int; e text; llb bigint; lhp bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s77(lan int, noi text, muc text, so bigint) on commit drop;
  create temp table _d77(lan int, noi text, m text, dk jsonb) on commit drop;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s77 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
    insert into _d77 values (1, b.ma, '2026-11', public.app__tien_dk(b.id, '2026-11')), (1, b.ma, '2026-12', public.app__tien_dk(b.id, '2026-12'));
  end loop;
  execute $nap1$
-- Tệp 277 — Luật chốt tiền: DANH SÁCH VIỆC ở Chốt tháng, phần anh Tiến chốt 03/12/2026 (bấm chọn) mà tệp 274 để đợt sau. VÙNG KHOÁ 1. Chạy SAU tệp 274.
--   1. Việc mới CHẶN Chốt tiền: "Hàng kho tổng" — lần hàng kho tổng giao về quán trong tháng (theo ngày giao work_date, như app_hh_month)
--      mà quản lý chưa nhận (hàng tới, còn "đang chuyển") hoặc chưa đối soát (recon_at trống). Anh chọn: "Có, phần của quản lý".
--      Lần nhận đang chờ KẾ TOÁN tải hoá đơn bù (không có ảnh hoá đơn giao, đã ghi lý do — app_gh_recon_done báo "chờ kế toán tải hoá đơn bù")
--      thì không tính cho quản lý (đang kẹt ở kế toán).
--   2. Danh sách để XEM, KHÔNG chặn ('xem' trong app__tien_dk, mỗi mục thêm 'ai' = kt | nhac): kế toán ghép hoá đơn / đối soát / hoá đơn bù,
--      Chốt tháng hàng hoá, hàng thiếu chờ kho giao bù. app_fin_tien_chot vẫn kiểm bằng 'items' như tệp 274 (không đổi).
--   3. Nút "Quán chưa mở cả tháng" (anh chọn "Một nút cho cả tháng"): app_fin_chua_mo_thang ghi "Quán nghỉ" (ca_thieu_phieu, như nút Quán nghỉ)
--      cho MỌI ca thiếu phiếu của tháng, một lần; chỉ khi tháng đã hết và quán chưa có phiếu chốt ca nào ĐÃ GỬI trong tháng; lý do bắt buộc;
--      nhật ký app_log; Bỏ ghi cả tháng được (chỉ gỡ đúng các dòng nút này ghi — cột mới ca_thang). Quyền: như app_fin_thieu_ghi (app__fin_need), không mở thêm.
--   Mục "Phiếu chốt ca" của danh sách trả thêm 'chua_mo' (được bấm nút) và 'thang_ghi' (số ca đã ghi bằng nút).
-- Không đổi cách tính tiền, tồn quỹ, lãi; không đổi bảng tiền; không xoá dữ liệu tiền.

alter table public.ca_thieu_phieu add column if not exists ca_thang boolean not null default false;   -- ghi bằng nút "Quán chưa mở cả tháng"

-- ===== 1. Lần hàng kho tổng của quán trong tháng còn bước chưa xong, ai đang phải làm =====
-- buoc: chua_nhan | chua_doi_soat | cho_hd_bu (chờ kế toán tải hoá đơn bù) | chua_ghep | thua_chua_hd | kt_chua_xong
-- ai: ql (quản lý / nhân viên quán — chặn Chốt tiền) | kt (kế toán — chỉ để xem)
create or replace function public.app__tien_kho(p_branch bigint, p_month text)
 returns table(id bigint, d text, doc_no text, buoc text, ai text) language sql stable security definer set search_path to 'public' as $$
  select i.id, i.work_date, i.doc_no,
         case when i.state = 'dang_chuyen' then 'chua_nhan'
              when i.recon_at is null and i.deliv_path is null and i.bu_path is null and i.deliv_note is not null then 'cho_hd_bu'
              when i.recon_at is null then 'chua_doi_soat'
              when i.doc_no is null then case when i.split_from is not null then 'thua_chua_hd' else 'chua_ghep' end
              else 'kt_chua_xong' end,
         case when i.state = 'dang_chuyen' then 'ql'
              when i.recon_at is null and not (i.deliv_path is null and i.bu_path is null and i.deliv_note is not null) then 'ql'
              else 'kt' end
    from public.delivery_invoices i
   where i.branch_id = p_branch and left(i.work_date, 7) = p_month
     and public.app__hh_step_left(i) is not null
     and not (i.state = 'dang_chuyen' and i.work_date > public.app__nh_today())   -- hàng chưa tới ngày giao
$$;

-- ===== 2. Danh sách việc (vá app__tien_dk của tệp 274, lấy bản đang chạy rồi thay đúng chỗ) =====
do $d277$ declare d text; n int;
  a1 text := $v$n int; it jsonb := '[]';$v$;
  a2 text := $v$  -- 2. Đối soát ca: ca đã gửi$v$;
  a3 text := $v$  -- 6. Tháng đã hết$v$;
  a4 text := $v$'items', it);$v$;
begin
  d := pg_get_functiondef('public.app__tien_dk(bigint,text)'::regprocedure);
  if position('lct6_277' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (khai báo)'; end if;
  if (length(d) - length(replace(d, a2, ''))) / length(a2) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (mục 2)'; end if;
  if (length(d) - length(replace(d, a3, ''))) / length(a3) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (mục 6)'; end if;
  if (length(d) - length(replace(d, a4, ''))) / length(a4) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (return)'; end if;
  d := replace(d, a1, $v$n int; it jsonb := '[]'; xem jsonb := '[]';   -- lct6_277: xem = việc để xem, không chặn$v$);
  d := replace(d, a2, $v$  -- lct6_277: mục Phiếu chốt ca trả thêm chua_mo (quán chưa có phiếu nào đã gửi, tháng đã hết, còn ca thiếu → được bấm "Quán chưa mở cả tháng")
  --   và thang_ghi (số ca đã ghi bằng nút đó — để Bỏ ghi cả tháng)
  it := jsonb_set(it, array[(jsonb_array_length(it) - 1)::text], (it -> -1) || jsonb_build_object(
          'chua_mo', jsonb_array_length(tp) > 0 and p_month < to_char(public.vn_now(), 'YYYY-MM')
                     and not exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'),
          'thang_ghi', (select count(*) from public.ca_thieu_phieu c where c.branch_id = p_branch and c.work_date between d0 and d1 and c.ca_thang)));
$v$ || a2);
  d := replace(d, a3, $v$  -- lct6_277: 7. Hàng kho tổng (anh Tiến chốt 03/12: phần của quản lý chặn Chốt tiền): hàng tới chưa nhận / quản lý chưa đối soát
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
  xem := xem || jsonb_build_array((public.app__tien_viec('hh_chot', 'Chốt tháng hàng hoá', case when exists (select 1 from public.hh_month_closes c where c.month = p_month) then 0 else 1 end,
          'Đã chốt tháng hàng hoá', 'Chưa chốt tháng hàng hoá (Chủ / kế toán bấm ở Hàng hoá, một lần cho mọi quán)') -> 0) || jsonb_build_object('ai', 'kt'));
  n := (select count(*) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id
         where i.branch_id = p_branch and f.kind = 'bu' and f.status = 'cho' and left(i.work_date, 7) <= p_month);
  xem := xem || jsonb_build_array((public.app__tien_viec('giao_bu', 'Hàng thiếu chờ kho giao bù', n, 'Không có hàng thiếu chờ kho giao bù',
          n || ' món thiếu chờ kho giao bù (kho luôn giao bù, không trừ tiền)') -> 0) || jsonb_build_object('ai', 'nhac'));
$v$ || a3);
  d := replace(d, a4, $v$'items', it, 'xem', xem);$v$);
  execute d;
end $d277$;

-- ===== 3. Nút "Quán chưa mở cả tháng" =====
create or replace function public.app_fin_chua_mo_thang(p_branch bigint, p_month text, p_reason text, p_bo boolean default false)
 returns int language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app__fin_need(p_branch); rs text := nullif(trim(coalesce(p_reason, '')), ''); n int; d0 text; d1 text;
begin
  perform public.app__fin_month_ok(p_month);
  d0 := p_month || '-01'; d1 := public.app__thang_cuoi(p_month);
  perform 1 from public.branches where id = p_branch for update;   -- hai người bấm cùng lúc
  if public.app__fin_locked(p_branch, d0) then raise exception 'Tháng này đã CHỐT.'; end if;
  if exists (select 1 from public.fin_money_closes c where c.branch_id = p_branch and c.month = p_month) then
    raise exception 'Tháng này đã Chốt tiền — bấm "Mở lại Chốt tiền" trước.'; end if;
  if coalesce(p_bo, false) then
    delete from public.ca_thieu_phieu where branch_id = p_branch and work_date between d0 and d1 and ca_thang;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'Tháng này chưa ghi "Quán chưa mở cả tháng".'; end if;
    perform public.app_log('ca_thieu_phieu', 'branch=' || p_branch || ' bo_chua_mo_thang ' || n || ' ca ' || p_month || coalesce(' · ' || rs, ''));
    return n;
  end if;
  if rs is null then raise exception 'Ghi lý do (vd: quán chưa khai trương).'; end if;
  if p_month >= to_char(public.vn_now(), 'YYYY-MM') then raise exception 'Hết tháng mới ghi "Quán chưa mở cả tháng" được.'; end if;
  if exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh') then
    raise exception 'Tháng này quán đã có phiếu chốt ca đã gửi — không ghi cả tháng được. Tích từng ca thiếu phiếu rồi bấm "Quán nghỉ".'; end if;
  insert into public.ca_thieu_phieu(branch_id, work_date, shift, kind, reason, by_account, ca_thang)
  select p_branch, t.d, t.shift, 'nghi', rs, a.id, true from public.app__ca_thieu(p_branch, p_month) t where t.kind is null
  on conflict (branch_id, work_date, shift) do nothing;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Không còn ca nào thiếu phiếu trong tháng.'; end if;
  perform public.app_log('ca_thieu_phieu', 'branch=' || p_branch || ' chua_mo_thang ' || n || ' ca ' || p_month || ' · ' || rs);
  return n;
end $$;

revoke all on function public.app__tien_kho(bigint, text) from public, anon, authenticated;
revoke all on function public.app_fin_chua_mo_thang(bigint, text, text, boolean) from public, anon;
grant execute on function public.app_fin_chua_mo_thang(bigint, text, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('277_chot_thang_viec.sql') on conflict (file) do nothing;

$nap1$;
  -- nạp lần hai: chạy lại nhiều lần không lỗi
  execute $nap1$
-- Tệp 277 — Luật chốt tiền: DANH SÁCH VIỆC ở Chốt tháng, phần anh Tiến chốt 03/12/2026 (bấm chọn) mà tệp 274 để đợt sau. VÙNG KHOÁ 1. Chạy SAU tệp 274.
--   1. Việc mới CHẶN Chốt tiền: "Hàng kho tổng" — lần hàng kho tổng giao về quán trong tháng (theo ngày giao work_date, như app_hh_month)
--      mà quản lý chưa nhận (hàng tới, còn "đang chuyển") hoặc chưa đối soát (recon_at trống). Anh chọn: "Có, phần của quản lý".
--      Lần nhận đang chờ KẾ TOÁN tải hoá đơn bù (không có ảnh hoá đơn giao, đã ghi lý do — app_gh_recon_done báo "chờ kế toán tải hoá đơn bù")
--      thì không tính cho quản lý (đang kẹt ở kế toán).
--   2. Danh sách để XEM, KHÔNG chặn ('xem' trong app__tien_dk, mỗi mục thêm 'ai' = kt | nhac): kế toán ghép hoá đơn / đối soát / hoá đơn bù,
--      Chốt tháng hàng hoá, hàng thiếu chờ kho giao bù. app_fin_tien_chot vẫn kiểm bằng 'items' như tệp 274 (không đổi).
--   3. Nút "Quán chưa mở cả tháng" (anh chọn "Một nút cho cả tháng"): app_fin_chua_mo_thang ghi "Quán nghỉ" (ca_thieu_phieu, như nút Quán nghỉ)
--      cho MỌI ca thiếu phiếu của tháng, một lần; chỉ khi tháng đã hết và quán chưa có phiếu chốt ca nào ĐÃ GỬI trong tháng; lý do bắt buộc;
--      nhật ký app_log; Bỏ ghi cả tháng được (chỉ gỡ đúng các dòng nút này ghi — cột mới ca_thang). Quyền: như app_fin_thieu_ghi (app__fin_need), không mở thêm.
--   Mục "Phiếu chốt ca" của danh sách trả thêm 'chua_mo' (được bấm nút) và 'thang_ghi' (số ca đã ghi bằng nút).
-- Không đổi cách tính tiền, tồn quỹ, lãi; không đổi bảng tiền; không xoá dữ liệu tiền.

alter table public.ca_thieu_phieu add column if not exists ca_thang boolean not null default false;   -- ghi bằng nút "Quán chưa mở cả tháng"

-- ===== 1. Lần hàng kho tổng của quán trong tháng còn bước chưa xong, ai đang phải làm =====
-- buoc: chua_nhan | chua_doi_soat | cho_hd_bu (chờ kế toán tải hoá đơn bù) | chua_ghep | thua_chua_hd | kt_chua_xong
-- ai: ql (quản lý / nhân viên quán — chặn Chốt tiền) | kt (kế toán — chỉ để xem)
create or replace function public.app__tien_kho(p_branch bigint, p_month text)
 returns table(id bigint, d text, doc_no text, buoc text, ai text) language sql stable security definer set search_path to 'public' as $$
  select i.id, i.work_date, i.doc_no,
         case when i.state = 'dang_chuyen' then 'chua_nhan'
              when i.recon_at is null and i.deliv_path is null and i.bu_path is null and i.deliv_note is not null then 'cho_hd_bu'
              when i.recon_at is null then 'chua_doi_soat'
              when i.doc_no is null then case when i.split_from is not null then 'thua_chua_hd' else 'chua_ghep' end
              else 'kt_chua_xong' end,
         case when i.state = 'dang_chuyen' then 'ql'
              when i.recon_at is null and not (i.deliv_path is null and i.bu_path is null and i.deliv_note is not null) then 'ql'
              else 'kt' end
    from public.delivery_invoices i
   where i.branch_id = p_branch and left(i.work_date, 7) = p_month
     and public.app__hh_step_left(i) is not null
     and not (i.state = 'dang_chuyen' and i.work_date > public.app__nh_today())   -- hàng chưa tới ngày giao
$$;

-- ===== 2. Danh sách việc (vá app__tien_dk của tệp 274, lấy bản đang chạy rồi thay đúng chỗ) =====
do $d277$ declare d text; n int;
  a1 text := $v$n int; it jsonb := '[]';$v$;
  a2 text := $v$  -- 2. Đối soát ca: ca đã gửi$v$;
  a3 text := $v$  -- 6. Tháng đã hết$v$;
  a4 text := $v$'items', it);$v$;
begin
  d := pg_get_functiondef('public.app__tien_dk(bigint,text)'::regprocedure);
  if position('lct6_277' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (khai báo)'; end if;
  if (length(d) - length(replace(d, a2, ''))) / length(a2) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (mục 2)'; end if;
  if (length(d) - length(replace(d, a3, ''))) / length(a3) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (mục 6)'; end if;
  if (length(d) - length(replace(d, a4, ''))) / length(a4) <> 1 then raise exception '277: app__tien_dk đổi khác dự kiến (return)'; end if;
  d := replace(d, a1, $v$n int; it jsonb := '[]'; xem jsonb := '[]';   -- lct6_277: xem = việc để xem, không chặn$v$);
  d := replace(d, a2, $v$  -- lct6_277: mục Phiếu chốt ca trả thêm chua_mo (quán chưa có phiếu nào đã gửi, tháng đã hết, còn ca thiếu → được bấm "Quán chưa mở cả tháng")
  --   và thang_ghi (số ca đã ghi bằng nút đó — để Bỏ ghi cả tháng)
  it := jsonb_set(it, array[(jsonb_array_length(it) - 1)::text], (it -> -1) || jsonb_build_object(
          'chua_mo', jsonb_array_length(tp) > 0 and p_month < to_char(public.vn_now(), 'YYYY-MM')
                     and not exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh'),
          'thang_ghi', (select count(*) from public.ca_thieu_phieu c where c.branch_id = p_branch and c.work_date between d0 and d1 and c.ca_thang)));
$v$ || a2);
  d := replace(d, a3, $v$  -- lct6_277: 7. Hàng kho tổng (anh Tiến chốt 03/12: phần của quản lý chặn Chốt tiền): hàng tới chưa nhận / quản lý chưa đối soát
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
  xem := xem || jsonb_build_array((public.app__tien_viec('hh_chot', 'Chốt tháng hàng hoá', case when exists (select 1 from public.hh_month_closes c where c.month = p_month) then 0 else 1 end,
          'Đã chốt tháng hàng hoá', 'Chưa chốt tháng hàng hoá (Chủ / kế toán bấm ở Hàng hoá, một lần cho mọi quán)') -> 0) || jsonb_build_object('ai', 'kt'));
  n := (select count(*) from public.delivery_followups f join public.delivery_invoices i on i.id = f.invoice_id
         where i.branch_id = p_branch and f.kind = 'bu' and f.status = 'cho' and left(i.work_date, 7) <= p_month);
  xem := xem || jsonb_build_array((public.app__tien_viec('giao_bu', 'Hàng thiếu chờ kho giao bù', n, 'Không có hàng thiếu chờ kho giao bù',
          n || ' món thiếu chờ kho giao bù (kho luôn giao bù, không trừ tiền)') -> 0) || jsonb_build_object('ai', 'nhac'));
$v$ || a3);
  d := replace(d, a4, $v$'items', it, 'xem', xem);$v$);
  execute d;
end $d277$;

-- ===== 3. Nút "Quán chưa mở cả tháng" =====
create or replace function public.app_fin_chua_mo_thang(p_branch bigint, p_month text, p_reason text, p_bo boolean default false)
 returns int language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts := public.app__fin_need(p_branch); rs text := nullif(trim(coalesce(p_reason, '')), ''); n int; d0 text; d1 text;
begin
  perform public.app__fin_month_ok(p_month);
  d0 := p_month || '-01'; d1 := public.app__thang_cuoi(p_month);
  perform 1 from public.branches where id = p_branch for update;   -- hai người bấm cùng lúc
  if public.app__fin_locked(p_branch, d0) then raise exception 'Tháng này đã CHỐT.'; end if;
  if exists (select 1 from public.fin_money_closes c where c.branch_id = p_branch and c.month = p_month) then
    raise exception 'Tháng này đã Chốt tiền — bấm "Mở lại Chốt tiền" trước.'; end if;
  if coalesce(p_bo, false) then
    delete from public.ca_thieu_phieu where branch_id = p_branch and work_date between d0 and d1 and ca_thang;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'Tháng này chưa ghi "Quán chưa mở cả tháng".'; end if;
    perform public.app_log('ca_thieu_phieu', 'branch=' || p_branch || ' bo_chua_mo_thang ' || n || ' ca ' || p_month || coalesce(' · ' || rs, ''));
    return n;
  end if;
  if rs is null then raise exception 'Ghi lý do (vd: quán chưa khai trương).'; end if;
  if p_month >= to_char(public.vn_now(), 'YYYY-MM') then raise exception 'Hết tháng mới ghi "Quán chưa mở cả tháng" được.'; end if;
  if exists (select 1 from public.shift_reports r where r.branch_id = p_branch and r.work_date between d0 and d1 and r.status = 'hoan_thanh') then
    raise exception 'Tháng này quán đã có phiếu chốt ca đã gửi — không ghi cả tháng được. Tích từng ca thiếu phiếu rồi bấm "Quán nghỉ".'; end if;
  insert into public.ca_thieu_phieu(branch_id, work_date, shift, kind, reason, by_account, ca_thang)
  select p_branch, t.d, t.shift, 'nghi', rs, a.id, true from public.app__ca_thieu(p_branch, p_month) t where t.kind is null
  on conflict (branch_id, work_date, shift) do nothing;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Không còn ca nào thiếu phiếu trong tháng.'; end if;
  perform public.app_log('ca_thieu_phieu', 'branch=' || p_branch || ' chua_mo_thang ' || n || ' ca ' || p_month || ' · ' || rs);
  return n;
end $$;

revoke all on function public.app__tien_kho(bigint, text) from public, anon, authenticated;
revoke all on function public.app_fin_chua_mo_thang(bigint, text, text, boolean) from public, anon;
grant execute on function public.app_fin_chua_mo_thang(bigint, text, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('277_chot_thang_viec.sql') on conflict (file) do nothing;

$nap1$;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s77 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
    insert into _d77 values (2, b.ma, '2026-11', public.app__tien_dk(b.id, '2026-11')), (2, b.ma, '2026-12', public.app__tien_dk(b.id, '2026-12'));
  end loop;
  kq := 'Nạp tệp 277 hai lần: được. Sổ tệp có 277: ' || exists (select 1 from public.app_migrations where file = '277_chot_thang_viec.sql');
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || '=== ' || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') || ' !!!' else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s77 a join _s77 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
    for x in select jsonb_build_object('m', a.m, 'cu', a.dk, 'moi', c.dk) from _d77 a join _d77 c on c.lan = 2 and c.noi = a.noi and c.m = a.m where a.lan = 1 and a.noi = b.ma order by a.m loop
      kq := kq || chr(10) || '  ' || (x ->> 'm') || ' trước: ' || (select string_agg((v ->> 'k') || '=' || (v ->> 'n'), ' ') from jsonb_array_elements(x -> 'cu' -> 'items') v) || ' · ok ' || (x -> 'cu' ->> 'ok')
        || chr(10) || '          sau: ' || (select string_agg((v ->> 'k') || '=' || (v ->> 'n'), ' ') from jsonb_array_elements(x -> 'moi' -> 'items') v) || ' · ok ' || (x -> 'moi' ->> 'ok')
        || ' · việc cũ y nguyên: ' || ((select jsonb_agg(v) from jsonb_array_elements(x -> 'cu' -> 'items') v)
                                       = (select jsonb_agg(v - 'chua_mo' - 'thang_ghi') from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' <> 'kho'))
        || chr(10) || '          kho: ' || coalesce((select (v ->> 'text') || ' ' || (v -> 'list')::text from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'kho'), '?')
        || chr(10) || '          để xem: ' || coalesce((select string_agg((v ->> 'k') || '[' || (v ->> 'ai') || ']=' || (v ->> 'n') || case when (v ->> 'n')::int > 0 then ' ' || (v ->> 'text') || case when jsonb_array_length(v -> 'list') > 0 then ' ' || (v -> 'list')::text else '' end else '' end, ' | ') from jsonb_array_elements(x -> 'moi' -> 'xem') v), '?')
        || chr(10) || '          phiếu: chua_mo ' || coalesce((select v ->> 'chua_mo' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?')
        || ' · thang_ghi ' || coalesce((select v ->> 'thang_ghi' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?')
        || ' · ' || coalesce((select v ->> 'text' from jsonb_array_elements(x -> 'moi' -> 'items') v where v ->> 'k' = 'phieu'), '?');
    end loop;
  end loop;
  -- app_fin_tien_xem (đường web) trả 'xem'
  select id into llb from public.branches where coalesce(display_code, code) = 'LLB';
  select id into lhp from public.branches where coalesce(display_code, code) = 'LHP';
  kq := kq || chr(10) || '--- app_fin_tien_xem(LHP, 11): số việc ' || jsonb_array_length(public.app_fin_tien_xem(lhp, '2026-11') -> 'dk' -> 'items') || ', để xem ' || jsonb_array_length(public.app_fin_tien_xem(lhp, '2026-11') -> 'dk' -> 'xem');
  -- nút Quán chưa mở cả tháng
  begin n := public.app_fin_chua_mo_thang(lhp, '2026-11', 'thử', false); kq := kq || chr(10) || '   LHP 11 (có phiếu): GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LHP 11 (có phiếu): chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-12', 'thử', false); kq := kq || chr(10) || '   LLB 12 (tháng chưa hết): GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 12 (tháng chưa hết): chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', '  ', false); kq := kq || chr(10) || '   LLB 11 không lý do: GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 không lý do: chặn — ' || sqlerrm; end;
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', 'x', true); kq := kq || chr(10) || '   LLB 11 bỏ khi chưa ghi: BỎ ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 bỏ khi chưa ghi: chặn — ' || sqlerrm; end;
  n := public.app_fin_chua_mo_thang(llb, '2026-11', 'Quán chưa khai trương', false);
  x := (select v from jsonb_array_elements(public.app__tien_dk(llb, '2026-11') -> 'items') v where v ->> 'k' = 'phieu');
  kq := kq || chr(10) || '   LLB 11 ghi: ' || n || ' ca · mục phiếu sau khi ghi: n=' || (x ->> 'n') || ' · ' || (x ->> 'text') || ' · thang_ghi ' || (x ->> 'thang_ghi') || ' · chua_mo ' || (x ->> 'chua_mo')
    || ' · ca_thieu_phieu ' || (select count(*) from public.ca_thieu_phieu c where c.branch_id = llb and c.ca_thang) || ' dòng, thiếu phiếu còn ' || (select count(*) from public.app__ca_thieu(llb, '2026-11') t where t.kind is null)
    || ' · nhật ký: ' || coalesce((select l.action || ' ' || l.detail from public.audit_log l where l.action = 'ca_thieu_phieu' order by l.id desc limit 1), '?');
  begin n := public.app_fin_chua_mo_thang(llb, '2026-11', 'lần hai', false); kq := kq || chr(10) || '   LLB 11 ghi lần hai: GHI ĐƯỢC !!! ' || n;
  exception when others then kq := kq || chr(10) || '   LLB 11 ghi lần hai: chặn — ' || sqlerrm; end;
  n := public.app_fin_chua_mo_thang(llb, '2026-11', null, true);
  x := (select v from jsonb_array_elements(public.app__tien_dk(llb, '2026-11') -> 'items') v where v ->> 'k' = 'phieu');
  kq := kq || chr(10) || '   LLB 11 bỏ: ' || n || ' ca · mục phiếu: n=' || (x ->> 'n') || ' · chua_mo ' || (x ->> 'chua_mo') || ' · thiếu phiếu còn ' || (select count(*) from public.app__ca_thieu(llb, '2026-11') t where t.kind is null);
  raise exception 'REPORT>> %', kq;
end $thu77$;
