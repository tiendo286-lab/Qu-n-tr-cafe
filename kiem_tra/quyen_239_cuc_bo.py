# Ma trận vai × hàm × cơ sở TRƯỚC / SAU tệp 239 (CSDL cục bộ, mọi thứ hoàn tác). Dữ liệu giả.
# Chạy: PGHOST=<máy> python kiem_tra/quyen_239_cuc_bo.py <csdl chưa hoặc đã có 239>   (csdl đã có 239 → tự nạp 239_hoan_lai nếu đưa đường dẫn ở tham số 2)
import os, sys, json, hashlib, psycopg2
A, B, C, D = 998001, 998002, 998003, 998004      # ca cơ sở 1: A 26/11 Tối (TM thiếu 50k, CK dư 40k) · B 25/11 Tối (TM dư 60k, CK thiếu 30k) · C 24/11 Tối (nợ cũ) · D 27/11 Tối (ĐÃ hoàn thành đối soát)
E = 998005                                        # ca cơ sở 2


def mo(db):
    con = psycopg2.connect(host=os.environ['PGHOST'], user='postgres', dbname=db); cu = con.cursor()
    cu.execute("select set_config('request.jwt.claims','{}',false)")
    return con, cu


def one(cu, q, *a):
    cu.execute(q, a); return cu.fetchone()[0]


