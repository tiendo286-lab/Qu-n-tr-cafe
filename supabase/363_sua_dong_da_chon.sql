-- 363_sua_dong_da_chon.sql — "Sửa các dòng đã chọn": Chủ cho máy sửa HRM một số dòng TRƯỚC khi Chốt ngày (anh Tiến chốt 28/12/2026:
-- "t muốn sửa những dòng t tích, sửa luôn, dòng chưa chắc sẽ k sửa" → chọn bằng nút: có nút "Sửa các dòng đã chọn" · dòng máy đã sửa thì khoá ·
-- chỉ Chủ bấm). VÙNG KHOÁ 2 (phần lương) — đã báo anh trong chat 28/12, anh "đồng ý".
-- Trước tệp này máy chỉ nhận việc của ngày đã Chốt ngày (mà Chốt ngày đòi mọi dòng chọn xong). Nay:
--   1. hrm_sua_so.som = việc Chủ cho làm trước khi chốt ngày; app_hrm_may_viec đưa cho máy cả việc som (ngày chưa chốt), ngay_nut thêm ngày có việc som đang chờ.
--   2. bln_dong_khoa: dòng máy đã nhận việc → khoá các khoá chọn của dòng (app_bc_hrm_xong từ chối) tới khi Chủ Mở lại dòng hoặc Chốt ngày.
--   3. app_bln_sua_som (chỉ Chủ): ngày đã qua, chưa chốt, Quản lý tổng đã duyệt hết buổi, file HRM đã mới sau ngày đó (đúng điều kiện của Chốt ngày) —
--      ghi việc vào sổ bằng app__bln_so_them (mọi kiểm tra việc / số tiền giữ nguyên), đánh dấu som, khoá dòng, ghi Lịch sử sửa HRM; thử lại việc lỗi (p_lai).
--   4. app_bln_dong_mo (chỉ Chủ): mở lại một dòng — huỷ việc còn chờ của dòng, việc máy đã làm giữ nguyên trong sổ (Chốt ngày sau này so lại như thường).
--   5. app_hrm_may_ket: việc som cũng ghi Lịch sử sửa HRM; app_bln_ngay_doc trả thêm 'khoa'; app_bln_ngay_chot bỏ khoá dòng của ngày (cả ngày đã khoá).
-- Các hàm cũ viết lại NGUYÊN VĂN bản đang chạy trên máy chủ (28/12/2026), chỉ thêm đúng các dòng ghi "tệp 363".
-- Chạy nhiều lần không lỗi. KHÔNG đổi cách tính giờ / lương / x2 / trừ / phạt; Chốt ngày giữ nguyên luật.

alter table public.hrm_sua_so add column if not exists som boolean not null default false;

alter table public.bln_ngay_ls drop constraint if exists bln_ngay_ls_loai_check;
alter table public.bln_ngay_ls add constraint bln_ngay_ls_loai_check
  check (loai = any (array['chot', 'chot_lai', 'chon', 'bo_tich', 'may', 'kiem', 'doi', 'khop_lai', 'so', 'mo', 'thong_bao', 'tu_sua', 'sua_lai', 'sua_som', 'mo_dong']));

create table if not exists public.bln_dong_khoa (
  ngay text not null check (ngay ~ '^\d{4}-\d{2}-\d{2}$'),
  dong text not null,
  ks   text[] not null default '{}',
  luc  text not null,
  boi  bigint,
  primary key (ngay, dong)
);
create index if not exists bln_dong_khoa_ks on public.bln_dong_khoa using gin (ks);
alter table public.bln_dong_khoa enable row level security;
revoke all on public.bln_dong_khoa from anon, authenticated;

