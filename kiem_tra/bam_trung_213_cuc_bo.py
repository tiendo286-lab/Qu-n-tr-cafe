# Bài thử CỤC BỘ cho supabase/213_chan_bam_trung_tru_luong.sql: bấm "Trừ lương" 3 lần cùng lúc cho một ca thiếu 64.000 (2 người, mỗi người 32.000)
# → chỉ được ghi 2 khoản trừ lương (trước tệp 213: ghi cả 6). Cần 3 kết nối chạy song song nên viết bằng Python, không phải khối DO.
# Dùng (sau khi dựng CSDL cục bộ + seed.sql như kiem_tra/may_chu_cuc_bo/README.md):
#   PG_DIR=<thư mục> <pgv>/bin/python kiem_tra/bam_trung_213_cuc_bo.py
import os, sys, threading, time, pgserver, psycopg2

SP = os.environ.get('PG_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '_tam', 'pg')
uri = pgserver.get_server(os.path.join(SP, 'data'), cleanup_mode=None).get_uri()
A = 998802
LOGIN = """select set_config('request.jwt.claims', json_build_object('sub', (select auth_user_id from public.accounts
           where system_role = 'chu' and auth_user_id is not null order by id limit 1), 'role', 'authenticated')::text, true)"""
DON = f"""
  delete from public.shift_shortfalls where report_id = {A};
"""
DUNG = f"""
  insert into public.fin_categories(kind, name) select 'thu', 'Thu khác' where not exists (select 1 from public.fin_categories where kind = 'thu' and name = 'Thu khác');
  insert into public.fabi_stores(store_name, branch_id) values ('Cửa hàng thử 213', 1) on conflict do nothing;
  insert into public.bank_accounts(id, branch_id, account_no, active) values ({A}, 1, 'thu-213', 1) on conflict do nothing;
  -- mở 1.000.000 · bán 500.000 = TM 300.000 + CK 200.000 · đếm đủ 1.300.000 · ngân hàng nhận 136.000 (THIẾU 64.000)
  insert into public.shift_reports(id, branch_id, work_date, shift, status, recon_status, cash_mode, ql_counted,
      opening_cash, ipos_opening, total_revenue, pos_cash, pos_transfer, pos_debt, cash_counted, reported_transfer)
  values ({A}, 1, '2026-11-21', 'Tối', 'hoan_thanh', 'chua', 'ca', 1300000, 1000000, 1000000, 500000, 300000, 200000, 0, 1300000, 200000) on conflict do nothing;
  insert into public.fabi_shifts(ma_ca, store_name, branch_id, work_date, shift, dau, net, tm, ck, no, report_id)
  values ('thu-213-A', 'Cửa hàng thử 213', 1, '2026-11-21', 'Tối', 1000000, 500000, 300000, 200000, 0, {A}) on conflict do nothing;
  insert into public.bank_account_balances(report_id, account_id, opening, closing)
  select {A}, k.id, 0, case when k.id = {A} then 136000 else 0 end from public.bank_accounts k where k.branch_id = 1 and k.active = 1 on conflict do nothing;
  select set_config('app.ca_auto', '1', true);
  delete from public.shift_report_results where report_id = {A};
  insert into public.shift_report_results(report_id, item, result, amount) values ({A}, 'tien_mat', 'khop', 0), ({A}, 'chuyen_khoan', 'thieu', 64000);
"""

def one(sql):
    c = psycopg2.connect(uri); cur = c.cursor(); cur.execute(sql)
    try: r = cur.fetchall()
    except psycopg2.ProgrammingError: r = None
    c.commit(); c.close(); return r

one(DON); one(LOGIN + ';' + DUNG)
left = one(f"select (public.app__ca_money({A}) ->> 'ck_left')::bigint")[0][0]
kq = []; bad = 0
def line(ok, s):
    global bad
    bad += 0 if ok else 1; print(('ĐẠT ' if ok else 'HỎNG ') + s)
line(left == -64000, f'(0) ca thử dựng đúng: chuyển khoản thiếu {-left}')

E2 = one("select array_agg(id) from (select id from public.employees order by id limit 2) x")[0][0]
NGUOI = '[{"employee_id": %d, "amount": 32000}, {"employee_id": %d, "amount": 32000}]' % (E2[0], E2[1])

def bam(i):
    c = psycopg2.connect(uri); cur = c.cursor()
    try:
        cur.execute(LOGIN)
        cur.execute("select public.app_stc_gap_tl(%s, 'chuyen_khoan', %s::jsonb, 'bấm trùng 213')", (A, NGUOI))
        time.sleep(1.0)   # giữ giao dịch mở để 3 lần bấm chồng lên nhau như trên web
        c.commit(); kq.append((i, 'ghi'))
    except Exception as e:
        c.rollback(); kq.append((i, 'chặn: ' + str(e).strip().split('\n')[0]))
    finally: c.close()

ts = [threading.Thread(target=bam, args=(i,)) for i in range(3)]
for t in ts: t.start(); time.sleep(0.15)
for t in ts: t.join()
n, s, mx = one(f"select count(*), coalesce(sum(amount), 0), coalesce(max(c), 0) from (select amount, count(*) over (partition by employee_id) c from public.shift_shortfalls where report_id = {A} and item = 'chuyen_khoan' and status <> 'huy') x")[0]
for k in sorted(kq): print('   lần bấm', k[0] + 1, '→', k[1])
line(n == 2 and s == 64000 and mx == 1, f'(1) bấm 3 lần cùng lúc → {n} khoản trừ lương, tổng {s} (phải là 2 khoản, 64000, mỗi người 1 khoản)')
line(sum(1 for k in kq if k[1] == 'ghi') == 1 and sum(1 for k in kq if k[1].startswith('chặn')) == 2, '(2) 1 lần được ghi, 2 lần bị từ chối')
one(DON)   # ca thử 998802 để lại trong CSDL cục bộ (xoá phiếu ca kéo theo nhiều chốt chặn), lần sau dùng lại
print('KẾT QUẢ:', 'HỎNG' if bad else 'ĐẠT')
sys.exit(1 if bad else 0)
