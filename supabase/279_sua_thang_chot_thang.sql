-- 279 — Luật chốt tiền ĐỢT 3 (luật 5 + Q1): SỬA THẲNG khoản thu chi trong ca đã Hoàn thành đối soát, ngay ở Chốt tháng (anh Tiến 03/12/2026:
--       "Sửa thẳng cả số tiền"; thiết kế tai_lieu/superpowers/specs/2026-12-03-luat-chot-tien-design.md mục Đợt 3). VÙNG KHOÁ 1. Chạy SAU tệp 274 / 278.
-- Ai: Chủ tới khi chốt tháng; người có app__stc_can (Quản lý tổng, quản lý của quán) tới khi quản lý Chốt tiền. Không cần Mở lại ca: ca GIỮ dấu Hoàn thành.
-- Q1: sửa làm đổi số dư / thiếu của ca → phần đã xử lý (trừ lương, quán chịu, thu khác, ghép) giữ nguyên; phần chênh mới web tự ghi MỘT dòng bù
--     (gap_decisions.sua_thang = true + fin_entries no_fund như dòng thường): dư thêm → Thu khác, thiếu thêm → Quán chịu. Sửa nhiều lần → cộng dồn vào
--     đúng dòng đó; về 0 thì xoá dòng. Ca chưa xử lý lệch (còn treo) → không ghi dòng bù, số treo đổi theo; ca xử lý dở → phần treo đổi theo,
--     chỉ bù phần vượt (đã xử lý nhiều hơn số lệch mới).
-- Q3: Chủ sửa sau khi quản lý Chốt tiền → dấu Chốt tiền GIỮ, nhật ký 'chu_sua' + báo người đã Chốt tiền (app__tien_kiem, tệp 274). Quản lý đã Chốt tiền → chặn.
-- Không đụng shift_shortfalls (trừ lương), gap_matches, dòng gap_decisions người ghi tay. Không đổi cách tính tiền của ca / tồn quỹ / lãi.
-- Đợt này làm: sửa số tiền / nội dung / hình thức / hạng mục, xoá, thêm khoản thu chi của ca (app_fin_ca_move_save). Nợ trong ca (thu nợ / cho nợ) để đợt sau.
-- Chạy lại nhiều lần không sao.
set local lock_timeout = '3s';

-- ===== 0. Cột đánh dấu dòng bù + cờ phiên =====
alter table public.gap_decisions add column if not exists sua_thang boolean not null default false;

create or replace function public.app__sua_thang() returns boolean
 language sql stable set search_path to 'public' as $f$
  select coalesce(current_setting('app.sua_thang', true), '') = '1' $f$;
revoke all on function public.app__sua_thang() from public, anon, authenticated;

-- ===== 1. Số đã xử lý RÒNG của một (ca, loại tiền): phía dư − phía thiếu (cùng thành phần với app__gap238_du) =====
create or replace function public.app__sua_thang_h(p_report bigint, p_item text, p_lech bigint) returns bigint
 language sql stable security definer set search_path to 'public' as $f$
  select (coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = p_item and not coalesce(g.auto, false) and (g.kind = 'thu_khac' or (g.kind = 'treo' and p_lech > 0))), 0)
        + coalesce((select sum(m.amount) from public.gap_matches m where m.over_report = p_report and m.item = p_item and m.status in ('da_duyet', 'cho_duyet')), 0))
       - (coalesce((select sum(s.amount) from public.shift_shortfalls s where s.report_id = p_report and s.item = p_item and s.status <> 'huy'), 0)
        + coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = p_item and not coalesce(g.auto, false) and (g.kind = 'quan_chiu' or (g.kind = 'treo' and p_lech <= 0))), 0)
        + coalesce((select sum(m.amount) from public.gap_matches m where m.short_report = p_report and m.item = p_item and m.status in ('da_duyet', 'cho_duyet')), 0)
        + coalesce((select sum(q.amount) from public.stc_gap_requests q where q.report_id = p_report and q.item = p_item and q.status = 'cho_duyet'), 0))::bigint
$f$;
revoke all on function public.app__sua_thang_h(bigint, text, bigint) from public, anon, authenticated;

