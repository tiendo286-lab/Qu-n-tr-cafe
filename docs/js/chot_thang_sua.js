// Chốt tháng — sửa hết thu chi của tháng (tệp 281, luật chốt tiền, anh Tiến chọn 03/12/2026: nút ngay trên từng dòng, cả trong ca lẫn ngoài ca).
// VÙNG KHOÁ 1: khoản của ca đã Hoàn thành đối soát đi qua app_fin_ca_sua (máy chủ kiểm quyền, Chốt tiền, lý do; phần chênh tự ghi dòng bù);
// khoản ngoài ca đổi loại qua app_fin_ngoai_doi; thêm / sửa nợ – thu nợ – luân chuyển ngoài ca dùng đúng lệnh của Sổ thu chi.
import { render as rerender } from './app.js?v=2026.12.08.11';
import { rpc } from './sb.js?v=2026.12.08.11';
import { bindMoneyInputs, dmy, fmt, parseMoney, signed, vnd } from './tien.js?v=2026.12.08.11';
import { $$, dialog, flash, html, showSaved, str } from './ui.js?v=2026.12.08.11';
import { hoiTrung, khoaNut } from './hoi_trung.js?v=2026.12.08.11';
import { caThemDuoc, noLc, suaThangXem } from './chot_thang_tinh.js?v=2026.12.08.11';
import { debtBefore } from './so_thu_chi_tinh.js?v=2026.12.08.11';
import { dongDuoi } from './noi_tien.js?v=2026.12.08.11';

const PAY = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };
export const PM = { tm: 'Tiền mặt', ck: 'Chuyển khoản' };
const GRP = { khach: 'Khách hàng', kho: 'Kho tổng', chu: 'Chủ', khac: 'Khác' };
export const caTen = (c) => `Ca ${c.shift} ${dmy(c.date).slice(0, 5)}`;
let NG = null;   // người nợ của cơ sở (app_stc_people), nạp khi cần
export async function nguoi(cn) {
  if (!NG || NG.cn !== cn) NG = { cn, ds: await rpc('app_stc_people', { p_branch: cn }) };
  return (NG.ds || []).filter((p) => p.active !== 0);
}
const laKho = (p) => p.grp === 'kho' || /^kho tổng$/i.test(String(p.name || '').trim());
export const nguoiSel = (ds, cur) => html`<label class="field"><span>Người nợ</span><select class="input" name="nguoi"><option value="">— Chọn người nợ —</option>
  ${Object.entries(GRP).map(([g, l]) => { const xs = ds.filter((p) => (p.grp || 'khach') === g);
    return xs.length ? html`<optgroup label="${l}">${xs.map((p) => html`<option value="${p.id}" data-grp="${g}" data-ten="${p.name}" ${String(cur) === String(p.id) ? 'selected' : ''}>${p.name}</option>`)}</optgroup>` : ''; })}</select></label>`;
export const pmRadio = (cur) => html`<div class="pc-line" role="radiogroup" aria-label="Hình thức"><label class="radio-pill"><input type="radio" name="pay" value="tien_mat" ${cur !== 'chuyen_khoan' ? 'checked' : ''}> Tiền mặt</label><label class="radio-pill"><input type="radio" name="pay" value="chuyen_khoan" ${cur === 'chuyen_khoan' ? 'checked' : ''}> Chuyển khoản</label></div>`;
export const tien = (v = '') => html`<label class="field"><span>Số tiền</span><input class="input money" name="amt" inputmode="numeric" autocomplete="off" value="${v}"></label>`;
export const ghiChu = (v = '', ph = '') => html`<label class="field"><span>Nội dung</span><input class="input" name="note" autocomplete="off" value="${v}" placeholder="${ph}"></label>`;
export const chon = (f, n) => f.querySelector(`input[name=${n}]:checked`)?.value;
export const loiHop = (d, t) => { d.querySelector('.ct-err').innerHTML = t ? str(html`<div class="alert error">${t}</div>`) : ''; };

