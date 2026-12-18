# Máy giả + HRM giả cho buổi thử trên Mac (Chốt lương theo ngày — Task 9). Thay tiện ích "Milano — Lấy số liệu HRM": KHÔNG đụng HRM thật.
# Chạy khi web thử đang bật (kiem_tra/that/dung_web.sh):
#   ~/Milano_tien_ich/venv_pw/bin/python -I kiem_tra/that/may_gia.py --web http://127.0.0.1:8942 [--loi 12,15] [--doi MA:YYYY-MM-DD:CS:PHAT] [--chi-lay] [--thang YYYY-MM]
# Một lượt, như tiện ích (cong_cu/hrm_chrome/worker.js luotMay + motThang):
#   1. mở web thử bằng vai chu, nạp js/hrm_may.js trong trang rồi gọi viecMay → batMay / ketMay từng việc (tuần sớm nhất còn việc);
#      việc có số trong --loi báo lỗi "Lỗi giả để thử", việc khác báo xong (gỡ mọi lịch ở quán báo kèm một hàng ca giả).
#      Không có việc mà anh đã bấm Kiểm tra → lấy lại file các tháng đó (như tiện ích 0.5.0).
#   2. HRM giả, từng tháng của lượt: nhật ký máy "Tính lại lương" → đọc file HRM đang lưu (app_bc_hrm_file) → apDungViec (việc vừa xong,
#      kiem_tra/that/hrm_gia.mjs) [+ doiGia nếu --doi] → lưu như trang lưu file (app_bc_hrm_file_save, giờ file mới) → nhật ký "Lấy file"
#      → thayMay (việc đã thấy trên HRM, so lại các ngày đã chốt, báo đỏ).
#   --chi-lay: bỏ bước 1, chỉ chạy bước 2 cho các tháng --thang (mặc định tháng này) — thay cho lượt lấy file 08:30 / bấm Kiểm tra.
#   --doi MA:NGAY:CS:PHAT: giả HRM đổi số sau chốt — đặt mức HRM tự phạt của người · ngày · chi nhánh (CS: LHP, ĐK, HS, LL; PHAT 0 = bỏ phạt). Lặp được.
# Không in số liệu thật: chỉ in số việc, số thứ tự việc, câu báo của web.
import argparse
import json
import os
import re
import sys
import time

H = os.path.dirname(os.path.abspath(__file__))
HANG_GIA = [{'ca': 'Ca (máy giả)', 'caGio': '00:00 - 00:00'}]   # hàng ca "đã gỡ" của việc gỡ mọi lịch ở quán (HRM giả không có lịch làm việc)

# Chạy trong trang (như milano_page.js của tiện ích): dùng đúng mô-đun web, sb.js của web thử gọi bản sao qua cầu nối.
TRANG = r"""async ({ loi, doi, chiLay, thang, may }) => {
  const M = await import('./js/hrm_may.js'), { rpc } = await import('./js/sb.js'), { nhoGhi } = await import('./js/bang_cong_hrm_nho.js');
  const G = await import('./js/__hrm_gia.mjs');
  const out = { tu: null, bao: [], xong: [], hong: [], boQua: [], thang: {} }, dung = new Set(), hoan = new Set();
  let months = chiLay ? thang : [];
  if (!chiLay) {
    const V = await M.viecMay({ may, go: true });
    out.tu = V.tu; out.bao = V.bao || []; months = V.thang || [];
    if (!months.length && (V.layLai || []).length) { months = V.layLai; out.layLai = true; }
    const mot = async (id, { bat = false, lui = false, hang = null } = {}) => {
      if (bat && !(await M.batMay({ id, may }))) { out.boQua.push(id); return; }
      const sai = loi.includes(id);
      await M.ketMay({ id, ok: !sai, loi: sai ? 'Lỗi giả để thử' : null, may, ...(hang ? { hang } : {}) });
      (sai ? out.hong : out.xong).push(id);
      if (!sai) { dung.add(id); if (lui) hoan.add(id); }
    };
    for (const l of V.lich || []) { const lam = l.lam ?? !!l.them; await mot(Number(l.id), { bat: lam, lui: !lam }); }
    for (const l of V.golich || []) { const lam = l.lam ?? !l.them; await mot(Number(l.id), { bat: lam, lui: !lam, hang: lam ? HANG_GIA : (l.hang || []) }); }
    for (const x of V.xoaPhieu || []) await mot(Number(x.id), { lui: true });
    for (const p of V.phieu || []) for (const id of p.ids || []) await mot(Number(id));
    for (const g of V.gio || []) await mot(Number(g.id), { bat: true });
  }
  const viec = [];
  for (const m of dung.size ? months : []) {
    const S = await rpc('app_hrm_so_thang', { p_month: m });
    for (const s of S?.so || []) if (dung.has(Number(s.id))) viec.push({ ...s, hoan: hoan.has(Number(s.id)) });
  }
  const ml = (m) => `${m.slice(5)}/${m.slice(0, 4)}`, c = new Date(), hai = (n) => String(n).padStart(2, '0');
  for (const m of months) {
    await M.nkMay({ loai: 'tinh_lai', thang: m, tu: out.tu, ghi: `Máy giả (buổi thử trên Mac): Tính lại lương tháng ${ml(m)}.` });
    const F = await rpc('app_bc_hrm_file', { p_month: m }), L = F?.luong?.data;
    if (!L) { out.thang[m] = { loi: 'Chưa có file HRM của tháng — chọn file ở trang Đối soát lương HRM trước' }; continue; }
    let L2 = G.apDungViec(L, viec.filter((s) => String(s.ngay).slice(0, 7) === m));
    for (const d of doi.filter((x) => String(x.d).slice(0, 7) === m)) L2 = G.doiGia(L2, d);
    const ten = `Báo cáo lương HRM ${m.slice(5)}-${m.slice(0, 4)} (máy giả ${hai(c.getDate())}/${hai(c.getMonth() + 1)} ${hai(c.getHours())}:${hai(c.getMinutes())}).xlsx`;
    const r = await nhoGhi(m, 'luong', L2, ten, 1);
    await M.nkMay({ loai: 'lay_file', thang: m, tu: out.tu, ghi: `Máy giả (buổi thử trên Mac): Lấy file HRM tháng ${ml(m)}: đã lưu số liệu mới.` });
    const t = await M.thayMay(m);
    out.thang[m] = { at: r?.at || null, viec: viec.filter((s) => String(s.ngay).slice(0, 7) === m).length, thay: t.thay, kiem: t.kiem };
  }
  return out;
}""".replace('HANG_GIA', json.dumps(HANG_GIA, ensure_ascii=False))


