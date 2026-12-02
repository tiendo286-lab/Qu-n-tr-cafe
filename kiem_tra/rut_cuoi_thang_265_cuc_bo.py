# Bài thử cục bộ tệp 265 + 266 + 267 (rút tiền cuối tháng trong Chốt tháng; tháng đã chốt không ghi lùi được). CSDL THỬ có seed.sql, đã chạy tới 265. KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/rut_cuoi_thang_265_cuc_bo.py <thư mục socket> <CSDL thử>. Mỗi ý tự hoàn tác. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('def huy(s, a')])
M11 = '2026-11'; C11 = '2026-11-30'
def moi(): s = S(); nen(s); return s
ton = lambda s, pm='tien_mat', d=C11: s.one("select app__fund_balance(1,%s,%s)", pm, d)
def chu(s, q, *a):
    s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-000000000001', 'role': 'authenticated'})); return s.one(q, *a)
rutj = lambda s, m=M11: chu(s, "select app_fin_month(1,%s)", m)['rut']
stc = lambda s, m=M11: chu(s, "select app_stc_month(1,%s)", m)
def rut(s, pm, amt, who='ql1', d=C11, pid=None): return s.call(who, 'app_fund_withdraw_save', pid, dict(branch_id=1, method=pm, kind='cuoi_thang', wdate=d, amount=amt, note=''))
def nhan(s, m=M11):
    for (i,) in s.q("select id from fund_withdrawals where branch_id=1 and kind='cuoi_thang' and left(wdate,7)=%s and status<>'da_nhan'", m): r = s.call('chu', 'app_fund_withdraw_confirm', i); assert r[0], r
def san(s, rid, m=M11):   # dọn mọi chốt chặn khác của Chốt tháng
    s.q("update shift_reports set recon_status='hoan_thanh' where id=%s", rid); s.q("update fin_move_cats set checked=1 where report_id=%s", rid); s.q("delete from shift_shortfalls")
    t = s.one("select app__fin_chan(1,%s)", m)['thieu_phieu']; r = s.call('chu', 'app_fin_thieu_ghi', 1, t, 'nghi', None); assert r[0], r
    r = s.call('chu', 'app_fin_kho_ok', 1, m, True); assert r[0], r   # tệp 267
close = lambda s, lech=None, who='chu', m=M11: s.call(who, 'app_fin_close', 1, m, None, lech)
bao = lambda r, t: not r[0] and t in str(r[1])
L = lambda pm, qc=0, rs='đếm lại vẫn thiếu', people=(): dict(method=pm, quan_chiu=qc, reason=rs, people=[dict(employee_id=e, amount=a) for e, a in people])
def stc_ton(d, pm):
    return d['opening'][pm] + sum((x['amount'] if x['book'] == 'thu' else -x['amount']) for x in d['items'] if x['pm'] == pm and not x.get('void'))

