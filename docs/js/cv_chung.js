// Bước 109 — phần dùng chung của Công việc (Bảng phân công Đợt 1): tên việc, thẻ việc tự động, thẻ Giao việc riêng, hộp thoại giao / báo xong / kiểm tra.
import { rpc, sb } from './sb.js?v=2026.12.09.12';
import { compressImage } from './tien.js?v=2026.12.09.12';
import { $, $$, dialog, html, raw, str } from './ui.js?v=2026.12.09.12';

export const JOBS = {
  1: 'Đối soát ca', 2: 'Phân chia nhân viên phát sinh', 3: 'File ca Fabi', 4: 'Chuyển khoản thực nhận', 7: 'Lệch tiền ca', 8: 'Xem giải trình khoản trừ',
  10: 'Kiểm quỹ hằng tuần', 11: 'Nhận hàng quá ngày giao', 12: 'Đối soát hàng', 13: 'Hoá đơn bù & ghép phiếu xuất', 14: 'Giao bù & hoá đơn bổ sung', 24: 'Giao việc riêng',
  31: 'Đọc nội quy', 32: 'Ký cam kết',   // tệp 215: chỉ dùng ở Quá hạn & phạt, không có trong Bảng phân công
};
// Bước 123: việc tự thêm (số ≥ 100) lấy tên từ máy chủ
export const learnJobs = (list) => (list || []).forEach((x) => { const nm = x?.job_name || x?.name; if (x?.job >= 100 && nm) JOBS[x.job] = nm; });
export const jobName = (j) => JOBS[j] || (j >= 100 ? 'Việc tự thêm' : '');
export const ORDER = [1, 2, 7, 8, 10, 11, 12, 3, 4, 13, 14, 24];
export const GROUP = { 1: 'tien', 2: 'tien', 7: 'tien', 8: 'tien', 10: 'tien', 11: 'hang', 12: 'hang', 3: 'kt', 4: 'kt', 13: 'kt', 14: 'kt', 24: 'rieng' };
export const GROUPS = { tien: 'Đối soát tiền & ca (theo cơ sở)', hang: 'Hàng hoá (theo cơ sở)', kt: 'Kế toán (1 người, chung các cơ sở)', rieng: 'Giao việc riêng (bàn giao ca + mọi việc giao tay)' };
export const MERGED = [11, 12, 13, 14];
export const RST = ['Chờ giao', 'Chờ nhận', 'Đang làm', 'Chờ kiểm tra', 'Hoàn thành'];
const RST_KEY = { chua_phan_cong: 0, da_giao: 1, dang_xu_ly: 2, cho_duyet: 3, hoan_thanh: 4, bo: -1 };
export const rstate = (k) => RST_KEY[k.status] ?? 2;
export const PRI = { thap: 'Thấp', binh_thuong: 'Bình thường', gap: 'Gấp' };
export const ROLE = { chu: 'Chủ', ql_tong: 'QL tổng', ql: 'Quản lý', nv: 'Nhân viên' };
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const BUCKET = 'phieu-ca';

// ---- thời gian (chuỗi giờ VN 'YYYY-MM-DD HH:MM:SS') ----
export const ms = (s) => (s ? Date.parse(String(s).replace(' ', 'T')) : NaN);
export const fd = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : '');
export const fdw = (s) => (s ? `${WD[new Date(ms(s)).getDay()]} ${fd(s)}` : '');
export function dur(x) {
  const m = Math.round(Math.abs(x) / 60000); if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60); if (h < 24) return `${h} giờ`;
  const d = Math.floor(h / 24), r = h % 24; return `${d} ngày${r ? ' ' + r + ' giờ' : ''}`;
}
// hạn mới khi giao lại việc đã quá hạn: 'YYYY-MM-DDTHH:MM' của ô nhập → chuỗi giờ VN
export const hanMoi = (v) => (v ? v.replace('T', ' ').slice(0, 16) : null);
export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
// 29/11 (anh Tiến): khối Khách nợ ở Công việc gập gọn — mỗi cơ sở MỘT dòng (số khoản · lâu nhất · tổng tiền), bấm mới mở từng khoản.
//   Máy chủ (tệp 214) chỉ gửi nợ khách hàng; nợ Kho tổng / Chủ / Người nhà xem ở trang Công nợ, không hiện ở Công việc.
const DEBT_KIND = { bill: 'Khách nợ', ck: 'Nợ chuyển khoản', muon: 'Khách mượn' };
export function debtBox(debts, now, link = true) {
  const M = new Map();
  (debts || []).forEach((d) => { if (!M.has(d.branch_id)) M.set(d.branch_id, { id: d.branch_id, code: d.code, rows: [] }); M.get(d.branch_id).rows.push(d); });
  return html`<div class="pc-list">${[...M.values()].map((g) => {
    const sum = g.rows.reduce((s, d) => s + Number(d.amount || 0), 0);
    const old = Math.min(...g.rows.map((d) => ms(d.at)).filter((x) => Number.isFinite(x)));
    return html`<details class="pc-debtg" data-br="${g.id}"><summary><span class="grow"><span class="pc-br">${g.code}</span> <b>${g.rows.length} khoản khách nợ</b>
        <span class="pc-sub">${Number.isFinite(old) ? `lâu nhất ${dur(ms(now) - old)} · ` : ''}bấm để xem từng khoản</span></span><span class="amt">${money(sum)}</span>
        ${link ? html`<a class="btn sm secondary" href="#/quan-ly/so-thu-chi?cn=${g.id}&tab=tong&xem=no">Mở Công nợ →</a>` : ''}</summary>
      ${g.rows.map((d) => html`<div class="pc-debt1"><div class="grow"><b>${d.name}</b> <span class="pill mute">${DEBT_KIND[d.kind] || d.kind}</span>
        <div class="pc-sub">Ghi nợ ${fd(d.at)} · đã ${dur(ms(now) - ms(d.at))}${d.note ? ' · ' + d.note : ''}</div></div><span class="amt1">${money(d.amount)}</span></div>`)}</details>`; })}</div>`;
}
export const shortName = (s) => String(s || '').replace(/^[^–]*–\s*/, '');