def dung(cu):
    X = {}
    cu.execute("delete from pc_assign where job=1; insert into pc_assign(job,branch_id,accounts) values (1,1,array[3]),(1,2,array[4])")
    cu.execute("insert into branch_shifts(branch_id,shift_id,enabled,start_time,end_time) select b,s,1,(array['06:00','12:00','17:00'])[s],(array['12:00','17:00','23:00'])[s] from generate_series(1,2) b, generate_series(1,3) s on conflict (branch_id,shift_id) do update set start_time=excluded.start_time,end_time=excluded.end_time,enabled=1")
    cu.execute("insert into fabi_stores(store_name,branch_id) values ('CH thử 1',1),('CH thử 2',2) on conflict do nothing")
    cu.execute("insert into bank_accounts(id,branch_id,bank,account_no,active) values (998001,1,'BIDV','99800100',1),(998002,2,'BIDV','99800200',1)")
    cu.execute("set local session_replication_role = replica")
    dem = {A: 1250000, B: 1360000, C: 1300000, D: 1250000, E: 1250000}
    for rid, br, day in ((A, 1, '2026-11-26'), (B, 1, '2026-11-25'), (C, 1, '2026-11-24'), (D, 1, '2026-11-27'), (E, 2, '2026-11-26')):
        cu.execute("""insert into shift_reports(id,branch_id,work_date,shift,status,recon_status,cash_mode,ql_counted,opening_cash,ipos_opening,total_revenue,pos_cash,pos_transfer,pos_debt,cash_counted,reported_transfer,created_by,completed_by,completed_at)
                      values (%s,%s,%s,'Tối','hoan_thanh','chua','ca',%s,1000000,1000000,500000,300000,200000,0,%s,200000,5,5,'2026-11-28 00:00:00')""", (rid, br, day, dem[rid], dem[rid]))
        cu.execute("insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift,dau,net,tm,ck,no,report_id) values (%s,%s,%s,%s,'Tối',1000000,500000,300000,200000,0,%s)", ('thu%d' % rid, 'CH thử %d' % br, br, day, rid))
        cu.execute("insert into shift_report_staff(report_id,employee_id,source,worked,time_in,time_out) values (%s,%s,'lich',1,'17:00','22:00')", (rid, 5 if br == 1 else 6))
        cu.execute("insert into shift_report_parts(report_id,part,claimed_by,claimed_at,done_by,done_at) values (%s,'tien',5,'2026-11-26 17:00:00',5,'2026-11-26 22:00:00'),(%s,'nhan_su',5,'2026-11-26 17:00:00',5,'2026-11-26 22:00:00')", (rid, rid))
    # số dư ngân hàng nối tiếp: C 24/11 nhận 200k · B 25/11 nhận 170k · A 26/11 nhận 240k · D 27/11 nhận 200k
    for rid, o, c in ((C, 0, 200000), (B, 200000, 370000), (A, 370000, 610000), (D, 610000, 810000)):
        cu.execute("insert into bank_account_balances(report_id,account_id,opening,closing) values (%s,998001,%s,%s)", (rid, o, c))
    cu.execute("insert into bank_account_balances(report_id,account_id,opening,closing) values (%s,998002,0,200000)", (E,))
    cu.execute("insert into shift_report_moves(report_id,kind,amount,note,sort_order) values (%s,'tien_mat',0,'x',9) returning id", (C,)); cu.execute("delete from shift_report_moves where report_id=%s", (C,))
    # nợ
    X['no_c'] = one(cu, "insert into shift_debts(report_id,branch_id,table_name,amount,kind,created_by,grp,family,created_at) values (%s,1,'Khách C',70000,'bill',5,'khach',0,'2026-11-24 21:00:00') returning id", C)
    X['no_a_muon'] = one(cu, "insert into shift_debts(report_id,branch_id,table_name,amount,kind,created_by,grp,family,created_at) values (%s,1,'Khách A mượn',0+20000,'muon',5,'khach',0,'2026-11-26 21:00:00') returning id", A)
    X['no_ngoai'] = one(cu, "insert into shift_debts(branch_id,table_name,amount,kind,created_by,grp,family,created_at) values (1,'Khách ngoài',30000,'muon',3,'khach',0,'2026-11-20 10:00:00') returning id")
    X['no_thu'] = one(cu, "insert into shift_debts(report_id,branch_id,table_name,amount,kind,created_by,grp,family,created_at,closed_at,closed_by,closed_report_id,collect_kind,close_note) values (%s,1,'Khách đã trả',0+5000,'bill',5,'khach',0,'2026-11-24 21:00:00','2026-11-25 21:00:00',3,%s,'tien_mat','Quản lý ghi khi đối soát: x') returning id", C, B)
    # vay
    X['vay'] = one(cu, "insert into branch_loans(branch_id,person_id,loan_date,amount,note,created_by) values (1,(select min(id) from loan_people),'2026-11-20',500000,'',3) returning id")
    X['vay2'] = one(cu, "insert into branch_loans(branch_id,person_id,loan_date,amount,note,created_by) values (1,(select min(id) from loan_people),'2026-11-20',100000,'',3) returning id")
    X['tra'] = one(cu, "insert into branch_loan_payments(loan_id,pay_date,amount,created_by) values (%s,'2026-11-21',100000,3) returning id", X['vay'])
    # thu chi tay
    X['fe'] = one(cu, "insert into fin_entries(branch_id,entry_date,kind,category_id,amount,note,pay_method,created_by) values (1,'2026-11-26','chi',4,300000,'tiền điện','tien_mat',3) returning id")
    # lệch: 1 ghép chờ duyệt, 1 quyết định 'thu_khac' (do ql1)
    X['ghep'] = one(cu, "insert into gap_matches(branch_id,item,short_report,over_report,amount,reason,status,created_by) values (1,'tien_mat',%s,%s,10000,'x','cho_duyet',3) returning id", A, B)
    X['qd_fe'] = one(cu, "insert into fin_entries(branch_id,entry_date,kind,category_id,amount,note,pay_method,created_by,no_fund) values (1,'2026-11-25','thu',9,15000,'Tiền dư','tien_mat',3,true) returning id")
    X['qd'] = one(cu, "insert into gap_decisions(report_id,item,kind,amount,reason,fin_entry_id,created_by) values (%s,'tien_mat','thu_khac',15000,'x',%s,3) returning id", B, X['qd_fe'])
    X['anh'] = one(cu, "insert into shift_report_photos(report_id,path,created_by,kind) values (%s,'r%s/ipos/a.jpg',5,'ipos') returning id", A, A)
    # hàng hoá: 1 = đã nhận, đã soát món, có hoá đơn giao (chờ xác nhận xong) · 2 = đã đối soát xong · 3 = phiếu nhận chưa có phiếu xuất · 4 = đã nhận, chưa soát
    for k, st, rec, doc in ((1, 'da_nhan', None, 'PX1'), (2, 'da_nhan', '2026-11-26 10:00:00', 'PX2'), (3, 'cho_hoa_don', None, None), (4, 'da_nhan', None, 'PX4')):
        X['hd%d' % k] = one(cu, "insert into delivery_invoices(branch_id,work_date,created_by,kind,state,doc_no,received_date,received_by,received_at,deliv_path,recon_at,recon_by,total) values (1,'2026-11-25',7,%s,%s,%s,'2026-11-25',5,'2026-11-25 10:00:00','gh1/x.jpg',%s,%s,1000000) returning id", 'hoa_don' if doc else 'khong_hd', st, doc, rec, 3 if rec else None)
        X['mon%d' % k] = one(cu, "insert into delivery_lines(invoice_id,sort,name,unit,qty_invoice,qty_received,qty_checked,checked_at,checked_by,price,amount) values (%s,1,'Sữa','hộp',%s,8,%s,%s,%s,10000,100000) returning id", X['hd%d' % k], 10 if doc else None, 8 if k in (1, 2) else None, '2026-11-25 11:00:00' if k in (1, 2) else None, 3 if k in (1, 2) else None)
        X['tep%d' % k] = one(cu, "insert into delivery_invoice_files(invoice_id,path,name,mime,size,created_by) values (%s,%s,'a.xlsx','x',1,7) returning id", X['hd%d' % k], 'hd%d/a.xlsx' % X['hd%d' % k])
        X['ap%d' % k] = one(cu, "insert into delivery_receipt_photos(invoice_id,path,created_by) values (%s,%s,5) returning id", X['hd%d' % k], 'gh%d/p.jpg' % X['hd%d' % k])
    X['fu'] = one(cu, "insert into delivery_followups(branch_id,invoice_id,line_id,kind,name,unit,qty,price,amount,status) values (1,%s,%s,'bu','Sữa','hộp',2,10000,20000,'cho') returning id", X['hd2'], X['mon2'])
    X['bup'] = one(cu, "insert into delivery_bu_photos(branch_id,path,created_by) values (1,'gb1/x.jpg',5) returning id")
    X['bui'] = one(cu, "insert into delivery_bu_items(photo_id,followup_id,invoice_id,line_id,qty,received_by,received_date) values (%s,%s,%s,%s,1,5,'2026-11-26') returning id", X['bup'], X['fu'], X['hd2'], X['mon2'])
    # ca D đã hoàn thành
    cu.execute("insert into stc_ca_done(report_id,by_account) values (%s,3)", (D,)); cu.execute("update shift_reports set recon_status='hoan_thanh',recon_by=3,recon_at='2026-11-28 10:00:00' where id=%s", (D,))
    X['no_d'] = one(cu, "insert into shift_debts(report_id,branch_id,table_name,amount,kind,created_by,grp,family,created_at) values (%s,1,'Khách D',25000,'bill',5,'khach',0,'2026-11-27 21:00:00') returning id", D)
    cu.execute("set local session_replication_role = origin")
    return X


