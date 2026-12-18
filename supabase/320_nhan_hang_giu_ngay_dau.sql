-- 320_nhan_hang_giu_ngay_dau.sql — Nhân viên sửa báo nhận muộn: GIỮ ngày / giờ / người nhận lần đầu (anh Tiến chọn 18/12/2026 "Giữ ngày nhận lần đầu").
--  Trước: mỗi lần nhân viên gửi lại báo nhận (app_gh_receive) thì received_by / received_at / received_date đổi thành người + giờ + ngày sửa;
--         phiếu nhận không hoá đơn (app_gh_receipt_save) đổi received_at.
--  Nay:   lần nhận đầu ghi như cũ; các lần sửa sau giữ nguyên ba ô đó, ghi giờ sửa vào cột mới sua_at (người sửa vẫn ở sua_by).
--  Dấu "có người vừa sửa thì báo tải lại" (tệp 243) chuyển từ received_at sang coalesce(sua_at, received_at): web gửi dấu = sua_at nếu có, không thì received_at.
--  Không đổi tiền, quyền, số lượng; chỉ giữ thông tin lần nhận đầu. Chạy lại nhiều lần không sao. Cần tệp 318 chạy trước (app__nh_json đã có khối ivt_at).
alter table public.delivery_invoices add column if not exists sua_at text;

create or replace function public.app__gh_seen(i delivery_invoices, p_lines jsonb, p_seen text) returns void
language plpgsql stable security definer set search_path to 'public' as $function$
declare n text; tk text := coalesce(i.sua_at, i.received_at, '');   -- tệp 320: dấu = giờ sửa gần nhất, chưa ai sửa thì giờ nhận
begin
  if p_seen is null then return; end if;   -- web cũ không gửi dấu phiên bản
  if tk <> p_seen
     and not coalesce(i.sua_by = (public.app_account()).id and i.sua_tu = p_seen, false) then   -- chính mình gửi lại (lần trước đã lưu mà mất mạng): không tự chặn
    raise exception 'Có người vừa sửa lúc % — tải lại trang rồi sửa tiếp (%).', coalesce(nullif(substr(tk, 12, 5), ''), 'vừa xong'), coalesce(public.app__acc_name(coalesce(i.sua_by, i.received_by)), 'người khác');
  end if;
  if p_lines is null then return; end if;
  select l.name into n from public.delivery_lines l where l.invoice_id = i.id and not exists (select 1 from jsonb_array_elements(p_lines) y where (y ->> 'id')::bigint = l.id) order by l.id limit 1;
  if n is not null then raise exception 'Có người vừa thêm món "%" vào lần nhận này — tải lại trang rồi gửi.', n; end if;
end $function$;

do $$ declare d text;
  r1 text := $v$received_by = a.id, received_at = public.vn_now_text(), received_date = public.app__nh_today(),$v$;
  r2 text := $v$sua_by = a.id, sua_tu = coalesce(i.received_at, ''),$v$;
  s1 text := $v$received_at = public.vn_now_text(), sua_by = a.id, sua_tu = coalesce(i.received_at, ''),$v$;
  j1 text := $v$jsonb_build_object('ivt_at', i.ivt_at,$v$;
begin
  -- báo nhận có hoá đơn: lần đầu ghi người / giờ / ngày nhận, lần sau giữ, ghi giờ sửa
  d := pg_get_functiondef('public.app_gh_receive(bigint,jsonb,text,text)'::regprocedure);
  if position('sua_at' in d) = 0 then
    if (length(d) - length(replace(d, r1, ''))) / length(r1) <> 1 or (length(d) - length(replace(d, r2, ''))) / length(r2) <> 1 then raise exception '320: app_gh_receive đổi khác dự kiến'; end if;
    d := replace(d, r1, $v$received_by = case when i.received_at is null then a.id else coalesce(i.received_by, a.id) end, received_at = coalesce(i.received_at, public.vn_now_text()),
         received_date = case when i.received_at is null then public.app__nh_today() else coalesce(i.received_date, public.app__nh_today()) end /*tệp 320: sửa muộn giữ lần nhận đầu*/,$v$);
    d := replace(d, r2, $v$sua_by = a.id, sua_tu = coalesce(i.sua_at, i.received_at, ''), sua_at = case when i.received_at is null then null else public.vn_now_text() end,$v$);
    execute d;
  end if;
  -- phiếu nhận không hoá đơn: sửa giữ giờ nhận, ghi giờ sửa
  d := pg_get_functiondef('public.app_gh_receipt_save(bigint,bigint,jsonb,text,text)'::regprocedure);
  if position('sua_at' in d) = 0 then
    if (length(d) - length(replace(d, s1, ''))) / length(s1) <> 1 then raise exception '320: app_gh_receipt_save đổi khác dự kiến'; end if;
    execute replace(d, s1, $v$sua_at = public.vn_now_text(), sua_by = a.id, sua_tu = coalesce(i.sua_at, i.received_at, '') /*tệp 320*/,$v$);
  end if;
  -- dữ liệu trang: thêm sua_at (web lấy làm dấu khi gửi lại)
  d := pg_get_functiondef('public.app__nh_json'::regproc);
  if position('''sua_at''' in d) = 0 then
    if (length(d) - length(replace(d, j1, ''))) / length(j1) <> 1 then raise exception '320: app__nh_json đổi khác dự kiến'; end if;
    execute replace(d, j1, $v$jsonb_build_object('sua_at', i.sua_at, 'ivt_at', i.ivt_at,$v$);
  end if;
end $$;

insert into public.app_migrations(file) values ('320_nhan_hang_giu_ngay_dau.sql') on conflict (file) do nothing;
