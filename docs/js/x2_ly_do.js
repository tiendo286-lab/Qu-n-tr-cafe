// x2 luôn có lý do (anh Tiến 30/12/2026) — ở Duyệt theo buổi: tích ô x2 là hiện ngay dòng "Lý do x2 (web tự ghi): …" dưới ô.
// Ô x2 có data-x2ly thì lấy chữ đó (khung Sửa tự tính); không có thì đọc từ bảng: người nghỉ + lý do đang chọn của khung đó,
// hoặc người làm ngoài lịch không thay ai → "QL yêu cầu làm thêm". Chỉ hiện chữ, không đổi gì được lưu.
import { lyDoX2 } from './x2_ly_do_tinh.js?v=2026.12.30.1';

export const X2LY_CSS = `.x2-ly{grid-column:1/-1;flex-basis:100%;background:#e8f3ea;border:1px solid #9cc9a5;color:#1d5b2c;border-radius:8px;padding:4px 8px;font-size:13px;line-height:1.35}.x2-ly b{color:#14532d}`;

const chuCua = (lab) => {
  if (lab.dataset.x2ly != null) return lab.dataset.x2ly;
  const a = lab.closest('.cv-a[data-absent]');
  if (a) { const nm = (a.querySelector('.cv-grid > strong')?.textContent || '').trim(), s = a.querySelector('.cv-reason');
    return lyDoX2({ nghi: nm, ly: s?.value || '', lyLabel: s?.value ? s.selectedOptions?.[0]?.textContent : '' }); }
  if (lab.closest('.cv-e[data-helper]')) return lyDoX2({});
  return '';
};

export function capNhatX2Ly(root) {
  for (const lab of root.querySelectorAll('label.cv-x2')) {
    const cb = lab.querySelector('input[type=checkbox]'); if (!cb) continue;
    const hs = lab.closest('.cv-hr')?.querySelector('.cv-helper');   // dòng người thay chưa chọn ai thì chưa có x2
    const t = cb.checked && !(hs && !hs.value) ? chuCua(lab) : '', cu = lab.nextElementSibling?.classList.contains('x2-ly') ? lab.nextElementSibling : null;
    if (!t) { if (cu) cu.remove(); continue; }
    if (cu && cu.dataset.t === t) continue;
    const d = cu || document.createElement('div'); d.className = 'x2-ly'; d.dataset.t = t; d.textContent = 'Lý do x2 (web tự ghi): ';
    const b = document.createElement('b'); b.textContent = t; d.append(b); if (!cu) lab.after(d);
  }
}

// Gắn một lần cho vùng bảng: cập nhật khi tích / bỏ tích, đổi lý do, và khi bảng vẽ lại.
export function ganX2Ly(root) {
  if (!root || root.__x2ly) return; root.__x2ly = true;
  if (!document.getElementById('x2ly-css')) { const st = document.createElement('style'); st.id = 'x2ly-css'; st.textContent = X2LY_CSS; document.head.append(st); }
  let hen = 0; const chay = () => { if (hen) return; hen = requestAnimationFrame(() => { hen = 0; capNhatX2Ly(root); }); };
  root.addEventListener('change', chay); root.addEventListener('click', () => setTimeout(chay, 0));
  new MutationObserver(chay).observe(root, { childList: true, subtree: true });
  chay();
}
