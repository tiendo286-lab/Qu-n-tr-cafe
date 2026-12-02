-- 264: Tồn đầu TÀI KHOẢN của Sổ thu chi (ngày bắt đầu sổ 01/11/2026) = số dư ngân hàng thật đầu ca sáng 01/11 kế toán đã nhập
-- (tiền tháng 10 chưa rút — anh Tiến 02/12/2026: "Tháng 10 t quên chưa rút", chọn "Ghi tồn đầu TK 01/11"). Tiền mặt giữ tồn đầu 0.
-- Số lấy từ bank_account_balances.opening của ca đầu tiên tháng 11 từng tài khoản: LHP 2.050.000 + 6.587.000 · ĐK 52.339.000 + 1.088.000
-- · HS 1.870.000 + 48.462.000 · Lela 45.626.000. Chạy lại nhiều lần không sao (ghi đè cùng số).
insert into public.fund_openings(branch_id, method, amount, note, updated_by)
values (1, 'chuyen_khoan', 8637000,  'Số dư ngân hàng 01/11 (tiền tháng 10 chưa rút) — anh Tiến 02/12', 1),
       (2, 'chuyen_khoan', 53427000, 'Số dư ngân hàng 01/11 (tiền tháng 10 chưa rút) — anh Tiến 02/12', 1),
       (3, 'chuyen_khoan', 50332000, 'Số dư ngân hàng 01/11 (tiền tháng 10 chưa rút) — anh Tiến 02/12', 1),
       (4, 'chuyen_khoan', 45626000, 'Số dư ngân hàng 01/11 (tiền tháng 10 chưa rút) — anh Tiến 02/12', 1)
on conflict (branch_id, method) do update set amount = excluded.amount, note = excluded.note, updated_by = excluded.updated_by, updated_at = public.vn_now_text();

insert into public.audit_log(account_id, action, detail)
select 1, 'so_quy_so_du_dau', 'tệp 264: tồn đầu tài khoản 01/11 = số dư ngân hàng (LHP 8637000, ĐK 53427000, HS 50332000, LL 45626000)'
 where not exists (select 1 from public.audit_log where action = 'so_quy_so_du_dau' and detail like 'tệp 264:%');

insert into public.app_migrations(file) values ('264_ton_dau_tk_t11.sql') on conflict (file) do nothing;
