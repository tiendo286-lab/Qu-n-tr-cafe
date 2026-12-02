-- 260 — lỗi mức THẤP nhóm Y (lịch, nhân sự, đăng nhập, đánh giá, dọn máy chủ). Chạy lại nhiều lần không sao.
-- KHÔNG đổi cách tính giờ công / x2 / trừ / phạt; KHÔNG mở thêm quyền; lúc chạy không đổi dữ liệu nghiệp vụ (chỉ thêm chỉ mục + ghi sổ tệp 77).
create or replace function pg_temp.va260(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 260: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a5b.6 / a5.26 / a5b.7 / a5b.5 — Thêm / sửa nhân viên: kiểm đầu vào, báo tiếng Việt
select pg_temp.va260('app_save_employee', $c$if rk not in ('Thử việc'$c$, $c$if coalesce(rk, '') not in ('Thử việc'$c$);
select pg_temp.va260('app_save_employee', $c$where exists (select 1 from public.branches b where b.id = x::bigint);$c$,
  $c$where exists (select 1 from public.branches b where b.id::text = x);   -- tệp 260: mã cơ sở là chữ thì bỏ qua, không báo lỗi tiếng Anh$c$);
select pg_temp.va260('app_save_employee', $c$if ph is not null and ph !~ '^[0-9 +().-]{8,20}$' then$c$,
  $c$if ph is not null and (ph !~ '^[0-9 +().-]{8,20}$' or length(regexp_replace(ph, '[^0-9]', '', 'g')) < 8) then /* tệp 260: ít nhất 8 chữ số */$c$);
select pg_temp.va260('app_save_employee', $c$exception when others then raise exception 'Ngày bắt đầu vào làm không hợp lệ.'; end; end if;$c$,
  $c$exception when others then raise exception 'Ngày bắt đầu vào làm không hợp lệ.'; end; end if;
  if sd is not null and (sd !~ '^\d{4}-\d{2}-\d{2}$' or left(sd, 4)::int < 2000 or sd::date > public.vn_now()::date + 366) then   -- tệp 260
    raise exception 'Ngày bắt đầu vào làm không hợp lệ (dạng năm-tháng-ngày, từ năm 2000, không quá 1 năm tới).'; end if;$c$);
select pg_temp.va260('app_save_employee', $c$insert into public.employee_roles(employee_id, role) select eid, unnest(roles);$c$,
  $c$insert into public.employee_roles(employee_id, role) select distinct eid, x from unnest(roles) x;   -- tệp 260: vai trò lặp không lỗi$c$);
select pg_temp.va260('app_save_employee', $c$insert into public.employee_branches(employee_id, branch_id) select eid, unnest(brs);$c$,
  $c$insert into public.employee_branches(employee_id, branch_id) select distinct eid, x from unnest(brs) x;   -- tệp 260: cơ sở lặp không lỗi$c$);
select pg_temp.va260('app_save_employee', $c$    insert into public.employees(code, name, rank, status, preferred_role, start_date, pay_cash) values (v_code, nm, rk, st, pref, sd, pc)
    returning id into eid;$c$,
  $c$    begin   -- tệp 260 (a5b.5): hai người cùng lưu một mã
      insert into public.employees(code, name, rank, status, preferred_role, start_date, pay_cash) values (v_code, nm, rk, st, pref, sd, pc)
      returning id into eid;
    exception when unique_violation then raise exception 'Mã % vừa có người khác lưu. Tải lại trang rồi xem lại.', v_code; end;$c$);

-- ===== a5b.8 — Xoá nhân viên còn dữ liệu liên quan (khoản thiếu, giao két…): báo tiếng Việt thay câu máy chủ
select pg_temp.va260('app_delete_employee', $c$  delete from public.accounts where employee_id = p_id;
  delete from public.employees where id = p_id;$c$,
  $c$  begin   -- tệp 260
    delete from public.accounts where employee_id = p_id;
    delete from public.employees where id = p_id;
  exception when foreign_key_violation then raise exception 'Người này đã có dữ liệu ca (khoản thiếu tiền, giao két…). Hãy chuyển sang Ngừng làm.'; end;$c$);

-- ===== a9.14 — Xoá cơ sở còn dữ liệu khác (thu chi…): báo tiếng Việt
select pg_temp.va260('app_delete_branch', $c$  delete from public.branches where id = p_id;$c$,
  $c$  begin delete from public.branches where id = p_id;   -- tệp 260
  exception when foreign_key_violation then raise exception 'Cơ sở đã phát sinh dữ liệu; chỉ được chuyển sang Ngừng hoạt động.'; end;$c$);

-- ===== a7.22 — Tài khoản đã khoá không ghi được giờ đăng nhập / đặt mật khẩu dù thẻ phiên còn hạn
select pg_temp.va260('app_touch_login', $c$public.vn_now_text() where auth_user_id = public.app__uid();$c$,
  $c$public.vn_now_text() where auth_user_id = public.app__uid() and coalesce(locked, 0) = 0;   -- tệp 260$c$);
select pg_temp.va260('app_password_changed', $c$password_set_by = id where auth_user_id = public.app__uid();$c$,
  $c$password_set_by = id where auth_user_id = public.app__uid() and coalesce(locked, 0) = 0;   -- tệp 260$c$);

-- ===== a5.30 — Số ô âm
select pg_temp.va260('app__assign', $c$  perform pg_advisory_xact_lock(256, p_emp::int);   -- tệp 256$c$,
  $c$  perform pg_advisory_xact_lock(256, p_emp::int);   -- tệp 256
  if p_slot < 0 then raise exception 'Số ô không hợp lệ.'; end if;   -- tệp 260 (a5.30)$c$);

-- ===== a8b.2 — Nút Xem của thông báo "Khách mượn tiền chưa trả" ra "Đường dẫn không đúng"
select pg_temp.va260('app__loan_tick', $c$'/quan-ly/doi-soat#td-muon'$c$, $c$'/quan-ly/doi-soat' /* tệp 260 */$c$);

-- ===== a8.22 — Sửa đánh giá: không đổi sang tiêu chí của bộ khác
select pg_temp.va260('app_dg_edit', $c$if c.code is null then raise exception 'Chọn tiêu chí.'; end if;$c$,
  $c$if c.code is null then raise exception 'Chọn tiêu chí.'; end if;
  if c.set_code is distinct from (select x.set_code from public.eval_criteria x where x.code = m.criterion) then raise exception 'Tiêu chí này không thuộc bộ tiêu chí của lần đánh giá.'; end if;   -- tệp 260$c$);

-- ===== a9.20 — Nhắc sao lưu: đếm ngày theo giờ Việt Nam
select pg_temp.va260('app__backup_remind', $c$(current_date - left(last, 10)::date)$c$, $c$(public.vn_now()::date - left(last, 10)::date)$c$);

-- ===== a9b.15 / a9b.8 — chỉ mục còn thiếu
create index if not exists ix_shift_debts_mv on public.shift_debts(mv_report, mv_key);
create index if not exists ix_shift_debts_closed_report on public.shift_debts(closed_report_id);
do $ix$
declare r record;
begin
  for r in
    select c.conrelid::regclass t, a.attname col, format('ix_%s_%s', cl.relname, a.attname) nm
      from pg_constraint c join pg_class cl on cl.oid = c.conrelid
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and cl.relnamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
       and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
  loop
    execute format('create index if not exists %I on %s(%I)', left(r.nm, 63), r.t, r.col);
  end loop;
end $ix$;

-- ===== a9b.9 — tệp 77 chưa có trong sổ
insert into public.app_migrations(file) values ('77_quy_trinh_ve_nhu_truoc.sql') on conflict (file) do nothing;

insert into public.app_migrations(file) values ('260_thap_y.sql') on conflict (file) do nothing;
