-- 226 (chạy thật 30/11 08:10 dưới tên 223, đổi số vì phiên Hàng hoá đã lấy 223–225; dấu vá trong hàm vẫn ghi "tệp 223"): Chủ / Quản lý tổng sửa nhân sự + phân loại, duyệt nghỉ & làm thay của ca ĐÃ hoàn thành đối soát, ca vẫn Hoàn thành
--      (anh Tiến 30/11/2026: "quản lý tổng và chủ sửa được nhân viên ở tab này, toàn bộ nhân viên kể cả là đã đối soát";
--       chọn "Sửa thẳng, ca vẫn Hoàn thành" và "Cho phân loại + duyệt luôn trong bảng"). Đã báo anh trước khi sửa (vùng khoá đối soát).
-- Nhân sự: web dùng đường Sửa thẳng sẵn có (app_ca_recon_direct, mục 'nhan_su') — tệp này KHÔNG đổi hàm đó.
-- Tệp này chỉ nới khoá "Phiếu đã HOÀN THÀNH ĐỐI SOÁT" ở phần NGHỈ & LÀM THAY cho người duyệt được (app__cv_approve_can = Chủ / Quản lý tổng):
--   (1) app_cv_save, app_cv_save_one, app_cv_approve: Chủ / Quản lý tổng phân loại / duyệt được ca đã hoàn thành đối soát (người khác vẫn bị chặn như cũ).
--   (2) app_cv_todo + app__duyet_counts: ca đã hoàn thành đối soát mà nghỉ & làm thay còn chờ (vd vừa sửa nhân sự phát sinh người nghỉ) cũng hiện trong danh sách chờ.
--       29/11 trên máy chủ thật: 0 ca đã đối soát còn chờ (35 đã duyệt, 150 không cần) → không có ca cũ nào dồn vào.
-- Không đổi: cách tính x2 / trừ giờ / phạt, phần tiền của ca, khoá tháng (app__fin_locked, app__cv_open), quyền ai duyệt.
-- Vá bằng thay chuỗi trên bản đang chạy. Chạy lại nhiều lần không sao.

do $$
declare d text; i int; n int;
  fn  constant text[] := array['public.app_cv_approve(bigint, jsonb, text)', 'public.app_cv_save(bigint, jsonb)', 'public.app_cv_save_one(bigint, jsonb)', 'public.app_cv_todo()'];
  cu  constant text[] := array[
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled then raise exception$q$,
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled then raise exception$q$,
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled then raise exception$q$,
    $q$(r.recon_status <> 'hoan_thanh' or r.self_reconciled)$q$];
  moi constant text[] := array[
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception$q$,
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception$q$,
    $q$if r.recon_status = 'hoan_thanh' and not r.self_reconciled and not public.app__cv_approve_can() /* tệp 223 */ then raise exception$q$,
    $q$(true /* tệp 223: cả ca đã hoàn thành đối soát — lọc theo trạng thái nghỉ & làm thay ở dưới */)$q$];
begin
  for i in 1 .. 4 loop
    d := pg_get_functiondef(fn[i]::regprocedure);
    if position('tệp 223' in d) > 0 then
      raise notice '223: % đã vá — bỏ qua', fn[i];
    elsif position(cu[i] in d) = 0 then
      raise exception '223: không thấy câu cần vá trong % — dừng, xem lại bản đang chạy', fn[i];
    else
      n := (length(d) - length(replace(d, cu[i], ''))) / length(cu[i]);
      if n <> 1 then raise exception '223: câu cần vá xuất hiện % lần trong % — dừng', n, fn[i]; end if;
      execute replace(d, cu[i], moi[i]);
    end if;
  end loop;
end $$;

-- (2) số đếm của mục Yêu cầu duyệt: cùng tập ca với app_cv_todo (bỏ điều kiện "chưa hoàn thành đối soát")
create or replace function public.app__duyet_counts(p_chu boolean) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'nghi', (select count(*) from public.shift_reports r
              where r.status = 'hoan_thanh'
                and r.work_date >= to_char(public.vn_now()::date - 60, 'YYYY-MM-DD')
                and public.app__cv_state(r.id) in ('chua_phan_loai', 'lech', 'cho_duyet')),
    'phat', case when p_chu then (select count(*) from public.pc_penalties p where p.status = 'cho') end,
    'fabi', case when p_chu then (select count(*) from public.stc_fix_requests q where q.status = 'cho') end,
    'qc',   case when p_chu then (select count(*) from public.stc_gap_requests q where q.status = 'cho_duyet') end,
    'rut',  case when p_chu then (select count(*) from public.fund_withdrawals w where coalesce(w.status, '') <> 'da_nhan') end,
    'treo', case when p_chu then (select count(*) from public.stc_treo t join public.shift_reports o on o.id = t.report_id
                                   where t.status = 'mo' and t.kind = 'tien' and public.vn_now()::date - o.work_date::date > 3) end,
    'ghep', (select count(*) from public.gap_matches m where m.status = 'cho_duyet'),
    'kn',   (select count(*) from public.shift_covers c where c.resolved_at is null and (c.complaint_absent is not null or c.complaint_helper is not null))))
$$;
revoke all on function public.app__duyet_counts(boolean) from public, anon, authenticated;

update public.app_migrations set file = '226_x2_ca_da_doi_soat.sql' where file = '223_x2_ca_da_doi_soat.sql'
  and not exists (select 1 from public.app_migrations where file = '226_x2_ca_da_doi_soat.sql');
insert into public.app_migrations(file) values ('226_x2_ca_da_doi_soat.sql') on conflict (file) do nothing;
