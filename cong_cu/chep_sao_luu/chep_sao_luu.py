#!/usr/bin/env python3
# CHÉP GÓI SAO LƯU RA NƠI KHÁC mỗi tuần (máy Mac). Chỉ dùng Python có sẵn của máy. Cài: xem tai_lieu/KHOI_PHUC.md.
# Hai cách lấy gói, ghi trong tệp cấu hình (để NGOÀI kho mã):
#   "tai_ve"  (mặc định, không cần khoá nào): lấy gói ZIP mới nhất anh đã tải về từ web trong thư mục Tải về.
#   "may_chu": đăng nhập web bằng tài khoản có quyền sao lưu rồi tự tải. Mật khẩu lấy từ Keychain (hoặc tệp riêng quyền 600), không in ra, không ghi lại.
# Gói được kiểm số dòng + md5 từng bảng trước và sau khi chép. Giữ 12 bản; chỉ dọn tệp do chính script tạo (đúng mẫu tên, có trong sổ, nội dung chưa đổi).
import glob, hashlib, json, os, re, shutil, stat, subprocess, sys, time, zipfile
import datetime as dt
import urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'khoi_phuc'))
from goi_sao_luu import GoiHong, doc_goi

GIU, MAU, SO = 12, re.compile(r'MILANO_SAO_LUU_\d{8}_\d{6}\.zip'), '.milano_sao_luu_so.json'
MAC_DINH = os.path.expanduser('~/.milano_sao_luu/cau_hinh.json')
class Loi(Exception): pass

def thong_bao(chu):
    lenh = os.environ.get('MILANO_OSASCRIPT') or '/usr/bin/osascript'
    try: subprocess.run([lenh, '-e', 'on run argv', '-e', 'display notification (item 1 of argv) with title "Sao lưu Milano bị lỗi" sound name "Basso"', '-e', 'end run', chu[:200]], timeout=20, check=False, capture_output=True)
    except Exception: pass

def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def lay_tai_ve(ch, tam):
    thu_muc = os.path.expanduser(ch.get('thu_muc_tai_ve') or '~/Downloads')
    ds = sorted(glob.glob(os.path.join(thu_muc, 'DU_LIEU_QUAN_TRI_LICH_LAM_*.zip')), key=os.path.getmtime, reverse=True)
    if not ds: raise Loi('Không thấy gói ZIP nào trong thư mục Tải về. Anh vào web › Dữ liệu & sao lưu › Tải gói dữ liệu ZIP.')
    shutil.copyfile(ds[0], tam); ke, _ = doc_goi(tam)
    tuoi = (dt.datetime.utcnow() + dt.timedelta(hours=7) - dt.datetime.strptime(ke['luc'][:10], '%Y-%m-%d')).days
    if tuoi > 8: raise Loi('Gói mới nhất trong thư mục Tải về đã %d ngày tuổi. Anh tải gói mới từ web.' % tuoi)
    return ke

def mat_khau(ch):
    if ch.get('tep_mat_khau'):
        p = os.path.expanduser(ch['tep_mat_khau']); st = os.lstat(p)
        if not stat.S_ISREG(st.st_mode) or st.st_mode & 0o077 or st.st_uid != os.getuid(): raise Loi('Tệp mật khẩu phải là tệp của anh và chỉ mình anh đọc được (chmod 600).')
        return open(p).read().strip()
    r = subprocess.run(['/usr/bin/security', 'find-generic-password', '-s', 'milano-sao-luu', '-a', ch['email'], '-w'], capture_output=True, text=True, timeout=60)
    if r.returncode: raise Loi('Không lấy được mật khẩu trong Keychain (mục milano-sao-luu).')
    return r.stdout.strip()