FP = {
    'ket_qua': "select count(*)||'/'||coalesce(string_agg(result||':'||amount,',' order by report_id,item),'') from shift_report_results where report_id between 998000 and 998999",
    'dau': "select count(*)||'/'||coalesce(string_agg(report_id||':'||item,',' order by report_id,item),'') from shift_report_checks where report_id between 998000 and 998999",
    'ban_kiem_tra': "select md5(coalesce(string_agg(data::text,'|' order by report_id),'')) from shift_report_recon where report_id between 998000 and 998999",
    'no': "select count(*)||' khoản/'||sum(amount)||'đ/đã thu '||count(closed_at)||'/'||string_agg(kind,',' order by id) from shift_debts where branch_id=1",
    'phieu_lech': "select count(*)||'/'||coalesce(sum(amount),0) from gap_decisions",
    'ghep': "select count(*)||'/'||coalesce(string_agg(status,','),'') from gap_matches",
    'tru_luong': "select count(*)||'/'||coalesce(sum(amount) filter (where status<>'huy'),0) from shift_shortfalls",
    'thu_chi': "select count(*)||'/'||coalesce(sum(amount),0)||'/'||coalesce(string_agg(category_id::text,',' order by id),'') from fin_entries",
    'vay': "select count(*)||'/'||coalesce(sum(amount),0) from branch_loans",
    'tra_vay': "select count(*)||'/'||coalesce(sum(amount),0) from branch_loan_payments",
    'nhom_chi_ca': "select count(*)||'' from fin_move_cats",
    'hang': "select count(*)||' phiếu/xong '||count(recon_at)||'/'||string_agg(branch_id||':'||work_date,',' order by id) from delivery_invoices",
    'mon': "select count(*)||' món/đã soát '||count(checked_at) from delivery_lines",
    'tep_goc': "select count(*)||'' from delivery_invoice_files",
    'giao_bu': "select count(*)||'/'||count(checked_at) from delivery_bu_items",
    'anh_ca': "select count(*)||'' from shift_report_photos where report_id between 998000 and 998999",
    'cach_dem': "select string_agg(id||':'||coalesce(cash_mode,'')||':'||coalesce(ql_counted,0),',' order by id) from shift_reports where id between 998000 and 998999",
    'doi_soat': "select string_agg(id||':'||status||':'||recon_status,',' order by id) from shift_reports where id between 998000 and 998999",
    'so_du_nh': "select string_agg(report_id||':'||closing,',' order by report_id) from bank_account_balances",
    'hoan_thanh': "select string_agg(report_id::text,',' order by report_id) from stc_ca_done",
    'cuoi_ngay': "select count(*)||'/'||coalesce(sum(counted),0) from daily_cash_closings",
}


