// Hàng hoá › Kiểm soát (bước 104, anh Tiến chốt 15/11/2026) — kế toán kho theo dõi sau đối soát:
//  * Chờ giao bù: món nhận THIẾU so với phiếu xuất → kho giao bù ở lần sau (hoá đơn gốc giữ nguyên). Bấm tay "Đã giao bù" (tệp 330) chỉ chọn
//    hàng nhận dư ngoài hoá đơn (chưa có phiếu xuất), cùng món, đủ số → không đổi tiền. Huỷ cần lý do rõ (ít nhất 3 chữ), lưu Lịch sử phiếu;
//    phiếu đã trả kho / Chủ đã tích / đã tích "Đã nhập kho IVT" thì khoá (máy chủ trả 'khoa' — câu lý do).
//  * Chờ hoá đơn bổ sung: món nhận THỪA → kho tính thêm tiền, kế toán ghi số hoá đơn bổ sung + số tiền (chỉ để theo dõi).
//  * Tiền tháng (rà soát 23/12/2026, tệp 351 — luật 16/12 "phiếu IVT làm chuẩn"): MỘT số = tổng phiếu kho IVT của tháng, đúng số Trả kho / Quỹ kho /
//    Chốt tháng dùng. Dòng ghi "giao bù" nằm trên phiếu kho có tiền và hoá đơn bổ sung ghi tay không trừ / cộng nữa — chỉ nhắc đối chiếu với kho (tienThang).
//    Công thức cũ (tới 23/12/2026), KHÔNG dùng nữa:
//  * Tiền tháng: tổng phiếu xuất − hàng giao bù (không tính tiền) + hoá đơn bổ sung = phải trả kho tổng.
import { render as rerender } from '../app.js?v=2026.12.23.19';
import { catalog, vnToday } from '../data.js?v=2026.12.23.19';
import { rpc } from '../sb.js?v=2026.12.23.19';
import { dmy, fmt } from '../tien.js?v=2026.12.23.19';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.23.19';
import { uploadFiles } from './ke_toan_hoa_don.js?v=2026.12.23.19';
import { LY_DO_HUY, lyDoRo, lyDoChuan } from '../hang_ly_do.js?v=2026.12.23.19';
import { KINDS, LOC_CSS, coverRange, dateOf, locBar, locLabel, locQuery, locRemember, locTooLong, wireLoc } from '../loc_ngay.js?v=2026.12.23.19';

