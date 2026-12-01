// Tab Duyệt theo buổi › LỊCH SỬ ĐÃ DUYỆT (tệp 229, app_cv_lich_su): mỗi quán một cột, mới nhất trên cùng: ai duyệt, lúc nào, kết quả, lần sửa lại thì trước → sau.
// Lần duyệt trước khi có sổ (kind = cu): chỉ người + giờ.
import { rpc } from '../sb.js?v=2026.12.02.4';
import { dt } from '../tien.js?v=2026.12.02.4';
import { html, str } from '../ui.js?v=2026.12.02.4';
import { thu } from './duyet_buoi_tong.js?v=2026.12.02.4';

const LY = { tu_tim: 'Tự tìm người thay', nho_ql: 'Nhờ QL tìm', ma_chay: 'QL cho nghỉ', bo_ca: 'Bỏ ca', doi_ca: 'Đổi ca (cũ)', thieu_lich: 'làm hộ do quản lý yêu cầu' };
const KIND = { goc: 'Duyệt', cu: 'Duyệt', duyet: 'Duyệt', duyet_lai: 'Duyệt lại', doi_ca: 'Đổi ca, không cần duyệt', sua: 'Sửa sau duyệt' };
const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
export const LS_CSS = `.dbl{border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:4px;min-width:0;overflow-wrap:anywhere;font-size:14px}.dbl-d{border-radius:6px;padding:2px 6px}.dbl-d.x{background:#fee2e2;color:#b91c1c}.dbl-d.p{background:#dcfce7;color:#166534}.dbl-d.x2{background:#166534;color:#fff}.dbl-c{background:var(--caramel-soft);border-radius:8px;padding:6px 10px;display:flex;flex-direction:column;gap:2px}.dbt-c>.dbl:first-of-type{border-top:0}`;

