# Bài thử cục bộ cho supabase/238 (trừ lương + chênh lệch ca). CSDL THỬ có seed.sql, đã chạy tới 238 — KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/lech_da_xu_ly_238_cuc_bo.py <thư mục socket / máy> <tên CSDL thử, dùng riêng: phần chạy đua có LƯU>
# Gọi hàm đúng như web: vai authenticated + phiên của từng người; mỗi lời gọi xong thì chốt các ràng buộc như lúc lưu thật.
import sys, json, threading, time, psycopg2
HOST, DB = sys.argv[1], sys.argv[2]
UID = {'chu': 1, 'qlt': 2, 'ql1': 3, 'ql2': 4, 'nv1': 5, 'nv6': 6, 'kt': 7}
OK = []; BAD = []
def dat(ten, dk, them=''):
    (OK if dk else BAD).append(ten)
    if not dk: print('  HỎNG', ten, '·', str(them)[:300])
class S:
    def __init__(s): s.con = psycopg2.connect(host=HOST, user='postgres', dbname=DB); s.cur = s.con.cursor()
    def q(s, sql, *a):
        s.cur.execute(sql, a)
        try: return s.cur.fetchall()
        except psycopg2.ProgrammingError: return None
    def one(s, sql, *a):
        r = s.q(sql, *a); return r[0][0] if r else None
    def flush(s): s.cur.execute('set constraints all immediate'); s.cur.execute('set constraints all deferred')
    def call(s, who, fn, *a):
        s.cur.execute('savepoint c'); s.cur.execute('reset role')
        s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-%012d' % UID[who], 'role': 'authenticated'}))
        s.cur.execute('set local role authenticated')
        a = [json.dumps(x) if isinstance(x, dict) or (isinstance(x, list) and (not x or isinstance(x[0], dict))) else x for x in a]
        try:
            s.cur.execute(f"select public.{fn}({','.join(['%s'] * len(a))})", a); r = s.cur.fetchone()[0]; s.cur.execute('reset role'); s.flush(); s.cur.execute('release savepoint c'); ok = True
        except psycopg2.Error as e: s.cur.execute('rollback to savepoint c'); ok = False; r = str(e).split('\nCONTEXT')[0].strip()
        s.cur.execute('reset role'); s.q("select set_config('app.ds_moi','',true), set_config('app.ca_auto','',true), set_config('app.ca_self_submit','',true)")
        return ok, r
    def rb(s): s.con.rollback(); s.con.close()
def nen(s):
    for b in (1, 2):
        for sh, (x, y) in {1: ('06:45', '14:00'), 2: ('14:00', '18:00'), 3: ('18:00', '23:00')}.items():
            s.q("insert into branch_shifts(branch_id,shift_id,enabled,start_time,end_time) values(%s,%s,1,%s,%s) on conflict do nothing", b, sh, x, y)
        s.q("insert into fabi_stores(store_name,branch_id) values(%s,%s) on conflict do nothing", f'CH thử {b}', b)
        s.q("insert into bank_accounts(id,branch_id,account_no,active) values(%s,%s,%s,1) on conflict do nothing", 900 + b, b, f'thu-{b}')
        acc = 2 + b; s.q("insert into pc_assign(branch_id,job,accounts) select %s,1,array[%s]::bigint[] where not exists(select 1 from pc_assign where branch_id=%s and job=1)", b, acc, b)
        s.q("update pc_assign set accounts=array[%s]::bigint[] where branch_id=%s and job=1", acc, b)
    s.q("create or replace function public.vn_now() returns timestamp language sql stable set search_path to 'public' as $f$ select '2026-12-01 10:00:00'::timestamp $f$")
    s.q('grant usage on schema public, auth to anon, authenticated')
D = '2026-11-20'
def ca(s, date=D, shift='Sáng', nv='nv1', tm=300000, ck=200000, dau=1000000, lech=0, nh=0, moves=(), debts=(), emps=(5, 6), gui=True, fb=True):
    ok, rid = s.call('ql1', 'app_ca_open', 1, date, shift); assert ok, rid   # tệp 241: ca cũ do quản lý cơ sở mở
    for p in ('tien', 'nhan_su'): r = s.call(nv, 'app_ca_part_claim', rid, p, False); assert r[0], r
    s.q("insert into shift_report_photos(report_id,path,kind,created_by) values(%s,%s,'ipos',5)", rid, f'r{rid}/ipos/x.jpg')
    cc = dau + tm + sum(m['amount'] for m in moves if m['kind'] == 'tien_mat') - sum(d['amount'] for d in debts if d.get('kind') == 'muon') + lech
    g = {'Sáng': ('06:45', '14:00'), 'Chiều': ('14:00', '18:00'), 'Tối': ('18:00', '23:00')}[shift]
    r = s.call(nv, 'app_ca_save', rid, dict(rev_start=f'{date} {g[0]}', rev_end=f'{date} {g[1]}', total_revenue=tm + ck, pos_cash=tm, pos_transfer=ck, pos_debt=0, cash_counted=cc, ipos_opening=dau, opening_cash=dau,
        pos_diff=cc - dau - tm, reported_transfer=ck, cups=10, moves=list(moves), debts=list(debts), handover=[], goods=[], staff=[dict(employee_id=e, source='ho_tro', worked=True, time_in=g[0], time_out=g[1]) for e in emps])); assert r[0], r
    if gui: r = s.call(nv, 'app_ca_submit_unified', rid, [], {}); assert r[0], r
    s.q("update shift_report_staff set source='lich' where report_id=%s", rid)
    if fb: fabi(s, rid, nh)
    return rid
