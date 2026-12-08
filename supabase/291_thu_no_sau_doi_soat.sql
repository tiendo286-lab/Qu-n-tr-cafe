-- 291 · Thu nợ sau khi ca đã đối soát (anh Tiến 08/12/2026: "làm luôn phần thu nợ sau đối soát") — VÙNG KHOÁ 1, đã báo anh trong chat.
-- Nhân viên thu tiền nợ của ca trước nhưng ghi thành KHOẢN THU trong ca (vd "tt bàn 6 ca chiều"), nên khoản nợ vẫn còn mở.
-- Thêm thao tác 'mv_thu_no' vào app_fin_ca_sua (Chốt tháng, sửa thẳng ca đã Hoàn thành đối soát): trong CÙNG một lần lưu
--   bỏ khoản thu đó khỏi ca + ghi khách trả nợ trong ca cùng số, cùng hình thức (tiền mặt / chuyển khoản).
-- Tiền mặt / chuyển khoản phải có của ca không đổi (bớt khoản thu, thêm thu nợ đúng bằng nhau) → sửa thẳng, không mở lại ca.
-- Giống thao tác 'mv_no' (khoản chi → nợ, tệp 281). Khách trả ít hơn số nợ: phần còn lại thành khoản nợ riêng (như thu nợ thường).
-- Chạy lại nhiều lần không sao (vá tại chỗ có dấu "tệp 291").

create or replace function pg_temp.va291(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '291: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '291: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- 1. nhận thêm thao tác mv_thu_no
select pg_temp.va291('public.app_fin_ca_sua(bigint, text, jsonb, text, boolean)'::regprocedure,
$a$'thu_no', 'bo_thu_no', 'ck_doi', 'ck_xoa', 'bo_no_cu') then$a$,
$a$'thu_no', 'bo_thu_no', 'ck_doi', 'ck_xoa', 'bo_no_cu', 'mv_thu_no' /* tệp 291 */) then$a$, 'tệp 291 */');

-- 2. làm việc: bỏ khoản thu + thu nợ trong ca, cùng số, cùng hình thức
select pg_temp.va291('public.app_fin_ca_sua(bigint, text, jsonb, text, boolean)'::regprocedure,
$a$elsif op = 'mv_lc' then$a$,
$a$elsif op = 'mv_thu_no' then   -- tệp 291: khoản thu của ca thật ra là khách trả nợ → bỏ khoản thu, ghi thu nợ trong ca cùng số, cùng hình thức
       select * into mo from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x where x.report_id = r.id and x.mkey = mk;
       if mo.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.'; end if;
       if mo.auto is not null then raise exception 'Khoản tự động (luân chuyển / khách mượn) không đổi thành thu nợ được.'; end if;
       if coalesce(mo.amount, 0) <= 0 then raise exception 'Chỉ khoản THU mới đổi thành thu nợ được.'; end if;
       if did is null then raise exception 'Chọn khoản nợ khách trả.'; end if;
       perform public.app_stc_move_save(r.id, mk, '{"delete": true}'::jsonb, 'Đổi khoản thu thành thu nợ: ' || coalesce(why, 'xem trước'));
       perform public.app_ca_recon_debt_collect(r.id, did, case when mo.pay = 'chuyen_khoan' then 'chuyen_khoan' else 'tien_mat' end, mo.amount,
                 'Đổi khoản thu "' || coalesce(mo.note, '') || '" thành thu nợ: ' || coalesce(why, 'xem trước'));
     elsif op = 'mv_lc' then$a$, 'tệp 291: khoản thu của ca');

insert into public.app_migrations(file) values ('291_thu_no_sau_doi_soat.sql') on conflict (file) do nothing;
