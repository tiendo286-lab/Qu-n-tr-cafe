-- Hàng hoá — rà soát giao hàng, đợt 2 (anh Tiến 19/12/2026 "Làm ngay"; huỷ món thiếu: "Cho phép huỷ lưu lại lịch sử giống ivt" → "Đúng, làm vậy").
--  1. Huỷ món ở Kiểm soát: kế toán vẫn huỷ được (không cần Chủ duyệt) nhưng lý do phải rõ — ít nhất 3 chữ; Lịch sử phiếu lưu món, số, đơn vị,
--     tiền (theo giá phiếu), lý do; Hoàn tác cũng lưu số / tiền và trạng thái trước đó.
--  Không đổi dữ liệu, không đổi công thức tiền (app__nh_month_total, Trả kho). Chạy lại nhiều lần không lỗi.

-- ===== 1. Huỷ món: lý do rõ + lịch sử đủ =====
-- lý do rõ = ít nhất 3 chữ: cụm cách nhau bởi khoảng trắng, mỗi cụm có ít nhất một ký tự không phải dấu câu ("đã giao", "ok ok", ". . ." không đủ)
create or replace function public.app__hh_ly_do_ro(p text) returns boolean language sql immutable set search_path = public as $$
  select count(*) >= 3 from regexp_split_to_table(trim(coalesce(p, '')), '\s+') w where w ~ '[^[:punct:]]'
$$;

create or replace function public.app__gh_ev_fu() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.app__gh_ev(new.invoice_id, 'fu_tao', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty));
    return new;
  end if;
  if old.status is distinct from new.status then
    if new.status = 'xong' then
      perform public.app__gh_ev(new.invoice_id, 'fu_xong', jsonb_build_object('loai', new.kind, 'name', new.name, 'ref', new.resolved_ref, 'tien', new.resolved_amount, 'note', new.note));
    elsif new.status = 'huy' then
      -- tệp 325: lưu đủ món / số / đơn vị / tiền theo giá phiếu / lý do (app_gh_history bỏ 'tien' với người không xem tiền)
      perform public.app__gh_ev(new.invoice_id, 'fu_huy', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty, 'tien', new.amount, 'note', new.note));
    else
      perform public.app__gh_ev(new.invoice_id, 'fu_hoan_tac', jsonb_build_object('loai', new.kind, 'name', new.name, 'unit', new.unit, 'sl', new.qty,
        'tien', case when old.status = 'xong' then old.resolved_amount else new.amount end, 'tu', old.status));
    end if;
  end if;
  return new;
end $$;

create or replace function public.app_gh_fu_cancel(p_id bigint, p_reason text) returns void language plpgsql security definer set search_path = public as $$
declare a public.accounts; f public.delivery_followups;
begin
  a := public.app__need('ke_toan');
  select * into f from public.delivery_followups where id = p_id for update;
  if f.id is null or f.status <> 'cho' then raise exception 'Mục này đã xử lý rồi.'; end if;
  if not public.app__hh_ly_do_ro(p_reason) then raise exception 'Ghi lý do huỷ rõ ràng, ít nhất 3 chữ (vd: "kho đã trừ tiền", "nhân viên đếm nhầm").'; end if;   -- tệp 325
  if exists (select 1 from public.delivery_bu_items x where x.followup_id = f.id) then
    raise exception 'Món này đã có lần nhận hàng giao bù — xử lý ở trang Hàng hoá, dòng "Hàng thiếu" của phiếu gốc: quản lý xác nhận rồi kế toán chốt số (hoặc kế toán bỏ chốt, quản lý bỏ xác nhận, xoá lần nhận bù) trước.';   -- tệp 210, 323
  end if;
  update public.delivery_followups set status = 'huy', note = trim(p_reason), resolved_at = public.vn_now_text(), resolved_by = a.id where id = p_id;
  perform public.app_log('hang_hoa_kiem_soat', 'huy id=' || p_id);
end $$;

revoke all on function public.app__hh_ly_do_ro(text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('325_giao_hang_dot2.sql') on conflict (file) do nothing;