def fabi(s, rid, nh=0, acc=901):
    r = s.q("select work_date,shift,ipos_opening,total_revenue,pos_cash,pos_transfer,cash_counted from shift_reports where id=%s", rid)[0]
    s.q("insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift,dau,net,tm,ck,no,tong,report_id) values(%s,'CH thử 1',1,%s,%s,%s,%s,%s,%s,0,%s,%s)", f'F{rid}', r[0], r[1], r[2], r[3], r[4], r[5], r[6], rid)
    op = s.one("select x.closing from bank_account_balances x join shift_reports p on p.id=x.report_id where x.account_id=%s and (p.work_date<%s or (p.work_date=%s and array_position(app__shifts(),p.shift)<array_position(app__shifts(),%s))) order by p.work_date desc, array_position(app__shifts(),p.shift) desc limit 1", acc, r[0], r[0], r[1]) or 0
    s.q("insert into bank_account_balances(report_id,account_id,opening,closing,updated_by) values(%s,%s,%s,%s,7)", rid, acc, op, op + r[5] + nh); s.flush()
def up(s, rid, tm, ck=200000, date='20/11/2026', tong=None, ma=None):
    r = s.q("select ipos_opening,cash_counted from shift_reports where id=%s", rid)[0]
    ok, j = s.call('kt', 'app_fabi_upload', [goi(ma or f'F{rid}', tm, ck, date, r[0], tong if tong is not None else r[1])]); return ok, j
goi = lambda ma, tm, ck, date, dau, tong: dict(ma_ca=ma, store='CH thử 1', open=f'{date} 06:45', close=f'{date} 13:55', dau=dau, cuoi=dau + tm, net=tm + ck, tong=tong, hd=10, pay=[dict(name='Tiền mặt', amount=tm), dict(name='Chuyển khoản', amount=ck)], tra_no=[], sua=[], bills=[], items=[], groups=[])
def dong(s, rid): s.call('ql1', 'app_stc_tick', rid, 'ld', True); r = s.call('ql1', 'app_stc_ds_close', rid); assert r[0], r
def xong(s, rid, who='ql1'):
    for t in ('ld', 'tn', 'hd', 'lon'): s.call(who, 'app_stc_tick', rid, t, True)
    return s.call(who, 'app_ds2_finish', rid, ['nhan_su', 'ban_giao', 'nhap_hang'], ['anh', 'sot', 'that', 'goi'])
tien = lambda s, rid: (lambda m: (m['tm_left'], m['ck_left']))(s.one("select app__ca_money(%s)", rid))
tl = lambda s, rid: s.q("select employee_id,amount from shift_shortfalls where report_id=%s and status<>'huy' order by id", rid)
def kt(s, rid, them, who='kt', note=None):
    o, c, t = s.q("select opening,closing,transfers_out from bank_account_balances where report_id=%s", rid)[0]
    return s.call(who, 'app_kt_bank_save_accounts', rid, [dict(account_id=901, opening=o, closing=c + them, transfers_out=t, note=note, opening_manual=False)])
CACH = ['tl', 'qc', 'ghep', 'cho_qc', 'cho_ghep']
def dung(s, item, cach, v=100000, **k):
    """ca Tối 19/11 dư (nếu ghép) · ca Sáng 20/11 thiếu v đã xử lý bằng cách cach"""
    o = None
    if 'ghep' in cach: o = ca(s, date='2026-11-18', **({'lech': v} if item == 'tien_mat' else {'nh': v}))
    a = ca(s, **({'lech': -v} if item == 'tien_mat' else {'nh': -v}), **k)
    for x in (o, a):
        if x: dong(s, x)
    xu(s, a, item, cach, v, o); return a, o
def xu(s, a, item, cach, v=100000, o=None):
    r = {'tl': lambda: s.call('ql1', 'app_stc_gap_tl', a, item, [dict(employee_id=5, amount=v)], 'thử'), 'qc': lambda: s.call('chu', 'app_stc_gap_qc', a, item, v, 'thử'),
         'cho_qc': lambda: s.call('ql1', 'app_stc_gap_qc', a, item, v, 'thử'), 'ghep': lambda: s.call('chu', 'app_stc_gap_match', a, o, item, v, 'thử'), 'cho_ghep': lambda: s.call('ql1', 'app_stc_gap_match', a, o, item, v, 'thử'),
         'thu': lambda: s.call('ql1', 'app_stc_gap_thu', a, item, v, 'thử')}[cach](); assert r[0], (cach, r)
def huy(s, a, who='chu', all_=True):
    out = []
    for k, sql in (('tl', "select id from shift_shortfalls where report_id=%s and status<>'huy'"), ('decision', "select id from gap_decisions where report_id=%s and not auto"),
                   ('qc', "select id from stc_gap_requests where report_id=%s and status='cho_duyet'"), ('match', "select id from gap_matches where short_report=%s or over_report=%s")):
        for (i,) in s.q(sql, *([a] * sql.count('%s'))): out.append(s.call(who, 'app_stc_gap_undo', k, i, 'thử'))
    return out
chan = lambda r: (not r[0]) and 'Huỷ xử lý' in r[1] and '20/11' in r[1]
CO = {}
def bai(f): CO[f.__name__] = f; return f