-- ===== 2. Ghi / cộng dồn / xoá dòng bù theo bản chụp số lệch của tệp 238 (app.gap238) — gọi ngay sau khi sửa, và ở app__gap238_kiem khi có cờ =====
-- Mỗi (ca, loại tiền) có số lệch đổi so với bản chụp: H = đã xử lý ròng (trước khi bù lần này), R = lệch cũ − H.
--   chưa xử lý gì (không có dòng xử lý người ghi / dòng bù) → không bù;
--   đã xử lý xong (|R| ≤ 5.000, như app__gap_rows) → H mới = H + (lệch mới − lệch cũ);
--   xử lý dở → H giữ, phần treo đổi theo;
--   sau đó H mới kẹp vào khoảng [min(0, lệch mới), max(0, lệch mới)] để không bao giờ "xử lý thừa". Dòng bù = dòng bù cũ + (H mới − H).
-- Xong thì cập nhật bản chụp = số mới (app__gap238_kiem lúc kết thúc giao dịch không còn thấy đổi). Trả danh sách đã đổi.
create or replace function public.app__sua_thang_bu() returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare j jsonb := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb; k text; v jsonb; n jsonb; it text; r public.shift_reports; a public.accounts := public.app_account();
        why text := coalesce(nullif(current_setting('app.sua_thang_ly_do', true), ''), 'sửa thẳng ở Chốt tháng'); kq jsonb := '[]'::jsonb;
        lo bigint; ln bigint; h bigint; nh bigint; g public.gap_decisions; bo bigint; bn bigint; kd text; cat bigint; eid bigint; nt text; doi boolean; xl boolean;
begin
  if j = '{}'::jsonb then return kq; end if;
  for k, v in select * from jsonb_each(j) loop
    continue when v -> 'n' is null or jsonb_typeof(v -> 'n') <> 'object';
    n := public.app__gap238_tien(k::bigint);
    continue when n is null or n is not distinct from v -> 'n';
    select * into r from public.shift_reports where id = k::bigint;
    doi := false;
    foreach it in array array['tien_mat', 'chuyen_khoan'] loop
      lo := coalesce((v -> 'n' ->> it)::bigint, 0); ln := coalesce((n ->> it)::bigint, 0);
      continue when lo = ln;
      doi := true;
      g := null;
      select * into g from public.gap_decisions x where x.report_id = r.id and x.item = it and x.sua_thang order by x.id limit 1 for update;
      bo := case when g.id is null then 0 when g.kind = 'thu_khac' then g.amount else -g.amount end;
      xl := exists (select 1 from public.app__gap238_xl(r.id) z where z.item = it);
      if not xl then
        kq := kq || jsonb_build_array(jsonb_build_object('report_id', r.id, 'item', it, 'lech_cu', lo, 'lech_moi', ln, 'bu_cu', 0, 'bu_moi', 0, 'xu_ly', false));
        continue;
      end if;
      h := public.app__sua_thang_h(r.id, it, lo);
      nh := h + case when abs(lo - h) <= 5000 then ln - lo else 0 end;
      nh := greatest(least(nh, greatest(0, ln)), least(0, ln));
      bn := bo + (nh - h);
      if bn = 0 then
        if g.id is not null then
          delete from public.gap_decisions where id = g.id;
          if g.fin_entry_id is not null then delete from public.fin_entries where id = g.fin_entry_id; end if;
        end if;
      elsif bn is distinct from bo or g.id is null then
        kd := case when bn > 0 then 'thu_khac' else 'quan_chiu' end;
        cat := public.app__fin_nhom(kd);
        if cat is null then raise exception 'Chưa có nhóm "%". Vào Cài đặt › Loại & nhóm thu chi tạo nhóm này.', case when kd = 'quan_chiu' then 'Âm tiền – quán chịu' else 'Thu khác' end; end if;
        nt := case when kd = 'quan_chiu' then 'Âm tiền ' else 'Tiền dư ' end || public.app__ca_item_label(it) || ' – ca ' || r.shift || ' ' || to_char(r.work_date::date, 'DD/MM')
              || ' · sửa thẳng ở Chốt tháng · ' || why;
        eid := g.fin_entry_id;
        if eid is not null and exists (select 1 from public.fin_entries e where e.id = eid) then
          update public.fin_entries set kind = case when kd = 'quan_chiu' then 'chi' else 'thu' end, category_id = cat, amount = abs(bn), note = nt, pay_method = it,
                 updated_by = a.id, updated_at = public.vn_now_text() where id = eid;
        else
          insert into public.fin_entries(branch_id, entry_date, kind, category_id, amount, note, pay_method, created_by, updated_by, no_fund)
          values (r.branch_id, r.work_date, case when kd = 'quan_chiu' then 'chi' else 'thu' end, cat, abs(bn), nt, it, a.id, a.id, true) returning id into eid;
        end if;
        if g.id is null then
          insert into public.gap_decisions(report_id, item, kind, amount, reason, fin_entry_id, created_by, sua_thang)
          values (r.id, it, kd, abs(bn), why, eid, a.id, true);
        else
          update public.gap_decisions set kind = kd, amount = abs(bn), reason = why, fin_entry_id = eid where id = g.id;
        end if;
      end if;
      kq := kq || jsonb_build_array(jsonb_build_object('report_id', r.id, 'item', it, 'lech_cu', lo, 'lech_moi', ln, 'bu_cu', bo, 'bu_moi', bn, 'xu_ly', true));
    end loop;
    -- như app__gap238_kiem: ca đã Hoàn thành, số đổi → phiếu lệch nhỏ web tự tạo tính lại theo số mới (chỉ mục chưa có xử lý)
    if doi and exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
      begin
        perform public.app__gap_auto_clear(r.id);
        perform public.app__gap_auto_small(r.id, (select d.by_account from public.stc_ca_done d where d.report_id = r.id));
      exception when others then
        begin perform public.app_log('lech_nho_loi', 'report=' || r.id || ' sua thang: ' || sqlerrm); exception when others then null; end;
      end;
    end if;
    j := jsonb_set(j, array[k], v || jsonb_build_object('n', public.app__gap238_tien(r.id),
           'x', coalesce((select jsonb_object_agg(z.item, true) from public.app__gap238_xl(r.id) z), '{}'::jsonb)));
  end loop;
  perform set_config('app.gap238', j::text, true);
  return kq;
