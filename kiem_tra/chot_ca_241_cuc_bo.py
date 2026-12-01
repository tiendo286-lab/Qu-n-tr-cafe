# Bài thử cục bộ tệp 241 (chốt ca của nhân viên — phần 3). CSDL THỬ có seed.sql, đã chạy tới 241. KHÔNG chạy trên máy chủ thật. Mọi ca tự hoàn tác.
# Dùng: <pgv>/bin/python kiem_tra/chot_ca_241_cuc_bo.py <thư mục socket> <CSDL thử>. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('CACH = [')])
def gio(s, t): s.q(f"create or replace function public.vn_now() returns timestamp language sql stable set search_path to 'public' as $f$ select '{t}'::timestamp $f$"); s.q(f"create or replace function public.vn_now_text() returns text language sql stable set search_path to 'public' as $f$ select '{t}'::text $f$")
def moi(t='2026-12-01 10:00:00'): s = S(); nen(s); gio(s, t); return s
mo = lambda s, who, d, sh, b=1: s.call(who, 'app_ca_open', b, d, sh)
def nhan(s, rid, who='nv1', ep=False):
    for p in ('tien', 'nhan_su'): r = s.call(who, 'app_ca_part_claim', rid, p, ep); assert r[0], r
P0 = lambda **k: {**dict(rev_start=None, rev_end=None, total_revenue=None, pos_cash=None, pos_transfer=None, pos_debt=None, cash_counted=None, ipos_opening=None, pos_diff=None, reported_transfer=None, cups=None, moves=[], debts=[], handover=[], goods=[], staff=[]), **k}
luu = lambda s, rid, who='nv1', **k: s.call(who, 'app_ca_save', rid, P0(**k))
get = lambda s, rid, who='nv1': s.call(who, 'app_ca_get', rid)[1]
NG = lambda e, cash=None, src='ho_tro': dict(employee_id=e, source=src, worked=True, time_in='06:45', time_out='14:00', cash_paid=cash)

doc_goc = lambda s, rid: s.one('select app__ca_goc(%s)', rid)
def s_cot():   # cột số trỏ phiếu ca (tên có "report")
    s = S(); r = s.q("select c.table_name, c.column_name from information_schema.columns c join information_schema.tables z using (table_schema, table_name) where c.table_schema='public' and z.table_type='BASE TABLE' and c.column_name ~ 'report' and c.data_type='bigint' and c.table_name not in ('shift_reports','shift_report_staff','shift_report_parts','ca_nhap','ca_da_xoa')"); s.rb(); return r
def quet(): s = S(); r = s.one("select pg_get_functiondef('app__ca_co_so(bigint)'::regprocedure)"); s.rb(); return r
def khoa_ngoai(): s = S(); r = s.q("select conrelid::regclass::text, a.attname::text from pg_constraint k join pg_attribute a on a.attrelid=k.conrelid and a.attnum=k.conkey[1] where k.contype='f' and k.confrelid='shift_reports'::regclass"); s.rb(); return r

# ---- 3.4 mở phiếu
for t, d, sh, nv, ql, ten in (('2026-12-01 10:00:00', '2026-12-01', 'Sáng', 1, 1, 'hôm nay'), ('2026-12-01 10:00:00', '2026-11-30', 'Tối', 1, 1, 'hôm qua'), ('2026-12-01 10:00:00', '2026-11-29', 'Tối', 0, 1, 'hôm kia'),
    ('2026-12-01 12:59:00', '2026-12-01', 'Chiều', 0, 0, 'sớm 61 phút'), ('2026-12-01 13:00:00', '2026-12-01', 'Chiều', 1, 1, 'sớm 60 phút'), ('2026-12-01 10:00:00', '2026-12-02', 'Sáng', 0, 0, 'ngày mai'),
    ('2026-12-02 00:40:00', '2026-12-01', 'Tối', 1, 1, 'ca Tối làm qua 0h'), ('2026-12-01 10:00:00', '2026-02-31', 'Sáng', 0, 0, 'ngày không có thật'), ('2026-12-01 10:00:00', '2026-13-01', 'Sáng', 0, 0, 'tháng 13'), ('2026-12-01 10:00:00', '2025-01-05', 'Sáng', 0, 1, 'năm ngoái')):
    for who in ('nv1', 'ql1', 'ql2', 'qlt', 'chu', 'kt'):
        s = moi(t); r = mo(s, who, d, sh); mong = {'nv1': nv, 'ql2': nv, 'kt': nv}.get(who, ql)
        if who == 'kt' and not r[0] and 'quyền' in r[1]: mong = 0
        dat(f'3.4 {ten} · {who}', r[0] == bool(mong), r); dat(f'3.4 {ten} · {who}: lỗi tiếng Việt', r[0] or not any(x in r[1] for x in ('invalid', 'out of range', 'syntax')), r); s.rb()
