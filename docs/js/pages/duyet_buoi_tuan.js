// Duyệt theo buổi › Chốt tuần (anh Tiến 15/12/2026, tệp 310): Quản lý tổng / Chủ duyệt xong tuần (thứ Hai – Chủ nhật) thì bấm Chốt tuần.
// Chốt rồi: không sửa nghỉ / làm hộ / x2 / trừ / phạt của tuần (máy chủ chặn); chỉ Chủ mở lại. Dùng cho đối soát chấm công hằng tuần với HRM.
// 16/12 (tệp 312, phần 3): tuần đã chốt có khung "Máy sửa trên HRM" (duyet_buoi_tuan_may.js) + ô "Từ nay tự lập không cần hỏi" (chỉ Chủ).
import { quenNho } from '../hrm_may.js?v=2026.12.16.2';
import { rpc } from '../sb.js?v=2026.12.16.2';
import { MAY_CSS, veMay, veTuLap } from './duyet_buoi_tuan_may.js?v=2026.12.16.2';
import { $, html, str } from '../ui.js?v=2026.12.16.2';

export const TUAN_CSS = `#db-tuan{display:flex;flex-direction:column;gap:10px;max-width:760px}
#db-tuan .tw-dong{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
#db-tuan .tw-tt{font-size:12px;font-weight:700;padding:2px 10px;border-radius:999px;background:var(--line)}
#db-tuan .tw-tt.ok{background:#e3f6e8;color:#137333}#db-tuan .tw-tt.cho{background:#fff4d6;color:#8a5a00}#db-tuan .tw-tt.chua{background:#fde8e8;color:#b3261e}
${MAY_CSS}`;

const dm = (s) => `${s.slice(8)}/${s.slice(5, 7)}`;

function the(t, hn, laChu) {
  const het = t.den < hn, nhan = t.dang_chot ? ['ok', `Đã chốt ${t.chot_luc ? t.chot_luc.slice(0, 16).replace(/^(\d{4})-(\d\d)-(\d\d)/, '$3/$2') : ''}`]
    : !het ? ['', 'Tuần đang chạy'] : t.chua_duyet ? ['chua', `Còn ${t.chua_duyet} buổi chưa duyệt`] : ['cho', 'Chưa chốt'];
  return html`<div class="card" data-tuan="${t.tu}">
    <div class="tw-dong"><b>Tuần ${dm(t.tu)} – ${dm(t.den)}</b><span class="tw-tt ${nhan[0]}" data-tt="${t.dang_chot ? 'chot' : nhan[0] || 'chay'}">${nhan[1]}</span></div>
    <div class="st-meta">Có nghỉ / làm hộ: ${t.buoi} buổi · x2: ${t.x2} · trừ: ${t.tru} · bỏ ca: ${t.phat}${t.dang_chot && t.chot_boi ? ` · chốt bởi ${t.chot_boi}` : ''}${!t.dang_chot && t.mo_lai_luc ? ` · đã mở lại bởi ${t.mo_lai_boi || ''}` : ''}</div>
    ${t.dang_chot ? (laChu ? html`<div><button type="button" class="btn sm secondary" data-mo="${t.tu}">Mở lại tuần</button></div>` : '')
      : het && !t.chua_duyet ? html`<div><button type="button" class="btn sm" data-chot="${t.tu}">Chốt tuần ${dm(t.tu)} – ${dm(t.den)}</button></div>
        <div class="st-meta">Chốt rồi thì không sửa được nghỉ / làm hộ / x2 / trừ / phạt của tuần này. Chỉ Chủ mở lại được.</div>` : ''}
    ${t.dang_chot ? html`<div class="hm" data-hm="${t.tu}"><div class="st-meta">Đang tính việc máy sửa trên HRM…</div></div>` : ''}
  </div>`;
}

export async function veTuan(host) {
  const D = await rpc('app_hrm_tuan_ds');
  quenNho();   // số liệu máy sửa trên HRM tính lại mỗi lần mở trang
  const ve = () => { host.innerHTML = str(html`<div id="db-tuan"><div class="st-meta">Duyệt xong tuần nào thì chốt tuần đó để đối soát chấm công với HRM. Tuần chạy từ thứ Hai đến Chủ nhật.</div><div id="hm-tl"></div>${D.tuan.map((t) => the(t, D.hom_nay, D.la_chu))}</div>`);
    if (D.tuan[0]) veTuLap($('#hm-tl', host), D.tuan[0].tu, ve);
    for (const t of D.tuan) if (t.dang_chot) veMay($(`[data-hm="${t.tu}"]`, host), t.tu); };
  ve();
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-chot],[data-mo]'); if (!b) return;
    const chot = !!b.dataset.chot, tu = b.dataset.chot || b.dataset.mo;
    if (!confirm(chot ? `Chốt tuần ${dm(tu)}? Sau khi chốt không sửa được nghỉ / làm hộ / x2 của tuần này.` : `Mở lại tuần ${dm(tu)}? Sau khi mở lại, quản lý sửa được nghỉ / làm hộ / x2 của tuần này.`)) return;
    b.disabled = true;
    try {
      const t = await rpc(chot ? 'app_hrm_tuan_chot' : 'app_hrm_tuan_mo', { p_tu: tu });
      D.tuan = D.tuan.map((x) => (x.tu === t.tu ? t : x)); ve();
    } catch (err) { b.disabled = false; alert(err?.message || err); }
  });
  return $('#db-tuan', host);
}
