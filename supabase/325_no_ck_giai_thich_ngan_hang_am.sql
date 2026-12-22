-- 325 — Ngân hàng của ca nhận âm: MỌI khoản "Cho nợ chuyển khoản" ghi trong ca đều giải thích phần âm (anh Tiến đồng ý 19/12/2026).
-- Trước (tệp 273): chỉ Nợ Kho tổng ghi trong ca mới được tính → ca có phiếu cho mượn chuyển khoản đủ số (phần Chuyển khoản đã khớp)
--   vẫn bị chặn Hoàn thành "Ngân hàng ca này còn −… chưa có phiếu".
-- Nay: con = received + Nợ Kho tổng của ca + nợ chuyển khoản khác của ca. Tiền ra không có phiếu nào thì vẫn chặn như cũ.
-- Giữ 'kho' như cũ (giao diện đang đọc), thêm 'no' = nợ chuyển khoản khác ghi trong ca. Chỉ đổi một hàm; cách tính tiền / số lệch không đổi.
create or replace function public.app__ca_ck_am(r public.shift_reports) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with b as (select (public.app__kt_bank_sum(r) ->> 'received')::bigint rec),
       k as (select coalesce(sum(d.amount) filter (where d.grp = 'kho' or lower(trim(coalesce(d.table_name, ''))) = 'kho tổng'), 0)::bigint kho,
                    coalesce(sum(d.amount) filter (where not coalesce(d.grp = 'kho' or lower(trim(coalesce(d.table_name, ''))) = 'kho tổng', false)), 0)::bigint no
               from public.shift_debts d
              where d.report_id = r.id and d.kind = 'ck' and d.amount > 0)
  select jsonb_build_object('received', b.rec, 'kho', k.kho, 'no', k.no, 'con', case when b.rec is null then null else b.rec + k.kho + k.no end) from b, k $$;
revoke all on function public.app__ca_ck_am(public.shift_reports) from public, anon, authenticated;

insert into public.app_migrations(file) values ('325_no_ck_giai_thich_ngan_hang_am.sql') on conflict (file) do nothing;