s = moi(); rid = mo(s, 'ql1', '2026-11-20', 'Sáng')[1]; r = mo(s, 'nv1', '2026-11-20', 'Sáng'); dat('3.4 phiếu cũ đã có: nhân viên vẫn mở', r == (True, rid), r); nhan(s, rid); dat('3.4 phiếu cũ đã có: làm tiếp', luu(s, rid, cups=3)[0]); s.rb()

# ---- 3.1
s = moi(); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); r = luu(s, rid, moves=[dict(kind='tien_mat', amount=None, note='x', chieu=1), dict(kind='tien_mat', amount=-5, note='y', chieu=1), dict(kind='chuyen_khoan', amount=0, note='z', chieu=-1)])
dat('3.1 dòng chưa có số giữ chiều', r[0] and [(m['amount'], m['chieu']) for m in get(s, rid)['moves']] == [(0, 1), (-5, None), (0, -1)], (r, get(s, rid)['moves'])); s.rb()

# ---- 3.2 nháp
BANG = ('shift_reports', 'shift_report_moves', 'shift_report_staff', 'shift_debts', 'handover_items', 'tasks', 'pc_tasks', 'fin_entries', 'shift_report_checks', 'shift_report_parts', 'notifications', 'audit_logs')
chup = lambda s: [s.one(f"select md5(coalesce(string_agg(x::text,'|' order by x::text),'')) from {b} x") for b in BANG]
s = moi(); BANG = tuple(b for b in BANG if s.one("select to_regclass(%s)::text", 'public.' + b)); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid)
doc = lambda who='nv1': s.call(who, 'app_ca_nhap_doc', rid)
g = doc()[1]['goc']; DL = dict(f=dict(total_revenue=5000000), moves=[dict(kind='tien_mat', amount=30000, note='a')], debts=[dict(table_name='B', amount=9)], handover=[dict(content='vệ sinh máy')], staff=[])
c0 = chup(s); r = s.call('nv1', 'app_ca_nhap_luu', rid, DL, g); dat('3.2 lưu nháp', r[0] and r[1]['ok'], r); dat('3.2 nháp không đụng bảng nào (tiền, nợ, bàn giao, việc, phần, LOG)', chup(s) == c0)
dat('3.2 đọc lại đủ', doc()[1]['nhap']['data'] == DL, doc()); dat('3.2 người khác không đọc được', doc('nv6')[1] is None and doc('chu')[1] is None, (doc('nv6'), doc('chu')))
r = s.call('nv6', 'app_ca_nhap_luu', rid, DL, g); dat('3.2 người không giữ phần: không lưu', r[0] and not r[1]['ok'] and r[1]['ly_do'] == 'giu', r)
gio(s, '2026-12-01 10:00:05'); r = luu(s, rid, cups=4); dat('3.2 lưu thật trả dấu mới, xoá nháp', r[0] and r[1]['goc'] != g and s.one("select count(*) from ca_nhap") == 0, r)
r = s.call('nv1', 'app_ca_nhap_luu', rid, DL, g); dat('3.2 nháp dựng trên bản cũ bị bỏ', r[0] and r[1].get('ly_do') == 'cu' and doc()[1]['nhap'] is None, r)
g = doc()[1]['goc']; s.call('nv1', 'app_ca_nhap_luu', rid, DL, g); r = s.call('ql1', 'app_ca_part_claim', rid, 'tien', True); dat('3.2 quản lý nhận lại phần', r[0], r)
dat('3.2 mất phần thì không đọc / không lưu nháp', doc()[1] is None and not s.call('nv1', 'app_ca_nhap_luu', rid, DL, g)[1]['ok']); dat('3.2 người mới nhận không thấy nháp của người cũ', doc('ql1')[1]['nhap'] is None)
s.call('ql1', 'app_ca_part_claim', rid, 'nhan_su', True); gio(s, '2026-12-01 10:01:00'); luu(s, rid, 'ql1', cups=7); s.call('ql1', 'app_ca_part_release', rid, 'tien'); s.call('nv1', 'app_ca_part_claim', rid, 'tien', False)
dat('3.2 nhận lại sau khi người kia đã lưu: không đè số mới', doc()[1]['nhap'] is None and s.one("select cups from shift_reports where id=%s", rid) == 7, doc())
r = s.call('nv1', 'app_ca_nhap_luu', rid, [], doc()[1]['goc']); dat('3.2 nháp sai kiểu bị từ chối', not r[0], r); s.q("update shift_reports set status='hoan_thanh' where id=%s", rid); dat('3.2 phiếu đã gửi: không có nháp', doc()[1] is None); s.rb()
s = moi(); rid = ca(s); dat('3.2 sau khi gửi bảng nháp trống', s.one("select count(*) from ca_nhap") == 0); s.rb()
s = S()
for q in ("select * from ca_nhap", "select * from ca_da_xoa", "select app_ca_xoa_nham(1,'x')", "select app_ca_nhap_doc(1)", "select app__ca_co_so(1)"):
    for role in ('anon', 'authenticated'):
        s.con.rollback(); s.cur.execute('grant usage on schema public, auth to anon, authenticated'); s.cur.execute(f"set local role {role}")
        try: s.cur.execute(q); r = True
        except psycopg2.Error as e: r = False; msg = str(e)
        dat(f'quyền {role}: {q[:30]}', (not r) and ('permission denied' in msg or role == 'authenticated'), q) if role == 'anon' or '__' in q or 'from' in q else None
