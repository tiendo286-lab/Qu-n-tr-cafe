-- CHẠY THỬ tệp 270 trên máy chủ thật: đọc số trước, nạp nguyên tệp, đọc số sau; khối luôn kết thúc bằng lỗi REPORT>> nên TỰ HOÀN TÁC. Không in tên người.
-- So từng quán: tồn quỹ tiền mặt / tài khoản cuối 30/11 và hôm nay (ĐỔI đúng bằng tiền các ca chưa Hoàn thành đối soát), lãi tạm tính tháng 11 và 12 (phải y nguyên),
-- dấu vân bảng công tháng 11 (phải y nguyên). Sau khi nạp: số ca chờ đối soát mỗi tháng (ca_cho) và "lệch sổ – quỹ" (tồn cuối của sổ tháng do web cộng lại
-- theo luật mới so với tồn quỹ máy chủ — phải 0).
-- Sinh bằng kiem_tra/chay_thu_270_sinh.py — sửa tệp SQL thì sinh lại. Chạy ngoài giờ giao ca.
set local lock_timeout = '3s'; set local statement_timeout = '120s';
do $thu270$
declare u text; b record; kq text := ''; s jsonb; bc1 text; bc2 text; nay text := to_char(public.vn_now(), 'YYYY-MM-DD'); th text; pm text; cuoi text; so bigint;
begin
  select a.auth_user_id::text into u from public.accounts a where a.system_role = 'chu' and coalesce(a.locked, 0) = 0 and a.auth_user_id is not null order by a.id limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true);
  create temp table _s270(lan int, noi text, muc text, so bigint) on commit drop;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s270 values (1, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (1, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (1, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (1, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (1, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (1, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  bc1 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  execute $nap0$
-- 270 — Luật chốt tiền, đợt 1 (anh Tiến chốt 03/12/2026): ca HOÀN THÀNH đối soát thì tiền mới vào sổ.
-- Thiết kế: tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md (luật 3 + Q2). Đụng VÙNG KHOÁ 1 (tiền đối soát).
--  1. Tồn quỹ: tiền của ca chỉ tính khi ca có dấu Hoàn thành (stc_ca_done). Công thức tiền mỗi ca GIỮ NGUYÊN, chuyển sang app__fund_ca_all;
--     app__fund_ca chỉ còn lọc. Tệp sau muốn đổi công thức thì đổi app__fund_ca_all.
--  2. Sổ thu chi tháng (app_stc_month): tồn đầu tháng bỏ khoản của ca chưa Hoàn thành; trả thêm ca_cho = các ca đã gửi phiếu, chưa Hoàn thành của tháng
--     (web tách khoản của các ca đó khỏi mọi phép cộng và hiện mờ).
--  Ca Hoàn thành bị Mở lại → mất dấu stc_ca_done → tiền tự rời sổ tới khi Hoàn thành lại (Q2).
-- Chạy lại nhiều lần không sao. Không đổi dữ liệu.
set local lock_timeout = '3s';
do $d270$
declare d text; a text; n int;
begin
  -- 1. giữ nguyên công thức dưới tên app__fund_ca_all (chỉ làm một lần)
  if not exists (select 1 from pg_proc p where p.proname = 'app__fund_ca_all' and p.pronamespace = 'public'::regnamespace) then
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'app__fund_ca' and p.pronamespace = 'public'::regnamespace;
    if d is null or position('FUNCTION public.app__fund_ca(' in d) = 0 then raise exception '270: không thấy app__fund_ca'; end if;
    execute replace(d, 'FUNCTION public.app__fund_ca(', 'FUNCTION public.app__fund_ca_all(');
  end if;
  -- 2. app_stc_month: tồn đầu tháng + ca_cho
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'app_stc_month' and p.pronamespace = 'public'::regnamespace;
  if position($v$'ca_cho'$v$ in d) = 0 then
    foreach a in array array[$v$from allit x where x.pm = 'tm' and x.d < d0)$v$, $v$from allit x where x.pm = 'ck' and x.d < d0)$v$] loop
      n := (length(d) - length(replace(d, a, ''))) / length(a);
      if n <> 1 then raise exception '270: app_stc_month đổi khác dự kiến (tồn đầu, % chỗ)', n; end if;
      d := replace(d, a, left(a, length(a) - 1) || $v$ and (x.ca is null or exists (select 1 from public.stc_ca_done dn where dn.report_id = x.ca)))$v$);
    end loop;
    a := $v$return res || jsonb_build_object('bank_ca',$v$;
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception '270: app_stc_month đổi khác dự kiến (dòng trả về, % chỗ)', n; end if;
    d := replace(d, a, $v$return res || jsonb_build_object('ca_cho', coalesce((select jsonb_agg(x.id order by x.work_date, x.id) from public.shift_reports x
      where x.branch_id = p_branch and x.status = 'hoan_thanh' and x.work_date between d0 and d1
        and not exists (select 1 from public.stc_ca_done dn where dn.report_id = x.id)), '[]'::jsonb)) || jsonb_build_object('bank_ca',$v$);
    execute d;
  end if;
end $d270$;

create or replace function public.app__fund_ca(p_branch bigint, p_from text, p_to text)
 returns table(d text, report_id bigint, shift text, pm text, amount bigint, that bigint, ql boolean)
 language sql stable security definer set search_path to 'public' as $f270$
  select c.d, c.report_id, c.shift, c.pm, c.amount, c.that, c.ql
    from public.app__fund_ca_all(p_branch, p_from, p_to) c
   where exists (select 1 from public.stc_ca_done dn where dn.report_id = c.report_id)
$f270$;
revoke all on function public.app__fund_ca_all(bigint, text, text) from public, anon, authenticated;
revoke all on function public.app__fund_ca(bigint, text, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('270_ca_hoan_thanh_moi_vao_so.sql') on conflict (file) do nothing;

$nap0$;
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    insert into _s270 values (2, b.ma, '1 TM 30/11', public.app__fund_balance(b.id, 'tien_mat', '2026-11-30')), (2, b.ma, '2 TK 30/11', public.app__fund_balance(b.id, 'chuyen_khoan', '2026-11-30')),
      (2, b.ma, '3 TM nay', public.app__fund_balance(b.id, 'tien_mat', nay)), (2, b.ma, '4 TK nay', public.app__fund_balance(b.id, 'chuyen_khoan', nay)),
      (2, b.ma, '5 lãi T11', (public.app__fin_full(b.id, '2026-11') #>> '{totals,profit}')::bigint), (2, b.ma, '6 lãi T12', (public.app__fin_full(b.id, '2026-12') #>> '{totals,profit}')::bigint);
  end loop;
  bc2 := md5((public.app_bang_cong('2026-11') - 'at')::text);
  for b in select id, coalesce(display_code, code) ma from public.branches where status = 'Đang hoạt động' order by id loop
    kq := kq || chr(10) || b.ma || ': ' || (select string_agg(a.muc || ' ' || a.so || case when a.so is distinct from c.so then ' → ' || coalesce(c.so::text, '?') else ' (y nguyên)' end, ' · ' order by a.muc)
      from _s270 a join _s270 c on c.lan = 2 and c.noi = a.noi and c.muc = a.muc where a.lan = 1 and a.noi = b.ma);
    foreach th in array array['2026-11', '2026-12'] loop
      s := public.app_stc_month(b.id, th); cuoi := least(s ->> 'to', nay);
      kq := kq || chr(10) || '   ' || th || ': ' || jsonb_array_length(s -> 'ca_cho') || ' ca chờ đối soát';
      foreach pm in array array['tm', 'ck'] loop
        -- web cộng: tồn đầu tháng + các khoản không huỷ, không thuộc ca chờ
        select coalesce((s #>> array['opening', pm])::bigint, 0) + coalesce(sum(case when x ->> 'book' = 'thu' then 1 else -1 end * (x ->> 'amount')::bigint), 0) into so
          from jsonb_array_elements(s -> 'items') x
         where x ->> 'pm' = pm and coalesce((x ->> 'void')::boolean, false) = false and x ->> 'date' <= cuoi
           and not (x ->> 'ca_id' is not null and (s -> 'ca_cho') @> to_jsonb((x ->> 'ca_id')::bigint));
        kq := kq || ' · lệch sổ – quỹ ' || pm || ' ' || (so - public.app__fund_balance(b.id, case pm when 'tm' then 'tien_mat' else 'chuyen_khoan' end, cuoi));
      end loop;
    end loop;
  end loop;
  raise exception 'REPORT>> bảng công T11 %', case when bc1 = bc2 then 'Y NGUYÊN' else 'ĐỔI !!!' end || kq;
end $thu270$;
