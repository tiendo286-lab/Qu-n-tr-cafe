# Bài thử cục bộ tệp 240 (đối soát, Fabi, chuyển khoản — phần 4). CSDL THỬ có seed.sql, đã chạy tới 240. KHÔNG chạy trên máy chủ thật. Mọi ca đều tự hoàn tác.
# Dùng: <pgv>/bin/python kiem_tra/doi_soat_240_cuc_bo.py <thư mục socket> <CSDL thử>. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os, re
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('CACH = [')])
def moi(): s = S(); nen(s); return s
eff = lambda s, rid: (lambda e: tuple(e[k] for k in ('total_revenue', 'pos_cash', 'pos_transfer', 'pos_debt', 'cash_counted')))(s.one("select app__ca_eff(%s)", rid))
st = lambda s, rid: s.one("select app__stc_ds_state(%s)", rid)
miss = lambda s, rid, who='ql1': (s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-%012d' % UID[who]})), s.one("select app__stc_ds_missing(%s)", rid))[1]
rec = lambda s, rid: (s.one("select recon_status from shift_reports where id=%s", rid), s.one("select count(*) from stc_ca_done where report_id=%s", rid))
def g2(ma, mo, dong, tm, ck, dau, **k):
    x = dict(ma_ca=ma, store='CH thử 1', open=f'20/11/2026 {mo}', close=f'20/11/2026 {dong}', dau=dau, cuoi=dau + tm, net=tm + ck, tong=dau + tm, hd=5,
             pay=[dict(name='Tiền mặt', amount=tm), dict(name='Chuyển khoản', amount=ck)], tra_no=[], sua=[], bills=[], items=[], groups=[]); x.update(k); return x
CHI = "select id from fin_categories where kind='chi' and active=1 order by id limit 1"
mk = lambda s, rid: s.q("select mkey from app__tc_moves_x(1,%s,%s) where report_id=%s order by ord", D, D, rid)[0][0]

# ---- 4.1
for tt in ('dt no', 'no dt'):
    s = moi(); rid = ca(s, tm=300000, ck=300000)
    s.q("insert into shift_debts(branch_id,report_id,table_name,amount,kind,created_at,grp) values(1,%s,'Khách thử',50000,'bill',%s,'khach')", rid, D + ' 10:00:00'); s.flush()
    for k in tt.split():
        ok, q = s.call('ql1', 'app_ds2_fix_request', rid, k, {'tm': '300000', 'ck': '150000'} if k == 'dt' else {'val': '50000'}, 'máy ghi sai'); assert ok, q
        r = s.call('chu', 'app_ds2_fix_decide', q, True, None); assert r[0], r
    dat(f'4.1 duyệt theo thứ tự {tt}: tổng 500.000', eff(s, rid)[:4] == (500000, 300000, 150000, 50000), eff(s, rid)); dat(f'4.1 {tt}: ô Doanh thu xanh', st(s, rid)['dt'], st(s, rid))
    dat(f'4.1 {tt}: số trong yêu cầu khớp', st(s, rid)['fix']['dt']['new']['total'] == 500000, st(s, rid)['fix'])
    s.q("update shift_report_recon set data = data || '{\"total_revenue\":450000}' where report_id=%s", rid)
    dat('4.1 tổng không khớp thì ô Doanh thu đỏ', not st(s, rid)['dt'])
    s.q("insert into stc_ca_done(report_id,by_account) values(%s,1)", rid); dat('4.1 ca đã xong giữ như cũ', st(s, rid)['dt']); s.rb()

# ---- 4.2
MV = [dict(kind='tien_mat', amount=-20000, note='mua đá')]
for who in ('chu', 'qlt', 'ql1'):
    s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); dong(s, rid)
    dat(f'4.2 {who}: khoản chưa phân loại thì chặn', 'chưa chọn nhóm' in xong(s, rid)[1])
    r = s.call(who, 'app_tc_check', rid, k, None, True, True); dat(f'4.2 {who}: Không tính thiếu lý do bị chặn', not r[0] and 'lý do' in r[1], r)
    r = s.call(who, 'app_tc_check', rid, k, None, True, True, 'chủ mua đồ nhà'); dat(f'4.2 {who}: Không tính có lý do', r[0], r)
    r = s.call(who, 'app_stc_month', 1, '2026-11'); dat(f'4.2 {who}: Sổ chi có lý do', r[0] and r[1]['khong_tinh'][f'm:{rid}:{k}']['ly_do'] == 'chủ mua đồ nhà', r)
    r = s.call(who, 'app_tc_check', rid, k, None, True, True); dat(f'4.2 {who}: giữ nguyên không bắt lại lý do', r[0] and s.one("select ly_do from fin_move_cats where report_id=%s", rid) == 'chủ mua đồ nhà', r)
    r = xong(s, rid); dat(f'4.2 {who}: Không tính → Hoàn thành được', r[0], r); s.rb()
