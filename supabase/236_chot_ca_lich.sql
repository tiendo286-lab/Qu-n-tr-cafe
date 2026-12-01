-- 236 — Chốt ca xem từng ngày (anh Tiến duyệt 01/12/2026): danh sách phiếu của một khoảng ngày cho lịch tháng, dòng nhắc phiếu chưa chốt xong, nút Tất cả.
-- Chỉ THÊM một hàm đọc, không sửa hàm nào đang chạy, không bảng mới. Không số tiền, không tên người. Chạy lại nhiều lần không sao.
-- q = người xem đối soát được quán này (app__stc_can); ds = trạng thái nhẹ của ca đã gửi mà chưa đối soát xong (app__ca_ds_row nhẹ), chỉ khi q.
create or replace function public.app_ca_lich(p_from text, p_to text, p_branch bigint default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f date; t date; ok bigint[]; sh text[] := public.app__shifts();
begin
  perform public.app__need('chot_ca');
  if coalesce(p_from, '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(p_to, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Khoảng ngày không hợp lệ.'; end if;
  begin f := p_from::date; t := p_to::date; exception when others then raise exception 'Khoảng ngày không hợp lệ.'; end;
  if t < f or t - f > 92 then raise exception 'Khoảng ngày không hợp lệ (tối đa 93 ngày).'; end if;
  ok := array(select b.id from public.branches b where (p_branch is null or b.id = p_branch) and coalesce(public.app__stc_can(b.id), false));   -- hỏi quyền mỗi quán một lần, không hỏi từng phiếu
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'b', r.branch_id, 'd', r.work_date, 's', r.shift, 'st', r.status, 'rc', r.recon_status, 'q', r.branch_id = any(ok),
                            'ds', case when r.branch_id = any(ok) and r.status = 'hoan_thanh' and r.recon_status is distinct from 'hoan_thanh' then public.app__ca_ds_row(r.id, true) end)
                          order by r.work_date, r.branch_id, array_position(sh, r.shift), r.id)
                     from public.shift_reports r
                    where r.work_date between p_from and p_to and (p_branch is null or r.branch_id = p_branch)), '[]'::jsonb);
end $$;
revoke all on function public.app_ca_lich(text, text, bigint) from public, anon;
grant execute on function public.app_ca_lich(text, text, bigint) to authenticated;

insert into public.app_migrations(file) values ('236_chot_ca_lich.sql') on conflict (file) do nothing;
