-- Tệp 259 — sửa lỗi mức THẤP nhóm X (rà soát 01/12): kiểm đầu vào + câu báo lỗi tiếng Việt.
-- Không đổi cách tính tiền / lương, không mở thêm quyền. Chạy lại nhiều lần không sao (vá theo đoạn, đã vá thì bỏ qua).

create or replace function pg_temp.va259(p_fn text, p_cu text, p_moi text) returns void language plpgsql as $va$
declare o oid; d text;
begin
  select p.oid, pg_get_functiondef(p.oid) into strict o, d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = p_fn;
  if position(p_moi in d) > 0 then return; end if;   -- đã vá
  if position(p_cu in d) = 0 then raise exception 'Tệp 259: không thấy đoạn cần vá trong % — hàm đã đổi, cần xem lại: %', p_fn, left(p_cu, 80); end if;
  execute replace(d, p_cu, p_moi);
end $va$;

-- ===== a3.12 — xoá tài khoản ngân hàng đã có tiền về chậm / chuyển ra / số nhập: báo tiếng Việt thay vì lỗi khoá ngoại
select pg_temp.va259('app_kt_account_delete',
  E'  delete from public.bank_accounts where id = p_id;',
  E'  if exists (select 1 from public.bank_late_receipts x where x.account_id = p_id) or exists (select 1 from public.shift_bank_outs x where x.account_id = p_id)\n     or exists (select 1 from public.bank_balance_import x where x.account_id = p_id) or exists (select 1 from public.kt_bank_nhap x where x.account_id = p_id) then\n    raise exception ''Tài khoản đã có tiền về chậm / chuyển ra / số dư đã nhập nên không xóa được (giữ lịch sử). Hãy chọn "Ngừng dùng".'';   -- tệp 259\n  end if;\n  delete from public.bank_accounts where id = p_id;');

-- ===== a3.13 — số dư ngân hàng âm (gọi thẳng hàm): chặn
select pg_temp.va259('app_kt_bank_save_accounts',
  E'    if v_out < 0 then raise exception',
  E'    if v_open < 0 or v_close < 0 then raise exception ''Số dư không được âm (tài khoản %).'', acc.account_no; end if;   -- tệp 259\n    if v_out < 0 then raise exception');

-- ===== a4.26 — số lượng "NaN" gửi thẳng lên được nhận: chặn
select pg_temp.va259('app_gh_receive',
  E'if (x ->> ''qty'')::numeric < 0 then raise exception ''Số lượng không được âm.''; end if;',
  E'if (x ->> ''qty'')::numeric < 0 or (x ->> ''qty'')::numeric = ''NaN''::numeric then raise exception ''Số lượng không được âm.''; end if;');
select pg_temp.va259('app_nh_check',
  E'if p_qty is not null and p_qty < 0 then',
  E'if p_qty is not null and (p_qty < 0 or p_qty = ''NaN''::numeric) then');

-- ===== a2b.11 — thêm khoản thu chi vào nhóm đã ngừng dùng: chặn (khoản cũ giữ nhóm cũ thì vẫn sửa được)
select pg_temp.va259('app_fin_entry_save',
  E'  if cat is not null and not exists (select 1 from public.fin_categories where id = cat and kind = k) then raise exception ''Nhóm không đúng loại Chi / Thu.''; end if;',
  E'  if cat is not null and not exists (select 1 from public.fin_categories where id = cat and kind = k) then raise exception ''Nhóm không đúng loại Chi / Thu.''; end if;\n  if cat is not null and cat is distinct from old.category_id and exists (select 1 from public.fin_categories where id = cat and coalesce(active, 1) <> 1) then raise exception ''Nhóm này đã ngừng dùng — chọn nhóm khác.''; end if;   -- tệp 259');

insert into public.app_migrations(file) values ('259_thap_x.sql') on conflict (file) do nothing;