// Hộp sửa một ca đã Hoàn thành: thân + lý do + khung vàng xem trước (p_xem). goi(f) trả { op, p } hoặc ném lỗi (thiếu ô) — hiện ở khung xem trước.
export function hopCa({ tieuDe, ca, giaiThich = '', than = '', goi, nutLuu = 'Lưu', nguy = false, xong = 'Đã lưu.', sau = null, them = false }) {
  const d = dialog(html`<form class="stack ct-dlg" style="gap:12px"><h2 style="margin:0">${tieuDe}</h2>
    ${them ? html`<div class="alert warn ct-molai">${caTen(ca)} đã Hoàn thành đối soát. THÊM khoản mới thì lưu xong <b>ca tự Mở lại</b> — quản lý vào trang đối soát của ca xem lại rồi bấm Hoàn thành. ${giaiThich}</div>`
      : html`<div class="st-meta">${caTen(ca)} đã Hoàn thành đối soát — sửa thẳng ở Chốt tháng, không cần mở lại ca. ${giaiThich}</div>`}
    ${than}
    <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="ly_do" maxlength="300" autocomplete="off" placeholder="vd: nhân viên ghi nhầm"></label>
    <div class="alert warn ct-stx" aria-live="polite">Đang tính số của ca…</div><div class="ct-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm ${nguy ? 'danger' : ''}" type="submit">${nutLuu}</button></div></form>`);
  bindMoneyInputs(d);
  const f = d.querySelector('form'); const xem = d.querySelector('.ct-stx');
  let lan = 0; let hen = null;
  const tinh = async () => {
    const n = ++lan; let g;
    try { g = goi(f); } catch (e) { xem.textContent = e.message; return; }
    try { const kq = await rpc('app_fin_ca_sua', { p_report: ca.id, p_op: g.op, p: g.p, p_reason: f.ly_do.value.trim() || null, p_xem: true });
      if (n === lan) { xem.innerHTML = str(html`${suaThangXem(kq, ca.id).map((t, i) => (i ? html`<div class="st-meta">${t}</div>` : html`<b>${t}</b>`))}`); loiHop(d, ''); } }
    catch (e) { if (n === lan) { xem.textContent = 'Chưa xem trước được.'; loiHop(d, e.message); } }
  };
  const doi = (ev) => { if (ev.target.name === 'ly_do') return; clearTimeout(hen); hen = setTimeout(tinh, 450); };
  f.addEventListener('input', doi); f.addEventListener('change', doi);
  d.querySelector('[data-x]').addEventListener('click', () => d.close());
  f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
    const ld = f.ly_do.value.trim(); if (!ld) { loiHop(d, 'Ghi lý do.'); f.ly_do.focus(); return; }
    let g; try { g = goi(f); } catch (e) { loiHop(d, e.message); return; }
    try { await rpc('app_fin_ca_sua', { p_report: ca.id, p_op: g.op, p: g.p, p_reason: ld, p_xem: false }); d.close(); flash(xong); if (sau) sau(); rerender(); }
    catch (e) { loiHop(d, e.message); }
  }); });
  tinh();
  return d;
}
// Hộp ngoài ca (không có ca để xem trước): thân + lý do; lam(f, lyDo) gửi lệnh
export function hopNgoai({ tieuDe, giaiThich = '', than = '', lam, nutLuu = 'Lưu', nguy = false, xong = 'Đã lưu.' }) {
  const d = dialog(html`<form class="stack ct-dlg" style="gap:12px"><h2 style="margin:0">${tieuDe}</h2>
    ${giaiThich ? html`<div class="st-meta">${giaiThich}</div>` : ''}${than}
    <label class="field"><span>Lý do (bắt buộc)</span><input class="input" name="ly_do" maxlength="300" autocomplete="off"></label><div class="ct-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm ${nguy ? 'danger' : ''}" type="submit">${nutLuu}</button></div></form>`);
  bindMoneyInputs(d);
  const f = d.querySelector('form');
  d.querySelector('[data-x]').addEventListener('click', () => d.close());
  f.addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
    const ld = f.ly_do.value.trim(); if (!ld) { loiHop(d, 'Ghi lý do.'); f.ly_do.focus(); return; }
    try { await lam(f, ld); d.close(); flash(xong); rerender(); } catch (e) { loiHop(d, e.message); }
  }); });
  return d;
}
export const canTien = (f) => { const a = parseMoney(f.amt.value); if (!(a > 0)) throw new Error('Nhập số tiền lớn hơn 0.'); return a; };
export const canNguoi = (f) => { const o = f.nguoi.selectedOptions[0]; if (!o || !o.value) throw new Error('Chọn người nợ.'); return { id: Number(o.value), grp: o.dataset.grp, ten: o.dataset.ten }; };

