# Bài thử cục bộ tệp 282 (Chốt tháng một trang). CSDL THỬ có seed.sql, đã chạy tới 282 — KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/chot_thang_282_cuc_bo.py <thư mục socket> <CSDL thử>. Mọi thứ chạy trong giao dịch rồi hoàn tác. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('def huy(s, a')])
M11 = '2026-11'
def moi(): s = S(); nen(s); return s
bao = lambda r, *chu: (not r[0]) and all(c in str(r[1]) for c in chu)
M = lambda amt, note, kind='tien_mat': dict(kind=kind, amount=amt, note=note)
done = lambda s, rid: s.one("select count(*) from stc_ca_done where report_id=%s", rid) == 1
def hoan_thanh(s, rid):   # chọn nhóm cho các khoản CHI của ca (Hoàn thành bắt buộc) rồi Hoàn thành đối soát; khoản thu để nguyên
    c = s.one("select id from fin_categories where kind='chi' and coalesce(active,1)=1 and name !~* 'kho tổng' order by id limit 1")
    for (mk,) in s.q("select m.mkey from app__tc_moves_x(1,'2026-11-01','2026-11-30') m left join fin_move_cats fc on fc.report_id=m.report_id and fc.mkey=m.mkey where m.report_id=%s and m.amount<0 and coalesce(m.auto,'')='' and fc.report_id is null", rid):
        r = s.call('ql1', 'app_tc_check', rid, mk, c, False, True, None); assert r[0], r
    r = xong(s, rid); assert r[0], r; assert done(s, rid)
def dk(s, k, who='chu'):
    ok, j = s.call(who, 'app_fin_tien_xem', 1, M11); assert ok, j
    return next(x for x in j['dk']['items'] if x['k'] == k), j
cat = lambda s, kind='chi': s.one("select id from fin_categories where kind=%s and coalesce(active,1)=1 and name !~* 'kho tổng' order by id limit 1", kind)
lai = lambda s: s.one("select app__fin_full(1,%s)", M11)['totals']
ton = lambda s, pm='tien_mat': s.one("select app__fund_balance(1,%s,'2026-11-30')", pm)

# ===== 1. L3: việc "Xếp hạng mục" liệt kê khoản TRONG CA chưa xếp =====
s = moi(); a = ca(s, moves=[M(-20000, 'Mua đá'), M(200000, 'Khách đền')]); hoan_thanh(s, a)
x, _ = dk(s, 'xep'); ds = [i for i in x['list'] if i.get('report_id') == a]
dat('1 xep: đếm 1 khoản thu chưa xếp (chặn Chốt tiền)', x['n'] == 1 and not x['ok'], x)
dat('1 xep: liệt kê đúng khoản thu trong ca, có ca + nội dung + số', len(ds) == 1 and ds[0]['note'] == 'Khách đền' and ds[0]['amount'] == 200000 and ds[0]['shift'] == 'Sáng' and ds[0]['mkey'], ds)
m0 = next(m for m in s.one("select app__fin_full(1,%s)", M11)['moves'] if m['note'] == 'Khách đền')
dat('1 khoản thu chưa xếp: máy chủ vẫn để "chưa tính" và đánh dấu chưa ai chọn (set = false)', m0['excluded'] is True and m0['set'] is False, m0)
mk = next(i['mkey'] for i in ds if i['note'] == 'Khách đền')
r = s.call('chu', 'app_tc_check', a, mk, cat(s, 'thu'), False, True, None); assert r[0], r
x, _ = dk(s, 'xep'); dat('1 xep: chọn mục xong thì hết việc', x['n'] == 0 and x['ok'] and not x['list'], x)
s.rb()