# --- N1: đủ đường ghi × đủ cách xử lý ---
def duong_tm(s, a):
    cat = s.one("select id from fin_categories where kind='chi' and active=1 order by id limit 1"); m = s.one("select t.mkey from app__tc_moves_x(1,%s,%s) t where report_id=%s and auto is null limit 1", D, D, a)
    pp = s.one("insert into debt_people(branch_id,name,active,grp) values(1,'Khách thử',1,'khach') returning id")
    no = s.one("insert into shift_debts(branch_id,report_id,table_name,amount,created_by,kind,grp,person_id,sorted_at) values(1,(select id from shift_reports where branch_id=1 and work_date='2026-11-10'),'Khách thử',30000,3,'bill','khach',%s,'x') returning id", pp)
    s.flush()
    return {'thêm chi': lambda: s.call('ql1', 'app_stc_move_save', a, None, dict(kind='tien_mat', amount=-20000, note='đá', category_id=cat), 'thử'),
            'sửa chi': lambda: s.call('ql1', 'app_stc_move_save', a, m, dict(amount=-30000), 'thử'), 'xoá chi': lambda: s.call('ql1', 'app_stc_move_save', a, m, dict(delete=True), 'thử'),
            'đổi TM → CK': lambda: s.call('ql1', 'app_stc_move_save', a, m, dict(kind='chuyen_khoan'), 'thử'),
            'cho nợ': lambda: s.call('ql1', 'app_stc_ca_debt_save', a, None, dict(kind='muon', amount='20000', person_id=str(pp), grp='khach'), 'thử'),
            'khách trả nợ': lambda: s.call('ql1', 'app_ds2_debt_collect', a, no, 'tien_mat', 30000, 'thử'), 'gán nợ khách': lambda: s.call('ql1', 'app_stc_gap_debt', a, 'tien_mat', no, 30000, 'thử'),
            'đếm tiền': lambda: s.call('ql1', 'app_ds2_ds_cash', a, 'ngay', 1234000), 'thu theo ca': lambda: s.call('ql1', 'app_ds2_ds_cash', a, 'ca', 1234000), 'thu theo ca (cũ)': lambda: s.call('ql1', 'app_ca_cash_mode', a, 'ca', 1111000),
            'sửa số bán': lambda: s.call('ql1', 'app_ca_recon_apply', a, dict(fields=dict(pos_cash=250000)), 'thử'),
            'tải lại Fabi': lambda: up(s, a, 220000), 'duyệt số sửa': lambda: s.call('chu', 'app_ds2_fix_request', a, 'dt', dict(tm='250000', ck='200000'), 'thử') if not s.q("select 1 from gap_decisions where report_id=%s", a) else s.call('chu', 'app_ca_recon_apply', a, dict(fields=dict(pos_cash=250000)), 'thử'),
            **{'bảng ' + k: (lambda q_=q_: tho(s, q_, a)) for k, q_ in THO.items()}}
THO = {'bản đối soát': "update shift_report_recon set data=data||'{\"cash_counted\":1234000}' where report_id=%s", 'ql_counted': "update shift_reports set cash_mode='ca', ql_counted=1111000 where id=%s", 'nợ của ca': "insert into shift_debts(branch_id,report_id,table_name,amount,created_by,kind) values(1,%s,'x',20000,1,'muon')",
       'ca chịu': "insert into stc_open_blame(report_id,who,diff,prev_report,by_account,prev_amt) select n.id,'truoc',5000,%s,1,5000 from shift_reports n where n.branch_id=1 and n.work_date='2026-11-10'"}
def tho(s, sql, a):   # ghi thẳng vào bảng: mọi hàm ghi sau này cũng bị chặn
    s.cur.execute('savepoint c')
    try: s.q("insert into shift_report_recon(report_id,data) values(%s,app__recon_snapshot(%s)) on conflict do nothing", a, a); s.q("update shift_reports set cash_mode='ca', ql_counted=1200000 where id=%s", a) if 'stc_open_blame' in sql else None; s.flush(); s.q(sql, a); s.flush(); s.cur.execute('release savepoint c'); return True, ''
    except psycopg2.Error as e: s.cur.execute('rollback to savepoint c'); return False, str(e)
def duong_ck(s, a):
    cat = s.one("select id from fin_categories where kind='chi' and name='Nguyên liệu'"); t = s.one("select id from shift_reports where branch_id=1 and work_date='2026-11-19'")
    def ra():
        o, c, _ = s.q("select opening,closing,transfers_out from bank_account_balances where report_id=%s", a)[0]
        return s.call('kt', 'app_kt_bank_save_accounts', a, [dict(account_id=901, opening=o, closing=c, transfers_out=70000, note=None, opening_manual=False)])
    m = s.one("select t.mkey from app__tc_moves_x(1,%s,%s) t where report_id=%s and auto is null limit 1", D, D, a)
    return {'luân chuyển': lambda: s.call('ql1', 'app_stc_move_exchange', a, m, 'thử'), 'số dư cuối': lambda: kt(s, a, 100000), 'số dư còn 20': lambda: kt(s, a, 80000), 'tiền chuyển ra': ra, 'tiền về chậm (gốc)': lambda: s.call('kt', 'app_kt_late_add', s.one("select id from shift_reports where branch_id=1 and work_date='2026-11-20' and shift='Chiều'"), 901, D, 'Sáng', 50000, 'x'),
            'tiền về chậm (về)': lambda: s.call('kt', 'app_kt_late_add', a, 901, '2026-11-19', 'Sáng', 50000, 'x'), 'phiếu chi CK': lambda: s.call('kt', 'app_ca_bank_out_save', a, dict(kind='chi_phi', amount=100000, account_id=901, category_id=cat, note='x')),
            'phiếu chi CK QLT': lambda: s.call('qlt', 'app_ca_bank_out_save', a, dict(kind='chi_phi', amount=100000, account_id=901, category_id=cat, note='x')), 'số cuối ca trước': lambda: kt(s, t, 30000), 'tải lại Fabi CK': lambda: up(s, a, 300000, 150000)}
@bai
def n1():
    for item, ds in (('tien_mat', duong_tm), ('chuyen_khoan', duong_ck)):
        for cach in CACH:
            s = S(); ca(s, date='2026-11-10'); 
            if item == 'chuyen_khoan': ca(s, date='2026-11-19')
            a, o = dung(s, item, cach, moves=[dict(kind='tien_mat', amount=-20000, note='mua đá')])
            if item == 'chuyen_khoan': ca(s, shift='Chiều', nv='nv6', dau=1280000)
            truoc = tien(s, a)
            for ten, f in ds(s, a).items():
                s.cur.execute('savepoint d'); r = f(); sau = tien(s, a); i = 0 if item == 'tien_mat' else 1
                bi = chan(r) or (r[0] and isinstance(r[1], list) and r[1] and r[1][0].get('status') == 'bi_chan' and 'Huỷ xử lý' in r[1][0].get('error', '')) \
                     or (not r[0] and ('Huỷ ở dòng Chênh lệch' in r[1] or (ten == 'gán nợ khách' and 'còn' in r[1].lower())))
                dat(f'N1 {item} · {cach} · {ten}', bi and sau[i] == truoc[i], (r, truoc, sau)); s.cur.execute('rollback to savepoint d')
            s.rb()
        # ca dư đã ghi Thu khác
        s = S(); ca(s, date='2026-11-19'); a = ca(s, moves=[dict(kind='tien_mat', amount=-20000, note='mua đá')], **({'lech': 100000} if item == 'tien_mat' else {'nh': 100000})); dong(s, a); xu(s, a, item, 'thu')
        r = s.call('ql1', 'app_stc_move_save', a, None, dict(kind='tien_mat', amount=-20000, note='đá', category_id=s.one("select id from fin_categories where kind='chi' and active=1 order by id limit 1")), 'thử') if item == 'tien_mat' else kt(s, a, -100000); dat(f'N1 {item} · thu khác', chan(r) or 'Huỷ ở dòng' in r[1], r); s.rb()
