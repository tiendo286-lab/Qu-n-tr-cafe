# Bài thử khôi phục: python kiem_tra/khoi_phuc_245_cuc_bo.py <máy chủ cục bộ> <csdl nguồn đã nạp 245> <csdl đích MỚI, chưa có> <thư mục tạm>
# Tạo gói qua đúng hàm web gọi (vai Chủ), có luồng khác ghi liên tục lúc chụp; dựng khung trống; khôi phục; so md5; thêm dòng mới; thử các cửa từ chối.
import json, os, sys, threading, zipfile
import psycopg2
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(G, 'cong_cu', 'khoi_phuc'))
from goi_sao_luu import GoiHong, doc_goi
from khoi_phuc import TuChoi, khoi_phuc, kiem_may
from dung_khung import dung_khung, nap_khung
H, N, T, W = sys.argv[1:5]; dsn = lambda d: psycopg2.extensions.make_dsn(host=H, user='postgres', dbname=d)
hong = []
def ok(dk, ten): print(('ĐẠT  ' if dk else 'HỎNG ') + ten); dk or hong.append(ten)
def tu_choi(f, loai, ten, *chu):
    try: f(); ok(False, ten)
    except loai as e: ok(all(x in str(e) for x in chu), ten + ' → ' + str(e)[:110])
def goi(ban=None, ghi_kem=False, ten='goi.zip'):
    k = psycopg2.connect(dsn(N)); c = k.cursor()
    c.execute("select set_config('request.jwt.claims', json_build_object('sub', auth_user_id, 'role', 'authenticated')::text, false), set_config('request.jwt.claim.sub', auth_user_id::text, false) from accounts where system_role = 'chu' limit 1")
    dung = threading.Event(); dem = [0]
    def ghi():
        g = psycopg2.connect(dsn(N)); g.autocommit = True; x = g.cursor()
        while not dung.is_set(): x.execute("insert into audit_log(action, detail) values ('thu_ghi_kem', 'x'); insert into notifications(account_id, title, body, link, created_at) values (1, 'x', 'x', '', vn_now_text())"); dem[0] += 1
    th = threading.Thread(target=ghi)
    if ghi_kem: th.start()
    c.execute('select app_backup_goi_tao(%s)', (ban,)); ke = c.fetchone()[0]; dl = {}
    for t, b in ke['bang'].items():
        tr = []
        for i in range(b['trang']): c.execute('select app_backup_goi_trang(%s, %s, %s)', (ke['goi'], t, i)); tr.append(c.fetchone()[0])
        dl[t] = '\n'.join(tr)
    if ghi_kem: dung.set(); th.join()
    k.commit(); k.close()
    p = os.path.join(W, ten)
    with zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('KE.json', json.dumps(ke))
        for t, s in dl.items(): z.writestr('du_lieu/%s.jsonl' % t, s)
    return p, ke, dem[0]
os.makedirs(W, exist_ok=True)
# dữ liệu nguồn thêm vài nghìn dòng để có nhiều trang; trong csdl thử
k = psycopg2.connect(dsn(N)); k.autocommit = True; c = k.cursor(); c.execute("insert into audit_log(action, detail) select 'thu', 'dòng ' || i || E' có \\n xuống dòng, \"nháy\"' from generate_series(1, 2500) i")
p, ke, n = goi(ghi_kem=True); ke2, dl = doc_goi(p)
ok(n > 0 and len(dl) == len(ke['bang']), 'gói chụp lúc có người ghi (%d lần ghi xen vào): %d bảng, %d dòng, đủ số dòng + md5' % (n, len(dl), sum(map(len, dl.values()))))
a = len([x for x in dl['audit_log'] if '"thu_ghi_kem"' in x]); b = len([x for x in dl['notifications'] if '"title": "x"' in x])
ok(abs(a - b) <= 0 or a - b == 1, 'hai bảng cùng một ảnh chụp (%d / %d)' % (a, b))
ids = [json.loads(x)['id'] for x in dl['audit_log']]; ok(len(ids) == len(set(ids)) > 2500, 'audit_log nhiều trang: không trùng dòng')
# khung trống
c.execute("select 1 from pg_database where datname = %s", (T,)); assert not c.fetchone(), 'csdl đích đã có: ' + T
s = dung_khung(dsn(N), os.path.join(W, 'khung'))
tu_choi(lambda: khoi_phuc(p, dsn(N)), TuChoi, 'từ chối csdl đã có dữ liệu', 'ĐÃ CÓ DỮ LIỆU')
c.execute('create database "%s"' % T); d = psycopg2.connect(dsn(T)); d.autocommit = True; x = d.cursor()
x.execute("""create schema auth; create schema storage; create schema extensions; create schema cron; create table auth.users(id uuid primary key); create table storage.objects(id uuid, bucket_id text, name text, owner uuid);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$; create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.role() returns text language sql stable as $$ select 'anon'::text $$; create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$""")
nap_khung(s, dsn(T))
# cửa từ chối
tu_choi(lambda: khoi_phuc(p, 'host=db.vidu.supabase.co dbname=x user=y'), TuChoi, 'từ chối máy xa', 'không phải máy này')
tu_choi(lambda: kiem_may('host=localhost hostaddr=10.1.2.3 dbname=x', None), TuChoi, 'từ chối hostaddr lạ', '10.1.2.3')
tu_choi(lambda: kiem_may('host=localhost,db.vidu.co dbname=x', None), TuChoi, 'từ chối danh sách máy có máy xa', 'db.vidu.co')
tu_choi(lambda: kiem_may('postgresql://u@db.vidu.co/x', 'may.khac'), TuChoi, 'gõ sai tên máy xa thì vẫn từ chối', 'db.vidu.co')
kiem_may('postgresql://u@db.vidu.co/x', 'db.vidu.co'); ok(True, 'gõ đúng tên máy xa thì qua cửa máy')
def sua(ten, f):
    q = os.path.join(W, ten)
    with zipfile.ZipFile(p) as z, zipfile.ZipFile(q, 'w') as o:
        for n_ in z.namelist():
            v = f(n_, z.read(n_))
            if v is not None: o.writestr(n_, v)
    return q