// ===== Khung ④ Nợ · Thu nợ · Luân chuyển của tháng =====
const LOAI = { no_ca: 'Cho nợ', no_ngoai: 'Cho nợ', thu_ca: 'Thu nợ', thu_ngoai: 'Thu nợ', lc_ca: 'Luân chuyển TM – CK', lc_ngoai: 'Luân chuyển quỹ', khac: '' };
// tệp 282: khung do chot_thang_no.js vẽ (Khách nợ · Nợ nội bộ · Luân chuyển); ở đây chỉ còn cách vẽ MỘT dòng + nút của dòng (mountSua gắn lệnh theo lớp .ct4-*)
export function dongNoLc({ STC, ro, month, cn }) {
  const cho = new Set(((STC && STC.ca_cho) || []).map(Number)); const cas = Object.fromEntries(((STC && STC.cas) || []).map((c) => [c.id, c]));
  const nut = (r) => {
    if (ro || !r) return '';
    if (r.ca_id && cho.has(r.ca_id)) return html`<a class="btn sm secondary" href="#/ca/doi-soat?id=${r.ca_id}&tab=tien">Mở ca để sửa</a>`;
    const b = (cls, t, aria = '') => html`<button type="button" class="btn sm secondary ${cls}" data-id="${r.id}" ${aria ? html`aria-label="${aria}"` : ''}>${t}</button>`;
    if (r.loai === 'no_ca') return html`${b('ct4-nosua', 'Sửa')}${b('ct4-nochi', 'Thành khoản chi')}${b('danger ct4-noxoa', '×', 'Xoá khoản nợ')}`;
    if (r.loai === 'thu_ca') return b('danger ct4-bothu', 'Bỏ thu nợ');
    if (r.loai === 'lc_ca') return b('danger ct4-lcxoa', '×', 'Xoá luân chuyển');
    if (r.loai === 'thu_ngoai') return b('danger ct4-bothu', 'Bỏ thu nợ');
    if (r.loai === 'no_ngoai' || r.loai === 'lc_ngoai') return b('ct4-stc', 'Sửa');
    return html`<a class="st-meta" href="#/quan-ly/so-thu-chi?tab=tong&thang=${month}&cn=${cn}">sửa ở Sổ thu chi</a>`;
  };
  const dong = (r) => { const ca = r.ca_id ? cas[r.ca_id] : null;
    return html`<div class="ct-row" data-n4="${r.id}"><div class="grow"><strong>${LOAI[r.loai] ? `${LOAI[r.loai]} · ` : ''}${r.title || '(không ghi)'}</strong>
      ${r.noi ? dongDuoi(r, { them: ca && cho.has(r.ca_id) ? ['ca chờ đối soát'] : [] }) : html`<div class="st-meta">${ca ? html`<a href="#/ca/phieu?id=${ca.id}">${caTen(ca)}</a>` : `${dmy(r.date)} · ngoài ca`} · ${PM[r.pm] || ''}${r.meta ? ` · ${r.meta}` : ''}${ca && cho.has(r.ca_id) ? ' · ca chờ đối soát' : ''}</div>`}</div>
      <div class="ct-amt ${r.book === 'chi' ? 'ct-neg' : ''}">${r.book === 'chi' ? '−' : '+'}${vnd(r.amount)}</div><span class="toolbar ct-mvb" style="gap:6px">${nut(r)}</span></div>`; };
  return { dong, nut, cas, cho };
}
// 04/12: dòng ghi nợ TM của ca do nhomNo ghép (id tm:<nợ>) — secNo đặt lúc vẽ, mountSua tra để nút Sửa / Thành khoản chi / × chạy như nợ CK
let GHI_THEM = [];
export const datGhiThem = (xs) => { GHI_THEM = Array.isArray(xs) ? xs : []; };
let MO_HOP = null;   // hộp "Thêm" đang gắn (trang vẽ lại thì gắn lại) — để hộp Thêm khoản chi / thu gọi sang khi khoản thuộc một ca
export const moHopThem = (loai) => (MO_HOP ? MO_HOP(loai) : null);

