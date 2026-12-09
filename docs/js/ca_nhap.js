// Nháp của phiếu đang chốt (tệp 241, anh Tiến 01/12/2026): dừng gõ 2 giây, rời trang, ẩn trang thì giữ nháp ở máy chủ (bảng riêng ca_nhap, không đụng tiền / nợ / bàn giao);
// mất mạng thì giữ ở máy này (localStorage) và tự gửi khi có mạng. "goc" = dấu của lần lưu thật gần nhất: nháp dựng trên bản cũ hơn thì không mở lại, không đè số người khác.
import { rpc, sb } from './sb.js?v=2026.12.09.16';
import { hetPhien } from './het_phien.js?v=2026.12.09.16';
import { state } from './app.js?v=2026.12.09.16';
import { dialog, go, html } from './ui.js?v=2026.12.09.16';

const khoa = (id) => `caNhap:${state.me?.account_id || 0}:${id}`;
const doc = (id) => { try { return JSON.parse(localStorage.getItem(khoa(id)) || 'null'); } catch (_) { return null; } };
const ghi = (id, x) => { try { localStorage.setItem(khoa(id), JSON.stringify(x)); return true; } catch (_) { return false; } };
export const xoaNhap = (id) => { try { localStorage.removeItem(khoa(id)); } catch (_) { /* bỏ qua */ } };
const gioPhut = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16);   // giờ Việt Nam

export async function moNhap(R) {
  let mc = null, cu = false;
  try { mc = await rpc('app_ca_nhap_doc', { p_id: R.id }); } catch (_) { cu = true; }   // máy chủ chưa có hàm / lỗi mạng: vẫn giữ ở máy
  const goc = mc?.goc || `${R.updated_at}|${R.updated_by || 0}`, may = doc(R.id);
  if (mc || cu) {
    const a = may && may.goc === goc ? may.data : null, b = mc?.nhap?.data || null;
    const data = a && b ? (Number(b.t) > Number(a.t) ? b : a) : a || b;
    let bo = null; if (may && may.goc !== goc) { bo = gioPhut(Number(may.data?.t) || Date.now()); xoaNhap(R.id); }
    return { goc, data, bo, cu, luc: data ? gioPhut(Number(data.t) || Date.now()) : '' };
  }
  return { goc, data: null, bo: null, cu, luc: '' };   // không giữ phần tiền: không mở nháp
}

export function hoiDangNhap() {
  if (document.querySelector('#cm-het-phien, #het-phien')) return;   // hộp chung của web (phien_lai.js) đang mở
  const d = dialog(html`<div class="stack" style="gap:12px" id="cm-het-phien"><h2>Phiên đăng nhập đã hết</h2><p style="margin:0">Số đang gõ vẫn giữ ở máy này. Đăng nhập lại bằng chính tài khoản của bạn, web mở lại đúng phiếu và điền lại số.</p>
    <button type="button" class="btn" id="cm-dn">Đăng nhập lại</button><button type="button" class="btn secondary" id="cm-dn-sau">Ở lại trang</button></div>`);
  d.querySelector('#cm-dn').onclick = async () => {
    try { sessionStorage.setItem('after_login', location.hash.slice(1)); } catch (_) { /* bỏ qua */ }
    d.close(); state.me = null; try { await sb.auth.signOut({ scope: 'local' }); } catch (_) { /* bỏ qua */ } go('/dang-nhap');
  };
  d.querySelector('#cm-dn-sau').onclick = () => d.close();
}

// chup(): chuỗi JSON của số đang có trên màn hình. bao(chữ, lỗi?): dòng trạng thái ở đầu phiếu
export function theoDoi({ id, goc: goc0, chup, root, bao, cu }) {
  let goc = goc0, nen = chup(), hen = null, bay = null, lanMay = 0, dangLuu = false, tat = !!state.me?.view_as, hong = false;
  const coDoi = () => chup() !== nen;
  const giuMay = () => { lanMay = Date.now(); return ghi(id, { goc, data: { ...JSON.parse(chup()), t: lanMay } }); };
  const henGio = (ms) => { clearTimeout(hen); hen = setTimeout(luu, ms); };
  async function luu() {
    clearTimeout(hen); if (tat || !coDoi()) return;
    if (dangLuu || bay) return henGio(800);
    if (!root.isConnected) { const m = doc(id); if (m && Number(m.data?.t) !== lanMay && lanMay) { tat = true; return; } }   // đã mở lại phiếu và gõ tiếp: trang cũ không gửi đè bản cũ
    const may = root.isConnected || !lanMay ? giuMay() : !!doc(id), s = chup(), g = goc, t = Date.now();
    if (cu) { bao(may ? `Đang giữ ở máy này ${gioPhut(t)} — bấm Lưu & tiếp tục để lưu phiếu` : 'Chưa lưu được nháp — bấm Lưu & tiếp tục', !may); return; }
    bay = rpc('app_ca_nhap_luu', { p_id: id, p: { ...JSON.parse(s), t }, p_goc: g });
    try {
      const r = await bay;
      if (r?.ok) { hong = false; if (g === goc) { nen = s; bao(`Đã lưu nháp ${gioPhut(t)}`); } if (coDoi()) henGio(2000); }
      else if (g === goc) { tat = true; bao(r?.ly_do === 'giu' ? 'Chưa lưu được: người khác đã nhận phần này hoặc phiếu đã gửi — tải lại trang' : 'Chưa lưu được: phiếu vừa được lưu ở máy khác — tải lại trang', true); }
    } catch (e) {
      hong = true;
      if (hetPhien(e)) { bao('Chưa lưu được: phiên đăng nhập đã hết', true); if (root.isConnected) hoiDangNhap(); }
      else { bao(may ? 'Chưa lưu được — số đang gõ giữ ở máy này, có mạng web tự lưu' : 'Chưa lưu được — đừng đóng trang, bấm Lưu lại khi có mạng', true); henGio(8000); }
    } finally { bay = null; }
  }
  const doiSo = () => setTimeout(() => { if (tat || !coDoi()) return; giuMay(); henGio(2000); }, 0);
  ['input', 'change', 'click'].forEach((k) => root.addEventListener(k, doiSo));
  const W = [[window, 'hashchange'], [window, 'pagehide'], [document, 'visibilitychange'], [window, 'online']];
  const khi = (e) => {
    if (e.type === 'visibilitychange' && !document.hidden) { if (hong) luu(); return; }
    luu(); if (!root.isConnected || e.type === 'hashchange') W.forEach(([o, k]) => { if (e.type === 'hashchange' ? k !== 'online' : !coDoi()) o.removeEventListener(k, khi); });
  };
  W.forEach(([o, k]) => o.addEventListener(k, khi));
  return {
    async truoc() { clearTimeout(hen); if (bay) await Promise.race([bay.catch(() => {}), new Promise((z) => setTimeout(z, 5000))]); dangLuu = true; clearTimeout(hen); return chup(); },   // trước khi lưu thật
    doi: (s0) => chup() !== s0,
    xong(g, conDoi) { dangLuu = false; hong = false; tat = !!state.me?.view_as; if (g) goc = g; if (conDoi) { nen = ''; giuMay(); henGio(2000); } else { nen = chup(); clearTimeout(hen); xoaNhap(id); bao(`Đã lưu ${gioPhut(Date.now())}`); } },
    hong(e) { dangLuu = false; if (tat || !coDoi()) return; giuMay(); if (hetPhien(e)) { bao('Chưa lưu được: phiên đăng nhập đã hết', true); hoiDangNhap(); } else henGio(2000); },
    tat() { tat = true; clearTimeout(hen); xoaNhap(id); },
  };
}
