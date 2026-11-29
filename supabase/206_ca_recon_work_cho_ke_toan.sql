-- =====================================================================
-- TỆP 206: Đọc danh sách NGƯỜI LÀM theo bản đối soát khi ca đang CHỜ KẾ TOÁN (anh Tiến chốt 29/11/2026).
-- Lỗi: ca chờ kế toán thì app_ca_recon từ chối (app__ca_recon_require_ready) nên trang đối soát ca hiện người làm theo PHIẾU GỐC,
-- nhưng app_ca_recon_save vẫn lưu được → lần sửa sau gửi lại danh sách gốc, đè mất lần sửa trước.
-- Sửa: thêm hàm CHỈ ĐỌC app_ca_recon_work — trả đúng mục staff của bản đối soát (nếu đã có), KHÔNG đòi kế toán xong,
-- KHÔNG trả số tiền, KHÔNG tạo / sửa bản đối soát, không tự đối soát. Quyền như app_ca_recon: quyền Đối soát.
-- Không đổi app_ca_recon / app_ca_recon_save / luật "chờ kế toán xong mới kiểm tra tiền". Chạy lại nhiều lần không sao.
-- =====================================================================

create or replace function public.app_ca_recon_work(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; r public.shift_reports; st jsonb; names jsonb;
begin
  a := public.app__need('doi_soat');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu.'; end if;
  if r.status <> 'hoan_thanh' then raise exception 'Nhân viên chưa hoàn thành phiếu này nên chưa có bản đối soát.'; end if;
  select data -> 'staff' into st from public.shift_report_recon where report_id = p_id;
  if st is null or jsonb_typeof(st) <> 'array' then
    return jsonb_build_object('has', false);   -- chưa ai sửa bản đối soát: trang dùng phiếu gốc như cũ
  end if;
  select coalesce(jsonb_object_agg(e.id::text, jsonb_build_object('code', e.code, 'name', e.name, 'rank', e.rank, 'pay_cash', e.pay_cash)), '{}') into names
    from public.employees e
   where e.id in (select (x ->> 'employee_id')::bigint from jsonb_array_elements(st) x);
  return jsonb_build_object('has', true, 'staff', st, 'employees', names);
end $$;

revoke execute on function public.app_ca_recon_work(bigint) from public, anon;
grant execute on function public.app_ca_recon_work(bigint) to authenticated;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('206_ca_recon_work_cho_ke_toan.sql') on conflict (file) do nothing;
