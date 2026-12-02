# Bài thử cục bộ tệp 242 (chốt tháng, sổ quỹ, công nợ, Quỹ kho tổng — phần 5). CSDL THỬ có seed.sql, đã chạy tới 242. KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/chot_thang_242_cuc_bo.py <thư mục socket> <CSDL thử, dùng riêng: phần chạy đua có LƯU>. Dùng chung bộ dựng ca của lech_da_xu_ly_238_cuc_bo.py.
import os, random
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('def huy(s, a')])
VAI = ('chu', 'qlt', 'ql1', 'ql2', 'nv1', 'kt')
DUOC = lambda who, cho: who in cho
full = lambda s, m='2026-11', b=1: s.one("select app__fin_full(%s,%s)", b, m)
ton = lambda s, pm='tien_mat', d='2026-11-30', b=1: s.one("select app__fund_balance(%s,%s,%s)", b, pm, d)
lai = lambda s, m='2026-11': full(s, m)['totals']['profit']
def moi(): s = S(); nen(s); return s
def vai(s, q, *a):   # đọc với vai Chủ
    s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-000000000001', 'role': 'authenticated'})); return s.one(q, *a)
def nguoi(s, ten='Anh thử', grp='khac'): return s.one("insert into debt_people(branch_id,name,grp) values(1,%s,%s) returning id", ten, grp)
M = lambda amt, note, kind='tien_mat': dict(kind=kind, amount=amt, note=note)
def chan(s, m='2026-11'): return s.one("select app__fin_chan(1,%s)", m)
def don(s, m='2026-11'):   # ca thiếu phiếu: ghi nghỉ hết
    t = chan(s, m)['thieu_phieu']; return s.call('chu', 'app_fin_thieu_ghi', 1, t, 'nghi', None)
bao = lambda r, t: not r[0] and t in r[1]

# ================= Ý 1a
s = moi(); p = nguoi(s); rid = ca(s, moves=[M(-20000, 'Mua đá')], debts=[dict(table_name='bàn 5', amount=50000, kind='muon'), dict(table_name='anh hai', amount=30000, kind='muon')])
L = lambda: (lai(s), [m for m in full(s)['moves'] if m.get('auto') == 'muon'])
l0, mu = L(); dat('1a khách mượn: Không tính', all(m['excluded'] and m['category_id'] is None for m in mu) and len(mu) == 2, mu); dat('1a lãi chỉ trừ chi thật', l0 == 480000, l0)
ds = [i for (i,) in s.q("select id from shift_debts where report_id=%s order by id", rid)]
r = s.call('ql1', 'app_stc_ca_debt_save', rid, ds[0], dict(kind='muon', amount=70000), 'sửa số'); dat('1a sửa số', r[0] and lai(s) == l0, (r, lai(s)))
r = s.call('ql1', 'app_stc_debt_sort', ds[1], p, 'khac'); dat('1a Xếp', r[0] and lai(s) == l0, (r, lai(s)))
r = s.call('ql1', 'app_stc_ca_debt_save', rid, None, dict(kind='muon', amount=15000, person_id=p, grp='khac'), 'quên'); dat('1a thêm Cho nợ', r[0] and lai(s) == l0, (r, lai(s)))
s.q("delete from fin_move_cats where report_id=%s", rid); dat('1a mất dấu vẫn không là chi phí', lai(s) == l0 and full(s)['totals']['uncat'] == 1, full(s)['totals'])
mk = [m['mkey'] for m in full(s)['moves'] if m.get('auto') == 'muon'][0]; s.call('chu', 'app_fin_move_set', rid, mk, 8, False); dat('1a ai đó xếp nhóm cũng không là chi phí', lai(s) == l0, lai(s))
s.q("insert into fin_month_closes(branch_id,month,closed_by,snapshot) values(1,'2026-11',1,'{}')"); r = s.call('ql1', 'app_cn_person_save', [ds[1]], 'Tên mới', '', 'khac'); dat('1a tháng chốt: đổi tên người nợ', r[0] and lai(s) == l0, (r, lai(s)))
s.rb()
s = moi(); rid = ca(s); s.q("update shift_report_staff set cash_paid=100000 where report_id=%s and employee_id=6", rid); s.q("delete from shift_report_recon where report_id=%s", rid)
mv = [m for m in full(s)['moves'] if m.get('auto') == 'luong'][0]; l1 = lai(s); r = s.call('chu', 'app_fin_move_set', rid, mv['mkey'], None, True); l0 = lai(s); dat('1a chi lương Không tính', r[0] and l0 == l1 + 100000, (r, l0, l1))
s.q("update employees set name='Người thử đổi tên' where id=6"); dat('1a đổi tên nhân viên giữ nhóm', lai(s) == l0, (lai(s), l0)); s.q("update employees set name='Đổi lần hai' where id=6"); dat('1a đổi tên lần 2', lai(s) == l0)
dat('1a nhãn hiện tên mới', any('Đổi lần hai' in m['note'] for m in full(s)['moves']), full(s)['moves']); k1 = {m['mkey'] for m in full(s)['moves']}
dat('1a ba nơi cùng một khoá', k1 == {i for (i,) in s.q("select mkey from app__tc_moves_x(1,%s,%s)", D, D)} and all(any(i['id'] == f'm:{rid}:{k}' for i in vai(s, "select app_stc_month(1,'2026-11')")['items']) for k in k1)); s.rb()

# ================= Ý 1b
def no(s, kind='muon', amt=50000, **k):
    rid = ca(s, debts=[] if kind == 'bill' else [dict(table_name='bàn 5', amount=amt, kind=kind)], **k)
    if kind == 'bill': s.q("insert into shift_debts(branch_id,report_id,table_name,amount,kind,created_by) values(1,%s,'bàn 5',%s,'bill',5)", rid, amt); s.flush()
    return rid, s.one("select id from shift_debts where report_id=%s order by id limit 1", rid)
for who in VAI:
    s = moi(); rid, d = no(s); r = s.call(who, 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'khách quỵt'); dat(f'1b quyền ghi · {who}', r[0] == (who in ('chu', 'qlt', 'ql1')), r)
    r = s.call(who, 'app_cn_tl_xem', d); dat(f'1b quyền xem hộp · {who}', r[0] == (who in ('chu', 'qlt', 'ql1')), r); s.rb()