# ===== 2. L15: thêm khoản vào ca đã Hoàn thành → ca tự mở lại; sửa / xoá giữ Hoàn thành =====
s = moi(); a = ca(s, moves=[M(-20000, 'Mua đá')]); hoan_thanh(s, a); b = ca(s, shift='Chiều', dau=s.one('select cash_counted from shift_reports where id=%s', a), moves=[M(-30000, 'Mua ống hút')]); hoan_thanh(s, b)
c = ca(s, shift='Tối', dau=s.one('select cash_counted from shift_reports where id=%s', b)); hoan_thanh(s, c)
c1 = cat(s)
ok, k = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc', category_id=c1), None, True)
dat('2 xem trước thêm: báo ca sẽ tự mở lại, chưa đổi gì', ok and k['mo_lai'] is True and k['bu'] == [] and done(s, a) and k['lech_moi']['tien_mat'] == k['lech_cu']['tien_mat'] + 50000, k)
dat('2 xem trước không để lại khoản', s.one("select count(*) from app__tc_moves_x(1,%s,%s) where report_id=%s", D, D, a) == 1)
r = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc', category_id=c1), None, False); dat('2 thêm không lý do: chặn', bao(r, 'Ghi lý do'), r)
ok, k = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc', category_id=c1), 'quên ghi', False)
dat('2 thêm khoản chi: ca tự mở lại', ok and k['mo_lai'] is True and not done(s, a), k)
dat('2 thêm: không ghi dòng bù', ok and k['bu'] == [] and s.one("select count(*) from gap_decisions where report_id=%s and sua_thang", a) == 0, k)
dat('2 thêm: khoản có trong ca', s.one("select count(*) from app__tc_moves_x(1,%s,%s) where report_id=%s and amount=-50000", D, D, a) == 1)
dat('2 thêm: lịch sử ca ghi rõ', s.one("select count(*) from shift_recon_log where report_id=%s and action in ('tu_mo_lai_them_khoan','them_chot_thang')", a) == 2)
x, _ = dk(s, 'ca'); dat('2 việc Đối soát ca đếm ca vừa mở lại', x['n'] == 1 and x['list'][0]['id'] == a, x)
r = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-10000, note='Thêm nữa'), 'thử', False); dat('2 ca đang mở: thêm tiếp ở Chốt tháng bị chặn, chỉ sang trang ca', bao(r, 'chưa Hoàn thành đối soát'), r)
dat('2 ca mở lại: phiếu về trạng thái mở lại (như nút Mở lại)', s.one('select recon_status from shift_reports where id=%s', a) == 'mo_lai')
r = xong(s, a); dat('2 ca mở lại có lệch mới: phải xử lý lệch rồi mới Hoàn thành (luật đối soát cũ giữ nguyên)', bao(r, 'lệch chưa chọn cách xử lý') and not done(s, a), r)
dat('2 ca mở lại: két dư đúng 50.000 (chi thêm mà tiền đếm không đổi)', tien(s, a)[0] == 50000, tien(s, a))
xu(s, a, 'tien_mat', 'thu', 50000)
r = xong(s, a); dat('2 quản lý xử lý lệch xong thì Hoàn thành lại ca được', r[0] and done(s, a), r)
# sửa / xoá khoản đã có: đường cũ, ca giữ Hoàn thành
mb = s.one("select mkey from app__tc_moves_x(1,%s,%s) where report_id=%s", D, D, b)
ok, k = s.call('ql1', 'app_fin_ca_sua', b, 'move', dict(mkey=mb, amount=-35000), 'ghi nhầm số', False)
dat('2 sửa khoản đã có: ca GIỮ Hoàn thành, không mở lại', ok and k['mo_lai'] is False and done(s, b), k)
mb = s.one("select mkey from app__tc_moves_x(1,%s,%s) where report_id=%s", D, D, b)
ok, k = s.call('ql1', 'app_fin_ca_sua', b, 'move', dict(mkey=mb, delete=True), 'ghi nhầm', False)
dat('2 xoá khoản đã có: ca GIỮ Hoàn thành', ok and k['mo_lai'] is False and done(s, b), k)
# thêm cho nợ / luân chuyển / thu nợ → cũng mở lại
pp = s.one("insert into debt_people(branch_id,name,active,grp) values(1,'Kho tổng thử',1,'kho') returning id")
ok, k = s.call('ql1', 'app_fin_ca_sua', b, 'no_them', dict(kind='ck', amount='70000', person_id=str(pp), grp='kho'), 'trả hộ kho', False)
dat('2 thêm cho nợ: ca tự mở lại', ok and k['mo_lai'] is True and not done(s, b), k)
ok, k = s.call('ql1', 'app_fin_ca_sua', c, 'lc_them', dict(out_kind='tien_mat', amount=40000, note='khách CK lấy TM'), 'thử', False)
dat('2 thêm luân chuyển: ca tự mở lại', ok and k['mo_lai'] is True and not done(s, c), k)
s.rb()

