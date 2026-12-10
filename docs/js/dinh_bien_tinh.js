// Định biên TỔNG của một ca (anh Tiến chốt 30/11/2026: "định biên tổng thôi k cần pha chế hay chạy bàn"). Chỉ để nhìn, không chặn gì.
// x = { need, ca_in, ca_out, co: [[mã người, giờ đến, giờ về], …], phu: [người ca liền kề còn ở quán lúc giao ca — chỉ để không báo thiếu khoảng giờ đó] } (app_cv_thang / app_cv_buoi, tệp 229).
import { html } from './ui.js?v=2026.12.10.28';

const ph = (t) => (/^\d\d:\d\d/.test(t || '') ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const MIN = 30;   // anh Tiến 30/11: lệch tới 30 phút (giao ca) bỏ qua — tính cả quãng liền nhau, không tính từng đoạn

// st: du · thieu (thiếu người) · lech (đủ người, thiếu một khoảng giờ) · thua
export function tinhDB(x) {
  if (!x) return null;
  const need = Number(x.need) || 0, have = (x.co || []).length, diff = have - need, a = ph(x.ca_in), b0 = ph(x.ca_out), dem = a != null && b0 != null && b0 < a, b = dem ? b0 + 1440 : b0;   // ca qua nửa đêm: cộng 24 giờ
  let segs = [];
  if (a != null && b != null && b > a) {
    const doi = (L) => (L || []).map(([, i, o]) => { const p0 = ph(i), q0 = ph(o), p = dem && p0 != null && p0 < b0 ? p0 + 1440 : p0; const q = q0 != null && p != null && q0 <= p && (dem || q0 <= 120) ? q0 + 1440 : q0;   // ca Tối về sau nửa đêm
      return p == null || q == null || q <= p ? [a, b] : [Math.max(a, p), Math.min(b, q)]; });
    const iv = doi(x.co), ph2 = doi(x.phu), pts = [...new Set([a, b, ...iv.flat(), ...ph2.flat()])].filter((z) => z >= a && z <= b).sort((m, n) => m - n);
    for (let k = 0; k + 1 < pts.length; k++) { const dem = (L) => L.filter(([p, q]) => p < pts[k + 1] && q > pts[k]).length, n0 = dem(iv) - need, n = n0 < 0 ? Math.min(0, n0 + dem(ph2)) : n0, l = segs[segs.length - 1]; if (l && l.n === n) l.to = pts[k + 1]; else segs.push({ from: pts[k], to: pts[k + 1], n }); }
    const quang = (s) => { let i = segs.indexOf(s), k = i; while (segs[i - 1] && Math.sign(segs[i - 1].n) === Math.sign(s.n)) i--; while (segs[k + 1] && Math.sign(segs[k + 1].n) === Math.sign(s.n)) k++; return segs[k].to - segs[i].from; };
    segs = segs.filter((s) => s.n && quang(s) > MIN);
  }
  return { need, have, diff, segs, st: diff < 0 ? 'thieu' : segs.some((s) => s.n < 0) ? 'lech' : diff > 0 ? 'thua' : 'du' };
}
export const dbTxt = (d) => (d.st === 'du' ? 'đủ định biên' : d.st === 'thua' ? `thừa ${d.diff}` : d.st === 'thieu' ? `thiếu ${-d.diff}` : 'thiếu một khoảng giờ');
export const segTxt = (d) => d.segs.map((s) => `${s.n < 0 ? 'Thiếu' : 'Thừa'} ${Math.abs(s.n)}: ${hm(s.from)}–${hm(s.to)}`).join(' · ');
// dấu nhỏ ở lịch tháng
export const dbMk = (d) => (!d || d.st === 'du' ? '' : d.st === 'lech' ? '−giờ' : d.st === 'thieu' ? `−${-d.diff}` : `+${d.diff}`);
export const dbHtml = (d) => (d ? html`<div class="dbx ${d.st}"><div><b>${d.have} / ${d.need} người</b> · ${dbTxt(d)}</div>${d.segs.length ? html`<div>${segTxt(d)}</div>` : ''}</div>` : '');
export const DB_CSS = `.dbx{border-radius:8px;padding:4px 8px;font-size:13px;display:flex;flex-direction:column;gap:1px;overflow-wrap:anywhere}.dbx.du{background:#eef5ea;color:#24502a}.dbx.thieu{background:#fee2e2;color:#b91c1c}.dbx.lech{background:#fef3c7;color:#78350f}.dbx.thua{background:#fdebd2;color:#8a3d0c}
.dbmk{display:block;font-size:11px;line-height:1;font-weight:700}.dbmk.thieu{color:#b91c1c}.dbmk.lech{color:#78350f}.dbmk.thua{color:#8a3d0c}`;
