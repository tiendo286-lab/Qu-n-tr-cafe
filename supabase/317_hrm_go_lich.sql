-- 317 (18/12/2026 — anh Tiến chốt đêm 17/12: "Đúng, làm đi"): phần 4 đối soát HRM tuần — máy GỠ LỊCH HRM khi HRM tự phạt 200.000đ mà web không phạt.
--   HRM tự phạt ca có lịch mà không chấm công; gỡ lịch người đó ở đúng ca rồi Tính lại lương thì HRM tự bỏ phiếu phạt (không lập phiếu cộng).
--   · hrm_sua_so: nguồn 'go' (khoá go:<dòng nghỉ> — nghỉ tự tìm / quản lý đồng ý / đổi ca / nhờ quản lý tìm, ca đã duyệt, web không phạt; gỡ đúng
--     hàng ca) và 'gq' (khoá gq:<người>:<YYYYMMDD>:<quán> — đổi quán: web không ghi người này ở quán bị phạt ngày đó mà ghi ở quán khác; gỡ MỌI
--     lịch của người ở quán đó, ca rỗng, tiền tròn 200.000đ); cột go = các hàng ca máy đã gỡ của việc gq (Hoàn lại thêm lại đúng các hàng đó).
--   · app_hrm_so_dong_y: nhận / kiểm go, gq; KHÔNG nhận 'bu' mới (nhờ quản lý tìm nay = phiếu trừ + gỡ lịch, bỏ phiếu cộng chênh).
--   · Hoàn lại việc gỡ: HRM không có lịch lúc gỡ (có sẵn) / gq chưa gỡ hàng nào → đã hoàn lại ngay, máy không thêm lại; còn lại → chờ máy thêm lại.
--   · app_hrm_may_ket thêm p_hang (hàng đã gỡ, gộp qua các lượt); có sẵn của việc gỡ = "HRM không có lịch này — máy không gỡ".
-- Vùng khoá 2 (phạt): KHÔNG đổi hàm tính giờ công / x2 / trừ / phạt — chỉ GỌI app__gio_ngay và đọc shift_covers / shift_cover_reviews để kiểm.
-- Thân các hàm như tệp 316, chỉ thêm nhánh gỡ lịch. Chạy lại nhiều lần không sao. Chạy TRƯỚC khi đưa web mới (web mới gửi việc go / gq).
alter table public.hrm_sua_so drop constraint if exists hrm_sua_so_nguon_check;
alter table public.hrm_sua_so add constraint hrm_sua_so_nguon_check check (nguon in ('x2', 'tru', 'bu', 'phat', 'quen', 'go', 'gq'));   -- 'bu': giữ cho dòng cũ
alter table public.hrm_sua_so add column if not exists go jsonb;   -- bảng đã thu hồi quyền anon / authenticated (tệp 312); app_hrm_so_ds / may_viec trả cả cột (to_jsonb)

-- Lời ghi khi Hoàn lại việc lịch mà máy không cần làm gì trên HRM
create or replace function public.app__hrm_khong_hoan(s public.hrm_sua_so) returns text
language sql immutable set search_path = public as $$
  select case when s.nguon in ('go', 'gq') and s.co_san then 'HRM không có lịch lúc gỡ — máy không thêm lại'
              when s.nguon = 'gq' then 'Máy không có hàng lịch đã gỡ để thêm lại — nếu cần, anh thêm tay ở Lịch làm việc HRM'
              else 'Lịch có sẵn trên HRM — máy không gỡ' end
$$;
revoke all on function public.app__hrm_khong_hoan(public.hrm_sua_so) from public, anon, authenticated;

