// Duyệt theo buổi — mẫu mới (anh Tiến duyệt 30/12/2026): cuối mỗi thẻ ca đang sửa có khung "Khi duyệt ca này"
// ghi ai bị trừ / phạt, ai được x2 và vì sao, ai lương thường — đọc thẳng từ các ô đang chọn trên màn hình.
// Nút Duyệt / Lưu ca này mờ đi và nói còn thiếu gì (vẫn bấm được: máy chủ kiểm lại, báo lỗi như cũ).
// Đầu cột ghi số việc cần xử lý. Chỉ hiển thị, không đổi gì được lưu, không đổi cách tính.
import { lyDoX2, lyNgan } from '../x2_ly_do_tinh.js?v=2026.12.30.2';

const so = (h) => (Number(String(h).replace(',', '.')) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const ngan = (t) => { const s = String(t || '').replace(/\s*\([^()]*giờ\)\s*$/, '').trim(); return s.includes(' – ') ? s.split(' – ').slice(1).join(' – ') : s; };
const LY = { tu_tim: 'tự tìm người thay — không trừ', ma_chay: 'QL cho nghỉ — không trừ', doi_ca: 'đổi ca — không trừ' };

export function tinhKetQua(ca, quan = '') {
  const dong = [], thieu = [], o = quan ? ` (ở ${quan})` : '';
  for (const a of ca.querySelectorAll('.cv-a[data-absent]')) {
    const ten = ngan(a.querySelector('.cv-grid > strong')?.textContent), s = a.querySelector('.cv-reason'), ly = s?.value || '';
    const ft = a.querySelector('.x2p-ft')?.dataset;   // tệp 366: ca FULL TIME hai phiếu — một ca, tính một lần
    if (ft?.loi) thieu.push(`${ten}: ca FULL TIME hai phiếu ghi lệch`);
    if (!ly) { dong.push(['thieu', `${ten}: nghỉ — chưa chọn lý do`]); thieu.push(`${ten} chưa chọn lý do nghỉ`); }
    else if (ly === 'nho_ql') { const g = a.querySelector('.x2p-tru')?.dataset.gio, gk = ft?.theo && ft.tru ? Number(ft.tru) : 0;
      dong.push(['tru', `${ten}: nhờ QL tìm — trừ cả ca${g ? ` ${so(g)} giờ` : ''}${gk ? ` + ${so(gk)} giờ phần ${ft.theo} = ${so((Number(g) || 0) + gk)} giờ` : ''}${o}`]); }
    else if (ly === 'bo_ca') dong.push(['tru', `${ten}: bỏ ca — ${ft?.phat ? `phạt 200.000đ đã tính ở phần ${ft.phat}, không phạt thêm` : `phạt 200.000đ${ft ? ' (một lần cho cả ca FULL TIME)' : ''}`}${o}`]);
    else if (ly === 'nghi_han') dong.push(['nh', `${ten}: nghỉ hẳn — duyệt xong thành Ngừng làm từ ngày của ca (khoá tài khoản); tiền ca này Chủ chọn ở Đối soát lương HRM`]);
    else dong.push(['xam', `${ten}: ${LY[ly] || `${(s.selectedOptions?.[0]?.textContent || ly).toLowerCase()}`}`]);
    for (const h of a.querySelectorAll('.cv-hr')) {
      const sel = h.querySelector('.cv-helper'), v = sel?.value; if (!v) continue;
      const nm = v === 'ngoai' ? (h.querySelector('.cv-on')?.value.trim() || '') : ngan(sel.selectedOptions?.[0]?.textContent);
      if (!nm) { thieu.push('chưa gõ tên người ngoài quán'); continue; }
      const gio = h.querySelector('.cv-h')?.value; if (!gio) thieu.push(`${nm} chưa có giờ`);
      if (h.querySelector('.cv-x')?.checked) dong.push(['cong', `${nm}: x2 ${so(gio)} giờ — ${lyDoX2({ nghi: ten, ly, lyLabel: ly ? s.selectedOptions?.[0]?.textContent : '' })}`]);
      else dong.push(['xam', `${nm}: làm thay ${ten} ${so(gio)} giờ — lương thường`]);
    }
    if (ly && ft?.theo) dong.push(['xam', `${ten}: phần ${ft.theo} của ca FULL TIME tự đổi theo lý do này`]);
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
  { const dx = ca.closest('.x2p-col')?.querySelector(':scope > .dbx:not(.du):not(.xn)');   // 30/12: duyệt ca = xác nhận luôn thiếu / thừa người so với định biên
    if (dx) { const [d1, d2] = [...dx.children].map((x) => x.textContent.trim()); const t1 = ((d1 || '').split(' · ').slice(1).join(' · ') || d1).replace(/^(thiếu|thừa) (\d+)$/, '$1 $2 người'), t2 = d2 && !d2.includes(' · ') ? d2.replace(/^(Thiếu|Thừa) \d+: /, '') : d2;
      dong.push(['db', `Định biên: ca ${t1}${t2 ? ` (${t2})` : ''} — bấm duyệt là xác nhận`]); } }
  if (ca.querySelector('.x2p-chan:not(.ft)')) thieu.push('còn giờ sai');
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
  for (const st of root.querySelectorAll('.x2p-pp > .st-meta')) {   // chữ "x2" trên dòng tên (cả lúc tải lại trang) in thành nhãn vàng
    if (st.querySelector('.x2p-x2b') || st.children.length) continue;
    const t = st.textContent; if (t.startsWith('x2 · ') || t.includes(' · x2 · ')) { st.textContent = ''; x2Dam(st, t); }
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

// 30/12 (anh Tiến: "ghi rõ <người làm thay> x2 ở đây"): duyệt xong, các dòng tên ở lại trong cột ghi ngay kết quả,
// cùng cách viết với lúc tải lại trang (nhanCa): "x2 · nhận ca từ <người nghỉ> (<lý do>)", người nghỉ "nghỉ · <lý do> · <ai> nhận ca, x2".
export function ketQuaDong(ca) {
  const m = new Map();
  for (const a of ca.querySelectorAll('.cv-a[data-absent]')) {
    const ten = ngan(a.querySelector('.cv-grid > strong')?.textContent), s = a.querySelector('.cv-reason'), ly = s?.value || '';
    const l = lyNgan(ly, ly ? s.selectedOptions?.[0]?.textContent : ''), nhan = [];
    for (const h of a.querySelectorAll('.cv-hr')) {
      const sel = h.querySelector('.cv-helper'), v = sel?.value; if (!v) continue;
      const x2 = !!h.querySelector('.cv-x')?.checked, nm = v === 'ngoai' ? (h.querySelector('.cv-on')?.value.trim() || '') : ngan(sel.selectedOptions?.[0]?.textContent);
      if (nm) nhan.push(`${nm} nhận ca${x2 ? ', x2' : ''}`);
      if (v !== 'ngoai') m.set(String(v), `${x2 ? 'x2 · ' : ''}nhận ca từ ${ten}${l ? ` (${l})` : ''}`);
    }
    const ft = a.querySelector('.x2p-ft')?.dataset;   // tệp 366
    const g = a.querySelector('.x2p-tru')?.dataset.gio, hau = ly === 'nghi_han' ? 'đã cho Ngừng làm · tiền ca này Chủ chọn ở Đối soát lương HRM' : ly === 'bo_ca' ? (ft?.phat ? `phạt 200.000đ tính một lần ở phần ${ft.phat}` : 'phạt 200.000đ') : ly === 'nho_ql' ? (g ? `trừ ${so(g)} giờ` : 'trừ cả ca') : 'không trừ';
    if (ly) m.set(String(a.dataset.absent), ` · ${l.replace(/^./, (c) => c.toUpperCase())} — ${hau}${nhan.length ? ` · ${nhan.join('; ')}` : ''}`);
  }
  for (const e of ca.querySelectorAll('.cv-e[data-helper]')) {
    if (e.hidden || m.has(String(e.dataset.helper))) continue;
    const x2 = !!e.querySelector('.cv-x')?.checked; if (e.hasAttribute('data-lich') && !x2) continue;
    m.set(String(e.dataset.helper), `${x2 ? 'x2 · ' : ''}làm hộ do quản lý yêu cầu`);
  }
  return m;
}

// Ghi chữ vào ô ghi chú của một dòng tên (✗ nghỉ · + ngoài lịch · ✓ trong lịch), "x2" in đậm.
export function ghiDong(q, t) {
  const st = q.querySelector(':scope > .st-meta'); if (!st || !t) return;
  const g = ((st.textContent.match(/([\d.,]+)\s*giờ/) || [])[1]) || '';
  const chu = q.classList.contains('x') ? `nghỉ${t}` : q.classList.contains('p') ? `${t}${g ? ` · ${g} giờ` : ''}` : `${g ? `${g} giờ · ` : ''}${t}`;
  st.textContent = ''; x2Dam(st, chu);
}
export function x2Dam(el, chu) {
  const j = chu.indexOf(' · x2 · '), i = chu.startsWith('x2 · ') ? 0 : j >= 0 ? j + 3 : -1;
  if (i < 0) { el.append(chu); return; }
  const b = document.createElement('b'); b.className = 'x2p-x2b'; b.textContent = 'x2';
  el.append(chu.slice(0, i), b, chu.slice(i + 2));
}
