#!/usr/bin/env python3
# Chép ẢNH của web Milano (kho ảnh Supabase) về Mac: chỉ tải ảnh mới / đổi cỡ, KHÔNG BAO GIỜ xoá ảnh đã chép.
# Dùng: python3 anh.py <thư mục đích>   — mã máy chủ đọc từ ~/.milano_sbp, khoá đọc ảnh xin lúc chạy, không ghi ra đĩa.
import json, os, sys, urllib.request, urllib.parse, urllib.error

REF = 'krndtaskjhjpnqauoqiw'
API = 'https://api.supabase.com/v1/projects/' + REF
GOC = 'https://%s.supabase.co/storage/v1/object/' % REF
DICH = os.path.abspath(sys.argv[1])
SBP = open(os.path.expanduser('~/.milano_sbp')).read().strip()

def mgmt(path, body=None):
    q = urllib.request.Request(API + path, json.dumps(body).encode() if body else None,
                               {'Authorization': 'Bearer ' + SBP, 'Content-Type': 'application/json',
                                'User-Agent': 'milano-sao-luu'}, method='POST' if body else 'GET')
    with urllib.request.urlopen(q, timeout=120) as r:
        return json.loads(r.read())

khoa = [k['api_key'] for k in mgmt('/api-keys?reveal=true') if k.get('name') == 'service_role'][0]
ds = mgmt('/database/query', {'query': "select bucket_id b, name n, coalesce((metadata->>'size')::bigint,-1) s "
                                      "from storage.objects where name not like '%/.emptyFolderPlaceholder' order by 1,2"})
moi = giu = loi = 0
for o in ds:
    b, n, s = o['b'], o['n'], int(o['s'])
    phan = [b] + n.split('/')
    if any(p in ('', '.', '..') for p in phan):
        print('BỎ (tên lạ):', b, n); loi += 1; continue
    p = os.path.join(DICH, *phan)
    if os.path.isfile(p) and (s < 0 or os.path.getsize(p) == s):
        giu += 1; continue
    os.makedirs(os.path.dirname(p), exist_ok=True)
    url = GOC + urllib.parse.quote(b) + '/' + urllib.parse.quote(n)
    try:
        q = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + khoa, 'apikey': khoa,
                                                 'User-Agent': 'milano-sao-luu'})
        with urllib.request.urlopen(q, timeout=120) as r:
            data = r.read()
        if s >= 0 and len(data) != s:
            raise ValueError('cỡ %d khác %d' % (len(data), s))
        tam = p + '.dang_tai'
        with open(tam, 'wb') as f:
            f.write(data)
        os.replace(tam, p)
        moi += 1
    except (urllib.error.URLError, OSError, ValueError) as e:
        print('LỖI tải', b, n, '-', e); loi += 1
with open(os.path.join(DICH, 'danh_sach.json'), 'w') as f:
    json.dump(ds, f, ensure_ascii=False)
print('ẢNH: trên máy chủ %d · đã có sẵn %d · tải mới %d · lỗi %d' % (len(ds), giu, moi, loi))
sys.exit(1 if loi else 0)
