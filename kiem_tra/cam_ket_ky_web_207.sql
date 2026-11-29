-- Bài thử cho supabase/207_cam_ket_ky_web.sql (29/11/2026). Tự hoàn tác (RAISE EXCEPTION 'REPORT>> …').
-- Cục bộ (seed: NV Cấp 1 A5, NV mới A6, Kế toán A7), chạy sau tệp 207 ×2:
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/cam_ket_ky_web_207.sql
do $$
declare rep text := ''; j jsonb; r jsonb; e text; c public.employee_commitments; login text := 'request.jwt.claims';
  u_kt text := '00000000-0000-0000-0000-000000000007'; u_c1 text := '00000000-0000-0000-0000-000000000005'; u_nv text := '00000000-0000-0000-0000-000000000006';
  sig text := 'data:image/png;base64,' || repeat('iVBORw0KGgoAAAANSUhEUgAA', 12); d1 bigint; d2 bigint;
begin
  delete from public.employee_commitments where employee_id in (5, 6);
  update public.docs set published_version = 0 where kind = 'noi_quy';
  insert into public.docs(kind, title, published_title, published_version, published_at) values ('noi_quy', 'Bài thử 1', 'Bài thử 1', 2, public.vn_now_text()) returning id into d1;
  insert into public.docs(kind, title, published_title, published_version, published_at) values ('noi_quy', 'Bài thử 2', 'Bài thử 2', 1, public.vn_now_text()) returning id into d2;
  delete from public.doc_reads where employee_id in (5, 6);
  insert into public.doc_reads(doc_id, employee_id, version, read_at) values (d1, 6, 2, public.vn_now_text()), (d2, 6, 0, public.vn_now_text());

  -- (1) chưa đọc đủ (bài 2 mới đọc bản cũ): không ký được
  perform set_config(login, json_build_object('sub', u_nv, 'role', 'authenticated')::text, true);
  j := public.app_tl_my_commit();
  e := null; begin perform public.app_tl_sign(sig); exception when others then e := sqlerrm; end;
  rep := rep || E'\n' || case when e like '%đọc đủ nội quy%' and (j ->> 'read')::int = 1 and (j ->> 'total')::int = 2 and j ->> 'status' = 'chua_ky' then 'ĐẠT' else 'HỎNG' end
    || format(' (1) chưa đọc đủ: chặn ký, của tôi báo đã đọc 1/2 — %s · %s', coalesce(e, 'KHÔNG chặn'), j);
  update public.doc_reads set version = 1 where doc_id = d2 and employee_id = 6;

  -- (2) chữ ký sai dạng / rỗng: chặn
  e := null; begin perform public.app_tl_sign('data:image/jpeg;base64,' || repeat('A', 400)); exception when others then e := sqlerrm; end;
  rep := rep || E'\n' || case when e like '%không hợp lệ%' then 'ĐẠT' else 'HỎNG' end || format(' (2) chữ ký sai dạng: chặn — %s', coalesce(e, 'KHÔNG chặn'));
  e := null; begin perform public.app_tl_sign(''); exception when others then e := sqlerrm; end;
  rep := rep || E'\n' || case when e like '%không hợp lệ%' then 'ĐẠT' else 'HỎNG' end || format(' (2b) chữ ký rỗng: chặn — %s', coalesce(e, 'KHÔNG chặn'));

  -- (3) đọc đủ: ký được; ghi đủ tên, giờ, danh sách bài / bản
  j := public.app_tl_sign(sig);
  select * into c from public.employee_commitments where employee_id = 6;
  rep := rep || E'\n' || case when c.status = 'da_ky_nop' and c.via = 'web' and c.signature = sig and c.signed_at is not null and c.signed_name is not null
      and jsonb_array_length(c.signed_docs) = 2 and (c.signed_docs -> 0 ->> 'version')::int = 2 and j ->> 'signed_at' = c.signed_at then 'ĐẠT' else 'HỎNG' end
    || format(' (3) ký trên web: trạng thái %s, cách %s, %s bài', c.status, c.via, jsonb_array_length(coalesce(c.signed_docs, '[]')));

  -- (4) ký đè: chặn; của tôi báo đã ký web
  e := null; begin perform public.app_tl_sign(sig); exception when others then e := sqlerrm; end;
  j := public.app_tl_my_commit();
  rep := rep || E'\n' || case when e like '%đã ký cam kết rồi%' and j ->> 'via' = 'web' and j ->> 'signed_at' is not null then 'ĐẠT' else 'HỎNG' end || format(' (4) ký lần hai: chặn — %s', coalesce(e, 'KHÔNG chặn'));

  -- (5) xem bản đã ký: chính mình được; nhân viên khác bị chặn; kế toán được
  j := public.app_tl_signed(6);
  perform set_config(login, json_build_object('sub', u_c1, 'role', 'authenticated')::text, true);
  e := null; begin perform public.app_tl_signed(6); exception when others then e := sqlerrm; end;
  perform set_config(login, json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  r := public.app_tl_signed(6);
  rep := rep || E'\n' || case when j ->> 'signature' = sig and e like '%không có quyền xem%' and r ->> 'signature' = sig and jsonb_array_length(r -> 'docs') = 2 then 'ĐẠT' else 'HỎNG' end
    || format(' (5) xem chữ ký: mình + kế toán được, người khác chặn — %s', coalesce(e, 'KHÔNG chặn'));

  -- (6) trang theo dõi có cách ký, không kèm hình
  j := public.app_tl_follow();
  select x into r from jsonb_array_elements(j -> 'rows') x where (x ->> 'employee_id')::bigint = 6;
  rep := rep || E'\n' || case when r ->> 'commit_via' = 'web' and r ->> 'commit' = 'da_ky_nop' and not (r ? 'signature') and (r ->> 'commit_due')::date >= date '2026-12-11' then 'ĐẠT' else 'HỎNG' end
    || format(' (6) trang theo dõi: cách ký %s, hạn %s', r ->> 'commit_via', r ->> 'commit_due');

  -- (7) kế toán bấm lại Đã ký cho người ký web: vẫn là ký web, chữ ký còn
  perform public.app_tl_set_commit(6, 'da_ky_nop', null);
  select * into c from public.employee_commitments where employee_id = 6;
  rep := rep || E'\n' || case when c.via = 'web' and c.signature = sig then 'ĐẠT' else 'HỎNG' end || ' (7) đánh dấu lại Đã ký: giữ chữ ký web';

  -- (8) về Chưa ký: gỡ chữ ký; nhân viên ký lại được
  perform public.app_tl_set_commit(6, 'chua_ky', null);
  select * into c from public.employee_commitments where employee_id = 6;
  perform set_config(login, json_build_object('sub', u_nv, 'role', 'authenticated')::text, true);
  j := public.app_tl_sign(sig);
  rep := rep || E'\n' || case when c.status = 'chua_ky' and c.via is null and c.signature is null and c.signed_at is null and c.signed_docs is null
      and (select via = 'web' from public.employee_commitments where employee_id = 6) then 'ĐẠT' else 'HỎNG' end || ' (8) về Chưa ký: gỡ chữ ký, ký lại được';

  -- (9) ký giấy: via = giay; web cũ gửi "Đã ký, chưa nộp" vẫn nhận; người ký giấy không ký web đè
  perform set_config(login, json_build_object('sub', u_kt, 'role', 'authenticated')::text, true);
  perform public.app_tl_set_commit(5, 'da_ky_chua_nop', null);
  select * into c from public.employee_commitments where employee_id = 5;
  perform public.app_tl_set_commit(5, 'da_ky_nop', null);
  rep := rep || E'\n' || case when c.status = 'da_ky_chua_nop' and c.via is null
      and (select status = 'da_ky_nop' and via = 'giay' and signature is null from public.employee_commitments where employee_id = 5) then 'ĐẠT' else 'HỎNG' end || ' (9) ký giấy: ghi cách ký giấy; trạng thái cũ vẫn nhận';
  perform set_config(login, json_build_object('sub', u_c1, 'role', 'authenticated')::text, true);
  e := null; begin perform public.app_tl_sign(sig); exception when others then e := sqlerrm; end;
  rep := rep || E'\n' || case when e like '%đã ký cam kết rồi%' then 'ĐẠT' else 'HỎNG' end || format(' (9b) người đã ký giấy ký web: chặn — %s', coalesce(e, 'KHÔNG chặn'));

  -- (10) quyền gọi
  rep := rep || E'\n' || case when not has_function_privilege('anon', 'public.app_tl_sign(text)', 'execute') and not has_function_privilege('anon', 'public.app_tl_signed(bigint)', 'execute')
      and not has_function_privilege('authenticated', 'public.app__tl_unread(bigint)', 'execute') and has_function_privilege('authenticated', 'public.app_tl_sign(text)', 'execute')
      and (select count(*) from public.app_migrations where file = '207_cam_ket_ky_web.sql') = 1 then 'ĐẠT' else 'HỎNG' end || ' (10) khách không gọi được; hàm nội bộ không lộ; sổ tệp có 207';
  raise exception 'REPORT>> %', rep;
end $$;