# ================= 1. Sổ quỹ: thiếu, ghi bổ sung, một loại tiền
s = moi(); rid = ca(s)   # ca 20/11: tiền mặt 300.000, chuyển khoản 200.000
dat('1 trước khi rút: tồn như cũ', (ton(s), ton(s, 'chuyen_khoan')) == (300000, 200000), (ton(s), ton(s, 'chuyen_khoan')))
j = rutj(s); dat('1 chưa có phiếu: theo sổ = tồn, chưa có lệch', j['tm']['book'] == 300000 and j['tm']['gap'] is None and j['tm']['slip'] is None and j['ck']['book'] == 200000 and j['ready'], j)
r = rut(s, 'tien_mat', 250000, d='2026-11-29'); dat('1 phiếu cuối tháng phải ghi ngày cuối tháng', bao(r, 'ngày cuối tháng (30/11/2026)'), r)
r = rut(s, 'tien_mat', 250000, d='2026-12-31'); dat('1 tháng chưa hết thì chưa rút cuối tháng', not r[0], r)
r = rut(s, 'tien_mat', 250000); dat('1 quản lý nhập số thực tế', r[0], r); w1 = r[1]
r = rut(s, 'tien_mat', 10000); dat('1 mỗi tháng một phiếu mỗi loại tiền', bao(r, 'đã có phiếu rút cuối tháng tiền mặt'), r)
j = rutj(s); dat('1 thiếu 50.000', (j['tm']['book'], j['tm']['actual'], j['tm']['gap'], j['tm']['slip']['status']) == (300000, 250000, 50000, 'cho_nhan'), j['tm'])
dat('1 quỹ tiền mặt cuối tháng về 0, đầu tháng sau 0', (ton(s), ton(s, 'tien_mat', '2026-12-01')) == (0, 0), (ton(s), ton(s, 'tien_mat', '2026-12-01')))
dat('1 tài khoản chưa nhập: không có lệch, tồn giữ nguyên', j['ck']['gap'] is None and ton(s, 'chuyen_khoan', '2026-12-01') == 200000, j['ck'])
d = stc(s); lt = [x for x in d['items'] if x['src'] == 'lech_thang']
dat('1 Sổ thu chi có đúng một dòng lệch', len(lt) == 1 and (lt[0]['id'], lt[0]['book'], lt[0]['pm'], lt[0]['amount'], lt[0]['date']) == ('lt:2026-11:tm', 'chi', 'tm', 50000, C11), lt)
dat('1 Sổ thu chi và sổ quỹ cùng tồn', (stc_ton(d, 'tm'), stc_ton(d, 'ck')) == (0, 200000), (stc_ton(d, 'tm'), stc_ton(d, 'ck')))
d12 = stc(s, '2026-12'); dat('1 Sổ thu chi tháng 12 mở đầu tiền mặt 0', d12['opening']['tm'] == 0 and d12['opening']['ck'] == 200000, d12['opening'])
r = s.call('ql1', 'app_fin_entry_save', None, dict(branch_id=1, entry_date='2026-11-25', kind='chi', category_id=8, amount=20000, note='ghi bổ sung', pay_method='tien_mat')); assert r[0], r
j = rutj(s); dat('1 ghi bổ sung sau khi rút: theo sổ và lệch tự đổi', (j['tm']['book'], j['tm']['gap'], ton(s)) == (280000, 30000, 0), j['tm'])
r = rut(s, 'tien_mat', 280000, pid=w1); j = rutj(s); dat('1 sửa phiếu cho khớp: hết lệch, hết dòng', r[0] and j['tm']['gap'] == 0 and not [x for x in stc(s)['items'] if x['src'] == 'lech_thang'] and ton(s) == 0, (r, j['tm']))
r = rut(s, 'chuyen_khoan', 0); j = rutj(s); dat('1 tài khoản nhập 0 được, thành thiếu 200.000', r[0] and (j['ck']['actual'], j['ck']['gap']) == (0, 200000) and ton(s, 'chuyen_khoan') == 0, (r, j['ck']))
r = rut(s, 'chuyen_khoan', 230000, pid=r[1]); j = rutj(s); d = stc(s); lt = [x for x in d['items'] if x['src'] == 'lech_thang']
dat('1 thừa 30.000: dòng lệch là thu', j['ck']['gap'] == -30000 and len(lt) == 1 and (lt[0]['book'], lt[0]['pm'], lt[0]['amount']) == ('thu', 'ck', 30000) and stc_ton(d, 'ck') == 0, (j['ck'], lt))
r = s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', kind='giua_thang', wdate='2026-11-22', amount=0, note='')); dat('1 phiếu giữa tháng vẫn phải lớn hơn 0', bao(r, 'lớn hơn 0'), r)
s.rb()

