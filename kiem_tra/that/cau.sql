-- CHỈ CÀI VÀO BẢN SAO TRÊN MAC (milano_<tên>) — KHÔNG phải tệp supabase/, KHÔNG chạy lên máy chủ thật.
-- Cầu nối web thử ↔ bản sao: kiem_tra/that/dung_web.sh cài tệp này rồi gọi hai hàm dưới với vai `authenticated`
-- (set role authenticated + request.jwt.claims) để quyền và RLS giống máy chủ thật.

-- Gọi hàm public.app_* với tham số có tên lấy từ p_args (như PostgREST /rpc).
create or replace function public.app__cau_goi(p_fn text, p_args jsonb) returns jsonb
language plpgsql as $$
declare
  k text[] := array(select jsonb_object_keys(coalesce(p_args, '{}'::jsonb)));
  pr record; chon oid; ten text[]; kieu oid[]; can int; tot int := 1000000;
  goi text := ''; i int; t text; r jsonb;
begin
  if coalesce(p_fn, '') !~ '^app_[a-z0-9_]+$' then
    raise exception 'Cầu nối chỉ gọi hàm app_*' using errcode = '42501';
  end if;
  for pr in
    select p.oid, p.pronargs, p.pronargdefaults, p.proargnames, p.proargmodes, p.proargtypes, p.proallargtypes
    from pg_proc p where p.proname = p_fn and p.pronamespace = 'public'::regnamespace
  loop
    -- tham số vào (bỏ OUT / TABLE), theo thứ tự
    -- proargtypes (oidvector) đánh số từ 0; proallargtypes / proargnames / proargmodes đánh số từ 1
    select array_agg(n order by o), array_agg(ty order by o) into ten, kieu
    from (select o, coalesce(pr.proargnames[o], '') n, coalesce(pr.proallargtypes[o], pr.proargtypes[o - 1]) ty
          from generate_series(1, coalesce(cardinality(pr.proallargtypes), pr.pronargs)) o
          where pr.proargmodes is null or pr.proargmodes[o] in ('i', 'b')) x;
    ten := coalesce(ten, '{}'); kieu := coalesce(kieu, '{}');
    can := pr.pronargs - pr.pronargdefaults;   -- số tham số đầu bắt buộc
    if not (k <@ ten) then continue; end if;
    if exists (select 1 from generate_series(1, can) j where not (ten[j] = any (k))) then continue; end if;
    if cardinality(ten) < tot then chon := pr.oid; tot := cardinality(ten); end if;
  end loop;
  if chon is null then
    raise exception 'Could not find the function public.%(%) in the schema cache', p_fn, array_to_string(k, ', ')
      using errcode = '42883';
  end if;
  select array_agg(n order by o), array_agg(ty order by o) into ten, kieu
  from (select o, coalesce(p.proargnames[o], '') n, coalesce(p.proallargtypes[o], p.proargtypes[o - 1]) ty
        from pg_proc p, generate_series(1, coalesce(cardinality(p.proallargtypes), p.pronargs)) o
        where p.oid = chon and (p.proargmodes is null or p.proargmodes[o] in ('i', 'b'))) x;
  for i in 1 .. coalesce(cardinality(ten), 0) loop
    if not (ten[i] = any (k)) then continue; end if;
    t := format_type(kieu[i], null);
    goi := goi || case when goi = '' then '' else ', ' end || format('%I => ', ten[i]) ||
      case
        when kieu[i] in ('json'::regtype, 'jsonb'::regtype) then format('($1->%L)::%s', ten[i], t)
        when (select typcategory from pg_type where oid = kieu[i]) = 'A'
          then format('(case when jsonb_typeof($1->%1$L) = ''array'' then array(select jsonb_array_elements_text($1->%1$L)) end)::%2$s', ten[i], t)
        else format('($1->>%L)::%s', ten[i], t)
      end;
  end loop;
  if (select prorettype from pg_proc where oid = chon) = 'void'::regtype then
    execute format('select public.%I(%s)', p_fn, goi) using p_args;
    return null;
  elsif (select proretset from pg_proc where oid = chon) then
    execute format('select coalesce(jsonb_agg(to_jsonb(r)), ''[]''::jsonb) from public.%I(%s) r', p_fn, goi) into r using p_args;
  else
    execute format('select to_jsonb(public.%I(%s))', p_fn, goi) into r using p_args;
  end if;
  return r;
end $$;