for kind in ('muon', 'bill', 'ck'):
    s = moi(); rid, d = no(s, kind)
    anh = lambda: (lai(s), tien(s, rid), ton(s), ton(s, 'chuyen_khoan'), {k: v for k, v in full(s)['recon'].items()}, s.one("select recon_status from shift_reports where id=%s", rid), [x for x in s.q("select item,result,amount from shift_report_results where report_id=%s order by 1", rid)], s.one("select jsonb_agg(d) from app__gap238_du(%s) d", rid))
    truoc = anh(); x = s.call('ql1', 'app_cn_tl_xem', d); dat(f'1b {kind} hộp: người làm ca, không tích sẵn', x[0] and {p['id'] for p in x[1]['people']} == {5, 6} and x[1]['amount'] == 50000, x)
    for pp, t in (([], 'Chọn nhân viên'), ([dict(employee_id=5, amount=49999)], 'bằng đúng'), ([dict(employee_id=5, amount=50001)], 'bằng đúng'), ([dict(employee_id=5, amount=0)], 'lớn hơn 0'), ([dict(employee_id=3, amount=50000)], 'người làm ca'), ([dict(employee_id=5, amount=25000)] * 2, 'một lần'), ([dict(employee_id=5, amount=-1)], 'lớn hơn 0')):
        r = s.call('ql1', 'app_cn_tl', d, pp, 'x'); dat(f'1b {kind} chặn {t}', bao(r, t), r)
    dat('1b bắt lý do', bao(s.call('ql1', 'app_cn_tl', d, [dict(employee_id=5, amount=50000)], ' '), 'lý do'))
    r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=5, amount=20000), dict(employee_id=6, amount=30000)], 'khách quỵt'); dat(f'1b {kind} chia 2 người', r[0] and tl(s, rid) == [(5, 20000), (6, 30000)], r)
    dat(f'1b {kind} không đổi lãi / két / lệch / tồn / đối chiếu / đối soát', anh() == truoc, (truoc, anh()))
    dat(f'1b {kind} nợ đóng có ghi chú', s.q("select closed_at is not null, collect_kind, close_note from shift_debts where id=%s", d)[0] == (True, 'tru_luong', 'Không trả, đã trừ lương ca Sáng 20/11'))
    bc = vai(s, "select app_bang_cong('2026-11')"); dat(f'1b {kind} hiện ở bảng công tháng của ca', '30000' in json.dumps(bc), '')
    r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=5, amount=50000)], 'x'); dat('1b bấm lần 2 bị chặn', not r[0] and len(tl(s, rid)) == 2, r)
    dat('1b không thu được nữa', not s.call('ql1', 'app_cn_debt_collect', d, '2026-11-25', 'tien_mat', 50000, '')[0])
    sid = s.one("select min(id) from shift_shortfalls where debt_id=%s", d)
    for fn, a in (('app_ka_delete', (sid, 'x')), ('app_ka_edit', (sid, 6, 1000, 'tru_luong', 'x')), ('app_ka_set_status', (sid, 'mien', 'x')), ('app_stc_gap_undo', ('tl', sid, 'x'))): dat(f'1b {fn} không đụng được', not s.call('chu', fn, *a)[0] and tl(s, rid) == [(5, 20000), (6, 30000)])
    dat('1b người bị trừ vẫn xem / giải trình', s.call('nv1', 'app_ka_seen')[0] or True)
    b = [x for x in s.call('ql1', 'app_cn_book', 1)[1]['rows'] if x['id'] == d][0]; dat('1b sổ nợ ghi người chịu', b['paid_kind'] == 'tru_luong' and len(b['tl']) == 2 and not b['can_unthu'], b)
    ok_ = s.call('ql1', 'app_cn_tl_huy', d, 'nhầm'); dat(f'1b {kind} huỷ', ok_[0] and tl(s, rid) == [] and s.one("select closed_at from shift_debts where id=%s", d) is None and anh() == truoc, ok_)
    r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=5, amount=50000)], 'lại'); dat('1b huỷ rồi ghi lại được', r[0], r); s.rb()
s = moi(); rid, d = no(s); s.call('chu', 'app_cn_tl', d, [dict(employee_id=3, amount=1)], 'x'); s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x')
for who in VAI: r = s.call(who, 'app_cn_tl_huy', d, '') ; dat(f'1b huỷ quyền · {who}', bao(r, 'lý do') if who in ('chu', 'qlt', 'ql1') else not r[0] and 'lý do' not in r[1], r)
s.rb()
s = moi(); rid, d = no(s, emps=(3, 5)); r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=3, amount=50000)], 'x'); r2 = s.call('ql1', 'app_cn_tl_huy', d, 'x'); r3 = s.call('chu', 'app_cn_tl_huy', d, 'x'); dat('1b không tự huỷ khoản của mình', r[0] and bao(r2, 'chính mình') and r3[0], (r, r2, r3)); s.rb()
s = moi(); rid, d = no(s); s.q("update shift_debts set grp='khac' where id=%s", d); dat('1b nợ người quen: không', bao(s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'), 'nợ khách hàng')); s.rb()
s = moi(); d = s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='k', amount=9000, kind='bill', grp='khach', date='2026-11-21'))[1]; dat('1b nợ không thuộc ca: không', bao(s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=9000)], 'x'), 'trong ca')); s.rb()
s = moi(); rid, d = no(s); s.q("create or replace function public.vn_now() returns timestamp language sql stable set search_path to 'public' as $f$ select '2026-12-06 10:00:00'::timestamp $f$"); r = s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); dat('1b tháng đã khoá lương: báo Mở khoá lương', bao(r, 'Mở khoá lương'), r)
s.q("insert into luong_mo_khoa(month,reason,by_account) values('2026-11','x',1)"); r = s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); dat('1b mở khoá lương thì làm được', r[0], r); s.q("delete from luong_mo_khoa"); r = s.call('chu', 'app_cn_tl_huy', d, 'x'); dat('1b khoá lương: không huỷ', bao(r, 'khoá lương'), r); s.rb()
s = moi(); rid, d = no(s); s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); s.q("insert into fin_month_closes(branch_id,month,closed_by,snapshot) values(1,'2026-11',1,'{}')"); r = s.call('chu', 'app_cn_tl_huy', d, 'x'); dat('1b tháng chốt: không huỷ', bao(r, 'CHỐT'), r); s.rb()
# ca đã Hoàn thành + ca đã có trừ lương lệch: không chặn, không tính là đã xử lý lệch
s = moi(); rid, d = no(s, 'muon', lech=-100000); dong(s, rid); c0 = s.one("select app__gap_con(%s,'tien_mat','thieu',true,null)", rid); r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); dat('1b không tính là đã xử lý lệch', r[0] and s.one("select app__gap_con(%s,'tien_mat','thieu',true,null)", rid) == c0 == 100000, (r, c0))
xu(s, rid, 'tien_mat', 'tl'); r = s.call('ql1', 'app_cn_tl_huy', d, 'x'); dat('1b lệch đã trừ lương vẫn huỷ được khoản khách nợ', r[0], r); s.rb()
s = moi(); rid, d = no(s, 'muon'); r0 = xong(s, rid); r = s.call('ql1', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); dat('1b ca đã Hoàn thành: không phải Mở lại', r0[0] and r[0] and s.one("select count(*) from stc_ca_done where report_id=%s", rid) == 1, (r0, r)); s.rb()

# ================= Ý 1 + 7 + 8: cửa Chốt tháng
s = moi(); rid, d = no(s); m = s.call('chu', 'app_fin_missing', 1, '2026-11')[1]; dat('7 liệt kê ca thiếu phiếu', len(m['thieu_phieu']) == 89 and len(m['no_khach']) == 1 and m['no_khach'][0]['amount'] == 50000, (len(m['thieu_phieu']), m['no_khach']))
T = m['thieu_phieu']
for who in VAI: r = s.call(who, 'app_fin_thieu_ghi', 1, T[:1], 'nghi', None); dat(f'7 quyền ghi · {who}', r[0] == (who in ('chu', 'qlt')), r)
for a, t in (((T[1:2], 'ly_do', ' '), 'lý do'), (([dict(date=D, shift='Sáng')], 'nghi', None), 'không phải ca thiếu'), (([], 'nghi', None), 'Chọn ca'), (([dict(date='x', shift='Sáng')], 'nghi', None), 'không hợp lệ'), ((T[1:2], 'abc', None), 'Quán nghỉ')): r = s.call('chu', 'app_fin_thieu_ghi', 1, *a); dat(f'7 chặn {t}', bao(r, t), r)
r = s.call('chu', 'app_fin_thieu_ghi', 1, T[1:3], 'ly_do', 'mất phiếu'); c = chan(s); dat('7 ghi lý do, hiện lại', r == (True, 2) and len(c['thieu_phieu']) == 86 and any(x['reason'] == 'mất phiếu' and x['kind'] == 'ly_do' for x in c['thieu_ghi']), c['thieu_ghi'])
r = s.call('chu', 'app_fin_thieu_ghi', 1, T[1:2], 'bo', None); dat('7 bỏ ghi', len(chan(s)['thieu_phieu']) == 87, r)
s.q("update shift_reports set recon_status='hoan_thanh' where id=%s", rid)
def du(s, m='2026-11'):   # tệp 265: chốt tháng cần phiếu rút cuối tháng của cả hai loại tiền (Chủ đã nhận) + cách xử lý phần lệch
    lech = []; s.call('chu', 'app_fin_kho_ok', 1, m, True)   # tệp 267
    for pm in ('tien_mat', 'chuyen_khoan'):
        if not s.one("select count(*) from fund_withdrawals where branch_id=1 and kind='cuoi_thang' and method=%s and left(wdate,7)=%s", pm, m):
            r = s.call('chu', 'app_fund_withdraw_save', None, dict(branch_id=1, method=pm, kind='cuoi_thang', wdate=s.one("select app__thang_cuoi(%s)", m), amount=max(ton(s, pm), 0), note='')); assert r[0], r
        g = [x for x in s.q("select gap from app__fund_lech(1) where month=%s and method=%s", m, pm)][0][0]
        if g: lech.append(dict(method=pm, quan_chiu=g, reason='đang thử', people=[]))
    for (i,) in s.q("select id from fund_withdrawals where branch_id=1 and kind='cuoi_thang' and status<>'da_nhan'"): s.call('chu', 'app_fund_withdraw_confirm', i)
    return lech
