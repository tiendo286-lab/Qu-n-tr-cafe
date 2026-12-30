-- 365_thu_viec_tai_khoan.sql — Người thử việc chưa có tài khoản ở trang Duyệt theo buổi (anh Tiến 30/12/2026).
-- Người được gõ tên lúc chốt ca (nhóm "Người ngoài / thử việc": employees.is_outsider, mã NGxx, tạo bởi app_ca_outsider_add — hạng 'Người ngoài',
-- 'Ngừng làm', trả lương tiền mặt, không có tài khoản) hiện ở khung tím đầu Duyệt theo buổi kèm các buổi đã làm. Ba hàm mới, chỉ Chủ / Quản lý tổng
-- có quyền Quản lý nhân viên (app__need('quan_ly_nhan_vien') + app__cv_approve_can()):
--   1. app_tv_ds()   — danh sách người ngoài còn hiện (chưa bấm Đã nghỉ việc) đã làm ít nhất 1 buổi. Người làm của phiếu lấy như mọi chỗ khác
--                      (app__ca_staff: bản đối soát nếu có, không thì phiếu gốc) — người ngoài thường được thêm lúc đối soát nên chỉ nằm ở bản đối soát.
--                      Phiếu đang chốt chưa tính.
--   2. app_tv_tao()  — "Tạo tài khoản cho người này": biến hồ sơ người ngoài thành nhân viên Thử việc, GIỮ NGUYÊN số hồ sơ (id) nên mọi ca đã làm
--                      vẫn gắn với người này. Kiểm mã / tên / số điện thoại / cơ sở như trang Nhân viên (app_save_employee). Ngày vào làm = buổi đầu
--                      tiên đã làm; vai trò = vai đã làm (vai làm nhiều nhất là vai ưu tiên), chưa ghi vai thì lấy vai đầu danh mục.
--                      Buổi đã trả lương tiền mặt vẫn là tiền mặt (trigger b_tm_giu có sẵn); tên cũ trên phiếu chi lương giữ (trigger luong_ten_cu có sẵn).
--                      Tạo tài khoản đăng nhập vai nhân viên như trigger employee_account làm khi thêm nhân viên (tài khoản lập sẵn theo mã thì gắn vào).
--                      Mật khẩu tạm KHÔNG đặt ở đây: web cấp ngay sau đó bằng hàm admin (temp_password), như nút Cấp mật khẩu tạm ở trang Nhân viên.
--   3. app_tv_nghi() — "Đã nghỉ việc": ẩn người này khỏi khung trên và khỏi danh sách chọn người lúc chốt ca; buổi đã làm giữ nguyên.
-- Không đổi tiền, giờ công, x2, trừ, phạt. Chạy nhiều lần không lỗi.

-- ---- nội bộ: các buổi ĐÃ LÀM của những người này (mỗi phiếu một buổi; phiếu đang chốt chưa tính)
create or replace function public.app__tv_buoi(p_ids bigint[])
returns table(eid bigint, rid bigint, ngay text, ca text, cs bigint, vai text)
language sql stable security definer set search_path = public as $$
  with c as (   -- phiếu có thể có người này: dòng phiếu gốc, hoặc bản đối soát (người thêm lúc đối soát chỉ nằm ở bản đối soát)
    select s.report_id from public.shift_report_staff s where s.employee_id = any(p_ids)
    union
    select x.report_id from public.shift_report_recon x
     where jsonb_typeof(x.data -> 'staff') = 'array'
       and exists (select 1 from jsonb_array_elements(x.data -> 'staff') v where (v ->> 'employee_id')::bigint = any(p_ids))
  )
  select distinct on ((v ->> 'employee_id')::bigint, r.id)
         (v ->> 'employee_id')::bigint, r.id, r.work_date, r.shift, r.branch_id, nullif(btrim(coalesce(v ->> 'role', '')), '')
    from c join public.shift_reports r on r.id = c.report_id and r.status <> 'dang_chot'
    cross join lateral jsonb_array_elements(public.app__ca_staff(r.id)) v
   where (v ->> 'employee_id')::bigint = any(p_ids) and coalesce((v ->> 'worked')::boolean, true)
   order by (v ->> 'employee_id')::bigint, r.id