# ===== 2b. L15 + Chốt tiền: quản lý bị chặn; Chủ thêm thì dấu Chốt tiền tự bỏ =====
s = moi(); a = ca(s, moves=[M(-20000, 'Mua đá')]); hoan_thanh(s, a)
s.q("insert into fin_money_closes(branch_id, month, by_account, rows_tm, rows_ck) values(1,%s,3,0,0)", M11); s.flush()
r = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc'), 'thử', False); dat('2b đã Chốt tiền: quản lý thêm bị chặn', bao(r, 'đã Chốt tiền') and done(s, a), r)
ok, k = s.call('chu', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc'), None, True)
dat('2b Chủ xem trước: dấu Chốt tiền còn nguyên', ok and k['mo_lai'] and s.one("select count(*) from fin_money_closes where branch_id=1 and month=%s", M11) == 1 and done(s, a), k)
ok, k = s.call('chu', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-50000, note='Mua cốc'), 'bổ sung', False)
dat('2b Chủ thêm: ca mở lại + dấu Chốt tiền tự bỏ', ok and not done(s, a) and s.one("select count(*) from fin_money_closes where branch_id=1 and month=%s", M11) == 0, k)
dat('2b nhật ký Chốt tiền ghi "tự mở lại" + báo người đã chốt', s.one("select count(*) from fin_money_close_log where branch_id=1 and month=%s and action='tu_mo' and detail->>'nguon'='chot_thang'", M11) == 1
    and s.one("select count(*) from notifications where account_id=3 and title like 'Chốt tiền%%đã tự bỏ'") == 1)
s.rb()