def dau_van(cu):
    o = {}
    for k, q in FP.items():
        cu.execute(q); o[k] = cu.fetchone()[0]
    return o


def goi(cu, uid, sql, sid='q', xem=True):
    """Gọi 1 lệnh bằng vai authenticated + JWT của tài khoản uid; trả (được?, kết quả/lỗi, những gì đổi). Hoàn tác về savepoint."""
    cu.execute('savepoint g'); truoc = dau_van(cu) if xem else {}
    try:
        cu.execute("select set_config('request.jwt.claims',%s,true)", (json.dumps({'sub': '00000000-0000-0000-0000-%012d' % uid, 'role': 'authenticated', 'session_id': sid}),))
        cu.execute('set local role authenticated'); cu.execute(sql)
        r = cu.fetchone() if cu.description else None; cu.execute('reset role')
        sau = dau_van(cu) if xem else {}
        doi = ['%s: %s → %s' % (k, str(truoc[k])[:60], str(sau[k])[:60]) for k in truoc if truoc[k] != sau[k]]
        return True, r, doi
    except Exception as e:
        return False, str(e).split('\n')[0], []
    finally:
        cu.execute('rollback to savepoint g'); cu.execute('reset role')


G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
T239 = open(G + '/supabase/239_quyen_dang_nhap.sql', encoding='utf-8').read()
BO = set(T239.split('$ds$')[1].split())
con, cu = mo(sys.argv[1])
if len(sys.argv) > 2: cu.execute(open(sys.argv[2], encoding='utf-8').read())
cu.execute('grant usage on schema public to anon, authenticated, authenticator; grant select, insert, update, delete on employees, branches, branch_shifts, settings, shifts, staffing_requirements, week_order_windows to authenticated; alter table pc_sched owner to postgres')
X = dung(cu)
cu.execute("set local session_replication_role = replica")
# thêm: 12 = QL không được giao + quyền Kế toán cộng thêm · 13 = QL được giao cơ sở 1 ở Chốt tháng · 14 = QL không được giao nhưng LÀM ca A
for i, ten in ((12, 'ql_kt'), (13, 'ql_ct'), (14, 'ql_lam')):
    cu.execute("insert into employees(id,code,name,rank,status) values (%s,%s,%s,'Quản lý','Đang làm')", (9900 + i, 'Z%d' % i, 'Thử %d' % i))
    cu.execute("insert into accounts(id,login_name,employee_id,system_role,auth_user_id,locked,must_change,has_password) values (%s,%s,%s,'ql',%s,0,0,1)", (9900 + i, ten, 9900 + i, '00000000-0000-0000-0000-%012d' % (9900 + i)))
