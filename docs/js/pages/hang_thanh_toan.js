// Thẻ "Thanh toán kho" của Hàng hoá (tệp 292, anh Tiến chốt + duyệt mẫu 08/12/2026 — tai_lieu/superpowers/specs/2026-12-08-thanh-toan-kho-theo-phieu-design.md).
//  Thay thẻ Chốt tháng: mỗi dòng là một phiếu có hoá đơn kho. Chủ tích phiếu đã xong đủ bước → dòng tổng cộng đúng tiền các phiếu đã tích, chia theo cơ sở →
//  "Trả kho X đ" (không có ô số tiền; tiền đi Quỹ ngoài → kế toán Đã nhận → Quỹ kho). Phiếu đã nằm trong lần trả thì khoá. Bù trừ với tiền kho nợ LHP (Chủ, Kế toán).
//  Tệp 293 (anh Tiến 08/12, "làm theo ảnh 2"): hiện cả lần nhận chưa có hoá đơn kho (mờ, không tích được) + dấu "Còn N món thiếu chờ giao bù".
//  08/12 (anh Tiến): lọc Tháng + Cơ sở như cả thẻ Hàng hoá, phiếu ngày mới nhất trước (bỏ kiểu xem "Chưa trả").
//  Kế toán, Quản lý tổng xem mọi cơ sở; quản lý cơ sở chỉ thấy cơ sở mình. Máy chủ kiểm quyền, kiểm lại phiếu và tổng tiền (app_hh_tt, app_hh_tick, app_kho_tra, app_kho_bu_tru).
import { catalog } from '../data.js?v=2026.12.18.1';
import { rpc } from '../sb.js?v=2026.12.18.1';
import { dmy, fmt, vnd } from '../tien.js?v=2026.12.18.1';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.18.1';
import { render as rerender } from '../app.js?v=2026.12.18.1';
import { khoaNut } from '../hoi_trung.js?v=2026.12.18.1';
import { qs } from './giao_hang.js?v=2026.12.18.1';

const HH = '#/hang-hoa';
const thg = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
// cộng tiền theo cơ sở: "LHP 1.200.000 · ĐK 800.000"
const theoQuan = (rows) => [...rows.reduce((m, r) => m.set(r.code, (m.get(r.code) || 0) + Number(r.total)), new Map())].map(([c, n]) => `${c} ${fmt(n)}`).join(' · ');

function trangThai(r) {
  const t = r.tra;
  if (t) {
    if (t.loai === 'bu_tru') return html`<span class="pill ok">Đã bù trừ ${dmy(t.ngay).slice(0, 5)}</span>`;
    return t.trang_thai === 'xong' ? html`<span class="pill ok">Đã trả ${dmy(t.nhan_ngay || t.ngay).slice(0, 5)}</span>` : html`<span class="pill warn">Chờ kế toán nhận tiền</span>`;
  }
  if (r.ly_do) return html`<span class="pill mute">Chưa xong bước</span> <span class="tt-ly">${r.ly_do}</span>`;
  return r.tick ? html`<span class="pill ok">Đã tích</span>` : html`<span class="tt-ly">Chưa tích</span>`;
}

