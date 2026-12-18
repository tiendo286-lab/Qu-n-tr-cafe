-- Hàng hoá — hàng thừa trừ phần là hàng giao bù (anh Tiến 18/12/2026 tối, "Sửa cả 4 chỗ" sau khi xem ví dụ hàng bù về cùng chuyến hàng mới).
--  Trước: quản lý ghi 2 hộp thừa của lần nhận mới là hàng giao bù cho lần nhận cũ → máy chủ không tách phiếu hàng thừa (tệp 224 trừ phần này),
--  nhưng web vẫn hiện "Hàng thừa — đang chờ Kho tổng làm thêm phiếu IVT" và "món lệch đã sang Kiểm soát", vì chỉ có số nhận − số phiếu.
--  * app__nh_json: mỗi món thêm
--      bu_link = phần đã ghi là hàng giao bù SẼ được tính (giống lúc quản lý bấm Xác nhận xong: trigger app__gh_bu_link_apply tệp 224 cắt theo
--                số thừa và phần kho còn nợ — nhân viên lỡ ghi lại hàng bù / quản lý sửa số thấy ít hơn thì phần ghi bị cắt); đã đối soát = số đã áp dụng
--                — web trừ khi tính hàng thừa;
--      bu_co   = số thừa CÓ THỂ là hàng giao bù: trùng món kho đang nợ của cơ sở mà chưa ghi (chỉ khi lần nhận chưa đối soát xong) — web nhắc quản lý.
--  * n_mismatch / n_extra trừ phần đã ghi là hàng bù (thừa 2, ghi 2 là hàng bù → món đủ như phiếu, không còn "lệch").
--  Bản đang chạy của app__nh_json (sau tệp 322, đã so khớp với máy chủ 18/12) + 2 mục trên. Không đổi tiền, không đổi quyền, không đổi dữ liệu.
--  Chạy lại nhiều lần không lỗi.

-- phần đã ghi là hàng giao bù sẽ được tính của một món (rà soát 324). Chưa đối soát: mỗi dòng ghi không quá phần kho còn nợ của món nợ đó
-- (món nợ đã đóng = 0), cả món không quá số thừa — như trigger tệp 224 lúc Xác nhận xong. Đã đối soát: số đã áp dụng (trigger đã cắt / xoá).
create or replace function public.app__gh_bu_link_eff(i public.delivery_invoices, l public.delivery_lines) returns numeric
language sql stable security definer set search_path = public as $$
  select case when i.recon_at is not null then coalesce(sum(k.qty), 0)
    else least(public.app__gh_thua(l),
               coalesce(sum(least(k.qty, case when f.status = 'cho' then greatest(f.qty - public.app__gh_bu_got(f.id), 0) else 0 end)), 0)) end
    from public.delivery_bu_links k left join public.delivery_followups f on f.id = k.followup_id
   where k.line_id = l.id
$$;

-- số thừa có thể là hàng giao bù của một món (0 khi: lần nhận chưa có phiếu xuất / là phiếu tách / đã đối soát xong / món không thừa)
create or replace function public.app__gh_bu_co(i public.delivery_invoices, l public.delivery_lines) returns numeric
language sql stable security definer set search_path = public as $$
  select case when i.doc_no is null or i.split_from is not null or i.recon_at is not null or l.bu_followup_id is not null
                   or public.app__gh_thua(l) <= 0 then 0
    else greatest(least(public.app__gh_thua(l),
                        coalesce((select sum(greatest(public.app__gh_bu_left(f.id, l.id), 0)) from public.delivery_followups f
                                   where f.kind = 'bu' and f.status = 'cho' and f.branch_id = i.branch_id and f.invoice_id <> i.id
                                     and public.app__gh_bu_same(f, l)), 0))
                  - public.app__gh_bu_link_eff(i, l), 0) end
$$;

