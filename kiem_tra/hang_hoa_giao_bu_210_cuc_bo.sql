-- Bài thử cho supabase/210_hang_hoa_giao_bu.sql (anh Tiến chốt 29/11/2026): nhận hàng giao bù gắn phiếu gốc, quản lý xác nhận, không đổi tiền.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 209, 210):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_giao_bu_210_cuc_bo.sql
-- tệp 255: xác nhận xong phải đủ ảnh — dựng ảnh cho món chưa có
create or replace function pg_temp.du_anh(i bigint) returns void language plpgsql as $$
declare p bigint; begin
  if not exists (select 1 from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id)) then return; end if;
  insert into public.delivery_receipt_photos(invoice_id, path) values (i, 'gh' || i || '/dung255.jpg') returning id into p;
  insert into public.delivery_photo_lines(photo_id, line_id) select p, l.id from public.delivery_lines l where l.invoice_id = i and not exists (select 1 from public.delivery_photo_lines x where x.line_id = l.id); end $$;
do $$
declare chu public.accounts; nv public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today(); msg text;
  inv bigint; l1 bigint; l2 bigint; f1 bigint; f2 bigint; m0 bigint; g jsonb; p1 bigint; p2 bigint; p3 bigint; it1 bigint; it2 bigint; it3 bigint; r jsonb; pth text; kinds text;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into nv from public.accounts where login_name = 'nv6';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXGB210', 'ship_at', t || ' 08:15', 'total', 90000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'B1', 'name', 'Cam thử', 'unit', 'Kg', 'qty', 5, 'price', 10000, 'amount', 50000),
    jsonb_build_object('code', 'B2', 'name', 'Sữa thử', 'unit', 'Hộp', 'qty', 4, 'price', 10000, 'amount', 40000))));
  select id into inv from public.delivery_invoices where doc_no = 'PXGB210';
  select id into l1 from public.delivery_lines where invoice_id = inv and name = 'Cam thử';
  select id into l2 from public.delivery_lines where invoice_id = inv and name = 'Sữa thử';
  perform public.app_gh_deliv(inv, null, 'quên');
  perform public.app_gh_receive(inv, jsonb_build_array(jsonb_build_object('id', l1, 'qty', 3), jsonb_build_object('id', l2, 'qty', 2)), null);
  perform public.app_nh_check(l1, null, null); perform public.app_nh_check(l2, null, null);
  perform public.app_gh_bu_file(inv, 'hd' || inv || '/a.pdf', 'a.pdf');
  perform pg_temp.du_anh(inv); perform public.app_gh_recon_done(inv);
  select id into f1 from public.delivery_followups where invoice_id = inv and line_id = l1 and kind = 'bu';
  select id into f2 from public.delivery_followups where invoice_id = inv and line_id = l2 and kind = 'bu';
  m0 := public.app__nh_month_total(1, left(t, 7));

  -- 1. danh sách kho còn nợ
  g := public.app_gh_bu_inbox(1);
  if (select count(*) from jsonb_array_elements(g -> 'owed') x where (x ->> 'invoice_id')::bigint = inv and (x ->> 'left')::numeric = 2) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 owed: ' || (g -> 'owed')::text; end if;
  -- 2. nhận quá số còn nợ bị chặn
  begin perform public.app_gh_bu_receive(1, 'gb1/x.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 3))); bad := bad + 1; rep := rep || ' ✗2 nhận quá vẫn được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%không nhận quá số còn nợ%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2 ' || msg; end if; end;
  -- 3. một món ghi hai lần trong một ảnh bị chặn
  begin perform public.app_gh_bu_receive(1, 'gb1/x.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1), jsonb_build_object('followup_id', f1, 'qty', 1))); bad := bad + 1; rep := rep || ' ✗3 trùng vẫn được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%một lần%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗3 ' || msg; end if; end;
  -- 4. cơ sở khác bị chặn; đường dẫn sai bị chặn
  begin perform public.app_gh_bu_receive(2, 'gb2/x.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1))); bad := bad + 1; rep := rep || ' ✗4 khác cơ sở vẫn được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%cơ sở khác%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 ' || msg; end if; end;
  begin perform public.app_gh_bu_receive(1, 'gh1/x.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1))); bad := bad + 1; rep := rep || ' ✗4b đường dẫn sai vẫn được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%Đường dẫn%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4b ' || msg; end if; end;
  -- 5. nhận một phần → còn nợ giảm; nhận tiếp quá phần còn lại bị chặn; nhận nốt
  p1 := public.app_gh_bu_receive(1, 'gb1/a.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1)));
  g := public.app_gh_bu_inbox(1);
  if (select (x ->> 'left')::numeric from jsonb_array_elements(g -> 'owed') x where (x ->> 'followup_id')::bigint = f1) = 1
     and jsonb_array_length(g -> 'mine') = 1 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 left: ' || g::text; end if;
  begin perform public.app_gh_bu_receive(1, 'gb1/x.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 2))); bad := bad + 1; rep := rep || ' ✗5b nhận trùng vượt số nợ';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%không nhận quá số còn nợ%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5b ' || msg; end if; end;
  p2 := public.app_gh_bu_receive(1, 'gb1/b.jpg', jsonb_build_array(jsonb_build_object('followup_id', f1, 'qty', 1)));
  select id into it1 from public.delivery_bu_items where photo_id = p1; select id into it2 from public.delivery_bu_items where photo_id = p2;
  g := public.app_gh_bu_inbox(1);
  if not exists (select 1 from jsonb_array_elements(g -> 'owed') x where (x ->> 'followup_id')::bigint = f1)
     and (select status from public.delivery_followups where id = f1) = 'cho' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5c nhận đủ mà còn hiện nợ / đã đóng sớm'; end if;
  -- 6. phiếu gốc hiện lại cho quản lý; phần giao bù của phiếu
  if (select (x ->> 'bu_wait')::int from jsonb_array_elements(public.app_gh_bu_pending()) x where (x ->> 'id')::bigint = inv) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6 pending: ' || public.app_gh_bu_pending()::text; end if;
  if (select jsonb_array_length(x -> 'items') from jsonb_array_elements(public.app_gh_bu_of(inv)) x where (x ->> 'followup_id')::bigint = f1) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗6b of'; end if;
  -- 7. xác nhận: chưa đủ thì còn chờ, đủ thì đóng bằng nhận bù; phiếu gốc vẫn đối soát xong
  r := public.app_gh_bu_check(it1, null, null);
  if (r ->> 'closed')::boolean = false and (select status from public.delivery_followups where id = f1) = 'cho' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 đóng sớm'; end if;
  r := public.app_gh_bu_check(it2, null, null);
  if (r ->> 'closed')::boolean and (select status || '/' || resolved_how from public.delivery_followups where id = f1) = 'xong/nhan_bu'
     and (select recon_at is not null from public.delivery_invoices where id = inv) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7b không đóng'; end if;
  -- 8. tiền phải trả kho không đổi
  if public.app__nh_month_total(1, left(t, 7)) = m0 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗8 tiền đổi ' || m0 || ' → ' || public.app__nh_month_total(1, left(t, 7)); end if;
  -- 9. kế toán Hoàn tác món đóng bằng nhận bù bị chặn
  begin perform public.app_gh_fu_undo(f1); bad := bad + 1; rep := rep || ' ✗9 hoàn tác được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%nhận hàng giao bù%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗9 ' || msg; end if; end;
  -- 10. bỏ xác nhận → mở lại; sửa số thiếu ghi chú bị chặn; sửa số có ghi chú → còn nợ phần chênh
  perform public.app_gh_bu_uncheck(it2);
  if (select status from public.delivery_followups where id = f1) = 'cho' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗10 bỏ xác nhận không mở lại'; end if;
  begin perform public.app_gh_bu_check(it2, 0.5, null); bad := bad + 1; rep := rep || ' ✗10b sửa số không ghi chú';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%ghi chú lý do%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗10b ' || msg; end if; end;
  perform public.app_gh_bu_check(it2, 0.5, 'chỉ có nửa ký');
  g := public.app_gh_bu_inbox(1);
  if (select (x ->> 'left')::numeric from jsonb_array_elements(g -> 'owed') x where (x ->> 'followup_id')::bigint = f1) = 0.5 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗10c left sau sửa'; end if;
  begin perform public.app_gh_bu_check(it2, 3, 'thử quá'); bad := bad + 1; rep := rep || ' ✗10d ghi quá số nợ';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%không ghi quá số còn nợ%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗10d ' || msg; end if; end;
  -- 11. mở lại đối soát phiếu gốc bị chặn
  begin perform public.app_gh_recon_reopen(inv); bad := bad + 1; rep := rep || ' ✗11 mở lại được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%hàng giao bù%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗11 ' || msg; end if; end;
  -- 12. món đã có lần nhận bù: kế toán ghép tay / huỷ bị chặn
  p3 := public.app_gh_bu_receive(1, 'gb1/c.jpg', jsonb_build_array(jsonb_build_object('followup_id', f2, 'qty', 2)));
  select id into it3 from public.delivery_bu_items where photo_id = p3;
  begin perform public.app_gh_fu_resolve(f2, l1, null, null, null); bad := bad + 1; rep := rep || ' ✗12 ghép tay được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã có lần nhận hàng giao bù%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗12 ' || msg; end if; end;
  begin perform public.app_gh_fu_cancel(f2, 'thử'); bad := bad + 1; rep := rep || ' ✗12b huỷ được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã có lần nhận hàng giao bù%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗12b ' || msg; end if; end;
  -- 13. xoá: ảnh đã xác nhận bị chặn; ảnh chưa xác nhận xoá được, trả đường dẫn, nợ hiện lại
  begin perform public.app_gh_bu_del(p1); bad := bad + 1; rep := rep || ' ✗13 xoá ảnh đã xác nhận';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã xác nhận%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗13 ' || msg; end if; end;
  pth := public.app_gh_bu_del(p3);
  g := public.app_gh_bu_inbox(1);
  if pth = 'gb1/c.jpg' and (select (x ->> 'left')::numeric from jsonb_array_elements(g -> 'owed') x where (x ->> 'followup_id')::bigint = f2) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗13b xoá'; end if;
  -- 14. lịch sử phiếu gốc có đủ dấu
  select string_agg(distinct x ->> 'kind', ',' order by x ->> 'kind') into kinds from jsonb_array_elements(public.app_gh_history(inv)) x where x ->> 'kind' like 'bu_%';
  if kinds = 'bu_bo_soat,bu_nhan,bu_soat,bu_xoa' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗14 lịch sử: ' || coalesce(kinds, '∅'); end if;
  -- 15. kho tệp: gb<cơ sở có thật> được, cơ sở không có thì không
  if public.app__storage_gb_upload('gb1/a.jpg') and not public.app__storage_gb_upload('gb999/a.jpg') and not public.app__storage_gb_upload('gh1/a.jpg') then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗15 kho tệp'; end if;
  -- 16. Kiểm soát thấy thông tin nhận bù
  if (select (x ->> 'bu_got')::numeric from jsonb_array_elements(public.app_gh_control(1, left(t, 7)) -> 'open') x where (x ->> 'id')::bigint = f1) = 1.5 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗16 control'; end if;
  -- 17. nhân viên: xem được danh sách nợ, không xác nhận được
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin g := public.app_gh_bu_inbox(null); ok := ok + 1; exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗17 nv inbox: ' || msg; end;
  begin perform public.app_gh_bu_check(it1, null, null); bad := bad + 1; rep := rep || ' ✗17b nhân viên xác nhận được';
  exception when others then ok := ok + 1; end;
  if public.app_gh_bu_pending() = '[]'::jsonb then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗17c nhân viên thấy pending'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- 18. Chủ xoá phiếu gốc: không lỗi, dòng nhận bù mất theo
  begin perform public.app_nh_delete(inv);
    if not exists (select 1 from public.delivery_bu_items where invoice_id = inv) then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗18 còn sót'; end if;
  exception when others then get stacked diagnostics msg = message_text; bad := bad + 1; rep := rep || ' ✗18 ' || msg; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
