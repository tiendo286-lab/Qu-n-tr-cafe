-- Bài thử cho supabase/255_hang_hoa_dao_tao_vua.sql. Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ: <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_dao_tao_255_cuc_bo.sql
-- tệp 271 bỏ cách nhân viên tự gõ món nhận hàng không hoá đơn (máy chủ chặn tạo mới) → bài thử dựng sẵn lần nhận kiểu cũ (như dữ liệu cũ còn trên máy chủ) rồi lưu món bằng hàm thật
create or replace function pg_temp.khd_cu(p_branch bigint, p_lines jsonb, p_note text) returns bigint language plpgsql as $kc$
declare a public.accounts := public.app_account(); r bigint;
begin
  if not coalesce(public.app__gh_branch_ok(p_branch, public.app__nh_today()), false) then raise exception 'Bạn không làm ở cơ sở này (không được gán, hôm nay không có lịch và không có tên trong phiếu ca).'; end if;
  insert into public.delivery_invoices(branch_id, work_date, created_by, kind, state, received_by, received_at, received_date, receive_note)
  values (p_branch, public.app__nh_today(), a.id, 'khong_hd', 'cho_hoa_don', a.id, public.vn_now_text(), public.app__nh_today(), nullif(trim(coalesce(p_note, '')), '')) returning id into r;
  return public.app_gh_receipt_save(r, p_branch, p_lines, p_note);
end $kc$;
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 265 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
create or replace function pg_temp.la(p text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where login_name = p), 'role', 'authenticated')::text, true); end $$;
create or replace function pg_temp.goi(p text, q text) returns text language plpgsql as $$   -- giữ kết quả
declare r text; begin perform pg_temp.la(p); begin execute 'select (' || q || ')::text' into r; return 'OK ' || coalesce(r, ''); exception when others then return 'CHẶN ' || sqlerrm; end; end $$;
create or replace function pg_temp.thu(p text, q text) returns text language plpgsql as $$   -- luôn hoàn lại
declare n int; begin perform pg_temp.la(p); begin execute q; get diagnostics n = row_count; raise exception 'HOAN_LAI%', n; exception when others then return case when sqlerrm like 'HOAN_LAI%' then 'OK' else 'CHẶN ' || sqlerrm end; end; end $$;
create or replace function pg_temp.xoa(p text, q text) returns boolean language plpgsql as $$   -- xoá tệp đúng vai authenticated (RLS); hoàn lại
declare n int; begin perform pg_temp.la(p);
  begin execute 'set local role authenticated'; execute format('delete from storage.objects where name = %L', q); get diagnostics n = row_count; execute 'reset role'; raise exception 'HT'; exception when others then execute 'reset role'; if sqlerrm <> 'HT' then raise; end if; end; return n > 0; end $$;
create or replace function pg_temp.phieu(d text, l jsonb) returns bigint language plpgsql as $$
begin perform pg_temp.la('kt'); return public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', d, 'ship_at', public.app__nh_today() || ' 07:00', 'total', '250000', 'lines', l)); end $$;
create or replace function pg_temp.nhan(i bigint, q text, anh boolean default true) returns void language plpgsql as $$
begin perform pg_temp.la('nv1');
  if anh then perform public.app_gh_photo_add(i, 'gh' || i || '/a.jpg', array(select id from public.delivery_lines where invoice_id = i order by id)); end if;
  perform public.app_gh_deliv(i, 'gh' || i || '/hd.jpg', null);
  perform public.app_gh_receive(i, (select jsonb_agg(jsonb_build_object('id', id, 'qty', q)) from public.delivery_lines where invoice_id = i), 'thử'); end $$;
create or replace function pg_temp.soat(i bigint) returns text language plpgsql as $$
begin perform pg_temp.la('ql1'); perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = i and l.checked_at is null; return pg_temp.goi('ql1', format('public.app_gh_recon_done(%s)', i)); end $$;
do $$
declare s text; a bigint; b bigint; c bigint; l bigint; f bigint; r1 text; r2 text; n int; rep text; t text := public.app__nh_today(); tid bigint; x text; v1 text; v2 text; k bigint; pay bigint; rid bigint;
  one constant jsonb := '[{"code":"C1","name":"Cam","unit":"Kg","qty":5,"price":50000,"amount":250000}]';