CREATE OR REPLACE FUNCTION public.app__nh_json(i delivery_invoices, p_money boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare lines jsonb; photos jsonb; n_mis int; n_unph int; n_unchk int; n_lines int; miss text[] := '{}'; res text; today text := public.app__nh_today();
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'sort', l.sort, 'code', l.code, 'name', l.name, 'unit', l.unit,
           'qty_invoice', l.qty_invoice, 'price', case when p_money then l.price end, 'amount', case when p_money then l.amount end,
           'qty_received', l.qty_received, 'qty_checked', l.qty_checked, 'qty', coalesce(l.qty_checked, l.qty_received),
           'check_note', l.check_note, 'checked_by', public.app__acc_name(l.checked_by), 'checked_at', l.checked_at,
           'photos', (select count(*) from public.delivery_photo_lines pl where pl.line_id = l.id),
           'split_qty', l.split_qty, 'split_to', l.split_to, 'doi_tu', l.doi_tu, 'qty_plan', l.qty_plan, 'qty_truoc', l.qty_truoc, 'qty_truoc_nhan', l.qty_truoc_nhan,   -- tệp 271
           'bu_link', bk.bl, 'bu_co', public.app__gh_bu_co(i, l),   -- tệp 324
           'kt_checked_at', l.kt_checked_at, 'kt_checked_by', public.app__acc_name(l.kt_checked_by), 'kt_qty', l.kt_qty, 'kt_note', l.kt_note, 'ql_qty', l.ql_qty, 'ql_note', l.ql_note) order by l.sort, l.id), '[]'),   -- tệp 223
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
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'path', p.path, 'by', public.app__acc_name(p.created_by), 'at', p.created_at,
           'lines', coalesce((select jsonb_agg(pl.line_id) from public.delivery_photo_lines pl where pl.photo_id = p.id), '[]')) order by p.id), '[]')
    into photos from public.delivery_receipt_photos p where p.invoice_id = i.id;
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
    'created_by', public.app__acc_name(i.created_by), 'created_at', i.created_at,
    'received_by', public.app__acc_name(i.received_by), 'received_by_id', i.received_by, 'received_at', i.received_at, 'received_date', i.received_date,
    'received_report_id', i.received_report_id, 'receive_note', i.receive_note,
    'received_shift', (select r.shift from public.shift_reports r where r.id = i.received_report_id),
    'recon_by', public.app__acc_name(i.recon_by), 'recon_at', i.recon_at, 'matched_at', i.matched_at,
    'staff_edit', i.state in ('da_nhan', 'cho_hoa_don') and i.recon_at is null and not exists (select 1 from public.delivery_lines x where x.invoice_id = i.id and x.checked_at is not null),   -- tệp 318: nhân viên sửa tới khi quản lý soát món đầu
    'lines', lines, 'photos', photos, 'n_lines', n_lines, 'n_mismatch', n_mis, 'n_unphoto', n_unph, 'n_unchecked', case when i.state = 'dang_chuyen' then 0 else n_unchk end,
    'missing', to_jsonb(miss), 'complete', i.state = 'da_nhan' and n_unph = 0 and n_unchk = 0,
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'path', f.path, 'name', f.name, 'mime', f.mime, 'size', f.size) order by f.id)
                       from public.delivery_invoice_files f where f.invoice_id = i.id and coalesce(p_money, false)), '[]'))
    || jsonb_build_object('deliv_path', i.deliv_path, 'deliv_note', i.deliv_note, 'deliv_by', public.app__acc_name(i.deliv_by), 'deliv_at', i.deliv_at,
         'bu_path', i.bu_path, 'bu_name', i.bu_name, 'bu_at', i.bu_at, 'has_doc', i.deliv_path is not null or i.bu_path is not null,
         'n_extra', case when i.doc_no is null then 0 else (select count(*) from public.delivery_lines l where l.invoice_id = i.id and l.qty_invoice is null
                          and (coalesce(l.qty_checked, l.qty_received, 0) - coalesce(l.split_qty, 0) - public.app__gh_bu_link_eff(i, l)) > 0) end,   -- tệp 324
         'n_fu_done', (select count(*) from public.delivery_followups f where f.invoice_id = i.id and f.status <> 'cho'))
    || jsonb_build_object('split_from', i.split_from, 'split_from_doc', (select o.doc_no from public.delivery_invoices o where o.id = i.split_from),   -- tệp 211
         'split_to', (select s.id from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1),
         'split_to_doc', (select s.doc_no from public.delivery_invoices s where s.split_from = i.id order by s.id limit 1))
    || jsonb_build_object('kt_at', i.kt_at, 'kt_by', public.app__acc_name(i.kt_by))
    || jsonb_build_object('sua_at', i.sua_at, 'ivt_at', i.ivt_at, 'ivt_by', public.app__acc_name(i.ivt_by), 'ivt_tu_dong', i.ivt_at is not null and i.ivt_by is null,   -- tệp 318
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
    || jsonb_build_object('plan_at', i.plan_at, 'plan_by', public.app__acc_name(i.plan_by), 'plan_note', i.plan_note,   -- tệp 271
         'truoc_at', i.truoc_at, 'truoc_by', public.app__acc_name(i.truoc_by), 'truoc_recv_at', i.truoc_recv_at, 'truoc_recv_by', public.app__acc_name(i.truoc_recv_by));   -- tệp 223: kế toán đối soát xong
end $function$;

revoke all on function public.app__gh_bu_link_eff(public.delivery_invoices, public.delivery_lines), public.app__gh_bu_co(public.delivery_invoices, public.delivery_lines), public.app__nh_json(public.delivery_invoices, boolean) from public, anon, authenticated;

insert into public.app_migrations(file) values ('324_hang_thua_tru_giao_bu.sql') on conflict (file) do nothing;
