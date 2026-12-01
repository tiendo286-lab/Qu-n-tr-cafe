# Xuất KHUNG (bảng, hàm, quyền — không có dòng dữ liệu nào) từ một CSDL CỤC BỘ đã dựng bằng các tệp SQL. Chỉ đọc.
# Dùng: python dung_khung.py "<csdl đã dựng>" <thư mục ra>   → khung.sql (nạp TRƯỚC khi khôi phục) + khung_sau.sql (kho ảnh + lịch tự chạy, nạp SAU khi khôi phục)
import os, re, subprocess, sys
import psycopg2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from khoi_phuc import TuChoi, kiem_may

def pg_dump():
    import pgserver
    return os.path.join(os.path.dirname(pgserver.__file__), 'pginstall', 'bin', 'pg_dump')

def dung_khung(dsn, ra):
    kiem_may(dsn, None); os.makedirs(ra, exist_ok=True)
    s = subprocess.run([pg_dump(), '--schema-only', '--no-owner', '-n', 'public', '-n', 'sao_luu', '-d', dsn], check=True, capture_output=True, text=True).stdout
    s = s.replace('CREATE SCHEMA public;', 'CREATE SCHEMA IF NOT EXISTS public;').replace('CREATE SCHEMA sao_luu;', 'CREATE SCHEMA IF NOT EXISTS sao_luu;')
    k = psycopg2.connect(dsn); c = k.cursor()
    # hàm mật mã GIẢ của bộ chạy thử không được mang sang máy thật (Supabase có sẵn pgcrypto): bỏ khỏi tệp khung.sql ghi ra
    that = re.sub(r'CREATE FUNCTION public\.(?:crypt|gen_salt|digest|gen_random_bytes)\(.*?\$\$;\n', '', s, flags=re.S)
    that = re.sub(r'(?m)^(?:GRANT|REVOKE|COMMENT)[^\n]* FUNCTION public\.(?:crypt|gen_salt|digest|gen_random_bytes)\([^\n]*\n', '', that)
    c.execute("select format('drop policy if exists %I on storage.objects;' || E'\\n' || 'create policy %I on storage.objects as %s for %s to %s%s%s;', policyname, policyname, permissive, cmd, array_to_string(array(select quote_ident(r) from unnest(roles) r), ','), coalesce(' using (' || qual || ')', ''), coalesce(' with check (' || with_check || ')', '')) from pg_policies where schemaname = 'storage' and tablename = 'objects' order by policyname")
    luat = [r[0] for r in c.fetchall()]
    c.execute("select format('insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values (%L, %L, %L, %L, %L) on conflict (id) do nothing;', id, name, public, file_size_limit, allowed_mime_types) from storage.buckets order by id"); kho = [r[0] for r in c.fetchall()]
    c.execute("select format('select cron.schedule(%L, %L, %L);', jobname, schedule, command) from cron.job order by jobname"); lich = [r[0] for r in c.fetchall()]
    k.close()
    open(os.path.join(ra, 'khung.sql'), 'w').write(that)
    open(os.path.join(ra, 'khung_sau.sql'), 'w').write('-- Nạp SAU khi khôi phục xong\n' + '\n'.join(kho + luat + lich) + '\n')
    return s

def nap_khung(s, dsn):   # nạp vào csdl chưa có bảng nào
    kiem_may(dsn, None); k = psycopg2.connect(dsn); c = k.cursor()
    c.execute("select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")
    if c.fetchone()[0]: raise TuChoi('CSDL đích đã có bảng.')
    c.execute(s); k.commit(); k.close()

if __name__ == '__main__':
    try: dung_khung(sys.argv[1], sys.argv[2]); print('Đã xuất khung vào', sys.argv[2])
    except TuChoi as e: print('TỪ CHỐI —', e); sys.exit(1)
