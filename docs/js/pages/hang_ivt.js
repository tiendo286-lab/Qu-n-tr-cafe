// Hàng hoá theo phiếu IVT — trang Hàng hoá chính (đợt 2 + 3, anh Tiến chốt 17/12/2026 tối; thiết kế tai_lieu/superpowers/specs/2026-12-16-hang-hoa-theo-phieu-ivt-design.md).
//  Mỗi dòng = một phiếu kho: phiếu xuất XNB của kho đi cặp với phiếu nhập NNB cùng số của quán trên IVT; 6 bước ① Lên phiếu → ② Nhận + ảnh → ③ Quản lý soát
//  → ④ Kế toán soát (chọn số cuối) → ⑤ Kế toán tích "Đã nhập kho IVT" → ⑥ Chủ tích + trả kho. Dòng con Hàng thiếu / Hàng thừa dưới phiếu.
//  Quyền theo bước (tệp 318): mỗi người sửa bước mình tới khi bước sau bắt đầu; bước sau đã làm thì chỉ Kế toán / Chủ mở lại, có lý do.
//  Trả kho ngay trên trang (tệp 319): chỉ phiếu đã nhập kho IVT, mỗi tháng một lần; ô tích trong dòng, Tích hết / Bỏ tích hết, hộp Trả kho / Bù trừ (hang_thanh_toan.js).
import { catalog, vnToday } from '../data.js?v=2026.12.23.11';
import { rpc } from '../sb.js?v=2026.12.23.11';
import { dmy, vnd } from '../tien.js?v=2026.12.23.11';
import { $, $$, dialog, flash, html, showSaved, str } from '../ui.js?v=2026.12.23.11';
import { render as rerender } from '../app.js?v=2026.12.23.11';
import { buocCua, canhTraKho, daXem, dongCon, ghepPhieu, locPhieu, nhacBuCo, thangKhac, thieuCho, tongHop } from '../hang_ivt_tinh.js?v=2026.12.23.11';
import { csKhac } from '../hh_cs.js?v=2026.12.23.11';
import { signLinks } from './ke_toan_hoa_don.js?v=2026.12.23.11';
import { hoiGap, numOf, qs, xa10 } from './giao_hang.js?v=2026.12.23.11';
import { HH_CSS, thangSel } from './hang_hoa.js?v=2026.12.23.11';
import { buTruHop, theoQuan, tongBang, traKhoHop, TT_CSS } from './hang_thanh_toan.js?v=2026.12.23.11';
import { BUOC_CSS, thanhBuoc } from '../hang_buoc.js?v=2026.12.23.11';