// ---- trạng thái hạn ----
export function pcDue(t) {
  if (MERGED.includes(t.job)) { const ds = (t.items || []).filter((i) => !i.done_at && i.due_at).map((i) => i.due_at).sort(); return ds[0] || null; }
  return curStep(t)?.due_at || null;
}
export const curStep = (t) => (t.steps || []).filter((s) => !s.done_at).slice(-1)[0] || (t.steps || []).slice(-1)[0];
export function gvDue(k) { const s = rstate(k); return s === 0 ? k.cls_due : s === 3 ? k.review_due : (s === 1 || s === 2) ? k.due : null; }
export function tone(due, now, noOne) {
  if (noOne) return 'free'; if (!due) return 'none';
  const r = ms(due) - ms(now); return r < 0 ? 'late' : r < 6 * 3600e3 ? 'soon' : '';
}
export function dueBadge(due, now) {
  if (!due) return html`<span class="pc-due none">Không đặt hạn</span>`;
  const r = ms(due) - ms(now);
  if (r < 0) return html`<span class="pc-due late">Quá hạn ${dur(r)}</span>`;
  return html`<span class="pc-due ${r < 6 * 3600e3 ? 'soon' : 'ok'}">Còn ${dur(r)}</span>`;
}
const warnLine = (fine, due, now, who) => {
  if (!fine || !due) return '';
  return ms(due) < ms(now)
    ? html`<div class="pc-warn late">⚠ Đã quá hạn${who ? html` — ${who}` : ''} · chờ Chủ xác nhận phạt ${money(fine)}</div>`
    : html`<div class="pc-warn">⚠ Quá hạn sẽ bị phạt ${money(fine)} / lần</div>`;
};

// ---- thẻ việc tự thêm (bước 123) + bước làm lại sau kiểm tra ----
function cuCard(t, { ctx, me, now, mgr, chu }) {
  const s = curStep(t), open = !!s && !s.done_at, isCk = open && !!s.check, due = open ? s.due_at : null;
  const accs = s?.accounts || [], mine = accs.includes(me);
  const work = (t.steps || []).filter((x) => !x.check && x.done_at).slice(-1)[0];
  const lastCk = (t.steps || []).filter((x) => x.check && x.done_at).slice(-1)[0];
  const steps = t.n_steps > 1 ? html`<div class="pc-steps">${(t.steps || []).map((x) => html`<span class="pc-st ${x.done_at ? 'ok' : 'on'}">${x.check ? 'Kiểm tra' : x.redo ? 'Làm lại' : 'Làm'} · ${(x.names || []).map(shortName).join(', ') || 'chưa có người'}${x.done_at ? ' ✓' : ''}</span>`)}${!isCk && !(t.steps || []).some((x) => x.check) ? html`<span class="pc-st">Kiểm tra</span>` : ''}</div>` : '';
  const who = !accs.length ? html`<div class="pc-who"><b class="red">Chưa có người ${isCk ? 'kiểm tra' : 'làm'}</b>${mgr ? ' — bấm "Giao người" hoặc sửa Bảng phân công' : ''}</div>` : '';
  const acts = [];
  const B = (a, l, c = '') => html`<button class="btn sm ${c}" data-a="${a}" data-id="${t.id}">${l}</button>`;
  if (open && !isCk && (mine || chu)) acts.push(B('pc-done', 'Báo xong ✓', 'solid'));   // máy chủ chỉ cho người được giao hoặc Chủ
  if (isCk && (mine || chu)) { acts.push(B('pc-ok', 'Đạt ✓', 'solid')); acts.push(B('pc-redo', 'Làm lại', 'danger')); }
  if (isCk && work?.photos?.length) acts.push(B('pc-photos', `Xem ảnh (${work.photos.length})`, 'secondary'));
  if (mgr && open) acts.push(B('pc-reassign', accs.length ? 'Đổi người' : 'Giao người', 'secondary'));
  return html`<article class="pc-task ${t.extra && !isCk ? 'none' : tone(due, now, !accs.length)}">
    <div class="pc-top">${ctx === 'my' ? '' : html`<span class="pc-jb">${jobName(t.job)}</span>`}${t.code ? html`<span class="pc-br">${t.code}</span>` : ''}${isCk ? html`<span class="pill pc-rs3">Chờ kiểm tra</span>` : ''}${t.extra && !isCk ? html`<span class="pc-due none">Làm bổ sung</span>` : dueBadge(due, now)}</div>
    <div class="pc-title">${t.title}</div>
    <div class="pc-sub">${isCk ? 'Kiểm tra' : s?.redo ? 'Làm lại' : 'Làm'} · ${due ? 'hạn ' + fdw(due) : 'không đặt hạn'}</div>
    ${t.guide && !isCk ? html`<div class="pc-last">📋 ${t.guide}</div>` : ''}${steps}${who}
    ${!isCk && t.need_photo ? html`<div class="pc-sub" style="color:var(--plum-ink,#6b3d63);font-weight:600">📷 Bắt buộc chụp ảnh khi báo xong</div>` : ''}
    ${s?.redo && lastCk?.note && open ? html`<div class="pc-warn">↩ Làm lại: ${lastCk.note}</div>` : ''}
    ${isCk && work ? html`<div class="pc-last">🕒 ${fd(work.done_at)} · <b>${shortName(work.done_by) || 'Người làm'}</b>: ${work.note || 'không ghi chú'}${work.photos?.length ? ` · 📷 ${work.photos.length} ảnh` : ''}</div>` : ''}
    ${t.extra && !isCk ? html`<div class="pc-info" style="padding:6px 10px;font-size:12px">Lần trước ngày cài đặt — làm bù khi tiện, <b>không phạt</b>.</div>` : warnLine(t.fine, due, now)}
    <div class="pc-act">${acts}</div></article>`;
}

