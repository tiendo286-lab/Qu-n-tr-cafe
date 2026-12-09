// Tiện ích tiền (VND), giờ, nén ảnh — dùng cho Quản lý ca
import { html } from './ui.js?v=2026.12.09.15';

// 1250000 → "1.250.000"
export function fmt(n) {
  if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '';
  const v = Math.round(Number(n));
  return (v < 0 ? '-' : '') + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
// bước 96: từ ca 15/11/2026 anh Tiến tắt "khách thanh toán nợ" trên Fabi POS — Fabi không ghi khách trả nợ nữa (máy chủ: app__fabi_tra_no_on)
export const traNoFabi = (d) => String(d || '') < '2026-11-15';
export const vnd = (n) => (n === null || n === undefined || n === '' ? '—' : fmt(n) + 'đ');
// Chia đều tới từng đồng (anh Tiến 02/12, a1.22): 5.001 / 3 → 1.667 · 1.667 · 1.667; phần lẻ (nhỏ hơn số người) cho người đầu
export const chiaDeu = (total, n) => { const t = Math.round(Number(total) || 0); if (!(n > 0)) return []; const b = Math.floor(t / n); return Array.from({ length: n }, (_, i) => (i === 0 ? t - b * (n - 1) : b)); };
// Có dấu: +50.000đ / −20.000đ
export const signed = (n) => (Number(n) > 0 ? '+' : Number(n) < 0 ? '−' : '') + fmt(Math.abs(Number(n) || 0)) + 'đ';

// "1.250.000" → 1250000 ; rỗng → null
export function parseMoney(s) {
  // tệp 240: số dán có phần lẻ rõ ràng ("12,345,678.00", "12.345.678,00") → bỏ phần lẻ 00
  const t = String(s ?? '').trim().replace(/^(\d{1,3}(?:,\d{3})+)\.0{1,2}(?=\D*$)/, '$1').replace(/^(\d{1,3}(?:\.\d{3})+),0{1,2}(?=\D*$)/, '$1');
  const d = t.replace(/[^\d]/g, '');
  return d === '' ? null : Number(d);
}

// Chữ trong ô tiền không đọc chắc được ("1.5tr", số âm, phần lẻ khác 00, chữ) → câu báo; đọc được → null
export function moneyBad(s) {
  const t = String(s ?? '').trim().replace(/[\s\u00a0]*(đ|₫|vnđ|vnd)\.?$/i, '').replace(/^\+/, '').trim();
  if (t === '') return null;
  if (/[^\d.,\s\u00a0]/.test(t)) return /^[-−–(]/.test(t) ? `Ô tiền không nhận số âm: "${t}"` : `Không đọc được số tiền "${t}" — gõ đủ chữ số, vd 1.500.000`;
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t) ? !/\.0+$/.test(t) : /^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t) && !/,0+$/.test(t)) return `Số tiền có phần lẻ: "${t}" — gõ số nguyên đồng`;
  return null;
}
// Kết quả: âm = THIẾU, dương = THỪA, 0 = KHỚP
export function result(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return html`<span class="pill mute">Chưa đủ số liệu</span>`;
  if (n < 0) return html`<span class="pill off">THIẾU ${fmt(-n)}đ</span>`;
  if (n > 0) return html`<span class="pill warn">THỪA ${fmt(n)}đ</span>`;
  return html`<span class="pill ok">KHỚP</span>`;
}

function baoTien(i, text) {
  const box = i.closest('dialog') || document.body; box.querySelectorAll('.money-bao').forEach((x) => x.remove());
  const d = document.createElement('div'); d.className = 'money-bao alert warn'; d.setAttribute('role', 'alert'); d.textContent = text;
  d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom, 0px));z-index:90;max-width:520px;margin:0 auto';
  box.appendChild(d); setTimeout(() => d.remove(), 5000);
}
// Ô nhập tiền: gõ số, tự thêm dấu chấm
export function bindMoneyInputs(root) {
  root.querySelectorAll('input.money').forEach((i) => {
    if (i.dataset.bound) return;
    i.dataset.bound = '1';
    let truoc = i.value;
    i.addEventListener('focus', () => { truoc = i.value; });
    i.addEventListener('input', () => {
      const bad = moneyBad(i.value);   // tệp 240: không đọc chắc được thì giữ số cũ và báo
      if (bad) { i.value = moneyBad(truoc) ? '' : truoc; baoTien(i, bad); return; }
      const v = parseMoney(i.value);
      const pos = i.value.length - i.selectionStart;
      i.value = v === null ? '' : fmt(v);
      const p = Math.max(0, i.value.length - pos);
      truoc = i.value;
      try { i.setSelectionRange(p, p); } catch (_) { /* bỏ qua */ }
    });
  });
}

// 'YYYY-MM-DD HH:MM' ↔ giá trị ô datetime-local
export const toLocalInput = (t) => (t ? t.replace(' ', 'T').slice(0, 16) : '');
export const fromLocalInput = (v) => (v ? v.replace('T', ' ').slice(0, 16) : null);
// 'YYYY-MM-DD HH:MM' → 'HH:MM dd/mm'
export function dt(t) {
  if (!t) return '—';
  const [d, h] = t.split(' ');
  const [y, m, dd] = d.split('-');
  return `${(h || '').slice(0, 5)} ${dd}/${m}${y ? '/' + y : ''}`;
}
export const dmy = (d) => (d ? d.split('-').reverse().join('/') : '');
// Bước 84: 3 loại nợ — Nợ HĐ (Fabi ghi nợ, kind 'bill'), Nợ TM (Fabi ghi tiền mặt nhưng két không có, 'muon'), Nợ CK (Fabi ghi chuyển khoản nhưng khách chưa chuyển, 'ck')
export const noKind = (k) => (k === 'muon' ? 'Nợ TM' : k === 'ck' ? 'Nợ CK' : 'Nợ HĐ');
export const noName = (d) => `${noKind(d.kind)} – ${(!d.kind || d.kind === 'bill') && !d.by_ql ? 'Bàn ' : ''}${d.table_name ?? d.name ?? ''}`;

// Nén ảnh trước khi tải lên (cạnh dài tối đa 1600px, JPEG ~75%) để tiết kiệm dung lượng Supabase
export async function compressImage(file, maxSide = 1600, quality = 0.75) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Không đọc được ảnh ' + file.name)); i.src = url; });
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b), 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}
