# Đọc và kiểm gói sao lưu (ZIP) — chỉ dùng thư viện có sẵn của Python. Không ghi gì.
import hashlib, json, re, sys, zipfile

class GoiHong(Exception): pass

def doc_goi(duong_dan):
    """Trả (kê, {bảng: [dòng JSON]}) sau khi đối chiếu đủ bảng, số dòng, md5. Sai bất cứ chỗ nào thì ném GoiHong."""
    try:
        with zipfile.ZipFile(duong_dan) as z:
            hong = z.testzip()
            if hong: raise GoiHong('Gói bị hỏng ở tệp ' + hong)
            ten = set(z.namelist())
            if 'KE.json' not in ten: raise GoiHong('Gói không có KE.json (gói kiểu cũ, trước tệp 245) — công cụ này không khôi phục được.')
            ke = json.loads(z.read('KE.json').decode('utf-8'))
            if ke.get('dang') != 'milano-sao-luu-1': raise GoiHong('Không nhận ra kiểu gói: %r' % ke.get('dang'))
            if not ke.get('bang'): raise GoiHong('Tệp kê trống.')
            co = {t[8:-6] for t in ten if t.startswith('du_lieu/') and t.endswith('.jsonl')}
            if co != set(ke['bang']): raise GoiHong('Bảng trong gói khác tệp kê: ' + ', '.join(sorted(co ^ set(ke['bang']))))
            dl, loi = {}, []
            for t, k in sorted(ke['bang'].items()):
                if not re.fullmatch(r'[a-z_][a-z0-9_]*', t): raise GoiHong('Tên bảng lạ: ' + t)
                b = z.read('du_lieu/%s.jsonl' % t)
                dong = b.decode('utf-8').split('\n') if b else []
                if len(dong) != k['dong'] or hashlib.md5(b).hexdigest() != k['md5']: loi.append(t)
                dl[t] = dong
            if loi: raise GoiHong('Số dòng / md5 không khớp tệp kê ở bảng: ' + ', '.join(loi))
            return ke, dl
    except (zipfile.BadZipFile, EOFError, OSError, ValueError, KeyError) as e:
        raise GoiHong('Không đọc được gói: %s' % e)

if __name__ == '__main__':
    try: ke, dl = doc_goi(sys.argv[1])
    except GoiHong as e: print('GÓI HỎNG —', e); sys.exit(1)
    print('GÓI TỐT — chụp lúc %s, %d bảng, %d dòng, md5 khớp từng bảng. Bảng không nằm trong gói: %s' % (ke['luc'], len(dl), sum(map(len, dl.values())), ', '.join(ke['ngoai'])))
