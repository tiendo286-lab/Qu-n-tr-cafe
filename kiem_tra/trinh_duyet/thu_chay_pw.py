# Bài thử của chính công cụ chay_pw.py: trang kẹt hẳn thì phải tự hết giờ và không để sót Chrome / driver Playwright.
# Dùng: <venv>/bin/python kiem_tra/trinh_duyet/thu_chay_pw.py
import os, signal, subprocess, sys, tempfile, time

D = os.path.dirname(os.path.abspath(__file__))
KET = '<script>setTimeout(() => { const t = Date.now(); while (Date.now() - t < 3600000) { /* kẹt */ } }, %d);</script>'
KQ = '<script>setTimeout(() => { const p = document.createElement("pre"); p.id = "ketqua"; p.textContent = JSON.stringify([{route: "thử", title: "%s", errs: [%s]}]); document.body.append(p); }, 300);</script>'


def con_chau(goc):
    b = {}
    for x in subprocess.run(['ps', 'axo', 'pid=,ppid='], capture_output=True, text=True).stdout.split('\n'):
        if x.strip():
            p, c = x.split(); b.setdefault(int(c), []).append(int(p))
    ra, cho = [], [goc]
    while cho:
        for p in b.get(cho.pop(), []):
            ra.append(p); cho.append(p)
    return ra


def song(p):
    try:
        os.kill(p, 0); return True
    except OSError:
        return False


def chay(ten, trang, giay, tran, mong, chu, ngat=0):
    d = tempfile.mkdtemp(); open(os.path.join(d, 'index.html'), 'w').write('<!doctype html><meta charset="utf-8"><body>' + trang)
    t = time.time(); p = subprocess.Popen([sys.executable, os.path.join(D, 'chay_pw.py'), d, 'x=1', '--timeout', str(giay)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    cc, het = set(), False
    while p.poll() is None:
        cc.update(con_chau(p.pid)); time.sleep(0.5)
        if ngat and time.time() - t > ngat:
            p.send_signal(signal.SIGALRM); ngat = 0
        if time.time() - t > tran + 5:
            het = True; p.kill(); break
    o = p.stdout.read(); lau = time.time() - t; time.sleep(3); sot = [x for x in cc if song(x)]
    dat = not het and lau <= tran and p.returncode == mong and chu in o and not sot
    print(('ĐẠT  ' if dat else 'LỖI  ') + f'{ten}: {lau:.0f} giây (trần {tran}), mã {p.returncode} (mong {mong}), sót {len(sot)} tiến trình' + ('' if dat else f' | {"KHÔNG TỰ HẾT GIỜ | " if het else ""}{o[:300]}'))
    for x in sot:
        try: os.kill(x, signal.SIGKILL)
        except OSError: pass
    return dat


kq = [chay('trang có kết quả đạt', KQ % ('tốt', ''), 20, 30, 0, 'ĐẠT  thử — tốt'),
      chay('trang có kết quả hỏng', KQ % ('xấu', '"hỏng một ý"'), 20, 30, 1, 'hỏng một ý'),
      chay('trang không có kết quả', 'trống', 8, 25, 1, 'HẾT GIỜ'),
      chay('trang kẹt hẳn', KET % 800, 8, 30, 1, 'HẾT GIỜ'),
      chay('trang có kết quả rồi kẹt', KQ % ('tốt', '') + KET % 1500, 20, 45, 0, 'ĐẠT  thử — tốt'),
      chay('bị ngắt từ ngoài (SIGALRM)', 'trống', 60, 25, 142, '', ngat=8)]
print(f'{sum(kq)}/{len(kq)} đạt'); sys.exit(0 if all(kq) else 1)
