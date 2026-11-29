// Theo dõi đọc Nội quy (bước 141): Kế toán / người quản lý nhân viên xem ai chưa đọc bản nội quy đang áp dụng.
// Tệp 207 (29/11/2026): phần cam kết chuyển sang trang riêng #/cam-ket (docs/js/pages/cam_ket.js).
import { rpc } from '../sb.js';
import { dmy } from '../tien.js';
import { $, $$, html } from '../ui.js';

export const perm = ['ke_toan', 'quan_ly_nhan_vien'];
const LOC = { '': 'Tất cả', chua_doc: 'Chưa đọc đủ' };
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export async function render({ params }) {
  // đường cũ của việc "Theo dõi cam kết" → trang Cam kết
  if (params.loc === 'chua_ky') { location.replace('#/cam-ket'); return { title: 'Cam kết', html: '' }; }
  const loc = Object.hasOwn(LOC, params.loc || '') ? params.loc || '' : '';
  const D = await rpc('app_tl_follow');
  const title = new Map(D.docs.map((d) => [d.id, d.title]));
  const total = D.docs.length;
  const fullRead = D.rows.filter((r) => !r.unread.length).length;
  const rows = D.rows.filter((r) => (loc === 'chua_doc' ? r.unread.length : true));
  const unreadDue = (r) => r.unread.map((id) => D.docs.find((d) => d.id === id)?.due).filter(Boolean).sort()[0];
  const card = (r) => html`<article class="card nqf-r" data-id="${r.employee_id}" data-search="${norm(`${r.code} ${r.name}`)}">
    <div class="nqf-h"><strong>${r.code} – ${r.name}</strong><span class="st-meta">${r.rank || ''}${r.start_date ? ' · vào làm ' + dmy(String(r.start_date).slice(0, 10)) : ''}</span></div>
    <div>${r.unread.length ? html`<div><span class="pill ${unreadDue(r) < D.today ? 'off' : 'warn'}">Đã đọc ${total - r.unread.length}/${total}</span> <span class="st-meta">hạn ${dmy(unreadDue(r))}</span></div>
          <div class="st-meta nqf-u">Chưa đọc: ${r.unread.map((id) => title.get(id)).join(' · ')}</div>` : html`<span class="pill ok">Đã đọc đủ ${total} bài</span>`}</div>
    </article>`;
  return {
    title: 'Theo dõi đọc nội quy',
    html: html`<style>
        .nqf-r { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; }
        .nqf-h { display: flex; gap: 8px; flex-wrap: wrap; align-items: baseline; } .nqf-h strong { overflow-wrap: anywhere; }
        .nqf-u { overflow-wrap: anywhere; margin-top: 2px; }
        .nqf-docs { display: flex; flex-wrap: wrap; gap: 6px; }
      </style>
      <div class="page-head"><div><h1>Theo dõi đọc nội quy</h1>
        <div class="sub">Nhân viên đọc bản nội quy đang áp dụng trong 12 ngày từ ngày đăng. Ai đã ký cam kết, ai chưa: xem ở trang <a href="#/cam-ket">Cam kết</a>.</div></div>
        <div id="saved-indicator" class="saved" role="status" hidden></div></div>
      <div id="nqf" class="stack" style="max-width:900px;gap:12px">
        <div class="card stack" style="gap:8px;padding:12px 14px">
          <div><b>${fullRead}/${D.rows.length}</b> nhân viên đã đọc đủ ${total} bài</div>
          <div class="nqf-docs">${D.docs.map((d) => { const n = D.rows.filter((r) => r.unread.includes(d.id)).length;
            return html`<span class="pill ${n ? (d.due < D.today ? 'off' : 'warn') : 'ok'}">${d.title} · bản ${d.version} · ${n ? `${n} chưa đọc · hạn ${dmy(d.due)}` : 'đủ'}</span>`; })}</div>
        </div>
        <div class="toolbar" style="gap:8px">
          <nav class="seg" aria-label="Lọc">${Object.entries(LOC).map(([k, l]) => html`<a class="${k === loc ? 'on' : ''}" href="#/theo-doi-noi-quy${k ? '?loc=' + k : ''}">${l}</a>`)}</nav>
          <input class="input" id="nqf-q" type="search" placeholder="Tìm mã hoặc tên" style="max-width:240px"></div>
        <div class="st-meta" id="nqf-count">${rows.length} nhân viên</div>
        ${rows.length ? rows.map(card) : html`<div class="card">Không có nhân viên nào trong mục này.</div>`}
      </div>`,
    mount(root) {
      $('#nqf-q', root)?.addEventListener('input', (ev) => {
        const q = norm(ev.target.value.trim()); let n = 0;
        $$('.nqf-r', root).forEach((c) => { c.hidden = !!q && !c.dataset.search.includes(q); if (!c.hidden) n++; });
        $('#nqf-count', root).textContent = `${n} nhân viên`;
      });
    },
  };
}
