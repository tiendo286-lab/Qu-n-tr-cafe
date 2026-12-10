// Tệp 240: hỏi lý do khi chọn "Không tính" cho một khoản chi. Trả về chữ đã ghi, hoặc null nếu bấm Thôi.
import { dialog, html } from './ui.js?v=2026.12.10.14';

export function hoiLyDo(title, dau = 'Không tính: ghi lý do', vd = 'vd: tiền quản lý rút, chi hộ cơ sở khác') {
  return new Promise((done) => {
    let v = null;
    const d = dialog(html`<form class="stack" id="ly-do" style="gap:12px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">${dau}</h2>
      <div class="st-meta">${title || ''}</div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="ly_do" maxlength="300" autocomplete="off" placeholder="${vd}"></label>
      <div class="ly-do-err" style="color:var(--off-ink)" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    d.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); const s = d.querySelector('[name=ly_do]').value.trim();
      if (!s) { d.querySelector('.ly-do-err').textContent = 'Ghi lý do rồi mới lưu.'; return; }
      v = s; d.close();
    });
    d.addEventListener('close', () => done(v));
  });
}