create or replace function public.app_hrm_so_dong_y(p_tu text, p_moi jsonb, p_xoa bigint[], p_may boolean default false, p_lai bigint[] default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d date; t public.hrm_tuan; may boolean := coalesce(p_may, false); bay text := public.vn_now_text();
  x jsonb; tr jsonb; g jsonb; gj jsonb; s public.hrm_sua_so; r record; k text; loai text; nguon text; ngay text; ca text; cs text; tien bigint; emp bigint; dem int; n int := 0;
  MOT_PHAN constant text := 'Việc gỡ mọi lịch này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh Hoàn lại, kẻo hàng đã gỡ không ai thêm lại.';
  GO_DO constant text := 'Việc gỡ mọi lịch này máy đã gỡ một phần rồi lỗi — không làm lại được (số phạt HRM đã đổi). Anh bấm Hoàn lại (máy thêm lại hàng đã gỡ), sau đó máy lập việc mới.';
begin
  if not public.app__hrm_la_chu() then raise exception 'Chỉ Chủ đồng ý cho máy sửa trên HRM.'; end if;
  if may and not public.app__hrm_tu_lap() then raise exception 'Chưa bật "Từ nay tự lập không cần hỏi" — chờ Chủ bấm Đồng ý.'; end if;
  d := public.app__hrm_tu(p_tu);
  select * into t from public.hrm_tuan where tu = d for update;
  if not coalesce(t.dang_chot, false) then raise exception 'Tuần này chưa chốt (hoặc đã mở lại) — chốt tuần rồi mới cho máy sửa.'; end if;
  if p_moi is not null and jsonb_typeof(p_moi) <> 'array' then raise exception 'Danh sách việc không hợp lệ.'; end if;
  dem := coalesce(jsonb_array_length(p_moi), 0) + coalesce(cardinality(p_xoa), 0)
       + (select count(*)::int from public.hrm_sua_so where tu = d and trang in ('loi', 'loi_xoa') and not (id = any(coalesce(p_xoa, '{}'))) and (p_lai is null or id = any(p_lai)));
  if dem > 60 then raise exception 'Quá 60 việc một lần (% việc) — anh xem lại tuần này, làm bớt bằng tay.', dem; end if;
  -- 1. huỷ / chờ xoá trước (dòng cũ cùng khoá ra khỏi chỉ mục duy nhất rồi mới chèn dòng mới)
  for s in select * from public.hrm_sua_so where id = any(coalesce(p_xoa, '{}')) order by id for update loop
    if s.tu <> d then raise exception 'Việc #% không thuộc tuần này.', s.id; end if;
    if s.trang = 'cho' and s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then
      raise exception '%', MOT_PHAN;   -- tệp 317
    elsif s.trang = 'cho' then
      update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    elsif s.loai = 'gio' then
      null;   -- tệp 316: bù giờ đã làm / lỗi không gỡ được trên HRM — giữ nguyên
    elsif s.trang in ('da_lam', 'da_thay', 'loi') and s.loai = 'lich' and (s.co_san or (s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) = 0)) then
      update public.hrm_sua_so set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = public.app__hrm_khong_hoan(s) where id = s.id;
    elsif s.trang in ('da_lam', 'da_thay', 'loi') then
      update public.hrm_sua_so set trang = 'cho_xoa', loi = null, xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    end if;   -- đã chờ xoá / đã xong: bỏ qua (bấm hai lần)
  end loop;
  -- 2. làm lại việc lỗi của tuần: p_lai = các việc lỗi anh tích (tệp 314); bỏ trống = mọi việc lỗi (tự lập, như tệp 312)
  --    tệp 317 (rà soát cuối I3): việc gỡ mọi lịch ở quán đã gỡ một phần rồi lỗi KHÔNG làm lại (tiền việc là quỹ phạt cũ) — chỉ Hoàn lại
  if p_lai is not null and exists (select 1 from public.hrm_sua_so z where z.tu = d and z.trang = 'loi' and z.id = any(p_lai)
      and coalesce(z.nguon, '') = 'gq' and coalesce(jsonb_array_length(z.go), 0) > 0) then
    raise exception '%', GO_DO;
  end if;
  update public.hrm_sua_so z set trang = 'cho', loi = null, dong_y_luc = bay, dong_y_boi = a.id, dong_y_may = may where z.tu = d and z.trang = 'loi' and (p_lai is null or z.id = any(p_lai))
    and not (coalesce(z.nguon, '') = 'gq' and coalesce(jsonb_array_length(z.go), 0) > 0);
  update public.hrm_sua_so set trang = 'cho_xoa', loi = null where tu = d and trang = 'loi_xoa' and (p_lai is null or id = any(p_lai));
  -- 3. việc mới
  for x in select * from jsonb_array_elements(coalesce(p_moi, '[]')) loop
    k := x ->> 'k'; loai := x ->> 'loai'; nguon := x ->> 'nguon'; ngay := x ->> 'd'; ca := x ->> 'ca'; cs := x ->> 'cs'; gj := null;
    -- tệp 317: gỡ lịch (go:<dòng nghỉ>, gq:<người>:<YYYYMMDD>:<quán>); không nhận phiếu cộng chênh (bu) mới — nhờ quản lý tìm nay = phiếu trừ + gỡ lịch
    if coalesce(k, '') !~ '^((x2|tru|lich|go):[0-9]+|gio:[0-9]+:[0-9]+|gq:[0-9]+:[0-9]{8}:[^:]+)$' or coalesce(loai, '') not in ('cong', 'tru', 'lich', 'gio') or coalesce(nguon, '') not in ('x2', 'tru', 'phat', 'quen', 'go', 'gq')
       or split_part(k, ':', 1) <> (case nguon when 'phat' then 'lich' when 'quen' then 'gio' else nguon end)
       or (nguon = 'x2' and loai <> 'cong') or (nguon = 'tru' and loai <> 'tru') or (nguon = 'phat' and loai <> 'lich')
       or (nguon = 'quen' and loai <> 'gio') or (loai = 'gio' and nguon <> 'quen') or (nguon in ('go', 'gq') and loai <> 'lich')
    then raise exception 'Việc không hợp lệ (%).', coalesce(k, '?'); end if;
    if coalesce(ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or ngay::date < d or ngay::date > d + 6 then raise exception 'Việc % có ngày % không thuộc tuần %.', k, coalesce(ngay, '?'), to_char(d, 'DD/MM'); end if;
    if not public.app__cv_open(ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.', substr(ngay, 6, 2), left(ngay, 4); end if;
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
      if emp is null or emp <> split_part(k, ':', 2)::bigint or split_part(k, ':', 3) <> replace(ngay, '-', '') or split_part(k, ':', 4) <> cs
      then raise exception 'Việc không hợp lệ (%).', k; end if;
      if exists (select 1 from public.app__gio_ngay(ngay, ngay, emp) gn join public.branches b on b.id = gn.branch_id where gn.employee_id = emp and coalesce(b.display_code, b.code) = cs)
         or exists (select 1 from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id join public.branches b on b.id = s2.branch_id
                     where c.absent_id = emp and s2.work_date = ngay and coalesce(b.display_code, b.code) = cs)
         or not (exists (select 1 from public.app__gio_ngay(ngay, ngay, emp) gn join public.branches b on b.id = gn.branch_id where gn.employee_id = emp and coalesce(b.display_code, b.code) <> cs)
              or exists (select 1 from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id join public.branches b on b.id = s2.branch_id
                          where c.absent_id = emp and s2.work_date = ngay and coalesce(b.display_code, b.code) <> cs))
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
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, ca, cs, tien, gc, dong_y_luc, dong_y_boi, dong_y_may, truoc, gio)
      values (d, k, loai, nguon, emp, btrim(x ->> 'ma'), x ->> 'ten', ngay, ca, cs, tien, x ->> 'gc', bay, a.id, may, tr, gj)
      on conflict do nothing;   -- việc đang có dòng hiệu lực cùng khoá (bấm hai lần / hai thẻ): giữ dòng cũ
    if found then n := n + 1; end if;
  end loop;
  update public.hrm_tuan set dong_y_luc = bay, dong_y_boi = a.id, dong_y_may = may where tu = d;
  perform public.app_log('hrm_so_dong_y', format('tu=%s moi=%s xoa=%s may=%s lai=%s', p_tu, n, coalesce(cardinality(p_xoa), 0), may, coalesce(cardinality(p_lai)::text, 'het')));
  return public.app_hrm_so_ds(p_tu);
end $$;
revoke all on function public.app_hrm_so_dong_y(text, jsonb, bigint[], boolean, bigint[]) from public, anon;
grant execute on function public.app_hrm_so_dong_y(text, jsonb, bigint[], boolean, bigint[]) to authenticated;

create or replace function public.app_hrm_so_hoan(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); s public.hrm_sua_so; bay text := public.vn_now_text();
begin
  if not public.app__hrm_la_chu() then raise exception 'Chỉ Chủ hoàn lại việc máy đã làm trên HRM.'; end if;
  select * into s from public.hrm_sua_so where id = p_id for update;
  if not found then raise exception 'Không có việc này.'; end if;
  if s.trang = 'cho' and s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then   -- tệp 317
    raise exception 'Việc gỡ mọi lịch này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh Hoàn lại, kẻo hàng đã gỡ không ai thêm lại.';
  elsif s.trang = 'cho' then
    update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
  elsif s.loai = 'gio' then   -- tệp 316
    raise exception 'Giờ máy đã bù trên HRM không hoàn lại được — sai thì anh sửa tay trên HRM (Bảng chấm công › Sửa công).';
  elsif s.trang in ('da_lam', 'da_thay', 'loi') and s.loai = 'lich' and (s.co_san or (s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) = 0)) then
    update public.hrm_sua_so set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = public.app__hrm_khong_hoan(s) where id = s.id;
  elsif s.trang in ('da_lam', 'da_thay', 'loi') then
    update public.hrm_sua_so set trang = 'cho_xoa', loi = null, xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
  else raise exception 'Việc này đang "%" — không hoàn lại được.', s.trang; end if;
  perform public.app_log('hrm_so_hoan', format('id=%s k=%s', s.id, s.k));
  return public.app_hrm_so_ds(to_char(s.tu, 'YYYY-MM-DD'));
