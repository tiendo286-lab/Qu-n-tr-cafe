-- Bài thử tệp 311 (Mở ca đợt 2: ca đang chịu khoản khách nợ + đề nghị Quán chịu) trên BẢN SAO máy chủ, chạy SAU 309 + 311.
--   psql ... -f kiem_tra/mo_ca_311_ban_sao.sql      Tự hoàn tác (rollback). In ĐẠT / HỎNG từng dòng, cuối "TỔNG".
begin;
create temp table kq(i serial, ok boolean, ten text) on commit drop;
do $t$
declare chu record; qlt record; b bigint; g public.shift_reports; r2 public.shift_reports; r3 bigint; d bigint; x jsonb; v jsonb; loi text;
  e2 bigint; eg bigint; c1 bigint; c2 bigint; n int; eid bigint;
  procedure_as text;
begin
  select a.* into chu from public.accounts a where a.system_role = 'chu' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id limit 1;
  select a.* into qlt from public.accounts a where a.system_role = 'ql_tong' and a.auth_user_id is not null and coalesce(a.locked, 0) = 0 order by a.id limit 1;
  select id into b from public.branches where code = 'LHP';
  select id into c1 from public.fin_categories where kind = 'chi' and coalesce(active, 1) = 1 order by id limit 1;
  select id into c2 from public.fin_categories where kind = 'chi' and coalesce(active, 1) = 1 and id <> c1 order by id limit 1;

  -- 0. Khi chưa có lần tích nào: ca đang chịu = ca phát sinh ở MỌI khoản khách nợ còn mở (số trước – sau không đổi)
  select count(*) into n from public.shift_debts dd where dd.closed_at is null and coalesce(dd.grp, 'khach') = 'khach'
     and not exists (select 1 from public.ca_no_nhan nn where nn.debt_id in (select id from public.app__no_chuoi(dd.id)))
     and public.app__no_chiu(dd.id) is distinct from public.app__no_goc(dd.id);
  insert into kq(ok, ten) values (n = 0, '0 chưa tích: ca chịu = ca phát sinh ở mọi khoản (lệch ' || n || ')');

  -- ca phát sinh G và ca sau R2: hai phiếu đã gửi gần nhất của LHP có người làm
  select r.* into r2 from public.shift_reports r where r.branch_id = b and r.status = 'hoan_thanh' and jsonb_array_length(public.app__ca_staff(r.id)) > 0
    and not public.app__fin_locked(r.branch_id, r.work_date) order by r.work_date desc, public.app__ca_mo_ord(r.work_date, r.shift) desc limit 1;
  select r.* into g from public.shift_reports r where r.branch_id = b and r.status = 'hoan_thanh' and jsonb_array_length(public.app__ca_staff(r.id)) > 0
    and public.app__ca_mo_ord(r.work_date, r.shift) < public.app__ca_mo_ord(r2.work_date, r2.shift) and not public.app__fin_locked(r.branch_id, r.work_date)
    order by public.app__ca_mo_ord(r.work_date, r.shift) desc limit 1;
  insert into public.shift_reports(branch_id, work_date, shift, status, created_by, updated_by) values (b, '2026-12-31', 'Sáng', 'dang_chot', chu.id, chu.id) returning id into r3;
  perform set_config('session_replication_role', 'replica', true);   -- chỉ lúc dựng khoản nợ thử (khoá thêm nợ vào ca đã gửi)
  insert into public.shift_debts(branch_id, report_id, table_name, amount, kind, grp, created_by, created_at)
    values (b, g.id, 'Bàn thử 311', 70000, 'bill', 'khach', chu.id, g.work_date || ' 09:00:00') returning id into d;
  perform set_config('session_replication_role', 'origin', true);
  select (s ->> 'employee_id')::bigint into e2 from jsonb_array_elements(public.app__ca_staff(r2.id)) s where coalesce((s ->> 'worked')::boolean, true) limit 1;
  select (s ->> 'employee_id')::bigint into eg from jsonb_array_elements(public.app__ca_staff(g.id)) s where coalesce((s ->> 'worked')::boolean, true)
    and (s ->> 'employee_id')::bigint not in (select (s2 ->> 'employee_id')::bigint from jsonb_array_elements(public.app__ca_staff(r2.id)) s2) limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- 1. chưa tích: trừ lương chọn người ca phát sinh
  x := public.app_cn_tl_xem(d);
  insert into kq(ok, ten) values ((x ->> 'shift') = g.shift and (x ->> 'date') = g.work_date, '1 chưa tích: trừ lương theo ca phát sinh ' || g.shift || ' ' || g.work_date);

  -- 2. ca sau tích "Khách còn ngồi" → ca sau chịu; ca kế tích "Không thấy khách" → ca sau vẫn chịu
  insert into public.ca_no_nhan(debt_id, report_id, kind, by_account, at) values (d, r2.id, 'ngoi', chu.id, public.vn_now_text());
  insert into public.ca_no_nhan(debt_id, report_id, kind, by_account, at) values (d, r3, 'khong', chu.id, public.vn_now_text());
  insert into kq(ok, ten) values (public.app__no_chiu(d) = r2.id, '2 còn ngồi rồi không thấy: ca chịu = ca còn ngồi');
  x := public.app_cn_tl_xem(d);
  insert into kq(ok, ten) values ((x ->> 'shift') = r2.shift and (x ->> 'date') = r2.work_date, '2b trừ lương chọn người ca đang chịu ' || r2.shift || ' ' || r2.work_date);
  insert into kq(ok, ten) values ((select bool_and((p ->> 'id')::bigint in (select (s ->> 'employee_id')::bigint from jsonb_array_elements(public.app__ca_staff(r2.id)) s)) from jsonb_array_elements(x -> 'people') p),
    '2c danh sách người = người làm ca đang chịu');
  v := public.app_cn_mo_info(b);
  select e into x from jsonb_array_elements(v -> 'ds') e where (e ->> 'id')::bigint = d;
  insert into kq(ok, ten) values ((x ->> 'khong')::boolean and (x ->> 'chiu_khac')::boolean and jsonb_array_length(x -> 'nhan') = 2, '2d thông tin khung nợ: không thấy + ca chịu khác + 2 lần tích: ' || coalesce(x::text, 'KHÔNG CÓ'));

  -- 3. trừ lương: người ca phát sinh (không làm ca chịu) bị chặn; người ca chịu được, phiếu ghi vào ca chịu; huỷ được
  if eg is not null then
    begin perform public.app_cn_tl(d, jsonb_build_array(jsonb_build_object('employee_id', eg, 'amount', 70000)), 'thử'); loi := null; exception when others then loi := sqlerrm; end;
    insert into kq(ok, ten) values (coalesce(loi, '') like '%người làm ca này%', '3 người chỉ làm ca phát sinh bị chặn: ' || coalesce(loi, 'KHÔNG LỖI'));
  end if;
  perform public.app_cn_tl(d, jsonb_build_array(jsonb_build_object('employee_id', e2, 'amount', 70000)), 'thử');
  insert into kq(ok, ten) values ((select report_id from public.shift_shortfalls where debt_id = d and status <> 'huy' limit 1) = r2.id
    and (select close_note from public.shift_debts where id = d) like '%ca ' || r2.shift || '%', '3b trừ lương ghi vào ca đang chịu');
  perform public.app_cn_tl_huy(d, 'thử huỷ');
  insert into kq(ok, ten) values ((select closed_at is null from public.shift_debts where id = d), '3c huỷ trừ lương: khoản nợ mở lại');

  -- 4. ca chịu chưa gửi phiếu → chưa trừ lương được
  update public.shift_reports set status = 'dang_chot' where id = r2.id;
  begin x := public.app_cn_tl_xem(d); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like '%chưa gửi phiếu chốt ca%', '4 ca chịu chưa gửi: ' || coalesce(loi, 'KHÔNG LỖI'));
  update public.shift_reports set status = 'hoan_thanh' where id = r2.id;

  -- 5. Quán chịu: Chủ không đề nghị; Quản lý tổng đề nghị, trùng bị chặn; đang chờ thì không đóng nợ được
  begin perform public.app_cn_qc_de_nghi(d, c1, 'thử'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Chủ bấm Quán chịu thẳng%', '5 Chủ không cần đề nghị: ' || coalesce(loi, 'KHÔNG LỖI'));
  perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_cn_qc_de_nghi(d, c1, '  '); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Ghi lý do%', '5b thiếu lý do: ' || coalesce(loi, 'KHÔNG LỖI'));
  perform public.app_cn_qc_de_nghi(d, c1, 'khách bỏ đi');
  begin perform public.app_cn_qc_de_nghi(d, c1, 'lần hai'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like '%đang chờ Chủ duyệt%', '5c đề nghị trùng: ' || coalesce(loi, 'KHÔNG LỖI'));
  begin perform public.app_cn_tl(d, jsonb_build_array(jsonb_build_object('employee_id', e2, 'amount', 70000)), 'thử'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like '%đang chờ Chủ duyệt Quán chịu%', '5d đang chờ: trừ lương bị chặn: ' || coalesce(loi, 'KHÔNG LỖI'));
  begin update public.shift_debts set closed_at = public.vn_now_text(), collect_kind = 'tien_mat' where id = d; loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like '%đang chờ Chủ duyệt Quán chịu%', '5e đang chờ: đóng nợ đường khác bị chặn');
  v := public.app_cn_mo_info(b); select e into x from jsonb_array_elements(v -> 'ds') e where (e ->> 'id')::bigint = d;
  insert into kq(ok, ten) values ((x -> 'qc' ->> 'mine')::boolean and (x -> 'qc' ->> 'reason') = 'khách bỏ đi', '5f khung nợ thấy đề nghị của mình');
  begin perform public.app_cn_qc_duyet(d, null); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Chỉ Chủ duyệt%', '5g Quản lý tổng không tự duyệt: ' || coalesce(loi, 'KHÔNG LỖI'));

  -- 6. Chủ: Quán chịu thẳng bị chặn khi đang chờ; từ chối phải ghi lời; người khác không rút được
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_cn_quan_chiu(d, c1, 'thẳng'); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like '%đang chờ Chủ duyệt%', '6 Quán chịu thẳng khi đang chờ bị chặn');
  begin perform public.app_cn_qc_rut(d); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Chỉ người đề nghị%', '6b Chủ không rút hộ: ' || coalesce(loi, 'KHÔNG LỖI'));
  begin perform public.app_cn_qc_tu_choi(d, ''); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (coalesce(loi, '') like 'Ghi lời nhắn%', '6c từ chối thiếu lời: ' || coalesce(loi, 'KHÔNG LỖI'));
  perform public.app_cn_qc_tu_choi(d, 'đòi tiếp đi');
  v := public.app_cn_mo_info(b); select e into x from jsonb_array_elements(v -> 'ds') e where (e ->> 'id')::bigint = d;
  insert into kq(ok, ten) values (x -> 'qc' = 'null'::jsonb and (x -> 'tu_choi' ->> 'note') = 'đòi tiếp đi' and (select closed_at is null from public.shift_debts where id = d), '6d từ chối: nợ vẫn mở, hiện lời Chủ');

  -- 7. đề nghị lại → rút → đề nghị lại → Chủ đổi hạng mục và duyệt
  perform set_config('request.jwt.claims', json_build_object('sub', qlt.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_cn_qc_de_nghi(d, c1, 'lần 2'); perform public.app_cn_qc_rut(d);
  insert into kq(ok, ten) values ((select count(*) from public.cn_qc_de_nghi where debt_id = d and status = 'rut') = 1, '7 người đề nghị rút được');
  perform public.app_cn_qc_de_nghi(d, c1, 'lần 3');
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  eid := public.app_cn_qc_duyet(d, c2);
  insert into kq(ok, ten) values ((select collect_kind = 'quan_chiu' and closed_at is not null from public.shift_debts where id = d)
    and (select category_id = c2 and amount = 70000 and no_fund from public.fin_entries where id = eid)
    and (select status from public.cn_qc_de_nghi where debt_id = d order by id desc limit 1) = 'duyet', '7b Chủ duyệt: quán chịu 70.000 theo hạng mục Chủ chọn, không đổi quỹ');
  insert into kq(ok, ten) values (not exists (select 1 from jsonb_array_elements(public.app_cn_mo_info(b) -> 'ds') e where (e ->> 'id')::bigint = d), '7c khoản đã đóng không còn trong khung');

  -- 8. chưa đăng nhập
  perform set_config('request.jwt.claims', '', true);
  begin perform public.app_cn_mo_info(b); loi := null; exception when others then loi := sqlerrm; end;
  insert into kq(ok, ten) values (loi is not null, '8 chưa đăng nhập bị chặn');
end $t$;
select (case when ok then 'ĐẠT  ' else 'HỎNG ' end) || ten from kq order by i;
select 'TỔNG: ' || count(*) filter (where ok) || ' đạt, ' || count(*) filter (where not ok) || ' hỏng' from kq;
rollback;
