# Bài thử cầu nối "web thử trên Mac ↔ bản sao số thật" (Task 1 — kế hoạch Chốt lương theo ngày).
# Chạy: ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/thu_cau.py
# Dựng lại bản sao milano_bln từ bản gốc (lay.sh bln --moi), bật dung_web.sh ở cổng riêng, kiểm 5 ý C1–C5.
# Không in số liệu thật: chỉ in ĐẠT / LỖI và số dòng.
import json
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

H = os.path.dirname(os.path.abspath(__file__))
TIEN = os.path.expanduser('~/Milano_tien_ich')
CONG = int(os.environ.get('CONG', '8952'))   # khác 8942 để không đụng web thử anh đang mở
TEN = os.environ.get('BAN_SAO', 'bln')
THANG = time.strftime('%Y-%m')
dat, hong = [], []


def y(ten, ok, ghi=''):
    (dat if ok else hong).append(ten)
    print(('ĐẠT ' if ok else 'LỖI ') + ten + (' — ' + ghi if ghi else ''), flush=True)


def goi(fn, args, vai='chu'):
    req = urllib.request.Request(f'http://127.0.0.1:{CONG + 1}/rpc/{fn}', data=json.dumps({'args': args, 'vai': vai}).encode(),
                                 headers={'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b'null')
        except ValueError:
            return e.code, None


def cho_cong(c, giay=60):
    het = time.time() + giay
    while time.time() < het:
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', c)) == 0:
                return True
        time.sleep(0.3)
    return False


subprocess.run([f'{TIEN}/ban_sao/lay.sh', TEN, '--moi'], check=True)
goc = os.environ.get('TMPDIR') or None
web = tempfile.mkdtemp(prefix='web_thu_', dir=goc)
nhat_ky = open(os.path.join(web + '_nk.txt'), 'w')
p = subprocess.Popen(['bash', os.path.join(H, 'dung_web.sh'), web, TEN, str(CONG)], stdout=nhat_ky, stderr=subprocess.STDOUT, start_new_session=True)
try:
    if not (cho_cong(CONG) and cho_cong(CONG + 1)):
        y('C0 dung_web.sh bật được web + cầu nối', False, 'không mở cổng — xem ' + web + '_nk.txt')
        raise SystemExit(1)
    # C2: vai qlt → app_me trả vai quản lý tổng
    st, me = goi('app_me', {}, 'qlt')
    y('C2 app_me vai qlt', st == 200 and isinstance(me, dict) and me.get('role') == 'ql_tong', f'HTTP {st}, vai {me.get("role") if isinstance(me, dict) else me}')
    # C3: bật / tắt khoá thử bằng app_bc_hrm_xong, đọc lại bằng app_bc_hrm
    st1, _ = goi('app_bc_hrm_xong', {'p_month': THANG, 'p_k': 'blz:1', 'p_xong': True})
    st2, b1 = goi('app_bc_hrm', {'p_month': THANG})
    co = isinstance(b1, dict) and 'blz:1' in (b1.get('xong') or [])
    st3, _ = goi('app_bc_hrm_xong', {'p_month': THANG, 'p_k': 'blz:1', 'p_xong': False})
    st4, b2 = goi('app_bc_hrm', {'p_month': THANG})
    het = isinstance(b2, dict) and 'blz:1' not in (b2.get('xong') or [])
    y('C3 bật / tắt khoá thử', (st1, st2, st3, st4) == (200, 200, 200, 200) and co and het, f'HTTP {st1},{st2},{st3},{st4} · thấy khi bật {co} · hết khi tắt {het}')
    # C4: hàm không có → HTTP 400 có message
    st, e = goi('app_khong_co', {})
    y('C4 hàm không có → 400', st == 400 and isinstance(e, dict) and bool(e.get('message')), f'HTTP {st}')
    # C1: vai chu mở trang lương theo ngày → có dòng, không lỗi
    from playwright.sync_api import sync_playwright
    BAT_LOI = """window.__ERR = [];
      window.addEventListener('error', (e) => window.__ERR.push('error: ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
      window.addEventListener('unhandledrejection', (e) => window.__ERR.push('reject: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
      const ce = console.error; console.error = (...a) => { window.__ERR.push('console: ' + a.map((x) => x && x.stack || String(x)).join(' ')); ce(...a); };
      window.alert = (m) => window.__ERR.push('alert: ' + m);"""
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        pg = br.new_page(viewport={'width': 1366, 'height': 900})
        pg.add_init_script(BAT_LOI)
        pg.goto(f'http://127.0.0.1:{CONG}/index.html?vai=chu#/quan-ly/chot-thang/luong-ngay?thang={THANG}')
        n, err = 0, []
        het_gio = time.time() + 150
        while time.time() < het_gio:
            n = pg.evaluate("document.querySelectorAll('#bln-than tr td, tr.bln-dong').length")
            err = pg.evaluate('window.__ERR || []')
            if n or err:
                break
            time.sleep(1)
        time.sleep(1.5)
        err = pg.evaluate('window.__ERR || []')
        y('C1 trang lương theo ngày có dòng, không lỗi', n > 0 and not err, f'{n} ô bảng · lỗi: {err[:3]}')
        br.close()
    # C5: không cho chạy trên bản gốc
    with tempfile.TemporaryDirectory(dir=goc) as w2:
        r = subprocess.run(['bash', os.path.join(H, 'dung_web.sh'), w2, 'goc', str(CONG + 10)], capture_output=True, text=True, timeout=60)
    y('C5 từ chối bản gốc', r.returncode != 0, f'mã thoát {r.returncode}')
finally:
    if p.poll() is None:
        try:
            os.killpg(p.pid, signal.SIGTERM)
        except (ProcessLookupError, PermissionError):
            pass
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGKILL)
    nhat_ky.close()

print(f'HỎNG {len(hong)}/{len(dat) + len(hong)}: {", ".join(hong)}' if hong or len(dat) < 5 else f'ĐẠT {len(dat)}/5', flush=True)
sys.exit(1 if hong or len(dat) < 5 else 0)
