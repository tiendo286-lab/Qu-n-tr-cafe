-- 3B (đổi sang số thật lúc lên web) — Chốt lương theo ngày, phần máy chủ B: máy sửa HRM theo ngày đã chốt, Kiểm tra, ghi kết quả so, báo Chủ.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-18-chot-luong-theo-ngay-design.md (anh Tiến chốt 18/12 khuya)
-- Kế hoạch: tai_lieu/superpowers/plans/2026-12-19-chot-luong-theo-ngay.md (Task 6). Bài thử: kiem_tra/bln_ngay_cuc_bo.sql (nhóm M)
-- Chạy SAU tệp A (3A_bln_ngay_khoa.sql). Vùng khoá 2 (lương): KHÔNG đổi số web tính — chỉ đổi cách giao việc cho máy và ghi lịch sử.
-- Chạy lại nhiều lần không sao.
--
-- Đổi so với bản đang chạy (lấy thân hàm từ bản sao 18/12 22:41 + tệp A, chỉ đổi đúng chỗ):
--   app_hrm_may_viec: giao việc của NGÀY ĐÃ CHỐT (không theo Chốt tuần nữa); việc khoản ngoài ca (kh) giao dù ngày chưa chốt;
--     xoa / cho_thay xét Chốt tháng; thêm lay_lai (tháng cần lấy lại file vì có yêu cầu Kiểm tra), ngay_nut; bỏ tự lập theo tuần.
--   app_hrm_may_ket: thêm lịch sử "máy" của ngày đã chốt và dòng "Máy làm xong N/N việc".
--   app__bln_so_them (tệp A): nhận "Máy gỡ lịch" kiểu B khi anh chọn (dấu b); ghi khoá dòng (dong) của việc.
--   app__bln_ngay_j (tệp A): không đếm việc đã thay bằng việc làm lại (lam_lai).
--   Mới: app_bln_kiem_yc, app_bln_kiem_ghi, app_bln_viec, app_bln_dong_tu_sua, app__bln_viec_ten, app__bln_tien.

-- ========== 1. Bảng (đầu tệp: máy chủ chạy cả tệp trong một giao dịch) ==========
-- khoá dòng của trang ngày (để trang biết việc máy thuộc dòng nào) + trạng thái lam_lai: việc đã thấy trên HRM được thay bằng việc làm lại
-- cùng khoá ("Cho máy sửa lại theo số đã chốt") — ra khỏi chỉ mục duy nhất hrm_sua_so_k_con để việc mới vào sổ được
alter table public.hrm_sua_so add column if not exists dong text;
alter table public.hrm_sua_so drop constraint if exists hrm_sua_so_trang_check;
alter table public.hrm_sua_so add constraint hrm_sua_so_trang_check
  check (trang = any (array['cho', 'da_lam', 'da_thay', 'loi', 'cho_xoa', 'da_hoan', 'loi_xoa', 'huy', 'lam_lai']));

-- ========== 2. Hàm nội bộ ==========
-- tên việc máy trên lịch sử ngày (cùng chữ với tenViec ở docs/js/bln_sau_tinh.js, không kèm tiền)
create or replace function public.app__bln_viec_ten(s public.hrm_sua_so) returns text
 language sql immutable security definer set search_path to 'public' as $$
  select case when s.loai = 'gio' or s.nguon = 'quen' then btrim('bù giờ ' || case when s.gio ->> 'ben' = 'vao' then 'vào' else 'ra' end || ' ' || coalesce(s.gio ->> 'gio', ''))
              when coalesce(s.k, '') like 'gq:%' then 'gỡ mọi lịch'
              when coalesce(s.k, '') like 'go:%' then 'gỡ lịch'
              when s.loai = 'lich' or s.nguon = 'phat' then 'thêm lịch'
              else 'lập phiếu ' || case when s.nguon = 'tc' or coalesce(s.k, '') like 'tc:%' then 'thông ca' when s.loai = 'tru' then 'trừ' else 'cộng' end end
$$;
-- số tiền dạng 115.000
create or replace function public.app__bln_tien(p bigint) returns text
 language sql immutable set search_path to 'public' as $$
  select replace(to_char(coalesce(p, 0), 'FM999,999,999,999'), ',', '.')
