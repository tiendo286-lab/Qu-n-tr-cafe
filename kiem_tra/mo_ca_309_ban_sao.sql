-- Bài thử tệp 309 (Mở ca đầu giờ) trên BẢN SAO máy chủ (~/Milano_tien_ich/ban_sao):
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/mo_ca_309_ban_sao.sql
-- Tự hoàn tác (rollback). In từng dòng ĐẠT / HỎNG, cuối cùng "TỔNG: n đạt, m hỏng".
begin;
create temp table kq(i serial, ok boolean, ten text) on commit drop;
do $t$
declare nv record; b bigint; rs bigint; rc bigint; v jsonb; v2 jsonb; ids jsonb; loi text; n int; dn bigint;
  procedure_ok boolean;
begin
  select a.* into nv from public.accounts a where a.system_role = 'nv' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  select id into b from public.branches where code = 'LHP';
  -- ngày thử: ngày sau phiếu cuối cùng của LHP
  delete from public.shift_reports where branch_id = b and work_date = '2026-12-31';
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by) values (b, '2026-12-31', 'Sáng', 'dang_chot', nv.id, nv.id) returning id into rs;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by) values (b, '2026-12-31', 'Chiều', 'dang_chot', nv.id, nv.id) returning id into rc;

  -- 1. Ca Sáng: ca trước là ca Tối hôm trước (30/12 — không có phiếu) → không chờ, ghi "không có phiếu"
  v := public.app_ca_mo_xem(rs);
  insert into kq(ok, ten) values ((v -> 'truoc' ->> 'shift') = 'Tối' and (v -> 'truoc' ->> 'work_date') = '2026-12-30', '1 ca Sáng: ca trước = Tối hôm trước: ' || (v -> 'truoc')::text);
  insert into kq(ok, ten) values (not (v ->> 'cho')::boolean, '1b ca trước không có phiếu → không chờ');
  insert into kq(ok, ten) values (jsonb_array_length(v -> 'no') > 0, '1c có khách đang nợ để kiểm: ' || jsonb_array_length(v -> 'no'));
  insert into kq(ok, ten) values (not exists (select 1 from jsonb_array_elements(v -> 'no') x join public.shift_debts d on d.id = (x ->> 'id')::bigint where coalesce(d.grp, 'khach') <> 'khach' or d.closed_at is not null), '1d chỉ nợ khách còn mở');

  -- 2. Ca Chiều: ca Sáng chưa gửi → chờ, danh sách trống, mở bị chặn
  v := public.app_ca_mo_xem(rc);
  insert into kq(ok, ten) values ((v ->> 'cho')::boolean and jsonb_array_length(v -> 'no') = 0 and jsonb_array_length(v -> 'viec') = 0, '2 ca Chiều chờ ca Sáng, danh sách ẩn');
  begin perform public.app_ca_mo(rc, '[]'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Ca Sáng chưa gửi phiếu%', '2b mở ca Chiều bị chặn: ' || coalesce(loi, 'KHÔNG LỖI'));

  -- 3. Mở ca Sáng: thiếu khoản → lỗi; khoản lạ → lỗi; đủ → được
  v := public.app_ca_mo_xem(rs);
  select jsonb_agg(jsonb_build_object('debt_id', (x ->> 'id')::bigint, 'kind', case when i = 1 then 'ngoi' else 'khong' end)) into ids
    from jsonb_array_elements(v -> 'no') with ordinality as t(x, i);
  begin perform public.app_ca_mo(rs, ids - 0); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Còn 1 khoản%', '3 thiếu một khoản: ' || coalesce(loi, 'KHÔNG LỖI'));
  begin perform public.app_ca_mo(rs, ids || '[{"debt_id": 999999999, "kind": "ngoi"}]'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Danh sách khách nợ đã đổi%', '3b khoản lạ: ' || coalesce(loi, 'KHÔNG LỖI'));
  begin perform public.app_ca_mo(rs, '[{"debt_id": 1, "kind": "x"}]'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Danh sách khách nợ đã đổi%', '3c loại sai: ' || coalesce(loi, 'KHÔNG LỖI'));
  v := public.app_ca_mo(rs, ids);
  insert into kq(ok, ten) values ((v -> 'mo' ->> 'opened_at') is not null and (v -> 'mo' ->> 'truoc_note') like '%không có phiếu%', '3d mở được: ' || (v -> 'mo')::text);
  insert into kq(ok, ten) values (jsonb_array_length(v -> 'nhan') = jsonb_array_length(ids) and jsonb_array_length(v -> 'no') = 0, '3e đã ghi đủ lần tích');
  dn := (ids -> 0 ->> 'debt_id')::bigint;
  insert into kq(ok, ten) values (public.app__ca_no_chiu(dn) = rs, '3f "còn ngồi" → ca Sáng 31/12 chịu');
  insert into kq(ok, ten) values ((select bool_and((x ->> 'chiu_report')::bigint is distinct from rs) from jsonb_array_elements(v -> 'nhan') x where x ->> 'nhan' = 'khong'), '3g "không thấy khách" → ca cũ vẫn chịu');
  v2 := public.app_ca_mo(rs, '[]');
  insert into kq(ok, ten) values ((v2 -> 'mo' ->> 'opened_at') = (v -> 'mo' ->> 'opened_at'), '3h bấm lần 2 không đổi giờ mở');

  -- 4. Ca Sáng gửi phiếu → ca Chiều mở được; khoản "còn ngồi" của Sáng hiện "ca trước: còn ngồi" và Chiều kiểm lại
  update public.shift_reports set status = 'hoan_thanh', completed_at = to_char(public.vn_now(), 'YYYY-MM-DD HH24:MI:SS') where id = rs;
  v := public.app_ca_mo_xem(rc);
  insert into kq(ok, ten) values (not (v ->> 'cho')::boolean and jsonb_array_length(v -> 'no') = jsonb_array_length(ids), '4 ca Chiều hết chờ, thấy đủ khoản');
  insert into kq(ok, ten) values ((select x ->> 'truoc_kind' from jsonb_array_elements(v -> 'no') x where (x ->> 'id')::bigint = dn) = 'ngoi'
    and (select x ->> 'chiu_label' from jsonb_array_elements(v -> 'no') x where (x ->> 'id')::bigint = dn) = 'Ca Sáng 31/12', '4b khoản còn ngồi: ca trước ghi "ngoi", Ca Sáng 31/12 chịu');
  select jsonb_agg(jsonb_build_object('debt_id', (x ->> 'id')::bigint, 'kind', 'ngoi')) into ids from jsonb_array_elements(v -> 'no') x;
  v := public.app_ca_mo(rc, ids);
  insert into kq(ok, ten) values (public.app__ca_no_chiu(dn) = rc, '4c Chiều tích "còn ngồi" → Chiều chịu');

  -- 5. Trang Chốt ca đọc nhãn
  v := public.app_ca_mo_ngay('2026-12-31', b);
  insert into kq(ok, ten) values (jsonb_array_length(v -> 'ds') = 2 and (select bool_and((x ->> 'opened_at') is not null) from jsonb_array_elements(v -> 'ds') x), '5 app_ca_mo_ngay: 2 ca đã mở');
  insert into kq(ok, ten) values ((select (x ->> 'n_khong')::int from jsonb_array_elements(v -> 'ds') x where (x ->> 'report_id')::bigint = rs) = (select count(*) from public.ca_no_nhan where report_id = rs and kind = 'khong'), '5b đếm "không thấy khách" đúng');

  -- 6. Người ngoài (không đăng nhập) bị chặn
  perform set_config('request.jwt.claims', '{}', true);
  begin perform public.app_ca_mo_xem(rs); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (loi is not null, '6 không đăng nhập bị chặn: ' || coalesce(loi, 'KHÔNG LỖI'));
end $t$;
select case when ok then 'ĐẠT  ' else 'HỎNG ' end || ten from kq order by i;
select 'TỔNG: ' || count(*) filter (where ok) || ' đạt, ' || count(*) filter (where not ok) || ' hỏng' from kq;
rollback;
