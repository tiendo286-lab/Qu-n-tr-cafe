// Chốt tháng › Đối soát lương HRM (#/quan-ly/chot-thang/luong-ngay?thang=&ngay=&xem=) — Chủ + Quản lý tổng. File HRM là chuẩn trả lương; trang so web với HRM
// TỪNG NGÀY rồi chốt ngày (anh Tiến chốt 18/12/2026 "chốt toàn bộ phần đối soát lương" — bản thiết kế chốt lương theo ngày; phần việc 4 lên giao diện 19/12):
//   thẻ Theo ngày = dòng Việc hôm nay + dải ngày (⚪ 🟠 🔵 🔒 ✅ 🔴) + một ngày: 3 khối ca × đủ 4 cơ sở, cột Xử lý (nút chọn · ô tích tím việc máy · ✓ + Hoàn tác),
//   thanh Chốt ngày ở cuối (../bln_ngay.js, phép tính ../bln_ngay_tinh.js); thẻ Theo nhân viên (bảng cũ — phần việc 13 làm lại); thẻ Cuối tháng 4 bước
//   (6 khoản ngoài ca · 7 kiểm tra lần cuối · 8 Chốt tháng · 9 anh tự gửi phiếu lương; file phiếu dự phòng gập lại — ../bln_cuoi.js, ../bln_cuoi_tinh.js). Bỏ 19/12: khung Chốt tuần, lịch 31 ô kiểu cũ,
//   thanh tuần + dòng con "└ Máy sửa HRM", bảng 15 cột. Số liệu: app_bc_luong_ngay (tệp 304) + app_bang_cong + app_bc_hrm + file Báo cáo lương (app_bc_hrm_file) +
//   app_bln_thang (mục ngày: duyệt xong, file đủ mới, đã chốt, máy đang sửa). Không tính lại luật lương ở đây (vùng khoá 2) — chỉ hiện, khoá, chốt.
import { docTrang } from '../bang_cong_hrm.js?v=2026.12.18.10';
import { nhoDoc, nhoGhi } from '../bang_cong_hrm_nho.js?v=2026.12.18.10';
import { docLuongHrm, docMauHrm, dyK, fileHrm, phieuHrm, phieuTrangThai } from '../bang_cong_hrm_tinh.js?v=2026.12.18.10';
import { CUOI_CSS, apDungGhep, cuoiHtml, dsPhieu, ganBu, ghepHtml, phieuTaiHtml, phieuTich, sach, taiVe } from '../bln_cuoi.js?v=2026.12.18.10';
import { boFile, buoc7, buocCuoi, csNhieu, maHrm, ngayCuoi, oKhoan } from '../bln_cuoi_tinh.js?v=2026.12.18.10';
import { LUONG_LECH, theoNhanVien, locNhanVien, bangLuongNgay, thongCaChotHrm, THU_TOI_DA, khoaThua, tepSo } from '../bang_luong_ngay_tinh.js?v=2026.12.18.10';
import { khoaBoTich, sauTinh, soChot, viecNgay, viecThang } from '../bln_ngay_tinh.js?v=2026.12.18.10';
import { NGAY_CSS, cacTrang, daiHtml, goiChot, ngayHtml, ngayMo, viecNayHtml } from '../bln_ngay.js?v=2026.12.18.10';
import { kiemThang } from '../bln_kiem.js?v=2026.12.18.10';
import { tenViec } from '../bln_sau_tinh.js?v=2026.12.18.10';
import { xlsx } from '../excel.js?v=2026.12.18.10';
import { mayLo } from '../hrm_tuan_tinh.js?v=2026.12.18.10';
import { ctCss } from '../hrm_ct.js?v=2026.12.18.10';
import { rpc } from '../sb.js?v=2026.12.18.10';
import { $, dialog, flash, html, loadScript, raw, str } from '../ui.js?v=2026.12.18.10';
import { render as rerender } from '../app.js?v=2026.12.18.10';
import { hrmSyncHtml, mountHrmSync } from '../hrm_sync.js?v=2026.12.18.10';

export const perm = 'bao_cao';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN'), h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const so = (n) => (n ? vnd(n) : '—');
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const NHAN = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'], tm: ['trả ngoài', 'tm'], ft: ['lương tháng', 'ft'], xem: ['chấm trên HRM', 'ft'], tv: ['thử việc · không lương', 'hr'], nv: ['nghỉ việc · không lương', 'hr'], kdb: ['kế toán · không tính định biên, không báo lệch', 'hr'] };
const CSS = html`<style>
#bln { font-size: 14px; }
#bln .bln-cuoi2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } #bln .bln-cu { border: 1px solid var(--line, #e6ded3); border-radius: 10px; padding: 10px 12px; } #bln .bln-cu h3 { margin: 0 0 8px; font-size: 15px; }
#bln .bln-kt-con { color: #8a5a00; }
#bln .bln-may { margin-left: 6px; font-weight: 600; font-size: 12px; color: #8a5a00; } #bln .bln-may.ok { color: #137333; } #bln .bln-may.do { color: #b3261e; } #bln .bln-may.xanh { color: #1f6feb; }
#bln .bln-dy { display: inline-flex; align-items: center; gap: 4px; margin-left: 6px; font-weight: 400; color: #3b2a00; cursor: pointer; white-space: nowrap; } #bln .bln-dy input { width: 16px; height: 16px; }
#bln .bln-tag.bu { background: #e6f0fb; color: #1f4f82; }
@media (max-width: 900px) { #bln .bln-cuoi2 { grid-template-columns: 1fr; } }
#bln .bln-box { background: var(--card, #fff); border: 1px solid var(--line, #e6ded3); border-radius: 12px; padding: 14px 16px; margin: 12px 0; }
#bln .bln-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
#bln .bln-cuon { overflow-x: auto; }
#bln table.bln-t { border-collapse: collapse; table-layout: fixed; width: 100%; min-width: 1060px; font-size: 12.5px; }
#bln .bln-t th, #bln .bln-t td { border-bottom: 1px solid #eee5da; padding: 6px 5px; text-align: right; vertical-align: top; white-space: nowrap; }
#bln .bln-t td.t, #bln .bln-t td.bln-chu, #bln .bln-t td.bln-vr { white-space: normal; overflow-wrap: anywhere; }
#bln .bln-t th { background: #faf6f0; font-weight: 600; color: #5a4d43; font-size: 12px; }
#bln .bln-t .t { text-align: left; }
#bln .bln-t th.g { background: #efe7dc; text-align: center; }
#bln .bln-t .h { background: #f3f7fb; }
#bln .bln-t th.hg { background: #e3edf7; text-align: center; }
#bln .bln-t tr.l td { background: #fff3f2; } #bln .bln-t tr.l td.h { background: #fbe9e7; }
#bln .bln-t tr.p td { background: #fffaf0; } #bln .bln-t tr.p td.h { background: #fdf3dc; }
#bln .bln-t tr.c td { background: #f2f6fa; } #bln .bln-t tr.c td.h { background: #e8eff6; }
#bln .bln-t tr.cs td { background: #f4ede3; font-weight: 700; text-align: left; color: #5a4d43; font-size: 13.5px; padding-top: 8px; padding-bottom: 8px; }
#bln .bln-t tr.cs td .bln-cs { font-size: 17px; color: #3d3029; margin-right: 2px; }
#bln .bln-t tr.phieu td { padding-top: 4px; padding-bottom: 4px; font-size: 12px; } #bln .bln-t tr.phieu td.t:first-child { padding-left: 18px; white-space: normal; }
#bln .bln-t tr.phieu.tr td { background: #fdf8f8; } #bln .bln-t tr.phieu.tr td:first-child, #bln .bln-t tr.phieu.tr td.h:nth-last-child(2) { color: #a02a1f; }
#bln .bln-t tr.phieu.cg td { background: #f6faf6; } #bln .bln-t tr.phieu.cg td:first-child, #bln .bln-t tr.phieu.cg td.h:nth-last-child(3) { color: #2f6b2a; }
#bln .bln-t tr.phieu td.h { background: #f3f7fb; }
#bln .bln-xem { display: flex; gap: 6px; margin: 4px 0 10px; } #bln .bln-xem button { font: inherit; font-weight: 600; padding: 7px 16px; border-radius: 999px; border: 1px solid #d9cfc2; background: #fff; color: #3d3029; cursor: pointer; } #bln .bln-xem button.on { background: #6b4f3a; border-color: #6b4f3a; color: #fff; }
#bln table.bln-nv { min-width: 1460px; } #bln .bln-nv tr.nvp td { font-weight: 600; cursor: pointer; } #bln .bln-nv tr.nvp td.t:first-child::before { content: '▸ '; color: #8a7f74; } #bln .bln-nv tr.nvp.mo td.t:first-child::before { content: '▾ '; }
#bln .bln-nv tr.nvca td { background: #fbf7f1; font-size: 12px; } #bln .bln-nv tr.nvca td.h { background: #f1f5fa; } #bln .bln-nv tr.nvca td.t:first-child { padding-left: 20px; }
#bln .bln-nv tr.loc td { background: #faf6f0; padding-top: 3px; padding-bottom: 5px; } #bln .bln-nv tr.loc td.h { background: #eef3f8; } #bln .bln-nv select { font: inherit; font-size: 11px; padding: 1px 0; border: 1px solid #cdbfae; border-radius: 6px; background: #fff; width: 100%; max-width: 110px; }
#bln .bln-nv select.dang { border-color: #2a4f7a; background: #eaf1f8; font-weight: 700; } #bln .bln-nv .pc { color: #7a6e64; } #bln .bln-nv a[data-den] { color: #2a4f7a; }
#bln .bln-them { font: inherit; font-size: 11.5px; padding: 1px 8px; margin-top: 4px; border-radius: 999px; border: 1px dashed #b9ada1; background: #fff; color: #5c5148; cursor: pointer; white-space: nowrap; }
#bln .bln-t tr.phieu.web td.t:nth-child(4) { white-space: nowrap; }
#bln .bln-t tr.cadai td { background: #faf6ef; text-align: left; color: #6b5d52; font-size: 12.5px; font-style: italic; padding-top: 5px; padding-bottom: 5px; white-space: normal; }
#bln .bln-db { display: inline-block; border-radius: 999px; padding: 1px 9px; font-size: 12px; font-weight: 700; font-style: normal; white-space: nowrap; }
#bln .bln-db.thieu { background: #b42318; color: #fff; } #bln .bln-db.thua { background: #f59e0b; color: #3b2a00; } #bln .bln-db.du { background: #dcefdc; color: #24502a; font-weight: 400; }
#bln .bln-t tr.tg td { font-weight: 700; background: #faf6f0; font-size: 11.5px; letter-spacing: -.2px; }   /* số tổng lớn (vd 2.615.000) không dính sang cột bên */
#bln div.bln-ca { font-size: 17px; margin: 20px 0 4px; padding: 8px 12px; background: #6b4f3a; color: #fff; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
#bln div.bln-ca span { font-size: 13px; font-weight: 400; }
#bln div.bln-ca .red { color: #ffd0c9; } #bln div.bln-ca .vang { color: #ffe3a3; } #bln div.bln-ca .grn { color: #cfeed2; }
#bln .bln-tag { display: inline-block; border-radius: 10px; padding: 1px 7px; font-size: 11px; font-weight: 600; margin-left: 4px; white-space: nowrap; }
#bln .bln-tag.tm { background: #fff0d6; color: #8a5a00; } #bln .bln-tag.ng { background: #fde2df; color: #a02a1f; } #bln .bln-tag.ho { background: #e4ecfb; color: #2a4f9a; }
#bln .bln-tag.x2 { background: #e8f4e5; color: #2f6b2a; } #bln .bln-tag.ft { background: #ece8f6; color: #4b3a8a; } #bln .bln-tag.hr { background: #e3edf7; color: #2a4f7a; }
#bln .bln-chu { font-size: 12px; color: #7a6e64; text-align: left; }
#bln .bln-nut { font: inherit; font-size: 12px; font-weight: 700; padding: 2px 10px; margin-left: 4px; border-radius: 999px; border: 1px solid #b42318; background: #fff; color: #b42318; cursor: pointer; white-space: nowrap; }
#bln .bln-nut.ch { border-color: #2a4f7a; color: #2a4f7a; } #bln .bln-db.ok { background: #e3edf7; color: #2a4f7a; font-weight: 400; }
#bln .bln-nut.ht { border-color: #b9ada1; color: #5c5148; font-weight: 400; } #bln .bln-nut:disabled { opacity: .5; cursor: default; }
#bln .bln-dd { font-size: 12px; color: #7a6e64; }
dialog:has(#bln-hop) { max-width: 780px; }   /* bảng giờ hai bên cần rộng hơn hộp thường (520px) */
#bln-hop { font-size: 14px; } #bln-hop h3 { margin: 0 0 10px; font-size: 17px; }
#bln-hop table { border-collapse: collapse; width: 100%; min-width: 640px; font-size: 13px; } #bln-hop th, #bln-hop td { border-bottom: 1px solid #eee5da; padding: 7px 6px; text-align: right; vertical-align: top; white-space: nowrap; }
#bln-hop th { background: #efe7dc; font-size: 12px; color: #5a4d43; } #bln-hop .t { text-align: left; white-space: normal; } #bln-hop .h { background: #eef4fa; } #bln-hop th.h { background: #e3edf7; }
#bln-hop .nho { font-size: 12px; color: #7a6e64; font-weight: 400; } #bln-hop .do { font-size: 12px; color: #b3261e; } #bln-hop .hang { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; margin-top: 12px; }
#bln .red { color: #b3261e; font-weight: 600; } #bln .grn { color: #22663a; } #bln .vang { color: #8a5a00; font-weight: 600; } #bln .mo { color: #8a7f74; }
#bln .bln-giua { text-align: center !important; color: #7a6e64; }
#bln .bln-t tr.coct td { border-bottom: 0; } #bln .bln-t tr.hctr td { padding-top: 0; }   /* dòng chi tiết HRM dính liền dòng người (16/12) */
${raw(ctCss('#bln'))}
${raw(NGAY_CSS)}
${raw(CUOI_CSS)}
</style>`;

