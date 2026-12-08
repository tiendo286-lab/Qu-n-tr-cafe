// Bảng công › thẻ ① "Việc cần làm trên HRM" (anh Tiến chốt 09/12/2026). Danh sách dựng ở bang_cong_hrm_tinh.js; dấu "đã làm" lưu máy chủ (tệp 296).
import { rpc } from './sb.js?v=2026.12.08.16';
import { dmy } from './tien.js?v=2026.12.08.16';
import { $, $$, html } from './ui.js?v=2026.12.08.16';

const LOAI = { x2: ['Cộng x2', 'ok'], tru: ['Trừ', 'tru'], phat: ['Phạt', 'tru'], am: ['Trừ âm tiền', 'tru'], tc: ['Phụ cấp thông ca', 'info'] };

const dong = (i, can) => html`<label class="bch-i${i.tm ? ' bch-tm' : ''}" data-k="${i.k}" data-cs="${(i.branches || [i.branch]).join('|')}" data-xong="${i.xong ? 1 : 0}">
    ${i.tm ? html`<span class="bch-o" aria-hidden="true">–</span>` : html`<input type="checkbox" class="check" data-k="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã làm trên HRM">`}
    <span class="bch-t"><span class="bch-l"><span class="pill bch-${LOAI[i.loai][1]}">${LOAI[i.loai][0]}</span> <strong>${i.text}</strong></span>
      <span class="bch-n">${dmy(i.date)} · <b>${i.branch}</b>${i.shift ? ` · ca ${i.shift}` : ''}</span>
      ${i.sub ? html`<span class="st-meta">${i.sub}</span>` : ''}</span></label>`;

const nguoi = (p, can) => { const v = p.items.filter((i) => !i.tm), x = v.filter((i) => i.xong).length;
  return html`<div class="bch-p" data-emp="${p.employee_id}"><div class="bch-ph"><strong>${p.code} – ${p.name}</strong><span class="st-meta" data-dem>${v.length ? `${x}/${v.length} đã làm` : ''}</span></div>${p.items.map((i) => dong(i, can))}</div>`; };

