// Trang "Giờ cần sửa" (anh Tiến chốt 30/11/2026, tệp 227 + 228): giờ công sai của tháng — trùng giờ trong ngày, về trước giờ đến, thiếu giờ, giờ không thuộc ca.
//  * Cần sửa: ca chưa duyệt — chưa sửa thì chưa duyệt được.  * Đã duyệt nhưng giờ sai: chỉ liệt kê, sửa khi người duyệt bấm.
//  * Ghi nghỉ nhưng có làm quán khác: dòng ĐÃ DUYỆT, đổi từng dòng thành chuyển quán khi người duyệt bấm.
// Sửa nhân sự dùng chung sua_nhan_su.js (lý do bắt buộc, ca Hoàn thành thì sửa thẳng). Chỉ Chủ / Quản lý tổng.
import { render as rerender, state } from '../app.js?v=2026.12.10.11';
import { staffPayload } from '../doi_soat_moi_tinh.js?v=2026.12.10.11';
import { rpc } from '../sb.js?v=2026.12.10.11';
import { loadCa, saveStaff } from '../sua_nhan_su.js?v=2026.12.10.11';
import { dmy } from '../tien.js?v=2026.12.10.11';
import { $, dialog, go, html, raw, str } from '../ui.js?v=2026.12.10.11';

export const perm = null;   // vào theo VAI, kiểm ở dưới và ở máy chủ
const hm = (x) => (x ? String(x).slice(0, 5) : '');
// Gõ nhầm 12 giờ (00:30 thay vì 12:30, 05:00 thay vì 17:00): chỉ gợi ý bằng chữ, không tự điền.
const goiY = (it) => { if (!it.loi.some((l) => l.k === 've_den') || !it.out) return ''; const h = Number(hm(it.out).slice(0, 2)); if (h >= 12) return ''; const v = `${String(h + 12).padStart(2, '0')}${hm(it.out).slice(2)}`; return v > hm(it.in) ? `, có phải ${v}?` : ''; };
const STYLE = raw(`<style>
#gs-page{max-width:980px;display:flex;flex-direction:column;gap:18px}
.gs-grp{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
.gs-row{border-top:1px solid var(--line-soft);padding-top:10px;display:flex;flex-direction:column;gap:6px;min-width:0;overflow-wrap:anywhere}
.gs-it{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between}
.gs-it>div{flex:1 1 240px;min-width:0}
.gs-err{color:#b91c1c;font-weight:600}
.gs-it .btn{min-height:40px}
</style>`);