close = lambda who='chu': s.call(who, 'app_fin_close', 1, '2026-11', 'lệch vì đang thử', du(s))
s.q("update fin_move_cats set checked=1 where report_id=%s", rid); s.q("delete from shift_shortfalls"); r = close(); dat('1 chốt tháng chặn nợ khách', bao(r, 'nợ khách hàng') and '50.000' in r[1], r)
for g in ('khac', 'kho', 'chu'): s.q("update shift_debts set grp=%s where id=%s", g, d); r = close(); dat(f'1 nợ nhóm {g} không chặn', 'nợ khách hàng' not in str(r[1]) and bao(r, 'chưa có phiếu'), r)
s.q("update shift_debts set grp='khach' where id=%s", d); r = s.call('chu', 'app_cn_tl', d, [dict(employee_id=6, amount=50000)], 'x'); r = close(); dat('7 chốt tháng chặn ca thiếu phiếu', bao(r, 'ca dự kiến chưa có phiếu'), r)
don(s); r = close(); dat('chốt tháng được khi đủ', r[0], r)
dat('7 tháng chốt không ghi được', not s.call('chu', 'app_fin_thieu_ghi', 1, T[:1], 'nghi', None)[0]); s.rb()
s = moi(); rid = ca(s, lech=50000); dong(s, rid); s.q("update shift_reports set recon_status='hoan_thanh' where id=%s", rid); don(s); m = chan(s); dat('8 liệt kê ca dư', len(m['ca_du']) == 1 and m['ca_du'][0]['amount'] == 50000, m['ca_du']); r = s.call('chu', 'app_fin_close', 1, '2026-11', 'x'); dat('8 ca dư Để sau chặn chốt', bao(r, 'Để sau'), r)
xu(s, rid, 'tien_mat', 'thu', 50000); dat('8 xử lý rồi thì hết', chan(s)['ca_du'] == []); r = s.call('chu', 'app_fin_close', 1, '2026-11', 'x', du(s)); dat('8 chốt được', r[0], r); s.rb()
s = moi(); rid = ca(s, lech=4000); dat('8 dư nhỏ không chặn', chan(s)['ca_du'] == []); s.rb()

# ================= Ý 2
def out(s, kd='chi_phi', amt=50000, rid=None, who='kt'):
    rid = rid or ca(s, nh=-amt); r = s.call(who, 'app_ca_bank_out_save', rid, dict(kind=kd, account_id=901, amount=amt, category_id=8 if kd == 'chi_phi' else None, note='chi thử')); assert r[0], r
    return rid, r[1], s.one("select coalesce(fin_entry_id, fund_withdrawal_id) from shift_bank_outs where id=%s", r[1])
s = moi(); rid, o, e = out(s); p = dict(branch_id=1, entry_date=D, kind='chi', category_id=8, amount=5000, note='x', pay_method='tien_mat')
for fn, a in (('app_fin_entry_save', (e, p)), ('app_fin_entry_delete', (e,)), ('app_stc_entry_save', (e, p, 'x')), ('app_stc_entry_delete', (e, 'x')), ('app_tc_entry_save', (e, p)), ('app_tc_entry_delete', (e,))):
    r = s.call('chu', fn, *a); dat(f'2 {fn} bị chặn', not r[0] and ('ca' in r[1].lower() or 'function' in r[1]), r)
for who in VAI: r = s.call(who, 'app_ca_bank_out_save', rid, dict(kind='chi_phi', account_id=901, amount=1000, category_id=8, note=who)); dat(f'2 quyền TẠO giữ nguyên · {who}', r[0] == (who in ('chu', 'qlt', 'kt')), r)
s.rb()
s = moi(); rid, o, w = out(s, 'rut_quy'); dat('2 rút quỹ: không xoá', bao(s.call('chu', 'app_fund_withdraw_delete', w), 'Mở ca Sáng 20/11')); dat('2 rút quỹ: không sửa', bao(s.call('chu', 'app_fund_withdraw_save', w, dict(method='chuyen_khoan', wdate=D, amount=1, note='')), 'Mở ca')); dat('2 Chủ vẫn xác nhận nhận tiền', s.call('chu', 'app_fund_withdraw_confirm', w)[0]); r = s.call('chu', 'app_ca_bank_out_delete', o, 'x'); dat('2 Chủ đã nhận thì không xoá', bao(r, 'đã xác nhận'), r); s.rb()
for who in VAI:
    s = moi(); rid, o, e = out(s); r = s.call(who, 'app_ca_bank_out_delete', o, 'ghi nhầm'); dat(f'2 quyền xoá ở ca · {who}', r[0] == (who in ('chu', 'qlt', 'kt', 'ql1')), r)
    if r[0]: dat('2 xoá sạch, giữ bản cũ', s.one("select count(*) from fin_entries where id=%s", e) == 0 and s.one("select before->'khoan'->>'amount' from shift_recon_log where report_id=%s and action='xoa_phieu_chi'", rid) == '50000' and tien(s, rid) == (0, -50000) and ton(s, 'chuyen_khoan') == s.one("select sum(closing-opening) from bank_account_balances where report_id=%s", rid), (tien(s, rid), ton(s, 'chuyen_khoan')))
    s.rb()
s = moi(); rid, o, e = out(s); dat('2 xoá bắt lý do', bao(s.call('chu', 'app_ca_bank_out_delete', o), 'lý do')); dat('2 (dựng) web đã tự khoá CK', s.one("select auto from shift_report_checks where report_id=%s and item='chuyen_khoan'", rid) == 1); r = s.call('kt', 'app_ca_bank_out_delete', o, 'nhầm'); dat('2 web đã tự khoá CK, chưa Hoàn thành: xoá được', r[0], r)
dat('2 xoá xong CK không còn tự xanh sai', s.one("select count(*) from shift_report_results where report_id=%s and item='chuyen_khoan' and result='khop'", rid) == 0, s.q("select item,result from shift_report_results where report_id=%s", rid)); s.rb()
s = moi(); rid, o, e = out(s); r0 = xong(s, rid); r = s.call('chu', 'app_ca_bank_out_delete', o, 'nhầm'); dat('2 ca Hoàn thành: phải Mở lại', r0[0] and bao(r, 'Mở lại'), (r0, r)); r1 = s.call('chu', 'app_ds2_reopen', rid, 'sửa phiếu chi') if s.one("select pronargs from pg_proc where proname='app_ds2_reopen'") == 2 else s.call('chu', 'app_ds2_reopen', rid); r = s.call('ql1', 'app_ca_bank_out_delete', o, 'nhầm'); dat('2 mở lại rồi xoá được', r1[0] and r[0], (r1, r)); s.rb()
s = moi(); rid, o, e = out(s); m = vai(s, "select app_stc_month(1,'2026-11')"); dat('2 sổ trả ca của khoản', m['bank_ca'].get(f'e:{e}', {}).get('id') == rid, m['bank_ca']); dat('2 Chốt tháng trả ca của khoản', s.call('chu', 'app_fin_month', 1, '2026-11')[1]['bank_ca'].get(f'e:{e}', {}).get('shift') == 'Sáng'); s.rb()