tu_choi(lambda: khoi_phuc(sua('thieu.zip', lambda t, v: None if t == 'du_lieu/employees.jsonl' else v), dsn(T)), GoiHong, 'gói thiếu bảng', 'employees')
tu_choi(lambda: khoi_phuc(sua('sai.zip', lambda t, v: v[:-5] if t == 'du_lieu/audit_log.jsonl' else v), dsn(T)), GoiHong, 'gói bị sửa', 'audit_log')
def kk(f):
    def g(t, v):
        if t != 'KE.json': return v
        j = json.loads(v); f(j); return json.dumps(j)
    return g
tu_choi(lambda: khoi_phuc(sua('cot.zip', kk(lambda j: j['cot'].__setitem__('employees', ['id bigint']))), dsn(T)), TuChoi, 'khung khác cột', 'employees')
khoi_phuc(p, dsn(T), thu=True); x.execute('select count(*) from audit_log'); ok(x.fetchone()[0] == 0, 'chạy thử --thu rồi csdl vẫn trống')
khoi_phuc(p, dsn(T)); 
# so độc lập + dòng mới
x.execute("set timezone='UTC'"); lech = []
for t, b in ke['bang'].items():
    x.execute("select count(*), md5(coalesce(string_agg(l, E'\\n' order by l collate \"C\"), '')) from (select to_jsonb(q)::text l from public.\"%s\" q) s" % t); r = x.fetchone()
    if r != (b['dong'], b['md5']): lech.append(t)
ok(not lech, 'sau khôi phục: md5 khớp cả %d bảng %s' % (len(ke['bang']), lech))
x.execute("""select s.relname, t.relname, a.attname from pg_class s join pg_depend d on d.objid = s.oid and d.classid='pg_class'::regclass and d.deptype in ('a','i') and d.refobjsubid > 0 join pg_class t on t.oid = d.refobjid join pg_attribute a on a.attrelid = t.oid and a.attnum = d.refobjsubid where s.relkind = 'S' and s.relnamespace = 'public'::regnamespace""")
trung = []; sq = x.fetchall()
for q, t, cot in sq:
    x.execute('select nextval(%s), (select coalesce(max("%s"), 0) from public."%s")' % ("'public.\"%s\"'" % q, cot, t)); v, m = x.fetchone()
    if v <= m: trung.append(t)
ok(not trung and len(sq) > 50, 'số kế tiếp của %d bộ đếm đều lớn hơn mã đang có %s' % (len(sq), trung))
x.execute("insert into audit_log(action) values ('sau_khoi_phuc') returning id"); ok(x.fetchone()[0] > max(ids), 'thêm dòng audit_log mới')
x.execute("select set_config('request.jwt.claims', json_build_object('sub', auth_user_id, 'role', 'authenticated')::text, false), set_config('request.jwt.claim.sub', auth_user_id::text, false) from accounts where system_role = 'chu' limit 1")
x.execute("select (app_backup_goi_tao() ->> 'goi') is not null"); ok(x.fetchone()[0], 'hàm web (vai Chủ) chạy được trên csdl vừa khôi phục')
try: x.execute("insert into employee_contacts(employee_id) values (-5)"); ok(False, 'khoá ngoại phải hoạt động lại')
except psycopg2.Error as e: ok('foreign key' in str(e), 'khoá ngoại hoạt động lại sau khôi phục')
tu_choi(lambda: khoi_phuc(p, dsn(T)), TuChoi, 'chạy lần hai: từ chối', 'ĐÃ CÓ DỮ LIỆU')
c.execute("select app__auto_backup()"); c.execute('select max(id) from sao_luu.snapshots'); pb, kb, _ = goi(c.fetchone()[0], ten='tu_dong.zip'); doc_goi(pb); ok(True, 'gói lấy từ bản tự động cũng đúng số dòng + md5')
print('KẾT QUẢ:', 'ĐẠT HẾT' if not hong else 'HỎNG %d: %s' % (len(hong), hong)); sys.exit(1 if hong else 0)