// ---- thẻ việc tự động ----
export function pcCard(t, { ctx, me, now, mgr, chu }) {
  if (t.custom || curStep(t)?.redo) return cuCard(t, { ctx, me, now, mgr, chu });
  const s = curStep(t), due = pcDue(t), merged = MERGED.includes(t.job);
  const accs = s?.accounts || [], names = (s?.names || []).map(shortName);
  const co = (s?.names || []).filter((_, i) => accs[i] !== me).map(shortName);
  const steps = t.n_steps > 1 ? html`<div class="pc-steps">${(t.steps || []).map((x) => html`<span class="pc-st ${x.done_at ? 'ok' : 'on'}">${x.step + 1}. ${x.name} · ${(x.names || []).map(shortName).join(', ') || 'chưa có người'}${x.done_at ? ' ✓' : ''}</span>`)}${t.n_steps > (t.steps || []).slice(-1)[0]?.step + 1 ? html`<span class="pc-st">… còn ${t.n_steps - (t.steps.slice(-1)[0].step + 1)} bước</span>` : ''}</div>` : '';
  const items = merged ? html`<ul class="pc-items">${(t.items || []).filter((i) => !i.done_at).map((i) => html`<li><a href="#${i.link || t.link}">${i.title}</a>${i.due_at ? html`<span class="md ${ms(i.due_at) < ms(now) ? 'late' : 'ok'}">${ms(i.due_at) < ms(now) ? 'quá ' + dur(ms(now) - ms(i.due_at)) : 'hạn ' + fd(i.due_at)}</span>` : ''}</li>`)}</ul>` : '';
  let who = '';
  if (!accs.length) who = html`<b class="red">Chưa có người làm</b> — ${mgr ? 'bấm "Giao người" hoặc điền ô trong Bảng phân công' : 'chờ quản lý giao'}`;
  else if (ctx === 'my') who = accs.length > 1 ? html`Giao cùng <b>${co.join(', ')}</b> — ai làm trước cũng được` : '';
  else who = html`Người làm: <b>${names.join(', ')}</b>${accs.length > 1 ? ' · ai làm trước cũng được' : ''}`;
  const line = merged ? `${(t.items || []).filter((i) => !i.done_at).length} mục đang chờ` : s?.due_at ? `${s.name} · hạn ${fdw(s.due_at)}` : `${s?.name || ''} · giao lúc ${fd(s?.start_at)}`;
  const manual = s && !s.done_at && s.step >= t.auto;
  const mine = accs.includes(me);
  return html`<article class="pc-task ${tone(due, now, !accs.length)}">
    <div class="pc-top">${ctx === 'my' ? '' : html`<span class="pc-jb">${jobName(t.job)}</span>`}${t.code ? html`<span class="pc-br">${t.code}</span>` : ''}${dueBadge(due, now)}</div>
    <div class="pc-title">${merged ? (t.code ? 'Cơ sở ' + t.code : 'Các cơ sở') : t.title}</div>
    <div class="pc-sub">${line}</div>${steps}${items}
    ${who ? html`<div class="pc-who">${who}</div>` : ''}${warnLine(t.fine, due, now)}
    <div class="pc-act">${manual ? (mine || chu ? html`<button class="btn sm" data-a="pc-step" data-id="${t.id}">Xong bước "${s.name}" ✓</button>` : '') : !merged && t.link ? html`<a class="btn sm" href="#${t.link}">${mine ? 'Làm ngay →' : 'Mở hồ sơ →'}</a>` : merged && t.link ? html`<a class="btn sm secondary" href="#${t.link}">Mở trang →</a>` : ''}
      ${mgr ? html`<button class="btn sm secondary" data-a="pc-reassign" data-id="${t.id}">${accs.length ? 'Đổi người' : 'Giao người'}</button>` : ''}</div>
  </article>`;
}

// ---- thẻ Giao việc riêng ----
export function gvCard(k, { ctx, me, now, mgr }) {
  const st = rstate(k), due = gvDue(k), late = due && ms(due) < ms(now);
  const bar = html`<div class="pc-steps">${RST.map((n, i) => html`<span class="pc-st ${i < st ? 'ok' : i === st ? 'on' : ''}">${i < st ? '✓ ' : ''}${n}</span>`)}</div>`;
  const roles = st === 0 ? html`Người phân loại: <b>${(k.classifiers || []).map((x) => shortName(x.name)).join(', ') || 'chưa có người'}</b>`
    : html`Giao: <b>${shortName(k.giver) || '—'}</b> · Làm: <b>${shortName(k.assignee)}</b> · Kiểm tra: <b>${shortName(k.reviewer)}</b>${k.trong ? html` <b class="red">— Chưa có người nhận: ${shortName(st === 3 ? k.reviewer : k.assignee)} đã ngừng làm${mgr || k.giver_id === me ? ', bấm "Đổi người"' : ''}</b>` : ''}`;
  const dueTxt = due ? `${['Hạn phân loại', 'Hạn làm', 'Hạn làm', 'Hạn kiểm tra'][st]} ${fdw(due)}` : '';
  const holder = st === 0 ? 'người phân loại' : st === 3 ? shortName(k.reviewer) : shortName(k.assignee);
  const B = (a, l, c = '') => html`<button class="btn sm ${c}" data-a="${a}" data-id="${k.id}">${l}</button>`;
  const acts = [];
  if (st === 0 && ((k.classifiers || []).some((x) => x.id === me) || mgr)) acts.push(B('gv-cls', 'Phân loại / giao →'));
  if (st === 1 && k.assignee_id === me) acts.push(B('gv-accept', 'Nhận việc'));
  if (st === 2 && k.assignee_id === me) { acts.push(B('gv-prog', 'Ghi tiến độ', 'secondary')); if (!k.ext) acts.push(B('gv-ext', 'Xin gia hạn', 'secondary')); acts.push(B('gv-done', 'Báo xong ✓', 'solid')); }
  if (st === 3 && k.reviewer_id === me) { acts.push(B('gv-ok', 'Đạt ✓', 'solid')); acts.push(B('gv-redo', 'Làm lại', 'danger')); }
  if (k.ext && k.giver_id === me) { acts.push(B('gv-extok', `Đồng ý gia hạn ${k.ext.days} ngày`, 'solid')); acts.push(B('gv-extno', 'Không đồng ý', 'secondary')); }
  acts.push(B('gv-detail', 'Chi tiết', 'secondary'));
  if ((mgr || k.giver_id === me) && (st === 1 || st === 2 || st === 3)) acts.push(B('gv-reassign', 'Đổi người', 'secondary'));
  if (k.giver_id === me && k.assignee_id !== me && (st === 1 || st === 2 || st === 3)) acts.push(B('gv-cancel', 'Huỷ việc', 'danger'));
  return html`<article class="pc-task ${st === 4 ? '' : tone(due, now, false)}">
    <div class="pc-top">${ctx === 'my' ? '' : html`<span class="pc-jb">Giao việc riêng</span>`}${k.code ? html`<span class="pc-br">${k.code}</span>` : ''}<span class="pill pc-rs${st}">${st < 0 ? 'Không cần xử lý' : RST[st]}</span>${k.priority === 'gap' ? html`<span class="pill off">GẤP</span>` : ''}${st >= 0 && st < 4 ? dueBadge(due, now) : ''}</div>
    <div class="pc-title">${k.content}</div>
    <div class="pc-sub">${k.src}${dueTxt ? ' · ' + dueTxt : ''}</div>
    ${bar}<div class="pc-who">${roles}</div>
    ${k.last ? html`<div class="pc-last">🕒 ${fd(k.last.at)} · <b>${shortName(k.last.by) || 'Nhân viên'}</b>: ${k.last.note}${k.last.photo ? ' · 📷 có ảnh' : ''}</div>` : ''}
    ${k.ext ? html`<div class="pc-warn">⏳ ${shortName(k.assignee)} xin gia hạn thêm ${k.ext.days} ngày: ${k.ext.reason} — chờ ${shortName(k.giver)} duyệt</div>` : ''}
    ${st >= 0 && st < 4 ? (late ? html`<div class="pc-warn late">⚠ Quá hạn ở bước "${RST[st]}" — ${holder} ${k.ext ? '· đang chờ duyệt gia hạn' : k.trong ? '· chưa có người nhận' : `· chờ Chủ xác nhận phạt ${money(k.fine)}`}</div>` : due && k.fine ? html`<div class="pc-warn">⚠ Quá hạn sẽ bị phạt ${money(k.fine)} / lần (người đang giữ việc)</div>` : '') : ''}
    <div class="pc-act">${acts}</div></article>`;
}

