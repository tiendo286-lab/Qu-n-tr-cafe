// Hàng hoá › Nhận hàng · Đối soát (bước 104; bước 106 thêm món ngoài phiếu, hoá đơn giao, xác nhận đối soát xong — anh Tiến chốt 15/11/2026).
//  * Nhận hàng (/hang-hoa/nhan): nhân viên CHỤP 1 nhóm hàng → CHỌN các món có trong ảnh (số tự điền = số phiếu, khác thì sửa + ghi chú)
//    → lặp tới hết món → GỬI BÁO NHẬN. Món kho quên giao: "Không nhận được" (số 0 + ghi chú). Nhận hàng KHÔNG có hoá đơn cũng ở đây.
//    Không cần mở phiếu chốt ca (máy chủ: app_gh_*, không gắn phiếu ca).
//  * Đối soát (/hang-hoa/doi-soat): quản lý đối soát THEO TỪNG ẢNH (ảnh có món lệch hiện trước) — "✓ Đúng cả ảnh" hoặc "Sai số" từng món.
//    Đối soát xong: món thiếu → "Chờ giao bù", món thừa → "Chờ hoá đơn bổ sung" ở tab Kiểm soát.
import { addDays, catalog, vnToday } from '../data.js?v=2026.12.22.12';
import { rpc, sb } from '../sb.js?v=2026.12.22.12';
import { dmy } from '../tien.js?v=2026.12.22.12';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.22.12';
import { BUCKET, signLinks, uploadFiles } from './ke_toan_hoa_don.js?v=2026.12.22.12';
import { historyBox, wireHistory } from '../hang_lich_su.js?v=2026.12.22.12';
import { csDuoc, csKhac } from '../hh_cs.js?v=2026.12.22.12';
const MAX_PER_PHOTO = 4;   // bước 132: mỗi ảnh nhận hàng tối đa 4 món (máy chủ cũng chặn)

export const perm = ['chot_ca', 'doi_soat', 'ke_toan'];
const LS_BR = 'ckBranch';
const lsGet = () => { try { return Number(localStorage.getItem(LS_BR)) || null; } catch (_) { return null; } };
const lsSet = (v) => { try { localStorage.setItem(LS_BR, String(v)); } catch (_) { /* bỏ qua */ } };
const draftGet = (id) => { try { return JSON.parse(localStorage.getItem('nhd:' + id) || '{}'); } catch (_) { return {}; } };
const draftSet = (id, v) => { try { localStorage.setItem('nhd:' + id, JSON.stringify(v)); } catch (_) { /* bỏ qua */ } };
const draftDel = (id) => { try { localStorage.removeItem('nhd:' + id); } catch (_) { /* bỏ qua */ } };
export const q3 = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 }));
// ô nhập số: đủ số lẻ (đợt 4, 22/12 — phiếu 0,0855 Kg điền 0,086 thì bị coi là khác phiếu, bắt ghi chú)
export const qIn = (n) => (n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 6 }));
// số gấp / kém từ 10 lần số so sánh → hỏi lại (đợt 4: gõ "1.500" ý là 1,5 thì máy hiểu 1500)
export const gap10 = (n, goc) => Number(goc) > 0 && Number(n) > 0 && (Number(n) >= 10 * Number(goc) || Number(n) * 10 <= Number(goc));
export const xa10 = (n, ...gs) => { const g = gs.filter((x) => Number(x) > 0); return g.length > 0 && g.every((x) => gap10(n, x)); };
export const hoiGap = (ten, n, goc, dv, nhan = 'phiếu') => confirm(`${ten}: ghi ${q3(n)} ${dv || ''}, ${nhan} ${q3(goc)} ${dv || ''} — chênh từ 10 lần trở lên. Có phải gõ nhầm dấu chấm / phẩy không?\n\nBấm OK nếu số đúng.`);
const noHd = (d) => d.state === 'cho_hoa_don' && !d.plan_at;   // tệp 271: phiếu giao tạo trước nhận như hàng có hoá đơn (so với số trên phiếu)
// Số lượng (anh Tiến chốt 29/11): dấu phẩy = số lẻ; dấu chấm theo sau đúng 3 chữ số = hàng nghìn ("4.517" = 4517); dấu chấm khác = số lẻ ("0.5" = nửa ký).
export const numOf = (v) => { let s = String(v ?? '').trim(); if (s === '') return null;
  if (s.includes(',') || /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s); return Number.isFinite(n) ? n : null; };
const NHAN = '#/hang-hoa/nhan'; const DS = '#/hang-hoa/doi-soat'; const HH = '#/hang-hoa';   // HH: trang Nhận hàng hoá mới — màn nhận hàng + màn đối soát quay về đây (anh Tiến 30/11)
export const qs = (base, o) => base + '?' + Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

// cơ sở: nhân viên chỉ thấy cơ sở mình làm (employee_branches); quản lý cơ sở thấy quán được giao việc hàng + quán của mình (22/12); Chủ / QLT / kế toán thấy tất cả
export async function branchesFor(params, G, can) {
  const cat = await catalog().catch(() => ({ activeBranches: [] }));
  let brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code, name: b.name }));
  const mine = new Set(G.my_branches || []);
  if (!can('doi_soat') && !can('ke_toan') && mine.size) brs = brs.filter((b) => mine.has(b.id));
  brs = await csDuoc(brs, mine);   // 22/12: quản lý cơ sở không thấy quán không được giao (trước đây chọn vào thì máy chủ báo "không làm ở cơ sở này")
  const has = (v) => brs.some((b) => String(b.id) === String(v));
  const br = has(params.cn) ? Number(params.cn) : has(lsGet()) ? lsGet() : (brs.find((b) => mine.has(b.id)) || brs[0])?.id;
  if (br) lsSet(br);
  return { brs, br, BR: brs.find((b) => b.id === br) || {} };
}

// ================================================================= TRANG
export async function render({ params, can }) {
  if (params.nhan) return receivePage(params.nhan === 'moi' ? 'moi' : Number(params.nhan), params, can);
  if (params.ds || params.xem) return reconPage(Number(params.ds || params.xem), !!params.ds && can('doi_soat'), can);
  // anh Tiến 30/11 "đưa sang rồi bỏ": danh sách Đối soát hàng + danh sách Nhận hàng cũ đã bỏ — app.js tự chuyển đường cũ sang trang Nhận hàng hoá
  return { title: 'Nhận hàng hoá', html: html`<div class="card st-meta">Danh sách này đã chuyển sang <a href="${HH}">Nhận hàng hoá ›</a></div>` };
}

