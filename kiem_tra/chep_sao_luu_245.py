# Bài thử cong_cu/chep_sao_luu bằng máy chủ GIẢ trên máy này. Dùng: python3 kiem_tra/chep_sao_luu_245.py <thư mục tạm trống>
import hashlib, http.server, json, os, subprocess, sys, threading, zipfile, datetime as dt
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SC = os.path.join(G, 'cong_cu', 'chep_sao_luu', 'chep_sao_luu.py')
sys.path.insert(0, os.path.join(G, 'cong_cu', 'khoi_phuc')); from goi_sao_luu import doc_goi
W = os.path.abspath(sys.argv[1]); os.makedirs(W, exist_ok=True); hong = []
def ok(dk, t): print(('ĐẠT  ' if dk else 'HỎNG ') + t); dk or hong.append(t)
P = lambda *a: os.path.join(W, *a)
BM = 'mat-khau-thu-123'; TOKEN = 'token-thu-456'; D = {'employees': ['{"id": %d, "name": "Cà phê"}' % i for i in range(2300)], 'weeks': []}
hom = lambda n=0: (dt.datetime.utcnow() + dt.timedelta(hours=7) - dt.timedelta(days=n)).strftime('%Y-%m-%d 08:00:00')
KE = lambda n=0: {'dang': 'milano-sao-luu-1', 'goi': 7, 'luc': hom(n), 'cot': {}, 'ngoai': [], 'tep': [], 'so_dem': {}, 'bang': {t: {'dong': len(v), 'trang': -(-len(v) // 1000), 'md5': hashlib.md5('\n'.join(v).encode()).hexdigest()} for t, v in D.items()}}
kieu = {'v': ''}; nhan = []
class S(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        p = json.loads(self.rfile.read(int(self.headers['Content-Length'])) or b'{}'); d = self.path; nhan.append(d); ma, r = 200, None
        if 'token' in d: ma, r = (200, {'access_token': TOKEN}) if p.get('password') == BM and kieu['v'] != 'khoa' else (400, {'m': BM})
        elif kieu['v'] == 'chuyen' and 'goi_tao' in d: self.send_response(302); self.send_header('Location', 'http://127.0.0.1:%d/noi-la' % PORT); self.end_headers(); return
        elif self.headers['Authorization'] != 'Bearer ' + TOKEN: ma = 401
        elif 'goi_tao' in d: r = KE()
        elif 'goi_trang' in d:
            v = D[p['p_bang']][p['p_trang'] * 1000:p['p_trang'] * 1000 + 1000]; r = '\n'.join(v[1:] if kieu['v'] == 'thieu' and p['p_trang'] == 2 else v)
            if kieu['v'] == 'loi' and p['p_trang'] == 1: ma = 500
        self.send_response(ma); self.end_headers(); self.wfile.write(json.dumps(r).encode())
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), S); PORT = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
for d in ('luu', 'tai'): os.makedirs(P(d))
open(P('mk'), 'w').write(BM); os.chmod(P('mk'), 0o600)
open(P('osa'), 'w').write('#!/bin/sh\nfor a; do x="$a"; done\nprintf "%s\\n" "$x" >> "' + P('bao') + '"\n'); os.chmod(P('osa'), 0o755); open(P('bao'), 'w')
def chay(**k):
    ch = {'cach': 'may_chu', 'url': 'http://127.0.0.1:%d' % PORT, 'khoa_cong_khai': 'anon', 'email': 'a@thu.invalid', 'tep_mat_khau': P('mk'), 'noi_luu': P('luu'), 'thu_muc_tai_ve': P('tai'), **k}
    json.dump(ch, open(P('ch.json'), 'w')); nhan.clear(); b = len(open(P('bao')).read())
    import time; time.sleep(1.05)
    r = subprocess.run(['/usr/bin/python3', SC, P('ch.json')], capture_output=True, text=True, env={**os.environ, 'MILANO_OSASCRIPT': P('osa')}); o = r.stdout + r.stderr
    ok(BM not in o and TOKEN not in o, '  không in mật khẩu / mã'); return r.returncode, o, open(P('bao')).read()[b:]
z = lambda: sorted(f for f in os.listdir(P('luu')) if f.endswith('.zip')); rac = lambda: [f for f in os.listdir(P('luu')) if 'dang_chep' in f]
m, o, b = chay(); ok(m == 0 and len(z()) == 1 and not b, 'máy chủ: chép được, không báo lỗi · ' + o.strip()); doc_goi(P('luu', z()[0]))
ok(any('app_log' in x for x in nhan) and 'logout' in nhan[-1], 'ghi LOG rồi đăng xuất'); ok(os.stat(P('luu', z()[0])).st_mode & 0o077 == 0, 'tệp chỉ chủ máy đọc được')
for v, chu in (('loi', 'employees'), ('thieu', 'employees'), ('khoa', 'Đăng nhập'), ('chuyen', 'Chụp dữ liệu')):
    kieu['v'] = v; m, o, b = chay(); ok(m == 1 and len(z()) == 1 and not rac() and chu in b and not any('app_log' in x or 'noi-la' in x for x in nhan), 'máy chủ %s → dừng, có thông báo Mac, không để lại tệp, không ghi LOG · %s' % (v, b.strip()))
kieu['v'] = ''
os.chmod(P('mk'), 0o644); m, o, b = chay(); ok(m == 1 and '600' in b, 'tệp mật khẩu ai cũng đọc được → từ chối'); os.chmod(P('mk'), 0o600)
m, o, b = chay(url='http://vidu.invalid'); ok(m == 1 and 'https' in b and not nhan, 'địa chỉ không https → từ chối')
m, o, b = chay(noi_luu=P('khong_co')); ok(m == 1 and 'nơi lưu' in b, 'ổ chưa cắm → báo')
m, o, b = chay(cach='tai_ve'); ok(m == 1 and 'Không thấy gói' in b, 'chưa tải gói → báo')
def dong_goi(p, n):
    with zipfile.ZipFile(p, 'w') as f: f.writestr('KE.json', json.dumps(KE(n))); [f.writestr('du_lieu/%s.jsonl' % t, '\n'.join(v)) for t, v in D.items()]
dong_goi(P('tai', 'DU_LIEU_QUAN_TRI_LICH_LAM_20260101_0800.zip'), 12); m, o, b = chay(cach='tai_ve'); ok(m == 1 and 'ngày tuổi' in b and len(z()) == 1, 'gói quá 8 ngày → báo')
dong_goi(P('tai', 'DU_LIEU_QUAN_TRI_LICH_LAM_20260102_0800.zip'), 1); m, o, b = chay(cach='tai_ve'); ok(m == 0 and len(z()) == 2 and len(os.listdir(P('tai'))) == 2, 'lấy từ thư mục Tải về, không cần khoá, không đụng tệp gốc')
open(P('tai', 'DU_LIEU_QUAN_TRI_LICH_LAM_20260103_0800.zip'), 'w').write('hỏng'); m, o, b = chay(cach='tai_ve'); ok(m == 1 and len(z()) == 2, 'gói hỏng → báo')
# dọn: 12 bản; tệp người khác tạo (cùng mẫu tên), tệp bị sửa, tệp tên khác không bị đụng
so = json.load(open(P('luu', '.milano_sao_luu_so.json')))
for i in range(1, 15):
    t = 'MILANO_SAO_LUU_202001%02d_080000.zip' % i; open(P('luu', t), 'w').write(str(i)); so[t] = hashlib.sha256(str(i).encode()).hexdigest()
open(P('luu', 'MILANO_SAO_LUU_20200101_080000.zip'), 'w').write('người khác sửa'); open(P('luu', 'MILANO_SAO_LUU_20190101_080000.zip'), 'w').write('của người khác'); open(P('luu', 'anh_quan.zip'), 'w').write('x')
so['../mk'] = hashlib.sha256(BM.encode()).hexdigest(); json.dump(so, open(P('luu', '.milano_sao_luu_so.json'), 'w'))
m, o, b = chay(); c = z(); ok(m == 0 and 'anh_quan.zip' in c and 'MILANO_SAO_LUU_20190101_080000.zip' in c and 'MILANO_SAO_LUU_20200101_080000.zip' in c and os.path.exists(P('mk')), 'dọn không đụng tệp lạ / tệp đã bị sửa / đường dẫn ngoài')
ok(len([x for x in c if x not in ('anh_quan.zip', 'MILANO_SAO_LUU_20190101_080000.zip', 'MILANO_SAO_LUU_20200101_080000.zip')]) == 12, 'giữ đúng 12 bản (%d tệp trong thư mục)' % len(c))
print('KẾT QUẢ:', 'ĐẠT HẾT' if not hong else 'HỎNG: %s' % hong); sys.exit(1 if hong else 0)
