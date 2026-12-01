-- Tệp 252 (anh Tiến 01/12/2026: "sửa"; VÙNG KHOÁ tiền đối soát): mục Tiền mặt / Chuyển khoản web tự duyệt "khớp" rồi quản lý thêm / sửa / xoá khoản
-- nên lệch quá 5.000đ. Trước đây Hoàn thành / Xác nhận báo "đã KHOÁ, Chủ mở khoá ở Đèn đối soát" mà nút đó không còn → ca kẹt.
-- Nay web tự bỏ dấu khớp cũ (có nhật ký) rồi ghi lại số lệch thật. Không đổi quyền, cách tính tiền, khoá tháng; mục đã xử lý lệch vẫn giữ.
-- Vá trên bản đang chạy (thay chuỗi) để không đè sửa đổi của phiên khác.

create or replace function public.app__ca_bo_dau_tu_duyet(p_report bigint, p_item text, p_left bigint)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare cu text := coalesce(current_setting('app.ca_auto', true), '');
begin
  if p_item is null or not (p_item in ('tien_mat', 'chuyen_khoan')) or abs(coalesce(p_left, 0)) <= 5000 then return; end if;
  if not exists (select 1 from public.shift_report_checks where report_id = p_report and item = p_item and auto = 1) then return; end if;
  perform set_config('app.ca_auto', '1', true);
  delete from public.shift_report_results where report_id = p_report and item = p_item;
  delete from public.shift_report_checks where report_id = p_report and item = p_item;
  perform set_config('app.ca_auto', cu, true);
  insert into public.shift_recon_log(report_id, action, field, reason, by_account)
  values (p_report, 'tu_bo_khoa', p_item, 'Web bỏ dấu tự đối soát: ' || public.app__ca_item_label(p_item) || ' nay lệch '
          || public.app__vnd(abs(p_left)) || case when p_left < 0 then ' (thiếu)' else ' (thừa)' end || ' → ghi lại theo số mới', (public.app_account()).id);
end $f$;
revoke all on function public.app__ca_bo_dau_tu_duyet(bigint, text, bigint) from public, anon, authenticated;

do $v$
declare d text; m text; goi constant text := 'perform public.app__ca_bo_dau_tu_duyet(p_report, it, v);   -- tệp 252';
begin
  -- Xác nhận
  d := pg_get_functiondef('public.app_stc_ds_close(bigint)'::regprocedure);
  if position('app__ca_bo_dau_tu_duyet' in d) = 0 then
    m := '    if res = ''thieu'' and exists (select 1 from public.app__gap_rows(';
    if (length(d) - length(replace(d, m, ''))) / length(m) <> 1 then raise exception 'Tệp 252: app_stc_ds_close đã khác, không vá được.'; end if;
    execute replace(d, m, '    ' || goi || E'\n' || m);
  end if;
  -- Hoàn thành (đã đủ 4 mục tiền từ trước): bỏ dòng "mục tự duyệt thì bỏ qua"
  d := pg_get_functiondef('public.app_ds2_finish(bigint,text[],text[])'::regprocedure);
  if position('app__ca_bo_dau_tu_duyet' in d) = 0 then
    m := '      continue when exists (select 1 from public.shift_report_checks c where c.report_id = p_report and c.item = it and c.auto = 1);' || E'\n';
    if (length(d) - length(replace(d, m, ''))) / length(m) <> 1 then raise exception 'Tệp 252: app_ds2_finish đã khác (1), không vá được.'; end if;
    d := replace(d, m, '');
    m := '      perform public.app_ca_result_set(p_report, it, res, ';
    if (length(d) - length(replace(d, m, ''))) / length(m) <> 1 then raise exception 'Tệp 252: app_ds2_finish đã khác (2), không vá được.'; end if;
    execute replace(d, m, '      ' || goi || E'\n' || m);
  end if;
end $v$;

insert into public.app_migrations(file) values ('252_mo_khoa_khi_lech.sql') on conflict (file) do nothing;