@bai
def n1_khac():
    # ca ĐÃ Hoàn thành: kế toán sửa ca trước, tải lại file; ghép: sửa ca DƯ
    s = S(); t = ca(s, date='2026-11-19'); a, _ = dung(s, 'chuyen_khoan', 'tl'); r = xong(s, a); dat('nền Hoàn thành', r[0], r)
    r = kt(s, t, 30000); dat('217: ca đã xong', chan(r) and '100.000' not in r[1], r); r = up(s, a, 300000, 100000); dat('Fabi: ca đã xong', chan(r) and '100.000' not in r[1], r)
    dat('ca vẫn Hoàn thành', s.one("select count(*) from stc_ca_done where report_id=%s", a) == 1 and s.one("select net from fabi_shifts where report_id=%s", a) == 500000)
    dat('không lộ tên / số cho kế toán', not any(x in str(r) for x in ('100.000', 'NV', 'Nhân viên 1')), r)
    s.q("update shift_reports set recon_status='mo_lai' where id=%s", a); r = s.call('qlt', 'app_ca_bank_out_save', a, dict(kind='chi_phi', amount=100000, account_id=901, category_id=s.one("select id from fin_categories where kind='chi' and name='Nguyên liệu'"), note='x')); dat('câu báo cho quản lý có số', chan(r) and 'đã trừ lương 100.000' in r[1] and 'Sáng 20/11' in r[1], r); s.rb()
    s = S(); ca(s, date='2026-11-10'); a, o = dung(s, 'chuyen_khoan', 'ghep'); s.q("update bank_account_balances set opening_manual=true where report_id=%s", a); r = kt(s, o, -100000); dat('ghép: sửa ca dư', not r[0] and 'Huỷ xử lý' in r[1] and '18/11' in r[1], r); s.rb()
    # không đổi số lệch thì lưu được
    s = S(); a, _ = dung(s, 'chuyen_khoan', 'tl'); dat('lưu y số cũ', kt(s, a, 0)[0]); dat('sửa ghi chú', kt(s, a, 0, note='ghi chú')[0]); r = up(s, a, 300000); dat('tải lại y file', r[0] and r[1][0]['status'] != 'bi_chan', r)
    r = s.call('kt', 'app_kt_bank_save_accounts', a, [dict(account_id=901, opening=0, closing=100000, transfers_out=0, note='x', opening_manual=False)]); dat('mục tiền khác, số không đổi', r[0], r); s.rb()
    # tải nhiều file: chỉ file ca bị chặn bị từ chối
    s = S(); a, _ = dung(s, 'tien_mat', 'tl'); b = ca(s, date='2026-11-21'); r = s.call('kt', 'app_fabi_upload', [goi(f'F{a}', 200000, 200000, '20/11/2026', 1000000, 1200000), goi(f'F{b}', 310000, 200000, '21/11/2026', 1000000, 1300000)])
    dat('nhiều file', r[0] and r[1][0]['status'] == 'bi_chan' and r[1][1]['status'] != 'bi_chan' and s.one("select tm from fabi_shifts where ma_ca=%s", f'F{b}') == 310000 and s.one("select tm from fabi_shifts where ma_ca=%s", f'F{a}') == 300000, r); s.rb()
    # nhân viên gửi ca sau (mở két khác) khi ca trước đã xử lý phần tự thiếu: không được kẹt
    s = S(); a, _ = dung(s, 'tien_mat', 'tl'); b = ca(s, shift='Chiều', nv='nv6', dau=1150000); dat('ca sau gửi được', s.one("select status from shift_reports where id=%s", b) == 'hoan_thanh'); s.rb()
    # phiếu lệch nhỏ tự tạo: số đổi thì tính lại
    s = S(); a = ca(s, nh=-3000); s.call('ql1', 'app_stc_ds_close', a); r = xong(s, a); g = lambda: s.q("select g.kind,g.amount,e.amount from gap_decisions g join fin_entries e on e.id=g.fin_entry_id where g.report_id=%s and g.auto", a); dat('tự tạo', r[0] and g() == [('quan_chiu', 3000, 3000)], (r, g()))
    s.q("update shift_reports set recon_status='mo_lai' where id=%s", a); r = kt(s, a, 1000); dat('lệch nhỏ đổi số', r[0], r)
    if s.one("select count(*) from stc_ca_done where report_id=%s", a): dat('tự tính lại', g() == [('quan_chiu', 2000, 2000)], g())
    else: dat('mở lại thì bỏ phiếu', g() == [], g())
    s.rb()
@bai
def blame():
    for cach in ('tl', 'qc', 'ghep', 'cho_qc'):
        for who, mo in (('truoc', 1250000), ('doi', 1100000), ('nay', 1100000)):
            s = S(); a, o = dung(s, 'tien_mat', cach); b = ca(s, shift='Chiều', nv='nv6', dau=mo); r = s.call('ql1', 'app_ds2_ds_blame', b, who, 'thử')
            if who == 'nay': dat(f'blame nay · {cach}', r[0] and tien(s, a)[0] == -100000, r)
            else: dat(f'blame {who} · {cach}', chan(r), r)
            s.rb()
    s = S(); a = ca(s); b = ca(s, shift='Chiều', nv='nv6', dau=1300000, lech=-50000); dong(s, b); xu(s, b, 'tien_mat', 'tl', 50000)
    s.q("update shift_reports set ipos_opening=1250000 where id=%s", b); s.q("update fabi_shifts set dau=1250000 where report_id=%s", b); r = s.call('ql1', 'app_stc_ds_blame', b, 'nay', 'x'); s.rb()
