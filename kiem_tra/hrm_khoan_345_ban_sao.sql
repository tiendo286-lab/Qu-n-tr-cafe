-- Bài thử tệp 345 (khoản cộng / trừ HRM nhập tay: không tự nhập / sửa / xoá khoản của mình, khoản của Quản lý tổng chỉ Chủ,
-- chặn tháng đã chốt bảng công, mỗi lần thêm / sửa / xoá ghi một dòng nhật ký) trên BẢN SAO:
--   ~/Milano_tien_ich/ban_sao/sql_bs.sh <tên> kiem_tra/hrm_khoan_345_ban_sao.sql
-- Mỗi ý in NOTICE "ĐẠT …" / "HỎNG …", cuối bài in "TỔNG 345: … ĐẠT, … HỎNG". Cả bài chạy trong một giao dịch rồi ROLLBACK (tự hoàn tác).
-- Người, tài khoản, khoản đều tự dựng (tên bịa "… thử 345 …"); tháng thử: 2030-01 (đang mở) và 2030-02 (dựng dấu đã chốt bảng công).
-- Trước khi có tệp 345: K2, K3, K4, K5b, K6 và các ý đếm nhật ký HỎNG (đúng — luật chưa có).
\set ON_ERROR_STOP 0
\o /dev/null
begin;
create temp sequence dat345; create temp sequence hong345;   -- dãy số không lùi khi một khối thử bị hoàn tác giữa chừng
create temp table t345(k text primary key, v bigint, t text) on commit drop;
create or replace function pg_temp.dat(p_ten text, p_ok boolean, p_info text default '') returns void language plpgsql as $f$
begin if coalesce(p_ok, false) then perform nextval('dat345'); raise notice 'ĐẠT %', p_ten;
      else perform nextval('hong345'); raise notice 'HỎNG % — %', p_ten, coalesce(p_info, ''); end if; end $f$;
create or replace function pg_temp.vai_id(p bigint) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts where id = p), 'role', 'authenticated')::text, false); end $f$;
-- lưu / xoá: trả câu lỗi (rỗng = được)
create or replace function pg_temp.luu(p_id bigint, p_emp bigint, p_ngay text, p_cs text, p_cong boolean, p_tien bigint, p_ly_do text default 'thử 345') returns jsonb language plpgsql as $f$
begin return jsonb_build_object('r', public.app_bc_hrm_khoan_save(p_id, p_emp, p_ngay, p_cs, p_cong, p_tien, p_ly_do));
exception when others then return jsonb_build_object('loi', sqlerrm); end $f$;
create or replace function pg_temp.xoa(p_id bigint) returns text language plpgsql as $f$
begin perform public.app_bc_hrm_khoan_del(p_id); return null; exception when others then return sqlerrm; end $f$;
create or replace function pg_temp.nk(p_action text default null) returns bigint language sql as $f$
  select count(*) from public.audit_log where action like 'hrm\_khoan\_%' and (p_action is null or action = p_action) $f$;
create or replace function pg_temp.nv345(p_duoi text) returns bigint language sql as $f$
  insert into public.employees(code, name, rank) values ('T345' || p_duoi || '_' || substr(gen_random_uuid()::text, 1, 6), 'NV thử 345 ' || p_duoi, '1') returning id $f$;

