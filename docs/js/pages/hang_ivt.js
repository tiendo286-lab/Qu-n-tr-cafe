// Hàng hoá theo phiếu IVT — đợt 1, BẢN THỬ CHỈ XEM (anh Tiến duyệt thiết kế 16/12/2026).
//  Mỗi dòng = một phiếu kho: phiếu xuất XNB của kho đi cặp với phiếu nhập NNB cùng số của quán trên IVT.
//  6 ô: Hàng về · Ảnh · Quản lý · Kế toán · IVT nhập kho · Trả kho; dòng còn vướng ghi "Đang chờ ai: việc gì"; bấm dòng ra từng món + ảnh.
//  Trang KHÔNG ghi gì lên máy chủ: chỉ đọc app_nh_list + app_hh_tt rồi ghép (hang_ivt_tinh.js). Mọi thao tác vẫn làm ở các màn cũ (link).
//  Đợt 1 chưa có số liệu IVT (ô IVT luôn xám) và chưa đổi luật trả kho. Thiết kế: tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md
import { catalog } from '../data.js?v=2026.12.17.3';
import { rpc } from '../sb.js?v=2026.12.17.3';
import { dmy, vnd } from '../tien.js?v=2026.12.17.3';
import { $, html } from '../ui.js?v=2026.12.17.3';
import { render as rerender } from '../app.js?v=2026.12.17.3';
import { apIvt, buocCua, ghepPhieu, locPhieu, tongHop, tongIvt } from '../hang_ivt_tinh.js?v=2026.12.17.3';
import { qs } from './giao_hang.js?v=2026.12.17.3';
import { HH_CSS, thangSel } from './hang_hoa.js?v=2026.12.17.3';

const IVT = '#/hang-hoa/ivt'; const HH = '#/hang-hoa';
const thg = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
const so = (x) => (x == null ? '—' : String(Math.round(Number(x) * 1000) / 1000).replace('.', ','));
const O_TEN = { hang: 'Hàng về', anh: 'Ảnh', ql: 'Quản lý', kt: 'Kế toán', ivt: 'IVT nhập kho', tra: 'Trả kho' };

const CSS = html`<style>
  .ivt-viecs { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .ivt-tong { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .ivt-t { border-radius: 14px; padding: 12px 14px; background: var(--card); border: 1px solid var(--line); min-width: 0; }
  .ivt-t span { display: block; font-size: 13px; } .ivt-t b { display: block; font-size: 20px; overflow-wrap: anywhere; }
  .ivt-t[data-k="tong"] { background: var(--header); color: #fff; border-color: var(--header); }
  .ivt-t[data-k="tra"] { background: var(--ok-bg); color: var(--ok-ink); border-color: var(--ok-bg); }
  .ivt-t[data-k="vuong"] { background: var(--warn-bg); color: var(--warn-ink); border-color: var(--warn-bg); }
  .ivt-list { display: flex; flex-direction: column; gap: 8px; }
  .ivt-row { background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
  .ivt-row > summary { list-style: none; cursor: pointer; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .ivt-row > summary::-webkit-details-marker { display: none; }
  .ivt-l1 { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; }
  .ivt-l1 .ivt-so { font-weight: 600; overflow-wrap: anywhere; min-width: 0; } .ivt-l1 .ivt-tien { margin-left: auto; font-weight: 700; }
  .ivt-cs { background: var(--caramel-soft); color: var(--primary-dark); border-radius: 6px; padding: 1px 8px; font-weight: 700; font-size: 13px; }
  .ivt-os { display: flex; flex-wrap: wrap; gap: 6px; } .ivt-o { font-size: 13px; } .ivt-o i { font-style: normal; font-weight: 400; }
  .ivt-cho { color: var(--warn-ink); font-size: 14px; } .ivt-ghi { color: var(--muted); font-size: 14px; }
  .ivt-ct { border-top: 1px solid var(--line); background: var(--subtle); padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
  .ivt-m { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; background: var(--card); border: 1px solid var(--line-soft); border-radius: 10px; padding: 8px 10px; }
  .ivt-m b { flex: 1 1 160px; min-width: 0; overflow-wrap: anywhere; }
  .ivt-nhom { font-weight: 700; margin-top: 6px; }
  .ivt-bs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0; margin: 4px 0 2px; }
  .ivt-b { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; padding: 0 4px; min-width: 0; font-size: 13px; }
  .ivt-b::before { content: ''; position: absolute; top: 15px; left: -50%; width: 100%; height: 3px; background: var(--line); z-index: 0; }
  .ivt-b:first-child::before { display: none; } .ivt-b.xong::before, .ivt-b.dang::before { background: var(--ok-ink); }
  .ivt-b .ivt-tr { position: relative; z-index: 1; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; background: var(--card); border: 2px solid var(--line); color: var(--muted); }
  .ivt-b.xong .ivt-tr { background: var(--ok-ink); border-color: var(--ok-ink); color: #fff; }
  .ivt-b.dang .ivt-tr { background: var(--warn-bg); border-color: var(--warn-ink); color: var(--warn-ink); box-shadow: 0 0 0 4px var(--warn-bg); }
  .ivt-b.dang.do .ivt-tr { background: #fde7e5; border-color: #b3261e; color: #b3261e; box-shadow: 0 0 0 4px #fde7e5; }
  .ivt-b .ivt-bt { font-weight: 700; } .ivt-b .ivt-bc { overflow-wrap: anywhere; color: var(--muted); }
  .ivt-b.xong .ivt-bc { color: var(--ok-ink); } .ivt-b.dang .ivt-bc { color: var(--warn-ink); font-weight: 600; } .ivt-b.dang.do .ivt-bc { color: #b3261e; }
  .ivt-b.sau { opacity: .55; }
  @media (max-width: 640px) { .ivt-bs { grid-template-columns: 1fr; gap: 4px; } .ivt-b { flex-direction: row; text-align: left; gap: 8px; padding: 0; } .ivt-b::before { display: none; } .ivt-b .ivt-tr { width: 26px; height: 26px; flex: none; font-size: 13px; } .ivt-b .ivt-bt { flex: none; } }
  .ivt-lech { color: var(--bad-ink, #b3261e); font-size: 14px; font-weight: 600; }
  .ivt-dai { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; padding: 10px 14px; }
  .ivt-t[data-k="ivtxong"] { border-color: var(--ok-bg); } .ivt-t[data-k="ivtcho"] { border-color: var(--warn-bg); }
</style>`;

