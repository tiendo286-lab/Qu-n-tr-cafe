-- 352_luong_ra_soat.sql — Rà soát lương & nhân sự sau đợt kiểm tra 23/12/2026 (hạng mục 4). VÙNG KHOÁ 2 (phần lương) — CHỜ ANH TIẾN DUYỆT, chưa chạy thật.
-- Thân hàm lấy NGUYÊN VĂN bản đang chạy (pg_get_functiondef trên bản sao máy chủ 23/12, đã có tệp 343), chỉ thêm các chỗ ghi "tệp 352".
-- Đổi:
--   1. app_bang_cong — "số ca nghỉ" (absent) chỉ đếm người TRONG LỊCH ghi không làm; người được thêm vào ca làm hỗ trợ rồi ghi "không làm" không còn bị đếm là nghỉ
--      (khớp cách máy chủ nhận người nghỉ ở phần phân loại: app__cv_people_all, app__cv_tinh). Thêm hai ô CHỈ ĐỂ HIỂN THỊ:
--      absent_cho (trong số ca nghỉ, bao nhiêu lượt chưa duyệt) và nghi_chua_pl (các lượt nghỉ chưa ai phân loại) — để Bảng công và
--      Duyệt theo buổi › Theo người đọc cùng một nguồn: absent − absent_cho = cột "Nghỉ" của Theo người.
--      KHÔNG đổi giờ công, số ca, x2, giờ trừ, phạt, trừ âm tiền, trả tiền mặt.
--   2. app_ca_recon_save — chặn LƯU giờ gõ ngược (giờ về không sau giờ đến) khi quản lý sửa nhân sự của ca, cùng luật với lúc nhân viên gửi phiếu
--      (tệp 235: ca Tối về sau nửa đêm, tới 02:00, là hợp lệ). Chỉ xét dòng mới / dòng vừa đổi giờ. Mọi đường sửa nhân sự của quản lý đều đi qua hàm này
--      (trang đối soát ca, sửa thẳng ca đã Hoàn thành, Duyệt theo buổi, Bù vào web từ HRM). KHÔNG đổi cách tính giờ (app__hours giữ nguyên).
--   3. app__bln_so_them + hàm mới app__bln_viec_kiem — việc máy sửa HRM loại cộng x2 / trừ "nhờ quản lý tìm" / phạt bỏ ca: máy chủ tự kiểm
--      ca đã duyệt, dòng còn khớp nhân sự, và số tiền = giờ x2 (máy chủ tính) × lương giờ trong file Báo cáo lương HRM đã lưu của tháng
--      (không x2 thì 150.000đ; phạt 200.000đ) — đúng phép tính của web (bang_cong_hrm_tinh.js: phieuHrm, phieuTrangThai, luongGio). Sai thì từ chối cả lượt.
-- Chạy nhiều lần không lỗi.

