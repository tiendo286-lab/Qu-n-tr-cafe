// Ký cam kết bằng chữ ký tay vẽ trên màn hình (tệp 207, anh Tiến chốt 29/11/2026).
// Cam kết = đã đọc và cam kết thực hiện Nội quy; ký một lần, bản nội quy mới chỉ cần đọc, không ký lại.
import { dialog, html } from './ui.js?v=2026.12.10.31';

export const CK_STMT = 'Tôi đã đọc, hiểu và cam kết thực hiện đúng Nội quy. Chữ ký này áp dụng cho các bài nội quy dưới đây và cả các lần cập nhật sau mà tôi xác nhận đã đọc.';
export const KY_CSS = html`<style>
  dialog.ky-dlg { width: min(540px, 96vw); max-width: 96vw; padding: 16px; }
  .ky-box { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .ky-box h2 { margin: 0; font-size: 18px; } .ky-box ul { margin: 0; padding-left: 20px; font-size: 14px; color: var(--ink-2); overflow-wrap: anywhere; }
  .ky-pad { position: relative; background: #fff; border: 2px dashed var(--line-strong); border-radius: 12px; }
  .ky-pad canvas { display: block; width: 100%; height: 180px; touch-action: none; cursor: crosshair; border-radius: 10px; }
  .ky-hint { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--muted); pointer-events: none; }
  .ky-foot { display: flex; gap: 8px; flex-wrap: wrap; justify-content: space-between; align-items: center; }
  .ky-foot > div { display: flex; gap: 8px; flex-wrap: wrap; }
  .ky-paper { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 10px; }
  .ky-box [hidden] { display: none !important; }
  .ky-paper img { display: block; width: 100%; max-width: 360px; height: auto; }
</style>`;

const docList = (docs) => html`<ul>${(docs || []).map((d) => html`<li>${d.title} · bản ${d.version}</li>`)}</ul>`;

// Hộp ký: trả hình chữ ký (data:image/png;base64,…) hoặc null nếu để sau.
export function kySign({ who, docs }) {
  return new Promise((resolve) => {
    const d = dialog(html`${KY_CSS}<div class="ky-box"><h2>Ký cam kết</h2><div>${CK_STMT}</div>${docList(docs)}
      <div><div class="st-meta" style="margin-bottom:4px">Ký bằng ngón tay vào ô dưới đây</div>
        <div class="ky-pad"><canvas id="ky-cv" width="600" height="220" aria-label="Ô ký tay"></canvas><div class="ky-hint" id="ky-hint">Ký vào đây</div></div>
        <div class="st-meta" style="margin-top:4px">${who}</div></div>
      <div class="ky-foot"><button type="button" class="btn sm secondary" id="ky-xoa">Xoá, ký lại</button>
        <div><button type="button" class="btn secondary" id="ky-sau">Để sau</button><button type="button" class="btn" id="ky-luu" disabled>Ký</button></div></div></div>`);
    d.classList.add('ky-dlg');
    const c = d.querySelector('#ky-cv'), x = c.getContext('2d'), hint = d.querySelector('#ky-hint'), save = d.querySelector('#ky-luu');
    let inked = false, down = false, out = null;
    const clear = () => { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#2b1d14'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; inked = false; hint.hidden = false; save.disabled = true; };
    const at = (ev) => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; };
    clear();
    c.addEventListener('pointerdown', (ev) => { down = true; try { c.setPointerCapture(ev.pointerId); } catch (_) { /* bỏ qua */ }
      const [px, py] = at(ev); x.beginPath(); x.moveTo(px, py); x.lineTo(px + 0.1, py + 0.1); x.stroke(); inked = true; hint.hidden = true; save.disabled = false; ev.preventDefault(); });
    c.addEventListener('pointermove', (ev) => { if (!down) return; const [px, py] = at(ev); x.lineTo(px, py); x.stroke(); ev.preventDefault(); });
    const up = () => { down = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    d.querySelector('#ky-xoa').addEventListener('click', clear);
    d.querySelector('#ky-sau').addEventListener('click', () => d.close());
    save.addEventListener('click', () => { if (!inked) return; out = c.toDataURL('image/png'); d.close(); });
    d.addEventListener('close', () => resolve(out));
  });
}

// Hộp xem bản đã ký (dữ liệu từ app_tl_signed)
export function kyView(s) {
  const d = dialog(html`${KY_CSS}<div class="ky-box"><h2>Bản cam kết đã ký</h2><div>${CK_STMT}</div>${docList(s.docs)}
    <div class="ky-paper"><img class="ky-img" src="${s.signature}" alt="Chữ ký của ${s.name}"><div class="st-meta">${s.code} – ${s.name} · ký ngày ${s.signed_at || ''}</div></div>
    <div class="ky-foot"><span></span><button type="button" class="btn secondary" data-x>Đóng</button></div></div>`);
  d.classList.add('ky-dlg', 'ky-view');
  d.addEventListener('click', (e) => { if (e.target.closest('[data-x]') || e.target === d) d.close(); });
  return d;
}