-- ---- dựng dữ liệu thử (ở khối riêng để các khối sau dùng chung) ----
do $$
declare ea bigint; eb bigint; ec bigint; ed bigint; ee bigint; x bigint;
begin
  ea := pg_temp.nv345('A'); eb := pg_temp.nv345('B'); ec := pg_temp.nv345('C'); ed := pg_temp.nv345('D'); ee := pg_temp.nv345('E');
  -- thêm nhân viên thì máy chủ tự tạo tài khoản (trigger employee_account) → đổi vai cho tài khoản đó
  update public.accounts set system_role = 'ql_tong', auth_user_id = gen_random_uuid(), display_name = 'QLT thử 345 A' where employee_id = ea;
  update public.accounts set system_role = 'ql_tong', auth_user_id = gen_random_uuid(), display_name = 'QLT thử 345 B' where employee_id = eb;
  update public.accounts set system_role = 'nv', auth_user_id = gen_random_uuid(), display_name = 'NV thử 345 C' where employee_id = ec;
  update public.accounts set system_role = 'ql_tong', auth_user_id = gen_random_uuid(), display_name = 'QLT thử 345 D (đã khoá)', locked = 1 where employee_id = ed;
  insert into t345(k, v) values ('ea', ea), ('eb', eb), ('ec', ec), ('ed', ed), ('ee', ee);
  insert into t345(k, v) select 'qa', id from public.accounts where employee_id = ea;
  insert into t345(k, v) select 'qb', id from public.accounts where employee_id = eb;
  insert into t345(k, v) select 'nc', id from public.accounts where employee_id = ec;
  insert into public.accounts(system_role, auth_user_id, display_name) values ('chu', gen_random_uuid(), 'Chủ thử 345') returning id into x;
  insert into t345(k, v) values ('chu', x);
  insert into public.accounts(system_role, auth_user_id, display_name) values ('ql_tong', gen_random_uuid(), 'QLT thử 345 không hồ sơ') returning id into x;
  insert into t345(k, v) values ('qf', x);
  insert into t345(k, t) select 'cs1', code from public.branches order by id limit 1;
  insert into t345(k, t) select 'cs2', code from public.branches order by id offset 1 limit 1;
  -- tháng thử: 2030-01 đang mở, 2030-02 đã chốt bảng công (chưa ai mở lại)
  delete from public.luong_mo_khoa where month in ('2030-01', '2030-02');
  delete from public.luong_chot where month in ('2030-01', '2030-02');
  insert into public.luong_chot(month) values ('2030-02');
  delete from public.bc_hrm_khoan where left(ngay, 7) in ('2030-01', '2030-02');
end $$;

do $$
declare
  M_MINH  constant text := 'Khoản của chính bạn — chỉ Chủ nhập, sửa, xoá.';
  M_QLT   constant text := 'Khoản của Quản lý tổng — chỉ Chủ nhập, sửa, xoá.';
  M_THANG constant text := 'Tháng 02/2030 đã chốt bảng công — Chủ Mở lại rồi mới thêm, sửa, xoá khoản.';
  M_HRM   constant text := 'Khoản đã lên HRM — không sửa được. Muốn bỏ: anh tự xoá phiếu trên HRM rồi bấm Xoá.';
  M_QUYEN constant text := 'Bạn không có quyền thực hiện thao tác này.';
  ea bigint := (select v from t345 where k = 'ea'); eb bigint := (select v from t345 where k = 'eb'); ec bigint := (select v from t345 where k = 'ec');
  ed bigint := (select v from t345 where k = 'ed'); ee bigint := (select v from t345 where k = 'ee');
  qa bigint := (select v from t345 where k = 'qa'); qb bigint := (select v from t345 where k = 'qb'); nc bigint := (select v from t345 where k = 'nc');
  chu bigint := (select v from t345 where k = 'chu'); qf bigint := (select v from t345 where k = 'qf');
  cs1 text := (select t from t345 where k = 'cs1'); cs2 text := (select t from t345 where k = 'cs2');
  j jsonb; e text; n0 bigint; k1 bigint; k4 bigint; k6 bigint; k7 bigint; k8 bigint; k9 bigint; x bigint; r public.bc_hrm_khoan; nk public.audit_log; s text;
