-- 348 — Thông báo & nhắc việc (rà soát toàn bộ web 23/12/2026, hạng mục 6; anh Tiến chốt 4 điểm ngày 23/12).
--   1. Trang Thông báo chỉ đánh dấu đã đọc những tin ĐANG HIỆN (trước đây tải 100 tin mới nhất nhưng đánh dấu hết → tin cũ hơn mất dấu chưa đọc).
--   2. Không gửi tin cho người đã ngừng làm / tài khoản bị khoá; đường dẫn trong tin không còn dấu # ở đầu (bấm vào ra trang trắng).
--   3. Tin việc kế toán gửi cho AI CÓ QUYỀN KẾ TOÁN (vai Kế toán hoặc được cấp thêm quyền Kế toán) — trước đây chỉ tìm vai Kế toán,
--      không có ai mang vai đó thì đổ hết về Chủ (anh Tiến: "Gửi kế toán").
--   4. Tin nhắc việc theo quán ghi thêm mã quán (trước đây 4 quán = 4 tin y hệt). Quán chưa giao người kiểm quỹ thì máy không tạo việc
--      Kiểm quỹ (anh Tiến: "Không tạo khi chưa giao người"); các việc Kiểm quỹ đang treo không có người nhận được đóng lại.
--   5. Số đỏ Việc đếm đúng số việc trang đang hiện (anh Tiến: "Đếm cho khớp") — hàm app_viec_dem, chỉ đọc.
--   6. Quyết nhiều khoản phạt một lần (anh Tiến: "Thêm nút quyết nhiều khoản") — gọi lại đúng hàm quyết từng khoản, không thêm luật mới.
-- Không đổi cách tính tiền, không đổi quyền. Chạy lại nhiều lần không sao.

