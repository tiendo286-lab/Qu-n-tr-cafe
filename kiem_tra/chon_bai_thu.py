#!/usr/bin/env python3
"""Chọn bài thử theo tệp đã sửa (16/12/2026 — web nhẹ khi sửa, phần 2; anh Tiến chốt "1 → 2 → 3").

Lúc đang sửa chỉ chạy bộ nhỏ này; bộ đầy đủ vùng khoá (~/Milano_tien_ich/ds_thu/vung_khoa_*.txt) chạy MỘT lần trước khi lên web.
Tự dò từ chính mã, không có bảng tay: đồ thị import trong docs/js, bảng đường → trang (PAGES trong app.js), và mỗi bài
kiem_tra/trinh_duyet/flow_*.js đi tới đường nào / nạp mô-đun nào / gọi hàm app_* nào / chạy vai nào (8 dòng đầu tệp).

Dùng:
  python3 kiem_tra/chon_bai_thu.py                 # tệp khác origin/main (+ đang sửa dở) → in danh sách bài thử
  python3 kiem_tra/chon_bai_thu.py --chay          # … rồi chạy luôn: bài node + chay_thu.sh (máy tính + điện thoại 390px)
  python3 kiem_tra/chon_bai_thu.py docs/js/x.js    # chỉ xét các tệp nêu
  tuỳ chọn: --tu <ref> (mặc định origin/main) · --ghi <tệp danh sách> · --luong <số luồng chay_thu, mặc định 6>
            --mot-vai (mỗi bài chỉ vai đầu — nhanh nhất lúc đang sửa; trước khi lên web chạy đủ vai)
"""
import os, re, subprocess, sys, tempfile
from collections import deque
from pathlib import Path

VAI = ['chu', 'qlt', 'ql', 'nv', 'kt', 'nvkt', 'c1', 'ql2']   # vai giả lập có trong sb_gia.js (17/12: thêm c1 = nhân viên 7, ql2 = quản lý NV08)
# bộ khói khi sửa tệp lõi (mọi trang đều nạp): mỗi khu vực lớn một bài — vẫn phải chạy bộ đầy đủ trước khi lên web
KHOI = ['flow_cm', 'flow_dsm1', 'flow_stc6', 'flow_db229', 'flow_bln_ngay']   # 19/12: flow_bln_ngay thay flow_bln304 + flow_ct310
# tệp thuộc vùng khoá (CLAUDE.md) → nhắc chạy bộ đầy đủ của vùng đó trước khi lên web
KHOA = {
    'tien': {'so_thu_chi.js', 'so_thu_chi_tinh.js', 'doi_soat_moi.js', 'doi_soat_moi_tinh.js', 'ds2.js', 'phieu_ca.js', 'chot_ca_moi.js'},
    'luong': {'nghi_thay.js', 'duyet_buoi_bang.js', 'duyet_buoi_sua.js', 'sua_nhan_su.js', 'gio_ca_tinh.js', 'chot_ca_moi.js',
              'duyet_buoi_tien.js', 'tien_mat_tinh.js', 'bang_cong.js'},
}

R_TINH = re.compile(r"""(?:\bfrom\s*|\bimport\s*)['"](\.{1,2}/[^'"?]+)(?:\?[^'"]*)?['"]""")
R_DONG = re.compile(r"""\bimport\(\s*[`'"](\.{1,2}/[^`'"?$]+)(?:\?[^`'"]*)?[`'"]""")
R_PAGE = re.compile(r"""^\s*'(/[^']*)'\s*:\s*'([a-z0-9_]+)'""")
R_DUONG = re.compile(r"#(/[a-z0-9/_-]+)")
R_MOD_BT = re.compile(r"""['"`](?:\.\./)+js/([a-z0-9_/]+\.js)""")
R_HAM = re.compile(r"\bapp_[a-z0-9_]+")
R_VAI = re.compile(r"role=<?([a-z][a-z0-9_]*(?:\s*[|,/]\s*(?:role=)?[a-z][a-z0-9_]*)*)>?((?:&(?!script=)[a-z][a-z0-9_]*=[^\s&;,)<>]*)*)")   # 17/12: vai có chữ số (c1, ql2) — trước đọc "ql2" thành "ql"; cờ riêng ngay sau vai (role=nv&open=1) gắn vào vai cuối nhóm, dừng ở &script=
CO_CHUNG = ('auto', 'role', 'script', 'confirm')   # cờ chung của dòng Chạy:, không tính là cờ riêng của vai
R_RIENG = re.compile(r"--dao-tao-gia")   # bài cần dựng dữ liệu giả riêng (chuan_bi.sh … --dao-tao-gia) — chay_thu.sh dựng dữ liệu chung nên phải chạy riêng
R_CHAY = re.compile(r"\?([^\s]*?script=(flow_[a-z0-9_]+))")   # dòng "Chạy: index.html?auto=1&cd=1&role=…&script=flow_x"