end $f$;
revoke all on function public.app__sua_thang_bu() from public, anon, authenticated;

-- ===== 3. app__gap238_kiem (tệp 238): có cờ sửa thẳng thì ghi dòng bù trước (không từ chối) — phần còn lại y nguyên =====
create or replace function public.app__gap238_kiem() returns void
 language plpgsql security definer set search_path to 'public' as $f$
declare j jsonb := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb; k text; v jsonb; n jsonb; it text;
begin
  if j = '{}'::jsonb then return; end if;
  if public.app__sua_thang() then   -- tệp 279: sửa thẳng ở Chốt tháng — phần chênh thành dòng bù, bản chụp theo số mới
    perform public.app__sua_thang_bu();
    j := coalesce(nullif(current_setting('app.gap238', true), ''), '{}')::jsonb;
  end if;
  perform set_config('app.gap238', '', true);
  for k, v in select * from jsonb_each(j) loop
    continue when v -> 'n' is null or jsonb_typeof(v -> 'n') <> 'object';
    n := public.app__gap238_tien(k::bigint);
    continue when n is not distinct from v -> 'n';
    for it in select jsonb_object_keys(v -> 'x') loop
      if n -> it is distinct from v -> 'n' -> it then raise exception '%', v -> 't' ->> it using hint = 'gap238'; end if;
    end loop;
    -- ca đã Hoàn thành, số đổi: phiếu lệch nhỏ web tự tạo tính lại theo số mới
    if exists (select 1 from public.stc_ca_done d where d.report_id = k::bigint) then
      begin
        perform public.app__gap_auto_clear(k::bigint);
        perform public.app__gap_auto_small(k::bigint, (select d.by_account from public.stc_ca_done d where d.report_id = k::bigint));
      exception when others then
        begin perform public.app_log('lech_nho_loi', 'report=' || k || ' tinh lai: ' || sqlerrm); exception when others then null; end;
      end;
    end if;
  end loop;
end $f$;