// ===== Gắn nút (gọi sau khi trang Chốt tháng vẽ xong) =====
export function mountSua({ D, STC, cn, month, catOpts }) {
  const CHO = new Set(((STC && STC.ca_cho) || []).map(Number));
  const cas = Object.fromEntries(((STC && STC.cas) || []).map((c) => [String(c.id), c]));
  const mvOf = (b) => (D.moves || []).find((x) => String(x.report_id) === b.dataset.r && x.mkey === b.dataset.k);
  const caOfMv = (m) => cas[String(m.report_id)] || { id: m.report_id, shift: m.shift, date: m.date };
  // --- khoản của ca: Thành nợ / Luân chuyển ---
  $$('.ct-mvno').forEach((b) => b.addEventListener('click', async () => {
    const m = mvOf(b); if (!m) return showSaved('Khoản này vừa thay đổi. Tải lại trang.', true);
    let ds; try { ds = await nguoi(cn); } catch (e) { return showSaved(e.message, true); }
    const kho = ds.find(laKho); const goiKho = b.dataset.kho === '1';
    hopCa({ tieuDe: 'Đổi khoản chi thành nợ', ca: caOfMv(m), xong: 'Đã đổi thành nợ.',
      giaiThich: `Khoản "${m.note || ''}" ${vnd(Math.abs(m.amount))} (${PAY[m.kind]}) không còn là chi phí của quán mà thành nợ trong ca, cùng số, cùng hình thức${goiKho ? ' — quán trả hộ Kho tổng thì chọn "Kho tổng"' : ''}.`,
      than: html`${nguoiSel(ds, goiKho && kho ? kho.id : '')}${ghiChu('', 'không bắt buộc — để trống thì giữ nội dung cũ')}`,
      goi: (f) => { const p = canNguoi(f); return { op: 'mv_no', p: { mkey: m.mkey, person_id: p.id, grp: p.grp, note: f.note.value.trim() || null } }; } });
  }));
  // tệp 291 (anh Tiến 08/12): khoản thu của ca thật ra là khách trả nợ ca trước → bỏ khoản thu, ghi thu nợ trong ca, cùng số, cùng hình thức
  $$('.ct-mvthuno').forEach((b) => b.addEventListener('click', () => {
    const m = mvOf(b); if (!m) return showSaved('Khoản này vừa thay đổi. Tải lại trang.', true);
    const ca = caOfMv(m);
    const nos = ((STC && STC.open_debts) || []).filter((o) => debtBefore(o, { date: ca.date, shift: ca.shift }));
    if (!nos.length) return showSaved('Không có khoản nợ nào ghi trước ca này còn chưa trả — nếu không phải thu nợ thì chọn mục Thu khác.', true);
    const khop = nos.filter((o) => Number(o.amount) === Number(m.amount));
    const idOf = (o) => String(o.id).replace(/^d:/, '');
    hopCa({ tieuDe: 'Đổi khoản thu thành thu nợ', ca, xong: 'Đã đổi thành thu nợ.', nutLuu: 'Đổi thành thu nợ',
      giaiThich: `Khoản "${m.note || ''}" ${vnd(m.amount)} (${PAY[m.kind]}) bỏ khỏi khoản thu của ca và thành khách trả nợ trong ca, cùng số, cùng hình thức — tiền của ca không đổi. Nợ lớn hơn số này thì phần còn lại vẫn là nợ.`,
      than: html`<label class="field"><span>Khoản nợ khách trả</span><select class="input" name="no"><option value="">— Chọn khoản nợ —</option>${nos.map((o) => html`<option value="${idOf(o)}" ${khop.length === 1 && khop[0] === o ? 'selected' : ''}>${o.who} · ${vnd(o.amount)} · ${o.from}</option>`)}</select></label>`,
      goi: (f) => { if (!f.no.value) throw new Error('Chọn khoản nợ khách trả.'); return { op: 'mv_thu_no', p: { mkey: m.mkey, debt: Number(f.no.value) } }; } });
  }));
  $$('.ct-mvlc').forEach((b) => b.addEventListener('click', () => {
    const m = mvOf(b); if (!m) return showSaved('Khoản này vừa thay đổi. Tải lại trang.', true);
    const khac = m.kind === 'chuyen_khoan' ? 'tiền mặt' : 'chuyển khoản';
    hopCa({ tieuDe: 'Đổi thành Luân chuyển TM – CK', ca: caOfMv(m), xong: 'Đã đổi thành luân chuyển.', nutLuu: 'Đổi thành luân chuyển',
      giaiThich: `Dùng khi khách chuyển khoản để lấy tiền mặt (hoặc ngược lại). Giữ khoản "${m.note || ''}" ${signed(m.amount)} (${PAY[m.kind]}), thêm vế ${khac} ${m.amount < 0 ? '+' : '−'}${fmt(Math.abs(m.amount))}; không tính là ${m.amount < 0 ? 'chi phí' : 'thu khác'}.`,
      goi: () => ({ op: 'mv_lc', p: { mkey: m.mkey } }) });
  }));
  // --- phiếu chi chuyển khoản cũ (thêm tay, gắn ca) ---
  const bk = (b) => { const e = (D.entries || []).find((x) => x.id === Number(b.dataset.id)); const m = e && (D.bank_ca || {})['e:' + e.id]; return e && m ? { e, m, ca: cas[String(m.id)] || { id: m.id, shift: m.shift, date: m.date } } : null; };
  $$('.ct-ckdoi').forEach((b) => b.addEventListener('click', () => {
    const x = bk(b); if (!x || !x.m.out) return showSaved('Phiếu này vừa thay đổi. Tải lại trang.', true);
    const { e } = x;
    const d = hopCa({ tieuDe: `Sửa phiếu chi chuyển khoản ${vnd(e.amount)}`, ca: x.ca, xong: 'Đã sửa phiếu chi chuyển khoản.',
      giaiThich: 'Lưu thì phiếu cũ được gỡ và ghi lại đúng loại dưới đây, cùng một lần lưu. Bản cũ giữ trong lịch sử ca.',
      than: html`<div class="pc-line" role="radiogroup" aria-label="Loại"><label class="radio-pill"><input type="radio" name="loai" value="chi" checked> Chi phí của quán</label><label class="radio-pill"><input type="radio" name="loai" value="kho"> Trả hộ Kho tổng</label><label class="radio-pill"><input type="radio" name="loai" value="quy"> Chuyển về quỹ</label></div>
        ${tien(fmt(e.amount))}${ghiChu(e.note || '')}<label class="field" data-l="chi"><span>Hạng mục</span><select class="input" name="cat">${catOpts('chi', e.category_id || '', true)}</select></label>`,
      goi: (f) => { const k = chon(f, 'loai'); const a = canTien(f); const nt = f.note.value.trim();
        if (k === 'chi' && !nt) throw new Error('Ghi nội dung khoản chi.');
        return { op: 'ck_doi', p: { out: x.m.out, loai: k, amount: a, note: nt || null, ...(k === 'chi' && f.cat.value ? { category_id: Number(f.cat.value) } : {}), ...(k === 'quy' ? { month, xac_nhan: 'true' } : {}) } }; } });
    const f = d.querySelector('form'); const an = () => { f.querySelector('[data-l=chi]').style.display = chon(f, 'loai') === 'chi' ? '' : 'none'; };
    f.addEventListener('change', an); an();
  }));
  $$('.ct-ckdel').forEach((b) => b.addEventListener('click', () => {
    const x = bk(b); if (!x || !x.m.out) return showSaved('Phiếu này vừa thay đổi. Tải lại trang.', true);
    hopCa({ tieuDe: `Xoá phiếu chi chuyển khoản ${vnd(x.e.amount)}`, ca: x.ca, nguy: true, nutLuu: 'Xoá phiếu', xong: 'Đã xoá phiếu chi chuyển khoản.',
      giaiThich: `Phần chuyển ra của tài khoản trừ lại — chuyển khoản của ca sẽ thiếu thêm ${vnd(x.e.amount)}. Tiền này là quán trả hộ Kho tổng hoặc chi phí thì bấm Sửa thay vì Xoá.`,
      goi: () => ({ op: 'ck_xoa', p: { out: x.m.out } }) });
  }));
  // --- khoản ngoài ca: Thành nợ / Luân chuyển ---
  const enOf = (b) => (D.entries || []).find((x) => x.id === Number(b.dataset.id));
  $$('.ct-enno').forEach((b) => b.addEventListener('click', async () => {
    const e = enOf(b); if (!e) return showSaved('Khoản này vừa thay đổi. Tải lại trang.', true);
    let ds; try { ds = await nguoi(cn); } catch (er) { return showSaved(er.message, true); }
    const kho = ds.find(laKho);
    hopNgoai({ tieuDe: 'Đổi khoản ngoài ca thành nợ', xong: 'Đã đổi thành nợ.', nutLuu: 'Đổi thành nợ',
      giaiThich: `Khoản "${e.note}" ${vnd(e.amount)} (${PAY[e.pay_method]}) ngày ${dmy(e.entry_date)} thành khoản cho nợ ngoài ca (tiền vẫn đã ra khỏi quỹ), không còn là chi phí.`,
      than: html`${nguoiSel(ds, b.dataset.kho === '1' && kho ? kho.id : '')}${ghiChu('', 'không bắt buộc')}`,
      lam: async (f, ld) => { const p = canNguoi(f); await rpc('app_fin_ngoai_doi', { p_entry: e.id, p_op: 'no', p: { name: p.ten, grp: p.grp, note: f.note.value.trim() || null }, p_reason: ld }); } });
  }));
  $$('.ct-enlc').forEach((b) => b.addEventListener('click', () => {
    const e = enOf(b); if (!e) return showSaved('Khoản này vừa thay đổi. Tải lại trang.', true);
    hopNgoai({ tieuDe: 'Đổi khoản ngoài ca thành luân chuyển quỹ', xong: 'Đã đổi thành luân chuyển.', nutLuu: 'Đổi thành luân chuyển',
      giaiThich: `Khoản "${e.note}" ${vnd(e.amount)} thành phiếu luân chuyển ${e.pay_method === 'chuyen_khoan' ? 'Tài khoản → Tiền mặt' : 'Tiền mặt → Tài khoản'} cùng ngày (tiền chỉ đổi chỗ), không còn là chi phí.`,
      lam: async (f, ld) => { await rpc('app_fin_ngoai_doi', { p_entry: e.id, p_op: 'lc', p: {}, p_reason: ld }); } });
  }));
  // --- dòng Nợ · Thu nợ · Luân chuyển (các khung của chot_thang_no.js) ---
  const R = Object.fromEntries([...noLc(STC), ...GHI_THEM].map((r) => [r.id, r]));
  const caOf = (r) => cas[String(r.ca_id)] || { id: r.ca_id, shift: '', date: r.date };
  const rOf = (b) => R[b.dataset.id];
  $$('.ct4-nosua').forEach((b) => b.addEventListener('click', () => { const r = rOf(b); if (!r) return;
    hopCa({ tieuDe: 'Sửa khoản cho nợ trong ca', ca: caOf(r), xong: 'Đã sửa khoản nợ.', than: html`<div class="st-meta"><b>${r.title}</b></div>${tien(fmt(r.amount))}${pmRadio(r.pm === 'ck' ? 'chuyen_khoan' : 'tien_mat')}`,
      goi: (f) => ({ op: 'no_sua', p: { debt: r.ref, kind: chon(f, 'pay') === 'chuyen_khoan' ? 'ck' : 'muon', amount: String(canTien(f)) } }) }); }));
  $$('.ct4-nochi').forEach((b) => b.addEventListener('click', () => { const r = rOf(b); if (!r) return;
    hopCa({ tieuDe: 'Đổi khoản nợ thành khoản chi', ca: caOf(r), xong: 'Đã đổi thành khoản chi.', nutLuu: 'Đổi thành khoản chi',
      giaiThich: `Khoản nợ ${vnd(r.amount)} bị xoá, ghi lại thành khoản chi của ca cùng số, cùng hình thức (tính vào chi phí).`,
      than: html`${ghiChu(r.title.replace(/^Nợ (TM|CK)[:–] ?/, ''))}<label class="field"><span>Hạng mục</span><select class="input" name="cat">${catOpts('chi', '', true)}</select></label>`,
      goi: (f) => ({ op: 'no_chi', p: { debt: r.ref, note: f.note.value.trim() || null, category_id: f.cat.value || null } }) }); }));
  $$('.ct4-noxoa').forEach((b) => b.addEventListener('click', () => { const r = rOf(b); if (!r) return;
    hopCa({ tieuDe: 'Xoá khoản cho nợ trong ca', ca: caOf(r), nguy: true, nutLuu: 'Xoá khoản nợ', xong: 'Đã xoá khoản nợ.', than: html`<div class="st-meta"><b>${r.title}</b> · ${vnd(r.amount)}</div>`,
      goi: () => ({ op: 'no_xoa', p: { debt: r.ref } }) }); }));
  $$('.ct4-lcxoa').forEach((b) => b.addEventListener('click', () => { const r = rOf(b); if (!r) return;
    hopCa({ tieuDe: 'Xoá Luân chuyển TM – CK', ca: caOf(r), nguy: true, nutLuu: 'Xoá cả hai vế', xong: 'Đã xoá luân chuyển.', than: html`<div class="st-meta"><b>${r.title}</b> · ${vnd(r.amount)} — xoá cả hai vế (tiền mặt và chuyển khoản).</div>`,
      goi: () => ({ op: 'lc_xoa', p: { mkey: r.ref } }) }); }));
  $$('.ct4-bothu').forEach((b) => b.addEventListener('click', () => { const r = rOf(b); if (!r) return;
    if (r.loai === 'thu_ca') {
      hopCa({ tieuDe: 'Bỏ thu nợ trong ca', ca: caOf(r), nguy: true, nutLuu: 'Bỏ thu nợ', xong: 'Đã bỏ thu nợ.', than: html`<div class="st-meta"><b>${r.title}</b> · ${vnd(r.amount)} — khoản nợ quay lại "chưa trả".</div>`,
        goi: () => ({ op: 'bo_thu_no', p: { debt: r.ref } }) });
    } else {
      hopNgoai({ tieuDe: 'Bỏ thu nợ ngoài ca', nguy: true, nutLuu: 'Bỏ thu nợ', xong: 'Đã bỏ thu nợ.', giaiThich: `${r.title} · ${vnd(r.amount)} — khoản nợ quay lại "chưa trả".`,
        lam: async (f, ld) => { await rpc('app_stc_uncollect', { p_debt: r.ref, p_reason: ld }); } });
    } }));
  $$('.ct4-stc').forEach((b) => b.addEventListener('click', async () => {
    try { const m = await import('./pages/so_thu_chi.js?v=2026.12.08.11'); await m.stcSuaNgoai(cn, month, b.dataset.id); } catch (e) { showSaved(e.message, true); } }));
  // --- tệp 282 (L6, L7): MỘT hộp Thêm — ô Ca là tuỳ chọn, không chọn = ngoài ca (mặc định) ---
  const LOAI_THEM = [['chi', 'Khoản chi'], ['thu', 'Khoản thu'], ['no', 'Cho nợ'], ['thu_no', 'Thu nợ'], ['lc', 'Luân chuyển']];
  MO_HOP = (loai0 = 'no') => {
    const ds = caThemDuoc(STC);
    const d = dialog(html`<form class="stack ct-dlg" id="ct4-hop" style="gap:12px"><h2 style="margin:0">Thêm khoản</h2>
      <div class="pc-line" role="radiogroup" aria-label="Loại">${LOAI_THEM.map(([k, l]) => html`<label class="radio-pill"><input type="radio" name="loai" value="${k}" ${k === loai0 ? 'checked' : ''}> ${l}</label>`)}</div>
      <label class="field"><span>Ca (không chọn = ngoài ca)</span><select class="input" name="ca"><option value="">— Ngoài ca: tiền lấy / nộp thẳng quỹ quán —</option>${ds.map((c) => html`<option value="${c.id}">${caTen(c)}${c.staff ? ` · ${c.staff}` : ''}</option>`)}</select></label>
      <div class="st-meta" id="ct4-hop-gt"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Tiếp ›</button></div></form>`);
    const f = d.querySelector('form'); const gt = d.querySelector('#ct4-hop-gt');
    const noi = () => { gt.textContent = f.ca.value ? 'Ghi vào ca đã Hoàn thành: lưu xong ca đó tự Mở lại, quản lý vào Hoàn thành lại.' : ds.length ? 'Ngoài ca: không đổi số của ca nào. Chỉ chọn ca khi khoản này đúng là của ca đó.' : 'Tháng này chưa có ca nào Hoàn thành đối soát nên chỉ ghi được ngoài ca.'; };
    f.addEventListener('change', noi); noi();
    d.querySelector('[data-x]').addEventListener('click', () => d.close());
    f.addEventListener('submit', async (ev) => { ev.preventDefault();
      const ca = ds.find((c) => String(c.id) === f.ca.value); const k = chon(f, 'loai'); d.close();
      if (ca) await themVaoCa(ca, k); else if (k === 'chi' || k === 'thu') document.getElementById(k === 'thu' ? 'ct-add-thu' : 'ct-add')?.click();
      else await themNgoai(k === 'thu_no' ? 'thu' : k); });
    return d;
  };
  $$('.ct4-moi').forEach((b) => b.addEventListener('click', () => MO_HOP(b.dataset.loai || 'no')));
  const themVaoCa = async (ca, k) => {
    if (k === 'chi' || k === 'thu') {
      hopCa({ tieuDe: `Thêm khoản ${k} vào ca`, ca, them: true, xong: `Đã thêm khoản ${k}.`, than: html`${ghiChu('', k === 'chi' ? 'vd: Mua đá' : 'vd: Bán vỏ thùng')}${tien()}${pmRadio('tien_mat')}<label class="field"><span>Hạng mục</span><select class="input" name="cat">${catOpts(k, '', true)}</select></label>`,
        goi: (f) => { const a = canTien(f); const nt = f.note.value.trim(); if (!nt) throw new Error('Ghi nội dung khoản.');
          return { op: 'move', p: { kind: chon(f, 'pay'), amount: k === 'chi' ? -a : a, note: nt, ...(f.cat.value ? { category_id: Number(f.cat.value) } : {}) } }; } });
    } else if (k === 'no') {
      let ps; try { ps = await nguoi(cn); } catch (e) { return showSaved(e.message, true); }
      hopCa({ tieuDe: 'Thêm khoản cho nợ vào ca', ca, them: true, xong: 'Đã thêm khoản nợ.', than: html`${nguoiSel(ps, '')}${tien()}${pmRadio('tien_mat')}${ghiChu('', 'không bắt buộc')}`,
        goi: (f) => { const p = canNguoi(f); return { op: 'no_them', p: { kind: chon(f, 'pay') === 'chuyen_khoan' ? 'ck' : 'muon', amount: String(canTien(f)), person_id: String(p.id), grp: p.grp, note: f.note.value.trim() || null } }; } });
    } else if (k === 'thu_no') {
      const nos = (STC.open_debts || []).filter((o) => debtBefore(o, { date: ca.date, shift: ca.shift }));
      if (!nos.length) return showSaved('Không có khoản nợ nào ghi trước ca này còn chưa trả.', true);
      hopCa({ tieuDe: 'Thêm khách trả nợ vào ca', ca, them: true, xong: 'Đã ghi thu nợ.', giaiThich: 'Khách trả ít hơn số nợ thì phần còn lại thành khoản nợ riêng.',
        than: html`<label class="field"><span>Khoản nợ</span><select class="input" name="no"><option value="">— Chọn khoản nợ —</option>${nos.map((o) => html`<option value="${String(o.id).replace(/^d:/, '')}" data-amt="${o.amount}">${o.who} · ${vnd(o.amount)} · ${o.from}</option>`)}</select></label>${tien()}${pmRadio('tien_mat')}`,
        goi: (f) => { if (!f.no.value) throw new Error('Chọn khoản nợ.'); return { op: 'thu_no', p: { debt: Number(f.no.value), kind: chon(f, 'pay'), amount: canTien(f) } }; } });
      const f = document.querySelector('dialog:last-of-type form');
      f?.no.addEventListener('change', () => { const o = f.no.selectedOptions[0]; if (o?.dataset.amt && !parseMoney(f.amt.value)) f.amt.value = fmt(o.dataset.amt); });
    } else if (k === 'lc') {
      hopCa({ tieuDe: 'Thêm Luân chuyển TM – CK vào ca', ca, them: true, xong: 'Đã thêm luân chuyển.',
        than: html`<div class="pc-line" role="radiogroup" aria-label="Chiều"><label class="radio-pill"><input type="radio" name="out" value="tien_mat" checked> Tiền mặt ra, chuyển khoản vào</label><label class="radio-pill"><input type="radio" name="out" value="chuyen_khoan"> Chuyển khoản ra, tiền mặt vào</label></div>${tien()}${ghiChu('', 'vd: khách CK lấy tiền mặt')}`,
        goi: (f) => ({ op: 'lc_them', p: { out_kind: chon(f, 'out'), amount: canTien(f), note: f.note.value.trim() || null } }) });
    }
  };
  // --- + Ngoài ca: Cho nợ · Thu nợ · Luân chuyển quỹ (đúng lệnh của Sổ thu chi) ---
  const themNgoai = async (k0 = 'no') => {
    let ps; try { ps = await nguoi(cn); } catch (e) { return showSaved(e.message, true); }
    const nos = STC.open_debts || []; const ngay0 = `${month}-01`;
    const d = hopNgoai({ tieuDe: 'Thêm nợ / thu nợ / luân chuyển ngoài ca', xong: 'Đã ghi.',
      than: html`<div class="pc-line" role="radiogroup" aria-label="Loại"><label class="radio-pill"><input type="radio" name="loai" value="no" ${k0 === 'no' ? 'checked' : ''}> Cho nợ</label><label class="radio-pill"><input type="radio" name="loai" value="thu" ${k0 === 'thu' ? 'checked' : ''}> Thu nợ</label><label class="radio-pill"><input type="radio" name="loai" value="lc" ${k0 === 'lc' ? 'checked' : ''}> Luân chuyển quỹ</label></div>
        <label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" value="${ngay0}" min="${month}-01" max="${month}-31"></label>
        <div data-l="no">${nguoiSel(ps, '')}</div>
        <label class="field" data-l="thu"><span>Khoản nợ</span><select class="input" name="no"><option value="">— Chọn khoản nợ —</option>${nos.map((o) => html`<option value="${String(o.id).replace(/^d:/, '')}">${o.who} · ${vnd(o.amount)} · ${o.from}</option>`)}</select></label>
        <div class="pc-line" role="radiogroup" aria-label="Chiều" data-l="lc"><label class="radio-pill"><input type="radio" name="dir" value="tm_tk" checked> Tiền mặt → Tài khoản</label><label class="radio-pill"><input type="radio" name="dir" value="tk_tm"> Tài khoản → Tiền mặt</label></div>
        ${tien()}<div data-l="no thu">${pmRadio('tien_mat')}</div><div data-l="lc">${ghiChu('', 'không bắt buộc')}</div>`,
      lam: async (f, ld) => { const k = chon(f, 'loai'); const a = canTien(f); const ngay = f.ngay.value;
        if (k === 'no') { const p = canNguoi(f); await hoiTrung((x) => rpc('app_stc_debt_save', x), { p_id: null, p: { branch_id: cn, name: p.ten, grp: p.grp, amount: a, kind: chon(f, 'pay') === 'chuyen_khoan' ? 'ck' : 'muon', date: ngay }, p_reason: ld }); }
        else if (k === 'thu') { if (!f.no.value) throw new Error('Chọn khoản nợ.'); await rpc('app_stc_collect', { p_debt: Number(f.no.value), p: { date: ngay, kind: chon(f, 'pay'), amount: a }, p_reason: ld }); }
        else await hoiTrung((x) => rpc('app_stc_transfer_save', x), { p_id: null, p: { branch_id: cn, date: ngay, direction: chon(f, 'dir'), amount: a, note: f.note.value.trim() }, p_reason: ld }); } });
    const f = d.querySelector('form'); const an = () => { const k = chon(f, 'loai'); f.querySelectorAll('[data-l]').forEach((x) => { x.style.display = x.dataset.l.split(' ').includes(k) ? '' : 'none'; }); };   // không dùng hidden: .field / .pc-line đè
    f.addEventListener('change', an); an();
  };
}