// ---------------------------------------------------------------- nhân viên: nhận 1 lần giao — 3 bước (bước 106, anh Tiến chốt 15/11/2026)
//  1. Chụp hàng: chụp 1 nhóm → chọn món trong phiếu có trong ảnh (khác số thì sửa + ghi chú) + "Món KHÔNG có trong phiếu" (kho giao dư) → lặp tới hết.
//     Không hoá đơn (chưa có phiếu xuất trên web): chụp → ghi tên + số lượng → lặp (id = 'moi': phiếu tạo khi lưu ảnh đầu).
//  2. Hoá đơn giao: chụp tờ hoá đơn tài xế mang kèm (bắt buộc) — hoặc "Tài xế không mang hoá đơn giao" + ghi chú.
//  3. Xác nhận: ảnh hoá đơn giao + danh sách đã nhận trên web để so → "Đã nhận đủ hàng hoá giống hoá đơn" / "Xác nhận số thực nhận: thiếu / thừa như trên".
async function receivePage(id, params = {}, can = () => false) {
  const G = await rpc('app_gh_inbox', { p_branch: null });
  let d = null;
  if (id === 'moi') {
    const { BR } = await branchesFor({ cn: params.cn }, G, can);
    if (BR.id) d = { id: null, state: 'cho_hoa_don', kind: 'khong_hd', branch_id: BR.id, branch_code: BR.code, lines: [], photos: [], staff_edit: true, receive_note: null };
  } else d = (G.rows || []).find((y) => y.id === id);
  const cat = G.catalog || [];
  const back = d ? qs(HH, { cn: d.branch_id }) : HH;
  const why = !d ? 'Không tìm thấy lần giao này (quản lý đã đối soát xong, hoặc kế toán đã xoá phiếu).'
    : !G.can_recv ? 'Tài khoản của bạn không có quyền nhận hàng.'
      : d.state !== 'dang_chuyen' && !d.staff_edit && !G.can_recon ? 'Quản lý đã bắt đầu soát lần nhận này — muốn sửa thì nhờ quản lý Bỏ soát, hoặc kế toán / Chủ mở lại.' : '';
  if (why) return { title: 'Nhận hàng', html: html`${GH_CSS}<div class="gh-wrap"><div class="page-head"><h1>Nhận hàng</h1></div><div class="alert warn">${why} <a href="${back}">‹ Về Nhận hàng hoá</a></div></div>` };
  // tệp 338 (rà soát 19/12 mục 11): số đang đếm lưu cả trên máy chủ — đổi máy / hết pin / người khác mở tiếp không mất số.
  // Nháp chỉ dùng khi lần nhận chưa bị ai gửi / sửa sau lúc làm nháp (dấu "s") → nháp cũ không đè số đã gửi. Nháp trên máy chưa kịp lên máy chủ (u) được ưu tiên.
  const st0 = d.sua_at || d.received_at || '';
  const hop = (x) => !!(x && typeof x === 'object' && (x.s ?? '') === st0);
  const loc = draftGet(id); const SV = d.id ? await rpc('app_gh_nhap_get', { p_id: d.id }).catch(() => null) : null; const sv = SV && SV.nhap;
  const dr = hop(loc) && loc.u ? loc : hop(sv) ? sv : hop(loc) ? loc : {};
  const tiep = dr === sv && SV && sv.q && Object.keys(sv.q).length ? SV : null;   // đang tiếp số đếm dở lưu trên máy chủ
  const Q = {}; const N = {};   // số thực nhận / ghi chú từng món
  // 29/11: mở lại báo nhận đã gửi (nháp trên máy đã xoá) → lấy lại lý do lệch từng món từ ghi chú đã gửi ("Tên: phiếu 5, nhận 4 — lý do"), gửi lại không mất.
  const sentNote = (l) => { const seg = String(d.receive_note || '').split('; ').find((x) => x.startsWith(l.name + ':')); return seg && seg.includes(' — ') ? seg.split(' — ').slice(1).join(' — ') : ''; };
  d.lines.forEach((l) => { Q[l.id] = dr.q && dr.q[l.id] !== undefined ? dr.q[l.id] : d.state !== 'dang_chuyen' && l.qty_received !== null && l.qty_received !== undefined ? Number(l.qty_received) : null; N[l.id] = (dr.n && dr.n[l.id]) || sentNote(l); });
  // tệp 271 — mang trước một phần: p1 = nhận phần mang trước (chỉ món có số mang trước) · p2 = nhận nốt phần còn lại (ảnh chụp sau lúc nhận phần trước)
  const p1 = d.state === 'dang_chuyen' && !!d.truoc_at && !d.truoc_recv_at;
  const p2 = d.state === 'dang_chuyen' && !!d.truoc_recv_at;
  const conLai = (l) => Number(l.qty_invoice ?? 0) - Number(l.qty_truoc || 0);
  const LS = () => (p1 ? d.lines.filter((l) => Number(l.qty_truoc) > 0) : p2 ? d.lines.filter((l) => l.qty_invoice == null || conLai(l) > 0) : d.lines);
  let tSv = 0;
  const save = () => {
    const v = { q: Q, n: N, p: p1 ? 1 : p2 ? 2 : 0, s: seen };
    draftSet(d.id || id, { ...v, u: d.id ? 1 : 0 });
    if (!d.id) return;
    clearTimeout(tSv);
    tSv = setTimeout(() => { const j = JSON.stringify(v);
      rpc('app_gh_nhap_save', { p_id: d.id, p_nhap: JSON.parse(j) }).then(() => { const c = draftGet(d.id); if (c.u && JSON.stringify({ q: c.q, n: c.n, p: c.p, s: c.s }) === j) draftSet(d.id, { ...c, u: 0 }); }).catch(() => { /* mất mạng: nháp còn trên máy, lần sau lưu lại */ }); }, 500);
  };
  const xoaNhap = () => { clearTimeout(tSv); draftDel(d.id || id); if (d.id) rpc('app_gh_nhap_save', { p_id: d.id, p_nhap: null }).catch(() => { /* bỏ qua */ }); };
  if (dr.p !== undefined && dr.p !== (p1 ? 1 : p2 ? 2 : 0)) d.lines.forEach((l) => { Q[l.id] = null; N[l.id] = ''; });   // nháp của phần khác → bỏ
  const nh = noHd(d);
  const isEx = (l) => !nh && (l.qty_invoice === null || l.qty_invoice === undefined) && (l.qty_plan === null || l.qty_plan === undefined);   // món ngoài phiếu
  const has = (l) => Q[l.id] !== null && Q[l.id] !== undefined;
  const covered = () => { const s = new Set(); d.photos.filter((p) => !p2 || String(p.at || '') > String(d.truoc_recv_at)).forEach((p) => (p.lines || []).forEach((x) => s.add(x))); return s; };
  const done = (l) => has(l) && (Q[l.id] === 0 || covered().has(l.id));
  const base = (l) => Number((nh ? l.qty_received : p1 ? l.qty_truoc : p2 && l.qty_invoice != null ? conLai(l) : l.qty_invoice ?? l.qty_plan) ?? 0);   // số để so: phiếu xuất / phiếu giao / phần mang trước / phần còn lại / số đã ghi (không hoá đơn)
  const lab = nh ? 'đã ghi' : p1 ? 'mang trước' : p2 ? 'còn lại' : 'phiếu';
  const lech = (l) => !nh && has(l) && (isEx(l) ? Number(Q[l.id]) > 0 : Number(Q[l.id]) !== base(l));
  const lechTag = (l) => (isEx(l) ? html`<span class="pill off">ngoài phiếu</span>` : Number(Q[l.id]) === 0 ? html`<span class="pill warn">không nhận</span>`
    : Number(Q[l.id]) < base(l) ? html`<span class="pill warn">thiếu ${q3(base(l) - Number(Q[l.id]))}</span>` : html`<span class="pill info">thừa ${q3(Number(Q[l.id]) - base(l))}</span>`);
  const lechTxt = (l) => (isEx(l) ? `${l.name} ngoài phiếu ${q3(Q[l.id])} ${l.unit || ''}` : Number(Q[l.id]) === 0 ? `${l.name} không nhận ${q3(base(l))} ${l.unit || ''}`
    : `${l.name} ${Number(Q[l.id]) < base(l) ? 'thiếu' : 'thừa'} ${q3(Math.abs(Number(Q[l.id]) - base(l)))} ${l.unit || ''}`).trim();
  let seen = d.sua_at || d.received_at || '';   // tệp 243: dấu lúc mở trang — người khác ghi sau thì máy chủ báo tải lại; tệp 320: dấu = giờ sửa gần nhất (giờ nhận lần đầu giữ nguyên)
  const payload = () => d.lines.map((l) => ({ id: l.id, code: l.code, name: l.name, unit: l.unit, qty: Q[l.id] ?? l.qty_received }));
  // tệp 224: món kho đang nợ của cơ sở này — đếm thấy dư thì có thể là hàng bù (cứ ghi đúng số đếm được)
  const owed = d.branch_id && G.can_recv ? (((await rpc('app_gh_bu_inbox', { p_branch: d.branch_id }).catch(() => ({}))).owed) || []) : [];
  const refetch = async () => { const f = ((await rpc('app_gh_inbox', { p_branch: d.branch_id })).rows || []).find((x) => x.id === d.id); if (!f) throw new Error('Đã lưu nhưng không tải lại được phiếu — tải lại trang.'); return f; };

  return {
    title: 'Nhận hàng',
    html: html`${GH_CSS}<div class="gh-wrap" id="gh-recv"></div>`,
    mount() { draw(); },
  };

  function draw() {
    const L = LS(); const nDone = L.filter(done).length; const left = L.filter((l) => !done(l));
    const s1 = L.length > 0 && !left.length; const hasDeliv = p1 || !!(d.deliv_path || d.deliv_note);   // phần mang trước: không cần hoá đơn giao
    const lechs = L.filter(lech);
    const PH = d.photos.filter((p) => !p2 || String(p.at || '') > String(d.truoc_recv_at));   // phần còn lại: chỉ ảnh chụp sau lúc nhận phần mang trước
    const zeros = nh ? [] : L.filter((l) => !isEx(l) && Q[l.id] === 0);   // 29/11: món đã bấm "Không nhận được" — gỡ được bằng "Nhận lại"
    const box = $('#gh-recv'); if (!box) return;
    box.innerHTML = str(html`<div class="page-head"><div><a href="${back}" class="st-meta">‹ Nhận hàng hoá</a><h1>${p1 ? 'Nhận phần mang trước' : p2 ? 'Nhận phần còn lại' : 'Nhận hàng'} · ${d.doc_no || (d.plan_at ? 'phiếu giao không hoá đơn' : 'chưa có phiếu xuất')}</h1>
        <div class="sub">${d.branch_code} · ${dmy(G.today || vnToday())}${!d.id ? ' · chụp nhóm hàng đầu tiên rồi ghi tên + số lượng' : d.state !== 'dang_chuyen' ? (d.staff_edit ? ' · đã báo nhận, sửa được tới khi quản lý bắt đầu soát' : ' · đã báo nhận') : ''}</div>
        ${tiep ? html`<div class="st-meta" id="gh-tiep">Đang tiếp số đếm dở${tiep.by ? ` của ${tiep.by}` : ''} (lưu lúc ${String(tiep.at || '').slice(11, 16)}).</div>` : ''}</div><div id="saved-indicator" class="saved" role="status" hidden></div></div>
      ${owed.length ? html`<div class="alert warn" id="gh-owed"><b>Kho đang nợ ${owed.length} món của ${d.branch_code}:</b> ${owed.slice(0, 6).map((o) => `${o.name} ${q3(o.left ?? o.qty)}${o.unit ? ' ' + o.unit : ''} (từ lần nhận ${dmy(o.received_date || '').slice(0, 5)})`).join(' · ')}${owed.length > 6 ? ' …' : ''}.
        Nếu đếm thấy dư các món này thì có thể là hàng bù — cứ ghi đúng số đếm được.</div>` : ''}
      ${p1 ? html`<div class="alert warn" id="gh-p1">Bên giao chưa đi được: nhận trước <b>${L.length} món</b> nhân viên mang về. Phần còn lại bên giao mang tới thì nhận nốt trên cùng phiếu này.</div>` : ''}
      ${p2 ? html`<div class="alert info" id="gh-p2">Phần mang trước đã nhận${d.truoc_recv_by ? ` (${d.truoc_recv_by})` : ''}. Giờ nhận nốt phần bên giao mang tới.</div>` : ''}
      ${d.plan_at && d.plan_note ? html`<div class="st-meta">Ghi chú của quản lý: ${d.plan_note}</div>` : ''}
      <nav class="gh-steps" aria-label="Các bước"><span class="${s1 ? 'ok' : 'on'}">1. Chụp hàng${s1 ? ' ✓' : ''}</span>${p1 ? '' : html`<span class="${hasDeliv && s1 ? 'ok' : s1 ? 'on' : ''}">2. Hoá đơn giao${hasDeliv && s1 ? ' ✓' : ''}</span>`}<span class="${s1 && hasDeliv ? 'on' : ''}">${p1 ? '2' : '3'}. Xác nhận</span></nav>
      <div class="gh-prog"><b>${nh ? `Đã ghi ${L.length} món` : `Đã nhận ${nDone} / ${L.length} món`}</b><span class="pill ${lechs.length ? 'warn' : 'mute'}">${PH.length} ảnh${lechs.length ? ` · ${lechs.length} khác phiếu` : ''}</span></div>
      <div class="gh-bar"><i style="width:${L.length ? Math.round((nDone / L.length) * 100) : 0}%"></i></div>
      ${nh || left.length || !L.length ? html`<label class="gh-cam"><input type="file" accept="image/*" capture="environment" id="gh-shot" hidden><span class="gh-shot"></span><b>📷 ${!PH.length ? 'CHỤP 1 NHÓM HÀNG' : nh || !left.length ? 'Chụp nhóm tiếp' : `Chụp nhóm tiếp — còn ${left.length} món`}</b>
          <span class="st-meta">${nh ? 'Bày 1 nhóm hàng ra → chụp → ghi tên + số lượng các món trong ảnh' : 'Bày 1 nhóm hàng ra → chụp → chọn các món có trong ảnh'}</span></label>`
        : html`<label class="gh-more"><input type="file" accept="image/*" capture="environment" id="gh-shot" hidden>✓ Đã chụp hết ${L.length} món · <u>còn món ngoài phiếu? chụp thêm</u></label>`}
      <div id="gh-pick"></div>
      ${PH.length ? html`<section class="card stack" style="gap:6px"><b>Đã chụp <span class="st-meta">— bấm ảnh để xem / sửa số</span></b><div class="gh-thumbs">${PH.map((p, i) => html`<button type="button" class="gh-th ${(p.lines || []).some((x) => { const l = L.find((y) => y.id === x); return l && lech(l); }) ? 'warn' : ''}" data-ph="${p.id}"><img data-path="${p.path}" alt="Ảnh ${i + 1}"><span>ảnh ${i + 1} · ${(p.lines || []).length} món</span></button>`)}</div></section>` : ''}
      ${left.length ? html`<section class="card stack" style="gap:2px"><b>${nh ? 'Đã ghi, chưa có ảnh' : 'Chưa nhận'} (${left.length})</b>${left.map((l) => html`<div class="gh-li"><div class="grow"><b>${l.name}</b><span class="st-meta">${lab} ${q3(base(l))} ${l.unit || ''}${has(l) && Q[l.id] > 0 ? ' · đã đếm, chưa có ảnh' : !has(l) && covered().has(l.id) ? ' · đã có ảnh, chưa ghi số — chụp nhóm tiếp rồi tick ở "Món đã chụp ảnh", hoặc bấm ảnh để ghi số' : ''}</span></div>
          ${nh || isEx(l) ? '' : html`<button type="button" class="btn sm secondary gh-none" data-l="${l.id}">Không nhận được</button>`}</div>`)}</section>` : ''}
      ${zeros.length ? html`<section class="card stack" style="gap:2px" id="gh-zeros"><b>Không nhận được (${zeros.length})</b>${zeros.map((l) => html`<div class="gh-li"><div class="grow"><b>${l.name}</b><span class="st-meta">${lab} ${q3(base(l))} ${l.unit || ''} → ghi 0${N[l.id] ? ` · ${N[l.id]}` : ''}</span></div>
          <button type="button" class="btn sm secondary gh-undo" data-l="${l.id}">Nhận lại</button></div>`)}</section>` : ''}
      ${s1 && !hasDeliv ? html`<label class="gh-cam gh-cam2"><input type="file" accept="image/*" capture="environment" id="gh-dshot" hidden><span class="gh-shot"></span><b>📄 CHỤP HOÁ ĐƠN GIAO</b>
          <span class="st-meta">Tờ hoá đơn tài xế mang kèm hàng — chụp rõ cả tờ</span></label>
        <div style="text-align:center"><button type="button" class="btn secondary" id="gh-dnone">Tài xế không mang hoá đơn giao</button></div>` : ''}
      ${s1 && hasDeliv ? html`<section class="card stack" style="gap:8px" id="gh-step3"><div class="gh-ch"><b>Hoá đơn giao</b>
            <span><label class="btn sm secondary">${d.deliv_path ? 'Chụp lại' : 'Chụp hoá đơn'}<input type="file" accept="image/*" capture="environment" id="gh-dshot" hidden></label>${d.deliv_path ? '' : html` <button type="button" class="btn sm secondary" id="gh-dnone">Sửa ghi chú</button>`}</span></div>
          ${d.deliv_path ? html`<a target="_blank" rel="noopener" class="gh-inv"><img class="gh-prev" data-path="${d.deliv_path}" alt="Ảnh hoá đơn giao"><span>🔍 bấm để phóng to</span></a>`
            : html`<div class="alert warn" style="margin:0">Tài xế không mang hoá đơn giao: ${d.deliv_note}<br><span class="st-meta">Kế toán sẽ tải hoá đơn bù thì quản lý mới đối soát xong.</span></div>`}
        </section>
        <section class="card stack" style="gap:6px"><b>Danh sách đã nhận trên web <span class="st-meta">— so từng dòng với hoá đơn giao</span></b>
          <div>${L.map((l) => html`<div class="gh-cmp"><span class="grow">${l.name}${isEx(l) ? '' : ''}</span><b>${q3(Q[l.id])} ${l.unit || ''}</b>${lech(l) ? lechTag(l) : ''}</div>`)}</div>
          <div class="st-meta">Ghi sai? Bấm vào ảnh đã chụp ở trên để sửa số, hoặc chụp thêm món.</div></section>
        ${nh ? html`<input class="input sm" id="gh-anote" value="${d.receive_note || ''}" placeholder="Ghi chú (không bắt buộc)" aria-label="Ghi chú">` : ''}
        ${lechs.length ? html`<div class="gh-warnbox"><b>Có ${lechs.length} món khác hoá đơn:</b><br>${lechs.map(lechTxt).join(' · ')}</div>`
          : html`<div class="gh-okbox"><b>✓ ${nh ? `${L.length} món đã ghi` : `Khớp hoá đơn — ${L.length}/${L.length} món`}</b></div>`}
        <button type="button" class="btn gh-big gh-ok" id="gh-send">${p1 ? 'ĐÃ NHẬN PHẦN MANG TRƯỚC' : lechs.length ? 'XÁC NHẬN SỐ THỰC NHẬN: THIẾU / THỪA NHƯ TRÊN' : 'ĐÃ NHẬN ĐỦ HÀNG HOÁ GIỐNG HOÁ ĐƠN'}</button>` : ''}`);
    signLinks(box);
    $('#gh-shot')?.addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) pick(f); });
    $('#gh-dshot')?.addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) delivShot(f); });
    $('#gh-dnone')?.addEventListener('click', delivNone);
    $$('.gh-none', box).forEach((b) => b.addEventListener('click', () => none(L.find((l) => l.id === Number(b.dataset.l)))));
    $$('.gh-undo', box).forEach((b) => b.addEventListener('click', () => { const lid = Number(b.dataset.l); Q[lid] = null; N[lid] = ''; save(); draw(); }));
    $$('.gh-th', box).forEach((b) => b.addEventListener('click', () => photoBox(d.photos.find((p) => p.id === Number(b.dataset.ph)))));
    $('#gh-send')?.addEventListener('click', send);
  }

  // bước 2: ảnh hoá đơn giao / không có hoá đơn giao
  async function delivShot(file) {
    showSaved('Đang tải ảnh hoá đơn giao…');
    try {
      await uploadFiles(`gh${d.id}`, [file], async (path) => {
        const old = await rpc('app_gh_deliv', { p_id: d.id, p_path: path, p_note: null });
        if (old) sb.storage.from(BUCKET).remove([old]).catch(() => {});
        d.deliv_path = path; d.deliv_note = null;
      });
      showSaved('Đã lưu ảnh hoá đơn giao'); draw(); $('#gh-step3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { showSaved(e.message, true); }
  }
  function delivNone() {
    const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Tài xế không mang hoá đơn giao</h2>
      <div class="st-meta">Vẫn gửi được. Kế toán sẽ phải tải <b>hoá đơn bù</b> thì quản lý mới đối soát xong.</div>
      <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" value="${d.deliv_note || ''}" placeholder="vd: tài xế quên phiếu" autocomplete="off"></label><div class="gh-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
    const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', async (e) => { e.preventDefault(); const nt = f.nt.value.trim();
      if (!nt) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao không có hoá đơn giao.</div>`); return; }
      try { const old = await rpc('app_gh_deliv', { p_id: d.id, p_path: null, p_note: nt }); if (old) sb.storage.from(BUCKET).remove([old]).catch(() => {});
        d.deliv_path = null; d.deliv_note = nt; dl.close(); draw(); }
      catch (er) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
  }

  // bước 1: chọn các món có trong ảnh vừa chụp (+ món ngoài phiếu / món ghi tay khi chưa có phiếu xuất)
  function pick(file) {
    const cov = covered(); const L = LS().filter((l) => !cov.has(l.id) && Q[l.id] !== 0);
    const LC = LS().filter((l) => cov.has(l.id) && Q[l.id] !== 0);   // tệp 338: cả món đã có ảnh mà chưa có số (nháp mất) — tick lại ghi số   // đợt 4: món đã chụp — hàng một món để nhiều chỗ thì tick thêm ở ảnh sau (trước: phải thêm "món ngoài phiếu" → trùng món)
    const selRow = (l) => html`<div class="gh-sel" data-l="${l.id}"><label class="gh-chk"><input type="checkbox" class="gh-c"><span><b>${l.name}</b><span class="st-meta">${lab} ${q3(base(l))} ${l.unit || ''}${cov.has(l.id) ? (Q[l.id] != null ? ` · đã ghi ${q3(Q[l.id])}` : ' · đã có ảnh, chưa ghi số') : ''}</span></span></label>
          <input class="input sm gh-q" inputmode="decimal" autocomplete="off" disabled aria-label="Số thực nhận ${l.name}"></div><div class="gh-note" data-n="${l.id}" hidden><input class="input sm" value="${cov.has(l.id) ? N[l.id] || '' : ''}" placeholder="Ghi chú (bắt buộc): vd thiếu 1 bao…" aria-label="Ghi chú ${l.name}"></div>`;
    const url = URL.createObjectURL(file);
    const box = $('#gh-pick');
    box.innerHTML = str(html`<section class="card stack gh-pickc" style="gap:8px"><img class="gh-prev" src="${url}" alt="Ảnh vừa chụp">
      <datalist id="gh-cat">${cat.map((c) => html`<option value="${c.name}">${c.unit || ''}</option>`)}</datalist>
      ${nh ? html`<b>Món có trong ảnh này</b><span class="st-meta">Gõ vài chữ để chọn tên món từng nhận, ghi số lượng. Ảnh có nhiều món thì bấm "+ Thêm món".</span>
        <div class="gh-nrs">${nrow()}</div><button type="button" class="btn sm secondary gh-nadd" style="align-self:flex-start">+ Thêm món</button>
        ${L.length ? html`<b>Hoặc tick món đã ghi trước (chưa có ảnh)</b>` : ''}`
      : html`<b>Món trong phiếu có trong ảnh này?</b><span class="st-meta">Tick món → số tự điền bằng số phiếu. Đếm khác thì sửa số và ghi chú.</span>`}
      <div>${L.map(selRow)}</div>
      ${LC.length ? html`<div class="gh-cov"><b>Món đã chụp ảnh</b><span class="st-meta">Một món để nhiều chỗ (chụp nhiều ảnh) thì tick thêm ở đây và ghi <b>TỔNG</b> số đã nhận của món — không thêm ở "Món KHÔNG có trong phiếu".</span><div>${LC.map(selRow)}</div></div>` : ''}
      ${!nh && !p1 ? html`<div class="gh-extra"><b>+ Món KHÔNG có trong phiếu</b><span class="st-meta">Kho giao dư món ngoài phiếu thì ghi ở đây (tên + ĐVT + số lượng).</span>
        <div class="gh-nrs"></div><button type="button" class="btn sm secondary gh-nadd" style="align-self:flex-start">+ Thêm món ngoài phiếu</button></div>` : ''}
      <div class="gh-max st-meta" hidden>Mỗi ảnh tối đa ${MAX_PER_PHOTO} món — chụp ảnh khác cho các món còn lại.</div>
      <div class="gh-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" id="gh-pc">Huỷ ảnh</button><button type="button" class="btn sm gh-ok" id="gh-ps">✓ Lưu ảnh</button></div></section>`);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const freeRows = () => $$('.gh-nr', box).map((r) => { const nm = r.querySelector('.gh-nn').value.trim(); const hit = cat.find((c) => c.name.toLowerCase() === nm.toLowerCase());
      return { code: hit ? hit.code : null, name: nm, unit: r.querySelector('.gh-nu').value.trim(), qty: numOf(r.querySelector('.gh-nq').value) }; }).filter((l) => l.name || l.qty !== null);
    const upd = () => {
      let n = 0;
      $$('.gh-sel', box).forEach((row) => {
        const l = d.lines.find((x) => x.id === Number(row.dataset.l)); const c = row.querySelector('.gh-c'); const qi = row.querySelector('.gh-q'); const nb = box.querySelector(`.gh-note[data-n="${l.id}"]`);
        qi.disabled = !c.checked; if (c.checked && qi.value === '') qi.value = qIn(cov.has(l.id) && Q[l.id] != null ? Q[l.id] : base(l)); if (!c.checked) qi.value = '';
        const diff = !nh && c.checked && numOf(qi.value) !== null && numOf(qi.value) !== base(l);
        qi.classList.toggle('gh-w', diff); nb.hidden = !diff; if (c.checked) n++;
      });
      n += freeRows().length;
      // bước 132: mỗi ảnh tối đa 4 món — đủ thì khoá ô còn lại, ẩn "+ Thêm món"
      const full = n >= MAX_PER_PHOTO;
      $$('.gh-sel .gh-c', box).forEach((c) => { c.disabled = full && !c.checked; c.closest('.gh-sel').classList.toggle('gh-off', c.disabled); });
      $$('.gh-nadd', box).forEach((b) => { b.style.display = full ? 'none' : ''; });
      box.querySelector('.gh-max').hidden = !full;
      $('#gh-ps').textContent = n ? `✓ Lưu ảnh · ${n}/${MAX_PER_PHOTO} món` : '✓ Lưu ảnh';
    };
    $$('.gh-nadd', box).forEach((b) => b.addEventListener('click', () => { b.previousElementSibling.insertAdjacentHTML('beforeend', str(nrow())); b.previousElementSibling.lastElementChild.querySelector('input')?.focus(); upd(); }));
    box.addEventListener('change', (e) => { if (e.target.classList.contains('gh-nn')) { const hit = cat.find((c) => c.name.toLowerCase() === e.target.value.trim().toLowerCase()); const u = e.target.closest('.gh-nr').querySelector('.gh-nu'); if (hit && hit.unit) { u.value = hit.unit; u.readOnly = true; u.title = 'ĐVT theo phiếu kho'; } else if (u.readOnly) { u.readOnly = false; u.value = ''; u.title = ''; } } });   // đợt 4: món kho từng giao → ĐVT theo kho, không sửa
    box.addEventListener('change', upd); box.addEventListener('input', upd);
    // 29/11: món ghi tay của ảnh này đã lưu lên máy chủ (rồi tải ảnh lỗi) → bấm lưu lại KHÔNG tạo lần nữa; Huỷ ảnh thì gỡ món ngoài phiếu vừa tạo.
    let made = null;
    $('#gh-pc').addEventListener('click', async (ev) => {
      if (made && made.length && !nh) {
        ev.target.disabled = true;
        try { for (const lid of made) await rpc('app_gh_extra_del', { p_line: lid }); d.lines = d.lines.filter((l) => !made.includes(l.id)); made.forEach((lid) => { delete Q[lid]; delete N[lid]; }); }
        catch (e) { ev.target.disabled = false; box.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); return; }
      }
      URL.revokeObjectURL(url); if (made && made.length) { save(); draw(); } else box.innerHTML = '';
    });
    $('#gh-ps').addEventListener('click', async (ev) => {
      const picked = $$('.gh-sel', box).filter((row) => row.querySelector('.gh-c').checked).map((row) => {
        const l = d.lines.find((x) => x.id === Number(row.dataset.l)); const qv = numOf(row.querySelector('.gh-q').value); const nt = box.querySelector(`.gh-note[data-n="${l.id}"] input`).value.trim();
        return { l, qv, nt };
      });
      const err = (m) => { box.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${m}</div>`); };
      const free = freeRows();
      if (!picked.length && !free.length) { err(nh ? 'Ghi ít nhất 1 món có trong ảnh (tên + số lượng).' : 'Tick ít nhất 1 món có trong ảnh (hoặc ghi món ngoài phiếu).'); return; }
      if (free.some((l) => !l.name || !(l.qty > 0))) { err('Mỗi món cần tên và số lượng lớn hơn 0.'); return; }
      if (picked.length + free.length > MAX_PER_PHOTO) { err(`Mỗi ảnh tối đa ${MAX_PER_PHOTO} món — chụp ảnh khác cho các món còn lại.`); return; }
      const bad = picked.find((x) => x.qv === null || x.qv < 0); if (bad) { err(`Nhập số thực nhận cho ${bad.l.name}.`); return; }
      const zero = picked.find((x) => x.qv === 0); if (zero) { err(`${zero.l.name}: số 0 thì không chọn trong ảnh — bấm "Không nhận được".`); return; }
      const noN = picked.find((x) => !nh && x.qv !== base(x.l) && !x.nt); if (noN) { err(`Ghi chú cho ${noN.l.name} (số khác phiếu).`); return; }
      // đợt 4 (rà soát 19/12 mục 13): món ngoài phiếu trùng món đã có / đã ghi → tick món đó; ĐVT không có chữ số (vd "Kg0,5")
      if (!made) {
        const nmz = (x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const trung = free.find((f, k) => d.lines.some((l) => nmz(l.name) === nmz(f.name) || (f.code && l.code && String(f.code).toUpperCase() === String(l.code).toUpperCase())) || free.some((g, j) => j < k && nmz(g.name) === nmz(f.name)));
        if (trung) { err(`Món "${trung.name}" đã có trong phiếu${nh ? ' (đã ghi)' : ''} — tick món đó${LC.length ? ' (đã chụp thì ở khung "Món đã chụp ảnh")' : ''} và ghi tổng số thực nhận, không thêm lần nữa.`); return; }
        if (free.some((f) => /\d/.test(f.unit))) { err('ĐVT chỉ ghi chữ (vd: Kg, Hộp, Chai) — số lượng ghi ở ô bên cạnh.'); return; }
      }
      const gp = picked.find((x) => !nh && gap10(x.qv, base(x.l))); if (gp && !hoiGap(gp.l.name, gp.qv, base(gp.l), gp.l.unit)) return;
      ev.target.disabled = true; ev.target.textContent = 'Đang tải ảnh…';
      try {
        let newIds = made || [];
        if (made) { if (made.some((x) => !d.lines.some((l) => l.id === x))) d.lines = (await refetch()).lines; }   // món ghi tay đã lưu ở lần bấm trước — chỉ tải lại ảnh
        else if (free.length && nh) {   // chưa có phiếu xuất: lưu món mới trước (tạo phiếu ở ảnh đầu) để có mã món gắn vào ảnh
          const before = new Set(d.lines.map((l) => l.id)); const pl = payload();
          picked.forEach((x) => { const y = pl.find((z) => z.id === x.l.id); if (y) y.qty = x.qv; });
          const nid = await rpc('app_gh_receipt_save', { p_id: d.id, p_branch: d.branch_id, p_lines: [...pl, ...free], p_note: d.receive_note || null, p_seen: seen });
          if (!d.id) { d.id = nid; try { history.replaceState(null, '', qs(NHAN, { nhan: nid })); } catch (_) { /* bỏ qua */ } }
          const fresh = await refetch(); seen = fresh.sua_at || fresh.received_at || '';
          d.lines = fresh.lines; newIds = fresh.lines.filter((l) => !before.has(l.id)).map((l) => l.id);
        } else if (free.length) {   // có phiếu xuất: món ngoài phiếu
          newIds = ((await rpc('app_gh_extra_add', { p_id: d.id, p_lines: free })) || []).map(Number); made = newIds;
          d.lines = (await refetch()).lines;
        }
        d.lines.forEach((l) => { if (newIds.includes(l.id)) { Q[l.id] = Number(l.qty_received); N[l.id] = ''; } });
        if (free.length) { made = newIds; $$('.gh-nr input', box).forEach((i) => { i.disabled = true; }); $$('.gh-nadd', box).forEach((b) => { b.hidden = true; }); }
        const ids = [...picked.map((x) => x.l.id), ...newIds];
        await uploadFiles(`gh${d.id}`, [file], async (path) => {
          const pid = await rpc('app_gh_photo_add', { p_id: d.id, p_path: path, p_lines: ids });
          d.photos.push({ id: pid, path, lines: ids, at: '9999' });   // ảnh vừa chụp: luôn tính là sau lúc nhận phần mang trước
        });
        picked.forEach((x) => { Q[x.l.id] = x.qv; N[x.l.id] = x.nt; }); save();
        URL.revokeObjectURL(url); showSaved(`Đã lưu ảnh ${d.photos.length} · ${ids.length} món`); draw();
      } catch (e) { ev.target.disabled = false; ev.target.textContent = '✓ Lưu ảnh'; err(e.message); }
    });
    upd();
  }
  // món không có trong thùng hàng
  function none(l) {
    const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Không nhận được</h2>
      <div><b>${l.name}</b> · ${lab} ${q3(base(l))} ${l.unit || ''} → ghi nhận <b>0</b></div>
      <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" placeholder="vd: không có trong thùng hàng" autocomplete="off"></label><div class="gh-err"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Ghi số 0</button></div></form>`);
    const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (e) => { e.preventDefault(); if (!f.nt.value.trim()) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Ghi chú lý do.</div>`); return; }
      Q[l.id] = 0; N[l.id] = f.nt.value.trim(); save(); dl.close(); draw(); });
  }
  // xem / sửa 1 ảnh đã chụp
  function photoBox(p) {
    const L = d.lines.filter((l) => (p.lines || []).includes(l.id));
    const dl = dialog(html`<form class="stack" style="gap:8px;width:min(460px, calc(100vw - 40px))"><a target="_blank" rel="noopener"><img class="gh-prev" data-path="${p.path}" alt="Ảnh đã chụp"></a>
      <b>Các món trong ảnh</b>${L.map((l) => html`<div class="gh-sel" data-l="${l.id}"><span class="grow"><b>${l.name}</b><span class="st-meta">${isEx(l) ? 'ngoài phiếu' : `${lab} ${q3(base(l))}`} ${l.unit || ''}</span></span><input class="input sm gh-q" inputmode="decimal" value="${qIn(Q[l.id])}" aria-label="Số thực nhận ${l.name}"></div>
        <div class="gh-note" data-n="${l.id}" ${nh || isEx(l) ? 'hidden' : ''}><input class="input sm" value="${N[l.id] || ''}" placeholder="Ghi chú khi số khác phiếu"></div>`)}
      <div class="gh-err"></div>
      <div class="toolbar" style="justify-content:space-between"><button type="button" class="btn sm secondary danger" id="gh-pdel">Xoá ảnh</button><span><button type="button" class="btn sm secondary" data-x>Đóng</button> <button class="btn sm" type="submit">Lưu</button></span></div></form>`);
    signLinks(dl);
    const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
    f.addEventListener('submit', (e) => { e.preventDefault();
      for (const l of L) { const qv = numOf(f.querySelector(`.gh-sel[data-l="${l.id}"] .gh-q`).value); const nt = f.querySelector(`.gh-note[data-n="${l.id}"] input`).value.trim();
        if (qv === null || qv <= 0) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${l.name}: nhập số lớn hơn 0 (không có hàng thì xoá ảnh, chọn "Không nhận được").</div>`); return; }
        if (!nh && !isEx(l) && qv !== base(l) && !nt) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Ghi chú cho ${l.name} (số khác phiếu).</div>`); return; }
        Q[l.id] = qv; N[l.id] = nt; }
      save(); dl.close(); draw(); });
    dl.querySelector('#gh-pdel').addEventListener('click', async () => {
      const others = new Set(d.photos.filter((x) => x.id !== p.id).flatMap((x) => x.lines || []));
      const gone = d.lines.filter((l) => (p.lines || []).includes(l.id) && (nh || isEx(l)) && !others.has(l.id));   // món ghi tay chỉ có trong ảnh này → xoá theo ảnh
      const rest = d.lines.filter((l) => !gone.includes(l));
      if (nh && !rest.length) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Phiếu cần ít nhất 1 món — chụp nhóm khác trước rồi mới xoá ảnh này.</div>`); return; }
      if (!confirm(gone.length ? `Xoá ảnh này và ${gone.length} món ghi trong ảnh (${gone.map((l) => l.name).join(', ')})?` : 'Xoá ảnh này? Các món trong ảnh quay lại "chưa nhận".')) return;
      try {
        if (nh) { await rpc('app_gh_receipt_save', { p_id: d.id, p_branch: d.branch_id, p_lines: payload().filter((x) => rest.some((l) => l.id === x.id)), p_note: d.receive_note || null, p_seen: seen }); { const f = await refetch(); seen = f.sua_at || f.received_at || ''; } }   // lưu món trước: bị báo tải lại thì ảnh còn nguyên
        const path = await rpc('app_gh_photo_del', { p_photo: p.id }); if (path) await sb.storage.from(BUCKET).remove([path]); d.photos = d.photos.filter((x) => x.id !== p.id);
        if (nh) d.lines = rest;
        else { for (const l of gone) await rpc('app_gh_extra_del', { p_line: l.id }); d.lines = rest; }
        dl.close(); draw();
      }
      catch (e) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); }
    });
  }
  function nrow() { return html`<div class="gh-nr"><input class="input sm gh-nn" list="gh-cat" placeholder="Tên món" aria-label="Tên món"><input class="input sm gh-nu" placeholder="ĐVT" aria-label="Đơn vị"><input class="input sm gh-nq" inputmode="decimal" placeholder="SL" aria-label="Số lượng"></div>`; }
  async function send(ev) {
    const L = LS();
    if (L.some((l) => !done(l))) { showSaved('Còn món chưa nhận.', true); return; }
    if (!p1 && !d.deliv_path && !d.deliv_note) { showSaved('Chụp hoá đơn giao trước khi gửi.', true); return; }
    const notes = L.filter((l) => lech(l) || (Q[l.id] === 0 && N[l.id])).map((l) => (isEx(l) ? `${l.name}: ngoài phiếu, nhận ${q3(Q[l.id])}` : `${l.name}: ${lab} ${q3(base(l))}, nhận ${q3(Q[l.id])}${N[l.id] ? ' — ' + N[l.id] : ''}`));
    ev.target.disabled = true;
    try {
      if (p1) {   // tệp 271: nhận phần mang trước — chưa xong lần nhận, chờ phần còn lại
        await rpc('app_hh_truoc_nhan', { p_id: d.id, p_lines: L.map((l) => ({ id: l.id, qty: Q[l.id] })), p_note: notes.join('; ') || null });
        xoaNhap(); flash('Đã nhận phần mang trước — bên giao mang phần còn lại tới thì nhận nốt trên phiếu này.', 'ok'); location.hash = back; return;
      }
      const tong = (l) => (p2 ? Number(l.qty_truoc_nhan || 0) + Number(Q[l.id] ?? 0) : Q[l.id]);   // phần còn lại: cộng phần mang trước đã nhận
      const r = nh
        ? (await rpc('app_gh_receipt_save', { p_id: d.id, p_branch: d.branch_id, p_lines: payload(), p_note: ($('#gh-anote')?.value ?? d.receive_note ?? '').trim() || null, p_seen: seen }), { mismatch: 0, nohd: true })
        : await rpc('app_gh_receive', { p_id: d.id, p_lines: d.lines.map((l) => ({ id: l.id, qty: p2 && !L.includes(l) ? Number(l.qty_truoc_nhan || 0) : tong(l) })), p_note: notes.join('; '), p_seen: seen });
      xoaNhap();
      flash(r.nohd ? 'Đã lưu phiếu nhận hàng — chờ kế toán ghép phiếu xuất.' : d.plan_at && !d.doc_no ? (r.mismatch ? `Đã gửi báo nhận — ${r.mismatch} món khác phiếu giao, đã báo quản lý. Chờ kế toán ghép hoá đơn kho.` : 'Đã gửi báo nhận — đủ như phiếu giao. Chờ kế toán ghép hoá đơn kho.') : r.mismatch ? `Đã gửi báo nhận — ${r.mismatch} món khác phiếu, đã báo quản lý.` : 'Đã gửi báo nhận — nhận đủ hàng giống hoá đơn.', r.mismatch ? 'warn' : 'ok');
      location.hash = back;
    } catch (e) { ev.target.disabled = false; showSaved(e.message, true); }
  }
}

