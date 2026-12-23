# Bài thử "web chạy ổn định" — chạy ĐÚNG mã thật trong docs/ (sb.js thật + thư viện thật trong docs/lib); mọi lệnh tới máy chủ bị chặn và trả lời giả ngay trong trình duyệt.
# Dùng: <venv>/bin/python kiem_tra/trinh_duyet/thu_on_dinh.py <thư mục docs> <ý cách nhau bởi dấu phẩy | tat> [--webkit] [--phone]
# Ý: cdn phong cham lenh phien khac tuDX phien349 ban index noim loi ck selall
import sys, json, re, threading, functools, http.server, socketserver, os, time, base64, shutil, tempfile, traceback
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(sys.argv[1]); Y = sys.argv[2].split(','); PHONE = '--phone' in sys.argv; WK = '--webkit' in sys.argv
VER = json.load(open(ROOT + '/version.json'))['v']
MOI = '2099.01.01.1'
st = {'index': ROOT, 'root': ROOT, 'noim': False, 'treo': None}
class Q(http.server.SimpleHTTPRequestHandler):   # máy chủ như GitHub Pages: nhớ đệm 600 giây
    protocol_version = 'HTTP/1.0'
    def log_message(self, *x): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    def translate_path(self, p):
        r = st['index'] if p.split('?')[0] in ('/', '/index.html') else st['root']
        return os.path.join(r, p.split('?')[0].lstrip('/') or 'index.html')
    def do_GET(self):
        if st['noim'] and self.path.split('?')[0] in ('/', '/index.html'):
            b = re.sub(r'<script type="importmap">.*?</script>', '', open(ROOT + '/index.html', encoding='utf-8').read(), flags=re.S).encode()
            self.send_response(200); self.send_header('content-type', 'text/html'); self.end_headers(); self.wfile.write(b); return
        return super().do_GET()