$$;

-- mục ngày cho trang (tệp A) — tệp B: việc lam_lai (đã thay bằng việc làm lại) không đếm
create or replace function public.app__bln_ngay_j(p_ngay text) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $$
declare n public.bln_ngay; tt jsonb := public.app__bln_ngay_tt(p_ngay);
begin
  select * into n from public.bln_ngay where ngay = p_ngay;
  return jsonb_build_object(
    'd', p_ngay, 'buoi', (tt ->> 'buoi')::int, 'chua_duyet', (tt ->> 'chua_duyet')::int,
    'chot', case when coalesce(n.dang_chot, false) then jsonb_build_object('luc', n.chot_luc, 'boi', public.app__hrm_ten(n.chot_boi), 'nguon', n.nguon) end,
    'mo', case when n.mo_lai_luc is not null then jsonb_build_object('luc', n.mo_lai_luc, 'boi', public.app__hrm_ten(n.mo_lai_boi), 'ly_do', n.mo_ly_do) end,
    'trang', case when coalesce(n.dang_chot, false) then n.trang end,
    'do_n', coalesce(n.do_n, 0),
    'may', (select jsonb_build_object('tong', count(*) filter (where s.trang not in ('huy', 'lam_lai')),
                                      'cho', count(*) filter (where s.trang in ('cho', 'cho_xoa')),
                                      'xong', count(*) filter (where s.trang in ('da_lam', 'da_thay', 'da_hoan')),
                                      'loi', count(*) filter (where s.trang in ('loi', 'loi_xoa')))
              from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh'),
    'kiem_yc', n.kiem_yc_luc, 'kiem_luc', n.kiem_luc,
    'so_n', (select count(*) from public.bln_ngay_so s where s.ngay = p_ngay),
    'dong_ls', coalesce((select jsonb_agg(distinct l.dong) from public.bln_ngay_ls l where l.ngay = p_ngay and l.loai in ('doi', 'khop_lai', 'so') and l.dong is not null), '[]'::jsonb),
    'file_moi', public.app__bln_file_moi(p_ngay));
end $$;

-- Ghi việc máy của một ngày vào sổ (tệp A). Tệp B chỉ đổi 2 chỗ (đánh dấu "tệp B" bên dưới):
--   (1) "Máy gỡ lịch" kiểu B (web không ghi người này ở quán nào cả ngày): nhận khi việc có dấu b = true (anh đã chọn ở trang ngày);
--       vẫn chặn khi web có ca / dòng nghỉ của người đó ở đúng quán ngày đó.
--   (2) ghi khoá dòng (dong) của việc.
create or replace function public.app__bln_so_them(p_ngay text, p_moi jsonb, p_xoa bigint[], p_acc bigint, p_lai bigint[] default null) returns integer
 language plpgsql security definer set search_path to 'public' as $function$
declare d date; bay text := public.vn_now_text(); tu date; kh public.bc_hrm_khoan;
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
    if coalesce(k, '') !~ '^((x2|tru|lich|go):[0-9]+|gio:[0-9]+:[0-9]+|gq:[0-9]+:[0-9]{8}:[^:]+|tc:[0-9]+:[0-9]{8}:[0-9]+|kh:[0-9]+)$'
       or coalesce(loai, '') not in ('cong', 'tru', 'lich', 'gio') or coalesce(nguon, '') not in ('x2', 'tru', 'phat', 'quen', 'go', 'gq', 'tc', 'kh')
       or split_part(k, ':', 1) <> (case nguon when 'phat' then 'lich' when 'quen' then 'gio' else nguon end)
       or (nguon = 'x2' and loai <> 'cong') or (nguon = 'tru' and loai <> 'tru') or (nguon = 'phat' and loai <> 'lich')
       or (nguon = 'quen' and loai <> 'gio') or (loai = 'gio' and nguon <> 'quen') or (nguon in ('go', 'gq') and loai <> 'lich')
       or (nguon = 'tc' and loai <> 'cong') or (nguon = 'kh' and loai not in ('cong', 'tru'))
    then raise exception 'Việc không hợp lệ (%).', coalesce(k, '?'); end if;
    if coalesce(ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or (nguon <> 'kh' and ngay <> p_ngay) then
      raise exception 'Việc % có ngày % không phải ngày %.', k, coalesce(ngay, '?'), to_char(d, 'DD/MM');
    end if;
    if not public.app__thang_open(ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.', substr(ngay, 6, 2), left(ngay, 4); end if;
    tien := case when coalesce(x ->> 'tien', '') ~ '^\d+$' then (x ->> 'tien')::bigint end;
    emp := case when coalesce(x ->> 'e', '') ~ '^\d+$' then (x ->> 'e')::bigint end;
    if coalesce(tien, 0) <= 0 then raise exception 'Việc % chưa có số tiền.', k; end if;
    if (nguon = 'go' and tien <> 200000) or (nguon = 'gq' and tien % 200000 <> 0) then raise exception 'Việc không hợp lệ (%).', k; end if;   -- tệp 317: HRM phạt tròn ca 200.000đ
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

-- ========== 3. Máy: giao việc theo ngày đã chốt ==========
-- bản đang chạy (tệp 317) — tệp B đổi:
--   lam = việc chờ của ngày đã chốt (app__bln_ngay_khoa) hoặc khoản ngoài ca (kh), tháng chưa Chốt tháng (bỏ điều kiện Chốt tuần);
--   xoa / cho_thay: app__cv_open → app__thang_open (ngày đã chốt vẫn phải gỡ / xem được);
--   lay_lai: các tháng có ngày đang chốt mà yêu cầu Kiểm tra mới hơn lần lấy file cuối của tháng → máy lấy lại file;
--   ngay_nut: các ngày chốt bằng nút trong 70 ngày gần nhất; tuan_tu_lap = [] (Chốt ngày đã là Đồng ý — bỏ tự lập theo tuần).
create or replace function public.app_hrm_may_viec(p_may text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare tl boolean := public.app__hrm_tu_lap(); ban text;
begin
  if not public.app__bc_hrm_can() then raise exception 'Không có quyền.'; end if;
  ban := public.app__hrm_giu(p_may);
  if ban is not null then
    return jsonb_build_object('ban', ban, 'tu_lap', tl, 'la_chu', public.app__hrm_la_chu(), 'lam', '[]'::jsonb, 'xoa', '[]'::jsonb, 'cho_thay', '[]'::jsonb, 'tuan_tu_lap', '[]'::jsonb, 'nk_thang', '{}'::jsonb,
                              'lay_lai', '[]'::jsonb, 'ngay_nut', '[]'::jsonb);
  end if;
  return jsonb_build_object('tu_lap', tl, 'la_chu', public.app__hrm_la_chu(),
    'nk_thang', public.app__hrm_nk_thang(),
    'lam', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s
                      where s.trang = 'cho' and (s.nguon = 'kh' or public.app__bln_ngay_khoa(s.ngay)) and public.app__thang_open(s.ngay)), '[]'),
    'xoa', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s where s.trang = 'cho_xoa' and public.app__thang_open(s.ngay)), '[]'),
    'cho_thay', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s where s.trang in ('da_lam', 'loi') and public.app__thang_open(s.ngay)), '[]'),
    'tuan_tu_lap', '[]'::jsonb,
    'lay_lai', coalesce((select jsonb_agg(z.thang order by z.thang) from (
                  select distinct left(b.ngay, 7) thang from public.bln_ngay b
                   where b.dang_chot and b.kiem_yc_luc is not null
                     and b.kiem_yc_luc > coalesce((select max(n.luc) from public.hrm_may_nk n where n.thang = left(b.ngay, 7) and n.loai = 'lay_file'), '')) z), '[]'),
    'ngay_nut', coalesce((select jsonb_agg(b.ngay order by b.ngay) from public.bln_ngay b
                  where b.dang_chot and b.nguon = 'nut' and b.ngay >= to_char(public.vn_now()::date - 70, 'YYYY-MM-DD')), '[]'));
