-- 290 · Bỏ hẳn "Không tính" ở khoản thu chi của phiếu ca (anh Tiến chốt 08/12/2026, trả lời bằng nút bấm).
-- Mỗi khoản ghi trong ca thuộc đúng 1 loại: thu doanh · thu khác · thu nợ · thu luân chuyển · chi quán · chi nợ · chi luân chuyển.
--   * Luân chuyển (phiếu Luân chuyển TM – CK, có exchange_key) và nợ (Khách mượn, Thành nợ, Cho kho tổng mượn) vẫn do web tự đánh dấu
--     là không tính lãi như cũ — KHÔNG đổi.
--   * Bỏ lựa chọn tay "Không tính" (tệp 240): máy chủ từ chối; khoản thu chưa chọn nhóm KHÔNG còn mặc định "Không tính" mà là
--     khoản thu chưa xếp nhóm (phải chọn: Thu khác / Giải trình lệch).
--   * Thêm nhóm "Giải trình lệch" (khoản treo) cho thu và chi: tính vào thu quán / chi quán.
--   * Chuyển khoản cũ: tiền bo / tiền thừa khách để lại → Thu khác (anh chốt); các khoản còn lại đang "Không tính" chọn tay
--     → về "chưa chọn nhóm" để quản lý chọn lại (chọn nhóm, hoặc Thành nợ / Luân chuyển).
-- Chạy lại nhiều lần không sao (vá tại chỗ có dấu "290", dữ liệu chỉ đổi khoản còn khớp điều kiện).

-- ===== 1. Nhóm "Giải trình lệch" =====
insert into public.fin_categories(kind, name, sort_order, active, type_id, sys_key)
select 'thu', 'Giải trình lệch', 50, 1, (select t.id from public.fin_cat_types t where t.kind = 'thu' and t.name = 'Thu khác' limit 1), 'treo_thu'
 where not exists (select 1 from public.fin_categories c where c.sys_key = 'treo_thu' or (c.kind = 'thu' and lower(c.name) = lower('Giải trình lệch')));
insert into public.fin_categories(kind, name, sort_order, active, type_id, sys_key)
select 'chi', 'Giải trình lệch', 50, 1, (select t.id from public.fin_cat_types t where t.kind = 'chi' and t.name = 'Chi phí khác' limit 1), 'treo_chi'
 where not exists (select 1 from public.fin_categories c where c.sys_key = 'treo_chi' or (c.kind = 'chi' and lower(c.name) = lower('Giải trình lệch')));

-- ===== 2. Vá tại chỗ các hàm đang chạy =====
create or replace function pg_temp.va290(p_fn regprocedure, p_cu text, p_moi text, p_dau text) returns void language plpgsql as $va$
declare d text := pg_get_functiondef(p_fn);
begin
  if position(p_dau in d) > 0 then return; end if;
  if position(p_cu in d) = 0 then raise exception '290: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 90); end if;
  if length(d) - length(replace(d, p_cu, '')) <> length(p_cu) then raise exception '290: đoạn cần vá xuất hiện nhiều lần trong %: %', p_fn, left(p_cu, 90); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- 2a. Khoản thu chưa chọn nhóm: bỏ mặc định "Không tính" (trước: số dương chưa chọn = Không tính)
select pg_temp.va290('public.app__fin_calc(bigint, text)'::regprocedure,
$a$coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1$a$,
$a$coalesce(fc.excluded, 0 /* 290: bỏ mặc định Không tính */) = 1$a$, '/* 290');
select pg_temp.va290('public.app_ds_todo(bigint)'::regprocedure,
$a$coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1$a$,
$a$coalesce(fc.excluded, 0 /* 290: bỏ mặc định Không tính */) = 1$a$, '/* 290');
select pg_temp.va290('public.app_tc_list(bigint, text, text)'::regprocedure,
$a$coalesce(fc.excluded, case when m.amount > 0 then 1 else 0 end) = 1$a$,
$a$coalesce(fc.excluded, 0 /* 290: bỏ mặc định Không tính */) = 1$a$, '/* 290');
select pg_temp.va290('public.app_stc_month(bigint, text)'::regprocedure,
$a$coalesce(mv.auto, '') = 'muon' or coalesce(fc.excluded, case when mv.amt > 0 then 1 else 0 end) = 1$a$,
$a$coalesce(mv.auto, '') in ('muon', 'doi_tien') or coalesce(fc.excluded, 0 /* 290: bỏ mặc định Không tính */) = 1$a$, '/* 290');

-- 2b. Việc "Xếp hạng mục" (Chốt tiền): liệt kê cả khoản THU chưa nhóm (trước chỉ khoản chi)
select pg_temp.va290('public.app__tien_dk(bigint, text)'::regprocedure,
$a$(coalesce(fc.checked, 0) = 0 or (m.amount < 0 and fc.category_id is null and coalesce(fc.excluded, 0) = 0))$a$,
$a$(coalesce(fc.checked, 0) = 0 or (fc.category_id is null and coalesce(fc.excluded, 0) = 0 /* 290: cả khoản thu */))$a$, '/* 290');

-- 2c. Máy chủ từ chối chọn tay "Không tính" (Sổ thu chi, Chốt ca, Chốt tháng, đổi nhóm hàng loạt)
create or replace function public.app__bo_khong_tinh_msg() returns text language sql immutable as $f$
  select 'Không còn chọn "Không tính" (anh Tiến bỏ 08/12/2026). Khoản thu: chọn Thu khác hoặc Giải trình lệch; khoản chi: chọn nhóm chi (hoặc Giải trình lệch). Tiền chỉ đổi chỗ thì bấm Luân chuyển TM – CK; cho mượn thì bấm Thành nợ.'::text
