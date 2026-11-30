# Chạy 1 bài thử Chrome bằng Playwright (thời gian thật, không cần --virtual-time-budget).
# Cài 1 lần: python3 -m venv <thư mục>/venv && <thư mục>/venv/bin/pip install playwright   (dùng Chrome có sẵn trên máy)
# Dùng:  kiem_tra/trinh_duyet/chuan_bi.sh <thư mục tạm> [--dao-tao-gia]
#        <venv>/bin/python kiem_tra/trinh_duyet/chay_pw.py <thư mục tạm> "role=chu&script=flow_ln167" [--phone] [--timeout 180]
# --phone: mở test/phone.html (khung 390px). In kết quả #ketqua; mã thoát 1 nếu có lỗi (errs) hoặc hết giờ.
# 30/11 (anh Tiến: "làm việc của em"): trang kẹt hẳn vẫn tự hết giờ; bị ngắt từ ngoài thì tắt sạch Chrome + driver rồi mới thoát (mã 142). Bài thử của công cụ: thu_chay_pw.py
import sys, json, re, threading, functools, http.server, socketserver, os, signal, subprocess
from playwright.sync_api import sync_playwright, TimeoutError as HetGio

class May(socketserver.ThreadingTCPServer):
    daemon_threads = True
    request_queue_size = 128   # mặc định 5: lúc máy bận, Chrome xin hàng trăm tệp một lúc thì kết nối bị bỏ rơi, trang tải quá 30 giây

def don_dep():   # tắt mọi tiến trình con cháu (driver Playwright, Chrome) — không để mồ côi làm chậm lượt sau
    b = {}
    for x in subprocess.run(['ps', 'axo', 'pid=,ppid='], capture_output=True, text=True).stdout.split('\n'):
        if x.strip(): c, g = x.split(); b.setdefault(int(g), []).append(int(c))
    ds, cho = [], [os.getpid()]
    while cho:
        for c in b.get(cho.pop(), []): ds.append(c); cho.append(c)
    for c in reversed(ds):
        try: os.kill(c, signal.SIGKILL)
        except OSError: pass

def thoat(ma):   # thoát ngay, không đợi ai
    sys.stdout.flush(); don_dep(); os._exit(ma)

def ngat(chu, ma, logs=()):
    print(chu); [print(' ', l) for l in list(logs)[-15:]]; thoat(ma)

def in_ket_qua(txt, logs, url):   # → mã thoát
    if txt is None:
        print('HẾT GIỜ — không có kết quả', url); [print(' ', l) for l in logs[-15:]]; return 1
    try: out = json.loads(txt)
    except Exception: print(txt); return 1
    bad = False
    for o in out:
        if isinstance(o, str):   # một số bài đẩy thẳng 1 dòng chữ
            f = bool(re.search(r'FAIL|LỖI|Lỗi|Error|hỏng|không đạt|THẤT BẠI', o)) and not re.search(r'0 hỏng|0 lỗi', o)
            bad = bad or f; print(('LỖI  ' if f else 'ĐẠT  ') + o[:1500]); continue
        if 'errs' in o or 'route' in o:
            errs = o.get('errs') or []
            print(('LỖI  ' if errs else 'ĐẠT  ') + str(o.get('route')) + ' — ' + str(o.get('title'))[:1500])
        else:   # kiểu {ten: {ok: [...], fail: [...]}} của các bài flow_stc*
            errs = []
            for k, v in o.items():
                if isinstance(v, dict) and ('fail' in v or 'ok' in v):
                    f = v.get('fail') or []; errs += f
                    print(('LỖI  ' if f else 'ĐẠT  ') + f'{k} — {len(v.get("ok") or [])} đạt, {len(f)} hỏng')
                else: print('     ', k, json.dumps(v, ensure_ascii=False)[:1500])
        bad = bad or bool(errs)
        for e in errs: print('   ✗', str(e)[:1500])
    if logs: print('Console:', *logs[-10:], sep='\n  ')
    return 1 if bad else 0

def main():
    a = sys.argv[1:]
    root, params = a[0], a[1]
    phone = '--phone' in a
    tmo = int(a[a.index('--timeout') + 1]) if '--timeout' in a else 180
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    srv = May(('127.0.0.1', 0), functools.partial(Q, directory=root))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{port}/' + ('test/phone.html' if phone else 'index.html') + '?auto=1&' + params
    logs, txt = [], None
    for g in (signal.SIGALRM, signal.SIGTERM, signal.SIGINT): signal.signal(g, lambda n, f: ngat(f'BỊ NGẮT từ ngoài (tín hiệu {n}) — {url}', 142))
    def canh(giay, viec):   # hẹn giờ ở luồng riêng: trang kẹt hẳn thì mọi lệnh của Playwright đứng theo (kể cả lệnh có timeout), chỉ luồng riêng thoát được
        t = threading.Timer(giay, viec); t.daemon = True; t.start(); return t
    cuoi = canh(tmo + 8, lambda: ngat(f'HẾT GIỜ — trang kẹt, không trả lời {url}', 1, logs))
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        ctx = b.new_context(viewport={'width': 430 if phone else 1280, 'height': 900})
        pg = ctx.new_page()
        pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}') if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: logs.append(f'pageerror: {e}'))
        pg.on('dialog', lambda d: d.accept())
        try:
            pg.goto(url, timeout=min(tmo, 90) * 1000, wait_until='commit')
            txt = pg.wait_for_function("() => document.querySelector('#ketqua')?.textContent || false", timeout=tmo * 1000, polling=300).json_value()
        except HetGio: pass
        cuoi.cancel()
        canh(15, lambda: thoat(in_ket_qua(txt, logs, url)))   # Chrome không chịu đóng: in kết quả rồi thoát luôn
        b.close()
    ma = in_ket_qua(txt, logs, url); sys.stdout.flush(); os._exit(ma)

main()