s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); r = s.call('ql2', 'app_tc_check', rid, k, None, True, True, 'x'); dat('4.2 quản lý không được giao cơ sở này bị chặn', not r[0], r); s.rb()
s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); s.q("insert into fin_move_cats(report_id,mkey,excluded,checked) values(%s,%s,1,1)", rid, k); dong(s, rid); r = xong(s, rid); dat('4.2 khoản Không tính cũ (không lý do) vẫn xong', r[0], r); s.rb()
s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); dong(s, rid); f0 = s.one("select app__fin_calc(1,'2026-11')->'totals'")
r = s.call('ql1', 'app_tc_move_to_ka', rid, k, [{'employee_id': 5, 'amount': 20000}], 'làm vỡ'); dat('4.2 → Trừ lương', r[0], r); r = xong(s, rid); dat('4.2 → Trừ lương thì Hoàn thành được', r[0], r)
f1 = s.one("select app__fin_calc(1,'2026-11')->'totals'"); dat('4.2 Trừ lương không tính chi phí', f0['chi'] - f1['chi'] == 20000, (f0, f1))
r = s.call('chu', 'app_bang_cong', '2026-11'); dat('4.2 hiện ở cột Trừ âm tiền', r[0] and any(x['employee_id'] == 5 and x.get('tru_am') == 20000 for x in r[1]['rows']), [x.get('tru_am') for x in r[1]['rows']] if r[0] else r); s.rb()
s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); dong(s, rid); s.call('ql1', 'app_tc_move_to_ka', rid, k, [{'employee_id': 5, 'amount': 20000}], 'x'); r = s.call('ql1', 'app_tc_move_ka_undo', rid, k); dat('4.2 bỏ chuyển → lại chặn', r[0] and 'chưa chọn nhóm' in xong(s, rid)[1], r); s.rb()
s = moi(); rid = ca(s, moves=MV); k = mk(s, rid); s.q("insert into fin_branch_managers(branch_id,account_id) values(1,1) on conflict do nothing")
r = s.call('chu', 'app_fin_move_set', rid, k, None, True); dat('4.2 Chốt tháng: Không tính thiếu lý do bị chặn', not r[0] and 'lý do' in r[1], r); r = s.call('chu', 'app_fin_move_set', rid, k, None, True, 'lý do B'); dat('4.2 Chốt tháng: có lý do', r[0], r)
r = s.call('chu', 'app_fin_move_set', rid, k, s.one(CHI), False); dat('4.2 chọn nhóm thì bỏ lý do', r[0] and s.one("select ly_do from fin_move_cats where report_id=%s", rid) is None, r); s.rb()