end $function$;

-- máy báo kết quả một việc — bản đang chạy (tệp 317), tệp B thêm (cuối hàm): lịch sử "máy" của ngày đã chốt
--   "<HH:MM> · <việc> · <người> · <ca quán> · <tiền>đ · xong | lỗi: <lý do>" (gỡ / thêm lại khi Hoàn lại: "hoàn lại <việc>"),
--   và "Máy làm xong N/N việc[ · n lỗi]" khi ngày hết việc chờ. Khoản ngoài ca (kh) thuộc Cuối tháng — không ghi vào ngày.
create or replace function public.app_hrm_may_ket(p_id bigint, p_ok boolean, p_loi text, p_may text, p_hang jsonb default null) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare s public.hrm_sua_so; bay text := public.vn_now_text(); ly text := left(nullif(btrim(coalesce(p_loi, '')), ''), 500); san boolean;
  HUY_GIO constant text := 'Chủ huỷ đúng lúc máy đang làm — máy đã bù giờ trên HRM (không gỡ được)'; la_go boolean; gop jsonb;
  s2 public.hrm_sua_so; tg int; xg int; lg int;   -- tệp B
begin
  if not public.app__bc_hrm_can() then raise exception 'Không có quyền.'; end if;
  if public.app__hrm_giu(p_may) is not null then raise exception 'Máy khác đang giữ lượt sửa HRM — máy này dừng.'; end if;
  select * into s from public.hrm_sua_so where id = p_id for update;
  if not found then raise exception 'Không có việc #%.', p_id; end if;
  la_go := s.loai = 'lich' and s.nguon in ('go', 'gq');   -- tệp 317: việc gỡ lịch (Hoàn lại = thêm lại)
  -- tệp 317: hàng máy đã gỡ của việc gỡ mọi lịch (lúc việc đang chờ / Chủ vừa huỷ): chỉ nhận mảng ≤ 20 hàng { ca, caGio } đủ chữ, GỘP với hàng lượt
  -- trước đã ghi (lượt lỗi giữa chừng rồi làm lại) — kẻo Hoàn lại thiếu hàng
  if s.nguon = 'gq' and s.trang in ('cho', 'huy') and jsonb_typeof(p_hang) = 'array' and jsonb_array_length(p_hang) <= 20 then
    select coalesce(jsonb_agg(h order by h ->> 'ca', h ->> 'caGio'), '[]') into gop
      from (select distinct jsonb_build_object('ca', left(btrim(e ->> 'ca'), 100), 'caGio', left(btrim(e ->> 'caGio'), 30)) h
              from jsonb_array_elements(coalesce(s.go, '[]') || p_hang) e
             where jsonb_typeof(e) = 'object' and coalesce(btrim(e ->> 'ca'), '') <> '' and coalesce(btrim(e ->> 'caGio'), '') <> '') z;
    update public.hrm_sua_so set go = gop where id = s.id;
    s.go := gop;
  end if;
  san := coalesce(s.loai in ('lich', 'gio') and ly = 'co_san' and s.thu_lan <= 1 and (s.nguon is distinct from 'gq' or coalesce(jsonb_array_length(s.go), 0) = 0), false);   -- ly rỗng → false (không NULL)
  if s.trang = 'cho' and coalesce(p_ok, false) then
    update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, co_san = san,
      loi = case when san then case when s.loai = 'gio' then 'HRM đã có giờ này sẵn — máy không sửa' when la_go then 'HRM không có lịch này — máy không gỡ' else 'HRM đã có lịch sẵn — máy không thêm' end end where id = s.id;
  elsif s.trang = 'huy' and coalesce(p_ok, false) and s.loai = 'gio' then
    if san then null;   -- HRM có sẵn, máy không sửa gì: giữ huỷ
    elsif exists (select 1 from public.hrm_sua_so o where o.k = s.k and o.id <> s.id and o.trang in ('cho', 'da_lam', 'da_thay', 'loi')) then
      update public.hrm_sua_so set lam_luc = bay, loi = HUY_GIO where id = s.id;
    else
      update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, loi = HUY_GIO where id = s.id;
    end if;
  elsif s.trang = 'huy' and coalesce(p_ok, false) then
    if not san then update public.hrm_sua_so set trang = 'cho_xoa', lam_luc = bay,
      loi = case when la_go then 'Chủ huỷ đúng lúc máy đang làm — máy đã gỡ lịch trên HRM, sẽ thêm lại' else 'Chủ huỷ đúng lúc máy đang làm — máy đã làm trên HRM, sẽ gỡ' end where id = s.id; end if;
  elsif s.trang = 'huy' and s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then   -- tệp 317: máy gỡ được một phần rồi lỗi → thêm lại phần đã gỡ
    update public.hrm_sua_so set trang = 'cho_xoa', lam_luc = bay, loi = 'Chủ huỷ đúng lúc máy đang gỡ lịch — máy đã gỡ một phần, sẽ thêm lại' where id = s.id;
  elsif s.trang = 'huy' then
    null;   -- việc đã huỷ mà máy làm lỗi: không có gì trên HRM
  elsif s.trang = 'cho' then
    update public.hrm_sua_so set trang = 'loi', lam_luc = bay, loi = coalesce(ly, 'Lỗi không rõ') where id = s.id;
  elsif s.trang = 'cho_xoa' and coalesce(p_ok, false) then
    update public.hrm_sua_so set trang = 'da_hoan', xoa_luc = bay, loi = null where id = s.id;
  elsif s.trang = 'cho_xoa' then
    update public.hrm_sua_so set trang = 'loi_xoa', xoa_luc = bay, loi = coalesce(ly, 'Lỗi không rõ') where id = s.id;
  else raise exception 'Việc #% không còn chờ máy (đang "%").', s.id, s.trang; end if;
  select * into s2 from public.hrm_sua_so where id = p_id;
  -- tệp B: lịch sử "máy" của ngày đã chốt (s = trước khi máy báo, s2 = sau)
  if s.trang in ('cho', 'cho_xoa') and s.nguon <> 'kh' and public.app__bln_ngay_khoa(s.ngay) then
    perform public.app__bln_ls(s.ngay, 'may',
      substr(bay, 12, 5) || ' · ' || case when s.trang = 'cho_xoa' then 'hoàn lại ' else '' end || public.app__bln_viec_ten(s)
      || ' · ' || coalesce(nullif(btrim(s.ten), ''), s.ma, '?') || ' · ' || coalesce(nullif(btrim(coalesce(s.ca, '') || ' ' || coalesce(s.cs, '')), ''), '—')
      || ' · ' || public.app__bln_tien(s.tien) || 'đ · '
      || case when s2.trang in ('da_lam', 'da_hoan') then 'xong' || case when coalesce(s2.co_san, false) and s2.loi is not null then ' (' || s2.loi || ')' else '' end
              else 'lỗi: ' || coalesce(s2.loi, 'không rõ') end,
      null, s.dong);
    if not exists (select 1 from public.hrm_sua_so z where z.ngay = s.ngay and z.nguon <> 'kh' and z.trang in ('cho', 'cho_xoa')) then
      select count(*) filter (where z.trang not in ('huy', 'lam_lai')), count(*) filter (where z.trang in ('da_lam', 'da_thay', 'da_hoan')),
             count(*) filter (where z.trang in ('loi', 'loi_xoa'))
        into tg, xg, lg from public.hrm_sua_so z where z.ngay = s.ngay and z.nguon <> 'kh';
      perform public.app__bln_ls(s.ngay, 'may', format('Máy làm xong %s/%s việc', xg, tg) || case when lg > 0 then format(' · %s lỗi', lg) else '' end);
    end if;
  end if;
  return public.app__hrm_so_j(s2);
