-- 315 (17/12/2026 — anh Tiến chốt tối 17/12: "Chốt, làm đi"): bước 2 đối soát HRM tuần — máy bù giờ quên chấm công trên HRM.
--   Ca có lịch HRM mà HRM có ĐÚNG MỘT giờ (quên chấm vào / ra): web lập việc 'gio' (nguồn 'quen', khoá gio:<phiếu ca>:<người>), Chủ tích → tiện ích bấm
--   "Sửa công" ở Bảng chấm công HRM, điền giờ còn thiếu = giờ phiếu ca web, tích "Phạt quên check-in / check-out" (giữ phạt 20.000đ).
--   · hrm_sua_so: thêm loại 'gio', nguồn 'quen', cột gio = { ben: 'ra' | 'vao', gio (giờ điền), cu (giờ HRM đang có), ca_hrm, tg }.
--   · app_hrm_so_dong_y: nhận việc gio — kiểm ca web có thật (app__gio_ngay của ngày đó: đúng phiếu, người, ngày, ca, quán) và giờ việc = giờ phiếu ca;
--     p_xoa bỏ qua dòng bù giờ đã làm (HRM không gỡ riêng một giờ được — "Xóa công" xoá cả công của ca).
--   · app_hrm_so_hoan: bù giờ còn chờ → huỷ; đã làm / lỗi → từ chối, ghi rõ sửa tay trên HRM.
--   · app_hrm_may_ket: co_san của bù giờ = HRM đã có đúng giờ đó ở lần thử đầu (máy không sửa); Chủ huỷ đúng lúc máy đang làm mà máy đã lưu → đã làm.
-- Vùng khoá 2: KHÔNG đổi hàm tính giờ công / x2 / trừ / phạt — chỉ GỌI app__gio_ngay để kiểm. Thân các hàm như tệp 312 / 314, chỉ thêm nhánh bù giờ.
-- Chạy lại nhiều lần không sao. Chạy TRƯỚC khi đưa web mới (web mới gửi việc gio).
alter table public.hrm_sua_so drop constraint if exists hrm_sua_so_loai_check;
alter table public.hrm_sua_so add constraint hrm_sua_so_loai_check check (loai in ('cong', 'tru', 'lich', 'gio'));
alter table public.hrm_sua_so drop constraint if exists hrm_sua_so_nguon_check;
alter table public.hrm_sua_so add constraint hrm_sua_so_nguon_check check (nguon in ('x2', 'tru', 'bu', 'phat', 'quen'));
alter table public.hrm_sua_so add column if not exists gio jsonb;   -- bảng đã thu hồi quyền anon / authenticated (tệp 312); app_hrm_so_ds trả cả cột (to_jsonb)

-- 'H:MM' / 'HH:MM:SS' → 'HH:MM' (giờ phiếu ca web); không phải giờ → ''
create or replace function public.app__hrm_hhmm(p text) returns text
language sql immutable set search_path = public as $$
  select case when coalesce(p, '') ~ '^\s*\d{1,2}:\d{2}' then lpad(substring(p from '^\s*(\d{1,2}):'), 2, '0') || ':' || substring(p from '^\s*\d{1,2}:(\d{2})') else '' end
$$;
revoke all on function public.app__hrm_hhmm(text) from public, anon, authenticated;