s.rb()

# ---- 3.3 xoá phiếu mở nhầm
def lich(s, d='2026-12-01'):
    s.q("insert into weeks(start_date,end_date) values('2026-11-30','2026-12-06') on conflict do nothing"); w = s.one("select id from weeks where start_date='2026-11-30'")
    s.q("insert into work_roles(name) values('Pha chế') on conflict do nothing"); s.q("insert into weekly_schedule_entries(week_id,employee_id,weekday,shift,base_status,state,branch_id,role,source,is_manual) values(%s,5,1,'Sáng','ĐI LÀM ĐƯỢC','ĐÃ XẾP',1,'Pha chế','MANUAL',1) on conflict do nothing", w)
xoa = lambda s, rid, who='chu', why='mở nhầm quán': s.call(who, 'app_ca_xoa_nham', rid, why)
for who in ('chu', 'qlt', 'ql1', 'nv1', 'kt'):
    s = moi(); lich(s); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); dat('3.3 web tự đổ người theo lịch', s.one("select count(*) from shift_report_staff where report_id=%s", rid) == 1)
    luu(s, rid, rev_start='2026-12-01 06:45', staff=[NG(5, src='lich')]); r = xoa(s, rid, who); dat(f'3.3 {who}', r[0] == (who in ('chu', 'qlt')), r); s.rb()