# ===== 3. L8: hỏi lại khi nghi ghi trùng =====
s = moi(); pp = s.one("insert into debt_people(branch_id,name,active,grp) values(1,'Kho tổng thử',1,'kho') returning id"); s.q("insert into debt_people(branch_id,name,active,grp) values(1,'Người khác',1,'kho')")
a = ca(s, moves=[M(-20000, 'Mua đá')], debts=[dict(table_name='Kho tổng thử', amount=555000, kind='muon')]); hoan_thanh(s, a); c1 = cat(s)
E = lambda amt, d=D, **k: {**dict(branch_id=1, entry_date=d, kind='chi', amount=amt, note='Mua đá viên', pay_method='tien_mat', category_id=c1), **k}
r = s.call('ql1', 'app_stc_entry_save', None, E(20000), 'thử'); dat('3 khoản ngoài ca trùng ngày + số với khoản trong ca: hỏi lại', bao(r, 'Ngày 20/11 đã có', 'Mua đá', 'ở ca Sáng', 'bấm OK'), r)
r = s.call('ql1', 'app_stc_entry_save', None, E(20000, xac_nhan='true'), 'thử'); dat('3 đồng ý thì ghi được', r[0], r)
r = s.call('ql1', 'app_stc_entry_save', None, E(21000), 'thử'); dat('3 khác số: không hỏi', r[0], r)
r = s.call('ql1', 'app_stc_entry_save', None, E(20000, d='2026-11-21'), 'thử'); dat('3 khác ngày: không hỏi', r[0], r)
r = s.call('ql1', 'app_stc_entry_save', None, E(21000, note='Mua đá lần hai'), 'thử'); dat('3 trùng với khoản ngoài ca đã có: hỏi lại', bao(r, 'Ngày 20/11 đã có', 'ghi ngoài ca'), r)
r = s.call('ql1', 'app_stc_entry_save', None, E(555000), 'thử'); dat('3 khoản chi trùng ngày + số với khoản NỢ trong ca: hỏi lại', bao(r, 'đã có', 'Kho tổng thử'), r)
eid = s.one("select id from fin_entries where branch_id=1 and amount=21000 order by id limit 1")
r = s.call('ql1', 'app_stc_entry_save', eid, E(21000, note='sửa nội dung'), 'thử'); dat('3 SỬA khoản đã có: không hỏi', r[0], r)
NO = lambda amt, ten='Kho tổng thử', **k: {**dict(branch_id=1, name=ten, grp='kho', amount=amt, kind='muon', date=D), **k}
r = s.call('ql1', 'app_stc_debt_save', None, NO(555000), 'thử'); dat('3 nợ ngoài ca trùng người + ngày + số với nợ trong ca: hỏi lại', bao(r, 'Ngày 20/11 đã có khoản nợ Kho tổng thử', 'cùng người'), r)
r = s.call('ql1', 'app_stc_debt_save', None, NO(555000, ten='Người khác'), 'thử'); dat('3 nợ khác người: không hỏi', r[0], r)
r = s.call('ql1', 'app_stc_debt_save', None, NO(555000, xac_nhan='true'), 'thử'); dat('3 nợ: đồng ý thì ghi được', r[0], r)
r = s.call('ql1', 'app_cn_debt_save', None, NO(555000, kind='bill')); dat('3 trang Công nợ cũng hỏi', bao(r, 'đã có khoản nợ'), r)
ok, k = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-20000, note='Mua đá'), None, True); dat('3 thêm vào ca — xem trước: không hỏi', ok, k)
r = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-20000, note='Mua đá'), 'thử', False); dat('3 thêm vào ca trùng: hỏi lại, ca CHƯA mở lại', bao(r, 'đã có', 'bấm OK') and done(s, a), r)
ok, k = s.call('ql1', 'app_fin_ca_sua', a, 'move', dict(kind='tien_mat', amount=-20000, note='Mua đá', xac_nhan=True), 'thử', False); dat('3 thêm vào ca: đồng ý thì ghi', ok and not done(s, a), k)
s.rb()

# ===== 4. L10: khoản nghi ghi trùng — nợ ngoài ca ↔ nợ trong ca =====
s = moi(); s.q("insert into debt_people(branch_id,name,active,grp) values(1,'Kho tổng thử',1,'kho')")
a = ca(s, debts=[dict(table_name='Kho tổng thử', amount=555000, kind='muon')]); hoan_thanh(s, a)
r = s.call('ql1', 'app_stc_debt_save', None, dict(branch_id=1, name='kho tổng thử', grp='kho', amount=555000, kind='muon', date=D, xac_nhan='true'), 'thử'); assert r[0], r
r = s.call('ql1', 'app_stc_debt_save', None, dict(branch_id=1, name='Kho tổng thử', grp='kho', amount=111000, kind='muon', date=D), 'thử'); assert r[0], r
ok, j = s.call('chu', 'app_fin_month', 1, M11); assert ok, j
dd = [x for x in j['rut']['dups'] if x.get('no_ca')]
dat('4 dò ra đúng 1 cặp nợ ngoài ca trùng nợ trong ca', len(dd) == 1 and dd[0]['amount'] == 555000 and dd[0]['no_ca']['report_id'] == a and dd[0]['no_ca']['shift'] == 'Sáng', j['rut']['dups'])
s.rb()

