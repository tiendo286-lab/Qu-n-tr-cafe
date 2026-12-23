-- 355 — Hàng hoá: quy đổi đơn vị cho 7 mã kho xuất hai đơn vị (anh Tiến chốt 23/12/2026, hạng mục 3 câu 4).
--  Tỉ lệ anh cho: thuốc lá NVL001–004 1 Cây = 10 Bao; cafe đen NVL049 1 Can = 2.500 ML; hazelnut NVL050 1 Chai = 1.000 ML; cốt cúc NVL051 1 Chai = 2.000 ML.
--  1. Bảng `nh_quy_doi` + `app__nh_hs` (hệ số đổi), `app__nh_dv` (hai đơn vị của món), `app__nh_dv_chon` (soát đơn vị người dùng chọn).
--  2. Bảng cộng theo món của số liệu giao hàng (`app__sl_giao_hang`): món có quy đổi → đổi về đơn vị nhỏ, cộng một dòng.
--  3. Phiếu giao không hoá đơn: danh sách hàng (`app_hh_items`) trả thêm `units`; `app_hh_khd_save` nhận đơn vị người tạo chọn.
--  4. Giao bù (anh chọn "làm gọn, an toàn"): nhân viên báo nhận bù chọn được đơn vị, máy đổi về đơn vị món đang nợ (`app_gh_bu_inbox` trả `units`,
--     `app_gh_bu_receive` nhận `unit`); hàng dư trên phiếu mới chỉ tự ghép giao bù khi CÙNG đơn vị (`app__gh_bu_same`) — trước đây cùng mã khác đơn vị
--     bị coi là cùng món và cộng thẳng số lượng (2 Can ↔ 5.400 ML).
--  KHÔNG đổi tiền (tiền từng dòng vẫn = số lượng × giá của đúng đơn vị trên phiếu kho). Không đổi dữ liệu cũ. Chạy lại nhiều lần không sao.

do $$
declare r record; cur text;
begin
  for r in select * from (values
    ('app_hh_items', '2df7f2606ae4214098bf9258a98e9eec'),
    ('app_hh_khd_save', '5313ddb7d104cf21acbd006c0213af6b'),
    ('app__sl_giao_hang', '3dd7eacc46b24f55b0f9e560e122519d'),
    ('app__gh_bu_same', 'bc903d2cd5d82d7d7c5469b7a55460e6'),
    ('app_gh_bu_receive', 'ca310b6670fdc97e958fe62a07a261f1'),
    ('app_gh_bu_inbox', '30580d07df0856551e67c55888cc5908')
  ) v(ten, truoc) loop
    select md5(p.prosrc) into cur from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = r.ten;
    if cur is null or (cur <> r.truoc and to_regproc('public.app__nh_hs') is null) then
      raise exception 'Tệp 355 dừng: hàm % trên máy chủ đã khác bản lúc soạn (md5 %) — ghép lại thay đổi trước khi chạy.', r.ten, coalesce(cur, 'không có');
    end if;
  end loop;
end $$;

create table if not exists public.nh_quy_doi (
  code text primary key,          -- mã hàng kho (viết hoa, bỏ khoảng trắng)
  dv_lon text not null,           -- đơn vị lớn, đúng chữ trên phiếu kho (vd Cây, Can, Chai)
  dv_nho text not null,           -- đơn vị nhỏ (vd Bao, ML)
  he_so numeric not null check (he_so > 0),   -- 1 đơn vị lớn = he_so đơn vị nhỏ
  ghi_chu text,
  updated_at text default public.vn_now_text()
);
alter table public.nh_quy_doi enable row level security;
revoke all on public.nh_quy_doi from anon, authenticated;
insert into public.nh_quy_doi(code, dv_lon, dv_nho, he_so, ghi_chu) values
  ('NVL001', 'Cây', 'Bao', 10, 'CRAVEN ĐIẾU NHỎ — anh Tiến 23/12'),
  ('NVL002', 'Cây', 'Bao', 10, 'THĂNG LONG DẸT — anh Tiến 23/12'),
  ('NVL003', 'Cây', 'Bao', 10, 'THĂNG LONG MỀM — anh Tiến 23/12'),
  ('NVL004', 'Cây', 'Bao', 10, 'VINATABA — anh Tiến 23/12'),
  ('NVL049', 'Can', 'ML', 2500, 'NƯỚC CỐT CAFE ĐEN — anh Tiến 23/12'),
  ('NVL050', 'Chai', 'ML', 1000, 'NƯỚC CỐT CAFE HAZENUT — anh Tiến 23/12'),
  ('NVL051', 'Chai', 'ML', 2000, 'NƯỚC CỐT CÚC — anh Tiến 23/12')