# khoản THU chọn Không tính bằng tay cũng bắt lý do
TH = [dict(kind='tien_mat', amount=20000, note='bán thùng')]
s = moi(); rid = ca(s, moves=TH); k = mk(s, rid); r = s.call('ql1', 'app_tc_check', rid, k, None, True, True); dat('4.2 thu: Không tính thiếu lý do bị chặn', not r[0] and 'lý do' in r[1], r)
r = s.call('ql1', 'app_tc_check', rid, k, None, True, True, 'tiền ngoài'); dat('4.2 thu: có lý do', r[0], r); r = s.call('ql1', 'app_tc_check', rid, k, None, True, False); dat('4.2 bỏ đối soát giữ lý do', r[0] and s.one("select ly_do from fin_move_cats where report_id=%s", rid) == 'tiền ngoài', r)
s.rb()
s = moi(); rid = ca(s, moves=TH); k = mk(s, rid); dong(s, rid); r = xong(s, rid); dat('4.2 thu để mặc định (web tự đặt) vẫn Hoàn thành, không hỏi', r[0], r); s.rb()
s = moi(); rid = ca(s, moves=TH); k = mk(s, rid); s.q("insert into fin_move_cats(report_id,mkey,excluded,checked) values(%s,%s,1,1)", rid, k); r = s.call('ql1', 'app_tc_check', rid, k, None, True, True); dat('4.2 thu: khoản Không tính cũ không bắt lý do', r[0], r); s.rb()
# ---- 4.3 + 4.4
s = moi(); s.q("insert into bank_accounts(id,branch_id,account_no,active) values(911,1,'thu-911',1)"); rid = ca(s, fb=False); sv = lambda *r: s.call('kt', 'app_kt_bank_save_accounts', rid, list(r)); B = lambda a: s.q("select opening,closing,transfers_out,note from bank_account_balances where report_id=%s and account_id=%s", rid, a)
R = lambda a, **k: dict(account_id=a, **k)
sv(R(901, opening=1000000, opening_manual=True, closing=1200000)); r = sv(R(911, closing=0, goc=dict(closing=None))); dat('4.3 gói chỉ có ô vừa sửa không đụng tài khoản khác', r[0] and B(901) == [(1000000, 1200000, 0, None)], (r, B(901)))
s.q("update bank_account_balances set transfers_out=300000 where report_id=%s and account_id=901", rid); r = sv(R(901, note='x', goc=dict(note=''))); dat('4.3 tiền chuyển ra của phiếu chi không bị trả về', r[0] and B(901) == [(1000000, 1200000, 300000, 'x')], (r, B(901)))
r = sv(R(901, closing=1500000, goc=dict(closing=1000))); dat('4.3 số đã khác lúc mở trang → báo', not r[0] and 'Vừa có người sửa số dư đóng ca' in r[1] and B(901)[0][1] == 1200000, r)
r = sv(R(901, closing=1500000, goc=dict(closing=1200000))); dat('4.3 đúng gốc thì ghi', r[0] and B(901)[0] == (1000000, 1500000, 300000, 'x'), B(901)); r = sv(R(901, closing=1500000, goc=dict(closing=1))); dat('4.3 trùng số đang có thì không báo', r[0], r)
r = sv(R(901, opening=1000000, opening_manual=True, closing=1250000, transfers_out=0, note=None)); dat('4.3 gói cũ đầy đủ vẫn nhận', r[0] and B(901) == [(1000000, 1250000, 0, None)], (r, B(901)))
r = s.call('kt', 'app_kt_bank_nhap', rid, 901, 52); dat('4.4 lưu nháp', r[0] and B(901)[0][1] == 1250000, r); r = s.call('kt', 'app_kt_bank_nhap_list', '2026-11-16', '2026-11-22'); dat('4.4 hiện lại nháp', r[0] and [(x['report_id'], x['so']) for x in r[1]] == [(rid, 52)], r)
r = sv(R(901, closing=1260000, goc=dict(closing=1250000))); dat('4.4 ghi thật xong thì hết nháp', r[0] and s.one("select count(*) from kt_bank_nhap") == 0, r)
for w in ('ql1', 'nv1', 'qlt'): dat(f'4.4 {w} không ghi nháp được', not s.call(w, 'app_kt_bank_nhap', rid, 901, 1)[0])
s.rb()
s = moi(); a = ca(s); b = ca(s, shift='Chiều', dau=1300000); n = s.q("select opening from bank_account_balances where report_id=%s", b); s.call('kt', 'app_kt_bank_nhap', a, 901, 5); dat('4.4 nháp không kéo ca sau', s.q("select opening from bank_account_balances where report_id=%s", b) == n); s.rb()

