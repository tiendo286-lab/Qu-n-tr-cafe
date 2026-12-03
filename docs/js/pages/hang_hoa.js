// Hàng hoá một trang (anh Tiến duyệt mẫu 30/11/2026 — tai_lieu/superpowers/specs/2026-11-30-hang-hoa-mot-trang-design.md):
//  * Thẻ Nhận hàng: mọi lần nhận xếp THEO NGÀY, có / không hoá đơn nằm chung; lọc Tất cả · Việc của tôi · Còn hàng lệch.
//    Hàng lệch gộp trong lần nhận gốc: thiếu (chờ kho giao bù) · thừa (phiếu con tách ở tệp 211 — chờ hoá đơn kho xuất thêm).
//  * Trang một lần nhận (?id=): thanh bước, hoá đơn kho (tệp gốc + đơn giá — nhân viên không thấy giá), món, ảnh, hàng lệch, lịch sử.
//    Thao tác chi tiết vẫn ở các màn đã có: chụp ảnh nhận hàng (?nhan=), quản lý đối soát theo ảnh (?ds=), phiếu xuất (tải / ghép), giao bù.
//  * Thẻ Tổng báo cáo: đếm theo bước + tiền hàng trong khoảng ngày.
//  Nhân viên (chỉ quyền Chốt ca): hàng chưa nhận · đã nhận chờ đối soát · đã đối soát 7 ngày (tệp 230, chỉ xem, không giá) + kho còn nợ; không có trang chi tiết / báo cáo.
import { catalog, vnToday } from '../data.js?v=2026.12.03.11';
import { rpc } from '../sb.js?v=2026.12.03.11';
import { dmy, vnd } from '../tien.js?v=2026.12.03.11';
import { $, $$, flash, html, norm, showSaved } from '../ui.js?v=2026.12.03.11';
import { render as rerender } from '../app.js?v=2026.12.03.11';
import { fileLinks, photoThumbs, signLinks } from './ke_toan_hoa_don.js?v=2026.12.03.11';
import { KINDS, LOC_CSS, PRESETS, locBar, locQuery, locRemember, locTooLong, wireLoc } from '../loc_ngay.js?v=2026.12.03.11';
import { historyBox, wireHistory } from '../hang_lich_su.js?v=2026.12.03.11';
import { branchesFor, numOf, q3, qs } from './giao_hang.js?v=2026.12.03.11';
import { PHIEU, planInfo } from './hang_hoa_phieu.js?v=2026.12.03.11';
import { csKhac } from '../hh_cs.js?v=2026.12.03.11';

export const perm = ['chot_ca', 'doi_soat', 'ke_toan'];
const HH = '#/hang-hoa';
const NHAN = '#/hang-hoa/nhan'; const DS = '#/hang-hoa/doi-soat'; const PX = '#/hang-hoa/phieu-xuat'; const KS = '#/hang-hoa/kiem-soat'; const GB = '#/hang-hoa/giao-bu';

// ---------------------------------------------------------------- các bước của một lần nhận
// khd = lần nhận không có hoá đơn lúc nhận (chưa ghép, hoặc đã ghép sau — matched_at)
export const khd = (d) => !d.doc_no || !!d.matched_at;
// nhan → soat (quản lý) → ghep / ks (kế toán) → xong. kt_at: kế toán đối soát xong (đợt 2); phiếu con hàng thừa xong khi đã ghép hoá đơn.
export function stepOf(d) {
  if (d.state === 'dang_chuyen') return 'nhan';
  if (d.split_from) return d.doc_no ? 'xong' : 'ghep';
  if (!d.recon_at) return 'soat';
  if (!d.doc_no) return 'ghep';
  if (!d.kt_at) return khd(d) ? 'ghep' : 'ks';
  return 'xong';
}
export const STEP_TXT = { nhan: 'Chờ nhân viên nhận', soat: 'Chờ quản lý đối soát', ghep: 'Chờ kế toán ghép hoá đơn và đối soát', ks: 'Chờ kế toán đối soát', xong: 'Xong' };
// tệp 271: kiểu lần nhận + phần mang trước
export const kindTxt = (d) => (d.plan_at ? 'Phiếu giao không hoá đơn' : khd(d) ? 'Không có hoá đơn lúc nhận' : 'Có hoá đơn');
export const truocTxt = (d) => (d.state !== 'dang_chuyen' || !d.truoc_at ? '' : d.truoc_recv_at ? 'Đã nhận phần mang trước · chờ bên giao mang phần còn lại'
  : `Mang trước ${(d.lines || []).filter((l) => Number(l.qty_truoc) > 0).length} món · chờ nhân viên nhận phần mang trước`);
export function stepBar(d) {
  const st = stepOf(d);
  const o = d.plan_at ? ['tao', 'nhan', 'soat', 'ghep'] : khd(d) ? ['nhan', 'soat', 'ghep'] : ['tai', 'nhan', 'soat', 'ks'];   // tệp 271: phiếu giao tạo trước — 4 bước
  const lab = d.plan_at ? ['① Phiếu giao (quản lý tạo)', '② Nhận hàng', '③ Quản lý đối soát', '④ Kế toán ghép hoá đơn và đối soát']
    : khd(d) ? ['① Nhận hàng', '② Quản lý đối soát', '③ Kế toán ghép hoá đơn và đối soát'] : ['① Hoá đơn kho', '② Nhận hàng', '③ Quản lý đối soát', '④ Kế toán đối soát'];
  const k = st === 'xong' ? o.length : o.indexOf(st);
  return html`<div class="hh-steps" style="grid-template-columns:repeat(${o.length},minmax(0,1fr))">${lab.map((l, i) => html`<div class="${i < k ? 'done' : i === k ? 'now' : ''}">${l}</div>`)}</div>`;
}

// ---------------------------------------------------------------- hàng lệch của một lần nhận (gộp chung thiếu + thừa)
// fus: món chờ của lần nhận VÀ của phiếu con hàng thừa (Kiểm soát; phiếu con ghép hoá đơn lệch số thì món lệch nằm ở phiếu con) · kid: phiếu con hàng thừa (tệp 211) · bu: số món giao bù chờ quản lý xác nhận
export function lechOf(d, fus, kid, bu) {
  const out = [];
  fus.filter((f) => f.status !== 'huy').forEach((f) => {
    if (f.kind === 'bu') {
      const got = Number(f.bu_got || 0); const left = Number(f.qty) - got;
      out.push({ k: 'thieu', name: f.name, unit: f.unit, qty: f.qty, price: f.price, open: f.status === 'cho',
        txt: f.status === 'cho' ? (got > 0 ? `kho đã bù ${q3(got)}, còn nợ ${q3(left)}` : 'kho chưa giao bù') : f.how === 'nhan_bu' ? 'đã nhận bù đủ' : 'kế toán đã xử lý' });
    } else out.push({ k: 'thua', name: f.name, unit: f.unit, qty: f.qty, price: f.price, open: f.status === 'cho', txt: f.status === 'cho' ? 'chờ hoá đơn bổ sung' : `đã có hoá đơn bổ sung${f.resolved_ref ? ' ' + f.resolved_ref : ''}` });
  });
  // phiếu con chưa ghép chưa có giá → tạm lấy đơn giá của món đó trên hoá đơn gốc
  const px = (l) => l.price ?? ((d.lines || []).find((p) => (l.code && p.code === l.code) || p.name === l.name) || {}).price;
  // số thừa = số thực có của phiếu con (không lấy số trên hoá đơn ghép — lệch thì món lệch của phiếu con nằm ở fus); dòng chỉ có trên hoá đơn (số 0) không phải hàng thừa
  if (kid) (kid.lines || []).filter((l) => Number(l.qty ?? 0) > 0).forEach((l) => out.push({ k: 'thua', name: l.name, unit: l.unit, qty: l.qty, price: px(l), open: !kid.doc_no, kid: kid.id,
    txt: kid.doc_no ? `đã ghép hoá đơn ${kid.doc_no}${l.qty_invoice != null && Number(l.qty_invoice) !== Number(l.qty) ? ` (hoá đơn ghi ${q3(l.qty_invoice)})` : ''}` : 'chờ hoá đơn kho xuất thêm' }));
  if (bu) out.push({ k: 'bu', name: `${bu} món giao bù`, open: true, txt: 'nhân viên đã nhận bù, chờ quản lý xác nhận' });
  return out;
}
const lkLabel = { thieu: 'Thiếu', thua: 'Thừa', bu: 'Giao bù' };
function lechBox(items, money) {
  if (!items.length) return '';
  return html`<div class="hh-lk"><b>Hàng lệch của lần nhận này</b>${items.map((x) => html`<div class="hh-lk-r"><span class="pill ${!x.open ? 'ok' : x.k === 'thieu' ? 'off' : 'warn'}">${lkLabel[x.k]}</span>
    <span>${x.name}${x.qty != null ? ` ${q3(x.qty)}${x.unit ? ' ' + x.unit : ''}` : ''} — ${x.txt}${money && x.price && x.qty != null ? html` <span class="st-meta">(≈ ${vnd(Math.round(Number(x.price) * Number(x.qty)))})</span>` : ''}</span></div>`)}</div>`;
}

// ---------------------------------------------------------------- TRANG
export async function render({ params, can }) {
  const staff = !can('doi_soat') && !can('ke_toan');
  if (staff) return staffPage(params, can);
  if (params.id) return detailPage(Number(params.id), can);
  if (params.tab === 'chot') return chotPage(params, can);   // tệp 225
  return params.tab === 'bc' ? listPage(params, can, 'bc') : listPage(params, can, 'nhan');
}

const tabsNav = (tab, q) => html`<nav class="tabs-nav hh-tabs" aria-label="Hàng hoá"><a class="${tab === 'nhan' ? 'on' : ''}" href="${q({ tab: '' })}">Nhận hàng</a><a class="${tab === 'bc' ? 'on' : ''}" href="${q({ tab: 'bc' })}">Tổng báo cáo</a><a class="${tab === 'chot' ? 'on' : ''}" href="${qs(HH, { tab: 'chot' })}">Chốt tháng</a></nav>`;
const dayOf = (d) => (d.received_at ? String(d.received_at).slice(0, 10) : '') || d.work_date || '';

