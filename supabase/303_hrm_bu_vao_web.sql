-- 303 — BÙ VÀO WEB TỪ HRM (đợt 2 trang Đối soát lương HRM, anh Tiến chốt 10/12/2026, thiết kế mục 6.1). Chạy lại nhiều lần không sao. Đụng VÙNG KHOÁ 2 (lương).
-- Dòng "HRM có công, web không ghi đi làm": một cú bấm thêm người đó vào nhân sự của đúng ca web (cùng ngày, cơ sở, ca)
--   · đi ĐÚNG đường "+ Thêm người" của Duyệt theo buổi: ca đã Hoàn thành đối soát → app_ca_recon_direct (mục nhan_su), chưa → app_ca_recon_save;
--     rồi phân loại "làm thêm, không thay ai" (thieu_lich, KHÔNG x2, giờ theo giờ thật của người đó) bằng app_cv_approve / app_cv_save_one.
--   · giờ vào – ra theo HRM, ghi chú "Bù từ HRM". Không đụng tiền của ca. Cả lần bù là một giao dịch: lỗi ở bước nào thì không ghi gì.
--   · ca chưa chốt (chưa Hoàn thành phiếu) → không bù. Tháng đã chốt bảng công → cửa chặn tệp 237 / 302 từ chối.
--   · dấu "bù từ HRM" (ai bấm, lúc nào, dòng HRM nào) ở bảng bc_hrm_bu để tô màu ở bảng ngày và để Bỏ bù gỡ đúng người.
--   · Bù / Bỏ bù: Chủ + Quản lý tổng (như duyệt nghỉ / làm thay).

create table if not exists public.bc_hrm_bu (
  report_id bigint not null references public.shift_reports(id) on delete cascade,
  employee_id bigint not null references public.employees(id),
  month text not null, k text not null,
  time_in text, time_out text,
  by_account bigint, at text not null default public.vn_now_text(),
  primary key (report_id, employee_id)
);
create unique index if not exists bc_hrm_bu_mk on public.bc_hrm_bu(month, k);
alter table public.bc_hrm_bu enable row level security;
revoke all on public.bc_hrm_bu from public, anon, authenticated;

