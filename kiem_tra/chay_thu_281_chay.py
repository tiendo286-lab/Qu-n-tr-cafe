#!/usr/bin/env python3
"""Ghép tệp 281 (nạp 2 lần — thử chạy lại được) + kiem_tra/chay_thu_281.sql, gửi MỘT lần qua Management API (một giao dịch, khối cuối báo REPORT>> nên tự hoàn tác).
Mã sbp_ đọc ở ~/.milano_sbp (không in mã). In kết quả + kiểm lại hàm mới KHÔNG còn trên máy chủ (đã hoàn tác)."""
import json, os, sys, urllib.request, urllib.error
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
f = open(os.path.join(G, 'supabase', '281_chot_thang_sua_het.sql'), encoding='utf-8').read()
t = open(os.path.join(G, 'kiem_tra', 'chay_thu_281.sql'), encoding='utf-8').read()
def q(sql):
    tok = open(os.path.expanduser('~/.milano_sbp')).read().strip()
    rq = urllib.request.Request('https://api.supabase.com/v1/projects/krndtaskjhjpnqauoqiw/database/query', data=json.dumps({'query': sql}).encode(),
                                headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', 'User-Agent': 'curl/8.4.0'})
    try: return urllib.request.urlopen(rq, timeout=300).read().decode()
    except urllib.error.HTTPError as e:
        x = e.read().decode()
        try: x = json.loads(x).get('message', x)
        except Exception: pass
        return 'HTTP %s %s' % (e.code, x)
print(q(f + '\n' + f + '\n' + t).replace('\\n', '\n'))
print('Sau khi chạy — hàm mới còn trên máy chủ? ', q("select count(*) n from pg_proc where proname in ('app_fin_ca_sua','app_fin_ngoai_doi')"))