// ---------------------------------------------------------------- quản lý / kế toán / chủ: Nhận hàng + Tổng báo cáo
let LOC_MO = false;   // điện thoại: bộ lọc ngày đang mở hay thu gọn (nhớ trong lúc mở web)
async function listPage(params, can, tab) {
  const today = vnToday();
  const KS_ = tab === 'bc' ? ['giao', 'nhan'] : ['giao', 'nhan', 'ds'];   // Ngày đối soát: chuyển từ danh sách đối soát cũ (anh Tiến 30/11)
  const L = locRemember('hh', { params, kinds: ['giao', 'nhan', 'ds'], kindsShown: KS_, today });
  const cat = await catalog().catch(() => ({ activeBranches: [] }));
  const brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code }));
  const br = brs.some((b) => String(b.id) === String(params.cn)) ? Number(params.cn) : null;   // null = tất cả cơ sở
  const xem = ['toi', 'lech', 'cho', 'nhan', 'ds'].includes(params.xem) ? params.xem : '';
  const q = (o) => qs(HH, { cn: br ?? '', tab: tab === 'bc' ? 'bc' : '', xem, ...locQuery(L), ...o });
  const head = html`<div class="page-head"><div><h1>Nhận hàng hoá</h1><div class="sub">Mọi lần nhận hàng kho tổng xếp theo ngày. Hàng thiếu, hàng thừa nằm ngay trong lần nhận của nó.</div></div></div>`;
  if (L.tooLong) return { title: 'Nhận hàng hoá', html: html`${HH_CSS}${LOC_CSS}<div class="hh-wrap">${head}${tabsNav(tab, q)}${locTooLong(L, KS_, (o) => q(locQuery(o)))}</div>`,
    mount() { wireLoc($('.hh-wrap'), L, (o) => q(locQuery(o))); } };
  const [G, D, C, B, KT, LO, KHAC] = await Promise.all([
    rpc('app_gh_inbox', { p_branch: null }).catch(() => ({ rows: [] })),
    rpc('app_nh_list', { p_month: null, p_branch: br, p_from: L.from, p_to: L.to, p_kind: L.kind }),
    rpc('app_gh_control', { p_branch: br, p_month: L.to.slice(0, 7), p_from: L.from, p_to: L.to, p_kind: L.kind }).catch(() => ({ open: [], done: [] })),
    can('doi_soat') ? rpc('app_gh_bu_pending').catch(() => []) : Promise.resolve([]),
    can('ke_toan') ? rpc('app_gh_kt_todo', { p_branch: br }).catch(() => []) : Promise.resolve([]),   // tệp 223: chờ kế toán đối soát (mọi ngày)
    tab === 'nhan' ? rpc('app_gh_lech_open', { p_branch: br }).catch(() => null) : Promise.resolve([]),   // tệp 234: còn hàng lệch (mọi ngày) — cho nút Còn hàng lệch
    csKhac(),   // 03/12: quản lý cơ sở — cơ sở không được giao thì ẩn nút đối soát / mở lại (máy chủ chặn từ tệp 265)
  ]);
  const money = !!D.money; const kt = can('ke_toan'); const ql = can('doi_soat'); const ql0 = ql;
  // gom: trong khoảng ngày + mọi lần còn mở (inbox, open) — mỗi lần một dòng
  const seen = new Map();
  [...(D.rows || []), ...(D.open || []), ...(G.rows || []), ...(KT || []), ...(B || [])]   // B: có hàng giao bù chờ xác nhận, mọi ngày
    .forEach((r) => { if ((br === null || r.branch_id === br) && !seen.has(r.id)) seen.set(r.id, r); });
  // lần nhận ngoài khoảng ngày chỉ vì còn hàng lệch: chỉ hiện ở Còn hàng lệch (ext); phiếu con đang hiện sẵn thì phiếu gốc vào thay chỗ, không tính ext
  const ext = new Set((LO || []).filter((r) => !seen.has(r.id) && !(r.split_to && seen.has(r.split_to))).map((r) => r.id));
  (LO || []).forEach((r) => { if (!seen.has(r.id)) seen.set(r.id, r); });
  const all = [...seen.values()];
  const fusAll = [...(C.open || []), ...(C.done || [])];
  const fusOf = (id) => fusAll.filter((f) => f.invoice_id === id);
  const kidOf = (d) => (d.split_to ? all.find((x) => x.id === d.split_to) || null : null);
  const buOf = (id) => { const x = (B || []).find((y) => y.id === id); return x ? Number(x.bu_wait || 0) : 0; };
  const tops = all.filter((d) => !d.split_from || !all.some((p) => p.id === d.split_from));   // phiếu con hàng thừa hiện trong lần nhận gốc
  const info = (d) => { const kid = kidOf(d); const kb = kid ? buOf(kid.id) : 0; const lk = lechOf(d, [...fusOf(d.id), ...(kid ? fusOf(kid.id) : [])], kid, buOf(d.id) + kb); const st = stepOf(d); const open = lk.some((x) => x.open);
    return { d, lk, st, open, buId: kb && !buOf(d.id) ? kid.id : d.id, ext: ext.has(d.id), done: st === 'xong' && !open,
      mine: (ql && (st === 'soat' || lk.some((x) => x.open && x.k === 'bu'))) || (kt && (st === 'ghep' || st === 'ks' || lk.some((x) => x.open && x.k === 'thua'))) }; };
  const R = tops.map(info);
  const inRange = new Set((D.rows || []).map((r) => r.id));
  const VIEW = { '': (x) => !x.ext, toi: (x) => x.mine, lech: (x) => x.open, cho: (x) => !x.ext && x.st === 'nhan', nhan: (x) => !x.ext && x.st === 'soat', ds: (x) => inRange.has(x.d.id) && !['nhan', 'soat'].includes(x.st) };   // cho / nhan / ds: chưa nhận · đã nhận chờ đối soát · quản lý đã đối soát
  const pick = R.filter(VIEW[xem]);   // Đã đối soát: đúng khoảng ngày đang lọc (như danh sách Đã xong cũ), không lẫn lần còn mở ngoài khoảng
  const nToi = R.filter((x) => x.mine).length; const nLech = R.filter((x) => x.open).length;

  // quản lý: lần chờ đối soát (và hàng giao bù chờ xác nhận) lên đầu, cũ nhất trước, mọi ngày (như danh sách đối soát cũ — anh Tiến 30/11)
  const recvDay = (d) => d.received_date || dayOf(d);
  const isWait = (x) => x.st === 'soat' || x.lk.some((l) => l.open && l.k === 'bu');
  const wait = ql && ['', 'toi', 'nhan'].includes(xem) ? pick.filter(isWait).sort((a, b) => String(recvDay(a.d)).localeCompare(String(recvDay(b.d))) || String(a.d.received_at || '').localeCompare(String(b.d.received_at || ''))) : [];
  const rest = pick.filter((x) => !wait.includes(x));
  const late = (x) => (wait.includes(x) && x.st === 'soat' && x.d.received_date ? Math.round((Date.parse(today) - Date.parse(x.d.received_date)) / 864e5) : 0);
  // số lần chờ đối soát của từng cơ sở (không theo khoảng ngày đang lọc)
  const nSoat = (id) => (G.rows || []).filter((d) => (id === null || d.branch_id === id) && stepOf(d) === 'soat').length + (B || []).filter((d) => id === null || d.branch_id === id).length;
  const badge = (id) => { const n = nSoat(id); return n ? html` <span class="badge" title="${n} lần chờ quản lý đối soát">${n}</span>` : ''; };
  // thẻ: đủ phần của danh sách đối soát cũ — khớp / lệch, HĐ giao, ảnh nhỏ, nút vào thẳng màn thao tác, mở lại (anh Tiến 30/11 "đưa sang rồi bỏ")
  const nm = (v) => String(v || '').trim().toLowerCase();
  // món thừa trùng tên món kho đang nợ của cơ sở → vào trang lần nhận trước để ghi số giao bù (tệp 224; trùng mã mà khác tên thì màn đối soát tự nhắc)
  const maybeBu = (d) => !!d.doc_no && (d.lines || []).some((l) => Number(l.qty_checked ?? l.qty_received ?? 0) > Number(l.qty_invoice ?? 0)
    && fusAll.some((f) => f.kind === 'bu' && f.status === 'cho' && f.branch_id === d.branch_id && f.invoice_id !== d.id && nm(f.name) === nm(l.name)));
  const pills = (x) => { const d = x.d; const P = []; const pill = (c, t) => P.push(html`<span class="pill ${c}">${t}</span>`);
    if (x.st === 'soat') { const ls = d.lines || [];
      if (!d.doc_no && d.plan_at) { const le = ls.filter((l) => l.qty_plan != null && Number(l.qty_received ?? 0) !== Number(l.qty_plan)).length; const ng = ls.filter((l) => l.qty_plan == null && Number(l.qty_received ?? 0) > 0).length;   // tệp 271: so với số trên phiếu giao
        pill('info', 'chưa có hoá đơn'); pill('ok', `${ls.length - le - ng} khớp phiếu giao`); if (le) pill('warn', `${le} lệch`); if (ng) pill('off', `${ng} ngoài phiếu`); }
      else if (!d.doc_no) pill('info', `${ls.length} món NV ghi · chưa có hoá đơn`);
      else { const ng = ls.filter((l) => l.qty_invoice == null && Number(l.qty_received ?? 0) > 0).length; const le = ls.filter((l) => l.qty_invoice != null && Number(l.qty_received ?? 0) !== Number(l.qty_invoice)).length;
        pill('ok', `${ls.length - ng - le} khớp`); if (le) pill('warn', `${le} lệch`); if (ng) pill('off', `${ng} ngoài phiếu`); }
      if (d.deliv_path) pill('ok', 'có HĐ giao'); else if (d.bu_path) pill('ok', 'có hoá đơn bù'); else pill('off', 'thiếu HĐ giao — chờ hoá đơn bù');
      const nRe = ls.filter((l) => l.doi_tu != null).length; if (nRe) pill('off', `nhân viên đổi số ${nRe} món — soát lại`);   // tệp 243
      if (d.n_unchecked < d.n_lines) pill('mute', `đã soát ${d.n_lines - d.n_unchecked}/${d.n_lines}`);
    } else if (x.st === 'nhan' && d.work_date < today) pill('off', `quá ngày giao ${dmy(d.work_date).slice(0, 5)} — chưa nhận`);
    if (truocTxt(d)) pill('warn', truocTxt(d));   // tệp 271
    return P.length ? html`<div class="hh-pills">${P}</div>` : ''; };
  const acts = (x) => { const d = x.d; const A = []; const ql = ql0 && !KHAC.has(Number(d.branch_id));
    if (x.st === 'nhan' && G.can_recv) A.push(html`<a class="btn sm secondary" href="${qs(NHAN, { nhan: d.id })}">NHẬN HÀNG ›</a>`);
    if (ql && x.st === 'soat') A.push(maybeBu(d) ? html`<a class="btn sm" href="${q({ id: d.id, tab: '', xem: '' })}">XEM GIAO BÙ, ĐỐI SOÁT ›</a>` : html`<a class="btn sm" href="${qs(DS, { ds: d.id })}">ĐỐI SOÁT ›</a>`);
    if (ql && x.lk.some((l) => l.open && l.k === 'bu')) A.push(html`<a class="btn sm" href="${qs(DS, { xem: x.buId })}">XÁC NHẬN GIAO BÙ ›</a>`);
    if (xem === 'ds' && ql && d.recon_at && !d.split_from && !d.kt_at) A.push(d.n_fu_done ? html`<button type="button" class="btn sm secondary" disabled title="Kế toán đã xử lý — kế toán Hoàn tác ở Kiểm soát trước">MỞ LẠI ĐỐI SOÁT</button>`
      : html`<button type="button" class="btn sm secondary hh-reopen" data-id="${d.id}">MỞ LẠI ĐỐI SOÁT</button>`);
    return A; };
  const thumbs = (x) => (x.st === 'soat' && (x.d.photos || []).length ? html`<div class="hh-th">${x.d.photos.slice(0, 3).map((p) => html`<img data-path="${p.path}" alt="">`)}</div>` : '');
  const foot = (x) => { const a = acts(x); const t = thumbs(x); return a.length || t ? html`<div class="hh-foot">${t}<div class="hh-act">${a}</div></div>` : ''; };
  const card = (x) => { const d = x.d; const nd = late(x); return html`<div class="card hh-card hh-link">
      <div class="hh-h"><a class="hh-go" href="${q({ id: d.id, tab: '', xem: '' })}"><b>${d.branch_code} · ${d.doc_no || (d.plan_at ? 'Phiếu giao không hoá đơn' : 'Chưa có hoá đơn')}</b></a><span class="pill ${x.done ? 'ok' : 'warn'}">${x.st === 'xong' && x.open ? 'Còn hàng lệch' : STEP_TXT[x.st]}</span></div>
      <div class="st-meta">${kindTxt(d)} · ${d.n_lines ?? (d.lines || []).length} món${d.received_by ? ` · ${d.received_by} nhận` : ''}${d.recon_at ? ` · ${d.recon_by || 'quản lý'} đối soát ${dmy(String(d.recon_at).slice(0, 10)).slice(0, 5)}` : ''}${money && d.total != null ? ` · ${vnd(d.total)}` : ''}${nd > 0 ? html` · <b class="hh-late">chờ ${nd} ngày</b>` : ''}</div>
      ${pills(x)}${stepBar(d)}${lechBox(x.lk, money)}${foot(x)}</div>`; };
  const byDs = L.kind === 'ds'; const gday = (d) => (byDs && d.recon_at ? 'ds' + String(d.recon_at).slice(0, 10) : '--' + dayOf(d));   // lọc Ngày đối soát thì nhóm theo ngày đối soát
  const days = [...new Set(rest.map((x) => gday(x.d)))].sort((a, b) => b.slice(2).localeCompare(a.slice(2)) || b.localeCompare(a));
  const waitHtml = [...new Set(wait.map((x) => recvDay(x.d)))].map((day) => html`<div class="hh-day hh-wait">Chờ đối soát · Ngày ${dmy(day)}</div>${wait.filter((x) => recvDay(x.d) === day).map(card)}`);
  const listHtml = pick.length ? [...waitHtml, ...days.map((k) => html`<div class="hh-day">${k.startsWith('ds') ? 'Đối soát ngày' : 'Ngày'} ${dmy(k.slice(2))}</div>${rest.filter((x) => gday(x.d) === k).map(card)}`)]
    : html`<div class="card st-meta">${xem === 'toi' ? 'Không còn việc nào chờ bạn.' : xem === 'lech' ? 'Không còn hàng lệch nào.' : xem === 'cho' ? 'Không có hàng nào chưa nhận.' : xem === 'nhan' ? 'Không có lần nhận nào đang chờ đối soát.' : 'Không có lần nhận nào trong khoảng ngày này.'}</div>`;
  // tệp 271 (anh Tiến 03/12): bỏ "Nhận hàng không có hoá đơn" (nhân viên tự gõ món) — Chủ / QLT / QL / Kế toán tạo phiếu giao trước, chọn món từ danh sách hàng hoá
  const brOf = (id) => brs.find((b) => b.id === id) || {};
  const nohd = !(ql || kt) ? '' : html`<a class="btn secondary gh-khd" id="hh-tao" href="${qs(PHIEU, { tao: 1, cn: br ?? '' })}">+ Tạo phiếu giao không hoá đơn${br !== null ? ' · ' + brOf(br).code : ''}</a>
    <a class="btn secondary" id="hh-dsmon" href="${qs(PHIEU, { ds: 1 })}">Danh sách hàng hoá</a>`;
  const nOwe = fusAll.filter((f) => f.kind === 'bu' && f.status === 'cho' && (br === null || f.branch_id === br)).length;
  const owe = G.can_recv && nOwe ? html`<a class="card st-meta" id="hh-bu-link" href="${qs(GB, { cn: br ?? '' })}">Kho còn nợ ${nOwe} món${br === null ? '' : ` của ${brOf(br).code}`} — nhận hàng giao bù ›</a>` : '';

  // điện thoại: bộ lọc ngày thu vào một nút ghi đang lọc gì
  const d5 = (v) => dmy(v).slice(0, 5); const locTxt = `${(PRESETS.find(([k]) => k === L.preset) || [])[1] || 'Khoảng ngày'} (${d5(L.from)} – ${d5(L.to)})`;
  const cnt = (f) => R.filter(f).length;
  const M = C.money || null;
  const report = html`<section class="card stack" style="gap:8px"><h2 style="margin:0">Tình hình nhận hàng</h2><div class="hh-rows">
      <span>Tổng số lần nhận</span><b>${R.length}</b>
      <span>Có hoá đơn / không có hoá đơn</span><span>${cnt((x) => !khd(x.d))} / ${cnt((x) => khd(x.d))}</span>
      <span>Chờ nhân viên nhận</span><span>${cnt((x) => x.st === 'nhan')}</span>
      <span>Chờ quản lý đối soát</span><span>${cnt((x) => x.st === 'soat')}</span>
      <span>Không hoá đơn: chờ kế toán ghép và đối soát</span><span>${cnt((x) => x.st === 'ghep')}</span>
      <span>Có hoá đơn: chờ kế toán đối soát</span><span>${cnt((x) => x.st === 'ks')}</span>
      <span>Đã xong hẳn</span><span>${cnt((x) => x.done)}</span>
      <span>Món thiếu, kho chưa giao bù</span><span>${R.reduce((a, x) => a + x.lk.filter((l) => l.open && l.k === 'thieu').length, 0)}</span>
      <span>Món thừa, chờ hoá đơn kho</span><span>${R.reduce((a, x) => a + x.lk.filter((l) => l.open && l.k === 'thua').length, 0)}</span></div></section>
    ${M ? html`<section class="card stack" style="gap:8px"><h2 style="margin:0">Tiền hàng tháng ${dmy(L.to.slice(0, 7) + '-01').slice(3)}${br === null ? '' : ' · ' + (brs.find((b) => b.id === br) || {}).code}</h2><div class="hh-rows">
      <span>Tổng phiếu xuất (${M.n_invoices} phiếu)</span><b>${vnd(M.invoices)}</b>
      <span>Dòng giao bù không tính tiền</span><span>${vnd(M.bu)}</span>
      <span>Hoá đơn bổ sung</span><span>${vnd(M.hd_bs)}</span>
      <span>Phải trả kho</span><b>${vnd(M.payable)}</b></div>
      <div class="st-meta">Chốt tháng tài chính lấy tổng phiếu xuất theo ngày giao (mục chi "Nguyên liệu (kho tổng)").</div></section>` : ''}
    ${kt || ql ? html`<section class="card stack" style="gap:6px"><b>Công cụ kế toán</b><div class="toolbar" style="gap:8px;flex-wrap:wrap"><a class="btn sm secondary" href="${PX}">Phiếu xuất: tải, tra cứu, ghép</a><a class="btn sm secondary" href="${KS}">Kiểm soát món lệch</a></div></section>` : ''}`;

  return {
    title: 'Nhận hàng hoá',
    html: html`${HH_CSS}${LOC_CSS}<div class="hh-wrap">${head}${tabsNav(tab, q)}
      <section class="card stack" id="hh-locq" style="gap:8px;padding:12px 14px">
        <nav class="branch-tabs" aria-label="Cơ sở"><a class="${br === null ? 'on' : ''}" href="${q({ cn: 'all' })}">Tất cả${badge(null)}</a>${brs.map((b) => html`<a class="${b.id === br ? 'on' : ''}" href="${q({ cn: b.id })}">${b.code}${badge(b.id)}</a>`)}</nav>
        <button type="button" id="hh-loc-nut" aria-expanded="${LOC_MO ? 'true' : 'false'}"><span>${KINDS[L.kind]} · ${locTxt}</span><span aria-hidden="true">${LOC_MO ? '▴' : '▾'}</span></button>
        <div id="hh-loc-c" class="${LOC_MO ? 'mo' : ''}">${locBar(L, KS_, (o) => q(locQuery(o)))}</div>
        ${tab === 'nhan' ? html`<nav class="hh-chips" aria-label="Xem"><a class="${xem === '' ? 'on' : ''}" href="${q({ xem: '' })}">Tất cả (${R.filter(VIEW['']).length})</a><a class="${xem === 'toi' ? 'on' : ''}" href="${q({ xem: 'toi' })}" id="hh-toi">Việc của tôi (${nToi})</a><a class="${xem === 'lech' ? 'on' : ''}" href="${q({ xem: 'lech' })}">Còn hàng lệch (${nLech})</a>${[['cho', 'Chưa nhận'], ['nhan', 'Đã nhận'], ['ds', 'Đã đối soát']].map(([v, t]) => html`<a class="${xem === v ? 'on' : ''}" href="${q({ xem: v })}">${t} (${R.filter(VIEW[v]).length})</a>`)}</nav>` : ''}</section>
      ${tab === 'nhan' ? html`${kt || ql ? html`<div class="toolbar hh-tools">${kt ? html`<a class="btn" href="${PX}">+ Tải hoá đơn của kho</a>` : ''}${nohd}</div>` : ''}${owe}${xem === 'lech' ? html`<div class="st-meta" id="hh-lech-note">${LO === null ? 'Chưa tải được hàng lệch của ngày cũ — tải lại trang để thử lại.' : 'Còn hàng lệch hiện mọi ngày, không theo khoảng ngày đang lọc.'}</div>` : ''}<div class="hh-list" id="hh-list">${listHtml}</div>` : report}</div>`,
    mount() { wireLoc($('.hh-wrap'), L, (o) => q(locQuery(o))); signLinks($('.hh-wrap'));
      $('#hh-loc-nut')?.addEventListener('click', (ev) => { LOC_MO = !LOC_MO; const b = ev.currentTarget; b.setAttribute('aria-expanded', String(LOC_MO)); b.lastElementChild.textContent = LOC_MO ? '▴' : '▾'; $('#hh-loc-c').classList.toggle('mo', LOC_MO); });
      $$('.hh-reopen').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Mở lại đối soát lần nhận này? Hàng lệch của lần nhận gỡ ra cho tới khi xác nhận xong lại.')) return;
        b.disabled = true;
        try { await rpc('app_gh_recon_reopen', { p_id: Number(b.dataset.id) }); flash('Đã mở lại đối soát.'); location.hash = qs(DS, { ds: b.dataset.id }); }
        catch (e) { b.disabled = false; showSaved(e.message, true); }
      })); },
  };
}