@bai
def c8():
    s = S(); a = ca(s, lech=-30000); dong(s, a); b = ca(s, shift='Chiều', nv='nv6', dau=1250000)   # ca Chiều nhận thiếu 20.000
    dat('nền: máy chủ cộng giao ca', tien(s, a)[0] == -50000, tien(s, a))
    r = s.call('ql1', 'app_stc_gap_tl', a, 'tien_mat', [dict(employee_id=5, amount=50000)], 'x'); dat('C8 trừ quá phần tự thiếu', not r[0], r)
    r = s.call('chu', 'app_stc_gap_qc', a, 'tien_mat', 31000, 'x'); dat('C8 quán chịu quá', not r[0], r); r = s.call('chu', 'app_gap_decide', a, 'tien_mat', 'quan_chiu', 31000, 'x'); dat('C8 hàm cũ', not r[0], r)
    r = s.call('ql1', 'app_stc_gap_tl', a, 'tien_mat', [dict(employee_id=5, amount=30000)], 'x'); dat('C8 phần tự thiếu xử lý được', r[0], r)
    r = s.call('ql1', 'app_ds2_ds_blame', b, 'truoc', 'x'); dat('chọn ca trước: phải huỷ', chan(r), r); huy(s, a); r = s.call('ql1', 'app_ds2_ds_blame', b, 'truoc', 'x'); dat('huỷ rồi chọn được', r[0], r)
    r = s.call('ql1', 'app_stc_gap_tl', a, 'tien_mat', [dict(employee_id=5, amount=50000)], 'x'); dat('chọn xong trừ đủ 50', r[0], r); s.rb()
@bai
def vong():
    for item, cach in (('tien_mat', 'tl'), ('tien_mat', 'qc'), ('chuyen_khoan', 'tl'), ('chuyen_khoan', 'ghep'), ('chuyen_khoan', 'cho_qc')):
        s = S(); ca(s, date='2026-11-17'); a, o = dung(s, item, cach); r = xong(s, a); dat(f'vòng 1 {item} {cach}', r[0], r)
        h = huy(s, a); dat(f'vòng huỷ {item} {cach}', h and all(x[0] for x in h), h)
        if item == 'tien_mat': s.call('ql1', 'app_ds2_reopen', a, 'x'); r = s.call('ql1', 'app_ds2_ds_cash', a, 'ngay', 1260000)
        else:
            s.q("update shift_reports set recon_status='mo_lai' where id=%s and recon_status='hoan_thanh'", a); r = kt(s, a, 60000)
        dat(f'vòng sửa {item} {cach}', r[0], r); x = tien(s, a)[0 if item == 'tien_mat' else 1]; dat(f'còn 40 {item} {cach}', x == -40000, x)
        if not s.one("select count(distinct item) from shift_report_results where report_id=%s and item in ('tien_mat','chuyen_khoan')", a) == 2: dong(s, a)
        xu(s, a, item, cach, 40000, o); r = xong(s, a); dat(f'vòng xong {item} {cach}', r[0], r); s.rb()
    # hai ca nối số dư, cả hai đã trừ lương: huỷ cả hai, sửa ca trước, xử lý lại
    s = S(); a, _ = dung(s, 'chuyen_khoan', 'tl'); b = ca(s, shift='Chiều', nv='nv6', dau=1300000, nh=-80000); dong(s, b); xu(s, b, 'chuyen_khoan', 'tl', 80000); r = kt(s, a, 100000); dat('nối: chặn', not r[0], r)
    huy(s, a); r = kt(s, a, 100000); dat('nối: còn ca sau, nêu ca sau', not r[0] and 'Chiều 20/11' in r[1], r); h = huy(s, b); dat('nối: huỷ ca sau', all(x[0] for x in h), h); r = kt(s, a, 100000); dat('nối: sửa được', r[0] and tien(s, a)[1] == 0 and tien(s, b)[1] == -180000, (r, tien(s, a), tien(s, b)))
    dong(s, b); xu(s, b, 'chuyen_khoan', 'tl', 180000); r = xong(s, b); dat('nối: ca sau xong', r[0], r); r = xong(s, a); dat('nối: ca trước xong', r[0], r); s.rb()
@bai
def du_lieu_cu():
    for item, cach in (('chuyen_khoan', 'tl'), ('chuyen_khoan', 'qc'), ('tien_mat', 'tl'), ('chuyen_khoan', 'ghep')):
        s = S(); ca(s, date='2026-11-10'); a, o = dung(s, item, cach); i = 0 if item == 'tien_mat' else 1; s.flush()
        s.cur.execute("set session_replication_role=replica")   # dữ liệu cũ: lệch đã về 0 mà khoản xử lý còn nguyên
        if i: s.q("update bank_account_balances set closing=closing+100000 where report_id=%s", a)
        else: s.q("insert into shift_report_recon(report_id,data) values(%s,app__recon_snapshot(%s)||'{\"cash_counted\":1300000}') on conflict(report_id) do update set data=shift_report_recon.data||'{\"cash_counted\":1300000}'", a, a)
        s.q("update shift_report_results set result='khop', amount=0 where report_id=%s and item=%s", a, item); s.cur.execute("set session_replication_role=origin")
        dat(f'cũ: lệch 0 {item} {cach}', tien(s, a)[i] == 0); r = xong(s, a); dat(f'cũ: Hoàn thành bị chặn {item} {cach}', not r[0] and 'xử lý' in r[1] and 'Huỷ' in r[1], r)
        m = s.call('ql1', 'app_stc_month', 1, '2026-11')[1]; du = [x for x in m.get('gap_du', []) if x['ca_id'] == a]; dat(f'cũ: có khối Huỷ {item} {cach}', len(du) == 1 and du[0]['done'] == 100000 and du[0]['lech'] == 0 and (du[0].get('tl') or du[0].get('decisions') or du[0].get('matches')), du)
        (s.cur.execute('set session_replication_role=replica'), s.q("delete from shift_report_results where report_id=%s", a), s.cur.execute('set session_replication_role=origin')) if cach == 'tl' and i else None
        h = huy(s, a); dat(f'cũ: huỷ được {item} {cach}', h and all(x[0] for x in h), h); m = s.call('ql1', 'app_stc_month', 1, '2026-11')[1]; dat(f'cũ: hết khối {item} {cach}', not [x for x in m.get('gap_du', []) if x['ca_id'] == a]); s.rb()
