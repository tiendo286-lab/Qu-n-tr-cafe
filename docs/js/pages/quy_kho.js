// Tệp 242 (anh Tiến chốt 01/12/2026): Quỹ kho tổng — chỉ có TÀI KHOẢN. Mượn tiền của một cơ sở (mặc định LHP), chi mua hàng, quán trả kho, bù trừ.
// Xem + ghi: Chủ, Kế toán, Quản lý tổng. Quản lý cơ sở chỉ thấy quán mình còn nợ kho. Máy chủ kiểm quyền và số tiền thật (app_kho_*).
import { render as rerender } from '../app.js?v=2026.12.03.10';
import { hoiLyDo } from '../ly_do.js?v=2026.12.03.10';
import { khoaNut } from '../hoi_trung.js?v=2026.12.03.10';
import { rpc } from '../sb.js?v=2026.12.03.10';
import { bindMoneyInputs, dmy, fmt, parseMoney, vnd } from '../tien.js?v=2026.12.03.10';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.03.10';

export const perm = ['ke_toan', 'doi_soat'];
const thg = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
const dich = (m, k) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1 + k, 1)).toISOString().slice(0, 7); };
const tien = (n) => (Number(n) < 0 ? '−' : '') + fmt(Math.abs(Number(n)));

export async function render({ params }) {
  const D = await rpc('app_kho_quy', { p_month: /^\d{4}-\d{2}$/.test(params.thang || '') ? params.thang : null });
  const ro = D.role; const lhp = D.lhp?.code || 'cơ sở cho mượn'; const chu = ro === 'chu'; const on = !!D.start;
  const quan = [...new Map((D.no || []).map((x) => [x.branch_id, x.code]))].map(([id, code]) => ({ id, code, rows: D.no.filter((x) => x.branch_id === id) }));
  const bangNo = html`<section class="card stack qk-c" id="qk-no"><h2>Quán còn nợ kho</h2>
    ${quan.length ? quan.map((b) => html`<div class="qk-b"><div class="qk-l"><b>${b.code}</b><b class="qk-n">${fmt(b.rows.reduce((t, x) => t + Number(x.con), 0))}</b></div>
      ${b.rows.map((x) => html`<div class="qk-l st-meta"><span>Tháng ${thg(x.month)} · tiền hàng ${fmt(x.tong)}${Number(x.da) ? ` · đã trả ${fmt(x.da)}` : ''}${Number(x.cho) ? ` · chờ nhận ${fmt(x.cho)}` : ''}${x.chot ? '' : ' · tháng hàng chưa chốt'}</span><span class="qk-n">${fmt(x.con)}</span></div>`)}</div>`) : html`<div class="st-meta">Không quán nào còn nợ kho.</div>`}</section>`;
  const dau = html`<div class="page-head"><div><h1>Quỹ kho</h1><div class="sub">Tài khoản của kho tổng: tiền các quán trả, tiền mượn ${lhp}, tiền mua hàng. Không tính lãi kho, không phải chi phí của quán.</div></div></div>`;
  if (ro === 'ql') return { title: 'Quỹ kho', html: html`${STYLE}<div class="qk">${dau}${bangNo}</div>` };

  const d0 = (D.dau || [])[0];
  const khung = html`<section class="qk-k"><div class="qk-o"><span>Tồn quỹ kho (tài khoản)</span><b id="qk-ton">${tien(D.ton)}</b></div><div class="qk-o"><span>Kho nợ ${lhp}</span><b id="qk-lhp">${tien(D.no_lhp)}</b></div>
      <div class="qk-o"><span>Các quán nợ kho</span><b>${fmt((D.no || []).reduce((t, x) => t + Number(x.con), 0))}</b></div></section>`;
  const nut = html`<div class="qk-nut"><button type="button" class="btn sm" data-mo="muon_ck">+ ${lhp} chuyển vào kho</button><button type="button" class="btn sm" data-mo="muon_tra_ho">+ ${lhp} trả hộ nhà cung cấp</button>
      <button type="button" class="btn sm" data-mo="chi">+ Kho chi</button><button type="button" class="btn sm secondary" data-mo="tra_lhp">Kho trả ${lhp}</button>
      ${chu ? html`<button type="button" class="btn sm" id="qk-tra">Trả kho (từ Quỹ ngoài)</button>` : ''}${ro !== 'qlt' ? html`<button type="button" class="btn sm secondary" id="qk-bu" ${Number(D.bu_max) > 0 ? '' : 'disabled'}>Bù trừ${Number(D.bu_max) > 0 ? ` (tối đa ${fmt(D.bu_max)})` : ''}</button>` : ''}</div>`;
  const cho = (D.cho || []).length ? html`<section class="card stack qk-c qk-cho"><h2>Chờ kế toán nhận</h2>${D.cho.map((k) => html`<div class="qk-b"><div class="qk-l"><span><b>${dmy(k.ngay)}</b> · ${k.hinh_thuc === 'tien_mat' ? 'tiền mặt' : 'chuyển khoản'}${k.noi_dung ? ` · ${k.noi_dung}` : ''}</span><b class="qk-n">${fmt(k.so_tien)}</b></div>
      <div class="st-meta">${k.rows.map((x) => `${x.code} tháng ${thg(x.month)}: ${fmt(x.amount)}`).join(' · ')}</div>
      <div class="qk-nut">${ro === 'kt' || chu ? html`<button type="button" class="btn sm" data-nhan="${k.id}">Đã nhận${chu ? ' (thay kế toán)' : ''}</button>` : ''}${chu ? html`<button type="button" class="btn sm secondary danger" data-huy="${k.id}">Huỷ</button>` : ''}${ro === 'qlt' ? html`<span class="st-meta">Chờ kế toán bấm Đã nhận.</span>` : ''}</div></div>`)}</section>` : '';
  const dong = (k) => html`<div class="qk-b ${k.huy_at ? 'huy' : ''}"><div class="qk-l"><span><b>${dmy(k.nhan_ngay || k.ngay).slice(0, 5)}</b> · ${k.ten}${k.loai === 'muon_tra_ho' ? (k.hinh_thuc === 'tien_mat' ? ' · tiền mặt' : ' · chuyển khoản') : ''}${k.noi_dung ? ` · ${k.noi_dung}` : ''}</span>
        <b class="qk-n ${Number(k.quy) < 0 ? 'tru' : Number(k.quy) > 0 ? 'cong' : ''}">${Number(k.quy) > 0 ? '+' : Number(k.quy) < 0 ? '−' : ''}${fmt(k.so_tien)}</b></div>
      <div class="st-meta">${[k.by, (k.rows || []).map((x) => `${x.code} tháng ${thg(x.month)}: ${fmt(x.amount)}`).join(', '), Number(k.quy) === 0 && !k.huy_at && k.trang_thai !== 'cho_nhan' ? 'không đổi tồn quỹ kho' : '', k.trang_thai === 'cho_nhan' && !k.huy_at ? 'chờ kế toán nhận' : '', k.nhan ? `${k.nhan} ${k.nhan_vai === 'chu' ? '(Chủ) bấm Đã nhận thay kế toán' : 'đã nhận'}${k.nhan_at ? ' ' + k.nhan_at : ''}` : '', k.huy_at ? `Đã huỷ bởi ${k.huy || ''}: ${k.huy_ly_do || ''}` : ''].filter(Boolean).join(' · ')}${k.report_id ? html` <a href="#/ca/doi-soat?id=${k.report_id}&tab=tien">Mở ca ›</a>` : ''}
        ${k.can_huy && k.id && k.trang_thai !== 'cho_nhan' ? html` <button type="button" class="btn sm secondary danger" data-huy="${k.id}">Huỷ</button>` : ''}</div></div>`;
  const so = html`<section class="card stack qk-c" id="qk-so"><div class="qk-l"><h2>Sổ giao dịch</h2><span class="qk-th"><a class="btn sm secondary" href="#/quan-ly/quy-kho?thang=${dich(D.month, -1)}" aria-label="Tháng trước">‹</a> <b>${thg(D.month)}</b> <a class="btn sm secondary" href="#/quan-ly/quy-kho?thang=${dich(D.month, 1)}" aria-label="Tháng sau">›</a></span></div>
    ${(D.so || []).length ? D.so.map(dong) : html`<div class="st-meta">Tháng này chưa có giao dịch.</div>`}</section>`;
  const cai = html`<section class="card stack qk-c" id="qk-dau">${on ? html`<div class="st-meta">Số dư đầu <b>${fmt(d0.so_du)}</b>, bắt đầu từ <b>${dmy(d0.ngay)}</b>.${chu ? html` <button type="button" class="btn sm secondary" id="qk-sua">Sửa số dư đầu</button>` : ''}</div>
      ${(D.dau || []).length > 1 ? html`<details><summary>Lịch sử số dư đầu (${D.dau.length})</summary>${D.dau.map((x) => html`<div class="st-meta">${x.at} · ${x.by || ''} · ${fmt(x.so_du)} từ ${dmy(x.ngay)}${x.ly_do ? ` · ${x.ly_do}` : ''}</div>`)}</details>` : ''}`
    : html`<div><b>Quỹ kho chưa hoạt động.</b> ${chu ? 'Nhập số dư đầu và ngày bắt đầu; trước ngày đó không tính.' : 'Chờ Chủ nhập số dư đầu và ngày bắt đầu.'}</div>${chu ? html`<button type="button" class="btn sm" id="qk-sua">Nhập số dư đầu</button>` : ''}`}</section>`;
  return { title: 'Quỹ kho', html: html`${STYLE}<div class="qk">${dau}${on ? html`${khung}${nut}${cho}` : cai}${bangNo}${on ? html`${so}${cai}` : ''}</div>`, mount };

  function hop(tieu, body, nutChu, fn) {
    const d = dialog(html`<form class="stack qk-dlg" style="gap:12px"><h2 style="margin:0">${tieu}</h2>${body}<div class="qk-err" role="alert"></div>
      <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">${nutChu}</button></div></form>`);
    bindMoneyInputs(d); d.querySelector('[data-x]').addEventListener('click', () => d.close());
    const v = (n) => (d.querySelector(`[name=${n}]`)?.value || '').trim();
    d.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); khoaNut(d, async () => { try { const m = await fn(v, d); d.close(); flash(m); rerender(); } catch (e) { d.querySelector('.qk-err').innerHTML = str(html`<div class="alert error">${e.message}</div>`); } }); });
    return d;
  }
  function mount() {
    const ngay = html`<label class="field"><span>Ngày</span><input class="input" type="date" name="ngay" value="${D.today}" min="${D.start || ''}" max="${D.today}"></label>`;
    const soTien = (v = '') => html`<label class="field"><span>Số tiền</span><input class="input money" name="so" inputmode="numeric" autocomplete="off" value="${v}"></label>`;
    const nd = (b) => html`<label class="field"><span>Nội dung${b ? ' (bắt buộc)' : ''}</span><input class="input" name="nd" maxlength="300" autocomplete="off"></label>`;
    const can = (v) => { const n = parseMoney(v('so')); if (!(n > 0)) throw new Error('Nhập số tiền lớn hơn 0.'); return n; };
    const LOAI = { muon_ck: [`${lhp} chuyển vào tài khoản kho`, `Quỹ tài khoản ${lhp} giảm, quỹ kho tăng, kho nợ ${lhp}. Không phải chi phí của ${lhp}.`], muon_tra_ho: [`${lhp} trả hộ nhà cung cấp`, `Quỹ ${lhp} giảm, kho ghi nợ ${lhp} và đã chi cùng số; tồn quỹ kho không đổi.`],
      chi: ['Kho chi', `Trừ tài khoản kho. Còn ${fmt(D.ton)}.`], tra_lhp: [`Kho trả ${lhp}`, `Quỹ kho giảm, quỹ tài khoản ${lhp} tăng (không phải thu nhập). Kho còn nợ ${fmt(D.no_lhp)}.`] };
    $$('[data-mo]').forEach((b) => b.addEventListener('click', () => { const l = b.dataset.mo;
      hop(LOAI[l][0], html`<div class="st-meta">${LOAI[l][1]}</div>${ngay}${soTien()}${l === 'muon_tra_ho' ? html`<label class="field"><span>${lhp} trả bằng</span><select class="input" name="ht"><option value="chuyen_khoan">Tài khoản</option><option value="tien_mat">Tiền mặt</option></select></label>` : ''}${nd(l === 'chi' || l === 'muon_tra_ho')}`, 'Lưu',
        async (v) => { await rpc('app_kho_ghi', { p: { loai: l, ngay: v('ngay'), so_tien: can(v), noi_dung: v('nd'), hinh_thuc: v('ht') || 'chuyen_khoan' } }); return 'Đã ghi.'; }); }));
    $('#qk-bu')?.addEventListener('click', () => hop('Bù trừ', html`<div class="st-meta">Trừ số ${lhp} nợ kho với số kho nợ ${lhp}, không chuyển tiền. Nhiều nhất ${fmt(D.bu_max)}.</div>${soTien(fmt(D.bu_max))}${nd(false)}`, 'Bù trừ', async (v) => { await rpc('app_kho_bu_tru', { p: { so_tien: can(v), noi_dung: v('nd') } }); return 'Đã bù trừ.'; }));
    $('#qk-tra')?.addEventListener('click', () => {
      const L = (D.no || []).filter((x) => x.chot && Number(x.con) - Number(x.cho) > 0);
      const d = hop('Trả kho (lấy từ Quỹ ngoài)', html`<div class="st-meta">Quỹ ngoài giảm ngay; kế toán bấm Đã nhận thì quỹ kho mới cộng và ghi các quán đã trả. Không tính thêm chi phí cho quán.</div>${ngay}
        <label class="field"><span>Lấy từ</span><select class="input" name="ht"><option value="chuyen_khoan">Quỹ ngoài · tài khoản</option><option value="tien_mat">Quỹ ngoài · tiền mặt</option></select></label>
        ${L.length ? html`<div class="stack" style="gap:6px">${L.map((x, i) => html`<label class="qk-l"><span>${x.code} · tháng ${thg(x.month)}</span><input class="input money qk-i" data-i="${i}" inputmode="numeric" autocomplete="off" value="${fmt(Number(x.con) - Number(x.cho))}" aria-label="${x.code} tháng ${thg(x.month)}"></label>`)}</div><div class="qk-l"><b>Tổng</b><b class="qk-tong qk-n"></b></div>` : html`<div class="alert warn">Không có tháng hàng đã chốt nào còn nợ.</div>`}${nd(false)}`, 'Ghi trả kho',
      async (v, dl) => { const rows = [...dl.querySelectorAll('.qk-i')].map((i) => ({ branch_id: L[Number(i.dataset.i)].branch_id, month: L[Number(i.dataset.i)].month, amount: parseMoney(i.value) || 0 })).filter((x) => x.amount > 0);
        if (!rows.length) throw new Error('Nhập số trả của ít nhất một quán.'); await rpc('app_kho_tra', { p: { ngay: v('ngay'), hinh_thuc: v('ht'), noi_dung: v('nd'), rows } }); return 'Đã ghi — chờ kế toán nhận.'; });
      const tong = () => { const t = d.querySelector('.qk-tong'); if (t) t.textContent = vnd([...d.querySelectorAll('.qk-i')].reduce((s, i) => s + (parseMoney(i.value) || 0), 0)); }; tong(); d.addEventListener('input', tong);
    });
    $('#qk-sua')?.addEventListener('click', () => hop(on ? 'Sửa số dư đầu' : 'Số dư đầu Quỹ kho', html`<label class="field"><span>Ngày bắt đầu</span><input class="input" type="date" name="ngay" value="${d0?.ngay || D.today}"></label><label class="field"><span>Số dư tài khoản kho lúc bắt đầu</span><input class="input money" name="so" inputmode="numeric" autocomplete="off" value="${d0 ? fmt(d0.so_du) : ''}"></label>${on ? html`<label class="field"><span>Lý do sửa (bắt buộc)</span><input class="input" name="why" maxlength="300" autocomplete="off"></label>` : ''}`, 'Lưu',
      async (v) => { const n = parseMoney(v('so')); if (n == null || n < 0) throw new Error('Nhập số dư đầu (0 trở lên).'); await rpc('app_kho_dau', { p_ngay: v('ngay'), p_so: n, p_ly_do: v('why') || null }); return 'Đã lưu số dư đầu.'; }));
    $$('[data-nhan]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled || !confirm('Tiền đã vào tài khoản kho đủ? Bấm Đã nhận thì quỹ kho cộng và ghi các quán đã trả.')) return; b.disabled = true;
      try { await rpc('app_kho_nhan', { p_id: Number(b.dataset.nhan) }); flash('Đã nhận.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
    $$('[data-huy]').forEach((b) => b.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; const why = await hoiLyDo('Giao dịch không tính nữa, hai bên cùng về như cũ.', 'Huỷ giao dịch: ghi lý do', 'vd: ghi nhầm số, chuyển nhầm');
      if (!why) { b.disabled = false; return; }
      try { await rpc('app_kho_huy', { p_id: Number(b.dataset.huy), p_reason: why }); flash('Đã huỷ.'); rerender(); } catch (e) { b.disabled = false; showSaved(e.message, true); } }));
  }
}