s = moi(); lich(s); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; dat('3.3 bắt lý do', not xoa(s, rid, why='  ')[0]); r = xoa(s, rid); x = s.q("select shift,reason,by_account,data from ca_da_xoa")
dat('3.3 lưu bản cũ', r[0] and x[0][:3] == ('Sáng', 'mở nhầm quán', 1) and len(x[0][3]['nguoi']) == 1, (r, x)); dat('3.3 hết phiếu', s.one("select count(*) from shift_reports where id=%s", rid) == 0); r = mo(s, 'nv1', '2026-12-01', 'Sáng'); dat('3.3 mở lại ca được', r[0] and r[1] != rid, r); dat('3.3 xoá lần hai báo rõ', 'đã xoá' in xoa(s, rid)[1]); s.rb()
CO = {'số bán': "update shift_reports set total_revenue=0 where id=%s", 'giờ doanh thu': "update shift_reports set rev_end='2026-12-01 14:00' where id=%s", 'ghi chú': "update shift_reports set diff_note='a' where id=%s", 'đã gửi': "update shift_reports set status='hoan_thanh' where id=%s", 'từng gửi rồi mở lại': "update shift_reports set completed_at='2026-12-01 14:00:00' where id=%s",
    'ảnh': "insert into shift_report_photos(report_id,path,kind,created_by) values(%s,'a','ipos',5)", 'thu chi': "insert into shift_report_moves(report_id,kind,amount,note) values(%s,'tien_mat',-1,'a')", 'nợ': "insert into shift_debts(branch_id,report_id,table_name,amount) values(1,%s,'a',1)", 'thu nợ ở ca này': "insert into shift_debts(branch_id,closed_report_id,table_name,amount) values(1,%s,'a',1)",
    'bàn giao': "insert into handover_items(branch_id,report_id,content) values(1,%s,'a')", 'giờ đã sửa': "update shift_report_staff set time_in='07:00' where report_id=%s", 'nghỉ': "update shift_report_staff set worked=0, absent_reason='ốm' where report_id=%s", 'lương tiền mặt': "update shift_report_staff set cash_paid=1 where report_id=%s", 'người thêm': "insert into shift_report_staff(report_id,employee_id,source,worked) values(%s,6,'ho_tro',1)",
    'hàng': "insert into shift_report_goods(report_id,item,qty) values(%s,'a','1')", 'phần đã xong': "insert into shift_report_parts(report_id,part,claimed_by,done_at) values(%s,'tien',5,'x')", 'số ngân hàng': "insert into bank_account_balances(report_id,account_id,opening,closing,updated_by) values(%s,901,1,1,7)",
    'nháp có số': "insert into ca_nhap(report_id,account_id,data,goc,at) select id,5,'{\"f\":{\"pos_cash\":1}}',app__ca_goc(id),'x' from shift_reports where id=%s", 'nháp giờ sửa': "insert into ca_nhap(report_id,account_id,data,goc,at) select id,5,'{\"staff\":[{\"employee_id\":5,\"source\":\"lich\",\"worked\":true,\"time_in\":\"07:00\"}]}',app__ca_goc(id),'x' from shift_reports where id=%s",
    'file Fabi': "insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift) select 'F1','CH thử 1',branch_id,work_date,shift from shift_reports where id=%s"}
for ten, q in CO.items():
    s = moi(); lich(s); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; s.q(q, rid); (s.call('nv1', 'app_ca_part_claim', rid, 'tien', False) if 'nháp' in ten else None); r = xoa(s, rid); dat(f'3.3 có {ten}: không xoá', not r[0] and 'Không xoá được' in r[1] and s.one("select count(*) from shift_reports where id=%s", rid) == 1, r); s.rb()
s = moi(); lich(s); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; s.q("insert into ca_nhap(report_id,account_id,data,goc,at) select id,5,'{\"f\":{\"pos_cash\":null},\"moves\":[],\"staff\":[{\"employee_id\":5,\"source\":\"lich\",\"worked\":true,\"time_in\":\"06:45\",\"time_out\":\"14:00\"}]}',app__ca_goc(id),'x' from shift_reports where id=%s", rid); r = xoa(s, rid); dat('3.3 nháp chỉ có giờ web tự điền: vẫn xoá được', r[0], r); s.rb()
s = moi(); s.q("insert into fin_branch_managers(branch_id,account_id) values(1,1) on conflict do nothing"); rid = mo(s, 'ql1', '2026-11-25', 'Chiều')[1]; r1 = s.call('chu', 'app_fin_close', 1, '2026-11', 'thử'); xoa(s, rid); r2 = s.call('chu', 'app_fin_close', 1, '2026-11', 'thử'); dat('3.3 xoá xong chốt tháng hết bị chặn', 'đang chốt dở' in str(r1[1]) and 'đang chốt dở' not in str(r2[1]), (r1, r2)); s.rb()