// ---------------------------------------------------------------- thẻ Chốt tháng (tệp 225): chốt 1 lần / tháng cho cả 4 cơ sở, thanh toán, mở lại
const addMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7); };
async function chotPage(params, can) {
  const today = vnToday();
  const mon = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : today.slice(0, 7);
  const q = (o) => qs(HH, { tab: 'chot', thang: mon, ...o });
  const M = await rpc('app_hh_month', { p_month: mon });
  const rows = M.rows || []; const sum = (k) => rows.reduce((a, r) => a + Number(r[k] || 0), 0);
  const nd = M.not_done || []; const mL = dmy(mon + '-01').slice(3);
  const head = html`<div class="page-head"><div><h1>Nhận hàng hoá</h1><div class="sub">Chốt tiền hàng kho tổng một lần mỗi tháng cho cả các cơ sở. Sau khi chốt mới ghi thanh toán cho kho.</div></div></div>`;
  const stepTxt = (x) => `${x.code} ${dmy(x.date).slice(0, 5)}${x.doc_no ? ' · ' + x.doc_no : ''} — ${x.step}`;
  const check = M.locked ? '' : html`<div class="hh-lk" id="hh-chk"><b>Kiểm tra trước khi chốt</b>
      <div>${nd.length ? '✗' : '✓'} Lần nhận của tháng chưa xong các bước: ${nd.length}</div>
      ${nd.slice(0, 12).map((x) => html`<div class="st-meta">• <a href="${qs(HH, { id: x.id })}">${stepTxt(x)}</a></div>`)}${nd.length > 12 ? html`<div class="st-meta">… và ${nd.length - 12} lần nhận khác</div>` : ''}
      <div>• Hàng thiếu đang chờ kho giao bù: ${M.wait_bu || 0} — không ảnh hưởng tiền, không chặn chốt, vẫn theo dõi sang tháng sau.</div></div>`;
  let act = '';
  if (!M.locked && mon >= today.slice(0, 7)) act = html`<div class="st-meta" id="hh-chua-het">Tháng ${mL} chưa kết thúc — hết tháng mới chốt được.</div>`;   // tệp 243
  else if (!M.locked) {
    act = !M.can_lock ? html`<div class="st-meta">Chủ hoặc Kế toán bấm chốt. Bạn chỉ xem.</div>`
      : nd.length ? html`<div class="alert error" id="hh-block">Còn ${nd.length} lần nhận chưa xong các bước (ảnh hưởng tiền) nên chưa chốt được.</div>`
        : html`<div class="toolbar"><button type="button" class="btn" id="hh-lock">Chốt tháng ${mL}</button></div>
          <div class="hh-form" id="hh-lock-f" hidden><div>Chốt tiền hàng tháng ${mL} của các cơ sở: <b>${vnd(sum('tot'))}</b>?</div>
            <div class="st-meta">Chốt xong, tiền hàng tháng này đứng yên, các lần nhận của tháng không sửa được nữa (nhận hàng giao bù vẫn được).</div>
            <div class="toolbar" style="gap:8px"><button type="button" class="btn" id="hh-lock-ok">Đồng ý chốt</button><button type="button" class="btn secondary" id="hh-lock-x">Thôi</button></div></div>`;
  } else {
    act = html`<div class="st-meta">Đã chốt lúc ${String(M.locked_at || '').slice(11, 16)} ${dmy(String(M.locked_at || '').slice(0, 10))}${M.locked_by ? ' · ' + M.locked_by : ''}.</div>
      ${M.can_reopen ? html`<div class="toolbar"><button type="button" class="btn secondary" id="hh-reopen">Mở lại</button></div>
        <div class="hh-form" id="hh-reopen-f" hidden><label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" id="hh-reopen-why" autocomplete="off" placeholder="Ví dụ: kho gửi lại hoá đơn ngày 12"></label>
          <div class="toolbar" style="gap:8px"><button type="button" class="btn" id="hh-reopen-ok">Mở lại tháng ${mL}</button><button type="button" class="btn secondary" id="hh-reopen-x">Thôi</button></div></div>` : ''}`;
  }
  const payCol = M.locked && M.can_pay;
  const table = html`<div class="hh-tbl"><table><thead><tr><th>Cơ sở</th><th>Hoá đơn kho</th><th>Hoá đơn hàng thừa</th><th>Tổng tiền hàng</th><th>Đã trả</th><th>Còn nợ</th>${payCol ? html`<th></th>` : ''}</tr></thead>
    <tbody>${rows.map((r) => html`<tr><td>${r.code}</td><td>${vnd(r.hd)}</td><td>${vnd(r.th)}</td><td><b>${vnd(r.tot)}</b></td><td>${vnd(r.paid)}</td><td>${Number(r.owe) ? vnd(r.owe) : html`<span class="pill ok">Đủ</span>`}</td>
      ${payCol ? html`<td>${Number(r.owe) > 0 ? html`<button type="button" class="btn sm hh-pay" data-cn="${r.branch_id}" data-code="${r.code}" data-owe="${r.owe}">Thanh toán</button>` : ''}</td>` : ''}</tr>`)}</tbody>
    <tfoot><tr><td>Cộng</td><td>${vnd(sum('hd'))}</td><td>${vnd(sum('th'))}</td><td>${vnd(sum('tot'))}</td><td>${vnd(sum('paid'))}</td><td>${vnd(sum('owe'))}</td>${payCol ? html`<td></td>` : ''}</tr></tfoot></table></div>
    ${payCol ? html`<div class="hh-form" id="hh-pay-f" hidden><b id="hh-pay-t"></b>
      <label class="field"><span>Số tiền trả</span><input class="input" id="hh-pay-amt" inputmode="numeric" autocomplete="off"></label>
      <label class="field"><span>Hình thức</span><select class="input" id="hh-pay-how"><option>Chuyển khoản</option><option>Tiền mặt</option></select></label>
      <div class="toolbar" style="gap:8px"><button type="button" class="btn" id="hh-pay-ok">Ghi đã trả</button><button type="button" class="btn secondary" id="hh-pay-x">Thôi</button></div></div>` : ''}`;
  const LOGT = { chot: 'Chốt tháng', tra: 'Trả kho', mo_lai: 'Mở lại', huy_tra: 'Huỷ lần trả kho', sua_tra: 'Sửa lần trả kho' };
  const log = (M.log || []).length ? html`<section class="card stack" style="gap:6px" id="hh-log"><h2 style="margin:0">Lịch sử chốt và thanh toán</h2>
    ${M.log.map((g) => html`<div class="st-meta">${String(g.at).slice(11, 16)} ${dmy(String(g.at).slice(0, 10))} · ${g.by || ''} · ${LOGT[g.kind] || g.kind}${g.code ? ' ' + g.code : ''}${g.amount != null ? ' ' + vnd(g.amount) : ''}${g.note ? ' — ' + g.note : ''}</div>`)}</section>` : '';
  // tệp 243: từng lần trả kho; Chủ / Kế toán huỷ hoặc sửa (bắt lý do) — bản cũ giữ lại, gạch ngang
  const pays = (M.pays || []).length ? html`<section class="card stack" style="gap:8px" id="hh-pays"><h2 style="margin:0">Các lần trả kho</h2>
    ${M.pays.map((p) => html`<div class="hh-pr ${p.huy_at ? 'huy' : ''}" data-id="${p.id}"><div class="hh-pr-t"><span class="${p.huy_at ? 'hh-gach' : ''}"><b>${p.code} ${vnd(p.amount)}</b>${p.how ? ` · ${p.how}` : ''} · ${dmy(String(p.at).slice(0, 10))}${p.by ? ` · ${p.by}` : ''}</span>
        ${p.huy_at ? html`<div class="st-meta">${p.sua_thanh != null ? `Đã sửa thành ${vnd(p.sua_thanh)}` : 'Đã huỷ'}${p.huy_by ? ` · ${p.huy_by}` : ''} · ${dmy(String(p.huy_at).slice(0, 10))} — lý do: ${p.huy_ly_do}</div>` : ''}</div>
      ${!p.huy_at && M.can_pay ? html`<span class="toolbar" style="gap:6px">${M.locked ? html`<button type="button" class="btn sm secondary hh-pr-sua">Sửa</button>` : ''}<button type="button" class="btn sm secondary danger hh-pr-huy">Huỷ</button></span>` : ''}</div>`)}
    <div class="hh-form" id="hh-pr-f" hidden><b id="hh-pr-t"></b>
      <div id="hh-pr-s" class="hh-form" hidden><label class="field"><span>Số tiền đúng</span><input class="input" id="hh-pr-amt" inputmode="numeric" autocomplete="off"></label>
        <label class="field"><span>Hình thức</span><select class="input" id="hh-pr-how"><option>Chuyển khoản</option><option>Tiền mặt</option></select></label></div>
      <label class="field"><span>Lý do (bắt buộc)</span><input class="input" id="hh-pr-why" autocomplete="off" placeholder="Ví dụ: gõ nhầm số tiền"></label>
      <div class="alert error" id="hh-pr-err" hidden></div>
      <div class="toolbar" style="gap:8px"><button type="button" class="btn" id="hh-pr-ok">Lưu</button><button type="button" class="btn secondary" id="hh-pr-x">Thôi</button></div></div></section>` : '';
  return {
    title: 'Chốt tháng hàng hoá',
    html: html`${HH_CSS}<div class="hh-wrap">${head}${tabsNav('chot', (o) => qs(HH, { tab: o.tab || '' }))}
      <section class="card stack" style="gap:10px" id="hh-chot"><div class="hh-h"><span class="hh-mon"><a class="btn sm secondary" href="${q({ thang: addMonth(mon, -1) })}" aria-label="Tháng trước">‹</a>
          <b>Chốt hàng hoá tháng ${mL}</b><a class="btn sm secondary" href="${q({ thang: addMonth(mon, 1) })}" aria-label="Tháng sau">›</a></span>
        <span class="pill ${M.locked ? 'ok' : 'warn'}">${M.locked ? 'Đã chốt' : 'Chưa chốt'}</span></div>${check}${act}<div class="alert error" id="hh-chot-err" hidden></div></section>
      <section class="card stack" style="gap:8px"><h2 style="margin:0">Tiền hàng theo cơ sở</h2>${table}
        <div class="st-meta">Tổng tiền hàng là số vào Chốt tháng tài chính, mục chi "Nguyên liệu (kho tổng)".</div></section>${pays}${log}</div>`,
    mount() {
      const err = (m) => { const e = $('#hh-chot-err'); e.textContent = m; e.hidden = false; };
      const tog = (btn, f, x) => { $(btn)?.addEventListener('click', () => { $(f).hidden = false; }); $(x)?.addEventListener('click', () => { $(f).hidden = true; }); };
      tog('#hh-lock', '#hh-lock-f', '#hh-lock-x'); tog('#hh-reopen', '#hh-reopen-f', '#hh-reopen-x');
      $('#hh-lock-ok')?.addEventListener('click', async (ev) => { ev.target.disabled = true;
        try { await rpc('app_hh_month_lock', { p_month: mon }); flash(`Đã chốt tháng ${mL}.`, 'ok'); rerender(); } catch (e) { ev.target.disabled = false; err(e.message); } });
      $('#hh-reopen-ok')?.addEventListener('click', async (ev) => { const why = $('#hh-reopen-why').value.trim(); if (!why) { err('Cần ghi lý do mở lại.'); return; } ev.target.disabled = true;
        try { await rpc('app_hh_month_reopen', { p_month: mon, p_reason: why }); flash(`Đã mở lại tháng ${mL}.`); rerender(); } catch (e) { ev.target.disabled = false; err(e.message); } });
      let pr = null; let prSua = false;
      $$('.hh-pr-sua, .hh-pr-huy').forEach((b) => b.addEventListener('click', () => {
        pr = M.pays.find((p) => p.id === Number(b.closest('[data-id]').dataset.id)); prSua = b.classList.contains('hh-pr-sua');
        $('#hh-pr-t').textContent = `${prSua ? 'Sửa' : 'Huỷ'} lần trả ${pr.code} ${vnd(pr.amount)}`; $('#hh-pr-s').hidden = !prSua; $('#hh-pr-ok').textContent = prSua ? 'Lưu số đúng' : 'Huỷ lần trả này';
        $('#hh-pr-amt').value = Number(pr.amount).toLocaleString('vi-VN'); if (pr.how) $('#hh-pr-how').value = pr.how; $('#hh-pr-why').value = ''; $('#hh-pr-err').hidden = true; $('#hh-pr-f').hidden = false; $('#hh-pr-f').scrollIntoView({ block: 'nearest' });
      }));
      $('#hh-pr-x')?.addEventListener('click', () => { $('#hh-pr-f').hidden = true; });
      $('#hh-pr-ok')?.addEventListener('click', async (ev) => {
        const er = (m) => { const e = $('#hh-pr-err'); e.textContent = m; e.hidden = false; };
        const why = $('#hh-pr-why').value.trim(); const amt = prSua ? Number(String($('#hh-pr-amt').value).replace(/[^\d]/g, '')) : null;
        if (prSua && !(amt > 0)) { er('Nhập số tiền lớn hơn 0.'); return; } if (!why) { er('Ghi lý do huỷ / sửa.'); return; }
        ev.target.disabled = true;
        try { await rpc('app_hh_month_pay_fix', { p_id: pr.id, p_amount: amt, p_how: prSua ? $('#hh-pr-how').value : null, p_reason: why }); flash(prSua ? 'Đã sửa lần trả kho.' : 'Đã huỷ lần trả kho.', 'ok'); rerender(); }
        catch (e) { ev.target.disabled = false; er(e.message); }
      });
      let cn = null;
      $$('.hh-pay').forEach((b) => b.addEventListener('click', () => { cn = Number(b.dataset.cn); $('#hh-pay-t').textContent = `${b.dataset.code} trả kho (còn nợ ${vnd(b.dataset.owe)})`;
        $('#hh-pay-amt').value = Number(b.dataset.owe).toLocaleString('vi-VN'); $('#hh-pay-f').hidden = false; $('#hh-pay-amt').focus(); }));
      $('#hh-pay-x')?.addEventListener('click', () => { $('#hh-pay-f').hidden = true; });
      $('#hh-pay-ok')?.addEventListener('click', async (ev) => { const amt = Number(String($('#hh-pay-amt').value).replace(/[^\d]/g, ''));
        if (!(amt > 0)) { err('Nhập số tiền lớn hơn 0.'); return; } ev.target.disabled = true;
        try { await rpc('app_hh_month_pay', { p_month: mon, p_branch: cn, p_amount: amt, p_how: $('#hh-pay-how').value, p_note: null }); flash('Đã ghi thanh toán.', 'ok'); rerender(); }
        catch (e) { ev.target.disabled = false; err(e.message); } });
    },
  };
}