// ---------------------------------------------------------------- Đối soát 1 lần giao (bước 106): ① món lệch + ngoài phiếu xem trước · ② món khớp theo ảnh · ③ Xác nhận xong
async function reconPage(id, editable0, can) {
  let d = null;
  const find = async () => {
    const G = await rpc('app_gh_inbox', { p_branch: null }).catch(() => null);
    const x0 = G && (G.rows || []).find((r) => r.id === id); if (x0) return x0;
    let m = vnToday().slice(0, 7);
    for (let k = 0; k < 3; k++) {
      const D = await rpc('app_nh_list', { p_month: m, p_branch: null }).catch(() => null);
      const x = D && [...(D.rows || []), ...(D.open || [])].find((r) => r.id === id); if (x) return x;
      m = addDays(m + '-01', -1).slice(0, 7);
    }
    for (const f of ['app_gh_lech_open', 'app_gh_kt_todo', 'app_gh_bu_pending']) { const x = ((await rpc(f, f === 'app_gh_bu_pending' ? undefined : { p_branch: null }).catch(() => [])) || []).find((r) => r.id === id); if (x) return x; }   // cũ hơn 3 tháng: còn hàng lệch (tệp 234) · chờ kế toán · giao bù chờ xác nhận
    return null;
  };
  d = await find();
  if (!d) return { title: 'Đối soát hàng', html: html`${GH_CSS}<div class="gh-wrap"><div class="page-head"><h1>Đối soát hàng</h1></div><div class="alert warn">Không tìm thấy lần giao này. <a href="${HH}">‹ Về Nhận hàng hoá</a></div></div>` };
  // 03/12: quản lý cơ sở mở phiếu của cơ sở không được giao → chỉ xem (máy chủ chặn từ tệp 265; ẩn nút đối soát / mở lại / xoá / giao bù cho gọn)
  const csNo = (await csKhac()).has(Number(d.branch_id));
  if (csNo) { const can0 = can; can = (p) => p !== 'doi_soat' && can0(p); }
  let editable = editable0 && !csNo;
  // tệp 210: phần giao bù của phiếu này (món thiếu → các lần nhân viên nhận bù) — quản lý xác nhận ngay đây, KHÔNG mở lại phần đối soát lần đầu
  let BU = [];
  const loadBu = async () => { BU = d.recon_at ? ((await rpc('app_gh_bu_of', { p_invoice: id }).catch(() => [])) || []) : []; };
  await loadBu();
  // tệp 224: có món thừa trùng món kho đang nợ mà chưa ghi số giao bù → nhắc (số ghi ở trang lần nhận)
  const CD = editable && !d.recon_at && d.doc_no ? (((await rpc('app_gh_bu_cands', { p_inv: id }).catch(() => [])) || []).filter((x) => (x.cands || []).length && !x.cands.some((c) => c.qty_here != null))) : [];
  const canHis = can('doi_soat') || can('ke_toan');   // tệp 209: khung Lịch sử phiếu — chỉ quản lý / kế toán
  return { title: 'Đối soát hàng', html: html`${GH_CSS}<div class="gh-wrap gh-wide" id="gh-ds"></div>${canHis ? html`<div class="gh-wrap gh-wide" style="margin-top:10px">${historyBox(id)}</div>` : ''}`, mount() { draw(); wireHistory(); } };

  function draw() {
    const box = $('#gh-ds'); if (!box) return;
    const L = d.lines; const byId = new Map(L.map((l) => [l.id, l])); const doc = !!d.doc_no;
    const can2 = editable && !d.recon_at && d.state !== 'dang_chuyen';
    const qOf = (l) => Number(l.qty_checked ?? l.qty_received ?? 0);
    const isEx = (l) => doc && (l.qty_invoice === null || l.qty_invoice === undefined);
    const isLech = (l) => doc && (isEx(l) ? Number(l.qty_received ?? 0) > 0 || qOf(l) > 0 : Number(l.qty_received ?? 0) !== Number(l.qty_invoice) || qOf(l) !== Number(l.qty_invoice));
    const S1 = L.filter(isLech); const S2 = L.filter((l) => !isLech(l));
    const photoOf = (l) => d.photos.find((p) => (p.lines || []).includes(l.id));
    const nvNote = (l) => { const seg = String(d.receive_note || '').split('; ').find((s) => s.startsWith(l.name + ':')); return seg && seg.includes(' — ') ? seg.split(' — ').slice(1).join(' — ') : ''; };
    const diff = (l) => { const qv = qOf(l); if (isEx(l)) return html`<b class="ds-x">ngoài phiếu</b>`; const inv = Number(l.qty_invoice);
      return qv === inv ? html`<b class="ds-ok">khớp</b>` : qv === 0 ? html`<b class="ds-w">không nhận</b>` : qv < inv ? html`<b class="ds-w">thiếu ${q3(inv - qv)}</b>` : html`<b class="ds-i">thừa ${q3(qv - inv)}</b>`; };
    const nUn = L.filter((l) => !l.checked_at).length;
    const ok1 = S1.every((l) => l.checked_at); const ok2 = S2.every((l) => l.checked_at);
    const doi = (l) => (l.doi_tu != null && !l.checked_at ? html` <span class="pill off ds-doi">${q3(l.doi_tu)} → ${q3(l.qty_received)}, soát lại</span>` : '');   // tệp 243: nhân viên đổi số sau khi đã soát
    // 18/12 (anh Tiến "Sửa cả 3 chỗ", thiết kế mục 7 quyền 2): quản lý không chốt số — chỉ báo "Sai — tôi thấy là …", kế toán quyết số cuối ở bước ④
    const qlSo = (l) => (l.kt_qty != null && l.ql_qty != null ? l.ql_qty : l.qty_checked);   // tệp 318: kế toán chọn số khác → số quản lý thấy ở ql_qty
    const qlKhac = (l) => qlSo(l) != null && Number(qlSo(l)) !== Number(l.qty_received);
    const act = (l, big) => (l.checked_at ? html`<span class="pill ok">✓ ${qlKhac(l) ? `QL thấy ${q3(qlSo(l))}` : 'đúng'}</span>${can2 ? html`<button type="button" class="btn sm secondary gh-un">Bỏ</button>` : ''}`
      : can2 ? html`${big ? html`<button type="button" class="btn sm gh-ok gh-one">✓ Đúng như NV</button>` : ''}<button type="button" class="btn sm secondary gh-fix">Sai — tôi thấy là…</button>` : html`<span class="pill mute">chưa soát</span>`);
    const thumb = (l) => { const p = photoOf(l); return p ? html`<a target="_blank" rel="noopener" class="ds-thumb"><img data-path="${p.path}" alt="Ảnh ${l.name}"></a>` : html`<span class="ds-thumb ds-noph">không có ảnh</span>`; };
    // tệp 324 (anh Tiến 18/12 "Sửa cả 4 chỗ"): phần quản lý đã ghi là hàng giao bù (bu_link) không tính là hàng thừa — máy chủ cũng không tách phần này
    const bk = (l) => Number(l.bu_link || 0); const qT = (l) => qOf(l) - bk(l);
    const bu = doc ? L.filter((l) => !isEx(l) && qOf(l) < Number(l.qty_invoice)) : []; const bs = doc ? L.filter((l) => isEx(l) ? qT(l) > 0 : qT(l) > Number(l.qty_invoice)) : [];
    const gb = doc ? L.filter((l) => bk(l) > 0) : [];
    const amt = (l) => (isEx(l) ? `${q3(qT(l))} ${l.unit || ''}` : `${q3(Math.abs((qOf(l) > Number(l.qty_invoice) ? qT(l) : qOf(l)) - Number(l.qty_invoice)))} ${l.unit || ''}`).trim();
    const photos = d.photos.map((p, i) => ({ p, i, ls: (p.lines || []).map((x) => byId.get(x)).filter((l) => l && !isLech(l)) })).filter((x) => x.ls.length);
    const noPh = S2.filter((l) => !photoOf(l));
    box.innerHTML = str(html`<div class="page-head"><div><a href="${qs(HH, { cn: d.branch_id })}" class="st-meta">‹ Hàng hoá</a><h1>${can2 ? 'Đối soát' : 'Lần giao'} · ${d.doc_no || 'chưa có phiếu xuất'}</h1>
        <div class="sub">${d.branch_code}${d.received_at ? ` · nhận ${dmy(String(d.received_at).slice(0, 10)).slice(0, 5)} ${String(d.received_at).slice(11, 16)}` : ''}${d.received_by ? ` · ${d.received_by}` : ''} · ${L.length} món · ${d.photos.length} ảnh</div></div><div id="saved-indicator" class="saved" role="status" hidden></div></div>
      ${d.recon_at ? html`<div class="alert ok" style="margin:0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="grow"><b>✓ Đã xác nhận đối soát xong</b> · ${d.recon_by || ''} ${dmy(String(d.recon_at).slice(0, 10)).slice(0, 5)}${d.n_mismatch ? ` · món lệch đã sang Kiểm soát${d.n_fu_done ? ' (kế toán đã xử lý)' : ''}` : ''}</span>
          ${can('doi_soat') ? (d.kt_bat_dau ? html`<span class="st-meta" id="gh-kt-bd">Kế toán đã bắt đầu soát — nhờ kế toán hoặc Chủ mở lại (ghi lý do) ở <a href="${qs(HH, { id: d.id })}">trang phiếu ›</a></span>` : d.n_fu_done ? html`<span class="st-meta">Kế toán đã xử lý — muốn mở lại thì kế toán Hoàn tác ở Kiểm soát trước.</span>` : html`<button type="button" class="btn sm secondary" id="gh-reopen">Mở lại đối soát</button>`) : ''}</div>` : ''}
      ${d.split_to ? html`<a class="card gh-link" id="gh-split-to" href="${qs(DS, { xem: d.split_to })}">📦 Hàng thừa của phiếu này đã tách thành phiếu nhận chưa có phiếu xuất${d.split_to_doc ? ` (kế toán đã ghép ${d.split_to_doc})` : ' — chờ kế toán ghép phiếu xuất của kho'} ›</a>` : ''}
      ${d.split_from ? html`<a class="card gh-link" id="gh-split-from" href="${qs(DS, { xem: d.split_from })}">📦 Phiếu này tách từ hàng thừa của phiếu ${d.split_from_doc || ''} — đã đối soát ở phiếu gốc ›</a>` : ''}
      ${CD.length && !d.recon_at ? html`<div class="alert warn" style="margin:0" id="gh-bu-nhac"><b>${CD.map((x) => x.name).join(', ')}</b> thừa, trùng món kho đang nợ — có thể là hàng giao bù. Ghi số giao bù trước khi xác nhận xong. <a href="${qs(HH, { id: d.id })}">Ghi số giao bù ›</a></div>` : ''}
      ${d.state === 'dang_chuyen' ? html`<div class="alert warn" style="margin:0">Nhân viên chưa báo nhận hàng này.</div>` : ''}
      <nav class="gh-steps"><span class="${ok1 ? 'ok' : 'on'}">1. Món lệch &amp; ngoài phiếu (${S1.length})${ok1 ? ' ✓' : ''}</span><span class="${ok2 ? 'ok' : ok1 ? 'on' : ''}">2. Món khớp theo ảnh (${S2.length})${ok2 ? ' ✓' : ''}</span><span class="${d.recon_at ? 'ok' : ok1 && ok2 ? 'on' : ''}">3. Xác nhận xong${d.recon_at ? ' ✓' : ''}</span></nav>
      <section class="card ds-top"><div class="ds-doc"><b>📄 Hoá đơn giao</b>
          ${d.deliv_path ? html`<a target="_blank" rel="noopener"><img class="gh-prev" data-path="${d.deliv_path}" alt="Ảnh hoá đơn giao"></a><span class="st-meta">bấm để phóng to</span>`
            : html`<div class="ds-lock">Nhân viên: tài xế không mang hoá đơn giao${d.deliv_note ? ` — ${d.deliv_note}` : ''}.</div>`}
          ${d.bu_path ? html`<a class="btn sm secondary" target="_blank" rel="noopener" data-path="${d.bu_path}">📎 Hoá đơn bù: ${d.bu_name || 'tệp'}</a>` : !d.deliv_path ? html`<span class="pill off">Chờ kế toán tải hoá đơn bù</span>` : ''}</div>
        <div class="ds-main"><div><b>NV xác nhận:</b> ${S1.length ? html`<span class="pill warn">Số thực nhận khác hoá đơn</span>` : html`<span class="pill ok">Đã nhận đủ giống hoá đơn</span>`}
            ${!doc ? html`<span class="pill info">chưa có phiếu xuất trên web</span>` : ''}</div>
          ${S1.length ? html`<div class="st-meta">${S1.map((l) => `${l.name} ${isEx(l) ? 'ngoài phiếu ' + q3(l.qty_received) : Number(l.qty_received) === 0 ? 'không nhận' : Number(l.qty_received) < Number(l.qty_invoice) ? 'thiếu ' + q3(Number(l.qty_invoice) - Number(l.qty_received)) : 'thừa ' + q3(Number(l.qty_received) - Number(l.qty_invoice))} ${l.unit || ''}`).join(' · ')}</div>` : ''}
          ${d.receive_note && !S1.length ? html`<div class="ds-nt">Ghi chú NV: ${d.receive_note}</div>` : ''}
          ${S1.length ? html`<h3 class="ds-h">⚠ Món lệch &amp; ngoài phiếu — xem trước</h3>${S1.map((l) => html`<div class="ds-lech ${isEx(l) ? 'ex' : ''} ${l.checked_at ? 'done' : ''}" data-l="${l.id}">${thumb(l)}
              <div class="grow"><b>${l.name}</b>${doi(l)}${isEx(l) ? html` <span class="pill off">ngoài phiếu</span>` : ''}${l.split_qty != null ? html` <span class="pill info ds-split-tag">→ đã chuyển ${q3(l.split_qty)} ${l.unit || ''} sang phiếu nhận chưa có phiếu xuất</span>` : ''}${bk(l) > 0 ? html` <span class="pill info ds-gb-tag">→ ${q3(bk(l))} ${l.unit || ''} là hàng giao bù của lần nhận trước</span>` : ''}
                <div class="ds-cmp"><span>Phiếu</span><span>NV đếm</span><span>${qlKhac(l) ? 'QL thấy' : 'Lệch'}</span>
                  <b>${isEx(l) ? '—' : `${q3(l.qty_invoice)} ${l.unit || ''}`}</b><b>${q3(l.qty_received)} ${l.unit || ''}</b><span>${qlKhac(l) ? html`<b>${q3(qlSo(l))}</b> · ` : ''}${diff(l)}</span></div>
                ${nvNote(l) ? html`<div class="ds-nt">NV: ${nvNote(l)}</div>` : ''}${l.check_note ? html`<div class="ds-nt">QL: ${l.check_note}</div>` : ''}</div>
              <span class="ds-act">${act(l, true)}</span></div>`)}` : ''}</div></section>
      ${BU.length ? html`<section class="card stack" style="gap:8px" id="gh-bu"><h3 class="ds-h">🔁 Hàng giao bù của phiếu này</h3>
        ${BU.map((f) => { const okq = (f.items || []).filter((x) => x.checked_at).reduce((a, x) => a + Number(x.kt_at ? x.kt_qty : x.qty_checked), 0);   // rà soát tệp 322: số kế toán chốt mới trừ nợ
          const closed = f.status === 'xong';   // rà soát 19/12: dòng này trước nằm lẫn trong ghi chú phía trên → "closed" thành biến của trình duyệt (luôn sai): món đã bù đủ hiện "đã xác nhận …", món ghép tay hiện "chưa giao bù"
          return html`<div class="bu-f" data-fu="${f.followup_id}"><div class="gh-ch"><b>${f.name} <span class="st-meta">· thiếu ${q3(f.qty)} ${f.unit || ''}</span></b>
              ${f.status === 'huy' ? html`<span class="pill mute">kế toán đã huỷ</span>` : closed ? html`<span class="pill ok">✓ ${f.how === 'nhan_bu' ? 'đã bù đủ' : 'kế toán đã ghép giao bù'}</span>`
                : (f.items || []).length ? html`<span class="pill warn">đã xác nhận ${q3(okq)}/${q3(f.qty)}</span>${(f.items || []).some((x) => x.checked_at && !x.kt_at) ? html`<span class="pill info">chờ kế toán chốt</span>` : ''}` : html`<span class="pill mute">chưa giao bù</span>`}</div>
            ${(f.items || []).map((x) => html`<div class="gh-dl bu-it ${x.checked_at ? 'done' : ''}" data-bi="${x.id}">${x.path ? html`<a target="_blank" rel="noopener" class="ds-thumb"><img data-path="${x.path}" alt="Ảnh giao bù ${f.name}"></a>` : ''}
                <div class="grow">Nhận bù <b>${q3(x.qty)} ${f.unit || ''}</b><span class="st-meta">${x.received_at ? `${dmy(String(x.received_at).slice(0, 10)).slice(0, 5)} ${String(x.received_at).slice(11, 16)}` : ''}${x.received_by ? ` · ${x.received_by}` : ''}</span>
                  ${x.check_note ? html`<div class="ds-nt">QL: ${x.check_note}</div>` : ''}${x.kt_at ? html`<div class="ds-nt">Kế toán${x.kt_by ? ' ' + x.kt_by : ''} chốt ${q3(x.kt_qty)}${x.kt_note ? ' — ' + x.kt_note : ''} · muốn sửa thì nhờ kế toán bỏ chốt</div>` : ''}</div>
                <span class="gh-act">${x.checked_at ? html`<span class="pill ok">✓ ${Number(x.qty_checked) !== Number(x.qty) ? `QL thấy ${q3(x.qty_checked)}` : 'đúng'}</span>${x.kt_at ? html`<span class="pill ok">Kế toán chốt ${q3(x.kt_qty)}</span>` : x.ma ? (x.can_ma ? html`<button type="button" class="btn sm secondary danger bu-ma">Gỡ phần bù…</button>` : html`<span class="st-meta">phiếu hàng thừa đã bị xoá — Chủ gỡ được</span>`)
                    : x.tu_thua ? html`<a class="st-meta" href="${qs(DS, { xem: x.src })}">mở lại đối soát phiếu hàng thừa để bỏ ›</a>`
                    : can('doi_soat') && f.status !== 'huy' && !(closed && f.how !== 'nhan_bu') ? html`<button type="button" class="btn sm secondary bu-un">Bỏ</button>` : ''}`
                  : can('doi_soat') ? html`<button type="button" class="btn sm gh-ok bu-ok">✓ Đúng</button><button type="button" class="btn sm secondary bu-fix">Sai — tôi thấy là…</button>` : html`<span class="pill mute">chờ quản lý xác nhận</span>`}</span></div>`)}</div>`; })}</section>` : ''}
      ${S2.length ? html`<section class="card stack" style="gap:10px"><h3 class="ds-h">✓ Món khớp — theo từng ảnh</h3>
        ${photos.map(({ p, i, ls }) => { const open = ls.filter((l) => !l.checked_at); return html`<div class="ds-split" data-ph="${p.id}"><a target="_blank" rel="noopener"><img class="gh-prev" data-path="${p.path}" alt="Ảnh ${i + 1}"></a>
          <div><div class="gh-ch"><b>Ảnh ${i + 1} <span class="st-meta">· ${ls.length} món khớp</span></b>${can2 && open.length ? html`<button type="button" class="btn sm gh-ok gh-all">✓ Đúng cả ảnh (${open.length} món)</button>` : ''}</div>
            ${ls.map((l) => html`<div class="gh-dl ${l.checked_at ? 'done' : ''}" data-l="${l.id}"><div class="grow">${l.name}${doi(l)}<span class="st-meta">${doc ? `phiếu ${q3(l.qty_invoice)} · ` : ''}NV ${q3(l.qty_received)} ${l.unit || ''}</span></div><span class="gh-act">${act(l, false)}</span></div>`)}</div></div>`; })}
        ${noPh.length ? html`<div><b>Món không có ảnh</b>${noPh.map((l) => html`<div class="gh-dl ${l.checked_at ? 'done' : ''}" data-l="${l.id}"><div class="grow">${l.name}${doi(l)}<span class="st-meta">NV ${q3(l.qty_received)} ${l.unit || ''}</span></div><span class="gh-act">${act(l, true)}</span></div>`)}</div>` : ''}</section>` : ''}
      ${!d.recon_at && d.state !== 'dang_chuyen' ? html`<section class="ds-sum"><b>3. Xác nhận đối soát xong</b>
          ${nUn ? html`<div class="st-meta2">Còn ${nUn} món chưa đối soát.</div>` : ''}
          ${!d.has_doc ? html`<div class="ds-lock">🔒 Chờ kế toán tải <b>hoá đơn bù</b> (nhân viên không có hoá đơn giao) — vẫn đối soát từng món được, chưa xác nhận xong được.</div>` : ''}
          ${doc ? html`<div class="st-meta2">${bu.length ? html`→ Chờ giao bù: ${bu.map((l) => `${l.name} ${amt(l)}`).join(', ')}<br>` : ''}${gb.length ? html`<span id="gh-gb-tom">→ Là hàng giao bù của lần nhận trước (không tính là hàng thừa): ${gb.map((l) => `${l.name} ${q3(bk(l))} ${l.unit || ''}`.trim()).join(', ')}</span><br>` : ''}${bs.length ? html`→ ${d.split_from ? 'Chờ hoá đơn bổ sung' : 'Hàng thừa — tách thành phiếu nhận chưa có phiếu xuất (kế toán ghép phiếu xuất của kho)'}: ${bs.map((l) => `${l.name} ${amt(l)}${isEx(l) ? ' (ngoài phiếu)' : ''}`).join(', ')}` : ''}${!bu.length && !bs.length ? 'Nhận đủ — không có món chuyển sang Kiểm soát.' : ''}</div>`
            : html`<div class="st-meta2">Chưa có phiếu xuất trên web — món lệch sẽ tự sang Kiểm soát khi kế toán ghép phiếu xuất.</div>`}
          ${can2 ? html`<button type="button" class="btn gh-ok" id="gh-done" ${nUn || !d.has_doc ? 'disabled' : ''}>XÁC NHẬN XONG · sang lần giao tiếp ›</button>` : ''}</section>` : ''}
      ${can('doi_soat') && d.state === 'cho_hoa_don' && !d.doc_no && !d.split_from ? html`<div style="text-align:right"><button type="button" class="btn sm secondary danger" id="gh-rdel">Xoá phiếu nhận nhầm…</button></div>` : ''}`);
    // tệp 212: quản lý xoá phiếu "nhận chưa có phiếu xuất" tạo nhầm (bắt buộc lý do; xoá hẳn)
    $('#gh-rdel')?.addEventListener('click', () => {
      const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Xoá phiếu nhận nhầm</h2>
        <div class="alert warn" style="margin:0">Xoá hẳn phiếu nhận ${d.branch_code} · ${L.length} món cùng ảnh đã chụp — <b>không khôi phục được</b>. Chỉ dùng khi nhân viên tạo nhầm phiếu.</div>
        <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="rs" autocomplete="off" placeholder="vd: nhân viên bấm nhầm, hàng này đã có phiếu xuất"></label><div class="gh-err"></div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm danger" type="submit">Xoá phiếu</button></div></form>`);
      const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
      fm.addEventListener('submit', async (e) => { e.preventDefault();
        if (!fm.rs.value.trim()) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Ghi lý do xoá.</div>`); return; }
        try { const paths = await rpc('app_gh_receipt_delete', { p_id: d.id, p_reason: fm.rs.value }); if (paths?.length) await sb.storage.from(BUCKET).remove(paths); rpc('app_gh_anh_het_han').then((x) => { if (x?.length) sb.storage.from(BUCKET).remove(x).catch(() => {}); }).catch(() => {}); /* tệp 265 (a4.30): ảnh phiếu đã xoá giữ 30 ngày, quá hạn mới xoá khỏi kho */ dl.close(); flash('Đã xoá phiếu nhận nhầm.'); location.hash = qs(HH, { cn: d.branch_id }); }
        catch (er) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
    });
    signLinks(box);
    const busy = async (b, fn) => { b.disabled = true; try { await fn(); } catch (e) { showSaved(e.message, true); } b.disabled = false; };
    const setL = (lid, res) => { const l = byId.get(lid); l.qty_checked = res.qty; l.checked_at = new Date().toISOString(); };
    const lidOf = (b) => Number(b.closest('[data-l]').dataset.l);
    // tệp 210: xác nhận / sửa số / bỏ từng lần nhận giao bù
    const biOf = (b) => Number(b.closest('[data-bi]').dataset.bi);
    const buDone = async (r) => { await loadBu(); if (r && r.closed) showSaved('Đã bù đủ — món nợ đóng'); draw(); };
    $$('.bu-ok', box).forEach((b) => b.addEventListener('click', () => busy(b, async () => buDone(await rpc('app_gh_bu_check', { p_item: biOf(b), p_qty: null, p_note: null })))));
    $$('.bu-un', box).forEach((b) => b.addEventListener('click', () => busy(b, async () => { await rpc('app_gh_bu_uncheck', { p_item: biOf(b) }); await buDone(); })));
    // tệp 243: phần bù "ma" (phiếu hàng thừa đã bị xoá) — Chủ gỡ, món nợ mở lại
    $$('.bu-ma', box).forEach((b) => b.addEventListener('click', () => {
      const bi = biOf(b);
      const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Gỡ phần bù</h2>
        <div class="st-meta">Phiếu có hàng thừa được tính là hàng bù đã bị xoá. Gỡ phần bù này thì món kho còn nợ mở lại.</div>
        <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="rs" autocomplete="off"></label><div class="gh-err"></div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm danger" type="submit">Gỡ phần bù</button></div></form>`);
      const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
      fm.addEventListener('submit', async (e) => { e.preventDefault(); const btn = fm.querySelector('button[type=submit]'); btn.disabled = true;
        try { await rpc('app_gh_bu_go_ma', { p_item: bi, p_reason: fm.rs.value }); dl.close(); flash('Đã gỡ phần bù — kho còn nợ món này.'); await buDone(); }
        catch (er) { btn.disabled = false; dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
    }));
    $$('.bu-fix', box).forEach((b) => b.addEventListener('click', () => {
      const bi = biOf(b); const f = BU.find((y) => (y.items || []).some((x) => x.id === bi)); const x = f.items.find((y) => y.id === bi);
      const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Sai — tôi thấy là…</h2>
        <div><b>${f.name}</b> · thiếu ${q3(f.qty)} · NV nhận bù ${q3(x.qty)} ${f.unit || ''}</div>
        <label class="field"><span>Số tôi thấy (đếm lại)</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
        <div class="st-meta">Kế toán xem ảnh, số nhân viên ghi và số bạn thấy, rồi chốt số cuối — số kế toán chốt mới trừ vào phần kho còn nợ.</div>
        <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: đếm lại chỉ có 1 hộp"></label><div class="gh-err"></div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu số tôi thấy</button></div></form>`);
      const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
      fm.addEventListener('submit', async (e) => { e.preventDefault(); const qv = numOf(fm.q.value); const btn = fm.querySelector('button[type=submit]'); if (btn.disabled) return;
        if (qv === null || qv < 0) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Nhập số bạn thấy.</div>`); return; }
        if (xa10(qv, x.qty, f.qty) && !hoiGap(f.name, qv, Number(x.qty) > 0 ? x.qty : f.qty, f.unit, Number(x.qty) > 0 ? 'nhân viên ghi' : 'kho còn nợ')) return;   // đợt 4
        btn.disabled = true;   // đợt 4: khoá khi đang lưu
        try { const r = await rpc('app_gh_bu_check', { p_item: bi, p_qty: qv, p_note: fm.nt.value }); dl.close(); await buDone(r); }
        catch (er) { btn.disabled = false; dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
    }));
    $$('.gh-one', box).forEach((b) => b.addEventListener('click', () => busy(b, async () => { const lid = lidOf(b); setL(lid, await rpc('app_nh_check', { p_line: lid, p_qty: null, p_note: null })); draw(); })));
    $$('.gh-all', box).forEach((b) => b.addEventListener('click', () => busy(b, async () => {
      const p = d.photos.find((x) => x.id === Number(b.closest('[data-ph]').dataset.ph));
      for (const lid of (p.lines || [])) { const l = byId.get(lid); if (l && !l.checked_at && !isLech(l)) setL(lid, await rpc('app_nh_check', { p_line: lid, p_qty: null, p_note: null })); }
      showSaved('Đã đối soát cả ảnh'); draw();
    })));
    $$('.gh-un', box).forEach((b) => b.addEventListener('click', () => busy(b, async () => { const lid = lidOf(b); await rpc('app_nh_uncheck', { p_line: lid }); const l = byId.get(lid); l.checked_at = null; l.qty_checked = null; l.check_note = null; draw(); })));
    $$('.gh-fix', box).forEach((b) => b.addEventListener('click', () => {
      const l = byId.get(lidOf(b));
      const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Sai — tôi thấy là…</h2>
        <div><b>${l.name}</b> · ${isEx(l) ? 'ngoài phiếu' : `phiếu ${q3(l.qty_invoice)}`} · NV đếm ${q3(l.qty_received)} ${l.unit || ''}</div>
        <label class="field"><span>Số tôi thấy (theo ảnh / đếm lại)</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
        <div class="st-meta">Kế toán xem số phiếu kho, số nhân viên ghi và số bạn thấy, rồi chọn số cuối.</div>
        <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: đếm lại thấy 5 bao"></label><div class="gh-err"></div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Gửi số tôi thấy</button></div></form>`);
      const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
      f.addEventListener('submit', async (e) => { e.preventDefault(); const qv = numOf(f.q.value); const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
        if (qv === null || qv < 0) { dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">Nhập số bạn thấy.</div>`); return; }
        if (xa10(qv, l.qty_received, l.qty_invoice) && !hoiGap(l.name, qv, Number(l.qty_received) > 0 ? l.qty_received : l.qty_invoice, l.unit, Number(l.qty_received) > 0 ? 'nhân viên đếm' : 'phiếu')) return;   // đợt 4
        btn.disabled = true;   // đợt 4: khoá khi đang lưu
        try { const res = await rpc('app_nh_check', { p_line: l.id, p_qty: qv, p_note: f.nt.value }); setL(l.id, res); l.check_note = f.nt.value.trim() || null; dl.close(); draw(); }
        catch (er) { btn.disabled = false; dl.querySelector('.gh-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
    }));
    $('#gh-done')?.addEventListener('click', (ev) => busy(ev.target, async () => {
      const r = await rpc('app_gh_recon_done', { p_id: d.id });
      const G = await rpc('app_gh_inbox', { p_branch: null }).catch(() => ({ rows: [] }));
      const nx = (G.rows || []).filter((x) => x.state !== 'dang_chuyen' && x.id !== d.id).sort((a, b) => String(a.received_at || '').localeCompare(String(b.received_at || '')))[0];
      flash(`Đã xác nhận đối soát xong ${d.doc_no || ''}${r.bu || r.hd_bs ? ` — ${r.bu ? r.bu + ' món chờ giao bù' : ''}${r.bu && r.hd_bs ? ', ' : ''}${r.hd_bs ? r.hd_bs + ' món chờ hoá đơn bổ sung' : ''}` : ''}${r.tach ? ` — ${r.tach} món thừa đã tách thành phiếu nhận chưa có phiếu xuất` : ''}.${nx ? ' Sang lần giao tiếp theo.' : ''}`);
      location.hash = nx ? qs(DS, { ds: nx.id }) : HH;
    }));
    $('#gh-reopen')?.addEventListener('click', (ev) => busy(ev.target, async () => {
      if (!confirm('Mở lại đối soát lần giao này? Các món lệch đang chờ ở Kiểm soát sẽ gỡ ra cho tới khi xác nhận xong lại.')) return;
      await rpc('app_gh_recon_reopen', { p_id: d.id }); d.recon_at = null; d.recon_by = null; editable = can('doi_soat');
      try { history.replaceState(null, '', qs(DS, { ds: d.id })); } catch (_) { /* bỏ qua */ }
      showSaved('Đã mở lại đối soát'); draw();
    }));
  }
}

export const GH_CSS = html`<style>
  .gh-wrap { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; } .gh-wrap.gh-wide { max-width: 1000px; }
  @media (max-width: 760px) { .gh-pickc .toolbar > .btn.secondary { flex: 0 1 auto; } .gh-pickc .toolbar > .gh-ok { flex: 1 1 auto; white-space: nowrap; } }   /* rà soát 18/12: điện thoại — nút "Lưu ảnh · n/4 món" rộng hơn nút Huỷ, không xuống 2 dòng */
  .gh-link { display: block; text-decoration: none; font-weight: 700; color: var(--primary); }
  .bu-f { border-top: 1px solid var(--line); padding-top: 8px; } .bu-f:first-of-type { border-top: 0; padding-top: 0; }
  .bu-it { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; } .bu-it .gh-act { flex-wrap: wrap; flex: 0 1 auto; } .bu-it .grow { min-width: 140px; } .bu-it .st-meta { display: block; }
  .gh-big { display: block; text-align: center; font-size: 16px; padding: 12px; width: 100%; } .gh-ok { background: #2f7a3e !important; border-color: #2f7a3e !important; color: #fff !important; }
  .gh-prog { display: flex; justify-content: space-between; align-items: center; font-size: 14px; }
  .gh-bar { height: 7px; background: var(--line-soft); border-radius: 4px; overflow: hidden; } .gh-bar i { display: block; height: 100%; background: var(--primary); }
  .gh-cam { display: flex; flex-direction: column; align-items: center; gap: 6px; background: #1f2622; color: #e8efe9; border-radius: 14px; padding: 18px 12px; cursor: pointer; text-align: center; }
  .gh-cam .st-meta { color: #b9c6bd; } .gh-shot { width: 58px; height: 58px; border-radius: 50%; border: 4px solid #fff; background: var(--primary); }
  .gh-prev { width: 100%; max-height: 300px; object-fit: contain; border-radius: 10px; background: #1f2622; display: block; }
  .gh-sel.gh-off { opacity: .45; } .gh-max { color: var(--warn-ink, #78350f); background: var(--warn-bg, #fef3c7); border-radius: 8px; padding: 6px 10px; }
  .gh-sel { display: grid; grid-template-columns: minmax(0, 1fr) 84px; gap: 8px; align-items: center; padding: 7px 0; border-top: 1px solid var(--line); }
  .gh-chk { display: flex; gap: 8px; align-items: center; cursor: pointer; min-width: 0; } .gh-chk input { width: 22px; height: 22px; flex: 0 0 auto; } .gh-chk b, .gh-sel b { display: block; overflow-wrap: anywhere; }
  .gh-sel .st-meta { display: block; } .gh-q { text-align: center; font-size: 17px !important; font-weight: 800; } .gh-w { border-color: #d97706 !important; background: #fff7e6 !important; }
  .gh-note { padding: 0 0 6px; } .gh-note[hidden] { display: none; } .gh-note input { width: 100%; }
  .gh-thumbs { display: flex; gap: 6px; flex-wrap: wrap; } .gh-th { border: 2px solid var(--line); border-radius: 10px; padding: 0; background: var(--card); width: 84px; overflow: hidden; cursor: pointer; }
  .gh-th img { width: 100%; height: 64px; object-fit: cover; display: block; background: var(--line-soft); } .gh-th span { display: block; font-size: 11px; padding: 2px; } .gh-th.warn { border-color: #d97706; }
  .gh-li { display: flex; gap: 8px; align-items: center; padding: 7px 0; border-top: 1px solid var(--line); } .gh-li .st-meta { display: block; } .gh-li .btn { width: auto; white-space: nowrap; font-size: 11px; padding: 6px 8px; flex: 0 0 auto; } .gh-li .grow { min-width: 0; }
  .gh-kv { display: grid; grid-template-columns: 1fr auto; gap: 3px 10px; }
  .gh-bar2 { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; padding: 12px 14px; }
  .gh-mon { display: flex; align-items: center; gap: 8px; } .gh-mon .btn { width: auto; }
  .gh-tabs { display: flex; gap: 6px; flex-wrap: wrap; } .gh-tabs a { border: 1.5px solid var(--primary); color: var(--primary); border-radius: 10px; padding: 6px 10px; font-weight: 700; font-size: 13px; text-decoration: none; background: var(--card); }
  .gh-tabs a.on { background: var(--primary); color: #fff; }
  .gh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
  .gh-card { display: flex; flex-direction: column; gap: 6px; } .gh-card .btn { width: auto; } .gh-ch { display: flex; justify-content: space-between; gap: 8px; align-items: center; flex-wrap: wrap; } .gh-ch .btn { width: auto; }
  .gh-life { display: flex; align-items: center; flex-wrap: wrap; gap: 2px; font-size: 11px; } .gh-life span { padding: 2px 7px; border-radius: 999px; background: var(--line-soft); color: var(--ink-2); font-weight: 700; }
  .gh-life span.on { background: #2f3e33; color: #fff; } .gh-life span.x { background: #fde2e2; color: #b91c1c; } .gh-life i { width: 8px; height: 2px; background: var(--line); }
  .gh-pc { display: flex; flex-direction: column; gap: 6px; }
  .gh-dl { display: flex; gap: 6px; align-items: center; padding: 7px 0; border-top: 1px solid var(--line); } .gh-dl .grow { min-width: 0; flex: 1 1 auto; } .gh-act { display: flex; gap: 4px; flex: 0 0 auto; align-items: center; } .gh-dl .st-meta { display: block; } .gh-dl .btn { width: auto; }
  .gh-dl.done { opacity: .75; }
  .gh-steps { display: flex; gap: 5px; } .gh-steps span { flex: 1; text-align: center; font-size: 12px; font-weight: 800; padding: 7px 4px; border-radius: 9px; background: var(--card); border: 1px solid var(--line); color: var(--ink-2); }
  .gh-steps span.on { background: var(--primary); color: #fff; border-color: var(--primary); } .gh-steps span.ok { background: var(--ok-bg); color: var(--ok-ink); border-color: #b7d8ab; }
  .gh-cam2 { background: #3a2f22; } .gh-more { display: block; text-align: center; font-size: 13px; color: var(--ok-ink); background: var(--ok-bg); border-radius: 10px; padding: 9px; cursor: pointer; }
  .gh-inv { display: block; position: relative; } .gh-inv span { position: absolute; right: 6px; bottom: 6px; background: rgba(0,0,0,.6); color: #fff; font-size: 11px; border-radius: 5px; padding: 1px 6px; }
  .gh-cmp { display: flex; gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid var(--line); font-size: 14px; } .gh-cmp .grow { min-width: 0; overflow-wrap: anywhere; } .gh-cmp b { white-space: nowrap; }
  .gh-warnbox { background: #fff7e6; border: 2px solid #e9b44c; border-radius: 12px; padding: 10px 12px; font-size: 14px; } .gh-okbox { background: var(--ok-bg); border: 2px solid #b7d8ab; border-radius: 12px; padding: 10px 12px; color: var(--ok-ink); }
  .gh-big { white-space: normal; } .gh-cov { border: 1px dashed var(--border, #cbd5e1); border-radius: 12px; padding: 8px 10px; display: flex; flex-direction: column; gap: 4px; } .gh-extra { border: 2px dashed var(--primary); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
  .ds-top { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 14px; align-items: start; } .ds-doc { display: flex; flex-direction: column; gap: 6px; } .ds-doc .btn { width: auto; }
  .ds-main { display: flex; flex-direction: column; gap: 8px; min-width: 0; } .ds-h { margin: 6px 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: .03em; }
  .ds-lech { display: flex; gap: 10px; align-items: center; border: 2px solid #e9b44c; background: #fffaf0; border-radius: 12px; padding: 9px 10px; } .ds-lech.ex { border-color: #e3a3a3; background: #fff6f5; } .ds-lech.done { opacity: .75; }
  .ds-lech .grow { min-width: 0; flex: 1 1 auto; } .ds-thumb { width: 92px; height: 68px; flex: 0 0 auto; border-radius: 8px; overflow: hidden; background: var(--line-soft); display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--muted); }
  .ds-thumb img { width: 100%; height: 100%; object-fit: cover; } .ds-cmp { display: grid; grid-template-columns: repeat(3, auto); justify-content: start; gap: 0 16px; font-size: 12px; color: var(--ink-2); margin: 3px 0; } .ds-cmp b { font-size: 14px; color: var(--ink); }
  .ds-w { color: #b45309 !important; } .ds-i { color: #2c5578 !important; } .ds-x { color: #b91c1c !important; } .ds-ok { color: var(--ok-ink) !important; }
  .ds-nt { background: #fff; border-left: 3px solid #e9b44c; padding: 3px 8px; font-size: 12.5px; border-radius: 4px; margin-top: 3px; }
  .ds-act { display: flex; flex-direction: column; gap: 5px; flex: 0 0 auto; align-items: stretch; } .ds-act .btn { width: auto; }
  .ds-split { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 12px; align-items: start; } .ds-split .gh-prev { max-height: 200px; }
  .ds-sum { background: #1f2622; color: #eef3ef; border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; } .st-meta2 { font-size: 13px; color: #c9d4cc; }
  .ds-sum .btn { align-self: flex-start; width: auto; } .ds-sum .btn[disabled] { background: #777 !important; border-color: #777 !important; opacity: .7; }
  .ds-lock { background: #fde2e2; color: #7f1d1d; border-radius: 9px; padding: 7px 10px; font-size: 13px; }
  @media (max-width: 700px) { .ds-top, .ds-split { grid-template-columns: minmax(0, 1fr); } .ds-lech { flex-wrap: wrap; } .ds-act { flex-direction: row; } }
  .gh-nr { display: grid; grid-template-columns: minmax(0, 1fr) 70px 70px; gap: 6px; } .gh-nrs { display: flex; flex-direction: column; gap: 6px; }
</style>`;