end $function$;

-- ========== 4. Hàm web gọi ==========
-- Kiểm tra (Chủ / Quản lý tổng): còn việc máy chờ thì báo; không thì ghi yêu cầu — máy lấy lại file của tháng (lay_lai), trang so lại
create or replace function public.app_bln_kiem_yc(p_ngay text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; n public.bln_ngay; d date; tg int; cg int;
begin
  a := public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng bấm Kiểm tra.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));
  select * into n from public.bln_ngay where ngay = p_ngay;
  if not coalesce(n.dang_chot, false) then raise exception 'Ngày % chưa chốt — tải lại trang.', to_char(d, 'DD/MM'); end if;
  select count(*) filter (where s.trang not in ('huy', 'lam_lai')), count(*) filter (where s.trang in ('cho', 'cho_xoa'))
    into tg, cg from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh';
  if cg > 0 then raise exception 'Máy đang làm %/% việc — chờ máy làm xong.', tg - cg, tg; end if;
  if n.kiem_yc_luc is not null then return public.app__bln_ngay_j(p_ngay); end if;   -- đã có yêu cầu đang chờ (bấm hai lần)
  update public.bln_ngay set kiem_yc_luc = public.vn_now_text(), kiem_yc_boi = a.id where ngay = p_ngay;
  perform public.app__bln_ls(p_ngay, 'kiem', public.app__hrm_ten(a.id) || ' bấm Kiểm tra');
  return public.app__bln_ngay_j(p_ngay);