export const perm = ['ke_toan', 'doi_soat'];
const LS_BR = 'ckBranch';
import { tienThang } from '../hang_ivt_tinh.js?v=2026.12.23.19';   // tệp 351 — để riêng dưới khối import cho dễ ghép nhánh
import { csDuoc } from '../hh_cs.js?v=2026.12.23.19';   // tệp 357
const lsGet = () => { try { return Number(localStorage.getItem(LS_BR)) || null; } catch (_) { return null; } };
const lsSet = (v) => { try { localStorage.setItem(LS_BR, String(v)); } catch (_) { /* bỏ qua */ } };
const q3 = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 }));
const numOf = (v) => { const s = String(v ?? '').trim().replace(/\./g, '').replace(',', '.'); if (s === '') return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
const money = (n) => (n === null || n === undefined ? '' : `${fmt(n)}đ`);

export async function render({ params }) {
  const today = vnToday();
  // bước 167: lọc loại ngày + khoảng ngày chỉ áp cho DANH SÁCH; tiền tháng vẫn tính cả tháng (tháng của ngày "đến", hoặc ?thang= cũ)
  const KD = ['giao', 'nhan', 'ds'];
  const L = locRemember('ks', { params, kinds: KD, today });
  const month = L.month || L.to.slice(0, 7);
  const cat = await catalog();
  const brs = await csDuoc((cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code })));   // tệp 357: quản lý cơ sở chỉ quán được giao việc hàng hoá
  const has = (v) => brs.some((b) => String(b.id) === String(v));
  const br = has(params.cn) ? Number(params.cn) : has(lsGet()) ? lsGet() : brs[0]?.id; if (br) lsSet(br);
  const BR = brs.find((b) => b.id === br) || {};
  const q = (o) => '#/hang-hoa/kiem-soat?' + Object.entries({ cn: br, ...locQuery(L), ...o }).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${v}`).join('&');
  // bước 174: khoảng ngày quá 400 ngày → không gọi máy chủ, hiện thanh lọc để chọn lại
  if (L.tooLong) return { title: 'Kiểm soát hàng hoá', html: html`${KS_CSS}${LOC_CSS}<div class="ks-wrap"><div class="page-head"><div><h1>Kiểm soát hàng hoá</h1></div></div>${locTooLong(L, KD, (o) => q(locQuery(o)))}</div>`,
    mount() { wireLoc($('.ks-wrap'), L, (o) => q(locQuery(o))); } };
  const [All, C] = await Promise.all([rpc('app_gh_control', { p_branch: null, p_month: month }), rpc('app_gh_control', { p_branch: br, p_month: month, p_from: L.from, p_to: L.to, p_kind: L.kind })]);
  const nOpen = (id) => (All.open || []).filter((f) => f.branch_id === id).length + (All.need_bu || []).filter((x) => x.branch_id === id).length;
  // mục chưa có ngày theo loại: thiếu hoá đơn giao (chưa đối soát) khi lọc Ngày đối soát → vẫn hiện; máy chủ cũ chưa trả ngày nhận / đối soát → vẫn hiện
  const inF = (f, na) => { const d = dateOf(f, L.kind); return d == null ? na || (L.kind !== 'giao' && f.received_date === undefined) : d >= L.from && d <= L.to; };
  const nbAll = C.need_bu || []; const nb = nbAll.filter((x) => inF(x, L.kind === 'ds'));
  const openAll = C.open || []; const openF = openAll.filter((f) => inF(f));
  const bu = openF.filter((f) => f.kind === 'bu'); const bs = openF.filter((f) => f.kind === 'hd_bs');
  const hidden = [...nbAll.filter((x) => !nb.includes(x)), ...openAll.filter((f) => !openF.includes(f))];
  const cover = hidden.length ? coverRange(hidden, L) : null;
  const done = (C.done || []).filter((f) => inF(f)); const M = C.money; const kt = !!C.kt;
  const T = tienThang(M); const ngay = (d) => (d ? ` (${dmy(String(d).slice(0, 10)).slice(0, 5)})` : '');   // tệp 351: tiền hàng tháng một số
  const from = (f) => html`<span class="st-meta">${f.doc_no ? `phiếu ${f.doc_no}` : 'lần giao'}${f.work_date ? ` · ${dmy(f.work_date).slice(0, 5)}` : ''}${f.days > 0 ? html` · <b class="${f.days >= 7 ? 'ks-old' : ''}">chờ ${f.days} ngày</b>` : ''}</span>`;
  const hasBu = (f) => f.kind === 'bu' && Number(f.bu_got) > 0;
  // tệp 337 (rà soát giao hàng 19/12, A6): kho giao bù một phần, không ai chờ xác nhận → kế toán huỷ PHẦN CÒN LẠI có lý do (máy chủ tách thành dòng "Đã huỷ" riêng, Hoàn tác thì gộp lại)
  const conLai = (f) => hasBu(f) && !Number(f.bu_wait) && !Number(f.bu_kt_wait) && Number(f.bu_got) < Number(f.qty);   // chờ quản lý / kế toán chốt thì chưa   // tệp 210: món đã có lần nhận hàng giao bù → xử lý ở phiếu gốc, không ghép tay / huỷ ở đây
  const lock = (f) => (f.khoa ? html`<br><span class="ks-lock">🔒 ${f.khoa}</span>` : '');   // tệp 330: phiếu đã trả kho / Chủ đã tích / đã tích IVT → không huỷ / xử lý / hoàn tác
  const item = (f, btn) => html`<div class="ks-row" data-f="${f.id}"><div class="grow"><b>${f.name}</b>${f.extra ? html` <span class="pill off">ngoài phiếu</span>` : ''} · ${f.kind === 'bu' ? 'thiếu' : f.extra ? 'nhận' : 'thừa'} <b>${q3(f.qty)} ${f.unit || ''}</b>${f.extra ? html` · <b class="ks-old">chưa có giá</b>` : f.amount != null ? html` · <span class="st-meta">tạm tính ${money(f.amount)}</span>` : ''}<br>${from(f)}${f.note ? html`<span class="st-meta"> · ${f.note}</span>` : ''}${hasBu(f) ? html`<br><a class="ks-bu" href="#/hang-hoa/doi-soat?xem=${f.invoice_id}">🔁 đã nhận bù ${q3(f.bu_got)}/${q3(f.qty)} ${f.unit || ''}${f.bu_wait ? ' — chờ quản lý xác nhận' : ''} ›</a>` : ''}${lock(f)}</div>
      ${kt && !hasBu(f) && !f.khoa ? html`<span class="ks-act">${btn}<button type="button" class="btn sm secondary ks-cancel">Huỷ…</button></span>` : ''}${kt && conLai(f) && !f.khoa ? html`<span class="ks-act"><button type="button" class="btn sm secondary ks-cancel">Huỷ phần còn lại…</button></span>` : ''}</div>`;
  const doneRow = (f) => html`<div class="ks-row ks-done" data-f="${f.id}"><div class="grow"><span class="pill ${f.status === 'huy' ? 'mute' : 'ok'}">${f.status === 'huy' ? 'Đã huỷ' : f.kind === 'bu' ? 'Đã giao bù' : 'Đã có HĐ bổ sung'}</span>
      <b>${f.name}</b> · ${q3(f.qty)} ${f.unit || ''}${f.status === 'huy' && f.amount != null && !f.extra ? ` · ${money(f.amount)}` : ''}<br><span class="st-meta">${f.status === 'huy' ? `Lý do: ${f.note || ''}` : f.kind === 'bu' && f.how === 'nhan_bu' ? `đã nhận hàng giao bù${f.bu_at ? ' ' + dmy(String(f.bu_at).slice(0, 10)).slice(0, 5) : ''}${f.bu_by ? ' · ' + f.bu_by : ''} · không tính thêm tiền` : f.kind === 'bu' ? (f.resolved_doc ? `giao bù trong phiếu ${f.resolved_doc}${Number(f.resolved_amount) ? ` · kho vẫn tính ${money(f.resolved_amount)} trên phiếu đó` : ''}` : 'giao bù bằng hàng nhận dư ngoài hoá đơn · không đổi tiền') : `HĐ ${f.resolved_ref || ''}${f.resolved_amount != null ? ` · ${money(f.resolved_amount)}` : ''}`}${f.status !== 'huy' && f.note ? ` · ${f.note}` : ''} · ${f.resolved_by || ''} ${f.resolved_at ? dmy(String(f.resolved_at).slice(0, 10)).slice(0, 5) : ''}</span>${lock(f)}</div>
      ${f.how === 'nhan_bu' ? html`<span class="ks-act"><a class="btn sm secondary" href="#/hang-hoa/doi-soat?xem=${f.invoice_id}">Xem phiếu ›</a></span>` : kt && !f.khoa ? html`<span class="ks-act"><button type="button" class="btn sm secondary ks-undo">Hoàn tác</button></span>` : ''}</div>`;
  return {
    title: 'Kiểm soát hàng hoá',
    html: html`${KS_CSS}${LOC_CSS}<div class="ks-wrap"><div class="page-head"><div><h1>Kiểm soát hàng hoá</h1><div class="sub">Sau khi quản lý đối soát: món <b>thiếu</b> chờ kho giao bù (hoá đơn giữ nguyên), món <b>thừa</b> chờ kế toán lên hoá đơn bổ sung. Cuối tháng xem tiền phải trả kho.</div></div></div>
      <section class="card ks-bar"><nav class="branch-tabs" aria-label="Cơ sở">${brs.map((b) => html`<a class="${b.id === br ? 'on' : ''}" href="${q({ cn: b.id })}">${b.code}${nOpen(b.id) ? html` <span class="badge">${nOpen(b.id)}</span>` : ''}</a>`)}</nav>
        ${locBar(L, KD, (o) => q(locQuery(o)))}</section>
      ${hidden.length ? html`<div class="card loc-more" id="ks-hidden"><span>Còn <b>${hidden.length}</b> mục đang chờ ngoài khoảng ngày đang lọc.</span>${cover ? html`<a class="btn sm secondary" href="${q(locQuery(cover))}">Hiện cả</a>` : ''}</div>` : ''}
      ${T ? html`<section class="card ks-money"><b>Tiền hàng tháng ${Number(month.slice(5))}/${month.slice(0, 4)} · ${BR.code || ''}</b><span class="st-meta">Tính cả tháng (không theo khoảng ngày đang lọc).</span>
          <div class="ks-kv"><span>Phiếu xuất kho IVT (${T.n} phiếu)</span><b>${money(T.tong)}</b>
            <span class="ks-tot">Phải trả kho tổng</span><b class="ks-tot">${money(T.phaiTra)}</b></div>
          <div class="st-meta" id="ks-mot-so">Trả kho tính theo từng phiếu IVT — số này bằng số ở Trả kho, Quỹ kho và Chốt tháng.</div>
          ${T.bu ? html`<div class="ks-nhac" id="ks-nhac-bu"><b>⚠ Cần kiểm với kho: ${money(T.bu)} có thể bị tính tiền hai lần</b> (đã nằm trong số trên) — món kế toán ghi là hàng giao bù nhưng phiếu kho sau vẫn tính tiền.
            ${T.buDs.map((x) => html`<div class="ks-nhac-d">${x.name} ${q3(x.qty)} ${x.unit || ''} — phiếu ${x.doc_no || ''}${ngay(x.work_date)}${x.goc_doc ? `, bù cho phiếu ${x.goc_doc}` : ''} · ${money(x.amount)}</div>`)}
            <div>Trả kho tính theo phiếu IVT nên vẫn gồm khoản này. Kiểm lại với kho trước khi trả.</div></div>` : ''}
          ${T.bs ? html`<div class="ks-nhac" id="ks-nhac-bs"><b>⚠ Chưa nằm trong số trên: ${money(T.bs)} hoá đơn bổ sung ghi tay</b> — chưa có phiếu kho IVT nào mang số tiền này.
            ${T.bsDs.map((x) => html`<div class="ks-nhac-d">${x.name} ${q3(x.qty)} ${x.unit || ''} — số ghi ${x.ref || ''}${x.goc_doc ? `, hàng thừa của phiếu ${x.goc_doc}${ngay(x.goc_date)}` : ''} · ${money(x.amount)}</div>`)}
            <div>Kho phải lên phiếu trên IVT và kế toán tải phiếu đó lên thì khoản này mới vào tiền trả kho.</div></div>` : ''}
          ${openAll.length ? html`<div class="st-meta">Còn ${openAll.length} món chưa xử lý ở bên dưới.</div>` : ''}</section>` : ''}
      ${nb.length ? html`<section class="card ks-sec ks-nb"><div class="ks-h"><b>📄 Thiếu hoá đơn giao — cần tải hoá đơn bù</b><span class="pill off">${nb.length}</span></div>
        <div class="st-meta">Nhân viên nhận hàng mà tài xế không mang hoá đơn giao. Kế toán tải hoá đơn bù (ảnh / PDF) thì quản lý mới xác nhận đối soát xong.</div>
        ${nb.map((x) => html`<div class="ks-row" data-i="${x.id}"><div class="grow"><b>${x.doc_no || 'Chưa có phiếu xuất'}</b> · nhận ${x.received_at ? dmy(String(x.received_at).slice(0, 10)).slice(0, 5) : ''}${x.received_by ? ` · ${x.received_by}` : ''}<br><span class="st-meta">NV ghi: ${x.deliv_note || '—'}</span></div>
          ${kt ? html`<span class="ks-act"><label class="btn sm">Tải hoá đơn bù ›<input type="file" class="ks-bufile" accept="image/*,application/pdf" hidden></label></span>` : ''}</div>`)}</section>` : ''}
      <section class="card ks-sec"><div class="ks-h"><b>⏳ Chờ giao bù</b><span class="pill ${bu.length ? 'warn' : 'mute'}">${bu.length}</span></div>
        <div class="st-meta">Món nhận thiếu (kho còn nợ). Kho mang bù thì nhân viên nhận ở dòng "Hàng thiếu" của phiếu gốc. Hàng bù đã nằm trong một lần nhận dư ngoài hoá đơn thì bấm "Đã giao bù" và chọn lần nhận đó — không đổi tiền.</div>
        ${bu.length ? bu.map((f) => item(f, html`<button type="button" class="btn sm ks-bu">Đã giao bù ›</button>`)) : html`<div class="st-meta ks-empty">Không có món nào chờ giao bù.</div>`}</section>
      <section class="card ks-sec"><div class="ks-h"><b>🧾 Chờ hoá đơn bổ sung</b><span class="pill ${bs.length ? 'warn' : 'mute'}">${bs.length}</span></div>
        <div class="st-meta">Món nhận thừa → kho tính thêm tiền. Kế toán ghi số hoá đơn bổ sung + số tiền để theo dõi; tiền trả kho chỉ tính khi phiếu kho IVT của món đó được tải lên.</div>
        ${bs.length ? bs.map((f) => item(f, html`<button type="button" class="btn sm ks-hd">Đã có hoá đơn ›</button>`)) : html`<div class="st-meta ks-empty">Không có món nào chờ hoá đơn bổ sung.</div>`}</section>
      <section class="card ks-sec"><div class="ks-h"><b>✓ Đã xử lý <span class="st-meta">· ${KINDS[L.kind].toLowerCase()} ${locLabel(L)}</span></b><span class="pill mute">${done.length}</span></div>
        ${done.length ? done.map(doneRow) : html`<div class="st-meta ks-empty">Chưa có.</div>`}</section>
      ${kt ? '' : html`<div class="st-meta">Chỉ kế toán bấm xử lý được; quản lý chỉ xem.</div>`}</div>`,
    mount() {
      wireLoc($('.ks-wrap'), L, (o) => q(locQuery(o)));
      const all = [...(C.open || []), ...done];
      const fOf = (b) => all.find((x) => x.id === Number(b.closest('[data-f]').dataset.f));
      const err = (dl, m) => { dl.querySelector('.ks-err').innerHTML = str(html`<div class="alert error">${m}</div>`); };
      $$('button.ks-bu').forEach((b) => b.addEventListener('click', async () => {
        const f = fOf(b); let L = [];
        try { L = await rpc('app_gh_bu_lines', { p_followup: f.id }); } catch (e) { showSaved(e.message, true); return; }
        const dl = dialog(html`<form class="stack" style="gap:8px;width:min(480px, calc(100vw - 40px))"><h2 style="margin:0">Đã giao bù · ${f.name}</h2>
          <div class="st-meta">Thiếu ${q3(f.qty)} ${f.unit || ''} ở ${f.doc_no ? 'phiếu ' + f.doc_no : 'lần giao'}${f.work_date ? ' ' + dmy(f.work_date).slice(0, 5) : ''}. Chỉ chọn được hàng <b>nhận dư ngoài hoá đơn</b> (chưa có phiếu xuất) của ${BR.code}, cùng món, đủ số còn thiếu — không đổi tiền.</div>
          <div class="ks-cands">${L.length ? L.map((l, i) => html`<label class="ks-cand same"><input type="radio" name="ln" value="${l.line_id}" ${i === 0 ? 'checked' : ''}><span><b>${l.name}</b> · dư <b>${q3(l.du)} ${l.unit || ''}</b><br><span class="st-meta">${l.split ? 'hàng thừa tách ra' : 'lần nhận không hoá đơn'}${l.work_date ? ' · nhận ' + dmy(l.work_date).slice(0, 5) : ''}</span></span></label>`)
            : html`<div class="alert warn" style="margin:0">Chưa có lần nhận nào dư đủ ${q3(f.qty)} ${f.unit || ''} ${f.name} ngoài hoá đơn. Kho mang bù thì nhân viên nhận ở dòng "Hàng thiếu" của phiếu gốc; hàng bù về cùng chuyến hàng mới thì quản lý ghi "tính là giao bù" khi soát.</div>`}</div>
          <input class="input sm" name="nt" placeholder="Ghi chú (không bắt buộc)"><div class="ks-err"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Đóng</button>${L.length ? html`<button class="btn sm" type="submit">Lưu đã giao bù</button>` : ''}</div></form>`);
        const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
        fm.addEventListener('submit', async (e) => { e.preventDefault(); const ln = fm.querySelector('input[name=ln]:checked');
          if (!ln) { err(dl, 'Chọn lần nhận có hàng dư.'); return; }
          // tệp 330: chỉ hàng dư ngoài hoá đơn (chưa có phiếu xuất) → không đổi tiền; bỏ câu hỏi a4.31 "CẢ DÒNG không tính tiền"
          try { await rpc('app_gh_fu_resolve', { p_id: f.id, p_line: Number(ln.value), p_ref: null, p_amount: null, p_note: fm.nt.value }); dl.close(); flash('Đã ghi giao bù — không đổi tiền.'); rerender(); }
          catch (er) { err(dl, er.message); } });
      }));
      $$('.ks-hd').forEach((b) => b.addEventListener('click', () => {
        const f = fOf(b);
        const dl = dialog(html`<form class="stack" style="gap:8px;width:min(420px, calc(100vw - 40px))"><h2 style="margin:0">Hoá đơn bổ sung · ${f.name}</h2>
          <div class="st-meta">Thừa ${q3(f.qty)} ${f.unit || ''} ở ${f.doc_no ? 'phiếu ' + f.doc_no : 'lần giao'}${f.amount != null ? ` · tạm tính ${money(f.amount)}` : ''}.</div>
          <label class="field"><span>Số hoá đơn bổ sung</span><input class="input" name="ref" autocomplete="off"></label>
          <label class="field"><span>Số tiền (đ)${f.extra ? ' — món ngoài phiếu, chưa có giá' : ''}</span><input class="input" name="amt" inputmode="numeric" autocomplete="off" value="${f.amount != null && !f.extra ? fmt(f.amount) : ''}"></label>
          <input class="input sm" name="nt" placeholder="Ghi chú (không bắt buộc)"><div class="ks-err"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
        const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
        fm.addEventListener('submit', async (e) => { e.preventDefault(); const amt = numOf(fm.amt.value);
          if (!fm.ref.value.trim()) { err(dl, 'Ghi số hoá đơn bổ sung.'); return; }
          if (amt === null || amt < 0) { err(dl, 'Nhập số tiền.'); return; }
          try { await rpc('app_gh_fu_resolve', { p_id: f.id, p_line: null, p_ref: fm.ref.value.trim(), p_amount: Math.round(amt), p_note: fm.nt.value }); dl.close(); flash('Đã ghi hoá đơn bổ sung.'); rerender(); }
          catch (er) { err(dl, er.message); } });
      }));
      $$('.ks-cancel').forEach((b) => b.addEventListener('click', () => {
        const f = fOf(b); const cl = conLai(f); const sl = cl ? Number(f.qty) - Number(f.bu_got) : Number(f.qty);
        const dl = dialog(html`<form class="stack" style="gap:8px;width:min(440px, calc(100vw - 40px))"><h2 style="margin:0">${cl ? 'Huỷ phần còn lại' : 'Huỷ theo dõi'} · ${f.name}</h2>
          <div class="ks-huy"><b>${f.kind === 'bu' ? (cl ? 'Còn thiếu' : 'Thiếu') : f.extra ? 'Nhận' : 'Thừa'} ${q3(sl)} ${f.unit || ''}</b>${cl ? html` <span class="st-meta">(đã nhận bù ${q3(f.bu_got)}/${q3(f.qty)})</span>` : ''}${f.amount != null && !f.extra && !cl ? html` · tạm tính <b>${money(f.amount)}</b>` : ''}<br><span class="st-meta">${f.doc_no ? 'phiếu ' + f.doc_no : 'lần giao'}${f.work_date ? ' · ' + dmy(f.work_date).slice(0, 5) : ''}</span></div>
          <div class="st-meta">Dùng khi không cần giao bù / không lên hoá đơn bổ sung (vd: kho đã trừ tiền, nhân viên đếm nhầm…). Lần huỷ lưu mãi trong <b>Lịch sử phiếu</b>: ai huỷ, lúc nào, món, số, tiền, lý do.</div>
          <label class="field"><span>Lý do (bắt buộc, ít nhất 3 chữ)</span><input class="input" name="rs" autocomplete="off" placeholder="vd: kho đã trừ tiền"></label><div class="ks-err"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Đóng</button><button class="btn sm" type="submit">${cl ? 'Huỷ phần còn lại' : 'Huỷ theo dõi'}</button></div></form>`);
        const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
        fm.addEventListener('submit', async (e) => { e.preventDefault(); const ly = lyDoChuan(fm.rs.value); if (!lyDoRo(ly)) { err(dl, LY_DO_HUY); return; }   // tệp 330: cùng luật máy chủ; 22/12 gom khoảng trắng lạ
          try { await rpc('app_gh_fu_cancel', { p_id: f.id, p_reason: ly }); dl.close(); flash('Đã huỷ — đã lưu vào Lịch sử phiếu.'); rerender(); } catch (er) { err(dl, er.message); } });
      }));
      $$('.ks-bufile').forEach((inp) => inp.addEventListener('change', async () => {
        const file = inp.files[0]; inp.value = ''; if (!file) return; const iid = Number(inp.closest('[data-i]').dataset.i);
        showSaved('Đang tải hoá đơn bù…');
        try { await uploadFiles('hd' + iid, [file], (path, ff) => rpc('app_gh_bu_file', { p_id: iid, p_path: path, p_name: ff.name })); flash('Đã tải hoá đơn bù — quản lý xác nhận đối soát xong được.'); rerender(); }
        catch (e) { showSaved(e.message, true); }
      }));
      $$('.ks-undo').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Hoàn tác — đưa món này về danh sách chờ xử lý?')) return;
        b.disabled = true;
        try { await rpc('app_gh_fu_undo', { p_id: fOf(b).id }); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); }
      }));
    },
  };
}

