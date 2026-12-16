-- 314 (16/12/2026 — anh Tiến chốt chiều 16/12, hình mẫu 4): khung "Máy sửa trên HRM" (Chốt tuần) chạy thử từng việc.
--   · hrm_sua_so.truoc: số HRM của người · ngày · chi nhánh lúc anh cho máy làm (web chụp từ file HRM đã lưu: cộng, trừ, phạt, giờ, lương, phụ cấp, thực nhận)
--     → khung hiện lịch sử "trước → sau" khi có file HRM mới (anh: "nên có cột lịch sử để biết là hrm đã sửa gì so với chưa sửa").
--   · app_hrm_so_dong_y thêm p_lai: id các việc lỗi anh tích làm lại (bỏ trống = làm lại mọi việc lỗi của tuần — tự lập và bản web cũ, như tệp 312).
--     Web mới chỉ gửi việc mới / việc xoá / việc lỗi anh đã tích. Thân hàm như tệp 312, chỉ đổi: đếm 60 việc, bước 2, lưu truoc.
-- Chạy lại nhiều lần không sao. Chạy TRƯỚC khi đưa web mới (web mới gửi p_lai).
alter table public.hrm_sua_so add column if not exists truoc jsonb;   -- bảng đã thu hồi quyền anon / authenticated (tệp 312); app_hrm_so_ds trả cả cột (to_jsonb)

drop function if exists public.app_hrm_so_dong_y(text, jsonb, bigint[], boolean);
create or replace function public.app_hrm_so_dong_y(p_tu text, p_moi jsonb, p_xoa bigint[], p_may boolean default false, p_lai bigint[] default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts := public.app_account(); d date; t public.hrm_tuan; may boolean := coalesce(p_may, false); bay text := public.vn_now_text();
  x jsonb; tr jsonb; s public.hrm_sua_so; r record; k text; loai text; nguon text; ngay text; ca text; cs text; tien bigint; emp bigint; dem int; n int := 0;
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
    k := x ->> 'k'; loai := x ->> 'loai'; nguon := x ->> 'nguon'; ngay := x ->> 'd'; ca := x ->> 'ca'; cs := x ->> 'cs';
    if coalesce(k, '') !~ '^(x2|tru|bu|lich):[0-9]+$' or coalesce(loai, '') not in ('cong', 'tru', 'lich') or coalesce(nguon, '') not in ('x2', 'tru', 'bu', 'phat')
       or split_part(k, ':', 1) <> (case nguon when 'phat' then 'lich' else nguon end)
       or (nguon = 'x2' and loai <> 'cong') or (nguon = 'tru' and loai <> 'tru') or (nguon = 'bu' and loai not in ('cong', 'tru')) or (nguon = 'phat' and loai <> 'lich')
    then raise exception 'Việc không hợp lệ (%).', coalesce(k, '?'); end if;
    if coalesce(ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or ngay::date < d or ngay::date > d + 6 then raise exception 'Việc % có ngày % không thuộc tuần %.', k, coalesce(ngay, '?'), to_char(d, 'DD/MM'); end if;
    if not public.app__cv_open(ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới cho máy sửa.', substr(ngay, 6, 2), left(ngay, 4); end if;
    tien := case when coalesce(x ->> 'tien', '') ~ '^\d+$' then (x ->> 'tien')::bigint end;
    emp := case when coalesce(x ->> 'e', '') ~ '^\d+$' then (x ->> 'e')::bigint end;
    if coalesce(tien, 0) <= 0 then raise exception 'Việc % chưa có số tiền.', k; end if;
    -- số HRM trước khi máy làm (tệp 314): chỉ nhận object ngắn; sai dạng thì bỏ, việc vẫn vào sổ
    tr := case when jsonb_typeof(x -> 'truoc') = 'object' and length((x -> 'truoc')::text) <= 2000 then x -> 'truoc' end;
    if coalesce(btrim(x ->> 'ma'), '') = '' then raise exception 'Việc % thiếu mã nhân viên HRM.', k; end if;
    if loai = 'lich' and coalesce(ca, '') not in ('Sáng', 'Chiều', 'Tối') then raise exception 'Việc % không có hàng ca HRM.', k; end if;
    select c.x2, c.helper_id, c.absent_id, c.reason, c.fine, s2.work_date, s2.shift, b.code into r
      from public.shift_covers c join public.shift_reports s2 on s2.id = c.report_id left join public.branches b on b.id = s2.branch_id
     where c.id = split_part(k, ':', 2)::bigint;
    if not found or r.work_date is distinct from ngay or r.code is distinct from cs or r.shift is distinct from ca or emp is null
       or (nguon = 'x2' and not (coalesce(r.x2, false) and r.helper_id is not distinct from emp))   -- is not distinct: người ngoài (helper_id rỗng) không khớp ai
       or (nguon in ('tru', 'bu') and not (coalesce(r.reason, '') = 'nho_ql' and r.absent_id is not distinct from emp))
       or (nguon = 'phat' and not (coalesce(r.fine, 0) > 0 and r.absent_id is not distinct from emp))
    then raise exception 'Việc % không khớp dòng nghỉ / làm thay trên web — tải lại trang.', k; end if;
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, ca, cs, tien, gc, dong_y_luc, dong_y_boi, dong_y_may, truoc)
      values (d, k, loai, nguon, emp, btrim(x ->> 'ma'), x ->> 'ten', ngay, ca, cs, tien, x ->> 'gc', bay, a.id, may, tr)
      on conflict do nothing;   -- việc đang có dòng hiệu lực cùng khoá (bấm hai lần / hai thẻ): giữ dòng cũ
    if found then n := n + 1; end if;
  end loop;
  update public.hrm_tuan set dong_y_luc = bay, dong_y_boi = a.id, dong_y_may = may where tu = d;
  perform public.app_log('hrm_so_dong_y', format('tu=%s moi=%s xoa=%s may=%s lai=%s', p_tu, n, coalesce(cardinality(p_xoa), 0), may, coalesce(cardinality(p_lai)::text, 'het')));
  return public.app_hrm_so_ds(p_tu);
end $$;

revoke all on function public.app_hrm_so_dong_y(text, jsonb, bigint[], boolean, bigint[]) from public, anon;
grant execute on function public.app_hrm_so_dong_y(text, jsonb, bigint[], boolean, bigint[]) to authenticated;

insert into public.app_migrations(file) values ('314_hrm_so_truoc.sql') on conflict (file) do nothing;