cu.execute("insert into account_perms(account_id,perm) values (9912,'ke_toan')")
cu.execute("insert into fin_branch_managers(account_id,branch_id) values (9913,1)")
cu.execute("insert into shift_report_staff(report_id,employee_id,source,worked,time_in,time_out) values (%s,9914,'lich',1,'17:00','22:00')", (A,))
K = {}
for emp in (2, 3, 5):
    K[emp] = one(cu, "insert into shift_shortfalls(report_id,employee_id,item,amount,status,created_by,auto_tru,reason) values (%s,%s,'am_tien',1000,'tru_luong',1,true,'x') returning id", A, emp)
cu.execute("insert into eval_sets(code,name) values ('zz','zz') on conflict do nothing"); cu.execute("insert into eval_criteria(code,set_code,name) values ('zz1','zz','zz') on conflict do nothing")
M = {}
for emp in (2, 3, 5):
    M[emp] = one(cu, "insert into eval_marks(employee_id,work_date,criterion,points,note,created_by,fine) values (%s,to_char(vn_now(),'YYYY-MM-DD'),'zz1',1,'x',1,50000) returning id", emp)
cu.execute("set local session_replication_role = origin")
L = [
    ('app_ca_result_set TM thiếu 50.000 (không chọn người)', f"select app_ca_result_set({A},'tien_mat','thieu',50000,'x','[]'::jsonb)"),
    ('app_ca_result_set cong_no khớp', f"select app_ca_result_set({A},'cong_no','khop',0,null,'[]'::jsonb)"),
    ('app_ca_check nhan_su', f"select app_ca_check({A},'nhan_su',true)"),
    ('app_ca_check ban_giao', f"select app_ca_check({A},'ban_giao',true)"),
    ('app_ca_recon (mở bản kiểm tra)', f"select app_ca_recon({A})"),
    ('app_ca_recon_debt_collect thu nợ ca cũ vào ca', f"select app_ca_recon_debt_collect({A},{X['no_c']},'tien_mat',70000,'x')"),
    ('app_ca_recon_debt_uncollect/2 bỏ thu', f"select app_ca_recon_debt_uncollect({B},{X['no_thu']})"),
    ('app_ca_recon_debt_uncollect/3 bỏ thu', f"select app_ca_recon_debt_uncollect({B},{X['no_thu']},'x')"),
    ('app_ca_recon_debt_update sửa khoản thu', f"select app_ca_recon_debt_update({B},{X['no_thu']},'chuyen_khoan',5000,'x')"),
    ('app_ca_recon_debt_set thêm nợ', f"select app_ca_recon_debt_set({A},null,'bill','Bàn 9',90000,null,'x',null)"),
    ('app_ca_recon_debt_set sửa nợ', f"select app_ca_recon_debt_set({A},{X['no_a_muon']},'muon','Đổi tên',1,null,'x',null)"),
    ('app_ca_recon_debt_remove xoá nợ', f"select app_ca_recon_debt_remove({A},{X['no_a_muon']},'x')"),
    ('app_ca_recon_debt_to_exchange đổi nợ thành rút tiền', f"select app_ca_recon_debt_to_exchange({A},{X['no_a_muon']},'x')"),
    ('app_ca_recon_photo_add', f"select app_ca_recon_photo_add({A},'r{A}/ipos/moi.jpg','x')"),
    ('app_ca_recon_photo_del', f"select app_ca_recon_photo_del({X['anh']},'x')"),
    ('app_ca_recon_finish', f"select app_ca_recon_finish({A})"),
    ('app_ca_recon_reopen (ca đã hoàn thành)', f"select app_ca_recon_reopen({D},'x')"),
    ('app_ca_reopen (mở lại phiếu nhân viên)', f"select app_ca_reopen({A},'x')"),
    ('app_ca_item_reopen', f"select app_ca_item_reopen({A},'tien_mat','x')"),
    ('app_cn_debt_collect thu nợ ngoài ca', f"select app_cn_debt_collect({X['no_ngoai']},'2026-11-28','tien_mat',30000,null)"),
    ('app_cn_collect_many', f"select app_cn_collect_many(array[{X['no_ngoai']}]::bigint[],'2026-11-28','tien_mat',30000,null)"),
    ('app_cn_debt_delete', f"select app_cn_debt_delete({X['no_ngoai']})"),
    ('app_gap_tl gán trừ lương nv', f"select app_gap_tl({A},'tien_mat','[{{\"employee_id\":5,\"amount\":30000}}]'::jsonb,'x')"),
    ('app_gap_decide Thu khác (ca dư)', f"select app_gap_decide({B},'tien_mat','thu_khac',20000,'x')"),
    ('app_gap_decide Quán chịu (ca thiếu)', f"select app_gap_decide({A},'tien_mat','quan_chiu',20000,'x')"),
    ('app_gap_decision_delete', f"select app_gap_decision_delete({X['qd']})"),
    ('app_gap_match ghép 2 ca', f"select app_gap_match({A},{B},'tien_mat',10000,'x')"),
    ('app_gap_match_approve', f"select app_gap_match_approve({X['ghep']},true)"),
    ('app_gap_match_delete', f"select app_gap_match_delete({X['ghep']})"),
    ('app_stc_gap_tl (trang mới)', f"select app_stc_gap_tl({A},'tien_mat','[{{\"employee_id\":5,\"amount\":50000}}]'::jsonb,'x')"),
    ('app_loan_save sửa khoản vay', f"select app_loan_save({X['vay2']},'{{\"branch_id\":1,\"person_id\":1,\"date\":\"2026-11-20\",\"amount\":1,\"method\":\"tien_mat\",\"note\":\"x\"}}'::jsonb)"),
    ('app_loan_delete', f"select app_loan_delete({X['vay2']})"),
    ('app_loan_pay', f"select app_loan_pay({X['vay']},'2026-11-28',1000,'tien_mat',null)"),
    ('app_loan_pay_save', f"select app_loan_pay_save({X['tra']},'2026-11-28',5,'tien_mat',null)"),
    ('app_loan_pay_delete', f"select app_loan_pay_delete({X['tra']})"),
    ('app_tc_bulk_cat đổi nhóm khoản chi tay', f"select app_tc_bulk_cat('[{{\"src\":\"tay\",\"id\":{X['fe']}}}]'::jsonb,8,false)"),
    ('app_gh_recon_done xác nhận xong', f"select app_gh_recon_done({X['hd1']})"),
    ('app_gh_recon_reopen (hd1 chưa có hàng bù)', f"update x set a=1"),
    ('app_nh_check soát món', f"select app_nh_check({X['mon4']},5,'x')"),
    ('app_nh_uncheck bỏ soát', f"select app_nh_uncheck({X['mon1']})"),
    ('app_gh_receipt_delete xoá phiếu nhận', f"select app_gh_receipt_delete({X['hd3']},'x')"),
    ('app_gh_bu_check xác nhận giao bù', f"select app_gh_bu_check({X['bui']},1,null)"),
    ('app_fund_count_adjust', "select app_fund_count_adjust(1,8,'x')"),
]