const thang = (p) => { const nay = new Date(Date.now() + 7 * 3600e3), truoc = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(p || '') ? p : truoc; };   // mặc định: tháng trước (tháng đang chấm lương)
const cacNgay = (m) => { const [y, mm] = m.split('-').map(Number), n = new Date(y, mm, 0).getDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
const dmN = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;

let XONG = new Set(), CAN_BU = false;   // XONG = mọi dấu đã tích của tháng (ô "đồng ý lập" = dyK); CAN_BU = được Bù vào web (tệp 303)
// MAY = phiếu x2 / trừ / phạt của tuần đã Chốt tuần do máy lo trên HRM (phần 3, mayLo): k → { lop, chu, giu }. giu = máy bỏ qua → vẫn có ô tích (anh tự lập như cũ).
let MAY = new Map();
const quenNgan = (h) => html`${h.qi > 0 ? html`<div><span class="bln-tag ng" data-quen="in" title="Quên check-in ${vnd(h.qi)}đ">quên vào</span></div>` : ''}${h.qo > 0 ? html`<div><span class="bln-tag ng" data-quen="out" title="Quên check-out ${vnd(h.qo)}đ">quên ra</span></div>` : ''}`;   // ô hẹp ở bảng theo nhân viên
const quenO = (h) => (h.qi + h.qo ? html`<span data-quenso="${h.qi + h.qo}">${h.qi + h.qo} lần</span><div class="bln-chu" style="font-size:11px">${vnd(h.qTien)}</div>` : so(0));

// ---- bảng theo nhân viên (anh Tiến chốt 10/12): mỗi người một dòng tổng tháng, bấm tên mở từng ca, hàng lọc ngay dưới tiêu đề cột
const LOC_CO = [['', 'Tất cả'], ['co', 'Có'], ['khong', 'Không có']];
const LOC_CH = [['', 'Tất cả'], ['lech', 'Chênh từ 10.000đ'], ['it', 'HRM ít hơn web'], ['nhieu', 'HRM nhiều hơn web']];
const LOC_VIEC = [['', 'Tất cả'], ['lech', 'Còn lệch'], ['phieu', 'Thiếu phiếu'], ['chot', 'Đã chốt'], ['khop', 'Khớp hết']];
const TEN_LOC = { quen: 'Thiếu check in / check out', wPhat: 'Phạt web', wCong: 'Cộng web', wTru: 'Trừ web', hPhat: 'Phạt HRM', hCong: 'Cộng HRM', hTru: 'Trừ HRM', pc: 'Phụ cấp ca', chenh: 'Chênh', viec: 'Còn việc' };
const chenhO = (c, tt) => (c == null ? html`<span class="mo">—</span>` : html`<span class="${Math.abs(c) < LUONG_LECH ? '' : tt === 'lech' ? 'red' : tt === 'phieu' ? 'vang' : ''}">${c > 0 ? '+' : c < 0 ? '−' : ''}${vnd(Math.abs(c))}</span>`);
function nvHtml(B, ml, Lc, mo) {
  const tat = theoNhanVien(B), ds = locNhanVien(tat, Lc), dangLoc = Object.entries(Lc).filter(([k, v]) => v && k !== 'q');
  const chon = (k, opts) => html`<select data-loc="${k}" class="${Lc[k] ? 'dang' : ''}" aria-label="Lọc ${TEN_LOC[k]}">${opts.map(([v, t]) => html`<option value="${v}" ${(Lc[k] || '') === v ? 'selected' : ''}>${t}</option>`)}</select>`;
  const tg = ds.reduce((a, p) => { a.wca += p.w.ca; a.wg += p.w.gio; a.wl += p.w.luong; a.wp += p.w.phat; a.wc += p.w.cong; a.wt += p.w.tru; a.hca += p.h.ca; a.hg += p.h.gio; a.hl += p.h.luong; a.hp += p.h.phat; a.hc += p.h.cong; a.ht += p.h.tru; a.pc += p.h.pc; a.qn += p.h.qi + p.h.qo; a.qt += p.h.qTien; if (p.chenh != null) a.ch += p.chenh; return a; },
    { qn: 0, qt: 0, wca: 0, wg: 0, wl: 0, wp: 0, wc: 0, wt: 0, hca: 0, hg: 0, hl: 0, hp: 0, hc: 0, ht: 0, pc: 0, ch: 0 });
  const nL = ds.filter((p) => p.tt === 'lech').length, nP = ds.filter((p) => p.tt === 'phieu').length;
  const viec = (p) => (p.lech || p.phieu || p.chot ? html`${p.lech ? html`<div class="red">${p.lech} dòng lệch</div>` : ''}${p.phieu ? html`<div class="vang">${p.phieu} dòng thiếu phiếu</div>` : ''}${p.chot ? html`<div class="bln-chu">${p.chot} dòng đã chốt</div>` : ''}` : html`<span class="grn">✓ khớp hết</span>`);
  const coQ = !!B.coQuen;
  const hrmTrong = (n) => html`<td class="h bln-giua" colspan="${n}">${B.coL ? 'không có trong file HRM' : 'chưa có file HRM'}</td>`;
  const dongCa = (r) => { const w = r.web, h = r.hrm || null, tm = r.tienMat || null, lam = r.kieu === 'lam';
    const c = lam && w && w.luong != null && (h || tm) && !r.nhan.includes('ft') ? ((h?.luong || 0) + (tm?.luong || 0) + (h?.cong || 0) - (h?.tru || 0) - (h?.phat || 0)) - (w.luong + w.cong - w.tru - w.phat) : null;
    const viecCa = r.lech.length || r.lechP.length ? html`${r.lech.map((t) => html`<div class="red">${t}</div>`)}${r.lechP.map((t) => html`<div class="vang">${t}</div>`)}` : r.chot?.duyet ? html`<span class="grn">✓ đã chốt theo ${r.chot.theo === 'hrm' ? 'HRM' : 'web'}</span>` : r.tt === 'khop' ? html`<span class="grn">✓ khớp</span>` : html`<span class="mo">không so</span>`;
    return html`<tr class="nvca" data-nvca="${r.d}"><td class="t"><a href="#" data-den="${r.d}">${r.d.slice(8)}/${r.d.slice(5, 7)}</a> · ${r.ca ? `Ca ${r.ca.toLowerCase()}` : 'không theo ca'} · ${r.cs}${r.kieu === 'nghi' ? html` <span class="bln-tag ng">nghỉ</span>` : ''}${r.kieu === 'hrm' ? html` <span class="bln-tag hr">chỉ HRM</span>` : ''}</td>
      <td></td><td>${lam ? h2(w.gio) : '—'}</td><td>${!w ? '—' : lam ? (w.luong != null ? vnd(w.luong) : html`<span class="mo">${r.nhan.includes('ft') ? 'tháng' : '?'}</span>`) : '—'}</td><td>${so(w?.phat)}</td><td>${so(w?.cong)}</td><td>${so(w?.tru)}</td>
      ${h || tm ? html`<td class="h"></td><td class="h">${h2((h?.gio || 0) + (tm?.gio || 0))}</td><td class="h">${(h && h.luong != null) || tm ? vnd((h?.luong || 0) + (tm?.luong || 0)) : '—'}</td><td class="h">${so(h?.phat)}</td><td class="h">${so(h?.cong)}</td><td class="h">${so(h?.tru)}</td><td class="h pc">${so(h?.pc)}</td><td class="h">${h?.qi || h?.qo ? quenNgan(h) : so(0)}</td>` : html`<td class="h bln-giua" colspan="8">— không có ca —</td>`}
      <td>${c == null ? '' : chenhO(c, r.tt === 'lech' ? 'lech' : r.tt === 'phieu' ? 'phieu' : '')}</td><td class="t">${viecCa}</td></tr>`; };
  const nhanP = (p) => p.nhan.map((n) => html` <span class="bln-tag ${NHAN[n][1]}">${NHAN[n][0]}</span>`);
  const dong = (p) => { const m = mo.has(p.g), cls = p.tt === 'lech' ? 'l' : p.tt === 'phieu' ? 'p' : p.tt === 'chot' ? 'c' : '';
    return html`<tr class="nvp ${cls}${m ? ' mo' : ''}" data-nvg="${p.g}" data-tt="${p.tt}" title="Bấm để ${m ? 'gập' : 'mở từng ca'}"><td class="t">${p.code} – ${p.name}${nhanP(p)}</td>
      <td>${p.w.ca || '—'}</td><td>${p.w.ca ? h2(p.w.gio) : '—'}</td><td>${!p.w.ca ? '—' : p.w.coLuong ? vnd(p.w.luong) : html`<span class="mo">${p.nhan.includes('ft') ? 'tháng' : '?'}</span>`}</td><td>${so(p.w.phat)}</td><td>${so(p.w.cong)}</td><td>${so(p.w.tru)}</td>
      ${p.h.co ? html`<td class="h">${p.h.ca || '—'}</td><td class="h">${h2(p.h.gio)}</td><td class="h">${vnd(p.h.luong)}</td><td class="h">${so(p.h.phat)}</td><td class="h">${so(p.h.cong)}</td><td class="h">${so(p.h.tru)}</td><td class="h pc">${so(p.h.pc)}</td><td class="h">${coQ ? quenO(p.h) : html`<span class="mo">?</span>`}</td>` : hrmTrong(8)}
      <td>${chenhO(p.chenh, p.tt)}</td><td class="t">${viec(p)}</td></tr>${m ? p.rows.map(dongCa) : ''}`; };
  return html`<div class="bln-ca" data-xem="nv"><strong>Tháng ${ml} — theo nhân viên</strong><span id="bln-nv-so">${dangLoc.length || Lc.q ? `${ds.length} / ${tat.length} người (đang lọc${dangLoc.length ? `: ${dangLoc.map(([k]) => TEN_LOC[k]).join(', ')}` : ''})` : `${tat.length} người`} · Web ${vnd(tg.wl)}đ | HRM ${vnd(tg.hl)}đ (chưa gồm phụ cấp ca)${nL ? html` · <span class="red">${nL} người còn lệch</span>` : ''}${nP ? html` · <span class="vang">${nP} người thiếu phiếu</span>` : ''}${tg.qn ? html` · <span id="bln-nv-quen">thiếu check in / check out ${tg.qn} lần (${vnd(tg.qt)}đ)</span>` : ''}</span></div>
    ${B.coL && !coQ ? html`<div class="alert warn" id="bln-nv-quen-cu">File Báo cáo lương đang lưu được đọc trước khi tách phạt thiếu check in / check out nên cột Thiếu CC chưa có số — anh tải lại file Báo cáo lương tháng ${ml} một lần.</div>` : ''}
    <div class="bln-cuon"><table class="bln-t bln-nv" id="bln-nv">
      <colgroup>${[13.6, 3.5, 4, 6.2, 4.7, 4.7, 4.3, 3.5, 4, 6.2, 4.7, 4.7, 4.3, 5.4, 6.4, 5.8, 14].map((x) => html`<col style="width:${x}%">`)}</colgroup>
      <tr><th class="g" colspan="7">WEB (phiếu ca đã chốt)</th><th class="hg" colspan="8">HRM (file Báo cáo lương)</th><th class="g" colspan="2">So</th></tr>
      <tr><th class="t">Nhân viên</th><th>Số ca</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th class="h">Số ca</th><th class="h">Giờ</th><th class="h">Lương</th><th class="h">Phạt</th><th class="h">Cộng</th><th class="h">Trừ</th><th class="h">Phụ cấp ca</th><th class="h" style="white-space:normal">Thiếu CC<br><span style="font-weight:400;font-size:11px">20.000đ/lần</span></th><th style="white-space:normal">Chênh<br><span style="font-weight:400;font-size:11px">HRM − Web</span></th><th class="t">Còn việc</th></tr>
      <tr class="loc"><td class="t bln-chu">Lọc ▸ ${dangLoc.length ? html`<a href="#" id="bln-nv-bo">bỏ lọc</a>` : ''}</td><td></td><td></td><td></td><td>${chon('wPhat', LOC_CO)}</td><td>${chon('wCong', LOC_CO)}</td><td>${chon('wTru', LOC_CO)}</td>
        <td class="h"></td><td class="h"></td><td class="h"></td><td class="h">${chon('hPhat', LOC_CO)}</td><td class="h">${chon('hCong', LOC_CO)}</td><td class="h">${chon('hTru', LOC_CO)}</td><td class="h">${chon('pc', LOC_CO)}</td><td class="h">${chon('quen', LOC_CO)}</td><td>${chon('chenh', LOC_CH)}</td><td class="t">${chon('viec', LOC_VIEC)}</td></tr>
      ${ds.length ? ds.map(dong) : html`<tr><td class="bln-giua" colspan="17" id="bln-nv-trong">Không có ai khớp bộ lọc.</td></tr>`}
      <tr class="tg"><td class="t">Cộng ${ds.length} người</td><td>${tg.wca}</td><td>${h2(tg.wg)}</td><td>${vnd(tg.wl)}</td><td>${so(tg.wp)}</td><td>${so(tg.wc)}</td><td>${so(tg.wt)}</td><td class="h">${tg.hca}</td><td class="h">${h2(tg.hg)}</td><td class="h">${vnd(tg.hl)}</td><td class="h">${so(tg.hp)}</td><td class="h">${so(tg.hc)}</td><td class="h">${so(tg.ht)}</td><td class="h">${so(tg.pc)}</td><td class="h">${tg.qn ? html`${tg.qn} lần<div class="bln-chu" style="font-size:11px">${vnd(tg.qt)}</div>` : so(0)}</td><td>${chenhO(tg.ch, '')}</td><td class="t">${nL ? `${nL} lệch` : ''}${nL && nP ? ' · ' : ''}${nP ? `${nP} thiếu phiếu` : ''}</td></tr></table></div>
    <div class="bln-chu" style="margin-top:6px">Chênh = (Lương + Cộng − Trừ − Phạt của HRM, không tính phụ cấp ca) − (Lương + Cộng − Trừ − Phạt của web); người lương tháng / không có số HRM không tính. Bấm tên để mở từng ca, bấm ngày để sang bảng ngày đó (Duyệt, Chốt, + phiếu làm ở bảng ngày).</div>`;
}

export async function render({ params, me }) {
  const dau = html`${CSS}<div class="page-head"><div><h1>Chốt tháng</h1></div></div>`;
  if (!['chu', 'ql_tong'].includes(me?.role)) return { title: 'Đối soát lương HRM', html: html`${dau}<div class="card" id="bln-chu">Trang này chỉ Chủ và Quản lý tổng xem được.</div>` };
  const chu = me?.role === 'chu';
  const month = thang(params.thang), ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  let W = null, loiW = '';
  let CVT = null, BU = null, G = [];   // G = mã thử việc đã ghép với mã HRM (app_bc_ma_ghep)   // BU = app_bc_hrm_bu_ds { can, ds } (tệp 303)
  let BT = null, loiBT = '';   // BT = app_bln_thang { la_chu, hom_nay, nk_thang, thang_chot, ngay: [mục ngày: chua_duyet, file_moi, chot, trang, do_n, may…] } (chốt lương theo ngày)
  let HS = null, loiHS = '';   // HS = app_hrm_so_thang { tuan_chot, so } (tệp 312): tuần đã Chốt tuần + sổ máy sửa HRM của tháng
  const [D, X, H, KT, F] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_bc_hrm', { p_month: month }).catch(() => null), rpc('app_ca_helpers').catch(() => null),
    rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : [])).catch(() => []), nhoDoc(month),
    rpc('app_bc_luong_ngay', { p_month: month }).then((r) => { W = r || []; }).catch((e) => { loiW = e.message || String(e); }),
    rpc('app_cv_thang', { p_month: month }).then((r) => { CVT = r; }).catch(() => {}),
    rpc('app_bc_hrm_bu_ds', { p_month: month }).then((r) => { BU = r; }).catch(() => {}),
    rpc('app_bln_thang', { p_month: month }).then((r) => { BT = r; }).catch((e) => { loiBT = e?.message || String(e); }),
    rpc('app_bc_ma_ghep').then((r) => { G = Array.isArray(r) ? r : []; }).catch(() => {}),
    rpc('app_hrm_so_thang', { p_month: month }).then((r) => { HS = r; }).catch((e) => { loiHS = e.message || String(e); })]);
  apDungGhep(W, D, G);   // ghép mã TV → mã HRM trước khi so / lập phiếu
  const NN = [...(H?.outside || []), ...(H?.outside_hidden || [])].map((x) => Number(x.id));
  let KTs = KT, P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs });
  let L = F?.luong?.data || null, meta = F?.luong || null, B = null;
  const duyet = new Set((X?.xong || []).filter((k) => /^bl[ntcdhv]:/.test(String(k))));   // ca lệch giờ / lương anh đã bấm Duyệt
  XONG = new Set((X?.xong || []).map(String));
  let mau = {}, nMau = 0, FX = null;   // file mẫu HRM (email nhân viên) anh chọn để xuất file phiếu — chỉ trên máy này; FX = các file phiếu (fileHrm)
  // Định biên cần của từng ca lấy từ app_cv_thang (tệp 229, Cài đặt › Định biên). Số người CÓ MẶT lấy theo HRM (anh Tiến 10/12: "người đi làm lấy dữ liệu theo hrm"):
  // người có chấm công vào trên HRM ở ca đó + người trả ngoài web ghi đi làm (anh chọn "Tính cả người trả ngoài") + người anh đã tích Thử việc ở ca đó (anh: "vẫn phải tính đủ định biên chứ"). Chưa có file HRM thì không so.
  const CAN = new Map((Array.isArray(CVT) ? CVT : []).map((x) => [`${x.date}|${x.shift}|${x.branch}`, Number(x.need) || 0]));
  const db = (d, ca, cs) => { const k = `${d}|${ca}|${cs}`; if (!B?.coL) return null;
    if (!CAN.has(k)) { const hrm = B.hrmCo[k] || 0, tm = B.tmCo[k] || 0, tv = B.tvCo?.[k] || 0, nv = B.nvCo?.[k] || 0, ch = B.chCo?.[k] || 0; return { need: null, hrm, tm, tv, nv, ch, have: hrm + tm + tv + nv + ch, diff: 0, st: 'khong', k: '', ok: false }; }   // ca không có định biên (Lela Box): chỉ đếm người
    const need = CAN.get(k), hrm = B.hrmCo[k] || 0, tm = B.tmCo[k] || 0, tv = B.tvCo?.[k] || 0, nv = B.nvCo?.[k] || 0, ch = B.chCo?.[k] || 0, diff = hrm + tm + tv + nv + ch - need, kt = khoaThua(d, ca, cs, diff);
    return { need, hrm, tm, tv, nv, ch, have: hrm + tm + tv + nv + ch, diff, st: diff < 0 ? 'thieu' : diff > 0 ? 'thua' : 'du', k: kt, ok: diff !== 0 && duyet.has(kt) }; };   // ok = ca thừa / thiếu anh đã bấm Đồng ý → không báo nữa
  const dbNgay = (d) => { const o = { thieu: 0, thua: 0, co: false, ct: [] }; for (const ca of ['Sáng', 'Chiều', 'Tối']) for (const cs of ['LHP', 'ĐK', 'HS', 'LL', 'LLB']) { const x = db(d, ca, cs); if (!x || x.need == null) continue; o.co = true;
      if (x.st === 'thieu' && !x.ok) { o.thieu -= x.diff; o.ct.push(`${cs} ${ca} thiếu ${-x.diff}`); } else if (x.st === 'thua' && !x.ok) { o.thua += x.diff; o.ct.push(`${cs} ${ca} thừa ${x.diff}`); } } return o; };
  const kt = D?.khoa || null, daChot = !!(kt?.qua_han && !kt?.mo);
  // Ca chỉ có trên HRM mà anh đã "Chốt theo HRM" cũng tính phụ cấp thông ca (anh Tiến 11/12, cách 1): tính bảng một lần, ghép ca đó vào thông ca, lập lại phiếu rồi tính bảng lần hai.
  const bang = () => bangLuongNgay({ W, L, D, P, T: phieuTrangThai(P, L).T, thang: month, duyet: [...duyet], thuKhac: thuKhac || {}, tep: tepSo(meta?.at) });
  const tinh = () => { P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs }); B = W ? bang() : null;
    if (B) { const tc0 = X?.thong_ca || [], tc = thongCaChotHrm(B, W, tc0); if (tc !== tc0) { P = phieuHrm(D, { ...(X || {}), thong_ca: tc, ngoai: NN, khoan: KTs }); B = bang(); } }
    CAN_BU = !!BU?.can && !daChot; if (B) ganBu(B, BU?.ds || []);
    // phần 3 (16/12): phiếu tuần đã Chốt tuần do máy lo — không ô tích, không vào file Cuối tháng (kể cả đã tích từ trước — Review Focus 4)
    if (B && L) { const { T: Tm, hrmLe } = phieuTrangThai(P, L); MAY = mayLo({ P, T: Tm, hrmLe, L, B, tuanChot: HS?.tuan_chot || [], so: HS?.so || [], khoa: daChot }); } else MAY = new Map();
    // + mọi phiếu có việc sổ còn sống (máy đang lập / đã lập / lỗi / đang hoàn lại — việc theo ngày, khoản ngoài ca): không vào file dự phòng (R10 mở rộng, phần việc 12)
    MAYK = new Set([...[...MAY].filter(([, m]) => !m.giu).map(([k]) => k), ...boFile(HS?.so)]); XF = new Set([...XONG].filter((x) => ![...MAYK].some((k) => dyK(k) === x)));
    FX = B && L ? fileHrm(P, L, mau, XONG, B.tu, MAYK) : null;
    // việc máy sửa HRM của cả tháng (phần việc 4): tính thẳng từ số liệu trang — ô tích tím ở cột Xử lý của từng ngày
    if (B && L) { const { T: Tv, hrmLe } = phieuTrangThai(P, L); V = viecThang({ P, T: Tv, hrmLe, L, B, month, daChot, tcNgay: tcNgay() }); } else V = { viec: [], bo: [], khop: [] }; };
  let MAYK = new Set(), XF = new Set(), V = { viec: [], bo: [], khop: [] };   // MAYK = khoá phiếu máy lo (không ô tích) · XF = dấu đồng ý trừ phiếu máy lo
  // ca thử việc đã tích ở tháng trước / tháng sau (thử việc có thể vắt qua hai tháng) — chỉ đọc khi anh bấm nút lần đầu
  let thuKhac = null;
  const docThuKhac = async () => { if (thuKhac) return thuKhac; const o = {}, [y, m] = month.split('-').map(Number), kia = [new Date(Date.UTC(y, m - 2, 1)), new Date(Date.UTC(y, m, 1))].map((d) => d.toISOString().slice(0, 7));
    for (const t of kia) { const x = await rpc('app_bc_hrm', { p_month: t }).catch(() => null); for (const k of x?.xong || []) { const p = /^blt:(\d+):/.exec(String(k)); if (p) o[p[1]] = (o[p[1]] || 0) + 1; } }
    thuKhac = o; return o; };
  // ---- trang ngày (../bln_ngay.js): mục ngày của máy chủ, trạng thái mọi ngày (dải ngày), ngày đang xem
  const ds = cacNgay(month), MUC = new Map((BT?.ngay || []).map((x) => [x.d, x])), DOC = new Map();   // DOC = app_bln_ngay_doc của ngày đã chốt (sổ máy của ngày)
  const homNay = BT?.hom_nay || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), khoaThang = !!BT?.thang_chot || daChot;
  // ngày được lập phiếu tiền ăn thông ca (phần việc 7): ngày chốt bằng nút + mọi ngày chưa chốt (ngày nào cũng có thể mở xem) — không lấy ngày từ Chốt tuần cũ
  const tcNgay = () => new Set(ds.filter((d) => { const c = MUC.get(d)?.chot; return !c || c.nguon === 'nut'; }));
  const rowsOf = (d) => B?.ngay?.[d]?.rows || [];
  const ctxNgay = (d) => ({ d, duyet: XONG, boTich: XONG, thuKhac: thuKhac || {}, dem: B, can: CAN, V: viecNgay(V, d) });
  const trangAll = () => (B ? cacTrang({ ds, homNay, muc: (d) => MUC.get(d), rowsOf, ctxOf: ctxNgay }) : []);
  tinh();
  let TT = trangAll(), ngay = ds.includes(params.ngay) ? params.ngay : ngayMo(TT, homNay, ds), loc = 'tat', moDong = null;
  const moCs = new Set();   // cơ sở khớp hết mà anh bấm Mở (khoá 'ca|cơ sở')
  const moLs = new Set();   // ngày đã chốt: dòng đang mở "Lịch sử HRM ca này" (khoá dòng)
  const luc = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(t || ''); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}` : (t || ''); };
  // thẻ Cuối tháng 4 bước (phần việc 12, anh Tiến chốt 18/12): bước 6 khoản ngoài ca (tích "Đẩy lên HRM" = máy lập phiếu, app_bln_khoan_day) · bước 7 kiểm tra lần cuối
  // (buoc7) · bước 8 Chốt tháng (chỉ Chủ, sáng khi bước 7 khớp hết) · bước 9 anh tự gửi phiếu lương; file phiếu nhập HRM cũ gập lại làm đường dự phòng (../bln_cuoi.js)
  const nayThang = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  let FORM = null, KIEM = '', BC = null, xuatMo = false;   // FORM = khung thêm / sửa khoản đang mở · KIEM = kết quả nút Kiểm tra · BC = buocCuoi lần vẽ gần nhất · xuatMo = khung dự phòng đang mở
  // người chọn được ở khung thêm khoản: mọi người có trong bảng công / bảng ca / phiếu của tháng (mã đã ghép mã HRM)
  const nguoiDs = () => { const m = new Map(), them = (e, code, name) => { const k = Number(e); if (!k || !code || m.has(k)) return; m.set(k, { e: k, code: String(code), name: name || '' }); };
    for (const r of D?.rows || []) them(r.employee_id, r.code, r.name); for (const w of W || []) them(w.e, w.code, w.name);
    for (const p of [...(P?.hrm || []), ...(P?.tm || [])]) them(p.employee_id, p.code, p.name); return m; };
  const trangT = () => (L ? phieuTrangThai(P, L, mau, B?.tu).T : null);
  const khOf = (k) => buoc7({ khoan: [k], so: HS?.so || [], P, T: trangT(), xong: XONG }).kh[0];   // trạng thái một khoản (bước 6) — để hỏi lại khi xoá, ô tích khi sửa
  const cuoi = () => { if (!B) return html`<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>`;
    const T = trangT(), tt = ds.map((d) => MUC.get(d)).filter(Boolean), so = HS?.so || [], NG = nguoiDs();
    const b7 = buoc7({ B, ctx: ctxNgay, ngayChot: new Set(ds.filter((d) => MUC.get(d)?.chot)), tt, khoan: KTs, xong: XONG, so, P, T });
    BC = buocCuoi({ tt, b7, khoan: KTs, so, thangChot: khoaThang, homNay });
    const coViec = TT.some((t) => ['can_xu_ly', 'doi', 'san_sang', 'da_chot'].includes(t.trang));
    const dangMo = document.querySelector('#blc-xuat'); if (dangMo) xuatMo = dangMo.open;   // vẽ lại không gập khung dự phòng anh đang mở
    return html`${loiHS ? html`<div class="alert warn" id="bln-may-loi">Chưa lấy được sổ máy sửa HRM (${loiHS}) — trạng thái khoản ở bước 6 chưa đúng, phiếu máy đang lập có thể vào file dự phòng hai lần nếu tải lúc này. Anh tải lại trang.</div>` : ''}
      ${loiBT ? html`<div class="alert error" id="bln-bt-loi">Chưa lấy được trạng thái chốt ngày (${loiBT}) — dòng Hằng ngày và bước 7 chưa đúng; anh tải lại trang.</div>` : ''}
      ${cuoiHtml({ b7, bc: BC, khoan: KTs, ng: NG, nguoi: [...NG.values()].sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true })), form: FORM, sua: !khoaThang, khoaThang,
        moNgay: coViec ? ngayMo(TT, homNay, ds) : null, kiemKq: KIEM, fileLuc: L && meta?.at ? luc(meta.at) : '', ml, month, nayThang, kt, chu, luc, xuatMo, pt: ptHtml(),
        B, F: FX, L, ngayDo: ds.filter((d) => B.ngay[d]?.lech), tich: T ? phieuTich(P, T, XF) : null, nMau })}`; };
  const fileHtml = () => (!L ? html`<div class="alert warn" id="bln-f-chua">Chưa có file Báo cáo lương HRM tháng ${ml} — bảng dưới mới có số của web. Anh chọn file để so.</div>`
    : !L.coTien ? html`<div class="alert warn" id="bln-f-cu">File HRM đang lưu ("${meta?.ten || ''}") được đọc trước khi có bảng này nên <strong>chưa có phần tiền</strong> (lương từng ca, phạt, phụ cấp). Bảng dưới mới so được ca và giờ — anh chọn lại file Báo cáo lương tháng ${ml} một lần là đủ.</div>`
    : html`<div class="alert ok" id="bln-f-ok">Báo cáo lương HRM: "${meta?.ten || ''}"${meta?.at ? ` · tải lên ${luc(meta.at)}` : ''} — có đủ phần tiền.${L.coQuen ? '' : html` <span id="bln-f-quen">Chưa tách phạt Thiếu check in / Thiếu check out — tải lại file Báo cáo lương một lần.</span>`}</div>`);
  let xem = params.xem === 'nv' ? 'nv' : ['cuoi', 'phieu'].includes(params.xem) ? 'cuoi' : 'ngay';   // 'phieu' = thẻ Phiếu sẽ tải cũ, nay ở thẻ Cuối tháng
  const Lp = {};   // lọc của thẻ Phiếu sẽ tải
  const ptHtml = () => { const { ds: a0, daCo } = dsPhieu(P, phieuTrangThai(P, L, mau, B?.tu).T, XF), a = a0.filter((x) => !MAYK.has(x.k)), nMay = a0.length - a.length;   // phiếu tuần đã Chốt tuần do máy lo: không ở đây
    return html`${nMay ? html`<div class="st-meta" id="bln-pt-may">${nMay} phiếu do máy lập trên HRM — không vào file này.</div>` : ''}${phieuTaiHtml({ ds: a, daCo, L: Lp, ml, coFile: !!L })}`; };   // Theo ngày | Theo nhân viên (anh Tiến 10/12), nhớ trên địa chỉ trang (&xem=nv)
  const Lc = {}, moNv = new Set();
  const nutXem = () => html`<div class="bln-xem" role="tablist">${[['ngay', 'Theo ngày'], ['nv', 'Theo nhân viên'], ['cuoi', 'Cuối tháng']].map(([k, t]) => html`<button type="button" id="bln-xem-${k}" class="${xem === k ? 'on' : ''}" aria-selected="${xem === k}">${t}</button>`)}</div>`;
  const ngayO = () => { const t = TT.find((x) => x.d === ngay) || { d: ngay, trang: 'cho_duyet', vi: '', n: { chon: 0, may: 0, do: 0, dang: 0 } };
    return ngayHtml({ d: ngay, t, tt: MUC.get(ngay) || {}, rows: rowsOf(ngay), ctx: ctxNgay(ngay), loc, moCs, moDong, chu, khoaThang, doc: DOC.get(ngay) || null, ds, coFile: !!L?.coTien, moLs }); };
  const ngayTab = () => html`${loiBT ? html`<div class="alert error" id="bln-bt-loi">Chưa lấy được trạng thái chốt ngày (${loiBT}) — chưa chốt được ngày nào; anh tải lại trang.</div>` : ''}
    <div id="bln-viecw">${viecNayHtml(TT, { coChot: !loiBT && !khoaThang })}</div><div class="bln-box" id="bln-daiw">${daiHtml(TT, ngay)}</div><div id="bln-ngayw">${ngayO()}</div>
    <details class="bln-box" id="bln-giai"><summary><strong>Cách đọc trang ngày</strong></summary><div class="st-meta" style="display:flex;flex-direction:column;gap:4px;margin-top:6px">
      <div>⚪ Chờ duyệt (ngày chưa qua, còn buổi chưa duyệt, hoặc chờ file HRM được Tính lại lương sau ngày đó) · 🟠 Cần xử lý: còn chỗ cam chưa chọn · 🔵 Sẵn sàng chốt · 🔒 Đã chốt, máy đang sửa · ✅ Khớp · 🔴 HRM đổi sau chốt.</div>
      <div>Cột Xử lý: <span class="ok">✓ Khớp</span> · <span class="mo">Theo HRM · web ghi … giờ</span> (lệch dưới 2 giờ, đủ giờ vào / ra: tự theo HRM) · <span class="cam">cam</span>: chọn một nút (chọn rồi bấm Hoàn tác để đổi) · <span style="color:#5b3fa8;font-weight:600">tím</span>: việc máy sẽ sửa trên HRM sau khi chốt — bỏ tích nếu không muốn máy làm.</div>
      <div>Thiếu check out = HRM có giờ vào, không có giờ ra · Thiếu check in = có giờ ra, không có giờ vào · Thiếu chấm công = ca có lịch mà HRM không có giờ nào.</div>
      <div>Lương web · HRM thực nhận · Chênh = lương theo giờ + cộng − trừ − phạt, không tính tiền ăn thông ca (cột riêng). Lương web = giờ công web × lương giờ trong file HRM. Bấm vào một dòng để xem chi tiết từng mục.</div></div></details>`;
  const than = () => (loiW ? html`<div class="alert error" id="bln-loi">Chưa lấy được bảng ca của web: ${loiW}</div>`
    : xem === 'cuoi' ? html`${nutXem()}<div id="bln-cuoiw">${cuoi()}</div>`
    : xem === 'nv' ? html`${nutXem()}<div class="bln-box bln-row" style="justify-content:space-between"><input class="input sm" id="bln-nv-q" placeholder="Tìm tên / mã nhân viên" autocomplete="off" value="${Lc.q || ''}" style="max-width:240px"><span class="bln-chu">Bấm vào tên để mở từng ca · bấm ngày để sang bảng ngày đó</span></div><div class="bln-box" id="bln-nvk">${nvHtml(B, ml, Lc, moNv)}</div>`
    : !B ? html`${nutXem()}<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>` : html`${nutXem()}${ngayTab()}`);
  return {
    title: 'Đối soát lương HRM',
    html: html`${dau}<div id="bln">
      <div class="bln-row" style="justify-content:space-between"><div><h2 style="margin:0">Đối soát lương HRM · Tháng ${month.slice(5)}</h2>
        <div class="st-meta">Chủ và Quản lý tổng · File HRM là chuẩn trả lương: mỗi ngày so web với HRM, chọn cách xử lý ở cột Xử lý rồi bấm Chốt ngày (nút ở cuối trang ngày).</div></div></div>
      <div class="bln-box bln-row" style="justify-content:space-between"><div class="bln-row"><strong>Tháng</strong><input class="input sm" type="month" id="bln-m" value="${month}" aria-label="Tháng"><div id="bln-file">${fileHtml()}</div></div>
        <label class="btn sm secondary" style="cursor:pointer">${L ? 'Tải lại' : 'Chọn'} Báo cáo lương HRM<input type="file" id="bln-fl" accept=".xlsx,.xls" hidden></label></div>
      ${hrmSyncHtml()}
      <div id="bln-fkq"></div><div id="bln-ghepw">${ghepHtml({ W, L, G, ml, sua: true })}</div><div id="bln-than">${than()}</div></div>`,
    mount: () => {
      const ve = () => { TT = trangAll(); $('#bln-than').innerHTML = str(than()); $('#bln-file').innerHTML = str(fileHtml()); $('#bln-ghepw').innerHTML = str(ghepHtml({ W, L, G, ml, sua: true })); };
      const diaChi = () => history.replaceState(null, '', `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${ngay}${xem !== 'ngay' ? `&xem=${xem}` : ''}`);
      // ---- thẻ Theo ngày: vẽ lại dòng Việc hôm nay + dải ngày + ngày đang xem (giữ chỗ cuộn); sổ máy của ngày đã chốt nạp sau
      const veNgay = () => { if (xem !== 'ngay') return; TT = trangAll(); const y = scrollY, a = $('#bln-viecw'), b = $('#bln-daiw'), c = $('#bln-ngayw');
        if (a) a.innerHTML = str(viecNayHtml(TT, { coChot: !loiBT && !khoaThang })); if (b) b.innerHTML = str(daiHtml(TT, ngay)); if (c) c.innerHTML = str(ngayO()); scrollTo(0, y); };
      const bao = (h) => { const o = $('#bln-fkq'); if (o) o.innerHTML = str(h); };
      // sổ của ngày đã chốt (số lúc chốt, lịch sử, sổ máy) — nạp khi mở ngày; lỗi thì ghi lỗi để phần sau chốt báo "tải lại trang"
      const buDa = new Set();   // ngày đã gửi số lúc chốt bù (lần mở trang này)
      const docNgay = async (d) => { if (!MUC.get(d)?.chot || DOC.has(d)) return; DOC.set(d, null);
        try { DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (e) { DOC.set(d, { loi: e?.message || String(e) }); if (ngay === d) veNgay(); return; }
        await soBu(d); if (ngay === d) veNgay(); };
      // ngày chốt từ Chốt tuần cũ chưa có số lúc chốt: Chủ mở ngày → web tự lưu số lúc chốt một lần (app_bln_ngay_so_bu — máy chủ bỏ qua nếu đã có)
      const soBu = async (d) => { const x = DOC.get(d), c = MUC.get(d)?.chot;
        if (!chu || khoaThang || c?.nguon !== 'tuan' || !x || x.loi || (x.so || []).length || buDa.has(d) || !L?.coTien || !B) return; buDa.add(d);
        const p = soChot(rowsOf(d), ctxNgay(d)); if (!p.length) return;
        try { MUC.set(d, await rpc('app_bln_ngay_so_bu', { p_ngay: d, p_so: p })); DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); }
        catch (e) { bao(html`<div class="alert warn" id="bln-sobu-loi">Chưa lưu được số lúc chốt của ngày ${dmN(d)}: ${e.message}</div>`); } };
      // sau một nút ở ngày đã chốt: mục ngày máy chủ trả về + đọc lại sổ của ngày (giữ sổ cũ trên màn hình tới khi có sổ mới)
      const napLai = async (d, r) => { if (r) MUC.set(d, r); try { DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (_) { /* giữ sổ cũ */ } veNgay(); };
      const doi = (d) => { if (!ds.includes(d)) return; ngay = d; moDong = null; moLs.clear(); diaChi(); veNgay(); docNgay(d); };
      docNgay(ngay);
      // so lại mọi ngày đã chốt với file vừa chọn bằng tay (như máy làm sau mỗi lần lấy file — kiemThang), rồi vẽ lại ngày đang xem
      const kiemSau = async () => { if (!ds.some((d) => MUC.get(d)?.chot) || !L?.coTien || !B) return; const o = $('#bln-fkq'), them = (h) => o?.insertAdjacentHTML('beforeend', str(h));
        try { const k = await kiemThang(month, { rpc, napThang: async () => ({ L, B, at: meta?.at || '' }) });
          const T2 = await rpc('app_bln_thang', { p_month: month }); for (const x of T2?.ngay || []) MUC.set(x.d, x); DOC.clear(); veNgay(); docNgay(ngay);
          them(html`<div class="alert ${k.do ? 'warn' : 'ok'}" id="bln-kiem-kq">${k.ngay ? `Đã so lại ${k.ngay} ngày đã chốt với file mới — ${k.do ? `${k.do} dòng HRM đổi sau chốt, xem ở từng ngày.` : 'không có dòng HRM đổi sau chốt.'}`
            : 'Đã so lại các ngày đã chốt: file này không mới hơn lần so trước nên không ghi thêm.'}</div>`); }
        catch (e) { them(html`<div class="alert warn" id="bln-kiem-kq">Chưa so lại được các ngày đã chốt với file mới: ${e.message}</div>`); } };
      // lưu một khoá chọn (app_bc_hrm_xong — máy chủ chặn khi ngày đã chốt); true = khoá đổi bảng lương (Duyệt / Thử việc / Chốt theo HRM…) → tính lại cả tháng
      const ghiKhoa = async (k, bat) => { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: bat }); if (bat) XONG.add(k); else XONG.delete(k);
        if (!/^bl[ntcdhv]:/.test(k)) return false; if (bat) duyet.add(k); else duyet.delete(k); return true; };
      const chotMot = async (d) => { const doc = await rpc('app_bln_ngay_doc', { p_ngay: d });
        MUC.set(d, await rpc('app_bln_ngay_chot', goiChot({ d, rows: rowsOf(d), ctx: ctxNgay(d), doc }))); DOC.delete(d); };
      $('#bln').addEventListener('click', async (ev) => {   // thẻ Theo ngày: chọn ngày, lọc, mở / gập cơ sở, nút chọn / Hoàn tác, Chốt ngày, Mở lại ngày, mở chi tiết dòng
        const t = ev.target; if (xem !== 'ngay' || !t.closest('#bln-viecw, #bln-daiw, #bln-ngayw')) return;
        const o = t.closest('.bln-dai [data-d]'); if (o) { doi(o.dataset.d); return; }
        if (t.closest('#bln-truoc')) { doi(ds[ds.indexOf(ngay) - 1]); return; }
        if (t.closest('#bln-sau')) { doi(ds[ds.indexOf(ngay) + 1]); return; }
        if (t.closest('#bln-loc-tat, #bln-loc-can')) { loc = t.closest('#bln-loc-can') ? 'can' : 'tat'; veNgay(); return; }
        const mc = t.closest('[data-mocs], [data-gapcs]'); if (mc) { if (mc.dataset.mocs) moCs.add(mc.dataset.mocs); else moCs.delete(mc.dataset.gapcs); veNgay(); return; }
        const bc = t.closest('button[data-chon], button[data-hoan]');
        if (bc) { const link = bc.dataset.link;
          if (link === 'bu') return;   // Bù vào web / Bỏ bù: hàm sẵn có (data-bu / data-bobu) ở dưới
          if (link === 'ghep') { $('#bln-ghepw')?.scrollIntoView({ block: 'start' }); return; }
          if (link === 'tm') { location.hash = '#/quan-ly/duyet-buoi?xem=tien'; return; }
          const k = bc.dataset.chon || bc.dataset.hoan, bat = !!bc.dataset.chon; if (!k) return;
          if (bat && k.startsWith('blt:')) { const e = k.split(':')[1], trong = [...duyet].filter((x) => x.startsWith(`blt:${e}:`)).length, khac = (await docThuKhac())[e] || 0;   // mỗi người tối đa 2 ca thử việc (kể cả tháng liền kề)
            if (trong + khac >= THU_TOI_DA) { veNgay(); bao(html`<div class="alert error" id="bln-tv-het">Nhân viên này đã tích thử việc đủ ${trong + khac} ca${khac ? ` (${khac} ca ở tháng liền kề)` : ''} — mỗi người chỉ được ${THU_TOI_DA} ca. Muốn đổi ngày thì bấm Hoàn tác ở ca đã tích trước.</div>`); return; } }
          bc.disabled = true;
          try { const lai = await ghiKhoa(k, bat); bao(''); if (lai) { const y = scrollY; tinh(); ve(); scrollTo(0, y); } else veNgay(); }
          catch (e) { bc.disabled = false; bao(html`<div class="alert error" id="bln-d-loi">Chưa ${bat ? 'lưu cách xử lý' : 'hoàn tác'} được: ${e.message}</div>`); }
          return; }
        const bch = t.closest('#bln-chot'); if (bch) { if (bch.disabled) return; const tg = TT.find((x) => x.d === ngay), dd = ngay;
          if (!window.confirm(`Chốt ngày ${dmN(dd)}?\n\nChốt rồi thì nghỉ, làm hộ, x2, giờ và cách xử lý của ngày này khoá lại (muốn sửa: Chủ bấm Mở lại ngày). Máy làm ${tg?.n.may || 0} việc đã tích trên HRM ở lượt kế tiếp.`)) return;
          bch.disabled = true;
          try { await chotMot(dd); bao(html`<div class="alert ok" id="bln-chot-ok">Đã chốt ngày ${dmN(dd)}.</div>`); veNgay(); docNgay(dd); }
          catch (e) { bch.disabled = false; bao(html`<div class="alert error" id="bln-chot-loi">Chưa chốt được ngày ${dmN(dd)}: ${e.message}</div>`); }
          return; }
        const bh = t.closest('#bln-chot-het'); if (bh) { const cac = TT.filter((x) => x.trang === 'san_sang').map((x) => x.d); if (!cac.length) return;
          if (!window.confirm(`Chốt ${cac.length} ngày sẵn sàng (${cac.map(dmN).join(', ')})?\n\nMỗi ngày chốt một lần; gặp ngày lỗi thì dừng.`)) return;
          bh.disabled = true; const xong = []; let loi = '';
          for (const d of cac) { try { await chotMot(d); xong.push(d); } catch (e) { loi = `${dmN(d)}: ${e.message}`; break; } }
          bao(html`<div class="alert ${loi ? 'error' : 'ok'}" id="bln-chot-het-kq">${xong.length ? `Đã chốt ${xong.length} ngày: ${xong.map(dmN).join(', ')}.` : 'Chưa chốt được ngày nào.'}${loi ? ` Dừng ở ngày ${loi}` : ''}</div>`);
          veNgay(); docNgay(ngay); return; }
        // ---- ngày đã chốt (phần việc 8): Kiểm tra · Cho máy sửa lại theo số đã chốt (Chủ) · Anh tự sửa trên HRM / Hoàn tác · Thử lại việc lỗi (Chủ) · Lịch sử HRM ca này
        const bk = t.closest('#bln-kiem'); if (bk) { if (bk.disabled) return; const dd = ngay; bk.disabled = true;
          try { MUC.set(dd, await rpc('app_bln_kiem_yc', { p_ngay: dd })); bao(''); veNgay(); }
          catch (e) { bk.disabled = false; bao(html`<div class="alert error" id="bln-kiem-loi">Chưa gửi Kiểm tra được: ${e.message}</div>`); }
          return; }
        const bs = t.closest('button[data-sualai]'); if (bs) { const dd = ngay, dg = bs.dataset.sualai;
          const v = sauTinh({ d: dd, rows: rowsOf(dd), ctx: ctxNgay(dd), doc: DOC.get(dd), coFile: !!L?.coTien })?.sua.get(dg) || []; if (!v.length) return;
          if (!window.confirm(`Cho máy sửa lại dòng này theo số đã chốt?\n\nMáy ${v.map((y) => tenViec(y, true)).join(' + ')} trên HRM ở lượt máy kế tiếp (15 phút một lần). Việc cũ máy đã làm ghi "làm lại" trong sổ.`)) return;
          bs.disabled = true;
          try { await napLai(dd, await rpc('app_bln_viec', { p_ngay: dd, p_moi: v, p_xoa: [], p_lai: null })); bao(html`<div class="alert ok" id="bln-sualai-ok">Đã giao máy sửa lại — máy làm ở lượt kế tiếp.</div>`); }
          catch (e) { bs.disabled = false; bao(html`<div class="alert error" id="bln-sualai-loi">Chưa giao máy sửa lại được: ${e.message}</div>`); }
          return; }
        const bt = t.closest('button[data-tusua], button[data-tusuabo]'); if (bt) { const dd = ngay, bat = !!bt.dataset.tusua, dg = bt.dataset.tusua || bt.dataset.tusuabo; bt.disabled = true;
          try { await napLai(dd, await rpc('app_bln_dong_tu_sua', { p_ngay: dd, p_dong: dg, p_bat: bat })); bao(''); }
          catch (e) { bt.disabled = false; bao(html`<div class="alert error" id="bln-tusua-loi">Chưa ${bat ? 'nhận tự sửa' : 'hoàn tác'} được: ${e.message}</div>`); }
          return; }
        const bl = t.closest('button[data-thulai]'); if (bl) { const dd = ngay; bl.disabled = true;
          try { await napLai(dd, await rpc('app_bln_viec', { p_ngay: dd, p_moi: [], p_xoa: [], p_lai: [Number(bl.dataset.thulai)] })); bao(html`<div class="alert ok" id="bln-thulai-ok">Đã cho máy thử lại — máy làm ở lượt kế tiếp.</div>`); }
          catch (e) { bl.disabled = false; bao(html`<div class="alert error" id="bln-thulai-loi">Chưa thử lại được: ${e.message}</div>`); }
          return; }
        const bd = t.closest('button[data-lsdong]'); if (bd) { const k = bd.dataset.lsdong; if (moLs.has(k)) moLs.delete(k); else moLs.add(k); veNgay(); return; }
        if (t.closest('#bln-mo, button[data-mongay]')) { const dd = ngay, d = dialog(html`<form class="stack" id="bln-mongay-f" style="gap:10px"><h3 style="margin:0">Mở lại ngày ${dmN(dd)}</h3>
            <div class="st-meta">Mở lại thì sửa được nghỉ, làm hộ, x2, giờ và cách xử lý của ngày này; sửa xong bấm Chốt ngày lại. Lý do ghi vào lịch sử của ngày.</div>
            <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div class="red" data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button type="submit" class="btn sm">Mở lại ngày</button></div></form>`);
          d.querySelector('[data-x]').addEventListener('click', () => d.close());
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]');
            if (!w) { d.querySelector('[data-err]').textContent = 'Ghi lý do mở lại.'; return; } s.disabled = true;
            try { MUC.set(dd, await rpc('app_bln_ngay_mo', { p_ngay: dd, p_ly_do: w })); DOC.delete(dd); d.close(); bao(html`<div class="alert ok" id="bln-mo-ok">Đã mở lại ngày ${dmN(dd)}.</div>`); veNgay(); }
            catch (x) { s.disabled = false; d.querySelector('[data-err]').textContent = x.message; } });
          return; }
        const tr = t.closest('tr.bln-dong'); if (tr && !t.closest('button, input, label, a, select')) { moDong = moDong === tr.dataset.dong ? null : tr.dataset.dong; veNgay(); } });
      $('#bln').addEventListener('change', async (ev) => {   // ô tích tím một việc máy: bỏ tích = khoá blb: (máy không làm việc đó khi chốt), tích lại = tắt khoá
        const c = ev.target.closest?.('input[data-tich]'); if (!c || xem !== 'ngay') return; const bo = !c.checked; c.disabled = true;
        try { await ghiKhoa(khoaBoTich(ngay, c.dataset.tich), bo); bao(''); veNgay(); }
        catch (e) { c.checked = bo; c.disabled = false; bao(html`<div class="alert error" id="bln-tich-loi">Chưa lưu được dấu tích: ${e.message}</div>`); } });
      const vePt = () => { const k = $('#bln-ptk'); if (k) k.innerHTML = str(ptHtml()); };
      const veNv = () => { const k = $('#bln-nvk'); if (k) k.innerHTML = str(nvHtml(B, ml, Lc, moNv)); };   // chỉ vẽ lại bảng — ô tìm giữ nguyên chữ đang gõ
      $('#bln').addEventListener('input', (ev) => { if (ev.target.id === 'bln-nv-q') { Lc.q = ev.target.value; veNv(); }
        if (ev.target.id === 'bln-pt-q') { const c = ev.target.selectionStart; Lp.q = ev.target.value; vePt(); const q = $('#bln-pt-q'); q.focus(); q.setSelectionRange(c, c); } });
      $('#bln').addEventListener('click', async (ev) => {   // Theo nhân viên: chuyển kiểu xem, mở / gập người, bỏ lọc, bấm ngày → bảng ngày
        const t = ev.target;
        if (t.closest('#bln-xem-ngay, #bln-xem-nv, #bln-xem-cuoi')) { xem = t.closest('#bln-xem-nv') ? 'nv' : t.closest('#bln-xem-cuoi') ? 'cuoi' : 'ngay'; diaChi(); ve(); if (xem === 'ngay') docNgay(ngay); return; }
        if (t.closest('#bln-pt-bo')) { ev.preventDefault(); for (const k of Object.keys(Lp)) delete Lp[k]; vePt(); return; }
        const th = t.closest('#bln-pt-tichhet, #bln-pt-bohet');
        if (th) { const v = th.id === 'bln-pt-tichhet', ks = [...document.querySelectorAll('#bln-pt tr[data-pt-k]:not(.l) input[data-dy]')].filter((c) => c.checked !== v).map((c) => c.dataset.dy), o = $('#bln-pt-kq');
          if (!ks.length) return; document.querySelectorAll('#bln-ptk button').forEach((b) => { b.disabled = true; }); let xong = 0, loi = '';
          const chay = async () => { while (ks.length) { const k = ks.shift(); try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: v }); if (v) XONG.add(k); else XONG.delete(k); xong += 1; if (o) o.textContent = `Đang lưu ${xong}…`; } catch (e) { loi = e.message || String(e); } } };
          await Promise.all([1, 2, 3, 4, 5, 6].map(chay));
          const y = scrollY; tinh(); ve(); scrollTo(0, y);
          const kq = $('#bln-pt-kq'); if (kq) kq.innerHTML = str(loi ? html`<span class="red" id="bln-pt-loi">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu, còn phiếu chưa lưu được: ${loi}</span>` : html`<span class="grn" id="bln-pt-ok">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu.</span>`);
          return; }
        const den = t.closest('a[data-den]'); if (den) { ev.preventDefault(); xem = 'ngay'; ngay = ds.includes(den.dataset.den) ? den.dataset.den : ngay; moDong = null; diaChi(); ve(); docNgay(ngay); $('#bln-ngayw')?.scrollIntoView({ block: 'start' }); return; }
        if (t.closest('#bln-nv-bo')) { ev.preventDefault(); for (const k of Object.keys(Lc)) if (k !== 'q') delete Lc[k]; veNv(); return; }
        const p = t.closest('tr[data-nvg]'); if (p && !t.closest('select, a, button')) { const g = p.dataset.nvg; if (moNv.has(g)) moNv.delete(g); else moNv.add(g); veNv(); } });
      $('#bln-m').addEventListener('change', (ev) => { if (/^\d{4}-\d\d$/.test(ev.target.value)) location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${ev.target.value}`; });
      // Phiếu cộng / trừ nhập tay = khoản ngoài ca (tệp 299; R1: không khoá theo ngày, sửa tới Chốt tháng) — thêm / sửa / xoá ở chi tiết dòng của trang ngày (hộp) và ở
      // bước 6 thẻ Cuối tháng (khung ngay dưới bảng). Ô "Đẩy lên HRM luôn" (R6, thay việc tự tích dkt:): tích = giao máy lập phiếu (app_bln_khoan_day, tệp C).
      const veCuoi = () => { const k = $('#bln-cuoiw'); if (!k || xem !== 'cuoi') return; const y = scrollY; k.innerHTML = str(cuoi()); scrollTo(0, y); };
      const napSo = async () => { try { HS = await rpc('app_hrm_so_thang', { p_month: month }); loiHS = ''; } catch (e) { loiHS = e.message || String(e); } const y = scrollY; tinh(); ve(); scrollTo(0, y); };   // sổ máy đổi (việc khoản) → so lại
      const ktDoc = async () => { KTs = await rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : KTs)).catch(() => KTs); P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs }); await napSo(); };
      // sau khi lưu một khoản: sửa thì máy chủ đã huỷ việc máy còn chờ / lỗi + bỏ dấu (tệp C); ô Đẩy lên HRM tích → giao máy lập (người trả ngoài: không lên HRM). Trả lời nhắc thêm ('' = không có)
      const sauLuu = async (id, e, day, sua) => { if (sua && id != null) XONG.delete(`dkt:${id}`);
        KTs = await rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : KTs)).catch(() => KTs); P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs });
        let canh = '';
        if (day && id != null) { const nv = nguoiDs().get(Number(e)) || {};
          if ((P.tm || []).some((p) => Number(p.employee_id) === Number(e))) canh = 'Người này trả ngoài — khoản không lên HRM.';
          else { try { await rpc('app_bln_khoan_day', { p_id: id, p_bat: true, p_viec: maHrm(nv.code, nv.name, L) }); XONG.add(`dkt:${id}`); } catch (x) { canh = `Đã lưu nhưng chưa giao máy lập được: ${x.message}`; } } }
        await napSo(); return canh; };
      // tích / bỏ tích "Đẩy lên HRM" (cả nút Thử lại việc lỗi = tích lại): máy chủ giữ dấu dkt:<id> + việc sổ kh:<id>; khoản đã lên HRM thì máy chủ chặn bỏ tích
      const dayKhoan = async (id, bat, el) => { const k = KTs.find((x) => Number(x.id) === Number(id)); if (!k) return; const nv = nguoiDs().get(Number(k.e)) || {};
        if (el) el.disabled = true;
        try { await rpc('app_bln_khoan_day', { p_id: k.id, p_bat: bat, p_viec: bat ? maHrm(nv.code, nv.name, L) : null }); if (bat) XONG.add(`dkt:${k.id}`); else XONG.delete(`dkt:${k.id}`); bao(''); await napSo(); }
        catch (e) { if (el) { el.disabled = false; if (el.type === 'checkbox') el.checked = !bat; } bao(html`<div class="alert error" id="blc-day-loi">Chưa ${bat ? 'giao máy lập' : 'bỏ tích'} được: ${e.message}</div>`); } };
      // xoá khoản (trang ngày + Cuối tháng): khoản đã lên HRM thì hỏi anh đã tự xoá phiếu trên HRM chưa (máy không xoá phiếu trên HRM)
      const xoaKhoan = async (k, el, ten) => { const tren = !!oKhoan(khOf(k) || {}).tren, mo = `${ten} ${k.cong ? 'cộng' : 'trừ'} ${vnd(k.tien)}đ (${k.ly_do})`;
        if (!window.confirm(tren ? `${mo} đã có trên HRM — máy không xoá phiếu trên HRM.\n\nAnh đã tự xoá phiếu trên HRM chưa? Xoá rồi thì bấm OK để xoá trên web.` : `Xoá ${mo}?`)) return;
        if (el) el.disabled = true;
        try { await rpc('app_bc_hrm_khoan_del', { p_id: k.id }); XONG.delete(`dkt:${k.id}`); if (FORM?.id === k.id) FORM = null; await ktDoc(); bao(html`<div class="alert ok" id="bln-kt-ok">Đã xoá ${ten}.</div>`); }
        catch (e) { if (el) el.disabled = false; bao(html`<div class="alert error" id="bln-kt-loi">Chưa xoá được: ${e.message}</div>`); } };
      const ktHop = (k, o) => { const ten = (B.ngay[o.d]?.rows || []).find((r) => r.e === Number(o.e))?.name || '', cong = k ? k.cong : true, day = k ? !!oKhoan(khOf(k) || {}).tich : true;
        const d = dialog(html`<form class="stack" id="bln-kt-f" style="gap:10px"><h3 style="margin:0">${k ? 'Sửa phiếu cộng / trừ' : 'Thêm phiếu cộng / trừ'}</h3>
          <div class="st-meta">${ten} · ngày ${o.d.slice(8)}/${o.d.slice(5, 7)} · tính vào lương ${o.cs}</div>
          <div class="toolbar" style="gap:16px"><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="1" ${cong ? 'checked' : ''}> Cộng tiền</label><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="0" ${!cong ? 'checked' : ''}> Trừ tiền</label></div>
          <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${k ? vnd(k.tien) : ''}"></label>
          <label class="field"><span>Nội dung (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${k?.ly_do || ''}"></label>
          <label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="checkbox" name="day" ${day ? 'checked' : ''}> Đẩy lên HRM luôn <span class="st-meta">(máy lập phiếu trên HRM ở lượt kế tiếp)</span></label><div data-err></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
        const f = d.querySelector('form'), dong = () => { d.close(); d.remove(); }, loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
        d.querySelector('[data-x]').addEventListener('click', dong);
        f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
        f.addEventListener('submit', async (ev) => { ev.preventDefault(); const nut = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), ld = f.ly_do.value.trim();
          if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi nội dung.'); return; }
          nut.disabled = true;
          try { const r = await rpc('app_bc_hrm_khoan_save', { p_id: k ? k.id : null, p_emp: Number(o.e), p_ngay: o.d, p_cs: o.cs, p_cong: f.cong.value === '1', p_tien: tien, p_ly_do: ld });
            dong(); const canh = await sauLuu(r?.id ?? k?.id, o.e, f.day.checked, !!k);
            bao(html`<div class="alert ${canh ? 'warn' : 'ok'}" id="bln-kt-ok">${k ? 'Đã sửa phiếu.' : 'Đã thêm phiếu.'} ${canh || (f.day.checked ? 'Máy lập phiếu trên HRM ở lượt kế tiếp.' : 'Phiếu chỉ nằm trên web (chưa tích Đẩy lên HRM).')}</div>`); }
          catch (e) { nut.disabled = false; loi(e.message); } }); };
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.ktthem) { ktHop(null, { e: b.dataset.ktthem, d: b.dataset.ktd, cs: b.dataset.ktcs }); return; }
        if (b.dataset.ktsua || b.dataset.ktxoa) { const k = KTs.find((x) => String(x.id) === String(b.dataset.ktsua || b.dataset.ktxoa)); if (!k) return;
          if (b.dataset.ktsua) { ktHop(k, { e: k.e, d: k.d, cs: k.cs }); return; }
          await xoaKhoan(k, b, 'phiếu'); return; }
        });
      // ---- bước 6 thẻ Cuối tháng: khung thêm / sửa khoản — ô Nhân viên gõ tên hoặc mã (tìm trong danh sách), chọn được người thì tự điền quán chấm công HRM nhiều nhất
      const gonT = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s*[–-]\s*/g, ' ').replace(/\s+/g, ' ').trim();
      const gonM = (c) => String(c ?? '').trim().replace(/^0+(?=.)/, '').toUpperCase();
      const timNv = (s) => { const q = gonT(s); if (!q) return null; const ds0 = [...nguoiDs().values()];
        const dung = ds0.filter((p) => gonT(`${p.code} – ${p.name}`) === q || gonM(p.code) === gonM(s)); if (dung.length === 1) return dung[0];
        const co = ds0.filter((p) => gonT(`${p.code} ${p.name}`).includes(q)); return co.length === 1 ? co[0] : null; };
      const chonNv = (s) => { if (!FORM || FORM.id != null) return; const p = timNv(s); FORM.e = p?.e ?? null; if (!p) return;
        const cs = csNhieu(B, p.e), sel = $('#blc-cs'); if (!cs) return; FORM.cs = cs;
        if (sel) { if (![...sel.options].some((x) => x.value === cs)) sel.add(new Option(cs, cs)); sel.value = cs; } };
      $('#bln').addEventListener('input', (ev) => { const t = ev.target; if (!FORM || !t.closest?.('#blc-f')) return;
        if (t.id === 'blc-tien') { const s = t.value.replace(/\D/g, ''); t.value = s ? Number(s).toLocaleString('vi-VN') : ''; FORM.tien = Number(s) || 0; }
        else if (t.id === 'blc-nv') { FORM.nvChu = t.value; chonNv(t.value); } else if (t.id === 'blc-nd') FORM.ly_do = t.value; else if (t.id === 'blc-ngay') FORM.d = t.value; });
      $('#bln').addEventListener('change', async (ev) => { const t = ev.target;
        const c = t.closest?.('input[data-day]'); if (c) { await dayKhoan(c.dataset.day, c.checked, c); return; }
        if (!FORM || !t.closest?.('#blc-f')) return;
        if (t.id === 'blc-nv') { FORM.nvChu = t.value; chonNv(t.value); } else if (t.id === 'blc-cs') FORM.cs = t.value; else if (t.id === 'blc-cong') FORM.cong = t.value === '1';
        else if (t.id === 'blc-day') FORM.day = t.checked; else if (t.id === 'blc-ngay') FORM.d = t.value; });
      $('#bln').addEventListener('submit', async (ev) => { const f = ev.target.closest?.('#blc-f'); if (!f || !FORM) return; ev.preventDefault();
        const loi = (t) => { FORM.loi = t; const x = $('#blc-f-loi'); if (x) x.textContent = t; }, sua = FORM.id != null;
        const nv = sua ? { e: FORM.e, ...(nguoiDs().get(FORM.e) || {}) } : timNv($('#blc-nv')?.value), cs = $('#blc-cs')?.value || '', d = $('#blc-ngay')?.value || '';
        const cong = $('#blc-cong')?.value === '1', tien = Number(String($('#blc-tien')?.value || '').replace(/\D/g, '')), ld = String($('#blc-nd')?.value || '').trim(), day = !!$('#blc-day')?.checked;
        if (!nv?.e) { loi('Chọn nhân viên: gõ tên hoặc mã rồi chọn trong danh sách.'); return; } if (!cs) { loi('Chọn quán.'); return; }
        if (!d.startsWith(`${month}-`)) { loi(`Chọn ngày trong tháng ${ml}.`); return; } if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi nội dung.'); return; }
        const nut = $('#blc-luu'), idCu = FORM.id; if (nut) nut.disabled = true;
        try { const r = await rpc('app_bc_hrm_khoan_save', { p_id: sua ? idCu : null, p_emp: nv.e, p_ngay: d, p_cs: cs, p_cong: cong, p_tien: tien, p_ly_do: ld });
          FORM = null; const canh = await sauLuu(r?.id ?? idCu, nv.e, day, sua);
          bao(html`<div class="alert ${canh ? 'warn' : 'ok'}" id="blc-luu-kq">${sua ? 'Đã sửa khoản.' : 'Đã thêm khoản.'} ${canh || (day ? 'Máy lập phiếu trên HRM ở lượt kế tiếp.' : 'Khoản chỉ nằm trên web (chưa tích Đẩy lên HRM).')}</div>`); }
        catch (e) { if (nut) nut.disabled = false; loi(e.message); } });
      $('#bln').addEventListener('change', (ev) => {
        const kp = ev.target.dataset?.pt; if (kp) { if (ev.target.value) Lp[kp] = ev.target.value; else delete Lp[kp]; vePt(); return; }
        const k = ev.target.dataset?.loc; if (k) { if (ev.target.value) Lc[k] = ev.target.value; else delete Lc[k]; veNv(); } });
      // ô "đồng ý lập" ở dòng vàng (dấu dyK, dùng chung với trang cũ) — lưu lên máy chủ rồi vẽ lại
      $('#bln').addEventListener('change', async (ev) => { const c = ev.target.closest('input[data-dy]'); if (!c) return; const v = c.checked, o = $('#bln-fkq'); c.disabled = true;
        try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: c.dataset.dy, p_xong: v }); if (v) XONG.add(c.dataset.dy); else XONG.delete(c.dataset.dy); o.innerHTML = ''; }
        catch (e) { o.innerHTML = str(html`<div class="alert error" id="bln-dy-loi">Chưa lưu được dấu đồng ý lập: ${e.message}</div>`); }
        const y = scrollY; tinh(); ve(); scrollTo(0, y); });
      $('#bln').addEventListener('change', async (ev) => { if (ev.target.id !== 'bln-x-mau') return; const fs = [...(ev.target.files || [])]; if (!fs.length) return;
        try { const m = {}; for (const f of fs) Object.assign(m, docMauHrm(Object.values(await docTrang(f))[0] || [])); mau = m; nMau = fs.length; $('#bln-fkq').innerHTML = ''; }
        catch (e) { mau = {}; nMau = 0; $('#bln-fkq').innerHTML = str(html`<div class="alert error" id="bln-mau-loi">${e.message}</div>`); }
        const y = scrollY; tinh(); ve(); scrollTo(0, y); });
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('#blc button'); if (!b) return; const o = $('#bln-fkq');   // nút của thẻ Cuối tháng (cả khung dự phòng)
        if ((b.id === 'bln-x-zip' || b.id === 'bln-pt-zip') && FX && L) { b.disabled = true;
          try { const X = await xlsx();
            { await loadScript('lib/jszip-3.10.1/jszip.min.js'); const zip = new window.JSZip(); for (const f of FX.files) zip.file(f.ten, X.write(sach(X, f), { type: 'array', bookType: 'xlsx' }));
              taiVe(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `Phieu-HRM-${month}.zip`); } }
          catch (e) { o.innerHTML = str(html`<div class="alert error" id="bln-x-loi">${e.message}</div>`); } b.disabled = false; return; }
        if (b.id === 'blc-them') { FORM = { id: null, e: null, nvChu: '', cs: '', d: ngayCuoi(month), cong: true, tien: 0, ly_do: '', day: true, loi: '' }; veCuoi(); $('#blc-nv')?.focus(); return; }
        if (b.id === 'blc-huy') { FORM = null; veCuoi(); return; }
        if (b.dataset.blclai) { await dayKhoan(b.dataset.blclai, true, b); return; }   // Thử lại việc lỗi = giao máy lập lại
        if (b.dataset.blcsua) { const k = KTs.find((x) => String(x.id) === b.dataset.blcsua); if (!k) return; const p = nguoiDs().get(Number(k.e)) || {};
          FORM = { id: k.id, e: Number(k.e), nvChu: `${p.code ?? ''} – ${p.name ?? ''}`, cs: k.cs, d: k.d, cong: !!k.cong, tien: Number(k.tien) || 0, ly_do: k.ly_do || '', day: !!oKhoan(khOf(k) || {}).tich, loi: '' };
          veCuoi(); $('#blc-f')?.scrollIntoView({ block: 'nearest' }); return; }
        if (b.dataset.blcxoa) { const k = KTs.find((x) => String(x.id) === b.dataset.blcxoa); if (k) await xoaKhoan(k, b, 'khoản'); return; }
        // Kiểm tra (bước 7): máy có tiện ích → nhờ tiện ích lấy số HRM ngay (lấy xong trang tự vẽ lại); không có → đọc lại file HRM đang lưu, khoản, sổ máy, mục ngày rồi so lại
        if (b.id === 'blc-kiem') { const c = $('#hrm-sync-chay');
          if (c && !c.hidden && !c.disabled) { c.click(); KIEM = 'Đã nhờ tiện ích lấy lại số liệu HRM — lấy xong trang tự so lại.'; const kq = $('#blc-kiem-kq'); if (kq) kq.textContent = KIEM; return; }
          b.disabled = true;
          try { const [F2, K2, H2, T2] = await Promise.all([nhoDoc(month), rpc('app_bc_hrm_khoan', { p_month: month }), rpc('app_hrm_so_thang', { p_month: month }), rpc('app_bln_thang', { p_month: month })]);
            if (F2?.luong?.data) { L = F2.luong.data; meta = F2.luong; } if (Array.isArray(K2)) KTs = K2; HS = H2; loiHS = ''; for (const x of T2?.ngay || []) MUC.set(x.d, x);
            KIEM = L ? `Đã so lại với file HRM lấy lúc ${luc(meta?.at) || '?'}.` : `Chưa có file Báo cáo lương HRM tháng ${ml} — chưa so được.`; }
          catch (e) { KIEM = `Chưa so lại được: ${e.message}`; }
          const y = scrollY; tinh(); ve(); scrollTo(0, y); return; }
        // Chốt tháng (bước 8, chỉ Chủ — máy chủ kiểm): bước 7 còn chênh thì nút mờ nhưng vẫn bấm được, hỏi lại kèm những chỗ còn chưa xong
        if (b.id === 'blc-chot') { const con = [];
          if (BC) { if (!String(BC.dong).startsWith('✓')) con.push(String(BC.dong).replace(/^• /, '')); for (const x of BC.buoc) if (x.so <= 7 && x.mau !== 'xanh') con.push(`Bước ${x.so}: ${x.chu}`); }
          if (!window.confirm(`Chốt tháng ${ml}?\n\nChốt rồi thì không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt, khoản ngoài ca của tháng này. Cần sửa thì Chủ bấm Mở lại.${con.length ? `\n\nCòn chưa xong:\n- ${con.join('\n- ')}` : ''}`)) return;
          b.disabled = true; try { await rpc('app_luong_khoa', { p_month: month }); flash(`Đã chốt tháng ${ml}.`); rerender(); } catch (e) { b.disabled = false; o.innerHTML = str(html`<div class="alert error" id="bln-chot-loi">${e.message}</div>`); } return; }
        if (b.id === 'bln-chot-mo') { const d = dialog(html`<form class="stack" id="bln-mo-f" style="gap:10px"><h2 style="margin:0">Mở lại tháng ${ml}</h2><div>Mở rồi thì sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt, khoản ngoài ca của tháng này. Sửa xong bấm Chốt tháng ở thẻ Cuối tháng.</div>
            <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Mở lại</button></div></form>`);
          d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
            if (!w) { loi('Ghi lý do mở lại.'); return; } s.disabled = true;
            try { await rpc('app_luong_mo', { p_month: month, p_reason: w }); d.close(); d.remove(); flash(`Đã mở lại tháng ${ml}. Sửa xong nhớ bấm Chốt tháng ở thẻ Cuối tháng.`); rerender(); } catch (e) { s.disabled = false; loi(e.message); } }); } });
      // Ghép mã thử việc / Bỏ ghép — lưu rồi tải lại trang (so lại từ đầu)
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-ghepok], button[data-ghepbo]'); if (!b) return; const o = $('#bln-fkq');
        try { if (b.dataset.ghepok) { const ma = $(`select[data-ghepma="${b.dataset.ghepok}"]`)?.value; if (!ma) { o.innerHTML = str(html`<div class="alert error" id="bln-ghep-loi">Chọn mã HRM trước khi bấm Ghép.</div>`); return; }
            b.disabled = true; await rpc('app_bc_ma_ghep_luu', { p_emp: Number(b.dataset.ghepok), p_ma: ma }); }
          else { if (!window.confirm('Bỏ ghép mã này? Web sẽ so ca của mã thử việc riêng như trước.')) return; b.disabled = true; await rpc('app_bc_ma_ghep_bo', { p_emp: Number(b.dataset.ghepbo) }); }
          flash(b.dataset.ghepok ? 'Đã ghép mã — web so lại theo mã HRM.' : 'Đã bỏ ghép mã.'); rerender(); }
        catch (e) { b.disabled = false; o.innerHTML = str(html`<div class="alert error" id="bln-ghep-loi">Chưa lưu được: ${e.message}</div>`); } });
      // Bù vào web / Bỏ bù (tệp 303, như trang cũ): dòng "HRM có công, web không ghi đi làm" — xong thì đọc lại ca web rồi so lại
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-bu], button[data-bobu]'); if (!b) return; const o = $('#bln-fkq');
        const rs = Object.values(B.ngay).flatMap((n) => n.rows), r = rs.find((x) => (b.dataset.bu ? x.buK === b.dataset.bu : x.daBu === b.dataset.bobu)); if (!r) return;
        const ai = `${r.code} – ${r.name}`, ngayVi = `${r.d.slice(8)}/${r.d.slice(5, 7)}`;
        if (b.dataset.bu && !window.confirm(`Bù ${ai} vào ca ${r.ca} ${r.cs} ngày ${ngayVi}?\n\nWeb ghi người này đi làm ca này: làm thêm, không x2, giờ theo HRM ${r.hrm.vao}–${r.hrm.ra}. Tiền của ca không đổi. Bấm nhầm thì Bỏ bù.`)) return;
        if (b.dataset.bobu && !window.confirm(`Bỏ bù ${ai} ở ca ${r.ca} ${r.cs} ngày ${ngayVi}?\n\nWeb bỏ người này khỏi nhân sự ca đó (như trước khi bù).`)) return;
        b.disabled = true;
        try { if (b.dataset.bu) await rpc('app_bc_hrm_bu', { p_month: month, p_k: r.buK, p_emp: Number(r.e), p_date: r.d, p_cs: r.cs, p_shift: r.ca, p_in: r.hrm.vao, p_out: r.hrm.ra });
          else await rpc('app_bc_hrm_bo_bu', { p_month: month, p_k: r.daBu });
          [W, BU] = await Promise.all([rpc('app_bc_luong_ngay', { p_month: month }), rpc('app_bc_hrm_bu_ds', { p_month: month }).catch(() => BU)]);
          const y = scrollY; tinh(); ve(); scrollTo(0, y); $('#bln-fkq').innerHTML = str(html`<div class="alert ok" id="bln-bu-ok">${b.dataset.bu ? `Đã bù ${ai} vào ca ${r.ca} ${r.cs} ngày ${ngayVi}.` : `Đã bỏ bù ${ai} ở ca ${r.ca} ${r.cs} ngày ${ngayVi}.`}</div>`); }
        catch (e) { b.disabled = false; o.innerHTML = str(html`<div class="alert error" id="bln-bu-loi">Chưa ${b.dataset.bu ? 'bù' : 'bỏ bù'} được: ${e.message}</div>`); } });
      $('#bln-fl').addEventListener('change', async (ev) => { const f = ev.target.files?.[0], o = $('#bln-fkq'); if (!f) return;
        o.innerHTML = str(html`<div class="st-meta">Đang đọc file…</div>`);
        try { const l = docLuongHrm(await docTrang(f));
          if (l.thang.length && !l.thang.includes(month)) { o.innerHTML = str(html`<div class="alert error" id="bln-f-lech">File này là Báo cáo lương tháng ${l.thang.map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.</div>`); return; }
          L = l; meta = { ten: f.name, at: '' }; tinh(); ve();
          try { const r = await nhoGhi(month, 'luong', l, f.name, 1); if (r) { meta = r; tinh(); ve(); }   // dấu giờ file mới → dấu Chốt cũ tự hết
            $('#bln-file').innerHTML = str(fileHtml()); o.innerHTML = str(html`<div class="alert ok" id="bln-f-luu">Đã đọc file và lưu lên web.</div>`);
            if (r) await kiemSau(); }   // phần việc 8: file lưu xong → so lại các ngày đã chốt (nút "Lấy lại số liệu HRM": tiện ích đã so trước khi báo xong, trang chỉ vẽ lại)
          catch (e) { o.innerHTML = str(html`<div class="alert warn" id="bln-f-kluu">Đã so theo file mới, nhưng chưa lưu được file lên web (${e.message}) — mở lại trang sẽ phải chọn lại.</div>`); }
        } catch (e) { o.innerHTML = str(html`<div class="alert error" id="bln-f-loi">${e.message}</div>`); } ev.target.value = ''; });
      return mountHrmSync(month, () => rerender());   // tiện ích tự lấy HRM vừa lưu số liệu mới của tháng này → vẽ lại trang
    },
  };
}
