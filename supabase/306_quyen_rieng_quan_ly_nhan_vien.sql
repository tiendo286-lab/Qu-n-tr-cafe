-- =====================================================================
-- BƯỚC 306: CẤP RIÊNG QUYỀN "QUẢN LÝ NHÂN VIÊN" CHO TỪNG TÀI KHOẢN (anh Tiến 10/12/2026)
-- Anh muốn một nhân viên (vai trò Nhân viên) thêm nhân viên mới "đủ như Quản lý tổng".
-- Như quyền Kế toán cộng thêm (bước 40): giữ vai trò cũ, cộng thêm quyền quan_ly_nhan_vien
--   (thêm / sửa hồ sơ, ngừng làm, xoá, cấp bậc, tài khoản & mật khẩu nhân viên — mọi chỗ kiểm qua app_can).
-- Chủ bật / tắt ở trang Phân quyền › Người dùng. Quyền của mọi người khác KHÔNG đổi.
-- VÙNG KHOÁ (app_can): đã báo anh Tiến trong chat 10/12 trước khi sửa. Chỉ CHÈN một dòng, không đổi dòng nào khác.
-- Chạy lại nhiều lần không sao.
-- =====================================================================

-- 0) Bảng account_perms nhận thêm quan_ly_nhan_vien
alter table public.account_perms drop constraint if exists account_perms_perm_check;
alter table public.account_perms add constraint account_perms_perm_check check (perm in ('ke_toan', 'quan_ly_nhan_vien'));

-- 1) app_can + app__cv_can_as: chèn dòng quyền cộng thêm ngay sau dòng Kế toán cộng thêm (vá bằng thay chuỗi, giữ nguyên phần còn lại)
do $vá$
declare d text; neo text; them text;
begin
  d := pg_get_functiondef('public.app_can(text)'::regprocedure);
  if position('x.perm = ''quan_ly_nhan_vien''' in d) = 0 then
    neo := 'if p = ''ke_toan'' and coalesce(a.locked, 0) = 0 and exists (select 1 from public.account_perms x where x.account_id = a.id and x.perm = ''ke_toan'') then return true; end if;';
    if position(neo in d) = 0 then raise exception 'app_can đã đổi, không tìm thấy chỗ chèn — dừng.'; end if;
    them := neo || E'\n  -- Tệp 306: quyền Quản lý nhân viên cộng thêm cho từng tài khoản\n  if p = ''quan_ly_nhan_vien'' and coalesce(a.locked, 0) = 0 and exists (select 1 from public.account_perms x where x.account_id = a.id and x.perm = ''quan_ly_nhan_vien'') then return true; end if;';
    execute replace(d, neo, them);
  end if;

  d := pg_get_functiondef('public.app__cv_can_as(bigint,text)'::regprocedure);
  if position('perm=''quan_ly_nhan_vien''' in d) = 0 then
    neo := 'if p_perm=''ke_toan'' and exists(select 1 from public.account_perms where account_id=a.id and perm=''ke_toan'') then return true; end if;';
    if position(neo in d) = 0 then raise exception 'app__cv_can_as đã đổi, không tìm thấy chỗ chèn — dừng.'; end if;
    them := neo || E'\n  if p_perm=''quan_ly_nhan_vien'' and exists(select 1 from public.account_perms where account_id=a.id and perm=''quan_ly_nhan_vien'') then return true; end if;   -- tệp 306';
    execute replace(d, neo, them);
  end if;
end $vá$;

-- 2) Bật / tắt quyền cộng thêm: thêm quan_ly_nhan_vien (chỉ Chủ — app__need('phan_quyen'))
create or replace function public.app_set_account_perm(p_account bigint, p_perm text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; t public.accounts;
begin
  a := public.app__need('phan_quyen');
  if p_perm not in ('ke_toan', 'quan_ly_nhan_vien') then raise exception 'Quyền không hợp lệ.'; end if;
  select * into t from public.accounts where id = p_account;
  if t.id is null then raise exception 'Không tìm thấy tài khoản.'; end if;
  if p_perm = 'ke_toan' and t.system_role in ('chu', 'ke_toan') then raise exception 'Tài khoản này đã có sẵn quyền Kế toán.'; end if;
  if p_perm = 'quan_ly_nhan_vien' and t.system_role = 'chu' then raise exception 'Tài khoản Chủ đã có sẵn mọi quyền.'; end if;
  if coalesce(p_on, false) then
    insert into public.account_perms(account_id, perm, granted_by) values (p_account, p_perm, a.id) on conflict do nothing;
    if p_perm = 'ke_toan' then
      perform public.app__notify(p_account, 'Bạn được cấp quyền Kế toán', 'Bạn vào được tab Kế toán (Hóa đơn giao hàng, Chuyển khoản thực nhận). Các chức năng cũ giữ nguyên.', '/ke-toan/hoa-don');
    else
      perform public.app__notify(p_account, 'Bạn được cấp quyền Quản lý nhân viên', 'Bạn vào được trang Nhân viên: thêm nhân viên mới, sửa hồ sơ, tài khoản. Các chức năng cũ giữ nguyên.', '/quan-ly/nhan-vien');
    end if;
  else
    delete from public.account_perms where account_id = p_account and perm = p_perm;
  end if;
  perform public.app_log('quyen_cong_them', 'account=' || p_account || ' ' || p_perm || '=' || coalesce(p_on, false));
end $$;

insert into public.app_migrations(file) values ('306_quyen_rieng_quan_ly_nhan_vien.sql') on conflict (file) do nothing;