L = [(x[0], x[1], 'cs1') for x in L if not x[1].startswith('update x')]
for b in (1, 2):
    r = A if b == 1 else E; c = 'cs%d' % b
    for f in ('app_ca_money(%s)', 'app_ca_recon(%s)', 'app_ca_recon_work(%s)', 'app_ca_auto_locks(%s)', 'app_fabi_for_report(%s)', 'app_cv_get(%s)', 'app_kt_bank_get(%s)', 'app_ca_bank_outs(%s)', 'app_ca_get(%s)', 'app_ca_parts(%s)', 'app_ca_debts_paid(%s)', 'app_ca_kt_state(%s)'):
        L.append((f % 'ca', 'select ' + f % r, c))
    for f in ('app_cn_book(%s)', 'app_cn_debts(%s)', 'app_ds_todo(%s)', "app_fund_branch(%s,'2026-11')", "app_fund_balance(%s,'tien_mat','2026-11-28')", 'app_loans(%s)', "app_tc_list(%s,'2026-11-01','2026-11-30')", "app_stc_month(%s,'2026-11')", "app_gap_list(%s,'2026-11')", 'app_ca_debt_people(%s)', 'app_stc_people(%s)', "app_tc_entry_save(null,jsonb_build_object('branch_id',%s,'date','2026-11-28','kind','chi','amount',1000,'category_id',(select min(id) from fin_categories where kind='chi'),'pay_method','tien_mat','note','x'))", "app_stc_entry_save(null,jsonb_build_object('branch_id',%s,'date','2026-11-28','kind','chi','amount',1000,'category_id',(select min(id) from fin_categories where kind='chi'),'pay','tien_mat','note','x'),'x')", "app_ca_day_save(%s,'2026-11-26',1,'x')"):
        L.append((f % 'b', 'select ' + f % b, c))