# ---- 4.5
def nhan(**k): s = moi(); r = s.call('kt', 'app_fabi_upload', [dict(g2("K1", "06:45", "13:55", 300000, 200000, 1000000), **k)]); n = s.one("select count(*) from fabi_shifts"); s.rb(); return r[0], r[1], n
P = lambda tm, ck: [dict(name='Tiền mặt', amount=tm), dict(name='Chuyển khoản', amount=ck)]
for ten, k, co in [('thiếu phương thức', dict(pay=[]), 'Phương thức'), ('ô tiền mặt trống', dict(pay=P(None, 200000)), 'Tiền mặt'), ('net trống', dict(net=None), 'Doanh thu'), ('dạng chữ', dict(pay=P('300.000', 200000)), 'không phải số'),
                   ('âm', dict(dau=-5), 'âm'), ('lẻ', dict(net=500000.5), 'lẻ'), ('thiếu ngày', dict(open=''), 'mở ca'), ('ngày 31/02', dict(open='31/02/2026 06:45'), 'mở ca'), ('giờ 1 chữ số', dict(open='20/11/2026 6:45'), 'mở ca'),
                   ('chưa đóng', dict(close='-'), 'đóng ca'), ('tổng khác net', dict(pay=P(300000, 100000)), 'khác Doanh thu'), ('trả nợ lẻ', dict(tra_no=[dict(method='Tiền mặt', amount=5.5)]), 'lẻ'), ('dau trống', dict(dau=None), 'Số dư đầu'), ('cuoi trống', dict(cuoi=None), 'Số dư cuối')]:
    ok, j, n = nhan(ten_file='tep_a.xlsx', **k); dat(f'4.5 từ chối: {ten}', not ok and co in str(j) and 'tep_a.xlsx' in str(j) and n == 0 and ('ca Sáng 20/11' in str(j) or 'không rõ ca' in str(j)), (ok, j, n))
for ten, k in [('bình thường', {}), ('tiền mặt 0', dict(pay=P(0, 500000))), ('hoá đơn huỷ', dict(sua=[dict(id='A', amount=5000)])), ('khách trả nợ', dict(tra_no=[dict(method='Tiền mặt', amount=5000)])), ('không có món', dict(items=[])),
               ('chênh lệch âm', dict(tong=1200000)), ('chênh lệch dương', dict(tong=1400000)), ('không có tờ tiền', dict(tong=None)), ('phương thức khác', dict(pay=P(300000, 100000) + [dict(name='Thẻ', amount=100000)])), ('ca không bán', dict(net=0, pay=[], hd=0)), ('D05 để trống TM/CK', dict(tm=None, ck=None, no=None, pay=[], close=None, cuoi=None)), ('D05 có số', dict(tm=300000, ck=200000, no=0, pay=[]))]:
    ok, j, n = nhan(**k); dat(f'4.5 vẫn nhận: {ten}', ok and n == 1, (ok, j)); 
    if ten == 'không có tờ tiền': dat('4.5 cảnh báo thiếu tờ tiền', ok and j[0]['canh_bao'], j)
s = moi(); rid = ca(s, fb=False); r = s.call('kt', 'app_fabi_upload', [g2('H1', '06:45', '13:55', 1, 1, 1, pay=[], ten_file='hong.xlsx'), g2('T1', '06:45', '13:55', 300000, 200000, 1000000)])
dat('4.5 file khác trong lượt vẫn nhận', r[0] and [x['status'] for x in r[1]] == ['khong_nhan', 'khop'] and 'hong.xlsx' in r[1][0]['error'] and s.one("select count(*) from fabi_shifts") == 1, r); s.rb()
s = moi(); rid = ca(s, date='2026-11-10', fb=False); s.q("insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift,report_id,net,tra_no) values('L','x',1,'2026-11-10','Sáng',%s,500000,'[{\"method\":\"Tiền mặt\",\"amount\":50000.5}]')", rid)
r = s.call('ql1', 'app_stc_month', 1, '2026-11'); dat('kèm: tra_no số lẻ đã lưu không làm hỏng Sổ thu chi', r[0], r); s.rb()

