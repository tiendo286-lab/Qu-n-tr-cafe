-- 285 · Trả tiền mặt (ghép phiếu chi lương): mỗi người kèm thông tin x2 / làm hộ ai để web hiện nhãn (anh Tiến 04/12/2026: "chi ở đâu và nhân viên đi làm x2 hay không x2", chọn "chỉ hiện nhãn x2").
-- VÙNG KHOÁ 2 (phần 5 — trả lương tiền mặt): CHỈ THÊM 4 trường đọc vào app__tm_nguoi, giữ nguyên mọi trường cũ và cách tính.
--   x2      : ca này người đó làm thay có x2 (shift_covers.helper_id + x2, dòng còn khớp theo app__cv_tinh — như x2_hours của app_bang_cong)
--   x2_gio  : số giờ x2 của dòng đó · ho: làm hộ ai (tên người nghỉ) · duyet: buổi đã được Chủ / Quản lý tổng duyệt chưa
-- Không đổi tiền, giờ công, quyền, không ghi gì. Web không dùng x2 để chia tiền (anh chọn "chỉ hiện nhãn"). Chạy lại nhiều lần không sao.

create or replace function public.app__tm_nguoi(p_from text, p_to text) returns jsonb
language sql stable security definer set search_path = public as $$
  with d as materialized (select * from public.app__tm_dien(p_from, p_to)), c as materialized (select * from public.app__tm_ct(p_from, p_to)),
       tn as materialized (select * from public.app__cv_tinh(p_from, p_to))   -- tệp 285
  select coalesce(jsonb_agg(jsonb_build_object('report_id', d.report_id, 'date', d.work_date, 'shift', d.shift, 'branch_id', d.branch_id, 'branch', coalesce(b.display_code, b.code), 'employee_id', e.id, 'code', e.code, 'name', e.name,
           'ngoai', coalesce(e.is_outsider, false), 'gio', d.gio, 'tien', x.tien + d.cash,
           'st', case when d.cash > 0 then 'cu' when d.hrm then 'hrm' when x.hong > 0 then 'doi' when x.tien > 0 then 'da' else 'chua' end, 'phieu', x.ds)
           || jsonb_build_object('x2', coalesce(h.x2, false), 'x2_gio', coalesce(h.x2_gio, 0), 'ho', h.ho,
                'duyet', exists (select 1 from public.shift_cover_reviews v where v.report_id = d.report_id and v.ok_at is not null))   -- tệp 285
         order by d.work_date, array_position(public.app__shifts(), d.shift), b.sort_order, e.code), '[]'::jsonb)
    from d join public.employees e on e.id = d.employee_id join public.branches b on b.id = d.branch_id
    cross join lateral (select coalesce(sum(c.amount) filter (where c.con), 0) tien, count(*) filter (where not c.con) hong,
        coalesce(jsonb_agg(jsonb_build_object('pay_report_id', c.pay_report_id, 'mkey', c.mkey, 'date', c.pay_date, 'shift', c.pay_shift, 'branch', coalesce(pb.display_code, pb.code), 'note', c.pay_note, 'pay_amount', c.pay_amount,
          'amount', c.amount, 'con', c.con, 'by', public.app__acc_name(c.by_account), 'at', c.at,
          'dong', (select jsonb_agg(jsonb_build_object('report_id', q.report_id, 'employee_id', q.employee_id, 'amount', q.amount) order by q.id) from public.cv_tra_tien q where q.pay_report_id = c.pay_report_id and q.mkey = c.mkey)) order by c.id), '[]'::jsonb) ds
        from c left join public.branches pb on pb.id = c.pay_branch_id where c.report_id = d.report_id and c.employee_id = d.employee_id) x
    cross join lateral (select bool_or(sc.x2) x2, sum(tn.gio) filter (where sc.x2) x2_gio,
        string_agg(distinct coalesce(ab.name, ''), ', ') filter (where ab.id is not null) ho
        from public.shift_covers sc join tn on tn.id = sc.id and tn.thay left join public.employees ab on ab.id = sc.absent_id
       where sc.report_id = d.report_id and sc.helper_id = e.id) h
$$;
revoke all on function public.app__tm_nguoi(text, text) from public, anon, authenticated;

insert into public.app_migrations(file) values ('285_tm_x2_cho_xem.sql') on conflict (file) do nothing;