-- ---------- 1. app_bang_cong ----------
CREATE OR REPLACE FUNCTION public.app_bang_cong(p_month text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; f text; t text; j jsonb;
begin
  a := public.app__need(null);
  if not (public.app_can('bao_cao') or public.app__cv_classify_can()) then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;   -- tệp 266 (a6.28)
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  j := jsonb_build_object('month', p_month, 'can_resolve', public.app__cv_classify_can(), 'is_owner', a.system_role = 'chu',
    'khoa', (select jsonb_build_object('qua_han', exists (select 1 from public.luong_chot c where c.month = p_month) /* tệp 302: đã chốt bảng công */, 'mo', k.month is not null, 'ly_do', k.reason, 'boi', public.app__acc_name(k.by_account), 'luc', k.at)
               from (select 1) z left join public.luong_mo_khoa k on k.month = p_month),   -- tệp 237
    'rows', coalesce((with gn as materialized (select * from public.app__gio_ngay(f, t)),
      tn as materialized (select * from public.app__cv_tinh(f, t)),   -- tệp 237: dòng còn khớp, giờ thật
      tm as materialized (select d.report_id, d.employee_id from public.app__tm_dien(f, t) d where not d.hrm),   -- tệp 233
      tt as materialized (select c.report_id, c.employee_id, sum(c.amount) tien from public.app__tm_ct(f, t) c where c.con group by 1, 2)
      select jsonb_agg(x order by x ->> 'code') from (
        select jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash, 'status', e.status,
          'shifts', count(*) filter (where w.worked and not w.ft_phu), 'hours', coalesce(sum(w.hours) filter (where w.worked), 0),   -- tệp 227
          'red_hours', coalesce(sum(w.hours) filter (where w.worked and w.red), 0), 'red', count(*) filter (where w.worked and w.red),
          'pending', count(*) filter (where w.worked and not w.official),
          'cash_paid', coalesce(sum(w.cash) filter (where w.worked), 0)   -- bước 90: + khoản Chi lương tiền mặt gán cho người này ở Thu chi
             + coalesce((select sum(abs(m.amount)) from public.app__tc_moves_x(null, f, t) m join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
                          where fc.employee_id = e.id and m.pay = 'tien_mat' and m.amount < 0), 0),
          'absent', count(*) filter (where not w.worked and w.lich and not w.swapped and not w.moved),   -- 194, tệp 228 · tệp 352: chỉ người TRONG LỊCH (người hỗ trợ ghi "không làm" không phải nghỉ)
          'absent_cho', count(*) filter (where not w.worked and w.lich and not w.swapped and not w.moved and not w.nghi_duyet),   -- tệp 352: trong số đó, lượt chưa duyệt (chưa phân loại hoặc chờ duyệt)
          'nghi_chua_pl', coalesce(jsonb_agg(jsonb_build_object('report_id', w.rid, 'date', w.ngay, 'shift', w.ca, 'branch', w.quan) order by w.ngay, w.rid)
                            filter (where not w.worked and w.lich and not w.moved and not w.co_dong), '[]'::jsonb),   -- tệp 352: lượt nghỉ chưa ai phân loại (chưa có dòng nghỉ)
          'x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0),
          'deduct_hours', coalesce((select sum(c.deduct_hours) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0),
          'fine', coalesce((select sum(c.fine) from public.shift_covers c join tn on tn.id = c.id and tn.nghi join public.shift_reports r2 on r2.id = c.report_id
                         join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                        where c.absent_id = e.id and r2.work_date between f and t), 0))
          || jsonb_build_object('da_tra', case when public.app__cv_approve_can() then coalesce(sum(w.cash) filter (where w.worked), 0) + coalesce(sum(w.ghep) filter (where w.worked), 0)   -- tệp 266 (a6.22): ô cũ + phiếu ghép + khoản gán kiểu cũ (không tính trùng phiếu đã ghép)
             + coalesce((select sum(abs(m.amount)) from public.app__tc_moves_x(null, f, t) m join public.fin_move_cats fc on fc.report_id = m.report_id and fc.mkey = m.mkey
                          where fc.employee_id = e.id and m.pay = 'tien_mat' and m.amount < 0 and not exists (select 1 from public.cv_tra_tien q where q.pay_report_id = m.report_id and q.mkey = m.mkey)), 0) end)
          || jsonb_build_object('tm_ca', count(*) filter (where w.worked and w.tm), 'tm_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm), 0), 'tm_paid', case when public.app__cv_approve_can() then coalesce(sum(w.tm_tien) filter (where w.worked and w.tm), 0) end,   -- số tiền: chỉ Chủ / Quản lý tổng
               'tm_thieu_ca', count(*) filter (where w.worked and w.tm and w.tm_tien = 0), 'tm_thieu_hours', coalesce(sum(w.hours) filter (where w.worked and w.tm and w.tm_tien = 0), 0),
               'thu_lai', case when public.app__cv_approve_can() then coalesce(jsonb_agg(jsonb_build_object('report_id', w.rid, 'date', w.ngay, 'shift', w.ca, 'branch', w.quan, 'tien', w.cash) order by w.ngay, w.rid) filter (where w.worked and w.cash > 0 and not w.tm and w.ngay >= '2026-11-01'), '[]'::jsonb) else '[]'::jsonb end,   -- tệp 237: ca qua HRM mà còn ô tiền mặt: phải thu lại (số tiền: chỉ Chủ / Quản lý tổng)
               'tm_x2_hours', coalesce((select sum(tn.gio) from public.shift_covers c join tn on tn.id = c.id and tn.thay join public.shift_reports r2 on r2.id = c.report_id join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                         join tm on tm.report_id = c.report_id and tm.employee_id = c.helper_id where c.helper_id = e.id and c.x2 and r2.work_date between f and t), 0)) x
          from public.employees e
          join (select (s ->> 'employee_id')::bigint eid, r.id rid, r.work_date ngay, r.shift ca, (select coalesce(bq.display_code, bq.code) from public.branches bq where bq.id = r.branch_id) quan, coalesce((s ->> 'worked')::boolean, true) worked, coalesce(gn.gio_tinh, public.app__hours(s ->> 'time_in', s ->> 'time_out')) hours,
                       coalesce(gn.ft_phu, false) ft_phu, coalesce(gn.loi <> '[]'::jsonb, false) red,
                       (s ->> 'source' = 'lich' and not coalesce((s ->> 'worked')::boolean, true)
                        and exists (select 1 from gn g2 where g2.work_date = r.work_date and g2.shift = r.shift and g2.report_id <> r.id and g2.employee_id = (s ->> 'employee_id')::bigint)
                        and not exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                         where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason <> 'doi_ca')) moved,
                       coalesce(s ->> 'source', 'lich') = 'lich' lich,   -- tệp 352
                       exists (select 1 from public.shift_covers c where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint) co_dong,
                       exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint) nghi_duyet,
                       coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) cash,
                       exists (select 1 from tm where tm.report_id = r.id and tm.employee_id = (s ->> 'employee_id')::bigint) tm,   -- tệp 233: ca trả tiền mặt và tiền đã ghép
                       coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> 'employee_id')::bigint), 0) + coalesce(nullif(s ->> 'cash_paid', '')::bigint, 0) tm_tien,
                       coalesce((select tt.tien from tt where tt.report_id = r.id and tt.employee_id = (s ->> 'employee_id')::bigint), 0) ghep,   -- tệp 266 (a6.22)
                       exists (select 1 from public.shift_report_checks k where k.report_id = r.id and k.item = 'nhan_su') official,
                       exists (select 1 from public.shift_covers c join public.shift_cover_reviews v on v.report_id = c.report_id and v.ok_at is not null
                                where c.report_id = r.id and c.absent_id = (s ->> 'employee_id')::bigint and c.reason = 'doi_ca') swapped   -- 194
                  from public.shift_reports r cross join lateral jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'staff', '[]'::jsonb)) s
                  left join gn on gn.report_id = r.id and gn.employee_id = (s ->> 'employee_id')::bigint
                 where r.status = 'hoan_thanh' and r.work_date between f and t) w on w.eid = e.id
         group by e.id) q), '[]'),
    'covers', coalesce((select jsonb_agg(public.app__cv_json(c) || jsonb_build_object('date', r.work_date, 'shift', r.shift,
                  'branch', coalesce(b.display_code, b.code), 'approved', v.ok_at is not null, 'open', public.app__cv_open(r.work_date), 'nghi_tinh', tn.nghi, 'thay_tinh', tn.thay,   -- tệp 237
                  'hours', tn.gio, 'x2', c.x2 and tn.thay, 'deduct_hours', case when tn.nghi then c.deduct_hours else 0 end, 'fine', case when tn.nghi then c.fine else 0 end) order by r.work_date, r.shift, c.id)
                from public.shift_covers c join public.shift_reports r on r.id = c.report_id join public.branches b on b.id = r.branch_id
                join public.app__cv_tinh(f, t) tn on tn.id = c.id left join public.shift_cover_reviews v on v.report_id = c.report_id
               where r.work_date between f and t), '[]'));
  -- tệp 238 (2b): Trừ âm tiền — mọi phiếu trừ lương còn hiệu lực của tháng (theo ngày của ca), mọi cơ sở
  return jsonb_set(j, '{rows}', coalesce((
    with am as materialized (select s.employee_id e, sum(s.amount)::bigint tien, jsonb_agg(jsonb_build_object('report_id', r.id, 'date', r.work_date, 'shift', r.shift, 'branch', coalesce(b.display_code, b.code), 'item', public.app__ca_item_label(s.item), 'tien', s.amount) order by r.work_date, r.id, s.id) ct
        from public.shift_shortfalls s join public.shift_reports r on r.id = s.report_id join public.branches b on b.id = r.branch_id
       where s.status = 'tru_luong' and r.work_date between f and t group by 1),
    g as (select x, (x ->> 'employee_id')::bigint e from jsonb_array_elements(j -> 'rows') x),
    h as (select g.x || jsonb_build_object('tru_am', coalesce(am.tien, 0), 'am', coalesce(am.ct, '[]'::jsonb)) x from g left join am on am.e = g.e
      union all   -- bị trừ nhưng tháng này không có ca nào
      select jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash, 'status', e.status, 'shifts', 0, 'hours', 0, 'red_hours', 0, 'red', 0, 'pending', 0, 'cash_paid', 0, 'absent', 0, 'absent_cho', 0, 'nghi_chua_pl', '[]'::jsonb, 'x2_hours', 0, 'deduct_hours', 0, 'fine', 0,
          'tm_ca', 0, 'tm_hours', 0, 'tm_paid', case when public.app__cv_approve_can() then 0 end, 'tm_thieu_ca', 0, 'tm_thieu_hours', 0, 'thu_lai', '[]'::jsonb, 'tm_x2_hours', 0, 'tru_am', am.tien, 'am', am.ct)
        from am join public.employees e on e.id = am.e where not exists (select 1 from g where g.e = am.e))
    select jsonb_agg(h.x order by h.x ->> 'code') from h), '[]'::jsonb));
