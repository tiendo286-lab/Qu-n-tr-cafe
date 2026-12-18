-- 319_tra_kho_theo_ivt.sql — Luật trả kho mới (anh Tiến chốt 16/12 + 17/12/2026; thiết kế tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md mục 3.7, 8, "Chốt 17/12 tối")
--  1. Chỉ trả phiếu kế toán đã tích "Đã nhập kho IVT" (tệp 318). Phiếu còn món thiếu chờ kho mang thì chưa tích được → chưa trả được
--     (bỏ ngoại lệ tệp 293 "còn thiếu chờ giao bù vẫn trả được").
--  2. Mỗi tháng một lần trả kho (theo ngày trả; lần đã huỷ không tính; bù trừ không tính). Gộp mọi quán như cũ.
-- Không đổi: tiền theo ngày xuất, chia theo quán, Quỹ kho, bù trừ, Chốt tháng tài chính. Phiếu đã trả / đã tích trước đó đã có ivt_at (tệp 318).
-- Chạy lại nhiều lần không sao. Cần tệp 318 chạy trước.

create or replace function public.app__hh_tt_ly_do(i public.delivery_invoices) returns text
language sql stable security definer set search_path to 'public' as $function$
  select case when i.doc_no is null then case when i.state = 'dang_chuyen' then 'Hàng đang tới, chưa có hoá đơn kho' else 'Chờ kế toán ghép hoá đơn kho' end
              when coalesce(i.total, 0) <= 0 then 'Phiếu chưa có tổng tiền'
              else coalesce(public.app__hh_step_left(i), case when i.ivt_at is null then 'Chưa tích Đã nhập kho IVT' end) end   -- tệp 319
$function$;

do $$ declare d text; a1 text := $v$  d := public.app__kho_ngay(p ->> 'ngay', null);
$v$;
begin
  d := pg_get_functiondef('public.app_kho_tra(jsonb)'::regprocedure);
  if position('tệp 319' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a1, ''))) / length(a1) <> 1 then raise exception '319: app_kho_tra đổi khác dự kiến'; end if;
  execute replace(d, a1, a1 || $v$  -- tệp 319 (anh Tiến 16/12): mỗi tháng một lần trả kho; lần đã huỷ / bù trừ không tính
  if exists (select 1 from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and left(k.ngay, 7) = left(d, 7)) then
    raise exception 'Tháng % đã có một lần trả kho (ngày %) — mỗi tháng trả một lần. Muốn trả lại thì Chủ huỷ lần trả cũ ở Quỹ kho rồi tích gộp các phiếu.',
      public.app__thang_vn(d), (select to_char(min(k.ngay)::date, 'DD/MM') from public.kho_quy k where k.loai = 'tra_kho' and k.huy_at is null and left(k.ngay, 7) = left(d, 7));
  end if;
$v$);
end $$;

insert into public.app_migrations(file) values ('319_tra_kho_theo_ivt.sql') on conflict (file) do nothing;