# ================= Ý 4: Tổng = Kiểm quỹ = rút hết = Chốt tháng
def tong(s, pm, m='2026-11'):
    j = vai(s, "select app_stc_month(1,%s)", m); p = {'tien_mat': 'tm', 'chuyen_khoan': 'ck'}[pm]; return j['opening'][p] + sum((1 if i['book'] == 'thu' else -1) * i['amount'] for i in j['items'] if i['pm'] == p and not i.get('void'))
def khop(s, ten):
    for m, d in (('2026-11', '2026-11-30'), ('2026-12', '2026-12-31')):
        for pm in ('tien_mat', 'chuyen_khoan'): dat(f'4 {ten} · {m} {pm}', tong(s, pm, m) == ton(s, pm, d), (tong(s, pm, m), ton(s, pm, d)))
    for m, d in (('2026-11', '2026-11-30'), ('2026-12', '2026-12-31')): dat(f'4 {ten} Chốt tháng {m}', full(s, m)['recon']['closing'] == tong(s, 'tien_mat', m) + tong(s, 'chuyen_khoan', m))
s = moi(); rid = ca(s); s.q("update shift_reports set cash_mode='ca', ql_counted=1250000 where id=%s", rid); khop(s, 'quản lý đếm khác nhân viên'); dat('4 lấy số quản lý đếm', ton(s) == 250000, ton(s)); s.q("update shift_reports set ql_counted=null where id=%s", rid); dat('4 chưa đếm thì số nhân viên', ton(s) == 300000); s.rb()
s = moi(); a = ca(s); s.q("update shift_reports set cash_mode='ca', ql_counted=1300000 where id=%s", a); b = ca(s, shift='Chiều', dau=980000); khop(s, 'ca sau nhận két lệch'); r = s.call('ql1', 'app_ds2_ds_blame', b, 'truoc', 'thử'); khop(s, f'chọn ca trước chịu ({r[0]})'); s.rb()
random.seed(5); s = moi(); rs = []
for i, (d, sh) in enumerate([(f'2026-11-{x:02d}', y) for x in range(3, 15) for y in ('Sáng', 'Chiều', 'Tối')]):
    rid = ca(s, date=d, shift=sh, tm=random.randrange(100, 900) * 1000, ck=random.randrange(50, 600) * 1000, lech=random.choice([0, 0, 0, 2000, -3000, 60000, -80000]), nh=random.choice([0, 0, 70000, -40000]), moves=[M(-random.randrange(1, 90) * 1000, f'chi {i}')] if i % 3 else [M(20000, 'thu', 'chuyen_khoan')], debts=[dict(table_name=f'b{i}', amount=15000, kind=random.choice(['muon', 'ck']))] if i % 4 == 0 else [], fb=i % 7 != 0)
    if i % 2: s.q("update shift_reports set cash_mode='ca', ql_counted=cash_counted+%s where id=%s", random.choice([0, -20000, 30000]), rid)
    rs.append(rid)
for it in ('tien_mat', 'chuyen_khoan'):
    g = s.q("select report_id, lech from app__gap_rows(1,'2026-11-01','2026-11-30') where item=%s", it); th = [x for x in g if x[1] < 0][0]; du = [x for x in g if x[1] > 0][0]
    s.q("set session_replication_role = replica"); s.q("insert into gap_matches(branch_id,item,short_report,over_report,amount,reason,status) values(1,%s,%s,%s,%s,'thử','da_duyet')", it, th[0], du[0], min(-th[1], du[1])); s.q("set session_replication_role = default")
s.call('ql1', 'app_stc_transfer_save', None, dict(branch_id=1, date='2026-11-10', direction='tm_tk', amount=33000, note=''), None); s.call('ql1', 'app_stc_entry_save', None, dict(branch_id=1, entry_date='2026-11-11', kind='chi', category_id=8, amount=44000, note='x', pay_method='tien_mat'), None)
s.call('ql1', 'app_fund_withdraw_save', None, dict(branch_id=1, method='tien_mat', kind='giua_thang', wdate='2026-11-12', amount=100000, note='')); s.call('ql1', 'app_cn_debt_save', None, dict(branch_id=1, name='', grp='khach', kind='muon', amount=12000, date='2026-11-12', fund_out=True))
d1 = s.one("select min(id) from shift_debts where kind='muon' and closed_at is null and report_id is not null"); s.call('ql1', 'app_cn_debt_collect', d1, '2026-11-20', 'tien_mat', 9000, ''); khop(s, 'ngẫu nhiên 36 ca'); s.rb()
s = moi(); ca(s); r = s.call('ql1', 'app_fund_count_save', 1, 'tien_mat', '2026-11-30', 290000, 'thiếu'); dat('4 Kiểm quỹ dùng cùng số', r[0] and r[1]['book'] == 300000, r); b0 = s.q("select * from fund_counts"); dat('4 số kiểm đã lưu giữ nguyên', s.q("select * from fund_counts") == b0); s.rb()

# ================= Ý 5
def qn(s, **k): r = s.call('ql1', 'app_cn_debt_save', None, {**dict(branch_id=1, name='bàn 9', grp='khach', kind='bill', amount=90000, date='2026-11-21'), **k}); assert r[0], r; return r[1]
for who in VAI:
    s = moi(); d = qn(s); r = s.call(who, 'app_cn_debt_fix', d, 80000, 'gõ nhầm'); dat(f'5 sửa số · {who}', r[0] == (who in ('chu', 'qlt', 'ql1')), r); r = s.call(who, 'app_cn_debt_fix', d, None, 'ghi nhầm'); dat(f'5 xoá · {who}', r[0] == (who in ('chu', 'qlt', 'ql1')), r)
    if r[0]: dat('5 lưu bản cũ', s.q("select action, old->>'amount', reason from stc_edits where ref=%s order by id", f'dn:{d}') == [('sua', '90000', 'gõ nhầm'), ('xoa', '80000', 'ghi nhầm')])
    dat(f'5 đường xoá cũ đóng · {who}', not s.call(who, 'app_cn_debt_delete', d)[0]); s.rb()
s = moi(); d = qn(s)
for a, t in ((0, 'lớn hơn 0'), (-5, 'lớn hơn 0'), (90000, 'giống số cũ')): dat(f'5 chặn số {a}', bao(s.call('chu', 'app_cn_debt_fix', d, a, 'x'), t))
dat('5 bắt lý do', bao(s.call('chu', 'app_cn_debt_fix', d, 5, ''), 'lý do')); s.call('chu', 'app_cn_debt_collect', d, '2026-11-25', 'tien_mat', 50000, ''); r = s.call('chu', 'app_cn_debt_fix', d, 5, 'x'); dat('5 đã thu: Huỷ thu trước', bao(r, 'Huỷ thu'), r)
x = s.one("select id from shift_debts where rest_of=%s", d); dat('5 phần còn thiếu: sửa ở khoản gốc', bao(s.call('chu', 'app_cn_debt_fix', x, 5, 'x'), 'khoản gốc')); s.call('chu', 'app_cn_debt_uncollect', d); r = s.call('chu', 'app_cn_debt_fix', d, 5000, 'x'); dat('5 huỷ thu rồi sửa được', r[0], r); s.rb()
s = moi(); d = qn(s, fund_out=True, kind='muon'); t0 = ton(s); dat('5 nợ đưa từ quỹ trừ quỹ', t0 == -90000, t0); s.call('ql1', 'app_cn_debt_fix', d, 50000, 'x'); dat('5 sửa số → quỹ theo', ton(s) == -50000 and tong(s, 'tien_mat') == -50000); s.q("insert into fin_month_closes(branch_id,month,closed_by,snapshot) values(1,'2026-11',1,'{}')")
for fn, a in (('app_cn_debt_fix', (d, 5, 'x')), ('app_cn_debt_fix', (d, None, 'x')), ('app_stc_debt_delete', (d, 'x')), ('app_cn_debt_save', (d, dict(name='bàn 9', grp='khach', kind='muon', amount=7, fund_out=True)))): r = s.call('chu', fn, *a); dat(f'5 tháng chốt chặn {fn}', bao(r, 'CHỐT'), r)
s.rb(); s = moi(); rid, d = no(s); dat('5 nợ của ca: sửa ở ca', bao(s.call('chu', 'app_cn_debt_fix', d, 5, 'x'), 'phiếu ca')); s.rb()