end $function$;

-- ---------- 2. app_ca_recon_save ----------
CREATE OR REPLACE FUNCTION public.app_ca_recon_save(p_id bigint, p jsonb, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; r public.shift_reports; old jsonb; new jsonb := '{}'::jsonb; k text; v jsonb; reason text := nullif(trim(coalesce(p_reason, '')), '');
        gn text;   -- tệp 352
        lk text[]; dir text[] := string_to_array(nullif(current_setting('app.ca_direct', true), ''), ',');
begin
  a := public.app__need('doi_soat'); perform public.app__cs_phieu(p_id);
  perform public.app__ca_so_kiem(p);   -- tệp 265 (a9b.7)
  perform public.app__ca_gap_mark(p_id);   -- bước 119
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status <> 'hoan_thanh' then raise exception 'Phiếu chưa hoàn thành nên chưa đối soát được.'; end if;
  if dir is null and r.recon_status = 'hoan_thanh' then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  -- bước 67: Chủ sửa thẳng → chỉ các trường của mục đang sửa được đổi, mọi trường khác giữ nguyên
  lk := case when dir is not null then coalesce((select array_agg(x) from unnest(public.app__ca_locked_fields(p_id)) x where not (x = any(dir))), '{}')   -- bước 119: mục chưa duyệt vẫn mở
             else public.app__ca_locked_fields(p_id) end;   -- bước 51
  insert into public.shift_report_recon(report_id, data, updated_by) values (p_id, public.app__recon_snapshot(p_id), a.id)
  on conflict (report_id) do nothing;
  select data into old from public.shift_report_recon where report_id = p_id for update;
  old := public.app__recon_snapshot(p_id) || old;   -- bước 119: bản kiểm tra cũ thiếu khoá mới → lấy theo phiếu nhân viên
  -- dựng lại dữ liệu sạch theo đúng các trường cho phép
  foreach k in array public.app__recon_fields() loop
    if k = any(lk) then new := new || jsonb_build_object(k, old -> k); continue; end if;
    v := case when p ? k then p -> k else old -> k end;
    if k in ('total_revenue','pos_cash','pos_transfer','reported_transfer','cash_counted','opening_cash','cups','ipos_opening','pos_debt','pos_diff') then
      if v is not null and jsonb_typeof(v) <> 'null' then
        if jsonb_typeof(v) <> 'number' or (v::text)::numeric <> trunc((v::text)::numeric) then raise exception 'Số liệu % phải là số nguyên.', public.app__recon_field_label(k); end if;
        if k not in ('opening_cash', 'pos_diff') and (v::text)::numeric < 0 then raise exception 'Số liệu % không được âm.', public.app__recon_field_label(k); end if;
      end if;
    elsif k = 'goods_status' then
      if v is not null and jsonb_typeof(v) <> 'null' and (v #>> '{}') not in ('khong', 'du', 'thieu') then raise exception 'Trạng thái nhập hàng không hợp lệ.'; end if;
    elsif k = 'moves' then
      v := coalesce((select jsonb_agg(jsonb_build_object('kind', x ->> 'kind', 'amount', (x ->> 'amount')::bigint, 'note', coalesce(x ->> 'note', ''), 'exchange_key', nullif(x->>'exchange_key','')::uuid))
                       from jsonb_array_elements(coalesce(v, '[]')) x where x ->> 'kind' in ('tien_mat', 'chuyen_khoan') and (x ->> 'amount') is not null), '[]');
    elsif k = 'staff' then
      if p ? 'staff' and (select count(*) <> count(distinct (x ->> 'employee_id')::bigint) from jsonb_array_elements(coalesce(v, '[]')) x) then   -- tệp 254
        raise exception 'Một người bị ghi hai dòng trong ca (%). Bỏ bớt một dòng rồi lưu.', (select string_agg(coalesce(e.code || ' – ' || e.name, '?'), ', ') from (select (x ->> 'employee_id')::bigint i from jsonb_array_elements(v) x group by 1 having count(*) > 1) t left join public.employees e on e.id = t.i); end if;
      -- bước 119: giữ lương trả tiền mặt (cash_paid) — trước đây bị bỏ mất khi quản lý lưu bất kỳ ô nào
      if exists (select 1 from jsonb_array_elements(coalesce(v, '[]')) x where coalesce(nullif(x ->> 'cash_paid', '')::bigint, 0) < 0) then
        raise exception 'Số tiền lương đã trả không được âm.';
      end if;
      v := coalesce((select jsonb_agg(jsonb_build_object('employee_id', (x ->> 'employee_id')::bigint, 'source', coalesce(x ->> 'source', 'ho_tro'),
                        'role', x ->> 'role', 'worked', coalesce((x ->> 'worked')::boolean, true), 'time_in', nullif(x ->> 'time_in', ''),
                        'time_out', nullif(x ->> 'time_out', ''), 'absent_reason', nullif(x ->> 'absent_reason', ''), 'note', nullif(x ->> 'note', ''),
                        'cash_paid', nullif(nullif(x ->> 'cash_paid', '')::bigint, 0)))
                       from jsonb_array_elements(coalesce(v, '[]')) x
                      where exists (select 1 from public.employees e where e.id = (x ->> 'employee_id')::bigint)), '[]');
      -- tệp 352: giờ về phải sau giờ đến, như lúc nhân viên gửi phiếu (tệp 235; ca Tối về sau nửa đêm, tới 02:00, là hợp lệ).
      -- Chỉ xét dòng MỚI hoặc dòng vừa ĐỔI giờ — dòng cũ không đụng tới thì không chặn (đã có báo đỏ + chặn duyệt của app__gio_ngay).
      if p ? 'staff' then
        select string_agg(coalesce(e.code || ' – ' || e.name, '?') || ' (đến ' || (x ->> 'time_in') || ', về ' || (x ->> 'time_out') || ')', '; ' order by e.code) into gn
          from jsonb_array_elements(v) x left join public.employees e on e.id = (x ->> 'employee_id')::bigint
         where coalesce((x ->> 'worked')::boolean, true)
           and public.app__hm_min(x ->> 'time_in') is not null and public.app__hm_min(x ->> 'time_out') is not null
           and not (public.app__hm_min(x ->> 'time_out') > public.app__hm_min(x ->> 'time_in')
                    or (r.shift = 'Tối' and public.app__hm_min(x ->> 'time_out') <= 120 and public.app__hm_min(x ->> 'time_out') <> public.app__hm_min(x ->> 'time_in')))
           and not exists (select 1 from jsonb_array_elements(coalesce(old -> 'staff', '[]'::jsonb)) o
                            where (o ->> 'employee_id')::bigint = (x ->> 'employee_id')::bigint and coalesce((o ->> 'worked')::boolean, true)
                              and nullif(o ->> 'time_in', '') is not distinct from (x ->> 'time_in') and nullif(o ->> 'time_out', '') is not distinct from (x ->> 'time_out'));
        if gn is not null then raise exception 'Giờ về phải sau giờ đến: %. Xem lại có gõ đảo giờ không rồi lưu lại.', gn; end if;
      end if;
    elsif k = 'goods' then
      v := coalesce((select jsonb_agg(jsonb_build_object('item', trim(x ->> 'item'), 'qty', coalesce(x ->> 'qty', '')))
                       from jsonb_array_elements(coalesce(v, '[]')) x where trim(coalesce(x ->> 'item', '')) <> ''), '[]');
    end if;
    if k = 'rev_end' and (old ->> k) is distinct from (v #>> '{}') then perform public.app__ca_gio_tran(r, v #>> '{}'); end if;
    new := new || jsonb_build_object(k, v);
    if (old -> k) is distinct from v then
      insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
      values (p_id, 'sua', k, old -> k, v, reason, a.id);
    end if;
  end loop;
  perform public.app__recon_ver_kiem(p_id, coalesce(p -> '_ver', jsonb_build_object('staff', p #> '{staff,0,_ver}')), old, new);   -- tệp 254 (web gửi dấu ở người đầu danh sách)
  perform public.app__ca_validate_exchanges(new->'moves');
  if new is distinct from old and reason is null then raise exception 'Ghi lý do sửa bản đối soát.'; end if;
  if new is distinct from old then
    update public.shift_report_recon set data = new, updated_by = a.id, updated_at = public.vn_now_text() where report_id = p_id;
    perform public.app__tm_kiem(p_id, old -> 'staff', new -> 'staff');   -- tệp 241 (sau các cửa khoá có sẵn)
    perform public.app__ca_exchange_cats(p_id, a.id);
  end if;
  perform public.app__ca_direct_guard(p_id);   -- bước 119: không để kết quả tiền đã duyệt thành sai
end $function$;

-- ---------- 3a. Hàm mới: kiểm một việc cộng x2 / trừ / phạt của máy sửa HRM (trả null = nhận; khác null = lý do từ chối) ----------
create or replace function public.app__bln_viec_kiem(p_cover bigint, p_nguon text, p_tien bigint)
 returns text
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare c public.shift_covers; wd text; tn record; nguoi bigint; ma text; nv jsonb; l numeric; muc numeric[]; co_x2 boolean;
begin
  select * into c from public.shift_covers where id = p_cover;
  if c.id is null then return 'dòng nghỉ / làm thay không còn'; end if;
  select s.work_date into wd from public.shift_reports s where s.id = c.report_id;
  if not exists (select 1 from public.shift_cover_reviews v where v.report_id = c.report_id and v.ok_at is not null) then
    return 'ca này chưa duyệt nghỉ / làm thay'; end if;
  select t.nghi, t.thay, t.gio into tn from public.app__cv_tinh(wd, wd, c.report_id) t where t.id = c.id;
  co_x2 := coalesce(c.x2, false) and coalesce(tn.thay, false) and (c.helper_id is not null or coalesce(c.helper_name, '') <> '');
  if p_nguon = 'phat' then
    if not coalesce(tn.nghi, false) then return 'người nghỉ của dòng này nay không còn tính nghỉ (nhân sự ca đã đổi)'; end if;
    if coalesce(c.fine, 0) <> 200000 or p_tien <> 200000 then return 'phạt bỏ ca trên web không phải 200.000đ'; end if;
    return null;
  elsif p_nguon = 'x2' then
    if not (co_x2 and c.helper_id is not null) then return 'người làm thay nay không còn được x2 (nhân sự ca đã đổi)'; end if;
    nguoi := c.helper_id;
  elsif p_nguon = 'tru' then
    if not coalesce(tn.nghi, false) then return 'người nghỉ của dòng này nay không còn tính nghỉ (nhân sự ca đã đổi)'; end if;
    if not co_x2 then   -- người thay không x2: trừ đúng 150.000đ
      return case when p_tien = 150000 then null else 'người thay không x2 thì trừ đúng 150.000đ' end;
    end if;
    nguoi := c.helper_id;
    if nguoi is null then return 'người làm thay là người ngoài, không có lương giờ trên HRM'; end if;
  else
    return 'loại việc không kiểm được';
  end if;
  -- lương giờ của người làm thay trong file Báo cáo lương HRM đã lưu của tháng: mức đúng ngày đó; không có thì mức dùng nhiều nhất (luongGio của web)
  select upper(regexp_replace(btrim(coalesce((select g.hrm_ma from public.hrm_ma_ghep g where g.employee_id = e.id), e.code, '')), '^0+(?=.)', '')) into ma
    from public.employees e where e.id = nguoi;
  select f.data -> 'nv' -> ma into nv from public.bc_hrm_file f where f.month = left(wd, 7) and f.loai = 'luong';
  if nv is null or jsonb_typeof(nv) <> 'object' then return format('file Báo cáo lương HRM đã lưu của tháng %s không có mã %s', left(wd, 7), coalesce(ma, '?')); end if;
  l := case when coalesce(nv -> 'ngay' ->> wd, '') ~ '^[0-9]+([.][0-9]+)?$' then (nv -> 'ngay' ->> wd)::numeric end;
  if coalesce(l, 0) > 0 then muc := array[l];
  else
    select array_agg(z.k::numeric) into muc
      from (select q.key k, q.value v, max(case when q.value ~ '^[0-9]+$' then q.value::bigint end) over () mx
              from jsonb_each_text(case when jsonb_typeof(nv -> 'luong') = 'object' then nv -> 'luong' else '{}'::jsonb end) q
             where q.key ~ '^[0-9]+([.][0-9]+)?$') z
     where z.v ~ '^[0-9]+$' and z.v::bigint = z.mx;
  end if;
  if not exists (select 1 from unnest(coalesce(muc, '{}')) m where m > 0 and m < 1000000 and abs(p_tien - round(coalesce(tn.gio, 0) * m)) <= 1) then
    return format('số tiền %s không bằng %s giờ x2 × lương giờ trong file HRM đã lưu (file đổi hoặc giờ đổi)', p_tien, coalesce(tn.gio, 0));
  end if;
  return null;
end $function$;
revoke all on function public.app__bln_viec_kiem(bigint, text, bigint) from public, anon, authenticated;

-- ---------- 3b. app__bln_so_them ----------
CREATE OR REPLACE FUNCTION public.app__bln_so_them(p_ngay text, p_moi jsonb, p_xoa bigint[], p_acc bigint, p_lai bigint[] DEFAULT NULL::bigint[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d date; bay text := public.vn_now_text(); tu date; kh public.bc_hrm_khoan;
  vi text;   -- tệp 352
  x jsonb; tr jsonb; g jsonb; gj jsonb; s public.hrm_sua_so; r record; k text; loai text; nguon text; ngay text; ca text; cs text; tien bigint; emp bigint; dem int; n int := 0;
  MOT_PHAN constant text := 'Việc gỡ mọi lịch này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh Hoàn lại, kẻo hàng đã gỡ không ai thêm lại.';
  GO_DO constant text := 'Việc gỡ mọi lịch này máy đã gỡ một phần rồi lỗi — không làm lại được (số phạt HRM đã đổi). Anh bấm Hoàn lại (máy thêm lại hàng đã gỡ), sau đó máy lập việc mới.';
begin
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  d := p_ngay::date;
  if p_moi is not null and jsonb_typeof(p_moi) <> 'array' then raise exception 'Danh sách việc không hợp lệ.'; end if;
  dem := coalesce(jsonb_array_length(p_moi), 0) + coalesce(cardinality(p_xoa), 0)
       + (select count(*)::int from public.hrm_sua_so z where (z.ngay = p_ngay or z.nguon = 'kh') and z.trang in ('loi', 'loi_xoa')
            and z.id = any(coalesce(p_lai, '{}')) and not (z.id = any(coalesce(p_xoa, '{}'))));
  if dem > 60 then raise exception 'Quá 60 việc một lần (% việc) — anh xem lại ngày này, làm bớt bằng tay.', dem; end if;
  -- 1. huỷ / chờ xoá trước (dòng cũ cùng khoá ra khỏi chỉ mục duy nhất rồi mới chèn dòng mới)
  for s in select * from public.hrm_sua_so where id = any(coalesce(p_xoa, '{}')) order by id for update loop
    if s.ngay <> p_ngay and s.nguon <> 'kh' then raise exception 'Việc #% không thuộc ngày này.', s.id; end if;
    if s.trang = 'cho' and s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then
      raise exception '%', MOT_PHAN;   -- tệp 317
    elsif s.trang = 'cho' then
      update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = p_acc where id = s.id;
    elsif s.loai = 'gio' then
      null;   -- tệp 316: bù giờ đã làm / lỗi không gỡ được trên HRM — giữ nguyên
    elsif s.trang in ('da_lam', 'da_thay', 'loi') and s.loai = 'lich' and (s.co_san or (s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) = 0)) then
      update public.hrm_sua_so set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = p_acc, xoa_luc = bay, loi = public.app__hrm_khong_hoan(s) where id = s.id;
    elsif s.trang in ('da_lam', 'da_thay', 'loi') then
      update public.hrm_sua_so set trang = 'cho_xoa', loi = null, xoa_yc_luc = bay, xoa_yc_boi = p_acc where id = s.id;
    end if;   -- đã chờ xoá / đã xong: bỏ qua (bấm hai lần)
  end loop;
  -- 2. làm lại việc lỗi anh chọn (nút Thử lại); để trống = không làm lại việc nào
  --    tệp 317 (rà soát cuối I3): việc gỡ mọi lịch ở quán đã gỡ một phần rồi lỗi KHÔNG làm lại (tiền việc là quỹ phạt cũ) — chỉ Hoàn lại
  if p_lai is not null and exists (select 1 from public.hrm_sua_so z where (z.ngay = p_ngay or z.nguon = 'kh') and z.trang = 'loi' and z.id = any(p_lai)
      and coalesce(z.nguon, '') = 'gq' and coalesce(jsonb_array_length(z.go), 0) > 0) then
    raise exception '%', GO_DO;
  end if;
  update public.hrm_sua_so z set trang = 'cho', loi = null, dong_y_luc = bay, dong_y_boi = p_acc, dong_y_may = false
   where z.id = any(coalesce(p_lai, '{}')) and (z.ngay = p_ngay or z.nguon = 'kh') and z.trang = 'loi'
     and not (coalesce(z.nguon, '') = 'gq' and coalesce(jsonb_array_length(z.go), 0) > 0);
  update public.hrm_sua_so z set trang = 'cho_xoa', loi = null
   where z.id = any(coalesce(p_lai, '{}')) and (z.ngay = p_ngay or z.nguon = 'kh') and z.trang = 'loi_xoa';
  -- 3. việc mới
  for x in select * from jsonb_array_elements(coalesce(p_moi, '[]')) loop
    k := x ->> 'k'; loai := x ->> 'loai'; nguon := x ->> 'nguon'; ngay := x ->> 'd'; ca := x ->> 'ca'; cs := x ->> 'cs'; gj := null;
    -- tệp 317: gỡ lịch (go:<dòng nghỉ>, gq:<người>:<YYYYMMDD>:<quán>); tệp A: tc:<người>:<YYYYMMDD>:<phiếu ca>, kh:<khoản>
    if coalesce(k, '') !~ '^((x2|tru|lich|go):[0-9]+|(gio|ca):[0-9]+:[0-9]+|gq:[0-9]+:[0-9]{8}:[^:]+|tc:[0-9]+:[0-9]{8}:[0-9]+|kh:[0-9]+)$'
       or coalesce(loai, '') not in ('cong', 'tru', 'lich', 'gio') or coalesce(nguon, '') not in ('x2', 'tru', 'phat', 'quen', 'go', 'gq', 'tc', 'kh', 'ca')
       or split_part(k, ':', 1) <> (case nguon when 'phat' then 'lich' when 'quen' then 'gio' else nguon end)
       or (nguon = 'x2' and loai <> 'cong') or (nguon = 'tru' and loai <> 'tru') or (nguon = 'phat' and loai <> 'lich')
       or (nguon in ('quen', 'ca') and loai <> 'gio') or (loai = 'gio' and nguon not in ('quen', 'ca')) or (nguon in ('go', 'gq') and loai <> 'lich')
       or (nguon = 'tc' and loai <> 'cong') or (nguon = 'kh' and loai not in ('cong', 'tru'))
    then raise exception 'Việc không hợp lệ (%).', coalesce(k, '?'); end if;
    if coalesce(ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or (nguon <> 'kh' and ngay <> p_ngay) then
      raise exception 'Việc % có ngày % không phải ngày %.', k, coalesce(ngay, '?'), to_char(d, 'DD/MM');
    end if;
    if not public.app__thang_open(ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.', substr(ngay, 6, 2), left(ngay, 4); end if;
    tien := case when coalesce(x ->> 'tien', '') ~ '^\d+$' then (x ->> 'tien')::bigint end;
    emp := case when coalesce(x ->> 'e', '') ~ '^\d+$' then (x ->> 'e')::bigint end;
    if coalesce(tien, 0) <= 0 then raise exception 'Việc % chưa có số tiền.', k; end if;
    if (nguon in ('go', 'ca') and tien <> 200000) or (nguon = 'gq' and tien % 200000 <> 0) then raise exception 'Việc không hợp lệ (%).', k; end if;   -- tệp 317: HRM phạt tròn ca 200.000đ · tệp 339: bù cả ca bỏ phạt 200.000đ
    -- số HRM trước khi máy làm (tệp 314): chỉ nhận object ngắn; sai dạng thì bỏ, việc vẫn vào sổ
    tr := case when jsonb_typeof(x -> 'truoc') = 'object' and length((x -> 'truoc')::text) <= 2000 then x -> 'truoc' end;
    if coalesce(btrim(x ->> 'ma'), '') = '' then raise exception 'Việc % thiếu mã nhân viên HRM.', k; end if;
    if nguon = 'gq' and coalesce(ca, '') <> '' then raise exception 'Việc không hợp lệ (%).', k; end if;   -- gỡ mọi lịch của người ở quán ngày đó: không ca
    if loai in ('lich', 'gio') and nguon <> 'gq' and coalesce(ca, '') not in ('Sáng', 'Chiều', 'Tối') then raise exception 'Việc % không có hàng ca HRM.', k; end if;
    if nguon = 'gq' then
      -- tệp 317 (đổi quán): người trong khoá = người việc, ngày / quán trong khoá = ngày / quán việc; web không ghi người này ở quán cs ngày đó
      -- (không ca làm, không dòng nghỉ) mà có ghi ở quán khác — web không ghi gì cả ngày (kiểu B) thì máy không gỡ, anh xem
      -- tệp B: kiểu B nhận khi anh đã chọn "Máy gỡ lịch" (dấu b = true) — vẫn chặn khi web có ca / dòng nghỉ ở quán cs
      if emp is null or emp <> split_part(k, ':', 2)::bigint or split_part(k, ':', 3) <> replace(ngay, '-', '') or split_part(k, ':', 4) <> cs
      then raise exception 'Việc không hợp lệ (%).', k; end if;
      if exists (select 1 from public.app__gio_ngay(ngay, ngay, emp) gn join public.branches b on b.id = gn.branch_id where gn.employee_id = emp and coalesce(b.display_code, b.code) = cs)
         or exists (select 1 from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id join public.branches b on b.id = s2.branch_id
                     where c.absent_id = emp and s2.work_date = ngay and coalesce(b.display_code, b.code) = cs)
         or (coalesce(x ->> 'b', '') <> 'true'   -- tệp B
             and not (exists (select 1 from public.app__gio_ngay(ngay, ngay, emp) gn join public.branches b on b.id = gn.branch_id where gn.employee_id = emp and coalesce(b.display_code, b.code) <> cs)
              or exists (select 1 from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id join public.branches b on b.id = s2.branch_id
                          where c.absent_id = emp and s2.work_date = ngay and coalesce(b.display_code, b.code) <> cs)))
      then raise exception 'Việc % không khớp ca web (người này có ca / dòng nghỉ ở % ngày đó, hoặc web không ghi ở quán nào) — tải lại trang.', k, cs; end if;
    elsif loai = 'gio' then
      -- tệp 316: bù giờ quên chấm công — người trong khoá = người việc; giờ hợp lệ; ca web có thật và giờ việc = giờ phiếu ca
      g := x -> 'gio';
      if emp is null or emp <> split_part(k, ':', 3)::bigint then raise exception 'Việc không hợp lệ (%).', k; end if;
      if nguon = 'ca' then
        -- tệp 339 (anh Tiến chốt 22/12/2026 — máy bù cả ca thiếu chấm công): khoá ca:<phiếu ca>:<người>; giờ vào – ra hợp lệ, ra sau vào; phat true | false;
        -- ca web có thật (đúng người · ngày · ca · quán) và giờ vào – ra = giờ phiếu ca
        if jsonb_typeof(g) is distinct from 'object' or coalesce(g ->> 'ben', '') <> 'ca'
           or coalesce(g ->> 'vao', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(g ->> 'ra', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           or g ->> 'ra' <= g ->> 'vao' or jsonb_typeof(g -> 'phat') is distinct from 'boolean'
        then raise exception 'Việc % có giờ bù không hợp lệ — tải lại trang.', k; end if;
        select gn.work_date, gn.shift, coalesce(b.display_code, b.code) code, public.app__hrm_hhmm(gn.time_in) gv, public.app__hrm_hhmm(gn.time_out) gr into r
          from public.app__gio_ngay(ngay, ngay, emp) gn left join public.branches b on b.id = gn.branch_id
         where gn.report_id = split_part(k, ':', 2)::bigint and gn.employee_id = emp limit 1;
        if not found or r.work_date is distinct from ngay or r.shift is distinct from ca or r.code is distinct from cs
           or r.gv is distinct from g ->> 'vao' or r.gr is distinct from g ->> 'ra'
        then raise exception 'Việc % không khớp phiếu ca web (giờ / ca / quán đã đổi?) — tải lại trang.', k; end if;
        gj := jsonb_build_object('ben', 'ca', 'vao', g ->> 'vao', 'ra', g ->> 'ra', 'phat', (g ->> 'phat')::boolean,
                                 'ca_hrm', left(coalesce(g ->> 'ca_hrm', ''), 100), 'tg', left(coalesce(g ->> 'tg', ''), 50));
      else
      if jsonb_typeof(g) is distinct from 'object' or coalesce(g ->> 'ben', '') not in ('ra', 'vao')
         or coalesce(g ->> 'gio', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(g ->> 'cu', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
         or (g ->> 'ben' = 'ra' and g ->> 'gio' <= g ->> 'cu') or (g ->> 'ben' = 'vao' and g ->> 'gio' >= g ->> 'cu')
      then raise exception 'Việc % có giờ bù không hợp lệ — tải lại trang.', k; end if;
      select gn.work_date, gn.shift, coalesce(b.display_code, b.code) code, public.app__hrm_hhmm(case when g ->> 'ben' = 'ra' then gn.time_out else gn.time_in end) gw into r
        from public.app__gio_ngay(ngay, ngay, emp) gn left join public.branches b on b.id = gn.branch_id
       where gn.report_id = split_part(k, ':', 2)::bigint and gn.employee_id = emp limit 1;
      if not found or r.work_date is distinct from ngay or r.shift is distinct from ca or r.code is distinct from cs or r.gw is distinct from g ->> 'gio'
      then raise exception 'Việc % không khớp phiếu ca web (giờ / ca / quán đã đổi?) — tải lại trang.', k; end if;
      gj := jsonb_build_object('ben', g ->> 'ben', 'gio', g ->> 'gio', 'cu', g ->> 'cu', 'ca_hrm', left(coalesce(g ->> 'ca_hrm', ''), 100), 'tg', left(coalesce(g ->> 'tg', ''), 50));
      end if;   -- tệp 339
    elsif nguon = 'tc' then
      -- tệp A: tiền ăn thông ca khác cơ sở — người / ngày trong khoá = người / ngày việc; có ca của người đó ở đúng phiếu ca / quán / ca của việc
      if emp is null or emp <> split_part(k, ':', 2)::bigint or split_part(k, ':', 3) <> replace(ngay, '-', '') or tien > 50000
      then raise exception 'Việc không hợp lệ (%).', k; end if;
      if not exists (select 1 from public.app__gio_ngay(ngay, ngay, emp) gn left join public.branches b on b.id = gn.branch_id
                      where gn.report_id = split_part(k, ':', 4)::bigint and gn.employee_id = emp and gn.shift is not distinct from ca
                        and coalesce(b.display_code, b.code) = cs)
      then raise exception 'Việc % không khớp ca web (người / ca / quán đã đổi?) — tải lại trang.', k; end if;
    elsif nguon = 'kh' then
      -- tệp A (tệp C dùng): khoản ngoài ca — khớp đúng dòng khoản trên web (người, ngày, quán, cộng / trừ, số tiền), không theo ca
      select * into kh from public.bc_hrm_khoan where id = split_part(k, ':', 2)::bigint;
      if kh.id is null or kh.employee_id is distinct from emp or kh.ngay is distinct from ngay or kh.branch is distinct from cs
         or kh.tien is distinct from tien or (case when kh.cong then 'cong' else 'tru' end) <> loai or coalesce(ca, '') <> ''
      then raise exception 'Việc % không khớp khoản ngoài ca trên web — tải lại trang.', k; end if;
    else
      select c.x2, c.helper_id, c.absent_id, c.reason, c.fine, s2.work_date, s2.shift, b.code,
             exists (select 1 from public.shift_cover_reviews v where v.report_id = c.report_id and v.ok_at is not null) duyet into r
        from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id left join public.branches b on b.id = s2.branch_id
       where c.id = split_part(k, ':', 2)::bigint;
      if not found or r.work_date is distinct from ngay or r.code is distinct from cs or r.shift is distinct from ca or emp is null
         or (nguon = 'x2' and not (coalesce(r.x2, false) and r.helper_id is not distinct from emp))   -- is not distinct: người ngoài (helper_id rỗng) không khớp ai
         or (nguon = 'tru' and not (coalesce(r.reason, '') = 'nho_ql' and r.absent_id is not distinct from emp))
         or (nguon = 'go' and not (coalesce(r.reason, '') in ('tu_tim', 'ma_chay', 'doi_ca', 'nho_ql') and coalesce(r.fine, 0) = 0 and r.duyet and r.absent_id is not distinct from emp))   -- tệp 317
         or (nguon = 'phat' and not (coalesce(r.fine, 0) > 0 and r.absent_id is not distinct from emp))
      then raise exception 'Việc % không khớp dòng nghỉ / làm thay trên web — tải lại trang.', k; end if;
      -- tệp 352: cộng x2 / trừ / phạt — máy chủ tự kiểm ca đã duyệt, dòng còn khớp và SỐ TIỀN (không tin số trình duyệt gửi)
      if nguon in ('x2', 'tru', 'phat') then
        vi := public.app__bln_viec_kiem(split_part(k, ':', 2)::bigint, nguon, tien);
        if vi is not null then raise exception 'Việc % máy chủ không nhận: % — tải lại trang.', k, vi; end if;
      end if;
    end if;
    tu := ngay::date - (extract(isodow from ngay::date)::int - 1);
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, ca, cs, tien, gc, dong_y_luc, dong_y_boi, dong_y_may, truoc, gio, dong)
      values (tu, k, loai, nguon, emp, btrim(x ->> 'ma'), x ->> 'ten', ngay, nullif(ca, ''), cs, tien, x ->> 'gc', bay, p_acc, false, tr, gj,
              left(nullif(x ->> 'dong', ''), 200))   -- tệp B: khoá dòng
      on conflict do nothing;   -- việc đang có dòng hiệu lực cùng khoá (bấm hai lần / hai thẻ): giữ dòng cũ
    if found then n := n + 1; end if;
  end loop;
  perform public.app_log('bln_so_them', format('ngay=%s moi=%s xoa=%s lai=%s', p_ngay, n, coalesce(cardinality(p_xoa), 0), coalesce(cardinality(p_lai), 0)));
  return n;
end $function$;

insert into public.app_migrations(file) values ('352_luong_ra_soat.sql') on conflict (file) do nothing;