-- Phân loại người bù theo đúng cách Duyệt theo buổi làm (luuLyDo): ca trước đó đã duyệt / không cần duyệt → duyệt lại với các dòng cũ + dòng mới;
--   còn lại → lưu riêng dòng mới (ca vẫn chờ duyệt như trước). Bỏ bù: gỡ đúng dòng của người đó.
create or replace function public.app__bc_hrm_bu_cv(p_rid bigint, p_st0 text, p_them jsonb, p_bo bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare its jsonb; v public.shift_cover_reviews;
begin
  if p_bo is not null then   -- Bỏ bù: gỡ đúng dòng "làm thêm" của người đó (không có hàm bỏ riêng một dòng); các dòng khác giữ nguyên, khỏi duyệt lại
    perform public.app__luong_chan(q.work_date) from public.shift_reports q where q.id = p_rid;
    delete from public.shift_covers c where c.report_id = p_rid and c.absent_id is null and c.helper_id = p_bo and c.reason = 'thieu_lich';
    return;
  end if;
  -- như web: người mới không phải "người hỗ trợ cần phân loại" (vd đã nằm trong lịch) thì không ghi dòng nào
  if not exists (select 1 from public.app__cv_people(p_rid) x where x.kind = 'ho_tro' and x.employee_id = (p_them ->> 'helper_id')::bigint) then return; end if;
  if p_st0 in ('da_duyet', 'khong_can') then
    select * into v from public.shift_cover_reviews where report_id = p_rid;
    select coalesce(jsonb_agg(jsonb_build_object('absent_id', c.absent_id, 'reason', c.reason, 'helper_id', c.helper_id, 'helper_name', c.helper_name, 'hours', c.hours, 'x2', c.x2, 'note', c.note) order by c.id), '[]'::jsonb)
      into its from public.shift_covers c where c.report_id = p_rid;
    perform public.app_cv_approve(p_rid, its || jsonb_build_array(p_them), case when v.ok_note is not null and v.ok_note not like 'Đổi ca%' then v.ok_note else '' end);
  else
    perform public.app_cv_save_one(p_rid, p_them);
  end if;
end $$;

-- Lưu nhân sự mới của ca bằng đúng đường web (saveStaff trong sua_nhan_su.js)
create or replace function public.app__bc_hrm_bu_ns(r public.shift_reports, p_staff jsonb, p_why text) returns void language plpgsql security definer set search_path to 'public' as $$
declare had boolean;
begin
  if r.recon_status = 'hoan_thanh' then
    perform public.app_ca_recon_direct(r.id, jsonb_build_object('staff', p_staff), p_why, array['nhan_su']);
  else
    had := exists (select 1 from public.shift_report_checks c where c.report_id = r.id and c.item = 'nhan_su');
    if had then perform public.app_ca_check(r.id, 'nhan_su', false); end if;
    perform public.app_ca_recon_save(r.id, jsonb_build_object('staff', p_staff), p_why);
    if had then begin perform public.app_ca_check(r.id, 'nhan_su', true); exception when others then null; end; end if;   -- như web: duyệt lại không được thì để duyệt tay
  end if;
end $$;

create or replace function public.app_bc_hrm_bu(p_month text, p_k text, p_emp bigint, p_date text, p_cs text, p_shift text, p_in text, p_out text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; r public.shift_reports; e public.employees; st0 text; ds jsonb; tin2 text; tin text := nullif(btrim(coalesce(p_in, '')), ''); tout text := nullif(btrim(coalesce(p_out, '')), '');
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() or not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng bù ca từ HRM.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ.'; end if;
  if coalesce(p_date, '') !~ '^\d{4}-\d{2}-\d{2}$' or left(p_date, 7) <> p_month then raise exception 'Ngày không thuộc tháng đang đối soát.'; end if;
  if coalesce(p_k, '') !~ ('^lc:' || coalesce(p_emp, 0) || ':' || replace(p_date, '-', '') || ':[0-9]{1,6}$') then raise exception 'Dòng HRM không hợp lệ — tải lại trang.'; end if;
  if tin is null or tout is null or tin !~ '^\d{1,2}:\d{2}$' or tout !~ '^\d{1,2}:\d{2}$' then raise exception 'HRM thiếu giờ vào / ra của ca này — sửa trên HRM rồi tải lại file.'; end if;
  select * into e from public.employees where id = p_emp;
  if e.id is null then raise exception 'Không thấy nhân viên.'; end if;
  perform public.app__luong_chan(p_date);
  select q.* into r from public.shift_reports q join public.branches b on b.id = q.branch_id
   where q.work_date = p_date and q.shift = p_shift and coalesce(b.display_code, b.code) = p_cs order by q.id limit 1;
  if r.id is null or r.status <> 'hoan_thanh' then raise exception 'Ca % % ngày % trên web chưa chốt — chốt ca trước rồi mới bù.', coalesce(p_shift, ''), coalesce(p_cs, ''), to_char(p_date::date, 'DD/MM'); end if;
  if exists (select 1 from public.bc_hrm_bu u where u.month = p_month and u.k = p_k) then raise exception 'Dòng này đã bù rồi — tải lại trang.'; end if;
  ds := public.app__ca_staff(r.id);
  if exists (select 1 from jsonb_array_elements(ds) s where (s ->> 'employee_id')::bigint = p_emp) then
    raise exception '% đã có trong nhân sự ca này (có thể đang ghi nghỉ) — sửa ở Duyệt theo buổi.', e.code || ' – ' || e.name; end if;
  select coalesce(b.display_code, b.code) into tin2 from public.shift_reports q join public.branches b on b.id = q.branch_id, jsonb_array_elements(public.app__ca_staff(q.id)) s
   where q.work_date = p_date and q.shift = p_shift and q.id <> r.id and (s ->> 'employee_id')::bigint = p_emp and not coalesce((s ->> 'worked')::boolean, true) limit 1;
  if tin2 is not null then raise exception '% đang ghi NGHỈ ở % cùng ca này — dùng "Đổi cơ sở" ở Duyệt theo buổi (bù sẽ vừa tính đi làm vừa tính nghỉ).', e.code || ' – ' || e.name, tin2; end if;
  st0 := public.app__cv_state(r.id);
  perform public.app__bc_hrm_bu_ns(r, ds || jsonb_build_array(jsonb_build_object('employee_id', p_emp, 'source', 'ho_tro', 'role', null, 'worked', true,
    'time_in', tin, 'time_out', tout, 'absent_reason', null, 'note', 'Bù từ HRM', 'cash_paid', null)), 'Bù từ HRM');
  perform public.app__bc_hrm_bu_cv(r.id, st0, jsonb_build_object('absent_id', null, 'reason', 'thieu_lich', 'helper_id', p_emp, 'helper_name', null, 'hours', null, 'x2', false, 'note', 'Bù từ HRM'), null);
  insert into public.bc_hrm_bu(report_id, employee_id, month, k, time_in, time_out, by_account) values (r.id, p_emp, p_month, p_k, tin, tout, a.id);
  perform public.app_log('hrm_bu', 'report=' || r.id || ' nv=' || p_emp || ' ' || tin || '-' || tout);
  return jsonb_build_object('report_id', r.id, 'trang', public.app__cv_state(r.id));
end $$;

create or replace function public.app_bc_hrm_bo_bu(p_month text, p_k text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a public.accounts; u public.bc_hrm_bu; r public.shift_reports; st0 text; ds jsonb;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() or not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng bỏ bù.'; end if;
  select * into u from public.bc_hrm_bu where month = p_month and k = p_k;
  if u.report_id is null then raise exception 'Không thấy dòng đã bù — tải lại trang.'; end if;
  select * into r from public.shift_reports where id = u.report_id;
  perform public.app__luong_chan(r.work_date);
  ds := public.app__ca_staff(r.id);
  if exists (select 1 from jsonb_array_elements(ds) s where (s ->> 'employee_id')::bigint = u.employee_id) then
    st0 := public.app__cv_state(r.id);
    perform public.app__bc_hrm_bu_ns(r, coalesce((select jsonb_agg(s) from jsonb_array_elements(ds) s where (s ->> 'employee_id')::bigint <> u.employee_id), '[]'::jsonb), 'Bỏ bù từ HRM');
    perform public.app__bc_hrm_bu_cv(r.id, st0, null, u.employee_id);
  end if;   -- người đã bị bỏ khỏi ca bằng đường khác: chỉ xoá dấu
  delete from public.bc_hrm_bu where report_id = u.report_id and employee_id = u.employee_id;
  perform public.app_log('hrm_bo_bu', 'report=' || r.id || ' nv=' || u.employee_id);
  return jsonb_build_object('report_id', r.id);
end $$;

create or replace function public.app_bc_hrm_bu_ds(p_month text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  return jsonb_build_object('can', public.app__cv_approve_can(), 'ds', coalesce((select jsonb_agg(jsonb_build_object('k', u.k, 'r', u.report_id, 'e', u.employee_id, 'd', q.work_date, 'ca', q.shift, 'cs', coalesce(b.display_code, b.code),
            'in', u.time_in, 'out', u.time_out, 'boi', public.app__acc_name(u.by_account), 'luc', u.at,
            'con', exists (select 1 from jsonb_array_elements(public.app__ca_staff(u.report_id)) s where (s ->> 'employee_id')::bigint = u.employee_id))
          order by q.work_date, u.report_id, u.employee_id)
     from public.bc_hrm_bu u join public.shift_reports q on q.id = u.report_id join public.branches b on b.id = q.branch_id where u.month = p_month), '[]'::jsonb));   -- can = được bấm Bù / Bỏ bù (Chủ / Quản lý tổng)
end $$;

revoke all on function public.app__bc_hrm_bu_cv(bigint, text, jsonb, bigint), public.app__bc_hrm_bu_ns(public.shift_reports, jsonb, text) from public, anon, authenticated;
revoke all on function public.app_bc_hrm_bu(text, text, bigint, text, text, text, text, text), public.app_bc_hrm_bo_bu(text, text), public.app_bc_hrm_bu_ds(text) from public, anon;
grant execute on function public.app_bc_hrm_bu(text, text, bigint, text, text, text, text, text), public.app_bc_hrm_bo_bu(text, text), public.app_bc_hrm_bu_ds(text) to authenticated;

insert into public.app_migrations(file) values ('303_hrm_bu_vao_web.sql') on conflict (file) do nothing;
