-- 368: Ca FULL TIME — Duyệt lại phần nào thì phần kia theo · danh sách ca FULL TIME còn lệch (anh Tiến 30/12/2026 "Sửa luôn")
--
-- Tệp 366 chỉ cho phần kia theo khi lý do của người nghỉ VỪA ĐỔI ở phiếu đang duyệt. Duyệt lại phiếu đã đúng lý do (không đổi gì)
-- thì phần kia không theo, nên ca FULL TIME còn hai lý do (vd phần Chiều Bỏ ca, phần Tối Nhờ QL tìm). Từ tệp này:
--   * Bấm Duyệt / Duyệt lại / Duyệt cả buổi trên web: mọi người nghỉ có ca FULL TIME ở phiếu đó → phần kia (đã chốt xong, cũng ghi nghỉ)
--     theo lý do của phiếu này, Bỏ ca vẫn chỉ phạt một lần (app__ft_dong_bo của tệp 366, nay gọi cho mọi người nghỉ của phiếu).
--     Máy tự duyệt lại khi Đổi cơ sở / đổi lịch / bù từ HRM thì giữ như tệp 366 (chỉ người vừa đổi lý do) — không tự đổi tiền người khác.
--     Tệp này không đổi tiền của ai: tiền chỉ đổi khi Chủ / Quản lý tổng bấm Duyệt lại một ca.
--   * app_ft_lech(từ, đến): danh sách ca FULL TIME còn lệch cho trang Duyệt theo buổi (chỉ Chủ / Quản lý tổng, chỉ đọc, không chặn thêm gì):
--       mau_thuan  một phiếu ghi nghỉ, phiếu kia ghi có làm trùm sang phần này từ 30 phút (tệp 366 chặn duyệt)
--       khac_ly_do hai phần cùng nghỉ mà khác lý do (hoặc khác lựa chọn tiền Nghỉ hẳn)
--       phat_hai   Bỏ ca bị phạt ở hơn một phần
--       gio_lech   hai phiếu cùng ghi có làm mà giờ khác nhau: web tính theo giờ vào sớm nhất – ra muộn nhất của hai phiếu
--                  (tệp 237) nên dư từ 30 phút so với giờ phiếu của phần đó ghi (vd về sớm: phiếu Chiều 15:00–23:00, phiếu Tối 15:00–20:15)
--     Chỉ ngày còn sửa được (tháng / ngày chưa chốt) và cơ sở người xem được xem.
-- Chạy lại nhiều lần không sao.

-- ===== Duyệt: ca FULL TIME — duyệt lại phần nào thì phần kia theo (thân hàm như tệp 366, thêm một đoạn sau bước ghi) =====
create or replace function public.app_cv_approve(p_id bigint, p_items jsonb, p_note text)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a public.accounts; r public.shift_reports; c public.shift_covers; st text; t text; cu jsonb;   -- tệp 228
        m text; nv public.employees; tk public.accounts;   -- tệp 366
        ctx text;   -- tệp 368