# ================= 2. Hai tháng liên tiếp không cộng dồn
s = moi(); ca(s); rut(s, 'tien_mat', 250000)   # lương tháng 11 tự khoá sau 05/12 nên dựng ca tháng 11 trước khi đổi giờ
s.q("create or replace function public.vn_now() returns timestamp language sql stable set search_path to 'public' as $f$ select '2027-01-02 10:00:00'::timestamp $f$")
ca(s, date='2026-12-10', tm=400000, ck=0); r = rut(s, 'tien_mat', 390000, d='2026-12-31'); j11 = rutj(s); j12 = rutj(s, '2026-12')
dat('2 tháng 11 thiếu 50.000, tháng 12 thiếu 10.000', r[0] and j11['tm']['gap'] == 50000 and (j12['tm']['book'], j12['tm']['gap']) == (400000, 10000), (r, j11['tm'], j12['tm']))
dat('2 cả hai cuối tháng đều về 0', (ton(s), ton(s, 'tien_mat', '2026-12-31'), ton(s, 'tien_mat', '2027-01-01')) == (0, 0, 0))
s.rb()

# ================= 3. Chốt tháng
s = moi(); rid = ca(s); san(s, rid)
r = close(s); dat('3 chưa nhập số rút: chặn', bao(r, 'Chưa nhập số rút cuối tháng của tiền mặt'), r)
rut(s, 'tien_mat', 250000); r = close(s); dat('3 phiếu chờ Chủ nhận: chặn', bao(r, 'chờ Chủ xác nhận'), r)
nhan(s); r = close(s, [L('tien_mat', 50000)]); dat('3 mới nhập một loại tiền: chặn', bao(r, 'Chưa nhập số rút cuối tháng của tài khoản'), r)
r = rut(s, 'chuyen_khoan', 230000); assert r[0], r; nhan(s)
for who in ('qlt', 'ql1', 'kt', 'nv1'): r = close(s, [L('tien_mat', 50000), L('chuyen_khoan')], who); dat(f'3 {who} không chốt được', not r[0] and ('Chỉ Chủ' in r[1] or 'không được' in r[1]), r)
r = close(s); dat('3 còn lệch chưa chọn ai chịu: chặn', bao(r, 'chọn Quán chịu hay Quản lý chịu'), r)
r = close(s, [L('tien_mat', 40000), L('chuyen_khoan')]); dat('3 tổng không bằng số thiếu: chặn', bao(r, 'phải bằng đúng số thiếu'), r)
r = close(s, [L('tien_mat', 0, people=[(5, 50000)]), L('chuyen_khoan')]); dat('3 người chịu không phải quản lý: chặn', bao(r, 'Quản lý / Quản lý tổng'), r)
r = close(s, [L('tien_mat', 0, people=[(3, 50000), (3, 0)]), L('chuyen_khoan')]); dat('3 số tiền người chịu bằng 0: chặn', bao(r, 'lớn hơn 0'), r)
r = close(s, [L('tien_mat', 50000, rs=' '), L('chuyen_khoan')]); dat('3 thiếu lý do: chặn', bao(r, 'Ghi lý do thiếu quỹ tiền mặt'), r)
r = close(s, [L('tien_mat', 20000, people=[(3, 30000)]), L('chuyen_khoan', people=[(3, 30000)])]); dat('3 thừa mà chọn người chịu: chặn', bao(r, 'thừa tiền thì không chọn Quản lý chịu'), r)
l0 = s.one("select app__fin_full(1,%s)", M11)['totals']['profit']
r = close(s, [L('tien_mat', 20000, people=[(3, 30000)]), L('chuyen_khoan', rs='khách chuyển nhầm')]); dat('3 Chủ chốt được: quản lý chịu 30.000, quán chịu 20.000, thừa 30.000', r[0], r)
g = s.q("select method, book, actual, gap, quan_chiu from fin_month_gaps where branch_id=1 and month=%s order by method desc", M11)
dat('3 lưu cứng hai dòng lệch', g == [('tien_mat', 300000, 250000, 50000, 20000), ('chuyen_khoan', 200000, 230000, -30000, -30000)], g)
sf = s.q("select employee_id, amount, status, item, report_id from shift_shortfalls"); dat('3 một khoản trừ lương cho quản lý, gắn ca của tháng', sf == [(3, 30000, 'tru_luong', 'quy_thang', rid)], sf)
f = s.one("select app__fin_full(1,%s)", M11); cat = {c['name']: c['amount'] for c in f['by_cat']}
dat('3 quán chịu vào chi phí, thừa vào thu khác, quản lý chịu không vào chi phí', cat.get('Lệch quỹ cuối tháng') == 20000 and cat.get('Thu khác') == 30000 and f['totals']['profit'] == l0 - 20000 + 30000, (cat, f['totals']['profit'], l0))
dat('3 chốt xong quỹ vẫn 0, tháng sau mở đầu 0', (ton(s), ton(s, 'chuyen_khoan'), ton(s, 'tien_mat', '2026-12-01'), ton(s, 'chuyen_khoan', '2026-12-01')) == (0, 0, 0, 0))
j = rutj(s); dat('3 trang Chốt tháng đọc lại cách xử lý', len(j['xu_ly']) == 2 and j['xu_ly'][0]['people'][0]['amount'] == 30000 and j['tm']['gap'] == 50000, j['xu_ly'])
r = rut(s, 'tien_mat', 1, pid=None, d=C11); dat('3 tháng đã chốt: không ghi thêm phiếu rút', not r[0], r)
r = s.call('ql1', 'app_fin_reopen', 1, M11, 'thử'); dat('3 quản lý không mở lại được', bao(r, 'Chỉ Chủ'), r)
r = s.call('chu', 'app_fin_reopen', 1, M11, 'ghi sai'); n = (s.one("select count(*) from fin_month_gaps"), s.one("select count(*) from fin_month_gap_people"), s.one("select count(*) from shift_shortfalls"), s.one("select count(*) from fin_entries where note like '%%cuối tháng%%'"))
dat('3 mở lại: gỡ sạch cách xử lý', r[0] and n == (0, 0, 0, 0), (r, n)); dat('3 mở lại: lệch tính lại từ sổ, quỹ vẫn 0', rutj(s)['tm']['gap'] == 50000 and ton(s) == 0)
r = close(s, [L('tien_mat', 50000), L('chuyen_khoan', rs='khách chuyển nhầm')]); dat('3 chốt lại: quán chịu hết', r[0] and s.one("select count(*) from shift_shortfalls") == 0, r)
s.rb()

