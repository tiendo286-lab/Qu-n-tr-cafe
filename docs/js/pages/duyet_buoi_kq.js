// Duyệt theo buổi — mẫu mới (anh Tiến duyệt 30/12/2026): cuối mỗi thẻ ca đang sửa có khung "Khi duyệt ca này"
// ghi ai bị trừ / phạt, ai được x2 và vì sao, ai lương thường — đọc thẳng từ các ô đang chọn trên màn hình.
// Nút Duyệt / Lưu ca này mờ đi và nói còn thiếu gì (vẫn bấm được: máy chủ kiểm lại, báo lỗi như cũ).
// Đầu cột ghi số việc cần xử lý. Chỉ hiển thị, không đổi gì được lưu, không đổi cách tính.
import { lyDoX2 } from '../x2_ly_do_tinh.js?v=2026.12.30.1';

const so = (h) => (Number(String(h).replace(',', '.')) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const ngan = (t) => { const s = String(t || '').replace(/\s*\([^()]*giờ\)\s*$/, '').trim(); return s.includes(' – ') ? s.split(' – ').slice(1).join(' – ') : s; };
const LY = { tu_tim: 'tự tìm người thay — không trừ', ma_chay: 'QL cho nghỉ — không trừ', doi_ca: 'đổi ca — không trừ' };

export function tinhKetQua(ca, quan = '') {
  const dong = [], thieu = [], o = quan ? ` (ở ${quan})` : '';
  for (const a of ca.querySelectorAll('.cv-a[data-absent]')) {
    const ten = ngan(a.querySelector('.cv-grid > strong')?.textContent), s = a.querySelector('.cv-reason'), ly = s?.value || '';
    if (!ly) { dong.push(['thieu', `${ten}: nghỉ — chưa chọn lý do`]); thieu.push(`${ten} chưa chọn lý do nghỉ`); }
    else if (ly === 'nho_ql') { const g = a.querySelector('.x2p-tru')?.dataset.gio; dong.push(['tru', `${ten}: nhờ QL tìm — trừ cả ca${g ? ` ${so(g)} giờ` : ''}${o}`]); }
    else if (ly === 'bo_ca') dong.push(['tru', `${ten}: bỏ ca — phạt 200.000đ${o}`]);
    else dong.push(['xam', `${ten}: ${LY[ly] || `${(s.selectedOptions?.[0]?.textContent || ly).toLowerCase()}`}`]);
    for (const h of a.querySelectorAll('.cv-hr')) {
      const sel = h.querySelector('.cv-helper'), v = sel?.value; if (!v) continue;
      const nm = v === 'ngoai' ? (h.querySelector('.cv-on')?.value.trim() || '') : ngan(sel.selectedOptions?.[0]?.textContent);
      if (!nm) { thieu.push('chưa gõ tên người ngoài quán'); continue; }
      const gio = h.querySelector('.cv-h')?.value; if (!gio) thieu.push(`${nm} chưa có giờ`);
      if (h.querySelector('.cv-x')?.checked) dong.push(['cong', `${nm}: x2 ${so(gio)} giờ — ${lyDoX2({ nghi: ten, ly, lyLabel: ly ? s.selectedOptions?.[0]?.textContent : '' })}`]);
      else dong.push(['xam', `${nm}: làm thay ${ten} ${so(gio)} giờ — lương thường`]);
    }
  }
  for (const e of ca.querySelectorAll('.cv-e[data-helper]')) {
    if (e.hidden) continue;
    const x2 = e.querySelector('.cv-x')?.checked;
    if (e.hasAttribute('data-lich') && !x2) continue;
    const ten = ngan(e.querySelector('strong, b')?.textContent), g = (e.textContent.match(/([\d.,]+)\s*giờ/) || [])[1] || '';
    dong.push(x2 ? ['cong', `${ten}: x2${g ? ` ${g} giờ` : ''} — ${lyDoX2({})}`] : ['xam', `${ten}: lương thường${g ? ` ${g} giờ` : ''} (QL gọi làm thêm)`]);
  }
  for (const m of ca.querySelectorAll('.x2p-pp.c-mv[data-mv]')) {
    const ten = ngan(m.querySelector('span:nth-of-type(2)')?.textContent), t = (m.querySelector('.st-meta')?.textContent || '').split(' · ')[0].replace(/[→←]\s*/, '');
    dong.push(['xam', `${ten}: ${t} — không nghỉ, không trừ, không x2`]);
  }
  if (ca.querySelector('.x2p-chan')) thieu.push('còn giờ sai');
  return { dong, thieu };
}

const ve = (el, cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; el.append(d); };

export function capNhatKetQua(root) {
  for (const ca of root.querySelectorAll('.x2p-ca')) {
    const body = ca.querySelector(':scope > .x2p-body'); if (!body) continue;
    const co = ca.querySelector('.cv-a[data-absent], .cv-e[data-helper]');
    let kq = body.querySelector(':scope > .x2p-kq');
    if (!co) { kq?.remove(); continue; }
    const quan = ca.closest('.x2p-col')?.querySelector('h3 .x2p-cn')?.textContent.trim() || '';
    const { dong, thieu } = tinhKetQua(ca, quan), key = JSON.stringify([dong, thieu]);
    const foot = [...body.querySelectorAll(':scope > .x2p-foot')].find((f) => f.querySelector('[data-one], [data-reok]'));
    if (!kq) { kq = document.createElement('div'); kq.className = 'x2p-kq'; kq.setAttribute('aria-live', 'polite'); body.insertBefore(kq, foot || body.querySelector(':scope > .x2p-err')); }
    if (kq.dataset.k !== key) { kq.dataset.k = key; kq.textContent = ''; ve(kq, 'h', 'Khi duyệt ca này'); for (const [c, t] of dong) ve(kq, c, t); }
    const btn = foot?.querySelector('[data-one], [data-reok]');
    if (btn) { btn.classList.toggle('x2p-mo', thieu.length > 0);
      let t = foot.querySelector('.x2p-thieu'); const chu = thieu.length ? `Còn thiếu: ${thieu.join(' · ')}` : '';
      if (!chu) t?.remove(); else { if (!t) { t = document.createElement('div'); t.className = 'x2p-thieu'; foot.prepend(t); } if (t.textContent !== chu) t.textContent = chu; } }
  }
  for (const col of root.querySelectorAll('.x2p-col')) {
    const n = [...col.querySelectorAll('.x2p-in .x2p-pp[data-tg]')].filter((p) => !(p.nextElementSibling?.matches('.cv-e') && p.nextElementSibling.hidden)).length;
    const h3 = col.querySelector('h3'); let b = h3?.querySelector('.x2p-nv');
    if (!n) { b?.remove(); continue; }
    if (!b && h3) { b = document.createElement('span'); b.className = 'x2p-nv'; h3.querySelector('.x2p-cn')?.after(b); }
    if (b && b.textContent !== `${n} việc`) b.textContent = `${n} việc`;
  }
}

// Gắn một lần cho vùng bảng: cập nhật khi bấm / chọn / gõ, và khi bảng vẽ lại.
export function ganKetQua(root) {
  if (!root || root.__kq) return; root.__kq = true;
  let hen = 0; const chay = () => { if (hen) return; hen = requestAnimationFrame(() => { hen = 0; capNhatKetQua(root); }); };
  for (const ev of ['change', 'input']) root.addEventListener(ev, chay);
  root.addEventListener('click', () => setTimeout(chay, 0));
  const minh = (n) => n.nodeType === 1 && n.matches('.x2p-kq, .x2p-thieu, .x2p-nv');
  new MutationObserver((ms) => { if (ms.some((m) => !m.target.closest?.('.x2p-kq, .x2p-thieu, .x2p-nv') && ![...m.addedNodes, ...m.removedNodes].every(minh))) chay(); })
    .observe(root, { childList: true, subtree: true });
  chay();
}