const HH = '#/hang-hoa'; const IVT = HH;   // 18/12: trang này là trang Hàng hoá chính (đường cũ /hang-hoa/ivt app.js tự đổi)
const PX = '#/hang-hoa/phieu-xuat'; const KS = '#/hang-hoa/kiem-soat'; const PHIEU = '#/hang-hoa/phieu-giao'; const GB = '#/hang-hoa/giao-bu'; const CU = '#/hang-hoa/cu';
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
  .bu-ds { display: flex; flex-direction: column; gap: 6px; }
  .bu-kt { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 6px 8px; }
  .bu-kt img { width: 44px; height: 44px; object-fit: cover; border-radius: 8px; display: block; background: var(--line); }
  .bu-tx { flex: 1 1 220px; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 8px; overflow-wrap: anywhere; } .bu-tx .st-meta { flex-basis: 100%; }
  .bu-nut { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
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
  .ivt-l1 .tt-c { min-height: 28px; margin: -4px 0; } .ivt-l1 .tt-ly { flex-basis: 100%; }
  .ivt-molai { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; } .ivt-molai .btn { width: auto; }
  .ivt-pay { display: flex; flex-direction: column; gap: 8px; }
  .ivt-nk { display: flex; flex-direction: column; gap: 8px; } .ivt-nk .btn { align-self: flex-start; } .ivt-nk-ok { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .ivt-tay { color: #b3261e; font-weight: 600; overflow-wrap: anywhere; } .ivt-tay-p { overflow-wrap: anywhere; }
</style>`;
// món thiếu kế toán đóng mà không có lần nhận hàng bù (rà soát 19/12): huỷ món chờ giao bù, hoặc bấm "Đã giao bù" ghép tay với dòng hoá đơn khác
const tayChu = (tay, tien) => `${tay.map((y) => `${y.ten} ${so(y.so)} ${y.dv}`.trim() + (y.cach === 'ghep' ? ` (ghép tay với dòng hoá đơn ${y.doc || 'khác'})` : y.ghi ? ` (huỷ — lý do: ${y.ghi})` : ' (huỷ)')).join(', ')}${tien != null ? ` · ${vnd(tien)}` : ''}`;
const cuoiThang = (m) => { const [y, t] = m.split('-').map(Number); return `${m}-${String(new Date(Date.UTC(y, t, 0)).getUTCDate()).padStart(2, '0')}`; };
const luiNgay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10);

const o1 = (k, x) => html`<span class="pill ${x.kieu} ivt-o" data-o="${k}"><i>${O_TEN[k]}</i> <b>${x.chu}</b></span>`;

// hộp nhập: đang gửi thì khoá nút, bấm thêm bị bỏ qua (rà soát tệp 322 — không gửi hai lần)
const mot = (fm, fn) => fm.addEventListener('submit', async (ev) => { ev.preventDefault(); if (fm.dataset.gui) return;
  const nut = fm.querySelector('[type=submit]'); fm.dataset.gui = '1'; if (nut) nut.disabled = true;
  try { await fn(); } finally { delete fm.dataset.gui; if (nut) nut.disabled = false; } });

// nút việc của một phiếu: dẫn sang đúng màn cũ theo bước đang chờ
function viec(p, can) {
  const ai = p.cho ? p.cho.ai : ''; const vc = p.cho ? p.cho.viec : '';
  if (ai.startsWith('Nhân viên') && can('chot_ca')) return [qs('#/hang-hoa/nhan', { nhan: p.id }), 'Nhận hàng / chụp ảnh ›'];
  const BU_XN = () => [qs('#/hang-hoa/doi-soat', { xem: p.id }), 'Xác nhận hàng giao bù ›'];   // quản lý xác nhận ở khung "Hàng giao bù của phiếu này" (tệp 210)
  if (ai.startsWith('Quản lý') && can('doi_soat')) return vc === 'xác nhận hàng kho giao bù' ? BU_XN() : [qs('#/hang-hoa/doi-soat', { ds: p.id }), 'Soát ảnh ›'];
  const HD_BU = [KS, 'Tải hoá đơn bù ›'];   // rà soát 19/12: tài xế không mang hoá đơn giao → kế toán tải hoá đơn bù ở Kiểm soát (mục "Thiếu hoá đơn giao")
  if (ai === 'Kế toán' && can('ke_toan')) {
    if (vc.startsWith('tải hoá đơn bù')) return HD_BU;
    if (!p.xnb) return ['#/hang-hoa/phieu-xuat', 'Ghép phiếu kho ›'];
    // tệp 322: chốt giao bù ngay ở dòng Hàng thiếu · rà soát 18/12: kế toán soát / chọn số ngay ở bước 4 trong dòng · rà soát 19/12: chọn lại số món không ảnh (bước 4), tích nhập kho (bước 5) cũng ngay trong dòng
    if (['soát ảnh', 'chốt số hàng giao bù'].includes(vc) || vc.startsWith('chọn lại số cuối') || vc.startsWith('sang IVT bấm Nhập kho')) return null;
    if (vc === 'bấm Đã nhận tiền ở Quỹ kho') return ['#/quan-ly/quy-kho', 'Mở Quỹ kho ›'];
  }
  // tệp 324: việc thêm (phiếu còn món kho nợ / chờ kế toán soát mà đã có lần nhận bù chờ quản lý xác nhận / kế toán chốt)
  const c2 = p.cho2 || [];
  if (c2.some((c) => c.ai.startsWith('Quản lý')) && can('doi_soat')) return BU_XN();
  if (c2.some((c) => c.ai === 'Kế toán' && c.viec.startsWith('tải hoá đơn bù')) && can('ke_toan')) return HD_BU;
  if (c2.some((c) => c.ai === 'Kế toán') && can('ke_toan')) return null;   // kế toán chốt ngay ở dòng Hàng thiếu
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
// món lệch phiếu ở bước quản lý soát (khung ①) — dùng chung cho "✓ Đúng cả ảnh" (đợt 4: phiếu không hoá đơn bấm không ăn vì so với số phiếu trống = 0)
const lechQL = (d, l) => !!d.doc_no && (l.qty_invoice == null ? Number(l.qty_received ?? 0) > 0 : Number(l.qty_received ?? 0) !== Number(l.qty_invoice));
function soatQL(p) {
  const d = p.goc; const L = d.lines || []; const doc = !!d.doc_no; const byId = new Map(L.map((l) => [l.id, l]));
  const nvOf = (l) => Number(l.qty_received ?? 0); const qOf = (l) => Number(l.qty_checked ?? l.qty_received ?? 0);
  const isEx = (l) => doc && l.qty_invoice == null;
  const isLech = (l) => lechQL(d, l);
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
  // tệp 324 (anh Tiến 18/12 "Sửa cả 4 chỗ"): phần đã ghi là hàng giao bù (bu_link) không tính là hàng thừa; bu_co = phần thừa trùng món kho đang nợ, chưa ghi
  const bk = (l) => Number(l.bu_link || 0); const qT = (l) => qOf(l) - bk(l);
  const bu = doc ? L.filter((l) => !isEx(l) && qOf(l) < Number(l.qty_invoice)) : [];
  const bs = doc ? L.filter((l) => (isEx(l) ? qT(l) > 0 : qT(l) > Number(l.qty_invoice))) : [];
  const gb = doc ? L.filter((l) => bk(l) > 0) : [];
  const co = doc ? L.filter((l) => Number(l.bu_co || 0) > 0) : [];
  const amt = (l) => `${l.name} ${so(isEx(l) ? qT(l) : Math.abs((qOf(l) > Number(l.qty_invoice) ? qT(l) : qOf(l)) - Number(l.qty_invoice)))} ${l.unit || ''}`.trim();
  return html`<div class="ql-soat" data-id="${p.id}">
    <div class="st-meta">So ảnh với số nhân viên ghi. Đúng thì bấm <b>✓ Đúng</b>. Thấy khác thì bấm <b>Sai…</b> và ghi số mình thấy — kế toán sẽ xem cả 3 số (phiếu kho · nhân viên ghi · quản lý thấy) và quyết số cuối.</div>
    ${co.length ? html`<div class="alert warn ql-gb-nhac" style="margin:0"><b>${nhacBuCo(co)}</b> — trùng món kho đang nợ, có thể là hàng giao bù của lần nhận trước. Đúng là hàng bù thì ghi số giao bù trước khi xác nhận soát xong; không phải thì cứ soát bình thường (phần thừa chờ kho làm thêm phiếu IVT). <a href="${qs(HH, { id: p.id })}">Ghi số giao bù ›</a></div>` : ''}
    ${hdGiao(d)}
    ${S1.length ? html`<div class="ql-sec lech"><b>① Món lệch &amp; ngoài phiếu — xem trước (${S1.filter((l) => l.checked_at).length}/${S1.length})</b>
      ${S1.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}">${thumb(l)}<div class="ql-n"><b>${l.name}</b>
        <div class="ql-so"><span>Phiếu <b>${isEx(l) ? '—' : `${so(l.qty_invoice)} ${l.unit || ''}`}</b></span><span>NV ghi <b>${so(l.qty_received)} ${l.unit || ''}</b></span><span class="ivt-kl">${lech(l)}</span>${bk(l) > 0 ? html`<span class="pill info ql-gb-tag">→ ${so(bk(l))} ${l.unit || ''} là hàng giao bù</span>` : Number(l.bu_co || 0) > 0 ? html`<span class="pill warn ql-gb-tag">có thể là hàng giao bù</span>` : ''}</div>${ghi(l)}</div>
        <span class="ql-a">${act(l, true)}</span></div>`)}</div>` : ''}
    ${S2.length ? html`<div class="ql-sec"><b>${S1.length ? '②' : '①'} Món khớp — theo từng ảnh (${S2.filter((l) => l.checked_at).length}/${S2.length})</b>
      ${photos.map(({ ph, i, ls }) => { const con = ls.filter((l) => !l.checked_at); return html`<div class="ql-ph"><a target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${i + 1}"></a>
        <div class="ql-phl"><div class="ql-phh"><b>Ảnh ${i + 1}</b><span class="st-meta">${ls.length} món · ${ph.by || ''}</span>${con.length ? html`<button type="button" class="btn sm ql-anh" data-ph="${ph.id}">✓ Đúng cả ảnh (${con.length} món)</button>` : ''}</div>
          ${ls.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}"><div class="ql-n">${l.name} <span class="st-meta">${doc ? `phiếu ${so(l.qty_invoice)} · ` : ''}NV ${so(l.qty_received)} ${l.unit || ''}</span>${ghi(l)}</div><span class="ql-a">${act(l, false)}</span></div>`)}</div></div>`; })}
      ${noPh.length ? html`<b>Món không có ảnh</b>${noPh.map((l) => html`<div class="ql-l ${l.checked_at ? 'done' : ''}"><div class="ql-n">${l.name} <span class="st-meta">NV ${so(l.qty_received)} ${l.unit || ''}</span>${ghi(l)}</div><span class="ql-a">${act(l, true)}</span></div>`)}` : ''}</div>` : ''}
    <div class="ql-sec ql-sum"><b>${S1.length && S2.length ? '③' : S1.length || S2.length ? '②' : '①'} Xác nhận soát xong</b>
      ${nUn ? html`<span class="ivt-kl">Còn ${nUn} món chưa soát.</span>` : html`<span>Đã soát đủ ${L.length} món.</span>`}
      ${!d.has_doc ? html`<span class="ivt-kl">Chờ kế toán tải hoá đơn bù (tài xế không mang hoá đơn giao) — soát từng món được, chưa xác nhận xong được.</span>` : ''}
      ${doc ? html`${bu.length ? html`<span>→ Hàng thiếu chờ kho mang sang: ${bu.map(amt).join(', ')}</span>` : ''}${gb.length ? html`<span class="ql-gb-tom">→ Là hàng giao bù của lần nhận trước (không tính là hàng thừa): ${gb.map((l) => `${l.name} ${so(bk(l))} ${l.unit || ''}`.trim()).join(', ')}</span>` : ''}${bs.length ? html`<span>→ Hàng thừa — kho làm thêm phiếu IVT: ${bs.map(amt).join(', ')}</span>` : ''}`
        : html`<span>Chưa có phiếu IVT — món lệch sẽ tính khi kế toán ghép phiếu.</span>`}
      <button type="button" class="btn ql-xong" ${nUn || !d.has_doc ? 'disabled' : ''}>Xác nhận soát xong</button></div>
  </div>`;
}

// Bước 4 — kế toán thấy 3 số (anh Tiến 17/12/2026): phiếu kho · nhân viên ghi · quản lý thấy → kế toán chọn số cuối (app_ivt_kt_chon, tệp 318).
//  Máy chủ ghi số cuối vào qty_checked (số chính thức → hàng thiếu / thừa), giữ số quản lý ở ql_qty / ql_note; Bỏ thì trả về số quản lý.
const ktDuoc = (p) => !!(CAN('ke_toan') && p.goc && p.goc.recon_at && p.goc.doc_no && !p.goc.kt_at && !p.goc.split_from && !p.cu);
const ktSo = {
  nv: (l) => Number(l.qty_received ?? 0),
  ql: (l) => (l.kt_qty != null ? (l.ql_qty == null ? null : Number(l.ql_qty)) : l.checked_at && l.qty_checked != null ? Number(l.qty_checked) : null),
  qlGhi: (l) => (l.kt_qty != null ? l.ql_note : l.check_note) || '',
  cuoi: (l) => Number(l.kt_qty ?? l.qty_checked ?? l.qty_received ?? 0),
  inv: (l) => (l.qty_invoice == null ? null : Number(l.qty_invoice)),
};
// món kế toán phải quyết: lệch phiếu kho, ngoài phiếu, hoặc quản lý thấy khác nhân viên
const ktQuyet = (l) => { const i = ktSo.inv(l); const n = ktSo.nv(l); const q = ktSo.ql(l);
  return (i == null ? n > 0 || (q ?? 0) > 0 : n !== i) || (q != null && q !== n); };
const ktTheo = (l) => { const c = ktSo.cuoi(l); const n = ktSo.nv(l); const q = ktSo.ql(l); const i = ktSo.inv(l);
  if (q != null && q !== n) return c === q ? 'theo quản lý' : c === n ? 'theo nhân viên' : i != null && c === i ? 'theo phiếu kho' : 'kế toán sửa';
  return c === n ? '' : i != null && c === i ? 'theo phiếu kho' : 'kế toán sửa'; };
// tệp 324: phần quản lý đã ghi là hàng giao bù của lần nhận trước (bu_link) không tính là hàng thừa
const ktBu = (l) => Number(l.bu_link || 0);
const ktKq = (l, c) => { const i = ktSo.inv(l); const u = l.unit || ''; const uu = u ? ' ' + u : ''; const b = ktBu(l);
  const gbT = (x) => (x > 0 ? ` (${so(x)}${uu} là hàng giao bù của lần nhận trước)` : '');
  if (i == null) { const t = c - b; return t > 0 ? { k: 'thua', t: `ngoài phiếu ${so(t)}${uu} → kho làm thêm phiếu IVT${gbT(Math.min(b, c))}` } : c > 0 && b > 0 ? { k: '', t: `${so(c)}${uu} là hàng giao bù của lần nhận trước` } : { k: '', t: 'không nhận' }; }
  if (c < i) return { k: 'thieu', t: `thiếu ${so(i - c)}${uu} → kho mang sang sau` };
  const t = c - i - b;
  return t > 0 ? { k: 'thua', t: `thừa ${so(t)}${uu} → kho làm thêm phiếu IVT${gbT(b)}` } : { k: '', t: `đủ như phiếu kho${gbT(Math.min(b, c - i))}` }; };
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
  const ghi = (l) => html`${ktSo.qlGhi(l) ? html`<div class="st-meta">Quản lý ghi: ${ktSo.qlGhi(l)}</div>` : ''}${l.kt_note ? html`<div class="st-meta">Kế toán ghi: ${l.kt_note}</div>` : ''}`;
  const kq = (l) => { if (!l.kt_checked_at) return ''; const r = ktKq(l, ktSo.cuoi(l)); return html`<div class="kt-kq ${r.k}">→ ${r.t}</div>`; };
  const act = (l, gon) => { if (!sua) return html`<span class="pill ${l.kt_checked_at ? 'ok' : 'mute'}">${l.kt_checked_at ? 'Đã soát' + (gn(l.kt_checked_at) ? ' · ' + gn(l.kt_checked_at) : '') : 'Chưa soát'}</span>`;
    if (l.kt_checked_at) return html`<span class="pill ok">✓ Số cuối ${so(ktSo.cuoi(l))}${u(l)}</span><button type="button" class="btn sm secondary kt-bo" data-l="${l.id}">Bỏ</button>`;
    const n = ktSo.nv(l); const q = ktSo.ql(l);
    return q != null && q !== n
      ? html`<button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${n}" data-theo="nv">Theo nhân viên (${so(n)})</button><button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${q}" data-theo="ql">Theo quản lý (${so(q)})</button><button type="button" class="btn sm secondary kt-khac" data-l="${l.id}">Số khác…</button>`
      : html`<button type="button" class="btn sm kt-chon" data-l="${l.id}" data-q="${ktSo.cuoi(l)}">✓ Đúng${gon ? '' : ` (${so(ktSo.cuoi(l))})`}</button><button type="button" class="btn sm secondary kt-khac" data-l="${l.id}">Số khác…</button>`; };
  const thumb = (l) => { const ph = photoOf(l); return ph ? html`<a class="ql-th" target="_blank" rel="noopener"><img data-path="${ph.path}" alt="Ảnh ${l.name}"></a>` : html`<span class="ql-th ql-noph">không có ảnh</span>`; };
  const photos = (d.photos || []).map((ph, i) => ({ ph, i, ls: (ph.lines || []).map((x) => byId.get(x)).filter((l) => l && S2.includes(l)) })).filter((x) => x.ls.length);
  const inPh = new Set(photos.flatMap((x) => x.ls.map((l) => l.id))); const noPh = S2.filter((l) => !inPh.has(l.id));
  const nUn = L.filter((l) => need(l) && !l.kt_checked_at).length;
  const xong = L.filter((l) => need(l) && l.kt_checked_at);
  const th = xong.filter((l) => ktKq(l, ktSo.cuoi(l)).k === 'thieu'); const tu = xong.filter((l) => ktKq(l, ktSo.cuoi(l)).k === 'thua');
  const amt = (l) => { const i = ktSo.inv(l); const c = ktSo.cuoi(l); return `${l.name} ${so(i == null ? c : Math.abs(c - i))}${u(l)}`; };
  const amtTu = (l) => { const i = ktSo.inv(l); const c = ktSo.cuoi(l); return `${l.name} ${so((i == null ? c : c - i) - ktBu(l))}${u(l)}`; };   // tệp 324: trừ phần là hàng giao bù
  const gb = xong.filter((l) => ktBu(l) > 0);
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
      ${gb.length ? html`<span class="kt-gb-tom">→ Là hàng giao bù của lần nhận trước (không tính là hàng thừa): ${gb.map((l) => `${l.name} ${so(ktBu(l))}${u(l)}`).join(', ')}</span>` : ''}
      ${tu.length ? html`<span>→ Hàng thừa, kho làm thêm phiếu IVT: ${tu.map(amtTu).join(', ')}</span>` : ''}
      ${sua ? html`<span class="st-meta">${th.length ? `Sau khi soát xong: IVT CHƯA bấm Nhập kho phiếu ${nnb} — chờ kho mang đủ hàng thiếu.` : `Sau khi soát xong: sang IVT bấm Nhập kho phiếu ${nnb}.`}</span>
        <button type="button" class="btn kt-xong" ${nUn ? 'disabled' : ''}>Kế toán soát xong</button>` : ''}</div>
  </div>`;
}

async function soatBam(e) {
  const bk = e.target.closest('.bu-kt-chon, .bu-kt-khac, .bu-kt-bo'); if (bk && !bk.disabled) return buKtBam(bk);
  const nk = e.target.closest('.nk-tich, .nk-bo'); if (nk && !nk.disabled) return nkBam(nk);
  const ml = e.target.closest('.ql-molai, .kt-molai'); if (ml && !ml.disabled) return moLaiBam(ml);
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
    for (const lid of (ph.lines || [])) { const l = byId.get(lid); if (l && !l.checked_at && !lechQL(d, l)) { const r = await rpc('app_nh_check', { p_line: lid, p_qty: null, p_note: null }); dat(l, r && r.qty != null ? r.qty : l.qty_received); } }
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
  mot(f, async () => { const qv = numOf(f.q.value); const nt = f.nt.value.trim();
    if (qv === null || qv < 0) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi số mình thấy.</div>`); return; }
    if (!nt) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao thấy khác.</div>`); return; }
    if (xa10(qv, nv, l.qty_invoice) && !hoiGap(l.name, qv, Number(nv) > 0 ? nv : l.qty_invoice, l.unit, Number(nv) > 0 ? 'nhân viên ghi' : 'phiếu')) return;   // đợt 4: gõ nhầm dấu chấm / phẩy
    try { const r = await rpc('app_nh_check', { p_line: l.id, p_qty: qv, p_note: nt }); dat(l, r && r.qty != null ? r.qty : qv, nt); dl.close(); ve(); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}
const moLai = (p) => { const h = location.hash.replace(/([?&])mo=\d*&?/, '$1').replace(/[?&]$/, ''); const moi = h + (h.includes('?') ? '&' : '?') + 'mo=' + p.id; if (location.hash === moi) rerender(); else location.hash = moi; };
async function ktBam(b, box, p) {
  const d = p.goc; const byId = new Map((d.lines || []).map((l) => [l.id, l]));
  const chay = async (fn) => { b.disabled = true; try { await fn(); } catch (er) { showSaved(er.message, true); b.disabled = false; } };
  // chọn số cuối → app_ivt_kt_chon (tệp 318): đúng số đang có thì chỉ đánh dấu soát; số khác thì máy chủ tính lại hàng thiếu / thừa → tải lại cả trang
  const chon = (l, q, note) => rpc('app_ivt_kt_chon', { p_line: l.id, p_qty: q, p_note: note || null, p_bo: false });
  const cur = (l) => Number(l.qty_checked ?? l.qty_received ?? 0);
  if (b.classList.contains('kt-chon')) return chay(async () => { const l = byId.get(Number(b.dataset.l)); const q = Number(b.dataset.q);
    await chon(l, q, q === cur(l) ? null : b.dataset.theo === 'nv' ? `theo số nhân viên ghi (${so(q)})` : b.dataset.theo === 'ql' ? `theo số quản lý thấy (${so(q)})` : null); moLai(p); });
  if (b.classList.contains('kt-bo')) return chay(async () => { await rpc('app_ivt_kt_chon', { p_line: Number(b.dataset.l), p_qty: null, p_note: null, p_bo: true }); moLai(p); });
  if (b.classList.contains('kt-anh')) return chay(async () => { const ph = (d.photos || []).find((x) => x.id === Number(b.dataset.ph));
    for (const lid of (ph.lines || [])) { const l = byId.get(lid); if (l && !l.kt_checked_at && !ktQuyet(l)) await chon(l, cur(l), null); }
    showSaved('Đã soát cả ảnh'); moLai(p); });
  if (b.classList.contains('kt-xong')) return chay(async () => { await rpc('app_gh_kt_done', { p_id: d.id });
    flash(`Kế toán đã soát xong ${d.doc_no || ''}.`); moLai(p); });
  const l = byId.get(Number(b.dataset.l)); const q = ktSo.ql(l);
  const dl = dialog(html`<form class="stack" style="gap:10px;width:min(440px, calc(100vw - 56px))"><h2 style="margin:0">Kế toán chọn số cuối</h2>
    <div><b>${l.name}</b>${l.unit ? ` (${l.unit})` : ''}</div>
    <div class="kt-3"><span><i>Phiếu kho</i> <b>${l.qty_invoice == null ? '—' : so(l.qty_invoice)}</b></span><span><i>Nhân viên ghi</i> <b>${so(ktSo.nv(l))}</b></span><span><i>Quản lý thấy</i> <b>${q == null ? '—' : so(q)}</b></span></div>
    ${ktSo.qlGhi(l) ? html`<div class="st-meta">Quản lý ghi: ${ktSo.qlGhi(l)}</div>` : ''}
    <label class="field"><span>Số cuối</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
    <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: ảnh 3 thấy đủ 12 hộp"></label>
    <div class="ql-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
  const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  mot(f, async () => { const qv = numOf(f.q.value); const nt = f.nt.value.trim();
    if (qv === null || qv < 0) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi số cuối.</div>`); return; }
    if (!nt) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao chọn số này.</div>`); return; }
    { const g = [q, ktSo.nv(l), l.qty_invoice].find((x) => Number(x) > 0); if (xa10(qv, q, ktSo.nv(l), l.qty_invoice) && !hoiGap(l.name, qv, g, l.unit, g === q ? 'quản lý thấy' : g === l.qty_invoice ? 'phiếu' : 'nhân viên ghi')) return; }   // đợt 4
    try { await chon(l, qv, nt); dl.close(); moLai(p); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}
// Mở lại theo bước (tệp 318): quản lý tự mở lại lượt soát của mình khi kế toán chưa bắt đầu (app_gh_recon_reopen);
//  kế toán / Chủ mở lại bước ③ (trả quản lý soát lại) hoặc ④ (kế toán soát lại) — luôn ghi lý do (app_hh_mo_lai).
function moLaiNut(p, buoc) {
  const d = p.goc; if (!d || p.cu || d.split_from) return '';
  if (buoc === 'ql' ? !d.recon_at : !d.kt_at) return '';
  const kt = CAN('ke_toan');
  if (d.ivt_at) return kt || CAN('doi_soat') ? html`<div class="st-meta ivt-khoa">Kế toán đã tích "Đã nhập kho IVT" — muốn mở lại thì bỏ tích ở bước 5 trước.</div>` : '';
  if (kt) return html`<div class="ivt-molai"><button type="button" class="btn sm secondary kt-molai" data-buoc="${buoc}" data-id="${p.id}">Mở lại (ghi lý do)</button><span class="st-meta">${buoc === 'kt' ? 'Kế toán soát lại từng món.' : 'Trả lại quản lý soát lại — số kế toán đã chọn trả về số quản lý.'}</span></div>`;
  if (buoc === 'ql' && CAN('doi_soat')) return d.kt_bat_dau ? html`<div class="alert warn ivt-khoa" style="margin:0">Kế toán đã bắt đầu soát — nhờ kế toán hoặc Chủ mở lại (ghi lý do).</div>`
    : html`<div class="ivt-molai"><button type="button" class="btn sm secondary ql-molai" data-id="${p.id}">Mở lại soát</button><span class="st-meta">Được mở lại tới khi kế toán soát món đầu tiên.</span></div>`;
  return '';
}
async function moLaiBam(b) {
  const p = PS.get(Number(b.dataset.id)); if (!p) return;
  if (b.classList.contains('ql-molai')) {
    if (!confirm(`Mở lại soát lần nhận ${p.xnb || ''}?\nSoát lại xong thì bấm Xác nhận soát xong lần nữa.`)) return;
    b.disabled = true;
    try { await rpc('app_gh_recon_reopen', { p_id: p.goc.id }); flash('Đã mở lại — soát lại rồi bấm Xác nhận soát xong.'); moLai(p); }
    catch (er) { b.disabled = false; showSaved(er.message, true); }
    return;
  }
  const buoc = b.dataset.buoc;
  const dl = dialog(html`<form class="stack" style="gap:10px;width:min(420px, calc(100vw - 56px))"><h2 style="margin:0">${buoc === 'kt' ? 'Mở lại kế toán soát' : 'Trả lại quản lý soát lại'}</h2>
    <div class="st-meta">Phiếu ${p.xnb || 'chưa có phiếu IVT'} · ${p.cs}. ${buoc === 'kt' ? 'Kế toán soát lại từng món rồi bấm soát xong.' : 'Số kế toán đã chọn trả về số quản lý; quản lý soát lại rồi xác nhận, kế toán soát lại sau.'}</div>
    <label class="field"><span>Lý do (bắt buộc)</span><textarea class="input" name="ly" rows="2" maxlength="300" autocomplete="off"></textarea></label><div class="ql-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Thôi</button><button class="btn sm" type="submit">Mở lại</button></div></form>`);
  const f = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  mot(f, async () => { const ly = f.ly.value.trim();
    if (!ly) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi lý do mở lại.</div>`); return; }
    try { await rpc('app_hh_mo_lai', { p_id: p.goc.id, p_buoc: buoc, p_reason: ly }); dl.close(); flash('Đã mở lại.'); moLai(p); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}
// Bước 5 — kế toán bấm Nhập kho trên IVT rồi tích ở đây (anh Tiến 17/12: bỏ tiện ích Chrome, kế toán tự làm) — app_ivt_nhap (tệp 318).
function nhapKho(p) {
  const c = p.ct || {}; const d = p.goc;
  const thieu = dongCon(p).find((x) => x.k === 'thieu' && x.cho);
  const sua = CAN('ke_toan') && d && d.doc_no && !p.daTra && !c.tick && !c.tra;   // đã tích trả kho / đã vào lần trả thì không bỏ tích được
  const tt = (x) => html`<div class="st-meta">${x}</div>`;
  return html`<div class="ivt-nk" data-id="${p.id}">
    ${kv('Phiếu nhập của quán trên IVT', p.xnb ? p.nnb : '')}${kv('Kế toán tích Đã nhập kho IVT', c.ivtLuc ? (p.ivtTuDong ? 'Tự ghi lúc lên web (phiếu đã tích trả / đã trả kho trước đó)' : `${c.ivtAi || 'Kế toán'} · ${gn(c.ivtLuc)}`) : '')}
    ${!p.xnb ? tt('Chưa có phiếu IVT — kế toán ghép phiếu kho trước.')
      : c.ivtLuc ? html`<div class="ivt-nk-ok"><span class="pill ok">✓ Đã nhập kho IVT</span>${sua ? html`<button type="button" class="btn sm secondary nk-bo">Bỏ tích</button>` : ''}</div>`
      : !c.ktLuc && !p.cu && !p.tach ? tt('Kế toán soát xong ở bước 4 rồi mới sang IVT bấm Nhập kho.')
      : thieu ? html`<div class="alert warn" style="margin:0">Còn thiếu ${thieu.mon.map((m) => `${m.ten} ${so(m.so)} ${m.dv}`.trim()).join(', ')} — <b>chưa bấm Nhập kho trên IVT</b>. Chờ kho mang đủ, nhân viên nhận + chụp ảnh, quản lý xác nhận, kế toán chốt số rồi mới bấm.</div>`
      : html`<div>Sang IVT bấm <b>Nhập kho</b> phiếu <b>${p.nnb}</b>, xong quay lại bấm:</div>${sua ? html`<button type="button" class="btn nk-tich">✓ Đã nhập kho IVT</button>` : tt('Chờ kế toán tích.')}`}
  </div>`;
}
async function nkBam(b) {
  const box = b.closest('.ivt-nk'); const p = PS.get(Number(box.dataset.id)); if (!p) return;
  const bo = b.classList.contains('nk-bo');
  if (bo && !confirm(`Bỏ tích "Đã nhập kho IVT" của phiếu ${p.nnb}?\nChỉ bỏ khi lỡ tích nhầm (trên IVT chưa bấm Nhập kho).`)) return;
  b.disabled = true;
  try { await rpc('app_ivt_nhap', { p_id: p.goc.id, p_bo: bo }); flash(bo ? `Đã bỏ tích phiếu ${p.nnb}.` : `Đã ghi: phiếu ${p.nnb} đã nhập kho IVT.`); moLai(p); }
  catch (er) { b.disabled = false; showSaved(er.message, true); }
}
const PS = new Map(); let CHU = false;

// Thông tin của MỘT bước (bấm vào vòng tròn bước nào thì hiện khung bước đó)
function khung(p, k) {
  const c = p.ct || {};
  if (k === 'phieu') return html`
    ${kv('Loại phiếu', !p.xnb ? 'Giao trước — chưa có phiếu IVT' : p.ghep ? 'Giao trước — đã ghép phiếu IVT' : 'Có phiếu kho')}
    ${kv('Phiếu xuất của kho', p.xnb)}${kv('Phiếu nhập của quán (IVT)', p.xnb ? p.nnb : '')}${kv('Ngày phiếu', p.ngay ? dmy(p.ngay) : '')}
    ${kv('Quản lý tạo phiếu giao trên web', c.khAi ? `${c.khAi} · ${gn(c.khLuc)}` : '')}${kv('Ghi chú phiếu giao', c.khGhi)}
    ${kv(p.ghep ? 'Kế toán ghép phiếu IVT lúc' : 'Kế toán tải phiếu kho lên web', p.ghep ? gn(c.ghepLuc || p.ghep) || dmy(p.ghep) : c.taoAi && !c.khAi ? `${c.taoAi} · ${gn(c.taoLuc)}` : '')}
    ${kv('Số món', p.mon.length ? String(p.mon.length) : '')}
    ${p.mon.map((m) => mm(m, html`<span>${m.ivt == null ? 'ngoài phiếu' : `${so(m.ivt)} ${m.dv}`}</span>`))}`;   // anh Tiến 17/12: bước Lên phiếu chỉ hiện số lượng, không hiện tiền
  if (k === 'nhan') return html`
    ${!c.nhanLuc && !p.cu ? html`<div class="st-meta">Chưa ai nhận hàng.</div>` : ''}
    ${(() => { if (!c.nhanLuc) return '';
      const s1 = (m) => m.kt ?? m.ql ?? m.nv ?? 0;   // số cuối: kế toán chốt → quản lý thấy → nhân viên ghi
      const doi = (m) => (m.kt != null && m.kt !== (m.nv ?? 0) ? html`<span>→ kế toán chốt ${so(m.kt)}</span>` : m.ql != null && m.ql !== (m.nv ?? 0) ? html`<span>→ quản lý thấy ${so(m.ql)}</span>` : '');
      const bu = (m) => m.bu || 0;   // tệp 324: phần quản lý đã ghi là hàng giao bù của lần nhận trước — không tính là hàng thừa
      const th = p.mon.filter((m) => m.ivt != null && s1(m) < m.ivt); const tu = p.mon.filter((m) => (m.ivt != null && s1(m) - bu(m) > m.ivt) || (m.ivt == null && p.xnb && s1(m) - bu(m) > 0));
      const gb = p.mon.filter((m) => bu(m) > 0); const coThe = tu.some((m) => (m.buCo || 0) > 0);
      const tay = p.dongTay || [];   // rà soát 19/12: món kế toán đóng mà không có lần nhận hàng bù — không ghi "Đã xử lý xong"
      const xong = th.length && !c.thieuCho && c.qlLuc && !tay.length; const dongTay = th.length && !c.thieuCho && c.qlLuc && tay.length;
      return html`${th.length ? html`<div class="ivt-hop ${xong ? 'xong' : 'thieu'}" data-hop="thieu"><b>Giao thiếu ${th.length} món</b> <span class="pill ${xong ? 'ok' : 'off'}">${xong ? 'Đã xử lý xong' : dongTay ? `Kế toán đóng ${tay.length} món không có hàng bù` : c.thieuCho ? ({ 2: 'Chờ quản lý xác nhận hàng bù', 3: 'Chờ kế toán chốt hàng bù' }[thieuCho(c.thieuDs).b] || `Còn chờ kho mang sang ${c.thieuCho} món`) : 'Chờ quản lý soát'}</span>
          ${th.map((m) => html`<div class="ivt-hd"><b>${m.ten}</b><span>phiếu ${so(m.ivt)}</span><span>nhận ${so(m.nv ?? 0)}</span>${doi(m)}<span class="ivt-kl">thiếu ${so(m.ivt - s1(m))} ${m.dv}</span></div>`)}
          ${tay.length ? html`<div class="ivt-tay">⚠ Kế toán đóng mà không có lần nhận hàng bù: ${tayChu(tay, p.dongTayTien)}. Tiền trả kho vẫn tính đủ theo phiếu kho.</div>` : ''}
          <div class="st-meta">${xong ? `Kho đã giao bù hoặc đã chốt bỏ (${c.buXong} món đã xử lý ở mục Kiểm soát).` : dongTay ? `${c.buXong} món đã xử lý ở mục Kiểm soát.` : 'Kho giữ phiếu và mang phần thiếu sang sau; IVT chờ đủ mới bấm Nhập kho.'}</div></div>` : ''}
        ${tu.length ? html`<div class="ivt-hop thua" data-hop="thua"><b>Giao thừa ${tu.length} món</b> <span class="pill warn">${c.tachSang ? `Đã tách sang ${c.tachSang}` : coThe ? 'Có thể là hàng giao bù — chờ quản lý xem' : 'Chờ kho làm thêm phiếu IVT'}</span>
          ${tu.map((m) => html`<div class="ivt-hd"><b>${m.ten}</b><span>${m.ivt == null ? 'không có trên phiếu' : `phiếu ${so(m.ivt)}`}</span><span>nhận ${so(m.nv)}</span>${doi(m)}<span class="ivt-kl">thừa ${so(s1(m) - (m.ivt || 0) - bu(m))} ${m.dv}</span>${m.buCo ? html`<span>kho đang nợ món này — có thể là hàng giao bù</span>` : ''}</div>`)}
          <div class="st-meta">${coThe ? 'Món trùng món kho đang nợ: quản lý ghi số giao bù lúc soát (trang lần nhận). Phần không phải hàng bù thì kho làm thêm một phiếu IVT riêng.' : 'Hàng thừa: kho làm thêm một phiếu IVT riêng cho phần này.'}</div></div>` : ''}
        ${gb.length ? html`<div class="ivt-hop xong" data-hop="gb"><b>Hàng giao bù của lần nhận trước</b> <span class="pill ok">Không tính là hàng thừa</span>
          ${gb.map((m) => html`<div class="ivt-hd"><b>${m.ten}</b><span>${so(m.bu)} ${m.dv}</span><span class="st-meta">quản lý đã ghi là hàng kho giao bù cho món kho còn nợ</span></div>`)}</div>` : ''}`; })()}
    ${kv('Người nhận', c.nhanAi)}${kv('Nhận lúc', gn(c.nhanLuc))}${kv('Ghi chú lúc nhận', c.nhanGhi)}
    ${kv('Ảnh nhận hàng', c.anh && c.anh.length ? `${c.anh.length} ảnh · ${[...new Set(c.anh.map((a) => a.ai).filter(Boolean))].join(', ')} · ${gn(c.anh[0].luc)}` : '')}
    ${c.anh && c.anh.some((a) => a.path) ? html`<div class="ivt-anhs">${c.anh.filter((a) => a.path).map((a, i) => html`<a class="ivt-anh" target="_blank" rel="noopener" title="Bấm để xem ảnh to"><img data-path="${a.path}" alt="Ảnh nhận hàng ${i + 1}" loading="lazy">${a.mon.length ? a.mon.map((m) => html`<span class="ivt-am"><b>${m.ten}</b> — nhận <b class="${m.ivt != null && m.nv !== m.ivt ? 'ivt-kl' : ''}">${so(m.nv)}</b>${m.ivt != null ? ` / phiếu ${so(m.ivt)}` : ' (ngoài phiếu)'}${m.dv ? ' ' + m.dv : ''}</span>`) : html`<span>Ảnh ${i + 1}</span>`}<span class="st-meta">${a.ai} · ${gn(a.luc)}</span></a>`)}</div>` : ''}
    ${kv('Hoá đơn giao kèm theo', c.nhanLuc ? (c.coHdGiao ? 'Có ảnh hoá đơn' : 'Không có') : '')}
    ${p.thua.map((u) => html`<div class="alert warn" style="margin:0">Hàng thừa: ${u.ten || 'món ngoài phiếu'} (${so(u.sl)}) — ${u.coPhieu ? 'kho đã làm phiếu riêng' : 'chờ kho làm thêm phiếu IVT'}</div>`)}
    ${[...p.mon].sort((a, b) => (a.ivt != null && (a.nv ?? 0) === a.ivt) - (b.ivt != null && (b.nv ?? 0) === b.ivt)).map((m) => mm(m, html`<span>Phiếu ${so(m.ivt)}${m.dv ? ' ' + m.dv : ''}</span><span>Nhận ${so(m.nv)}</span><span class="pill ${m.coAnh ? 'ok' : (m.nv ?? 0) > 0 ? 'off' : 'mute'}">${m.coAnh ? `${m.soAnh} ảnh` : (m.nv ?? 0) > 0 ? 'Chưa có ảnh' : 'Không nhận'}</span>${(() => { const n = m.nv ?? 0; const b = m.bu || 0;   // tệp 324: phần đã ghi là hàng giao bù
      const [k, t] = m.ivt == null ? (b > 0 && n <= b ? ['ok', 'Hàng giao bù'] : ['off', 'Ngoài phiếu']) : n < m.ivt ? ['off', `Thiếu ${so(m.ivt - n)}`]
        : n > m.ivt ? (b >= n - m.ivt ? ['ok', `Dư ${so(n - m.ivt)} là hàng giao bù`] : ['off', `Thừa ${so(n - m.ivt - b)}${b > 0 ? ` (+${so(b)} hàng giao bù)` : ''}`]) : ['ok', 'Khớp'];
      return html`<span class="pill ${k}">${t}</span>`; })()}`))}`;
  if (k === 'ql' && soatDuoc(p)) return soatQL(p);
  if (k === 'ql') return html`${moLaiNut(p, 'ql')}
    ${!c.qlLuc && !p.cu ? html`<div class="st-meta">Quản lý chưa bấm Xác nhận xong.${p.mon.some((m) => m.qlLuc) ? ` Đã soát ${p.mon.filter((m) => m.qlLuc).length}/${p.mon.length} món.` : ''}</div>` : ''}
    ${kv('Quản lý soát', c.qlAi)}${kv('Xác nhận xong lúc', gn(c.qlLuc))}${kv('Số món quản lý thấy khác nhân viên', c.qlLuc ? String(p.mon.filter((m) => m.ql != null && m.ql !== m.nv).length) : '')}
    ${p.mon.map((m) => mm(m, html`<span>NV ghi ${so(m.nv)}</span><span>QL thấy ${so(m.ql)}</span>${m.qlGhi ? html`<span>“${m.qlGhi}”</span>` : ''}<span class="pill ${m.qlLuc ? (m.ql !== m.nv ? 'warn' : 'ok') : 'mute'}">${m.qlLuc ? (m.ql !== m.nv ? 'Thấy khác' : 'Đúng') + ' · ' + gn(m.qlLuc) : 'Chưa soát'}</span>`))}`;
  if (k === 'kt' && p.tach) return html`<div class="st-meta">Phiếu tách từ hàng thừa — số đã chốt ở phiếu gốc, không cần kế toán soát.</div>
    ${p.mon.map((m) => mm(m, html`<span>Phiếu ${so(m.ivt)}${m.dv ? ' ' + m.dv : ''}</span><span>Nhận ${so(m.kt ?? m.ql ?? m.nv)}</span>`))}`;
  if (k === 'kt') return p.goc && p.goc.doc_no ? html`${moLaiNut(p, 'kt')}
    ${kv('Kế toán soát', c.ktAi)}${kv('Soát xong lúc', gn(c.ktLuc))}
    ${!p.goc.recon_at ? html`<div class="st-meta">Quản lý chưa soát xong — kế toán soát sau. Số dưới đây là số hiện tại.</div>` : !c.ktLuc && !ktDuoc(p) ? html`<div class="st-meta">Kế toán chưa soát xong.</div>` : ''}
    ${soatKT(p, ktDuoc(p))}` : html`
    ${!c.ktLuc && !p.cu ? html`<div class="st-meta">${!p.xnb ? 'Chưa có phiếu IVT để ghép và soát.' : 'Kế toán chưa soát xong.'}${p.mon.some((m) => m.ktLuc) ? ` Đã soát ${p.mon.filter((m) => m.ktLuc).length}/${p.mon.length} món.` : ''}</div>` : ''}
    ${kv('Kế toán soát', c.ktAi)}${kv('Soát xong lúc', gn(c.ktLuc))}
    ${p.mon.map((m) => mm(m, html`<span>Phiếu ${so(m.ivt)}</span><span>Chốt ${so(m.kt ?? m.ql ?? m.nv)}</span><span class="pill ${m.ktLuc ? 'ok' : 'mute'}">${m.ktLuc ? 'Đã soát · ' + gn(m.ktLuc) : 'Chưa soát'}</span>`))}`;
  if (k === 'ivt') return nhapKho(p);
  return html`
    ${kv('Tình trạng', p.o.tra.chu)}${kv('Tiền phải trả kho', p.tien == null ? '' : vnd(p.tien))}${kv('Chưa trả được vì', p.daTra || p.traDuoc ? '' : c.lyDo)}
    ${c.tra && c.tra.ngay ? kv(c.tra.loai === 'bu_tru' ? 'Bù trừ ngày' : 'Ghi trả ngày', dmy(c.tra.ngay)) : ''}${c.tra && c.tra.nhan_ngay ? kv('Kế toán nhận tiền ngày', dmy(c.tra.nhan_ngay)) : ''}
    ${p.traDuoc && !c.tick ? html`<div class="st-meta">${CHU ? 'Tích ô đầu dòng để đưa phiếu vào lần trả kho (mỗi tháng trả một lần).' : 'Chờ Chủ tích để trả kho.'}</div>` : ''}
    ${p.ttAn ? html`<div class="st-meta">Bạn không được giao phần tiền của cơ sở này — phần trả kho do Chủ và kế toán theo dõi.</div>` : ''}
    ${!p.daTra && p.xnb && !c.ivtLuc && !c.tra ? html`<div class="st-meta">Kế toán tích <b>Đã nhập kho IVT</b> ở bước 5 thì phiếu mới trả được.</div>` : ''}`;
}

function dong(p, can, mo) {
  const v = viec(p, can); const vuong = !p.daTra && !p.traDuoc;
  const ten = p.xnb ? `${p.xnb}${p.nnb ? ' · ' + p.nnb : ''}` : 'Chưa có phiếu IVT';
  const c = p.ct || {}; const khoa = !!c.tra || (!p.traDuoc && !c.tick);
  const ck = CHU && p.xnb ? html`<label class="tt-c" title="${khoa && !c.tra ? c.lyDo || 'Chưa trả được' : 'Tích để trả kho'}"><input type="checkbox" class="tt-chk" ${c.tick || c.tra ? 'checked' : ''} ${khoa ? 'disabled' : ''} aria-label="Tích phiếu ${p.xnb} để trả kho"></label>` : '';
  return html`<details class="ivt-row" data-id="${p.id}" data-cs="${p.cs}" ${mo ? 'open' : ''}>
    <summary>
      <span class="ivt-l1">${ck}<b>${p.ngay ? dmy(p.ngay).slice(0, 5) : '—'}</b><span class="ivt-cs">${p.cs || '—'}</span><span class="ivt-so">${ten}</span>${p.tach ? html`<span class="pill warn ivt-gt">Hàng thừa</span>` : p.ghep || !p.xnb ? html`<span class="pill warn ivt-gt">Giao trước</span>` : ''}${p.cu ? html`<span class="pill mute">Phiếu cũ, nhập bù</span>` : ''}${(p.dongTay || []).length ? html`<span class="pill off ivt-tay-p" title="${tayChu(p.dongTay, null)}">⚠ ${p.dongTay.length} món thiếu đóng không có hàng bù${p.dongTayTien != null ? ' · ' + vnd(p.dongTayTien) : ''}</span>` : ''}<span class="ivt-tien">${p.tien == null ? '—' : vnd(p.tien)}</span>${CHU && p.xnb && khoa && !c.tra && c.lyDo ? html`<span class="tt-ly">Chưa trả được: ${c.lyDo}</span>` : ''}</span>
      <span class="st-meta">Nhận trên web: ${p.nhan.length ? p.nhan.map((n) => `${n.ai} · ${n.luc.slice(11, 16)} ${dmy(n.luc.slice(0, 10)).slice(0, 5)}`).join(' · ') : p.cu ? 'hàng nhận trước khi dùng web' : 'chưa ai nhận'}</span>
      ${thanhBuoc(p, { bam: true })}
      ${p.cho || (p.cho2 || []).length ? html`<span class="${vuong ? 'ivt-cho' : 'ivt-ghi'}">${(() => { const d = buocCua(p).dang; return d < 6 ? `Đang ở bước ${d + 1}. ` : ''; })()}Đang chờ ${p.cho ? html`<b>${p.cho.ai}</b>: ${p.cho.viec}` : ''}${(p.cho2 || []).map((c, i) => html`${p.cho || i ? ' · ' : ''}<b class="ivt-cho2">${c.ai}</b>: ${c.viec}`)}</span>` : ''}
    </summary>
    <div class="ivt-ct">
      ${buocCua(p).buoc.map((b, i) => html`<div class="ivt-p" data-p="${b.k}" hidden><div class="ivt-pt">Bước ${i + 1} — ${b.ten}: <span class="pill ${b.kieu}">${b.chu}</span></div>${khung(p, b.k)}</div>`)}
      ${v ? html`<div class="ivt-viecs"><a class="btn sm ivt-viec" href="${v[0]}">${v[1]}</a></div>` : ''}
    </div></details>${dongCon(p).map((x) => con(p, x))}`;
}
// Dòng con dưới phiếu: Hàng thiếu / Hàng thừa — mỗi dòng có bước riêng (anh Tiến 17/12)
function con(p, x) {
  const huy = !!x.huyHet; const xong = !huy && x.dang >= x.buoc.length;   // rà soát 19/12: mọi món thiếu bị kế toán đóng mà không có hàng bù → dòng đỏ, không bước nào ✓
  return html`<div class="ivt-con ${huy ? 'thieu' : xong ? 'xong' : x.k}" data-con="${x.k}" data-of="${p.id}">
    <div class="ivt-c1"><span class="ivt-cmu" aria-hidden="true">↳</span><b>${x.ten}</b><span>${x.mon.map((m) => `${m.ten} ${so(m.so)} ${m.dv}${m.ngoai ? ' (ngoài phiếu)' : ''}${m.coThe ? ` (${m.coThe < m.so ? so(m.coThe) + ' ' : ''}có thể là hàng giao bù)` : ''}`.trim()).join(', ')}</span>
      <span class="st-meta">· ${x.nguon}</span><span class="pill ${huy ? 'off' : xong ? 'ok' : 'warn'}">${huy ? 'Đóng — không có hàng bù' : xong ? 'Đã xong' : `Bước ${x.dang + 1}/${x.buoc.length}`}</span></div>
    <div class="ivt-cbs">${x.buoc.map((b, i) => html`${i ? html`<span class="ivt-cmt" aria-hidden="true">→</span>` : ''}<span class="ivt-cb ${b.xong ? 'xong' : i === x.dang ? 'dang' : 'sau'}"><span class="ivt-ctr">${b.xong ? '✓' : i + 1}</span>${b.ten}</span>`)}</div>
    ${x.cho ? html`<div class="ivt-ccho">Đang chờ <b>${x.cho.ai}</b>: ${x.cho.viec}</div>` : ''}
    ${(x.tay || []).length ? html`<div class="ivt-tay">⚠ Kế toán đóng ${x.tay.length} món mà không có lần nhận hàng bù: ${tayChu(x.tay, x.tayTien)}. Tiền trả kho vẫn tính đủ theo phiếu kho.</div>` : ''}
    ${x.ghi ? html`<div class="st-meta ivt-cghi">${x.ghi}</div>` : ''}
    ${x.k === 'thieu' ? buDs(p, x) : ''}
  </div>`;
}
// Từng lần nhận hàng giao bù của món thiếu (tệp 322): ảnh · nhân viên ghi · quản lý thấy · kế toán chốt.
// Kế toán chốt số cuối (theo nhân viên / theo quản lý / số khác có ghi chú) — chỉ số kế toán chốt mới trừ phần kho còn nợ; bỏ chốt được tới khi tích "Đã nhập kho IVT".
const buIts = (x) => [...(x.F || []), ...(x.da || [])].flatMap((f) => (f.items || []).map((it) => ({ f, it })));
function buDs(p, x) {
  const its = buIts(x); if (!its.length) return '';
  const kt = CAN('ke_toan'); const ivt = !!(p.goc && p.goc.ivt_at);
  const dv = (f) => (f.unit ? ' ' + f.unit : '');
  const no = (f, id) => buNo(its, f, id);
  return html`<div class="bu-ds">${its.map(({ f, it }) => { const nv = Number(it.nv); const ql = it.ql == null ? null : Number(it.ql);
    return html`<div class="bu-kt" data-bi="${it.id}" data-of="${p.id}">${it.path ? html`<a target="_blank" rel="noopener" title="Bấm để xem ảnh to"><img data-path="${it.path}" alt="Ảnh giao bù ${f.name}" loading="lazy"></a>` : ''}
      <div class="bu-tx"><b>${f.name}</b><span>Kho còn nợ ${so(no(f, it.id))}${dv(f)}</span><span>NV ghi ${so(nv)}${dv(f)}</span><span>QL thấy ${so(ql)}</span>${it.ql_note ? html`<span>“${it.ql_note}”</span>` : ''}
        <span class="st-meta">Nhận bù ${it.by || ''}${it.at ? ' · ' + gn(it.at) : ''}${it.tu_thua ? ' · tính từ hàng thừa của lần nhận khác' : ''}${it.kt_at ? ` · kế toán ${it.kt_by || ''} chốt ${gn(it.kt_at)}${it.kt_note ? ' — ' + it.kt_note : ''}` : ''}</span></div>
      <div class="bu-nut">${it.kt_at ? html`<span class="pill ok">Kế toán chốt ${so(it.kt)}</span>${kt ? (ivt ? html`<span class="st-meta">Đã tích Nhập kho IVT — bỏ tích trước nếu cần bỏ chốt</span>` : html`<button type="button" class="btn sm secondary bu-kt-bo">Bỏ chốt</button>`) : ''}`
        : !it.ql_at ? html`<span class="pill mute">Chờ quản lý xác nhận</span>`
        : !kt ? html`<span class="pill warn">Chờ kế toán chốt</span>`
        : html`${it.tu_thua || ql === nv ? html`<button type="button" class="btn sm bu-kt-chon" data-q="${ql}" data-theo="ql">✓ Đúng ${so(ql)}</button>`
            : html`<button type="button" class="btn sm secondary bu-kt-chon" data-q="${nv}" data-theo="nv">Theo nhân viên ${so(nv)}</button><button type="button" class="btn sm bu-kt-chon" data-q="${ql}" data-theo="ql">Theo quản lý ${so(ql)}</button>`}
          ${it.tu_thua ? '' : html`<button type="button" class="btn sm secondary bu-kt-khac">Số khác…</button>`}`}</div></div>`; })}</div>`;
}
// phần kho còn nợ trước lần nhận bù này = số phải bù − các lần nhận bù khác của cùng món (số kế toán chốt → quản lý thấy → nhân viên ghi)
const buNo = (its, f, id) => Math.max(Number(f.qty) - its.filter((y) => y.f.id === f.id && y.it.id !== id).reduce((t, y) => t + Number(y.it.kt ?? y.it.ql ?? y.it.nv ?? 0), 0), 0);
async function buKtBam(b) {
  const row = b.closest('[data-bi]'); const bi = Number(row.dataset.bi); const p = PS.get(Number(row.dataset.of)); if (!p) return;
  const x = dongCon(p).find((y) => y.k === 'thieu'); const hit = x && buIts(x).find(({ it }) => it.id === bi); if (!hit) return;
  const { f, it } = hit;
  const goi = (q, note, bo) => rpc('app_gh_bu_kt_chon', { p_item: bi, p_qty: q, p_note: note || null, p_bo: !!bo });
  const chay = async (fn) => { b.disabled = true; try { await fn(); moLai(p); } catch (er) { showSaved(er.message, true); b.disabled = false; } };
  if (b.classList.contains('bu-kt-bo')) {
    if (!confirm(`Bỏ chốt số hàng giao bù ${f.name}?\nMón thiếu sẽ chờ kế toán chốt lại.`)) return;
    return chay(() => goi(null, null, true));
  }
  if (b.classList.contains('bu-kt-chon')) { const q = Number(b.dataset.q); return chay(() => goi(q, b.dataset.theo === 'nv' && q !== Number(it.ql) ? `theo số nhân viên ghi (${so(q)})` : null)); }
  const dl = dialog(html`<form class="stack" style="gap:10px;width:min(440px, calc(100vw - 56px))"><h2 style="margin:0">Kế toán chốt số hàng giao bù</h2>
    <div><b>${f.name}</b>${f.unit ? ` (${f.unit})` : ''}</div>
    <div class="kt-3"><span><i>Kho còn nợ</i> <b>${so(buNo(buIts(x), f, bi))}</b></span><span><i>NV ghi</i> <b>${so(it.nv)}</b></span><span><i>QL thấy</i> <b>${so(it.ql)}</b></span></div>
    ${it.ql_note ? html`<div class="st-meta">Quản lý ghi: ${it.ql_note}</div>` : ''}
    <label class="field"><span>Số chốt</span><input class="input" name="q" inputmode="decimal" autocomplete="off"></label>
    <label class="field"><span>Ghi chú (bắt buộc)</span><input class="input" name="nt" autocomplete="off" placeholder="vd: ảnh chỉ thấy 1 ký"></label>
    <div class="ql-err"></div>
    <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
  const fm = dl.querySelector('form'); dl.querySelector('[data-x]').addEventListener('click', () => dl.close());
  mot(fm, async () => { const qv = numOf(fm.q.value); const nt = fm.nt.value.trim();
    if (qv === null || qv < 0) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi số chốt.</div>`); return; }
    if (!nt) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">Ghi chú vì sao chốt số này.</div>`); return; }
    { const no = buNo(buIts(x), f, bi); const g = [it.ql, it.nv, no].find((v) => Number(v) > 0); if (xa10(qv, it.ql, it.nv, no) && !hoiGap(f.name, qv, g, f.unit, g === no ? 'kho còn nợ' : g === it.ql ? 'quản lý thấy' : 'nhân viên ghi')) return; }   // đợt 4
    try { await goi(qv, nt, false); dl.close(); moLai(p); }
    catch (er) { dl.querySelector('.ql-err').innerHTML = str(html`<div class="alert error">${er.message}</div>`); } });
}

// Hộp Trả kho / Bù trừ (rà soát 19/12): phiếu đã tích (mọi tháng, mọi cơ sở) có món thiếu kế toán đóng mà không có lần nhận hàng bù.
//  Đọc lúc bấm nút (không tải thêm khi mở trang): danh sách lần nhận của các tháng có phiếu đã tích + các món đã xử lý.
async function canhDa(da, thang) {
  const ms = [...new Set(da.map((r) => String(r.work_date || '').slice(0, 7)))].filter((m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m)).sort();
  if (!ms.length) return null;
  const pTo = cuoiThang(ms[ms.length - 1]); const pFrom = [`${ms[0]}-01`, luiNgay(pTo, 399)].sort()[1];   // máy chủ cho tối đa 400 ngày
  const [ls, gc] = await Promise.all([Promise.all(ms.map((m) => rpc('app_nh_list', { p_month: m, p_branch: null }))),
    rpc('app_gh_control', { p_branch: null, p_month: thang, p_from: pFrom, p_to: pTo, p_kind: 'giao' })]);
  return canhTraKho(da, ghepPhieu({ rows: ls.flatMap((x) => (x && x.rows) || []) }, { rows: da }, (gc && gc.done) || []));
}

export async function render({ params, can }) {
  CAN = can; PS.clear(); CHU = false;
  if (!can('doi_soat') && !can('ke_toan')) { location.hash = HH; return { title: 'Hàng hoá', html: html`<div class="hh-wrap"></div>` }; }
  const cat = await catalog().catch(() => ({ activeBranches: [] }));
  const brs = (cat.activeBranches || []).map((b) => ({ id: b.id, code: b.display_code || b.code }));
  const cn = brs.some((b) => String(b.id) === String(params.cn)) ? Number(params.cn) : null;
  const xem = ['toi', 'vuong', 'tra', 'chonhap'].includes(params.xem) ? params.xem : 'all';
  const thang = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.thang || '') ? params.thang : vnToday().slice(0, 7);
  const q = (o) => qs(IVT, { thang, cn: cn ?? '', xem: xem === 'all' ? '' : xem, ...o });
  const head = html`<div class="page-head"><div><h1>Hàng hoá</h1>
    <div class="sub">Mỗi dòng là một phiếu kho: phiếu xuất của kho (XNB) đi cặp với phiếu nhập của quán (NNB) trên IVT. Quản lý soát, kế toán soát và tích "Đã nhập kho IVT", Chủ tích phiếu và trả kho ngay tại đây.</div></div></div>`;
  let nh; let tt; let TA; let LO; let khong; let GC;
  // món đã xử lý (cả món kế toán huỷ, kèm lý do) trong 400 ngày tới hết tháng đang xem — để biết món thiếu nào kế toán đóng mà không có hàng bù (rà soát 19/12)
  const pTo = [vnToday(), cuoiThang(thang)].sort()[1]; const pFrom = luiNgay(pTo, 399);
  try {
    // TA: mọi phiếu chưa trả xong (mọi tháng, mọi quán) — lần trả kho gộp mọi phiếu Chủ đã tích (mỗi tháng trả một lần, tệp 319)
    [nh, tt, TA, LO, khong, GC] = await Promise.all([rpc('app_nh_list', { p_month: thang, p_branch: cn }), rpc('app_hh_tt', { p_month: thang, p_branch: cn }),
      can('ke_toan') ? rpc('app_hh_tt', { p_month: null, p_branch: null }).catch(() => false) : null, rpc('app_gh_lech_open', { p_branch: cn }).catch(() => null),
      csKhac(), rpc('app_gh_control', { p_branch: cn, p_month: thang, p_from: pFrom, p_to: pTo, p_kind: 'giao' }).catch(() => null)]);
  } catch (e) {
    return { title: 'Hàng hoá', html: html`${HH_CSS}${BUOC_CSS}${CSS}<div class="hh-wrap" id="ivt-page">${head}<div class="alert warn" id="ivt-loi">Chưa đọc được danh sách phiếu: ${e.message || 'lỗi mạng'}. <button type="button" class="btn sm" id="ivt-lai">Thử lại</button></div></div>`,
      mount() { $('#ivt-lai')?.addEventListener('click', () => rerender()); } };
  }
  CHU = !!(tt && tt.can_tick);
  // Quản lý cơ sở (vai ql) chỉ thấy phiếu của cơ sở được giao việc hàng (tệp 301). Rà soát 19/12: trước đây lọc theo danh sách trả kho
  //  (máy chủ lọc theo quyền tiền) nên quản lý chỉ được giao việc hàng, không giao tiền, không thấy phiếu nào.
  const okCs = (d) => !khong.has(Number(d.branch_id));
  const brsCs = brs.filter((b) => !khong.has(Number(b.id))); const brsXem = brsCs.length ? brsCs : brs;   // 22/12: thẻ cơ sở chỉ quán được giao (như danh sách phiếu)
  const FU = (GC && GC.done) || [];
  const vai = CHU ? 'chu' : can('ke_toan') ? 'kt' : can('doi_soat') ? 'ql' : '';
  const P = ghepPhieu({ rows: ((nh && nh.rows) || []).filter(okCs) }, tt, FU); const T = tongHop(P); const L = locPhieu(P, xem, vai);
  // "Việc của tôi" gom mọi tháng (rà soát 19/12): tháng khác còn phiếu thiếu bước / còn món chờ / chưa trả → đọc thêm danh sách tháng đó (tối đa 6 tháng, tháng mới trước)
  const taCs = ((TA && TA.rows) || []).filter((r) => cn == null || Number(r.branch_id) === cn);
  const thangs = thangKhac(thang, [...((nh && nh.open) || []), ...(LO || [])].filter(okCs), taCs).slice(0, 6);
  const KH = (await Promise.all(thangs.map((m) => Promise.all([rpc('app_nh_list', { p_month: m, p_branch: cn }), rpc('app_hh_tt', { p_month: m, p_branch: cn })])
    .then(([a, b]) => ({ m, L: locPhieu(ghepPhieu({ rows: ((a && a.rows) || []).filter(okCs) }, b, FU), 'toi', vai) }), () => null)))).filter((k) => k && k.L.length);
  const CN = P.filter((p) => p.choNhap); const nToi = locPhieu(P, 'toi', vai).length + KH.reduce((t, k) => t + k.L.length, 0);
  const mo = Number(params.mo) || 0;
  const today = String((tt && tt.today) || thang);
  const o = (k, ten, x, phu) => html`<div class="ivt-t" data-k="${k}"><span>${ten}</span><b>${vnd(x.tien)}</b><span>${x.so} phiếu${phu || ''}</span></div>`;
  // thanh "Việc cần làm": đúng các nút của danh sách cũ theo quyền (anh Tiến 17/12: trang mới thay hẳn 3 thẻ cũ)
  const kt = can('ke_toan'); const qlq = can('doi_soat');
  const nLech = (LO || []).length; const nOwe = (LO || []).reduce((t, d) => t + ((d.thieu || []).length), 0);
  const viecs = html`<nav class="card ivt-viecs" id="ivt-viecs" style="padding:10px 12px" aria-label="Việc cần làm"><span class="st-meta">Việc cần làm:</span>
      ${kt ? html`<a class="btn sm" id="ivt-px" href="${PX}">+ Tải hoá đơn của kho</a>` : html`<a class="btn sm secondary" id="ivt-px" href="${PX}">Phiếu xuất: tra cứu</a>`}
      <a class="btn sm secondary" id="hh-tao" href="${qs(PHIEU, { tao: 1, cn: cn ?? '' })}">+ Tạo phiếu giao không hoá đơn</a>
      <a class="btn sm secondary" id="hh-dsmon" href="${qs(PHIEU, { ds: 1 })}">Danh sách hàng hoá</a>
      <a class="btn sm secondary" href="${KS}">Kiểm soát món lệch</a>
      <a class="btn sm secondary" id="ivt-lech" href="${qs(CU, { xem: 'lech', cn: cn ?? '' })}">Còn hàng lệch${LO === null ? '' : ` (${nLech})`}</a>
      ${can('chot_ca') && nOwe ? html`<a class="btn sm secondary" id="hh-bu-link" href="${qs(GB, { cn: cn ?? '' })}">Kho còn nợ ${nOwe} món — nhận hàng giao bù ›</a>` : ''}</nav>`;
  const loc = html`<section class="card stack" style="gap:8px;padding:12px 14px">
      <nav class="branch-tabs" aria-label="Cơ sở" id="ivt-cs"><a class="${cn === null ? 'on' : ''}" href="${q({ cn: '', mo: '' })}">Tất cả</a>${brsXem.map((b) => html`<a class="${b.id === cn ? 'on' : ''}" href="${q({ cn: b.id, mo: '' })}">${b.code}</a>`)}</nav>
      <label class="field hh-thang"><span>Tháng (theo ngày phiếu xuất)</span><select class="input" id="ivt-thang">${thangSel(thang, today).map((m) => html`<option value="${m}" ${m === thang ? 'selected' : ''}>Tháng ${thg(m)}</option>`)}</select></label></section>`;
  const tong = html`<section class="ivt-tong" id="ivt-tong">${o('tong', `Tổng tiền hàng tháng ${thg(thang)}`, T.tong)}${o('tra', 'Trả được (chưa trả)', T.traDuoc)}${o('vuong', 'Còn vướng', T.vuong)}${o('datra', 'Đã trả kho', T.daTra)}</section>`;
  const dai = html`<div class="st-meta" id="ivt-chu">Trả được = đủ bước và kế toán đã tích <b>Đã nhập kho IVT</b> (bước 5). Còn ${CN.length} phiếu chờ kế toán nhập kho IVT. Mỗi tháng trả kho một lần.</div>`;
  // ---- trả kho (tệp 319): Chủ tích trong dòng; lần trả lấy MỌI phiếu Chủ đã tích chưa trả (mọi tháng, mọi quán) vì mỗi tháng chỉ trả một lần
  const taLoi = TA === false;   // 18/12: danh sách mọi tháng đọc lỗi → trang vẫn hiện phiếu tháng, Chủ thấy báo, Trả kho khoá
  const da = ((TA && TA.rows) || []).filter((r) => r.tick && !r.tra);
  const tongDa = da.reduce((t, r) => t + Number(r.total || 0), 0);
  const con = P.filter((p) => p.traDuoc && !(p.ct || {}).tick);   // "Tích hết": phiếu trả được đang hiện (tháng + cơ sở đang lọc)
  const conTien = con.reduce((t, p) => t + Number(p.tien || 0), 0);
  const lhp = (tt && tt.lhp) || {}; const noLhp = Number((tt && tt.no_lhp) || 0);
  const buLy = !da.length ? '' : da.some((r) => r.branch_id !== lhp.id) ? `Bù trừ chỉ dùng cho phiếu của ${lhp.code}` : noLhp <= 0 ? `Kho không nợ ${lhp.code}` : tongDa > noLhp ? `Vượt số kho đang nợ ${lhp.code} (${vnd(noLhp)}) — bỏ bớt tích` : '';
  const thangDa = [...new Set(da.map((r) => String(r.work_date).slice(0, 7)))].sort().map(thg).join(', ');
  // "Bỏ tích" (rà soát 19/12): chỉ phiếu đã tích của tháng + cơ sở đang xem, có hỏi lại (trước đây bỏ cả mọi tháng, mọi cơ sở, không hỏi)
  const dx = daXem(da, thang, cn); const cnTen = cn == null ? '' : (brs.find((b) => b.id === cn) || {}).code || '';
  const dxTen = `tháng ${thg(thang)}${cnTen ? ' · ' + cnTen : ''}`;
  const pay = CHU || (tt && tt.can_bu && da.length) ? html`<section class="ivt-pay" id="ivt-pay">${taLoi ? html`<div class="alert warn" id="ivt-ta-loi">Chưa đọc được danh sách phiếu đã tích (mọi tháng, mọi cơ sở) — tải lại trang rồi mới trả kho.</div>` : ''}<div class="tt-sum" id="tt-sum"><div class="tt-sum-t"><span>Chủ đã tích để trả kho (mọi tháng, mọi cơ sở)</span><b>${da.length} phiếu · ${vnd(tongDa)}</b>
        <span class="tt-sum-q">${da.length ? `${theoQuan(da)} · phiếu tháng ${thangDa}` : CHU ? 'Tích ô đầu dòng các phiếu trả được rồi bấm Trả kho — mỗi tháng trả một lần.' : 'Chỉ Chủ tích phiếu và trả kho.'}</span></div>
      <div class="tt-sum-n">${CHU ? html`<button type="button" class="btn" id="tt-tra" ${da.length ? '' : 'disabled'}>Trả kho ${vnd(tongDa)}</button>` : ''}
        ${tt && tt.can_bu && da.length ? html`<button type="button" class="btn secondary" id="tt-bu" ${buLy ? 'disabled' : ''} title="${buLy}">Bù trừ với tiền kho nợ ${lhp.code}</button>${buLy ? html`<span class="tt-sum-q" id="tt-bu-ly">${buLy}</span>` : ''}` : ''}</div></div>
      ${CHU && (con.length || dx.length) ? html`<div class="tt-het" id="tt-het-bar">${con.length ? html`<button type="button" class="btn sm" id="tt-het">✓ ${da.length ? 'Tích thêm' : 'Tích hết'} ${con.length} phiếu ${da.length ? 'còn lại' : 'trả được'} · ${vnd(conTien)}</button>` : ''}${dx.length ? html`<button type="button" class="btn sm secondary" id="tt-bohet">Bỏ tích ${dx.length} phiếu ${dxTen}</button>` : ''}</div>` : ''}</section>` : '';
  const tabs = html`<nav class="branch-tabs" id="ivt-xem" aria-label="Lọc">${[['all', 'Tất cả', P.length], ['toi', 'Việc của tôi', nToi], ['vuong', 'Còn vướng', T.vuong.so], ['tra', 'Trả được', T.traDuoc.so], ['chonhap', 'Chờ nhập kho IVT', CN.length]].map(([k, t, n]) => html`<a class="${xem === k ? 'on' : ''}" href="${q({ xem: k === 'all' ? '' : k, mo: '' })}">${t} (${n})</a>`)}</nav>`;
  const nhom = (m, ps) => html`<div class="ivt-nhom">Phiếu tháng ${thg(m)}</div>${ps.map((p) => dong(p, can, p.id === mo))}`;
  const KX = xem === 'toi' ? KH : [];   // thẻ Việc của tôi: thêm nhóm các tháng khác còn việc
  const ds = L.length || KX.length ? html`<section class="ivt-list" id="ivt-list">${L.length ? nhom(thang, L) : ''}${KX.map((k) => nhom(k.m, k.L))}</section>`
    : html`<div class="card st-meta" id="ivt-rong" style="padding:20px;text-align:center">${xem === 'toi' ? 'Không còn việc nào chờ bạn.' : P.length ? 'Không có phiếu nào ở mục này.' : `Chưa có phiếu nào trong tháng ${thg(thang)}.`}</div>`;
  return {
    title: 'Hàng hoá',
    html: html`${HH_CSS}${TT_CSS}${BUOC_CSS}${CSS}<div class="hh-wrap" id="ivt-page">${head}${viecs}${loc}${tong}
      ${dai}${pay}
      ${tabs}${ds}${tongBang(tt, thang)}</div>`,
    mount() {
      [...P, ...KX.flatMap((k) => k.L)].forEach((x) => PS.set(x.id, x));
      $$('#ivt-page .bu-ds').forEach((el) => signLinks(el));   // ảnh giao bù trong dòng Hàng thiếu (tệp 322)
      $('#ivt-page')?.addEventListener('click', soatBam);
      $('#ivt-thang')?.addEventListener('change', (e) => { location.hash = q({ thang: e.target.value, mo: '' }); });
      // Chủ tích / bỏ tích từng phiếu ngay trong dòng
      $$('#ivt-page input.tt-chk').forEach((c) => c.addEventListener('change', async () => {
        const id = Number(c.closest('[data-id]').dataset.id); c.disabled = true;
        try { await rpc('app_hh_tick', { p_ids: [id], p_on: c.checked }); rerender(); }
        catch (e) { c.checked = !c.checked; c.disabled = false; showSaved(e.message, true); }
      }));
      const nhieu = (nut, ids, on) => nut?.addEventListener('click', async () => {
        nut.disabled = true;
        try { await rpc('app_hh_tick', { p_ids: ids, p_on: on }); rerender(); }
        catch (e) { nut.disabled = false; showSaved(e.message, true); }
      });
      nhieu($('#tt-het'), con.map((p) => p.id), true);
      $('#tt-bohet')?.addEventListener('click', async (e) => { const nut = e.currentTarget;
        if (!confirm(`Bỏ tích ${dx.length} phiếu đã tích của ${dxTen}?\nPhiếu tháng khác, cơ sở khác vẫn giữ tích.`)) return;
        nut.disabled = true;
        try { await rpc('app_hh_tick', { p_ids: dx.map((r) => r.id), p_on: false }); rerender(); }
        catch (er) { nut.disabled = false; showSaved(er.message, true); } });
      // hộp Trả kho / Bù trừ: kiểm trước các phiếu đã tích có món thiếu kế toán đóng mà không có hàng bù (chỉ báo đỏ để xem lại, không khoá nút)
      const hop = (nut, mo2) => nut?.addEventListener('click', async () => { if (nut.dataset.dang) return; nut.dataset.dang = '1'; nut.disabled = true; let canh;
        try { canh = await canhDa(da, thang); } catch (_) { canh = { loi: true }; } finally { delete nut.dataset.dang; nut.disabled = false; }
        mo2(da, tt, () => rerender(), canh); });
      hop($('#tt-tra'), traKhoHop); hop($('#tt-bu'), buTruHop);
      // bấm vào bước nào thì mở dòng và hiện thông tin của bước đó; bấm chỗ khác trên dòng thì hiện bước đang đứng
      const chon = (row, k) => { const pn = row.querySelector(`.ivt-p[data-p="${k}"]`); if ((k === 'nhan' || k === 'ql' || k === 'kt') && pn && !pn.dataset.ky) { pn.dataset.ky = '1'; row.dataset.anh = '1'; signLinks(pn); } row.dataset.p = k; row.querySelectorAll('.ivt-p').forEach((x) => { x.hidden = x.dataset.p !== k; }); row.querySelectorAll('.ivt-b').forEach((x) => x.classList.toggle('chon', x.dataset.b === k)); };
      document.querySelectorAll('#ivt-page .ivt-row').forEach((row) => {
        const mac = row.querySelector('.ivt-bs')?.dataset.mac || 'phieu';
        if (row.open) chon(row, mac);
        row.querySelector('summary').addEventListener('click', (e) => {
          if (e.target.closest('.tt-c')) return;   // ô tích trả kho: không mở / đóng dòng
          const b = e.target.closest('.ivt-b');
          if (b) { e.preventDefault(); if (row.open && row.dataset.p === b.dataset.b) { row.open = false; b.classList.remove('chon'); } else { row.open = true; chon(row, b.dataset.b); } }
          else if (!row.open) chon(row, mac); else row.querySelectorAll('.ivt-b').forEach((x) => x.classList.remove('chon'));
        });
      });
    },
  };
}