// ---------------------------------------------------------------- một lần nhận
async function findOne(id) {
  const G = await rpc('app_gh_inbox', { p_branch: null }).catch(() => null);
  const x0 = G && (G.rows || []).find((r) => r.id === id); if (x0) return { d: x0, G };
  let m = vnToday().slice(0, 7);
  for (let k = 0; k < 3; k++) {
    const D = await rpc('app_nh_list', { p_month: m, p_branch: null }).catch(() => null);
    const x = D && [...(D.rows || []), ...(D.open || [])].find((r) => r.id === id); if (x) return { d: x, G, D };
    const [y, mo] = m.split('-').map(Number); m = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  }
  // cũ hơn 3 tháng: còn hàng lệch (tệp 234), còn chờ kế toán, còn hàng giao bù chờ xác nhận
  for (const f of ['app_gh_lech_open', 'app_gh_kt_todo', 'app_gh_bu_pending']) { const x = ((await rpc(f, f === 'app_gh_bu_pending' ? undefined : { p_branch: null }).catch(() => [])) || []).find((r) => r.id === id); if (x) return { d: x, G }; }

  return { d: null, G };
}

async function detailPage(id, can) {
  const { d, G, D } = await findOne(id);
  const back = HH;
  if (!d) return { title: 'Nhận hàng hoá', html: html`${HH_CSS}<div class="hh-wrap"><div class="page-head"><h1>Nhận hàng hoá</h1></div><div class="alert warn">Không tìm thấy lần nhận này. <a href="${back}">‹ Về Nhận hàng hoá</a></div></div>` };
  const today = vnToday();
  const [C, B, K, BC] = await Promise.all([
    rpc('app_gh_control', { p_branch: d.branch_id, p_month: (d.work_date || today).slice(0, 7), p_from: d.work_date || today, p_to: today, p_kind: 'giao' }).catch(() => ({ open: [], done: [] })),
    can('doi_soat') ? rpc('app_gh_bu_pending').catch(() => []) : Promise.resolve([]),
    d.split_to ? findOne(d.split_to).then((r) => r.d).catch(() => null) : Promise.resolve(null),
    d.state !== 'dang_chuyen' && !d.split_from ? rpc('app_gh_bu_cands', { p_inv: d.id }).catch(() => []) : Promise.resolve([]),   // tệp 224
  ]);
  const money = true;   // chỉ quản lý / kế toán / chủ vào trang này — đều được xem tiền (máy chủ app__nh_money)
  const fus = [...(C.open || []), ...(C.done || [])].filter((f) => f.invoice_id === d.id || (K && f.invoice_id === K.id));
  const buN = (i) => Number(((B || []).find((y) => y.id === i) || {}).bu_wait || 0);
  const bu = buN(d.id) + (K ? buN(K.id) : 0); const buId = K && buN(K.id) && !buN(d.id) ? K.id : d.id;
  const lk = lechOf(d, fus, K, bu);
  // tệp 224: phần thừa đã tính là giao bù của lần nhận trước (sau khi quản lý đối soát xong)
  (BC || []).forEach((x) => (x.cands || []).filter((c) => c.applied && c.qty_here).forEach((c) => lk.push({ k: 'bu', name: x.name, unit: x.unit, qty: c.qty_here, open: false,
    txt: `là hàng giao bù của lần nhận ${dmy(c.received_date)}${c.doc_no ? ' · ' + c.doc_no : ''}` })));
  const st = stepOf(d); const kt = can('ke_toan'); const ql = can('doi_soat');
  const qlCs = ql && !(await csKhac()).has(Number(d.branch_id));   // 03/12: quản lý cơ sở — phiếu của cơ sở không được giao: ẩn đối soát / giao bù (máy chủ chặn từ tệp 265)
  const open = lk.some((x) => x.open);
  const lines = d.lines || [];
  const qn = (v) => (v === null || v === undefined ? '—' : q3(v));
  const pq = !!d.plan_at;   // tệp 271: cột số trên phiếu giao tạo trước
  const itemsTbl = html`<div class="hh-tbl"><table><thead><tr><th>Món</th>${pq ? html`<th>Phiếu giao</th>` : ''}${khd(d) && !d.doc_no ? '' : html`<th>Hoá đơn</th>`}<th>NV nhận</th><th>QL chốt</th>${money ? html`<th>Đơn giá</th><th>Thành tiền</th>` : ''}</tr></thead>
    <tbody>${lines.map((l) => { const got = l.qty_checked ?? l.qty_received; const lech = l.qty_invoice != null && got != null && Number(got) !== Number(l.qty_invoice);
      return html`<tr class="${lech ? 'lech' : ''}"><td>${l.name}${l.unit ? html` <span class="st-meta">${l.unit}</span>` : ''}${Number(l.qty_truoc) > 0 ? html` <span class="st-meta">· mang trước ${q3(l.qty_truoc)}${l.qty_truoc_nhan != null ? `, đã nhận ${q3(l.qty_truoc_nhan)}` : ''}</span>` : ''}</td>${pq ? html`<td>${qn(l.qty_plan)}</td>` : ''}${khd(d) && !d.doc_no ? '' : html`<td>${qn(l.qty_invoice)}</td>`}<td>${qn(l.qty_received)}</td><td>${qn(l.qty_checked)}</td>
        ${money ? html`<td>${l.price != null ? vnd(l.price) : '—'}</td><td>${l.amount != null ? vnd(l.amount) : '—'}</td>` : ''}</tr>`; })}</tbody>
    ${money && d.total != null ? html`<tfoot><tr><td colspan="${(khd(d) && !d.doc_no ? 3 : 4) + 1 + (pq ? 1 : 0)}">Tổng hoá đơn</td><td>${vnd(d.total)}</td></tr></tfoot>` : ''}</table></div>`;
  // nút sang màn thao tác theo bước + vai
  const acts = [];
  if (st === 'nhan' && G && G.can_recv) acts.push(html`<a class="btn" href="${qs(NHAN, { nhan: d.id })}">${d.truoc_at && !d.truoc_recv_at ? 'Nhận phần mang trước ›' : d.truoc_recv_at ? 'Nhận phần còn lại ›' : 'Nhận hàng ›'}</a>`);
  // tệp 271: phiếu giao tạo trước — sửa / huỷ khi nhân viên chưa nhận; hàng có hoá đơn đang chuyển — chọn mang trước một phần
  if (d.plan_at && d.state === 'dang_chuyen' && !(d.photos || []).length && (ql || kt)) acts.push(html`<a class="btn secondary" id="hh-sua-phieu" href="${qs(PHIEU, { sua: d.id })}">Sửa / huỷ phiếu giao</a>`);
  if (d.kind === 'hoa_don' && d.doc_no && d.state === 'dang_chuyen' && !d.truoc_recv_at && (ql || kt)) acts.push(html`<a class="btn secondary" id="hh-truoc" href="${qs(PHIEU, { truoc: d.id })}">${d.truoc_at ? 'Sửa phần mang trước' : 'Mang trước một phần'}</a>`);
  if (st === 'soat' && qlCs) acts.push(html`<a class="btn" href="${qs(DS, { ds: d.id })}">Quản lý đối soát ›</a>`);
  if (st === 'ghep' && kt && !d.doc_no) acts.push(html`<a class="btn" href="${qs(PX, { cn: d.branch_id })}">Ghép hoá đơn của kho ›</a>`);
  if (bu && qlCs) acts.push(html`<a class="btn" href="${qs(DS, { xem: buId })}">Xác nhận hàng giao bù ›</a>`);
  if (K && !K.doc_no && kt) acts.push(html`<a class="btn secondary" href="${qs(PX, { cn: d.branch_id })}">Ghép hoá đơn hàng thừa ›</a>`);
  if (lk.some((x) => x.open && x.k === 'thieu')) acts.push(html`<a class="btn secondary" href="${qs(GB, { cn: d.branch_id })}">Nhận hàng giao bù ›</a>`);
  if (d.state !== 'dang_chuyen' && st !== 'soat') acts.push(html`<a class="btn secondary" href="${qs(DS, { xem: d.id })}">Xem đối soát theo ảnh</a>`);
  // tệp 223: kế toán xem ảnh, bấm khớp TỪNG MÓN (giống quản lý) → Kế toán đối soát xong; đã xong thì Mở lại
  const ktOn = kt && !d.split_from && d.recon_at && d.doc_no && !d.kt_at;
  const need = (l) => l.qty_invoice != null || Number(l.qty_checked ?? l.qty_received ?? 0) > 0;
  const tick = (l) => html`<button type="button" class="btn sm ${l.kt_checked_at ? '' : 'secondary'} hh-tick" data-line="${l.id}" data-on="${l.kt_checked_at ? '1' : ''}" aria-pressed="${l.kt_checked_at ? 'true' : 'false'}">${l.kt_checked_at ? '✓ Khớp ảnh' : 'Xem ảnh'}</button>`;
  const ktRow = (l) => html`<div class="hh-kt-r"><span>${l.name} · ${qn(l.qty_checked ?? l.qty_received)}${l.unit ? ' ' + l.unit : ''}${l.qty_invoice != null && Number(l.qty_checked ?? l.qty_received ?? 0) !== Number(l.qty_invoice) ? html` <span class="pill warn">hoá đơn ${qn(l.qty_invoice)}</span>` : ''}</span>${tick(l)}</div>`;
  const inPh = new Set((d.photos || []).flatMap((p) => p.lines || []));
  const groups = (d.photos || []).map((p) => ({ p, ls: lines.filter((l) => (p.lines || []).includes(l.id) && need(l)) })).filter((x) => x.ls.length);
  const rest = lines.filter((l) => need(l) && !inPh.has(l.id));
  const nLeft = lines.filter((l) => need(l) && !l.kt_checked_at).length;
  const ktBox = ktOn ? html`<section class="card stack" style="gap:10px" id="hh-kt"><h2 style="margin:0">Kế toán đối soát</h2>
      <div class="st-meta">Xem ảnh nhân viên chụp, bấm từng món cho khớp. Khớp đủ rồi bấm "Kế toán đối soát xong".${nLeft ? ` Còn ${nLeft} món chưa xem.` : ''}</div>
      ${groups.map((x) => html`<div class="hh-ph"><a target="_blank" rel="noopener"><img data-path="${x.p.path}" alt="Ảnh hàng nhận"></a><div class="hh-ph-l">${x.ls.map(ktRow)}</div></div>`)}
      ${rest.length ? html`<div class="hh-ph-l">${groups.length ? html`<div class="st-meta">Món không có trong ảnh:</div>` : ''}${rest.map(ktRow)}</div>` : ''}
      <div class="alert error" id="hh-kt-err" hidden></div>
      <div class="toolbar"><button type="button" class="btn" id="hh-kt-done">Kế toán đối soát xong</button></div></section>`
    : kt && d.kt_at ? html`<section class="card stack" style="gap:6px" id="hh-kt"><div>✓ Kế toán đã đối soát xong${d.kt_by ? ` · ${d.kt_by}` : ''} · ${String(d.kt_at).slice(11, 16)} ${dmy(String(d.kt_at).slice(0, 10))}</div>
      <div><button type="button" class="btn sm secondary" id="hh-kt-reopen">Mở lại</button></div></section>` : '';
  // tệp 224: món thừa có thể là hàng giao bù của lần nhận trước — quản lý ghi "Số tính là giao bù" trước khi đối soát xong
  const buEd = qlCs && st === 'soat';
  const buLine = (x) => html`<div class="hh-bu-l"><b>${x.name} thừa ${q3(x.thua)}${x.unit ? ' ' + x.unit : ''} — có thể là hàng giao bù</b>
    ${(x.cands || []).map((c) => { const sug = c.qty_here ?? Math.max(0, Math.min(Number(x.thua), Number(c.left))); const key = `${x.line_id}-${c.followup_id}`;
      return html`<div class="hh-bu-c"><span>Kho đang nợ ${q3(c.left)}${x.unit ? ' ' + x.unit : ''} từ lần nhận ${dmy(c.received_date)}${c.doc_no ? ' · ' + c.doc_no : ''}.
        ${c.applied ? html`<b>Đã tính ${q3(c.qty_here)} là giao bù.</b>` : c.qty_here ? html`<b>Đã ghi ${q3(c.qty_here)}</b> — áp dụng khi quản lý đối soát xong.` : buEd ? html`<span class="st-meta">Chưa ghi.</span>` : ''}</span>
        ${buEd ? html`<label class="hh-bu-in"><span>Số tính là giao bù (0 = không phải hàng bù)</span><span class="hh-bu-row"><input class="input" id="hh-bu-${key}" inputmode="decimal" value="${String(sug).replace('.', ',')}" aria-label="Số tính là giao bù ${x.name}">
          <button type="button" class="btn sm hh-bu-save" data-line="${x.line_id}" data-fu="${c.followup_id}" data-key="${key}">Lưu</button></span></label>` : ''}</div>`; })}</div>`;
  const buBox = (BC || []).length ? html`<section class="card stack" style="gap:10px" id="hh-bu"><h2 style="margin:0">Có thể là hàng giao bù</h2>
      ${buEd ? html`<div class="st-meta">Món thừa trùng món kho đang nợ của cơ sở này. Ghi số là hàng bù rồi bấm Lưu, sau đó vào Quản lý đối soát ›. Đối soát xong thì món nợ cũ tự đóng; phần thừa còn lại vẫn chờ hoá đơn kho.</div>` : ''}
      ${(BC || []).map(buLine)}<div class="alert error" id="hh-bu-err" hidden></div></section>` : '';
  // tệp 261: món nhân viên gõ sai tên (hoá đơn kho không có) → kế toán gộp vào món đúng trên hoá đơn (hết thừa + thiếu giả)
  const gotOf = (l) => Number(l.qty_checked ?? l.qty_received ?? 0);
  const sai = (kt || ql) && !d.split_from && d.doc_no ?   // tệp 272: thêm Chủ / QLT / Quản lý quán (máy chủ xét quán)
    lines.filter((l) => l.qty_invoice == null && gotOf(l) > 0) : [];
  const dich = lines.filter((l) => Number(l.qty_invoice || 0) > 0 && gotOf(l) < Number(l.qty_invoice));
  const uOf = (l) => (l.unit ? ' ' + l.unit : '');
  const tenBox = sai.length && dich.length ? html`<section class="card stack" style="gap:8px" id="hh-ten"><h2 style="margin:0">Món gõ sai tên?</h2>
      <div class="st-meta">Món nhân viên ghi mà hoá đơn kho không có. Nếu thật ra là một món trên hoá đơn (vd "cốt xả" = NƯỚC CỐT SẢ), chọn món đúng rồi bấm Gộp — món đó hết bị tính thừa / thiếu, phiếu hàng thừa bỏ món đó.</div>
      ${d.kt_at ? html`<div class="alert warn" style="margin:0">Kế toán đã đối soát xong lần nhận này — bấm <b>Mở lại</b> ở khung trên trước rồi mới gộp được.</div>` : ''}
      ${sai.map((l) => html`<div class="hh-ten-r"><span><b>${l.name}</b> ${q3(gotOf(l))}${uOf(l)}${l.split_qty != null ? html` <span class="st-meta">· đang chờ hoá đơn hàng thừa</span>` : ''}</span>
        <span class="hh-ten-in"><select class="input" id="hh-ten-${l.id}" aria-label="${l.name} là món nào trên hoá đơn"><option value="">— là món nào trên hoá đơn? —</option>
          ${dich.map((t) => html`<option value="${t.id}">${t.name} — hoá đơn ${q3(t.qty_invoice)}${uOf(t)}, đã nhận ${q3(gotOf(t))}</option>`)}</select>
        <button type="button" class="btn sm hh-ten-ok" data-line="${l.id}" ${d.kt_at ? 'disabled' : ''}>Gộp</button></span></div>`)}
      <div class="alert error" id="hh-ten-err" hidden></div></section>` : '';
  // tệp 272 (anh Tiến 03/12: "phiếu nào sai mở ra làm lại"): lần nhận không hoá đơn kiểu cũ — chọn lại món đúng từ Danh sách hàng hoá, số + ảnh giữ nguyên
  const chon = (kt || ql) && !d.doc_no && !d.split_from && d.kind === 'khong_hd' && !d.plan_at && d.state === 'cho_hoa_don';
  const HI = chon ? ((await rpc('app_hh_items').catch(() => null)) || {}).items || [] : [];
  const hiOn = HI.filter((x) => !x.off).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const dung = (l) => hiOn.some((x) => x.name === l.name && (x.code || null) === (l.code || null));
  const goiY = (l) => { const n = norm(l.name); return hiOn.filter((x) => { const m = norm(x.name); return n.length >= 2 && (m.includes(n) || n.includes(m) || n.split(' ').every((w) => m.includes(w))); }).slice(0, 5); };
  const sai2 = chon ? lines.filter((l) => l.qty_invoice == null) : [];
  const chonBox = sai2.length ? html`<section class="card stack" style="gap:8px" id="hh-chon"><h2 style="margin:0">Chọn lại món đúng</h2>
      <div class="st-meta">Lần nhận này nhân viên tự gõ tên món. Chọn lại đúng món trong Danh sách hàng hoá — số lượng và ảnh giữ nguyên; hoá đơn kho tới sau thì kế toán ghép tự khớp.</div>
      ${d.kt_at ? html`<div class="alert warn" style="margin:0">Kế toán đã đối soát xong lần nhận này — bấm <b>Mở lại</b> trước rồi mới chọn lại được.</div>` : ''}
      ${sai2.map((l) => { const g = goiY(l); return html`<div class="hh-ten-r"><span><b>${l.name}</b> ${q3(gotOf(l))}${uOf(l)}${dung(l) ? html` <span class="pill ok">đúng tên trong danh sách</span>` : ''}</span>
        ${dung(l) ? '' : html`<span class="hh-ten-in"><select class="input" id="hh-chon-${l.id}" aria-label="${l.name} là món nào trong danh sách"><option value="">— chọn món đúng —</option>
          ${g.length ? html`<optgroup label="Gợi ý">${g.map((x) => html`<option value="${x.key}">${x.name}${x.unit ? ' (' + x.unit + ')' : ''}</option>`)}</optgroup>` : ''}
          <optgroup label="Tất cả món">${hiOn.map((x) => html`<option value="${x.key}">${x.name}${x.unit ? ' (' + x.unit + ')' : ''}</option>`)}</optgroup></select>
        <button type="button" class="btn sm hh-chon-ok" data-line="${l.id}" ${d.kt_at ? 'disabled' : ''}>Lưu</button></span>`}</div>`; })}
      ${hiOn.length ? '' : html`<div class="alert warn" style="margin:0">Danh sách hàng hoá chưa có món — Chủ / Quản lý tổng / Kế toán thêm ở <a href="${qs(PHIEU, { ds: 1 })}">Danh sách hàng hoá</a>.</div>`}
      <div class="alert error" id="hh-chon-err" hidden></div></section>` : '';
  return {
    title: `Nhận hàng · ${d.branch_code}`,
    html: html`${HH_CSS}${HD_FIX}<div class="hh-wrap"><div class="page-head"><div><a href="${back}" class="st-meta">‹ Nhận hàng hoá</a><h1>${d.branch_code} · ${dmy(dayOf(d))}</h1>
        <div class="sub">${d.doc_no ? `Hoá đơn kho ${d.doc_no}` : 'Chưa có hoá đơn'}${d.received_by ? ` · ${d.received_by} nhận` : ''}${d.recon_by ? ` · ${d.recon_by} đối soát` : ''}</div></div></div>
      <section class="card stack" style="gap:8px" id="hh-head"><div class="hh-h"><b>${kindTxt(d)}</b><span class="pill ${st === 'xong' && !open ? 'ok' : 'warn'}">${st === 'xong' && open ? 'Còn hàng lệch' : STEP_TXT[st]}</span></div>
        ${stepBar(d)}${d.plan_at ? html`<div class="st-meta" id="hh-plan">${planInfo(d)}</div>` : ''}${truocTxt(d) ? html`<div class="alert warn" style="margin:0" id="hh-truoc-st">${truocTxt(d)}</div>` : ''}${d.split_from ? html`<div class="st-meta">Phiếu hàng thừa tách từ lần nhận <a href="${qs(HH, { id: d.split_from })}">${d.split_from_doc || '#' + d.split_from}</a>.${(kt || ql) && !d.doc_no ? ' Nếu món ở đây là món trên hoá đơn bị gõ sai tên, vào lần nhận gốc để gộp.' : ''}</div>` : ''}
        ${acts.length ? html`<div class="toolbar" style="gap:8px;flex-wrap:wrap">${acts}</div>` : ''}</section>
      ${money ? html`<section class="card stack" style="gap:8px" id="hh-hd"><h2 style="margin:0">Hoá đơn kho${d.doc_no ? ' ' + d.doc_no : ''}</h2>
        ${(d.files || []).length ? html`<div class="hh-file">Tệp gốc kho gửi: ${fileLinks(d.files)}</div>` : d.doc_no ? html`<div class="st-meta">Chưa lưu tệp gốc của hoá đơn này.</div>` : html`<div class="st-meta">Chưa ghép hoá đơn nên chưa có giá.</div>`}</section>` : ''}
      <section class="card stack" style="gap:8px"><h2 style="margin:0">Món</h2>${itemsTbl}
        ${(d.photos || []).length ? html`<div class="st-meta">Ảnh nhân viên chụp lúc nhận:</div>${photoThumbs(d.photos)}` : ''}
        ${d.deliv_path ? html`<div class="st-meta">Hoá đơn giao tài xế mang: <a target="_blank" rel="noopener" data-path="${d.deliv_path}">xem ảnh</a></div>` : d.deliv_note ? html`<div class="st-meta">Tài xế không mang hoá đơn giao: ${d.deliv_note}</div>` : ''}</section>
      ${buBox}${ktBox}${tenBox}${chonBox}
      ${lk.length ? html`<section class="card" id="hh-lech">${lechBox(lk, money)}${K ? html`<div class="st-meta" style="margin-top:6px"><a href="${qs(HH, { id: K.id })}">Xem phiếu hàng thừa ›</a></div>` : ''}</section>` : ''}
      ${historyBox(d.id)}</div>`,
    mount() {
      signLinks($('.hh-wrap')); wireHistory($('.hh-wrap'));
      const err = (m) => { const e = $('#hh-kt-err'); if (e) { e.textContent = m; e.hidden = false; } else showSaved(m, true); };
      $$('.hh-tick').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        try { await rpc(b.dataset.on ? 'app_gh_kt_uncheck' : 'app_gh_kt_check', { p_line: Number(b.dataset.line) }); rerender(); }
        catch (e) { b.disabled = false; err(e.message); }
      }));
      $$('.hh-bu-save').forEach((b) => b.addEventListener('click', async () => {
        const inp = $('#hh-bu-' + b.dataset.key); const q = numOf(inp?.value);
        const e = $('#hh-bu-err');
        if (q === null || q < 0) { if (e) { e.textContent = 'Nhập số tính là giao bù (0 nếu không phải hàng bù). Số lẻ gõ dấu phẩy, ví dụ 1,5.'; e.hidden = false; } return; }
        b.disabled = true;
        try { await rpc('app_gh_bu_link_set', { p_line: Number(b.dataset.line), p_followup: Number(b.dataset.fu), p_qty: q }); flash(q ? `Đã ghi ${String(q).replace('.', ',')} là hàng giao bù.` : 'Đã bỏ số tính là giao bù.', 'ok'); rerender(); }
        catch (x) { b.disabled = false; if (e) { e.textContent = x.message; e.hidden = false; } else showSaved(x.message, true); }
      }));
      $$('.hh-chon-ok').forEach((b) => b.addEventListener('click', async () => {   // tệp 272
        const e = $('#hh-chon-err'); const say = (m) => { e.textContent = m; e.hidden = false; };
        const l = lines.find((x) => x.id === Number(b.dataset.line)); const x = hiOn.find((y) => y.key === $('#hh-chon-' + b.dataset.line)?.value);
        if (!l) return; if (!x) { say(`Chọn "${l.name}" là món nào trong danh sách.`); return; }
        const khacDv = l.unit && x.unit && norm(l.unit) !== norm(x.unit) ? `\n(Đơn vị khác nhau: nhân viên ghi "${l.unit}", danh sách ghi "${x.unit}" — số giữ nguyên ${q3(gotOf(l))}.)` : '';
        if (!confirm(`Đổi "${l.name} ${q3(gotOf(l))}${uOf(l)}" thành "${x.name}"?${khacDv}`)) return;
        b.disabled = true; e.hidden = true;
        try { await rpc('app_gh_chon_lai', { p_line: l.id, p_key: x.key }); flash(`Đã đổi "${l.name}" thành ${x.name}.`, 'ok'); rerender(); }
        catch (y) { b.disabled = false; say(y.message); }
      }));
      $$('.hh-ten-ok').forEach((b) => b.addEventListener('click', async () => {
        const e = $('#hh-ten-err'); const say = (m) => { e.textContent = m; e.hidden = false; };
        const l = lines.find((x) => x.id === Number(b.dataset.line)); const t = lines.find((x) => x.id === Number($('#hh-ten-' + b.dataset.line)?.value));
        if (!l) return; if (!t) { say(`Chọn "${l.name}" là món nào trên hoá đơn.`); return; }
        const khacDv = l.unit && t.unit && norm(l.unit) !== norm(t.unit) ? `\n(Đơn vị khác nhau: nhân viên ghi "${l.unit}", hoá đơn ghi "${t.unit}" — số giữ nguyên ${q3(gotOf(l))}.)` : '';
        if (!confirm(`Gộp "${l.name} ${q3(gotOf(l))}${uOf(l)}" vào "${t.name}" trên hoá đơn?\n${t.name} sẽ thành đã nhận ${q3(gotOf(t) + gotOf(l))}${uOf(t)}; dòng "${l.name}" bỏ khỏi hàng thừa.${khacDv}`)) return;
        b.disabled = true; e.hidden = true;
        try { const r = await rpc('app_gh_ghep_ten', { p_line: l.id, p_target: t.id });
          flash(`Đã gộp "${l.name}" vào ${t.name}.${r && r.bo_phieu_thua ? ' Phiếu hàng thừa không còn món nào nên đã bỏ.' : ''}`, 'ok'); rerender(); }
        catch (x) { b.disabled = false; say(x.message); }
      }));
      $('#hh-kt-done')?.addEventListener('click', async (ev) => {
        ev.target.disabled = true;
        try { await rpc('app_gh_kt_done', { p_id: d.id }); flash('Kế toán đã đối soát xong lần nhận này.', 'ok'); rerender(); }
        catch (e) { ev.target.disabled = false; err(e.message); }
      });
      $('#hh-kt-reopen')?.addEventListener('click', async (ev) => {
        if (!confirm('Mở lại bước Kế toán đối soát của lần nhận này? Dấu khớp từng món vẫn giữ.')) return;
        ev.target.disabled = true;
        try { await rpc('app_gh_kt_reopen', { p_id: d.id }); flash('Đã mở lại bước Kế toán đối soát.'); rerender(); }
        catch (e) { ev.target.disabled = false; showSaved(e.message, true); }
      });
    },
  };
}