-- ===== 4. app__gap238_du (tệp 238): (ca, loại tiền) có dòng bù sửa thẳng → xét theo số RÒNG (dư − thiếu nằm trong [min(0, lệch), max(0, lệch)]);
--          không có dòng bù → y nguyên cách cũ =====
create or replace function public.app__gap238_du(p_report bigint) returns table(item text, lech bigint, done bigint)
 language sql stable security definer set search_path to 'public' as $f$
  with v as (select i.item, coalesce((t.j ->> i.item)::bigint, 0) lech from (select public.app__gap238_tien(p_report) j) t cross join (values ('tien_mat'), ('chuyen_khoan')) i(item)
              where exists (select 1 from public.app__gap238_xl(p_report) z where z.item = i.item)),
  w as (select v.item, v.lech,
      coalesce((select sum(s.amount) from public.shift_shortfalls s where s.report_id = p_report and s.item = v.item and s.status <> 'huy'), 0)
      + coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = v.item and not coalesce(g.auto, false) and (g.kind = 'quan_chiu' or (g.kind = 'treo' and v.lech <= 0))), 0)
      + coalesce((select sum(m.amount) from public.gap_matches m where m.short_report = p_report and m.item = v.item and m.status in ('da_duyet', 'cho_duyet')), 0)
      + coalesce((select sum(q.amount) from public.stc_gap_requests q where q.report_id = p_report and q.item = v.item and q.status = 'cho_duyet'), 0) thieu,
      coalesce((select sum(g.amount) from public.gap_decisions g where g.report_id = p_report and g.item = v.item and not coalesce(g.auto, false) and (g.kind = 'thu_khac' or (g.kind = 'treo' and v.lech > 0))), 0)
      + coalesce((select sum(m.amount) from public.gap_matches m where m.over_report = p_report and m.item = v.item and m.status in ('da_duyet', 'cho_duyet')), 0) du,
      exists (select 1 from public.gap_decisions g where g.report_id = p_report and g.item = v.item and g.sua_thang) st from v)
  select w.item, w.lech, (case when w.st then abs(w.du - w.thieu) else w.thieu + w.du end)::bigint from w
   where case when w.st then w.du - w.thieu < least(0, w.lech) or w.du - w.thieu > greatest(0, w.lech)
              else w.thieu > greatest(-w.lech, 0) or w.du > greatest(w.lech, 0) end
$f$;

-- ===== 5. Cửa "ca đã Hoàn thành → Mở lại trước": có cờ sửa thẳng thì bỏ qua (ca GIỮ dấu Hoàn thành) =====
create or replace function public.app__stc_ds_need(p_report bigint, p_open boolean) returns public.shift_reports
 language plpgsql stable security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); r public.shift_reports;
begin
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy ca.'; end if;
  if r.status <> 'hoan_thanh' then raise exception 'Nhân viên chưa gửi phiếu ca này.'; end if;
  if a.id is null or coalesce(a.locked, 0) = 1 or not coalesce(public.app__ca_auto_ok(a, r.branch_id), false) then
    raise exception 'Chỉ Chủ, Quản lý tổng hoặc quản lý đối soát của cơ sở này đối soát tiền được.';
  end if;
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng này đã CHỐT.'; end if;
  if public.app__tien_locked(r.branch_id, r.work_date) then   -- tệp 274: tháng đã Chốt tiền
    raise exception 'Tháng % đã CHỐT TIỀN — quản lý bấm "Mở lại Chốt tiền" ở Chốt tháng (ghi lý do) rồi mới sửa.', to_char(r.work_date::date, 'MM/YYYY');
  end if;
  if p_open and public.app__sua_thang() then null;   -- tệp 279: sửa thẳng ở Chốt tháng — không cần Mở lại, ca giữ dấu Hoàn thành
  elsif p_open and public.app__ds_moi() then   -- tệp 173: luật mới (trang đối soát ca mới) — sửa tự do tới khi Hoàn thành
    if exists (select 1 from public.stc_ca_done where report_id = p_report) then raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.'; end if;
  elsif p_open and coalesce((public.app__stc_ds_state(p_report) ->> 'done')::boolean, false) then
    raise exception 'Ca đã chốt tiền — bấm "Mở lại chốt" trước khi sửa.';
  end if;
  return r;
end $f$;

create or replace function public.app__stc_recon_tick() returns trigger
 language plpgsql security definer set search_path to 'public' as $f$