export async function ttPage(params, can, { HH_CSS, head, tabsNav, thangSel }) {
  const cat = await catalog().catch(() => ({ activeBranches: [] }));
  const brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code }));
  const cn = brs.some((b) => String(b.id) === String(params.cn)) ? Number(params.cn) : null;   // null = tất cả cơ sở
  // anh Tiến 08/12: lọc Tháng + Cơ sở như cả thẻ Hàng hoá, phiếu ngày mới nhất trước (bỏ kiểu "Chưa trả"); chưa chọn tháng thì mở tháng cũ nhất còn phiếu chưa trả, không có thì tháng này
  let thang = /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : '';
  if (!thang) { const D0 = await rpc('app_hh_tt', { p_month: null, p_branch: cn }); thang = (D0.rows || []).map((r) => String(r.work_date).slice(0, 7)).sort()[0] || String(D0.today || '').slice(0, 7); }
  const q = (o) => qs(HH, { tab: 'tt', cn: cn ?? '', thang, ...o });
  const D = await rpc('app_hh_tt', { p_month: thang, p_branch: cn });
  const rows = (D.rows || []).slice().reverse();   // máy chủ xếp ngày cũ trước → web hiện ngày mới nhất trước
  const da = rows.filter((r) => r.tick && !r.tra);
  const tong = da.reduce((t, r) => t + Number(r.total), 0);
  const chu = !!D.can_tick;
  // 17/12 (anh Tiến): chọn nhiều phiếu một lần — "Tích hết" mọi phiếu đủ bước đang hiện (theo tháng + cơ sở đang lọc), "Bỏ tích hết" mọi dấu chưa trả. Máy chủ vẫn kiểm từng phiếu.
  const con = rows.filter((r) => !r.tick && !r.tra && !r.ly_do);
  const conTien = con.reduce((t, r) => t + Number(r.total || 0), 0);

  // bù trừ (kho nợ LHP ↔ LHP nợ kho): Chủ / Kế toán, chỉ khi mọi phiếu đã tích đều của LHP và không vượt số kho đang nợ LHP
  const lhp = D.lhp || {}; const noLhp = Number(D.no_lhp || 0);
  const buLy = !da.length ? '' : da.some((r) => r.branch_id !== lhp.id) ? `Bù trừ chỉ dùng cho phiếu của ${lhp.code}` : noLhp <= 0 ? `Kho không nợ ${lhp.code}` : tong > noLhp ? `Vượt số kho đang nợ ${lhp.code} (${fmt(noLhp)}) — bỏ bớt tích` : '';
  const buNut = D.can_bu && da.length ? html`<button type="button" class="btn secondary" id="tt-bu" ${buLy ? 'disabled' : ''} title="${buLy}">Bù trừ với tiền kho nợ ${lhp.code}</button>${buLy ? html`<span class="tt-sum-q" id="tt-bu-ly">${buLy}</span>` : ''}` : '';
  const loc = html`<section class="card stack" id="hh-locq" style="gap:8px;padding:12px 14px">
      <nav class="branch-tabs" aria-label="Cơ sở" id="tt-cs"><a class="${cn === null ? 'on' : ''}" href="${q({ cn: '' })}">Tất cả</a>${brs.map((b) => html`<a class="${b.id === cn ? 'on' : ''}" href="${q({ cn: b.id })}">${b.code}</a>`)}</nav>
      <label class="field hh-thang"><span>Tháng</span><select class="input" id="tt-thang">${thangSel(thang, String(D.today || thang)).map((m) => html`<option value="${m}" ${m === thang ? 'selected' : ''}>Tháng ${thg(m)}</option>`)}</select></label></section>`;
  const sum = html`<section class="tt-sum" id="tt-sum"><div class="tt-sum-t"><span>Chủ đã tích · tháng ${thg(thang)}${cn !== null ? ' · ' + (brs.find((b) => b.id === cn) || {}).code : ''}</span><b>${da.length} phiếu · ${vnd(tong)}</b>
        ${da.length ? html`<span class="tt-sum-q">${theoQuan(da)} · phiếu tháng ${thg(thang)}</span>` : html`<span class="tt-sum-q">${chu ? 'Tích các phiếu đã xong để trả kho.' : 'Chỉ Chủ tích phiếu và trả kho.'}</span>`}</div>
      <div class="tt-sum-n">${chu ? html`<button type="button" class="btn" id="tt-tra" ${da.length ? '' : 'disabled'}>Trả kho ${vnd(tong)}</button>` : ''}${buNut}</div></section>`;
  const het = chu && (con.length || da.length) ? html`<div class="tt-het" id="tt-het-bar">${con.length ? html`<button type="button" class="btn sm" id="tt-het">✓ ${da.length ? 'Tích thêm' : 'Tích hết'} ${con.length} phiếu ${da.length ? 'còn lại' : 'đủ bước'} · ${vnd(conTien)}</button>` : ''}${da.length ? html`<button type="button" class="btn sm secondary" id="tt-bohet">Bỏ tích hết ${da.length} phiếu</button>` : ''}</div>` : '';
  const dong = (r) => {
    const khoa = !chu || !!r.tra || (!!r.ly_do && !r.tick);
    return html`<div class="tt-r ${r.ly_do && !r.tra ? 'mo' : ''}" data-id="${r.id}">
      <label class="tt-c"><input type="checkbox" class="tt-chk" ${r.tick || r.tra ? 'checked' : ''} ${khoa ? 'disabled' : ''} aria-label="Tích phiếu ${r.doc_no || dmy(r.work_date)}"></label>
      <span class="tt-d" data-cs="${r.code}">${dmy(r.work_date).slice(0, 5)}</span>
      <a class="tt-n" href="${qs(HH, { id: r.id })}">${r.doc_no || 'Chưa có hoá đơn'}</a>
      <span class="tt-cs">${r.code}</span>
      <b class="tt-m">${r.total == null ? '—' : fmt(r.total)}</b>
      <span class="tt-s">${r.cu ? html`<span class="pill tt-cu">Phiếu cũ, nhập bù</span> ` : ''}${r.tach ? html`<span class="pill mute">Hàng thừa</span> ` : ''}${Number(r.thieu) ? html`<span class="pill off tt-thieu">Còn ${r.thieu} món thiếu chờ giao bù</span> ` : ''}${trangThai(r)}</span></div>`;
  };
  const bang = html`<section class="card tt-list" id="tt-list"><div class="tt-r tt-h"><span>Tích</span><span>Ngày xuất</span><span>Số phiếu</span><span>Cơ sở</span><span class="tt-m">Tiền</span><span>Trạng thái</span></div>
      ${rows.length ? rows.map(dong) : html`<div class="st-meta tt-trong">Tháng ${thg(thang)} không có phiếu.</div>`}</section>`;
  const T = D.tong || [];
  const bangTong = html`<section class="card stack tt-tong-c"><h2>Tháng ${thg(thang)} theo cơ sở</h2>
      <div class="hh-tbl" id="tt-tong"><table><thead><tr><th>Cơ sở</th><th>Tháng</th><th>Tiền hàng</th><th>Đã trả</th><th>Chờ kế toán nhận</th><th>Còn nợ</th></tr></thead>
        <tbody>${T.length ? T.map((t) => html`<tr><td>${t.code}</td><td>${thg(t.month)}</td><td>${fmt(t.tien)}</td><td>${fmt(t.da)}</td><td>${fmt(t.cho)}</td><td><b>${Number(t.con) ? fmt(t.con) : html`<span class="pill ok">Đủ</span>`}</b></td></tr>`)
          : html`<tr><td colspan="6">Không còn nợ kho.</td></tr>`}</tbody></table></div>
      <div class="st-meta">Tiền hàng là tổng hoá đơn kho theo ngày giao — cũng là số vào Chốt tháng tài chính, mục "Nguyên liệu (kho tổng)".</div></section>`;

  return {
    title: 'Thanh toán kho',
    html: html`${HH_CSS}${CSS}<div class="hh-wrap" id="tt-wrap">${head}${tabsNav('tt', (o) => qs(HH, { tab: o.tab || '', cn: cn ?? '', thang }), cn)}${loc}${sum}${het}${bang}${bangTong}</div>`,
    mount() {
      $('#tt-thang')?.addEventListener('change', (e) => { location.hash = q({ thang: e.target.value }); });
      $$('input.tt-chk').forEach((c) => c.addEventListener('change', async () => {
        const id = Number(c.closest('[data-id]').dataset.id); c.disabled = true;
        try { await rpc('app_hh_tick', { p_ids: [id], p_on: c.checked }); rerender(); }
        catch (e) { c.checked = !c.checked; c.disabled = false; showSaved(e.message, true); }
      }));
      const nhieu = (nut, ids, on) => nut?.addEventListener('click', async () => {
        nut.disabled = true;
        try { await rpc('app_hh_tick', { p_ids: ids, p_on: on }); rerender(); }
        catch (e) { nut.disabled = false; showSaved(e.message, true); }
      });
      nhieu($('#tt-het'), con.map((r) => r.id), true);
      nhieu($('#tt-bohet'), da.map((r) => r.id), false);
      $('#tt-bu')?.addEventListener('click', () => {
        const d = dialog(html`<form class="stack tt-dlg" style="gap:12px"><h2 style="margin:0">Bù trừ với tiền kho nợ ${lhp.code} · ${da.length} phiếu</h2>
          <div class="st-meta">Trừ số ${lhp.code} nợ kho (các phiếu dưới) với số kho đang nợ ${lhp.code} (${vnd(noLhp)}). Không chuyển tiền, tồn quỹ kho không đổi.</div>
          <div class="tt-pl">${da.map((r) => html`<div class="tt-pr"><span>${dmy(r.work_date).slice(0, 5)} · ${r.doc_no}</span><b>${fmt(r.total)}</b></div>`)}<div class="tt-pr tt-pt"><span>Số bù trừ</span><b>${vnd(tong)}</b></div></div>
          <label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" value="${D.today}" max="${D.today}"></label>
          <label class="field"><span>Nội dung (không bắt buộc)</span><input class="input" name="nd" maxlength="300" autocomplete="off"></label>
          <div class="tt-err" role="alert"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Bù trừ ${vnd(tong)}</button></div></form>`);
        d.querySelector('[data-x]').addEventListener('click', () => d.close());
        const v = (n) => (d.querySelector(`[name=${n}]`)?.value || '').trim();
        d.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
          try { await rpc('app_kho_bu_tru', { p: { ids: da.map((r) => r.id), tong, ngay: v('ngay'), noi_dung: v('nd') } }); d.close(); flash('Đã bù trừ.'); rerender(); }
          catch (e) { d.querySelector('.tt-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } }); });
      });
      $('#tt-tra')?.addEventListener('click', () => {
        const d = dialog(html`<form class="stack tt-dlg" style="gap:12px"><h2 style="margin:0">Trả kho tổng · ${da.length} phiếu</h2>
          <div class="alert warn tt-tu">Lấy từ tiền đã thu về của quán (vẫn là tiền của quán, chưa phải lợi nhuận): <b>${theoQuan(da)}</b></div>
          <div class="st-meta">Kế toán bấm "Đã nhận" khi tiền vào tài khoản kho thì các phiếu thành Đã trả.</div>
          <div class="tt-pl">${da.map((r) => html`<div class="tt-pr"><span>${dmy(r.work_date).slice(0, 5)} · ${r.doc_no} · ${r.code}</span><b>${fmt(r.total)}</b></div>`)}
            <div class="tt-pr tt-pt"><span>Số tiền trả</span><b>${vnd(tong)}</b></div></div>
          <label class="field"><span>Ngày trả</span><input class="input" type="date" name="ngay" value="${D.today}" max="${D.today}"></label>
          <label class="field"><span>Lấy từ</span><select class="input" name="ht"><option value="chuyen_khoan">Quỹ ngoài · tài khoản</option><option value="tien_mat">Quỹ ngoài · tiền mặt</option></select></label>
          <label class="field"><span>Nội dung (không bắt buộc)</span><input class="input" name="nd" maxlength="300" autocomplete="off"></label>
          <div class="tt-err" role="alert"></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Ghi trả kho ${vnd(tong)}</button></div></form>`);
        d.querySelector('[data-x]').addEventListener('click', () => d.close());
        const v = (n) => (d.querySelector(`[name=${n}]`)?.value || '').trim();
        d.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => {
          try { await rpc('app_kho_tra', { p: { ids: da.map((r) => r.id), tong, ngay: v('ngay'), hinh_thuc: v('ht'), noi_dung: v('nd') } }); d.close(); flash('Đã ghi trả kho — chờ kế toán nhận tiền.', 'ok', { href: '#/quan-ly/quy-kho', text: 'Xem ở Quỹ kho ›' }); rerender(); }
          catch (e) { d.querySelector('.tt-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } }); });
      });
    },
  };
}

const CSS = html`<style>
  .tt-sum { background: var(--forest); color: #fff; border-radius: 14px; padding: 14px 16px; display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; box-shadow: var(--shadow); }
  .tt-sum-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; } .tt-sum-t > span:first-child { font-size: 13px; opacity: .8; }
  .tt-sum-t b { font-size: 20px; font-variant-numeric: tabular-nums; } .tt-sum-q { font-size: 13px; opacity: .9; overflow-wrap: anywhere; }
  .tt-sum-n { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; min-width: 0; }
  .tt-sum .btn { width: auto; background: var(--primary); border-color: var(--primary); color: #fff; } .tt-sum .btn:disabled { opacity: .55; }
  .tt-sum .btn.secondary { background: transparent; border: 1px solid rgba(255,255,255,.6); color: #fff; }
  .tt-het { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; } .tt-het .btn { width: auto; }
  .tt-list { padding: 4px 0; gap: 0; }
  .tt-r { display: grid; grid-template-columns: 44px 64px minmax(0, 1.2fr) 56px 110px minmax(0, 2fr); gap: 8px; align-items: center; padding: 8px 14px; border-top: 1px solid var(--line-soft); min-width: 0; }
  .tt-r.tt-h { border-top: 0; font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .02em; }
  .tt-r.mo { color: var(--muted); } .tt-r.mo .tt-m { font-weight: 500; }
  .tt-c { display: flex; align-items: center; justify-content: center; min-height: 44px; margin: 0; cursor: pointer; } .tt-c input { width: 20px; height: 20px; accent-color: var(--primary); }
  .tt-c input:disabled { cursor: not-allowed; }
  .tt-n { font-weight: 600; overflow-wrap: anywhere; } .tt-m { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tt-s { display: flex; gap: 4px 6px; flex-wrap: wrap; align-items: center; min-width: 0; } .tt-ly { font-size: 13px; color: var(--muted); }
  .pill.tt-cu { background: var(--plum-bg); color: var(--plum-ink); }
  .tt-trong { padding: 12px 14px; }
  .tt-tong-c { padding: 14px 16px; gap: 8px; } .tt-tong-c h2 { font-size: 17px; margin: 0; }
  .tt-dlg { width: min(480px, calc(100vw - 56px)); } .tt-pl { border: 1px solid var(--line); border-radius: 10px; padding: 4px 12px; max-height: 220px; overflow-y: auto; }
  .tt-pr { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-top: 1px solid var(--line-soft); font-size: 14px; } .tt-pr:first-child { border-top: 0; }
  .tt-pr b { font-variant-numeric: tabular-nums; white-space: nowrap; } .tt-pt { font-size: 15px; } .tt-pt b { color: var(--primary); }
  @media (max-width: 640px) {
    .tt-r.tt-h { display: none; }
    .tt-r { grid-template-columns: 44px minmax(0, 1fr) auto; grid-template-areas: "c n m" "c d m" "c s s"; row-gap: 2px; padding: 10px 12px; }
    .tt-c { grid-area: c; } .tt-n { grid-area: n; } .tt-m { grid-area: m; } .tt-s { grid-area: s; padding-top: 4px; }
    .tt-d { grid-area: d; font-size: 13px; color: var(--muted); } .tt-cs { display: none; }
    .tt-d::after { content: " · " attr(data-cs); }
    .tt-sum .btn { width: 100%; } .tt-sum-n { width: 100%; align-items: stretch; } .tt-het .btn { width: 100%; }
  }
</style>`;