begin
  a := public.app__need('doi_soat');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng duyệt nghỉ / làm thay.'; end if;   -- tệp 220
  select * into r from public.shift_reports where id = p_id for update;
  if r.id is null or r.status not in ('hoan_thanh', 'dang_chot') then raise exception 'Không tìm thấy phiếu.'; end if;   -- bước 46: làm được cả khi đang chốt
  if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception 'Phiếu đã HOÀN THÀNH ĐỐI SOÁT. Bấm "Mở lại đối soát" trước khi sửa.'; end if;
  perform public.app__luong_chan(r.work_date); perform public.app__cv_chot_chan(r.id);   -- tệp 266 (a6b.5)
  p_items := public.app__cv_ver_kiem(p_id, p_items);   -- tệp 254
  select jsonb_agg(to_jsonb(k)) into cu from public.shift_covers k where k.report_id = p_id and exists (select 1 from public.shift_cover_reviews v where v.report_id = p_id and v.ok_at is not null);
  -- ca chưa duyệt, duyệt không gửi kèm dòng: ghi lại các dòng đã lưu theo quy tắc mới (bỏ dòng người chuyển quán, trừ cả ca)
  if p_items is null and cu is null then
    p_items := (select jsonb_agg(jsonb_build_object('absent_id', k.absent_id, 'reason', k.reason, 'helper_id', k.helper_id, 'helper_name', k.helper_name, 'hours', k.hours, 'x2', k.x2, 'note', k.note) order by k.id)
                  from public.app__cv_giu(p_id) k);   -- tệp 237: giờ làm hiện tại
  end if;
  if p_items is not null then perform public.app__cv_write(p_id, p_items); end if;
  -- tệp 368 (anh Tiến 30/12 "Duyệt lại phần nào thì phần kia cũng theo"): bấm Duyệt / Duyệt lại / Duyệt cả buổi trên web → mọi người nghỉ
  -- có ca FULL TIME ở phiếu này: phần kia (đã chốt xong, cũng ghi nghỉ) theo lý do phiếu này, kể cả khi không đổi gì; Bỏ ca vẫn phạt một lần.
  -- Máy tự duyệt lại (Đổi cơ sở, đổi lịch, bù từ HRM) giữ như tệp 366: chỉ người vừa đổi lý do (app__cv_write đã làm).
  get diagnostics ctx = pg_context;
  if array_length(string_to_array(ctx, 'function '), 1) <= 2 or ctx ~ 'app_cv_approve_buoi\(' then
    perform public.app__ft_dong_bo(p_id, coalesce((select array_agg(distinct k.absent_id) from public.shift_covers k
                                                    where k.report_id = p_id and k.absent_id is not null), '{}'::bigint[]));
  end if;
  if coalesce(a.system_role, '') <> 'chu' and a.employee_id is not null and exists (select 1 from public.shift_covers sc where sc.report_id = p_id and sc.helper_id = a.employee_id and sc.x2
       and not exists (select 1 from jsonb_to_recordset(coalesce(cu, '[]')) o(helper_id bigint, x2 boolean, hours numeric) where o.helper_id = sc.helper_id and o.x2 and o.hours = sc.hours)) then
    raise exception 'Ca này có dòng x2 cho chính bạn — không tự duyệt x2 cho mình được. Bấm Lưu (không duyệt) rồi nhờ Chủ duyệt.'; end if;   -- tệp 266 (a6.21)
  st := public.app__cv_state(p_id);
  if st in ('chua_phan_loai', 'lech') then raise exception 'Chưa phân loại đủ người nghỉ / người hỗ trợ của ca.'; end if;
  if st = 'khong_can' then return st; end if;
  perform public.app__gio_chan(p_id);   -- tệp 227: giờ đỏ thì chưa duyệt
  -- tệp 366: ca FULL TIME — phiếu kia ghi có làm (giờ trùm sang phần này) mà phiếu này ghi nghỉ → chưa duyệt
  select string_agg(z.l, ' ') into m
    from (select public.app__ft_loi(p_id, k.absent_id) l
            from (select distinct k0.absent_id from public.shift_covers k0 where k0.report_id = p_id and k0.absent_id is not null and not (k0.absent_id = any(public.app__cv_chuyen(p_id)))) k) z
   where z.l is not null;
  if m is not null then raise exception '%', m; end if;
  -- tệp 366: Nghỉ hẳn — duyệt xong cho Ngừng làm từ ngày của ca (như nút Ngừng làm ở Quản lý nhân viên)
  for nv in select x9.* from public.employees x9
             where x9.id in (select k.absent_id from public.shift_covers k where k.report_id = p_id and k.absent_id is not null and (k.reason = 'nghi_han' or k.nh_chon is not null))
               and x9.status is distinct from 'Ngừng làm' order by x9.id loop
    if not coalesce(public.app_can('quan_ly_nhan_vien'), false) then raise exception 'Nghỉ hẳn: cần quyền Quản lý nhân viên để cho % Ngừng làm.', nv.code || ' – ' || nv.name; end if;
    tk := null;
    select * into tk from public.accounts where employee_id = nv.id;
    if coalesce(tk.id = a.id, false) then raise exception 'Không tự chọn Nghỉ hẳn cho chính mình được.'; end if;
    if coalesce(tk.system_role, '') = 'chu' then raise exception 'Không thể cho tài khoản Chủ Ngừng làm.'; end if;
    if coalesce(tk.system_role, '') = 'ql_tong' and not coalesce(public.app_can('phan_quyen'), false) then raise exception 'Chỉ Chủ được cho Quản lý tổng Ngừng làm.'; end if;
    update public.employees set status = 'Ngừng làm', stopped_at = r.work_date || ' 00:00:00', updated_at = public.vn_now_text() where id = nv.id;
    perform public.app_log('ngung_lam', nv.code || ' (nghỉ hẳn từ ca ' || to_char(r.work_date::date, 'DD/MM/YYYY') || ')');
  end loop;
  insert into public.shift_cover_reviews(report_id, set_by, set_at, ok_by, ok_at, ok_note) values (p_id, a.id, public.vn_now_text(), a.id, public.vn_now_text(), nullif(trim(coalesce(p_note, '')), ''))
  on conflict (report_id) do update set ok_by = excluded.ok_by, ok_at = excluded.ok_at, ok_note = excluded.ok_note,
     set_by = coalesce(public.shift_cover_reviews.set_by, excluded.set_by), set_at = coalesce(public.shift_cover_reviews.set_at, excluded.set_at);
  t := public.app__ca_title(r);
  for c in select * from public.shift_covers sc where report_id = p_id and reason <> 'doi_ca'
     and not exists (select 1 from jsonb_to_recordset(cu) o(absent_id bigint, reason text, helper_id bigint, helper_name text, hours numeric, x2 boolean, deduct_hours numeric, fine bigint)
                      where o.absent_id is not distinct from sc.absent_id and o.reason = sc.reason and o.helper_id is not distinct from sc.helper_id and o.helper_name is not distinct from sc.helper_name
                        and o.hours = sc.hours and o.x2 = sc.x2 and o.deduct_hours = sc.deduct_hours and coalesce(o.fine, 0) = coalesce(sc.fine, 0)) loop   -- 194, 228: chỉ báo người có thay đổi
    if c.absent_id is not null and c.id = (select min(k2.id) from public.shift_covers k2 where k2.report_id = p_id and k2.absent_id = c.absent_id)
       and c.reason <> 'nghi_han' and c.nh_chon is null   -- tệp 366: nghỉ hẳn — tiền ca này Chủ chọn sau, không báo
       and not (c.reason = 'bo_ca' and coalesce(c.fine, 0) = 0 and exists (select 1 from public.shift_covers k8 where k8.absent_id = c.absent_id and k8.report_id <> p_id and k8.reason = 'bo_ca'
                    and coalesce(k8.fine, 0) > 0 and k8.report_id = any(coalesce(public.app__ft_nhom(p_id, c.absent_id), '{}'::bigint[])))) then   -- tệp 366: ca FULL TIME đã phạt ở phần kia
      perform public.app__notify_emp(c.absent_id, case when c.fine > 0 then 'Bỏ ca: bị phạt ' || public.app__vnd(c.fine) when c.deduct_hours > 0 then 'Nghỉ ca: bị trừ ' || c.deduct_hours || ' giờ' else 'Nghỉ ca: không bị trừ' end,
        t || E'\nLý do: ' || public.app__cv_label(c.reason)
        || coalesce(E'\nNgười làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.helper_id), E'\nNgười làm thay: ' || c.helper_name, '')
        || case when c.deduct_hours > 0 then E'\nNhờ quản lý tìm người: trừ cả ca theo lịch vào lương của bạn.' else '' end
        || case when c.fine > 0 and cardinality(coalesce(public.app__ft_nhom(p_id, c.absent_id), '{}'::bigint[])) >= 2 then E'\nCa FULL TIME: chỉ phạt một lần cho cả ca.' else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
    if c.helper_id is not null then
      perform public.app__notify_emp(c.helper_id, case when c.x2 then 'Làm thay ca: được x2 lương' else 'Làm thay ca: lương thường' end,
        t || E'\n' || case when c.absent_id is not null then 'Làm thay: ' || (select e.code || ' – ' || e.name from public.employees e where e.id = c.absent_id) else 'Làm hộ do quản lý yêu cầu' end
        || E'\nSố giờ: ' || c.hours || case when c.x2 then ' (được cộng thêm ' || c.hours || ' giờ)' else '' end
        -- tệp 366 (anh Tiến 30/12 "x2 luôn có lý do"): ghi lý do x2 như trên web
        || case when c.x2 then E'\nLý do x2: ' || case when c.absent_id is null then 'QL yêu cầu làm thêm'
             else 'làm hộ ' || coalesce((select e.code || ' – ' || e.name from public.employees e where e.id = c.absent_id), 'người nghỉ') || ' ('
                  || case when c.nh_chon is not null or c.reason = 'nghi_han' then 'nghỉ hẳn' when c.reason = 'tu_tim' then 'tự tìm người thay' when c.reason = 'nho_ql' then 'nhờ QL tìm'
                          when c.reason = 'ma_chay' then 'QL cho nghỉ' when c.reason = 'bo_ca' then 'bỏ ca' else lower(public.app__cv_label(c.reason)) end || ')' end else '' end
        || E'\nKhông đồng ý thì gửi khiếu nại ở Của tôi › Công của tôi.', '/cua-toi/cong');
    end if;
  end loop;
  perform public.app_log('duyet_nghi_lam_thay', 'report=' || p_id);
  perform public.app__ca_auto_finish(p_id, a.id);
  return public.app__cv_state(p_id);
end $function$;

-- ===== Danh sách ca FULL TIME còn lệch (trang Duyệt theo buổi: khung đỏ đầu trang + dòng đỏ dưới tên người) =====
-- Mỗi người một ngày một dòng: date, branch_id, branch, employee_id, code, name, ft (tên ca FULL TIME), loai (mảng loại lệch, xem đầu tệp),
-- parts (từng phiếu: report_id, shift, nghi, lam, gio, reason, nh_chon, fine, deduct_hours, so_phat, duyet, loi; loại gio_lech: tinh, du),
-- loại gio_lech thêm tinh (giờ web đang tính cả ca) và du (giờ dư so với giờ phiếu ghi).
create or replace function public.app_ft_lech(p_from text, p_to text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare kq jsonb := '[]'::jsonb; x record; p jsonb; loai text[];
begin
  perform public.app__need('doi_soat');
  if not public.app__cv_approve_can() then return '[]'::jsonb; end if;
  if coalesce(p_from, '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_to, '') !~ '^\d{4}-\d{2}-\d{2}$' or p_to < p_from or p_to::date - p_from::date > 92 then
    raise exception 'Khoảng ngày không hợp lệ.'; end if;
  -- (1) ca FULL TIME có phần ghi nghỉ — theo lịch FULL TIME (tháng đã khoá lương: lịch giữ lúc khoá, như app__ca_sched).
  --     Nhóm phiếu đúng như app__ft_nhom (cùng quán, cùng ngày, cùng ca FULL TIME theo lịch người đó) nhưng tính trong MỘT câu:
  --     gọi app__ft_nhom từng dòng thì máy chủ thật soạn lại app__ca_sched mỗi lần (đo 30/12: 2 tháng mất 5 giây, một câu chỉ vài chục ms).
  --     Lọc nhanh trước (rẻ): ngày còn mở, quán được xem, và hôm đó có phiếu đã chốt xong ghi người đó nghỉ (hoặc có từ 2 khoản phạt) —
  --     không thì không thể ra loại lệch nào, khỏi tìm lịch từng phiếu (app__ca_sched tốn ~5–9 ms mỗi lần trên máy chủ thật).
  for x in
    with l0 as materialized (
      select distinct (w.start_date::date + e.weekday)::text d, e.branch_id br, e.employee_id emp
        from public.weekly_schedule_entries e join public.weeks w on w.id = e.week_id
       where e.state = 'ĐÃ XẾP' and not public.app__ca_chain(e.shift) and (w.start_date::date + e.weekday) between p_from::date and p_to::date
      union
      select r.work_date, r.branch_id, k.employee_id from public.luong_chot_ca k join public.shift_reports r on r.id = k.report_id
       where k.co_lich and not public.app__ca_chain(k.sched ->> 'shift') and r.work_date between p_from and p_to),
    l as materialized (
      select l0.d, l0.br, l0.emp from l0
       where public.app__cv_open(l0.d) and public.app__cs_ok(l0.br)
         and (exists (select 1 from public.shift_reports q cross join lateral jsonb_array_elements(public.app__ca_staff(q.id)) z
                       where q.branch_id = l0.br and q.work_date = l0.d and q.status = 'hoan_thanh'
                         and (z ->> 'employee_id')::bigint = l0.emp and z ->> 'source' = 'lich' and not coalesce((z ->> 'worked')::boolean, true))
              or (select count(*) from public.shift_covers k2 join public.shift_reports q on q.id = k2.report_id
                   where q.branch_id = l0.br and q.work_date = l0.d and q.status = 'hoan_thanh' and k2.absent_id = l0.emp and coalesce(k2.fine, 0) > 0) > 1)),
    s as materialized (
      select l.d, l.br, l.emp, q.id rid, q.shift, public.app__ca_sched(q.id, l.emp) ->> 'shift' sh
        from l join public.shift_reports q on q.branch_id = l.br and q.work_date = l.d),
    g as materialized (
      select s.d, s.br, s.emp, s.sh ft, array_agg(s.rid order by coalesce(f.sort_order, 99), s.rid) g
        from s left join public.shifts f on f.name = s.shift
       where s.sh is not null and not public.app__ca_chain(s.sh)
       group by s.d, s.br, s.emp, s.sh),
    c as (
      select g.d, g.br, g.emp, g.ft, g.g, count(*) n,
             bool_or(exists (select 1 from jsonb_array_elements(public.app__ca_staff(q.id)) z
                              where (z ->> 'employee_id')::bigint = g.emp and z ->> 'source' = 'lich' and not coalesce((z ->> 'worked')::boolean, true))) co_nghi,
             sum((select count(*) from public.shift_covers k2 where k2.report_id = q.id and k2.absent_id = g.emp and coalesce(k2.fine, 0) > 0)) so_phat
        from g join public.shift_reports q on q.id = any(g.g) and q.status = 'hoan_thanh'
       where cardinality(g.g) >= 2
       group by g.d, g.br, g.emp, g.ft, g.g)
    select c.d, c.br, c.emp, c.g, c.ft from c
     where c.n >= 2 and (c.co_nghi or c.so_phat > 1)
     order by c.d, c.br, c.emp, c.ft
  loop
    select coalesce(jsonb_agg(jsonb_build_object('report_id', q.id, 'shift', q.shift, 'nghi', nn.nghi, 'lam', st.lam, 'gio', st.gio,
             'reason', k.reason, 'nh_chon', k.nh_chon, 'fine', coalesce(k.fine, 0), 'deduct_hours', coalesce(k.deduct_hours, 0), 'so_phat', coalesce(k.so_phat, 0),
             'duyet', exists (select 1 from public.shift_cover_reviews v where v.report_id = q.id and v.ok_at is not null),
             -- app__ft_loi chỉ báo khi phiếu khác trong nhóm ghi người đó có làm: không có thì khỏi gọi (gọi tốn ~14 ms trên máy chủ thật)
             'loi', case when nn.nghi and exists (select 1 from public.shift_reports q2 cross join lateral jsonb_array_elements(public.app__ca_staff(q2.id)) z2
                                                   where q2.id = any(x.g) and q2.id <> q.id and q2.status = 'hoan_thanh'
                                                     and (z2 ->> 'employee_id')::bigint = x.emp and coalesce((z2 ->> 'worked')::boolean, true))
                         then public.app__ft_loi(q.id, x.emp) end) order by array_position(x.g, q.id)), '[]'::jsonb)
      into p
      from public.shift_reports q
      cross join lateral (select exists (select 1 from public.app__cv_people(q.id) pp where pp.employee_id = x.emp and pp.kind = 'nghi') nghi) nn
      left join lateral (select coalesce((s ->> 'worked')::boolean, true) lam,
                                case when coalesce((s ->> 'worked')::boolean, true) then nullif(concat_ws('–', s ->> 'time_in', s ->> 'time_out'), '') end gio
                           from jsonb_array_elements(public.app__ca_staff(q.id)) s where (s ->> 'employee_id')::bigint = x.emp limit 1) st on true
      left join lateral (select k1.reason, k1.nh_chon, k1.fine, k1.deduct_hours,
                                (select count(*) from public.shift_covers k2 where k2.report_id = q.id and k2.absent_id = x.emp and coalesce(k2.fine, 0) > 0) so_phat
                           from public.shift_covers k1 where k1.report_id = q.id and k1.absent_id = x.emp order by k1.id limit 1) k on true
     where q.id = any(x.g) and q.status = 'hoan_thanh';
    continue when jsonb_array_length(p) < 2;
    loai := '{}';
    if exists (select 1 from jsonb_array_elements(p) z where z ->> 'loi' is not null) then loai := loai || 'mau_thuan'::text; end if;
    if (select count(distinct (z ->> 'reason') || '|' || coalesce(z ->> 'nh_chon', '')) from jsonb_array_elements(p) z
         where (z ->> 'nghi')::boolean and z ->> 'reason' is not null) > 1 then loai := loai || 'khac_ly_do'::text; end if;
    if (select coalesce(sum((z ->> 'so_phat')::int), 0) from jsonb_array_elements(p) z) > 1 then loai := loai || 'phat_hai'::text; end if;
    continue when cardinality(loai) = 0;
    kq := kq || jsonb_build_object('date', x.d, 'branch_id', x.br, 'employee_id', x.emp, 'ft', x.ft, 'loai', to_jsonb(loai), 'parts', p);
  end loop;
  -- (2) hai phiếu cùng ghi có làm mà giờ khác nhau — giờ web tính cho từng phần (app__gio_ngay, tệp 237) so với giờ phiếu của phần đó ghi
  --     (cắt ở giờ bắt đầu ca sau); dư từ 30 phút thì báo. Chỉ đọc: không đổi cách tính giờ.
  for x in
    with gg as materialized (select * from public.app__gio_ngay(p_from, p_to) where ft),
    pr as (
      select a.work_date d, a.branch_id br, a.employee_id emp, a.report_id rx, b.report_id ry, a.shift sx, b.shift sy,
             a.time_in xi, a.time_out xo, b.time_in yi, b.time_out yo, a.gio_ghi ghx, b.gio_ghi ghy, a.gio_tinh gx, b.gio_tinh gy,
             public.app__hm_min(a.time_in) xa, public.app__hm_min(a.time_out) xb0, public.app__hm_min(b.time_in) ya, public.app__hm_min(b.time_out) yb0,
             (select public.app__hm_min(bs.start_time) from public.shifts s join lateral public.app__bs_ngay(a.branch_id, a.work_date) bs on bs.shift_id = s.id
               where s.name = b.shift limit 1) cat
        from gg a join gg b on b.employee_id = a.employee_id and b.work_date = a.work_date and b.branch_id = a.branch_id
         and (a.shift, b.shift) in (('Sáng', 'Chiều'), ('Chiều', 'Tối'))),
    c as (select pr.*, case when xb0 <= xa then xb0 + 1440 else xb0 end xb, case when yb0 <= ya then yb0 + 1440 else yb0 end yb from pr),
    du as (select c.*,
             round(gx - case when least(xb, yb) > greatest(xa, ya) and cat is not null then greatest(0, least(xb, cat) - xa) / 60.0 else ghx end, 2) dx,
             round(gy - case when least(xb, yb) > greatest(xa, ya) and cat is not null then greatest(0, yb - greatest(ya, cat)) / 60.0 else ghy end, 2) dy
           from c)
    select du.* from du where greatest(dx, dy) >= 0.5 and public.app__cv_open(du.d) and public.app__cs_ok(du.br) order by du.d, du.br, du.emp
  loop
    kq := kq || jsonb_build_object('date', x.d, 'branch_id', x.br, 'employee_id', x.emp, 'ft', public.app__ca_sched(x.rx, x.emp) ->> 'shift',
      'loai', jsonb_build_array('gio_lech'), 'tinh', x.gx + x.gy, 'du', greatest(x.dx, 0) + greatest(x.dy, 0),
      'parts', jsonb_build_array(
        jsonb_build_object('report_id', x.rx, 'shift', x.sx, 'nghi', false, 'lam', true, 'gio', x.xi || '–' || x.xo, 'tinh', x.gx, 'du', x.dx,
                           'duyet', exists (select 1 from public.shift_cover_reviews v where v.report_id = x.rx and v.ok_at is not null)),
        jsonb_build_object('report_id', x.ry, 'shift', x.sy, 'nghi', false, 'lam', true, 'gio', x.yi || '–' || x.yo, 'tinh', x.gy, 'du', x.dy,
                           'duyet', exists (select 1 from public.shift_cover_reviews v where v.report_id = x.ry and v.ok_at is not null))));
  end loop;
  return coalesce((select jsonb_agg(z || jsonb_build_object('branch', coalesce(b.display_code, b.code), 'code', e.code, 'name', e.name)
                            order by z ->> 'date', b.sort_order, e.code, z -> 'loai' ->> 0)
                     from jsonb_array_elements(kq) z join public.branches b on b.id = (z ->> 'branch_id')::bigint
                     join public.employees e on e.id = (z ->> 'employee_id')::bigint), '[]'::jsonb);
end $function$;

revoke all on function public.app_ft_lech(text, text) from public, anon;
grant execute on function public.app_ft_lech(text, text) to authenticated;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('368_ft_duyet_lai_lech.sql') on conflict (file) do nothing;