for f in ("app_ca_overview('2026-11-26')", "app_ca_day('2026-11-26')", "app_ds_week('2026-11-23')", "app_ca_debt_marks('2026-11-26')", 'app_ca_kt_wait()', 'app_ca_loans_open()', "app_ka_all(null,null)", "app_fabi_list('2026-11-01','2026-11-30')", 'app_kt_accounts()', "app_tc_list(null,'2026-11-01','2026-11-30')", 'app_ds_todo(null)', 'app_me()', "app_cong_mine('2026-11')", 'app_ka_mine()', "app_ca_lich('2026-11-23','2026-11-29',null)", 'app_duyet_cho_count()', 'app_cv_todo()'):
    L.append((f, 'select ' + f, 'chung'))
for emp in (2, 3, 5):
    for f in ("app_ka_edit(%d,%d,1000,'mien','x')" % (K[emp], emp), "app_ka_edit(%d,5,900,'tru_luong','x')" % K[emp], "app_ka_delete(%d,'x')" % K[emp]): L.append((f, 'select ' + f, 'ka%d' % emp))
    for f in ("app_dg_edit(%d,'zz1',1,'y',0)", "app_dg_delete(%d,'x')", "app_dg_resolve(%d,false,'x')"): L.append((f % M[emp], 'select ' + f % M[emp], 'dg%d' % emp))
BANG = [("xoá employees", "delete from employees where id=-1"), ("sửa employees", "update employees set name=name where id=6"), ("thêm employees", "insert into employees(code,name) values ('Q1','q')"), ("xoá branches", "delete from branches where id=-1"), ("xoá shifts", "delete from shifts where id=-1"),
        ("sửa settings quỹ", "insert into settings(key,value) values ('fund_cash_float','1') on conflict (key) do update set value='1'")]
GIU = [("sửa branches", "update branches set name=name where id=1"), ("thêm branches", "insert into branches(code,name) values ('Q9','q')"), ("branch_shifts", "update branch_shifts set enabled=1"), ("settings order", "insert into settings(key,value) values ('order_open_dow','1') on conflict (key) do update set value='1'"),
       ("staffing", "update staffing_requirements set updated_at=updated_at"), ("week_order_windows", "delete from week_order_windows where week_id=-1")]
L += [(a, b, 'bang') for a, b in BANG] + [(a, b, 'giu') for a, b in GIU]
VAI = {1: 'chu', 2: 'qlt', 3: 'ql1', 4: 'ql2', 5: 'nv1', 6: 'nv6', 7: 'kt', 9912: 'ql_kt', 9913: 'ql_ct', 9914: 'ql_lam'}
def chay():
    o = {}
    for ten, q, c in L:
        for u in VAI:
            ok, r, doi = goi(cu, u, q, xem=(c not in ('bang', 'giu')))
            o[(ten, c, u)] = (ok, json.dumps(r, default=str, sort_keys=True, ensure_ascii=False) if ok else r, doi)
    return o
