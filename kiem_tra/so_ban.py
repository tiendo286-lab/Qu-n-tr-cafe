#!/usr/bin/env python3
"""Kiểm số bản của web — chạy TRƯỚC MỖI LẦN PHÁT HÀNH (a9.10, a9.11, a9b.14, a10.7, a10.10, a10b.13).
Mỗi tệp trong docs/js chỉ được nạp bằng ĐÚNG MỘT địa chỉ, kèm ?v=<số trong version.json>. Nạp một tệp dưới hai địa chỉ là hai bản sao, trạng thái bị tách đôi.
  python3 kiem_tra/so_ban.py          kiểm (in từng lỗi, mã thoát 1 nếu có)
  python3 kiem_tra/so_ban.py --sua    tự thêm ?v= còn thiếu / lệch ở mọi import và viết lại bản đồ importmap rồi kiểm (dùng khi thêm tệp mới, khi ghép nhánh)
  --docs <thư mục>                    kiểm thư mục khác thay cho docs/
Tăng số bản vẫn như cũ: đổi chuỗi số cũ → số mới ở mọi tệp trong docs, rồi chạy tệp này."""
import hashlib, json, os, re, sys

A = sys.argv[1:]
D = A[A.index('--docs') + 1] if '--docs' in A else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
D = os.path.abspath(D)
VER = json.load(open(os.path.join(D, 'version.json'), encoding='utf-8'))['v']
doc = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
TEP = sorted(os.path.relpath(os.path.join(d, f), D) for d, _, fs in os.walk(os.path.join(D, 'js')) for f in fs if f.endswith('.js'))
# import tĩnh: import … from '…' · import '…' · export … from '…'; import động: import('…') / import(`…`)
TINH = re.compile(r'''((?:^|[;\n}])\s*(?:import|export)\b(?:[^'"`;()]*?\bfrom)?\s*)(['"])([^'"\n]+)\2''')
DONG = re.compile(r'''(\bimport\(\s*)(['"`])([^'"`\n]+)\2''')
TRANG = '${ASSET_VERSION}'

def bo_ghi_chu(s):   # bỏ ghi chú nhưng giữ độ dài, để số dòng đúng
    return re.sub(r'^([ \t]*)//[^\n]*', lambda m: ' ' * len(m[0]), s, flags=re.M)

def dich(p, src):
    return os.path.normpath(os.path.join(os.path.dirname(p), src.split('?')[0])).replace(os.sep, '/')

def sua():
    for p in TEP:
        s = doc(p)
        def f(m):
            src = m[3]
            if not src.startswith('.') or '${' in src or dich(p, src) not in TEP: return m[0]
            return f'{m[1]}{m[2]}{src.split("?")[0]}?v={VER}{m[2]}'
        n = DONG.sub(f, TINH.sub(f, s))
        if n != s: open(os.path.join(D, p), 'w', encoding='utf-8').write(n); print('đã sửa', p)
    s = doc('index.html')
    ban_do = json.dumps({'imports': {f'./{p}': f'./{p}?v={VER}' for p in TEP}}, separators=(',', ':'))
    n = re.sub(r'(<script type="importmap">).*?(</script>)', lambda m: m[1] + ban_do + m[2], s, flags=re.S)
    if n != s: open(os.path.join(D, 'index.html'), 'w', encoding='utf-8').write(n); print('đã viết lại importmap')

def ten_xuat(s):
    e = set(re.findall(r'^\s*export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)', s, re.M))
    for m in re.finditer(r'export\s+const\s+([^;]*?);', s, re.S): e |= set(re.findall(r'(?:^|,)\s*([A-Za-z_$][\w$]*)\s*=(?!=|>)', m[1]))
    for m in re.finditer(r'export\s*\{([^}]*)\}', s): e |= {re.split(r'\s+as\s+', x.strip())[-1] for x in m[1].split(',') if x.strip()}
    return e

