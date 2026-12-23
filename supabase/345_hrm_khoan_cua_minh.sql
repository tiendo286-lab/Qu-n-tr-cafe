-- 345_hrm_khoan_cua_minh.sql — Khoản cộng / trừ HRM nhập tay (tệp 299): không tự nhập cho mình, chặn tháng đã chốt bảng công, ghi nhật ký.
-- VÙNG KHOÁ 2 (lương). Anh Tiến duyệt 23/12/2026 (hạng mục Quyền & bảo mật, đợt 3 — tai_lieu/superpowers/specs/2026-12-23-quyen-bao-mat-design.md).
-- Vì sao: Quản lý tổng đang tự cộng được khoản lương HRM cho chính mình, kể cả tháng đã chốt bảng công, và không có nhật ký.
-- Sửa hai hàm app_bc_hrm_khoan_save / app_bc_hrm_khoan_del (chữ ký, kết quả trả về, quyền gọi giữ nguyên); thêm ngay sau kiểm quyền sẵn có:
--   1. Của mình (người gọi không phải Chủ): nhân viên của khoản — người mới, và người cũ khi sửa / xoá — là chính người gọi
--      → "Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá."; nhân viên của khoản có tài khoản Quản lý tổng đang dùng (không khoá)
--      → "Khoản của Quản lý tổng — chỉ Chủ nhập, sửa, xoá." (luật "Của mình" ở TINH_NANG_DA_CHOT.md; khoản của quản lý cơ sở: chỉ Chủ / Quản lý tổng
--      gọi được hai hàm này — app__bc_hrm_can — nên không cần kiểm thêm).
--   2. Tháng đã chốt bảng công (app__thang_open sai — có luong_chot, Chủ chưa Mở lại): ngày mới, và ngày cũ khi sửa / xoá
--      → "Tháng MM/YYYY đã chốt bảng công — Chủ Mở lại rồi mới thêm, sửa, xoá khoản." Áp cho mọi vai, kể cả Chủ. Cùng khoá với việc đẩy khoản
--      lên HRM (app_bln_khoan_day), việc máy (app__bln_so_them) và Chốt ngày. Khoản vẫn KHÔNG khoá theo ngày đã chốt lương (khoản ngoài ca — như cũ).
--   3. Nhật ký (app_log): hrm_khoan_them / hrm_khoan_sua / hrm_khoan_xoa — chỉ mã số: id khoản, mã nhân viên, cơ sở, ngày, cong | tru, số tiền
--      (sửa: mục nào đổi thì ghi cũ→mới, tiền luôn ghi cũ→mới). Không ghi tên, không ghi lý do.
-- Các nhánh cũ giữ nguyên chữ và thứ tự: kiểm ô nhập, "Khoản đã lên HRM — không sửa được…", huỷ việc máy còn chờ / lỗi, bỏ dấu ở bc_hrm_xong.
-- Không đổi dữ liệu, không đổi cách tính lương (không hàm tính giờ công / x2 / trừ / phạt nào đọc bảng bc_hrm_khoan). Chạy lại nhiều lần không sao.
-- Bài thử: kiem_tra/hrm_khoan_345_ban_sao.sql (bản sao máy chủ).