# soát 01/12 lỗi 4: nháp của người không còn giữ phần không chặn xoá; của người đang giữ vẫn chặn
s = moi(); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); s.call('nv1', 'app_ca_nhap_luu', rid, DL, doc_goc(s, rid)); dat('3.3 nháp người đang giữ: chặn', 'bản nháp' in str(xoa(s, rid)[1]))
nhan(s, rid, 'ql1', True); r = xoa(s, rid); dat('3.3 nháp người cũ, người mới chưa gõ: xoá được', r[0], r); s.rb()
s = moi(); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); s.call('nv1', 'app_ca_nhap_luu', rid, DL, doc_goc(s, rid)); s.call('nv1', 'app_ca_part_release', rid, 'tien'); r = xoa(s, rid); dat('3.3 bỏ nhận phần: nháp cũ không chặn', r[0], r); s.rb()
s = moi(); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); s.call('nv1', 'app_ca_nhap_luu', rid, DL, doc_goc(s, rid)); nhan(s, rid, 'ql1', True); s.call('ql1', 'app_ca_nhap_luu', rid, DL, doc_goc(s, rid)); dat('3.3 người mới cũng gõ dở: chặn', 'bản nháp' in str(xoa(s, rid)[1])); s.rb()
# lỗi 3: phiếu đã đánh dấu Xong việc bàn giao của ca trước
def bg3():
    s = moi(); rc = mo(s, 'nv1', '2026-11-30', 'Tối')[1]; s.q("insert into handover_items(branch_id,report_id,content) values(1,%s,'việc')", rc); h = s.one("select max(id) from handover_items"); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid)
    r = s.call('nv1', 'app_ca_handover_done', h, rid, True); assert r[0], r; return s, rid, h
s, rid, h = bg3(); r = xoa(s, rid); dat('3.3 đã tích Xong việc bàn giao: không xoá', not r[0] and 'xong việc bàn giao' in r[1], r); s.rb()
s, rid, h = bg3(); s.call('nv1', 'app_ca_handover_done', h, rid, False); r = xoa(s, rid); dat('3.3 bỏ tích rồi xoá được', r[0], r); s.rb()
_q, _k = quet(), khoa_ngoai()
for b, c in s_cot(): dat(f'3.3 cột {b}.{c} có trong vòng quét', f"'{c}'" in _q or (b, c) in _k)

# ---- 1d ô lương tiền mặt
bo = lambda s, rid: (s.q("set local session_replication_role=replica"), s.q("delete from shift_report_checks where report_id=%s", rid), s.q("delete from shift_report_results where report_id=%s", rid), s.q("set local session_replication_role=origin"))   # bỏ dấu duyệt tiền: ở đây chỉ thử ô lương, không thử khoá tiền
def nguoi(s, ten):
    s.q("update employees set status='Đang làm', pay_cash=false, is_outsider=false where id=6")
    if ten == 'hồ sơ tiền mặt': s.q("update employees set pay_cash=true where id=6")
    if ten == 'người ngoài': s.q("update employees set is_outsider=true, status='Ngừng làm', stopped_at='2026-11-01 00:00:00' where id=6")
    if ten.startswith('nhân viên cũ'): s.q("update employees set status='Ngừng làm' where id=6"); s.q("update employees set stopped_at=%s where id=6", '2026-12-30 00:00:00' if 'sau ca' in ten else '2026-11-01 00:00:00')
