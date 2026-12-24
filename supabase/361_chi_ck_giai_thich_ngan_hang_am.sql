-- 361 — Ngân hàng của ca nhận âm: khoản CHI BẰNG CHUYỂN KHOẢN ghi trong ca cũng giải thích phần âm (anh Tiến 24/12/2026). VÙNG KHOÁ 1.
-- Lỗi lộ ở ca Sáng 21/12 LHP: mua cối máy xay 3.850.000 bằng chuyển khoản > tiền khách chuyển → ngân hàng ca nhận −632.000 (khớp tới 9.000),
--   nhưng app__ca_ck_am chỉ trừ Nợ Kho tổng + nợ chuyển khoản (tệp 273, 325), quên khoản chi chuyển khoản của ca → khung đỏ "chưa có phiếu" không tắt,
--   app_stc_ds_done chặn Hoàn thành, dù tệp 276 đã chốt "chi phí quán = khoản chi chuyển khoản của ca" là một cách ghi tiền đi ra.
-- Nay: con = received + Nợ Kho tổng + nợ CK khác + tổng khoản chi chuyển khoản của ca (mọi dòng chuyển khoản âm trong moves hiệu lực, kể cả đổi CK → tiền mặt).
-- Chỉ đổi một hàm; cách tính tiền / số lệch / tồn quỹ không đổi. Thêm khoá 'chi' để giao diện đọc nếu cần.
create or replace function public.app__ca_ck_am(r public.shift_reports) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with b as (select (public.app__kt_bank_sum(r) ->> 'received')::bigint rec),
       k as (select coalesce(sum(d.amount) filter (where d.grp = 'kho' or lower(trim(coalesce(d.table_name, ''))) = 'kho tổng'), 0)::bigint kho,
                    coalesce(sum(d.amount) filter (where not coalesce(d.grp = 'kho' or lower(trim(coalesce(d.table_name, ''))) = 'kho tổng', false)), 0)::bigint no
               from public.shift_debts d
              where d.report_id = r.id and d.kind = 'ck' and d.amount > 0),
       c as (select coalesce(-sum((m ->> 'amount')::bigint), 0)::bigint chi   -- chi_ck_361
               from jsonb_array_elements(coalesce(public.app__ca_eff(r.id) -> 'moves', '[]'::jsonb)) m
              where m ->> 'kind' = 'chuyen_khoan' and (m ->> 'amount')::bigint < 0)
  select jsonb_build_object('received', b.rec, 'kho', k.kho, 'no', k.no, 'chi', c.chi,
                            'con', case when b.rec is null then null else b.rec + k.kho + k.no + c.chi end) from b, k, c $$;
revoke all on function public.app__ca_ck_am(public.shift_reports) from public, anon, authenticated;

insert into public.app_migrations(file) values ('361_chi_ck_giai_thich_ngan_hang_am.sql') on conflict (file) do nothing;