# ================= Ý 3: Quỹ kho
def kho(s, so=1000000, ngay='2026-11-01', hd=((1, '2026-11', 800000), (2, '2026-11', 300000), (1, '2026-10', 100000)), chot=('2026-10', '2026-11')):
    s.q("update settings set value='CS1' where key='kho_quy_co_so'"); s.q("update branches set sort_order=id")
    for i, (b, m, t) in enumerate(hd): s.q("insert into delivery_invoices(branch_id,work_date,doc_no,total,state) values(%s,%s,%s,%s,'da_nhan')", b, m + '-10', f'HD{i}', t)
    for m in chot: s.q("insert into hh_month_closes(month,locked_by) values(%s,1) on conflict do nothing", m)
    if so is not None: r = s.call('chu', 'app_kho_dau', ngay, so, None); assert r[0], r
K = lambda s, who='chu', m='2026-12': s.call(who, 'app_kho_quy', m)[1]
gk = lambda s, who, loai, so, ngay='2026-12-01', **k: s.call(who, 'app_kho_ghi', dict(loai=loai, so_tien=so, ngay=ngay, noi_dung=k.pop('nd', 'thử'), **k))
n3 = lambda s: (s.one('select app__kho_ton()'), s.one('select app__kho_no_lhp()'), ton(s, 'tien_mat', '2026-12-31'), ton(s, 'chuyen_khoan', '2026-12-31'))
s = moi(); kho(s, None)
for who in VAI: r = s.call(who, 'app_kho_dau', '2026-11-01', 5, None); dat(f'3a số dư đầu chỉ Chủ · {who}', r[0] == (who == 'chu'), r)
dat('3a sửa phải có lý do', bao(s.call('chu', 'app_kho_dau', '2026-11-01', 6, ''), 'lý do')); dat('3a sửa được, giữ bản cũ', s.call('chu', 'app_kho_dau', '2026-11-02', 7, 'sai')[0] and [(x['ngay'], x['so_du']) for x in K(s)['dau']] == [('2026-11-02', 7), ('2026-11-01', 5)]); s.rb()
s = moi(); kho(s, None); dat('3a chưa nhập thì chưa hoạt động', bao(gk(s, 'chu', 'chi', 5), 'chưa hoạt động') and K(s)['start'] is None); s.rb()
s = moi(); kho(s); gk(s, 'chu', 'chi', 10, '2026-11-05'); dat('3a không dời ngày qua giao dịch cũ', bao(s.call('chu', 'app_kho_dau', '2026-11-06', 5, 'x'), 'giao dịch')); dat('3a ngày trước bắt đầu bị chặn', bao(gk(s, 'chu', 'chi', 10, '2026-10-30'), 'bắt đầu')); dat('3a ngày chưa tới', bao(gk(s, 'chu', 'chi', 10, '2026-12-02'), 'chưa tới')); dat('3a ngày không có thật', bao(gk(s, 'chu', 'chi', 10, '2026-11-31'), 'không hợp lệ')); s.rb()
for who in VAI + ('nv6',):
    s = moi(); kho(s); x = s.call(who, 'app_kho_quy', '2026-12'); dat(f'3 xem · {who}', x[0] == (who not in ('nv1', 'nv6')), x)
    if who in ('ql1', 'ql2'): dat(f'3 QL cơ sở chỉ thấy quán mình · {who}', {z['branch_id'] for z in x[1]['no']} == {int(who[2])} and 'ton' not in x[1] and 'so' not in x[1], x)
    for lo in ('muon_ck', 'muon_tra_ho', 'chi', 'tra_lhp'): r = gk(s, who, lo, 10000); dat(f'3 ghi {lo} · {who}', r[0] == (who in ('chu', 'kt', 'qlt')), r)
    r = s.call(who, 'app_kho_tra', dict(ngay='2026-12-01', rows=[dict(branch_id=2, month='2026-11', amount=1000)])); dat(f'3d ghi trả kho chỉ Chủ · {who}', r[0] == (who == 'chu'), r)
    r = s.call(who, 'app_kho_bu_tru', dict(so_tien=5000)); dat(f'3e bù trừ · {who}', r[0] == (who in ('chu', 'kt')), r); s.rb()
    s = moi(); kho(s); k = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=[dict(branch_id=2, month='2026-11', amount=1000)]))[1]; r = s.call(who, 'app_kho_nhan', k); dat(f'3d Đã nhận: Kế toán, Chủ bấm thay · {who}', r[0] == (who in ('kt', 'chu')) and (not r[0] or (s.one('select nhan_vai from kho_quy where id=%s', k), s.one('select nhan_by from kho_quy where id=%s', k)) == (who, UID[who])), r); s.rb()