-- Vá thân hàm đang chạy (như tệp 244, 333): thay đúng MỘT đoạn, giữ nguyên phần còn lại và quyền gọi. Đã vá thì bỏ qua.
create or replace function pg_temp.va348(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text; n int;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  n := (length(d) - length(replace(d, p_cu, ''))) / length(p_cu);
  if n <> 1 then raise exception 'Tệp 348: thấy % chỗ cần vá trong % (phải đúng 1) — hàm đã đổi, cần xem lại: %', n, p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== 1. Đánh dấu đã đọc theo khoảng tin đang hiện; trả về số tin còn chưa đọc (để sửa số trên chuông)
create or replace function public.app_notifications_read_range(p_from bigint, p_to bigint)
returns int language plpgsql security definer set search_path = public as $function$
declare a public.accounts := public.app__need(null); n int;
begin
  if p_from is not null and p_to is not null then
    update public.notifications set read_at = public.vn_now_text()
     where account_id = a.id and read_at is null and id between least(p_from, p_to) and greatest(p_from, p_to);
  end if;
  select count(*) into n from public.notifications where account_id = a.id and read_at is null;
  return n;
end $function$;
revoke all on function public.app_notifications_read_range(bigint, bigint) from public, anon;
grant execute on function public.app_notifications_read_range(bigint, bigint) to authenticated;

-- ===== 2. Gửi tin: bỏ qua người đã ngừng làm / bị khoá; bỏ dấu # ở đầu đường dẫn
create or replace function public.app__notify(p_account bigint, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $function$
  insert into public.notifications(account_id, title, body, link, created_at)
  select p_account, p_title, p_body, regexp_replace(p_link, '^#+', ''), public.vn_now_text()
   where public.app__acc_dang_lam(p_account)
$function$;
revoke all on function public.app__notify(bigint, text, text, text) from public, anon, authenticated;

-- ===== 3. Ai nhận tin việc kế toán: vai Kế toán hoặc được cấp thêm quyền Kế toán (cùng luật app__kt_tick), đang làm
create or replace function public.app__kt_accs()
returns setof bigint language sql stable security definer set search_path = public as $function$
  select a.id from public.accounts a
   where public.app__acc_dang_lam(a.id)
     and (coalesce(a.system_role, '') = 'ke_toan'
          or exists (select 1 from public.account_perms p where p.account_id = a.id and p.perm = 'ke_toan'))
$function$;
revoke all on function public.app__kt_accs() from public, anon, authenticated;

-- Tin nhận hàng kho tổng: nhánh kế toán theo app__kt_accs; chỉ khi KHÔNG còn ai có quyền kế toán mới báo Chủ
create or replace function public.app__nh_notify(p_branch bigint, p_title text, p_body text, p_link text, p_ql boolean, p_kt boolean)
returns void language plpgsql security definer set search_path = public as $function$
declare x bigint; kt bigint[] := array(select public.app__kt_accs());
begin
  for x in select a.id from public.accounts a
            where coalesce(a.locked, 0) = 0 and a.id is distinct from (public.app_account()).id
              and ((p_ql and (a.system_role = 'ql_tong'
                               or (a.system_role = 'ql' and (exists (select 1 from public.employee_branches eb where eb.employee_id = a.employee_id and eb.branch_id = p_branch)
                                                          or exists (select 1 from public.fin_branch_managers m where m.account_id = a.id and m.branch_id = p_branch)))))
                or (p_kt and (a.id = any(kt) or (cardinality(kt) = 0 and a.system_role = 'chu')))) loop
    perform public.app__notify(x, p_title, p_body, p_link);
  end loop;
end $function$;
revoke all on function public.app__nh_notify(bigint, text, text, text, boolean, boolean) from public, anon, authenticated;

-- Chủ trả kho / Chủ bấm Đã nhận thay: tin báo kế toán — chỉ đổi dòng chọn người nhận, không đụng phần tiền
select pg_temp.va348('app_kho_tra', $o$from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0$o$,
  $n$from public.accounts o where o.id in (select public.app__kt_accs()) /*tệp 348*/$n$);
select pg_temp.va348('app_kho_nhan', $o$from public.accounts o where o.system_role = 'ke_toan' and coalesce(o.locked, 0) = 0$o$,
  $n$from public.accounts o where o.id in (select public.app__kt_accs()) /*tệp 348*/$n$);

-- ===== 4. Việc theo quán: tin ghi thêm mã quán khi tiêu đề chưa có; Kiểm quỹ không tạo khi quán chưa giao người
create or replace function public.app__pc_ttl(p_title text, p_branch bigint)
returns text language sql stable security definer set search_path = public as $function$
  select coalesce(p_title, '') || case when c.code is not null and c.code <> '' and position(c.code in coalesce(p_title, '')) = 0 then ' · ' || c.code else '' end
    from (select public.app__pc_bcode(p_branch) code) c
$function$;
revoke all on function public.app__pc_ttl(text, bigint) from public, anon, authenticated;

select pg_temp.va348('app__pc_tick', $o$    if t.id is null and public.app__pc_off(s.job, s.branch_id) then continue; end if;$o$,
  $n$    if t.id is null and public.app__pc_off(s.job, s.branch_id) then continue; end if;
    -- tệp 348: quán chưa giao người kiểm quỹ → không tạo, không mở lại việc Kiểm quỹ (giao người rồi thì lượt sau tự có việc)
    if s.job = 10 and (t.id is null or t.done_at is not null)
       and cardinality(public.app__pc_who(10, (select j10.steps->s.step->>'who' from public.pc_jobs j10 where j10.job = 10), s.branch_id)) = 0 then continue; end if;$n$);
select pg_temp.va348('app__pc_tick', $o$perform public.app__viec_notify(a, 'Việc mới: ' || t.title, r.name$o$,
  $n$perform public.app__viec_notify(a, 'Việc mới: ' || public.app__pc_ttl(t.title, t.branch_id), r.name$n$);
select pg_temp.va348('app__pc_tick', $o$perform public.app__viec_notify(a, 'Việc chờ bạn: ' || r.name, t.title, '/viec');$o$,
  $n$perform public.app__viec_notify(a, 'Việc chờ bạn: ' || r.name, public.app__pc_ttl(t.title, t.branch_id), '/viec');$n$);
select pg_temp.va348('app__pc_tick', $o$st.accounts accs, t2.title ttl, st.name nm, st.due_at due$o$,
  $n$st.accounts accs, public.app__pc_ttl(t2.title, t2.branch_id) ttl, st.name nm, st.due_at due$n$);

-- Việc Kiểm quỹ đang mở mà không có ai nhận (quán chưa giao người): đóng lại, ghi rõ lý do
do $$
declare nw text := public.vn_now_text(); t record;
begin
  for t in select pt.id from public.pc_tasks pt
            where pt.job = 10 and pt.done_at is null
              and cardinality(public.app__pc_who(10, (select j.steps->0->>'who' from public.pc_jobs j where j.job = 10), pt.branch_id)) = 0
              and not exists (select 1 from public.pc_steps s where s.task_id = pt.id and s.done_at is null and cardinality(s.accounts) > 0) loop
    update public.pc_steps set done_at = nw where task_id = t.id and done_at is null;
    update public.pc_tasks set done_at = nw, done_note = 'Quán chưa giao người kiểm quỹ' where id = t.id;
  end loop;
end $$;

-- ===== 5. Số đỏ Việc: đếm đúng những việc hai trang đang hiện. CHỈ ĐỌC (không chạy máy tạo việc).
--   viec    = số "Đang mở" của trang Việc của tôi: việc Bảng phân công + Giao việc riêng (cùng điều kiện app_pc_mine) + phiếu đào tạo của tôi.
--   hom_nay = số "Việc của tôi" của trang Việc hôm nay: gộp các nguồn như collectWork (docs/js/hom_nay_viec.js), trùng khoá thì tính một.
--   p_hom_nay = false: chỉ cần số viec (màn quản lý không hiện số Hôm nay; đếm nó mất ~0,7 giây với Chủ / Quản lý tổng) → hom_nay trả null.
--   Nguồn nào lỗi thì bỏ qua nguồn đó (trang cũng làm vậy). Bài so từng tài khoản: kiem_tra/thong_bao_348_cuc_bo.sql.
create or replace function public.app_viec_dem(p_hom_nay boolean default true)
returns jsonb language plpgsql stable security definer set search_path = public as $function$
declare a public.accounts := public.app__need(null);
  nv boolean := coalesce(public.app_can('nhan_viec'), false);
  pc_ids bigint[] := '{}'; gv_ids bigint[] := '{}'; dt_ids bigint[] := '{}'; keys text[] := '{}'; k1 text[]; j jsonb;
begin
  if nv then
    pc_ids := array(select t.id from public.pc_tasks t
                     where t.done_at is null and exists(select 1 from public.pc_steps s where s.task_id = t.id and s.done_at is null and a.id = any(s.accounts)));
    gv_ids := array(select k.id from public.tasks k
                     where k.cancelled_at is null and k.cv_kind is null and k.status <> 'hoan_thanh' and (
                       (k.status in ('da_giao', 'dang_xu_ly') and k.assignee_id = a.id)
                       or (k.status = 'cho_duyet' and coalesce(k.reviewer_id, k.giver_id, k.created_by) = a.id)
                       or (k.status = 'chua_phan_cong' and k.handover_item_id is not null and a.id = any(public.app__pc_who(24, 'branch', k.branch_id)))
                       or (k.ext_days is not null and coalesce(k.giver_id, k.created_by) = a.id)));
  end if;
  begin
    dt_ids := array(select (x->>'id')::bigint from jsonb_array_elements(public.app_dt_work_list(true)->'rows') x);
  exception when others then dt_ids := '{}'; end;
  if not coalesce(p_hom_nay, true) then
    return jsonb_build_object('viec', case when nv then cardinality(pc_ids) + cardinality(gv_ids) + cardinality(dt_ids) else 0 end, 'hom_nay', null);
  end if;

  keys := array(select 'pc:' || x from unnest(pc_ids) x) || array(select 'gv:' || x from unnest(gv_ids) x) || array(select 'dt:' || x from unnest(dt_ids) x);
  begin   -- việc tôi đã báo xong chờ kiểm tra + hạng mục đào tạo đã giao người hướng dẫn
    j := public.app_today_more();
    k1 := array(select 'gv:' || (x->>'id') from jsonb_array_elements(j->'review_wait') x)
       || array(select 'dtf:' || (x->>'training_id') || ':' || (x->>'item_no') from jsonb_array_elements(j->'followups') x);
    keys := keys || k1;
  exception when others then null; end;
  if a.employee_id is not null then
    begin   -- khoản âm: mới chưa xem, hoặc đã gửi giải trình đang chờ
      k1 := array(select 'ka:' || (x->>'id') from jsonb_array_elements(public.app_ka_mine()) x
                   where (x->>'status' = 'chua_xu_ly' or coalesce(x->>'auto_tru', '') not in ('', 'false', '0', 'null'))
                     and ((coalesce(x->>'seen_at', '') = '' and coalesce(x->>'reply', '') = '')
                          or (coalesce(x->>'reply', '') <> '' and x->>'status' = 'chua_xu_ly')));
      keys := keys || k1;
    exception when others then null; end;
  end if;
  begin   -- nội quy, cam kết, phần theo dõi của người giữ hồ sơ
    j := public.app_today_me();
    k1 := array(select 'nq' where jsonb_typeof(j->'rules') = 'object')
       || array(select 'ck' where jsonb_typeof(j->'commit') = 'object')
       || array(select 'nqf:' || (x->>'doc_id') || ':' || (x->>'version') from jsonb_array_elements(case when jsonb_typeof(j->'follow'->'rules') = 'array' then j->'follow'->'rules' else '[]'::jsonb end) x)
       || array(select 'ckf' where coalesce(nullif(j->'follow'->'commit'->>'pending', '')::numeric, 0) > 0)
       || array(select 'cka' where coalesce(nullif(j->'follow'->>'photo', '')::numeric, 0) > 0);
    keys := keys || k1;
  exception when others then null; end;
  begin   -- hồ sơ cần làm (như app_home_todo, trừ dòng "Việc của tôi" và dòng sao lưu hỏng mà trang để riêng)
    j := public.app__cv_home_legacy()->'items';
    k1 := array(select 'todo:' || (x->>'key') from jsonb_array_elements(j) x
                 where x->>'key' not in ('cong_viec_cua_toi', 'sao_luu_hong') and coalesce(nullif(x->>'n', '')::numeric, 0) > 0);
    if a.system_role = 'chu' and exists (select 1 from public.pc_penalties where status = 'cho') then k1 := k1 || array['todo:qua_han_phat']; end if;
    keys := keys || k1;
  exception when others then null; end;

  return jsonb_build_object(
    'viec', case when nv then cardinality(pc_ids) + cardinality(gv_ids) + cardinality(dt_ids) else 0 end,
    'hom_nay', (select count(distinct x) from unnest(keys) x));
end $function$;
revoke all on function public.app_viec_dem(boolean) from public, anon;
grant execute on function public.app_viec_dem(boolean) to authenticated;

-- ===== 6. Quyết nhiều khoản phạt một lần: chỉ Phạt hoặc Bỏ qua; từng khoản đi qua đúng app_pc_penalty_set
--   (chỉ Chủ, tiền > 0 và ≤ 5.000.000đ, bỏ qua phải có lý do, khoản đã quyết thì báo lỗi, báo cho người bị phạt, ghi nhật ký).
--   Một khoản lỗi thì cả lượt không ghi gì. p_items = [{"id": 12, "amount": 50000}, …] (bỏ qua thì không cần amount).
create or replace function public.app_pc_penalty_set_many(p_items jsonb, p_status text, p_reason text)
returns int language plpgsql security definer set search_path = public as $function$
declare a public.accounts := public.app__need('phan_cong'); x record; n int := 0;
begin
  if coalesce(a.system_role, '') <> 'chu' then raise exception 'Chỉ tài khoản Chủ xác nhận phạt.'; end if;
  if coalesce(p_status, '') not in ('phat', 'bo') then raise exception 'Chỉ chọn Phạt hoặc Bỏ qua.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Chưa chọn khoản nào.'; end if;
  if jsonb_array_length(p_items) > 500 then raise exception 'Mỗi lần quyết tối đa 500 khoản.'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) e where coalesce(e->>'id', '') !~ '^\d+$') then raise exception 'Danh sách khoản không hợp lệ.'; end if;
  if (select count(distinct e->>'id') from jsonb_array_elements(p_items) e) <> jsonb_array_length(p_items) then raise exception 'Có khoản bị chọn hai lần.'; end if;
  if p_status = 'phat' and exists (select 1 from jsonb_array_elements(p_items) e where coalesce(e->>'amount', '') !~ '^\d{1,9}$') then raise exception 'Nhập số tiền phạt cho từng khoản.'; end if;
  for x in select (e->>'id')::bigint id, case when p_status = 'phat' then (e->>'amount')::bigint end amount
             from jsonb_array_elements(p_items) e order by 1 loop
    perform public.app_pc_penalty_set(x.id, p_status, x.amount, p_reason);
    n := n + 1;
  end loop;
  return n;
end $function$;
revoke all on function public.app_pc_penalty_set_many(jsonb, text, text) from public, anon;
grant execute on function public.app_pc_penalty_set_many(jsonb, text, text) to authenticated;

insert into public.app_migrations(file) values ('348_thong_bao_nhac_viec.sql') on conflict (file) do nothing;
