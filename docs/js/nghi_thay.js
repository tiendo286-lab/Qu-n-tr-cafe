// Nghỉ & làm thay (quy định x2, chốt 11/11/2026): Quản lý tổng phân loại người nghỉ / người hỗ trợ của ca, chọn đãi ngộ x2;
// Chủ duyệt (sửa được) thì phiếu mới hoàn thành đối soát. Dùng ở bước Nhân sự của trang Đối soát ca.
import { rpc } from './sb.js?v=2026.12.09.16';
import { dt } from './tien.js?v=2026.12.09.16';
import { $$, html, str } from './ui.js?v=2026.12.09.16';

// bước 47: thêm Bỏ ca (phạt 200.000đ); ma_chay đổi tên thành Quản lý đồng ý cho nghỉ
export const REASONS = [['tu_tim', 'Tự tìm người thay — không trừ'], ['nho_ql', 'Nhờ quản lý tìm — người nghỉ bị trừ cả ca'], ['ma_chay', 'Quản lý đồng ý cho nghỉ — không trừ lương'], ['bo_ca', 'Bỏ ca — phạt 200.000đ']];
// Đổi ca (tệp 194) bỏ 30/11 (anh Tiến): sang cơ sở khác làm thì dùng Đổi cơ sở, đổi buổi / ngày khác thì Tự tìm người thay. Dòng cũ vẫn hiện được.
export const REASON_CU = ['doi_ca', 'Đổi ca (cũ) — không trừ, không x2, khỏi duyệt'];
const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
export const CV_STATE = {
  khong_can: ['Không có người nghỉ / hỗ trợ', 'mute'], chua_phan_loai: ['Chưa phân loại', 'off'], lech: ['Nhân sự đã đổi — phân loại lại', 'off'],
  cho_duyet: ['Chờ duyệt', 'warn'], da_duyet: ['Đã duyệt', 'ok'],
};
const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

export const CV_CSS = html`<style>
  .cv-row { border: 1px solid var(--line-soft); border-left: 4px solid #f59e0b; border-radius: 10px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
  .cv-row.ok { border-left-color: var(--ok-line); }
  .cv-grid { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .cv-grid > * { min-width: 0; max-width: 100%; }
  .cv-grid select.input { flex: 1 1 200px; width: auto; }
  .cv-grid .cv-h { width: 80px; }
  .cv-grid .cv-on { flex: 1 1 160px; width: auto; }
  .cv-x2 { display: inline-flex; gap: 6px; align-items: center; font-weight: 700; color: #b45309; }
  .cv-sum { font-size: 14px; }
</style>`;

// Tệp 254: kèm dấu phiên bản của màn hình đang xem; ai đó đã sửa / duyệt từ lúc mở trang thì máy chủ chặn và báo giờ. Máy chủ chưa trả dấu thì gửi như cũ.
export const cvKem = (items, ver) => (!ver ? items : Array.isArray(items) ? (items.length ? [{ ...items[0], _ver: ver }, ...items.slice(1)] : [{ _ver: ver }]) : { ...items, _ver: ver });

