// Quỹ kho (anh Tiến chốt thiết kế lại 08/12/2026, tệp 294) — thẻ của mục Kế toán. Hai thẻ: Tổng quan (khung "Chờ kế toán", tồn tài khoản kho,
// kho nợ LHP, quán còn nợ kho) · Sổ giao dịch ("+ Ghi giao dịch" 4 loại, sổ tháng, số dư đầu).
// Chủ, Kế toán: ghi + xác nhận. Quản lý tổng: chỉ xem. Quản lý cơ sở: không vào (máy chủ app__kho_role kiểm lại mọi thứ).
// Kho nợ LHP = nợ Kho tổng chưa thu ở Công nợ; kho trả lại LHP = thu nợ khoản Kho tổng ở Công nợ (Quỹ kho tự ghi, không có nút ghi tay).
import { render as rerender } from '../app.js?v=2026.12.23.18';
import { hoiLyDo } from '../ly_do.js?v=2026.12.23.18';
import { khoaNut } from '../hoi_trung.js?v=2026.12.23.18';
import { rpc } from '../sb.js?v=2026.12.23.18';
import { bindMoneyInputs, dmy, fmt, parseMoney } from '../tien.js?v=2026.12.23.18';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.23.18';

const thg = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
const dich = (m, k) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1 + k, 1)).toISOString().slice(0, 7); };
const tien = (n) => (Number(n) < 0 ? '−' : '') + fmt(Math.abs(Number(n)));
const ht = (h) => (h === 'tien_mat' ? 'tiền mặt' : h === 'chuyen_khoan' ? 'chuyển khoản' : '');
const quanTra = (rows) => (rows || []).map((x) => `${x.code} tháng ${thg(x.month)}: ${fmt(x.amount)}`).join(' · ');
const MOT = 10;   // khung Chờ kế toán: hiện 10 khoản chờ xác nhận, còn lại bấm Xem hết