for ten, duoc in (('HRM', 0), ('hồ sơ tiền mặt', 1), ('người ngoài', 1), ('nhân viên cũ ngoài lịch', 1), ('nhân viên cũ trong lịch', 0), ('nhân viên cũ ngừng sau ca', 0)):
    src = 'lich' if 'trong lịch' in ten else 'ho_tro'
    s = moi(); nguoi(s, ten); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); r = luu(s, rid, staff=[NG(6, 90000, src)]); dat(f'1d phiếu · {ten} · ghi mới', r[0] == bool(duoc), r)
    luu(s, rid, staff=[NG(6, None, src)]); s.flush(); dat(f'1d web biết ai được ghi · {ten}', (6 in get(s, rid)['tm_ids']) == bool(duoc), get(s, rid)['tm_ids'])
    s.q("update shift_report_staff set cash_paid=50000 where report_id=%s", rid)
    for v, ok in ((50000, 1), (60000, duoc), (40000, 1), (None, 1)): r = luu(s, rid, staff=[NG(6, v, src)]); dat(f'1d phiếu · {ten} · cũ 50.000 → {v}', r[0] == bool(ok) and (not ok or s.one("select cash_paid from shift_report_staff where report_id=%s", rid) == v), r); s.q("update shift_report_staff set cash_paid=50000 where report_id=%s", rid)
    s.rb()
    for cua in ('đối soát', 'sửa thẳng'):
        s = moi(); nguoi(s, ten); rid = ca(s, date='2026-12-01', emps=(5,)); bo(s, rid); st = s.one("select app__ca_staff(%s)", rid)
        goi6 = lambda v: [x for x in st if x['employee_id'] != 6] + [NG(6, v, src)]
        def ghi(v, why='x'): return s.call('chu', 'app_ca_recon_save', rid, {'staff': goi6(v)}, why) if cua == 'đối soát' else s.call('chu', 'app_ca_recon_direct', rid, {'staff': goi6(v)}, why, ['nhan_su'])
        r = ghi(90000); dat(f'1d {cua} · {ten} · ghi mới', r[0] == bool(duoc) or (cua == 'sửa thẳng' and not duoc and not r[0]), r)
        if not duoc: dat(f'1d {cua} · {ten}: báo đúng câu', 'HRM' in r[1], r)
        s.rb()
s = moi(); rid = ca(s, date='2026-12-01', emps=(5, 6)); s.call('ql1', 'app_ca_recon', rid); bo(s, rid); s.q("insert into shift_report_recon(report_id,data) values(%s,app__recon_snapshot(%s)) on conflict do nothing", rid, rid)
s.q("update shift_report_recon set data=jsonb_set(data,'{staff}',(select jsonb_agg(case when x->>'employee_id'='6' then x||'{\"cash_paid\":50000}' else x end) from jsonb_array_elements(data->'staff') x)) where report_id=%s", rid)
st = s.one("select app__ca_staff(%s)", rid); sua = lambda v: [{**x, 'cash_paid': v} if x['employee_id'] == 6 else x for x in st]
for v, ok in ((60000, 0), (50000, 1), (40000, 1), (45000, 0), (None, 1), (1, 0)): r = s.call('chu', 'app_ca_recon_save', rid, {'staff': sua(v)}, 'x'); dat(f'1d đối soát · HRM có ô cũ → {v}', r[0] == bool(ok), r)
s.rb()

# ---- giờ kết thúc doanh thu
def gui(s, rid, end, who='nv1', start='2026-12-01 06:45'):
    s.q("insert into shift_report_photos(report_id,path,kind,created_by) values(%s,'x','ipos',5) on conflict do nothing", rid)
    r = luu(s, rid, who, rev_start=start, rev_end=end, total_revenue=500, pos_cash=300, pos_transfer=200, pos_debt=0, ipos_opening=1000000, cash_counted=1000300, pos_diff=0, reported_transfer=200, cups=1, staff=[NG(5)]); assert r[0], r
    return s.call(who, 'app_ca_submit_unified', rid, [], {})
for end, ok in (('2026-12-01 20:00', 1), ('2026-12-01 20:01', 0), ('2026-12-02 14:00', 0), ('2027-12-01 14:00', 0)):
    s = moi('2026-12-01 21:00:00'); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); r = gui(s, rid, end); dat(f'giờ kết thúc {end}', r[0] == bool(ok) and (ok or '6 tiếng' in r[1]), r); s.rb()
s = moi('2026-12-01 21:00:00'); rid = mo(s, 'nv1', '2026-12-01', 'Sáng')[1]; nhan(s, rid); gui(s, rid, '2026-12-01 14:00'); s.q("update shift_reports set rev_end='2026-12-02 14:00' where id=%s", rid)
r2 = mo(s, 'nv1', '2026-12-01', 'Chiều')[1]; nhan(s, r2); r = gui(s, r2, '2026-12-01 18:00'); dat('ca sau báo rõ ca nào ghi sai', not r[0] and 'Ca Sáng ghi giờ kết thúc doanh thu 14:00 02/12/2026' in r[1], r); s.rb()
s = moi(); rid = ca(s, date='2026-12-01'); bo(s, rid); r = s.call('chu', 'app_ca_recon_save', rid, {'rev_end': '2026-12-02 09:00'}, 'x'); dat('đối soát sửa giờ kết thúc quá trần: chặn', not r[0] and '6 tiếng' in r[1], r); r = s.call('chu', 'app_ca_recon_save', rid, {'rev_end': '2026-12-01 15:00'}, 'x'); dat('đối soát sửa giờ hợp lệ', r[0], r); s.rb()