-- ---- app_bc_hrm_xong (bản đang chạy + khoá dòng)
CREATE OR REPLACE FUNCTION public.app_bc_hrm_xong(p_month text, p_k text, p_xong boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; dn text;
begin
  a := public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Bạn không có quyền thực hiện thao tác này.'; end if;
  if coalesce(p_month, '') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Tháng không hợp lệ (dạng 2026-11).'; end if;
  if coalesce(p_k, '') !~ '^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$' then raise exception 'Dòng không hợp lệ — tải lại trang.'; end if;
  if split_part(p_k, ':', 1) in ('bln', 'blt', 'blv', 'blc', 'blh', 'bld', 'bla', 'blg', 'blp', 'blk', 'blb', 'blq') then   -- tệp A: ngày đã chốt lương · tệp 339: blq = Máy bù cả ca
    dn := substring(p_k from ':([0-9]{8})(?::|$)');
    if dn is not null then perform public.app__bln_ngay_chan(left(dn, 4) || '-' || substr(dn, 5, 2) || '-' || right(dn, 2)); end if;
  end if;
  -- tệp 363: dòng máy đã nhận việc sửa HRM trước khi chốt ngày (Sửa các dòng đã chọn) thì khoá lựa chọn — Chủ Mở lại dòng mới đổi được
  if exists (select 1 from public.bln_dong_khoa kq where p_k = any(kq.ks)) then
    raise exception 'Dòng này máy đã nhận việc sửa trên HRM — Chủ bấm Mở lại dòng rồi mới đổi được.';
  end if;
  if coalesce(p_xong, false) then
    insert into public.bc_hrm_xong(month, k, by_account, at) values (p_month, p_k, a.id, public.vn_now_text())
      on conflict (month, k) do update set by_account = excluded.by_account, at = excluded.at;
  else
    delete from public.bc_hrm_xong where month = p_month and k = p_k;
  end if;
end $function$;

-- ---- app_hrm_may_viec (bản đang chạy + việc som)
CREATE OR REPLACE FUNCTION public.app_hrm_may_viec(p_may text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tl boolean := public.app__hrm_tu_lap(); ban text;
begin
  if not public.app__bc_hrm_can() then raise exception 'Không có quyền.'; end if;
  ban := public.app__hrm_giu(p_may);
  if ban is not null then
    return jsonb_build_object('ban', ban, 'tu_lap', tl, 'la_chu', public.app__hrm_la_chu(), 'lam', '[]'::jsonb, 'xoa', '[]'::jsonb, 'cho_thay', '[]'::jsonb, 'tuan_tu_lap', '[]'::jsonb, 'nk_thang', '{}'::jsonb,
                              'lay_lai', '[]'::jsonb, 'ngay_nut', '[]'::jsonb);
  end if;
  return jsonb_build_object('tu_lap', tl, 'la_chu', public.app__hrm_la_chu(),
    'nk_thang', public.app__hrm_nk_thang(),
    'lam', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s
                      where s.trang = 'cho' and (s.nguon = 'kh' or s.som or public.app__bln_ngay_khoa(s.ngay)) and public.app__thang_open(s.ngay)), '[]'),
    'xoa', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s where s.trang = 'cho_xoa' and public.app__thang_open(s.ngay)), '[]'),
    'cho_thay', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.ngay, s.id) from public.hrm_sua_so s where s.trang in ('da_lam', 'loi') and public.app__thang_open(s.ngay)), '[]'),
    'tuan_tu_lap', '[]'::jsonb,
    'lay_lai', coalesce((select jsonb_agg(z.thang order by z.thang) from (
                  select distinct left(b.ngay, 7) thang from public.bln_ngay b
                   where b.dang_chot and b.kiem_yc_luc is not null
                     and b.kiem_yc_luc > coalesce((select max(n.luc) from public.hrm_may_nk n where n.thang = left(b.ngay, 7) and n.loai = 'lay_file'), '')) z), '[]'),
    -- tệp 363: thêm ngày chưa chốt đang có việc Chủ cho sửa trước (để máy tính được việc tiền ăn thông ca của ngày đó)
    'ngay_nut', coalesce((select jsonb_agg(z.ngay order by z.ngay) from (
                  select b.ngay from public.bln_ngay b
                   where b.dang_chot and b.nguon = 'nut' and b.ngay >= to_char(public.vn_now()::date - 70, 'YYYY-MM-DD')
                  union
                  select s.ngay from public.hrm_sua_so s where s.som and s.trang = 'cho' and s.nguon <> 'kh') z), '[]'));
