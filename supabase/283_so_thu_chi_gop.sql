-- 283 · Sổ thu chi gộp 3 tab Tổng · Thu · Chi (anh Tiến duyệt thiết kế 04/12/2026, tai_lieu/superpowers/specs/2026-12-04-so-thu-chi-gop-design.md §6).
-- CHỈ THÊM 2 TRƯỜNG ĐỌC vào kết quả app_stc_month — không đổi quyền, không đổi cách tính, không đổi hàm ghi:
--   chot_tien = { by, at } nếu tháng của quán đã Chốt tiền (fin_money_closes), null nếu chưa → web hiện dòng báo khoá ở đầu trang.
--   ct_can    = người đang xem có được giao quán này ở Chốt tháng không (app__fin_can) → nút "Chọn mục ›" dẫn sang Chốt tháng › Khoản không tính.
-- Vá bằng thay chữ trên định nghĩa đang chạy (như tệp 282): đã có thì bỏ qua; không thấy đoạn gốc thì báo lỗi, không đoán. Chạy lại nhiều lần không sao.
create or replace function pg_temp.va283(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception '283: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '283: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

select pg_temp.va283('public.app_stc_month(bigint,text)'::regprocedure,
  $c$'owner', a.system_role = 'chu',$c$,
  $c$'owner', a.system_role = 'chu',
    'chot_tien', (select jsonb_build_object('by', public.app__acc_name(c.by_account), 'at', c.at) from public.fin_money_closes c where c.branch_id = p_branch and c.month = p_month),   -- 283
    'ct_can', coalesce(public.app__fin_can(p_branch), false),$c$,
  $c$'chot_tien', (select$c$);

insert into public.app_migrations(file) values ('283_so_thu_chi_gop.sql') on conflict (file) do nothing;