@bai
def cau2():
    s = S(); a, _ = dung(s, 'tien_mat', 'tl'); i = s.one("select id from shift_shortfalls where report_id=%s", a)
    r = s.call('ql1', 'app_ka_edit', i, 5, 100000, 'da_bu', 'x'); dat('không ghi Đã nộp bù (sửa)', not r[0] and 'nộp bù' in r[1], r); r = s.call('ql1', 'app_ka_set_status', i, 'da_bu', 'x'); dat('không ghi Đã nộp bù (hàm cũ)', not r[0] and 'nộp bù' in r[1], r)
    r = s.call('ql1', 'app_ka_edit', i, 5, 100000, 'mien', 'x'); dat('Miễn vẫn được', r[0], r); s.q("update shift_shortfalls set status='da_bu', auto_tru=false where id=%s", i); s.flush()
    r = s.call('ql1', 'app_ka_edit', i, 5, 90000, 'tru_luong', 'x'); dat('dòng cũ giữ nguyên', not r[0], r); r = s.call('ql1', 'app_stc_gap_undo', 'tl', i, 'x'); dat('dòng cũ huỷ được', r[0], r); s.rb()
@bai
def c4():
    s = S(); a = ca(s, lech=-100000); dong(s, a); tlx = lambda n, e=5: s.call('ql1', 'app_stc_gap_tl', a, 'tien_mat', [dict(employee_id=e, amount=n)], 'x')
    dat('người ngoài ca', not tlx(100000, 1)[0]); dat('quá số', not tlx(100001)[0]); dat('0đ', not tlx(0)[0]); dat('tạo', tlx(60000)[0]); r = s.call('chu', 'app_stc_gap_qc', a, 'tien_mat', 30000, 'x'); dat('quán chịu phần', r[0], r)
    i = s.one("select id from shift_shortfalls where report_id=%s", a); e = lambda n, emp=5, st='tru_luong': s.call('ql1', 'app_ka_edit', i, emp, n, st, 'x')
    dat('sửa quá', not e(1000000)[0]); dat('sửa quá phần quán chịu', not e(71000)[0]); dat('sửa vừa đủ', e(70000)[0]); dat('sửa bớt', e(50000)[0]); dat('sửa 0', not e(0)[0]); dat('sửa âm', not e(-5)[0]); dat('sửa người ngoài ca', not e(50000, 1)[0]); dat('sửa người trong ca', e(50000, 6)[0])
    r = s.call('ql1', 'app_gap_tl', a, 'tien_mat', [dict(employee_id=5, amount=20001)], 'x'); dat('hàm app_gap_tl', not r[0], r); s.rb()
    s = S(); a = ca(s, lech=-100000); s.call('ql1', 'app_ds2_work_ok', a, ['nhan_su', 'ban_giao', 'nhap_hang']); rs = lambda n, e=5: s.call('ql1', 'app_ca_result_set', a, 'tien_mat', 'thieu', n, 'x', [dict(employee_id=e, amount=n)])
    dat('hàm cũ quá', not rs(5000000)[0]); dat('hàm cũ người ngoài', not rs(100000, 1)[0]); r = rs(100000); dat('hàm cũ đúng', r[0], r); s.rb()
    s = S(); a, _ = dung(s, 'tien_mat', 'cho_qc', 100000); r = s.call('ql1', 'app_gap_tl', a, 'tien_mat', [dict(employee_id=5, amount=10000)], 'x'); dat('đề nghị đang chờ: không trừ thêm', not r[0], r); s.rb()
@bai
def c5():
    for cach in CACH:
        s = S(); a, o = dung(s, 'tien_mat', cach); r = s.call('qlt', 'app_ca_reopen', a); dat(f'C5 {cach}', chan(r), r); huy(s, a); r = s.call('qlt', 'app_ca_reopen', a); dat(f'C5 huỷ rồi mở {cach}', r[0], r); s.rb()
