-- 354 — KHOÁ BẢNG CÒN SÓT, BƯỚC 2 (tiếp tệp 353; anh Tiến chọn đưa lên 2 bước, 23/12/2026). Chạy SAU khi web mới đã lên web thật:
--   web mới gọi các hàm app_* của tệp 353 thay cho ghi thẳng bảng, và không còn tự gọi app_log sau khi lưu ở 4 trang cài đặt.
-- PHẦN C — KHOÁ (chỉ đúng khi web mới đã gọi hàm ở PHẦN A): thu hồi quyền GHI của web trên 7 bảng + gỡ luật RLS ghi;
--          thu hồi quyền ĐỌC của web trên 14 bảng web không đọc; bật RLS 3 bảng; thu hồi quyền trên sequence.
--          Web bản cũ (chưa tải lại) lưu ở 4 trang trên sẽ báo "…không có quyền. Hãy tải lại trang." — không mất dữ liệu.
-- Chạy lại nhiều lần không sao. KHÔNG đụng dữ liệu.

-- B2. app_log: trình duyệt chỉ còn được tự ghi 'xuat_du_lieu_zip' (trang Dữ liệu & sao lưu). 5 loại cũ (sua_chi_nhanh, them_chi_nhanh,
--     sua_gio_order, sua_gio_order_tuan, them_lich_co_dinh) nay do hàm PHẦN A ghi — hết đường để ai đã đăng nhập tự viết dòng nhật ký giả.
create or replace function public.app_log(p_action text, p_detail text default ''::text)
returns void language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.app_staff() then return; end if;
  get diagnostics c = pg_context;
  if array_length(string_to_array(c, 'function '), 1) <= 2 and coalesce(p_action, '') not in ('xuat_du_lieu_zip') then
    raise exception 'Thao tác này không được tự ghi nhật ký.'; end if;
  insert into public.audit_log(account_id, action, detail) values ((public.app_account()).id, p_action, p_detail);
end $$;
revoke all on function public.app_log(text, text) from public, anon;
grant execute on function public.app_log(text, text) to authenticated;

-- ============================================================ PHẦN C — KHOÁ

-- C1. 7 bảng web từng ghi thẳng: thu hồi quyền GHI (giữ quyền ĐỌC — web còn đọc thẳng qua luật 'doc'), gỡ luật RLS ghi.
revoke insert, update, delete, truncate, references, trigger on table
  public.branches, public.branch_shifts, public.staffing_requirements, public.settings,
  public.week_order_windows, public.fixed_schedule_entries, public.fixed_schedule_members
from anon, authenticated;
do $$
declare t text; p text;
begin
  foreach t in array array['branches', 'branch_shifts', 'staffing_requirements', 'settings', 'week_order_windows', 'fixed_schedule_entries', 'fixed_schedule_members'] loop
    foreach p in array array['them', 'sua', 'xoa'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
  end loop;
end $$;

-- C2. 14 bảng web KHÔNG đọc thẳng ở đâu (đã dò docs/, hàm Edge, 2 tiện ích Chrome): thu hồi nốt quyền ĐỌC của web.
--     Luật RLS 'doc' để nguyên (lớp chặn thứ hai). Hàm app_* (chạy quyền chủ bảng), sao lưu, vai ai_doc không đổi.
revoke all on table
  public.audit_log, public.employee_work_plans, public.order_import_batches, public.order_snapshots, public.schedule_locks, public.staffing_history,
  public.evaluation_criteria, public.evaluation_round_criteria, public.evaluation_round_employees, public.evaluation_round_import_batches,
  public.evaluation_round_raw_submissions, public.evaluation_round_scores, public.evaluation_rounds, public.evaluation_voucher_allocations
from anon, authenticated;

-- C3. 3 bảng chưa bật RLS (quyền web đã thu hồi từ trước; bật thêm lớp chặn thứ hai, không có luật nào = web không đọc / ghi được).
alter table if exists public.cv_kn_giu enable row level security;
alter table if exists public.hrm_ma_ghep enable row level security;
alter table if exists public.schedule_backups enable row level security;

-- C4. Sequence (bộ đếm số thứ tự): web không còn chèn thẳng bảng nào → thu hồi quyền của anon / authenticated,
--     và sequence tạo sau này cũng không tự cấp nữa (bảng mới đã không tự cấp từ bước 59).
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

insert into public.app_migrations(file) values ('354_khoa_bang_buoc_2.sql') on conflict (file) do nothing;