$f$;
revoke all on function public.app__bo_khong_tinh_msg() from public, anon, authenticated;

select pg_temp.va290('public.app_tc_check(bigint, text, bigint, boolean, boolean, text)'::regprocedure,
$a$if ok and not ex and p_category is null then raise exception 'Chọn nhóm (hoặc "Không tính") rồi mới đối soát.'; end if;$a$,
$a$if ok and not ex and p_category is null then raise exception 'Chọn nhóm rồi mới đối soát.'; end if;
   -- tệp 290: chỉ khoản tự động (luân chuyển / khách mượn) hoặc Cho kho tổng mượn mới được "không tính lãi"
   if ex and ok and current_setting('app.kt290', true) is distinct from (p_report || ':' || p_mkey)
      and not exists(select 1 from public.app__tc_moves_x(r.branch_id,r.work_date,r.work_date) t where t.report_id=p_report and t.mkey=p_mkey and t.auto is not null) then
     raise exception '%', public.app__bo_khong_tinh_msg();
   end if;$a$, 'tệp 290');

select pg_temp.va290('public.app_kho_ca_muon(bigint, text)'::regprocedure,
$a$perform public.app_tc_check(p_report, p_mkey, null, true, true, 'Cho kho tổng mượn');$a$,
$a$perform set_config('app.kt290', p_report || ':' || p_mkey, true);   -- tệp 290: Cho kho tổng mượn = chi nợ, vẫn được không tính lãi
  perform public.app_tc_check(p_report, p_mkey, null, true, true, 'Cho kho tổng mượn');
  perform set_config('app.kt290', '', true);$a$, 'tệp 290');

select pg_temp.va290('public.app_fin_move_set(bigint, text, bigint, boolean, text)'::regprocedure,
$a$if coalesce(p_excluded, false) then   -- tệp 240: Không tính phải ghi lý do$a$,
$a$if coalesce(p_excluded, false) and not exists(select 1 from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = p_report and t.mkey = p_mkey and t.auto is not null) then
     raise exception '%', public.app__bo_khong_tinh_msg();   -- tệp 290
   end if;
   if coalesce(p_excluded, false) then   -- tệp 240: Không tính phải ghi lý do$a$, 'tệp 290');

select pg_temp.va290('public.app_tc_bulk_cat(jsonb, bigint, boolean)'::regprocedure,
$a$if jsonb_array_length(p_items) > 500 then raise exception 'Chọn tối đa 500 khoản một lần.'; end if;$a$,
$a$if jsonb_array_length(p_items) > 500 then raise exception 'Chọn tối đa 500 khoản một lần.'; end if;
   if ex then raise exception '%', public.app__bo_khong_tinh_msg(); end if;   -- tệp 290$a$, 'tệp 290');

-- ===== 3. Chuyển khoản cũ =====
-- Cờ app.ca_submit_report của từng ca cho phép ghi dấu nhóm vào ca đã Hoàn thành (như lúc chốt ca); chỉ đổi đúng các khoản dưới.
do $mig$
declare m record; n_bo int := 0; n_tay int := 0; thu_khac bigint := (select id from public.fin_categories where sys_key = 'thu_khac');
begin
  -- 3a. Tiền bo / tiền thừa khách để lại, đang chưa chọn nhóm (trước mặc định Không tính) → Thu khác
  for m in select x.report_id, x.mkey from public.shift_reports r
             cross join lateral public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x
            where x.report_id = r.id and x.auto is null and x.amount > 0
              and x.note ~* '(\mbo\M|thừa)'
              and not exists (select 1 from public.fin_move_cats f where f.report_id = x.report_id and f.mkey = x.mkey)
              and not public.app__fin_locked(r.branch_id, r.work_date) loop
    perform set_config('app.ca_submit_report', m.report_id::text, true);
    insert into public.fin_move_cats(report_id, mkey, category_id, excluded, at, checked, checked_at, ly_do)
    values (m.report_id, m.mkey, thu_khac, 0, public.vn_now_text(), 1, public.vn_now_text(), null);
    n_bo := n_bo + 1;
  end loop;
  -- 3b. Khoản chọn tay "Không tính" (không phải luân chuyển / khách mượn / thành nợ / cho kho mượn / trừ lương / cho vay) → chưa chọn nhóm
  for m in select f.report_id, f.mkey from public.fin_move_cats f join public.shift_reports r on r.id = f.report_id
             cross join lateral public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) x
            where x.report_id = f.report_id and x.mkey = f.mkey and x.auto is null
              and f.excluded = 1 and f.category_id is null and f.kho_so is null
              and not exists (select 1 from public.shift_debts d where d.mv_report = f.report_id and d.mv_key = f.mkey)
              and not exists (select 1 from public.branch_loans l where l.report_id = f.report_id and l.mkey = f.mkey)
              and not public.app__tc_move_ka(f.report_id, f.mkey)
              and coalesce(f.ly_do, '') <> 'Cho kho tổng mượn'
              and not public.app__fin_locked(r.branch_id, r.work_date) loop
    perform set_config('app.ca_submit_report', m.report_id::text, true);
    update public.fin_move_cats set excluded = 0, checked = 0, checked_by = null, checked_at = null, at = public.vn_now_text()
     where report_id = m.report_id and mkey = m.mkey;
    n_tay := n_tay + 1;
  end loop;
  perform set_config('app.ca_submit_report', '', true);
  raise notice '290: tiền bo → Thu khác: % khoản · Không tính chọn tay → chưa chọn nhóm: % khoản', n_bo, n_tay;
end $mig$;

insert into public.app_migrations(file) values ('290_bo_khong_tinh.sql') on conflict (file) do nothing;