@bai
def c13():
    s = S(); ca(s, date='2026-11-10'); a, o = dung(s, 'chuyen_khoan', 'cho_ghep'); mid = s.one("select id from gap_matches where short_report=%s", a); s.flush(); s.cur.execute("set session_replication_role=replica"); s.q("update bank_account_balances set closing=closing+60000 where report_id=%s", a); s.cur.execute("set session_replication_role=origin")
    r = s.call('chu', 'app_stc_gap_approve', 'match', mid, True); dat('số đổi: không duyệt', not r[0] and 'số đã đổi' in r[1].lower() and 'Từ chối' in r[1], r); s.cur.execute('savepoint z'); r = s.call('chu', 'app_stc_gap_approve', 'match', mid, False); dat('từ chối được', r[0], r); s.cur.execute('rollback to savepoint z')
    r = s.call('ql1', 'app_stc_gap_undo', 'match', mid, 'x'); dat('người đề nghị huỷ được', r[0], r); s.rb()
    s = S(); a, o = dung(s, 'tien_mat', 'cho_ghep'); mid = s.one("select id from gap_matches where short_report=%s", a); s.q("insert into fin_month_closes(branch_id,month,closed_by,closed_at) values(1,'2026-11',1,'x')"); r = s.call('chu', 'app_stc_gap_approve', 'match', mid, True); dat('tháng chốt: không duyệt', not r[0] and 'số đã đổi' in r[1].lower(), r); r = s.call('chu', 'app_stc_gap_approve', 'match', mid, False); dat('tháng chốt: từ chối được', r[0], r); s.rb()
    s = S(); a, o = dung(s, 'tien_mat', 'cho_ghep'); mid = s.one("select id from gap_matches where short_report=%s", a); r = s.call('chu', 'app_stc_gap_approve', 'match', mid, True); dat('số đúng: duyệt được', r[0] and tien(s, a)[0] == -100000, r)
    r = s.call('ql1', 'app_stc_gap_match', a, o, 'tien_mat', 10000, 'x'); dat('ghép thêm quá', not r[0], r); s.rb()
    s = S(); a, o = dung(s, 'tien_mat', 'cho_ghep'); r = s.call('ql1', 'app_stc_gap_match', a, o, 'tien_mat', 100000, 'x'); dat('đề nghị ghép trùng', not r[0], r); r = s.call('ql1', 'app_stc_gap_qc', a, 'tien_mat', 100000, 'x'); dat('đề nghị QC khi đang chờ ghép', not r[0], r); s.rb()
@bai
def khoa_luong():
    s = S(); a, _ = dung(s, 'tien_mat', 'tl'); b = ca(s, date='2026-11-21', lech=-50000); dong(s, b); i = s.one("select id from shift_shortfalls where report_id=%s", a)
    s.q("create or replace function public.vn_now() returns timestamp language sql stable set search_path to 'public' as $f$ select '2026-12-07 10:00:00'::timestamp $f$")
    k = lambda r: not r[0] and 'khoá lương' in r[1]
    for ten, r in (('tạo', s.call('ql1', 'app_stc_gap_tl', b, 'tien_mat', [dict(employee_id=5, amount=50000)], 'x')), ('sửa', s.call('ql1', 'app_ka_edit', i, 5, 50000, 'tru_luong', 'x')), ('huỷ', s.call('ql1', 'app_stc_gap_undo', 'tl', i, 'x')), ('xoá', s.call('ql1', 'app_ka_delete', i, 'x')), ('hàm cũ', s.call('ql1', 'app_ka_set_status', i, 'mien', 'x'))): dat('khoá lương: ' + ten, k(r), r)
    r = s.call('nv1', 'app_ka_reply', i, 'em giải trình'); dat('giải trình vẫn được', r[0], r); r = s.call('chu', 'app_stc_gap_qc', b, 'tien_mat', 50000, 'x'); dat('quán chịu vẫn được', r[0], r)
    r = s.call('chu', 'app_luong_mo', '2026-11', 'sửa'); dat('mở khoá', r[0], r); r = s.call('ql1', 'app_stc_gap_undo', 'tl', i, 'x'); dat('mở khoá thì huỷ được', r[0], r); s.rb()
@bai
def bang_cong():
    s = S(); a, _ = dung(s, 'tien_mat', 'tl'); j = s.call('chu', 'app_bang_cong', '2026-11')[1]; x = [r for r in j['rows'] if r['employee_id'] == 5]; am = x[0].get('am') if x else None
    dat('cột trừ âm tiền', x and x[0].get('tru_am') == 100000 and len(am) == 1 and am[0]['report_id'] == a and am[0]['tien'] == 100000 and am[0]['shift'] == 'Sáng' and am[0]['date'] == D, x)
    s.call('ql1', 'app_ka_edit', s.one("select id from shift_shortfalls where report_id=%s", a), 5, 100000, 'mien', 'x'); j = s.call('chu', 'app_bang_cong', '2026-11')[1]; x = [r for r in j['rows'] if r['employee_id'] == 5]; dat('miễn thì hết', x[0].get('tru_am') == 0, x[0].get('tru_am'))
    s.q("insert into employees(code,name,rank,status) values('Z238','Người 238','Cấp 1','Đang làm')"); e = s.one("select id from employees where code='Z238'"); s.q("insert into shift_shortfalls(report_id,item,employee_id,amount,status,created_by,move_mkey) values(%s,'am_tien',%s,15000,'tru_luong',1,'k')", a, e); s.flush()
    j = s.call('chu', 'app_bang_cong', '2026-11')[1]; x = [r for r in j['rows'] if r['employee_id'] == e]; dat('người không làm ca nào vẫn hiện', len(x) == 1 and x[0]['tru_am'] == 15000 and x[0]['hours'] == 0, x)
    for w in ('nv1', 'kt'): r = s.call(w, 'app_bang_cong', '2026-11'); dat(f'quyền xem {w} như cũ', (not r[0]) or 'rows' in r[1])
    s.rb()
@bai
def tu_chot():
    s = S(); s.q("update pc_assign set accounts=array[3]::bigint[] where branch_id=1 and job=1")
    a = ca(s, nv='ql1', lech=-100000, gui=False, fb=False)
    fabi(s, a); g = lambda **k: {'tien_mat': dict(action='chia', expected=-100000, **k)}
    r = s.call('ql1', 'app_ca_submit_unified', a, [], g()); dat('tự chốt: chưa tích ai', not r[0] and 'Tích người' in r[1], r); r = s.call('ql1', 'app_ca_submit_unified', a, [], g(people=[dict(employee_id=1, amount=100000)])); dat('tự chốt: người ngoài', not r[0], r)
    r = s.call('ql1', 'app_ca_submit_unified', a, [], g(people=[dict(employee_id=6, amount=100000)])); dat('tự chốt: đúng người tích', r[0] and tl(s, a) == [(6, 100000)], (r, tl(s, a))); s.rb()
