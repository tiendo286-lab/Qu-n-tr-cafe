-- Bài so số tệp 287 (phần SAU, đoạn kiểm của thu_sql.sh): lấy lại sau khi nạp tệp 287, bỏ các trường chữ mới, phải giống hệt bản trước.
declare q record; sau jsonb; khac int := 0; ds text := ''; n int := 0;
begin
  for q in select * from so_truoc order by k loop
    sau := case split_part(q.k, ':', 1)
             when 'stc' then public.app_stc_month(split_part(q.k, ':', 2)::bigint, split_part(q.k, ':', 3))
             when 'fin' then public.app__fin_full(split_part(q.k, ':', 2)::bigint, split_part(q.k, ':', 3))
             when 'tx' then public.app_fin_tien_xem(split_part(q.k, ':', 2)::bigint, split_part(q.k, ':', 3))
             else public.app_cn_book(split_part(q.k, ':', 2)::bigint) end;
    n := n + 1;
    if pg_temp.bo(sau) is distinct from pg_temp.bo(q.j) then khac := khac + 1; ds := ds || ' ' || q.k; end if;
  end loop;
  o := o || ' | ' || case when khac = 0 and n > 0 then 'ĐẠT' else 'HỎNG' end || ' so số trước – sau: ' || n || ' bản, khác ' || khac || ds;
end;
