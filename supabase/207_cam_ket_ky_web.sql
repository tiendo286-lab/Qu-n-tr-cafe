-- 207 (anh Tiến chốt 29/11/2026): CAM KẾT KÝ TAY TRÊN WEB, gộp với Nội quy.
--  * Không còn bản cam kết riêng: nhân viên đọc đủ bản nội quy đang áp dụng rồi ký MỘT lần bằng chữ ký tay vẽ trên màn hình.
--    Nội quy có bản mới sau đó: chỉ đọc bài mới, không ký lại.
--  * Người đã "Đã ký và nộp" bản giấy: coi như xong (via = 'giay'). Kế toán / người quản lý nhân viên vẫn đánh dấu tay được cho người ký giấy.
--  * Giữ nguyên giá trị trạng thái `da_ky_nop` (= Đã ký) để Việc hôm nay, việc tự sinh, trang Nhân viên không phải đổi.
--    Vẫn nhận `da_ky_chua_nop` (web cũ đang mở); giao diện mới không còn chọn trạng thái này.
--  * Hạn ký: 12 ngày từ ngày vào làm; người vào trước 29/11/2026 tính từ 29/11/2026 (hạn 11/12/2026).
--  * Quyền mới duy nhất: nhân viên tự ký cho CHÍNH mình. Xem bản đã ký: chính người đó + Kế toán / người quản lý nhân viên.
--  Chạy lại nhiều lần không lỗi.

alter table public.employee_commitments add column if not exists via text;           -- 'giay' | 'web'
alter table public.employee_commitments add column if not exists signature text;     -- hình chữ ký: data:image/png;base64,…
alter table public.employee_commitments add column if not exists signed_name text;
alter table public.employee_commitments add column if not exists signed_at text;
alter table public.employee_commitments add column if not exists signed_docs jsonb;  -- các bài nội quy + số bản lúc ký
update public.employee_commitments set via = 'giay' where status = 'da_ky_nop' and via is null;

create or replace function public.app__tl_commit_due(e public.employees) returns date
language sql stable set search_path = public as $$
  select greatest(
    case when coalesce(e.start_date, '') ~ '^\d{4}-\d{2}-\d{2}' then left(e.start_date, 10)::date end,
    date '2026-11-29') + 12
$$;

-- số bài nội quy đang áp dụng mà nhân viên chưa đọc bản hiện hành
create or replace function public.app__tl_unread(p_employee bigint) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.docs d
  where d.kind = 'noi_quy' and d.published_version > 0
    and not exists (select 1 from public.doc_reads r where r.doc_id = d.id and r.employee_id = p_employee and r.version = d.published_version)
$$;