create or replace function public.app_bc_hrm_khoan_save(p_id bigint, p_emp bigint, p_ngay text, p_cs text, p_cong boolean, p_tien bigint, p_ly_do text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a public.accounts; k public.bc_hrm_khoan; ld text := left(btrim(coalesce(p_ly_do, '')), 200);
  o public.bc_hrm_khoan; d text;   -- tệp 345: khoản cũ (khi sửa), ngày đang xét
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  -- tệp 345: khoản cũ khi sửa (khoá dòng) — không còn thì để nhánh cũ bên dưới báo "Khoản này không còn"
  if p_id is not null then select * into o from public.bc_hrm_khoan where id = p_id for update; end if;
  -- tệp 345 (1) Của mình: trừ Chủ, không ai nhập / sửa khoản của chính mình; khoản của Quản lý tổng chỉ Chủ — xét cả người mới lẫn người cũ
  if coalesce(a.system_role, '') <> 'chu' then
    if coalesce(a.employee_id = p_emp, false) or coalesce(a.employee_id = o.employee_id, false) then
      raise exception 'Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá.';
    end if;
    if exists (select 1 from public.accounts q where q.system_role = 'ql_tong' and coalesce(q.locked, 0) = 0
                and (coalesce(q.employee_id = p_emp, false) or coalesce(q.employee_id = o.employee_id, false))) then
      raise exception 'Khoản của Quản lý tổng — chỉ Chủ nhập, sửa, xoá.';
    end if;
  end if;
  -- tệp 345 (2) tháng đã chốt bảng công, Chủ chưa Mở lại: không thêm / sửa — xét cả ngày mới lẫn ngày cũ; áp cho mọi vai
  foreach d in array array[p_ngay, o.ngay] loop
    if d is not null and not public.app__thang_open(d) then
      raise exception 'Tháng %/% đã chốt bảng công — Chủ Mở lại rồi mới thêm, sửa, xoá khoản.', substr(d, 6, 2), left(d, 4);
    end if;
  end loop;
  if p_emp is null or not exists (select 1 from public.employees e where e.id = p_emp) then raise exception 'Chọn nhân viên.'; end if;
  if coalesce(p_ngay, '') !~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' or to_char(p_ngay::date, 'YYYY-MM-DD') <> p_ngay then raise exception 'Ngày không hợp lệ.'; end if;
  if not exists (select 1 from public.branches b where b.code = coalesce(p_cs, '')) then raise exception 'Chọn cơ sở.'; end if;
  if p_cong is null then raise exception 'Chọn Cộng hoặc Trừ.'; end if;
  if coalesce(p_tien, 0) <= 0 or p_tien > 50000000 then raise exception 'Số tiền phải lớn hơn 0 và không quá 50.000.000đ.'; end if;
  if ld = '' then raise exception 'Ghi lý do.'; end if;
  if p_id is null then
    insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account, at)
    values (p_emp, p_ngay, p_cs, p_cong, p_tien, ld, a.id, public.vn_now_text()) returning * into k;
    -- tệp 345 (3) nhật ký
    perform public.app_log('hrm_khoan_them', format('id=%s nv=%s cs=%s ngay=%s %s tien=%s', k.id, k.employee_id, k.branch, k.ngay, case when k.cong then 'cong' else 'tru' end, k.tien));
  else
    -- tệp C: khoản máy đã lập phiếu trên HRM thì không sửa (anh tự xoá phiếu trên HRM rồi bấm Xoá)
    if exists (select 1 from public.hrm_sua_so z where z.k = 'kh:' || p_id and z.trang in ('da_lam', 'da_thay')) then
      raise exception 'Khoản đã lên HRM — không sửa được. Muốn bỏ: anh tự xoá phiếu trên HRM rồi bấm Xoá.';
    end if;
    update public.bc_hrm_khoan set employee_id = p_emp, ngay = p_ngay, branch = p_cs, cong = p_cong, tien = p_tien, ly_do = ld, by_account = a.id, at = public.vn_now_text()
     where id = p_id returning * into k;
    if not found then raise exception 'Khoản này không còn — tải lại trang.'; end if;
    -- tệp C: việc máy còn chờ / lỗi mang số cũ → huỷ + bỏ tích (ô "Đẩy lên HRM luôn" của trang tích lại thì máy lập theo số mới)
    update public.hrm_sua_so z set trang = 'huy', xoa_yc_luc = public.vn_now_text(), xoa_yc_boi = a.id where z.k = 'kh:' || p_id and z.trang in ('cho', 'loi');
    delete from public.bc_hrm_xong x where x.k = 'dkt:' || p_id;
    -- tệp 345 (3) nhật ký: mục nào đổi thì ghi cũ→mới; tiền luôn ghi cũ→mới
    perform public.app_log('hrm_khoan_sua', format('id=%s nv=%s cs=%s ngay=%s %s tien=%s→%s', k.id,
      case when o.employee_id is distinct from k.employee_id then o.employee_id || '→' || k.employee_id else k.employee_id::text end,
      case when o.branch is distinct from k.branch then o.branch || '→' || k.branch else k.branch end,
      case when o.ngay is distinct from k.ngay then o.ngay || '→' || k.ngay else k.ngay end,
      case when o.cong is distinct from k.cong then (case when o.cong then 'cong' else 'tru' end) || '→' || (case when k.cong then 'cong' else 'tru' end)
           else (case when k.cong then 'cong' else 'tru' end) end,
      o.tien, k.tien));
  end if;
  return public.app__bc_hrm_khoan_row(k);
