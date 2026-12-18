#!/usr/bin/env python3
"""Bài kiểm cho kiem_tra/chon_bai_thu.py (16/12/2026 — web nhẹ khi sửa, phần 2).
Chạy: python3 kiem_tra/chon_bai_thu_test.py   → in ĐẠT / LỖI từng ý, thoát 1 nếu có ý hỏng."""
import sys, tempfile
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(GOC / 'kiem_tra'))
KQ = []
def ok(c, m): KQ.append((bool(c), m)); print(('ĐẠT ' if c else 'LỖI ') + m)

def kho_gia(d: Path):
    t = {
        'docs/js/app.js': "import { x } from './ui.js?v=1';\nconst PAGES = {\n  '/a': 'trang_a',   // trang A\n  '/b/c': 'trang_b',\n  '/d': 'trang_d',\n  '/e': 'trang_e',\n  '/k': 'trang_k',\n  '/n': 'trang_n',\n};\nconst m = await import(`./pages/${mod}.js?v=1`);\n",
        'docs/js/ui.js': "export const x = 1;\n",
        'docs/js/chung.js': "import { x } from './ui.js?v=1';\nexport const y = 2;\n",
        'docs/js/pages/trang_a.js': "import { y } from '../chung.js?v=1';\nimport { x } from '../ui.js?v=1';\nrpc('app_a_lay');\n",
        'docs/js/pages/trang_b.js': "import('../chung.js?v=1').then(() => 1);\n",
        'docs/js/pages/trang_d.js': "import { x } from '../ui.js?v=1';\nrpc('app_x', {});\n",
        'docs/js/pages/trang_e.js': "export const e = 1;\n",
        'docs/js/pages/trang_k.js': "export const k = 1;\n",
        'docs/js/pages/trang_n.js': "export const n = 1;\n",
        'kiem_tra/trinh_duyet/flow_k.js': "// Bài K: vai có chữ số\n// Chạy: index.html?auto=1&role=c1&script=flow_k  (và role=ql2)\nlocation.hash = '#/k';\n",
        'kiem_tra/trinh_duyet/flow_l.js': "// Bài L cần dữ liệu giả riêng. Chạy (chuan_bi.sh … --dao-tao-gia): index.html?auto=1&role=chu&script=flow_l\nlocation.hash = '#/k';\n",
        'kiem_tra/trinh_duyet/flow_n.js': "// Bài N: cờ riêng theo vai\n// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_n  (role=ql; role=nv&open=1)\nlocation.hash = '#/n';\n",
        'kiem_tra/trinh_duyet/flow_o.js': "// Bài O: vai cuối nhóm có cờ riêng — role=chu / ql / ql&hoc=1\n// Chạy: index.html?auto=1&confirm=1&role=chu&script=flow_o\nlocation.hash = '#/n';\n",
        'kiem_tra/trinh_duyet/flow_p.js': "// Bài P\n// Chạy: index.html?auto=1&role=chu&confirm=1&script=flow_p&xnva=ql.\nlocation.hash = '#/n';\n",
        'kiem_tra/trinh_duyet/flow_x.js': "// Bài X\n// Chạy: index.html?auto=1&cd=1&role=<chu|qlt>&script=flow_x  và  test/phone.html?...\nlocation.hash = '#/e';\n",
        'kiem_tra/trinh_duyet/flow_a.js': "// Bài A\n// Chạy: index.html?auto=1&role=chu&script=flow_a  (role=qlt, ql)\nlocation.hash = '#/a';\n",
        'kiem_tra/trinh_duyet/flow_b.js': "// Bài B không ghi vai\nlocation.hash = `#/b/c?thang=${m}`;\n",
        'kiem_tra/trinh_duyet/flow_d.js': "// role=nv\nlocation.hash = '#/d';\n",
        'kiem_tra/trinh_duyet/flow_m.js': "// role=chu|qlt\nconst M = await import('../js/chung.js');\n",
        'kiem_tra/x_tinh.mjs': "import { y } from '../docs/js/chung.js';\n",
        'kiem_tra/z.mjs': "import { x } from '../docs/js/ui.js';\n",
    }
    for p, s in t.items():
        f = d / p; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(s, encoding='utf-8')

try:
    import chon_bai_thu as C
except Exception as e:
    ok(False, f'0. nạp chon_bai_thu.py: {e}'); sys.exit(1)

