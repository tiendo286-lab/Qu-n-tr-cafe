# Cầu nối web thử ↔ bản sao số thật trên Mac (CHỈ 127.0.0.1, CHỈ milano_<tên>, không bao giờ máy chủ thật).
#   python3 cau_bs.py --db milano_bln --cong 8943 --web http://127.0.0.1:8942 [--tinh <thư mục web> --cong-tinh 8942]
#   POST /rpc/<app_*>   {"args": {...}, "vai": "chu|qlt|ql"}  → JSON kết quả; lỗi → HTTP 400 {message, code, details, hint}
#   POST /sel/<bảng>    {"spec": {...}, "vai": ...}            → {"rows": [...], "count": n}  (chỉ đọc)
# Mỗi lời gọi là một lần psql trong một giao dịch: đặt request.jwt.claims (sub = tài khoản của vai) rồi set role authenticated,
# nên quyền + RLS giống máy chủ thật. Tham số đi qua stdin trong chuỗi $tag$…$tag$ (không giới hạn độ dài).
import argparse
import json
import os
import re
import secrets
import subprocess
import sys
import threading
from functools import partial
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer

PSQL = os.path.expanduser('~/Milano_tien_ich/pg17/bin/psql')
ap = argparse.ArgumentParser()
ap.add_argument('--db', required=True)
ap.add_argument('--cong', type=int, required=True)
ap.add_argument('--web', default='*')
ap.add_argument('--tinh', help='thư mục web thử: phục vụ luôn trang web ở --cong-tinh (không cho trình duyệt giữ bản cũ)')
ap.add_argument('--cong-tinh', type=int)
A = ap.parse_args()
if not re.fullmatch(r'milano_[a-zA-Z0-9_]+', A.db) or A.db == 'milano_goc':
    sys.exit('Chỉ nối bản riêng milano_<tên> (không dùng milano_goc).')

VAI = {'chu': "system_role = 'chu' order by last_login_at desc nulls last, id",
       'qlt': "system_role = 'ql_tong' order by id",
       'ql': "system_role = 'ql' order by id"}
_tk, _khoa = {}, threading.Lock()


def psql(sql):
    return subprocess.run([PSQL, '-h', '127.0.0.1', '-p', '54317', '-U', 'postgres', '-X', '-q', '-A', '-t', '-1',
                           '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-d', A.db],
                          input=sql, capture_output=True, text=True)


def chuoi(s):
    """Chuỗi SQL $tag$…$tag$ an toàn cho mọi nội dung."""
    while True:
        tag = 'c' + secrets.token_hex(6)
        if f'${tag}$' not in s:
            return f'${tag}${s}${tag}$'


def tai_khoan(vai):
    with _khoa:
        if vai not in _tk:
            if vai not in VAI:
                raise ValueError('vai phải là chu | qlt | ql')
            r = psql(f'select auth_user_id from public.accounts where coalesce(locked, 0) = 0 and auth_user_id is not null and {VAI[vai]} limit 1;')
            uid = r.stdout.strip()
            if r.returncode or not uid:
                raise ValueError(f'Bản sao không có tài khoản cho vai {vai}')
            _tk[vai] = uid
        return _tk[vai]


def loi_psql(err):
    m = re.search(r'ERROR:\s+(?:([0-9A-Z]{5}):\s+)?(.*)', err)
    msg = m.group(2).strip() if m else (err.strip() or 'Lỗi không rõ')
    code = (m.group(1) if m else '') or ''
    det = re.search(r'^DETAIL:\s+(.*)$', err, re.M)
    hint = re.search(r'^HINT:\s+(.*)$', err, re.M)
    return {'message': msg, 'code': code, 'details': det.group(1) if det else None, 'hint': hint.group(1) if hint else None}


def chay(vai, cau):
    cl = json.dumps({'sub': tai_khoan(vai), 'role': 'authenticated'})
    sql = (f"select set_config('request.jwt.claims', {chuoi(cl)}, true), set_config('role', 'authenticated', true) \\g /dev/null\n"
           f'{cau};\n')
    r = psql(sql)
    if r.returncode:
        return 400, loi_psql(r.stderr)
    out = r.stdout.strip()
    return 200, (out if out else 'null')


class Cau(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def tra(self, st, body):
        b = body.encode() if isinstance(body, str) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(st)
        self.send_header('content-type', 'application/json; charset=utf-8')
        self.send_header('access-control-allow-origin', A.web)
        self.send_header('content-length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('access-control-allow-origin', A.web)
        self.send_header('access-control-allow-methods', 'POST, OPTIONS')
        self.send_header('access-control-allow-headers', 'content-type')
        self.end_headers()

    def do_POST(self):
        try:
            n = int(self.headers.get('content-length') or 0)
            q = json.loads(self.rfile.read(n) or b'{}')
            vai = q.get('vai') or 'chu'
            m = re.fullmatch(r'/rpc/(app_[a-z0-9_]+)', self.path)
            if m:
                st, body = chay(vai, f'select public.app__cau_goi({chuoi(m.group(1))}, {chuoi(json.dumps(q.get("args") or {}))}::jsonb)')
                return self.tra(st, body)
            m = re.fullmatch(r'/sel/([a-z_][a-z0-9_]*)', self.path)
            if m:
                st, body = chay(vai, f'select public.app__cau_sel({chuoi(m.group(1))}, {chuoi(json.dumps(q.get("spec") or {}))}::jsonb)')
                return self.tra(st, body)
            return self.tra(400, {'message': 'Cầu nối chỉ nhận /rpc/app_* và /sel/<bảng>', 'code': '42501', 'details': None, 'hint': None})
        except Exception as e:   # lỗi của chính cầu nối
            return self.tra(400, {'message': str(e), 'code': 'CAU', 'details': None, 'hint': None})


class Tinh(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('cache-control', 'no-store')
        super().end_headers()


class May(ThreadingHTTPServer):
    # trang gọi dồn hơn chục lời gọi lúc mở: hàng chờ mặc định (5) đầy thì máy Mac từ chối kết nối (trình duyệt báo ERR_CONNECTION_RESET)
    request_queue_size = 128
    daemon_threads = True


if A.tinh:
    web = May(('127.0.0.1', A.cong_tinh), partial(Tinh, directory=A.tinh))
    threading.Thread(target=web.serve_forever, daemon=True).start()
May(('127.0.0.1', A.cong), Cau).serve_forever()