# ================= 4. Khớp cả hai: chốt không cần chọn gì
s = moi(); rid = ca(s); san(s, rid); r = rut(s, 'tien_mat', 300000); assert r[0], r; r = rut(s, 'chuyen_khoan', 200000); assert r[0], r; nhan(s)
r = close(s); dat('4 khớp: chốt thẳng', r[0], r); g = s.q("select gap, quan_chiu from fin_month_gaps"); dat('4 lưu lệch 0', g == [(0, 0), (0, 0)], g)
s.rb()

# ================= 5. Khoản nghi ghi trùng
s = moi(); rid = ca(s, moves=[dict(kind='tien_mat', amount=-70000, note='tt đơn hàng')])
s.q("insert into debt_people(branch_id,name,grp) values(1,'Kho thử','kho'),(1,'Người khác','khac')")
r = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='Kho thử', grp='kho', kind='muon', amount=70000, date=D, fund_out=True)); assert r[0], r
r2 = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='Người khác', grp='khac', kind='muon', amount=33000, date=D, fund_out=True)); assert r2[0], r2
w = sorted((x['who'], x['amount']) for x in stc(s)['items'] if x['col'] == 'no'); dat('5 dòng nợ trong Sổ thu chi có tên người nợ', w == [('Kho thử', 70000), ('Người khác', 33000)], w)
j = rutj(s); dat('5 báo đúng một cặp nghi trùng', len(j['dups']) == 1 and (j['dups'][0]['amount'], j['dups'][0]['no'], j['dups'][0]['chi']) == (70000, 'Kho thử', 'tt đơn hàng'), j['dups'])
s.rb()
# ================= 6. Tệp 266: tháng đã chốt không ghi lùi được
s = moi(); rid = ca(s); s.q("insert into debt_people(branch_id,name,grp) values(1,'Người khác','khac')")
r = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='Người khác', grp='khac', kind='muon', amount=40000, date='2026-11-21', fund_out=True)); assert r[0], r; no = r[1]
san(s, rid); r = rut(s, 'tien_mat', 260000); assert r[0], r; r = rut(s, 'chuyen_khoan', 200000); assert r[0], r; nhan(s)
r = close(s); dat('6 chốt tháng (khớp sau khi trừ khoản nợ 40.000)', r[0], r)
def tho(sql, *a):   # ghi thẳng vào bảng (hàm cũ của Sổ quỹ không còn gọi được từ web): chốt chặn nằm ở bảng nên đường nào cũng bị chặn
    s.cur.execute('savepoint k')
    try: s.q(sql, *a); s.flush(); s.cur.execute('release savepoint k'); return True, None
    except psycopg2.Error as e: s.cur.execute('rollback to savepoint k'); return False, str(e)
