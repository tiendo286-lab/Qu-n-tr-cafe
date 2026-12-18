-- Chốt lương theo ngày — tệp C (kế hoạch 2026-12-19, phần việc 10): khoản ngoài ca (bc_hrm_khoan, thẻ Cuối tháng) đẩy lên HRM bằng máy.
-- Tên tạm 3C_… — lúc chạy trên máy chủ đổi số thật (max app_migrations + 1). Chạy lại nhiều lần không lỗi.
--   app_bln_khoan_day(p_id, p_bat, p_viec) — MỚI: tích / bỏ tích "Đẩy lên HRM" của một khoản = dấu dkt:<id> (bc_hrm_xong) + việc sổ máy kh:<id>
--       (app__bln_so_them, tệp B — kiểm việc khớp đúng dòng khoản: người, ngày, quán, cộng / trừ, số tiền). Ruling R6: thêm khoản không tự tích —
--       trang gọi hàm này khi ô "Đẩy lên HRM luôn" tích (máy chủ chưa từng tự tích; trước đây trang tự tích sau khi thêm).
--   app_bc_hrm_khoan_save — chép bản đang chạy (tệp 299), thêm: khoản đã lên HRM (việc đã làm / đã thấy) thì không sửa;
--       việc còn chờ / lỗi thì huỷ việc + bỏ tích (khoản đổi số thì đẩy lại cho đúng).
--   app_bc_hrm_khoan_del — chép bản đang chạy (tệp 299), thêm: việc chờ / lỗi → huỷ; đã lên HRM → da_hoan (anh đã tự xoá phiếu trên HRM); tắt dkt.
-- Máy KHÔNG BAO GIỜ xoá phiếu khoản trên HRM: không đường nào ở tệp này đưa việc kh về 'cho_xoa' (bỏ tích / sửa / xoá khi đã lên HRM: anh tự làm trên HRM).

create or replace function public.app_bln_khoan_day(p_id bigint, p_bat boolean, p_viec jsonb) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; kh public.bc_hrm_khoan; s public.hrm_sua_so; kk text; m text; bay text := public.vn_now_text();
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  select * into kh from public.bc_hrm_khoan where id = p_id for update;
  if not found then raise exception 'Khoản này không còn — tải lại trang.'; end if;
  m := left(kh.ngay, 7); kk := 'kh:' || kh.id;
  if not public.app__thang_open(kh.ngay) then raise exception 'Tháng %/% đã chốt bảng công — Chủ mở lại rồi mới đẩy lên HRM.', right(m, 2), left(m, 4); end if;
  select * into s from public.hrm_sua_so z where z.k = kk and z.trang in ('cho', 'da_lam', 'da_thay', 'loi') for update;   -- chỉ mục duy nhất: tối đa một việc hiệu lực
  if coalesce(p_bat, false) then
    if s.id is null then
      if jsonb_typeof(p_viec) is distinct from 'object' or coalesce(btrim(p_viec ->> 'ma'), '') = '' then
        raise exception 'Thiếu mã nhân viên HRM của khoản — tải lại trang.';
      end if;
      perform public.app__bln_so_them(kh.ngay, jsonb_build_array(jsonb_build_object('k', kk, 'loai', case when kh.cong then 'cong' else 'tru' end, 'nguon', 'kh',
        'e', kh.employee_id, 'ma', btrim(p_viec ->> 'ma'), 'ten', left(coalesce(p_viec ->> 'ten', ''), 200), 'd', kh.ngay, 'ca', '', 'cs', kh.branch,
        'tien', kh.tien, 'gc', kh.ly_do)), null, a.id);   -- máy thêm "· M<id>" vào ghi chú phiếu như việc x2
    elsif s.trang = 'loi' then
      perform public.app__bln_so_them(kh.ngay, '[]'::jsonb, null, a.id, array[s.id]);   -- việc lỗi: tích lại = Thử lại
    end if;   -- đã có việc chờ / đã làm / đã thấy: không thêm (bấm hai lần, hai thẻ)
    insert into public.bc_hrm_xong(month, k, by_account, at) values (m, 'dkt:' || kh.id, a.id, bay)
      on conflict (month, k) do update set by_account = excluded.by_account, at = excluded.at;
  else
    if s.trang in ('da_lam', 'da_thay') then raise exception 'Khoản đã lên HRM — không bỏ tích được.'; end if;
    if s.id is not null then   -- chờ / lỗi: máy chưa lập được phiếu → huỷ (không 'cho_xoa': máy không xoá phiếu khoản)
      update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    end if;
    delete from public.bc_hrm_xong x where x.k = 'dkt:' || kh.id;
  end if;
  select * into s from public.hrm_sua_so z where z.k = kk order by z.id desc limit 1;
  return jsonb_build_object('id', kh.id, 'viec', case when s.id is null then null else public.app__hrm_so_j(s) end);
