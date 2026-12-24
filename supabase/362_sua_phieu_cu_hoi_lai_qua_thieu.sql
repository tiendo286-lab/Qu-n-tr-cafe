-- Tệp 362 — Sửa phiếu chi chuyển khoản CŨ thành "Chuyển về quỹ": số lớn hơn phần chuyển khoản còn thiếu thì HỎI LẠI như lúc làm phiếu mới
--  (anh Tiến chọn 24/12/2026: "Có, hỏi lại cho giống"). VÙNG KHOÁ 1 — đã báo anh trước khi sửa.
-- Trước: làm phiếu MỚI số lớn hơn phần thiếu thì web hỏi lại (tệp 308); SỬA phiếu cũ thành Chuyển về quỹ thì không hỏi — vì phần thiếu
--  phải tính SAU khi gỡ phiếu cũ, web không tự tính được.
-- Sau: app_ca_bank_out_doi, loại 'quy', sau khi gỡ phiếu cũ tính phần thiếu (đúng công thức của app_ca_ve_quy_save); số phiếu lớn hơn
--  mà chưa có p.qua_thieu_ok = true → dừng (cả lệnh hoàn tác, phiếu cũ còn nguyên) với mã [hoi_qua_thieu:<phần thiếu>:<thiếu theo ngân hàng>];
--  web hỏi lại, người dùng đồng ý thì gửi lại kèm qua_thieu_ok. KHÔNG đổi cách tính tiền của ca / tồn quỹ, không đổi quyền.
-- Chạy lại nhiều lần không sao (có dấu hoi_qua_thieu_362).
do $d362$ declare d text; n int;
  a1 text := $v$cat bigint := case when (p ->> 'category_id') ~ '^[0-9]+$' then (p ->> 'category_id')::bigint end; kp bigint; ten text; nid text;$v$;
  a2 text := $v$  -- 2) ghi lại đúng loại — lỗi thì cả lệnh hoàn tác, phiếu cũ còn nguyên$v$;
begin
  d := pg_get_functiondef('public.app_ca_bank_out_doi(bigint,jsonb,text)'::regprocedure);
  if position('hoi_qua_thieu_362' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a1, ''))) / length(a1);
  if n <> 1 then raise exception '362: app_ca_bank_out_doi đổi khác dự kiến (khai báo: % chỗ)', n; end if;
  n := (length(d) - length(replace(d, a2, ''))) / length(a2);
  if n <> 1 then raise exception '362: app_ca_bank_out_doi đổi khác dự kiến (bước 2: % chỗ)', n; end if;
  d := replace(d, a1, a1 || $v$
        r2 public.shift_reports; con bigint; thieu bigint; cap bigint;$v$);
  d := replace(d, a2, $v$  -- hoi_qua_thieu_362 (anh Tiến 24/12): số phiếu lớn hơn phần thiếu (tính sau khi gỡ phiếu cũ, cùng công thức app_ca_ve_quy_save) → dừng để web hỏi lại
  if k = 'quy' and coalesce(p ->> 'qua_thieu_ok', '') <> 'true' then
    select * into r2 from public.shift_reports where id = o.report_id;
    con := (public.app__ca_ck_am(r2) ->> 'con')::bigint;
    thieu := coalesce((select greatest(-(q.x ->> 'ck_left')::bigint, 0) from (select public.app__ca_money(o.report_id) x) q
                        where coalesce((q.x ->> 'bank_ok')::boolean, false)), 0);
    cap := greatest(-con, thieu);
    if cap > 0 and amt > cap then
      raise exception 'Số tiền phiếu (%) lớn hơn phần chuyển khoản còn thiếu của ca (%). Tải lại trang rồi lưu lại để xác nhận. [hoi_qua_thieu:%:%]',
        public.app__vnd(amt), public.app__vnd(cap), cap, thieu;
    end if;
  end if;
$v$ || a2);
  execute d;
end $d362$;

insert into public.app_migrations(file) values ('362_sua_phieu_cu_hoi_lai_qua_thieu.sql') on conflict (file) do nothing;