declare thu boolean; chi boolean; cnt boolean;
begin
  if tg_op = 'INSERT' then return new; end if;   -- bản chụp đầu tiên từ phiếu nhân viên: chưa có gì đổi
  if public.app__sua_thang() then return new; end if;   -- tệp 279: sửa thẳng ở Chốt tháng — ca giữ dấu Hoàn thành và các dấu đã soát
  thu := public.app__stc_moves_key(old.data -> 'moves', true) is distinct from public.app__stc_moves_key(new.data -> 'moves', true);
  chi := public.app__stc_moves_key(old.data -> 'moves', false) is distinct from public.app__stc_moves_key(new.data -> 'moves', false);
  cnt := (old.data ->> 'cash_counted') is distinct from (new.data ->> 'cash_counted');
  if (thu or chi) and exists (select 1 from public.stc_ca_done where report_id = new.report_id) then
    raise exception 'Ca đã hoàn thành đối soát — bấm Mở lại trước.';
  end if;
  if thu then perform public.app__stc_untick(new.report_id, array['tn', 'sot', 'ld', 'sau_tm', 'sau_ck']); end if;
  if chi then perform public.app__stc_untick(new.report_id, array['that', 'lon', 'ld', 'sau_tm', 'sau_ck']); end if;
  if cnt then perform public.app__stc_untick(new.report_id, array['goi', 'ld', 'sau_tm']); end if;
  return new;
end $f$;

-- ===== 6. Sửa thẳng khoản thu chi của ca ở Chốt tháng =====
-- p_mkey null = thêm khoản; p.delete = true = xoá; còn lại = sửa (kind tien_mat | chuyen_khoan, amount có dấu: âm là chi, note, category_id) — như app_stc_move_save.
-- p_xem = true: chạy hết rồi hoàn tác, trả số của ca trước / sau + dòng bù để hộp sửa hiện "Sửa xong, số của ca này đổi…" trước khi lưu.
create or replace function public.app_fin_ca_move_save(p_report bigint, p_mkey text, p jsonb, p_reason text, p_xem boolean default false) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare a public.accounts := public.app_account(); r public.shift_reports; chu boolean; why text := nullif(trim(coalesce(p_reason, '')), ''); th text;
        cu jsonb; moi jsonb; bu jsonb; nk text; mo record; mn record; oc public.fin_move_cats; kq jsonb; xoa boolean := coalesce((p ->> 'delete')::boolean, false);