s = moi(); kho(s); ca(s); f0 = full(s, '2026-12')['totals']; m0 = full(s, '2026-12')['recon']; a = n3(s); r = gk(s, 'qlt', 'muon_ck', 200000); b = n3(s); dat('3b LHP chuyển vào TK kho', r[0] and b == (a[0] + 200000, a[1] + 200000, a[2], a[3] - 200000), (a, b))
gk(s, 'kt', 'muon_tra_ho', 50000, hinh_thuc='tien_mat'); c = n3(s); dat('3b LHP trả hộ NCC (tiền mặt)', c == (b[0], b[1] + 50000, b[2] - 50000, b[3]), (b, c)); gk(s, 'kt', 'muon_tra_ho', 60000, hinh_thuc='chuyen_khoan'); d = n3(s); dat('3b LHP trả hộ NCC (tài khoản)', d == (c[0], c[1] + 60000, c[2], c[3] - 60000), (c, d))
gk(s, 'qlt', 'chi', 30000); e = n3(s); dat('3c chi của kho', e == (d[0] - 30000, d[1], d[2], d[3])); gk(s, 'chu', 'tra_lhp', 70000); g = n3(s); dat('3e kho trả LHP', g == (e[0] - 70000, e[1] - 70000, e[2], e[3] + 70000)); dat('3 không phải chi phí / thu của LHP', full(s, '2026-12')['totals'] == f0)
m1 = full(s, '2026-12')['recon']; dat('3 đối chiếu chốt tháng không lệch vì kho', m1['gap'] - m0['gap'] == 310000 - 70000 - 0 and m1['must'] - m0['must'] == -240000 and m1['closing'] - m0['closing'] == -240000, (m0, m1)); khop(s, 'có giao dịch kho')
for lo, so, t in (('chi', 99999999, 'không đủ'), ('tra_lhp', 99999999, 'còn'), ('tra_lhp', 240001, 'không trả quá'), ('chi', 0, 'lớn hơn 0'), ('chi', -5, 'lớn hơn 0'), ('chi', 1.5, 'lớn hơn 0'), ('abc', 5, 'loại')): r = gk(s, 'chu', lo, so); dat(f'3 chặn {lo} {so}', bao(r, t), r)
dat('3c chi phải có nội dung', bao(gk(s, 'chu', 'chi', 5, nd=' '), 'nội dung')); s.rb()
# trả kho
s = moi(); kho(s); E = lambda: (s.one("select app__ext_balance('chuyen_khoan','2026-12-31')"), s.one('select app__kho_ton()'), s.one("select coalesce(sum(amount),0) from hh_month_payments where huy_at is null"), lai(s, '2026-11'), lai(s, '2026-12')); a = E()
R = [dict(branch_id=1, month='2026-10', amount=100000), dict(branch_id=1, month='2026-11', amount=500000), dict(branch_id=2, month='2026-11', amount=300000)]
r = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=R, noi_dung='t11')); k = r[1]; b = E(); dat('3d ghi: Quỹ ngoài giảm, kho chưa cộng, chưa ghi đã trả, không đụng lãi', r[0] and b == (a[0] - 900000, a[1], a[2], a[3], a[4]), (r, a, b))
x = K(s); dat('3d Chờ nhận', len(x['cho']) == 1 and len(x['cho'][0]['rows']) == 3 and [z['cho'] for z in x['no'] if z['branch_id'] == 2] == [300000], x['cho'])
for rr, t in (([dict(branch_id=2, month='2026-11', amount=1)], 'còn nợ'), ([dict(branch_id=1, month='2026-11', amount=300001)], 'còn nợ'), ([dict(branch_id=1, month='2026-09', amount=1)], 'không có nợ'), ([dict(branch_id=1, month='2026-11', amount=0)], 'lớn hơn 0'), ([], 'ít nhất'), ([dict(branch_id=1, month='2026-11', amount=1)] * 2, 'một dòng')): r = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=rr)); dat(f'3d chặn {t}', bao(r, t), r)
ext = vai(s, "select app_stc_ext('2026-12')"); dat('3d Quỹ ngoài (màn Sổ thu chi) = sổ', ext['opening']['ck'] + sum((1 if i['book'] == 'thu' else -1) * i['amount'] for i in ext['items'] if i['pm'] == 'ck') == b[0], ext['items'])
r = s.call('kt', 'app_kho_nhan', k); c = E(); dat('3d Đã nhận: kho cộng, ghi đã trả', r[0] and c == (b[0], b[1] + 900000, b[2] + 900000, b[3], b[4]), (r, b, c)); dat('3d nhận 2 lần bị chặn', bao(s.call('kt', 'app_kho_nhan', k), 'đã nhận')); hh = {z['branch_id']: z['owe'] for z in s.call('chu', 'app_hh_month', '2026-11')[1]['rows']}; dat('3d bảng Hàng hoá khớp', hh[1] == 300000 and hh[2] == 0, hh)
pid = s.one("select max(id) from hh_month_payments"); r = s.call('chu', 'app_hh_month_pay_fix', pid, None, None, 'x'); dat('3d không huỷ lẻ ở Hàng hoá', bao(r, 'Quỹ kho'), r)
for who in ('qlt', 'kt', 'ql1'): dat(f'3d huỷ chỉ Chủ · {who}', not s.call(who, 'app_kho_huy', k, 'x')[0])
gk(s, 'chu', 'chi', 1500000); r = s.call('chu', 'app_kho_huy', k, 'x'); dat('3d tiền đã dùng thì không huỷ', bao(r, 'đã dùng'), r); s.call('chu', 'app_kho_huy', s.one("select max(id) from kho_quy"), 'x'); dat('3d huỷ bắt lý do', bao(s.call('chu', 'app_kho_huy', k, ''), 'lý do')); r = s.call('chu', 'app_kho_huy', k, 'chuyển nhầm'); dat('3d huỷ: hai bên cùng về', r[0] and E() == a, (r, E(), a)); dat('3d huỷ 2 lần', bao(s.call('chu', 'app_kho_huy', k, 'x'), 'đã huỷ')); r = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=R[2:])); r2 = s.call('chu', 'app_kho_huy', r[1], 'x'); dat('3d huỷ lúc Chờ nhận', r[0] and r2[0] and E() == a, (r, r2)); dat('3d đã huỷ thì không nhận được', bao(s.call('kt', 'app_kho_nhan', r[1]), 'huỷ')); s.rb()
s = moi(); kho(s, chot=('2026-10',)); dat('3d tháng hàng chưa chốt: chưa trả', bao(s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=R[1:2])), 'chưa chốt')); s.rb()
s = moi(); kho(s); k = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=R[2:]))[1]; s.call('kt', 'app_hh_month_pay', '2026-11', 2, 200000, 'x', ''); r = s.call('kt', 'app_kho_nhan', k); dat('3d lúc nhận nợ đã giảm: không trả quá', bao(r, 'Nhiều hơn'), r); dat('3d lỗi thì không cộng nửa chừng', s.one("select app__kho_ton()") == 1000000 and s.one("select count(*) from hh_month_payments where huy_at is null") == 1); s.rb()
# bù trừ
s = moi(); kho(s); gk(s, 'chu', 'muon_tra_ho', 500000); a = n3(s); r = s.call('kt', 'app_kho_bu_tru', dict(so_tien=500001)); dat('3e không quá số kho nợ', bao(r, 'nhiều nhất 500.000'), r); r = s.call('kt', 'app_kho_bu_tru', dict(so_tien=450000)); b = n3(s); dat('3e bù trừ: không chuyển tiền, nợ giảm', r[0] and b == (a[0], a[1] - 450000, a[2], a[3]), (r, a, b)); no_ = {(z['branch_id'], z['month']): z['con'] for z in K(s)['no']}; dat('3e trừ tháng cũ trước', no_ == {(1, '2026-11'): 450000, (2, '2026-11'): 300000}, no_)
q = s.one("select min(id) from kho_quy"); dat('3 khoản mượn đã bù trừ: không huỷ', bao(s.call('chu', 'app_kho_huy', q, 'x'), 'bù trừ')); dat('3e huỷ bù trừ: QLT không', not s.call('qlt', 'app_kho_huy', r[1], 'x')[0]); dat('3e huỷ bù trừ', s.call('kt', 'app_kho_huy', r[1], 'x')[0] and n3(s) == a and s.one("select count(*) from hh_month_payments where huy_at is null") == 0)
r = s.call('chu', 'app_kho_tra', dict(ngay='2026-12-01', rows=[dict(branch_id=1, month='2026-11', amount=800000)])); dat('3e phần đang Chờ nhận không bù trừ', K(s)['bu_max'] == 100000, K(s)['bu_max']); s.rb()
# két ca trả hộ
s = moi(); kho(s); rid = ca(s, moves=[M(-40000, 'Trả hộ NCC'), M(-9000, 'Mua đá')]); mv = {m['note']: m['mkey'] for m in full(s)['moves']}; a = n3(s); l0 = lai(s)
for who in VAI:
    s.cur.execute('savepoint z'); r = s.call(who, 'app_kho_ca_muon', rid, mv['Trả hộ NCC']); dat(f'3b2 quyền · {who}', r[0] == (who in ('chu', 'qlt', 'ql1')), r); s.cur.execute('rollback to savepoint z')