# ---- 4.6
for who in ('chu', 'qlt', 'ql1'):
    s = moi(); rid = ca(s, emps=(5, 6)); ok, q = s.call('ql1', 'app_ds2_fix_request', rid, 'dt', {'tm': '310000', 'ck': '190000'}, 'x'); assert ok, q
    r = xong(s, rid, who); dat(f'4.6 {who}: còn yêu cầu chờ thì không Hoàn thành', not r[0] and 'chờ Chủ duyệt' in r[1], r)
    s.call('chu', 'app_ds2_fix_decide', q, False, 'sai'); r = xong(s, rid, who); dat(f'4.6 {who}: bị từ chối chưa xử lý thì không Hoàn thành', not r[0] and 'từ chối' in r[1], r)
    r = s.call('ql1', 'app_ds2_fix_cancel', q); dat(f'4.6 {who}: Bỏ sửa', r[0], r); r = xong(s, rid, who); dat(f'4.6 {who}: Bỏ sửa rồi Hoàn thành được', r[0], r); s.rb()
for lam, fn, a in [('chu', 'app_ds2_fix_decide', (False, 'x')), ('ql1', 'app_ds2_fix_cancel', ())]:
    s = moi(); rid = ca(s); r = xong(s, rid); assert r[0], r; s.q("insert into stc_fix_requests(report_id,field,old_val,new_val,reason,status,created_by) values(%s,'dt','{}','{\"tm\":310000,\"ck\":190000}','x','cho',3)", rid)
    q = s.one("select max(id) from stc_fix_requests"); e0 = (eff(s, rid), rec(s, rid)); r = s.call('chu', 'app_ds2_fix_decide', q, True, None); dat('4.6 Duyệt ở ca đã Hoàn thành vẫn chặn', not r[0], r)
    r = s.call(lam, fn, q, *a); dat(f'4.6 {lam} gỡ yêu cầu kẹt ở ca đã Hoàn thành, không đổi số', r[0] and e0 == (eff(s, rid), rec(s, rid)), (r, e0)); s.rb()

