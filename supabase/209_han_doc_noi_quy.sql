-- 209: Hạn đọc nội quy = 12 ngày, cùng mốc với hạn ký cam kết (anh Tiến chốt 29/11/2026).
-- Trước: hạn đọc = ngày đăng bài + 12 (bài đăng từ lâu thì người mới vào / người cũ bị "quá hạn" ngay).
-- Nay: hạn đọc của một người = mốc muộn nhất trong (ngày đăng bài, ngày vào làm, 29/11/2026) + 12 ngày.
--      Việc "Nhắc đọc nội quy" của Kế toán: mốc muộn nhất trong (ngày đăng bài, 29/11/2026) + 12 ngày.
-- Chỉ vá 2 dòng tính hạn trong app_today_me (bản đang chạy), không đổi phần khác. Chạy lại nhiều lần không sao.
do $$
declare d text; o1 text; n1 text; o2 text; n2 text;
begin
  d := pg_get_functiondef('public.app_today_me()'::regprocedure);
  o1 := $a$'due', min(left(d.published_at, 10)::date) filter (where r.doc_id is null) + 12,$a$;
  n1 := $a$'due', min(greatest(left(d.published_at, 10)::date, public.app__tl_commit_due(me) - 12)) filter (where r.doc_id is null) + 12,$a$;
  o2 := $a$'due', left(d.published_at, 10)::date + 12, 'unread', x.n)$a$;
  n2 := $a$'due', greatest(left(d.published_at, 10)::date, date '2026-11-29') + 12, 'unread', x.n)$a$;
  if position(n1 in d) > 0 and position(n2 in d) > 0 then return; end if;
  if position(n1 in d) = 0 then
    if position(o1 in d) = 0 then raise exception '209: không tìm thấy dòng hạn đọc nội quy trong app_today_me'; end if;
    d := replace(d, o1, n1);
  end if;
  if position(n2 in d) = 0 then
    if position(o2 in d) = 0 then raise exception '209: không tìm thấy dòng hạn nhắc đọc nội quy trong app_today_me'; end if;
    d := replace(d, o2, n2);
  end if;
  execute d;
end $$;

insert into public.app_migrations(file) values ('209_han_doc_noi_quy.sql') on conflict (file) do nothing;