create or replace function public.app_hrm_so_dong_y(p_tu text, p_moi jsonb, p_xoa bigint[], p_may boolean default false, p_lai bigint[] default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d date; t public.hrm_tuan; may boolean := coalesce(p_may, false); bay text := public.vn_now_text();
  x jsonb; tr jsonb; g jsonb; gj jsonb; s public.hrm_sua_so; r record; k text; loai text; nguon text; ngay text; ca text; cs text; tien bigint; emp bigint; dem int; n int := 0;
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
    if s.trang = 'cho' then
      update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    elsif s.loai = 'gio' then
      null;   -- tệp 315: bù giờ đã làm / lỗi không gỡ được trên HRM — giữ nguyên
    elsif s.trang in ('da_lam', 'da_thay', 'loi') and s.loai = 'lich' and s.co_san then
      update public.hrm_sua_so set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = 'Lịch có sẵn trên HRM — máy không gỡ' where id = s.id;
    elsif s.trang in ('da_lam', 'da_thay', 'loi') then
      update public.hrm_sua_so set trang = 'cho_xoa', loi = null, xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    end if;   -- đã chờ xoá / đã xong: bỏ qua (bấm hai lần)
  end loop;
  -- 2. làm lại việc lỗi của tuần: p_lai = các việc lỗi anh tích (tệp 314); bỏ trống = mọi việc lỗi (tự lập, như tệp 312)
  update public.hrm_sua_so set trang = 'cho', loi = null, dong_y_luc = bay, dong_y_boi = a.id, dong_y_may = may where tu = d and trang = 'loi' and (p_lai is null or id = any(p_lai));
  update public.hrm_sua_so set trang = 'cho_xoa', loi = null where tu = d and trang = 'loi_xoa' and (p_lai is null or id = any(p_lai));
  -- 3. việc mới
  for x in select * from jsonb_array_elements(coalesce(p_moi, '[]')) loop
    k := x ->> 'k'; loai := x ->> 'loai'; nguon := x ->> 'nguon'; ngay := x ->> 'd'; ca := x ->> 'ca'; cs := x ->> 'cs'; gj := null;
    if coalesce(k, '') !~ '^((x2|tru|bu|lich):[0-9]+|gio:[0-9]+:[0-9]+)$' or coalesce(loai, '') not in ('cong', 'tru', 'lich', 'gio') or coalesce(nguon, '') not in ('x2', 'tru', 'bu', 'phat', 'quen')
       or split_part(k, ':', 1) <> (case nguon when 'phat' then 'lich' when 'quen' then 'gio' else nguon end)
       or (nguon = 'x2' and loai <> 'cong') or (nguon = 'tru' and loai <> 'tru') or (nguon = 'bu' and loai not in ('cong', 'tru')) or (nguon = 'phat' and loai <> 'lich')
       or (nguon = 'quen' and loai <> 'gio') or (loai = 'gio' and nguon <> 'quen')
    then raise exception 'Việc không hợp lệ (%).', coalesce(k, '?'); end if;
    if coalesce(ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or ngay::date < d or ngay::date > d + 6 then raise exception 'Việc % có ngày % không thuộc tuần %.', k, coalesce(ngay, '?'), to_char(d, 'DD/MM'); end if;
    if not public.app__cv_open(ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.', substr(ngay, 6, 2), left(ngay, 4); end if;
    tien := case when coalesce(x ->> 'tien', '') ~ '^\d+$' then (x ->> 'tien')::bigint end;
    emp := case when coalesce(x ->> 'e', '') ~ '^\d+$' then (x ->> 'e')::bigint end;
    if coalesce(tien, 0) <= 0 then raise exception 'Việc % chưa có số tiền.', k; end if;
    -- số HRM trước khi máy làm (tệp 314): chỉ nhận object ngắn; sai dạng thì bỏ, việc vẫn vào sổ
    tr := case when jsonb_typeof(x -> 'truoc') = 'object' and length((x -> 'truoc')::text) <= 2000 then x -> 'truoc' end;
    if coalesce(btrim(x ->> 'ma'), '') = '' then raise exception 'Việc % thiếu mã nhân viên HRM.', k; end if;
    if loai in ('lich', 'gio') and coalesce(ca, '') not in ('Sáng', 'Chiều', 'Tối') then raise exception 'Việc % không có hàng ca HRM.', k; end if;
    if loai = 'gio' then
      -- tệp 315: bù giờ quên chấm công — người trong khoá = người việc; giờ hợp lệ; ca web có thật và giờ việc = giờ phiếu ca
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
      select c.x2, c.helper_id, c.absent_id, c.reason, c.fine, s2.work_date, s2.shift, b.code into r
        from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id left join public.branches b on b.id = s2.branch_id
       where c.id = split_part(k, ':', 2)::bigint;
      if not found or r.work_date is distinct from ngay or r.code is distinct from cs or r.shift is distinct from ca or emp is null
         or (nguon = 'x2' and not (coalesce(r.x2, false) and r.helper_id is not distinct from emp))   -- is not distinct: người ngoài (helper_id rỗng) không khớp ai
         or (nguon in ('tru', 'bu') and not (coalesce(r.reason, '') = 'nho_ql' and r.absent_id is not distinct from emp))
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
  if s.trang = 'cho' then
    update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
  elsif s.loai = 'gio' then   -- tệp 315
    raise exception 'Giờ máy đã bù trên HRM không hoàn lại được — sai thì anh sửa tay trên HRM (Bảng chấm công › Sửa công).';
  elsif s.trang in ('da_lam', 'da_thay', 'loi') and s.loai = 'lich' and s.co_san then
    update public.hrm_sua_so set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = 'Lịch có sẵn trên HRM — máy không gỡ' where id = s.id;
  elsif s.trang in ('da_lam', 'da_thay', 'loi') then
    update public.hrm_sua_so set trang = 'cho_xoa', loi = null, xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
  else raise exception 'Việc này đang "%" — không hoàn lại được.', s.trang; end if;
  perform public.app_log('hrm_so_hoan', format('id=%s k=%s', s.id, s.k));
  return public.app_hrm_so_ds(to_char(s.tu, 'YYYY-MM-DD'));
end $$;
revoke all on function public.app_hrm_so_hoan(bigint) from public, anon;
grant execute on function public.app_hrm_so_hoan(bigint) to authenticated;

-- Kết quả một việc (như tệp 312) + bù giờ: co_san = HRM đã có đúng giờ đó ở lần thử đầu (lần sau "có sẵn" = máy đã lưu ở lần trước rồi đứt);
-- Chủ huỷ đúng lúc máy đang làm mà máy đã lưu → đã làm (không gỡ được), trừ khi đã có dòng mới cùng khoá (giữ huỷ, ghi rõ).
create or replace function public.app_hrm_may_ket(p_id bigint, p_ok boolean, p_loi text, p_may text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.hrm_sua_so; bay text := public.vn_now_text(); ly text := left(nullif(btrim(coalesce(p_loi, '')), ''), 500); san boolean;
  HUY_GIO constant text := 'Chủ huỷ đúng lúc máy đang làm — máy đã bù giờ trên HRM (không gỡ được)';
begin
  if not public.app__bc_hrm_can() then raise exception 'Không có quyền.'; end if;
  if public.app__hrm_giu(p_may) is not null then raise exception 'Máy khác đang giữ lượt sửa HRM — máy này dừng.'; end if;
  select * into s from public.hrm_sua_so where id = p_id for update;
  if not found then raise exception 'Không có việc #%.', p_id; end if;
  san := coalesce(s.loai in ('lich', 'gio') and ly = 'co_san' and s.thu_lan <= 1, false);   -- ly rỗng → false (không NULL)
  if s.trang = 'cho' and coalesce(p_ok, false) then
    update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, co_san = san,
      loi = case when san then case when s.loai = 'gio' then 'HRM đã có giờ này sẵn — máy không sửa' else 'HRM đã có lịch sẵn — máy không thêm' end end where id = s.id;
  elsif s.trang = 'huy' and coalesce(p_ok, false) and s.loai = 'gio' then
    if san then null;   -- HRM có sẵn, máy không sửa gì: giữ huỷ
    elsif exists (select 1 from public.hrm_sua_so o where o.k = s.k and o.id <> s.id and o.trang in ('cho', 'da_lam', 'da_thay', 'loi')) then
      update public.hrm_sua_so set lam_luc = bay, loi = HUY_GIO where id = s.id;
    else
      update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, loi = HUY_GIO where id = s.id;
    end if;
  elsif s.trang = 'huy' and coalesce(p_ok, false) then
    if not san then update public.hrm_sua_so set trang = 'cho_xoa', lam_luc = bay, loi = 'Chủ huỷ đúng lúc máy đang làm — máy đã làm trên HRM, sẽ gỡ' where id = s.id; end if;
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
revoke all on function public.app_hrm_may_ket(bigint, boolean, text, text) from public, anon;
grant execute on function public.app_hrm_may_ket(bigint, boolean, text, text) to authenticated;

insert into public.app_migrations(file) values ('315_hrm_bu_gio.sql') on conflict (file) do nothing;