export async function render({ params }) {
  const title = 'Giờ cần sửa';
  if (!['chu', 'ql_tong'].includes(state.me?.role)) return { title: 'Không có quyền', html: html`<div class="card">Bạn không có quyền vào trang này.</div>` };
  const month = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  const [D, cu] = await Promise.all([rpc('app_gio_sua', { p_month: month }), rpc('app_cv_chuyen_cu', { p_month: month }).catch(() => [])]);
  const can = D.rows.filter((r) => !r.done), xong = D.rows.filter((r) => r.done);
  const row = (r) => html`<div class="gs-row" data-emp="${r.employee_id}" data-date="${r.date}"><div><strong>${r.code} – ${r.name}</strong> <span class="st-meta">· ${dmy(r.date)}</span></div>
      ${r.items.map((it) => html`<div class="gs-it"><div>${it.branch} ca ${it.shift}: <strong>${hm(it.in) || '?'}–${hm(it.out) || '?'}</strong>${goiY(it)} ${it.done && !r.done ? html`<span class="pill mute">ca đã duyệt</span>` : ''}<div class="gs-err">${it.text}</div></div>
        ${D.open ? html`<button type="button" class="btn sm" data-fix="${it.report_id}">Sửa ${it.branch} · ${it.shift}</button>` : ''}<a class="btn sm secondary" href="#/ca/doi-soat?id=${it.report_id}">Mở ca</a></div>`)}</div>`;
  const grp = (id, name, hint, list, cls) => html`<section class="gs-grp" id="${id}"><div class="toolbar" style="justify-content:space-between;gap:8px"><h2 style="margin:0">${name}</h2><span class="pill ${list.length ? cls : 'ok'}">${list.length} người – ngày</span></div>
      <div class="st-meta">${hint}</div>${list.length ? list.map(row) : html`<div class="st-meta">Không có.</div>`}</section>`;
  return {
    title,
    html: html`${STYLE}<div id="gs-page">
      <div class="page-head"><div><h1>${title}</h1><div class="sub">Giờ công sai của tháng. Web không tự sửa giờ trên phiếu. Người FULL TIME nằm hai phiếu không tính là trùng.</div></div>
        <label class="field" style="max-width:200px"><span>Tháng</span><input class="input" type="month" id="gs-m" value="${month}"></label></div>
      <div class="alert" id="gs-msg" role="status" hidden></div>
      ${D.open ? '' : html`<div class="alert warn">Tháng này đã khoá nghỉ & làm thay — chỉ xem.</div>`}
      ${grp('gs-can', 'Cần sửa trước khi duyệt', 'Ca chưa duyệt. Sửa xong mới duyệt được.', can, 'off')}
      ${grp('gs-xong', 'Đã duyệt nhưng giờ sai', 'Web chỉ liệt kê. Sửa hay không do bạn bấm; ca vẫn Hoàn thành.', xong, 'warn')}
      <section class="gs-grp" id="gs-cu"><div class="toolbar" style="justify-content:space-between;gap:8px"><h2 style="margin:0">Đã duyệt là nghỉ, nhưng có làm quán khác</h2><span class="pill ${cu.length ? 'warn' : 'ok'}">${cu.length} dòng</span></div>
        <div class="st-meta">Các dòng này giữ nguyên cho tới khi bạn bấm. Đổi thành chuyển quán thì người đó không còn tính nghỉ, không bị trừ giờ, không bị phạt; đãi ngộ người làm thay giữ nguyên.</div>
        ${cu.length ? cu.map((c) => html`<div class="gs-row" data-cover="${c.id}"><div class="gs-it"><div><strong>${c.absent}</strong> <span class="st-meta">· ${dmy(c.date)} ca ${c.shift}</span><div>${c.branch}: ${c.reason_label}${Number(c.deduct_hours) ? ` · trừ ${Number(c.deduct_hours).toLocaleString('vi-VN')} giờ` : ''}${Number(c.fine) ? ` · phạt ${Number(c.fine).toLocaleString('vi-VN')}đ` : ''}. Cùng buổi có làm ở ${c.other}.</div></div>
          ${c.open ? html`<button type="button" class="btn sm" data-cq="${c.id}">Đổi thành chuyển quán</button>` : ''}</div></div>`) : html`<div class="st-meta">Không có.</div>`}</section></div>`,
    mount(root) {
      const page = $('#gs-page', root); let busy = false;
      const msg = (t, kind) => { const m = $('#gs-msg', page); m.textContent = t; m.className = 'alert ' + (kind === 'error' ? 'error' : kind === 'warn' ? 'warn' : 'ok'); m.hidden = !t; m.scrollIntoView({ block: 'nearest' }); };
      const reload = async (t, kind) => { await rerender(); const m = document.querySelector('#gs-msg'); if (m) { m.textContent = t; m.className = 'alert ' + (kind === 'warn' ? 'warn' : 'ok'); m.hidden = false; } };
      $('#gs-m', page).addEventListener('change', (e) => { if (e.target.value) go('/quan-ly/gio-can-sua?thang=' + e.target.value); });
      async function fix(rid, eid) {
        let R; try { R = await loadCa(rid); } catch (e) { msg(`Chưa sửa được ca này: ${e.message || e}`, 'error'); return; }
        R.direct = R.recon_status === 'hoan_thanh';
        const i = (R.staff || []).findIndex((z) => Number(z.employee_id) === Number(eid)); if (i < 0) { msg('Không thấy người này trong ca (tải lại trang).', 'error'); return; }
        const z = R.staff[i];
        const d = dialog(str(html`<form class="stack" style="gap:10px;max-width:460px"><h2 style="margin:0">${z.code ? z.code + ' – ' : ''}${z.name || ''}</h2><div class="st-meta">${R.branch || ''} ca ${R.shift} · ${dmy(R.work_date)}</div>
          <label class="field"><span>Ở ca này</span><select class="input" name="kieu"><option value="1">Có làm</option><option value="0">${z.source === 'lich' ? 'Không làm ca này (ghi nghỉ)' : 'Không làm ca này (bỏ khỏi ca)'}</option></select></label>
          <div class="cv-grid" data-w style="display:flex;gap:8px"><label class="field" style="flex:1"><span>Giờ đến</span><input class="input" type="time" name="in" value="${hm(z.time_in)}"></label><label class="field" style="flex:1"><span>Giờ về</span><input class="input" type="time" name="out" value="${hm(z.time_out)}"></label></div>
          <label class="field"><span>Lý do sửa (bắt buộc)</span><input class="input" name="reason" autocomplete="off"></label><div class="gs-err gs-derr"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`));
        const f = d.querySelector('form'), w = f.querySelector('[data-w]');
        f.kieu.addEventListener('change', () => { w.style.display = f.kieu.value === '1' ? 'flex' : 'none'; });
        f.querySelector('[data-x]').addEventListener('click', () => d.close());
        f.addEventListener('submit', async (ev) => { ev.preventDefault(); const b = f.querySelector('[type=submit]'), er = f.querySelector('.gs-derr');
          try {
            const why = f.reason.value.trim(), on = f.kieu.value === '1', a = f.elements.in.value, o = f.elements.out.value; if (!why) throw new Error('Ghi lý do sửa (bắt buộc).');
            if (on && (!a || !o)) throw new Error('Nhập giờ đến và giờ về.');
            b.disabled = true; let L = (R.staff || []).map(staffPayload);
            if (on) L[i] = { ...L[i], worked: true, time_in: a, time_out: o };
            else if (z.source === 'lich') L[i] = { ...L[i], worked: false, time_in: null, time_out: null, absent_reason: why, cash_paid: null };
            else L = L.filter((_, k) => k !== i);
            const kq = await saveStaff(R, L, why); d.close(); await reload(kq.msg, kq.kind);
          } catch (e) { b.disabled = false; er.textContent = e.message || String(e); } });
      }
      page.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-fix]'), q = e.target.closest('[data-cq]'); if ((!b && !q) || busy) return; busy = true;
        try {
          if (b) await fix(Number(b.dataset.fix), Number(b.closest('.gs-row').dataset.emp));
          else if (confirm('Đổi dòng này thành chuyển quán? Người đó không còn tính nghỉ, không bị trừ giờ, không bị phạt.')) { await rpc('app_cv_bo_dong_chuyen', { p_cover: Number(q.dataset.cq) }); await reload('Đã đổi thành chuyển quán.'); }
        } catch (er) { msg(er.message || String(er), 'error'); } finally { busy = false; }
      });
    },
  };
}