@bai
def cap_bac():
    s = S(); a = ca(s, lech=-100000); dong(s, a); m = s.call('ql1', 'app_stc_month', 1, '2026-11')[1]; x = [i for i in m['items'] if i.get('ca_id') == a and i.get('col') == 'lech'][0]['gap']['people']
    dat('người làm ca có cấp, vai trò, người chốt', all('rank' in p and 'role' in p for p in x) and [p['id'] for p in x if p.get('chot')] == [s.one("select employee_id from accounts where id=5")], x); s.rb()

# --- chạy đua (có lưu) ---
def dua(ten, dung_, f1, f2, kiem):
    s = S(); nen(s); s.q("delete from app_login_tries") if False else None; k = dung_(s); s.con.commit(); out = [None, None]
    x = S(); y = S()
    def one(se, f, i, giu):
        try:
            out[i] = f(se, *k)
            if giu: time.sleep(0.8)
            se.con.commit()
        except Exception as e: se.con.rollback(); out[i] = (False, str(e))
    t1 = threading.Thread(target=one, args=(x, f1, 0, True)); t2 = threading.Thread(target=one, args=(y, f2, 1, False)); t1.start(); time.sleep(0.3); t2.start(); t1.join(); t2.join()
    z = S(); dat('đua ' + ten, kiem(z, out, *k), out); z.rb()
NGAY = iter(range(1, 29))
def mot(s, item='chuyen_khoan', o=False):
    d = f'2026-11-{next(NGAY):02d}'; a = ca(s, date=d, **({'lech': -60000} if item == 'tien_mat' else {'nh': -60000})); dong(s, a); r = [a]
    if o: b = ca(s, date=d, shift='Chiều', nv='nv6', dau=1300000 - (60000 if item == 'tien_mat' else 0), nh=60000); dong(s, b); r.append(b)
    return r
def chay_dua():
    qc = lambda s, a, *_: s.call('ql1', 'app_stc_gap_qc', a, 'chuyen_khoan', 60000, 'x'); t = lambda s, a, *_: s.call('ql1', 'app_stc_gap_tl', a, 'chuyen_khoan', [dict(employee_id=5, amount=60000)], 'x')
    n = lambda z, a: z.one("select (select coalesce(sum(amount),0) from stc_gap_requests where report_id=%s and status='cho_duyet')+(select coalesce(sum(amount),0) from shift_shortfalls where report_id=%s and status<>'huy')+(select coalesce(sum(amount),0) from gap_matches where short_report=%s)+(select coalesce(sum(amount),0) from gap_decisions where report_id=%s)", a, a, a, a)
    gh = lambda s, a, b: s.call('ql1', 'app_stc_gap_match', a, b, 'chuyen_khoan', 60000, 'x')
    dua('QC + QC', mot, qc, qc, lambda z, o, a: n(z, a) == 60000); dua('QC + trừ lương', mot, qc, t, lambda z, o, a: n(z, a) == 60000); dua('trừ lương + trừ lương', mot, t, t, lambda z, o, a: n(z, a) == 60000)
    dua('ghép + ghép', lambda s: mot(s, o=True), gh, gh, lambda z, o, a, b: n(z, a) == 60000); dua('ghép + QC', lambda s: mot(s, o=True), gh, qc, lambda z, o, a, b: n(z, a) == 60000)
    bk = lambda s, a, *_: kt(s, a, 60000)
    for ten, f in (('trừ lương', t), ('QC', qc)):
        dua(f'{ten} rồi kế toán sửa', mot, f, bk, lambda z, o, a: (n(z, a) == 60000) and tien(z, a)[1] == -60000 and o[0][0] and not o[1][0])
        dua(f'kế toán sửa rồi {ten}', mot, bk, f, lambda z, o, a: n(z, a) == 0 and tien(z, a)[1] == 0 and o[0][0] and not o[1][0])
    dua('trừ lương rồi Fabi', mot, t, lambda s, a: up(s, a, 300000, 140000, date='%s/%s/%s' % tuple(reversed(s.one("select work_date from shift_reports where id=%s", a).split('-')))), lambda z, o, a: n(z, a) == 60000 and tien(z, a)[1] == -60000)
    def ma(s): k = mot(s, o=True); r = gh(s, *k); assert r[0], r; return k + [s.one("select id from gap_matches where short_report=%s", k[0])]
    du = lambda s, a, b, m: s.call('chu', 'app_stc_gap_approve', 'match', m, True)
    dua('duyệt ghép + duyệt ghép', ma, du, du, lambda z, o, a, b, m: n(z, a) == 60000); dua('duyệt ghép + kế toán sửa ca dư', ma, du, lambda s, a, b, m: kt(s, b, -60000), lambda z, o, a, b, m: tien(z, b)[1] == 60000 and not o[1][0])
    kae = lambda s, a, *_: s.call('ql1', 'app_ka_edit', s.one("select id from shift_shortfalls where report_id=%s", a), 5, 60000, 'tru_luong', 'x')
    def ms(s): k = mot(s); r = s.call('ql1', 'app_stc_gap_tl', k[0], 'chuyen_khoan', [dict(employee_id=5, amount=30000)], 'x'); assert r[0], r; return k
    dua('sửa phiếu lên 60 + QC 30', ms, kae, lambda s, a: s.call('chu', 'app_stc_gap_qc', a, 'chuyen_khoan', 30000, 'x'), lambda z, o, a: n(z, a) == 60000)
# mở két nối: chạy từng bài (mỗi bài một giao dịch tự hoàn tác)
if __name__ == '__main__':
    s = S(); nen(s); s.con.commit(); s.con.close(); chon = sys.argv[3:]
    for k, f in CO.items():
        if chon and k not in chon: continue
        try: f()
        except Exception as e: import traceback; BAD.append(k); print('  LỖI', k, traceback.format_exc()[-700:])
    if not chon or 'dua' in chon:
        try: chay_dua()
        except Exception as e: import traceback; BAD.append('chạy đua'); print('  LỖI chạy đua', traceback.format_exc()[-700:])
    print(f'ĐẠT {len(OK)} / {len(OK) + len(BAD)}' + (' · HỎNG: ' + '; '.join(BAD) if BAD else '')); sys.exit(1 if BAD else 0)
