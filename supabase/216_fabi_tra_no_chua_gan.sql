-- Tệp 216 (anh Tiến chốt 29/11/2026): ca TRƯỚC 15/11 mà Fabi ghi "khách trả nợ" trong ca nhiều hơn số khoản nợ đã gắn vào ca trên web
-- → phần chênh là tiền PHẢI CÓ trong két / tài khoản của ca (trước đây web bỏ qua nên ca báo "khớp" trong khi phiếu Fabi báo thiếu —
--   ca Tối 14/11 LHP: Fabi −108.000, web 0).
--   • app__ca_fabi_no(ca): phần Fabi ghi khách trả nợ mà web chưa gắn khoản nợ nào (tiền mặt / chuyển khoản). Từ ca 15/11 luôn 0
--     (Fabi đã tắt "khách thanh toán nợ" — app__fabi_tra_no_on).
--   • app__ca_money: trừ phần đó khỏi tm_left / ck_left (bảng Chênh lệch tiền, Hoàn thành đối soát, đèn tự đối soát đều đọc hàm này).
--   • app_stc_month: thêm dòng thu "Khách trả nợ theo Fabi (chưa gắn khoản nợ)" vào ca → dòng "Ca thiếu tiền" của ca tự hiện đúng.
--   Khi quản lý gắn đúng khoản nợ khách đã trả vào ca (Khách trả nợ cũ trong ca) thì phần chênh tự về 0, không tính hai lần.
-- VÙNG KHOÁ (cách tính tiền đối soát) — đã báo anh Tiến trong chat 29/11, anh đồng ý "đổi cách tính chung".
-- Vá bằng thay chuỗi trên bản đang chạy (giữ mọi bản vá trước). Chạy lại nhiều lần không sao.

create or replace function public.app__ca_fabi_no(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.shift_reports; f_tm bigint := 0; f_ck bigint := 0; c_tm bigint := 0; c_ck bigint := 0; tn jsonb;
begin
  select * into r from public.shift_reports where id = p_id;
  if r.id is null or not public.app__fabi_tra_no_on(r.work_date) then return jsonb_build_object('tm', 0, 'ck', 0); end if;
  select case when jsonb_typeof(f.tra_no) = 'array' then f.tra_no end into tn from public.fabi_shifts f
   where f.report_id = r.id or (f.report_id is null and f.branch_id = r.branch_id and f.work_date = r.work_date and f.shift = r.shift)
   order by (f.report_id = r.id) desc nulls last limit 1;
  if tn is null or jsonb_array_length(tn) = 0 then return jsonb_build_object('tm', 0, 'ck', 0); end if;
  select coalesce(sum((t ->> 'amount')::bigint) filter (where lower(t ->> 'method') !~ '(chuyển|chuyen)'), 0),
         coalesce(sum((t ->> 'amount')::bigint) filter (where lower(t ->> 'method') ~ '(chuyển|chuyen)'), 0)
    into f_tm, f_ck from jsonb_array_elements(tn) t;
  -- khoản nợ hoá đơn khách đã trả, gắn vào ca (tiền khách trả tiền mượn thì Fabi không biết → không tính)
  select coalesce(sum(amount) filter (where collect_kind = 'tien_mat'), 0), coalesce(sum(amount) filter (where collect_kind = 'chuyen_khoan'), 0)
    into c_tm, c_ck from public.shift_debts where closed_report_id = p_id and coalesce(kind, 'bill') <> 'muon';
  return jsonb_build_object('tm', greatest(f_tm - c_tm, 0), 'ck', greatest(f_ck - c_ck, 0));
end $$;
revoke execute on function public.app__ca_fabi_no(bigint) from public, anon, authenticated;

do $$
declare src text; new text;
begin
  -- 1) app__ca_money
  src := pg_get_functiondef('public.app__ca_money(bigint)'::regprocedure);
  if position('app__ca_fabi_no' in src) = 0 then
    new := src;
    new := replace(new, 'nh jsonb; hg bigint := 0; ns text;',
      'nh jsonb; hg bigint := 0; ns text; fn jsonb := public.app__ca_fabi_no(p_id); fn_tm bigint; fn_ck bigint;   -- tệp 216');
    new := replace(new, 'tm_left := cc - op - pc - tm_mv - col_tm;',
      'fn_tm := coalesce((fn ->> ''tm'')::bigint, 0); fn_ck := coalesce((fn ->> ''ck'')::bigint, 0);
  tm_left := cc - op - pc - tm_mv - col_tm - fn_tm;');
    new := replace(new, 'ck_nv := rt - pt - ck_mv - col_ck + ck_new;', 'ck_nv := rt - pt - ck_mv - col_ck - fn_ck + ck_new;');
    new := replace(new, '(b ->> ''received'')::bigint - pt - ck_mv - col_ck + ck_new end;', '(b ->> ''received'')::bigint - pt - ck_mv - col_ck - fn_ck + ck_new end;');
    new := replace(new, '''ck_expected'', pt + ck_mv + col_ck - ck_new);', '''ck_expected'', pt + ck_mv + col_ck + fn_ck - ck_new, ''fabi_no_tm'', fn_tm, ''fabi_no_ck'', fn_ck);');
    if (length(new) - length(replace(new, 'fn_tm', ''))) / 5 <> 4 or (length(new) - length(replace(new, 'fn_ck', ''))) / 5 <> 6 then
      raise exception 'Tệp 216: app__ca_money đã đổi khác, không vá được — xem lại.';
    end if;
    execute new;
  end if;
  -- 2) app_stc_month
  src := (select pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'app_stc_month');
  if position('app__ca_fabi_no' in src) = 0 then
    new := replace(src, '    union all   -- quản lý thu nợ ngoài ca',
'    union all   -- tệp 216: Fabi ghi khách trả nợ trong ca nhưng web chưa gắn khoản nợ nào → tiền phải có của ca
    select r.work_date, r.id, ''thu'', fv.pm, ''no'', fv.amt, ''Khách trả nợ theo Fabi (chưa gắn khoản nợ)'', ''Fabi ghi khách trả nợ trong ca'',
           null, null, true, true, null, null, false, null, ''fn:'' || r.id || '':'' || fv.pm, ''fabi_no''
      from r cross join lateral (select public.app__ca_fabi_no(r.id) j) fq
      cross join lateral (values (''tm'', (fq.j ->> ''tm'')::bigint), (''ck'', (fq.j ->> ''ck'')::bigint)) fv(pm, amt)
     where fv.amt > 0
    union all   -- quản lý thu nợ ngoài ca');
    if new = src then raise exception 'Tệp 216: app_stc_month đã đổi khác, không vá được — xem lại.'; end if;
    execute new;
  end if;
end $$;

insert into public.app_migrations(file) values ('216_fabi_tra_no_chua_gan.sql') on conflict (file) do nothing;