// ---------------------------------------------------------------- nhân viên: hàng đang tới cơ sở mình + kho còn nợ
// bộ lọc giữ trong lúc mở web (vào màn nhận hàng rồi quay lại vẫn còn); đổi cơ sở, sang ngày mới hoặc tải lại trang thì về Tất cả để không sót hàng
let SLOC = null;
async function staffPage(params, can) {
  const G = await rpc('app_gh_inbox', { p_branch: null });
  const { brs, br, BR } = await branchesFor(params, G, can);
  const [BI, DONE] = br ? await Promise.all([rpc('app_gh_bu_inbox', { p_branch: br }).catch(() => ({})), rpc('app_gh_staff_done', { p_branch: br }).catch(() => null)]) : [{}, []];
  const owed = BI.owed || [];
  // tt: cho = chưa nhận · nhan = đã nhận, chờ quản lý đối soát (mọi ngày; chỉ sửa được trong ngày nhận) · ds = đã đối soát 7 ngày gần nhất (chỉ xem)
  const tt = (d) => (d.recon_at ? 'ds' : d.state === 'dang_chuyen' ? 'cho' : 'nhan');
  const rows = [...(G.rows || []).filter((d) => d.branch_id === br), ...(DONE || [])];
  const nWait = (id) => (G.rows || []).filter((d) => d.branch_id === id && d.state === 'dang_chuyen').length;
  const dOf = (d) => (d.state === 'dang_chuyen' ? d.work_date : dayOf(d)) || '';
  const days = [...new Set(rows.map(dOf))].sort().reverse();
  const nOf = (k) => rows.filter((d) => tt(d) === k).length;
  const key = `${br}|${vnToday()}`;
  if (!SLOC || SLOC.key !== key) SLOC = { key, tt: '', hd: '', ngay: '', tim: '' };
  const F = SLOC; if (F.ngay && !days.includes(F.ngay)) F.ngay = '';
  const find = (d) => norm([d.doc_no || 'Chưa có hoá đơn', ...(d.lines || []).map((l) => `${l.name} ${l.code || ''}`)].join(' '));
  const un = (l) => (l.unit ? ' ' + l.unit : '');
  // một món của lần nhận đã đối soát: số hoá đơn · nhân viên nhận · quản lý chốt, lệch tính sau khi trừ phần là giao bù
  const lech = (d, l) => (d.doc_no ? Math.round((Number(l.qty || 0) - Number(l.bu || 0) - Number(l.qty_invoice || 0)) * 1000) / 1000 : 0);
  const line = (d, l) => { const x = tt(d) === 'ds' ? lech(d, l) : 0; const fix = tt(d) === 'ds' && l.qty_received != null && Number(l.qty) !== Number(l.qty_received);
    return html`<div class="hh-mon"><b>${l.name}</b><span class="st-meta">${tt(d) === 'ds'
      ? `${d.doc_no ? `Hoá đơn ${q3(l.qty_invoice ?? 0)} · ` : ''}Nhân viên nhận ${q3(l.qty_received ?? 0)} · Quản lý chốt ${q3(l.qty ?? 0)}${un(l)}${Number(l.bu) ? ` · trong đó ${q3(l.bu)} là giao bù` : ''}`
      : `Nhân viên nhận ${q3(l.qty_received ?? 0)}${un(l)}`}</span>${x < 0 ? html`<span class="pill off">Thiếu ${q3(-x)}</span>` : x > 0 ? html`<span class="pill warn">Thừa ${q3(x)}</span>` : ''}${fix ? html`<span class="pill warn">Quản lý sửa số</span>` : ''}</div>`; };
  const PILL = { cho: ['warn', 'Đang chuyển tới'], ds: ['ok', 'Đã đối soát'] };
  const card = (d) => { const k = tt(d); const nl = k === 'ds' ? (d.lines || []).filter((l) => lech(d, l)).length : 0;
    const [pc, pt] = PILL[k] || (d.staff_edit ? ['ok', 'Đã báo nhận — còn sửa được hôm nay'] : ['ok', 'Chờ quản lý đối soát']);
    const go = k === 'cho' ? (d.truoc_at && !d.truoc_recv_at ? 'NHẬN PHẦN MANG TRƯỚC ›' : d.truoc_recv_at ? 'NHẬN PHẦN CÒN LẠI ›' : 'NHẬN HÀNG ›') : d.staff_edit ? 'XEM / SỬA ›' : '';
    return html`<div class="card hh-card" data-tt="${k}" data-hd="${khd(d) ? 'khong' : 'co'}" data-ngay="${dOf(d)}" data-tim="${find(d)}"><div class="hh-h"><b>${d.branch_code} · ${d.doc_no || (d.plan_at ? 'Phiếu giao không hoá đơn' : 'Chưa có hoá đơn')}</b><span class="pill ${nl ? 'warn' : pc}">${pt}${nl ? ` · lệch ${nl} món` : ''}</span></div>${truocTxt(d) ? html`<div class="st-meta"><b>${truocTxt(d)}</b></div>` : ''}${d.plan_note && k === 'cho' ? html`<div class="st-meta">Ghi chú: ${d.plan_note}</div>` : ''}
      <div class="st-meta">${d.n_lines} món${d.ship_at ? ` · kho xuất ${String(d.ship_at).slice(11, 16)}` : ''}${d.received_by ? ` · ${d.received_by} nhận` : ''}${k === 'ds' ? ` · ${d.recon_by || 'Quản lý'} đối soát ${dmy(String(d.recon_at).slice(0, 10)).slice(0, 5)}` : ''}</div>${stepBar(d)}
      ${k === 'ds' || (k === 'nhan' && !d.staff_edit) ? html`<details class="hh-ct"><summary>Xem từng món</summary>${(d.lines || []).map((l) => line(d, l))}</details>` : ''}
      ${go && G.can_recv ? html`<a class="btn ${k === 'cho' ? '' : 'secondary'}" href="${qs(NHAN, { nhan: d.id })}">${go}</a>` : ''}</div>`; };
  // hàng chưa nhận đứng trên cùng, phần còn lại theo ngày
  const group = (list, pre) => [...new Set(list.map(dOf))].sort().reverse().map((day) => html`<div class="hh-day" data-g="${pre}${day}">${pre ? 'Chưa nhận · ' : ''}Ngày ${dmy(day)}</div>${list.filter((d) => dOf(d) === day).map(card)}`);
  const listHtml = [...group(rows.filter((d) => tt(d) === 'cho'), 'c'), ...group(rows.filter((d) => tt(d) !== 'cho'), '')];
  return {
    title: 'Nhận hàng hoá',
    html: html`${HH_CSS}<div class="hh-wrap"><div class="page-head"><div><h1>Nhận hàng hoá</h1><div class="sub">Hàng tới thì bấm Nhận hàng: chụp từng nhóm hàng, chọn món trong ảnh, chụp hoá đơn giao, xác nhận.</div></div></div>
      ${brs.length > 1 ? html`<nav class="branch-tabs" aria-label="Cơ sở">${brs.map((b) => html`<a class="${b.id === br ? 'on' : ''}" href="${qs(HH, { cn: b.id })}">${b.code}${nWait(b.id) ? html` <span class="badge">${nWait(b.id)}</span>` : ''}</a>`)}</nav>` : ''}
      ${G.can_recv && br ? html`<div class="st-meta" id="hh-nv-khd">Hàng tới mà không có trong danh sách dưới đây (chưa có phiếu): báo quản lý tạo phiếu giao, phiếu hiện ra thì mới nhận.</div>` : ''}
      ${owed.length ? html`<section class="card stack hh-owed" style="gap:6px" id="hh-owed"><b>Kho còn nợ ${owed.length} món của ${BR.code}</b>
        ${owed.slice(0, 6).map((o) => html`<div class="st-meta">• ${o.name} ${q3(o.left ?? o.qty)}${o.unit ? ' ' + o.unit : ''}${o.doc_no ? ` — từ phiếu ${o.doc_no}` : ''}</div>`)}
        <div class="st-meta">Nếu đếm thấy dư món nào ở trên thì có thể là hàng bù.</div><a class="btn sm" href="${qs(GB, { cn: br })}">Nhận hàng giao bù ›</a></section>` : ''}
      ${rows.length ? html`<section class="card stack hh-loc" id="hh-loc" aria-label="Bộ lọc">
        <nav class="hh-chips" aria-label="Tình trạng">${[['', 'Tất cả', rows.length], ['cho', 'Chưa nhận', nOf('cho')], ['nhan', 'Đã nhận', nOf('nhan')], ['ds', 'Đã đối soát', nOf('ds')]].map(([v, t, n]) => html`<button type="button" data-tt="${v}">${t} (${n})</button>`)}</nav>
        <div class="hh-loc-2"><select class="input" id="hh-loc-hd" aria-label="Hoá đơn"><option value="">Mọi hoá đơn</option><option value="co">Có hoá đơn</option><option value="khong">Không hoá đơn</option></select>
          <select class="input" id="hh-loc-ngay" aria-label="Ngày"><option value="">Mọi ngày</option>${days.map((x) => html`<option value="${x}">${dmy(x)}</option>`)}</select></div>
        <input class="input" id="hh-loc-tim" type="search" autocomplete="off" placeholder="Tìm số phiếu hoặc tên món" aria-label="Tìm số phiếu hoặc tên món">
        <div class="hh-h" id="hh-loc-on" hidden><span class="st-meta" id="hh-loc-n"></span><button type="button" class="btn sm secondary" id="hh-loc-xoa">Bỏ lọc</button></div></section>` : ''}
      <div class="card st-meta" id="hh-loc-0" hidden>Không có lần nhận nào khớp bộ lọc.</div>
      ${DONE === null ? html`<div class="st-meta">Chưa tải được phần đã đối soát — tải lại trang để thử lại.</div>` : ''}
      <div class="hh-list" id="hh-list">${rows.length ? listHtml : html`<div class="card st-meta">Không có hàng kho tổng nào đang chuyển tới ${BR.code || ''}.</div>`}</div></div>`,
    mount() {
      const box = $('#hh-loc'); if (!box) return;
      const hd = $('#hh-loc-hd'); const ngay = $('#hh-loc-ngay'); const tim = $('#hh-loc-tim');
      const paint = () => {
        const k = norm(F.tim).trim(); let n = 0; const on = new Set();
        $$('#hh-list .hh-card').forEach((c) => { const x = c.dataset;
          const ok = (!F.tt || x.tt === F.tt) && (!F.hd || x.hd === F.hd) && (!F.ngay || x.ngay === F.ngay) && (!k || x.tim.includes(k));
          c.hidden = !ok; if (ok) { n += 1; on.add((x.tt === 'cho' ? 'c' : '') + x.ngay); } });
        $$('#hh-list .hh-day').forEach((x) => { x.hidden = !on.has(x.dataset.g); });
        $$('#hh-loc [data-tt]').forEach((b) => { b.classList.toggle('on', b.dataset.tt === F.tt); b.setAttribute('aria-pressed', String(b.dataset.tt === F.tt)); });
        hd.value = F.hd; ngay.value = F.ngay; if (tim.value !== F.tim) tim.value = F.tim;
        $('#hh-loc-on').hidden = !(F.tt || F.hd || F.ngay || k); $('#hh-loc-n').textContent = `Đang lọc: hiện ${n} / ${rows.length} lần nhận`;
        $('#hh-loc-0').hidden = n > 0;
      };
      $$('#hh-loc [data-tt]').forEach((b) => b.addEventListener('click', () => { F.tt = b.dataset.tt; paint(); }));
      hd.addEventListener('change', () => { F.hd = hd.value; paint(); });
      ngay.addEventListener('change', () => { F.ngay = ngay.value; paint(); });
      tim.addEventListener('input', () => { F.tim = tim.value; paint(); });
      $('#hh-loc-xoa').addEventListener('click', () => { Object.assign(F, { tt: '', hd: '', ngay: '', tim: '' }); paint(); });
      paint();
    },
  };
}