# ---- 4.7
s = moi(); rid = ca(s, tm=300000, ck=200000, fb=False); U = lambda *r: s.call('kt', 'app_fabi_upload', list(r))
f1 = g2('F1', '06:45', '10:00', 180000, 120000, 1000000, tra_no=[dict(method='Tiền mặt', amount=5000)], items=[dict(name='M1', qty=3, amount=1)], sua=[dict(id='a', amount=1)]); f2 = g2('F2', '10:05', '13:55', 100000, 80000, 1180000, items=[dict(name='M1', qty=4, amount=1)], pay=[dict(name='Tiền mặt', amount=100000), dict(name='Chuyển khoản', amount=80000), dict(name='Nợ', amount=20000)], net=200000)
s.q("insert into fabi_menu(name,grp) values('M1','CÀ PHÊ') on conflict (name) do update set grp='CÀ PHÊ'")
U(f1); e1 = eff(s, rid); r = U(f2); dat('4.7 file thứ hai: chờ chọn, giữ số cũ', r[0] and r[1][0]['status'] == 'cho_chon' and eff(s, rid) == e1, (r, e1, eff(s, rid)))
L = lambda: s.call('kt', 'app_fabi_list', D, D)[1]['files']; dat('4.7 danh sách có cả hai file, đúng số từng file', sorted((x['ma_ca'], x['net'], x['nhom']) for x in L()) == [('F1', 300000, 'tinh'), ('F2', 200000, 'cho')], L())
DT = lambda: s.one("select app__sl_doanh_thu(%s,%s)", D, D)['tong_theo_quan']; dat('4.7 báo cáo chưa cộng file chờ', [x['net'] for x in DT()] == [300000], DT())
for w in ('ql1', 'qlt', 'nv1'): dat(f'4.7 {w} không chọn được', not s.call(w, 'app_fabi_chon', 1, D, 'Sáng', ['F1', 'F2'])[0])
def tong(): return s.q("select ma_ca,net,tm,ck,no,hd,dau,tong,tong-cuoi,cups,jsonb_array_length(tra_no),jsonb_array_length(sua) from fabi_shifts")
r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['F1', 'F2']); dat('4.7 Cộng: mọi số cộng đúng', r[0] and tong() == [('F1', 500000, 280000, 200000, 20000, 10, 1000000, 1280000, 0, 7, 1, 1)], (r, tong()))
dat('4.7 Cộng: bản đối soát theo tổng', eff(s, rid)[:4] == (500000, 280000, 200000, 20000), eff(s, rid)); dat('4.7 Cộng: báo cáo doanh thu 500.000, 1 ca', [x['net'] for x in DT()] == [500000], DT()); t0 = tong()
for x in (f1, f2, f1): r = U(x); dat('4.7 tải lại từng file không cộng đôi', r[0] and tong() == t0 and [x['net'] for x in DT()] == [500000], (r, tong()))
dat('4.7 tiện ích đọc lại đúng số từng file', {x['ma_ca']: (x['net'], x['tm'], x['ck']) for x in L()} == {'F1': (300000, 180000, 120000), 'F2': (200000, 100000, 80000)}, L())
r = U(dict(f2, net=210000, pay=[dict(name='Tiền mặt', amount=110000), dict(name='Chuyển khoản', amount=80000), dict(name='Nợ', amount=20000)], cuoi=1290000, tong=1290000)); dat('4.7 tải lại file sửa số: tổng theo số mới', r[0] and tong()[0][1:3] == (510000, 290000), (r, tong())); U(f2)
s.call('kt', 'app_fabi_menu_set', [dict(name='M1', grp='TRÀ')]); dat('4.7 đổi nhóm món: số cốc vẫn cộng', tong()[0][9] == 7, tong())
r = U(g2('F9', '10:30', '12:30', 1000, 0, 1280000)); dat('4.7 file thứ ba lại hỏi', r[0] and r[1][0]['status'] == 'cho_chon' and tong() == t0, (r, tong()))
r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['F2']); dat('4.7 Thay: chỉ dùng file được chọn', r[0] and [x[:3] for x in tong()] == [('F2', 200000, 100000)] and [x['net'] for x in DT()] == [200000] and eff(s, rid)[0] == 200000, (r, tong()))
r = U(f1); dat('4.7 tải lại file đã bị thay: không đổi số', r[0] and [x[:3] for x in tong()] == [('F2', 200000, 100000)] and r[1][0]['status'] == 'da_thay', (r, tong())); r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['F1']); dat('4.7 chọn lại file cũ', r[0] and [x[:2] for x in tong()] == [('F1', 300000)], (r, tong()))
dat('4.7 chọn file không thuộc ca bị chặn', not s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['ZZ'])[0]); s.rb()
for c, n in (('cong', 500000), ('thay', 200000)):
    s = moi(); rid = ca(s, fb=False); s.call('kt', 'app_fabi_upload', [f1]); r = s.call('kt', 'app_fabi_upload', [dict(f2, chon_ca=c)]); dat(f'4.7 tải kèm lựa chọn {c}', r[0] and eff(s, rid)[0] == n, (r, eff(s, rid))); s.rb()