begin
  begin
    -- K0 nhân viên thường: vẫn câu quyền cũ (kiểm quyền sẵn có đứng trước)
    perform pg_temp.vai_id(nc); n0 := pg_temp.nk();
    j := pg_temp.luu(null, ee, '2030-01-05', cs1, true, 10000);
    perform pg_temp.dat('K0 nhân viên thường thêm khoản → câu quyền cũ, 0 nhật ký', j ->> 'loi' = M_QUYEN and pg_temp.nk() = n0, j::text);

    -- K1 Quản lý tổng thêm khoản cho nhân viên khác, tháng mở → được + 1 dòng nhật ký hrm_khoan_them
    perform pg_temp.vai_id(qa); n0 := pg_temp.nk();
    j := pg_temp.luu(null, ec, '2030-01-05', cs1, true, 10000, 'thử 345 mở cửa sớm');
    k1 := (j #>> '{r,id}')::bigint;
    select * into r from public.bc_hrm_khoan where id = k1;
    perform pg_temp.dat('K1 Quản lý tổng thêm cho nhân viên khác, tháng mở → được', j ? 'r' and r.employee_id = ec and r.by_account = qa and r.tien = 10000 and r.cong and r.ngay = '2030-01-05', j::text);
    perform pg_temp.dat('K1b kết quả trả về giữ nguyên dạng (id, e, d, cs, cong, tien, ly_do, at, by)',
      (select array_agg(z order by z) from jsonb_object_keys(j -> 'r') z) = array['at', 'by', 'cong', 'cs', 'd', 'e', 'id', 'ly_do', 'tien']
      and (j #>> '{r,e}')::bigint = ec and j #>> '{r,d}' = '2030-01-05' and j #>> '{r,cs}' = cs1 and (j #>> '{r,tien}')::bigint = 10000 and j #>> '{r,ly_do}' = 'thử 345 mở cửa sớm', j::text);
    select * into nk from public.audit_log where action = 'hrm_khoan_them' order by id desc limit 1;
    s := format('id=%s nv=%s cs=%s ngay=2030-01-05 cong tien=10000', k1, ec, cs1);
    perform pg_temp.dat('K1c đúng 1 dòng nhật ký hrm_khoan_them, chi tiết chỉ mã số', pg_temp.nk() = n0 + 1 and pg_temp.nk('hrm_khoan_them') >= 1 and nk.detail = s and nk.account_id = qa,
      format('thêm %s dòng · chi tiết "%s" · cần "%s"', pg_temp.nk() - n0, nk.detail, s));

    -- K2 Quản lý tổng thêm cho chính mình → chặn, 0 khoản mới, 0 nhật ký
    n0 := pg_temp.nk();
    j := pg_temp.luu(null, ea, '2030-01-05', cs1, true, 20000);
    perform pg_temp.dat('K2 Quản lý tổng thêm cho chính mình → chặn, 0 khoản mới, 0 nhật ký',
      j ->> 'loi' = M_MINH and not exists (select 1 from public.bc_hrm_khoan where employee_id = ea) and pg_temp.nk() = n0, j::text);
    delete from public.bc_hrm_khoan where employee_id = ea;   -- (trước tệp 345 khoản lọt) dọn để các ý sau không lẫn

    -- K2c Quản lý tổng không gắn hồ sơ nhân viên: thêm cho nhân viên thường được (không kẹt vì mã nhân viên rỗng), thêm cho Quản lý tổng khác vẫn chặn
    perform pg_temp.vai_id(qf);
    j := pg_temp.luu(null, ee, '2030-01-07', cs1, false, 5000);
    perform pg_temp.dat('K2c Quản lý tổng không gắn hồ sơ thêm cho nhân viên thường → được', j ? 'r', j::text);
    j := pg_temp.luu(null, ea, '2030-01-07', cs1, false, 5000);
    perform pg_temp.dat('K2d Quản lý tổng không gắn hồ sơ thêm cho Quản lý tổng → chặn', j ->> 'loi' = M_QLT, j::text);
    delete from public.bc_hrm_khoan where employee_id = ea;

    -- K3 sửa khoản của người khác sang chính mình → chặn, khoản giữ nguyên
    perform pg_temp.vai_id(qa); n0 := pg_temp.nk();
    j := pg_temp.luu(k1, ea, '2030-01-05', cs1, true, 10000);
    select * into r from public.bc_hrm_khoan where id = k1;
    perform pg_temp.dat('K3 sửa khoản của người khác sang chính mình → chặn, khoản giữ nguyên', j ->> 'loi' = M_MINH and r.employee_id = ec and pg_temp.nk() = n0, j::text);
    update public.bc_hrm_khoan set employee_id = ec, by_account = qa where id = k1;   -- (trước tệp 345 đã đổi) trả lại

    -- K5 Chủ thêm cho Quản lý tổng → được (khoản này dùng cho K4, K5b)
    perform pg_temp.vai_id(chu); n0 := pg_temp.nk();
    j := pg_temp.luu(null, ea, '2030-01-08', cs1, true, 30000);
    k4 := (j #>> '{r,id}')::bigint;
    perform pg_temp.dat('K5 Chủ thêm cho Quản lý tổng → được, 1 nhật ký', j ? 'r' and exists (select 1 from public.bc_hrm_khoan where id = k4 and employee_id = ea and by_account = chu) and pg_temp.nk() = n0 + 1, j::text);

    -- K4 Quản lý tổng xoá / sửa khoản của chính mình (Chủ đã nhập) → chặn
    perform pg_temp.vai_id(qa); n0 := pg_temp.nk();
    e := pg_temp.xoa(k4);
    perform pg_temp.dat('K4 Quản lý tổng xoá khoản của chính mình (Chủ nhập) → chặn, khoản còn', e = M_MINH and exists (select 1 from public.bc_hrm_khoan where id = k4) and pg_temp.nk() = n0, e);
    if not exists (select 1 from public.bc_hrm_khoan where id = k4) then   -- (trước tệp 345 đã xoá) dựng lại
      insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account) values (ea, '2030-01-08', cs1, true, 30000, 'thử 345', chu) returning id into k4;
    end if;
    n0 := pg_temp.nk();
    j := pg_temp.luu(k4, ea, '2030-01-08', cs1, true, 99000);
    select * into r from public.bc_hrm_khoan where id = k4;
    perform pg_temp.dat('K4b Quản lý tổng sửa tiền khoản của chính mình → chặn, tiền giữ nguyên', j ->> 'loi' = M_MINH and r.tien = 30000 and pg_temp.nk() = n0, j::text);
    j := pg_temp.luu(k4, ec, '2030-01-08', cs1, true, 30000);
    select * into r from public.bc_hrm_khoan where id = k4;
    perform pg_temp.dat('K4c Quản lý tổng đổi khoản của chính mình sang người khác → chặn (xét người cũ)', j ->> 'loi' = M_MINH and r.employee_id = ea, j::text);
    update public.bc_hrm_khoan set employee_id = ea, tien = 30000, by_account = chu where id = k4;

    -- K5b Quản lý tổng thứ hai với khoản của Quản lý tổng kia → chặn cả thêm, sửa, xoá, sửa sang
    perform pg_temp.vai_id(qb); n0 := pg_temp.nk();
    j := pg_temp.luu(null, ea, '2030-01-09', cs1, true, 40000);
    perform pg_temp.dat('K5b Quản lý tổng thứ hai thêm cho Quản lý tổng kia → chặn', j ->> 'loi' = M_QLT and not exists (select 1 from public.bc_hrm_khoan where employee_id = ea and id <> k4), j::text);
    delete from public.bc_hrm_khoan where employee_id = ea and id <> k4;
    j := pg_temp.luu(k4, ea, '2030-01-08', cs1, true, 99000);
    select * into r from public.bc_hrm_khoan where id = k4;
    perform pg_temp.dat('K5c Quản lý tổng thứ hai sửa khoản của Quản lý tổng kia → chặn', j ->> 'loi' = M_QLT and r.tien = 30000, j::text);
    update public.bc_hrm_khoan set tien = 30000, by_account = chu where id = k4;
    j := pg_temp.luu(k1, ea, '2030-01-05', cs1, true, 10000);
    select * into r from public.bc_hrm_khoan where id = k1;
    perform pg_temp.dat('K5d Quản lý tổng thứ hai sửa khoản của nhân viên sang Quản lý tổng kia → chặn', j ->> 'loi' = M_QLT and r.employee_id = ec, j::text);
    update public.bc_hrm_khoan set employee_id = ec, by_account = qa where id = k1;
    e := pg_temp.xoa(k4);
    perform pg_temp.dat('K5e Quản lý tổng thứ hai xoá khoản của Quản lý tổng kia → chặn, 0 nhật ký', e = M_QLT and exists (select 1 from public.bc_hrm_khoan where id = k4) and pg_temp.nk() = n0, e);
    if not exists (select 1 from public.bc_hrm_khoan where id = k4) then
      insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account) values (ea, '2030-01-08', cs1, true, 30000, 'thử 345', chu) returning id into k4;
    end if;
    -- K5f tài khoản Quản lý tổng đã khoá không còn tính là "khoản của Quản lý tổng"
    j := pg_temp.luu(null, ed, '2030-01-09', cs1, true, 1000);
    perform pg_temp.dat('K5f khoản của người có tài khoản Quản lý tổng đã khoá → Quản lý tổng khác thêm được', j ? 'r', j::text);
    -- K5g Chủ sửa, xoá khoản của Quản lý tổng → được
    perform pg_temp.vai_id(chu);
    j := pg_temp.luu(k4, ea, '2030-01-08', cs1, true, 31000);
    e := pg_temp.xoa(k4);
    perform pg_temp.dat('K5g Chủ sửa rồi xoá khoản của Quản lý tổng → được', j ? 'r' and e is null and not exists (select 1 from public.bc_hrm_khoan where id = k4), coalesce(j ->> 'loi', e));

    -- K6 tháng đã chốt bảng công (có luong_chot, không luong_mo_khoa) → chặn thêm / sửa / xoá, kể cả Chủ
    insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account) values (ec, '2030-02-11', cs1, true, 70000, 'thử 345 tháng chốt', chu) returning id into k6;
    n0 := pg_temp.nk();
    perform pg_temp.vai_id(qa);
    j := pg_temp.luu(null, ec, '2030-02-10', cs1, true, 1000);
    perform pg_temp.dat('K6a Quản lý tổng thêm vào tháng đã chốt → chặn', j ->> 'loi' = M_THANG, j::text);
    j := pg_temp.luu(k1, ec, '2030-02-10', cs1, true, 10000);
    select * into r from public.bc_hrm_khoan where id = k1;
    perform pg_temp.dat('K6b sửa ngày khoản sang tháng đã chốt → chặn, ngày giữ nguyên', j ->> 'loi' = M_THANG and r.ngay = '2030-01-05', j::text);
    update public.bc_hrm_khoan set ngay = '2030-01-05' where id = k1;
    e := pg_temp.xoa(k6);
    perform pg_temp.dat('K6c Quản lý tổng xoá khoản trong tháng đã chốt → chặn', e = M_THANG and exists (select 1 from public.bc_hrm_khoan where id = k6), e);
    if not exists (select 1 from public.bc_hrm_khoan where id = k6) then
      insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account) values (ec, '2030-02-11', cs1, true, 70000, 'thử 345 tháng chốt', chu) returning id into k6;
    end if;
    perform pg_temp.vai_id(chu);
    j := pg_temp.luu(null, ec, '2030-02-10', cs1, true, 1000);
    perform pg_temp.dat('K6d Chủ thêm vào tháng đã chốt → cũng chặn', j ->> 'loi' = M_THANG, j::text);
    j := pg_temp.luu(k6, ec, '2030-02-11', cs1, true, 71000);
    select * into r from public.bc_hrm_khoan where id = k6;
    perform pg_temp.dat('K6e Chủ sửa tiền khoản trong tháng đã chốt → chặn', j ->> 'loi' = M_THANG and r.tien = 70000, j::text);
    j := pg_temp.luu(k6, ec, '2030-01-11', cs1, true, 70000);
    select * into r from public.bc_hrm_khoan where id = k6;
    perform pg_temp.dat('K6f Chủ dời khoản từ tháng đã chốt sang tháng mở → chặn (xét ngày cũ)', j ->> 'loi' = M_THANG and r.ngay = '2030-02-11', j::text);
    update public.bc_hrm_khoan set ngay = '2030-02-11', tien = 70000 where id = k6;
    e := pg_temp.xoa(k6);
    perform pg_temp.dat('K6g Chủ xoá khoản trong tháng đã chốt → chặn', e = M_THANG and exists (select 1 from public.bc_hrm_khoan where id = k6), e);
    if not exists (select 1 from public.bc_hrm_khoan where id = k6) then
      insert into public.bc_hrm_khoan(employee_id, ngay, branch, cong, tien, ly_do, by_account) values (ec, '2030-02-11', cs1, true, 70000, 'thử 345 tháng chốt', chu) returning id into k6;
    end if;
    delete from public.bc_hrm_khoan where left(ngay, 7) = '2030-02' and id <> k6;
    perform pg_temp.dat('K6h cả K6: 0 dòng nhật ký', pg_temp.nk() = n0, format('thêm %s dòng', pg_temp.nk() - n0));

    -- K7 Chủ Mở lại tháng (thêm dòng luong_mo_khoa) → thêm / sửa / xoá được lại
    insert into public.luong_mo_khoa(month, reason, by_account) values ('2030-02', 'thử 345', chu);
    n0 := pg_temp.nk();
    perform pg_temp.vai_id(qa);
    j := pg_temp.luu(null, ec, '2030-02-12', cs1, false, 2000);
    k7 := (j #>> '{r,id}')::bigint;
    perform pg_temp.dat('K7a tháng đã chốt được Chủ Mở lại → Quản lý tổng thêm được', j ? 'r' and exists (select 1 from public.bc_hrm_khoan where id = k7), j::text);
    j := pg_temp.luu(k6, ec, '2030-02-11', cs1, true, 71000);
    perform pg_temp.dat('K7b … sửa được', j ? 'r' and (select tien from public.bc_hrm_khoan where id = k6) = 71000, j::text);
    perform pg_temp.vai_id(chu);
    e := pg_temp.xoa(k6);
    perform pg_temp.dat('K7c … xoá được, cả K7 đúng 3 dòng nhật ký', e is null and not exists (select 1 from public.bc_hrm_khoan where id = k6) and pg_temp.nk() = n0 + 3, coalesce(e, format('thêm %s dòng', pg_temp.nk() - n0)));

    -- K8 sửa, xoá hợp lệ → mỗi lần đúng 1 dòng nhật ký đúng tên; các việc sẵn có của hàm vẫn chạy (huỷ việc máy còn chờ, bỏ dấu đẩy lên HRM)
    perform pg_temp.vai_id(qa);
    insert into public.bc_hrm_xong(month, k, by_account) values ('2030-01', 'dkt:' || k1, qa), ('2030-01', 'kt:' || k1, qa);
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, cs, tien, trang) values (date '2029-12-31', 'kh:' || k1, 'cong', 'kh', ec, 'T345', 'NV thử 345 C', '2030-01-05', cs1, 10000, 'cho');
    n0 := pg_temp.nk();
    j := pg_temp.luu(k1, ee, '2030-01-06', cs2, false, 25000, 'thử 345 sửa');
    select * into r from public.bc_hrm_khoan where id = k1;
    perform pg_temp.dat('K8a sửa hợp lệ (đổi người, ngày, cơ sở, cộng → trừ, tiền) → lưu đúng', j ? 'r' and r.employee_id = ee and r.ngay = '2030-01-06' and r.branch = cs2 and not r.cong and r.tien = 25000 and r.ly_do = 'thử 345 sửa' and r.by_account = qa, j::text);
    select * into nk from public.audit_log where action = 'hrm_khoan_sua' order by id desc limit 1;
    s := format('id=%s nv=%s→%s cs=%s→%s ngay=2030-01-05→2030-01-06 cong→tru tien=10000→25000', k1, ec, ee, cs1, cs2);
    perform pg_temp.dat('K8b đúng 1 dòng nhật ký hrm_khoan_sua, ghi cũ → mới', pg_temp.nk() = n0 + 1 and nk.detail = s and nk.account_id = qa, format('thêm %s dòng · chi tiết "%s" · cần "%s"', pg_temp.nk() - n0, nk.detail, s));
    perform pg_temp.dat('K8c sửa: việc máy còn chờ → huỷ, bỏ dấu đẩy lên HRM (như cũ)',
      (select trang from public.hrm_sua_so where k = 'kh:' || k1) = 'huy' and not exists (select 1 from public.bc_hrm_xong where k = 'dkt:' || k1) and exists (select 1 from public.bc_hrm_xong where k = 'kt:' || k1), '');
    n0 := pg_temp.nk();
    j := pg_temp.luu(k1, ee, '2030-01-06', cs2, false, 30000, 'thử 345 sửa');
    select * into nk from public.audit_log where action = 'hrm_khoan_sua' order by id desc limit 1;
    s := format('id=%s nv=%s cs=%s ngay=2030-01-06 tru tien=25000→30000', k1, ee, cs2);
    perform pg_temp.dat('K8d chỉ sửa tiền → 1 dòng nhật ký, chỉ tiền có cũ → mới', pg_temp.nk() = n0 + 1 and nk.detail = s, format('thêm %s dòng · chi tiết "%s" · cần "%s"', pg_temp.nk() - n0, nk.detail, s));
    insert into public.bc_hrm_xong(month, k, by_account) values ('2030-01', 'dkt:' || k1, qa) on conflict do nothing;
    n0 := pg_temp.nk();
    e := pg_temp.xoa(k1);
    select * into nk from public.audit_log where action = 'hrm_khoan_xoa' order by id desc limit 1;
    s := format('id=%s nv=%s cs=%s ngay=2030-01-06 tru tien=30000', k1, ee, cs2);
    perform pg_temp.dat('K8e xoá hợp lệ → khoản mất, đúng 1 dòng nhật ký hrm_khoan_xoa', e is null and not exists (select 1 from public.bc_hrm_khoan where id = k1) and pg_temp.nk() = n0 + 1 and nk.detail = s and nk.account_id = qa,
      coalesce(e, format('thêm %s dòng · chi tiết "%s" · cần "%s"', pg_temp.nk() - n0, nk.detail, s)));
    perform pg_temp.dat('K8f xoá: bỏ dấu "đã làm" và dấu đẩy lên HRM của khoản (như cũ)', not exists (select 1 from public.bc_hrm_xong where k in ('kt:' || k1, 'dkt:' || k1)), '');
    perform pg_temp.dat('K8g nhật ký không có tên người, không có lý do', not exists (select 1 from public.audit_log where action like 'hrm\_khoan\_%' and detail ilike '%thử%'), '');

    -- K9 khoản đã lên HRM: vẫn câu cũ khi sửa; xoá vẫn được (việc máy → đã hoàn) và có nhật ký
    perform pg_temp.vai_id(chu);
    j := pg_temp.luu(null, ec, '2030-01-15', cs1, true, 15000);
    k9 := (j #>> '{r,id}')::bigint;
    insert into public.hrm_sua_so(tu, k, loai, nguon, emp, ma, ten, ngay, cs, tien, trang) values (date '2030-01-14', 'kh:' || k9, 'cong', 'kh', ec, 'T345', 'NV thử 345 C', '2030-01-15', cs1, 15000, 'da_lam');
    n0 := pg_temp.nk();
    j := pg_temp.luu(k9, ec, '2030-01-15', cs1, true, 16000);
    perform pg_temp.dat('K9a Chủ sửa khoản đã lên HRM → câu cũ "Khoản đã lên HRM…", 0 nhật ký', j ->> 'loi' = M_HRM and (select tien from public.bc_hrm_khoan where id = k9) = 15000 and pg_temp.nk() = n0, j::text);
    perform pg_temp.vai_id(qa);
    j := pg_temp.luu(k9, ec, '2030-01-15', cs1, true, 16000);
    perform pg_temp.dat('K9b Quản lý tổng sửa khoản đã lên HRM (của người khác) → câu cũ', j ->> 'loi' = M_HRM, j::text);
    n0 := pg_temp.nk();
    e := pg_temp.xoa(k9);
    perform pg_temp.dat('K9c xoá khoản đã lên HRM → được, việc máy thành "đã hoàn", 1 nhật ký', e is null and not exists (select 1 from public.bc_hrm_khoan where id = k9)
      and (select trang from public.hrm_sua_so where k = 'kh:' || k9) = 'da_hoan' and pg_temp.nk() = n0 + 1, e);
    -- K9d khoản không còn: sửa báo câu cũ, xoá không lỗi và không ghi nhật ký
    n0 := pg_temp.nk();
    j := pg_temp.luu(k9, ec, '2030-01-15', cs1, true, 16000);
    e := pg_temp.xoa(k9);
    perform pg_temp.dat('K9d khoản không còn: sửa → "Khoản này không còn — tải lại trang.", xoá → không lỗi, 0 nhật ký',
      j ->> 'loi' = 'Khoản này không còn — tải lại trang.' and e is null and pg_temp.nk() = n0, coalesce(j ->> 'loi', e));
    -- K9e các câu kiểm ô nhập cũ vẫn còn
    j := pg_temp.luu(null, ec, '2030-01-15', cs1, true, 0);
    e := j ->> 'loi';
    j := pg_temp.luu(null, ec, '2030-13-40', cs1, true, 1000);
    perform pg_temp.dat('K9e câu kiểm ô nhập cũ còn nguyên (số tiền, ngày)', e = 'Số tiền phải lớn hơn 0 và không quá 50.000.000đ.' and j ->> 'loi' = 'Ngày không hợp lệ.', coalesce(e, '') || ' | ' || coalesce(j ->> 'loi', ''));
  exception when others then perform pg_temp.dat('lỗi giữa chừng', false, sqlerrm); end;
end $$;

-- K10 gọi thẳng như web (câu lệnh ngoài cùng, không lồng trong khối thử) → app_log vẫn nhận, đúng 1 dòng mỗi thao tác
select pg_temp.vai_id((select v from t345 where k = 'qa'));
insert into t345(k, v) select 'n10', pg_temp.nk();
insert into t345(k, v) select 'k10', (public.app_bc_hrm_khoan_save(null, (select v from t345 where k = 'ec'), '2030-01-20', (select t from t345 where k = 'cs1'), true, 1000, 'thử 345 gọi thẳng') ->> 'id')::bigint;
insert into t345(k, v) select 'n10b', pg_temp.nk();
select public.app_bc_hrm_khoan_save((select v from t345 where k = 'k10'), (select v from t345 where k = 'ec'), '2030-01-20', (select t from t345 where k = 'cs1'), true, 2000, 'thử 345 gọi thẳng');
insert into t345(k, v) select 'n10c', pg_temp.nk();
select public.app_bc_hrm_khoan_del((select v from t345 where k = 'k10'));
do $$
declare n0 bigint := (select v from t345 where k = 'n10'); n1 bigint := (select v from t345 where k = 'n10b'); n2 bigint := (select v from t345 where k = 'n10c'); k bigint := (select v from t345 where k = 'k10');
begin
  perform pg_temp.dat('K10 gọi thẳng như web: thêm, sửa, xoá → mỗi lần đúng 1 dòng nhật ký', k is not null and n1 = n0 + 1 and n2 = n1 + 1 and pg_temp.nk() = n2 + 1
    and (select count(*) from public.audit_log where detail like 'id=' || k || ' %' and action in ('hrm_khoan_them', 'hrm_khoan_sua', 'hrm_khoan_xoa')) = 3,
    format('đếm %s → %s → %s → %s', n0, n1, n2, pg_temp.nk()));
  raise notice 'TỔNG 345: % ĐẠT, % HỎNG', (select last_value - (not is_called)::int from dat345), (select last_value - (not is_called)::int from hong345);
end $$;
rollback;