const HD_FIX = html`<style>.hh-wrap .hd-file { margin: 0 8px 0 0; } .hh-wrap .photos { display: flex; flex-wrap: wrap; gap: 6px; } .hh-wrap .ph { margin: 0; } .hh-wrap .ph img { width: 72px; height: 96px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); }</style>`;
export const HH_CSS = html`<style>
  .hh-wrap { max-width: 860px; display: flex; flex-direction: column; gap: 12px; }
  .hh-tabs { margin-bottom: 2px; }
  .hh-pr { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center; border-top: 1px solid var(--line); padding-top: 6px; } .hh-pr-t { flex: 1 1 200px; min-width: 0; overflow-wrap: anywhere; } .hh-gach { text-decoration: line-through; color: var(--muted); }
  #hh-loc-nut { display: none; }
  @media (max-width: 600px) {
    .hh-tabs { flex-wrap: nowrap; } .hh-tabs a { padding: 10px 8px; font-size: 13px; flex: 1 1 auto; text-align: center; white-space: nowrap; }
    #hh-locq { padding: 10px !important; } #hh-locq .branch-tabs { flex-wrap: nowrap; gap: 5px; } #hh-locq .branch-tabs a { position: relative; flex: 1 1 auto; padding: 8px 2px; font-size: 13px; text-align: center; white-space: nowrap; }
    #hh-locq .branch-tabs .badge { position: absolute; top: -7px; right: -3px; }
    #hh-loc-nut { display: flex; justify-content: space-between; gap: 8px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ink-2); background: #fff; border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; min-height: 40px; align-items: center; cursor: pointer; }
    #hh-loc-c { display: none; } #hh-loc-c.mo { display: block; }
    #hh-locq .hh-chips { display: grid; grid-template-columns: minmax(0, .88fr) minmax(0, 1fr) minmax(0, 1.16fr); gap: 5px; } #hh-locq .hh-chips a { padding: 8px 1px; font-size: 12px; text-align: center; white-space: nowrap; letter-spacing: -.01em; }
    #hh-bu-link { padding: 10px 14px; }
    .hh-tools { gap: 8px; } .hh-tools > .btn, .hh-tools > details { flex: 1 1 100%; } .hh-tools > .btn { min-height: 44px; font-size: 14px; } #hh-nohd > summary { width: 100%; }
    .hh-wrap a.gh-khd { font-size: 13px; letter-spacing: 0; padding: 0 10px; min-height: 44px; white-space: nowrap; }
  }
  .hh-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .hh-chips a, .hh-chips button { font-family: inherit; cursor: pointer; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); background: #fff; color: var(--ink-2); font-weight: 600; font-size: 14px; text-decoration: none; }
  .hh-chips a.on, .hh-chips button.on { background: var(--sage-bg); color: var(--forest); border-color: var(--forest); }
  .hh-loc { gap: 8px; padding: 10px 12px; }
  .hh-loc-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .hh-loc-2 .input, .hh-loc > .input { width: 100%; min-width: 0; }
  .hh-wrap [hidden] { display: none !important; }
  .hh-list { display: flex; flex-direction: column; gap: 10px; }
  .hh-day { font-size: 14px; font-weight: 700; color: var(--forest); background: var(--sage-bg); padding: 6px 12px; border-radius: 8px; }
  .hh-day.hh-wait { background: #ffedd5; color: #9a3412; }
  .hh-card .hh-late { color: #b91c1c; white-space: nowrap; }
  .hh-card { display: flex; flex-direction: column; gap: 8px; color: inherit; text-decoration: none; padding: 14px 16px; }
  .hh-link { position: relative; } .hh-link:hover { border-color: var(--primary); }
  .hh-go { color: inherit; text-decoration: none; min-width: 0; } .hh-go::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
  .hh-pills { display: flex; gap: 4px; flex-wrap: wrap; }
  .hh-foot { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; } .hh-th { display: flex; gap: 4px; } .hh-th img { width: 52px; height: 40px; object-fit: cover; border-radius: 6px; background: var(--line-soft); }
  .hh-act { display: flex; gap: 8px; flex-wrap: wrap; margin-left: auto; position: relative; z-index: 1; } .hh-act:empty { display: none; } .hh-act .btn { width: auto; }
  .hh-tools { gap: 8px; flex-wrap: wrap; align-items: flex-start; } #hh-nohd > summary { list-style: none; } #hh-nohd > summary::-webkit-details-marker { display: none; }
  .hh-nohd-b { display: flex; gap: 6px; flex-wrap: wrap; padding-top: 8px; } .hh-nohd-b .btn { width: auto; } #hh-bu-link { display: block; text-decoration: none; font-weight: 700; color: var(--primary); }
  .hh-h { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .hh-h b { min-width: 0; overflow-wrap: anywhere; }
  .hh-steps { display: grid; gap: 4px; font-size: 12px; color: var(--muted); }
  .hh-steps div { border-top: 4px solid var(--line); padding-top: 3px; min-width: 0; overflow-wrap: anywhere; }
  .hh-steps .done { border-color: var(--ok-line); color: var(--ok-ink); }
  .hh-steps .now { border-color: var(--warn-line); color: var(--ink); font-weight: 700; }
  .hh-lk { background: var(--caramel-soft); border-radius: 10px; padding: 10px 12px; font-size: 14px; display: flex; flex-direction: column; gap: 4px; }
  .hh-lk-r { display: flex; gap: 6px; align-items: baseline; flex-wrap: wrap; }
  .hh-lk-r > span:last-child { min-width: 0; flex: 1; }
  .hh-rows { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; font-variant-numeric: tabular-nums; }
  .hh-rows > span:nth-child(odd) { color: var(--muted); }
  .hh-tbl { overflow-x: auto; }
  .hh-tbl table { width: 100%; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
  .hh-tbl th, .hh-tbl td { padding: 6px 8px; border-bottom: 1px solid var(--line-soft); text-align: right; white-space: nowrap; }
  .hh-tbl th:first-child, .hh-tbl td:first-child { text-align: left; white-space: normal; }
  .hh-tbl th { color: var(--muted); font-weight: 600; }
  .hh-tbl tr.lech td { background: var(--off-bg); }
  .hh-tbl tfoot td { font-weight: 700; border-bottom: none; }
  .hh-file { font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .hh-owed { border-color: var(--warn-line); background: var(--warn-bg); }
  .hh-ph { display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap; padding-top: 8px; border-top: 1px solid var(--line-soft); }
  .hh-ph img { width: 96px; height: 128px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); background: var(--line-soft); }
  .hh-ph-l { flex: 1 1 220px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .hh-kt-r { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .hh-kt-r > span { min-width: 0; overflow-wrap: anywhere; }
  .hh-bu-l { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px solid var(--line-soft); }
  .hh-bu-c { display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .hh-bu-in { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--muted); }
  .hh-bu-row { display: flex; gap: 8px; align-items: center; }
  .hh-bu-row .input { max-width: 120px; }
  .hh-ten-r { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px solid var(--line-soft); }   /* tệp 261 */
  .hh-ten-in { display: flex; gap: 8px; align-items: center; min-width: 0; } .hh-ten-in .input { flex: 1 1 auto; min-width: 0; max-width: 100%; } .hh-ten-in .btn { flex: 0 0 auto; width: auto; }
  #hh-ten [hidden] { display: none !important; }
  .hh-mon { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .hh-ct summary { cursor: pointer; font-weight: 600; color: var(--primary); padding: 6px 0; }
  .hh-ct .hh-mon { padding: 8px 0; border-top: 1px solid var(--line-soft); }
  .hh-ct .hh-mon .st-meta { flex: 1 1 100%; }
  .hh-ct .hh-mon b { min-width: 0; overflow-wrap: anywhere; }
  .hh-form { background: var(--caramel-soft); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
</style>`;