# ===== 5. L13: Quán chịu nợ khách (chỉ Chủ) =====
s = moi(); a = ca(s, debts=[dict(table_name='bàn 5', amount=60000, kind='muon')]); hoan_thanh(s, a); c1 = cat(s)
did = s.one("select id from shift_debts where report_id=%s", a); t0 = lai(s); q0 = (ton(s), ton(s, 'chuyen_khoan'))
x, _ = dk(s, 'no_khach'); dat('5 trước: nợ khách chặn Chốt tiền', x['n'] == 1, x)
r = s.call('ql1', 'app_cn_quan_chiu', did, c1, 'khách đi mất'); dat('5 quản lý bấm: chặn', bao(r, 'Chỉ Chủ'), r)
r = s.call('qlt', 'app_cn_quan_chiu', did, c1, 'khách đi mất'); dat('5 quản lý tổng bấm: chặn', bao(r, 'Chỉ Chủ'), r)
r = s.call('chu', 'app_cn_quan_chiu', did, c1, ' '); dat('5 không lý do: chặn', bao(r, 'Ghi lý do'), r)
r = s.call('chu', 'app_cn_quan_chiu', did, None, 'khách đi mất'); dat('5 không chọn hạng mục: chặn', bao(r, 'Chọn hạng mục'), r)
r = s.call('chu', 'app_cn_quan_chiu', did, cat(s, 'thu'), 'khách đi mất'); dat('5 hạng mục thu: chặn', bao(r, 'Chọn hạng mục'), r)
r = s.call('chu', 'app_cn_quan_chiu', did, c1, 'khách đi mất'); eid = r[1]; dat('5 Chủ bấm Quán chịu được', r[0], r)
t1 = lai(s)
dat('5 chi phí tăng đúng số nợ, lãi giảm đúng số nợ', t1['chi'] - t0['chi'] == 60000 and t0['profit'] - t1['profit'] == 60000, (t0, t1))
dat('5 tiền quỹ không đổi (tiền đã ra từ lúc cho nợ)', (ton(s), ton(s, 'chuyen_khoan')) == q0, (q0, ton(s)))
dat('5 khoản chi là "không lấy quỹ", đúng ngày ca gốc', s.one("select no_fund and entry_date=%s and amount=60000 from fin_entries where id=%s", D, eid))
_, j0 = dk(s, 'no_khach'); n0 = [x for x in j0['no'] if x['id'] == did]
dat('5 trang nhận được khoản nợ của tháng kèm trạng thái Quán chịu', len(n0) == 1 and n0[0]['grp'] == 'khach' and n0[0]['collect_kind'] == 'quan_chiu' and n0[0]['closed_at'] and n0[0]['report_id'] == a and n0[0]['shift'] == 'Sáng' and n0[0]['cu'] is False, n0)
x, j = dk(s, 'no_khach'); dat('5 sau: hết chặn + trang nhận được danh sách Quán chịu', x['n'] == 0 and len(j['qc']) == 1 and j['qc'][0]['id'] == did and j['qc'][0]['amount'] == 60000, (x, j.get('qc')))
r = s.call('chu', 'app_cn_quan_chiu', did, c1, 'lần nữa'); dat('5 bấm lần hai: chặn', bao(r, 'đã thu hoặc đã xử lý'), r)
r = s.call('chu', 'app_fin_entry_delete', eid); dat('5 xoá khoản chi ở chỗ khác: chặn', bao(r, 'Quán chịu'), r)
r = s.call('chu', 'app_stc_entry_save', eid, dict(entry_date=D, kind='chi', amount=1000, note='x', pay_method='tien_mat', category_id=c1), 'thử'); dat('5 đổi số khoản chi ở chỗ khác: chặn', bao(r, 'Quán chịu'), r)
r = s.call('chu', 'app_cn_debt_uncollect', did); dat('5 "Bỏ đã thu" không gỡ được Quán chịu', bao(r, 'Chỉ bỏ được'), r)
r = s.call('ql1', 'app_cn_quan_chiu_huy', did, 'thử'); dat('5 quản lý huỷ: chặn', bao(r, 'Chỉ Chủ'), r)
r = s.call('chu', 'app_cn_quan_chiu_huy', did, 'khách quay lại trả'); t2 = lai(s)
dat('5 Chủ huỷ: nợ mở lại, khoản chi mất, lãi về như cũ', r[0] and s.one("select closed_at is null and qc_entry is null from shift_debts where id=%s", did) and s.one("select count(*) from fin_entries where id=%s", eid) == 0 and t2['profit'] == t0['profit'], r)
s.q("insert into debt_people(branch_id,name,active,grp) values(1,'Kho tổng thử',1,'kho')")
kho = s.one("insert into shift_debts(branch_id,table_name,amount,created_by,kind,grp,fund_out) values(1,'Kho tổng thử',5000,1,'muon','kho',1) returning id")
r = s.call('chu', 'app_cn_quan_chiu', kho, c1, 'thử'); dat('5 nợ không thuộc nhóm Khách hàng: chặn', bao(r, 'nhóm Khách hàng'), r)
s.rb()