def _doc(f: Path) -> str:
    try: return f.read_text(encoding='utf-8')
    except Exception: return ''


def _rel(goc: Path, f: Path) -> str:
    return os.path.relpath(f, goc).replace(os.sep, '/')


def do_import(goc: Path) -> dict:
    """mô-đun (đường từ gốc kho) → các mô-đun nó nạp (tĩnh + import() chuỗi cố định)."""
    goc, g = Path(goc).resolve(), {}
    for f in (goc / 'docs/js').rglob('*.js'):
        s, k = _doc(f), _rel(goc, f)
        g[k] = {_rel(goc, (f.parent / p).resolve()) for p in R_TINH.findall(s) + R_DONG.findall(s)}
    return g


def trang_cua(goc: Path) -> dict:
    """đường (/quan-ly/...) → docs/js/pages/<mod>.js, đọc từ PAGES trong app.js."""
    s, out, trong = _doc(goc / 'docs/js/app.js'), {}, False
    for d in s.split('\n'):
        if re.search(r'\bPAGES\s*=\s*\{', d): trong = True; continue
        if trong and re.match(r'^\s*\};', d): break
        m = R_PAGE.match(d) if trong else None
        if m: out[m.group(1)] = f'docs/js/pages/{m.group(2)}.js'
    return out


def vai_cua(dau: str) -> list:
    """mỗi phần tử là một lượt: vai, hoặc vai kèm cờ riêng (vd 'nv&open=1') — 'ql' và 'ql&noassign=1' là hai lượt khác nhau."""
    out = []
    for m in R_VAI.finditer(dau):
        vs = [v.replace('role=', '') for v in re.split(r'\s*[|,/]\s*', m.group(1))]
        rieng = '&'.join(p.rstrip('.') for p in m.group(2).split('&') if p and p.split('=')[0] not in CO_CHUNG)
        for i, v in enumerate(vs):
            x = v + ('&' + rieng if rieng and i == len(vs) - 1 else '')
            if v in VAI and x not in out: out.append(x)
    return out or ['chu']


def dong_cua(v: str, co: list, ten: str) -> str:
    """một dòng danh sách: role=<vai>&<cờ riêng của vai, bỏ cờ trùng cờ chung>&<cờ chung>&script=<bài>."""
    vai, *rieng = v.split('&'); khoa = {p.split('=')[0] for p in co}
    return '&'.join([f'role={vai}', *(p for p in rieng if p.split('=')[0] not in khoa), *co, f'script={ten}'])


def co_cua(dau: str, ten: str) -> list:
    """cờ riêng của bài (vd cd=1, login=0) đọc ở dòng Chạy:; không ghi dòng Chạy → confirm=1 (như ds_thu cũ)."""
    for m in R_CHAY.finditer(dau):
        if m.group(2) == ten:
            return [p for p in m.group(1).split('&') if p and p.split('=')[0] not in ('auto', 'role', 'script')] or ['confirm=1']
    return ['confirm=1']


def bai_thu(goc: Path) -> dict:
    """tên flow → {duong, mod, ham, vai, co, tep}."""
    out = {}
    for f in sorted((goc / 'kiem_tra/trinh_duyet').glob('flow_*.js')):
        s = _doc(f)
        dau = '\n'.join(s.split('\n')[:8])
        out[f.stem] = {'duong': set(R_DUONG.findall(s)), 'mod': {'docs/js/' + m for m in R_MOD_BT.findall(s)},
                       'ham': set(R_HAM.findall(s)), 'vai': vai_cua(dau), 'co': co_cua(dau, f.stem), 'tep': _rel(goc, f),
                       'rieng': bool(R_RIENG.search(dau))}
    return out