def doc_doi(x):
    p = x.split(':')
    if len(p) != 4 or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', p[1]) or not re.fullmatch(r'\d+', p[3]):
        raise argparse.ArgumentTypeError(f'--doi sai dạng (MA:YYYY-MM-DD:CS:PHAT): {x}')
    return {'ma': p[0], 'd': p[1], 'cs': p[2], 'phat': int(p[3])}


def main():
    ap = argparse.ArgumentParser(description='Máy giả + HRM giả cho web thử trên Mac (không đụng HRM thật).')
    ap.add_argument('--web', required=True, help='địa chỉ web thử, vd http://127.0.0.1:8942')
    ap.add_argument('--loi', default='', help='số việc báo lỗi giả, cách nhau dấu phẩy')
    ap.add_argument('--doi', action='append', type=doc_doi, default=[], help='MA:YYYY-MM-DD:CS:PHAT — HRM đổi mức tự phạt sau chốt')
    ap.add_argument('--chi-lay', action='store_true', help='chỉ lấy file HRM giả (không làm việc)')
    ap.add_argument('--thang', action='append', default=[], help='tháng cho --chi-lay (mặc định tháng này)')
    ap.add_argument('--may', default='may-gia-mac', help='mã máy báo cho web (mặc định may-gia-mac)')
    ap.add_argument('--hien', action='store_true', help='mở cửa sổ Chrome để xem (mặc định chạy ẩn)')
    a = ap.parse_args()
    web = a.web.rstrip('/')
    if not re.match(r'^http://(127\.0\.0\.1|localhost):\d+$', web):
        sys.exit('Chỉ chạy với web thử trên máy này (http://127.0.0.1:<cổng>).')
    loi = [int(x) for x in a.loi.replace(' ', '').split(',') if x]
    thang = a.thang or [time.strftime('%Y-%m')]
    for t in thang:
        if not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', t):
            sys.exit(f'--thang sai dạng (YYYY-MM): {t}')
    goc = open(os.path.join(H, 'hrm_gia.mjs'), encoding='utf-8').read().replace('../../docs/js/', './')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=not a.hien)
        pg = br.new_page(viewport={'width': 1366, 'height': 900})
        pg.route(web + '/js/__hrm_gia.mjs', lambda r: r.fulfill(status=200, content_type='text/javascript; charset=utf-8', body=goc))
        pg.goto(web + '/index.html?vai=chu#/')
        pg.wait_for_load_state('load')
        try:
            kq = pg.evaluate(TRANG, {'loi': loi, 'doi': a.doi, 'chiLay': a.chi_lay, 'thang': thang, 'may': a.may})
        except Exception as e:   # lỗi trong trang (web báo) — in câu lỗi, không in số liệu
            print('LỖI: ' + str(e).splitlines()[0], flush=True)
            br.close()
            sys.exit(1)
        br.close()
    if not a.chi_lay:
        tu = kq.get('tu')
        dau = f'tuần {tu[8:]}/{tu[5:7]}' if tu else ('lấy lại file để Kiểm tra' if kq.get('layLai') else 'không có việc')
        print(f'Máy giả — {dau}: xong {len(kq["xong"])} việc {kq["xong"]} · lỗi giả {len(kq["hong"])} {kq["hong"]} · bỏ qua (Chủ vừa huỷ) {len(kq["boQua"])} {kq["boQua"]}', flush=True)
        for b in kq.get('bao') or []:
            print('  Web báo: ' + b, flush=True)
    for m, t in (kq.get('thang') or {}).items():
        if t.get('loi'):
            print(f'HRM giả tháng {m[5:]}/{m[:4]}: {t["loi"]}', flush=True)
            continue
        k = t.get('kiem') or {}
        so = f'lỗi so lại: {k["loi"]}' if k.get('loi') else f'so lại {k.get("ngay", 0)} ngày đã chốt, {k.get("do", 0)} dòng HRM đổi sau chốt'
        print(f'HRM giả tháng {m[5:]}/{m[:4]}: lưu file lúc {t.get("at")} · áp {t.get("viec", 0)} việc · web thấy trên HRM {t.get("thay", 0)} việc · {so}', flush=True)
    if not (kq.get('thang') or {}):
        print('HRM giả: không có tháng nào cần lấy file.', flush=True)


if __name__ == '__main__':
    main()
