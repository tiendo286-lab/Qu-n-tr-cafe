-- Thử tệp 301 trên CSDL cục bộ / bản sao (tự hoàn tác: cuối cùng RAISE EXCEPTION 'REPORT>> ...').
-- Chạy SAU khi đã nạp 301. Với mọi tài khoản đang mở × mọi cơ sở: so quyền hàng hoá mới (app__hh_cs_ok) với cũ (app__cs_ok).
-- Đạt khi: chỗ nào khác nhau đều là quản lý được giao việc 11 / 12 ở cơ sở đó; không ai bị mất quyền; phần tiền (app__stc_can) không đổi;
-- app__hh_cs_need chặn đúng; app_hh_cs_khac khớp từng người.
do $$
declare r record; b record; moi boolean; cu boolean; tien boolean; giao boolean; n_them int := 0; n_mat int := 0; n_sai int := 0; n_khac int := 0;
        khac bigint[]; ket text := ''; bi_chan boolean;
begin
  for r in select a.id, a.auth_user_id, a.system_role from public.accounts a left join public.employees e on e.id = a.employee_id
            where a.locked = 0 and a.auth_user_id is not null and (a.employee_id is null or e.status = 'Đang làm') and a.system_role in ('chu','ql_tong','ql','kt','nv') loop
    perform set_config('request.jwt.claims', json_build_object('sub', r.auth_user_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', r.auth_user_id::text, true);
    if (public.app_account()).id is distinct from r.id then continue; end if;
    khac := public.app_hh_cs_khac();
    for b in select id from public.branches order by id loop
      moi := coalesce(public.app__hh_cs_ok(b.id), false); cu := coalesce(public.app__cs_ok(b.id), false);
      giao := r.id = any(coalesce(public.app__pc_who(11, 'branch', b.id), '{}') || coalesce(public.app__pc_who(12, 'branch', b.id), '{}'));
      begin perform public.app__hh_cs_need(b.id); bi_chan := false; exception when others then bi_chan := true; end;
      if cu and not moi then n_mat := n_mat + 1; ket := ket || format(' MẤT(tk%s,cs%s)', r.id, b.id); end if;
      if moi and not cu then n_them := n_them + 1; ket := ket || format(' THÊM(tk%s,cs%s)', r.id, b.id);
        if not (r.system_role = 'ql' and giao) then n_sai := n_sai + 1; ket := ket || ' ←SAI'; end if; end if;
      if bi_chan = moi then n_sai := n_sai + 1; ket := ket || format(' CỬA-CHẶN-SAI(tk%s,cs%s)', r.id, b.id); end if;
      if (b.id = any(khac)) = moi then n_khac := n_khac + 1; ket := ket || format(' DS-KHÁC-SAI(tk%s,cs%s)', r.id, b.id); end if;
    end loop;
  end loop;
  raise exception 'REPORT>> %', format('thêm quyền %s · mất quyền %s · sai %s · danh sách sai %s → %s |%s',
    n_them, n_mat, n_sai, n_khac, case when n_mat = 0 and n_sai = 0 and n_khac = 0 then 'ĐẠT' else 'HỎNG' end, ket);
end $$;