const o1 = (k, x) => html`<span class="pill ${x.kieu} ivt-o" data-o="${k}"><i>${O_TEN[k]}</i> <b>${x.chu}</b></span>`;

// nút việc của một phiếu: dẫn sang đúng màn cũ theo bước đang chờ
function viec(p, can) {
  const ai = p.cho ? p.cho.ai : '';
  if (ai.startsWith('Nhân viên') && can('chot_ca')) return [qs('#/hang-hoa/nhan', { nhan: p.id }), 'Nhận hàng / chụp ảnh ›'];
  if (ai.startsWith('Quản lý') && can('doi_soat')) return [qs('#/hang-hoa/doi-soat', { ds: p.id }), 'Soát ảnh ›'];
  if (ai === 'Kế toán' && !p.xnb && can('ke_toan')) return ['#/hang-hoa/phieu-xuat', 'Ghép phiếu kho ›'];
  if (p.ngoaiWeb) return ['#/hang-hoa/phieu-xuat', 'Tải phiếu kho lên ›'];
  return [qs(HH, { id: p.id }), 'Mở lần nhận ›'];
}

function dong(p, can, mo) {
  const [href, chu] = viec(p, can); const vuong = !p.daTra && !p.traDuoc;
  const ten = p.xnb ? `${p.xnb}${p.nnb ? ' · ' + p.nnb : ''}` : 'Chưa có phiếu IVT';
  return html`<details class="ivt-row" data-id="${p.id}" data-cs="${p.cs}" ${mo ? 'open' : ''}>
    <summary>
      <span class="ivt-l1"><b>${p.ngay ? dmy(p.ngay).slice(0, 5) : '—'}</b><span class="ivt-cs">${p.cs || '—'}</span><span class="ivt-so">${ten}</span>${p.ghep || !p.xnb ? html`<span class="pill warn ivt-gt">Giao trước</span>` : ''}${p.cu ? html`<span class="pill mute">Phiếu cũ, nhập bù</span>` : ''}<span class="ivt-tien">${p.tien == null ? '—' : vnd(p.tien)}</span></span>
      <span class="st-meta">${p.ngoaiWeb ? 'IVT: ' : ''}${p.ivt ? `Kho xuất ${dmy(p.ivt.xuat).slice(0, 5)}${p.ivt.nhap ? ' · quán nhập kho IVT ' + dmy(p.ivt.nhap).slice(0, 5) : ' · IVT chưa nhập kho'} · ` : ''}Nhận trên web: ${p.ngoaiWeb ? 'chưa có phiếu' : p.nhan.length ? p.nhan.map((n) => `${n.ai} · ${n.luc.slice(11, 16)} ${dmy(n.luc.slice(0, 10)).slice(0, 5)}`).join(' · ') : p.cu ? 'hàng nhận trước khi dùng web' : 'chưa ai nhận'}</span>
      ${(() => { const { buoc, dang } = buocCua(p); return html`<span class="ivt-bs" data-dang="${dang + 1}">${buoc.map((b, i) => html`<span class="ivt-b ${i < dang ? 'xong' : i === dang ? 'dang' + (b.kieu === 'off' ? ' do' : '') : 'sau'}" data-b="${b.k}"><span class="ivt-tr">${i < dang ? '✓' : i + 1}</span><span class="ivt-bt">${b.ten}</span><span class="ivt-bc">${b.chu}</span></span>`)}</span>`; })()}
      ${p.lech ? html`<span class="ivt-lech">Lệch với IVT: ${p.lech}</span>` : ''}
      ${p.cho ? html`<span class="${vuong || (p.ivt && p.ivt.tt === 'cho') ? 'ivt-cho' : 'ivt-ghi'}">${(() => { const d = buocCua(p).dang; return d < 6 ? `Đang ở bước ${d + 1}. ` : ''; })()}Đang chờ <b>${p.cho.ai}</b>: ${p.cho.viec}</span>` : ''}
    </summary>
    <div class="ivt-ct">
      ${p.thua.map((u) => html`<div class="alert warn" style="margin:0">Hàng thừa: ${u.ten || 'món ngoài phiếu'} (${so(u.sl)}) — ${u.coPhieu ? 'kho đã làm phiếu riêng' : 'chờ kho làm thêm phiếu IVT'}</div>`)}
      ${p.mon.length ? html`<div class="st-meta">Từng món: số trên phiếu kho · số nhân viên nhận · số quản lý chốt · ảnh</div>` : html`<div class="st-meta">Không đọc được danh sách món của phiếu này ở đây — mở lần nhận để xem.</div>`}
      ${p.mon.map((m) => html`<div class="ivt-m"><span class="pill ${m.coAnh ? 'ok' : 'off'}">${m.coAnh ? 'Có ảnh' : 'Chưa có ảnh'}</span><b>${m.ten}</b><span>Phiếu ${so(m.ivt)}${m.dv ? ' ' + m.dv : ''}</span><span>NV ${so(m.nv)}</span>${m.ql != null && m.ql !== m.nv ? html`<span>QL ${so(m.ql)}</span>` : ''}<span class="pill ${m.kieu}">${m.ghi}</span></div>`)}
      <div class="ivt-viecs"><a class="btn sm ivt-viec" href="${href}">${chu}</a>${p.o.tra.kieu !== 'mute' || p.traDuoc ? html`<a class="btn sm secondary" href="${qs(HH, { tab: 'tt', thang: p.ngay.slice(0, 7) })}">Sang Thanh toán kho ›</a>` : ''}</div>
    </div></details>`;
}

