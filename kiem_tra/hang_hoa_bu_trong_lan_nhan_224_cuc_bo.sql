-- Bài thử cho supabase/224_hang_hoa_bu_trong_lan_nhan.sql (anh Tiến duyệt mẫu 30/11/2026): hàng thừa tính là giao bù của lần nhận trước.
-- Dữ liệu giả, REPORT>> tự hoàn tác. Chạy trên Postgres cục bộ (sau tệp 224):
--   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/may_chu_cuc_bo/chay.py kiem_tra/hang_hoa_bu_trong_lan_nhan_224_cuc_bo.sql
insert into public.pc_assign(job, branch_id, accounts) select 1, 1, array[a.id] from public.accounts a where a.login_name = 'ql1' on conflict (job, branch_id) do update set accounts = (select array_agg(distinct x) from unnest(public.pc_assign.accounts || excluded.accounts) x);   -- tệp 261 (a4.29): quản lý chỉ đối soát phiếu hàng của cơ sở được giao → giao ql1 cơ sở 1 (tự hoàn tác cùng bài)
do $$
declare chu public.accounts; ql public.accounts; nv public.accounts; rep text := ''; ok int := 0; bad int := 0; t text := public.app__nh_today();
  ra bigint; rb bigint; fa bigint; lsd bigint; kid bigint; it bigint; msg text; j jsonb; st text;