begin
  create temp table _k(ten text, dat boolean, ghi text) on commit drop;
  -- a4.11 / a4.12
  a := pg_temp.phieu('V255-1', one); select id into l from public.delivery_lines where invoice_id = a;
  perform pg_temp.la('nv1'); perform public.app_gh_deliv(a, null, 'x'); perform public.app_gh_receive(a, jsonb_build_array(jsonb_build_object('id', l, 'qty', 4)), 'x', '');
  s := pg_temp.thu('ql1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null, '''')', a, l)); insert into _k values ('a4.12 người lưu sau bị chặn', s ~ 'CHẶN Có người vừa sửa lúc \d\d:\d\d — tải lại trang rồi sửa tiếp', s);
  s := pg_temp.thu('nv1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":4}]'', null, '''')', a, l)); insert into _k values ('a4.12 chính mình gửi lại sau khi rớt mạng: không tự chặn', s = 'OK', s);
  s := pg_temp.thu('ql1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":5}]'', null)', a, l)); insert into _k values ('a4.12 web cũ như cũ', s = 'OK', s);
  update public.delivery_invoices set received_at = t || ' 08:00:00' where id = a;
  perform pg_temp.la('ql1'); perform public.app_gh_receive(a, jsonb_build_array(jsonb_build_object('id', l, 'qty', 5)), 'x', t || ' 08:00:00');
  s := pg_temp.thu('nv1', format('select public.app_gh_receive(%s, ''[{"id":%s,"qty":4}]'', null, %L)', a, l, t || ' 08:00:00')); insert into _k values ('a4.12 mình ghi trước, người khác đã ghi sau: bị chặn', s like 'CHẶN Có người%', s);
  perform pg_temp.la('nv1'); c := pg_temp.khd_cu(1, '[{"name":"Đường","qty":2}]', null); update public.delivery_invoices set received_at = t || ' 08:00:00' where id = c;
  perform pg_temp.la('ql1'); perform public.app_gh_receipt_save(c, 1, '[{"name":"Đường","qty":2},{"name":"Sữa","qty":12}]', null, t || ' 08:00:00');
  s := pg_temp.thu('nv1', format('select public.app_gh_receipt_save(%s, 1, ''[{"name":"Cam","qty":3}]'', null, %L)', c, t || ' 08:00:00'));
  insert into _k values ('a4.11 người lưu sau không xoá món người trước, báo đúng người vừa sửa', s like 'CHẶN Có người%' and position(public.app__acc_name(3) in s) > 0, s);
  s := pg_temp.thu('ql1', format('select public.app_gh_receipt_save(%s, 1, ''[{"name":"Đường","qty":2}]'', null, %L)', c, t || ' 08:00:00')); insert into _k values ('a4.11 chính mình gửi lại: được', s = 'OK', s);
  -- a4.13
  a := pg_temp.phieu('V255-2', one); perform pg_temp.nhan(a, '5'); s := pg_temp.soat(a); insert into _k values ('đủ ảnh: xác nhận xong được', s like 'OK%', s);
  select id into l from public.delivery_lines where invoice_id = a; perform pg_temp.la('kt'); perform public.app_gh_kt_check(l);
  perform pg_temp.la('ql1'); perform public.app_gh_recon_reopen(a);
  insert into _k values ('a4.13 mở lại: gỡ dấu khớp kế toán', (select kt_checked_at is null and kt_checked_by is null from public.delivery_lines where id = l), '');
  insert into _k values ('a4.13 báo kế toán', exists (select 1 from public.notifications where account_id = 7 and title like 'Quản lý mở lại đối soát V255-2%'), '');
  -- a4.14
  b := pg_temp.phieu('V255-3', one); perform pg_temp.nhan(b, '5', false); s := pg_temp.soat(b); insert into _k values ('a4.14 thiếu ảnh: không xác nhận xong', s like 'CHẶN Còn 1 món nhận được chưa có ảnh%', s);
  perform pg_temp.la('ql1'); select id into l from public.delivery_lines where invoice_id = b; perform pg_temp.goi('ql1', format('public.app_gh_photo_add(%s, ''gh%s/b.jpg'', array[%s])', b, b, l)); s := pg_temp.soat(b); insert into _k values ('a4.14 thêm ảnh: được', s like 'OK%', s);
  b := pg_temp.phieu('V255-4', one); perform pg_temp.nhan(b, '0', false); s := pg_temp.soat(b); insert into _k values ('a4.14 không nhận được món nào: không cần ảnh', s like 'OK%', s);
  -- a4.17: món nợ của b (Cam 5)
  select id into f from public.delivery_followups where invoice_id = b and status = 'cho';
  c := pg_temp.phieu('V255-5', one); select id into l from public.delivery_lines where invoice_id = c;
  s := pg_temp.thu('kt', format('select public.app_gh_fu_resolve(%s, %s, null, null, null)', f, l)); insert into _k values ('a4.17 phiếu chưa đối soát: không chọn làm hàng bù', s like 'CHẶN %chưa đối soát xong%', s);
  perform pg_temp.la('kt'); insert into _k values ('a4.17 danh sách không có dòng đó', not exists (select 1 from jsonb_array_elements(public.app_gh_bu_lines(f)) j where (j ->> 'line_id')::bigint = l), '');
  perform pg_temp.nhan(c, '5'); perform pg_temp.soat(c);
  perform pg_temp.la('kt'); pay := public.app__nh_month_total(1, left(t, 7));
  s := pg_temp.goi('kt', format('public.app_gh_fu_resolve(%s, %s, null, null, null)', f, l)); insert into _k values ('a4.17 phiếu đã đối soát: chọn được', s like 'OK%', s);
  insert into _k values ('a4.17 số phải trả như cũ (trừ tiền dòng bù)', public.app__nh_month_total(1, left(t, 7)) = pay - 250000, '');
  s := pg_temp.goi('chu', format('public.app_nh_delete(%s)', c)); insert into _k values ('a4.17 xoá phiếu: món nợ mở lại', s like 'OK%' and (select status = 'cho' and resolved_line_id is null from public.delivery_followups where id = f), s);
  -- a4.18, a4.20 (đã hết từ 243)
  c := pg_temp.phieu('V255-6', one); perform pg_temp.nhan(c, '5'); perform pg_temp.soat(c);
  s := pg_temp.thu('kt', format('select public.app_gh_bu_file(%s, ''hd%s/z.pdf'', ''z'')', c, c)); insert into _k values ('a4.20 đã đối soát: không thay hoá đơn bù (243)', s like 'CHẶN%', s);
  insert into _k values ('a7.13 nhân viên không đọc tệp gốc (243)', not (select public.app__storage_hd_read('hd1/x.xlsx') from pg_temp.la('nv1')), '');
  -- kho tệp
  execute 'alter table storage.objects enable row level security'; execute 'grant select, insert, update, delete on storage.objects to authenticated'; execute 'grant usage on schema storage, auth to authenticated';
  b := pg_temp.phieu('V255-7', one); perform pg_temp.nhan(b, '5');
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by) values (1, t, 'Sáng', 'dang_chot', 5) returning id into rid;
  insert into storage.objects(bucket_id, name, owner_id) select 'hoa-don', 'gh' || i || '/a.jpg', (select auth_user_id::text from public.accounts where login_name = 'nv1') from unnest(array[b, c]) i;
  insert into storage.objects(bucket_id, name, owner_id) values ('phieu-ca', 'r' || rid || '/ipos/a.jpg', (select auth_user_id::text from public.accounts where login_name = 'nv1'));
  insert into _k select 'kho tệp: ' || v.ten, pg_temp.xoa(v.p, v.n) = v.kq, '' from (values
    ('gh chưa đối soát · người chụp', 'nv1', 'gh' || b || '/a.jpg', true), ('gh chưa đối soát · quản lý quán mình', 'ql1', 'gh' || b || '/a.jpg', true), ('gh chưa đối soát · quản lý quán khác', 'ql2', 'gh' || b || '/a.jpg', false),
    ('gh chưa đối soát · kế toán', 'kt', 'gh' || b || '/a.jpg', true), ('gh đã đối soát · người chụp', 'nv1', 'gh' || c || '/a.jpg', false), ('gh đã đối soát · quản lý', 'ql1', 'gh' || c || '/a.jpg', false), ('gh đã đối soát · Chủ', 'chu', 'gh' || c || '/a.jpg', false),
    ('ca đang chốt · người chụp', 'nv1', 'r' || rid || '/ipos/a.jpg', true), ('ca đang chốt · quản lý quán mình', 'ql1', 'r' || rid || '/ipos/a.jpg', true), ('ca đang chốt · quản lý quán khác', 'ql2', 'r' || rid || '/ipos/a.jpg', false), ('ca đang chốt · nhân viên khác', 'nv6', 'r' || rid || '/ipos/a.jpg', false)) v(ten, p, n, kq);
  update public.shift_reports set status = 'hoan_thanh' where id = rid;
  insert into _k select 'kho tệp: ca Hoàn thành · ' || v, not pg_temp.xoa(v, 'r' || rid || '/ipos/a.jpg'), '' from unnest(array['nv1', 'ql1', 'ql2', 'chu']) v;
  insert into _k select 'kho tệp: giữ luật mk_tam_chan', count(*) = 1, '' from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'mk_tam_chan' and permissive = 'RESTRICTIVE';
  -- đào tạo: ql1 (nv số 3) và ql tổng (2) là người học; phụ trách chính = ql tổng
  if not exists (select 1 from public.training_items) then insert into public.training_items(program_id, no, day, title) select (select id from public.training_programs where code = 'chay_ban'), g, 1, 'Mục ' || g from generate_series(1, 3) g; end if;
  perform pg_temp.la('chu'); perform public.app_dt_reviewer_save(2);
  tid := public.app_dt_create(3, jsonb_build_object('start_date', to_char(public.vn_now()::date - 9, 'YYYY-MM-DD'), 'instructor_id', 4, 'branch_id', 1));
  foreach x in array array['app_dt_mark(%s, 1, ''{"introduced":true}'')', 'app_dt_check_ok(%s, 1)', 'app_dt_update(%s, ''{"strengths":"tốt"}'')', 'app_dt_update(%s, ''{"cont_result":"dat"}'')', 'app_dt_day_confirm(%s, 1, ''hd'', true)', 'app_dt_day_comment(%s, 1, ''x'')', 'app_dt_dnote_comment(%s, ''' || t || ''', ''x'')'] loop
    s := pg_temp.thu('ql1', 'select public.' || format(x, tid)); insert into _k values ('người học (quản lý) không tự: ' || left(x, 40), s like 'CHẶN Đây là phiếu của chính bạn%', s);
  end loop;
  s := pg_temp.thu('ql1', format('select public.app_dt_day_confirm(%s, 1, ''nv'', true)', tid)); insert into _k values ('người học vẫn tự tích phần nhân viên', s = 'OK', s);
  s := pg_temp.goi('ql2', format('public.app_dt_mark(%s, 1, ''{"introduced":true,"practiced":true,"level":"kha"}'')', tid)); insert into _k values ('người hướng dẫn chấm như cũ', s like 'OK%"achieved": 1%', s);
  s := pg_temp.thu('ql1', format('select public.app_dt_dnote_confirm(%s, %L, ''hd'', true)', tid, t)); insert into _k values ('người học không xác nhận phần người hướng dẫn theo ngày', s like 'CHẶN Đây là phiếu của chính bạn%', s);
  s := pg_temp.thu('ql1', format('select public.app_dt_dnote_confirm(%s, %L, ''nv'', true)', tid, t)); insert into _k values ('người học xác nhận phần nhân viên theo ngày như cũ', s = 'OK', s);
  insert into _k select 'phiếu của mình: can_edit tắt, vẫn xem được', not (j ->> 'can_edit')::boolean and not (j ->> 'can_check')::boolean and (j ->> 'is_trainee')::boolean, '' from (select public.app_dt_get(tid) j from pg_temp.la('ql1')) z;
  insert into _k select 'can_del chỉ Chủ: ' || v, (select (public.app_dt_get(tid) ->> 'can_del')::boolean from pg_temp.la(v)) = (v = 'chu'), '' from unnest(array['chu', 'ql1', 'ql2', 'qlt']) v;
  s := pg_temp.thu('ql2', format('select public.app_dt_update(%s, ''{"cont_trainer_id":"3"}'')', tid)); insert into _k values ('người đào tạo tiếp không được là người học', s like 'CHẶN Người đào tạo tiếp%', s);
  foreach x in array array['2026-02-31', '2026-13-01', '2026-1-1', ''] loop
    s := pg_temp.thu('ql2', format('select public.app_dt_update(%s, %L)', tid, jsonb_build_object('start_date', x))); insert into _k values ('a8.16 sửa ngày "' || x || '"', s like 'CHẶN %gày%', s);
    s := pg_temp.thu('ql2', format('select public.app_dt_create(6, %L)', jsonb_build_object('start_date', x, 'instructor_id', 3))); insert into _k values ('a8.16 tạo phiếu ngày "' || x || '"', s like 'CHẶN%gày%', s);
  end loop;
  s := pg_temp.thu('ql2', format('select public.app_dt_update(%s, ''{"start_date":"2026-11-30"}'')', tid)); insert into _k values ('ngày có thật: sửa được', s = 'OK', s);
  -- phụ trách chính là người học: không tự nhận xét cuối
  perform pg_temp.la('chu'); update public.trainings set employee_id = 2, instructor_id = 3 where id = tid; s := pg_temp.thu('qlt', format('select public.app_dt_work_action(%s, ''review'', ''x'')', tid)); insert into _k values ('phụ trách chính không tự nhận xét cuối phiếu mình', s like 'CHẶN Đây là phiếu của chính bạn%', s);
  update public.trainings set employee_id = 6 where id = tid;
  -- a7b.5
  update public.trainings set workflow_review = 'xong', workflow_review_by = 2, workflow_review_at = public.vn_now_text(), strengths = 'nhanh' where id = tid;
  foreach x in array array['{"start_date":"2026-01-01"}', '{"branch_id":"2"}', '{"strengths":"sửa"}', '{"improvements":"sửa"}', '{"day8_review":"sửa"}'] loop
    s := pg_temp.thu('ql2', format('select public.app_dt_update(%s, %L)', tid, x)); insert into _k values ('a7b.5 phiếu đã có nhận xét cuối: ' || x, s like 'CHẶN Phiếu đã có nhận xét cuối%', s);
  end loop;
  s := pg_temp.thu('ql2', format('select public.app_dt_update(%s, ''{"strengths":"nhanh","branch_id":"1"}'')', tid)); insert into _k values ('a7b.5 gửi lại y nguyên: không báo lỗi', s = 'OK', s);
  s := pg_temp.thu('ql2', format('select public.app_dt_day_comment(%s, 1, ''x'')', tid)); insert into _k values ('a7b.5 nhận xét ngày', s like 'CHẶN Phiếu đã có%', s);
  -- xoá / khôi phục
  insert into public.training_days(training_id, day, comment) values (tid, 1, 'ngày 1'); insert into public.training_followups(training_id, item_no, employee_id, is_extra) values (tid, 2, 5, false); insert into public.training_day_notes(training_id, day, comment) values (tid, t, 'nx');
  foreach x in array array['ql1', 'ql2', 'qlt', 'nv1', 'kt'] loop
    s := pg_temp.thu(x, format('select public.app_dt_delete(%s, ''x'')', tid)); insert into _k values ('chỉ Chủ xoá: ' || x, s like 'CHẶN Chỉ Chủ%', s);
    s := pg_temp.thu(x, 'select public.app_dt_xoa_list()'); insert into _k values ('chỉ Chủ xem phiếu đã xoá: ' || x, s like 'CHẶN Chỉ Chủ%', s);
    s := pg_temp.thu(x, 'select public.app_dt_khoi_phuc(1)'); insert into _k values ('chỉ Chủ khôi phục: ' || x, s like 'CHẶN Chỉ Chủ%', s);
  end loop;
  s := pg_temp.thu('chu', format('select public.app_dt_delete(p_id => %s)', tid)); insert into _k values ('web cũ không gửi lý do: báo tải lại', s like 'CHẶN Ghi lý do%tải lại trang%', s);
  select string_agg(md5(to_jsonb(z)::text), '' order by md5(to_jsonb(z)::text)) into v1 from (select to_jsonb(q) from public.trainings q where id = tid union all select to_jsonb(q) from public.training_marks q where training_id = tid union all select to_jsonb(q) from public.training_days q where training_id = tid
    union all select to_jsonb(q) from public.training_followups q where training_id = tid union all select to_jsonb(q) from public.training_mark_log q where training_id = tid union all select to_jsonb(q) from public.training_day_notes q where training_id = tid) z;
  select count(*) into n from public.notifications;
  s := pg_temp.goi('chu', format('public.app_dt_delete(%s, ''ghi nhầm'')', tid)); insert into _k values ('Chủ xoá có lý do', s like 'OK%' and not exists (select 1 from public.trainings where id = tid), s);
  perform pg_temp.la('chu'); select (j ->> 'id')::bigint into k from jsonb_array_elements(public.app_dt_xoa_list()) j where (j ->> 'training_id')::bigint = tid; insert into _k values ('có trong danh sách đã xoá', k is not null, '');
  update public.employees set rank = 'Cấp 2' where id = 3;   -- hướng dẫn chính không còn là Quản lý: vẫn khôi phục
  s := pg_temp.goi('chu', format('public.app_dt_khoi_phuc(%s)', k));
  select string_agg(md5(to_jsonb(z)::text), '' order by md5(to_jsonb(z)::text)) into v2 from (select to_jsonb(q) from public.trainings q where id = tid union all select to_jsonb(q) from public.training_marks q where training_id = tid union all select to_jsonb(q) from public.training_days q where training_id = tid
    union all select to_jsonb(q) from public.training_followups q where training_id = tid union all select to_jsonb(q) from public.training_mark_log q where training_id = tid union all select to_jsonb(q) from public.training_day_notes q where training_id = tid) z;
  insert into _k values ('khôi phục đúng y nguyên (phiếu, mức, ngày, phân công, lịch sử)', v1 = v2 and v1 is not null, s); insert into _k values ('xoá + khôi phục không gửi thông báo', (select count(*) from public.notifications) = n, '');
  s := pg_temp.thu('chu', format('select public.app_dt_khoi_phuc(%s)', k)); insert into _k values ('khôi phục hai lần bị chặn', s like 'CHẶN Phiếu này đã được khôi phục%', s);
  perform pg_temp.goi('chu', format('public.app_dt_delete(%s, ''lần 2'')', tid)); update public.employees set rank = 'Quản lý' where id = 3; perform pg_temp.la('chu'); perform public.app_dt_create(6, jsonb_build_object('start_date', t, 'instructor_id', 3));
  select max(id) into k from public.training_xoa; s := pg_temp.thu('chu', format('select public.app_dt_khoi_phuc(%s)', k)); insert into _k values ('đã có phiếu mới: không đè', s like 'CHẶN %đã có phiếu đào tạo mới%', s);
  -- quyền
  insert into _k select 'bảng training_xoa không cấp ' || v, not has_table_privilege(v, 'public.training_xoa', 'select,insert,update,delete'), '' from unnest(array['anon', 'authenticated']) v;
  insert into _k select 'hàm nội bộ ' || p.proname, not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname in ('app__gh_bu_mat', 'app__tep_quan_minh', 'app__dt_hoc_need', 'app__dt_ngay', 'app__gh_seen', 'app__dt_can_edit', 'app__dt_can_check');
  insert into _k select 'anon không gọi ' || p.proname, not has_function_privilege('anon', p.oid, 'execute'), '' from pg_proc p where p.proname in ('app_dt_delete', 'app_dt_khoi_phuc', 'app_dt_xoa_list', 'app__storage_hd_quan', 'app__storage_ca_xoa');
  select string_agg(ten || ' :: ' || ghi, E'\n'), count(*) into rep, n from _k where not coalesce(dat, false);
  raise exception 'REPORT>> đạt %/% %', (select count(*) from _k where dat), (select count(*) from _k), coalesce(E'\nHỎNG:\n' || rep, '');
end $$;
