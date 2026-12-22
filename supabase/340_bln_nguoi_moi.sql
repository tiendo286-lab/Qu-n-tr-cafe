-- 340_bln_nguoi_moi.sql — Người mới: 2 ngày thử việc (anh Tiến chốt 23/12/2026, chọn bằng nút: "2 ngày đi làm đầu tiên" · "Không lương" ·
-- "Chỉ đánh dấu, anh vẫn bấm" · "Chỉ gợi ý khi HRM không có công"). CHỈ ĐỌC — không đổi số, không đổi cách tính; trang Đối soát lương HRM theo ngày
-- dùng để ghi "Người mới — ngày thử việc thứ n/2" và làm nổi nút "Thử việc, không lương" (anh vẫn tự bấm).
-- app_bln_nguoi_moi(tháng) → { "<id người>": ["YYYY-MM-DD" ngày đi làm thứ 1, ngày thứ 2] } cho người:
--   · có ngày đi làm thứ 1 hoặc thứ 2 (mọi phiếu ca web đã hoàn thành — app__gio_ngay, mọi cơ sở) rơi vào tháng đó;
--   · là người mới: ngày đi làm đầu tiên trên web cách ngày tạo người đó trên web không quá 31 ngày (em tự quyết — người cũ tạo từ trước khi
--     web có phiếu ca (01/11/2026) không bị coi là người mới).
--   · không phải người trả tiền mặt (pay_cash — người ngoài, mã NG…).
-- Quyền: như bảng lương theo ngày (app__bc_hrm_can). Chạy lại nhiều lần không sao.

create or replace function public.app_bln_nguoi_moi(p_month text)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare a public.accounts; f text; t text;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem bảng lương theo ngày.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  f := p_month || '-01'; t := to_char((f::date + interval '1 month' - interval '1 day'), 'YYYY-MM-DD');
  return coalesce((
    with g as materialized (select distinct x.employee_id, x.work_date from public.app__gio_ngay('2000-01-01', t) x where x.employee_id is not null),
         d as (select g.employee_id, (array_agg(g.work_date order by g.work_date))[1:2] dd from g group by 1)
    select jsonb_object_agg(d.employee_id::text, to_jsonb(d.dd))
      from d join public.employees e on e.id = d.employee_id
     where d.dd[array_upper(d.dd, 1)] >= f and d.dd[1] <= t
       and not coalesce(e.pay_cash, false)   -- người ngoài / trả tiền mặt (mã NG…) không phải nhân viên thử việc
       and coalesce(e.created_at, '') ~ '^\d{4}-\d{2}-\d{2}'   -- employees.created_at là chữ, giờ Việt Nam ('2026-11-29 21:33:35')
       and d.dd[1]::date - left(e.created_at, 10)::date between -1 and 31), '{}'::jsonb);
end $function$;

revoke all on function public.app_bln_nguoi_moi(text) from public, anon;
grant execute on function public.app_bln_nguoi_moi(text) to authenticated;

insert into public.app_migrations(file) values ('340_bln_nguoi_moi.sql') on conflict (file) do nothing;