# ===== 6. L21: Chủ xoá được phiếu rút đã nhận =====
s = moi(); a = ca(s); hoan_thanh(s, a)
r = s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', kind='cuoi_thang', wdate='2026-11-30', amount=100000, note='')); assert r[0], r; w = r[1]
r = s.call('chu', 'app_fund_withdraw_confirm', w); assert r[0], r
r = s.call('ql1', 'app_fund_withdraw_delete', w, 'ghi nhầm'); dat('6 quản lý xoá phiếu đã nhận: chặn', bao(r, 'Chỉ Chủ xoá được'), r)
r = s.call('chu', 'app_fund_withdraw_delete', w, '  '); dat('6 Chủ không lý do: chặn', bao(r, 'Ghi lý do'), r)
r = s.call('chu', 'app_fund_withdraw_delete', w); dat('6 Chủ gọi kiểu cũ (không lý do): chặn', bao(r, 'Ghi lý do'), r)
r = s.call('chu', 'app_fund_withdraw_save', w, dict(method='tien_mat', kind='cuoi_thang', wdate='2026-11-30', amount=90000, note='')); dat('6 SỬA phiếu đã nhận vẫn bị khoá', not r[0], r)
r = s.call('chu', 'app_fund_withdraw_delete', w, 'nhận nhầm phiếu'); dat('6 Chủ ghi lý do: xoá được', r[0] and s.one("select count(*) from fund_withdrawals where id=%s", w) == 0, r)
dat('6 báo người tạo phiếu', s.one("select count(*) from notifications where account_id=3 and title='Chủ xoá phiếu rút đã nhận'") == 1)
r = s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', kind='cuoi_thang', wdate='2026-11-30', amount=100000, note='', xac_nhan='true')); w2 = r[1]
r = s.call('ql1', 'app_fund_withdraw_delete', w2, 'ghi nhầm'); dat('6 phiếu CHƯA nhận: quản lý vẫn xoá được như cũ', r[0], r)
s.rb()

# ===== 7. L23: ghép lương tiền mặt chưa xong thì chặn Chốt tháng =====
s = moi(); a = ca(s); hoan_thanh(s, a)
dat('7 không có lượt tiền mặt: đếm 0', s.one("select app__fin_tm_con(1,%s)", M11) == 0)
s.q("update employees set is_outsider = true where id = 6"); s.flush()
n = s.one("select app__fin_tm_con(1,%s)", M11); dat('7 người ngoài làm 1 ca chưa ghép: đếm 1', n == 1, n)
dat('7 quán khác không bị đếm', s.one("select app__fin_tm_con(2,%s)", M11) == 0)
_, j = dk(s, 'ca'); dat('7 trang nhận được số lượt còn thiếu', j.get('tm_con') == 1, j.get('tm_con'))
src = s.one("select pg_get_functiondef('public.app_fin_close(bigint,text,text,jsonb)'::regprocedure)")
dat('7 lệnh Chốt tháng kiểm ghép lương ngay trước khi ghi lệch', 0 < src.index('app__fin_tm_con') < src.index("perform public.app__fin_lech_ghi"))
s.rb()
print(f'{len(OK)} ĐẠT, {len(BAD)} HỎNG'); sys.exit(1 if BAD else 0)