with tempfile.TemporaryDirectory() as td:
    d = Path(td); kho_gia(d)
    flows = lambda r: sorted({x.split('script=')[1] for x in r['dong']})
    r = C.chon(d, ['docs/js/chung.js'])
    ok(flows(r) == ['flow_a', 'flow_b', 'flow_m'] and not r['rong'], f"a. sửa mô-đun chung → bài của cả 2 trang nạp nó (kể cả import() động) + bài nạp thẳng, không lấy trang khác ({flows(r)})")
    ok('kiem_tra/x_tinh.mjs' in r['node'] and 'kiem_tra/z.mjs' not in r['node'], f"g. bài node nạp mô-đun bị sửa thì chọn, bài khác không ({r['node']})")
    ok('flow_b' in flows(C.chon(d, ['docs/js/pages/trang_b.js'])), 'b. đường có tham số `#/b/c?thang=${m}` vẫn khớp trang b')
    va = sorted(x for x in r['dong'] if x.endswith('script=flow_a'))
    ok(va == ['role=chu&confirm=1&script=flow_a', 'role=ql&confirm=1&script=flow_a', 'role=qlt&confirm=1&script=flow_a'], f'c1. vai "role=chu … (role=qlt, ql)" → 3 dòng ({va})')
    ok([x for x in r['dong'] if x.endswith('script=flow_b')] == ['role=chu&confirm=1&script=flow_b'], 'c2. bài không ghi vai → chỉ chạy vai chu')
    ok(sorted(x.split('&')[0] for x in r['dong'] if x.endswith('script=flow_m')) == ['role=chu', 'role=qlt'], 'c3. vai "role=chu|qlt" → 2 dòng')
    ok(flows(C.chon(d, ['kiem_tra/trinh_duyet/flow_d.js'])) == ['flow_d'], 'd. sửa chính một bài thử → chọn bài đó')
    re_ = C.chon(d, ['kiem_tra/trinh_duyet/sb_gia.js'], ham_sua={'app_x'})
    ok(flows(re_) == ['flow_d'], f"e. sửa giả lập / SQL của hàm app_x → chọn bài của trang gọi app_x ({flows(re_)})")
    rl = C.chon(d, ['docs/js/ui.js'])
    ok(rl['rong'] and not rl['dong'], f"f1. sửa tệp lõi (app.js nạp) → báo rộng, không kéo theo mọi trang ({rl['dong']})")
    ok(not C.chon(d, ['docs/js/app.js'])['dong'], 'f3. sửa app.js (trang nào cũng nạp lại nó) → không kéo theo mọi trang')
    r1 = C.chon(d, ['docs/js/chung.js'], mot_vai=True)
    ok(sorted(r1['dong']) == ['role=chu&confirm=1&script=flow_a', 'role=chu&confirm=1&script=flow_b', 'role=chu&confirm=1&script=flow_m'], f"i. --mot-vai: mỗi bài chỉ vai đầu ({r1['dong']})")
    ok(C.chon(d, ['docs/assets/them.css'])['rong'], 'f2. sửa css → báo rộng')
    ok(not C.chon(d, ['tai_lieu/BAN_GIAO.md'])['dong'], 'h. sửa tài liệu → không cần bài thử trình duyệt')
    rx = C.chon(d, ['docs/js/pages/trang_e.js'])['dong']
    ok(rx == ['role=chu&cd=1&script=flow_x', 'role=qlt&cd=1&script=flow_x'], f'j. dòng "Chạy: …?auto=1&cd=1&role=<chu|qlt>&script=…" → giữ cờ cd=1, không thêm confirm=1, vai trong <…> ({rx})')
    rk = C.chon(d, ['docs/js/pages/trang_k.js'])
    ok(rk['dong'] == ['role=c1&confirm=1&script=flow_k', 'role=ql2&confirm=1&script=flow_k'], f"k. vai có chữ số (role=c1, role=ql2 — có trong giả lập) → chạy đúng vai đó ({rk['dong']})")
    ok(rk.get('rieng') == ['flow_l'] and not any('flow_l' in x for x in rk['dong']), f"l. bài cần dữ liệu giả riêng (--dao-tao-gia) → không trộn vào bộ chạy chung, báo chạy riêng ({rk.get('rieng')})")
    rn = C.chon(d, ['docs/js/pages/trang_n.js'])['dong']; cua = lambda t: [x for x in rn if x.endswith('script=' + t)]
    ok(cua('flow_n') == ['role=chu&confirm=1&script=flow_n', 'role=ql&confirm=1&script=flow_n', 'role=nv&open=1&confirm=1&script=flow_n'], f"m1. vai có cờ riêng (role=nv&open=1) → dòng của vai đó kèm cờ ({cua('flow_n')})")
    ok(cua('flow_o') == ['role=chu&confirm=1&script=flow_o', 'role=ql&confirm=1&script=flow_o', 'role=ql&hoc=1&confirm=1&script=flow_o'], f"m2. \"role=chu / ql / ql&hoc=1\" → cờ chỉ gắn vai cuối, ql thường vẫn chạy ({cua('flow_o')})")
    ok(cua('flow_p') == ['role=chu&confirm=1&script=flow_p'], f"m3. cờ chung (confirm) không lặp, phần sau script= không lấy ({cua('flow_p')})")