end $function$;

create or replace function public.app_bc_hrm_khoan_del(p_id bigint)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare m text; a public.accounts; bay text := public.vn_now_text();
  o public.bc_hrm_khoan;   -- tệp 345: khoản sắp xoá
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  -- tệp 345: khoản sắp xoá (khoá dòng) — không còn thì chạy tiếp như cũ (không lỗi, không ghi nhật ký)
  select * into o from public.bc_hrm_khoan where id = p_id for update;
  if o.id is not null then
    -- (1) Của mình: trừ Chủ, không ai xoá khoản của chính mình; khoản của Quản lý tổng chỉ Chủ
    if coalesce(a.system_role, '') <> 'chu' then
      if coalesce(a.employee_id = o.employee_id, false) then raise exception 'Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá.'; end if;
      if exists (select 1 from public.accounts q where q.system_role = 'ql_tong' and coalesce(q.locked, 0) = 0 and coalesce(q.employee_id = o.employee_id, false)) then
        raise exception 'Khoản của Quản lý tổng — chỉ Chủ nhập, sửa, xoá.';
      end if;
    end if;
    -- (2) tháng đã chốt bảng công, Chủ chưa Mở lại: không xoá — áp cho mọi vai
    if not public.app__thang_open(o.ngay) then
      raise exception 'Tháng %/% đã chốt bảng công — Chủ Mở lại rồi mới thêm, sửa, xoá khoản.', substr(o.ngay, 6, 2), left(o.ngay, 4);
    end if;
  end if;
  -- tệp C: việc máy của khoản — chờ / lỗi → huỷ; đã lên HRM → da_hoan (trang dặn anh tự xoá phiếu trên HRM trước khi bấm Xoá)
  update public.hrm_sua_so z set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where z.k = 'kh:' || p_id and z.trang in ('cho', 'loi');
  update public.hrm_sua_so z set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = 'Anh xoá khoản — đã tự xoá phiếu trên HRM'
   where z.k = 'kh:' || p_id and z.trang in ('da_lam', 'da_thay');
  delete from public.bc_hrm_khoan where id = p_id returning left(ngay, 7) into m;
  if m is not null then delete from public.bc_hrm_xong where month = m and k = 'kt:' || p_id; end if;   -- dấu "đã làm" của khoản đã xoá
  delete from public.bc_hrm_xong x where x.k = 'dkt:' || p_id;   -- tệp C: dấu "đẩy lên HRM"
  -- tệp 345 (3) nhật ký: chỉ khi có khoản bị xoá
  if m is not null then
    perform public.app_log('hrm_khoan_xoa', format('id=%s nv=%s cs=%s ngay=%s %s tien=%s', o.id, o.employee_id, o.branch, o.ngay, case when o.cong then 'cong' else 'tru' end, o.tien));
  end if;
end $function$;

-- quyền gọi như tệp 299 (create or replace giữ quyền cũ; ghi lại để chạy trên máy mới cũng đúng)
revoke all on function public.app_bc_hrm_khoan_save(bigint, bigint, text, text, boolean, bigint, text) from public, anon;
grant execute on function public.app_bc_hrm_khoan_save(bigint, bigint, text, text, boolean, bigint, text) to authenticated;
revoke all on function public.app_bc_hrm_khoan_del(bigint) from public, anon;
grant execute on function public.app_bc_hrm_khoan_del(bigint) to authenticated;

insert into public.app_migrations(file) values ('345_hrm_khoan_cua_minh.sql') on conflict (file) do nothing;
