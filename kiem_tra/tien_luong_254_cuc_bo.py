# Bài thử cục bộ tệp 254 (tiền và lương — mức Vừa). CSDL THỬ có seed.sql, đã chạy tới 254, DÙNG RIÊNG (phần chạy đua có LƯU). KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/tien_luong_254_cuc_bo.py <thư mục socket> <CSDL thử>. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('def huy(s, a')])
def moi(): s = S(); nen(s); return s
def vai(s, who): s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-%012d' % UID[who], 'role': 'authenticated'}))
bao = lambda r, t: not r[0] and t in r[1]
M = lambda amt, note, kind='tien_mat': dict(kind=kind, amount=amt, note=note)
CHI = 4   # Điện nước
SUA = 'Có người vừa sửa lúc'

# ===== 1 ngày
s = moi(); no = s.one("insert into debt_people(branch_id,name,grp) values(1,'Khách thử','khac') returning id")
E = lambda d: s.call('chu', 'app_stc_entry_save', None, dict(branch_id=1, entry_date=d, kind='chi', category_id=CHI, amount=1000, note='x ' + d, pay_method='tien_mat'), None)
T = lambda d: s.call('chu', 'app_stc_transfer_save', None, dict(branch_id=1, date=d, direction='tm_tk', amount=1000, note='x'), None)
N = lambda d: s.call('chu', 'app_stc_debt_save', None, dict(branch_id=1, name='Khách thử', amount=1000, kind='muon', grp='khac', date=d), None)
X = lambda d: s.call('chu', 'app_ext_entry_save', None, dict(entry_date=d, kind='chi', category_id=CHI, amount=1000, note='x' + d, pay_method='tien_mat', alloc_mode='deu'))
W = lambda d: s.call('chu', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', wdate=d, amount=1000))
for ten, f in (('phiếu ngoài ca', E), ('chuyển quỹ', T), ('cho nợ', N), ('quỹ ngoài', X), ('rút quỹ', W)):
    for d, t in (('2026-11-31', 'không có thật'), ('2026-10-31', 'bắt đầu từ 01/11/2026'), ('2020-01-01', 'bắt đầu'), ('2026-12-02', 'chưa tới'), ('2027-12-31', 'chưa tới'), ('2026-13-01', 'không có thật')):
        r = f(d); dat(f'1 {ten} {d} bị chặn', bao(r, t), r)
    for d in ('2026-11-01', '2026-12-01'): r = f(d); dat(f'1 {ten} {d} nhận', r[0], r)
d1 = N('2026-11-30')[1]
for d, t in (('2026-11-31', 'không có thật'), ('2026-10-30', 'bắt đầu'), ('2027-12-02', 'không hợp lệ')):
    r = s.call('chu', 'app_stc_collect', d1, dict(date=d, kind='tien_mat', amount=500), None); dat(f'1 thu nợ {d} bị chặn', bao(r, t), r)
dat('1 thu nợ hôm nay nhận', s.call('chu', 'app_stc_collect', d1, dict(date='2026-12-01', kind='tien_mat', amount=500), None)[0])
e = s.one("insert into fin_entries(branch_id,entry_date,kind,category_id,amount,note,pay_method) values(1,'2026-12-25','chi',4,1000,'cũ','tien_mat') returning id")
P = dict(entry_date='2026-12-25', kind='chi', amount=2000, note='cũ sửa', pay_method='tien_mat', category_id=CHI)
dat('1 khoản cũ ngày tương lai: sửa số được (ngày không đổi)', s.call('chu', 'app_stc_entry_save', e, P, 'sửa')[0])
dat('1 đổi sang ngày tương lai khác bị chặn', bao(s.call('chu', 'app_stc_entry_save', e, dict(P, entry_date='2026-12-26'), 'sửa'), 'chưa tới'))
F = lambda d: s.call('chu', 'app_fin_entry_save', None, dict(branch_id=1, entry_date=d, kind='chi', amount=3000, note='mặt bằng ' + d, pay_method='tien_mat', category_id=3))
dat('1 Chốt tháng: ngày cuối tháng đang chạy vẫn nhận', F('2026-12-31')[0]); dat('1 Chốt tháng: tháng 10 vẫn nhận', F('2026-10-15')[0]); dat('1 Chốt tháng: 31/11 bị chặn', bao(F('2026-11-31'), 'không có thật'))
r = s.call('chu', 'app_cn_debt_save', None, dict(branch_id=1, name='Khách', amount=1000, kind='bill', grp='khach', date='2026-10-20')); dat('1 ghi lại nợ cũ (không đưa tiền từ quỹ) trước 01/11 vẫn nhận', r[0], r)
s.rb()

# ===== 2 thu gộp
s = moi(); ids = [s.one("insert into shift_debts(branch_id,table_name,amount,created_by,created_at,kind,grp,fund_out) values(1,'Khách gộp',%s,1,'2026-11-10 10:00:00','bill','khach',0) returning id", a) for a in (10000, 20000, 30000)]
G = lambda *x, a=25000, i=None, n='': s.call('ql1', 'app_cn_collect_many', i or ids, '2026-11-11', 'tien_mat', a, n, *x)
con = lambda: s.one("select sum(amount) from shift_debts where branch_id=1 and table_name='Khách gộp' and closed_at is null")
dat('2 thu lần đầu', G() == (True, 2), con()); dat('2 còn 35.000', con() == 35000, con())
r = G(); dat('2 gửi lại: hỏi lại', bao(r, 'Vừa có phiếu giống lúc') and 'trung_phieu' in r[1], r); dat('2 vẫn còn 35.000', con() == 35000, con())
r = G(i=list(reversed(ids))); dat('2 đổi thứ tự khoản vẫn nhận ra', bao(r, 'Vừa có phiếu giống'), r)
r = G(a=5000); dat('2 số tiền khác không hỏi', r[0] and con() == 30000, r); s.rb()
s = moi(); ids = [s.one("insert into shift_debts(branch_id,table_name,amount,created_by,created_at,kind,grp,fund_out) values(1,'Khách gộp',%s,1,'2026-11-10 10:00:00','bill','khach',0) returning id", a) for a in (10000, 20000, 30000)]
G(); dat('2 đồng ý (xác nhận) thì ghi lần nữa', G(True)[0] and con() == 10000, con()); s.rb()
s = moi(); ids = [s.one("insert into shift_debts(branch_id,table_name,amount,created_by,created_at,kind,grp,fund_out) values(1,'Khách gộp',%s,1,'2026-11-10 10:00:00','bill','khach',0) returning id", a) for a in (10000,)]
G(a=10000); s.q("update shift_debts set closed_at=null,closed_by=null,collect_kind=null,close_note=null where id=any(%s)", ids); dat('2 đã bỏ thu hết thì thu lại không hỏi', G(a=10000)[0]); s.rb()
s = moi(); ids = [s.one("insert into shift_debts(branch_id,table_name,amount,created_by,created_at,kind,grp,fund_out) values(1,'Khách đua',%s,1,'2026-11-10 10:00:00','bill','khach',0) returning id", a) for a in (10000, 20000, 30000)]; s.con.commit()
kq = []
def dua():
    c = S(); kq.append(c.call('ql1', 'app_cn_collect_many', ids, '2026-11-11', 'tien_mat', 25000, 'đua')); time.sleep(.5); c.con.commit(); c.con.close()
ts = [threading.Thread(target=dua) for _ in range(3)]; [t.start() for t in ts]; [t.join() for t in ts]
dat('2 ba máy gửi song song: chỉ một lần được ghi', sum(1 for x in kq if x[0]) == 1 and sum(1 for x in kq if not x[0] and 'Vừa có phiếu giống' in x[1]) == 2, kq)
dat('2 song song: còn nợ 35.000', s.one("select sum(amount) from shift_debts where table_name='Khách đua' and closed_at is null") == 35000)
s.q("delete from shift_debts where table_name='Khách đua' and rest_of is not null"); s.q("delete from shift_debts where table_name='Khách đua'"); s.q("delete from phieu_vua_ghi where bang='thu_gop'"); s.con.commit(); s.rb()

# ===== 3 hai nhóm lệch tiền
for lech, k in ((-3000, 'quan_chiu'), (4000, 'thu_khac')):
    s = moi(); gid = s.one("select id from fin_categories where sys_key=%s", k); ten = s.one("select name from fin_categories where id=%s", gid)
    r = s.call('qlt', 'app_fin_category_save', gid, None, 'Tên mới ' + k, None, True); dat('3 đổi tên nhóm ' + k, r[0], r)
    dat('3 đổi tên có nhật ký', s.one("select count(*) from audit_log where action='nhom_thu_chi_doi_ten' and detail like %s", f'%{ten} → Tên mới%') == 1)
    rid = ca(s, lech=lech); s.q("insert into stc_ca_done(report_id,by_account) values(%s,3) on conflict do nothing", rid); s.q("delete from gap_decisions where report_id=%s", rid)
    s.q("select app__gap_auto_small(%s,3)", rid); dat(f'3 đổi tên rồi ca lệch {lech} vẫn tự tạo phiếu đúng nhóm', s.one("select f.category_id from gap_decisions g join fin_entries f on f.id=g.fin_entry_id where g.report_id=%s and g.kind=%s", rid, k) == gid, s.q("select * from gap_decisions where report_id=%s", rid)); s.rb()
s = moi(); s.q("update fin_categories set sys_key=null"); dat('3 chưa có khoá thì tìm theo tên như cũ', s.one("select app__fin_nhom('thu_khac')") == 9 and s.one("select app__fin_nhom('quan_chiu')") == 11); s.rb()

# ===== 4 chốt tháng còn phiếu rút chờ
s = moi(); w = s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', wdate='2026-11-30', amount=70000))[1]
C = lambda: s.call('chu', 'app_fin_close', 1, '2026-11', 'thử')
for _ in range(1): s.call('chu', 'app_fin_thieu_ghi', 1, s.one("select app__fin_chan(1,'2026-11')")['thieu_phieu'], 'nghi', None)
vai(s, 'chu'); j = s.one("select app__fin_missing(1,'2026-11')"); dat('4 khung Còn thiếu nêu phiếu rút', [(x['id'], x['amount']) for x in j['rut_cho']] == [(w, 70000)], j.get('rut_cho'))
r = C(); dat('4 chốt tháng bị chặn, nêu ngày và số tiền', bao(r, 'phiếu rút quỹ chờ Chủ xác nhận') and '30/11' in r[1] and '70.000' in r[1], r)
s.call('chu', 'app_fund_withdraw_confirm', w); r = C(); dat('4 nhận rồi thì chốt được', r[0], r); s.rb()
s = moi(); s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', wdate='2026-12-01', amount=70000)); vai(s, 'chu'); dat('4 phiếu tháng khác không tính', s.one("select app__fin_chan(1,'2026-11')")['rut_cho'] == []); s.rb()

# ===== 5a nhân sự ca + 10 một người một dòng
s = moi(); rid = ca(s)
R = lambda who: s.call(who, 'app_ca_recon', rid)[1]
def gui(who, st, ver, fn='save'):
    p = dict(staff=st); p.update({'_ver': ver} if ver else {})
    return s.call(who, 'app_ca_recon_save', rid, p, 'sửa thử') if fn == 'save' else s.call(who, 'app_ca_recon_direct', rid, p, 'sửa thử', ['nhan_su'])
import copy
R('ql1'); A, B = R('ql1'), R('qlt'); dat('5 bản đối soát có dấu phiên bản', bool(A['ver'].get('staff')), A.get('ver'))
sa, sb_ = copy.deepcopy(A['data']['staff']), copy.deepcopy(B['data']['staff']); sa[0]['time_out'] = '13:00'; sb_[1]['time_in'] = '08:00'
dat('5 người lưu trước được', gui('qlt', sa, A['ver'])[0]); r = gui('chu', sb_, B['ver']); dat('5 người lưu sau bị chặn, có giờ', bao(r, SUA) and 'sua_truoc' in r[1], r)
st = R('ql1')['data']['staff']; dat('5 chỗ người trước sửa còn nguyên', st[0]['time_out'] == '13:00' and st[1]['time_in'] == '06:45', st)
dat('5 lưu lại đúng bản đang có (không đổi gì) thì không báo lỗi', gui('chu', st, B['ver'])[0])
L0 = s.one("select count(*) from shift_recon_log where report_id=%s", rid); dat('5 không đổi gì: không ghi nhật ký', gui('chu', st, None)[0] and s.one("select count(*) from shift_recon_log where report_id=%s", rid) == L0)
C2 = R('chu'); sc = copy.deepcopy(C2['data']['staff']); sc[1]['time_in'] = '08:00'; r = gui('chu', sc, C2['ver']); dat('5 tải lại rồi lưu được', r[0], r)
se = copy.deepcopy(R('ql1')['data']['staff']); se[0] = dict(se[0], time_out='12:45', _ver=B['ver']['staff']); r = s.call('ql1', 'app_ca_recon_save', rid, dict(staff=se), 'dấu ở người đầu'); dat('5 dấu gửi ở người đầu danh sách (web đang dùng): chặn', bao(r, SUA), r)
se[0]['_ver'] = R('ql1')['ver']['staff']; r = s.call('ql1', 'app_ca_recon_save', rid, dict(staff=se), 'x'); dat('5 dấu đúng thì lưu, dấu không lẫn vào bản đối soát', r[0] and '_ver' not in json.dumps(R('ql1')['data']['staff']), r)
r = gui('ql1', sb_, None); dat('5 web bản cũ (không gửi dấu) chạy như cũ', r[0], r)
B = R('qlt'); r = s.call('ql1', 'app_ca_recon_save', rid, dict(cups=99, _ver=A['ver']), 'sửa cốc'); dat('5 hai người sửa hai phần khác nhau: không chặn', r[0], r)
w = s.call('ql1', 'app_ca_recon_work', rid)[1]; dat('5 bản chỉ người làm (ca chờ kế toán) cũng có dấu', w['ver']['staff'] == R('ql1')['ver']['staff'], w.get('ver'))
d = copy.deepcopy(R('ql1')['data']['staff']); d.append(dict(d[0])); r = gui('ql1', d, None); dat('10 một người hai dòng bị chặn', bao(r, 'hai dòng trong ca') and d[0] and R('ql1')['data']['staff'] != d, r)
r = gui('qlt', d, None, 'direct'); dat('10 Sửa thẳng cũng chặn', bao(r, 'hai dòng trong ca'), r); r = s.call('ql1', 'app_ca_recon_save', rid, dict(cups=98), 'sửa cốc'); dat('10 lưu mục khác vẫn được', r[0], r)
V = R('chu')['ver']; x = copy.deepcopy(R('chu')['data']['staff']); x[0]['time_out'] = '12:30'; gui('ql1', x, None)
y = copy.deepcopy(x); y[0]['time_out'] = '11:00'; r = s.call('chu', 'app_cv_doi_lam', [dict(id=rid, staff=y, _ver=V)], [], 'đổi'); dat('5 Đổi cơ sở cũng chặn người sau', bao(r, SUA), r); s.rb()

# ===== 5b duyệt nghỉ / làm thay + 6 lưu không đổi gì
def cv():
    s = moi(); rid = ca(s); s.q("update shift_report_staff set worked=0,time_in=null,time_out=null,absent_reason='ốm' where report_id=%s and employee_id=5", rid); s.q("delete from shift_report_recon where report_id=%s", rid)
    return s, rid
KEYS = ('absent_id', 'reason', 'helper_id', 'helper_name', 'hours', 'x2', 'note')
keep = lambda C: [{k: z.get(k) for k in KEYS} for z in C['rows']]
def voi(L, C): L = copy.deepcopy(L); L[0]['_ver'] = C['ver']; return L
s, rid = cv(); get = lambda: s.call('chu', 'app_cv_get', rid)[1]
C0 = get(); I = [dict(absent_id=5, reason='tu_tim', helper_id=6, x2=True)]
r = s.call('chu', 'app_cv_approve', rid, voi(I, C0), ''); dat('5 duyệt lần đầu', r == (True, 'da_duyet'), r)
I2 = [dict(absent_id=5, reason='tu_tim', helper_id=6, x2=False)]
for fn, a in (('app_cv_approve', (voi(I2, C0), '')), ('app_cv_save', (voi(I2, C0),)), ('app_cv_save_one', (voi(I2, C0)[0],)), ('app_cv_save_one', (voi(I2, C0),))):
    r = s.call('qlt', fn, rid, *a); dat(f'5 {fn} từ màn hình cũ bị chặn', bao(r, SUA), r)
r = s.call('qlt', 'app_cv_approve_buoi', D, 'Sáng', [dict(id=rid, items=voi(I2, C0))]); dat('5 duyệt cả buổi từ màn hình cũ bị chặn', bao(r, SUA) and 'Chưa duyệt ca nào' in r[1], r)
dat('5 x2 đã duyệt còn nguyên', get()['rows'][0]['x2'] is True and get()['state'] == 'da_duyet')
cid = get()['rows'][0]['id']; vai(s, 'nv1'); C1 = get()
s.q("update shift_covers set complaint_absent='kn', complaint_absent_at=vn_now_text() where report_id=%s", rid); dat('5 nhân viên gửi khiếu nại không làm màn hình của quản lý bị coi là cũ', get()['ver'] == C1['ver'])
for who, fn, a in (('qlt', 'app_cv_save', (keep(get()),)), ('qlt', 'app_cv_save_one', (keep(get())[0],))):
    r = s.call(who, fn, rid, *a); z = get(); dat(f'6 {fn} không đổi gì: giữ duyệt, khiếu nại, x2', r == (True, 'da_duyet') and z['ok_at'] == C1['ok_at'] and z['rows'][0]['complaint_absent'] == 'kn' and z['rows'][0]['x2'] is True, (r, z['ok_at']))
r = s.call('qlt', 'app_cv_save', rid, voi(I2, get())); dat('6 lưu có đổi: về chờ duyệt như cũ', r == (True, 'cho_duyet'), r)
r = s.call('chu', 'app_cv_approve', rid, I, ''); dat('5 web bản cũ (không gửi dấu) vẫn duyệt được', r[0], r)
r = s.call('chu', 'app_cv_save', rid, [dict(_ver=get()['ver'])]); dat('5 chỉ có dấu, không có dòng: coi như danh sách trống', bao(r, 'Còn người nghỉ chưa chọn lý do'), r); s.rb()

# ===== 7 phạt đã quyết
s = moi(); pid = s.one("insert into pc_penalties(src,key,ref_id,job,account_id,title,due_at,status) values('pc','thu254',1,1,5,'Việc thử','2026-11-20 10:00','cho') returning id")
Q = lambda st, a=None, why=None: s.call('chu', 'app_pc_penalty_set', pid, st, a, why)
dat('7 phạt lần đầu', Q('phat', 50000)[0]); n = s.one("select count(*) from notifications")
for a in (('phat', 100000), ('phat', 50000), ('bo', None, 'nhầm')): r = Q(*a); dat(f'7 màn hình cũ {a[0]} bị chặn', bao(r, 'đã được quyết lúc'), r)
dat('7 số phạt và thông báo không đổi', s.one("select amount from pc_penalties where id=%s", pid) == 50000 and s.one("select count(*) from notifications") == n)
dat('7 Huỷ rồi quyết lại được', Q('cho')[0] and Q('bo', None, 'lý do')[0]); r = Q('phat', 1); dat('7 đã bỏ qua: màn hình cũ không phạt được', bao(r, 'bỏ qua'), r); s.rb()

# ===== 8 xoá đủ bản cũ
s = moi(); nk = lambda act: s.one("select detail from audit_log where action=%s order by id desc limit 1", act)
x = s.call('chu', 'app_ext_entry_save', None, dict(entry_date='2026-11-09', kind='chi', category_id=CHI, amount=30000, note='Tiền điện kho', pay_method='chuyen_khoan', alloc_mode='tu_nhap', manual={'1': 10000, '2': 20000}))[1]
r = s.call('chu', 'app_ext_entry_delete', x, 'ghi nhầm tháng'); t = nk('quy_ngoai_xoa'); dat('8 Quỹ ngoài: đủ ngày, nhóm, nội dung, hình thức, cách chia, lý do', r[0] and all(k in t for k in ('2026-11-09', 'Điện nước', 'Tiền điện kho', 'chuyển khoản', '10000', '20000', 'tự nhập', 'lý do xoá: ghi nhầm tháng')), t)
w = s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', wdate='2026-11-12', amount=5000, note='giao anh'))[1]
r = s.call('ql1', 'app_fund_withdraw_delete', w, 'gõ nhầm'); t = nk('so_quy_xoa_phieu_rut'); dat('8 phiếu rút: đủ bản cũ + lý do', r[0] and all(k in t for k in ('2026-11-12', 'cơ sở', 'giao anh', 'tiền mặt', 'lý do xoá: gõ nhầm')), t)
f = s.call('chu', 'app_fin_entry_save', None, dict(branch_id=1, entry_date='2026-11-13', kind='chi', category_id=3, amount=9000, note='Mặt bằng', pay_method='tien_mat'))[1]
r = s.call('chu', 'app_fin_entry_delete', f); t = nk('chot_thang_xoa_khoan'); dat('8 Chốt tháng (web bản cũ, không lý do): đủ bản cũ', r[0] and all(k in t for k in ('2026-11-13', 'Mặt bằng', 'cơ sở', '(không ghi)')), t)
f = s.call('chu', 'app_fin_entry_save', None, dict(branch_id=1, entry_date='2026-11-13', kind='chi', category_id=3, amount=9100, note='Mặt bằng', pay_method='tien_mat'))[1]
for who in ('nv1', 'kt'): r = s.call(who, 'app_fin_entry_delete', f, 'x'); dat(f'8 {who} không xoá được', not r[0] and s.one("select count(*) from fin_entries where id=%s", f) == 1, r)
for fn, a in (('app_fin_entry_delete', (f, 'x')), ('app_cn_collect_many', ([1], '2026-11-11', 'tien_mat', 1, '', True))):
    s.cur.execute('savepoint an; set local role anon')
    try: s.cur.execute(f"select {fn}({','.join(['%s'] * len(a))})", a); ok = True
    except psycopg2.Error as e: ok = 'permission denied' not in str(e)
    s.cur.execute('rollback to savepoint an'); s.cur.execute('reset role'); dat(f'8 chưa đăng nhập không gọi được {fn}', not ok)
s.rb()

# ===== 9 khôi phục Không tính
s = moi(); rid = ca(s, moves=[M(-20000, 'Mua đá'), M(-7000, 'Mua ly')]); vai(s, 'chu')
MV = lambda: s.q("select t.mkey, t.note, fc.category_id, coalesce(fc.excluded,0), fc.ly_do, coalesce(fc.checked,0) from app__tc_moves_x(1,%s,%s) t left join fin_move_cats fc on fc.report_id=t.report_id and fc.mkey=t.mkey where t.report_id=%s order by t.ord", D, D, rid)
k = [z for z in MV() if z[1] == 'Mua đá'][0][0]; r = s.call('chu', 'app_tc_check', rid, k, None, True, True, 'quán khác trả'); dat('9 chọn Không tính', r[0], r)
vai(s, 'chu'); lai0 = s.one("select app__fin_full(1,'2026-11')")['totals']
s.q("select set_config('app.ds_moi','1',true)"); r = s.call('chu', 'app_ds2_move_save', rid, k, {'delete': True}, 'xoá nhầm'); dat('9 xoá khoản', r[0], r)
r = s.call('chu', 'app_stc_month', 1, '2026-11'); v = [z for z in r[1]['items'] if z.get('void') and z['title'] == 'Mua đá'] if r[0] else []
dat('9 dòng gạch ngang nhớ Không tính + lý do', len(v) == 1 and v[0].get('khong_tinh') is True and v[0].get('khong_tinh_ly_do') == 'quán khác trả', v or r)
r = s.call('chu', 'app_ds2_move_save', rid, None, dict(kind='tien_mat', amount=-20000, note='Mua đá', category_id=None, no_cost=True, ly_do='quán khác trả'), 'Khôi phục'); z = [q for q in MV() if q[1] == 'Mua đá']
dat('9 khôi phục vẫn Không tính, đủ lý do', r[0] and len(z) == 1 and z[0][2:] == (None, 1, 'quán khác trả', 1), (r, z)); vai(s, 'chu'); t = s.one("select app__fin_full(1,'2026-11')")['totals']; dat('9 chi phí, lãi, số khoản chưa nhóm không đổi', t == lai0, (lai0, t))
r = s.call('chu', 'app_ds2_move_save', rid, None, dict(kind='tien_mat', amount=-5000, note='Khoản thường'), 'thêm'); z = [q for q in MV() if q[1] == 'Khoản thường']; dat('9 khoản thường vẫn là chưa phân loại', r[0] and z[0][2:4] == (None, 0), z); s.rb()

# ===== 11 phiếu chi đã ghép lương bị sửa
def ghep():
    s = moi(); rid = ca(s); s.q("update employees set pay_cash=true where id=6"); f = s.call('chu', 'app_fin_entry_save', None, dict(branch_id=1, entry_date='2026-11-22', kind='chi', category_id=2, amount=200000, note='Lương chị B', pay_method='tien_mat'))[1]
    r = s.call('chu', 'app_tm_ghep', 0, f'so:{f}', [dict(report_id=rid, employee_id=6, amount=200000)], []); assert r[0], r
    return s, rid, f
for ten, p, mong in (('ngày cùng tháng', dict(entry_date='2026-11-23'), True), ('ngày sang tháng khác', dict(entry_date='2026-12-01'), False), ('nội dung', dict(note='mua đá'), False), ('nhóm', dict(category_id=4), True), ('số tiền', dict(amount=150000), False)):
    s, rid, f = ghep(); con = lambda: s.one("select con from app__tm_ct(%s,%s) where report_id=%s", D, D, rid)
    dat('11 vừa ghép: còn hiệu lực', con() is True); r = s.call('chu', 'app_stc_entry_save', f, dict(dict(entry_date='2026-11-22', kind='chi', category_id=2, amount=200000, note='Lương chị B', pay_method='tien_mat'), **p), 'sửa'); dat(f'11 sửa {ten}: {"giữ" if mong else "báo đổi"}', r[0] and con() is mong, (r, con()))
    if ten == 'nội dung':
        z = s.one("select app__tm_phieu('2026-11-01','2026-11-30',false)"); z = [q for q in z if q['mkey'] == f'so:{f}'][0]; dat('11 dòng ghép hiện hết hiệu lực ở phần Trả tiền mặt', z['dong'][0]['mat'] is True and z['da_chia'] == 0, z)
        r = s.call('chu', 'app_tm_ghep', 0, f'so:{f}', [dict(report_id=rid, employee_id=6, amount=200000)], [dict(report_id=rid, employee_id=6, amount=200000)]); dat('11 ghép lại theo phiếu mới thì còn hiệu lực', r[0] and con() is True, r)
    s.rb()
s, rid, f = ghep(); s.q("update fin_entries set branch_id=2 where id=%s", f); dat('11 đổi cơ sở: báo đổi', s.one("select con from app__tm_ct(%s,%s) where report_id=%s", D, D, rid) is False); s.rb()

# ===== 12 khiếu nại mới nhất
s, rid = cv(); s.call('chu', 'app_cv_approve', rid, I, ''); KN = lambda: [z for z in s.call('chu', 'app_duyet_cho')[1]['items']['kn']]
s.q("update shift_covers set complaint_absent='cũ', complaint_absent_at='2026-11-25 08:00:00' where report_id=%s", rid); dat('12 người nghỉ khiếu nại: hiện đúng', 'cũ' in KN()[0]['text'])
s.q("update shift_covers set complaint_helper='MỚI', complaint_helper_at='2026-11-26 08:00:00' where report_id=%s", rid); z = KN()[0]; dat('12 người làm thay khiếu nại sau: hiện lời và tên người đó', 'MỚI' in z['text'] and z['by'].startswith(s.one("select code from employees where id=6")), z); s.rb()

# ===== 13 gỡ dấu Hoàn thành thì về Mở lại
for ten, sua in (('hoá đơn sửa đổi', True), ('file y hệt', False)):
    s = moi(); rid = ca(s, fb=True); s.q("insert into stc_ca_done(report_id,by_account) values(%s,3) on conflict do nothing", rid); s.q("update shift_reports set recon_status='hoan_thanh' where id=%s", rid); ma = f'F{rid}'
    s.q("update fabi_shifts set cuoi=tong where ma_ca=%s", ma); s.q("select app__fabi_apply(%s)", ma); s.q("insert into stc_ca_done(report_id,by_account) values(%s,3) on conflict do nothing", rid); s.q("update shift_reports set recon_status='hoan_thanh' where id=%s", rid)
    if sua: s.q("update fabi_shifts set sua='[{\"hd\":\"1\"}]' where ma_ca=%s", ma)
    n0 = s.one("select count(*) from shift_report_recon where report_id=%s", rid); s.q("select app__fabi_apply(%s)", ma)
    a, b = s.one("select recon_status from shift_reports where id=%s", rid), s.one("select count(*) from stc_ca_done where report_id=%s", rid); dat(f'13 {ten}: dấu và trạng thái đi cùng nhau', (a, b) == (('mo_lai', 0) if sua else ('hoan_thanh', 1)), (a, b)); s.rb()

print(f'ĐẠT {len(OK)} · HỎNG {len(BAD)}'); sys.exit(1 if BAD else 0)
