-- 235 (anh Tiến chọn "A" 30/11/2026, thiết kế tai_lieu/superpowers/specs/2026-11-30-gio-chot-ca-design.md): GIỜ CỦA NHÂN VIÊN Ở PHIẾU CHỐT CA. Vùng khoá 2 (giờ công), đã báo anh.
--   1) Gửi phần Nhân viên: giờ về trước hoặc bằng giờ đến → máy chủ chặn (trước chỉ màn hình chặn, máy mở web cũ vẫn lọt). Cùng luật app__gio_ngay (tệp 227): ca Tối về tới 02:00 là hợp lệ.
--   2) app_ca_gio_khac: giờ của những người trong phiếu đang chốt ở các phiếu ĐÃ GỬI khác cùng ngày, để màn hình báo trùng giờ (báo rồi cho gửi, không chặn). Chỉ đọc.
-- Không đổi cách tính giờ công, duyệt, đối soát, quyền. Cần tệp 227. Chạy lại nhiều lần không sao.

select public.app__va_ham('public.app__ca_part_check(bigint, text)', 'tệp 235',
  $q$        raise exception 'Nhập giờ đến và giờ về của % – %.', s.code, s.name;
      end if;$q$,
  $q$        raise exception 'Nhập giờ đến và giờ về của % – %.', s.code, s.name;
      end if;
      -- tệp 235: giờ về phải sau giờ đến (ca Tối về sau nửa đêm, tới 02:00, là hợp lệ)
      if s.worked = 1 and not coalesce(public.app__hm_min(s.time_out) > public.app__hm_min(s.time_in)
           or (r.shift = 'Tối' and public.app__hm_min(s.time_out) <= 120 and public.app__hm_min(s.time_out) <> public.app__hm_min(s.time_in)), false) then
        raise exception 'Giờ về của % – % (%) phải sau giờ đến (%).', s.code, s.name, s.time_out, s.time_in;
      end if;$q$);

create or replace function public.app_ca_gio_khac(p_id bigint, p_emps bigint[]) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a public.accounts; r public.shift_reports;
begin
  a := public.app__need('chot_ca');
  select * into r from public.shift_reports where id = p_id;
  if r.id is null then raise exception 'Không tìm thấy phiếu chốt ca.'; end if;
  if not coalesce(public.app_can('doi_soat'), false) and not exists (select 1 from public.shift_report_parts p where p.report_id = p_id and p.claimed_by = a.id) then
    raise exception 'Chỉ người đang chốt ca này xem được.';
  end if;
  if coalesce(cardinality(p_emps), 0) > 80 then raise exception 'Hỏi quá nhiều người một lần.'; end if;
  return jsonb_build_object(
    'ft', (select coalesce(jsonb_agg(jsonb_build_object('start', bs.start_time, 'end', bs.end_time) order by bs.start_time), '[]'::jsonb)
             from public.branch_shifts bs join public.shifts s on s.id = bs.shift_id where bs.branch_id = r.branch_id and bs.enabled = 1 and not public.app__ca_chain(s.name)),
    'khac', (select coalesce(jsonb_agg(jsonb_build_object('employee_id', (s ->> 'employee_id')::bigint, 'report_id', q.id, 'shift', q.shift, 'branch_id', q.branch_id, 'branch', coalesce(b.display_code, b.code),
                 'time_in', s ->> 'time_in', 'time_out', s ->> 'time_out', 'lich_ft', coalesce(not public.app__ca_chain(public.app__ca_sched(q.id, (s ->> 'employee_id')::bigint) ->> 'shift'), false)) order by q.id), '[]'::jsonb)
               from public.shift_reports q join public.branches b on b.id = q.branch_id cross join lateral jsonb_array_elements(public.app__ca_staff(q.id)) s
              where q.work_date = r.work_date and q.id <> r.id and q.status = 'hoan_thanh' and coalesce((s ->> 'worked')::boolean, true) and (s ->> 'employee_id')::bigint = any(coalesce(p_emps, '{}'))));
end $$;
revoke all on function public.app_ca_gio_khac(bigint, bigint[]) from public, anon;
grant execute on function public.app_ca_gio_khac(bigint, bigint[]) to authenticated;

insert into public.app_migrations(file) values ('235_gio_chot_ca.sql') on conflict (file) do nothing;