// ---- hộp thoại ----
function modal(inner, wide) {
  const d = dialog(html`<div class="stack pc-dlg">${inner}<div class="alert error pc-err" hidden></div></div>`);
  if (wide) d.style.maxWidth = '640px';
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
  return d;
}
async function run(d, btn, fn) {
  btn.disabled = true; const er = $('.pc-err', d); er.hidden = true;
  try { await fn(); d.close(); } catch (e) { er.textContent = e.message || String(e); er.hidden = false; } finally { btn.disabled = false; }
}
const acts = (label, cls = '') => html`<div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn secondary" data-close>Đóng</button><button type="button" class="btn ${cls}" data-ok>${label}</button></div>`;
const fld = (l, inner) => html`<label class="pc-fld"><span>${l}</span>${inner}</label>`;
const pplOpts = (people, sel, blank) => html`${blank ? html`<option value="">${blank}</option>` : ''}${(people || []).map((p) => html`<option value="${p.id}" ${String(p.id) === String(sel ?? '') ? 'selected' : ''}>${shortName(p.name)} · ${ROLE[p.role] || p.role}</option>`)}`;
const DUES = [[4 / 24, '4 giờ'], [0.5, '12 giờ'], [1, '1 ngày'], [2, '2 ngày'], [3, '3 ngày'], [7, '7 ngày']];
const dueSel = (id, def = 1) => html`<select class="input" id="${id}">${DUES.map(([v, l]) => html`<option value="${v}" ${v === def ? 'selected' : ''}>${l}</option>`)}</select>`;
const vnNow = () => new Date(Date.now() + 7 * 3600e3);
const dueText = (days) => { const d = new Date(vnNow().getTime() + days * 86400e3); return d.toISOString().slice(0, 16).replace('T', ' '); };
const priSel = (id) => html`<select class="input" id="${id}">${Object.entries(PRI).map(([k, l]) => html`<option value="${k}" ${k === 'binh_thuong' ? 'selected' : ''}>${l}</option>`)}</select>`;
const photoIn = (id) => html`<label class="pc-photo">📷 Chụp / chọn ảnh <input type="file" accept="image/*" id="${id}"></label>`;
const giaoFields = (people, me) => html`<div class="pc-grid2">${fld('Người làm', html`<select class="input" id="g-who">${pplOpts(people, '', '— chọn người làm —')}</select>`)}${fld('Người kiểm tra', html`<select class="input" id="g-rv">${pplOpts(people, me, '— chọn người kiểm tra —')}</select>`)}${fld('Hạn làm', dueSel('g-due'))}${fld('Mức độ', priSel('g-pri'))}</div>`;

// Kho ảnh trả lỗi tiếng Anh → câu dễ hiểu
export function anhLoi(error, quyen) { const m = String(error?.message || error); return /row-level security|unauthorized|not authorized|permission/i.test(m) ? quyen : /fetch|network|timeout/i.test(m) ? 'Mạng yếu, chưa gửi được ảnh. Thử lại.' : 'Không gửi được ảnh: ' + m; }