# soát 01/12 lỗi 2: cửa Sửa giờ (app_ca_gio_save). Giờ giữ nguyên thì không chặn; giờ theo file Fabi không qua trần
def nen_gio():
    s = moi('2026-12-01 21:00:00'); rid = ca(s, date='2026-12-01'); bo(s, rid); return s, rid
giosua = lambda s, rid, t: s.call('ql1', 'app_ca_gio_save', rid, t, 'x')
for t, ok in (('2026-12-01 20:00', 1), ('2026-12-01 20:01', 0), ('2026-12-06 09:00', 0), ('2026-12-01 14:30', 1)):
    s, rid = nen_gio(); r = giosua(s, rid, t); dat(f'sửa giờ → {t}', r[0] == bool(ok) and (ok or '6 tiếng' in r[1]), r); dat(f'sửa giờ → {t}: số lưu', (s.one("select app__ca_eff(%s)->>'rev_end'", rid) == t) == bool(ok)); s.rb()
s, rid = nen_gio(); s.q("insert into shift_report_recon(report_id,data,updated_by) values(%s,app__recon_snapshot(%s),1) on conflict do nothing", rid, rid); s.q("update shift_report_recon set data=data||'{\"rev_end\":\"2026-12-06 09:00\"}' where report_id=%s", rid)
r = giosua(s, rid, '2026-12-06 09:00'); dat('giờ cũ quá trần, giữ nguyên: không chặn', r[0] and r[1]['changed'] is False, r); r = giosua(s, rid, '2026-12-01 14:00'); dat('giờ cũ quá trần: sửa về đúng được', r[0] and r[1]['changed'], r); s.rb()
s, rid = nen_gio(); r = s.q("select app__ca_gio_set(%s,'2026-12-06 09:00','fabi_gio','x',1)", rid); dat('giờ theo file Fabi: không qua trần', r[0][0]['changed'], r); s.rb()
# lỗi 6
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'supabase', '241_chot_ca_phan_3.sql'), encoding='utf-8').read(); _d = [x for x in _src.splitlines() if x and not x.startswith('--')][0]
dat('tệp 241 có thời hạn khoá', "set local lock_timeout = '3s'" in _d and "statement_timeout = '90s'" in _d, _d)

# ---- quản lý tự chốt lệch nhỏ
for lech in (3000, -3000, 5000, -5000, -5001, -50000):
    for act in ('qc', 'chia', 'sau'):
        s = moi('2026-12-01 21:00:00'); rid = mo(s, 'ql1', '2026-12-01', 'Sáng')[1]; nhan(s, rid, 'ql1'); s.q("insert into shift_report_photos(report_id,path,kind,created_by) values(%s,'x','ipos',3)", rid)
        luu(s, rid, 'ql1', rev_start='2026-12-01 06:45', rev_end='2026-12-01 14:00', total_revenue=500000, pos_cash=300000, pos_transfer=200000, pos_debt=0, ipos_opening=1000000, cash_counted=1300000 + lech, pos_diff=lech, reported_transfer=200000, cups=1, staff=[NG(5)]); fabi(s, rid)
        r = s.call('ql1', 'app_ca_submit_unified', rid, [], {'tien_mat': dict(action=act, expected=lech, people=[dict(employee_id=5, amount=abs(lech))])})
        if abs(lech) <= 5000: dat(f'lệch nhỏ {lech} · {act}: gửi được, không trừ lương', r[0] and r[1]['self_reconciled'] and tl(s, rid) == [], (r, tl(s, rid)))
        elif act == 'chia': dat(f'lệch {lech} · chia: vẫn trừ lương', r[0] and tl(s, rid) == [(5, abs(lech))], (r, tl(s, rid)))
        s.rb()
print(f'ĐẠT {len(OK)}/{len(OK) + len(BAD)}'); sys.exit(1 if BAD else 0)