-- Nhân viên tự ký cam kết (chỉ cho chính mình)
create or replace function public.app_tl_sign(p_signature text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.accounts; e public.employees; c public.employee_commitments;
  sig text := coalesce(p_signature, ''); nowt text := public.vn_now_text(); ds jsonb;
begin
  a := public.app__need(null);
  if a.employee_id is null then raise exception 'Tài khoản chưa gắn hồ sơ nhân viên.'; end if;
  select * into e from public.employees where id = a.employee_id;
  if not found or e.status is distinct from 'Đang làm' then raise exception 'Hồ sơ nhân viên không còn đang làm.'; end if;
  select * into c from public.employee_commitments where employee_id = e.id for update;
  if coalesce(c.status, 'chua_ky') = 'da_ky_nop' then raise exception 'Bạn đã ký cam kết rồi.'; end if;
  if length(sig) < 200 or length(sig) > 300000 or sig !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' then raise exception 'Chữ ký không hợp lệ.'; end if;
  select jsonb_agg(jsonb_build_object('id', d.id, 'title', coalesce(d.published_title, d.title), 'version', d.published_version) order by d.sort_order, d.id)
    into ds from public.docs d where d.kind = 'noi_quy' and d.published_version > 0;
  if ds is null then raise exception 'Chưa có nội quy nào đang áp dụng.'; end if;
  if public.app__tl_unread(e.id) > 0 then raise exception 'Bạn cần đọc đủ nội quy trước khi ký.'; end if;
  insert into public.employee_commitments(employee_id, status, via, signature, signed_name, signed_at, signed_docs, updated_by, updated_at)
  values (e.id, 'da_ky_nop', 'web', sig, e.name, nowt, ds, a.id, nowt)
  on conflict (employee_id) do update set status = excluded.status, via = excluded.via, signature = excluded.signature, signed_name = excluded.signed_name,
         signed_at = excluded.signed_at, signed_docs = excluded.signed_docs, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform public.app_log('cam_ket', 'employee=' || e.id || ':ky_web');
  return jsonb_build_object('signed_at', nowt);
end $$;

-- Xem bản đã ký (kèm hình chữ ký): chính người đó hoặc người quản lý cam kết
create or replace function public.app_tl_signed(p_employee bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; e public.employees; c public.employee_commitments;
begin
  a := public.app__need(null);
  if not (coalesce(a.employee_id = p_employee, false) or public.app__ck_manage()) then raise exception 'Bạn không có quyền xem bản cam kết này.'; end if;
  select * into e from public.employees where id = p_employee;
  if not found then raise exception 'Không tìm thấy nhân viên.'; end if;
  select * into c from public.employee_commitments where employee_id = p_employee;
  return jsonb_build_object('employee_id', e.id, 'code', e.code, 'name', coalesce(c.signed_name, e.name), 'status', coalesce(c.status, 'chua_ky'),
    'via', c.via, 'signed_at', c.signed_at, 'signature', c.signature, 'docs', coalesce(c.signed_docs, '[]'::jsonb));
end $$;

-- Người quản lý đổi trạng thái: Đã ký (giấy) / về Chưa ký. Về trạng thái khác "Đã ký" thì gỡ chữ ký trên web (người đó ký lại).
create or replace function public.app_tl_set_commit(p_employee bigint, p_status text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.accounts;
begin
  a := public.app__need(null);
  if not (coalesce(public.app_can('quan_ly_nhan_vien'), false) or coalesce(public.app_can('ke_toan'), false)) then
    raise exception 'Chỉ Kế toán hoặc người quản lý nhân viên được cập nhật cam kết.';
  end if;
  if p_status not in ('chua_ky', 'da_ky_chua_nop', 'da_ky_nop') then raise exception 'Trạng thái cam kết không hợp lệ.'; end if;
  insert into public.employee_commitments as c (employee_id, status, note, updated_by, updated_at, via)
  values (p_employee, p_status, nullif(trim(coalesce(p_note, '')), ''), a.id, public.vn_now_text(), case when p_status = 'da_ky_nop' then 'giay' end)
  on conflict (employee_id) do update set
    via = case when excluded.status = 'da_ky_nop' then case when c.status = 'da_ky_nop' and c.via = 'web' then 'web' else 'giay' end end,
    signature = case when excluded.status = 'da_ky_nop' and c.status = 'da_ky_nop' then c.signature end,
    signed_name = case when excluded.status = 'da_ky_nop' and c.status = 'da_ky_nop' then c.signed_name end,
    signed_at = case when excluded.status = 'da_ky_nop' and c.status = 'da_ky_nop' then c.signed_at end,
    signed_docs = case when excluded.status = 'da_ky_nop' and c.status = 'da_ky_nop' then c.signed_docs end,
    status = excluded.status, note = coalesce(excluded.note, c.note), updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform public.app_log('cam_ket', 'employee=' || p_employee || ':' || p_status);
end $$;

-- Nhân viên xem cam kết của chính mình: thêm cách ký, giờ ký, số bài đã đọc, hạn
create or replace function public.app_tl_my_commit() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; c public.employee_commitments; e public.employees; total integer; unread integer;
begin
  a := public.app__need(null);
  if a.employee_id is null then return null; end if;
  select * into e from public.employees where id = a.employee_id;
  select * into c from public.employee_commitments where employee_id = a.employee_id;
  select count(*)::integer into total from public.docs d where d.kind = 'noi_quy' and d.published_version > 0;
  unread := public.app__tl_unread(a.employee_id);
  return jsonb_build_object('status', coalesce(c.status, 'chua_ky'), 'photo_path', c.photo_path, 'photo_at', c.photo_at,
    'via', c.via, 'signed_at', c.signed_at, 'at', c.updated_at, 'total', total, 'read', total - unread, 'due', public.app__tl_commit_due(e),
    'employee_id', e.id, 'code', e.code, 'name', e.name);
end $$;

-- Trang theo dõi / trang Cam kết: thêm cách ký vào từng dòng (vá thay chuỗi trên bản đang chạy; đã vá thì bỏ qua, không thấy đúng một chỗ thì DỪNG)
do $$
declare d text := pg_get_functiondef('public.app_tl_follow()'::regprocedure);
  cu text := '''commit_photo'', c.photo_path,';
  moi text := '''commit_via'', c.via, ''commit_photo'', c.photo_path,';
begin
  if position('''commit_via''' in d) = 0 then
    if (length(d) - length(replace(d, cu, ''))) / length(cu) <> 1 then raise exception 'Tệp 207: app_tl_follow không có đúng một chỗ cần vá — dừng.'; end if;
    execute replace(d, cu, moi);
  end if;
end $$;

revoke all on function public.app__tl_unread(bigint) from public, anon, authenticated;
revoke all on function public.app_tl_sign(text), public.app_tl_signed(bigint) from public, anon;
grant execute on function public.app_tl_sign(text), public.app_tl_signed(bigint) to authenticated;

insert into public.app_migrations(file) values ('207_cam_ket_ky_web.sql') on conflict (file) do nothing;
