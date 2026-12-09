-- 298 · Bảng công › Đối soát chấm công web ↔ HRM: LƯU file HRM đã đọc lên máy chủ theo tháng
-- (anh Tiến 09/12/2026: "khi tải lên t muốn kết quả đối soát luôn lưu trên web, khi nào làm xong t tải lần nữa để đối soát
--  sẽ xoá file cũ và dùng file mới cho đến khi đối soát giống nhau toàn bộ").
-- Chỉ là chỗ cất phần web đã đọc từ file Báo cáo lương ('luong') và Bảng chấm công ('cc') — mỗi tháng mỗi loại MỘT bản, tải mới thì thay.
-- Không đổi giờ công, x2, trừ, phạt, tiền nào; không hàm tính lương nào đọc bảng này (vùng khoá 2 — đã báo anh trong chat).
--   · app_bc_hrm_file(tháng): trả hai bản đang lưu (kèm tên file, ai tải, lúc nào).
--   · app_bc_hrm_file_save(tháng, loại, dữ liệu, tên file, số file): lưu / thay; dữ liệu null = xoá.
-- Quyền như các hàm app_bc_hrm_* khác (app__bc_hrm_can). Chạy lại nhiều lần không sao.

create table if not exists public.bc_hrm_file (
  month text not null,
  loai text not null check (loai in ('luong', 'cc')),
  data jsonb not null,
  ten text not null default '',
  n int not null default 1,
  by_account bigint,
  at text default public.vn_now_text(),
  primary key (month, loai)
);
alter table public.bc_hrm_file enable row level security;
revoke all on public.bc_hrm_file from public, anon, authenticated;

create or replace function public.app_bc_hrm_file(p_month text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  return jsonb_build_object(
    'luong', (select jsonb_build_object('data', f.data, 'ten', f.ten, 'n', f.n, 'at', f.at, 'by', coalesce(a.display_name, ''))
                from public.bc_hrm_file f left join public.accounts a on a.id = f.by_account where f.month = p_month and f.loai = 'luong'),
    'cc',    (select jsonb_build_object('data', f.data, 'ten', f.ten, 'n', f.n, 'at', f.at, 'by', coalesce(a.display_name, ''))
                from public.bc_hrm_file f left join public.accounts a on a.id = f.by_account where f.month = p_month and f.loai = 'cc'));
end $$;
revoke all on function public.app_bc_hrm_file(text) from public, anon;
grant execute on function public.app_bc_hrm_file(text) to authenticated;

create or replace function public.app_bc_hrm_file_save(p_month text, p_loai text, p_data jsonb, p_ten text, p_n int) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; t text := public.vn_now_text();
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  if coalesce(p_loai, '') not in ('luong', 'cc') then raise exception 'Loại file không hợp lệ.'; end if;
  if p_data is null or jsonb_typeof(p_data) = 'null' then
    delete from public.bc_hrm_file where month = p_month and loai = p_loai;
    return null;
  end if;
  if (p_loai = 'luong' and jsonb_typeof(p_data) <> 'object') or (p_loai = 'cc' and jsonb_typeof(p_data) <> 'array') then raise exception 'File không đúng dạng — tải lại trang rồi chọn lại file.'; end if;
  if pg_column_size(p_data) > 8000000 then raise exception 'File quá lớn, web chưa lưu được.'; end if;
  insert into public.bc_hrm_file(month, loai, data, ten, n, by_account, at)
  values (p_month, p_loai, p_data, left(coalesce(p_ten, ''), 200), greatest(coalesce(p_n, 1), 1), a.id, t)
  on conflict (month, loai) do update set data = excluded.data, ten = excluded.ten, n = excluded.n, by_account = excluded.by_account, at = excluded.at;
  return jsonb_build_object('ten', left(coalesce(p_ten, ''), 200), 'n', greatest(coalesce(p_n, 1), 1), 'at', t, 'by', coalesce(a.display_name, ''));
end $$;
revoke all on function public.app_bc_hrm_file_save(text, text, jsonb, text, int) from public, anon;
grant execute on function public.app_bc_hrm_file_save(text, text, jsonb, text, int) to authenticated;

insert into public.app_migrations(file) values ('298_bang_cong_luu_file_hrm.sql') on conflict (file) do nothing;