def _xuoi(g: dict, goc_mod: str) -> set:
    thay, q = {goc_mod}, deque([goc_mod])
    while q:
        for n in g.get(q.popleft(), ()):
            if n not in thay: thay.add(n); q.append(n)
    return thay


def _nguoc(g: dict, dau: set) -> set:
    ng = {}
    for a, bs in g.items():
        for b in bs: ng.setdefault(b, set()).add(a)
    thay, q = set(dau), deque(dau)
    while q:
        for n in ng.get(q.popleft(), ()):
            if n not in thay: thay.add(n); q.append(n)
    return thay


def bai_node(goc: Path) -> dict:
    """kiem_tra/*.mjs → các mô-đun docs/js nó nạp."""
    goc, out = Path(goc).resolve(), {}
    for f in sorted((goc / 'kiem_tra').rglob('*.mjs')):
        s = _doc(f)
        out[_rel(goc, f)] = {_rel(goc, (f.parent / p).resolve()) for p in R_TINH.findall(s) + R_DONG.findall(s)}
    return out


def chon(goc, sua, ham_sua=frozenset(), mot_vai=False) -> dict:
    goc = Path(goc).resolve()   # Mac: /var/… và /private/var/… là một — quy về một cách ghi
    sua = [s.replace(os.sep, '/') for s in sua]
    g, P, B, N = do_import(goc), trang_cua(goc), bai_thu(goc), bai_node(goc)
    loi = _xuoi(g, 'docs/js/app.js')
    ham_sua = set(ham_sua)
    js = {s for s in sua if s.startswith('docs/js/') and s.endswith('.js')}
    rong = any(s in loi for s in js) or any(s.startswith('docs/') and (s.endswith('.css') or s.endswith('.html')) for s in sua)
    ha_tang = [s for s in sua if s.startswith('kiem_tra/trinh_duyet/') and s.endswith('.js') and not Path(s).name.startswith('flow_')]
    ha_tang += [s for s in sua if s.startswith('supabase/') and s.endswith('.sql')]
    if ha_tang and not ham_sua: rong = True   # sửa giả lập / máy chủ mà không biết hàm nào → không chọn hẹp được
    # mô-đun mang hàm bị sửa (giả lập / SQL) cũng tính là "bị ảnh hưởng"
    co_ham = {k for k in g if ham_sua and any(h in _doc(goc / k) for h in ham_sua)}
    # tệp lõi (app.js và mọi thứ nó nạp) không làm hạt giống: trang nào cũng nạp lại chúng → đã báo rộng + bộ khói
    anh = _nguoc(g, (js | co_ham) - loi)
    trang = {d for d, p in P.items() if p in anh}
    ly_do, dong = {}, []
    for ten, b in B.items():
        if b['tep'] in sua: ly_do[ten] = 'bài đã sửa'
        elif b['ham'] & ham_sua: ly_do[ten] = 'gọi hàm ' + ', '.join(sorted(b['ham'] & ham_sua))
        elif b['duong'] & trang: ly_do[ten] = 'đi tới ' + ', '.join(sorted(b['duong'] & trang))
        elif b['mod'] & anh: ly_do[ten] = 'nạp ' + ', '.join(sorted(Path(m).name for m in b['mod'] & anh))
    if rong:
        for ten in KHOI:
            if ten in B and ten not in ly_do: ly_do[ten] = 'bộ khói (tệp lõi)'
    rieng = sorted(ten for ten in ly_do if B[ten]['rieng'])
    for ten in sorted(ly_do):
        if B[ten]['rieng']: continue
        dong += [dong_cua(v, B[ten]['co'], ten) for v in (B[ten]['vai'][:1] if mot_vai else B[ten]['vai'])]
    node = sorted(k for k, mods in N.items() if k in sua or mods & (anh | (loi & set(js))))
    khoa = sorted(z for z, ten in KHOA.items() if any(Path(s).name in ten for s in js))
    return {'dong': dong, 'node': node, 'rong': rong, 'khoa': khoa, 'ly_do': ly_do, 'rieng': rieng}


# ---------------- dòng lệnh ----------------
def _git(goc, *a):
    return subprocess.run(['git', '-C', str(goc), *a], capture_output=True, text=True).stdout