end $function$;

-- ---- app_hrm_may_ket (bản đang chạy + lịch sử việc som)
CREATE OR REPLACE FUNCTION public.app_hrm_may_ket(p_id bigint, p_ok boolean, p_loi text, p_may text, p_hang jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s public.hrm_sua_so; bay text := public.vn_now_text(); ly text := left(nullif(btrim(coalesce(p_loi, '')), ''), 500); san boolean;
  HUY_GIO constant text := 'Chủ huỷ đúng lúc máy đang làm — máy đã bù giờ trên HRM (không gỡ được)'; la_go boolean; gop jsonb;
  s2 public.hrm_sua_so; tg int; xg int; lg int;   -- tệp B
begin
  if not public.app__bc_hrm_can() then raise exception 'Không có quyền.'; end if;
  if public.app__hrm_giu(p_may) is not null then raise exception 'Máy khác đang giữ lượt sửa HRM — máy này dừng.'; end if;
  select * into s from public.hrm_sua_so where id = p_id for update;
  if not found then raise exception 'Không có việc #%.', p_id; end if;
  la_go := s.loai = 'lich' and s.nguon in ('go', 'gq');   -- tệp 317: việc gỡ lịch (Hoàn lại = thêm lại)
  -- tệp 317: hàng máy đã gỡ của việc gỡ mọi lịch (lúc việc đang chờ / Chủ vừa huỷ): chỉ nhận mảng ≤ 20 hàng { ca, caGio } đủ chữ, GỘP với hàng lượt
  -- trước đã ghi (lượt lỗi giữa chừng rồi làm lại) — kẻo Hoàn lại thiếu hàng
  if s.nguon = 'gq' and s.trang in ('cho', 'huy') and jsonb_typeof(p_hang) = 'array' and jsonb_array_length(p_hang) <= 20 then
    select coalesce(jsonb_agg(h order by h ->> 'ca', h ->> 'caGio'), '[]') into gop
      from (select distinct jsonb_build_object('ca', left(btrim(e ->> 'ca'), 100), 'caGio', left(btrim(e ->> 'caGio'), 30)) h
              from jsonb_array_elements(coalesce(s.go, '[]') || p_hang) e
             where jsonb_typeof(e) = 'object' and coalesce(btrim(e ->> 'ca'), '') <> '' and coalesce(btrim(e ->> 'caGio'), '') <> '') z;
    update public.hrm_sua_so set go = gop where id = s.id;
    s.go := gop;
  end if;
  san := coalesce(s.loai in ('lich', 'gio') and ly = 'co_san' and s.thu_lan <= 1 and (s.nguon is distinct from 'gq' or coalesce(jsonb_array_length(s.go), 0) = 0), false);   -- ly rỗng → false (không NULL)
  if s.trang = 'cho' and coalesce(p_ok, false) then
    update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, co_san = san,
      loi = case when san then case when s.loai = 'gio' then 'HRM đã có giờ này sẵn — máy không sửa' when la_go then 'HRM không có lịch này — máy không gỡ' else 'HRM đã có lịch sẵn — máy không thêm' end end where id = s.id;
  elsif s.trang = 'huy' and coalesce(p_ok, false) and s.loai = 'gio' then
    if san then null;   -- HRM có sẵn, máy không sửa gì: giữ huỷ
    elsif exists (select 1 from public.hrm_sua_so o where o.k = s.k and o.id <> s.id and o.trang in ('cho', 'da_lam', 'da_thay', 'loi')) then
      update public.hrm_sua_so set lam_luc = bay, loi = HUY_GIO where id = s.id;
    else
      update public.hrm_sua_so set trang = 'da_lam', lam_luc = bay, loi = HUY_GIO where id = s.id;
    end if;
  elsif s.trang = 'huy' and coalesce(p_ok, false) then
    if not san then update public.hrm_sua_so set trang = 'cho_xoa', lam_luc = bay,
      loi = case when la_go then 'Chủ huỷ đúng lúc máy đang làm — máy đã gỡ lịch trên HRM, sẽ thêm lại' else 'Chủ huỷ đúng lúc máy đang làm — máy đã làm trên HRM, sẽ gỡ' end where id = s.id; end if;
  elsif s.trang = 'huy' and s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then   -- tệp 317: máy gỡ được một phần rồi lỗi → thêm lại phần đã gỡ
    update public.hrm_sua_so set trang = 'cho_xoa', lam_luc = bay, loi = 'Chủ huỷ đúng lúc máy đang gỡ lịch — máy đã gỡ một phần, sẽ thêm lại' where id = s.id;
  elsif s.trang = 'huy' then
    null;   -- việc đã huỷ mà máy làm lỗi: không có gì trên HRM
  elsif s.trang = 'cho' then
    update public.hrm_sua_so set trang = 'loi', lam_luc = bay, loi = coalesce(ly, 'Lỗi không rõ') where id = s.id;
  elsif s.trang = 'cho_xoa' and coalesce(p_ok, false) then
    update public.hrm_sua_so set trang = 'da_hoan', xoa_luc = bay, loi = null where id = s.id;
  elsif s.trang = 'cho_xoa' then
    update public.hrm_sua_so set trang = 'loi_xoa', xoa_luc = bay, loi = coalesce(ly, 'Lỗi không rõ') where id = s.id;
  else raise exception 'Việc #% không còn chờ máy (đang "%").', s.id, s.trang; end if;
  select * into s2 from public.hrm_sua_so where id = p_id;
  -- tệp B: lịch sử "máy" của ngày đã chốt (s = trước khi máy báo, s2 = sau)
  if s.trang in ('cho', 'cho_xoa') and s.nguon <> 'kh' and (public.app__bln_ngay_khoa(s.ngay) or s.som) then   -- tệp 363: cả việc sửa trước khi chốt ngày
    perform public.app__bln_ls(s.ngay, 'may',
      substr(bay, 12, 5) || ' · ' || case when s.trang = 'cho_xoa' then 'hoàn lại ' else '' end || public.app__bln_viec_ten(s)
      || ' · ' || coalesce(nullif(btrim(s.ten), ''), s.ma, '?') || ' · ' || coalesce(nullif(btrim(coalesce(s.ca, '') || ' ' || coalesce(s.cs, '')), ''), '—')
      || ' · ' || public.app__bln_tien(s.tien) || 'đ · '
      || case when s2.trang in ('da_lam', 'da_hoan') then 'xong' || case when coalesce(s2.co_san, false) and s2.loi is not null then ' (' || s2.loi || ')' else '' end
              else 'lỗi: ' || coalesce(s2.loi, 'không rõ') end,
      null, s.dong);
    if not exists (select 1 from public.hrm_sua_so z where z.ngay = s.ngay and z.nguon <> 'kh' and z.trang in ('cho', 'cho_xoa')) then
      select count(*) filter (where z.trang not in ('huy', 'lam_lai')), count(*) filter (where z.trang in ('da_lam', 'da_thay', 'da_hoan')),
             count(*) filter (where z.trang in ('loi', 'loi_xoa'))
        into tg, xg, lg from public.hrm_sua_so z where z.ngay = s.ngay and z.nguon <> 'kh';
      perform public.app__bln_ls(s.ngay, 'may', format('Máy làm xong %s/%s việc', xg, tg) || case when lg > 0 then format(' · %s lỗi', lg) else '' end);
    end if;
  end if;
  return public.app__hrm_so_j(s2);
end $function$;

-- ---- app_bln_ngay_doc (bản đang chạy + 'khoa')
CREATE OR REPLACE FUNCTION public.app_bln_ngay_doc(p_ngay text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.app__need(null);
  if not public.app__bc_hrm_can() then raise exception 'Chỉ Chủ / Quản lý tổng xem đối soát lương HRM.'; end if;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ngày không hợp lệ.'; end if;
  return jsonb_build_object('d', p_ngay,
    'so', coalesce((select jsonb_agg(to_jsonb(s) order by s.id) from public.bln_ngay_so s where s.ngay = p_ngay), '[]'::jsonb),
    'ls', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'luc', l.luc, 'loai', l.loai, 'boi_ten', public.app__hrm_ten(l.boi), 'dong', l.dong, 'ghi', l.ghi, 'so', l.so) order by l.id)
                      from public.bln_ngay_ls l where l.ngay = p_ngay), '[]'::jsonb),
    'may', coalesce((select jsonb_agg(public.app__hrm_so_j(s) order by s.id) from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh'), '[]'::jsonb),
    -- tệp 363: dòng đang khoá vì máy đã nhận việc sửa trước khi chốt ngày
    'khoa', coalesce((select jsonb_agg(jsonb_build_object('dong', k.dong, 'ks', to_jsonb(k.ks), 'luc', k.luc, 'boi_ten', public.app__hrm_ten(k.boi)) order by k.dong)
                        from public.bln_dong_khoa k where k.ngay = p_ngay), '[]'::jsonb));
end $function$;

-- ---- app_bln_ngay_chot (bản đang chạy + bỏ khoá dòng)
CREATE OR REPLACE FUNCTION public.app_bln_ngay_chot(p_ngay text, p_so jsonb, p_chon jsonb, p_moi jsonb, p_xoa bigint[], p_bo jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.accounts; n public.bln_ngay; tt jsonb; cho int; nv int; x jsonb; lai boolean; d date;
begin
  a := public.app__need(null);
  if not public.app__cv_approve_can() then raise exception 'Chỉ Chủ / Quản lý tổng chốt ngày.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  if d >= public.vn_now()::date then raise exception 'Ngày chưa qua.'; end if;
  if not public.app__thang_open(p_ngay) then raise exception 'Tháng % đã Chốt tháng.', to_char(d, 'MM/YYYY'); end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));   -- hai người / hai thẻ bấm cùng lúc: người sau thấy "đã chốt"
  select * into n from public.bln_ngay where ngay = p_ngay;
  if coalesce(n.dang_chot, false) then raise exception 'Ngày % đã chốt — tải lại trang.', to_char(d, 'DD/MM'); end if;
  tt := public.app__bln_ngay_tt(p_ngay);
  if (tt ->> 'chua_duyet')::int > 0 then raise exception 'Còn % buổi chưa duyệt xong.', tt ->> 'chua_duyet'; end if;
  if not public.app__bln_file_moi(p_ngay) then raise exception 'Chờ file HRM được Tính lại lương sau ngày %.', to_char(d, 'DD/MM'); end if;
  if jsonb_typeof(coalesce(p_so, '[]'::jsonb)) <> 'array' then raise exception 'Số lúc chốt không hợp lệ — tải lại trang.'; end if;
  select count(*) into cho from jsonb_array_elements(coalesce(p_so, '[]'::jsonb)) z where jsonb_typeof(z) = 'object' and coalesce(z ->> 'cho', '') = 'true';
  if cho > 0 then raise exception 'Còn % chỗ chưa chọn cách xử lý.', cho; end if;
  lai := n.chot_luc is not null;   -- ngày từng chốt rồi Mở lại
  insert into public.bln_ngay(ngay, dang_chot, nguon, chot_luc, chot_boi, trang, do_n) values (p_ngay, true, 'nut', public.vn_now_text(), a.id, null, 0)
    on conflict (ngay) do update set dang_chot = true, nguon = 'nut', chot_luc = excluded.chot_luc, chot_boi = excluded.chot_boi,
      trang = null, do_n = 0, kiem_yc_luc = null, kiem_yc_boi = null;
  delete from public.bln_ngay_so where ngay = p_ngay;
  delete from public.bln_dong_khoa where ngay = p_ngay;   -- tệp 363: ngày đã chốt thì cả ngày khoá, bỏ khoá riêng từng dòng
  perform public.app__bln_so_ghi(p_ngay, p_so);
  nv := public.app__bln_so_them(p_ngay, p_moi, p_xoa, a.id, null);
  update public.bln_ngay set trang = case when exists (select 1 from public.hrm_sua_so s where s.ngay = p_ngay and s.nguon <> 'kh' and s.trang in ('cho', 'cho_xoa'))
                                          then 'dang_sua' else 'khop' end
   where ngay = p_ngay;
  perform public.app__bln_ls(p_ngay, case when lai then 'chot_lai' else 'chot' end,
    format('%s chỗ đã chọn · %s việc máy · %s việc bỏ tích', coalesce(jsonb_array_length(case when jsonb_typeof(p_chon) = 'array' then p_chon end), 0), nv,
           coalesce(jsonb_array_length(case when jsonb_typeof(p_bo) = 'array' then p_bo end), 0)));
  for x in select z from jsonb_array_elements(case when jsonb_typeof(p_chon) = 'array' then p_chon else '[]'::jsonb end) z loop
    perform public.app__bln_ls(p_ngay, 'chon', left(coalesce(x ->> 'chu', x ->> 'cach', ''), 300), null, x ->> 'dong');
  end loop;
  for x in select z from jsonb_array_elements(case when jsonb_typeof(p_bo) = 'array' then p_bo else '[]'::jsonb end) z loop
    perform public.app__bln_ls(p_ngay, 'bo_tich', left(coalesce(x ->> 'chu', x ->> 'k', ''), 300) || ' — anh bỏ tích, máy không làm', null, x ->> 'dong');
  end loop;
  perform public.app_log('bln_chot_ngay', format('ngay=%s so=%s viec=%s lai=%s', p_ngay, coalesce(jsonb_array_length(p_so), 0), nv, lai));
  return public.app__bln_ngay_j(p_ngay);
