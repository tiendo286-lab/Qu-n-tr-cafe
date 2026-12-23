# DIỄN TẬP KHÔI PHỤC trên chính máy này (không đụng máy chủ thật): dựng một Postgres tạm, dựng khung từ các tệp SQL trong supabase/, nạp gói, đối chiếu.
# Dùng: python dien_tap.py <gói.zip> [thư mục tạm]      Cài một lần: python3 -m venv ~/milano_dien_tap && ~/milano_dien_tap/bin/pip install pgserver psycopg2-binary
import os, subprocess, sys, tempfile, time
import pgserver, psycopg2
D = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(D, '..', '..')
sys.path.insert(0, D)
from goi_sao_luu import GoiHong, doc_goi
from khoi_phuc import TuChoi, khoi_phuc
from dung_khung import dung_khung, nap_khung

def main():
    try: ke, dl = doc_goi(sys.argv[1])
    except GoiHong as e: print('GÓI HỎNG —', e); return 1
    tam = sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp(prefix='milano_dien_tap_')
    print('1/4 Gói tốt, chụp lúc', ke['luc'])
    # dựng khung theo ĐÚNG thứ tự máy thật đã chạy các tệp (sổ app_migrations nằm trong gói), không theo số tệp
    lenh = [sys.executable, os.path.join(GOC, 'kiem_tra', 'may_chu_cuc_bo', 'dung_csdl.py'), os.path.join(GOC, 'supabase')]
    if dl.get('app_migrations'):
        so = os.path.join(tam, 'so_tep_da_chay.jsonl'); open(so, 'w', encoding='utf-8').write('\n'.join(dl['app_migrations']) + '\n')
        lenh.append('--theo-so=' + so)
    r = subprocess.run(lenh, env={**os.environ, 'PG_DIR': os.path.join(tam, 'pg')}, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-500:]); return 1
    print('2/4 Dựng khung từ các tệp SQL (%s)' % ('theo sổ tệp đã chạy' if dl.get('app_migrations') else 'theo số tệp'))
    srv = pgserver.get_server(os.path.join(tam, 'pg', 'data'), cleanup_mode='stop')
    k = psycopg2.connect(srv.get_uri()); k.autocommit = True; c = k.cursor()
    ten = 'kp_' + time.strftime('%Y%m%d_%H%M%S'); c.execute('create database ' + ten); c.close(); k.close()
    s = dung_khung(srv.get_uri(), os.path.join(tam, 'khung'))
    d = psycopg2.extensions.make_dsn(srv.get_uri(), dbname=ten)
    k = psycopg2.connect(d); k.cursor().execute('create schema auth; create schema storage; create schema extensions; create schema cron; create table auth.users(id uuid primary key); create table storage.objects(id uuid, bucket_id text, name text, owner uuid)')
    k.cursor().execute("create function auth.uid() returns uuid language sql stable as 'select null::uuid'; create function auth.jwt() returns jsonb language sql stable as 'select ''{}''::jsonb'; create function auth.role() returns text language sql stable as 'select ''anon''::text'; create function storage.foldername(name text) returns text[] language sql as 'select string_to_array(name, ''/'')'"); k.commit(); k.close()
    nap_khung(s, d)
    print('3/4 Nạp gói vào csdl trống', ten)
    try: khoi_phuc(sys.argv[1], d)
    except TuChoi as e: print('CHƯA ĐẠT —', e); return 1
    print('4/4 DIỄN TẬP ĐẠT. Dữ liệu thử nằm ở', tam, '(có dữ liệu thật của quán: xem xong tự bỏ vào Thùng rác).'); return 0

if __name__ == '__main__': sys.exit(main())