def tep_da_sua(goc, tu='origin/main'):
    nen = _git(goc, 'merge-base', tu, 'HEAD').strip() or tu
    s = set(_git(goc, 'diff', '--name-only', nen).split())
    for d in _git(goc, 'status', '--porcelain').splitlines():
        p = d[3:].split(' -> ')[-1].strip().strip('"')
        if p: s.add(p)
    return nen, sorted(s)


def ham_trong_phan_sua(goc, nen, tep):
    h = set()
    for t in tep:
        if not ((t.startswith('kiem_tra/trinh_duyet/') and t.endswith('.js') and not Path(t).name.startswith('flow_')) or (t.startswith('supabase/') and t.endswith('.sql'))):
            continue
        d = _git(goc, 'diff', '-U0', nen, '--', t) or _doc(Path(goc) / t)   # tệp mới chưa theo dõi: lấy cả tệp
        for l in d.splitlines():
            if l[:1] in '+-' and not l.startswith(('+++', '---')): h |= set(R_HAM.findall(l))
    return h


def main(argv):
    goc = Path(__file__).resolve().parent.parent
    tu, ghi, chay, luong, mot, tep = 'origin/main', None, False, '6', False, []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == '--tu': tu = argv[i + 1]; i += 2; continue
        if a == '--ghi': ghi = argv[i + 1]; i += 2; continue
        if a == '--luong': luong = argv[i + 1]; i += 2; continue
        if a == '--chay': chay = True; i += 1; continue
        if a == '--mot-vai': mot = True; i += 1; continue
        tep.append(a); i += 1
    nen = tu
    if not tep: nen, tep = tep_da_sua(goc, tu)
    h = ham_trong_phan_sua(goc, nen, tep)
    r = chon(goc, tep, h, mot_vai=mot)
    print(f'Tệp đã sửa ({len(tep)}): ' + ', '.join(tep[:12]) + (' …' if len(tep) > 12 else ''))
    if h: print('Hàm máy chủ trong phần sửa: ' + ', '.join(sorted(h)[:12]))
    print(f"Bài thử trình duyệt: {len(r['ly_do'])} bài, {len(r['dong'])} dòng (mỗi dòng chạy máy tính + điện thoại 390px)")
    for ten in sorted(r['ly_do']): print(f"  {ten} — {r['ly_do'][ten]}")
    if len(r['dong']) > 40 and not mot: print('  (nhiều — lúc đang sửa thêm --mot-vai cho nhanh; trước khi lên web chạy đủ vai)')
    if r['rieng']: print('CHẠY RIÊNG (cần dữ liệu giả riêng — kiem_tra/trinh_duyet/chuan_bi.sh <thư mục> --dao-tao-gia, không nằm trong danh sách): ' + ', '.join(r['rieng']))
    print(f"Bài node: {len(r['node'])}" + (' — ' + ', '.join(Path(x).name for x in r['node']) if r['node'] else ''))
    if r['rong']: print('RỘNG: có tệp lõi / giả lập / máy chủ chạm nhiều trang → chỉ chạy bộ khói; trước khi lên web chạy bộ đầy đủ.')
    for z in r['khoa']: print(f'VÙNG KHOÁ {z.upper()}: trước khi lên web chạy đủ ~/Milano_tien_ich/ds_thu/vung_khoa_{z}.txt (luật CLAUDE.md).')
    if ghi or chay:
        ghi = ghi or tempfile.mkstemp(prefix='chon_bai_thu_', suffix='.txt')[1]
        Path(ghi).write_text('\n'.join(r['dong']) + '\n', encoding='utf-8'); print(f'Danh sách: {ghi}')
    sys.stdout.flush()   # in tóm tắt trước khi chay_thu in kết quả
    if not chay: return 0
    hong = 0
    for t in r['node']:
        k = subprocess.run(['node', str(goc / t)], capture_output=True, text=True, cwd=str(goc))
        print(f"  node {Path(t).name}: {'ĐẠT' if k.returncode == 0 else 'HỎNG'}")
        if k.returncode: hong += 1; print('\n'.join((k.stdout + k.stderr).strip().splitlines()[-6:]))
    if r['dong']:
        ct = os.environ.get('CHAY_THU', str(Path.home() / 'Milano_tien_ich/chay_thu.sh'))
        hong += subprocess.run(['bash', ct, str(goc), ghi, luong]).returncode != 0
    return 1 if hong else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