end $$;
revoke all on function public.app_hrm_so_hoan(bigint) from public, anon;
grant execute on function public.app_hrm_so_hoan(bigint) to authenticated;

-- Kết quả một việc (như tệp 316) + gỡ lịch (tệp 317): p_hang = hàng ca máy đã gỡ của việc gỡ mọi lịch. Bỏ bản 4 tham số (gọi 4 tham số vẫn vào bản này).
drop function if exists public.app_hrm_may_ket(bigint, boolean, text, text);
create or replace function public.app_hrm_may_ket(p_id bigint, p_ok boolean, p_loi text, p_may text, p_hang jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.hrm_sua_so; bay text := public.vn_now_text(); ly text := left(nullif(btrim(coalesce(p_loi, '')), ''), 500); san boolean;
  HUY_GIO constant text := 'Chủ huỷ đúng lúc máy đang làm — máy đã bù giờ trên HRM (không gỡ được)'; la_go boolean; gop jsonb;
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
  select * into s from public.hrm_sua_so where id = p_id;
  return public.app__hrm_so_j(s);
end $$;
revoke all on function public.app_hrm_may_ket(bigint, boolean, text, text, jsonb) from public, anon;
grant execute on function public.app_hrm_may_ket(bigint, boolean, text, text, jsonb) to authenticated;

insert into public.app_migrations(file) values ('317_hrm_go_lich.sql') on conflict (file) do nothing;