-- Đọc bảng (chỉ đọc) theo mô tả từ sb_that.js — thay cho sb.from(bảng).select(...) của supabase-js.
-- p_spec: { cols, f: [[phép, cột, giá trị, phủ định]], o: [[cột, tăng]], rng: [từ, đến], lim, cnt }
create or replace function public.app__cau_sel(p_table text, p_spec jsonb) returns jsonb
language plpgsql as $$
declare
  cols text := coalesce(p_spec->>'cols', '*'); w text := 'true'; ord text := ''; q text; f jsonb; o jsonb;
  dk text; v jsonb; rows jsonb; n bigint; lim int; off int := 0;
begin
  if coalesce(p_table, '') !~ '^[a-z_][a-z0-9_]*$' then raise exception 'Tên bảng không hợp lệ' using errcode = '42501'; end if;
  if cols ~ '^\s*[a-z_][a-z0-9_]*(\s*,\s*[a-z_][a-z0-9_]*)*\s*$' then
    cols := (select string_agg(format('%I', btrim(x)), ', ') from unnest(string_to_array(cols, ',')) x);
  else cols := '*';
  end if;
  for f in select * from jsonb_array_elements(coalesce(p_spec->'f', '[]'::jsonb)) loop
    if coalesce(f->>1, '') !~ '^[a-z_][a-z0-9_]*$' then raise exception 'Tên cột không hợp lệ' using errcode = '42501'; end if;
    v := f->2;
    dk := case f->>0
      when 'eq' then format('%I = %L', f->>1, v #>> '{}')
      when 'neq' then format('%I <> %L', f->>1, v #>> '{}')
      when 'gt' then format('%I > %L', f->>1, v #>> '{}')
      when 'gte' then format('%I >= %L', f->>1, v #>> '{}')
      when 'lt' then format('%I < %L', f->>1, v #>> '{}')
      when 'lte' then format('%I <= %L', f->>1, v #>> '{}')
      when 'like' then format('%I::text like %L', f->>1, v #>> '{}')
      when 'ilike' then format('%I::text ilike %L', f->>1, v #>> '{}')
      when 'in' then case when jsonb_array_length(v) = 0 then 'false'
                     else format('%I in (%s)', f->>1, (select string_agg(format('%L', x), ', ') from jsonb_array_elements_text(v) x)) end
      when 'is' then format('%I is %s', f->>1, case when v = 'null'::jsonb then 'null' when v = 'true'::jsonb then 'true' when v = 'false'::jsonb then 'false'
                                                 else (select null::text from (select 1/0) z) end)
      else (select null::text from (select 1/0) z)
    end;
    if coalesce((f->>3)::boolean, false) then dk := 'not (' || dk || ')'; end if;
    w := w || ' and ' || dk;
  end loop;
  for o in select * from jsonb_array_elements(coalesce(p_spec->'o', '[]'::jsonb)) loop
    if coalesce(o->>0, '') !~ '^[a-z_][a-z0-9_]*$' then raise exception 'Tên cột không hợp lệ' using errcode = '42501'; end if;
    ord := ord || case when ord = '' then ' order by ' else ', ' end || format('%I', o->>0) || case when coalesce((o->>1)::boolean, true) then '' else ' desc' end;
  end loop;
  if jsonb_typeof(p_spec->'rng') = 'array' then
    off := (p_spec->'rng'->>0)::int; lim := (p_spec->'rng'->>1)::int - off + 1;
  end if;
  if p_spec->>'lim' is not null then lim := least(coalesce(lim, (p_spec->>'lim')::int), (p_spec->>'lim')::int); end if;
  q := format('select %s from public.%I where %s%s', cols, p_table, w, ord)
       || case when lim is not null then format(' limit %s', lim) else '' end || case when off > 0 then format(' offset %s', off) else '' end;
  execute format('select coalesce(jsonb_agg(x order by i), ''[]''::jsonb) from (select to_jsonb(t) x, row_number() over () i from (%s) t) s', q) into rows;
  if coalesce((p_spec->>'cnt')::boolean, false) then
    execute format('select count(*) from public.%I where %s', p_table, w) into n;
  end if;
  return jsonb_build_object('rows', rows, 'count', n);
end $$;

revoke all on function public.app__cau_goi(text, jsonb) from public;
revoke all on function public.app__cau_sel(text, jsonb) from public;
grant execute on function public.app__cau_goi(text, jsonb) to authenticated;
grant execute on function public.app__cau_sel(text, jsonb) to authenticated;