lc = lambda d: tho("insert into fund_transfers(branch_id,tdate,direction,amount,note,created_by) values(1,%s,'tm_tk',10000,'thử',3)", d)
r = lc('2026-11-15'); dat('6 luân chuyển lùi ngày vào tháng đã chốt: chặn', bao(r, 'đã CHỐT'), r)
r = lc('2026-12-01'); dat('6 luân chuyển ngày tháng sau: được', r[0], r)
r = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='Người khác', grp='khac', kind='muon', amount=15000, date='2026-11-22', fund_out=True)); dat('6 ghi nợ lùi ngày (tiền đưa từ quỹ): chặn', bao(r, 'đã CHỐT'), r)
r = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='Người khác', grp='khac', kind='muon', amount=15000, date='2026-12-01', fund_out=True)); dat('6 ghi nợ ngày tháng sau: được', r[0], r)
r = s.call('ql1', 'app_cn_debt_collect', no, '2026-11-25', 'tien_mat', 40000, ''); dat('6 thu nợ lùi ngày vào tháng đã chốt: chặn', bao(r, 'đã CHỐT'), r)
r = s.call('ql1', 'app_cn_debt_collect', no, '2026-12-01', 'tien_mat', 25000, ''); dat('6 hôm nay thu một phần khoản nợ của tháng đã chốt: được', r[0], r)
dat('6 quỹ tháng đã chốt vẫn 0, tháng sau có đúng các khoản mới', (ton(s), ton(s, 'tien_mat', '2026-12-01')) == (0, -10000 - 15000 + 25000), (ton(s), ton(s, 'tien_mat', '2026-12-01')))
r = tho("insert into fund_openings(branch_id,method,amount,note,updated_by) values(1,'tien_mat',5000,'thử',1) on conflict (branch_id,method) do update set amount=5000"); dat('6 đổi tồn đầu khi đã có tháng chốt: chặn', bao(r, 'đã có tháng CHỐT'), r)
r = tho("update bank_account_balances set closing = closing + 1000 where report_id=%s", rid); dat('6 sửa số ngân hàng của ca tháng đã chốt: chặn', bao(r, 'đã CHỐT'), r)
r = tho("update bank_account_balances set note = 'ghi chú' where report_id=%s", rid); dat('6 sửa ghi chú (không đổi tiền) của ca tháng đã chốt: được', r[0], r)
r = s.call('chu', 'app_fin_reopen', 1, M11, 'cần ghi bổ sung'); assert r[0], r
r = lc('2026-11-15'); dat('6 mở lại tháng rồi thì ghi được', r[0], r)
s.rb()
# ================= 7. Tệp 267: xác nhận tiền kho tổng + khoản anh trả ngoài của một quán
s = moi(); rid = ca(s); san(s, rid); r = rut(s, 'tien_mat', 300000); assert r[0], r; r = rut(s, 'chuyen_khoan', 200000); assert r[0], r; nhan(s)
s.q("delete from fin_kho_ok"); r = close(s); dat('7 chưa xác nhận tiền kho tổng: chặn', bao(r, 'Chưa xác nhận tiền nguyên liệu kho tổng'), r)
for who in ('qlt', 'ql1'): r = s.call(who, 'app_fin_kho_ok', 1, M11, True); dat(f'7 {who} không xác nhận được', not r[0] and ('Chỉ Chủ' in r[1] or 'không được' in r[1]), r)
r = s.call('chu', 'app_fin_kho_ok', 1, M11, True); k = chu(s, "select app_fin_month(1,%s)", M11)['kho_ok']; dat('7 Chủ xác nhận (chưa có phiếu xuất: 0)', r[0] and k['total'] == 0 and k['khop'], (r, k))
s.q("insert into delivery_invoices(branch_id, work_date, doc_no, total) values(1,'2026-11-18','XNB-THU-1',120000)")
k = chu(s, "select app_fin_month(1,%s)", M11)['kho_ok']; r = close(s); dat('7 có phiếu xuất mới sau khi xác nhận: hết khớp, chặn chốt', k['khop'] is False and bao(r, 'đang là 120.000'), (k, r))
r = s.call('chu', 'app_fin_kho_ok', 1, M11, False); dat('7 bỏ xác nhận', r[0] and chu(s, "select app_fin_month(1,%s)", M11)['kho_ok'] is None, r)
X = lambda **k: s.call(k.pop('who', 'chu'), 'app_ext_entry_save', None, {**dict(entry_date='2026-11-30', kind='chi', category_id=3, note='tiền nhà tháng 11', amount=900000, pay_method='chuyen_khoan', alloc_mode='mot', alloc_branch=1, manual={}), **k})
r = X(who='ql1'); dat('7 quản lý không ghi được khoản trả ngoài', bao(r, 'Chỉ Chủ'), r)
t0 = (ton(s), ton(s, 'chuyen_khoan')); l0 = s.one("select app__fin_full(1,%s)", M11)['totals']['profit']
s.q("insert into fin_month_closes(branch_id,month,closed_by,snapshot) values(2,%s,1,'{}')", M11)   # quán khác đã chốt tháng
r = X(); f = s.one("select app__fin_full(1,%s)", M11); dat('7 quán khác đã chốt: vẫn thêm được tiền nhà cho quán chưa chốt', r[0] and f['totals']['chi_ngoai'] == 900000 and f['totals']['profit'] == l0 - 900000, (r, f['totals']))
dat('7 khoản trả ngoài không đổi quỹ quán', (ton(s), ton(s, 'chuyen_khoan')) == t0, (ton(s), ton(s, 'chuyen_khoan'), t0)); xid = r[1]
r = X(alloc_branch=2); dat('7 thêm cho quán đã chốt: chặn', bao(r, 'đã có cơ sở chốt'), r)
r = X(alloc_mode='deu', alloc_branch=None); dat('7 khoản chia nhiều quán khi đã có quán chốt: chặn như cũ', bao(r, 'đã có cơ sở chốt'), r)
r = s.call('chu', 'app_ext_entry_save', xid, dict(entry_date='2026-11-30', kind='chi', category_id=3, note='tiền nhà tháng 11', amount=950000, pay_method='chuyen_khoan', alloc_mode='mot', alloc_branch=1, manual={}))
dat('7 sửa khoản một quán', r[0] and s.one("select app__fin_full(1,%s)", M11)['totals']['chi_ngoai'] == 950000, r)
r = s.call('chu', 'app_fin_kho_ok', 1, M11, True); r = close(s); dat('7 xác nhận lại rồi chốt được', r[0], r)
r = s.call('chu', 'app_ext_entry_delete', xid, 'thử'); dat('7 quán đã chốt: không xoá được khoản trả ngoài của quán đó', bao(r, 'đã có cơ sở chốt'), r)
s.rb()
print(f'{len(OK)} ĐẠT, {len(BAD)} HỎNG'); sys.exit(1 if BAD else 0)
