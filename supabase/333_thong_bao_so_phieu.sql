-- 333 — Rà soát giao hàng, việc nhỏ (anh Tiến 22/12/2026 "ok làm luôn 3 việc nhỏ đi"): thông báo nhân viên báo nhận hàng (app_gh_receive)
-- của phiếu chưa có số hoá đơn trước đây ghi "Đã nhận hàng  · LHP" (trống số phiếu) → nay ghi "Đã nhận hàng không hoá đơn 22/12 · LHP".
-- Chỉ đổi chữ thông báo — không đổi dữ liệu, tiền, quyền. Sửa thẳng thân hàm đang chạy (thay đúng một đoạn chữ, giữ nguyên quyền gọi)
-- để không chép lại cả hàm. Chạy lại nhiều lần không sao (đã sửa thì bỏ qua; không tìm thấy đúng 1 chỗ thì báo lỗi, không sửa gì).
do $$
declare d text; n int;
  cu text := $a$'Đã nhận hàng ' end || coalesce(i.doc_no, '')$a$;
  moi text := $a$'Đã nhận hàng ' end || coalesce(nullif(i.doc_no, ''), 'không hoá đơn' || coalesce(' ' || to_char(nullif(i.work_date, '')::date, 'DD/MM'), '')) /*tệp 333*/$a$;
begin
  d := pg_get_functiondef('public.app_gh_receive(bigint, jsonb, text, text)'::regprocedure);
  if position('/*tệp 333*/' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, cu, ''))) / length(cu);
  if n <> 1 then raise exception 'tệp 333: tìm thấy % chỗ cần sửa trong app_gh_receive (phải đúng 1) — không sửa gì', n; end if;
  execute replace(d, cu, moi);
end $$;

insert into public.app_migrations(file) values ('333_thong_bao_so_phieu.sql') on conflict (file) do nothing;