end $function$;

-- Chủ cho máy sửa HRM các việc đã chọn của ngày CHƯA chốt. p_moi = việc (như p_moi của app_bln_ngay_chot, mỗi việc có khoá dòng `dong`);
-- p_khoa = [{ dong, ks: [khoá chọn của dòng] }] — khoá lựa chọn của các dòng có việc; p_lai = id việc lỗi cần thử lại.
create or replace function public.app_bln_sua_som(p_ngay text, p_moi jsonb, p_khoa jsonb, p_lai bigint[] default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; n public.bln_ngay; d date; tt jsonb; nv int := 0; ns int := 0; nl int := coalesce(cardinality(p_lai), 0); x jsonb; s public.hrm_sua_so; dg text; ks text[]; n8 text;
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) <> 0 then raise exception 'Chỉ Chủ cho máy sửa HRM trước khi chốt ngày.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  if d >= public.vn_now()::date then raise exception 'Ngày chưa qua.'; end if;
  if not public.app__thang_open(p_ngay) then raise exception 'Tháng % đã Chốt tháng.', to_char(d, 'MM/YYYY'); end if;
  if p_moi is not null and jsonb_typeof(p_moi) <> 'array' then raise exception 'Danh sách việc không hợp lệ.'; end if;
  if p_khoa is not null and jsonb_typeof(p_khoa) <> 'array' then raise exception 'Danh sách dòng không hợp lệ.'; end if;
  if coalesce(jsonb_array_length(p_moi), 0) = 0 and nl = 0 then raise exception 'Chưa chọn việc nào.'; end if;
  if exists (select 1 from jsonb_array_elements(coalesce(p_moi, '[]'::jsonb)) z
              where jsonb_typeof(z) <> 'object' or coalesce(z ->> 'nguon', '') = 'kh' or coalesce(btrim(z ->> 'dong'), '') = '') then
    raise exception 'Việc không hợp lệ (thiếu dòng, hoặc là khoản ngoài ca) — tải lại trang.';
  end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));
  select * into n from public.bln_ngay where ngay = p_ngay;
  if coalesce(n.dang_chot, false) then raise exception 'Ngày % đã chốt — tải lại trang.', to_char(d, 'DD/MM'); end if;
  tt := public.app__bln_ngay_tt(p_ngay);
  if (tt ->> 'chua_duyet')::int > 0 then raise exception 'Còn % buổi chưa duyệt xong.', tt ->> 'chua_duyet'; end if;
  if not public.app__bln_file_moi(p_ngay) then raise exception 'Chờ file HRM được Tính lại lương sau ngày %.', to_char(d, 'DD/MM'); end if;
  if nl > 0 and exists (select 1 from public.hrm_sua_so z where z.id = any(p_lai) and (z.ngay <> p_ngay or z.nguon = 'kh' or not z.som)) then
    raise exception 'Việc thử lại không thuộc ngày này — tải lại trang.';
  end if;
  nv := public.app__bln_so_them(p_ngay, p_moi, null, a.id, p_lai);
  -- việc vừa vào sổ (và việc cùng khoá đang chờ từ lần chốt trước rồi Mở lại ngày) → cho máy làm dù ngày chưa chốt
  for s in update public.hrm_sua_so z set som = true
            where z.ngay = p_ngay and z.nguon <> 'kh' and z.trang = 'cho' and not z.som
              and z.k in (select e ->> 'k' from jsonb_array_elements(coalesce(p_moi, '[]'::jsonb)) e)
           returning z.* loop
    ns := ns + 1;
    perform public.app__bln_ls(p_ngay, 'sua_som',
      'máy sẽ ' || public.app__bln_viec_ten(s) || ' · ' || coalesce(nullif(btrim(s.ten), ''), s.ma, '?') || ' · ' || public.app__bln_tien(s.tien) || 'đ', null, s.dong);
  end loop;
  if ns = 0 and nl = 0 then raise exception 'Không có việc nào máy làm thêm được (việc đã giao máy rồi?) — tải lại trang.'; end if;
  -- khoá lựa chọn của các dòng có việc (chỉ dòng có trong p_moi; khoá đúng dạng app_bc_hrm_xong, đoạn ngày trong khoá phải là ngày này)
  n8 := replace(p_ngay, '-', '');
  for x in select z from jsonb_array_elements(coalesce(p_khoa, '[]'::jsonb)) z where jsonb_typeof(z) = 'object' loop
    dg := left(btrim(coalesce(x ->> 'dong', '')), 200);
    if dg = '' or not exists (select 1 from jsonb_array_elements(coalesce(p_moi, '[]'::jsonb)) e where left(btrim(e ->> 'dong'), 200) = dg) then continue; end if;
    select coalesce(array_agg(distinct t.k), '{}') into ks
      from (select e #>> '{}' k from jsonb_array_elements(case when jsonb_typeof(x -> 'ks') = 'array' then x -> 'ks' else '[]'::jsonb end) e limit 60) t
     where t.k ~ '^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$' and coalesce(substring(t.k from ':([0-9]{8})(?::|$)'), n8) = n8;
    insert into public.bln_dong_khoa(ngay, dong, ks, luc, boi) values (p_ngay, dg, ks, public.vn_now_text(), a.id)
      on conflict (ngay, dong) do update set ks = (select coalesce(array_agg(distinct u), '{}') from unnest(public.bln_dong_khoa.ks || excluded.ks) u),
        luc = excluded.luc, boi = excluded.boi;
  end loop;
  perform public.app__bln_ls(p_ngay, 'sua_som',
    public.app__hrm_ten(a.id) || format(' cho máy sửa HRM trước khi chốt ngày: %s việc', ns)
    || case when nl > 0 then format(' · thử lại %s việc lỗi', nl) else '' end);
  perform public.app_log('bln_sua_som', format('ngay=%s viec=%s lai=%s', p_ngay, ns, nl));
  return public.app__bln_ngay_j(p_ngay);
end $function$;

-- Chủ mở lại một dòng đã khoá vì "Sửa các dòng đã chọn": huỷ việc còn chờ của dòng; việc máy đã làm trên HRM giữ nguyên trong sổ.
create or replace function public.app_bln_dong_mo(p_ngay text, p_dong text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare a public.accounts; d date; dg text := left(btrim(coalesce(p_dong, '')), 200); s public.hrm_sua_so; nh int := 0; nd int := 0; bay text := public.vn_now_text();
begin
  a := public.app__need(null);
  if coalesce(a.system_role, '') <> 'chu' or coalesce(a.locked, 0) <> 0 then raise exception 'Chỉ Chủ mở lại dòng máy đã sửa.'; end if;
  begin d := p_ngay::date; exception when others then d := null; end;
  if coalesce(p_ngay, '') !~ '^\d{4}-\d{2}-\d{2}$' or d is null then raise exception 'Ngày không hợp lệ.'; end if;
  if dg = '' then raise exception 'Thiếu dòng — tải lại trang.'; end if;
  if not public.app__thang_open(p_ngay) then raise exception 'Tháng % đã Chốt tháng.', to_char(d, 'MM/YYYY'); end if;
  perform pg_advisory_xact_lock(hashtext('bln_ngay:' || p_ngay));
  if not exists (select 1 from public.bln_dong_khoa k where k.ngay = p_ngay and k.dong = dg) then raise exception 'Dòng này không khoá — tải lại trang.'; end if;
  for s in select * from public.hrm_sua_so z where z.ngay = p_ngay and z.nguon <> 'kh' and z.som and z.dong = dg and z.trang = 'cho' order by z.id for update loop
    if s.nguon = 'gq' and coalesce(jsonb_array_length(s.go), 0) > 0 then
      raise exception 'Việc gỡ mọi lịch của dòng này máy đã gỡ một phần ở lượt trước — chờ máy làm xong (hoặc báo lỗi) rồi anh mở lại dòng.';
    end if;
    update public.hrm_sua_so set trang = 'huy', xoa_yc_luc = bay, xoa_yc_boi = a.id where id = s.id;
    nh := nh + 1;
  end loop;
  select count(*) into nd from public.hrm_sua_so z where z.ngay = p_ngay and z.nguon <> 'kh' and z.som and z.dong = dg and z.trang in ('da_lam', 'da_thay', 'loi');
  delete from public.bln_dong_khoa where ngay = p_ngay and dong = dg;
  perform public.app__bln_ls(p_ngay, 'mo_dong',
    public.app__hrm_ten(a.id) || ' mở lại dòng'
    || case when nh > 0 then format(' · huỷ %s việc máy chưa làm', nh) else '' end
    || case when nd > 0 then format(' · %s việc máy đã làm trên HRM giữ nguyên (đổi ý thì anh tự sửa lại trên HRM)', nd) else '' end, null, dg);
  perform public.app_log('bln_dong_mo', format('ngay=%s dong=%s huy=%s da_lam=%s', p_ngay, dg, nh, nd));
  return public.app__bln_ngay_j(p_ngay);
end $function$;

revoke all on function public.app_bln_sua_som(text, jsonb, jsonb, bigint[]) from public, anon;
revoke all on function public.app_bln_dong_mo(text, text) from public, anon;
grant execute on function public.app_bln_sua_som(text, jsonb, jsonb, bigint[]) to authenticated;
grant execute on function public.app_bln_dong_mo(text, text) to authenticated;

notify pgrst, 'reload schema';

insert into public.app_migrations(file) values ('363_sua_dong_da_chon.sql') on conflict (file) do nothing;