$$;
revoke all on function public.app__tv_buoi(bigint[]) from public, anon, authenticated;

-- ---- 1. danh sách người thử việc chưa có tài khoản
create or replace function public.app_tv_ds()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare ids bigint[]; sh text[] := public.app__shifts();
begin
  perform public.app__need('quan_ly_nhan_vien');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng.'; end if;
  select coalesce(array_agg(e.id), '{}') into ids from public.employees e where e.is_outsider and not e.outsider_hidden;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', e.id, 'code', e.code, 'name', e.name, 'phone', ct.phone, 'n', b.n, 'buoi', b.buoi) order by e.id)
      from public.employees e
      join (select t.eid, count(*) n,
                   jsonb_agg(jsonb_build_object('date', t.ngay, 'shift', t.ca, 'branch_id', t.cs, 'branch', coalesce(br.display_code, br.code))
                             order by t.ngay, coalesce(array_position(sh, t.ca), 99), t.ca, t.cs) buoi
              from public.app__tv_buoi(ids) t left join public.branches br on br.id = t.cs
             group by t.eid) b on b.eid = e.id
      left join public.employee_contacts ct on ct.employee_id = e.id
     where e.id = any(ids)), '[]'::jsonb);
end $$;
revoke all on function public.app_tv_ds() from public, anon;
grant execute on function public.app_tv_ds() to authenticated;

