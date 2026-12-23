window.__ERR = [];
const q = new URLSearchParams(location.search);
if (q.get('role')) localStorage.setItem('test_role', q.get('role'));
// bài tự tải lại trang giữa chừng (flow_phien349) đặt sessionStorage test_giu_login = '1' → lần tải sau giữ nguyên tình trạng đăng nhập, không tự đăng nhập lại
if (!sessionStorage.getItem('test_giu_login')) { if (q.get('login') !== '0') localStorage.setItem('fake_login', '1'); else localStorage.removeItem('fake_login'); }
localStorage.setItem('test_open', q.get('open') || '0');
// Đồng hồ giả (23/12/2026, hạng mục 10): &gio=14:00 (hôm nay, 14:00 giờ Việt Nam) hoặc &gio=2026-11-05T14:00 (ngày giờ Việt Nam cố định).
// Bài phụ thuộc giờ trong ngày / tháng (vd luật "ca Chiều mở phiếu từ 11:30", "tháng trước đã khoá đánh giá") nhờ đó chạy lúc nào cũng ra một kết quả.
// Đồng hồ vẫn chạy tiếp từ mốc đó. Không ghi gio= thì dùng giờ thật như cũ.
(() => {
  const g = q.get('gio'); if (!g) return;
  const D = Date, that = D.now(), homNay = new D(that + 7 * 3600e3).toISOString().slice(0, 10);
  const moc = D.parse((/^\d{1,2}:\d{2}$/.test(g) ? homNay + 'T' + g.padStart(5, '0') : g) + ':00+07:00');
  if (!Number.isFinite(moc)) { window.__ERR.push('gio= sai dạng (cần HH:MM hoặc YYYY-MM-DDTHH:MM): ' + g); return; }
  const lech = moc - that;
  class GioGia extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + lech); } static now() { return D.now() + lech; } }
  window.Date = GioGia;
})();
window.addEventListener('error', (e) => window.__ERR.push('error: ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
window.addEventListener('unhandledrejection', (e) => window.__ERR.push('reject: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
const ce = console.error; console.error = (...a) => { window.__ERR.push('console: ' + a.map((x) => x && x.stack || String(x)).join(' ')); ce(...a); };
window.alert = (m) => window.__ERR.push('alert: ' + m);
window.confirm = (m) => { window.__LOG && window.__LOG.push(['confirm', m]); return q.get('confirm') === '1'; };
window.prompt = (m) => (q.get('confirm') === '1' ? ((m.match(/Gõ ([A-Z]+)/) || [])[1] || 'x') : null);
HTMLDialogElement.prototype.showModal = HTMLDialogElement.prototype.showModal || function () { this.open = true; };
window.__blobs = [];
const oc = URL.createObjectURL; URL.createObjectURL = (b) => { window.__blobs.push(b); return oc(b); };
const ic = HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click = function () {
  if (this.type === 'file' && window.__nextFile) { const dt = new DataTransfer(); dt.items.add(window.__nextFile); this.files = dt.files; window.__nextFile = null; this.dispatchEvent(new Event('change', { bubbles: true })); return; }
  return ic.call(this);
};
