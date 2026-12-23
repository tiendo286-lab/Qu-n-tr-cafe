# KHÔI PHỤC gói sao lưu vào một CSDL Postgres TRỐNG (đã có khung bảng, chưa có dòng nào).
# Dùng:  python khoi_phuc.py <gói.zip> "<địa chỉ csdl>"          chạy thử: thêm --thu (làm hết rồi hoàn tác)
# Máy chủ ở xa:  thêm --cho-phep-may-xa <tên máy chủ>  (phải gõ đúng tên máy trong địa chỉ)
# Luật: CSDL có sẵn dù chỉ MỘT dòng → từ chối, không có cờ nào bỏ qua. Không bao giờ xoá. Tất cả trong một giao dịch; lệch một bảng là hoàn tác hết.
import argparse, os, re, sys
import psycopg2
from psycopg2 import sql
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from goi_sao_luu import GoiHong, doc_goi

class TuChoi(Exception): pass
I = sql.Identifier
NEN = {'localhost', '127.0.0.1', '::1'}

def may_chu(dsn):
    d = psycopg2.extensions.parse_dsn(dsn)
    v = [x for k in ('host', 'hostaddr') for x in (d.get(k) or (os.environ.get('PG' + k.upper()) or '')).split(',') if x]
    if d.get('service') or os.environ.get('PGSERVICE'): v.append('service')   # không biết trỏ tới đâu: coi như máy xa
    return v

def kiem_may(dsn, cho_phep):
    xa = [h for h in may_chu(dsn) if h not in NEN and not h.startswith('/')]
    if xa and any(h != cho_phep for h in xa):
        raise TuChoi('Máy chủ "%s" không phải máy này. Muốn chạy vào máy xa phải thêm:  --cho-phep-may-xa %s' % (xa[0], xa[0]))

def thu_tu(bang, khoa):   # bảng cha trước, bảng con sau
    cha = {t: set() for t in bang}
    for con, ch in khoa:
        if con in cha and ch in cha and con != ch: cha[con].add(ch)
    ra = []
    while cha:
        san = sorted(t for t, c in cha.items() if not c) or sorted(cha)[:1]   # vòng khoá ngoại: lấy một bảng, kiểm lại sau
        for t in san: cha.pop(t)
        for c in cha.values(): c.difference_update(san)
        ra += san
    return ra