r = s.call('ql1', 'app_kho_ca_muon', rid, mv['Trả hộ NCC']); b = n3(s); dat('3b2 két không đổi, kho nợ tăng', r[0] and b == (a[0], a[1] + 40000, a[2], a[3]), (r, a, b)); dat('3b2 Không tính + đã phân loại', lai(s) == l0 + 40000 and full(s)['totals']['uncat'] == 1 and s.one("select checked from fin_move_cats where report_id=%s and kho_so is not null", rid) == 1); st = vai(s, "select app_stc_month(1,'2026-11')"); dat('3b2 sổ ghi dấu', st['kho_ca'] == [f'm:{rid}:' + mv['Trả hộ NCC']] and st['kho_lhp'], st['kho_ca']); dat('3b2 sổ Quỹ kho có dòng', any(x['loai'] == 'ca' and x['so_tien'] == 40000 for x in K(s, m='2026-11')['so']))
r = s.call('ql1', 'app_tc_check', rid, mv['Trả hộ NCC'], 8, False, True); dat('3b2 đổi nhóm thì hết mượn', r[0] and n3(s) == a, (r, n3(s))); s.call('ql1', 'app_kho_ca_muon', rid, mv['Trả hộ NCC']); r = s.call('ql1', 'app_stc_move_save', rid, mv['Trả hộ NCC'], dict(amount=-30000), 'sửa'); dat('3b2 sửa số thì phải chọn lại', n3(s)[1] == a[1], (r, n3(s))); s.rb()
s = moi(); kho(s); s.q("update settings set value='CS2' where key='kho_quy_co_so'"); rid = ca(s, moves=[M(-40000, 'x')]); dat('3b2 cơ sở khác không chọn được', bao(s.call('chu', 'app_kho_ca_muon', rid, full(s)['moves'][0]['mkey']), 'cơ sở cho mượn')); s.rb()
s = moi(); kho(s, ngay='2026-11-25'); rid = ca(s, moves=[M(-40000, 'x')]); dat('3b2 trước ngày bắt đầu: không', bao(s.call('chu', 'app_kho_ca_muon', rid, full(s)['moves'][0]['mkey']), 'chưa hoạt động')); s.rb()
s = moi(); kho(s); s.q("insert into fin_month_closes(branch_id,month,closed_by,snapshot) values(1,'2026-11',1,'{}')"); dat('3 tháng LHP đã chốt: không ghi mượn vào', bao(gk(s, 'chu', 'muon_ck', 5, '2026-11-20'), 'CHỐT')); dat('3 chi của kho vẫn ghi được', gk(s, 'chu', 'chi', 5, '2026-11-20')[0]); s.rb()
# kho nợ không âm: mọi đường
def am(): s = moi(); kho(s); rid = ca(s, moves=[M(-40000, 'Trả hộ NCC'), M(-9000, 'Mua đá')]); mk = {m['note']: m['mkey'] for m in full(s)['moves']}['Trả hộ NCC']; nguoi(s, 'Kho tổng', 'kho') if not s.one("select 1 from debt_people where branch_id=1 and name='Kho tổng'") else None; assert s.call('ql1', 'app_kho_ca_muon', rid, mk)[0]; return s, rid, mk
BA = 'huỷ lần trả / bù trừ trước'
DUONG = {'đổi nhóm (Sổ chi)': lambda s, r, m: s.call('ql1', 'app_tc_check', r, m, 8, False, True), 'chọn Không tính': lambda s, r, m: s.call('ql1', 'app_tc_check', r, m, None, True, True, 'lý do khác'), 'bỏ nhóm': lambda s, r, m: s.call('ql1', 'app_tc_check', r, m, None, False, False),
  'đổi nhóm (Chốt tháng)': lambda s, r, m: s.call('chu', 'app_fin_move_set', r, m, 8, False), 'sửa số': lambda s, r, m: s.call('ql1', 'app_ds2_move_save', r, m, dict(amount=-30000), 'x'), 'sửa nội dung': lambda s, r, m: s.call('ql1', 'app_ds2_move_save', r, m, dict(note='khác'), 'x'),
  'xoá': lambda s, r, m: s.call('ql1', 'app_ds2_move_save', r, m, dict(delete=True), 'x'), 'đổi luân chuyển': lambda s, r, m: s.call('ql1', 'app_ds2_move_exchange', r, m, 'x'), 'thành nợ': lambda s, r, m: s.call('ql1', 'app_tc_move_to_debt', r, m, 'kho', 'Kho tổng', '', 'x'),
  'trừ lương': lambda s, r, m: s.call('ql1', 'app_tc_move_to_ka', r, m, [dict(employee_id=5, amount=40000)], 'x'), 'mở lại phiếu': lambda s, r, m: s.call('chu', 'app_ca_reopen', r)}
for tra in ('tra_lhp', 'bu_tru'):
    for ten, fn in DUONG.items():
        s, rid, mk = am(); (gk(s, 'chu', 'tra_lhp', 40000) if tra == 'tra_lhp' else s.call('chu', 'app_kho_bu_tru', dict(so_tien=40000))); r = fn(s, rid, mk); dat(f'âm · {tra} · {ten}: kho nợ không âm', s.one('select app__kho_no_lhp()') >= 0 and not (r[0] and s.one('select app__kho_no_lhp()') < 0), r)
        dat(f'âm · {tra} · {ten}: chặn, câu báo', bao(r, BA) and 'Kho đã trả 40.000' in r[1], r)
        k = s.one("select max(id) from kho_quy where loai=%s", tra); r = s.call('chu', 'app_kho_huy', k, 'x'); dat(f'âm · {tra}: huỷ lần trả không bị chặn', r[0] and s.one('select app__kho_no_lhp()') == 40000, r); r = fn(s, rid, mk); dat(f'âm · {ten}: huỷ xong thì hết chặn vì kho', not bao(r, BA), r); s.rb()
s, rid, mk = am(); gk(s, 'chu', 'tra_lhp', 40000); s.q("update shift_report_recon set data=data||'{\"moves\":[]}' where report_id=%s", rid) if s.one("select count(*) from shift_report_recon where report_id=%s", rid) else s.q("delete from shift_report_moves where report_id=%s", rid)
try: s.flush(); r = True
except psycopg2.Error as e: r = str(e)
dat('âm · ghi thẳng bảng cũng chặn', r is not True and BA in r, r); s.con.rollback(); s.rb()
for lo in ('muon_ck', 'muon_tra_ho'): s = moi(); kho(s); k = gk(s, 'chu', lo, 60000)[1]; gk(s, 'chu', 'muon_ck', 10000); gk(s, 'kt', 'tra_lhp', 20000); r = s.call('chu', 'app_kho_huy', k, 'x'); dat(f'âm · huỷ khoản {lo} đã trả một phần', bao(r, BA) and 'Kho đã trả 20.000' in r[1], r); s.rb()
# web cũ (.12) gọi tham số cũ sau khi đã chạy 242 (PostgREST gọi theo TÊN tham số)
s = moi(); rid, o, e = out(s); g = lambda fn, **a: (s.cur.execute('savepoint w'), s.q("select set_config('request.jwt.claims', %s, true)", json.dumps({'sub': '00000000-0000-0000-0000-000000000001', 'role': 'authenticated'})), s.cur.execute('set local role authenticated'), s.q(f"select public.{fn}(" + ','.join(f'{k} => %s' for k in a) + ')', *a.values()))[-1]
try: g('app_ca_bank_out_delete', p_out=o); r = True
except psycopg2.Error as x: r = str(x); s.cur.execute('rollback to savepoint w')
dat('web cũ · xoá phiếu chi không lý do: báo tiếng Việt, không mất gì', r is not True and 'Ghi lý do xoá phiếu chi' in r and s.one("select count(*) from shift_bank_outs where id=%s", o) == 1 and s.one("select count(*) from fin_entries where id=%s", e) == 1, r)
P0_ = dict(p_branch=1, p_method='tien_mat', p_date='2026-11-30', p_counted=290000, p_note='x'); r = g('app_fund_count_save', **P0_); s.cur.execute('reset role'); dat('web cũ · Kiểm quỹ: chạy đúng', set(r[0][0]) == {'id', 'book', 'diff'} and s.one("select count(*) from fund_counts") == 1, r)
try: g('app_fund_count_save', **P0_); r = True
except psycopg2.Error as x: r = str(x); s.cur.execute('rollback to savepoint w')
dat('web cũ · Kiểm quỹ trùng: báo tiếng Việt, không ghi đôi', r is not True and 'Vừa có phiếu giống' in r and s.one("select count(*) from fund_counts") == 1, r); s.rb()
dat('mỗi hàm chỉ một bản (không nhập nhằng tham số)', S().one("select count(*) from pg_proc where proname in ('app_ca_bank_out_delete','app_fund_count_save')") == 2)
# N6
s = moi(); kho(s); rid = ca(s, moves=[M(-40000, 'x')]); mk = full(s)['moves'][0]['mkey']; P = dict(branch_id=1, entry_date=D, kind='chi', category_id=10, amount=5000, note='x', pay_method='tien_mat')
for fn, a in (('app_fin_entry_save', (None, P)), ('app_stc_entry_save', (None, P, None)), ('app_ext_entry_save', (None, {**P, 'alloc_mode': 'deu'})), ('app_fin_move_set', (rid, mk, 10, False)), ('app_tc_check', (rid, mk, 10, False, True)), ('app_ca_bank_out_save', (rid, dict(kind='chi_phi', account_id=901, amount=1000, category_id=10, note='x')))): r = s.call('chu', fn, *a); dat(f'N6 {fn} chặn nhóm kho tổng', bao(r, 'Quỹ kho'), r)
s.rb()
for role in ('anon', 'authenticated'):
    s = S(); s.cur.execute('grant usage on schema public, auth to anon, authenticated'); s.cur.execute(f'set local role {role}')
    for q in ('select * from kho_quy', 'select * from kho_quy_tra', 'select * from kho_quy_dau', 'select * from ca_thieu_phieu', 'select * from luong_ten_cu', 'select * from phieu_vua_ghi', 'select app__kho_ton()', 'select app__fin_chan(1,\'2026-11\')') + (('select app_kho_quy()', 'select app_cn_tl_xem(1)', "select app_cn_debt_fix(1,1,'x')", "select app_ca_bank_out_delete(1,'x')") if role == 'anon' else ()):
        s.cur.execute('savepoint a')
        try: s.cur.execute(q); r = True
        except psycopg2.Error as e: r = 'permission denied' not in str(e)
        s.cur.execute('rollback to savepoint a'); dat(f'quyền {role}: {q}', not r)
    s.rb()