s = moi(); rid = ca(s, fb=False); s.call('kt', 'app_fabi_upload', [f1, f2]); dat('4.7 hai file trong một lượt: giữ file đầu, file sau chờ', eff(s, rid)[0] == 300000); s.rb()
for who in ('chu', 'qlt', 'ql1'):
    s = moi(); rid = ca(s); r = s.call('kt', 'app_fabi_upload', [g2('X2', '10:00', '13:00', 1000, 0, 1000000)]); r = xong(s, rid, who); dat(f'4.7 {who}: còn file chờ chọn thì không Hoàn thành', not r[0] and 'Kế toán chọn Cộng hay Thay ở File ca Fabi' in r[1], r)
    r = s.call(who, 'app_stc_month', 1, '2026-11'); dat(f'4.7 {who}: trang biết ca còn file chờ', r[0] and r[1]['fabi_cho'] == [rid], r[1]['fabi_cho'] if r[0] else r); s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', [f'F{rid}']); r = xong(s, rid, who); dat(f'4.7 {who}: chọn xong thì Hoàn thành được', r[0], r); s.rb()
s = moi(); rid = ca(s); s.q("insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift,open_at,dau,net,tm,ck,no,tong,report_id) select 'CU2',store_name,branch_id,work_date,shift,work_date||' 08:00',dau,net,tm,ck,no,tong,report_id from fabi_shifts where ma_ca=%s", f'F{rid}'); s.flush(); r = xong(s, rid); dat('4.7 ca nhiều dòng có sẵn không bị chặn', r[0], r); s.rb()
# dữ liệu đang có 2 dòng: giữ nguyên tới khi chọn
s = moi(); rid = ca(s, fb=False)
for m, n in (('O1', 300000), ('O2', 200000)): s.q("insert into fabi_shifts(ma_ca,store_name,branch_id,work_date,shift,open_at,close_at,dau,cuoi,net,tm,ck,no,tong,hd,report_id) values(%s,'CH thử 1',1,%s,'Sáng',%s,%s,1000000,1000000+%s,%s,%s,0,0,1000000+%s,1,%s)", m, D, f'{D} 0{6 if m == "O1" else 9}:00', f'{D} 13:00', n, n, n, n, rid)
v0 = (DT(), s.q("select ma_ca,net from fabi_shifts order by 1")); o2 = g2('O2', '09:00', '13:00', 200000, 0, 1000000); r = U(o2); dat('4.7 ca 2 dòng có sẵn, tải lại: vẫn 2 dòng, báo cáo như cũ', r[0] and (DT(), s.q("select ma_ca,net from fabi_shifts order by 1")) == v0, (r, DT()))
r = U(g2('O3', '10:30', '12:00', 5000, 0, 1000000)); dat('4.7 thêm file thứ ba: chờ, hai dòng cũ giữ nguyên', r[0] and r[1][0]['status'] == 'cho_chon' and (DT(), s.q("select ma_ca,net from fabi_shifts order by 1")) == v0, r); r = U(o2); dat('4.7 vẫn giữ sau khi tải lại', r[0] and DT() == v0[0], (r, DT()))
r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['O1', 'O2']); dat('4.7 chọn Cộng ca có sẵn', r[0] and s.q("select ma_ca,net from fabi_shifts") == [('O1', 500000)], (r, s.q("select ma_ca,net from fabi_shifts"))); s.rb()
# mở 0h–5h
s = moi(); rid = ca(s, fb=False); toi = ca(s, date='2026-11-19', shift='Tối', fb=False); U(g2('S1', '06:45', '13:55', 300000, 200000, 1000000)); r = U(g2('DEM', '00:20', '00:40', 50000, 0, 1000000)); dat('4.7 file 0h trùng ca Sáng: hỏi', r[0] and r[1][0]['status'] == 'cho_chon', r)
r = s.call('kt', 'app_fabi_doi_ca', 'DEM'); dat('4.7 chuyển file 0h về ca Tối hôm trước', r[0] and s.q("select ma_ca,work_date,shift,net from fabi_shifts order by 1") == [('DEM', '2026-11-19', 'Tối', 50000), ('S1', D, 'Sáng', 500000)], (r, s.q("select ma_ca,work_date,shift,net from fabi_shifts order by 1")))
r = U(g2('DEM', '00:20', '00:40', 50000, 0, 1000000)); dat('4.7 tải lại file 0h: vẫn ở ca Tối', r[0] and s.one("select shift from fabi_shifts where ma_ca='DEM'") == 'Tối', r); r = U(g2('T9', '18:00', '22:00', 300000, 200000, 1000000, open='19/11/2026 18:00', close='19/11/2026 22:00')); dat('4.7 file ca Tối tải sau: hỏi Cộng / Thay', r[0] and r[1][0]['status'] == 'cho_chon', r); s.rb()
s = moi(); rid = ca(s, fb=False); U(g2('DEM', '00:20', '00:40', 50000, 0, 1000000)); r = U(g2('S1', '06:45', '13:55', 300000, 200000, 1000000)); r = s.call('kt', 'app_fabi_doi_ca', 'DEM'); dat('4.7 file 0h tải trước rồi chuyển: ca Sáng lấy file đúng', r[0] and eff(s, rid)[0] == 500000 and s.one("select count(*) from fabi_shifts") == 2, (r, eff(s, rid))); r = s.call('kt', 'app_fabi_doi_ca', 'S1'); dat('4.7 file mở ban ngày không chuyển được', not r[0], r); s.rb()
# luật Phần 2: ca đã xử lý lệch thì không đổi số
s = moi(); rid = ca(s, lech=-100000); dong(s, rid); r = s.call('ql1', 'app_stc_gap_tl', rid, 'tien_mat', [dict(employee_id=5, amount=100000)], 'x'); assert r[0], r; t0 = tien(s, rid); U(g2('N2', '10:00', '13:00', 90000, 0, 1000000)); r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['N2']); dat('4.7 ca đã xử lý lệch: không đổi file làm đổi số lệch', not r[0] and tien(s, rid) == t0, r); s.rb()
# tháng đã chốt
s = moi(); rid = ca(s, fb=False); U(f1); U(f2); s.q("insert into fin_month_closes(branch_id,month,closed_by) values(1,'2026-11',1)"); r = s.call('kt', 'app_fabi_chon', 1, D, 'Sáng', ['F2']); dat('4.7 tháng đã chốt: không chọn được', not r[0] and 'CHỐT' in r[1], r)
r = s.call('kt', 'app_fabi_menu_set', [dict(name='M1', grp='CÀ PHÊ')]); dat('kèm: gán nhóm món không bị tháng đã chốt chặn', r[0], r); s.rb()
s = moi(); rid = ca(s); r = xong(s, rid); assert r[0], r; dat('4.7 ca đã Hoàn thành: file thứ hai chờ, ca giữ nguyên', U(g2('X2', '10:00', '13:00', 1000, 0, 1000000))[0] and rec(s, rid)[1] == 1, rec(s, rid)); s.rb()
# ---- kèm: ngày bắt đầu tài khoản
s = moi(); rid = ca(s); kt_ = lambda: s.one("select app__ca_kt_state(%s)->>'ready'", rid); a0 = kt_(); r = s.call('kt', 'app_kt_account_save', None, 1, 'BIDV', '99990000', None, None, True); dat('kèm: thêm tài khoản, ca cũ không thành thiếu', r[0] and a0 == kt_() == 'true', (r, a0, kt_()))
dat('kèm: danh sách ô của ca cũ không có tài khoản mới', s.one("select app__kt_bank_sum(r)->>'account_count' from shift_reports r where id=%s", rid) == '1'); r = s.call('kt', 'app_kt_account_save', r[1], 1, 'BIDV', '99990000', None, None, True, '2026-11-01'); dat('kèm: đặt lại ngày bắt đầu thì ca đó phải nhập', r[0] and kt_() == 'false', (r, kt_())); s.rb()
print(f'ĐẠT {len(OK)}/{len(OK) + len(BAD)}'); [print('HỎNG:', b) for b in BAD]; sys.exit(1 if BAD else 0)
