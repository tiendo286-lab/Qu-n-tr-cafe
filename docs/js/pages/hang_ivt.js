// Hàng hoá theo phiếu IVT — đợt 1, BẢN THỬ CHỈ XEM (anh Tiến duyệt thiết kế 16/12/2026).
//  Mỗi dòng = một phiếu kho: phiếu xuất XNB của kho đi cặp với phiếu nhập NNB cùng số của quán trên IVT.
//  6 ô: Hàng về · Ảnh · Quản lý · Kế toán · IVT nhập kho · Trả kho; dòng còn vướng ghi "Đang chờ ai: việc gì"; bấm dòng ra từng món + ảnh.
//  Trang KHÔNG ghi gì lên máy chủ: chỉ đọc app_nh_list + app_hh_tt rồi ghép (hang_ivt_tinh.js). Mọi thao tác vẫn làm ở các màn cũ (link).
//  Đợt 1 chưa có số liệu IVT (ô IVT luôn xám) và chưa đổi luật trả kho. Thiết kế: tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md
import { catalog } from '../data.js?v=2026.12.17.3';
import { rpc } from '../sb.js?v=2026.12.17.3';
import { dmy, vnd } from '../tien.js?v=2026.12.17.3';
import { $, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.17.3';
import { render as rerender } from '../app.js?v=2026.12.17.3';
import { apIvt, buocCua, dongCon, ghepPhieu, locPhieu, tongHop, tongIvt } from '../hang_ivt_tinh.js?v=2026.12.17.3';
import { signLinks } from './ke_toan_hoa_don.js?v=2026.12.17.3';
import { numOf, qs } from './giao_hang.js?v=2026.12.17.3';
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
  .ivt-con { margin: -4px 0 0 28px; border: 1px solid var(--line); border-left: 4px solid; border-radius: 12px; padding: 8px 12px; display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
  .ivt-con.thieu { background: #fff7f6; border-color: #f2b8b5; border-left-color: #b3261e; } .ivt-con.thua { background: var(--warn-bg); border-color: var(--warn-bg); border-left-color: var(--warn-ink); }
  .ivt-con.xong { background: var(--card); border-left-color: var(--ok-ink); }
  .ivt-c1 { display: flex; flex-wrap: wrap; gap: 2px 8px; align-items: baseline; } .ivt-c1 > span:nth-child(3) { font-weight: 600; overflow-wrap: anywhere; } .ivt-cmu { color: var(--muted); font-weight: 700; }
  .ivt-cbs { display: flex; flex-wrap: wrap; gap: 4px 6px; align-items: center; } .ivt-cmt { color: var(--muted); }
  .ivt-cb { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px 2px 2px; border-radius: 999px; border: 1px solid var(--line); background: var(--card); font-size: 13px; }
  .ivt-ctr { width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; border: 1.5px solid var(--line); color: var(--muted); }
  .ivt-cb.xong { border-color: var(--ok-ink); color: var(--ok-ink); } .ivt-cb.xong .ivt-ctr { background: var(--ok-ink); border-color: var(--ok-ink); color: #fff; }
  .ivt-cb.dang { border-color: var(--warn-ink); color: var(--warn-ink); font-weight: 600; } .ivt-cb.dang .ivt-ctr { border-color: var(--warn-ink); color: var(--warn-ink); background: var(--warn-bg); }
  .ivt-cb.sau { opacity: .6; } .ivt-ccho { color: var(--warn-ink); }
  @media (max-width: 640px) { .ivt-con { margin-left: 14px; } }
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
  .ivt-b.xong.canh .ivt-bc { color: var(--warn-ink); font-weight: 600; }
  @media (max-width: 640px) { .ivt-bs { grid-template-columns: 1fr; gap: 4px; } .ivt-b { flex-direction: row; text-align: left; gap: 8px; padding: 0; } .ivt-b::before { display: none; } .ivt-b .ivt-tr { width: 26px; height: 26px; flex: none; font-size: 13px; } .ivt-b .ivt-bt { flex: none; } }
  .ivt-b { cursor: pointer; } .ivt-b.chon .ivt-bt { text-decoration: underline; text-underline-offset: 4px; } .ivt-b.chon .ivt-tr { outline: 3px solid var(--primary, #a0602a); outline-offset: 2px; }
  .ivt-b.sau.chon { opacity: 1; }
  .ivt-p { display: flex; flex-direction: column; gap: 6px; } .ivt-p[hidden] { display: none; } .ivt-pt { font-weight: 700; }
  .ivt-kv { display: flex; flex-wrap: wrap; gap: 2px 10px; font-size: 14px; } .ivt-kv span { color: var(--muted); min-width: 220px; } .ivt-kv b { min-width: 0; overflow-wrap: anywhere; }
  @media (max-width: 640px) { .ivt-kv span { min-width: 0; width: 100%; } }
  .ivt-anhs { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .ivt-anh { display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: inherit; text-decoration: none; min-width: 0; overflow-wrap: anywhere; }
  .ivt-anh img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; border: 1px solid var(--line); background: var(--subtle); }
  .ivt-am b { font-weight: 600; } .ivt-am .ivt-kl { color: #b3261e; }
  .ivt-anhs { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); }
  .ivt-hop { border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; border: 1px solid; }
  .ivt-hop.thieu { background: #fde7e5; border-color: #f2b8b5; } .ivt-hop.thua { background: var(--warn-bg); border-color: var(--warn-bg); } .ivt-hop.xong { background: var(--card); border-color: var(--line); }
  .ivt-hd { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: 14px; } .ivt-hd b { flex: 1 1 180px; min-width: 0; } .ivt-kl { color: #b3261e; font-weight: 700; }
  .ql-soat { display: flex; flex-direction: column; gap: 10px; }
  .ql-sec { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
  .ql-sec.lech { border-color: #f2b8b5; background: #fff7f6; }
  .ql-l { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; padding-top: 8px; border-top: 1px solid var(--line-soft, var(--line)); }
  .ql-l.done { opacity: .7; } .ql-n { flex: 1 1 200px; min-width: 0; overflow-wrap: anywhere; }
  .ql-so { display: flex; flex-wrap: wrap; gap: 2px 14px; font-size: 14px; } .ql-a { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .ql-th img { width: 110px; height: 82px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); display: block; background: var(--subtle); }
  .ql-noph { width: 110px; height: 82px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 12px; color: var(--muted); border: 1px dashed var(--line); border-radius: 8px; }
  .ql-hd img { max-width: 260px; width: 100%; border-radius: 8px; border: 1px solid var(--line); display: block; background: var(--subtle); min-height: 60px; }
  .ql-ph { display: grid; grid-template-columns: minmax(0, 280px) minmax(0, 1fr); gap: 12px; padding-top: 8px; border-top: 1px solid var(--line-soft, var(--line)); }
  .ql-ph > a img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; border: 1px solid var(--line); display: block; background: var(--subtle); }
  .ql-phh { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; } .ql-phl .ql-l:first-of-type { border-top: 0; }
  .ql-sum span { font-size: 14px; } .ql-sum .btn { align-self: flex-start; }
  @media (max-width: 640px) { .ql-ph { grid-template-columns: 1fr; } }
  .kt-3 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-top: 4px; max-width: 480px; }
  .kt-3 > span { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 8px; padding: 4px 8px; background: var(--card); min-width: 0; }
  .kt-3 i { font-style: normal; font-size: 11px; color: var(--muted); line-height: 1.2; } .kt-3 b { font-size: 16px; overflow-wrap: anywhere; }
  .kt-3 .kl { border-color: #f2b8b5; background: #fff7f6; } .kt-3 .kl b { color: #b3261e; }
  .kt-3 .cuoi { border-width: 2px; border-color: #8a5a2b; background: #fdf3e6; } .kt-3 .cuoi.chua b { color: var(--muted); }
  .kt-kq { font-size: 13px; } .kt-kq.thieu, .kt-kq.thua { color: #b3261e; font-weight: 600; }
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

// giờ + ngày gọn: "16:05 16/12"
const gn = (t) => (t ? `${String(t).slice(11, 16)} ${dmy(String(t).slice(0, 10)).slice(0, 5)}`.trim() : '');
const kv = (k, v) => (v ? html`<div class="ivt-kv"><span>${k}</span><b>${v}</b></div>` : '');
const mm = (m, ...c) => html`<div class="ivt-m"><b>${m.ten}</b>${c}</div>`;

// ---- Khung QUẢN LÝ SOÁT ngay trong bước 3 (anh Tiến 17/12: "đưa hẳn giao diện quản lý soát vào đây") ----
// Theo quyền 2 anh chốt 16/12: quản lý chỉ bấm ✓ Đúng hoặc "Sai — tôi thấy là …" kèm ghi chú; kế toán xem 3 số và quyết số cuối.
// Gọi đúng các hàm máy chủ màn Soát ảnh đang dùng: app_nh_check · app_nh_uncheck · app_gh_recon_done.
let CAN = () => false;
const soatDuoc = (p) => !!(CAN('doi_soat') && p.goc && !p.goc.recon_at && p.goc.state !== 'dang_chuyen' && !p.cu);
function soatQL(p) {
  const d = p.goc; const L = d.lines || []; const doc = !!d.doc_no; const byId = new Map(L.map((l) => [l.id, l]));
  const nvOf = (l) => Number(l.qty_received ?? 0); const qOf = (l) => Number(l.qty_checked ?? l.qty_received ?? 0);
  const isEx = (l) => doc && l.qty_invoice == null;
  const isLech = (l) => doc && (isEx(l) ? nvOf(l) > 0 : nvOf(l) !== Number(l.qty_invoice));
  const S1 = L.filter(isLech); const S2 = L.filter((l) => !isLech(l));
  const photoOf = (l) => (d.photos || []).find((ph) => (ph.lines || []).includes(l.id));
  const sai = (l) => l.checked_at && l.qty_checked != null && Number(l.qty_checked) !== nvOf(l);
  const lech = (l) => { if (isEx(l)) return 'ngoài phiếu'; const inv = Number(l.qty_invoice); const nv = nvOf(l);
    return nv === inv ? 'khớp' : nv === 0 ? 'không nhận' : nv < inv ? `thiếu ${so(inv - nv)}` : `thừa ${so(nv - inv)}`; };
  const act = (l, big) => (l.checked_at
    ? html`<span class="pill ${sai(l) ? 'warn' : 'ok'}">${sai(l) ? `Sai — QL thấy ${so(l.qty_checked)}` : '✓ Đúng'}</span><button type="button" class="btn sm secondary ql-bo" data-l="${l.id}">Bỏ</button>`
    : html`<button type="button" class="btn sm ql-dung" data-l="${l.id}">✓ Đúng${big ? ' như NV' : ''}</button><button type="button" class="btn sm secondary ql-sai" data-l="${l.id}">Sai…</button>`);
  const thumb = (l) => { const ph = photoOf(l); return ph ? html`<a class="ql-th" target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${l.name}"></a>` : html`<span class="ql-th ql-noph">không có ảnh</span>`; };
  const ghi = (l) => html`${l.check_note ? html`<div class="st-meta">QL ghi: ${l.check_note}</div>` : ''}`;
  const photos = (d.photos || []).map((ph, i) => ({ ph, i, ls: (ph.lines || []).map((x) => byId.get(x)).filter((l) => l && !isLech(l)) })).filter((x) => x.ls.length);
  const noPh = S2.filter((l) => !photoOf(l));
  const nUn = L.filter((l) => !l.checked_at).length;
  const bu = doc ? L.filter((l) => !isEx(l) && qOf(l) < Number(l.qty_invoice)) : [];
  const bs = doc ? L.filter((l) => (isEx(l) ? qOf(l) > 0 : qOf(l) > Number(l.qty_invoice))) : [];
  const amt = (l) => `${l.name} ${so(isEx(l) ? qOf(l) : Math.abs(qOf(l) - Number(l.qty_invoice)))} ${l.unit || ''}`.trim();
  return html`<div class="ql-soat" data-id="${p.id}">
    <div class="st-meta">So ảnh với số nhân viên ghi. Đúng thì bấm <b>✓ Đúng</b>. Thấy khác thì bấm <b>Sai…</b> và ghi số mình thấy — kế toán sẽ xem cả 3 số (phiếu kho · nhân viên ghi · quản lý thấy) và quyết số cuối.</div>
    ${hdGiao(d)}
    ${S1.length ? html`<div class="ql-sec lech"><b>① Món lệch &amp; ngoài phiếu — xem trước (${S1.filter((l) => l.checked_at).length}/${S1.length})</b>
      ${S1.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}">${thumb(l)}<div class="ql-n"><b>${l.name}</b>
        <div class="ql-so"><span>Phiếu <b>${isEx(l) ? '—' : `${so(l.qty_invoice)} ${l.unit || ''}`}</b></span><span>NV ghi <b>${so(l.qty_received)} ${l.unit || ''}</b></span><span class="ivt-kl">${lech(l)}</span></div>${ghi(l)}</div>
        <span class="ql-a">${act(l, true)}</span></div>`)}</div>` : ''}
    ${S2.length ? html`<div class="ql-sec"><b>${S1.length ? '②' : '①'} Món khớp — theo từng ảnh (${S2.filter((l) => l.checked_at).length}/${S2.length})</b>
      ${photos.map(({ ph, i, ls }) => { const con = ls.filter((l) => !l.checked_at); return html`<div class="ql-ph"><a target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${i + 1}"></a>
        <div class="ql-phl"><div class="ql-phh"><b>Ảnh ${i + 1}</b><span class="st-meta">${ls.length} món · ${ph.by || ''}</span>${con.length ? html`<button type="button" class="btn sm ql-anh" data-ph="${ph.id}">✓ Đúng cả ảnh (${con.length} món)</button>` : ''}</div>
          ${ls.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}"><div class="ql-n">${l.name} <span class="st-meta">${doc ? `phiếu ${so(l.qty_invoice)} · ` : ''}NV ${so(l.qty_received)} ${l.unit || ''}</span>${ghi(l)}</div><span class="ql-a">${act(l, false)}</span></div>`)}</div></div>`; })}
      ${noPh.length ? html`<b>Món không có ảnh</b>${noPh.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}"><div class="ql-n">${l.name} <span class="st-meta">NV ${so(l.qty_received)} ${l.unit || ''}</span>${ghi(l)}</div><span class="ql-a">${act(l, true)}</span></div>`)}` : ''}</div>` : ''}
    <div class="ql-sec ql-sum"><b>${S1.length && S2.length ? '③' : S1.length || S2.length ? '②' : '①'} Xác nhận soát xong</b>
      ${nUn ? html`<span class="ivt-kl">Còn ${nUn} món chưa soát.</span>` : html`<span>Đã soát đủ ${L.length} món.</span>`}
      ${!d.has_doc ? html`<span class="ivt-kl">Chờ kế toán tải hoá đơn bù (tài xế không mang hoá đơn giao) — soát từng món được, chưa xác nhận xong được.</span>` : ''}
      ${doc ? html`${bu.length ? html`<span>→ Hàng thiếu chờ kho mang sang: ${bu.map(amt).join(', ')}</span>` : ''}${bs.length ? html`<span>→ Hàng thừa — kho làm thêm phiếu IVT: ${bs.map(amt).join(', ')}</span>` : ''}`
        : html`<span>Chưa có phiếu IVT — món lệch sẽ tính khi kế toán ghép phiếu.</span>`}
      <button type="button" class="btn ql-xong" ${nUn || !d.has_doc ? 'disabled' : ''}>Xác nhận soát xong</button></div>
  </div>`;
}

// Bước 4 — kế toán thấy 3 số (anh Tiến 17/12/2026): phiếu kho · nhân viên ghi · quản lý thấy → kế toán chọn số cuối.
//  Số cuối = kt_qty (kế toán chọn) ?? qty_checked (quản lý) ?? qty_received (nhân viên). Chọn đúng số đang có → app_gh_kt_check (máy chủ đã có);
//  chọn số khác → app_ivt_kt_chon (ĐỢT 2 — máy chủ thật chưa có hàm này, trang mẫu giả lập; cần tệp SQL mới trước khi lên web).
const ktDuoc = (p) => !!(CAN('ke_toan') && p.goc && p.goc.recon_at && p.goc.doc_no && !p.goc.kt_at && !p.goc.split_from && !p.cu);
const ktSo = {
  nv: (l) => Number(l.qty_received ?? 0),
  ql: (l) => (l.checked_at && l.qty_checked != null ? Number(l.qty_checked) : null),
  cuoi: (l) => Number(l.kt_qty ?? l.qty_checked ?? l.qty_received ?? 0),
  inv: (l) => (l.qty_invoice == null ? null : Number(l.qty_invoice)),
};
// món kế toán phải quyết: lệch phiếu kho, ngoài phiếu, hoặc quản lý thấy khác nhân viên
const ktQuyet = (l) => { const i = ktSo.inv(l); const n = ktSo.nv(l); const q = ktSo.ql(l);
  return (i == null ? n > 0 || (q ?? 0) > 0 : n !== i) || (q != null && q !== n); };
const ktTheo = (l) => { const c = ktSo.cuoi(l); const n = ktSo.nv(l); const q = ktSo.ql(l); const i = ktSo.inv(l);
  if (q != null && q !== n) return c === q ? 'theo quản lý' : c === n ? 'theo nhân viên' : i != null && c === i ? 'theo phiếu kho' : 'kế toán sửa';
  return c === n ? '' : i != null && c === i ? 'theo phiếu kho' : 'kế toán sửa'; };
const ktKq = (l, c) => { const i = ktSo.inv(l); const u = l.unit || '';
  if (i == null) return c > 0 ? { k: 'thua', t: `ngoài phiếu ${so(c)} ${u} → kho làm thêm phiếu IVT` } : { k: '', t: 'không nhận' };
  return c < i ? { k: 'thieu', t: `thiếu ${so(i - c)} ${u} → kho mang sang sau` } : c > i ? { k: 'thua', t: `thừa ${so(c - i)} ${u} → kho làm thêm phiếu IVT` } : { k: '', t: 'đủ như phiếu kho' }; };
function hdGiao(d) {
  return html`<div class="ql-sec"><b>Hoá đơn giao</b>${d.deliv_path ? html`<a class="ql-hd" target="_blank" rel="noopener"><img data-path="${d.deliv_path}" alt="Ảnh hoá đơn giao"></a>`
    : html`<span>Tài xế không mang hoá đơn giao${d.deliv_note ? ` — ${d.deliv_note}` : ''}.</span>`}${d.bu_path ? html`<a class="btn sm secondary" target="_blank" rel="noopener" data-path="${d.bu_path}">Hoá đơn bù kế toán tải: ${d.bu_name || 'tệp'}</a>` : ''}</div>`;
}
function soatKT(p, sua) {
  const d = p.goc; const L = d.lines || []; const byId = new Map(L.map((l) => [l.id, l]));
  const photoOf = (l) => (d.photos || []).find((ph) => (ph.lines || []).includes(l.id));
  const need = (l) => l.qty_invoice != null || ktSo.cuoi(l) > 0 || ktSo.nv(l) > 0;
  const S1 = L.filter((l) => need(l) && ktQuyet(l)); const S2 = L.filter((l) => need(l) && !ktQuyet(l));
  const u = (l) => (l.unit ? ' ' + l.unit : '');
  const ba = (l) => { const i = ktSo.inv(l); const n = ktSo.nv(l); const q = ktSo.ql(l); const xong = !!l.kt_checked_at;
    return html`<div class="kt-3"><span><i>Phiếu kho</i> <b>${i == null ? '—' : so(i)}</b></span><span class="${i == null || n !== i ? 'kl' : ''}"><i>Nhân viên ghi</i> <b>${so(n)}</b></span>
      <span class="${q != null && q !== n ? 'kl' : ''}"><i>Quản lý thấy</i> <b>${q == null ? '—' : so(q)}</b></span><span class="cuoi ${xong ? '' : 'chua'}"><i>Số cuối${xong && ktTheo(l) ? ' · ' + ktTheo(l) : ''}</i> <b>${xong ? so(ktSo.cuoi(l)) : '?'}</b></span></div>`; };
  const ghi = (l) => html`${l.check_note ? html`<div class="st-meta">Quản lý ghi: ${l.check_note}</div>` : ''}${l.kt_note ? html`<div class="st-meta">Kế toán ghi: ${l.kt_note}</div>` : ''}`;
  const kq = (l) => { if (!l.kt_checked_at) return ''; const r = ktKq(l, ktSo.cuoi(l)); return html`<div class="kt-kq ${r.k}">→ ${r.t}</div>`; };
  const act = (l, gon) => { if (!sua) return html`<span class="pill ${l.kt_checked_at ? 'ok' : 'mute'}">${l.kt_checked_at ? 'Đã soát' + (gn(l.kt_checked_at) ? ' · ' + gn(l.kt_checked_at) : '') : 'Chưa soát'}</span>`;
    if (l.kt_checked_at) return html`<span class="pill ok">✓ Số cuối ${so(ktSo.cuoi(l))}${u(l)}</span><button type="button" class="btn sm secondary kt-bo" data-l="${l.id}">Bỏ</button>`;
    const n = ktSo.nv(l); const q = ktSo.ql(l);
    return q != null && q !== n
      ? html`<button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${n}">Theo nhân viên (${so(n)})</button><button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${q}">Theo quản lý (${so(q)})</button><button type="button" class="btn sm secondary kt-khac" data-l="${l.id}">Số khác…</button>`
      : html`<button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${ktSo.cuoi(l)}">✓ Đúng${gon ? '' : ` (${so(ktSo.cuoi(l))})`}</button><button type="button" class="btn sm secondary kt-khac" data-l="${l.id}">Số khác…</button>`; };
  const thumb = (l) => { const ph = photoOf(l); return ph ? html`<a class="ql-th" target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${l.name}"></a>` : html`<span class="ql-th ql-noph">không có ảnh</span>`; };
  const photos = (d.photos || []).map((ph, i) => ({ ph, i, ls: (ph.lines || []).map((x) => byId.get(x)).filter((l) => l && S2.includes(l)) })).filter((x) => x.ls.length);
  const inPh = new Set(photos.flatMap((x) => x.ls.map((l) => l.id))); const noPh = S2.filter((l) => !inPh.has(l.id));
  const nUn = L.filter((l) => need(l) && !l.kt_checked_at).length;
  const xong = L.filter((l) => need(l) && l.kt_checked_at);
  const th = xong.filter((l) => ktKq(l, ktSo.cuoi(l)).k === 'thieu'); const tu = xong.filter((l) => ktKq(l, ktSo.cuoi(l)).k === 'thua');
  const amt = (l) => { const i = ktSo.inv(l); const c = ktSo.cuoi(l); return `${l.name} ${so(i == null ? c : Math.abs(c - i))}${u(l)}`; };
  const nnb = p.nnb || 'NNB';
  return html`<div class="kt-soat" data-id="${p.id}">
    <div class="st-meta">Mỗi món có 3 số: <b>phiếu kho</b> · <b>nhân viên ghi</b> · <b>quản lý thấy</b>. ${sua ? html`Kế toán xem ảnh rồi chọn <b>số cuối</b> — số cuối quyết định hàng thiếu (kho mang sang) và hàng thừa (kho làm thêm phiếu IVT).` : 'Kế toán xem ảnh rồi chọn số cuối.'}</div>
    ${sua ? hdGiao(d) : ''}
    ${S1.length ? html`<div class="ql-sec lech"><b>① Món cần kế toán quyết (${S1.filter((l) => l.kt_checked_at).length}/${S1.length})</b>
      <span class="st-meta">Lệch với phiếu kho, ngoài phiếu, hoặc quản lý thấy khác nhân viên.</span>
      ${S1.map((l) => html`<div class="ql-l ${l.kt_checked_at && sua ? 'done' : ''}" data-ten="${l.name}">${thumb(l)}<div class="ql-n"><b>${l.name}</b>${u(l) ? html` <span class="st-meta">(${l.unit})</span>` : ''}${ba(l)}${ghi(l)}${kq(l)}</div><span class="ql-a">${act(l)}</span></div>`)}</div>` : ''}
    ${S2.length ? html`<div class="ql-sec"><b>${S1.length ? '②' : '①'} Món khớp cả 3 số (${S2.filter((l) => l.kt_checked_at).length}/${S2.length})</b>
      ${photos.map(({ ph, i, ls }) => { const con = ls.filter((l) => !l.kt_checked_at); return html`<div class="ql-ph"><a target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${i + 1}"></a>
        <div class="ql-phl"><div class="ql-phh"><b>Ảnh ${i + 1}</b><span class="st-meta">${ls.length} món</span>${sua && con.length ? html`<button type="button" class="btn sm kt-anh" data-ph="${ph.id}">✓ Khớp cả ảnh (${con.length} món)</button>` : ''}</div>
          ${ls.map((l) => html`<div class="ql-l ${l.kt_checked_at && sua ? 'done' : ''}" data-ten="${l.name}"><div class="ql-n">${l.name} <span class="st-meta">phiếu ${so(l.qty_invoice)} · NV ${so(ktSo.nv(l))} · QL ${ktSo.ql(l) == null ? '—' : so(ktSo.ql(l))}${u(l)}</span>${ghi(l)}</div><span class="ql-a">${act(l, true)}</span></div>`)}</div></div>`; })}
      ${noPh.length ? html`<b>Món không có ảnh</b>${noPh.map((l) => html`<div class="ql-l ${l.kt_checked_at && sua ? 'done' : ''}" data-ten="${l.name}"><div class="ql-n">${l.name} <span class="st-meta">phiếu ${so(l.qty_invoice)} · NV ${so(ktSo.nv(l))} · QL ${ktSo.ql(l) == null ? '—' : so(ktSo.ql(l))}${u(l)}</span>${ghi(l)}</div><span class="ql-a">${act(l, true)}</span></div>`)}` : ''}</div>` : ''}
    <div class="ql-sec ql-sum kt-sum"><b>${S1.length && S2.length ? '③' : '②'} ${sua ? 'Kế toán soát xong' : 'Kết quả theo số cuối'}</b>
      ${nUn ? html`<span class="ivt-kl">Còn ${nUn} món chưa chọn số cuối.</span>` : html`<span>Đã chọn số cuối đủ ${xong.length} món.</span>`}
      ${th.length ? html`<span>→ Hàng thiếu, kho mang sang sau: ${th.map(amt).join(', ')}</span>` : ''}
      ${tu.length ? html`<span>→ Hàng thừa, kho làm thêm phiếu IVT: ${tu.map(amt).join(', ')}</span>` : ''}
      ${sua ? html`<span class="st-meta">${th.length ? `Sau khi soát xong: IVT CHƯA bấm Nhập kho phiếu ${nnb} — chờ kho mang đủ hàng thiếu.` : `Sau khi soát xong: sang IVT bấm Nhập kho phiếu ${nnb}.`}</span>
        <button type="button" class="btn kt-xong" ${nUn ? 'disabled' : ''}>Kế toán soát xong</button>` : ''}</div>
  </div>`;
}

async function soatBam(e) {
  const b = e.target.closest('.ql-dung, .ql-sai, .ql-bo, .ql-anh, .ql-xong, .kt-chon, .kt-khac, .kt-bo, .kt-anh, .kt-xong'); if (!b || b.disabled) return;
  const box = b.closest('.ql-soat, .kt-soat'); const p = PS.get(Number(box.dataset.id)); if (!p) return;
  if (box.classList.contains('kt-soat')) return ktBam(b, box, p);
  const d = p.goc; const byId = new Map((d.lines || []).map((l) => [l.id, l]));
  const ve = () => { const n = document.createElement('div'); n.innerHTML = str(soatQL(p)); const m = n.firstElementChild; box.replaceWith(m); signLinks(m); };
  const dat = (l, q, note) => { l.qty_checked = q; l.checked_at = new Date().toISOString(); l.check_note = note || null; };
  const chay = async (fn) => { b.disabled = true; try { await fn(); } catch (er) { showSaved(er.message, true); b.disabled = false; } };
  if (b.classList.contains('ql-dung')) return chay(async () => { const l = byId.get(Number(b.dataset.l)); const r = await rpc('app_nh_check', { p_line: l.id, p_qty: null, p_note: null }); dat(l, r && r.qty != null ? r.qty : l.qty_received); ve(); });
  if (b.classList.contains('ql-bo')) return chay(async () => { const l = byId.get(Number(b.dataset.l)); await rpc('app_nh_uncheck', { p_line: l.id }); l.checked_at = null; l.qty_checked = null; l.check_note = null; ve(); });
  if (b.classList.contains('ql-anh')) return chay(async () => { const ph = (d.photos || []).find((x) => x.id === Number(b.dataset.ph));
    for (const lid of (ph.lines || [])) { const l = byId.get(lid); if (l && !l.checked_at && (l.qty_invoice == null ? 0 : Number(l.qty_invoice)) === Number(l.qty_received ?? 0)) { const r = await rpc('app_nh_check', { p_line: lid, p_qty: null, p_note: null }); dat(l, r && r.qty != null ? r.qty : l.qty_received); } }
    showSaved('Đã soát cả ảnh'); ve(); });
  if (b.classList.contains('ql-xong')) return chay(async () => { const r = await rpc('app_gh_recon_done', { p_id: d.id }) || {};
    flash(`Đã xác nhận soát xong ${d.doc_no || ''}${r.bu ? ` — ${r.bu} món chờ kho mang sang` : ''}${r.tach ? ` — ${r.tach} món thừa chờ kho làm phiếu IVT` : ''}.`);
    moLai(p); });
  const l = byId.get(Number(b.dataset.l)); const nv = Number(l.qty_received ?? 0);
  const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">Sai số — quản lý thấy khác</h2>
    <div><b>${l.name}</b> · ${l.qty_invoice == null ? 'ngoài phiếu' : `phiếu ${so(l.qty_invoice)}`} · nhân viên ghi ${so(nv)} ${l.unit || ''}</div>
    <label class="field"><span>Tôi thấy là</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
    <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: ảnh chỉ thấy 10 hộp"></label>
    <div class="st-meta">Kế toán sẽ thấy cả 3 số và quyết số cuối.</div><div class="ql-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
  const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  f.addEventListener('submit', async (ev) => { ev.preventDefault(); const qv = numOf(f.q.value); const nt = f.nt.value.trim();
    if (qv === null || qv < 0) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi số mình thấy.</div>`); return; }
    if (!nt) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao thấy khác.</div>`); return; }
    try { const r = await rpc('app_nh_check', { p_line: l.id, p_qty: qv, p_note: nt }); dat(l, r && r.qty != null ? r.qty : qv, nt); dl.close(); ve(); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}
const moLai = (p) => { const h = location.hash.replace(/([?&])mo=\d*&?/, '$1').replace(/[?&]$/, ''); const moi = h + (h.includes('?') ? '&' : '?') + 'mo=' + p.id; if (location.hash === moi) rerender(); else location.hash = moi; };
async function ktBam(b, box, p) {
  const d = p.goc; const byId = new Map((d.lines || []).map((l) => [l.id, l]));
  const ve = () => { const n = document.createElement('div'); n.innerHTML = str(soatKT(p, true)); const m = n.firstElementChild; box.replaceWith(m); signLinks(m); };
  const chay = async (fn) => { b.disabled = true; try { await fn(); } catch (er) { showSaved(er.message, true); b.disabled = false; } };
  // chọn đúng số đang có (quản lý / nhân viên) → app_gh_kt_check; số khác → app_ivt_kt_chon (đợt 2)
  const chon = async (l, q, note) => { const cur = Number(l.qty_checked ?? l.qty_received ?? 0);
    if (q === cur && !note) { await rpc('app_gh_kt_check', { p_line: l.id }); l.kt_qty = null; l.kt_note = null; }
    else { const r = await rpc('app_ivt_kt_chon', { p_line: l.id, p_qty: q, p_note: note || null }); l.kt_qty = r && r.qty != null ? r.qty : q; l.kt_note = note || null; }
    l.kt_checked_at = new Date().toISOString(); };
  if (b.classList.contains('kt-chon')) return chay(async () => { await chon(byId.get(Number(b.dataset.l)), Number(b.dataset.q)); ve(); });
  if (b.classList.contains('kt-bo')) return chay(async () => { const l = byId.get(Number(b.dataset.l)); await rpc('app_gh_kt_uncheck', { p_line: l.id }); l.kt_checked_at = null; l.kt_qty = null; l.kt_note = null; ve(); });
  if (b.classList.contains('kt-anh')) return chay(async () => { const ph = (d.photos || []).find((x) => x.id === Number(b.dataset.ph));
    for (const lid of (ph.lines || [])) { const l = byId.get(lid); if (l && !l.kt_checked_at && !ktQuyet(l)) { await rpc('app_gh_kt_check', { p_line: lid }); l.kt_checked_at = new Date().toISOString(); } }
    showSaved('Đã soát cả ảnh'); ve(); });
  if (b.classList.contains('kt-xong')) return chay(async () => { await rpc('app_gh_kt_done', { p_id: d.id });
    flash(`Kế toán đã soát xong ${d.doc_no || ''}.`); moLai(p); });
  const l = byId.get(Number(b.dataset.l)); const q = ktSo.ql(l);
  const dl = dialog(html`<form class="stack" style="gap:10px;width:min(440px, calc(100vw - 56px))"><h2 style="margin:0">Kế toán chọn số cuối</h2>
    <div><b>${l.name}</b>${l.unit ? ` (${l.unit})` : ''}</div>
    <div class="kt-3"><span><i>Phiếu kho</i> <b>${l.qty_invoice == null ? '—' : so(l.qty_invoice)}</b></span><span><i>Nhân viên ghi</i> <b>${so(ktSo.nv(l))}</b></span><span><i>Quản lý thấy</i> <b>${q == null ? '—' : so(q)}</b></span></div>
    ${l.check_note ? html`<div class="st-meta">Quản lý ghi: ${l.check_note}</div>` : ''}
    <label class="field"><span>Số cuối</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
    <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: ảnh 3 thấy đủ 12 hộp"></label>
    <div class="ql-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
  const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  f.addEventListener('submit', async (ev) => { ev.preventDefault(); const qv = numOf(f.q.value); const nt = f.nt.value.trim();
    if (qv === null || qv < 0) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi số cuối.</div>`); return; }
    if (!nt) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao chọn số này.</div>`); return; }
    try { await chon(l, qv, nt); dl.close(); ve(); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}
const PS = new Map();

// Thông tin của MỘT bước (bấm vào vòng tròn bước nào thì hiện khung bước đó)
function khung(p, k) {
  const c = p.ct || {}; const r = p.ivt;
  if (k === 'phieu') return html`
    ${kv('Loại phiếu', !p.xnb ? 'Giao trước — chưa có phiếu IVT' : p.ghep ? 'Giao trước — đã ghép phiếu IVT' : r && r.po ? 'Giao theo phiếu đặt hàng' : 'Kho xuất thẳng')}
    ${kv('Phiếu đặt hàng', r && r.po)}${kv('Phiếu xuất của kho', p.xnb)}${kv('Phiếu nhập của quán (IVT)', p.xnb ? p.nnb : '')}${kv('Kho xuất trên IVT ngày', r && r.xuat ? dmy(r.xuat) : '')}
    ${kv('Quản lý tạo phiếu giao trên web', c.khAi ? `${c.khAi} · ${gn(c.khLuc)}` : '')}${kv('Ghi chú phiếu giao', c.khGhi)}
    ${kv(p.ghep ? 'Kế toán ghép phiếu IVT lúc' : 'Kế toán tải phiếu kho lên web', p.ghep ? gn(c.ghepLuc || p.ghep) || dmy(p.ghep) : c.taoAi && !c.khAi ? `${c.taoAi} · ${gn(c.taoLuc)}` : '')}
    ${kv('Tiền phiếu', p.tien == null ? '' : vnd(p.tien))}${kv('Số món', p.mon.length ? String(p.mon.length) : '')}
    ${p.mon.map((m) => mm(m, html`<span>${m.ivt == null ? 'ngoài phiếu' : `${so(m.ivt)} ${m.dv}`}</span>${m.gia != null ? html`<span>× ${vnd(m.gia)}</span><span>= ${vnd(m.tienMon ?? 0)}</span>` : ''}`))}`;
  if (k === 'nhan') return html`
    ${p.ngoaiWeb ? html`<div class="st-meta">Web chưa có phiếu này nên chưa nhận được.</div>` : !c.nhanLuc && !p.cu ? html`<div class="st-meta">Chưa ai nhận hàng.</div>` : ''}
    ${(() => { if (!c.nhanLuc) return '';
      const s1 = (m) => m.kt ?? m.ql ?? m.nv ?? 0;   // số cuối: kế toán chốt → quản lý thấy → nhân viên ghi
      const doi = (m) => (m.kt != null && m.kt !== (m.nv ?? 0) ? html`<span>→ kế toán chốt ${so(m.kt)}</span>` : m.ql != null && m.ql !== (m.nv ?? 0) ? html`<span>→ quản lý thấy ${so(m.ql)}</span>` : '');
      const th = p.mon.filter((m) => m.ivt != null && s1(m) < m.ivt); const tu = p.mon.filter((m) => (m.ivt != null && s1(m) > m.ivt) || (m.ivt == null && p.xnb && s1(m) > 0));
      const xong = th.length && !c.thieuCho && c.qlLuc;
      return html`${th.length ? html`<div class="ivt-hop ${xong ? 'xong' : 'thieu'}" data-hop="thieu"><b>Giao thiếu ${th.length} món</b> <span class="pill ${xong ? 'ok' : 'off'}">${xong ? 'Đã xử lý xong' : c.thieuCho ? `Còn chờ kho mang sang ${c.thieuCho} món` : 'Chờ quản lý soát'}</span>
          ${th.map((m) => html`<div class="ivt-hd"><b>${m.ten}</b><span>phiếu ${so(m.ivt)}</span><span>nhận ${so(m.nv ?? 0)}</span>${doi(m)}<span class="ivt-kl">thiếu ${so(m.ivt - s1(m))} ${m.dv}</span></div>`)}
          <div class="st-meta">${xong ? `Kho đã giao bù hoặc đã chốt bỏ (${c.buXong} món đã xử lý ở mục Kiểm soát).` : 'Kho giữ phiếu và mang phần thiếu sang sau; IVT chờ đủ mới bấm Nhập kho.'}</div></div>` : ''}
        ${tu.length ? html`<div class="ivt-hop thua" data-hop="thua"><b>Giao thừa ${tu.length} món</b> <span class="pill warn">${c.tachSang ? `Đã tách sang ${c.tachSang}` : 'Chờ kho làm thêm phiếu IVT'}</span>
          ${tu.map((m) => html`<div class="ivt-hd"><b>${m.ten}</b><span>${m.ivt == null ? 'không có trên phiếu' : `phiếu ${so(m.ivt)}`}</span><span>nhận ${so(m.nv)}</span>${doi(m)}<span class="ivt-kl">thừa ${so(s1(m) - (m.ivt || 0))} ${m.dv}</span></div>`)}
          <div class="st-meta">Hàng thừa: kho làm thêm một phiếu IVT riêng cho phần này.</div></div>` : ''}`; })()}
    ${kv('Người nhận', c.nhanAi)}${kv('Nhận lúc', gn(c.nhanLuc))}${kv('Ghi chú lúc nhận', c.nhanGhi)}
    ${kv('Ảnh nhận hàng', c.anh && c.anh.length ? `${c.anh.length} ảnh · ${[...new Set(c.anh.map((a) => a.ai).filter(Boolean))].join(', ')} · ${gn(c.anh[0].luc)}` : '')}
    ${c.anh && c.anh.some((a) => a.path) ? html`<div class="ivt-anhs">${c.anh.filter((a) => a.path).map((a, i) => html`<a class="ivt-anh" target="_blank" rel="noopener" title="Bấm để xem ảnh to"><img data-path="${a.path}" alt="Ảnh nhận hàng ${i + 1}" loading="lazy">${a.mon.length ? a.mon.map((m) => html`<span class="ivt-am"><b>${m.ten}</b> — nhận <b class="${m.ivt != null && m.nv !== m.ivt ? 'ivt-kl' : ''}">${so(m.nv)}</b>${m.ivt != null ? ` / phiếu ${so(m.ivt)}` : ' (ngoài phiếu)'}${m.dv ? ' ' + m.dv : ''}</span>`) : html`<span>Ảnh ${i + 1}</span>`}<span class="st-meta">${a.ai} · ${gn(a.luc)}</span></a>`)}</div>` : ''}
    ${kv('Hoá đơn giao kèm theo', c.nhanLuc ? (c.coHdGiao ? 'Có ảnh hoá đơn' : 'Không có') : '')}
    ${p.thua.map((u) => html`<div class="alert warn" style="margin:0">Hàng thừa: ${u.ten || 'món ngoài phiếu'} (${so(u.sl)}) — ${u.coPhieu ? 'kho đã làm phiếu riêng' : 'chờ kho làm thêm phiếu IVT'}</div>`)}
    ${[...p.mon].sort((a, b) => (a.ivt != null && (a.nv ?? 0) === a.ivt) - (b.ivt != null && (b.nv ?? 0) === b.ivt)).map((m) => mm(m, html`<span>Phiếu ${so(m.ivt)}${m.dv ? ' ' + m.dv : ''}</span><span>Nhận ${so(m.nv)}</span><span class="pill ${m.coAnh ? 'ok' : (m.nv ?? 0) > 0 ? 'off' : 'mute'}">${m.coAnh ? `${m.soAnh} ảnh` : (m.nv ?? 0) > 0 ? 'Chưa có ảnh' : 'Không nhận'}</span>${(() => { const n = m.nv ?? 0; const [k, t] = m.ivt == null ? ['off', 'Ngoài phiếu'] : n < m.ivt ? ['off', `Thiếu ${so(m.ivt - n)}`] : n > m.ivt ? ['off', `Thừa ${so(n - m.ivt)}`] : ['ok', 'Khớp']; return html`<span class="pill ${k}">${t}</span>`; })()}`))}`;
  if (k === 'ql' && soatDuoc(p)) return soatQL(p);
  if (k === 'ql') return html`
    ${!c.qlLuc && !p.cu ? html`<div class="st-meta">Quản lý chưa bấm Xác nhận xong.${p.mon.some((m) => m.qlLuc) ? ` Đã soát ${p.mon.filter((m) => m.qlLuc).length}/${p.mon.length} món.` : ''}</div>` : ''}
    ${kv('Quản lý soát', c.qlAi)}${kv('Xác nhận xong lúc', gn(c.qlLuc))}${kv('Số món quản lý thấy khác nhân viên', c.qlLuc ? String(p.mon.filter((m) => m.ql != null && m.ql !== m.nv).length) : '')}
    ${p.mon.map((m) => mm(m, html`<span>NV ghi ${so(m.nv)}</span><span>QL chốt ${so(m.ql)}</span>${m.qlGhi ? html`<span>“${m.qlGhi}”</span>` : ''}<span class="pill ${m.qlLuc ? (m.ql !== m.nv ? 'warn' : 'ok') : 'mute'}">${m.qlLuc ? (m.ql !== m.nv ? 'Sửa số' : 'Đúng') + ' · ' + gn(m.qlLuc) : 'Chưa soát'}</span>`))}`;
  if (k === 'kt') return p.goc && p.goc.doc_no && !p.ngoaiWeb ? html`
    ${kv('Kế toán soát', c.ktAi)}${kv('Soát xong lúc', gn(c.ktLuc))}
    ${!p.goc.recon_at ? html`<div class="st-meta">Quản lý chưa soát xong — kế toán soát sau. Số dưới đây là số hiện tại.</div>` : !c.ktLuc && !ktDuoc(p) ? html`<div class="st-meta">Kế toán chưa soát xong.</div>` : ''}
    ${soatKT(p, ktDuoc(p))}` : html`
    ${!c.ktLuc && !p.cu ? html`<div class="st-meta">${!p.xnb ? 'Chưa có phiếu IVT để ghép và soát.' : 'Kế toán chưa soát xong.'}${p.mon.some((m) => m.ktLuc) ? ` Đã soát ${p.mon.filter((m) => m.ktLuc).length}/${p.mon.length} món.` : ''}</div>` : ''}
    ${kv('Kế toán soát', c.ktAi)}${kv('Soát xong lúc', gn(c.ktLuc))}
    ${p.mon.map((m) => mm(m, html`<span>Phiếu ${so(m.ivt)}</span><span>Chốt ${so(m.kt ?? m.ql ?? m.nv)}</span><span class="pill ${m.ktLuc ? 'ok' : 'mute'}">${m.ktLuc ? 'Đã soát · ' + gn(m.ktLuc) : 'Chưa soát'}</span>`))}`;
  if (k === 'ivt') return html`
    ${!r ? html`<div class="st-meta">${p.o.ivt.chu}.</div>` : ''}
    ${kv('Phiếu nhập trên IVT', r ? p.nnb : '')}${kv('Trạng thái trên IVT', r ? { cho: 'Chờ nhập', xong: 'Hoàn thành', huy: 'Đã huỷ' }[r.tt] : '')}${kv('Kho xuất ngày', r && r.xuat ? dmy(r.xuat) : '')}${kv('Quán bấm Nhập kho ngày', r && r.nhap ? dmy(r.nhap) : '')}
    ${kv('Tiền trên IVT', r && r.tien != null ? vnd(r.tien) : '')}${kv('Tiền trên web', r && p.tien != null ? vnd(p.tien) : '')}
    ${p.lech ? html`<div class="alert warn" style="margin:0">${p.lech}</div>` : r ? html`<div class="st-meta">Web và IVT khớp phiếu, khớp tiền.</div>` : ''}`;
  return html`
    ${kv('Tình trạng', p.o.tra.chu)}${kv('Tiền phải trả kho', p.tien == null ? '' : vnd(p.tien))}${kv('Chưa trả được vì', p.daTra ? '' : p.ivt && p.ivt.tt !== 'xong' ? `IVT chưa Hoàn thành${dongCon(p).some((x) => x.k === 'thieu' && x.cho) ? ' — chờ kho mang đủ hàng thiếu rồi mới bấm Nhập kho' : ''}` : c.lyDo)}
    ${p.traDuoc ? html`<div class="st-meta">Theo luật hiện tại của thẻ Thanh toán kho, phiếu này đã tích trả được.</div>` : ''}`;
}

function dong(p, can, mo) {
  const [href, chu] = viec(p, can); const vuong = !p.daTra && !p.traDuoc;
  const ten = p.xnb ? `${p.xnb}${p.nnb ? ' · ' + p.nnb : ''}` : 'Chưa có phiếu IVT';
  return html`<details class="ivt-row" data-id="${p.id}" data-cs="${p.cs}" ${mo ? 'open' : ''}>
    <summary>
      <span class="ivt-l1"><b>${p.ngay ? dmy(p.ngay).slice(0, 5) : '—'}</b><span class="ivt-cs">${p.cs || '—'}</span><span class="ivt-so">${ten}</span>${p.ghep || !p.xnb ? html`<span class="pill warn ivt-gt">Giao trước</span>` : ''}${p.cu ? html`<span class="pill mute">Phiếu cũ, nhập bù</span>` : ''}<span class="ivt-tien">${p.tien == null ? '—' : vnd(p.tien)}</span></span>
      <span class="st-meta">${p.ngoaiWeb ? 'IVT: ' : ''}${p.ivt ? `Kho xuất ${dmy(p.ivt.xuat).slice(0, 5)}${p.ivt.nhap ? ' · quán nhập kho IVT ' + dmy(p.ivt.nhap).slice(0, 5) : ' · IVT chưa nhập kho'} · ` : ''}Nhận trên web: ${p.ngoaiWeb ? 'chưa có phiếu' : p.nhan.length ? p.nhan.map((n) => `${n.ai} · ${n.luc.slice(11, 16)} ${dmy(n.luc.slice(0, 10)).slice(0, 5)}`).join(' · ') : p.cu ? 'hàng nhận trước khi dùng web' : 'chưa ai nhận'}</span>
      ${(() => { const { buoc, dang } = buocCua(p); return html`<span class="ivt-bs" data-dang="${dang + 1}" data-mac="${buoc[Math.min(dang, 5)].k}">${buoc.map((b, i) => html`<span class="ivt-b ${i < dang ? 'xong' + (b.kieu !== 'ok' ? ' canh' : '') : i === dang ? 'dang' + (b.kieu === 'off' ? ' do' : '') : 'sau'}" data-b="${b.k}"><span class="ivt-tr" title="Bấm để xem thông tin bước này">${i < dang ? '✓' : i + 1}</span><span class="ivt-bt">${b.ten}</span><span class="ivt-bc">${b.chu}</span></span>`)}</span>`; })()}
      ${p.lech ? html`<span class="ivt-lech">Lệch với IVT: ${p.lech}</span>` : ''}
      ${p.cho ? html`<span class="${vuong || (p.ivt && p.ivt.tt === 'cho') ? 'ivt-cho' : 'ivt-ghi'}">${(() => { const d = buocCua(p).dang; return d < 6 ? `Đang ở bước ${d + 1}. ` : ''; })()}Đang chờ <b>${p.cho.ai}</b>: ${p.cho.viec}</span>` : ''}
    </summary>
    <div class="ivt-ct">
      ${buocCua(p).buoc.map((b, i) => html`<div class="ivt-p" data-p="${b.k}" hidden><div class="ivt-pt">Bước ${i + 1} — ${b.ten}: <span class="pill ${b.kieu}">${b.chu}</span></div>${khung(p, b.k)}</div>`)}
      <div class="ivt-viecs"><a class="btn sm ivt-viec" href="${href}">${chu}</a>${p.o.tra.kieu !== 'mute' || p.traDuoc ? html`<a class="btn sm secondary" href="${qs(HH, { tab: 'tt', thang: p.ngay.slice(0, 7) })}">Sang Thanh toán kho ›</a>` : ''}</div>
    </div></details>${dongCon(p).map((x) => con(p, x))}`;
}
// Dòng con dưới phiếu: Hàng thiếu / Hàng thừa — mỗi dòng có bước riêng (anh Tiến 17/12)
function con(p, x) {
  const xong = x.dang >= x.buoc.length;
  return html`<div class="ivt-con ${xong ? 'xong' : x.k}" data-con="${x.k}" data-of="${p.id}">
    <div class="ivt-c1"><span class="ivt-cmu" aria-hidden="true">↳</span><b>${x.ten}</b><span>${x.mon.map((m) => `${m.ten} ${so(m.so)} ${m.dv}${m.ngoai ? ' (ngoài phiếu)' : ''}`.trim()).join(', ')}</span>
      <span class="st-meta">· ${x.nguon}</span><span class="pill ${xong ? 'ok' : 'warn'}">${xong ? 'Đã xong' : `Bước ${x.dang + 1}/${x.buoc.length}`}</span></div>
    <div class="ivt-cbs">${x.buoc.map((b, i) => html`${i ? html`<span class="ivt-cmt" aria-hidden="true">→</span>` : ''}<span class="ivt-cb ${b.xong ? 'xong' : i === x.dang ? 'dang' : 'sau'}"><span class="ivt-ctr">${b.xong ? '✓' : i + 1}</span>${b.ten}</span>`)}</div>
    ${x.cho ? html`<div class="ivt-ccho">Đang chờ <b>${x.cho.ai}</b>: ${x.cho.viec}</div>` : ''}
  </div>`;
}

export async function render({ params, can }) {
  CAN = can; PS.clear();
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
    mount() {
      [...P, ...cu].forEach((x) => PS.set(x.id, x));
      $('#ivt-page')?.addEventListener('click', soatBam);
      $('#ivt-thang')?.addEventListener('change', (e) => { location.hash = q({ thang: e.target.value, mo: '' }); });
      // bấm vào bước nào thì mở dòng và hiện thông tin của bước đó; bấm chỗ khác trên dòng thì hiện bước đang đứng
      const chon = (row, k) => { const pn = row.querySelector(`.ivt-p[data-p="${k}"]`); if ((k === 'nhan' || k === 'ql' || k === 'kt') && pn && !pn.dataset.ky) { pn.dataset.ky = '1'; row.dataset.anh = '1'; signLinks(pn); } row.dataset.p = k; row.querySelectorAll('.ivt-p').forEach((x) => { x.hidden = x.dataset.p !== k; }); row.querySelectorAll('.ivt-b').forEach((x) => x.classList.toggle('chon', x.dataset.b === k)); };
      document.querySelectorAll('#ivt-page .ivt-row').forEach((row) => {
        const mac = row.querySelector('.ivt-bs')?.dataset.mac || 'phieu';
        if (row.open) chon(row, mac);
        row.querySelector('summary').addEventListener('click', (e) => {
          const b = e.target.closest('.ivt-b');
          if (b) { e.preventDefault(); if (row.open && row.dataset.p === b.dataset.b) { row.open = false; b.classList.remove('chon'); } else { row.open = true; chon(row, b.dataset.b); } }
          else if (!row.open) chon(row, mac); else row.querySelectorAll('.ivt-b').forEach((x) => x.classList.remove('chon'));
        });
      });
    },
  };
}