export function hrmHtml(P, X, ml) {
  const can = !!X?.can_tick, cs = [...new Set(P.hrm.flatMap((p) => p.items.flatMap((i) => i.branches || [i.branch])))].filter(Boolean).sort();
  return html`<section class="card stack" id="bch" style="gap:10px">
    <div class="toolbar" style="justify-content:space-between;gap:8px;align-items:flex-start"><div><h2 style="margin:0">Việc cần làm trên HRM tháng ${ml}</h2>
      <div class="st-meta">Mỗi dòng là một phiếu anh lập trên HRM. Phiếu ghi cơ sở nào thì cộng / trừ vào lương cơ sở đó. x2: anh nhân giờ x2 với lương giờ của người đó.</div></div>
      <strong id="bch-dem" style="white-space:nowrap">${P.daXong}/${P.tong} đã làm</strong></div>
    ${!X ? html`<div class="alert warn" id="bch-cu">Máy chủ chưa cập nhật phần này: chưa có phụ cấp thông ca và chưa tích "đã làm" được.</div>` : ''}
    <div class="st-meta" id="bch-loai">${P.dem.x2} cộng x2 · ${P.dem.tru} trừ người nghỉ · ${P.dem.phat} phạt bỏ ca · ${P.dem.am} trừ âm tiền · ${P.dem.tc} phụ cấp thông ca</div>
    <div class="toolbar bch-loc" style="gap:8px;flex-wrap:wrap"><input class="input sm" id="bch-q" type="search" placeholder="Tìm tên / mã" autocomplete="off" style="flex:1 1 160px;min-width:0">
      <select class="input sm" id="bch-cs" aria-label="Cơ sở" style="flex:0 1 auto"><option value="">Mọi cơ sở</option>${cs.map((c) => html`<option value="${c}">${c}</option>`)}</select>
      <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" class="check" id="bch-chua"> Chỉ hiện chưa làm</label></div>
    <div id="bch-ds">${P.hrm.length ? P.hrm.map((p) => nguoi(p, can)) : html`<div class="st-meta">Tháng này không có phiếu nào cần lập trên HRM.</div>`}</div>
    <div class="st-meta" id="bch-rong" hidden>Không có dòng nào khớp.</div>
    ${P.tm.length ? html`<details id="bch-tmh"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">Người trả lương tiền mặt / người ngoài (${P.tm.length}) — không lập trên HRM</summary>${P.tm.map((p) => nguoi({ ...p, items: p.items.map((i) => ({ ...i, tm: true })) }, false))}</details>` : ''}
  </section>
  <style>
    .bch-p { border: 1px solid var(--line-soft); border-radius: 12px; padding: 8px 10px; margin-bottom: 8px; }
    .bch-ph { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-bottom: 4px; }
    .bch-i { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px dashed var(--line-soft); cursor: pointer; min-width: 0; }
    .bch-i input { margin-top: 2px; flex: 0 0 auto; width: 22px; height: 22px; }
    .bch-o { width: 22px; text-align: center; color: var(--ink-2); flex: 0 0 auto; }
    .bch-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
    .bch-i[data-xong="1"] .bch-t { opacity: .55; } .bch-i[data-xong="1"] strong { text-decoration: line-through; }
    .bch-tm .bch-t { opacity: .7; } .bch-tm { cursor: default; }
    .pill.bch-ok { background: #dcfce7; color: #166534; } .pill.bch-tru { background: #fee2e2; color: #991b1b; } .pill.bch-info { background: #dbeafe; color: #1e40af; }
  </style>`;
}

export function hrmMount(P, month, ml, onErr) {
  const loc = () => {
    const q = ($('#bch-q')?.value || '').trim().toLowerCase(), cs = $('#bch-cs')?.value || '', chua = $('#bch-chua')?.checked;
    let con = 0;
    $$('#bch-ds .bch-p').forEach((p) => {
      const tenOk = !q || p.querySelector('.bch-ph strong').textContent.toLowerCase().includes(q); let thay = 0;
      p.querySelectorAll('.bch-i').forEach((i) => { const v = tenOk && (!cs || i.dataset.cs.split('|').includes(cs)) && (!chua || i.dataset.xong !== '1'); i.hidden = !v; if (v) thay++; });
      p.hidden = !thay; con += thay;
    });
    const r = $('#bch-rong'); if (r) r.hidden = !!con || !$$('#bch-ds .bch-p').length;
  };
  const dem = () => {
    const v = $$('#bch-ds .bch-i:not(.bch-tm)'), x = v.filter((i) => i.dataset.xong === '1').length; $('#bch-dem').textContent = `${x}/${v.length} đã làm`;
    $$('#bch-ds .bch-p').forEach((p) => { const a = [...p.querySelectorAll('.bch-i:not(.bch-tm)')]; const d = p.querySelector('[data-dem]'); if (d && a.length) d.textContent = `${a.filter((i) => i.dataset.xong === '1').length}/${a.length} đã làm`; });
  };
  $('#bch-q')?.addEventListener('input', loc); $('#bch-cs')?.addEventListener('change', loc); $('#bch-chua')?.addEventListener('change', loc);
  $$('#bch-ds input[data-k]').forEach((b) => b.addEventListener('change', async () => {
    const row = b.closest('.bch-i'), v = b.checked; row.dataset.xong = v ? '1' : '0'; dem(); b.disabled = true;
    try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: b.dataset.k, p_xong: v }); }
    catch (e) { b.checked = !v; row.dataset.xong = v ? '0' : '1'; dem(); onErr?.(e.message); }
    b.disabled = false; if ($('#bch-chua')?.checked) loc();
  }));
  void P; void ml;
}

// Trang tính "VIEC_HRM" cho nút Tải Excel
export const hrmXls = (P) => ({ name: 'VIEC_HRM', rows: [['MÃ NV', 'TÊN', 'LOẠI', 'NGÀY', 'CƠ SỞ', 'CA', 'NỘI DUNG', 'GHI CHÚ', 'TRẢ TIỀN MẶT', 'ĐÃ LÀM'],
  ...P.hrm.concat(P.tm).flatMap((p) => p.items.map((i) => [p.code, p.name, LOAI[i.loai][0], i.date, i.branch, i.shift || '', i.text, i.sub || '', p.tienMat || i.tm ? 'Có' : '', i.xong ? 'Đã làm' : '']))] });