async function upload(taskId, file, prefix = 'cv') {
  const blob = await compressImage(file);
  const path = `${prefix}${taskId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error(anhLoi(error, 'Việc này không còn giao cho bạn (hoặc đã xong) nên không gửi ảnh được. Tải lại trang để xem.'));
  return path;
}

export function gvCreate({ people, branches, me, done }) {
  const d = modal(html`<h2>+ Giao việc riêng</h2><div class="sub">Việc gì cũng giao được: sửa chữa, mua đồ, vệ sinh… Người làm nhận việc, ghi tiến độ, báo xong kèm ảnh; người kiểm tra bấm Đạt mới đóng.</div>
    ${fld('Nội dung việc', html`<textarea class="input" id="g-tt" rows="2" placeholder="vd: Gọi thợ sửa máy lạnh tầng 2"></textarea>`)}
    ${fld('Cơ sở', html`<select class="input" id="g-br"><option value="">Chung (không theo cơ sở)</option>${(branches || []).map((b) => html`<option value="${b.id}">${b.code}</option>`)}</select>`)}
    ${giaoFields(people, me)}
    <div class="pc-note" style="background:var(--info-bg);color:var(--info-ink);border-radius:12px;padding:10px 12px;font-size:13px">Việc này hiện trong nhóm <b>Khác</b> ở trang Việc hôm nay của người làm, người kiểm tra và ô Theo dõi của bạn.</div>${acts('Giao việc')}`, true);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    await rpc('app_gv_create', { p: { content: $('#g-tt', d).value, branch_id: $('#g-br', d).value || null, assignee_id: $('#g-who', d).value || null, reviewer_id: $('#g-rv', d).value || null, due: dueText(+$('#g-due', d).value), priority: $('#g-pri', d).value } });
    done('Đã giao việc — người làm đã được báo');
  }));
}

export function gvClassify(k, { people, me, done }) {
  const d = modal(html`<h2>Phân loại / giao</h2><div class="pc-fake"><b>${k.content}</b><br><span class="sub">${k.src}</span></div>
    <div class="pc-grid3">${[['giao', 'Giao người khác'], ['tu', 'Tự làm'], ['bo', 'Không cần xử lý']].map(([v, l], i) => html`<label class="pc-ck"><input type="radio" name="g-mode" value="${v}" ${i === 0 ? 'checked' : ''}> ${l}</label>`)}</div>
    <div id="g-giao">${giaoFields(people, me)}</div>
    <div id="g-bo" hidden>${fld('Lý do không cần xử lý (bắt buộc)', html`<input class="input" id="g-why" placeholder="vd: ca sau đã làm xong, chỉ là ghi chú">`)}</div>
    ${acts('Lưu')}`, true);
  const sync = () => { const m = $('input[name=g-mode]:checked', d).value; $('#g-bo', d).hidden = m !== 'bo'; $('#g-giao', d).hidden = m === 'bo'; $('#g-who', d).closest('.pc-fld').hidden = m === 'tu'; if (m === 'tu' && $('#g-rv', d).value === String(me)) $('#g-rv', d).value = ''; };
  $$('input[name=g-mode]', d).forEach((r) => r.addEventListener('change', sync));
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    const m = $('input[name=g-mode]:checked', d).value;
    await rpc('app_gv_classify', { p_task: k.id, p: { mode: m, assignee_id: m === 'tu' ? me : ($('#g-who', d).value || null), reviewer_id: $('#g-rv', d).value || null, due: dueText(+$('#g-due', d).value), priority: $('#g-pri', d).value, reason: $('#g-why', d).value } });
    done(m === 'bo' ? 'Đã đóng — không cần xử lý' : m === 'tu' ? 'Đã nhận tự làm' : 'Đã giao — người làm đã được báo');
  }));
}

export function gvProgress(k, { done }) {
  const d = modal(html`<h2>Ghi tiến độ</h2><div class="sub">${k.content}</div>${fld('Đã làm tới đâu', html`<textarea class="input" id="g-tx" rows="3" placeholder="vd: đã gọi thợ, hẹn 15h mai"></textarea>`)}${photoIn('g-ph')}<div class="sub">Ảnh không bắt buộc. Người giao và người kiểm tra xem được.</div>${acts('Lưu tiến độ')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    const f = $('#g-ph', d).files[0]; if (!$('#g-tx', d).value.trim()) throw new Error('Ghi vài chữ về tiến độ.');
    const path = f ? await upload(k.id, f) : null;
    await rpc('app_gv_progress', { p_task: k.id, p_note: $('#g-tx', d).value, p_photo: path }); done('Đã ghi tiến độ');
  }));
}

export function gvExt(k, { done }) {
  const d = modal(html`<h2>Xin gia hạn</h2><div class="sub">Hạn hiện tại: ${fdw(k.due)} · ${shortName(k.giver)} sẽ duyệt</div>${fld('Xin thêm', dueSel('g-xd'))}${fld('Lý do (bắt buộc)', html`<input class="input" id="g-xw" placeholder="vd: thợ hẹn sang thứ Hai">`)}${acts('Gửi xin gia hạn')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => { await rpc('app_gv_ext', { p_task: k.id, p_days: +$('#g-xd', d).value, p_reason: $('#g-xw', d).value }); done('Đã gửi xin gia hạn'); }));
}

export function gvSubmit(k, { done }) {
  const d = modal(html`<h2>Báo xong</h2><div class="sub">${k.content}</div>${fld('Kết quả (bắt buộc)', html`<textarea class="input" id="g-rs" rows="3" placeholder="vd: thợ đã thay tụ, máy chạy êm"></textarea>`)}${photoIn('g-dp')}<div><b>Bắt buộc có ảnh</b> kết quả. Sau đó ${shortName(k.reviewer)} kiểm tra.</div>${acts('Báo xong', 'solid')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    if (!$('#g-rs', d).value.trim()) throw new Error('Ghi kết quả.');
    const f = $('#g-dp', d).files[0]; if (!f) throw new Error('Chưa có ảnh kết quả.');
    const path = await upload(k.id, f);
    await rpc('app_gv_submit', { p_task: k.id, p_result: $('#g-rs', d).value, p_photo: path }); done('Đã báo xong — chờ kiểm tra');
  }));
}

export function gvRedo(k, { done }) {
  const d = modal(html`<h2>Làm lại</h2><div class="sub">${k.content} · kết quả: ${k.result || ''}</div>${fld('Lý do (bắt buộc)', html`<input class="input" id="g-rw" placeholder="vd: vẫn còn rò nước">`)}${fld('Hạn làm lại', dueSel('g-rd'))}${acts('Trả về làm lại', 'danger')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => { await rpc('app_gv_review', { p_task: k.id, p_ok: false, p_note: $('#g-rw', d).value, p_days: +$('#g-rd', d).value }); done('Đã trả về làm lại'); }));
}

export function gvCancel(k, { done }) {
  const d = modal(html`<h2>Huỷ việc</h2><div class="sub">${k.content} · người làm: ${shortName(k.assignee)}</div>${fld('Lý do huỷ (bắt buộc)', html`<input class="input" id="g-cw" maxlength="200" placeholder="vd: giao nhầm người">`)}<div class="sub">Người làm và người kiểm tra được báo. Việc huỷ rồi không mở lại được.</div>${acts('Huỷ việc', 'danger')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => { if (!$('#g-cw', d).value.trim()) throw new Error('Ghi lý do huỷ việc.'); await rpc('app_gv_cancel', { p_task: k.id, p_reason: $('#g-cw', d).value }); done('Đã huỷ việc — người làm đã được báo'); }));
}

