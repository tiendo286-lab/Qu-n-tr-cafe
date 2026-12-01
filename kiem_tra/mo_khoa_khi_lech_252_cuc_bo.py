# Bài thử cục bộ tệp 252 (mục tự duyệt nay lệch thì bỏ dấu). CSDL THỬ có seed.sql, đã chạy tới 252. Tự hoàn tác. KHÔNG chạy trên máy chủ thật.
# Dùng: <pgv>/bin/python kiem_tra/mo_khoa_khi_lech_252_cuc_bo.py <thư mục socket> <CSDL thử>
import os, sys
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lech_da_xu_ly_238_cuc_bo.py'), encoding='utf-8').read()
exec(_src[:_src.index('# --- N1')])
HONG = []
def kq_(ten, dk, them=''):
    print('ĐẠT' if dk else 'HỎNG', ten, '' if dk else them)
    if not dk: HONG.append(ten)
def tu_duyet(s, rid, items, du):
    s.q("select set_config('app.ca_auto','1',true)")
    s.q("delete from shift_report_results where report_id=%s returning 1", rid); s.q("delete from shift_report_checks where report_id=%s and item = any(%s) returning 1", rid, ['tien_mat', 'chuyen_khoan', 'thu_chi', 'cong_no'])
    for it in (['tien_mat', 'chuyen_khoan', 'thu_chi', 'cong_no'] if du else items):
        s.q("insert into shift_report_results(report_id,item,result,amount,by_account,at) values(%s,%s,'khop',0,null,'x') returning 1", rid, it)
        s.q("insert into shift_report_checks(report_id,item,checked_by,checked_at,auto) values(%s,%s,null,'x',%s) returning 1", rid, it, 1 if it in items else 0)
    s.q("select set_config('app.ca_auto','',true)")
kq = lambda s, rid, it: (s.q("select result,amount,by_account is null from shift_report_results where report_id=%s and item=%s", rid, it) or [None])[0]
au = lambda s, rid, it: (s.q("select coalesce(auto,0) from shift_report_checks where report_id=%s and item=%s", rid, it) or [[None]])[0][0]
nk = lambda s, rid: s.one("select count(*) from shift_recon_log where report_id=%s and action='tu_bo_khoa' and reason like 'Web bỏ dấu%%'", rid)
def moi(**k): s = S(); nen(s); r = ca(s, **k); s.call('ql1', 'app_stc_tick', r, 'ld', True); return s, r
for it, kk in (('chuyen_khoan', 'nh'), ('tien_mat', 'lech')):
    for v in (134000, -134000, 5001, 5000, -5000):
        for du, fn in ((False, 'app_ds2_confirm'), (False, 'app_stc_ds_close'), (True, 'app_ds2_finish')):
            s, r = moi(**{kk: v}); tu_duyet(s, r, [it], du)
            a = s.call('ql1', fn, r, *([['nhan_su', 'ban_giao', 'nhap_hang'], ['anh', 'sot', 'that', 'goi']] if du else []))
            ten = f'{fn} {it} {v}'
            kq_(ten + ': không báo khoá', 'KHOÁ' not in str(a[1]), a)
            lon = abs(v) > 5000
            if a[0]:
                kq_(ten + ': kết quả', kq(s, r, it) == (('thua' if v > 0 else 'thieu', abs(v), False) if lon else ('khop', 0, True)), kq(s, r, it))
                kq_(ten + ': dấu + nhật ký', (au(s, r, it), nk(s, r)) == ((0, 1) if lon else (1, 0)), (au(s, r, it), nk(s, r)))
            else:
                kq_(ten + ': chỉ dừng vì lệch chưa xử lý', du and lon and 'lệch chưa' in a[1], a)
                kq_(ten + ': dừng thì hoàn lại hết', (kq(s, r, it)[0], au(s, r, it), nk(s, r)) == ('khop', 1, 0))
            s.rb()
    # thiếu đã trừ lương hết: giữ nguyên tiền đã chia
    for du, fn in ((False, 'app_ds2_confirm'), (True, 'app_ds2_finish')):
        s = S(); nen(s); a, _ = dung(s, it, 'tl'); cu = tl(s, a); tu_duyet(s, a, [it], du)
        x = s.call('ql1', fn, a, *([['nhan_su', 'ban_giao', 'nhap_hang'], ['anh', 'sot', 'that', 'goi']] if du else []))
        kq_(f'{fn} {it} đã trừ lương: giữ nguyên tiền chia, không báo khoá', cu and tl(s, a) == cu and 'KHOÁ' not in str(x[1]), (x, cu, tl(s, a))); s.rb()
# người không có quyền, tháng chốt: vẫn chặn, dấu còn nguyên
s, r = moi(nh=134000); tu_duyet(s, r, ['chuyen_khoan'], False)
for who in ('nv1', 'kt', 'ql2'):
    x = s.call(who, 'app_ds2_confirm', r); kq_(f'{who} vẫn bị chặn', not x[0] and au(s, r, 'chuyen_khoan') == 1, x)
x = s.call('ql1', 'app__ca_bo_dau_tu_duyet', r, 'chuyen_khoan', 134000)
kq_('web không gọi thẳng được hàm bỏ dấu', s.one("select not has_function_privilege('authenticated','app__ca_bo_dau_tu_duyet(bigint,text,bigint)','execute')")); s.rb()
s, r = moi(nh=134000); tu_duyet(s, r, ['chuyen_khoan'], False)
x = s.call('ql1', 'app_ca_result_clear', r, 'chuyen_khoan'); kq_('đường khác vẫn khoá', not x[0] and au(s, r, 'chuyen_khoan') == 1, x); s.rb()
print('HỎNG', len(HONG)); sys.exit(bool(HONG))
