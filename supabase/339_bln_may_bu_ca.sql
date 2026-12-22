-- 339_bln_may_bu_ca.sql — Máy bù cả ca thiếu chấm công (anh Tiến chốt 22/12/2026 đêm: "mã 132 cho máy tự bổ sung ca"). VÙNG KHOÁ 2 (phần lương) — anh đã duyệt thiết kế
-- tai_lieu/superpowers/specs/2026-12-22-may-bu-ca-thieu-cham-cong-design.md.
-- Ca web đi làm mà HRM có lịch, không có giờ vào lẫn giờ ra, HRM tự phạt 200.000đ: anh bấm "Máy bù cả ca · không phạt" / "· phạt quên 40.000đ" ở trang
-- Đối soát lương HRM theo ngày; Chốt ngày gửi việc ca:<phiếu ca>:<người> (loại gio, nguồn ca, tiền 200.000đ = phạt HRM sẽ bỏ,
-- gio = { ben: 'ca', vao, ra, phat, ca_hrm, tg }); tiện ích điền giờ vào – ra theo phiếu ca web trên Bảng chấm công HRM.
-- Đổi:
--   1. hrm_sua_so: thêm nguồn 'ca' vào ràng buộc nguồn.
--   2. app__bln_so_them: nhận việc ca: (kiểm người trong khoá, giờ hợp lệ, phat true|false, phiếu ca đúng người · ngày · ca · quán, giờ vào – ra = phiếu ca).
--      Viết lại NGUYÊN VĂN bản đang chạy (tệp 328 / B), chỉ thêm nhánh 'ca'. Đã làm / lỗi không Hoàn lại (đi đường loai 'gio' như bù giờ — tệp 316).
--   3. app_bc_hrm_xong: khoá blq (nút Máy bù cả ca) bị chặn ở ngày đã chốt như các khoá bl* khác.
--   4. app__bln_viec_ten: tên việc "bù cả ca 12:30–17:30 · phạt quên 40.000đ" ở Lịch sử / báo Chủ.
-- Chạy nhiều lần không lỗi. KHÔNG đổi cách tính giờ / lương / x2 / trừ / phạt.

alter table public.hrm_sua_so drop constraint if exists hrm_sua_so_nguon_check;
alter table public.hrm_sua_so add constraint hrm_sua_so_nguon_check
  check (nguon = any (array['x2', 'tru', 'bu', 'phat', 'quen', 'go', 'gq', 'tc', 'kh', 'ca']));

CREATE OR REPLACE FUNCTION public.app__bln_so_them(p_ngay text, p_moi jsonb, p_xoa bigint[], p_acc bigint, p_lai bigint[] DEFAULT NULL::bigint[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

CREATE OR REPLACE FUNCTION public.app__bln_viec_ten(s hrm_sua_so)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when s.gio ->> 'ben' = 'ca' then btrim('bù cả ca ' || coalesce(s.gio ->> 'vao', '') || '–' || coalesce(s.gio ->> 'ra', '')
                                                   || case when s.gio ->> 'phat' = 'true' then ' · phạt quên 40.000đ' else '' end)   -- tệp 339
              when s.loai = 'gio' or s.nguon = 'quen' then btrim('bù giờ ' || case when s.gio ->> 'ben' = 'vao' then 'vào' else 'ra' end || ' ' || coalesce(s.gio ->> 'gio', ''))
              when coalesce(s.k, '') like 'gq:%' then 'gỡ mọi lịch'
              when coalesce(s.k, '') like 'go:%' then 'gỡ lịch'
              when s.loai = 'lich' or s.nguon = 'phat' then 'thêm lịch'
              else 'lập phiếu ' || case when s.nguon = 'tc' or coalesce(s.k, '') like 'tc:%' then 'thông ca' when s.loai = 'tru' then 'trừ' else 'cộng' end end
$function$;

CREATE OR REPLACE FUNCTION public.app_bc_hrm_xong(p_month text, p_k text, p_xong boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; dn text;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  if coalesce(p_k, '') !~ '^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$' then raise exception 'Dòng không hợp lệ — tải lại trang.'; end if;
  if split_part(p_k, ':', 1) in ('bln', 'blt', 'blv', 'blc', 'blh', 'bld', 'bla', 'blg', 'blp', 'blk', 'blb', 'blq') then   -- tệp A: ngày đã chốt lương · tệp 339: blq = Máy bù cả ca
    dn := substring(p_k from ':([0-9]{8})(?::|$)');
    if dn is not null then perform public.app__bln_ngay_chan(left(dn, 4) || '-' || substr(dn, 5, 2) || '-' || right(dn, 2)); end if;
  end if;
  if coalesce(p_xong, false) then
    insert into public.bc_hrm_xong(month, k, by_account, at) values (p_month, p_k, a.id, public.vn_now_text())
      on conflict (month, k) do update set by_account = excluded.by_account, at = excluded.at;
  else
    delete from public.bc_hrm_xong where month = p_month and k = p_k;
  end if;
end $function$;


insert into public.app_migrations(file) values ('339_bln_may_bu_ca.sql') on conflict (file) do nothing;