// hạn mới: hiện khi việc đã quá hạn VÀ có người nhận mới (máy chủ cũng chặn)
const hanFld = html`<div data-han hidden>${fld('Hạn mới (bắt buộc — việc đã quá hạn)', html`<input class="input" type="datetime-local" id="g-han">`)}<div class="sub">Người mới nhận chỉ bị tính quá hạn theo hạn mới này.</div></div>`;
const hanCheck = (d) => { if ($('[data-han]', d).hidden) return null; const v = hanMoi($('#g-han', d).value); if (!v) throw new Error('Việc đã quá hạn — chọn hạn mới cho người nhận.'); if (v <= dueText(0)) throw new Error('Chọn hạn mới sau thời điểm hiện tại.'); return v; };
export function gvReassign(k, { people, done }) {
  const st = rstate(k), due = gvDue(k), late = due && due.slice(0, 16) < dueText(0);
  const d = modal(html`<h2>Đổi người</h2><div class="sub">${k.content}</div><div class="pc-grid2">${fld('Người làm', html`<select class="input" id="g-who">${pplOpts(people, k.assignee_id, (people || []).some((p) => p.id === k.assignee_id) ? '' : `${shortName(k.assignee) || ''} (đã ngừng làm) — chọn người khác`)}</select>`)}${fld('Người kiểm tra', html`<select class="input" id="g-rv">${pplOpts(people, k.reviewer_id, (people || []).some((p) => p.id === k.reviewer_id) ? '' : `${shortName(k.reviewer) || ''} (đã ngừng làm) — chọn người khác`)}</select>`)}</div>${hanFld}${acts('Lưu')}`);
  const sync = () => { const w = +$('#g-who', d).value, r = +$('#g-rv', d).value; $('[data-han]', d).hidden = !(late && (st === 3 ? r && r !== k.reviewer_id : w && w !== k.assignee_id)); };
  d.addEventListener('change', sync);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    const han = hanCheck(d);
    await rpc('app_gv_reassign', { p_task: k.id, p_assignee: +$('#g-who', d).value || null, p_reviewer: +$('#g-rv', d).value || null, ...(han ? { p_due: han } : {}) }); done('Đã đổi người');
  }));
}

export async function gvDetail(id) {
  const k = await rpc('app_gv_detail', { p_task: id }); const st = rstate(k);
  const d = modal(html`<h2>${k.content}</h2>
    <div>${k.code ? html`<span class="pc-br">${k.code}</span> ` : ''}<span class="pill pc-rs${st}">${st < 0 ? 'Không cần xử lý' : RST[st]}</span> · ${k.src}</div>
    ${k.giver ? html`<div class="sub">Giao: <b>${shortName(k.giver)}</b> · Làm: <b>${shortName(k.assignee)}</b> · Kiểm tra: <b>${shortName(k.reviewer)}</b> · Mức độ: ${PRI[k.priority] || ''}</div>` : ''}
    <b>Dòng thời gian</b>
    <div class="pc-tl">${(k.events || []).map((e) => html`<div class="pc-tli"><span class="pc-tld"></span><div><div class="sub">${fdw(e.at)} · <b>${shortName(e.by) || 'Nhân viên'}</b></div><div>${e.note}</div>${e.photo ? html`<a target="_blank" rel="noopener" data-photo="${e.photo}"><img class="pc-img" alt="Ảnh" data-photo="${e.photo}"></a>` : ''}</div></div>`)}</div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn secondary" data-close>Đóng</button></div>`, true);
  const els = $$('img[data-photo]', d);
  if (els.length) {
    const { data } = await sb.storage.from(BUCKET).createSignedUrls(els.map((x) => x.dataset.photo), 3600);
    (data || []).forEach((u, i) => { if (u.signedUrl) { els[i].src = u.signedUrl; els[i].closest('a').href = u.signedUrl; } });
  }
}

// ---- bước 123: báo xong kèm ảnh, làm lại, xem ảnh ----
const REDO_H = [[4, '4 giờ'], [12, '12 giờ'], [24, '1 ngày'], [48, '2 ngày'], [72, '3 ngày']];
export function pcReportDone(t, { done }) {
  const d = modal(html`<h2>Báo xong</h2><div class="sub">${t.title}</div>
    ${fld('Ghi chú (không bắt buộc)', html`<textarea class="input" id="pc-nt" rows="2" placeholder="vd: đã ngâm và lau, máy chạy bình thường"></textarea>`)}
    <label class="pc-photo">📷 Chụp / chọn ảnh${t.need_photo ? html` <b class="red">(bắt buộc)</b>` : ''} <input type="file" accept="image/*" multiple id="pc-ph"></label>
    <div class="sub" id="pc-phn">${t.need_check ? 'Sau khi báo xong, người kiểm tra xem ảnh rồi bấm Đạt hoặc Làm lại.' : 'Báo xong là việc đóng.'}</div>${acts('Báo xong')}`);
  $('#pc-ph', d).addEventListener('change', (e) => { const n = e.target.files.length; $('#pc-phn', d).textContent = n ? `Đã chọn ${n} ảnh` : ''; });
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    const files = [...$('#pc-ph', d).files];
    if (t.need_photo && !files.length) throw new Error('Cần ít nhất 1 ảnh mới báo xong được.');
    const paths = [];
    for (const f of files) paths.push(await upload(t.id, f, 'pc'));
    await rpc('app_pc_report_done', { p_task: t.id, p_note: $('#pc-nt', d).value, p_photos: paths });
    done(t.need_check ? 'Đã báo xong — chờ kiểm tra' : 'Đã báo xong');
  }));
}
export function pcRedo(t, { done }) {
  const d = modal(html`<h2>Làm lại</h2><div class="sub">${t.title}</div>${fld('Lý do (bắt buộc)', html`<input class="input" id="pc-rw" placeholder="vd: group head còn bám cặn">`)}
    ${fld('Hạn làm lại', html`<select class="input" id="pc-rh">${REDO_H.map(([v, l]) => html`<option value="${v}" ${v === 24 ? 'selected' : ''}>${l}</option>`)}</select>`)}${acts('Trả về làm lại', 'danger')}`);
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    if (!$('#pc-rw', d).value.trim()) throw new Error('Ghi lý do làm lại.');
    await rpc('app_pc_check', { p_task: t.id, p_ok: false, p_note: $('#pc-rw', d).value, p_hours: +$('#pc-rh', d).value }); done('Đã trả về làm lại');
  }));
}
export async function pcPhotos(t) {
  const w = (t.steps || []).filter((x) => !x.check && x.done_at).slice(-1)[0] || {};
  const d = modal(html`<h2>Ảnh báo xong</h2><div class="sub">${t.title} · ${shortName(w.done_by) || ''} ${fd(w.done_at)}${w.note ? ' · ' + w.note : ''}</div>
    <div class="pc-thumbs">${(w.photos || []).map((p) => html`<a target="_blank" rel="noopener"><img class="pc-img" alt="Ảnh" data-photo="${p}"></a>`)}</div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn secondary" data-close>Đóng</button></div>`, true);
  const els = $$('img[data-photo]', d);
  if (els.length) {
    const { data } = await sb.storage.from(BUCKET).createSignedUrls(els.map((x) => x.dataset.photo), 3600);
    (data || []).forEach((u, i) => { if (u.signedUrl) { els[i].src = u.signedUrl; els[i].closest('a').href = u.signedUrl; } });
  }
}

