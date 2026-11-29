-- Bài thử CỤC BỘ cho supabase/209_chan_bam_trung_tru_luong.sql: sau khi thêm khoá, Ghép ca và Gán nợ khách trả vẫn chạy như cũ.
-- Cần 2 ca thử của bam_trung_208_cuc_bo.py (998801: dư chuyển khoản 100.000) và bam_trung_209_cuc_bo.py (998802: thiếu 64.000) — chạy 2 bài đó trước.
-- REPORT>> tự hoàn tác.
do $$
declare chu public.accounts; rep text := ''; did bigint; k text; n int;
begin
  select * into chu from public.accounts where system_role = 'chu' and auth_user_id is not null order by id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', chu.auth_user_id, 'role', 'authenticated')::text, true);
  -- (a) ghép 64.000: ca thiếu 998802 ← ca dư 998801
  k := public.app_stc_gap_match(998802, 998801, 'chuyen_khoan', 64000, 'thử ghép 209');
  select count(*) into n from public.gap_matches m where m.short_report = 998802 and m.over_report = 998801 and m.amount = 64000 and m.status = 'da_duyet';
  rep := rep || case when k = 'ok' and n = 1 then 'ĐẠT' else 'HỎNG' end || ' (a) ghép ca 64.000: ' || k || ', ' || n || ' dòng ghép · ';
  rep := rep || case when public.app__stc_gap_avail(998802, 'chuyen_khoan', 'thieu') = 0 and public.app__stc_gap_avail(998801, 'chuyen_khoan', 'du') = 36000 then 'ĐẠT' else 'HỎNG' end
             || ' (b) sau ghép: ca thiếu còn ' || public.app__stc_gap_avail(998802, 'chuyen_khoan', 'thieu') || ', ca dư còn ' || public.app__stc_gap_avail(998801, 'chuyen_khoan', 'du') || ' · ';
  -- (c) ghép thêm lần nữa bị từ chối
  begin
    perform public.app_stc_gap_match(998802, 998801, 'chuyen_khoan', 64000, 'thử ghép 209 lần 2');
    rep := rep || 'HỎNG (c) ghép lần 2 vẫn được · ';
  exception when others then rep := rep || 'ĐẠT (c) ghép lần 2 bị từ chối: ' || sqlerrm || ' · ';
  end;
  -- (d) gán nợ cũ 36.000 (ghi 15/11) cho phần dư còn lại của ca 998801
  insert into public.shift_debts(branch_id, table_name, amount, note, created_by, created_at)
  values (1, 'Bàn thử 209', 36000, 'thử 209', chu.id, '2026-11-15 10:00:00') returning id into did;
  perform public.app_stc_gap_debt(998801, 'chuyen_khoan', did, 36000, 'thử gán nợ 209');
  rep := rep || case when exists (select 1 from public.shift_debts d where d.id = did and d.closed_at is not null and d.closed_report_id = 998801)
                      and public.app__stc_gap_avail(998801, 'chuyen_khoan', 'du') = 0 then 'ĐẠT' else 'HỎNG' end
             || ' (d) gán nợ 36.000: ca dư còn ' || public.app__stc_gap_avail(998801, 'chuyen_khoan', 'du');
  raise exception 'REPORT>> %', rep;
end $$;