// So hai bản của một ca → các câu "trước → sau" theo từng người
export function soSanh(a, b, ten) {
  const nm = (id) => ten[id] || `NV ${id}`, ng = (r) => (r.helper_id ? nm(r.helper_id) : r.helper_name) || '';
  const nhom = (L) => { const m = new Map(); for (const r of L || []) { const k = r.absent_id ? `n${r.absent_id}` : `t${r.helper_id || r.helper_name}`; if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };
  const A = nhom(a), B = nhom(b), out = [];
  for (const k of new Set([...A.keys(), ...B.keys()])) {
    const x = A.get(k), y = B.get(k), r0 = (y || x)[0], ai = r0.absent_id ? nm(r0.absent_id) : ng(r0), g = [];
    if (!x) g.push(r0.absent_id ? `thêm dòng nghỉ: ${LY[r0.reason] || r0.reason}` : 'thêm dòng làm hộ do quản lý yêu cầu'); else if (!y) g.push(r0.absent_id ? 'bỏ dòng nghỉ (không còn tính nghỉ)' : 'bỏ dòng làm hộ do quản lý yêu cầu');
    else {
      const t = (L) => L.map((r) => (ng(r) ? `${ng(r)} ${hrs(r.hours)} giờ${r.x2 ? ' x2' : ''}` : '')).filter(Boolean).sort().join(', ') || 'không có', s = (L, f) => L.reduce((n, r) => n + (Number(r[f]) || 0), 0);
      if (x[0].reason !== y[0].reason) g.push(`lý do: ${LY[x[0].reason] || x[0].reason} → ${LY[y[0].reason] || y[0].reason}`);
      if (t(x) !== t(y)) g.push(`${r0.absent_id ? 'người thay' : 'đãi ngộ'}: ${t(x)} → ${t(y)}`);
      if (s(x, 'deduct_hours') !== s(y, 'deduct_hours')) g.push(`trừ giờ: ${hrs(s(x, 'deduct_hours'))} → ${hrs(s(y, 'deduct_hours'))}`);
      if (s(x, 'fine') !== s(y, 'fine')) g.push(`phạt: ${s(x, 'fine').toLocaleString('vi-VN')}đ → ${s(y, 'fine').toLocaleString('vi-VN')}đ`);
    }
    if (g.length) out.push(`${ai}: ${g.join('; ')}`);
  }
  return out;
}

export async function veLichSu(host, V, mo) {
  const [D, done] = await Promise.all([rpc('app_cv_lich_su', { p_month: V.thang }), rpc('app_cv_done', { p_month: V.thang }).catch(() => [])]), ten = D.ten || {};
  // khiếu nại chưa xem (trước ở thẻ Đã duyệt của tab cũ): đọc ở đây, trả lời ở Bảng công
  const kn = (await Promise.all((done || []).filter((x) => x.complaint && (!V.cs || x.branch_id === V.cs)).map(async (x) => { const C = await rpc('app_cv_get', { p_id: x.id }).catch(() => null); return (C?.rows || []).filter((r) => !r.resolved_at).flatMap((r) => [[r.complaint_absent, r.absent], [r.complaint_helper, r.helper]].filter(([t]) => t).map(([t, ai]) => ({ ...x, t, ai }))); }))).flat(); const F = { by: '', nv: '', sua: false, n: 30 };
  const all = D.rows.filter((x) => !V.cs || x.branch_id === V.cs).map((x) => ({ ...x, doi: x.before && x.after ? soSanh(x.before, x.after, ten) : [] }));
  const bys = [...new Map(all.map((x) => [String(x.by_id ?? ''), x.by || 'Không rõ'])).entries()], nvs = Object.entries(ten).sort((a, b) => a[1].localeCompare(b[1], 'vi')), quan = [...new Map(all.map((x) => [x.branch_id, x.branch])).entries()].sort((a, b) => a[0] - b[0]);
  const dong = (r) => { const n = r.absent_id ? html`<div class="dbl-d x">✗ ${ten[r.absent_id] || ''} nghỉ · ${LY[r.reason] || r.reason}${Number(r.deduct_hours) ? ` · trừ ${hrs(r.deduct_hours)} giờ` : ''}${Number(r.fine) ? ` · phạt ${Number(r.fine).toLocaleString('vi-VN')}đ` : ''}</div>` : '', h = r.helper_id ? ten[r.helper_id] : r.helper_name; return html`${n}${h ? html`<div class="dbl-d ${r.x2 ? 'x2' : 'p'}">+ ${h} ${r.absent_id ? 'làm thay' : 'làm hộ do quản lý yêu cầu'} ${hrs(r.hours)} giờ${r.x2 ? ' · x2' : ''}</div>` : ''}`; };
  const ve = () => { const L = all.filter((x) => (!F.by || String(x.by_id ?? '') === F.by) && (!F.sua || ['duyet_lai', 'sua'].includes(x.kind)) && (!F.nv || [...(x.after || []), ...(x.before || [])].some((r) => String(r.absent_id) === F.nv || String(r.helper_id) === F.nv)));
    host.innerHTML = str(html`<div id="dbl" class="stack" style="gap:10px">${kn.length ? html`<section class="card stack" id="dbl-kn" style="gap:6px"><h2 style="margin:0">${kn.length} khiếu nại chưa xem</h2>${kn.map((x) => html`<div class="dbl"><div><b>${thu(x.date)} · Ca ${x.shift} · ${x.branch}</b></div><div>${x.ai}: ${x.t}</div></div>`)}<div><a class="btn sm" href="#/quan-ly/bao-cao?tab=bang-cong&thang=${V.thang}">Trả lời ở Bảng công</a></div></section>` : ''}<div class="db-tabs"><select class="input sm" id="dbl-by" aria-label="Người duyệt" style="width:auto;max-width:100%"><option value="">Mọi người duyệt</option>${bys.map(([k, t]) => html`<option value="${k}" ${F.by === k ? 'selected' : ''}>${t}</option>`)}</select><select class="input sm" id="dbl-nv" aria-label="Nhân viên" style="width:auto;max-width:100%"><option value="">Mọi nhân viên</option>${nvs.map(([k, t]) => html`<option value="${k}" ${F.nv === k ? 'selected' : ''}>${t}</option>`)}</select><button type="button" class="db-sub" data-sua aria-pressed="${F.sua}">Chỉ lần sửa lại</button></div>
      ${L.length ? html`<div class="dbt-cot">${quan.map(([id, name]) => { const Z = L.filter((x) => x.branch_id === id); return html`<div class="dbt-c" data-q="${id}"><h3>${name} <span class="pill">${Z.length} lần duyệt</span></h3>${Z.slice(0, F.n).map((x) => html`<div class="dbl" data-rid="${x.report_id}"><div style="display:flex;flex-wrap:wrap;gap:6px"><b>${thu(x.date)} · Ca ${x.shift}</b><button type="button" class="db-link" data-d="${x.date}">xem ngày</button></div>${(x.after || []).map(dong)}<div class="st-meta">${KIND[x.kind] || x.kind} · ${x.by || 'không rõ'} · ${dt(x.at)}${x.kind === 'cu' ? ' · chưa lưu nội dung' : ''}</div>
          ${x.doi.length ? html`<div class="dbl-c">${x.doi.map((t) => html`<div>${t}</div>`)}</div>` : ''}${x.cuoi && x.hien && !['da_duyet', 'khong_can'].includes(x.hien) ? html`<div class="st-meta">Ca đang chờ lại (nhân sự hoặc lý do đã đổi sau lần duyệt này).</div>` : ''}${x.cuoi && D.open ? html`<div><button type="button" class="db-link" data-ca="${x.date}|${x.shift}">${x.hien === 'da_duyet' ? 'Mở buổi để sửa lại' : 'Mở buổi'}</button></div>` : ''}</div>`)}${Z.length > F.n ? html`<button type="button" class="btn sm secondary" data-them>Xem thêm (${Z.length - F.n})</button>` : ''}${Z.length ? '' : html`<div class="st-meta">Không có lần duyệt nào khớp.</div>`}</div>`; })}</div>` : html`<div class="card st-meta">Không có lần duyệt nào khớp.</div>`}</div>`); };
  ve();
  host.addEventListener('change', (e) => { if (e.target.id === 'dbl-by') F.by = e.target.value; else if (e.target.id === 'dbl-nv') F.nv = e.target.value; else return; ve(); });
  host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('sua' in b.dataset) { F.sua = !F.sua; ve(); } else if ('them' in b.dataset) { F.n += 60; ve(); } else if (b.dataset.d) mo.ngay(b.dataset.d); else if (b.dataset.ca) mo.ca(b.dataset.ca); });
}