begin
  select * into chu from public.accounts where login_name = 'chu';
  select * into ql from public.accounts where login_name = 'ql1';
  select * into nv from public.accounts where login_name = 'nv6';
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);

  -- lần nhận A: Sữa đặc 12, nhận 10 → kho còn nợ 2
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXA224', 'ship_at', t || ' 07:00', 'total', 336000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'SD', 'name', 'Sữa đặc thử', 'unit', 'Hộp', 'qty', 12, 'price', 28000, 'amount', 336000))));
  select id into ra from public.delivery_invoices where doc_no = 'PXA224';
  perform public.app_gh_photo_add(ra, 'gh' || ra || '/a.jpg', array(select id from public.delivery_lines where invoice_id = ra));
  perform public.app_gh_deliv(ra, 'gh' || ra || '/hd.jpg', null);
  perform public.app_gh_receive(ra, (select jsonb_agg(jsonb_build_object('id', id, 'qty', 10)) from public.delivery_lines where invoice_id = ra), 'thiếu');
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = ra;
  perform public.app_gh_recon_done(ra);
  select id into fa from public.delivery_followups where invoice_id = ra and kind = 'bu';

  -- lần nhận B: hoá đơn Sữa đặc 14 (nhận 16), Đường 3 (nhận 4)
  perform public.app_nh_create(jsonb_build_object('branch_id', 1, 'doc_no', 'PXB224', 'ship_at', t || ' 09:00', 'total', 458000, 'lines', jsonb_build_array(
    jsonb_build_object('code', 'SD', 'name', 'Sữa đặc thử', 'unit', 'Hộp', 'qty', 14, 'price', 28000, 'amount', 392000),
    jsonb_build_object('code', 'DG', 'name', 'Đường thử', 'unit', 'Kg', 'qty', 3, 'price', 22000, 'amount', 66000))));
  select id into rb from public.delivery_invoices where doc_no = 'PXB224';
  select id into lsd from public.delivery_lines where invoice_id = rb and code = 'SD';
  perform public.app_gh_photo_add(rb, 'gh' || rb || '/a.jpg', array(select id from public.delivery_lines where invoice_id = rb));
  perform public.app_gh_deliv(rb, 'gh' || rb || '/hd.jpg', null);
  perform public.app_gh_receive(rb, (select jsonb_agg(jsonb_build_object('id', id, 'qty', case when code = 'SD' then 16 else 4 end)) from public.delivery_lines where invoice_id = rb), 'dư');
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = rb;

  -- 1. gợi ý: chỉ Sữa đặc (thừa 2, kho còn nợ 2 từ PXA224); Đường không có món nợ → không gợi ý
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  j := public.app_gh_bu_cands(rb);
  if jsonb_array_length(j) = 1 and (j -> 0 ->> 'line_id')::bigint = lsd and (j -> 0 ->> 'thua')::numeric = 2
     and (j -> 0 -> 'cands' -> 0 ->> 'followup_id')::bigint = fa and (j -> 0 -> 'cands' -> 0 ->> 'left')::numeric = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗1 gợi ý ' || j::text; end if;
  -- 2. nhân viên không ghi được; quản lý ghi quá tối đa bị chặn
  perform set_config('request.jwt.claims', json_build_object('sub', nv.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_bu_link_set(lsd, fa, 2); bad := bad + 1; rep := rep || ' ✗2 nhân viên ghi được'; exception when others then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ql.auth_user_id, 'role', 'authenticated')::text, true);
  begin perform public.app_gh_bu_link_set(lsd, fa, 3); bad := bad + 1; rep := rep || ' ✗2b ghi 3 được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%tối đa 2%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗2b ' || msg; end if; end;
  -- 3. ghi 2 → đối soát xong: món nợ PXA224 đóng (nhận bù), lần nhận bù có nguồn; phiếu con của B chỉ có Đường 1; B không sinh món lệch Sữa đặc
  perform public.app_gh_bu_link_set(lsd, fa, 2);
  perform public.app_gh_recon_done(rb);
  select id into kid from public.delivery_invoices where split_from = rb;
  select id into it from public.delivery_bu_items where followup_id = fa;
  if (select status || '/' || coalesce(resolved_how, '') from public.delivery_followups where id = fa) = 'xong/nhan_bu'
     and (select src_line_id = lsd and qty_checked = 2 and checked_at is not null from public.delivery_bu_items where id = it)
     and (select string_agg(name || '=' || trim(to_char(qty_received, 'FM990.###')), ',') from public.delivery_lines where invoice_id = kid) = 'Đường thử=1'
     and not exists (select 1 from public.delivery_followups where invoice_id = rb)
     and exists (select 1 from public.delivery_events where invoice_id = ra and kind = 'bu_trong')
     and exists (select 1 from public.delivery_events where invoice_id = rb and kind = 'bu_tinh') then ok := ok + 1;
  else bad := bad + 1; rep := rep || ' ✗3 sau đối soát: fu=' || (select status from public.delivery_followups where id = fa) || ' con=' ||
       coalesce((select string_agg(name || '=' || qty_received::text, ',') from public.delivery_lines where invoice_id = kid), '∅'); end if;
  -- 4. lần nhận bù tạo từ hàng thừa: không bỏ xác nhận được ở phần giao bù
  begin perform public.app_gh_bu_uncheck(it); bad := bad + 1; rep := rep || ' ✗4 bỏ xác nhận được';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%hàng thừa của lần nhận khác%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗4 ' || msg; end if; end;
  -- 5. mở lại đối soát B → món nợ PXA224 mở lại, lần nhận bù gỡ, số đã ghi giữ lại
  perform public.app_gh_recon_reopen(rb);
  if (select status from public.delivery_followups where id = fa) = 'cho' and not exists (select 1 from public.delivery_bu_items where followup_id = fa)
     and (select qty from public.delivery_bu_links where line_id = lsd and followup_id = fa and bu_item_id is null) = 2 then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗5 mở lại'; end if;
  -- 6. đổi còn 1 → đối soát lại: nợ còn 1, phiếu con có Sữa đặc 1 + Đường 1
  perform public.app_gh_bu_link_set(lsd, fa, 1);
  perform public.app_nh_check(l.id, null, null) from public.delivery_lines l where l.invoice_id = rb and l.checked_at is null;
  perform public.app_gh_recon_done(rb);
  select id into kid from public.delivery_invoices where split_from = rb;
  if (select status from public.delivery_followups where id = fa) = 'cho' and public.app__gh_bu_got(fa) = 1
     and (select string_agg(name || '=' || trim(to_char(qty_received, 'FM990.###')), ',' order by name collate "C") from public.delivery_lines where invoice_id = kid) = 'Sữa đặc thử=1,Đường thử=1' then ok := ok + 1;
  else bad := bad + 1; rep := rep || ' ✗6 ghi 1: got=' || public.app__gh_bu_got(fa) || ' con=' ||
       coalesce((select string_agg(name || '=' || qty_received::text, ',') from public.delivery_lines where invoice_id = kid), '∅'); end if;
  -- 7. đã đối soát xong thì không ghi được nữa
  begin perform public.app_gh_bu_link_set(lsd, fa, 1); bad := bad + 1; rep := rep || ' ✗7 ghi sau khi xong';
  exception when others then get stacked diagnostics msg = message_text; if msg like '%đã đối soát xong%' then ok := ok + 1; else bad := bad + 1; rep := rep || ' ✗7 ' || msg; end if; end;

  raise exception 'REPORT>> % — % đạt, % hỏng%', case when bad = 0 then 'ĐẠT' else 'HỎNG' end, ok, bad, rep;
end $$;