def lay_may_chu(ch, tam):
    goc = ch['url'].rstrip('/'); u = urllib.parse.urlparse(goc)
    if u.scheme != 'https' and u.hostname not in ('localhost', '127.0.0.1'): raise Loi('Địa chỉ máy chủ phải là https.')
    ma = [ch['khoa_cong_khai']]
    class Khong(urllib.request.HTTPRedirectHandler):   # không theo chuyển hướng: khỏi gửi mật khẩu sang máy khác
        def redirect_request(self, *a): return None
    mo = urllib.request.build_opener(Khong)
    def goi(duong, p, viec):
        q = urllib.request.Request(goc + duong, json.dumps(p).encode(), {'Content-Type': 'application/json', 'apikey': ch['khoa_cong_khai'], 'Authorization': 'Bearer ' + ma[0]}, method='POST')
        try:
            with mo.open(q, timeout=120) as r: t = r.read()
            return json.loads(t) if t else None
        except urllib.error.HTTPError as e: raise Loi('%s: máy chủ trả lỗi %d.' % (viec, e.code))
        except (OSError, ValueError): raise Loi('%s: mạng lỗi hoặc máy chủ không trả lời.' % viec)
    ma[0] = goi('/auth/v1/token?grant_type=password', {'email': ch['email'], 'password': mat_khau(ch)}, 'Đăng nhập')['access_token']
    try:
        ke = goi('/rest/v1/rpc/app_backup_goi_tao', {}, 'Chụp dữ liệu'); g = ke.pop('goi')
        with zipfile.ZipFile(tam, 'w', zipfile.ZIP_DEFLATED) as z:
            for t, b in sorted(ke['bang'].items()):
                z.writestr('du_lieu/%s.jsonl' % t, '\n'.join(goi('/rest/v1/rpc/app_backup_goi_trang', {'p_goi': g, 'p_bang': t, 'p_trang': i}, 'Đọc bảng ' + t) for i in range(b['trang'])))
            z.writestr('KE.json', json.dumps(ke, ensure_ascii=False))
        doc_goi(tam)
        return ke, lambda: goi('/rest/v1/rpc/app_log', {'p_action': 'xuat_du_lieu_zip', 'p_detail': 'chép hằng tuần trên máy Mac'}, 'Ghi LOG'), lambda: goi('/auth/v1/logout?scope=local', {}, 'Đăng xuất')
    except BaseException:
        try: goi('/auth/v1/logout?scope=local', {}, 'Đăng xuất')
        except Loi: pass
        raise

def don(noi, so):   # chỉ xoá tệp: đúng mẫu tên + có trong sổ của script + là tệp thường + nội dung đúng như lúc tạo
    con = [t for t in sorted(so, reverse=True) if MAU.fullmatch(t) and os.path.isfile(os.path.join(noi, t)) and not os.path.islink(os.path.join(noi, t))]
    for t in con[GIU:]:
        if sha(os.path.join(noi, t)) == so[t]: os.unlink(os.path.join(noi, t)); so.pop(t)

def ghi_so(noi, so):
    p = os.path.join(noi, SO)
    with open(p + '.moi', 'w') as f: json.dump(so, f, indent=1)
    os.replace(p + '.moi', p)

def chay(duong):
    try: ch = json.load(open(duong))
    except (OSError, ValueError): raise Loi('Không đọc được tệp cấu hình ' + duong)
    noi = os.path.expanduser(ch['noi_luu'])
    if not os.path.isdir(noi): raise Loi('Không thấy nơi lưu "%s" (ổ chưa cắm hoặc thư mục chưa tạo?).' % noi)
    os.umask(0o077)
    ten = time.strftime('MILANO_SAO_LUU_%Y%m%d_%H%M%S.zip'); dich = os.path.join(noi, ten); tam = os.path.join(noi, '.' + ten + '.dang_chep')
    ghi_log = thoat = None
    if os.path.lexists(dich): raise Loi('Đã có tệp trùng tên, thử lại sau ít giây.')
    try:
        try:
            if ch.get('cach', 'tai_ve') == 'may_chu': ke, ghi_log, thoat = lay_may_chu(ch, tam)
            else: ke = lay_tai_ve(ch, tam)
        except GoiHong as e: raise Loi(str(e))
        h = sha(tam); os.rename(tam, dich)
        try: doc_goi(dich)
        except GoiHong as e: os.unlink(dich); raise Loi('Chép xong kiểm lại thì hỏng: %s' % e)
        try: so = json.load(open(os.path.join(noi, SO)))
        except (OSError, ValueError): so = {}   # mất sổ: không dọn gì cũ
        so[ten] = h; ghi_so(noi, so); don(noi, so); ghi_so(noi, so)
        if ghi_log:
            try: ghi_log()
            except Loi as e: print('Đã chép xong nhưng chưa ghi được LOG:', e)
    finally:
        if os.path.lexists(tam): os.unlink(tam)
        if thoat:
            try: thoat()
            except Loi: pass
    print('%s: đã chép %s — chụp lúc %s, %d bảng, md5 khớp.' % (time.strftime('%Y-%m-%d %H:%M'), ten, ke['luc'], len(ke['bang'])))

if __name__ == '__main__':
    try: chay(sys.argv[1] if len(sys.argv) > 1 else MAC_DINH)
    except Exception as e:
        chu = str(e) if isinstance(e, Loi) else 'Lỗi lạ (%s).' % type(e).__name__
        print(time.strftime('%Y-%m-%d %H:%M') + ': LỖI —', chu); thong_bao(chu); sys.exit(1)