def kiem():
    loi = []
    xuat = {p: ten_xuat(doc(p)) for p in TEP}
    dem = 0
    for p in TEP:
        goc = doc(p); s = bo_ghi_chu(goc); dong = lambda i: s.count('\n', 0, i) + 1
        for loai, R in (('tĩnh', TINH), ('động', DONG)):
            for m in R.finditer(s):
                src = m[3]; cho = f'{p}:{dong(m.start(3))}'
                if re.match(r'https?:|//', src): loi.append(f'{cho}: nạp thư viện từ ngoài ({src}) — để trong docs/lib'); continue
                if not src.startswith('.'):
                    if loai == 'động' or ' from ' in m[1]: loi.append(f'{cho}: địa chỉ lạ {src}')
                    continue
                dem += 1; t = dich(p, src)
                if src.startswith(('../lib/', './lib/')) or t.startswith('lib/'):
                    if not os.path.isfile(os.path.join(D, t)): loi.append(f'{cho}: thiếu tệp {t}')
                    continue
                if '${' in src.split('?')[0]:   # import(`./pages/${mod}.js?v=${ASSET_VERSION}`)
                    if not src.endswith('?v=' + TRANG): loi.append(f'{cho}: import động không kèm ?v={TRANG}: {src}')
                    continue
                if t not in TEP: loi.append(f'{cho}: tệp không có trong kho: {src}'); continue
                q = src.split('?', 1)[1] if '?' in src else ''
                if q != 'v=' + VER and q != 'v=' + TRANG: loi.append(f'{cho}: {"thiếu" if not q else "lệch"} số bản: {src}')
                if loai == 'tĩnh':
                    for k in re.findall(r'\{([^}]*)\}', m[1]):
                        for x in k.split(','):
                            x = re.split(r'\s+as\s+', x.strip())[0]
                            if x and re.match(r'^[\w$]+$', x) and x not in xuat[t]: loi.append(f'{cho}: {t} không xuất ra tên “{x}”')
        bat = {x.start(3) for x in TINH.finditer(s)}
        for m in re.finditer(r'''(?<!<)\bfrom\s*(['"])(\.{1,2}/[^'"\n]+\.js[^'"\n]*)\1''', s):   # lưới an toàn: kiểu viết import mà biểu thức trên không bắt được
            if m.start(2) not in bat: loi.append(f'{p}:{dong(m.start(2))}: chưa kiểm được dòng import này: {m[2]}')
        for m in re.finditer(r'''https://(?:cdn\.jsdelivr|unpkg|cdnjs|esm\.sh)[^'"`\s]*''', s): loi.append(f'{p}:{dong(m.start())}: còn gọi ra {m[0]}')
    app = doc('js/app.js')
    v = re.search(r"ASSET_VERSION = '([^']+)'", app)
    if not v or v[1] != VER: loi.append(f'js/app.js: ASSET_VERSION = {v and v[1]}, version.json = {VER}')
    for x in sorted(set(re.findall(r"'/[^']*':\s*'([a-z_0-9]+)'", app[app.index('const PAGES'):app.index('};', app.index('const PAGES'))]))):
        if f'js/pages/{x}.js' not in TEP: loi.append(f'js/app.js: PAGES trỏ tới pages/{x}.js không có')
    h = doc('index.html')
    im = json.loads(re.search(r'<script type="importmap">(.*?)</script>', h, re.S)[1])['imports']
    for p in TEP:
        if im.get(f'./{p}') != f'./{p}?v={VER}': loi.append(f'index.html: bản đồ importmap thiếu / lệch {p}: {im.get("./" + p)}')
    for k in im:
        if k[2:] not in TEP: loi.append(f'index.html: bản đồ importmap có tệp không tồn tại {k}')
    for m in re.finditer(r'(?:src|href)="((?:js|assets)/[^"]+)"', h):
        if not m[1].endswith('?v=' + VER): loi.append(f'index.html: {m[1]} thiếu / lệch số bản')
        if not os.path.isfile(os.path.join(D, m[1].split('?')[0])): loi.append(f'index.html: thiếu tệp {m[1]}')
    for p in TEP + ['index.html']:   # số bản cũ sót lại ở bất cứ đâu
        for m in re.finditer(r'\?v=(\d{4}\.\d{2}\.\d{2}[.\d]*)', doc(p)):
            if m[1] != VER: loi.append(f'{p}: còn số bản cũ ?v={m[1]}')
    so = os.path.join(D, 'lib', 'SHA256.txt')
    if os.path.isfile(so):
        for l in open(so, encoding='utf-8'):
            if not l.strip(): continue
            a, p = l.split()
            try: b = hashlib.sha256(open(os.path.join(D, 'lib', p), 'rb').read()).hexdigest()
            except OSError: b = 'thiếu tệp'
            if a != b: loi.append(f'lib/{p}: khác bản gốc đã kiểm ({b[:16]})')
    else: loi.append('lib/SHA256.txt: không có')
    loi = list(dict.fromkeys(loi))
    for l in loi: print('LỖI ', l)
    print(f'{"HỎNG " + str(len(loi)) + " lỗi" if loi else "ĐẠT"} — {len(TEP)} tệp, {dem} chỗ nạp, số bản {VER}')
    return 1 if loi else 0

if '--sua' in A: sua()
sys.exit(kiem())