def khoi_phuc(goi, dsn, cho_phep=None, thu=False, noi=print):
    kiem_may(dsn, cho_phep)
    ke, dl = doc_goi(goi)
    con = psycopg2.connect(dsn); con.autocommit = False; c = con.cursor()
    def hoi(q, *a): c.execute(q, a or None); return c.fetchall()
    try:
        c.execute("set local lock_timeout = '5s'; set local timezone = 'UTC'; set local datestyle = 'ISO, MDY'; set local bytea_output = 'hex'; set local search_path = public")
        dich = {r[0] for r in hoi("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")}
        for t in sorted(dich): c.execute(sql.SQL('lock table public.{} in exclusive mode').format(I(t)))
        co = []
        for t in sorted(dich):
            c.execute(sql.SQL('select exists (select 1 from public.{})').format(I(t)))
            if c.fetchone()[0]: co.append(t)
        if hoi("select to_regclass('sao_luu.snapshots') is not null")[0][0] and hoi('select exists (select 1 from sao_luu.snapshots)')[0][0]: co.append('sao_luu.snapshots')
        if co: raise TuChoi('CSDL này ĐÃ CÓ DỮ LIỆU (%d bảng, vd %s). Công cụ chỉ nạp vào CSDL trống và không bao giờ xoá.' % (len(co), ', '.join(co[:5])))
        thieu = sorted(set(dl) - dich)
        if thieu: raise TuChoi('Khung CSDL thiếu bảng: %s. Dựng khung bằng đúng bộ tệp SQL của gói (tệp cuối: %s).' % (', '.join(thieu), max(ke['tep'] or ['?'], key=lambda f: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', f)])))
        la = sorted(dich - set(dl) - set(ke['ngoai']))
        if la: raise TuChoi('Khung CSDL có bảng gói không biết: %s. Dựng khung bằng đúng bộ tệp SQL của gói.' % ', '.join(la))
        for t in sorted(dl):
            cot = [r[0] for r in hoi('select a.attname || \' \' || format_type(a.atttypid, a.atttypmod) from pg_attribute a where a.attrelid = %s::regclass and a.attnum > 0 and not a.attisdropped order by a.attname collate "C"', 'public."%s"' % t)]
            if cot != ke['cot'].get(t): raise TuChoi('Bảng %s có cột khác gói: %s' % (t, ', '.join(sorted(set(cot) ^ set(ke['cot'].get(t) or [])))))
        luon = hoi("select tgrelid::regclass::text, tgname from pg_trigger where tgenabled in ('A', 'R') and not tgisinternal and tgrelid in (select oid from pg_class where relnamespace = 'public'::regnamespace)")
        if luon: raise TuChoi('Có trigger luôn chạy, không tắt được: %s' % luon[:3])
        c.execute("set local session_replication_role = 'replica'")   # không bắn trigger nghiệp vụ: số liệu vào y nguyên
        khoa = hoi("select conrelid::regclass::text, confrelid::regclass::text from pg_constraint where contype = 'f' and connamespace = 'public'::regnamespace")
        for t in thu_tu(dl, khoa):
            cot = [r[0] for r in hoi("select attname from pg_attribute where attrelid = %s::regclass and attnum > 0 and not attisdropped and attgenerated = '' order by attnum", 'public."%s"' % t)]
            q = sql.SQL('insert into public.{t} ({c}) overriding system value select {c} from jsonb_populate_recordset(null::public.{t}, %s::jsonb)').format(t=I(t), c=sql.SQL(',').join(map(I, cot)))
            for i in range(0, len(dl[t]), 1000): c.execute(q, ('[' + ','.join(dl[t][i:i + 1000]) + ']',))
        lech = []
        for t in sorted(dl):
            c.execute(sql.SQL("select count(*), md5(coalesce(string_agg(l, E'\\n' order by l collate \"C\"), '')) from (select to_jsonb(x)::text l from public.{} x) s").format(I(t)))
            n, m = c.fetchone()
            if (n, m) != (ke['bang'][t]['dong'], ke['bang'][t]['md5']): lech.append('%s (%s dòng, gói %s)' % (t, n, ke['bang'][t]['dong']))
        if lech: raise TuChoi('Nạp xong nhưng không khớp gói: ' + '; '.join(lech[:10]))
        mo_coi = []
        for ten, a, b, ca, cb in hoi("""select conname, conrelid::regclass::text, confrelid::regclass::text,
              (select array_agg(quote_ident(attname) order by k.o)::text[] from unnest(conkey) with ordinality k(n, o) join pg_attribute on attrelid = conrelid and attnum = k.n),
              (select array_agg(quote_ident(attname) order by k.o)::text[] from unnest(confkey) with ordinality k(n, o) join pg_attribute on attrelid = confrelid and attnum = k.n)
              from pg_constraint where contype = 'f' and convalidated and connamespace = 'public'::regnamespace"""):
            c.execute('select count(*) from %s x where %s and not exists (select 1 from %s y where %s)' % (a, ' and '.join('x.%s is not null' % k for k in ca), b, ' and '.join('y.%s = x.%s' % (v, k) for k, v in zip(ca, cb))))
            n = c.fetchone()[0]
            if n: mo_coi.append('%s.%s: %s dòng' % (a, ten, n))
        if mo_coi: raise TuChoi('Có dòng mất dòng cha: ' + '; '.join(mo_coi[:10]))
        dem = 0
        for seq, bang, cot in hoi("""select s.relname, t.relname, a.attname from pg_class s left join pg_depend d on d.objid = s.oid and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i') and d.refobjsubid > 0
              left join pg_class t on t.oid = d.refobjid left join pg_attribute a on a.attrelid = t.oid and a.attnum = d.refobjsubid where s.relkind = 'S' and s.relnamespace = 'public'::regnamespace"""):
            lon = 0
            if bang: c.execute(sql.SQL('select max({}) from public.{}').format(I(cot), I(bang))); lon = c.fetchone()[0] or 0
            lon = max(lon, int(ke['so_dem'].get(seq) or 0))
            if lon > 0 and not thu: c.execute('select setval(%s, %s, true)', ('public."%s"' % seq, lon)); dem += 1   # setval không hoàn tác được nên chạy thử thì bỏ qua
        mau = hoi('select count(*) from public.accounts a where auth_user_id is not null and not exists (select 1 from auth.users u where u.id = a.auth_user_id)') if 'accounts' in dl and hoi("select to_regclass('auth.users') is not null")[0][0] else [(None,)]
        if thu: con.rollback()
        else: con.commit()
    except BaseException: con.rollback(); raise
    finally: con.close()
    n = sum(map(len, dl.values()))
    noi(('CHẠY THỬ ĐẠT (đã hoàn tác, csdl vẫn trống)' if thu else 'KHÔI PHỤC XONG') + ': %d bảng, %d dòng, md5 khớp từng bảng; khoá ngoại đủ; đặt lại %d bộ đếm.' % (len(dl), n, dem))
    noi('Không nằm trong gói: %s; tài khoản đăng nhập (auth), ảnh / tệp trong kho, Edge Function — xem tai_lieu/KHOI_PHUC.md.' % ', '.join(ke['ngoai']))
    if mau[0][0]: noi('%d tài khoản chưa có đăng nhập trên máy chủ này → làm bước "Tài khoản đăng nhập" trong tai_lieu/KHOI_PHUC.md.' % mau[0][0])
    return ke

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('goi'); p.add_argument('csdl'); p.add_argument('--thu', action='store_true'); p.add_argument('--cho-phep-may-xa', metavar='TÊN_MÁY')
    a = p.parse_args()
    try: khoi_phuc(a.goi, a.csdl, a.cho_phep_may_xa, a.thu)
    except (GoiHong, TuChoi) as e: print('TỪ CHỐI —', e); sys.exit(1)
    except psycopg2.Error as e: print('LỖI, đã hoàn tác hết —', str(e).strip().split('\n')[0]); sys.exit(1)