on conflict (code) do nothing;

-- Hệ số đổi p_tu → p_den của một mã: cùng đơn vị (không phân biệt hoa thường) = 1; cặp có trong nh_quy_doi = he_so hoặc 1/he_so; còn lại null (không đổi được).
create or replace function public.app__nh_hs(p_code text, p_tu text, p_den text)
 returns numeric language sql stable security definer set search_path to 'public'
as $function$
  select case when lower(trim(coalesce(p_tu, ''))) = lower(trim(coalesce(p_den, ''))) then 1::numeric
    else (select case when lower(trim(p_tu)) = lower(q.dv_lon) and lower(trim(p_den)) = lower(q.dv_nho) then q.he_so
                      when lower(trim(p_tu)) = lower(q.dv_nho) and lower(trim(p_den)) = lower(q.dv_lon) then 1 / q.he_so end
            from public.nh_quy_doi q where q.code = upper(trim(coalesce(p_code, '')))) end
$function$;

-- Hai đơn vị của món (đơn vị p_unit đứng trước), mỗi đơn vị kèm hs = số p_unit trong 1 đơn vị đó; null nếu món không có quy đổi.
create or replace function public.app__nh_dv(p_code text, p_unit text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select case when lower(trim(coalesce(p_unit, ''))) = lower(q.dv_lon) then
                jsonb_build_array(jsonb_build_object('unit', q.dv_lon, 'hs', 1), jsonb_build_object('unit', q.dv_nho, 'hs', 1 / q.he_so))
              when lower(trim(coalesce(p_unit, ''))) = lower(q.dv_nho) then
                jsonb_build_array(jsonb_build_object('unit', q.dv_nho, 'hs', 1), jsonb_build_object('unit', q.dv_lon, 'hs', q.he_so)) end
    from public.nh_quy_doi q where q.code = upper(trim(coalesce(p_code, '')))
$function$;

-- Đơn vị người dùng chọn cho một món: trống → giữ p_base; đổi được → chữ chuẩn của bảng quy đổi; không đổi được → báo lỗi.
create or replace function public.app__nh_dv_chon(p_code text, p_base text, p_want text, p_name text)
 returns text language plpgsql stable security definer set search_path to 'public'
as $function$
declare w text := nullif(trim(coalesce(p_want, '')), ''); c text;
begin
  if w is null or lower(w) = lower(trim(coalesce(p_base, ''))) then return p_base; end if;
  select case when lower(w) = lower(q.dv_lon) then q.dv_lon when lower(w) = lower(q.dv_nho) then q.dv_nho end into c
    from public.nh_quy_doi q where q.code = upper(trim(coalesce(p_code, '')));
  if c is null or public.app__nh_hs(p_code, c, p_base) is null then
    raise exception 'Món "%" không dùng được đơn vị "%".', coalesce(p_name, p_code, ''), w;
  end if;
  return c;
end $function$;

revoke all on function public.app__nh_hs(text, text, text) from public, anon, authenticated;
revoke all on function public.app__nh_dv(text, text) from public, anon, authenticated;
revoke all on function public.app__nh_dv_chon(text, text, text, text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app__sl_giao_hang(p_tu text, p_den text, p_quan text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tu date := p_tu::date; den date := p_den::date;
begin
  if den < tu or den - tu > 62 then raise exception 'Khoảng ngày không hợp lệ (từ ≤ đến, tối đa 62 ngày).'; end if;
  return jsonb_build_object(
    'tu', to_char(tu, 'YYYY-MM-DD'), 'den', to_char(den, 'YYYY-MM-DD'), 'quan', coalesce(p_quan, 'tất cả'),
    'nguon', 'Hoá đơn giao hàng kho → quán trên web Milano',
    'ghi_chu', 'so_anh = số ảnh nhận hàng đã chụp (1 ảnh gắn tối đa 4 món). mon[].sl_nv_nhan = số nhân viên đếm lúc nhận; '
            || 'mon[].sl_ql_xac_nhan = số quản lý xác nhận khi soát ảnh (null = quản lý chưa soát món đó); mon[].so_anh = số ảnh có món đó. '
            || 'ho_so_thieu = các mục còn thiếu giống trang Kế toán › Hóa đơn giao hàng (Chưa báo nhận / Thiếu hóa đơn / Thiếu ảnh / Chưa đối soát); '
            || 'thieu_ho_so = true khi danh sách đó không rỗng. da_doi_soat = quản lý đã bấm đối soát cả phiếu. '
            || 'theo_hang: sl_ql_xac_nhan chỉ cộng các dòng quản lý đã soát; so_dong_ql_chua_soat = số dòng đã nhận mà quản lý chưa soát. '
            || 'Số null nghĩa là chưa ai nhập, KHÔNG phải 0. '
            || 'theo_hang: mỗi dòng là một món theo MỘT đơn vị tính. Món có bảng quy đổi (thuốc lá 1 Cây = 10 Bao; cafe đen 1 Can = 2.500 ML; hazelnut 1 Chai = 1.000 ML; cốt cúc 1 Chai = 2.000 ML) '
            || 'được đổi hết về đơn vị nhỏ rồi cộng một dòng (quy_doi = true); món khác kho xuất hai đơn vị thì ra hai dòng, không cộng lẫn.',
    'hoa_don', coalesce((
      select jsonb_agg(jsonb_build_object('ngay', i.work_date, 'quan', b.code, 'so_hd', i.doc_no, 'loai', i.kind, 'trang_thai', i.state,
                                          'tong_tien', i.total, 'da_nhan', i.received_at is not null,
                                          'ngay_nhan', i.received_date,
                                          'so_anh', (select count(*) from delivery_receipt_photos p where p.invoice_id = i.id),
                                          'da_doi_soat', i.recon_at is not null, 'luc_doi_soat', i.recon_at,
                                          'ho_so_thieu', coalesce(j -> 'missing', '[]'::jsonb),
                                          'thieu_ho_so', jsonb_array_length(coalesce(j -> 'missing', '[]'::jsonb)) > 0,
                                          'mon', coalesce((
                                            select jsonb_agg(jsonb_build_object('ma_hang', l.code, 'hang', l.name, 'dvt', l.unit,
                                                     'sl_hoa_don', l.qty_invoice, 'sl_nv_nhan', l.qty_received, 'sl_ql_xac_nhan', l.qty_checked,
                                                     'so_anh', (select count(*) from delivery_photo_lines pl where pl.line_id = l.id))
                                                   order by l.sort, l.id)
                                              from delivery_lines l where l.invoice_id = i.id), '[]'::jsonb))
                       order by i.work_date, b.id, i.id)
        from delivery_invoices i join branches b on b.id = i.branch_id
        cross join lateral (select public.app__nh_json(i, false) j) z
       where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)), '[]'::jsonb),
    'theo_hang', coalesce((
      select jsonb_agg(jsonb_build_object('quan', x.quan, 'ma_hang', x.ma, 'hang', x.ten, 'dvt', x.dvt, 'so_luong', x.sl, 'thanh_tien', x.tien,
                                          'sl_nv_nhan', x.nv, 'sl_ql_xac_nhan', x.ql, 'so_dong_ql_chua_soat', x.chua, 'quy_doi', x.qd)
                       order by x.bid, x.ten, x.dvt)
      from (select b.code quan, b.id bid, max(l.code) ma, max(l.name) ten, coalesce(max(q.dv_nho), mode() within group (order by l.unit)) dvt,   -- tệp 355: món có quy đổi → đơn vị nhỏ
                   sum(l.qty_invoice * coalesce(public.app__nh_hs(l.code, l.unit, q.dv_nho), 1)) sl, sum(coalesce(l.amount, 0)) tien,
                   sum(l.qty_received * coalesce(public.app__nh_hs(l.code, l.unit, q.dv_nho), 1)) nv, sum(l.qty_checked * coalesce(public.app__nh_hs(l.code, l.unit, q.dv_nho), 1)) ql,
                   bool_or(q.code is not null and lower(trim(coalesce(l.unit, ''))) <> lower(q.dv_nho)) qd,
                   count(*) filter (where i.state <> 'dang_chuyen' and l.qty_checked is null) chua
              from delivery_lines l join delivery_invoices i on i.id = l.invoice_id join branches b on b.id = i.branch_id
              left join public.nh_quy_doi q on q.code = upper(trim(l.code)) and public.app__nh_hs(l.code, l.unit, q.dv_nho) is not null
             where i.work_date between to_char(tu, 'YYYY-MM-DD') and to_char(den, 'YYYY-MM-DD') and (p_quan is null or b.code = p_quan)
             group by b.code, b.id, coalesce(nullif(upper(trim(l.code)), ''), 'TEN:' || public.app__nh_norm(l.name)),   -- tệp 351: món không có mã gộp theo tên, không dồn chung một dòng
                      coalesce(lower(q.dv_nho), lower(trim(coalesce(l.unit, ''))))) x), '[]'::jsonb));   -- tệp 351: cùng mã khác đơn vị → dòng riêng; tệp 355: trừ món có quy đổi (gộp ở đơn vị nhỏ)
end $function$;

CREATE OR REPLACE FUNCTION public.app_hh_items()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t text := public.app__nh_today();
begin
  if not (public.app__hh_ds_can() or coalesce(public.app_can('doi_soat'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return jsonb_build_object('can_edit', public.app__hh_ds_can(), 'items', coalesce((
    with auto as (
      select upper(trim(l.code)) k, (array_agg(l.code order by l.id desc))[1] code, (array_agg(l.name order by l.id desc))[1] name,
             (array_agg(l.unit order by l.id desc))[1] unit, count(distinct l.invoice_id) n, min(left(i.created_at, 10)) first_at
        from public.delivery_lines l join public.delivery_invoices i on i.id = l.invoice_id
       where l.qty_invoice is not null and nullif(trim(coalesce(l.code, '')), '') is not null
       group by upper(trim(l.code))),
    allk as (
      select a.k, a.code, a.name, a.unit, a.n, a.first_at, false tay from auto a
      union all
      select h.key, h.code, h.name, h.unit, 0, left(h.at, 10), true from public.hh_items h
       where h.tay and not exists (select 1 from auto a where a.k = h.key or public.app__nh_norm(a.name) = public.app__nh_norm(h.name))
         and not exists (select 1 from public.delivery_events e where e.kind = 'ghep_ten' and public.app__nh_norm(e.data ->> 'tu') = public.app__nh_norm(h.name)))   -- đã ghép với món kho (chọn cặp lúc ghép) → hiện tên kho
    select jsonb_agg(jsonb_build_object('key', z.k, 'code', z.code, 'name', z.name, 'unit', z.unit, 'units', public.app__nh_dv(z.code, z.unit), 'n', z.n, 'tay', z.tay,   -- tệp 355: units
             'off', coalesce(h.off, false), 'new', z.first_at >= to_char(t::date - 7, 'YYYY-MM-DD')) order by z.name)
      from allk z left join public.hh_items h on h.key = z.k), '[]'));
end $function$;

CREATE OR REPLACE FUNCTION public.app_hh_khd_save(p_id bigint, p jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; i public.delivery_invoices; b public.branches; nid bigint; x jsonb; it jsonb; k int := 0; cat jsonb; seen text[] := '{}';
        ol public.delivery_lines; kk text; rr jsonb := '[]';
        wd text := nullif(trim(coalesce(p ->> 'work_date', '')), '');
begin
  if p_id is not null then
    select * into i from public.delivery_invoices where id = p_id for update;
    if i.id is null or i.plan_at is null then raise exception 'Không tìm thấy phiếu giao này.'; end if;
    if i.state <> 'dang_chuyen' or exists (select 1 from public.delivery_receipt_photos ph where ph.invoice_id = p_id) then
      raise exception 'Nhân viên đã bắt đầu nhận hàng theo phiếu này nên không sửa được nữa.'; end if;
  end if;
  select * into b from public.branches where id = coalesce(i.branch_id, nullif(p ->> 'branch_id', '')::bigint) and status = 'Đang hoạt động';
  if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;
  a := public.app__hh_khd_need(b.id);   -- tệp 288
  if wd is null or wd !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Chọn ngày kho giao.'; end if;
  if wd < public.app__nh_today() then raise exception 'Ngày kho giao không được trước hôm nay.'; end if;
  perform public.app__gh_fin_need(b.id, wd);
  if jsonb_array_length(coalesce(p -> 'lines', '[]')) = 0 then raise exception 'Chọn ít nhất 1 món.'; end if;
  cat := public.app_hh_items() -> 'items';
  for x in select * from jsonb_array_elements(p -> 'lines') loop
    if nullif(x ->> 'line_id', '') is not null then
      -- tệp 338 (rà soát giao hàng 19/12 mục 12): món ĐÃ CÓ trên phiếu (kể cả món nay Ngừng dùng / tên kho đã đổi) → giữ nguyên tên, mã, ĐVT; trước: sửa phiếu làm rơi mất món này
      select l.* into ol from public.delivery_lines l where l.id = (x ->> 'line_id')::bigint and l.invoice_id = p_id;
      if ol.id is null then raise exception 'Món "%" không còn trong phiếu này — tải lại trang rồi sửa lại.', coalesce(x ->> 'name', x ->> 'line_id'); end if;
      it := jsonb_build_object('code', ol.code, 'name', ol.name, 'unit', ol.unit);
      kk := coalesce((select y ->> 'key' from jsonb_array_elements(cat) y
                       where (nullif(trim(coalesce(ol.code, '')), '') is not null and upper(trim(coalesce(y ->> 'code', ''))) = upper(trim(ol.code)))
                          or public.app__nh_norm(y ->> 'name') = public.app__nh_norm(ol.name) limit 1), 'L' || ol.id);
    else
      select y into it from jsonb_array_elements(cat) y where y ->> 'key' = x ->> 'key';
      if it is null then raise exception 'Món "%" không có trong danh sách hàng hoá.', coalesce(x ->> 'name', x ->> 'key'); end if;
      if (it ->> 'off')::boolean then raise exception 'Món "%" đã ngừng dùng.', it ->> 'name'; end if;
      kk := x ->> 'key';
    end if;
    if kk = any(seen) then raise exception 'Món "%" chọn hai lần — gộp số lượng vào một dòng.', it ->> 'name'; end if;
    seen := seen || kk;
    if nullif(x ->> 'qty', '') is null or (x ->> 'qty')::numeric <= 0 or (x ->> 'qty')::numeric = 'NaN'::numeric then raise exception 'Ghi số lượng cho món "%".', it ->> 'name'; end if;
    rr := rr || jsonb_build_array(jsonb_build_object('code', it ->> 'code', 'name', it ->> 'name',
      'unit', public.app__nh_dv_chon(it ->> 'code', it ->> 'unit', x ->> 'unit', it ->> 'name'), 'qty', x ->> 'qty'));   -- tệp 355: đơn vị người tạo chọn (món có quy đổi)
  end loop;
  if p_id is null then
    insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, plan_by, plan_at, plan_note)
    values (b.id, wd, a.id, 'khong_hd', 'dang_chuyen', a.id, public.vn_now_text(), nullif(trim(coalesce(p ->> 'note', '')), ''))
    returning id into nid;
  else
    nid := p_id;
    update public.delivery_invoices set work_date = wd, plan_note = nullif(trim(coalesce(p ->> 'note', '')), ''), updated_at = public.vn_now_text() where id = nid;
    delete from public.delivery_lines where invoice_id = nid;
  end if;
  for x in select * from jsonb_array_elements(rr) loop   -- tệp 338: đọc lại từ danh sách đã soát (món cũ lấy tên / mã / ĐVT trước khi xoá dòng)
    k := k + 1;
    insert into public.delivery_lines(invoice_id, sort, code, name, unit, qty_plan)
    values (nid, k, x ->> 'code', x ->> 'name', x ->> 'unit', (x ->> 'qty')::numeric);
  end loop;
  if p_id is null then
    perform public.app__nh_notify(b.id, 'Phiếu giao không hoá đơn · ' || coalesce(b.display_code, b.code),
      public.app__acc_name(a.id) || ' tạo phiếu ' || k || ' món, kho giao ngày ' || to_char(wd::date, 'DD/MM') || '. Hàng tới thì nhận theo phiếu.', '/hang-hoa?cn=' || b.id, true, true);
  end if;
  perform public.app_log('hang_hoa_phieu_khd', 'id=' || nid || case when p_id is null then ' tạo ' else ' sửa ' end || k || ' món');
  return nid;
end $function$;

CREATE OR REPLACE FUNCTION public.app__gh_bu_same(f delivery_followups, l delivery_lines)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when nullif(trim(coalesce(f_code.c, '')), '') is not null and nullif(trim(coalesce(l.code, '')), '') is not null then f_code.c = l.code
              else lower(trim(f.name)) = lower(trim(l.name)) end
         -- tệp 355: phải CÙNG đơn vị (không phân biệt hoa thường) — trước đây cùng mã khác đơn vị bị cộng thẳng số lượng (2 Can ↔ 5.400 ML)
         and (nullif(trim(coalesce(f.unit, '')), '') is null or nullif(trim(coalesce(l.unit, '')), '') is null or lower(trim(f.unit)) = lower(trim(l.unit)))
  from (select (select x.code from public.delivery_lines x where x.id = f.line_id) c) f_code
$function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_receive(p_branch bigint, p_path text, p_items jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; x jsonb; f public.delivery_followups; q numeric; u text; hs numeric; lft numeric; pid bigint; t text := public.app__nh_today(); n int := 0; iv bigint; b public.branches; d public.delivery_invoices;
begin
  a := public.app__need('chot_ca');
  select * into b from public.branches where id = p_branch;
  if b.id is null then raise exception 'Chọn cơ sở nhận hàng.'; end if;
  if not public.app__gh_bu_branch_ok(p_branch) then raise exception 'Bạn không làm ở cơ sở này.'; end if;
  if coalesce(p_path, '') !~ ('^gb' || p_branch || '/[^/]+$') then raise exception 'Đường dẫn ảnh không hợp lệ.'; end if;
  if jsonb_array_length(coalesce(p_items, '[]')) = 0 then raise exception 'Tick ít nhất 1 món giao bù có trong ảnh.'; end if;
  if jsonb_array_length(p_items) > 4 then raise exception 'Mỗi ảnh tối đa 4 món — chụp ảnh khác cho các món còn lại.'; end if;
  if (select count(distinct y ->> 'followup_id') from jsonb_array_elements(p_items) y) <> jsonb_array_length(p_items) then raise exception 'Một món chỉ ghi một lần trong mỗi ảnh.'; end if;
  insert into public.delivery_bu_photos(branch_id, path, created_by) values (p_branch, p_path, a.id) returning id into pid;
  for x in select * from jsonb_array_elements(p_items) loop
    select * into f from public.delivery_followups where id = nullif(x ->> 'followup_id', '')::bigint for update;
    if f.id is null or f.kind <> 'bu' or f.status <> 'cho' then raise exception 'Món này không còn chờ giao bù — tải lại trang.'; end if;
    if f.branch_id <> p_branch then raise exception 'Món "%" là của cơ sở khác.', f.name; end if;
    q := nullif(x ->> 'qty', '')::numeric;
    if q is null or q <= 0 then raise exception 'Nhập số nhận được cho "%".', f.name; end if;
    u := nullif(trim(coalesce(x ->> 'unit', '')), '');   -- tệp 355: nhân viên chọn đơn vị khác → đổi về đơn vị món đang nợ
    if u is not null then
      hs := public.app__nh_hs((select y.code from public.delivery_lines y where y.id = f.line_id), u, f.unit);
      if hs is null then raise exception '"%": không đổi được % sang % — chọn lại đơn vị.', f.name, u, coalesce(f.unit, ''); end if;
      q := round(q * hs, 4);
    end if;
    lft := f.qty - public.app__gh_bu_got(f.id);
    if q > lft then raise exception '"%": kho chỉ còn nợ % — không nhận quá số còn nợ (kho giao dư thì ghi món ngoài phiếu ở chuyến hàng mới).', f.name, public.app__gh_so(lft); end if;
    insert into public.delivery_bu_items(photo_id, followup_id, invoice_id, line_id, qty, received_by, received_date) values (pid, f.id, f.invoice_id, f.line_id, q, a.id, t);
    n := n + 1;
  end loop;
  for iv in select distinct invoice_id from public.delivery_bu_items where photo_id = pid loop
    select * into d from public.delivery_invoices where id = iv;
    perform public.app__nh_notify(p_branch, 'Đã nhận hàng giao bù · ' || coalesce(b.display_code, b.code),
      public.app__acc_name(a.id) || ' nhận hàng giao bù của phiếu ' || coalesce(d.doc_no, '(chưa có số)') || ' — chờ quản lý xác nhận.', '/hang-hoa/doi-soat?xem=' || iv, true, false);
  end loop;
  perform public.app_log('hang_hoa_nhan_bu', 'ảnh=' || pid || ' ' || n || ' món');
  return pid;
end $function$;

CREATE OR REPLACE FUNCTION public.app_gh_bu_inbox(p_branch bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare me public.accounts := public.app_account(); t text := public.app__nh_today();
begin
  if not (coalesce(public.app_can('chot_ca'), false) or coalesce(public.app_can('doi_soat'), false) or coalesce(public.app_can('ke_toan'), false)) then raise exception 'Bạn không có quyền.'; end if;
  return jsonb_build_object(
    'owed', coalesce((select jsonb_agg(jsonb_build_object('followup_id', f.id, 'invoice_id', d.id, 'doc_no', d.doc_no, 'received_date', public.app__nh_loc_date(d, 'nhan'),
                        'branch_id', f.branch_id, 'branch_code', coalesce(b.display_code, b.code), 'name', f.name, 'unit', f.unit, 'qty', f.qty,
                        'got', public.app__gh_bu_got(f.id), 'left', f.qty - public.app__gh_bu_got(f.id), 'days', (t::date - left(f.created_at, 10)::date),
                        'units', public.app__nh_dv((select y.code from public.delivery_lines y where y.id = f.line_id), f.unit))   -- tệp 355
                        order by public.app__nh_loc_date(d, 'nhan'), d.id, f.id)
                      from public.delivery_followups f join public.delivery_invoices d on d.id = f.invoice_id join public.branches b on b.id = f.branch_id
                     where f.kind = 'bu' and f.status = 'cho' and f.qty - public.app__gh_bu_got(f.id) > 0
                       and (p_branch is null or f.branch_id = p_branch) and public.app__gh_bu_branch_ok(f.branch_id)), '[]'),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('photo_id', p.id, 'path', p.path, 'at', p.created_at, 'branch_id', p.branch_id, 'by', public.app__acc_name(p.created_by),
                        'items', (select jsonb_agg(jsonb_build_object('id', x.id, 'followup_id', x.followup_id, 'name', f.name, 'unit', f.unit, 'qty', x.qty,
                                    'doc_no', d.doc_no, 'checked', x.checked_at is not null) order by x.id)
                                    from public.delivery_bu_items x join public.delivery_followups f on f.id = x.followup_id join public.delivery_invoices d on d.id = x.invoice_id
                                   where x.photo_id = p.id)) order by p.id)
                      from public.delivery_bu_photos p
                     where left(p.created_at, 10) = t and (p_branch is null or p.branch_id = p_branch) and public.app__gh_bu_branch_ok(p.branch_id)
                       and exists (select 1 from public.delivery_bu_items x where x.photo_id = p.id)), '[]'),
    'my_branches', public.app__gh_my_branches(),
    'today', t, 'can_recv', coalesce(public.app_can('chot_ca'), false), 'can_recon', coalesce(public.app_can('doi_soat'), false));
end $function$;

insert into public.app_migrations(file) values ('355_hang_quy_doi_don_vi.sql') on conflict (file) do nothing;