-- ---- 2. tạo tài khoản cho người thử việc (giữ nguyên id → các ca đã làm vẫn của người này)
create or replace function public.app_tv_tao(p_id bigint, p_code text, p_name text, p_branch_ids bigint[], p_phone text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e public.employees; v_code text := btrim(coalesce(p_code, '')); nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
        ph text := nullif(btrim(coalesce(p_phone, '')), ''); brs bigint[]; roles text[]; sd text; aid bigint;
begin
  perform public.app__need('quan_ly_nhan_vien');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng.'; end if;
  select * into e from public.employees where id = p_id and is_outsider for update;   -- hai người cùng bấm: người sau báo đã tạo
  if e.id is null then raise exception 'Không tìm thấy người này (có thể đã được tạo tài khoản).'; end if;
  -- kiểm như trang Nhân viên (app_save_employee)
  if v_code = '' or length(v_code) > 20 or v_code !~ '^[0-9A-Za-zÀ-ỹĐđ_.-]+$' then
    raise exception 'Mã nhân viên chỉ gồm chữ, số và các dấu . _ - (không có khoảng trắng), tối đa 20 ký tự.';
  end if;
  if exists (select 1 from public.employees x where lower(x.code) = lower(v_code) and x.id <> p_id) then raise exception 'Mã % đã có người dùng.', v_code; end if;
  if exists (select 1 from public.accounts x where lower(x.login_name) = lower(v_code)) then raise exception 'Mã % trùng mã đăng nhập riêng.', v_code; end if;
  if nm = '' or length(nm) > 80 then raise exception 'Tên không được để trống (tối đa 80 ký tự).'; end if;
  if ph is not null and (ph !~ '^[0-9 +().-]{8,20}$' or length(regexp_replace(ph, '[^0-9]', '', 'g')) < 8) then raise exception 'Số điện thoại không hợp lệ.'; end if;
  select coalesce(array_agg(b.id order by b.id), '{}') into brs from public.branches b where b.id = any(coalesce(p_branch_ids, '{}'));
  if coalesce(array_length(brs, 1), 0) = 0 then raise exception 'Hãy chọn ít nhất một chi nhánh làm được.'; end if;
  -- ngày vào làm = buổi đầu tiên đã làm (chưa có buổi nào thì hôm nay); vai trò = các vai đã làm có trong danh mục, vai làm nhiều nhất đứng đầu (vai ưu tiên)
  select min(t.ngay) into sd from public.app__tv_buoi(array[p_id]) t;
  select coalesce(array_agg(w.name order by v.n desc, w.sort_order, w.id), '{}') into roles
    from (select t.vai, count(*) n from public.app__tv_buoi(array[p_id]) t where t.vai is not null group by t.vai) v
    join public.work_roles w on w.name = v.vai;
  if coalesce(array_length(roles, 1), 0) = 0 then   -- phiếu chưa ghi vai (thường gặp với người ngoài): vai đầu danh mục
    select array[w.name] into roles from public.work_roles w order by (w.status = 'Đang sử dụng') desc, w.sort_order, w.id limit 1;
  end if;
  if coalesce(array_length(roles, 1), 0) = 0 then raise exception 'Chưa có vai trò làm việc nào trong danh mục.'; end if;
  begin
    update public.employees set code = v_code, name = nm, rank = 'Thử việc', status = 'Đang làm', pay_cash = false, is_outsider = false, outsider_hidden = false,
           preferred_role = roles[1], start_date = coalesce(sd, left(public.vn_now_text(), 10)), updated_at = public.vn_now_text()
     where id = p_id;
  exception when unique_violation then raise exception 'Mã % vừa có người khác lưu. Tải lại trang rồi xem lại.', v_code; end;
  delete from public.employee_branches where employee_id = p_id;
  insert into public.employee_branches(employee_id, branch_id) select p_id, x from unnest(brs) x;
  delete from public.employee_roles where employee_id = p_id;
  insert into public.employee_roles(employee_id, role) select distinct p_id, x from unnest(roles) x;
  insert into public.employee_contacts(employee_id, phone) values (p_id, ph)
  on conflict (employee_id) do update set phone = excluded.phone;
  -- tài khoản: như phần thêm mới của trigger employee_account (tài khoản lập sẵn theo mã, chưa gắn người → gắn vào; không có thì tạo vai nhân viên)
  select x.id into aid from public.accounts x where x.employee_id = p_id;
  if aid is null then
    update public.accounts set employee_id = p_id, employee_code = v_code
     where id = (select x.id from public.accounts x where x.employee_id is null and x.employee_code is not null and lower(x.employee_code) = lower(v_code) order by x.id limit 1)
    returning id into aid;
  end if;
  if aid is null then
    insert into public.accounts(employee_id, employee_code, system_role) values (p_id, v_code, 'nv') on conflict (employee_id) do nothing returning id into aid;
    if aid is null then select x.id into aid from public.accounts x where x.employee_id = p_id; end if;
  end if;
  perform public.app_log('tao_tai_khoan_thu_viec', v_code);
  return jsonb_build_object('id', p_id, 'code', v_code, 'name', nm, 'login', v_code, 'account_id', aid);
end $$;
revoke all on function public.app_tv_tao(bigint, text, text, bigint[], text) from public, anon;
grant execute on function public.app_tv_tao(bigint, text, text, bigint[], text) to authenticated;

-- ---- 3. người thử việc đã nghỉ (bỏ ngang): ẩn khỏi khung và khỏi danh sách chọn người lúc chốt ca
create or replace function public.app_tv_nghi(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.app__need('quan_ly_nhan_vien');
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng.'; end if;
  update public.employees set outsider_hidden = true, updated_at = public.vn_now_text() where id = p_id and is_outsider;
  if not found then raise exception 'Không tìm thấy người này.'; end if;
end $$;
revoke all on function public.app_tv_nghi(bigint) from public, anon;
grant execute on function public.app_tv_nghi(bigint) to authenticated;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('365_thu_viec_tai_khoan.sql') on conflict (file) do nothing;