export async function render({ params, can }) {
  if (!can('doi_soat') && !can('ke_toan')) { location.hash = HH; return { title: 'Hàng hoá', html: html`<div class="hh-wrap"></div>` }; }
  const cat = await catalog().catch(() => ({ activeBranches: [] }));
  const brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code }));
  const cn = brs.some((b) => String(b.id) === String(params.cn)) ? Number(params.cn) : null;
  const xem = ['vuong', 'tra', 'chonhap', 'lech'].includes(params.xem) ? params.xem : 'all';
  let thang = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.thang || '') ? params.thang : '';
  const q = (o) => qs(IVT, { thang, cn: cn ?? '', xem: xem === 'all' ? '' : xem, ...o });
  const head = html`<div class="page-head"><div><a href="${qs(HH, { cn: cn ?? '' })}" class="st-meta">‹ Nhận hàng hoá</a><h1>Hàng hoá theo phiếu IVT <span class="pill mute">bản thử</span></h1>
    <div class="sub">Mỗi dòng là một phiếu kho: phiếu xuất của kho (XNB) đi cặp với phiếu nhập của quán (NNB) trên IVT. Trang này chỉ để xem; nhận hàng, soát ảnh, trả kho vẫn làm ở các màn cũ.</div></div></div>`;
  let nh; let tt; let cu; let ivt = null;
  try {
    const T0 = await rpc('app_hh_tt', { p_month: null, p_branch: cn });   // mọi phiếu chưa trả xong (mọi tháng)
    if (!thang) thang = String(T0.today || new Date().toISOString()).slice(0, 7);
    [nh, tt] = await Promise.all([rpc('app_nh_list', { p_month: thang, p_branch: cn }), rpc('app_hh_tt', { p_month: thang, p_branch: cn })]);
    // phiếu xuất các tháng trước chưa trả xong → "dồn sang": đọc thêm lần nhận của tối đa 3 tháng gần nhất có phiếu dồn
    const don = (T0.rows || []).filter((r) => String(r.work_date).slice(0, 7) < thang && !(r.tach && !r.doc_no));
    const ms = [...new Set(don.map((r) => String(r.work_date).slice(0, 7)))].sort().slice(-3);
    const N = await Promise.all(ms.map((m) => rpc('app_nh_list', { p_month: m, p_branch: cn }).catch(() => ({ rows: [] }))));
    const ids = new Set(don.map((r) => r.id)); const rowsN = N.flatMap((x) => (x && x.rows) || []);
    // Đợt 2: trạng thái phiếu trên IVT do tiện ích Chrome đọc về. Chưa có (máy chủ chưa có hàm / chưa lấy lần nào) thì trang chạy như đợt 1.
    ivt = await rpc('app_ivt_xem', { p_month: thang }).catch(() => null);
    if (!ivt || !Array.isArray(ivt.rows)) ivt = null;
    cu = apIvt(ghepPhieu({ rows: rowsN.filter((d) => ids.has(d.id) || ids.has(d.split_from)) }, { rows: don }).filter((p) => !p.daTra).map((p) => p), ivt && { ...ivt, rows: ivt.rows.filter((r) => String(r.xuat || '').slice(0, 7) < thang) })
      .filter((p) => !p.ngoaiWeb);
  } catch (e) {
    return { title: 'Hàng hoá theo phiếu IVT', html: html`${HH_CSS}${CSS}<div class="hh-wrap" id="ivt-page">${head}<div class="alert warn" id="ivt-loi">Chưa đọc được danh sách phiếu: ${e.message || 'lỗi mạng'}. <button type="button" class="btn sm" id="ivt-lai">Thử lại</button></div></div>`,
      mount() { $('#ivt-lai')?.addEventListener('click', () => rerender()); } };
  }
  // Người chỉ được giao một số cơ sở: máy chủ lọc cơ sở ở danh sách thanh toán, còn danh sách lần nhận thì không → chỉ hiện phiếu có ở cả hai.
  const duoc = new Set(((tt && tt.rows) || []).map((r) => r.id));
  const ivtT = ivt && { ...ivt, rows: ivt.rows.filter((r) => String(r.xuat || '').slice(0, 7) === thang && (cn === null || r.cs === (brs.find((b) => b.id === cn) || {}).code)) };
  const P = apIvt(ghepPhieu({ rows: ((nh && nh.rows) || []).filter((d) => duoc.has(d.id)) }, tt), ivtT); const TI = ivt ? tongIvt(P, ivtT) : null; const T = tongHop(P); const L = locPhieu(P, xem);
  const mo = Number(params.mo) || 0;
  const today = String((tt && tt.today) || thang);
  const o = (k, ten, x, phu) => html`<div class="ivt-t" data-k="${k}"><span>${ten}</span><b>${vnd(x.tien)}</b><span>${x.so} phiếu${phu || ''}</span></div>`;
  const viecs = html`<nav class="card ivt-viecs" id="ivt-viecs" style="padding:10px 12px" aria-label="Việc cần làm"><span class="st-meta">Việc cần làm:</span>
      ${can('doi_soat') || can('ke_toan') ? html`<a class="btn sm" href="#/hang-hoa/phieu-giao?tao=1">+ Tạo phiếu giao không hoá đơn</a>` : ''}
      ${can('chot_ca') ? html`<a class="btn sm secondary" href="${qs(HH, { cn: cn ?? '' })}">Nhận hàng</a>` : ''}
      ${can('ke_toan') ? html`<a class="btn sm secondary" href="#/hang-hoa/phieu-xuat">Tải phiếu kho lên</a>` : ''}
      <a class="btn sm secondary" href="#/hang-hoa/phieu-giao?ds=1">Danh sách hàng hoá</a></nav>`;
  const loc = html`<section class="card stack" style="gap:8px;padding:12px 14px">
      <nav class="branch-tabs" aria-label="Cơ sở" id="ivt-cs"><a class="${cn === null ? 'on' : ''}" href="${q({ cn: '', mo: '' })}">Tất cả</a>${brs.map((b) => html`<a class="${b.id === cn ? 'on' : ''}" href="${q({ cn: b.id, mo: '' })}">${b.code}</a>`)}</nav>
      <label class="field hh-thang"><span>Tháng (theo ngày phiếu xuất)</span><select class="input" id="ivt-thang">${thangSel(thang, today).map((m) => html`<option value="${m}" ${m === thang ? 'selected' : ''}>Tháng ${thg(m)}</option>`)}</select></label></section>`;
  const tong = html`<section class="ivt-tong" id="ivt-tong">${o('tong', `Tổng tiền hàng tháng ${thg(thang)}`, T.tong)}${o('tra', 'Trả được (chưa trả)', T.traDuoc)}${o('vuong', 'Còn vướng', T.vuong)}${o('datra', 'Đã trả kho', T.daTra)}
      ${TI ? html`${o('ivtxong', 'IVT: quán đã Nhập kho', TI.xong)}${o('ivtcho', 'IVT: còn Chờ nhập', TI.cho)}<div class="ivt-t" data-k="ivtlech"><span>Web và IVT lệch nhau</span><b>${TI.lech} phiếu</b><span>${TI.huy} phiếu đã huỷ trên IVT</span></div>` : ''}</section>`;
  const luc = ivt && ivt.luc ? `${String(ivt.luc).slice(11, 16)} ngày ${dmy(String(ivt.luc).slice(0, 10)).slice(0, 5)}` : '';
  const cuIvt = ivt && ivt.luc && String(ivt.luc).slice(0, 10) < today.slice(0, 10);
  const dai = ivt ? html`<div class="card ivt-dai ${cuIvt ? 'alert warn' : ''}" id="ivt-dai"><span class="pill ${cuIvt ? 'warn' : 'ok'}">${cuIvt ? 'Số liệu IVT đã cũ' : 'Số liệu IVT'}</span><span>lấy lúc <b>${luc}</b> · ${ivt.rows.length} phiếu điều chuyển${ivt.tu ? `, từ ${dmy(ivt.tu).slice(0, 5)} đến ${dmy(ivt.den).slice(0, 5)}` : ''}</span>${cuIvt ? html`<span>Mở Chrome trên máy kế toán để tiện ích lấy lại.</span>` : ''}</div>`
    : html`<div class="st-meta" id="ivt-chu">Ô "IVT nhập kho" chưa có số liệu: web chưa đọc được trạng thái phiếu nhập trên IVT (làm ở đợt sau). "Trả được" đang theo luật hiện tại của thẻ Thanh toán kho.</div>`;
  const tabs = html`<nav class="branch-tabs" id="ivt-xem" aria-label="Lọc">${[['all', 'Tất cả', P.length], ['vuong', 'Còn vướng', T.vuong.so], ['tra', 'Trả được', T.traDuoc.so], ...(TI ? [['chonhap', 'IVT chờ nhập', TI.cho.so], ['lech', 'Lệch với IVT', TI.lech]] : [])].map(([k, t, n]) => html`<a class="${xem === k ? 'on' : ''}" href="${q({ xem: k === 'all' ? '' : k, mo: '' })}">${t} (${n})</a>`)}</nav>`;
  const don = cu.length ? html`<section class="ivt-list" id="ivt-don"><div class="ivt-nhom">Phiếu tháng trước dồn sang — chưa trả (${cu.length} phiếu · ${vnd(tongHop(cu).tong.tien)})</div>${cu.map((p) => dong(p, can, p.id === mo))}</section>` : '';
  const ds = L.length ? html`<section class="ivt-list" id="ivt-list"><div class="ivt-nhom">Phiếu tháng ${thg(thang)}</div>${L.map((p) => dong(p, can, p.id === mo))}</section>`
    : html`<div class="card st-meta" id="ivt-rong" style="padding:20px;text-align:center">${P.length ? 'Không có phiếu nào ở mục này.' : `Chưa có phiếu nào trong tháng ${thg(thang)}.`}</div>`;
  return {
    title: 'Hàng hoá theo phiếu IVT',
    html: html`${HH_CSS}${CSS}<div class="hh-wrap" id="ivt-page">${head}${viecs}${loc}${tong}
      ${dai}
      ${tabs}${don}${ds}</div>`,
    mount() { $('#ivt-thang')?.addEventListener('change', (e) => { location.hash = q({ thang: e.target.value, mo: '' }); }); },
  };
}