end $$;

-- Ghi kết quả so file HRM với số lúc chốt (trang tính bằng soSauChot / doiSo / kiemTom ở docs/js/bln_sau_tinh.js)
--   p_ket = [{ d, trang, do_n, dong: [{ dong, loai: doi | khop_lai | so, so, ghi }], kiem: { ghi, so } }]
--   mỗi ngày đang chốt của tháng, file mới hơn lần ghi trước: cập nhật trạng thái + một dòng "kiem"; mỗi mục dòng một dòng lịch sử
--   (bỏ qua nếu dòng lịch sử mới nhất của cùng dòng, kể từ lần chốt cuối, cùng loại và cùng số); có dòng "doi" mới → báo mọi Chủ.
--   Gọi lại cùng file (hoặc file cũ hơn) không ghi gì thêm. Trả số ngày đã ghi.
create or replace function public.app_bln_kiem_ghi(p_month text, p_file_at text, p_ket jsonb) returns int
 language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; fa text; x jsonb; y jsonb; n public.bln_ngay; d text; cnt int := 0; moi int; nc int; r record; moc bigint; c bigint;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng ghi kết quả so HRM.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  fa := left(replace(coalesce(p_file_at, ''), 'T', ' '), 19);
  if fa !~ '^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$' then raise exception 'Giờ file HRM không hợp lệ.'; end if;
  if jsonb_typeof(coalesce(p_ket, '[]'::jsonb)) <> 'array' then raise exception 'Kết quả so không hợp lệ — tải lại trang.'; end if;
  for x in select z from jsonb_array_elements(coalesce(p_ket, '[]'::jsonb)) z loop
    if jsonb_typeof(x) <> 'object' then continue; end if;
    d := x ->> 'd';
    if coalesce(d, '') !~ '^\d{4}-\d{2}-\d{2}$' or left(d, 7) <> p_month then continue; end if;
    perform pg_advisory_xact_lock(hashtext('bln_ngay:' || d));
    select * into n from public.bln_ngay where ngay = d;
    if not coalesce(n.dang_chot, false) or coalesce(n.kiem_luc, '') >= fa then continue; end if;   -- ngày chưa chốt / file này đã ghi
    update public.bln_ngay set
        trang = case when x ->> 'trang' in ('dang_sua', 'khop', 'doi') then x ->> 'trang' else trang end,
        do_n = case when coalesce(x ->> 'do_n', '') ~ '^\d{1,5}$' then (x ->> 'do_n')::int else do_n end,
        kiem_luc = fa,
        kiem_yc_luc = case when kiem_yc_luc is not null and fa > kiem_yc_luc then null else kiem_yc_luc end,
        kiem_yc_boi = case when kiem_yc_luc is not null and fa > kiem_yc_luc then null else kiem_yc_boi end
     where ngay = d;
    perform public.app__bln_ls(d, 'kiem', coalesce(nullif(btrim(x -> 'kiem' ->> 'ghi'), ''), 'Kiểm tra file HRM ' || fa),
      case when jsonb_typeof(x -> 'kiem' -> 'so') = 'object' and length((x -> 'kiem' -> 'so')::text) <= 2000 then x -> 'kiem' -> 'so' end);
    moc := coalesce((select max(l.id) from public.bln_ngay_ls l where l.ngay = d and l.loai in ('chot', 'chot_lai', 'so_bu')), 0);
    moi := 0;
    for y in select z from jsonb_array_elements(case when jsonb_typeof(x -> 'dong') = 'array' then x -> 'dong' else '[]'::jsonb end) z loop
      if jsonb_typeof(y) <> 'object' or coalesce(y ->> 'dong', '') = '' or coalesce(y ->> 'loai', '') not in ('doi', 'khop_lai', 'so') then continue; end if;
      select l.loai, l.so into r from public.bln_ngay_ls l
       where l.ngay = d and l.dong = left(y ->> 'dong', 200) and l.loai in ('doi', 'khop_lai', 'so') and l.id > moc order by l.id desc limit 1;
      if found and r.loai = y ->> 'loai' and r.so is not distinct from (case when jsonb_typeof(y -> 'so') = 'object' then y -> 'so' end) then continue; end if;
      perform public.app__bln_ls(d, y ->> 'loai', coalesce(nullif(btrim(y ->> 'ghi'), ''), 'HRM đổi'),
        case when jsonb_typeof(y -> 'so') = 'object' and length((y -> 'so')::text) <= 2000 then y -> 'so' end, left(y ->> 'dong', 200));
      if y ->> 'loai' = 'doi' then moi := moi + 1; end if;
    end loop;
    if moi > 0 then
      nc := 0;
      -- như app__ca_auto_notify: mọi Chủ (không khoá); kể cả người đang mở trang máy nếu là Chủ — họ cần thấy thông báo trên điện thoại
      for c in select id from public.accounts where system_role = 'chu' and coalesce(locked, 0) = 0 loop
        perform public.app__notify(c, 'HRM đổi sau chốt lương',
          format('Ngày %s: %s dòng HRM khác số đã chốt — anh xem và chọn cách sửa.', to_char(d::date, 'DD/MM'), moi),
          '/quan-ly/chot-thang/luong-ngay?thang=' || left(d, 7) || '&ngay=' || d);
        nc := nc + 1;
      end loop;
      perform public.app__bln_ls(d, 'thong_bao', format('Đã báo %s Chủ: %s dòng HRM đổi sau chốt', nc, moi));
    end if;
    cnt := cnt + 1;
  end loop;
  perform public.app_log('bln_kiem_ghi', format('thang=%s file=%s ngay=%s', p_month, fa, cnt));
  return cnt;