# kho thật: sửa bln_may.js (máy sửa HRM — trang ngày nạp nó) → bài của trang Đối soát lương HRM
r = C.chon(GOC, ['docs/js/bln_may.js'])
f = {x.split('script=')[1] for x in r['dong']}
ok({'flow_hrm_may', 'flow_bln_ngay'} <= f and 'flow_stc6' not in f and not r['rong'], f"t1. kho thật: sửa bln_may.js → có flow_hrm_may, flow_bln_ngay, không có flow_stc6 ({sorted(f)[:12]})")
ok(any('role=qlt' in x and x.endswith('flow_hrm_may') for x in r['dong']), 't2. kho thật: flow_hrm_may chạy cả vai qlt')
rc = C.chon(GOC, ['kiem_tra/trinh_duyet/flow_ccd.js'])['dong']
ok('role=chu&cd=1&script=flow_ccd' in rc and 'role=qlt&cd=1&script=flow_ccd' in rc and not any('confirm' in x for x in rc), f't5. kho thật: flow_ccd chạy với cờ cd=1 như danh sách cũ ({rc})')
ra = C.chon(GOC, ['docs/js/app.js'])
ok(ra['rong'] and {x.split('script=')[1] for x in ra['dong']} <= set(C.KHOI), f"t4. kho thật: sửa app.js → chỉ bộ khói ({len(ra['dong'])} dòng)")
rs = C.chon(GOC, ['docs/js/pages/so_thu_chi.js'])
ok('tien' in rs['khoa'] and any(x.endswith('script=flow_stc6') for x in rs['dong']), f"t3. kho thật: sửa Sổ thu chi → có flow_stc6 + nhắc vùng khoá tiền ({rs['khoa']}, {len(rs['dong'])} dòng)")

rm_ = C.chon(GOC, ['kiem_tra/trinh_duyet/flow_cm182.js'])['dong']
ok(rm_ == ['role=c1&confirm=1&script=flow_cm182', 'role=ql&confirm=1&script=flow_cm182'], f't6. kho thật: flow_cm182 chạy vai c1 + ql (không chạy vai nv — nhân viên đã nghỉ trong dữ liệu thử) ({rm_})')
rp = C.chon(GOC, ['kiem_tra/trinh_duyet/flow_pcdt.js'])
ok('flow_pcdt' in rp.get('rieng', []) and not any('flow_pcdt' in x for x in rp['dong']), f"t7. kho thật: flow_pcdt (cần --dao-tao-gia) báo chạy riêng ({rp.get('rieng')})")
rl_ = C.chon(GOC, ['kiem_tra/trinh_duyet/flow_sl245.js'])['dong']
ok(rl_ and all('slcanh=1' in x for x in rl_ if 'role=chu' in x) and any('role=ql' in x for x in rl_), f't8. kho thật: flow_sl245 vai chu chạy kèm slcanh=1, có cả vai ql ({rl_})')

rv_ = C.chon(GOC, ['kiem_tra/trinh_duyet/flow_lv244.js'])['dong']
ok('role=nv&open=1&confirm=1&script=flow_lv244' in rv_ and 'role=nv&confirm=1&script=flow_lv244' not in rv_, f't9. kho thật: flow_lv244 vai nv chạy kèm open=1 như dòng Chạy: ({rv_})')

hong = [m for c, m in KQ if not c]
print(f"\n{len(KQ) - len(hong)}/{len(KQ)} ý đạt")
sys.exit(1 if hong else 0)