class May(socketserver.ThreadingTCPServer): daemon_threads = True; request_queue_size = 128
srv = May(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*'}
def J(r, body, status=200): r.fulfill(status=status, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps(body))
def ME(i=3, role='nv', **k): return {'account_id': i, 'employee_id': i, 'role': role, 'must_change': False, 'code': f'NV{i}', 'name': f'Người thử {i}', 'perms': {p: True for p in (['chot_ca', 'nhan_viec', 'xem_lich_minh'] if role == 'nv' else ['doi_soat', 'ke_toan', 'nhan_viec', 'hop_giao_viec'])}, **k}
def sess(exp=None, uid='u1'):
    exp = exp or int(time.time()) + 3600; e = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    return {'access_token': f"{e({'alg':'HS256','typ':'JWT'})}.{e({'sub':uid,'exp':exp,'role':'authenticated'})}.x", 'refresh_token': 'r1', 'expires_in': 3600, 'expires_at': exp, 'token_type': 'bearer', 'user': {'id': uid, 'aud': 'authenticated', 'email': uid + '@milano.invalid'}}
HTML502 = '<!DOCTYPE html><html><head><title>502: Bad gateway</title></head><body><h1>Bad gateway</h1></body></html>'
LOI = {'57014': (500, {'code': '57014', 'message': 'canceling statement due to statement timeout'}), '55P03': (500, {'code': '55P03', 'message': 'canceling statement due to lock timeout'}),
  '40P01': (500, {'code': '40P01', 'message': 'deadlock detected'}), '53300': (500, {'code': '53300', 'message': 'sorry, too many clients already'}), 'PGRST002': (503, {'code': 'PGRST002', 'message': 'Could not query the database for the schema cache. Retrying.'}),
  'PGRST003': (504, {'code': 'PGRST003', 'message': 'Timed out acquiring connection from connection pool.'}), 'PGRST202': (404, {'code': 'PGRST202', 'message': 'Could not find the function public.app_ht_create'}),
  '23505': (409, {'code': '23505', 'message': 'duplicate key value violates unique constraint "x"'}), '22P02': (400, {'code': '22P02', 'message': 'invalid input syntax for type bigint: "abc"'}), '22003': (400, {'code': '22003', 'message': 'value "9" is out of range for type bigint'}),
  '429': (429, {'message': 'Request rate limit reached'}), '502 HTML': (502, HTML502), '540': (540, {'message': 'Project paused'}), '403 HTML': (403, '<html><body>Access denied</body></html>'), '23503 lạ': (409, {'code': '23503', 'message': 'update or delete on table "x" violates foreign key constraint'}), 'mất mạng': 'abort'}
def tra(r, e):
    if e == 'abort': r.abort('internetdisconnected')
    else: r.fulfill(status=e[0], headers={**CORS, 'content-type': 'application/json' if not isinstance(e[1], str) else 'text/html'}, body=e[1] if isinstance(e[1], str) else json.dumps(e[1]))
VIET = re.compile('[À-ỹ]')
dat = hong = 0
def ok(x, ten, them=''):
    global dat, hong
    if x: dat += 1; print('ĐẠT ', ten, flush=True)
    else: hong += 1; print('HỎNG', ten, '|', str(them)[:400], flush=True)

with sync_playwright() as p:
    b = p.webkit.launch(headless=True) if WK else p.chromium.launch(channel='chrome', headless=True, args=['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'])
    def moi(mode=None, login=True, me=None, uid='u1', url=U):
        ctx = b.new_context(viewport={'width': 390 if PHONE else 1280, 'height': 844}); pg = ctx.new_page(); pg.set_default_timeout(15000)
        x = {'mode': mode or (lambda u, r: None), 'me': me or ME(), 'calls': [], 'dlg': [], 'errs': [], 'js': []}
        pg.on('dialog', lambda d: (x['dlg'].append(d.message), d.accept())); pg.on('pageerror', lambda e: x['errs'].append(str(e)[:200]))
        ctx.on('request', lambda q: x['js'].append(q.url) if '/js/' in q.url else None)
        def h(r):
            u = r.request.url; x['calls'].append(u.split('supabase.co')[1][:90])
            if r.request.method == 'OPTIONS': return r.fulfill(status=200, headers=CORS)
            if x['mode'](u, r) is not None: return
            if u.endswith('/rpc/app_me'): return J(r, x['me'])
            if '/rpc/app_ht_list' in u: return J(r, {'rows': [], 'can_manage': False})
            if '/rpc/app_ht_unread' in u: return J(r, 0)
            if '/rpc/app_viec_reminder' in u: return J(r, {'open': 0, 'to_review': 0})
            if '/rpc/app_gh_inbox' in u or '/rpc/app_gh_bu_inbox' in u: return J(r, {'rows': [], 'my_branches': [], 'owed': []})
            if '/logout' in u: return r.fulfill(status=204, headers=CORS)
            if '/rpc/app_login_email' in u: return J(r, {'email': 'a@milano.invalid'})
            if '/auth/v1/token' in u: return J(r, sess(uid=x.get('uid2', uid)))
            if '/auth/v1/user' in u: return J(r, sess()['user'])
            if '/rest/v1/' in u and '/rpc/' not in u: return r.fulfill(status=200, headers={**CORS, 'content-type': 'application/json', 'content-range': '0-0/0'}, body='[]')
            return J(r, [])
        ctx.route(re.compile(r'https://[^/]*supabase\.co/.*'), h)
        ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, headers={'content-type': 'text/css'}, body=''))
        if login: ctx.add_init_script("try{ if(!localStorage.getItem('da_dat')){ localStorage.setItem('milano-lich-lam', %s); localStorage.setItem('da_dat','1'); } }catch(e){}" % json.dumps(json.dumps(sess(uid=uid))))
        x.update(ctx=ctx, pg=pg); return x
    T = lambda pg: pg.evaluate("document.getElementById('root').innerText.replace(/\\s+/g,' ')")
    def vao(x, hash_='#/ho-tro', cho='#ht-new'):
        x['pg'].goto(U + hash_, wait_until='commit'); x['pg'].wait_for_selector(cho)
    def go_chu(pg): pg.fill('#ht-new [name=title]', 'Tiêu đề đang gõ'); pg.fill('#ht-new [name=body]', 'Nội dung đang gõ')

    def t_cdn():
        x = moi(login=False); x['ctx'].route(re.compile(r'https://(cdn|unpkg|cdnjs|esm).*'), lambda r: r.abort())
        x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#login-form'); ok(True, 'CDN bị chặn: vẫn lên màn đăng nhập')
        pg = x['pg']
        ok(pg.evaluate("async()=>{const m=await import('./js/excel.js?v=%s'); const X=await m.xlsx(); return X.version}" % VER) == '0.18.5', 'Excel đọc từ thư viện trong kho')
        ok(pg.evaluate("""async()=>{ const u=await import('./js/ui.js?v=%s'); await u.loadScript('lib/jszip-3.10.1/jszip.min.js'); await u.loadScript('lib/sql.js-1.10.3/sql-wasm.js');
          const S=await initSqlJs({locateFile:(f)=>'lib/sql.js-1.10.3/'+f}); const d=new S.Database(); return JSZip.version+' '+d.exec('select 1+1')[0].values[0][0]; }""" % VER) == '3.10.1 2', 'jszip + sql.js (kèm wasm) chạy từ kho')
        ok(not [u for u in x['js'] if 'cdn' in u], 'không gọi ra CDN nào'); ok(not x['errs'], 'không lỗi console', x['errs']); x['ctx'].close()
    def t_phong():
        x = moi(login=False); x['ctx'].route(re.compile(r'https://fonts\..*'), lambda r: None)   # treo mãi
        t = time.time(); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#login-form', timeout=9000); ok(True, f'Phông chữ treo: web vẫn lên ({time.time()-t:.1f} giây)'); x['ctx'].close()
        x = moi(login=False); x['ctx'].route(re.compile(r'https://fonts\.googleapis.*'), lambda r: r.fulfill(status=200, headers={'content-type': 'text/css'}, body='body{--phong-ok:1}'))
        x['pg'].goto(U, wait_until='load'); x['pg'].wait_for_selector('#login-form'); x['pg'].wait_for_timeout(300)
        ok(x['pg'].evaluate("getComputedStyle(document.body).getPropertyValue('--phong-ok').trim()") == '1', 'Mạng tốt: tệp phông vẫn được áp dụng'); x['ctx'].close()
    def t_cham():
        x = moi(); x['ctx'].route(re.compile(r'/js/data\.js'), lambda r: None); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_timeout(8500)
        ok(x['pg'].query_selector('#mo-lau') is None, 'chưa tới 10 giây: chưa hiện câu báo'); x['pg'].wait_for_selector('#mo-lai', timeout=5000)
        ok('Web chưa mở được' in T(x['pg']), 'tệp web treo: quá 10 giây có câu tiếng Việt + nút Tải lại'); x['ctx'].unroute(re.compile(r'/js/data\.js'))
        x['ctx'].close()
        x = moi(lambda u, r: 1 if u.endswith('/rpc/app_me') else None); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#mo-lai', timeout=13000); ok(True, 'máy chủ không trả lời (hết giờ): sau 10 giây có nút Tải lại')
        x['mode'] = lambda u, r: None; x['pg'].click('#mo-lai'); x['pg'].wait_for_selector('main.main'); ok(True, 'máy chủ hồi lại, bấm Tải lại: vào được'); x['ctx'].close()
        x = moi(lambda u, r: (tra(r, (502, HTML502)), 1)[1] if u.endswith('/rpc/app_me') else None); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#thu-lai')
        ok('<' not in T(x['pg']) and 'bận' in T(x['pg']), 'mở web lúc 502 HTML: câu Việt, giữ phiên, nút Thử lại (C46)', T(x['pg'])); x['mode'] = lambda u, r: None; x['pg'].click('#thu-lai'); x['pg'].wait_for_selector('main.main'); ok(True, 'bấm Thử lại thì vào được'); x['ctx'].close()
    def t_lenh():
        x = moi(); vao(x); pg = x['pg']
        for k, e in LOI.items():
            x['mode'] = lambda u, r, e=e: (tra(r, e), 1)[1] if '/rpc/app_ht_create' in u else None
            go_chu(pg); pg.click('#ht-new button'); pg.wait_for_timeout(700)
            t = pg.evaluate("(document.getElementById('saved-indicator')?.innerText||'')+'|'+[...document.querySelectorAll('.alert.error')].filter(a=>!a.hidden).map(a=>a.innerText).join('|')") + '|' + '|'.join(x['dlg']); x['dlg'].clear()
            ok(VIET.search(t) and not re.search(r'<[a-z!]|canceling|deadlock|constraint|syntax|schema|Request rate|undefined', t), f'lưu gặp {k} → câu Việt', t)
            ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', f'   {k}: chữ đang gõ còn nguyên')
        x['mode'] = lambda u, r: (tra(r, (400, {'code': 'P0001', 'message': 'Ten <B> khong hop le: ca C2'})), 1)[1] if '/rpc/app_ht_create' in u else None
        ok(pg.evaluate("async()=>{const m=await import('./js/sb.js?v=%s'); try{ await m.rpc('app_ht_create',{}) }catch(e){ return e.message } }" % VER) == 'Ten <B> khong hop le: ca C2', 'câu do máy chủ mình viết: giữ nguyên')
        ok(pg.evaluate("async()=>(await import('./js/sb.js?v=%s')).viError(new TypeError('Importing a module script failed.'))" % VER).startswith('Chưa tải được'), 'câu của Safari ra tiếng Việt (a10.4)')
        x['mode'] = lambda u, r: (r.abort(), 1)[1] if '/functions/v1/admin' in u else None
        t = pg.evaluate("async()=>{const m=await import('./js/sb.js?v=%s'); try{ await m.adminFn('x') }catch(e){ return e.message } }" % VER); ok('Không kết nối' in t, 'cấp mật khẩu lúc mất mạng: không báo nhầm "chưa cài hàm"', t)
        x['ctx'].close()
        # đăng nhập / đổi mật khẩu (a10.5)
        for k, pat, e in [('đổi mã mất mạng', 'app_login_email', 'abort'), ('kiểm mật khẩu mất mạng', '/auth/v1/token', 'abort'), ('kiểm mật khẩu 502', '/auth/v1/token', (502, HTML502)), ('app_me mất mạng', '/rpc/app_me', 'abort'), ('app_me 57014', '/rpc/app_me', LOI['57014']), ('ghi giờ vào mất mạng', 'app_touch_login', 'abort')]:
            x = moi(lambda u, r, e=e, pat=pat: (tra(r, e), 1)[1] if pat in u else None, login=False); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#login-form')
            x['pg'].fill('#ma', '88'); x['pg'].fill('#mat_khau', 'matkhau1'); x['pg'].click('#login-btn'); x['pg'].wait_for_timeout(1800)
            t = x['pg'].evaluate("document.getElementById('login-err')?.innerText||document.getElementById('root').innerText")
            ok(VIET.search(t) and 'không còn hoạt động' not in t and 'không đúng' not in t and '{}' not in t, f'đăng nhập, {k}: đúng lý do', t); x['ctx'].close()
        x = moi(lambda u, r: (r.abort(), 1)[1] if '/auth/v1/token' in u else None); vao(x, '#/doi-mat-khau', '#pw-form'); pg = x['pg']; pg.fill('#cu', 'dung-mat-khau'); pg.fill('#moi', 'matkhau2'); pg.fill('#lai', 'matkhau2'); pg.click('#pw-btn'); pg.wait_for_timeout(1800)
        t = pg.evaluate("document.getElementById('pw-err')?.innerText"); ok('không đúng' not in (t or '') and 'Kiểm tra mạng' in (t or ''), 'đổi mật khẩu lúc mất mạng: đúng lý do', t); x['ctx'].close()
    def thu_hoi(x):   # thẻ hết hạn, làm mới bị từ chối
        x['mode'] = lambda u, r: (J(r, {'code': 400, 'error_code': 'refresh_token_not_found', 'msg': 'Invalid Refresh Token: Refresh Token Not Found'}, 400), 1)[1] if 'grant_type=refresh_token' in u else (tra(r, (401, {'code': '42501', 'message': 'permission denied for function app_ht_create'})), 1)[1] if 'app_ht_create' in u else None   # máy chủ thật từ chối lệnh không kèm thẻ
        x['pg'].evaluate("(s)=>localStorage.setItem('milano-lich-lam',s)", json.dumps(sess(int(time.time()) - 10)))
    KIN = "(()=>{const d=document.querySelector('#het-phien').closest('dialog').getBoundingClientRect(); return d.left<=0&&d.top<=0&&d.width>=innerWidth-1&&d.height>=innerHeight-1})()"
    def t_phien():
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); thu_hoi(x); pg.click('#ht-new button'); pg.wait_for_selector('#het-phien')
        ok(True, 'phiên bị thu hồi lúc Lưu: hiện hộp "Phiên đã hết"'); ok('#/ho-tro' in pg.url, 'vẫn ở đúng trang'); ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'chữ đang gõ còn nguyên'); ok(pg.evaluate(KIN), 'hộp phủ kín màn hình, không lộ trang bên dưới')
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'không tràn ngang')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200); ok(pg.query_selector('#het-phien'), 'phím Esc không đóng được hộp')
        n = len([c for c in x['calls'] if 'app_ht_create' in c]); pg.evaluate("document.querySelector('#ht-new button').click()"); pg.wait_for_timeout(500); ok(len([c for c in x['calls'] if 'app_ht_create' in c]) == n, 'trong lúc chờ không gửi gì lên máy chủ')
        x['mode'] = lambda u, r: (J(r, {'code': 400, 'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'}, 400), 1)[1] if 'grant_type=password' in u else None
        pg.fill('#hp-mk', 'sai'); pg.click('#hp-vao'); pg.wait_for_selector('#hp-loi:not([hidden])'); ok('không đúng' in pg.inner_text('#hp-loi'), 'sai mật khẩu: báo trong hộp')
        x['mode'] = lambda u, r: (r.abort(), 1)[1] if '/auth/v1/token' in u else None
        pg.click('#hp-vao'); pg.wait_for_timeout(1500); ok('mạng' in pg.inner_text('#hp-loi'), 'mất mạng: báo đúng lý do, hộp còn', pg.inner_text('#hp-loi'))
        x['mode'] = lambda u, r: (r.abort(), 1)[1] if '/rpc/app_me' in u else None
        pg.click('#hp-vao'); pg.wait_for_timeout(1800); ok(pg.query_selector('#het-phien') and pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'app_me lỗi: hộp còn, chữ còn')
        x['mode'] = lambda u, r: None; pg.fill('#hp-mk', 'dung'); pg.click('#hp-vao'); pg.wait_for_selector('#het-phien', state='detached')
        ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ' and '#/ho-tro' in pg.url, 'cùng tài khoản: làm tiếp, chữ còn nguyên')
        pg.click('#ht-new button'); pg.wait_for_timeout(700); ok(len([c for c in x['calls'] if 'app_ht_create' in c]) > n, 'bấm Lưu lại: gửi được'); ok(not x['errs'], 'không lỗi console', x['errs']); x['ctx'].close()
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); x['mode'] = lambda u, r: (tra(r, (401, {'code': 'PGRST301', 'message': 'JWT expired'})), 1)[1] if 'app_ht_create' in u else None
        pg.click('#ht-new button'); pg.wait_for_selector('#het-phien'); ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'máy chủ trả 401: cũng hiện hộp, chữ còn'); x['ctx'].close()
        x = moi(me=ME(3, perms={'chot_ca': True})); x['mode'] = lambda u, r: (J(r, {'code': '42501', 'message': 'permission denied for function x'}, 403), 1)[1] if 'app_ht_create' in u else None
        vao(x); go_chu(x['pg']); x['pg'].click('#ht-new button'); x['pg'].wait_for_timeout(800); ok(not x['pg'].query_selector('#het-phien'), 'lỗi 403 không có quyền: KHÔNG hiện hộp hết phiên'); x['ctx'].close()
    def t_khac():
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); thu_hoi(x); pg.click('#ht-new button'); pg.wait_for_selector('#het-phien')
        x['uid2'] = 'u2'; x['me'] = ME(9); x['mode'] = lambda u, r: None; n = len(x['calls']); pg.fill('#hp-ma', 'NV9'); pg.fill('#hp-mk', 'dung'); pg.click('#hp-vao'); pg.wait_for_function("document.body.innerText.includes('Người thử 9')")
        pg.wait_for_timeout(600); ok('#/ho-tro' not in pg.url and 'Nội dung đang gõ' not in pg.content() and not pg.query_selector('#het-phien'), 'khác tài khoản: bỏ trang, không lộ chữ người trước', pg.url)
        ok(not [c for c in x['calls'][n:] if 'app_ht_create' in c], 'không gửi gì của người trước dưới tên người sau'); x['ctx'].close()
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); thu_hoi(x); pg.click('#ht-new button'); pg.wait_for_selector('#het-phien'); x['me'] = ME(3, must_change=True); x['mode'] = lambda u, r: None; pg.fill('#hp-mk', 'tam'); pg.click('#hp-vao'); pg.wait_for_selector('#pw-form')
        ok('/doi-mat-khau' in pg.url, 'mật khẩu tạm (tệp 239): bắt đổi mật khẩu trước', pg.url); x['ctx'].close()
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); thu_hoi(x); pg.click('#ht-new button'); pg.wait_for_selector('#het-phien'); pg.click('#hp-bo'); pg.wait_for_selector('#login-form'); ok('Nội dung đang gõ' not in pg.content(), 'Bỏ trang này: về màn đăng nhập'); x['ctx'].close()
    def t_tuDX():
        x = moi(); vao(x); p2 = x['ctx'].new_page(); p2.on('dialog', lambda d: d.accept()); p2.goto(U + '#/ho-tro', wait_until='commit'); p2.wait_for_selector('#ht-new')
        x['pg'].bring_to_front(); x['pg'].evaluate("document.querySelector('[data-logout]').click()"); x['pg'].wait_for_selector('#login-form'); ok(not x['pg'].query_selector('#het-phien'), 'tự bấm Đăng xuất: ra màn đăng nhập như cũ, không có hộp')
        p2.wait_for_selector('#login-form', timeout=5000); ok(not p2.query_selector('#het-phien'), 'thẻ khác cùng máy cũng ra màn đăng nhập'); x['ctx'].close()
        x = moi(); vao(x); p2 = x['ctx'].new_page(); p2.goto(U + '#/ho-tro', wait_until='commit'); p2.wait_for_selector('#ht-new'); thu_hoi(x); x['pg'].bring_to_front(); go_chu(x['pg']); x['pg'].click('#ht-new button'); x['pg'].wait_for_selector('#het-phien'); p2.wait_for_selector('#het-phien')
        x['mode'] = lambda u, r: None; x['pg'].fill('#hp-mk', 'dung'); x['pg'].click('#hp-vao'); x['pg'].wait_for_selector('#het-phien', state='detached'); p2.wait_for_selector('#het-phien', state='detached', timeout=6000); ok(True, 'hai thẻ: đăng nhập lại ở thẻ này thì thẻ kia tự mở lại'); x['ctx'].close()
    def t_phien349():   # tệp 349: phiên đã đăng xuất / bị thu hồi → máy chủ trả HTTP 401, mã PT401 cho MỌI lệnh, trừ app_login_email; mật khẩu mới từ 8 ký tự
        PT = (401, {'code': 'PT401', 'details': None, 'hint': None, 'message': 'Phiên đăng nhập đã hết — hãy đăng nhập lại.'})
        MAT = (403, {'code': 403, 'error_code': 'session_not_found', 'msg': 'Session from session_id claim in JWT does not exist'})
        def may(x, logout=None):   # máy chủ sau tệp 349: x['het'] bật thì thẻ cũ bị từ chối, chỉ thẻ cấp lúc đăng nhập lại mới chạy; x['dn'] ghi app_login_email có bị gọi bằng thẻ cũ không
            x.update(song=set(), dn=[], het=False)
            def m(u, r):
                the = (r.request.headers.get('authorization') or '').replace('Bearer ', '')
                chet = x['het'] and the.count('.') == 2 and the not in x['song']
                if '/auth/v1/logout' in u and logout: tra(r, logout); return 1
                if 'grant_type=password' in u: s = sess(exp=int(time.time()) + 7200 + len(x['song'])); x['song'].add(s['access_token']); J(r, s); return 1
                if '/rest/v1/' in u:
                    if '/rpc/app_login_email' in u: x['dn'].append(chet); return None
                    if chet: tra(r, PT); return 1
                return None
            x['mode'] = m
        luu = lambda x: len([c for c in x['calls'] if 'app_ht_create' in c])
        # đang làm thì phiên bị đăng xuất: hộp đăng nhập lại, chữ còn; đăng nhập đúng người thì làm tiếp
        x = moi(); vao(x); pg = x['pg']; go_chu(pg); may(x); x['het'] = True; pg.click('#ht-new button'); pg.wait_for_selector('#het-phien')
        ok(True, 'PT401 lúc Lưu: hiện hộp "Phiên đã hết — đăng nhập lại"'); ok('#/ho-tro' in pg.url and pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'vẫn ở đúng trang, chữ đang gõ còn nguyên'); ok(pg.evaluate(KIN), 'hộp phủ kín màn hình')
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'không tràn ngang')
        n = luu(x); pg.fill('#hp-mk', 'dung'); pg.click('#hp-vao'); pg.wait_for_selector('#het-phien', state='detached')
        ok(x['dn'] == [True], 'hộp gọi app_login_email bằng thẻ cũ → máy chủ không được chặn hàm này (tệp 349 đã trừ ra)', x['dn'])
        ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ' and '#/ho-tro' in pg.url, 'đăng nhập lại đúng người: làm tiếp, chữ còn nguyên')
        pg.click('#ht-new button'); pg.wait_for_timeout(700); ok(luu(x) == n + 1 and not pg.query_selector('#het-phien'), 'thẻ mới: bấm Lưu lại gửi được, không hiện lại hộp', luu(x) - n); ok(not x['errs'], 'không lỗi console', x['errs']); x['ctx'].close()
        # câu báo + thẻ khác cùng máy vừa tự Đăng xuất
        x = moi(); vao(x); pg = x['pg']
        t = pg.evaluate("async()=>{const m=await import('./js/sb.js?v=%s'); return [m.viError({code:'PT401',message:'x',status:401}), m.viError({message:'Password should be at least 8 characters.'})]}" % VER)
        ok(t == ['Phiên đăng nhập đã hết — hãy đăng nhập lại.', 'Mật khẩu phải có ít nhất 8 ký tự.'], 'câu báo: phiên hết · mật khẩu ít nhất 8 ký tự', t)
        go_chu(pg); may(x); x['het'] = True; pg.evaluate("localStorage.setItem('dangXuatLuc', String(Date.now()))"); pg.click('#ht-new button'); pg.wait_for_timeout(900)
        ok(not pg.query_selector('#het-phien') and pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'thẻ khác cùng máy vừa tự Đăng xuất: PT401 không mở hộp (thẻ này ra màn đăng nhập theo thẻ kia)')
        pg.evaluate("localStorage.removeItem('dangXuatLuc')"); pg.click('#ht-new button'); pg.wait_for_selector('#het-phien'); ok(True, 'không còn dấu vừa Đăng xuất: PT401 lại mở hộp'); x['ctx'].close()
        # mở web khi phiên đã chết: thẳng trang đăng nhập, hỏi máy chủ một lần, nhớ chỗ, đăng nhập xong quay lại.
        # supabase-js 2.45.4: phiên đã mất trên máy chủ (403 session_not_found) hay rớt mạng thì signOut KHÔNG xoá thẻ trong máy → trang đăng nhập gọi app_login_email bằng thẻ cũ
        for ten, lo in [('máy chủ báo phiên không còn', MAT), ('lệnh đăng xuất riêng máy rớt mạng', 'abort')]:
            x = moi(); may(x, logout=lo); x['het'] = True; pg = x['pg']; pg.goto(U + '#/ho-tro', wait_until='commit'); pg.wait_for_selector('#login-form'); pg.wait_for_timeout(1500)
            ok('#/dang-nhap' in pg.url and not pg.query_selector('#het-phien'), f'mở web khi phiên đã chết ({ten}): ra thẳng trang đăng nhập, không có hộp', pg.url)
            rest = [c for c in x['calls'] if '/rest/v1/' in c]; ok(rest == ['/rest/v1/rpc/app_me'], '   chỉ hỏi máy chủ đúng một lần rồi đứng yên (không vòng lặp)', rest)
            ok(pg.evaluate("sessionStorage.getItem('after_login')") == '/ho-tro', '   nhớ trang đang mở')
            pg.fill('#ma', '3'); pg.fill('#mat_khau', 'matkhau1'); pg.click('#login-btn'); pg.wait_for_selector('#ht-new')
            ok('#/ho-tro' in pg.url and not pg.query_selector('#het-phien'), '   đăng nhập lại được, quay về đúng trang đang mở (không kẹt ở trang đăng nhập)', pg.url)
            ok(x['dn'] == [True], '   máy còn giữ thẻ cũ nên trang đăng nhập gọi app_login_email bằng thẻ cũ → vì vậy tệp 349 không chặn hàm này', x['dn']); ok(not x['errs'], '   không lỗi console', x['errs']); x['ctx'].close()
        # đổi mật khẩu: 7 ký tự bị chặn ở web, 8 ký tự gửi được
        x = moi(); vao(x, '#/doi-mat-khau', '#pw-form'); pg = x['pg']; n = len(x['calls']); gui = lambda: [c for c in x['calls'][n:] if '/auth/v1/' in c or 'app_password_changed' in c]
        pg.fill('#cu', 'matkhaucu1'); pg.fill('#moi', '1234567'); pg.fill('#lai', '1234567'); pg.click('#pw-btn'); pg.wait_for_timeout(700)
        ok(not gui() and '/doi-mat-khau' in pg.url, 'đổi mật khẩu 7 ký tự: không gửi gì lên máy chủ', gui())
        ok(pg.evaluate("document.querySelector('#moi').validity.tooShort || /ít nhất 8 ký tự/.test(document.querySelector('#pw-err').textContent)"), 'đổi mật khẩu 7 ký tự: web chặn (tối thiểu 8)')
        pg.fill('#moi', '12345678'); pg.fill('#lai', '12345678'); pg.click('#pw-btn'); pg.wait_for_timeout(1500)
        ok(any('/auth/v1/user' in c for c in gui()) and any('app_password_changed' in c for c in gui()), 'đổi mật khẩu 8 ký tự: gửi được', gui()); x['ctx'].close()
    def ban_moi():
        d = tempfile.mkdtemp(prefix='milano_moi_') + '/docs'; shutil.copytree(ROOT, d)
        for g, _, fs in os.walk(d):
            if '/lib' in g: continue
            for f in fs:
                q = os.path.join(g, f)
                if f.endswith(('.js', '.html', '.json', '.css')): s = open(q, encoding='utf-8').read(); n = s.replace(VER, MOI); n != s and open(q, 'w', encoding='utf-8').write(n)
        for f, a in (('js/hang_lich_su.js', 'export const hamMoi = () => 1;\n'), ):
            s = open(f'{d}/{f}', encoding='utf-8').read(); open(f'{d}/{f}', 'w', encoding='utf-8').write(s + '\n' + a)
        q = d + '/js/pages/hang_hoa.js'; s = open(q, encoding='utf-8').read(); s = re.sub(r"from '\.\./hang_lich_su\.js", "from '../hang_lich_su.js", s); open(q, 'w', encoding='utf-8').write("import { hamMoi } from '../hang_lich_su.js?v=%s'; hamMoi();\n" % MOI + s)
        return d
    def doi(js, v): return sorted({u.split('/js/')[1] for u in js if '?v=' + v in u})
    def t_selall():   # a5.21
        G = []; st_ = {'n': 10}
        def m(u, r):
            q = re.search(r'/rest/v1/(order_entries|employee_branches)\?(.*)', u)
            if not q: return
            o = re.search(r'offset=(\d+)', u); f = int(o[1]) if o else 0; G.append(re.sub('%2C', ',', q[2])); J(r, [{'id': i} for i in range(f, min(f + 1000, st_['n']))]); return 1
        x = moi(m); vao(x); S = "async([t,n])=>(await (await import('./js/sb.js?v=%s')).selAll(t,'*')).length" % VER; pg = x['pg']
        st_['n'] = 2345; ok(pg.evaluate(S, ['order_entries', 0]) == 2345 and len(G) == 3 and all('order=id.asc' in g for g in G), 'đọc nhiều trang: luôn theo khoá chính, đủ dòng', G); G.clear()
        st_['n'] = 10; ok(pg.evaluate(S, ['employee_branches', 0]) == 10 and len(G) == 1 and 'order=' not in G[0], 'bảng không có id, một trang: đọc như cũ', G); G.clear()
        st_['n'] = 1500; ok(pg.evaluate(S, ['employee_branches', 0]) == 1500 and all('order=employee_id.asc,branch_id.asc' in g for g in G[1:]) and len(G) == 3, 'bảng không có id, quá một trang: theo đúng khoá chính', G); x['ctx'].close()
    def t_ban():
        D = ban_moi(); st['index'] = st['root'] = ROOT
        x = moi(); vao(x); pg = x['pg']; ok(not pg.query_selector('#ver-bar'), 'cùng số bản: không nhắc'); js0 = x['js'][:]
        L = {}; [L.setdefault(u.split('?')[0], set()).add(u) for u in js0]; ok(all(len(v) == 1 for v in L.values()) and all('?v=' + VER in u for u in js0), 'mở trang: mỗi tệp đúng một địa chỉ, đều kèm số bản', [v for v in L.values() if len(v) > 1])
        st['index'] = st['root'] = D   # phát hành bản mới khi trang cũ đang mở (bộ nhớ đệm 600 giây)
        go_chu(pg); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_selector('#ver-bar'); ok(pg.input_value('#ht-new [name=body]') == 'Nội dung đang gõ', 'bản mới ra: hiện thanh Có bản mới, chữ đang gõ còn')
        pg.evaluate("location.hash='#/hang-hoa'"); pg.wait_for_selector('#trang-lai'); t = T(pg); ok('Web vừa có bản mới' in t and 'does not provide' not in t, 'trang cũ mở sang trang chưa tải: mời tải lại, không chạy lẫn hai bản', t[-200:])
        pg.click('#trang-lai'); pg.wait_for_function("window.__WEB==='%s'" % MOI); pg.wait_for_timeout(1200); ok(not pg.query_selector('#ver-bar') and not pg.query_selector('#trang-lai'), 'bấm Tải lại: chạy hẳn bản mới (kể cả index còn trong bộ nhớ đệm)', T(pg)[-200:])
        ok(pg.evaluate("performance.getEntriesByType('resource').map(r=>r.name).filter(u=>/\\/js\\//.test(u)&&!u.includes('?v=%s')).length" % MOI) == 0, 'sau Tải lại: không còn tệp bản cũ nào'); x['ctx'].close()
        # thẻ mới ngay sau phát hành: index.html cũ, mọi tệp cũ còn trong bộ nhớ đệm
        st['index'] = st['root'] = ROOT; x = moi(); vao(x); st['index'] = st['root'] = D; x['js'].clear(); p2 = x['ctx'].new_page(); p2.goto(U + '#/ho-tro', wait_until='commit'); p2.wait_for_selector('#ht-new'); v = p2.evaluate('window.__WEB')
        p2.wait_for_selector('#ver-bar') if v == VER else None; ok(v == MOI or p2.query_selector('#ver-bar'), f'thẻ mới chạy bản {v}: nếu là mã cũ thì được nhắc ngay (so với số của mã đang chạy)'); x['ctx'].close()
    def t_index():   # index cũ (đệm) + mọi tệp khác đã là bản mới
        D = ban_moi(); st['index'], st['root'] = ROOT, D; x = moi(); vao(x); pg = x['pg']; ok(pg.evaluate('window.__WEB') == MOI, 'index.html cũ + tệp mới: chạy đúng một bản (bản mới)'); n = len([c for c in x['calls'] if c.endswith('app_me')]); ok(n == 1, 'web khởi động đúng một lần', n)
        pg.evaluate("location.hash='#/cua-toi/khoan-am'"); pg.wait_for_timeout(1500); ok('#trang-lai' and not pg.query_selector('#trang-lai') and not x['errs'], 'chuyển trang bình thường', x['errs']); x['ctx'].close(); st['index'] = st['root'] = ROOT
    def t_noim():
        st['noim'] = True; x = moi(); vao(x); pg = x['pg']; pg.evaluate("window.__n=0; new MutationObserver(m=>m.forEach(i=>{if(i.target.id==='root')window.__n++})).observe(document.getElementById('root'),{childList:true}); location.hash='#/thong-bao'"); pg.wait_for_timeout(1500)
        L = {}; [L.setdefault(u.split('?')[0], set()).add(u) for u in x['js']]; ok(all(len(v) == 1 for v in L.values()), 'không có importmap (iOS cũ): mỗi tệp vẫn một địa chỉ', [v for v in L.values() if len(v) > 1]); ok(len([c for c in x['calls'] if c.endswith('app_me')]) == 1 and pg.evaluate('window.__n') == 1, 'web chạy một lần, đổi trang vẽ một lần', pg.evaluate('window.__n')); ok(not x['errs'], 'không nháy lỗi', x['errs']); x['ctx'].close(); st['noim'] = False
        x = moi(login=False); x['ctx'].add_init_script("try{ delete HTMLScriptElement.prototype.noModule }catch(e){}"); x['ctx'].route(re.compile(r'/js/app\.js'), lambda r: None); x['pg'].goto(U, wait_until='commit'); x['pg'].wait_for_selector('#mo-lau', timeout=13000); ok('cập nhật iOS' in T(x['pg']), 'máy không chạy được module: báo cần cập nhật iOS', T(x['pg'])); x['ctx'].close()
    def t_loi():   # a10b.10
        ql = ME(1, 'chu'); e = LOI['57014']
        def mo(h, pat, cho, uid='u1'):
            x = moi(lambda u, r: (tra(r, e), 1)[1] if re.search(pat, u) else None, me=ql); x['pg'].goto(U + h, wait_until='commit'); x['pg'].wait_for_selector(cho); return x
        for ten, h, pat, cam in [('Công nợ', '#/quan-ly/cong-no', 'app_(cn_book|tc_list)', 'Chỉ Chủ'), ('Duyệt theo buổi', '#/quan-ly/duyet-buoi', 'app_cv_todo', 'Không có ca nào'), ('Yêu cầu duyệt', '#/quan-ly/cho-duyet', 'app_duyet_cho$', 'Không còn việc')]:
            x = mo(h, pat, '#trang-lai'); t = T(x['pg']); ok('bận' in t and cam not in t, f'{ten}: đọc lỗi → báo lỗi + Thử lại', t[-250:]); n = len(x['calls']); x['pg'].click('#trang-lai'); x['pg'].wait_for_timeout(1200); ok(len(x['calls']) > n, f'   {ten}: Thử lại gửi lại lệnh'); x['ctx'].close()
        x = moi(lambda u, r: (tra(r, (400, {'code': 'P0001', 'message': 'Bạn không có quyền.'})), 1)[1] if 'app_cn_book' in u else (J(r, {'branches': [{'id': 1}]}), 1)[1] if 'app_tc_list' in u else None, me=ql); x['pg'].goto(U + '#/quan-ly/cong-no', wait_until='commit'); x['pg'].wait_for_selector('.alert.warn'); ok('Chỉ Chủ' in T(x['pg']), 'Công nợ: thật sự không có quyền thì vẫn báo như cũ'); x['ctx'].close()
        for pat in ('app_today_me', 'app_home_todo', 'app_pc_mine', 'app_dt_work_list', 'app_ka_mine', 'app_cong_mine', 'app_today_more', 'app_pc_all', 'app_dt_my_plan'):
            def m(u, r, pat=pat):
                if u.endswith(pat): tra(r, e); return 1
                if 'app_today_me' in u: J(r, {'now': '2026-12-01 10:00:00', 'today': '2026-12-01', 'has_employee': True, 'shifts': []}); return 1
                if 'app_pc_mine' in u: J(r, {'tasks': [], 'gv': [], 'watch': []}); return 1
                if 'app_pc_all' in u: J(r, {'tasks': [], 'gv': [], 'people': [], 'branches': [], 'now': '2026-12-01 10:00:00'}); return 1
                if 'app_dt_work_list' in u: J(r, {'rows': []}); return 1
                if 'app_home_todo' in u: J(r, {'items': []}); return 1
                if 'app_cong_mine' in u: J(r, None); return 1
                if 'app_today_more' in u: J(r, {}); return 1
                if 'app_dt_my_plan' in u: J(r, None); return 1
            x = moi(m, me=ql); x['pg'].goto(U + '#/hom-nay', wait_until='commit')
            try: x['pg'].wait_for_selector('#hn-hong', timeout=6000); ok(VIET.search(x['pg'].inner_text('#hn-hong')) and x['pg'].evaluate("document.documentElement.scrollWidth<=innerWidth"), f'Việc hôm nay, hỏng {pat}: báo rõ + Thử lại')
            except Exception: ok(False, f'Việc hôm nay, hỏng {pat}', T(x['pg'])[-200:])
            x['ctx'].close()
    def t_ck():   # a10b.12
        kt = ME(5, 'ke_toan'); DEM = {'luu': 0, 'late': 0}; DB = {'late': []}
        def ngay(u, r):
            d = json.loads(r.request.post_data or '{}').get('p_date'); row = {'report_id': 7, 'locked': False, 'late': DB['late'], 'accounts': [{'account_id': 2, 'bank': 'NH', 'account_no': '0001', 'opening': None, 'closing': None, 'transfers_out': 0, 'note': '', 'opening_manual': False, 'prev': None, 'late_in': 0, 'late_out': 0}]}
            J(r, [{'branch_id': 1, 'branch_code': 'A', 'branch_name': 'Quán A', 'shift': 'C1', 'row': row if d.endswith('01') or d == '2026-12-01' else None}]); return 1
        def m(u, r):
            if 'app_kt_bank_day' in u: return ngay(u, r)
            if 'app_kt_bank_nhap_list' in u: J(r, []); return 1
            if 'app_kt_bank_nhap' in u: J(r, None); return 1
            if 'app_fabi_list' in u: J(r, {'files': []}); return 1
            if 'app_kt_bank_save_accounts' in u:
                DEM['luu'] += 1; DEM['goi'] = json.loads(r.request.post_data)
                if DEM.get('hong'): tra(r, DEM['hong']); return 1
                J(r, None); return 1
            if 'app_kt_late_add' in u:
                DEM['late'] += 1; DB['late'] = [{'id': 1, 'dir': 'out', 'amount': 5000, 'other': 'x', 'account': 'NH', 'note': ''}]; r.abort(); return 1   # máy chủ ĐÃ ghi nhưng mất trả lời
        x = moi(m, me=kt); pg = x['pg']; pg.goto(U + '#/ke-toan/chuyen-khoan?ngay=2026-12-01&cn=1', wait_until='commit'); pg.wait_for_selector('.ckw-more', state='attached'); pg.evaluate("document.querySelector('.ckm-d[data-di=\"1\"]')?.click()"); DEM['hong'] = 'abort'
        pg.click('.ckw-more'); pg.fill('.m-out', '1234'); pg.fill('[name=note]', 'ghi chú thử'); pg.click('dialog button[type=submit]'); pg.wait_for_selector('dialog .m-err .alert')
        ok('Chưa lưu' in pg.inner_text('.m-err') and pg.input_value('[name=note]') == 'ghi chú thử', 'hộp ⋯ lưu lỗi: không đóng, báo rõ, chữ còn', pg.inner_text('.m-err')); n = DEM['luu']
        DEM['hong'] = LOI['57014']; pg.evaluate("(()=>{const f=document.querySelector('dialog form'); f.requestSubmit(); f.requestSubmit(); f.requestSubmit();})()"); pg.wait_for_timeout(700); ok(DEM['luu'] == n + 1, 'bấm dồn 3 lần: chỉ gửi 1', DEM['luu'] - n)
        DEM['hong'] = None; pg.click('dialog button[type=submit]'); pg.wait_for_selector('dialog', state='detached'); ok(DEM['goi']['p_rows'][0].get('transfers_out') == 1234, 'Thử lại: gửi đúng số, hộp đóng')
        DEM['hong'] = 'abort'; pg.fill('.ckw-close', '50000'); pg.press('.ckw-close', 'Enter'); pg.wait_for_selector('.ckw-lai'); ok('CHƯA LƯU' in pg.inner_text('.ckw-o'), 'ô số dư lưu lỗi: ô ghi CHƯA LƯU + Thử lại')
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'không tràn ngang'); DEM['hong'] = None; n = DEM['luu']; pg.click('.ckw-lai'); pg.wait_for_selector('.ckw-lai', state='detached'); ok(DEM['luu'] == n + 1 and DEM['goi']['p_rows'][0].get('closing') == 50000, 'Thử lại ở ô: gửi đúng 1 lần, đúng số')
        DEM['hong'] = (400, {'code': 'P0001', 'message': 'Vừa có người sửa số dư đóng ca của tài khoản — tải lại trang rồi nhập lại (số của bạn chưa được lưu).'}); pg.fill('.ckw-close', '60000'); pg.press('.ckw-close', 'Enter'); pg.wait_for_selector('#ck-sua'); ok(not pg.query_selector('.ckw-lai'), 'C17: người khác vừa sửa → bắt Tải lại, không mời Thử lại đè số')
        DEM['hong'] = None; pg.click('.ckw-more'); pg.evaluate("document.querySelector('details.ckw-late').open=true"); pg.fill('.m-lamt', '5000'); pg.click('.m-ladd'); pg.wait_for_selector('dialog .m-err .alert'); pg.click('.m-ladd'); pg.wait_for_selector('dialog', state='detached'); ok(DEM['late'] == 1, 'Tiền về chậm: rớt mạng sau khi máy chủ đã ghi, bấm lại KHÔNG ghi đôi', DEM['late']); ok(not x['errs'], 'không lỗi console', x['errs']); x['ctx'].close()
    TEN = ['cdn', 'phong', 'cham', 'lenh', 'phien', 'khac', 'tuDX', 'phien349', 'ban', 'index', 'noim', 'loi', 'ck', 'selall']
    for y in (TEN if Y == ['tat'] else Y):
        print('—', y, flush=True)
        st.update(index=ROOT, root=ROOT, noim=False)
        try: globals()['t_' + y]() if 't_' + y in globals() else locals()['t_' + y]()
        except Exception as e: ok(False, y + ' DỪNG GIỮA CHỪNG', str(e)[:350] + ' @' + str(traceback.extract_tb(e.__traceback__)[1].lineno if len(traceback.extract_tb(e.__traceback__)) > 1 else ''))
    print(f'KẾT QUẢ: {dat} đạt, {hong} hỏng', flush=True); os._exit(1 if hong else 0)