end $function$;
revoke all on function public.app_bln_khoan_day(bigint, boolean, jsonb) from public, anon;
grant execute on function public.app_bln_khoan_day(bigint, boolean, jsonb) to authenticated;

-- bản đang chạy (tệp 299) — tệp C thêm phần "việc máy của khoản" khi sửa
CREATE OR REPLACE FUNCTION public.app_bc_hrm_khoan_save(p_id bigint, p_emp bigint, p_ngay text, p_cs text, p_cong boolean, p_tien bigint, p_ly_do text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; k public.bc_hrm_khoan; ld text := left(btrim(coalesce(p_ly_do, '')), 200);
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if p_emp is null or not exists (select 1 from public.employees e where e.id = p_emp) then raise exception 'Chọn nhân viên.'; end if;
  if coalesce(p_ngay, '') !~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' or to_char(p_ngay::date, 'YYYY-MM-DD') <> p_ngay then raise exception 'Ngày không hợp lệ.'; end if;
  if not exists (select 1 from public.branches b where b.code = coalesce(p_cs, '')) then raise exception 'Chọn cơ sở.'; end if;
  if p_cong is null then raise exception 'Chọn Cộng hoặc Trừ.'; end if;
  if coalesce(p_tien, 0) <= 0 or p_tien > 50000000 then raise exception 'Số tiền phải lớn hơn 0 và không quá 50.000.000đ.'; end if;
  if ld = '' then raise exception 'Ghi lý do.'; end if;
  if p_id is null then
    insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account, at)
    values (p_emp, p_ngay, p_cs, p_cong, p_tien, ld, a.id, public.vn_now_text()) returning * into k;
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
  end if;
  return public.app__bc_hrm_khoan_row(k);
end $function$;

-- bản đang chạy (tệp 299) — tệp C thêm phần "việc máy của khoản" + dấu dkt khi xoá
CREATE OR REPLACE FUNCTION public.app_bc_hrm_khoan_del(p_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m text; a public.accounts; bay text := public.vn_now_text();
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  -- tệp C: việc máy của khoản — chờ / lỗi → huỷ; đã lên HRM → da_hoan (trang dặn anh tự xoá phiếu trên HRM trước khi bấm Xoá)
  update public.hrm_sua_so z set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where z.k = 'kh:' || p_id and z.trang in ('cho', 'loi');
  update public.hrm_sua_so z set trang = 'da_hoan', xoa_yc_luc = bay, xoa_yc_boi = a.id, xoa_luc = bay, loi = 'Anh xoá khoản — đã tự xoá phiếu trên HRM'
   where z.k = 'kh:' || p_id and z.trang in ('da_lam', 'da_thay');
  delete from public.bc_hrm_khoan where id = p_id returning left(ngay, 7) into m;
  if m is not null then delete from public.bc_hrm_xong where month = m and k = 'kt:' || p_id; end if;   -- dấu "đã làm" của khoản đã xoá
  delete from public.bc_hrm_xong x where x.k = 'dkt:' || p_id;   -- tệp C: dấu "đẩy lên HRM"
end $function$;

insert into public.app_migrations(file) values ('3C_bln_khoan_day.sql') on conflict (file) do nothing;