export function pcReassign(t, { people, done }) {
  const s = curStep(t), due = pcDue(t), late = due && due.slice(0, 16) < dueText(0);
  const d = modal(html`<h2>${s?.accounts?.length ? 'Đổi người' : 'Giao người'}: ${jobName(t.job)}${t.code ? ' · ' + t.code : ''}</h2><div class="sub">${t.title} · bước "${s?.name}". Chỉ đổi cho việc này — muốn đổi cho việc sau thì sửa Bảng phân công. Chọn 2 người = ai làm trước cũng được.</div>
    <div class="pc-grid2">${(people || []).map((p) => html`<label class="pc-ck"><input type="checkbox" value="${p.id}" ${(s?.accounts || []).includes(p.id) ? 'checked' : ''}> ${shortName(p.name)} <span class="sub">${ROLE[p.role] || ''}</span></label>`)}</div>${hanFld}${acts('Lưu')}`, true);
  d.addEventListener('change', () => { $('[data-han]', d).hidden = !(late && $$('.pc-grid2 input:checked', d).some((i) => !(s?.accounts || []).includes(+i.value))); });
  $('[data-ok]', d).addEventListener('click', (e) => run(d, e.target, async () => {
    const han = hanCheck(d);
    await rpc('app_pc_reassign', { p_task: t.id, p_accounts: $$('.pc-grid2 input:checked', d).map((i) => +i.value), ...(han ? { p_due: han } : {}) }); done('Đã giao — người làm đã được báo');
  }));
}

// Gắn hành động chung (thẻ việc + Giao việc riêng) — reload(message) tải lại dữ liệu
export function bindActions(root, ctx) {
  root.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-a]'); if (!el) return;
    const a = el.dataset.a, id = +el.dataset.id; const D = ctx.data();
    const k = (D.gv || []).concat(D.watch || []).find((x) => x.id === id), t = (D.tasks || []).find((x) => x.id === id);
    const opt = { people: D.people, branches: D.branches, me: D.me, done: ctx.reload };
    const quick = async (fn, msg) => { el.disabled = true; try { await fn(); await ctx.reload(msg); } catch (e) { alert(e.message || e); el.disabled = false; } };
    if (a === 'gv-new') gvCreate(opt);
    else if (a === 'gv-cls') gvClassify(k, opt);
    else if (a === 'gv-accept') quick(() => rpc('app_gv_accept', { p_task: id }), 'Đã nhận việc');
    else if (a === 'gv-prog') gvProgress(k, opt);
    else if (a === 'gv-ext') gvExt(k, opt);
    else if (a === 'gv-extok') quick(() => rpc('app_gv_ext_decide', { p_task: id, p_ok: true }), 'Đã đồng ý gia hạn');
    else if (a === 'gv-extno') quick(() => rpc('app_gv_ext_decide', { p_task: id, p_ok: false }), 'Đã từ chối gia hạn');
    else if (a === 'gv-done') gvSubmit(k, opt);
    else if (a === 'gv-ok') { if (confirm('Xác nhận việc ĐẠT và đóng việc?')) quick(() => rpc('app_gv_review', { p_task: id, p_ok: true, p_note: null, p_days: null }), 'Đạt — việc đã hoàn thành'); }
    else if (a === 'gv-redo') gvRedo(k, opt);
    else if (a === 'gv-detail') gvDetail(id).catch((e) => alert(e.message || e));
    else if (a === 'gv-reassign') gvReassign(k, opt);
    else if (a === 'gv-cancel') gvCancel(k, opt);
    else if (a === 'pc-reassign') pcReassign(t, opt);
    else if (a === 'pc-done') pcReportDone(t, opt);
    else if (a === 'pc-ok') quick(() => rpc('app_pc_check', { p_task: id, p_ok: true, p_note: null, p_hours: null }), 'Đã Đạt — việc đã hoàn thành');
    else if (a === 'pc-redo') pcRedo(t, opt);
    else if (a === 'pc-photos') pcPhotos(t).catch((e) => alert(e.message || e));
    else if (a === 'pc-step') { if (confirm('Xác nhận xong bước này?')) quick(() => rpc('app_pc_step_done', { p_task: id }), 'Đã xong bước'); }
  });
}