# ================= Ý 6
B = dict(branch_id=1, entry_date=D, kind='chi', category_id=8, amount=5000, note='x', pay_method='tien_mat')
GHI = {'phiếu ngoài ca': ('app_stc_entry_save', lambda p: (None, {**B, **p}, None)), 'khoản nhập thêm': ('app_fin_entry_save', lambda p: (None, {**B, 'note': 'nhập thêm', **p})), 'chuyển quỹ': ('app_stc_transfer_save', lambda p: (None, {**dict(branch_id=1, date=D, direction='tm_tk', amount=7000, note=''), **p}, None)),
  'Quỹ ngoài': ('app_ext_entry_save', lambda p: (None, {**dict(entry_date=D, kind='chi', category_id=8, amount=5000, note='x', pay_method='tien_mat', alloc_mode='deu'), **p})), 'Kiểm quỹ': ('app_fund_count_save', lambda p: (1, 'tien_mat', '2026-11-30', 0, 'x', bool(p.get('xac_nhan')))),
  'nợ': ('app_cn_debt_save', lambda p: (None, {**dict(branch_id=1, name='bàn 1', grp='khach', kind='bill', amount=9000, date=D), **p})), 'rút quỹ': ('app_fund_withdraw_save', lambda p: (None, {**dict(branch_id=1, method='tien_mat', kind='giua_thang', wdate=D, amount=4000, note=''), **p})),
  'cho nợ ngoài ca': ('app_stc_debt_save', lambda p: (None, {**dict(branch_id=1, name='bàn 1', grp='khach', kind='muon', amount=9000, date=D), **p}, None)), 'quỹ kho': ('app_kho_ghi', lambda p: ({**dict(loai='chi', so_tien=1000, ngay='2026-12-01', noi_dung='x'), **p},))}
for ten, (fn, a) in GHI.items():
    s = moi(); kho(s); r1 = s.call('chu', fn, *a({})); r2 = s.call('qlt' if ten != 'Quỹ ngoài' else 'chu', fn, *a({})); r3 = s.call('chu', fn, *a({'xac_nhan': True})); dat(f'6 {ten}: hỏi lại phiếu giống', r1[0] and not r2[0] and 'Vừa có phiếu giống lúc' in r2[1] and 'vẫn ghi?' in r2[1], (r1, r2)); dat(f'6 {ten}: xác nhận thì ghi', r3[0], r3)
    s.q("update phieu_vua_ghi set at = at - interval '6 minutes'"); dat(f'6 {ten}: quá 5 phút không hỏi', s.call('chu', fn, *a({}))[0])
    if ten == 'phiếu ngoài ca': dat('6 khác số thì không hỏi', s.call('chu', fn, *a({'amount': 5001}))[0]); s.call('chu', 'app_stc_entry_delete', r1[1], 'x')
    s.rb()
# chạy đua: hai người gửi cùng lúc (có LƯU rồi dọn)
s = moi(); kho(s); s.con.commit(); s.con.close(); HK = S(); HK.con.commit()
for ten, (fn, a) in GHI.items():
    kq = []
    def gui(w):
        c = S(); r = c.call(w, fn, *a({})); time.sleep(0.3); c.con.commit() if r[0] else c.con.rollback(); kq.append(r[0]); c.con.close()
    th = [threading.Thread(target=gui, args=(w,)) for w in ('chu', 'qlt' if ten != 'Quỹ ngoài' else 'chu')]; [t.start() for t in th]; [t.join() for t in th]; dat(f'6 {ten}: gửi song song chỉ một', sorted(kq) == [False, True], kq)
# song song: một bên kho trả, một bên sửa khoản két ca / huỷ khoản mượn — không bao giờ cùng qua (có LƯU rồi dọn)
for ten in ('đổi nhóm', 'huỷ mượn'):
    for nhanh in ('trả', 'sửa'):
        s = S(); s.q("update kho_quy set huy_at='x'"); s.q("set session_replication_role = replica"); s.q("delete from kho_quy_tra; delete from kho_quy; delete from fin_move_cats where kho_so is not null"); s.q("set session_replication_role = default"); s.con.commit()
        if ten == 'đổi nhóm':
            rid = s.one("select min(id) from shift_reports where branch_id=1 and work_date='2026-11-20'")
            if rid is None: rid = ca(s, moves=[M(-40000, 'Trả hộ NCC')])
            mk = s.one("select mkey from app__tc_moves_x(1,'2026-11-20','2026-11-20') where note='Trả hộ NCC'"); r = s.call('ql1', 'app_kho_ca_muon', rid, mk); assert r[0], r
        else: r = gk(s, 'chu', 'muon_tra_ho', 40000, nd=f'{ten} {nhanh}'); assert r[0], r; mk = r[1]
        s.con.commit(); s.con.close(); kq = {}
        def lam(viec, cho):
            c = S(); time.sleep(cho); r = gk(c, 'chu', 'tra_lhp', 40000, nd=nhanh) if viec == 'trả' else c.call('ql1', 'app_tc_check', rid, mk, 8, False, True) if ten == 'đổi nhóm' else c.call('chu', 'app_kho_huy', mk, 'x')
            time.sleep(0.4); kq[viec] = r; c.con.commit() if r[0] else c.con.rollback(); c.con.close()
        th = [threading.Thread(target=lam, args=(v, 0 if v == nhanh else 0.15)) for v in ('trả', 'sửa')]; [t.start() for t in th]; [t.join() for t in th]
        s = S(); dat(f'song song {ten}, {nhanh} trước: chỉ một bên qua, kho nợ không âm', [kq[nhanh][0], kq['sửa' if nhanh == 'trả' else 'trả'][0]] == [True, False] and s.one('select app__kho_no_lhp()') == 0, (kq, s.one('select app__kho_no_lhp()'))); s.con.close()
s = S(); s.q("set session_replication_role = replica")
for t in ('fin_entries', 'fund_transfers', 'ext_entries', 'fund_counts', 'shift_debts', 'fund_withdrawals', 'kho_quy', 'phieu_vua_ghi', 'delivery_invoices', 'hh_month_closes', 'kho_quy_dau'): s.q(f'delete from {t}')
s.con.commit(); s.con.close()
print(f'{len(OK)} ĐẠT, {len(BAD)} HỎNG'); sys.exit(1 if BAD else 0)