export async function mountCover(box, R, ctx = {}) {
  if (!box) return;
  let C;
  try { C = await rpc('app_cv_get', { p_id: R.id }); } catch (e) { box.innerHTML = str(html`<div class="alert error">${e.message}</div>`); return; }
  const st = CV_STATE[C.state] || [C.state, 'mute'];
  if (ctx.sum) {
    ctx.sum.innerHTML = C.state === 'khong_can' ? '' : str(html`<div class="pc-line ds-sum"><strong class="grow">Nghỉ & làm thay (x2)</strong><span class="pill ${st[1]}">${st[0]}</span>
      ${C.state === 'da_duyet' ? '' : html`<span class="st-meta">Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát.</span><button type="button" class="btn sm secondary" data-ds-go="1">Mở bước Nghỉ & làm thay</button>`}</div>`);
  }
  if (C.state === 'khong_can') {
    box.innerHTML = str(html`<div class="pc-sec-head"><h2>Nghỉ & làm thay</h2></div><div class="st-meta">Ca này không có người nghỉ hay người hỗ trợ phát sinh — không cần phân loại.</div>`);
    return;
  }
  const absents = C.people.filter((p) => p.kind === 'nghi');
  const helpers = C.people.filter((p) => p.kind === 'ho_tro');
  const workers = C.workers || [];   // bước 47: người trong lịch có làm — chọn được làm người làm thay / được x2
  const hoursOf = (id) => (helpers.find((h) => String(h.employee_id) === String(id)) || workers.find((w) => String(w.employee_id) === String(id)) || {}).hours;
  const pName = (id) => { const p = C.people.find((x) => x.employee_id === id); return p ? `${p.code} – ${p.name}` : ''; };
  const valid = C.state === 'cho_duyet' || C.state === 'da_duyet';
  const filled = valid || (C.state === 'chua_phan_loai' && C.rows.length > 0);   // tệp 186: ca đang lưu dở từng người → điền sẵn dòng đã lưu
  const rowOf = (absentId) => (filled ? C.rows.find((r) => r.absent_id === absentId) : null);
  const extraOf = (hid) => (filled ? C.rows.find((r) => r.absent_id === null && r.helper_id === hid) : null);
  // 30/11 (tệp 228): một người nghỉ có nhiều người thay → chỉ sửa ở bảng theo ca (khung này mỗi người nghỉ một người thay, lưu ở đây sẽ mất người thứ hai)
  const multiHelp = C.rows.some((r, i) => r.absent_id !== null && C.rows.findIndex((q) => q.absent_id === r.absent_id) !== i);
  const canEdit = !multiHelp && C.can_classify && (C.recon_status !== 'hoan_thanh' || C.self_reconciled) && C.open;

  const readOnly = () => html`${C.rows.map((r) => html`<div class="cv-row ${C.state === 'da_duyet' ? 'ok' : ''}">
      <div>${r.absent ? html`<strong>${r.absent}</strong> nghỉ · ${r.reason_label}` : html`<strong>${r.helper}</strong> · ${r.reason_label}`}</div>
      ${r.absent && r.helper ? html`<div>Người làm thay: <strong>${r.helper}</strong>${r.outsider ? ' (người ngoài quán — chỉ ghi chú báo cáo lương)' : ''} · ${hrs(r.hours)} giờ</div>` : ''}
      <div>${r.helper ? html`Đãi ngộ: <strong>${r.x2 ? 'x2 lương' : 'lương thường'}</strong>` : ''}${Number(r.deduct_hours) > 0 ? html` · <span style="color:#b91c1c;font-weight:700">${r.absent} bị trừ ${hrs(r.deduct_hours)} giờ</span>` : ''}${Number(r.fine) > 0 ? html` · <span style="color:#b91c1c;font-weight:700">${r.absent} bị phạt ${vnd(r.fine)}</span>` : ''}</div>
      ${r.complaint_absent ? html`<div class="st-meta">Khiếu nại của người nghỉ: ${r.complaint_absent}</div>` : ''}
      ${r.complaint_helper ? html`<div class="st-meta">Khiếu nại của người làm thay: ${r.complaint_helper}</div>` : ''}
      ${r.resolved_at ? html`<div class="st-meta">Đã xem khiếu nại · ${r.resolved_by_name || ''} ${dt(r.resolved_at)}${r.resolve_note ? ' · ' + r.resolve_note : ''}</div>` : ''}</div>`)}`;

  const helperOpts = (sel, absentId) => html`<option value="">— Không có người làm thay —</option>
    ${helpers.length ? html`<optgroup label="Người hỗ trợ phát sinh">${helpers.map((h) => html`<option value="${h.employee_id}" ${String(sel) === String(h.employee_id) ? 'selected' : ''}>${h.code} – ${h.name} (${hrs(h.hours)} giờ)</option>`)}</optgroup>` : ''}
    ${workers.length ? html`<optgroup label="Người trong lịch có làm">${workers.map((w) => html`<option value="${w.employee_id}" ${String(sel) === String(w.employee_id) ? 'selected' : ''}>${w.code} – ${w.name} (${hrs(w.hours)} giờ)</option>`)}</optgroup>` : ''}
    <option value="ngoai" ${sel === 'ngoai' ? 'selected' : ''}>Người ngoài quán…</option>`;
  // 27/11 (anh Tiến): ca đúng 1 người nghỉ + 1 người hỗ trợ, chưa lưu gì → ghép sẵn người hỗ trợ làm người thay (một khung).
  const auto = absents.length === 1 && helpers.length === 1 && !rowOf(absents[0].employee_id) && !extraOf(helpers[0].employee_id) ? helpers[0] : null;
  const editor = () => html`
    ${absents.map((a) => { const r = rowOf(a.employee_id) || {}; const hsel = r.helper_id || (r.outsider ? 'ngoai' : '') || (auto ? auto.employee_id : '');
      return html`<div class="cv-row cv-a" data-absent="${a.employee_id}">
        <div><strong>${a.code} – ${a.name}</strong> <span class="pill off">Nghỉ</span></div>
        <div class="cv-grid"><select class="input sm cv-reason" aria-label="Lý do nghỉ của ${a.code}"><option value="">— Chọn lý do —</option>${(r.reason === 'doi_ca' ? [...REASONS, REASON_CU] : REASONS).map(([k, l]) => html`<option value="${k}" ${r.reason === k ? 'selected' : ''}>${l}</option>`)}</select></div>
        <div class="cv-grid"><label class="cv-x2"><input type="checkbox" class="check cv-x" ${r.x2 ? 'checked' : ''}> Có người được x2</label>
          <select class="input sm cv-helper" aria-label="Người làm thay / được x2 cho ${a.code}">${helperOpts(hsel, a.employee_id)}</select>
          <input class="input sm cv-on" placeholder="Tên người ngoài quán" value="${r.outsider ? r.helper_name || r.helper || '' : ''}" ${hsel === 'ngoai' ? '' : 'hidden'} aria-label="Tên người ngoài quán">
          <label class="cv-hl" ${hsel ? '' : 'hidden'}>Giờ làm thay <input class="input sm cv-h" type="number" min="0" max="24" step="0.25" value="${r.hours ?? hoursOf(hsel) ?? ''}"></label></div>
      </div>`; })}
    <div class="stack cv-extra" style="gap:8px"></div>
    <div id="cv-err"></div>
    <div class="toolbar" style="gap:6px;justify-content:flex-end">
      <button type="button" class="btn sm ${C.is_owner ? 'secondary' : ''}" id="cv-save">Lưu phân loại</button>
      ${C.is_owner ? html`<button type="button" class="btn sm" id="cv-ok">Duyệt${C.state === 'da_duyet' ? ' lại' : ''}</button>` : ''}</div>`;

  const draw = () => {
    box.innerHTML = str(html`<div class="pc-sec-head"><h2>Nghỉ & làm thay <span class="pill ${st[1]}">${st[0]}</span></h2></div>
      <div class="st-meta">Quản lý tổng chọn lý do nghỉ và đãi ngộ người làm thay (x2 hay không). Nhờ quản lý tìm người thì người nghỉ luôn bị trừ cả ca theo lịch. Người chuyển quán cùng buổi không phải phân loại.
        ${C.self_reconciled ? 'Ca do quản lý tự chốt đã hoàn thành; việc nghỉ / làm thay vẫn theo dõi riêng trong Công việc.' : 'Chủ / Quản lý tổng duyệt thì phiếu mới hoàn thành đối soát.'} Người nghỉ và người làm thay được báo và được khiếu nại.
        Sửa danh sách ở mục "Nhân viên thực tế làm trong ca" trước rồi mới phân loại.</div>
      ${C.set_at ? html`<div class="st-meta">Phân loại: ${C.set_by || ''} ${dt(C.set_at)}${C.ok_at ? html` · <strong>Duyệt: ${C.ok_by || ''} ${dt(C.ok_at)}</strong>${C.ok_note ? ' · ' + C.ok_note : ''}` : ''}</div>` : ''}
      ${multiHelp ? html`<div class="st-meta">Có người nghỉ được nhiều người làm thay — sửa ở <a href="#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${R.work_date || ''}|${R.shift || ''}`)}">Duyệt theo buổi</a>.</div>` : ''}
      ${canEdit && C.is_owner && absents.length ? html`<div class="st-meta">Người nghỉ ở đây mà sang cơ sở khác làm thì bấm Đổi cơ sở ở <a href="#/quan-ly/duyet-buoi?ca=${encodeURIComponent(`${R.work_date || ''}|${R.shift || ''}`)}">Duyệt theo buổi</a>, không phải chọn lý do nghỉ.</div>` : ''}
      ${canEdit ? editor() : valid ? readOnly() : html`<div class="alert warn">Chờ Quản lý tổng phân loại ${absents.length} người nghỉ, ${helpers.length} người hỗ trợ.</div>`}`);
    if (canEdit) bind();
  };
  // người hỗ trợ chưa gắn với người nghỉ nào → làm hộ do quản lý yêu cầu (30/11 đổi chữ, trước là "quản lý không xếp đủ lịch")
  // tệp 232: người TRONG LỊCH đang được x2 mà không gắn người nghỉ nào → cũng vẽ ô, để Lưu ở đây không làm mất x2 của họ
  const giuX2 = filled ? C.rows.filter((r) => r.absent_id === null && r.helper_id && r.x2 && !helpers.some((h) => h.employee_id === r.helper_id) && !(C.moved || []).map(Number).includes(r.helper_id)).map((r) => workers.find((w) => w.employee_id === r.helper_id)).filter(Boolean) : [];
  const drawExtra = () => {
    const used = new Set($$('.cv-a .cv-helper', box).map((s) => s.value).filter((v) => v && v !== 'ngoai'));
    const wrap = box.querySelector('.cv-extra'); if (!wrap) return;
    const keep = Object.fromEntries($$('.cv-e', wrap).map((e) => [e.dataset.helper, e.querySelector('.cv-x').checked]));
    wrap.innerHTML = str(html`${helpers.filter((h) => !used.has(String(h.employee_id))).map((h) => { const r = extraOf(h.employee_id) || {}; const x2 = keep[h.employee_id] ?? !!r.x2;
      return html`<div class="cv-row cv-e" data-helper="${h.employee_id}"><div><strong>${h.code} – ${h.name}</strong> <span class="pill warn">Hỗ trợ</span> · ${hrs(h.hours)} giờ</div>
        <div class="st-meta">Không làm thay ai → tính là <strong>Làm hộ do quản lý yêu cầu</strong> (không ai bị trừ).</div>
        <label class="cv-x2"><input type="checkbox" class="check cv-x" ${x2 ? 'checked' : ''}> Được x2</label></div>`; })}
      ${giuX2.filter((h) => !used.has(String(h.employee_id))).map((h) => html`<div class="cv-row cv-e" data-helper="${h.employee_id}" data-lich><div><strong>${h.code} – ${h.name}</strong> <span class="pill">Trong lịch</span> · ${hrs(h.hours)} giờ</div>
        <div class="st-meta">Đang được x2 làm hộ do quản lý yêu cầu. Bỏ tích thì không còn x2.</div>
        <label class="cv-x2"><input type="checkbox" class="check cv-x" ${(keep[h.employee_id] ?? true) ? 'checked' : ''}> Được x2</label></div>`)}`);
  };
  const items = () => [
    ...$$('.cv-a', box).map((r) => { const hv = r.querySelector('.cv-helper').value;
      return { absent_id: Number(r.dataset.absent), reason: r.querySelector('.cv-reason').value, helper_id: hv && hv !== 'ngoai' ? Number(hv) : null,
        helper_name: hv === 'ngoai' ? r.querySelector('.cv-on').value.trim() : null, hours: hv ? r.querySelector('.cv-h').value : null, x2: hv ? r.querySelector('.cv-x').checked : false }; }),
    ...$$('.cv-e', box).filter((r) => !('lich' in r.dataset && !r.querySelector('.cv-x').checked)).map((r) => ({ absent_id: null, reason: 'thieu_lich', helper_id: Number(r.dataset.helper), x2: r.querySelector('.cv-x').checked })),
  ];
  const err = (m) => { const x = box.querySelector('#cv-err'); if (x) x.innerHTML = str(html`<div class="alert error">${m}</div>`); };
  // tích x2 mà chưa chọn người → mở ô chọn người ngay
  const x2Need = () => $$('.cv-a', box).find((r) => r.querySelector('.cv-x').checked && !r.querySelector('.cv-helper').value);
  function bind() {
    drawExtra();
    $$('.cv-a .cv-x', box).forEach((c) => c.addEventListener('change', () => { const sel = c.closest('.cv-a').querySelector('.cv-helper'); if (c.checked && !sel.value) { sel.focus(); try { sel.showPicker?.(); } catch (_) { /* bỏ qua */ } } }));
    $$('.cv-helper', box).forEach((s) => s.addEventListener('change', () => {
      const r = s.closest('.cv-a'); const v = s.value;
      r.querySelector('.cv-on').hidden = v !== 'ngoai'; r.querySelector('.cv-hl').hidden = !v;
      const hh = hoursOf(v); if (hh !== undefined) r.querySelector('.cv-h').value = hh;
      drawExtra();
    }));
    box.querySelector('#cv-save').addEventListener('click', async () => {
      if (x2Need()) { err('Tích x2 thì chọn người được x2.'); return; }
      try { await ctx.flush?.(); await rpc('app_cv_save', { p_id: R.id, p_items: cvKem(items(), C.ver) }); ctx.onChange?.(); } catch (e) { err(e.message); }
    });
    box.querySelector('#cv-ok')?.addEventListener('click', async () => {
      if (x2Need()) { err('Tích x2 thì chọn người được x2.'); return; }
      const note = prompt('Duyệt nghỉ / làm thay. Ghi chú (không bắt buộc):', ''); if (note === null) return;
      try { await ctx.flush?.(); await rpc('app_cv_approve', { p_id: R.id, p_items: cvKem(items(), C.ver), p_note: note }); ctx.onChange?.(); } catch (e) { err(e.message); }
    });
  }
  draw();
}
