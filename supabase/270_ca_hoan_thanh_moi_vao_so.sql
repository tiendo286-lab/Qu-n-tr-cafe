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