truoc = chay(); cu.execute(T239); cu.execute(T239); sau = chay()
sai, dem = [], {}
KHONG1 = (4, 9912, 9914); KHONG2 = (3, 9912, 9913, 9914)
for k in truoc:
    (ten, c, u), (o1, r1, d1), (o2, r2, d2) = k, truoc[k], sau[k]
    fn = ten.split('(')[0].split(' ')[0].split('/')[0]
    import re
    m = re.search(r'select (app_\w+)', dict((a, b) for a, b, _ in L).get(ten, '')); fn = m.group(1) if m else ten
    if not o1 and o2: sai.append(('CHẶN → ĐƯỢC', k, r1)); continue
    ly = None
    if o1 and not o2:
        if fn in BO and 'permission denied' in r2: ly = 'hàm thu hồi'
        elif c in ('cs1',) and u in KHONG1 or c == 'cs2' and u in KHONG2: ly = 'QL không được giao cơ sở'
        elif c[:2] == 'ka' and u in (4, 9912, 9914): ly = 'QL không được giao cơ sở'
        elif c[:2] in ('ka', 'dg') and ((c[2:] == '2' and u != 1) or (c[2:] == '3' and u not in (1, 2))): ly = 'C3 của mình / cấp trên'
        elif c == 'bang':   # trước 239 vai thấp chạy được lệnh nhưng ăn 0 dòng (luật hàng); nay chặn từ quyền bảng
            ly = 'C32 ghi thẳng bảng'
        if not ly: sai.append(('ĐƯỢC → CHẶN ngoài chủ ý', k, r2))
    elif o1 and o2 and r1 != r2 and not re.search(r'_save|collect|set\(|delete|edit', ten):
        if u in KHONG1 + KHONG2: ly = 'QL: bớt số của cơ sở không được giao'
        elif fn == 'app_ca_get' and u in (6, 5): ly = 'NV ngoài quán / ca: ẩn bớt'
        else: sai.append(('kết quả xem đổi ngoài chủ ý', k, r1[:150] + ' → ' + r2[:150]))
    if ly: dem.setdefault(ly, []).append(k)
    # điều phải có sau 239
    if o2 and c in ('cs1', 'cs2') and u in ((4, 9914) if c == 'cs1' else (3, 9914)) and fn not in ('app_ca_get', 'app_ca_parts', 'app_ca_debts_paid', 'app_ca_kt_state', 'app_ca_debt_people') and not re.match(r'app_(gh|nh|hd|hh|kt_invoice)', fn) and 'photo' not in fn:
        if fn == 'app_cv_get' and '"rows": []' in r2 or fn == 'app_ds_todo' and '"reports": []' in r2 or r2 in ('[null]', '[""]') and not d2: pass
        else: sai.append(('QL khác cơ sở vẫn ĐƯỢC', k, (r2[:80], d2)))
    if o2 and c == 'bang': sai.append(('bảng còn ghi thẳng', k, '')) if cu else 0
    if c == 'giu' and o1 != o2: sai.append(('đường web đang ghi bị mất', k, r2))
print('ô:', len(truoc), '· ĐƯỢC trước', sum(v[0] for v in truoc.values()), '· sau', sum(v[0] for v in sau.values()))
for ly, v in dem.items():
    g = {}
    for t, c, u in v: g.setdefault(t.split('(')[0].split(' ')[0], set()).add(VAI[u])
    print('·', ly, len(v), 'ô:', '; '.join('%s[%s]' % (a, ','.join(sorted(b))) for a, b in sorted(g.items())))
print('--- QL được giao (ql1) chặn cs1 trước/sau:', [k[0] for k in truoc if k[2] == 3 and k[1] == 'cs1' and truoc[k][0] and not sau[k][0]])
for s in sai: print('SAI', *s)
con.rollback(); print('ĐẠT' if not sai else 'HỎNG %d' % len(sai)); sys.exit(1 if sai else 0)