export async function render({ params }) {
  const D = await rpc('app_kho_quy', { p_month: /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : null });
  const ro = D.role; const chu = ro === 'chu'; const ghi = ro === 'chu' || ro === 'kt'; const lhp = D.lhp?.code || 'LHP'; const on = !!D.start;
  const the = params.the === 'so' ? 'so' : 'tq';
  const href = (q) => `#/quan-ly/quy-kho?${new URLSearchParams(q)}`;

  // ── Tổng quan
  const xn = D.cho_xn || []; const nhan = D.cho_nhan || []; const nCho = xn.length + nhan.length;
  const xnDong = (c, i) => html`<div class="qk-b" data-xr ${i >= MOT ? 'hidden' : ''}><div class="qk-l"><span><b>${dmy(c.ngay).slice(0, 5)}</b> · ${c.nguon === 'debt' ? `ca ${c.shift || ''} ${c.code || lhp} trả hộ` : 'Kho chi trả nhà cung cấp'}${c.noi_dung ? ` · ${c.noi_dung}` : ''}${ht(c.hinh_thuc) ? ` · ${ht(c.hinh_thuc)}` : ''}</span><b class="qk-n">${fmt(c.so_tien)}</b></div>
      ${ghi || c.report_id ? html`<div class="toolbar qk-bar">${ghi ? html`<button type="button" class="btn sm" data-xn="${c.nguon}:${c.ref_id}">Đã lên phiếu nhập hàng</button>` : ''}${c.report_id ? html`<a class="st-meta" href="#/ca/doi-soat?id=${c.report_id}&tab=tien">Mở ca ›</a>` : ''}</div>` : ''}</div>`;
  const nhanDong = (k) => html`<div class="qk-b"><div class="qk-l"><span><b>${dmy(k.ngay).slice(0, 5)}</b> · Quán trả kho${ht(k.hinh_thuc) ? ` · ${ht(k.hinh_thuc)}` : ''}</span><b class="qk-n">${fmt(k.so_tien)}</b></div>
      <div class="st-meta">${[quanTra(k.rows), k.noi_dung].filter(Boolean).join(' · ')}</div>
      ${ghi ? html`<div class="toolbar qk-bar"><button type="button" class="btn sm" data-nhan="${k.id}">Đã nhận${chu ? ' (thay kế toán)' : ''}</button>${chu ? html`<button type="button" class="btn sm secondary danger" data-huy="${k.id}">Huỷ</button>` : ''}</div>` : ''}</div>`;
  const cho = nCho ? html`<section class="card stack qk-c qk-cho" id="qk-cho"><h2>${ghi ? 'Chờ kế toán' : 'Đang chờ kế toán'} <span class="badge">${nCho}</span></h2>
      ${xn.map(xnDong)}${xn.length > MOT ? html`<div class="st-meta qk-het">+ ${xn.length - MOT} khoản nữa · <a href="javascript:void 0" data-het>Xem hết ›</a></div>` : ''}${nhan.map(nhanDong)}</section>` : '';
  const d0 = (D.dau || [])[0];
  const khac = (D.no_quan || []).filter((x) => Number(x.so));
  const khung = html`<section class="qk-k"><div class="qk-o"><span>Tồn tài khoản kho</span><b id="qk-ton">${on ? tien(D.ton) : '—'}</b><small>${on ? `Tính từ ${dmy(D.start)} · số dư đầu ${fmt(d0?.so_du || 0)}` : 'Chờ Chủ nhập số dư đầu'}</small></div>
      <div class="qk-o"><span>Kho nợ ${lhp}</span><b id="qk-lhp">${tien(D.no_lhp)}</b><small>Nợ Kho tổng chưa thu ở Công nợ${khac.length ? ` · kho còn nợ ${khac.map((x) => `${x.code} ${fmt(x.so)}`).join(', ')}` : ''}</small></div></section>`;
  const quan = [...new Map((D.no || []).map((x) => [x.branch_id, x.code]))].map(([id, code]) => ({ code, rows: D.no.filter((x) => x.branch_id === id) }));
  const conQ = (b) => b.rows.reduce((t, x) => t + Number(x.con), 0);
  const bangNo = html`<section class="card stack qk-c" id="qk-no"><div class="qk-l"><h2>Quán còn nợ kho</h2><b class="qk-n">${fmt(quan.reduce((t, b) => t + conQ(b), 0))}</b></div>
      ${quan.length ? quan.map((b) => html`<div class="qk-b"><div class="qk-l"><b>${b.code}</b><b class="qk-n">${fmt(conQ(b))}</b></div>
        <div class="st-meta">${b.rows.map((x) => `Tháng ${thg(x.month)} · ${fmt(x.con)}${Number(x.cho) ? ` (chờ nhận ${fmt(x.cho)})` : ''}`).join(' · ')}</div></div>`) : html`<div class="st-meta">Không quán nào còn nợ kho.</div>`}
      <div class="st-meta">Trả kho / Bù trừ: <a href="#/hang-hoa?xem=tra">Hàng hoá › Trả được ›</a> (Chủ tích phiếu ngay trong dòng, mỗi tháng trả một lần)</div></section>`;

  // ── Sổ giao dịch
  const tag = (k) => [k.trang_thai === 'cho_nhan' && !k.huy_at ? html`<span class="qk-tag cho">chờ nhận</span>` : '', k.xn === 'cho' ? html`<span class="qk-tag cho">chờ phiếu nhập</span>` : '', k.xn === 'da' ? html`<span class="qk-tag ok">đã lên phiếu nhập</span>` : ''];
  const dong = (k) => html`<div class="qk-b ${k.huy_at ? 'huy' : ''}" data-loai="${k.loai}" ${k.id ? html`data-id="${k.id}"` : ''}><div class="qk-l"><span><b>${dmy(k.ngay).slice(0, 5)}</b> · ${k.loai === 'tra_ho' ? `ca ${k.shift || ''} ${k.ten}` : k.ten}${k.noi_dung ? ` · ${k.noi_dung}` : ''}${ht(k.hinh_thuc) && k.loai !== 'tra_kho' ? ` · ${ht(k.hinh_thuc)}` : ''}</span>
        <b class="qk-n ${Number(k.quy) < 0 ? 'tru' : Number(k.quy) > 0 ? 'cong' : 'mo'}">${Number(k.quy) > 0 ? '+' : Number(k.quy) < 0 ? '−' : ''}${fmt(k.so_tien)}</b></div>
      <div class="st-meta">${tag(k)}${[Number(k.no) > 0 ? `kho nợ ${lhp} thêm` : Number(k.no) < 0 ? `kho bớt nợ ${lhp}` : '', quanTra(k.rows), k.by ? `${k.by} ghi` : '',
          k.xn === 'da' && k.xn_by ? `${k.xn_by} xác nhận${k.xn_at ? ' ' + k.xn_at : ''}` : '', k.nhan ? `${k.nhan} ${k.nhan_vai === 'chu' ? '(Chủ) bấm Đã nhận thay kế toán' : 'đã nhận'}${k.nhan_at ? ' ' + k.nhan_at : ''}` : '',
          k.huy_at ? `Đã huỷ bởi ${k.huy || ''}: ${k.huy_ly_do || ''}` : ''].filter(Boolean).join(' · ')}${k.report_id ? html` · <a href="#/ca/doi-soat?id=${k.report_id}&tab=tien">Mở ca ›</a>` : ''}
        ${ghi && k.xn === 'da' ? html` <button type="button" class="btn sm secondary" data-boxn="${k.nguon}:${k.ref_id}">Bỏ xác nhận</button>` : ''}${k.can_huy && k.id && k.trang_thai !== 'cho_nhan' ? html` <button type="button" class="btn sm secondary danger" data-huy="${k.id}">Huỷ</button>` : ''}</div></div>`;
  const so = html`<section class="card stack qk-c" id="qk-so"><div class="qk-l"><h2>Sổ giao dịch</h2><span class="qk-th"><a class="btn sm secondary" href="${href({ the: 'so', thang: dich(D.month, -1) })}" aria-label="Tháng trước">‹</a> <b>${thg(D.month)}</b> <a class="btn sm secondary" href="${href({ the: 'so', thang: dich(D.month, 1) })}" aria-label="Tháng sau">›</a></span></div>
      ${(D.so || []).length ? D.so.map(dong) : html`<div class="st-meta">Tháng này chưa có giao dịch.</div>`}</section>`;
  const cai = html`<section class="card stack qk-c" id="qk-dau">${on ? html`<div class="st-meta">Số dư tài khoản kho ngày <b>${dmy(d0.ngay)}</b>: <b>${fmt(d0.so_du)}</b>.${chu ? html` <button type="button" class="btn sm secondary" id="qk-sua">Sửa số dư đầu</button>` : ''}</div>
      ${(D.dau || []).length > 1 ? html`<details><summary>Lịch sử số dư đầu (${D.dau.length})</summary>${D.dau.map((x) => html`<div class="st-meta">${x.at} · ${x.by || ''} · ${fmt(x.so_du)} từ ${dmy(x.ngay)}${x.ly_do ? ` · ${x.ly_do}` : ''}</div>`)}</details>` : ''}`
    : html`<div class="st-meta"><b>Quỹ kho chưa hoạt động.</b> ${chu ? 'Nhập số dư tài khoản kho ngày bắt đầu.' : 'Chờ Chủ nhập số dư đầu.'}${chu ? html` <button type="button" class="btn sm secondary" id="qk-sua">Nhập số dư đầu</button>` : ''}</div>`}</section>`;

  const dau = html`<div class="page-head"><div><h1>Quỹ kho</h1><div class="sub">Tài khoản ngân hàng của kho tổng · tiền kho nợ ${lhp} · tiền các quán nợ kho. Không phải chi phí hay lãi của quán.</div></div></div>`;
  const tabs = html`<nav class="qk-tabs"><a href="${href({ the: 'tq' })}" data-t="tq" class="${the === 'tq' ? 'on' : ''}">Tổng quan</a><a href="${href({ the: 'so', ...(params.thang ? { thang: params.thang } : {}) })}" data-t="so" class="${the === 'so' ? 'on' : ''}">Sổ giao dịch</a></nav>`;
  return { title: 'Quỹ kho', html: html`${STYLE}<div class="qk">${dau}${tabs}
    <div class="qk" data-p="tq" ${the !== 'tq' ? 'hidden' : ''}>${cho}${khung}${bangNo}</div>
    <div class="qk" data-p="so" ${the !== 'so' ? 'hidden' : ''}>${ghi && on ? html`<button type="button" class="btn qk-add" id="qk-add">+ Ghi giao dịch</button>` : ''}${so}${cai}</div></div>`, mount };

  function hop(tieu, body, nutChu, fn) {
    const d = dialog(html`<form class="stack qk-dlg" style="gap:12px"><h2 style="margin:0">${tieu}</h2>${body}<div class="qk-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">${nutChu}</button></div></form>`);
    bindMoneyInputs(d); d.querySelector('[data-x]').addEventListener('click', () => d.close());
    const v = (n) => (d.querySelector(`[name=${n}]`)?.value || '').trim();
    d.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => { try { const m = await fn(v, d); d.close(); flash(m); rerender(); } catch (e) { d.querySelector('.qk-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } }); });
    return d;
  }
  function mount() {
    // đổi thẻ tại chỗ (không tải lại), địa chỉ nhớ thẻ đang xem
    $$('.qk-tabs a').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); const t = a.dataset.t;
      $$('.qk-tabs a').forEach((x) => x.classList.toggle('on', x === a)); $$('[data-p]').forEach((p) => { p.hidden = p.dataset.p !== t; });
      history.replaceState(null, '', a.getAttribute('href')); }));
    $('[data-het]')?.addEventListener('click', (ev) => { ev.preventDefault(); $$('#qk-cho [data-xr]').forEach((r) => { r.hidden = false; }); ev.target.closest('.qk-het')?.remove(); });
    $$('[data-xn]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; const [nguon, id] = b.dataset.xn.split(':');
      try { await rpc('app_kho_xac_nhan', { p_nguon: nguon, p_id: Number(id), p_bo: false }); flash('Đã xác nhận: đã lên phiếu nhập hàng.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
    $$('[data-boxn]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; const [nguon, id] = b.dataset.boxn.split(':');   // bản chốt: Chủ, Kế toán bỏ dấu khi bấm nhầm
      try { await rpc('app_kho_xac_nhan', { p_nguon: nguon, p_id: Number(id), p_bo: true }); flash('Đã bỏ xác nhận — khoản quay lại Chờ kế toán.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
    const LOAI = [
      ['chi', 'Kho chi trả nhà cung cấp', 'Trừ tài khoản kho · chờ "Đã lên phiếu nhập hàng"', 'Trừ tài khoản kho. Sau đó chờ kế toán xác nhận "Đã lên phiếu nhập hàng".', 'vd: trả NCC sữa đơn 12/12'],
      ['muon_ck', `${lhp} chuyển vào tài khoản kho`, `Tài khoản kho thêm · kho nợ ${lhp} thêm`, `Tài khoản kho thêm, kho nợ ${lhp} thêm (thành khoản nợ Kho tổng của ${lhp} ở Công nợ). Không phải chi phí của ${lhp}.`, ''],
      ['chi_khac', 'Kho chi khác', 'Trừ tài khoản kho · không phải tiền hàng', 'Trừ tài khoản kho — khoản chi không phải tiền hàng (vd phí ngân hàng).', 'vd: phí chuyển khoản tháng 12'],
      ['thu_khac', 'Kho thu khác', 'Tài khoản kho thêm · ngoài tiền các quán trả', 'Tài khoản kho thêm — khoản thu ngoài tiền các quán trả (vd lãi ngân hàng).', 'vd: lãi tài khoản tháng 12']];
    const form = ([l, ten, , giai, goiY]) => hop(ten, html`<div class="st-meta">${giai}</div>
        <label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" value="${D.today}" min="${D.start || ''}" max="${D.today}"></label>
        <label class="field"><span>Số tiền</span><input class="input money" name="so" inputmode="numeric" autocomplete="off" placeholder="0"></label>
        <label class="field"><span>Nội dung${l !== 'muon_ck' ? ' (bắt buộc)' : ''}</span><input class="input" name="nd" maxlength="300" autocomplete="off" placeholder="${goiY}"></label>`, 'Lưu',
      async (v) => { const n = parseMoney(v('so')); if (!(n > 0)) throw new Error('Nhập số tiền lớn hơn 0.'); if (l !== 'muon_ck' && !v('nd')) throw new Error('Ghi nội dung.');
        await rpc('app_kho_ghi', { p: { loai: l, ngay: v('ngay'), so_tien: n, noi_dung: v('nd'), hinh_thuc: 'chuyen_khoan' } }); return 'Đã ghi.'; });
    $('#qk-add')?.addEventListener('click', () => {
      const d = dialog(html`<div class="stack qk-dlg" style="gap:12px"><h2 style="margin:0">Ghi giao dịch gì?</h2><div class="qk-pick">${LOAI.map(([l, ten, tom]) => html`<button type="button" data-l="${l}"><b>${ten}</b><small>${tom}</small></button>`)}</div>
        <div class="st-meta">${lhp} trả hộ nhà cung cấp: ghi ở trang đối soát ca ${lhp} (Trả hộ Kho tổng / Thành nợ → Kho tổng). Quán trả kho: trang Hàng hoá (Chủ tích phiếu rồi bấm Trả kho). Kho trả lại ${lhp}: thu nợ khoản Kho tổng ở Công nợ.</div>
        <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button></div></div>`);
      d.querySelector('[data-x]').addEventListener('click', () => d.close());
      d.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => { d.close(); form(LOAI.find((x) => x[0] === b.dataset.l)); }));
    });
    $('#qk-sua')?.addEventListener('click', () => hop(on ? 'Sửa số dư đầu' : 'Số dư đầu Quỹ kho', html`<label class="field"><span>Ngày bắt đầu</span><input class="input" type="date" name="ngay" value="${d0?.ngay || D.today}"></label><label class="field"><span>Số dư tài khoản kho ngày đó</span><input class="input money" name="so" inputmode="numeric" autocomplete="off" value="${d0 ? fmt(d0.so_du) : ''}"></label>${on ? html`<label class="field"><span>Lý do sửa (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label>` : ''}`, 'Lưu',
      async (v) => { const n = parseMoney(v('so')); if (n == null || n < 0) throw new Error('Nhập số dư đầu (0 trở lên).'); await rpc('app_kho_dau', { p_ngay: v('ngay'), p_so: n, p_ly_do: v('why') || null }); return 'Đã lưu số dư đầu.'; }));
    $$('[data-nhan]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled || !confirm('Tiền đã vào tài khoản kho đủ? Bấm Đã nhận thì tài khoản kho cộng và ghi các quán đã trả.')) return; b.disabled = true;
      try { await rpc('app_kho_nhan', { p_id: Number(b.dataset.nhan) }); flash('Đã nhận.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
    $$('[data-huy]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; const why = await hoiLyDo('Giao dịch không tính nữa, các số về như cũ.', 'Huỷ giao dịch: ghi lý do', 'vd: ghi nhầm số, chuyển nhầm');
      if (!why) { b.disabled = false; return; }
      try { await rpc('app_kho_huy', { p_id: Number(b.dataset.huy), p_reason: why }); flash('Đã huỷ.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
  }
}

const STYLE = html`<style>
  .qk [hidden] { display: none !important; }
  .qk { max-width: 760px; width: 100%; min-width: 0; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
  .qk-k { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .qk-o { background: var(--card); border-radius: 14px; box-shadow: var(--shadow); padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .qk-o span { font-size: 13px; color: var(--ink-2); } .qk-o b { font-size: 22px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; } .qk-o small { color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
  .qk-c { gap: 8px; padding: 14px 16px; min-width: 0; } .qk-c h2 { font-size: 17px; margin: 0; } .qk-cho { border-left: 5px solid var(--warn-line); background: #fffaf0; }
  .qk-b { border-top: 1px solid var(--line); padding: 9px 0; min-width: 0; } .qk-b.huy { opacity: .6; } .qk-b.huy .qk-l { text-decoration: line-through; }
  .qk-l { display: flex; justify-content: space-between; gap: 10px; align-items: center; } .qk-l > span { min-width: 0; overflow-wrap: anywhere; } .qk-b .st-meta { overflow-wrap: anywhere; }
  .qk-n { white-space: nowrap; font-variant-numeric: tabular-nums; font-weight: 700; } .qk-n.cong { color: var(--ok-ink); } .qk-n.tru { color: #b91c1c; } .qk-n.mo { color: var(--muted); font-weight: 600; }
  .qk-th { display: flex; gap: 8px; align-items: center; flex: none; } .qk .btn { width: auto; } .qk-bar { margin-top: 6px; flex-wrap: wrap; align-items: center; }
  .qk-tag { display: inline-block; font-size: 12px; border-radius: 6px; padding: 1px 7px; margin-right: 6px; } .qk-tag.cho { background: var(--warn-bg); color: var(--warn-ink); } .qk-tag.ok { background: var(--ok-bg); color: var(--ok-ink); }
  .qk-tabs { display: grid; grid-template-columns: 1fr 1fr; background: var(--line-soft); border-radius: 12px; padding: 4px; gap: 4px; }
  .qk-tabs a { text-align: center; padding: 10px; border-radius: 9px; font-weight: 600; color: var(--ink-2); text-decoration: none; cursor: pointer; } .qk-tabs a.on { background: #fff; color: var(--primary); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
  .qk .qk-add { width: 100%; padding: 12px; font-size: 15px; } .qk-dlg { width: min(460px, calc(100vw - 56px)); }
  .qk-pick { display: flex; flex-direction: column; gap: 8px; } .qk-pick button { text-align: left; background: var(--card); border: 1px solid var(--line-strong); border-radius: 12px; padding: 12px 14px; cursor: pointer; font: inherit; color: inherit; }
  .qk-pick button b { display: block; font-size: 15px; } .qk-pick button small { color: var(--muted); }
  @media (max-width: 560px) { .qk-k { grid-template-columns: minmax(0, 1fr); } }
</style>`;