const STYLE = html`<style>
  .qk { max-width: 760px; width: 100%; min-width: 0; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
  .qk-k { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } .qk-o { background: var(--card); border-radius: 14px; box-shadow: var(--shadow); padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .qk-o span { font-size: 13px; color: var(--ink-2); } .qk-o b { font-size: 20px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .qk-nut { display: flex; gap: 8px; flex-wrap: wrap; } .qk-nut .btn { width: auto; } .qk-c { gap: 8px; padding: 14px 16px; min-width: 0; } .qk-c h2 { font-size: 17px; margin: 0; } .qk-cho { border-left: 5px solid var(--warn-line); }
  .qk-b { border-top: 1px solid var(--line); padding: 8px 0; min-width: 0; } .qk-b.huy { opacity: .6; } .qk-b.huy .qk-l { text-decoration: line-through; } .qk-l { display: flex; justify-content: space-between; gap: 10px; align-items: center; } .qk-l > span { min-width: 0; overflow-wrap: anywhere; }
  .qk-n { white-space: nowrap; font-variant-numeric: tabular-nums; } .qk-n.cong { color: var(--ok-ink); } .qk-n.tru { color: #b91c1c; } .qk-th { display: flex; gap: 8px; align-items: center; flex: none; } .qk-th .btn { width: auto; }
  .qk-b .btn { width: auto; } .qk-dlg { width: min(460px, calc(100vw - 56px)); } .qk-l .qk-i { flex: 0 0 140px; width: 140px; min-width: 0; }
  @media (max-width: 560px) { .qk-k { grid-template-columns: minmax(0, 1fr); } .qk-o { flex-direction: row; justify-content: space-between; align-items: baseline; } }
</style>`;