end $$;

-- Cho máy sửa lại theo số đã chốt / Thử lại việc lỗi / Máy gỡ lịch sau chốt (chỉ Chủ, ngày đang chốt, tháng chưa Chốt tháng)
--   việc mới cùng khoá với việc đã thấy trên HRM (da_thay): dòng cũ thành lam_lai, việc mới vào sổ; p_lai = việc lỗi làm lại (nút Thử lại)
create or replace function public.app_bln_viec(p_ngay text, p_moi jsonb, p_xoa bigint[], p_lai bigint[] default null) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; n public.bln_ngay; d date; nv int; nl int;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) <> 0 then raise exception 'Chỉ Chủ cho máy sửa lại ngày đã chốt.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  if not public.app__thang_open(p_ngay) then raise exception 'Tháng % đã Chốt tháng.', to_char(d, 'MM/YYYY'); end if;
  if p_moi is not null and jsonb_typeof(p_moi) <> 'array' then raise exception 'Danh sách việc không hợp lệ.'; end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));
  select * into n from public.bln_ngay where ngay = p_ngay;
  if not coalesce(n.dang_chot, false) then raise exception 'Ngày % chưa chốt — tải lại trang.', to_char(d, 'DD/MM'); end if;
  update public.hrm_sua_so s set trang = 'lam_lai', loi = 'HRM đổi sau chốt — máy làm lại'
   where s.trang = 'da_thay' and s.ngay = p_ngay and s.nguon <> 'kh'
     and s.k in (select z ->> 'k' from jsonb_array_elements(coalesce(p_moi, '[]'::jsonb)) z where jsonb_typeof(z) = 'object');
  get diagnostics nl = row_count;
  nv := public.app__bln_so_them(p_ngay, p_moi, p_xoa, a.id, p_lai);
  perform public.app__bln_ls(p_ngay, 'sua_lai',
    public.app__hrm_ten(a.id) || format(' cho máy sửa lại: %s việc mới', nv)
    || case when nl > 0 then format(' (làm lại %s việc)', nl) else '' end
    || case when coalesce(cardinality(p_lai), 0) > 0 then format(' · thử lại %s việc lỗi', cardinality(p_lai)) else '' end
    || case when coalesce(cardinality(p_xoa), 0) > 0 then format(' · huỷ / hoàn lại %s việc', cardinality(p_xoa)) else '' end);
  if exists (select 1 from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh' and s.trang in ('cho', 'cho_xoa')) then
    update public.bln_ngay set trang = 'dang_sua' where ngay = p_ngay;
  end if;
  perform public.app_log('bln_viec', format('ngay=%s moi=%s lam_lai=%s xoa=%s lai=%s', p_ngay, nv, nl, coalesce(cardinality(p_xoa), 0), coalesce(cardinality(p_lai), 0)));
  return public.app__bln_ngay_j(p_ngay);
end $$;

-- "Anh tự sửa trên HRM" của một dòng ở ngày đã chốt (Chủ / Quản lý tổng): dòng chuyển "chờ anh sửa", không đỏ.
--   Dòng lúc chốt không có (HRM mới thêm sau chốt): thêm dòng tối thiểu (không số) để giữ dấu; tắt thì bỏ dòng tối thiểu đó.
create or replace function public.app_bln_dong_tu_sua(p_ngay text, p_dong text, p_bat boolean) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; n public.bln_ngay; d date; bat boolean := coalesce(p_bat, false); dg text := left(btrim(coalesce(p_dong, '')), 200);
begin
  a := public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng nhận tự sửa trên HRM.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  if dg = '' then raise exception 'Thiếu dòng — tải lại trang.'; end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));
  select * into n from public.bln_ngay where ngay = p_ngay;
  if not coalesce(n.dang_chot, false) then raise exception 'Ngày % chưa chốt — tải lại trang.', to_char(d, 'DD/MM'); end if;
  if bat then
    insert into public.bln_ngay_so(ngay, dong, tu_sua_luc, tu_sua_boi) values (p_ngay, dg, public.vn_now_text(), a.id)
      on conflict (ngay, dong) do update set tu_sua_luc = excluded.tu_sua_luc, tu_sua_boi = excluded.tu_sua_boi;
  else
    delete from public.bln_ngay_so where ngay = p_ngay and dong = dg and web is null and hrm is null and dich is null and cach is null;
    update public.bln_ngay_so set tu_sua_luc = null, tu_sua_boi = null where ngay = p_ngay and dong = dg;
  end if;
  perform public.app__bln_ls(p_ngay, 'tu_sua', public.app__hrm_ten(a.id) || case when bat then ' nhận tự sửa trên HRM' else ' bỏ nhận tự sửa trên HRM' end, null, dg);
  return public.app__bln_ngay_j(p_ngay);
end $$;

-- ========== 5. Quyền ==========
revoke all on function public.app__bln_viec_ten(public.hrm_sua_so) from public, anon, authenticated;
revoke all on function public.app__bln_tien(bigint) from public, anon, authenticated;
revoke all on function public.app__bln_ngay_j(text) from public, anon, authenticated;
revoke all on function public.app__bln_so_them(text, jsonb, bigint[], bigint, bigint[]) from public, anon, authenticated;
revoke all on function public.app_bln_kiem_yc(text) from public, anon;
revoke all on function public.app_bln_kiem_ghi(text, text, jsonb) from public, anon;
revoke all on function public.app_bln_viec(text, jsonb, bigint[], bigint[]) from public, anon;
revoke all on function public.app_bln_dong_tu_sua(text, text, boolean) from public, anon;
grant execute on function public.app_bln_kiem_yc(text) to authenticated;
grant execute on function public.app_bln_kiem_ghi(text, text, jsonb) to authenticated;
grant execute on function public.app_bln_viec(text, jsonb, bigint[], bigint[]) to authenticated;
grant execute on function public.app_bln_dong_tu_sua(text, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('3B_bln_ngay_may.sql') on conflict (file) do nothing;