export const toast = (msg) => {
  let el = document.getElementById('pc-toast');
  if (!el) { el = document.createElement('div'); el.id = 'pc-toast'; el.className = 'pc-toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3500);
};

export const STYLE = raw(`<style>
.pc-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
.pc-stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.pc-stat span{font-size:13px;color:var(--muted)}.pc-stat strong{display:block;font-size:24px}
.pc-stat.late strong{color:var(--off-line)}.pc-stat.soon strong{color:#b45309}
.pc-sec{font-size:13px;font-weight:700;color:var(--ink-2);margin:18px 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;text-transform:uppercase;letter-spacing:.4px}
.pc-cat{border-bottom:2px solid var(--line);padding-bottom:6px;text-transform:none;font-size:16px;color:var(--ink);letter-spacing:0}
.pc-cat small{font-weight:400;color:var(--muted);font-size:12px}
.pc-ic.tu{background:#5b4a1e!important}.pc-thumbs{display:flex;gap:8px;flex-wrap:wrap}.pc-thumbs .pc-img{max-width:160px;max-height:160px;border-radius:10px}
.pc-ic{width:10px;height:10px;border-radius:3px;background:var(--primary);display:inline-block}.pc-ic.hang{background:#3f5a36}.pc-ic.kt{background:#6b3d63}.pc-ic.rieng{background:#6f8fae}.pc-ic.debt{background:#f59e0b}
.pc-cnt{background:var(--line-strong);color:var(--ink);border-radius:999px;font-size:11px;padding:1px 7px;font-weight:700}.pc-cnt.red{background:var(--off-line);color:#fff}
.pc-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.pc-task{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--sage-bg,#e6ecdc);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:7px;min-width:0}
.pc-task.late{border-left-color:var(--off-line);background:#fffaf9}.pc-task.soon{border-left-color:#f59e0b}.pc-task.none{border-left-color:#6f8fae}.pc-task.free{border-left-color:var(--line-strong);border-style:dashed}
.pc-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.pc-jb{font-size:12px;font-weight:700;color:var(--primary);background:var(--caramel-soft,#f6ead9);border-radius:6px;padding:2px 8px}
.pc-br{font-size:12px;font-weight:700;background:#e6ecdc;color:#3f5a36;border-radius:6px;padding:2px 8px}
.pc-due{margin-left:auto;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap}
.pc-due.late{background:var(--off-bg);color:var(--off-ink)}.pc-due.soon{background:var(--warn-bg);color:var(--warn-ink)}.pc-due.ok{background:var(--ok-bg);color:var(--ok-ink)}.pc-due.none{background:#e3eaf1;color:#2d4a66}
.pc-title{font-weight:700;font-size:15px;overflow-wrap:anywhere}.pc-sub{font-size:13px;color:var(--muted)}
.pc-steps{display:flex;flex-wrap:wrap;gap:4px;font-size:12px}
.pc-st{border:1px solid var(--line-strong);border-radius:999px;padding:2px 9px;color:var(--muted)}.pc-st.on{border-color:var(--primary);color:var(--primary);font-weight:700;background:var(--caramel-soft,#f6ead9)}.pc-st.ok{border-color:var(--ok-line);color:var(--ok-ink);background:var(--ok-bg)}
.pc-items{margin:0;padding:0;list-style:none;border:1px solid var(--line-soft);border-radius:10px;font-size:13px}
.pc-items li{display:flex;justify-content:space-between;gap:8px;padding:6px 10px;border-top:1px solid var(--line-soft)}.pc-items li:first-child{border-top:0}
.pc-items .md{font-size:12px;white-space:nowrap;font-weight:600}.md.late{color:var(--off-line)}.md.ok{color:var(--ok-ink)}
.pc-who{font-size:13px;color:var(--ink-2)}.red{color:var(--off-line)}
.pc-warn{font-size:12px;color:var(--warn-ink);background:var(--warn-bg);border-radius:8px;padding:5px 9px}.pc-warn.late{color:var(--off-ink);background:var(--off-bg);font-weight:600}
.pc-last{font-size:12px;color:var(--ink-2);background:var(--subtle);border-radius:8px;padding:6px 9px}
.pc-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}
.pill.pc-rs0{background:var(--off-bg);color:var(--off-ink)}.pill.pc-rs1{background:var(--warn-bg);color:var(--warn-ink)}.pill.pc-rs2{background:#e3eaf1;color:#2d4a66}.pill.pc-rs3{background:#efe5ee;color:#6b3d63}.pill.pc-rs4{background:var(--ok-bg);color:var(--ok-ink)}.pill.pc-rs-1{background:var(--line-soft);color:var(--muted)}
.pc-debt{background:#fff8e6;border:1px solid #f3d27a;border-left:5px solid #f59e0b;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.pc-debt .amt{font-weight:700;font-size:17px;color:var(--warn-ink)}.pc-debt .grow{flex:1;min-width:160px}
.pc-debtg{background:#fff8e6;border:1px solid #f3d27a;border-left:5px solid #f59e0b;border-radius:14px}
.pc-debtg>summary{display:flex;gap:8px 10px;align-items:center;flex-wrap:wrap;padding:12px 14px;cursor:pointer;list-style:none;text-transform:none;letter-spacing:0;font-weight:400;min-height:44px}
.pc-debtg>summary::-webkit-details-marker{display:none}.pc-debtg .grow{flex:1;min-width:150px}.pc-debtg .pc-sub{display:block;text-transform:none;letter-spacing:0;font-weight:400}.pc-debtg{align-self:start}
.pc-debtg .amt{font-weight:700;font-size:17px;color:var(--warn-ink);white-space:nowrap}.pc-debtg .btn{width:auto;flex:none}
.pc-debt1{display:flex;gap:10px;align-items:center;padding:8px 14px;border-top:1px solid #f3d27a}.pc-debt1 .grow{min-width:0;overflow-wrap:anywhere}.pc-debt1 .amt1{font-weight:600;white-space:nowrap}
.pc-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
.pc-chip{border:1px solid var(--line-strong);background:var(--card);border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer;color:var(--ink)}
.pc-chip.on{background:var(--navy,#2f3d31);color:#fff;border-color:var(--navy,#2f3d31)}.pc-chip.on .pc-cnt{background:#fff;color:var(--ink)}
.pc-info{background:#e3eaf1;color:#2d4a66;border:1px solid #c3d1de;border-radius:12px;padding:10px 14px;font-size:13px}
.pc-done{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-top:1px solid var(--line-soft);font-size:13px}.pc-done:first-child{border-top:0}
.pc-tiles{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:12px}
.pc-tile{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-align:left;cursor:pointer;color:var(--ink)}
.pc-tile span{font-size:12px;color:var(--muted)}.pc-tile strong{display:block;font-size:20px}.pc-tile.on{border-color:var(--primary);background:var(--caramel-soft,#f6ead9)}
.pc-tbl{width:100%;border-collapse:collapse}.pc-tbl th,.pc-tbl td{padding:8px 10px;border-top:1px solid var(--line-soft);text-align:left;font-size:14px}.pc-tbl th{font-size:12px;color:var(--muted);border-top:0}.pc-tbl .n{text-align:right}
.pc-dlg{gap:12px}.pc-fld{display:flex;flex-direction:column;gap:4px;font-size:13px}.pc-fld>span{color:var(--muted)}
.pc-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pc-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.pc-ck{display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;cursor:pointer;font-size:14px}
.pc-fake{border:2px dashed var(--caramel-line,#e8cfb0);border-radius:12px;padding:10px 12px;background:var(--subtle)}
.pc-photo{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border:1px dashed var(--caramel-line,#e8cfb0);border-radius:10px;padding:8px 12px;font-size:13px;background:var(--subtle)}.pc-photo input{max-width:100%;font-size:12px}
.pc-tl{display:flex;flex-direction:column;border-left:2px solid var(--line);margin-left:6px}.pc-tli{display:flex;gap:10px;padding:6px 0 10px;font-size:14px}
.pc-tld{width:12px;height:12px;border-radius:50%;background:var(--primary);margin-left:-7px;margin-top:4px;flex-shrink:0}.pc-img{max-width:220px;max-height:160px;border-radius:8px;margin-top:6px;display:block}
.pc-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--navy,#2f3d31);color:#fff;padding:11px 18px;border-radius:12px;font-size:14px;z-index:60;max-width:calc(100% - 32px);opacity:0;transition:opacity .2s;pointer-events:none}.pc-toast.show{opacity:1}
@media (max-width:760px){.pc-stats{grid-template-columns:repeat(2,1fr)}.pc-list{grid-template-columns:1fr}.pc-tiles{grid-template-columns:repeat(2,1fr)}.pc-grid2{grid-template-columns:1fr}}
</style>`);
export { str };