const KS_CSS = html`<style>
  .ks-wrap { max-width: 860px; width: 100%; min-width: 0; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
  .ks-bar { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; }
  .ks-money { display: flex; flex-direction: column; gap: 6px; }
  .ks-kv { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; font-size: 14px; } .ks-kv b { text-align: right; white-space: nowrap; }
  .ks-tot { border-top: 1px solid var(--line); padding-top: 5px; font-weight: 800; font-size: 15px; }
  .ks-nhac { margin-top: 4px; padding: 8px 10px; border: 1px solid #fcd34d; border-radius: 8px; background: #fffbeb; color: #78350f; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; } .ks-nhac-d { padding: 2px 0 2px 10px; }
  .ks-sec { display: flex; flex-direction: column; gap: 4px; } .ks-h { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
  .ks-row { display: flex; gap: 8px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line); } .ks-row .grow { min-width: 0; flex: 1 1 auto; overflow-wrap: anywhere; }
  .ks-act { display: flex; gap: 4px; flex: 0 0 auto; flex-wrap: wrap; justify-content: flex-end; } .ks-act .btn { width: auto; white-space: nowrap; }
  .ks-done { opacity: .85; } .ks-done .pill { margin-right: 4px; } .ks-old { color: #b91c1c; } .ks-bu { font-size: 13px; font-weight: 600; color: var(--primary); text-decoration: none; } .ks-empty { padding: 6px 0; }
  .ks-cands { display: flex; flex-direction: column; gap: 4px; max-height: 50vh; overflow: auto; }
  .ks-cand { display: flex; gap: 8px; align-items: flex-start; padding: 6px; border: 1px solid var(--line); border-radius: 8px; cursor: pointer; } .ks-cand.same { border-color: var(--primary); }
  .ks-cand input { margin-top: 3px; width: 18px; height: 18px; flex: 0 0 auto; }
  .ks-lock { font-size: 13px; color: #92400e; } .ks-huy { padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px; overflow-wrap: anywhere; }
  @media (max-width: 560px) { .ks-row { flex-direction: column; align-items: stretch; } .ks-act { justify-content: flex-start; } }
</style>`;
