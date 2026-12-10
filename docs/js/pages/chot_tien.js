// Soát và Chốt tiền của quản lý (#/quan-ly/chot-thang/tien?cn=&thang=) — luật chốt tiền đợt 2, máy chủ tệp 274 (anh Tiến chốt 03/12/2026, luật 4).
// Hiện lại toàn bộ thu chi của quán theo hạng mục (cùng cách gom với khung ③ của Chốt tháng), tiền rút cuối tháng, rồi quản lý tích xác nhận và bấm Chốt tiền.
// Máy chủ kiểm lại mọi điều kiện trong cùng giao dịch (app_fin_tien_chot); thiếu gì thì báo, không lưu gì.
import { vnToday } from '../data.js?v=2026.12.10.12';
import { rpc } from '../sb.js?v=2026.12.10.12';
import { dmy, dt, fmt, signed, vnd } from '../tien.js?v=2026.12.10.12';
import { $, flash, html } from '../ui.js?v=2026.12.10.12';
import { hangMuc, phanTramChu, phieu } from '../chot_thang_tinh.js?v=2026.12.10.12';
import { STYLE } from './chot_thang.js?v=2026.12.10.12';

export const perm = 'chot_thang';

const monthLabel = (m) => `tháng ${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
const PAY = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' };

export async function render({ params }) {
  const cn = Number(params.cn); const month = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : vnToday().slice(0, 7);
  const back = `#/quan-ly/chot-thang?cn=${cn}&thang=${month}`;
  if (!cn) return { title: 'Chốt tiền', html: html`<div class="card">Thiếu cơ sở. <a href="#/quan-ly/chot-thang">‹ Chốt tháng</a></div>` };
  const [D, TX] = await Promise.all([rpc('app_fin_month', { p_branch: cn, p_month: month }), rpc('app_fin_tien_xem', { p_branch: cn, p_month: month })]);
  const RT = D.rut || {}; const HM = hangMuc(D); const DK = TX.dk || { ok: false, items: [] };
  const item = (note, meta, amt, neg) => html`<div class="ct-row"><div class="grow"><strong>${note || '(không ghi nội dung)'}</strong><div class="st-meta">${meta}</div></div><div class="ct-amt ${neg ? 'ct-neg' : ''}">${neg ? '−' : '+'}${vnd(Math.abs(amt))}</div></div>`;
  const items = (r, kind) => html`${(r.items.kho || []).map((x) => item(x.doc_no, `${dmy(x.date)} · phiếu xuất kho tổng`, x.total, true))}
    ${r.items.moves.map((m) => item(m.note, `Ca ${m.shift} ${dmy(m.date)} · ${PAY[m.kind] || ''} · ghi ở phiếu ca`, m.amount, m.amount < 0))}
    ${r.items.entries.map((e) => item(e.note, `${dmy(e.entry_date)} · ${PAY[e.pay_method] || ''} · thêm ở Sổ thu chi`, e.amount, kind === 'chi'))}
    ${r.items.ext.map((x) => item(x.note, `${dmy(x.date)} · anh trả ngoài`, x.amount, x.kind === 'chi'))}`;
  const hmRow = (r, kind) => html`<details class="ct-hm" data-hm="${kind}:${r.id}"><summary><span class="ct-hmn">${r.name} <span class="st-meta">· ${r.n} khoản</span>${r.todo ? html` <span class="pill warn">Chưa xếp</span>` : ''}</span><b class="ct-hma">${vnd(r.amount)}</b><span class="ct-hmp">${phanTramChu(r.pct)}</span></summary>
    <div class="ct-hmd"><div class="ct-list">${items(r, kind)}</div></div></details>`;
  const tienRow = (p, ten) => { const x = RT[p] || {}; const sl = phieu(RT, p); const tong = sl.reduce((s, y) => s + Number(y.amount || 0), 0); const gp = Number(x.gap ?? x.gap_tam ?? (Number(x.book || 0) - tong));
    return html`<div class="ct-rb" id="cti-rut-${p}"><div class="ct-rbh">${ten}</div><div class="ct-rbb">
      <div class="ct-rl"><span>Theo sổ (phải rút)</span><b>${vnd(x.book)}</b></div>
      ${sl.map((y) => html`<div class="ct-rl"><span>${y.ca ? `Chuyển về quỹ (ca ${y.ca.shift} ${dmy(y.ca.date).slice(0, 5)})` : p === 'tm' ? 'Quản lý đưa' : 'Chuyển về'} · <span class="st-meta">${y.status === 'da_nhan' ? 'Chủ đã nhận' : 'chờ Chủ nhận'}</span></span><b>${vnd(y.amount)}</b></div>`)}
      <div class="ct-rl"><span>Tổng thực tế rút</span><b>${vnd(tong)}</b></div>
      <div class="ct-rl ct-rg"><b>Lệch quỹ cuối tháng</b><b class="cti-lech" data-p="${p}" data-v="${gp}">${gp === 0 ? 'Khớp' : `${gp > 0 ? 'Thiếu' : 'Thừa'} ${fmt(Math.abs(gp))}`}</b></div>
      <label class="cti-ok"><input type="checkbox" name="rut_${p}"> Đã rút hết ${p === 'tm' ? 'tiền mặt' : 'tiền tài khoản'} của tháng${sl.length ? '' : ' (không có tiền để rút)'}</label></div></div>`; };
  const daChot = TX.chot;
  const body = html`${STYLE}<style>
      .cti { display: grid; gap: 14px; max-width: 820px; margin: 0 auto; }
      .cti-ok { display: flex; gap: 8px; align-items: flex-start; padding: 6px 0; font-weight: 600; overflow-wrap: anywhere; } .cti-ok input { margin-top: 3px; flex: none; }
      .cti-dk li.todo { color: var(--off-ink, #8a2a22); }
    </style>
    <div class="cti" id="cti">
      <div class="page-head"><div><h1>Soát và Chốt tiền · ${D.branch_code} · ${monthLabel(month)}</h1>
        <div class="sub">Xem lại toàn bộ thu chi theo hạng mục và tiền rút cuối tháng. Chốt tiền xong, tiền của tháng khoá với quản lý; Chủ chốt tháng sau bước này.</div></div>
        <div class="toolbar"><a class="btn sm secondary" href="${back}">‹ Chốt tháng</a></div></div>
      ${daChot ? html`<div class="alert ok" id="cti-da">✓ ${daChot.by || ''} đã Chốt tiền lúc ${dt(daChot.at)}.</div>` : ''}
      ${!DK.ok && !daChot ? html`<section class="card stack ct-sec" id="cti-dk"><h2>Chưa Chốt tiền được</h2><ul class="ct-dk cti-dk">${DK.items.filter((x) => !x.ok).map((x) => html`<li class="todo"><i>⚠</i><span>${x.text}</span></li>`)}</ul>
        <a class="btn sm secondary" href="${back}">Về Chốt tháng để làm nốt</a></section>` : ''}
      <section class="card stack ct-sec" id="cti-thu"><h2>Thu</h2>
        <div class="ct-hmt ct-hmr"><span class="ct-hmn">Doanh thu</span><b class="ct-hma">${vnd(HM.rev)}</b><span class="ct-hmp">100%</span></div>
        <div class="ct-hml">${HM.thu.length ? HM.thu.map((r) => hmRow(r, 'thu')) : html`<div class="st-meta">Không có khoản thu khác.</div>`}</div>
        <div class="ct-hmt"><span class="ct-hmn">Tổng thu khác</span><b class="ct-hma">${vnd(HM.tongThu)}</b><span class="ct-hmp"></span></div></section>
      <section class="card stack ct-sec" id="cti-chi"><h2>Chi theo hạng mục</h2>
        <div class="ct-hml">${HM.chi.length ? HM.chi.map((r) => hmRow(r, 'chi')) : html`<div class="st-meta">Chưa có hạng mục chi.</div>`}</div>
        <div class="ct-hmt"><span class="ct-hmn">Tổng chi phí</span><b class="ct-hma">${vnd(HM.tongChi)}</b><span class="ct-hmp">${phanTramChu(HM.rev > 0 ? (HM.tongChi / HM.rev) * 100 : null)}</span></div>
        <div class="ct-hmt ${HM.lai < 0 ? 'ct-neg' : 'ct-lai'}"><span class="ct-hmn">Lãi tạm tính</span><b class="ct-hma">${signed(HM.lai)}</b><span class="ct-hmp"></span></div></section>
      <section class="card stack ct-sec" id="cti-rut"><h2>Tiền đưa cuối tháng</h2><div class="ct-rbs">${tienRow('tm', 'Tiền mặt')}${tienRow('ck', 'Tài khoản')}</div>
        <div class="st-meta">Chốt tiền xong, phần lệch thành dòng "Lệch quỹ cuối tháng" trong sổ; Chủ chọn ai chịu khi chốt tháng.</div></section>
      ${daChot ? '' : html`<form class="card stack ct-sec" id="cti-form">
        <label class="cti-ok"><input type="checkbox" name="soat"> Tôi đã soát toàn bộ thu chi ở trên, số đúng.</label>
        <label class="field"><span>Ghi chú (không bắt buộc)</span><input class="input" name="note" autocomplete="off"></label>
        <div id="cti-err" class="dsm-err2" role="alert"></div>
        <div class="toolbar"><a class="btn secondary" href="${back}">Huỷ</a><button class="btn" type="submit" id="cti-xac" ${DK.ok && TX.can ? '' : 'disabled'}>Xác nhận Chốt tiền</button></div>
        ${TX.can ? '' : html`<div class="st-meta">Bạn không được Chốt tiền cơ sở này.</div>`}</form>`}
    </div>`;
  return {
    title: `Chốt tiền ${D.branch_code} ${month.slice(5)}/${month.slice(0, 4)}`,
    html: body,
    mount() {
      const f = $('#cti-form'); if (!f) return;
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault(); const b = $('#cti-xac'); const err = $('#cti-err'); if (!b || b.disabled) return;
        const box = $('#cti-rut'); const rut = { tm: !!box?.querySelector('[name=rut_tm]')?.checked, ck: !!box?.querySelector('[name=rut_ck]')?.checked };
        const loi = [];
        if (!rut.tm || !rut.ck) loi.push('Tích "Đã rút hết" cho cả tiền mặt và tài khoản (không có tiền để rút vẫn tích).');
        if (!f.soat.checked) loi.push('Tích "Tôi đã soát toàn bộ thu chi".');
        if (loi.length) { err.textContent = loi.join(' '); return; }
        err.textContent = ''; b.disabled = true; b.textContent = 'Đang chốt…';
        try {
          await rpc('app_fin_tien_chot', { p_branch: cn, p_month: month, p_note: f.note.value.trim() || null, p_rut: rut });
          flash('Đã Chốt tiền.'); location.hash = back;
        } catch (e) { b.disabled = false; b.textContent = 'Xác nhận Chốt tiền'; err.textContent = e.message || String(e); }
      });
    },
  };
}