begin
  if a.id is null or coalesce(a.locked, 0) = 1 then raise exception 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'; end if;
  select * into r from public.shift_reports where id = p_report;
  if r.id is null then raise exception 'Không tìm thấy phiếu ca.'; end if;
  select null::bigint report_id, null::text pay, null::bigint amount, null::text note into mo;
  select null::bigint report_id, null::text pay, null::bigint amount, null::text note into mn;
  chu := coalesce(a.system_role, '') = 'chu';
  if not chu and not coalesce(public.app__stc_can(r.branch_id), false) then raise exception 'Bạn không được sửa thu chi của cơ sở này.'; end if;
  th := to_char(r.work_date::date, 'MM/YYYY');
  if public.app__fin_locked(r.branch_id, r.work_date) then raise exception 'Tháng % của cơ sở này đã CHỐT — Chủ mở lại chốt tháng (ghi lý do) rồi mới sửa.', th; end if;
  if not chu and exists (select 1 from public.fin_money_closes c where c.branch_id = r.branch_id and c.month = left(r.work_date, 7)) then
    raise exception 'Tháng % đã Chốt tiền — Mở lại Chốt tiền trước (nút "Mở lại Chốt tiền" ở Chốt tháng, ghi lý do) rồi mới sửa.', th;
  end if;
  if r.status <> 'hoan_thanh' or not exists (select 1 from public.stc_ca_done d where d.report_id = r.id) then
    raise exception 'Ca % % chưa Hoàn thành đối soát — sửa ở trang đối soát của ca.', r.shift, to_char(r.work_date::date, 'DD/MM');
  end if;
  if why is null and not coalesce(p_xem, false) then raise exception 'Ghi lý do sửa.'; end if;
  if p_mkey is not null then
    select * into mo from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = r.id and t.mkey = p_mkey;
    if mo.report_id is null then raise exception 'Khoản này vừa thay đổi. Tải lại trang rồi sửa lại.'; end if;
    select * into oc from public.fin_move_cats f where f.report_id = r.id and f.mkey = p_mkey;
  end if;
  cu := public.app__gap238_tien(r.id);
  perform set_config('app.sua_thang', '1', true);
  perform set_config('app.ds_moi', '1', true);
  perform set_config('app.sua_thang_ly_do', coalesce(why, 'xem trước'), true);
  if coalesce(p_xem, false) then
    begin
      nk := public.app_stc_move_save(r.id, p_mkey, p, coalesce(why, 'xem trước'));
      bu := public.app__sua_thang_bu(); moi := public.app__gap238_tien(r.id);
      kq := jsonb_build_object('xem', true, 'mkey', nk, 'lech_cu', cu, 'lech_moi', moi, 'bu', coalesce(bu, '[]'::jsonb));
      raise exception using errcode = 'ZX279', message = 'sua_thang_xem';
    exception when sqlstate 'ZX279' then null;
    end;
    perform set_config('app.sua_thang', '', true); perform set_config('app.sua_thang_ly_do', '', true); perform set_config('app.ds_moi', '', true);
    return kq;
  end if;
  nk := public.app_stc_move_save(r.id, p_mkey, p, why);
  -- khoản chi đang "Không tính" (có lý do, tệp 240 / 254): sửa mà không chọn nhóm thì giữ "Không tính"
  if nk is not null and oc.report_id is not null and oc.category_id is null and coalesce(oc.excluded, 0) = 1 and nullif(p ->> 'category_id', '') is null
     and coalesce(nullif(p ->> 'amount', '')::bigint, mo.amount) < 0 then
    update public.fin_move_cats set excluded = 1, checked = 1, checked_by = a.id, checked_at = public.vn_now_text(), ly_do = oc.ly_do where report_id = r.id and mkey = nk;
  end if;
  bu := public.app__sua_thang_bu(); moi := public.app__gap238_tien(r.id);
  if nk is not null then select * into mn from public.app__tc_moves_x(r.branch_id, r.work_date, r.work_date) t where t.report_id = r.id and t.mkey = nk; end if;
  insert into public.shift_recon_log(report_id, action, field, before, after, reason, by_account)
  values (r.id, 'sua_thang_chot_thang', 'moves',
          jsonb_build_object('khoan', case when mo.report_id is not null then jsonb_build_object('kind', mo.pay, 'amount', mo.amount, 'note', mo.note, 'category_id', oc.category_id) end, 'lech', cu),
          jsonb_build_object('khoan', case when mn.report_id is not null then jsonb_build_object('kind', mn.pay, 'amount', mn.amount, 'note', mn.note,
                               'category_id', (select f.category_id from public.fin_move_cats f where f.report_id = r.id and f.mkey = nk)) end,
                             'lech', moi, 'bu', bu, 'xoa', xoa),
          'Sửa thẳng ở Chốt tháng: ' || why, a.id);
  -- Q3: Chủ sửa tháng đã Chốt tiền → dấu giữ, cập nhật tổng sổ quỹ đã chốt, nhật ký chu_sua, báo người đã Chốt tiền (tệp 274)
  perform public.app__tien_kiem(r.branch_id, r.work_date, false, 'shift_report_recon',
    jsonb_build_object('ca', r.id, 'khoan', case when mo.report_id is not null then jsonb_build_object('amount', mo.amount, 'note', mo.note) end, 'lech', cu),
    jsonb_build_object('ca', r.id, 'khoan', case when mn.report_id is not null then jsonb_build_object('amount', mn.amount, 'note', mn.note) end, 'lech', moi, 'ly_do', why));
  perform public.app_log('sua_thang_chot_thang', 'report=' || r.id || ' ' || coalesce(p_mkey, 'them') || ' -> ' || coalesce(nk, 'xoa'));
  -- dòng bù đã ghi, bản chụp đã theo số mới → bỏ cờ ngay (lệnh sau trong cùng giao dịch lại theo luật thường)
  perform set_config('app.sua_thang', '', true); perform set_config('app.sua_thang_ly_do', '', true); perform set_config('app.ds_moi', '', true);
  return jsonb_build_object('xem', false, 'mkey', nk, 'lech_cu', cu, 'lech_moi', moi, 'bu', coalesce(bu, '[]'::jsonb));
end $f$;
revoke all on function public.app_fin_ca_move_save(bigint, text, jsonb, text, boolean) from public, anon;
grant execute on function public.app_fin_ca_move_save(bigint, text, jsonb, text, boolean) to authenticated;

insert into public.app_migrations(file) values ('279_sua_thang_chot_thang.sql') on conflict (file) do nothing;
