// Chốt tháng › Bảng lương theo ngày (#/quan-ly/chot-thang/luong-ngay?thang=&ngay=) — anh Tiến chốt 10/12/2026; 11/12 thay trang Đối soát lương HRM cũ
// (khung Cuối tháng: xuất file phiếu, chốt bảng công tháng; Bù vào web; Ghép mã thử việc — bln_cuoi.js). Chủ + Quản lý tổng (Chốt tháng chỉ Chủ). Mỗi ngày: Ca Sáng / Chiều / Tối, trong mỗi ca đủ 5 cơ sở và ĐỦ mọi nhân viên; trái là số WEB, phải là số HRM, cột cuối nói lệch chỗ nào.
// File HRM là chuẩn trả lương — bảng này để anh đối chiếu rồi sửa trên HRM. Chỉ làm cho máy tính (anh: "k cần giao diện đt"), điện thoại vuốt ngang.
// Số liệu: app_bc_luong_ngay (tệp 304) + app_bang_cong + app_bc_hrm + file Báo cáo lương đã lưu (app_bc_hrm_file). Phép tính ở ../bang_luong_ngay_tinh.js.
// 16/12 tối (anh Tiến chốt "Gộp vào một bảng" → "Chốt, dòng con"): việc MÁY sửa trên HRM của tuần đã Chốt tuần nằm ngay ở bảng Theo ngày — dòng xanh
// "└ Máy sửa HRM" dưới người đó, thanh tuần trên bảng ngày (tích / cho máy làm / tự lập / sổ), lịch có gạch tuần đã chốt + "N việc máy" + "N quên giờ" (../bln_may.js).
import { docTrang } from '../bang_cong_hrm.js?v=2026.12.18.10';
import { nhoDoc, nhoGhi } from '../bang_cong_hrm_nho.js?v=2026.12.18.10';
import { docLuongHrm, docMauHrm, dyK, fileHrm, phieuHrm, phieuTrangThai } from '../bang_cong_hrm_tinh.js?v=2026.12.18.10';
import { apDungGhep, cuoiHtml, dsPhieu, ganBu, ghepHtml, phieuTaiHtml, phieuTich, sach, taiVe } from '../bln_cuoi.js?v=2026.12.18.10';
import { CA, CS, LUONG_LECH, theoNhanVien, locNhanVien, bangLuongNgay, thongCaChotHrm, THU_TOI_DA, khoaThua, tepSo, quenGio } from '../bang_luong_ngay_tinh.js?v=2026.12.18.10';
import { xlsx } from '../excel.js?v=2026.12.18.10';
import { MAX_VIEC, laGo, mayLo } from '../hrm_tuan_tinh.js?v=2026.12.18.10';
import { ctCss, ctHrm } from '../hrm_ct.js?v=2026.12.18.10';
import { quenNho } from '../hrm_may.js?v=2026.12.18.10';
import { MAY_CSS, demMay, dongCon, ganViec, goiGui, laViec, napMay, thanhTuan, tichBar, tichCua, tichViec } from '../bln_may.js?v=2026.12.18.10';
import { TUAN_CSS, bamTuan, tuanHtml } from '../bln_tuan.js?v=2026.12.18.10';   // khung Chốt tuần đầu trang (16/12 tối, thay thẻ Chốt tuần ở Duyệt theo buổi)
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
#bln .bln-cal { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 5px; margin-top: 8px; }
#bln .bln-d { border-radius: 7px; padding: 5px 0; text-align: center; font-size: 12px; border: 1px solid #d9e9dc; background: #eef7f0; color: #22663a; cursor: pointer; font-family: inherit; line-height: 1.35; min-height: 44px; }
#bln .bln-d b { display: block; font-size: 13px; }
#bln .bln-d.l { background: #fdeceb; border-color: #f1b3ad; color: #a02a1f; }
#bln .bln-d.p { background: #fff6e0; border-color: #f0cf7a; color: #7a5600; }
#bln .bln-d.c { background: #eaf1f8; border-color: #b9cde2; color: #2a4f7a; }
#bln .bln-d.k { background: #f4f1ec; border-color: #e3dccf; color: #8a7f74; cursor: default; }
#bln .bln-d.cur { outline: 2px solid #6b4f3a; outline-offset: 1px; }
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
#bln .bln-d .bln-db { display: block; margin: 2px 4px 0; padding: 0 2px; font-size: 11px; }
#bln .bln-t tr.tg td { font-weight: 700; background: #faf6f0; font-size: 11.5px; letter-spacing: -.2px; }   /* số tổng lớn (vd 2.615.000) không dính sang cột bên */
#bln .bln-ca { font-size: 17px; margin: 20px 0 4px; padding: 8px 12px; background: #6b4f3a; color: #fff; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
#bln .bln-ca span { font-size: 13px; font-weight: 400; }
#bln .bln-ca .red { color: #ffd0c9; } #bln .bln-ca .vang { color: #ffe3a3; } #bln .bln-ca .grn { color: #cfeed2; }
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
${raw(MAY_CSS)}${raw(TUAN_CSS)}
</style>`;

const thang = (p) => { const nay = new Date(Date.now() + 7 * 3600e3), truoc = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(p || '') ? p : truoc; };   // mặc định: tháng trước (tháng đang chấm lương)
const cacNgay = (m) => { const [y, mm] = m.split('-').map(Number), n = new Date(y, mm, 0).getDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
const tenNgay = (d) => `${THU[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const c7 = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10), thuHai = (d) => c7(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));
const dmN = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
let PHIEN = 0;   // lần vẽ trang — việc máy nạp xong muộn chỉ vẽ lại đúng trang đã gọi nó (đổi tháng giữa chừng thì bỏ)

// ---- một dòng nhân viên
let XONG = new Set(), CAN_BU = false;   // XONG = mọi dấu đã tích của tháng (ô "đồng ý lập" = dyK); CAN_BU = được Bù vào web (tệp 303)
// MAY = phiếu x2 / trừ / phạt của tuần đã Chốt tuần do máy lo trên HRM (phần 3, mayLo): k → { lop, chu, giu }. giu = máy bỏ qua → vẫn có ô tích (anh tự lập như cũ).
let MAY = new Map();
const dyO = (k) => { if (!k) return ''; const m = MAY.get(k);
  const o = html` <label class="bln-dy" title="Tích = đồng ý lập phiếu này trên HRM, đưa vào file phiếu ở khung Cuối tháng"><input type="checkbox" data-dy="${dyK(k)}" ${XONG.has(dyK(k)) ? 'checked' : ''}> đồng ý lập</label>`;
  return !m ? o : html`${m.giu ? o : ''} <span class="bln-may ${m.lop}" data-may="${k}">${m.chu}</span>`; };
// phạt quên check-in / check-out của HRM (anh Tiến 11/12: 20.000đ một lần) — nhãn ở dòng ca
const quenTag = (h) => html`${h?.qi > 0 ? html`<span class="bln-tag ng" data-quen="in">quên check-in ${vnd(h.qi)}đ</span>` : ''}${h?.qo > 0 ? html`<span class="bln-tag ng" data-quen="out">quên check-out ${vnd(h.qo)}đ</span>` : ''}`;
const quenNgan = (h) => html`${h.qi > 0 ? html`<div><span class="bln-tag ng" data-quen="in" title="Quên check-in ${vnd(h.qi)}đ">quên vào</span></div>` : ''}${h.qo > 0 ? html`<div><span class="bln-tag ng" data-quen="out" title="Quên check-out ${vnd(h.qo)}đ">quên ra</span></div>` : ''}`;   // ô hẹp ở bảng theo nhân viên
const quenO = (h) => (h.qi + h.qo ? html`<span data-quenso="${h.qi + h.qo}">${h.qi + h.qo} lần</span><div class="bln-chu" style="font-size:11px">${vnd(h.qTien)}</div>` : so(0));
// vs = việc máy sửa HRM của dòng (tuần đã Chốt tuần) · con = các dòng con "└ Máy sửa HRM" — đặt ngay sau dòng chi tiết HRM
function dong(r, vs = [], con = '') {
  // phần 4 (tệp 317, anh chốt 17/12 "XOÁ CA"): HRM tự phạt mà web không phạt, máy lo gỡ lịch → không còn dòng đỏ "xoá", chỉ trỏ xuống dòng máy
  const goV = vs.filter((x) => laGo(x.v) && laViec(x) && !x.s?.co_san && x.s?.trang !== 'da_hoan'), coGo = goV.length > 0;
  const goChu = `HRM tự phạt — máy gỡ lịch ${goV.some((x) => String(x.v.k).startsWith('gq:')) ? 'ở quán này' : 'ca này'} ↓`;
  const w = r.web, h = r.hrm, cls = r.tt === 'lech' ? 'l' : r.tt === 'phieu' ? 'p' : r.tt === 'chot' ? 'c' : '';
  const coCt = !!(h && !h.khongCa && h.ct);   // 16/12: file HRM có cột chi tiết (Nguồn / Người sửa / Lý do…) → dòng chi tiết ngay dưới, trải 6 cột HRM
  const nhan = html`${r.maWeb ? html`<span class="bln-tag hr" data-maweb="${r.maWeb}">mã web ${r.maWeb}</span>` : ''}${r.nhan.map((n) => html`<span class="bln-tag ${NHAN[n][1]}">${NHAN[n][0]}</span>`)}${r.kieu === 'hrm' ? html`<span class="bln-tag hr">chỉ HRM</span>` : ''}${r.kieu === 'khoan' ? html`<span class="bln-tag hr">không theo ca</span>` : ''}${quenTag(r.hrm)}`;
  const luongW = !w ? '' : r.nhan.includes('tm') ? (w.luong ? vnd(w.luong) : html`<span class="red">chưa ghi</span>`) : w.luong != null ? vnd(w.luong) : r.kieu === 'lam' ? html`<span class="mo">${r.nhan.includes('ft') ? 'tháng' : '?'}</span>` : '—';
  const web = r.kieu === 'hrm' ? html`<td class="bln-giua" colspan="7">— web không ghi đi làm ca này —</td>`
    : !w ? html`<td class="bln-giua" colspan="7">— web không ghi gì ngày này —</td>`   // dòng "không theo ca" chỉ có phía HRM (phiếu / tự phạt ở ngày web không có gì của người đó)
    : html`<td class="bln-vr">${w.in || w.out ? `${w.in || '?'} – ${w.out || '?'}` : '—'}</td><td>${r.kieu === 'lam' ? h2(w.gio) : '—'}</td><td>${luongW}</td><td>${so(w.phat)}</td><td>${so(w.cong)}</td><td>${so(w.tru)}</td><td class="bln-chu">${r.ghi.join(' · ')}</td>`;
  const VI = { tm: 'không qua HRM', ngoai: 'không có trong file HRM', chua: 'chưa có file HRM', chung: `chung dòng HRM với ca ${r.chung || ''}` };
  const hrm = h ? html`<td class="h bln-vr">${h.khongCa ? '—' : html`${h.vao || '?'} – ${h.ra || html`<span class="red">(trống)</span>`}`}</td><td class="h">${h.khongCa ? '—' : h2(h.gio)}</td><td class="h">${h.luong != null ? vnd(h.luong) : '—'}</td><td class="h">${so(h.phat)}</td><td class="h">${so(h.pc + h.cong)}</td><td class="h">${so(h.tru)}</td>`
    : r.tienMat ? html`<td class="h bln-vr">${r.tienMat.vao || r.tienMat.ra ? `${r.tienMat.vao || '?'} – ${r.tienMat.ra || '?'}` : '—'}<div><span class="bln-tag tm" data-tienmat="1">tiền mặt</span></div></td><td class="h">${h2(r.tienMat.gio)}</td><td class="h">${r.tienMat.luong ? vnd(r.tienMat.luong) : html`<span class="red">chưa ghi</span>`}</td><td class="h">${so(0)}</td><td class="h">${so(0)}</td><td class="h">${so(0)}</td>`   // ca trả tiền mặt (anh Tiến 10/12)
    : html`<td class="h bln-giua" colspan="6">${VI[r.hrmVi] || (r.kieu === 'lam' ? '— không có ca —' : '—')}</td>`;
  const hrmGhi = h ? [h.ten && !h.khongCa && r.kieu !== 'lam' ? `HRM: ${h.cs} · ${h.ten}` : '', h.pc ? `HRM phụ cấp ca ${vnd(h.pc)}đ` : '', h.phat - h.tu > 0 ? `HRM phạt theo ca ${vnd(h.phat - h.tu)}đ (đi muộn / về sớm / quên bấm)` : ''].filter(Boolean) : [];
  const g = r.gio;   // lệch giờ / lương: nút Duyệt cạnh dòng đỏ; đã duyệt thì chữ xám + Hoàn tác (anh Tiến 10/12)
  const tv = r.thu, nv = r.nv?.duyet ? null : r.nv;   // nv: nút "Nghỉ việc, không lương" cạnh nút Thử việc (anh Tiến 10/12)   // web có ca, HRM chưa có: nút "Thử việc, không lương"; đã bấm thì chữ xám + Hoàn tác (anh Tiến 10/12)
  const cuoi = html`${r.lech.map((t) => (coGo && /^HRM tự phạt/.test(t) ? html`<div class="mo" data-maygo="1">${goChu}</div>` : g && !g.duyet && t === g.chu ? html`<div class="red">${t} <button type="button" class="bln-nut" data-duyet="${g.k}">Duyệt</button></div>` : tv && !tv.duyet && t === tv.chu ? html`<div class="red">${t} ${tv.het ? html`<span class="bln-chu" data-tvhet="1" style="font-weight:400">(đã tích thử việc đủ ${tv.da} ca — mỗi người tối đa ${THU_TOI_DA})</span>` : html`<button type="button" class="bln-nut" data-duyet="${tv.k}" data-e="${r.e}">Thử việc, không lương</button>`}${nv ? html`<button type="button" class="bln-nut" data-duyet="${nv.k}" data-nvv="1">Nghỉ việc, không lương</button>` : ''}</div>` : r.buK && CAN_BU ? html`<div class="red">${t} <button type="button" class="bln-nut" data-bu="${r.buK}" title="Web ghi người này đi làm ca này: làm thêm, không x2, giờ theo HRM">Bù vào web</button></div>` : html`<div class="red">${t}</div>`))}${r.daBu ? html`<div class="bln-dd" data-dabu="1"><span class="bln-tag bu">đã bù từ HRM</span>${CAN_BU ? html` <button type="button" class="bln-nut ht" data-bobu="${r.daBu}">Bỏ bù</button>` : ''}</div>` : ''}${tv?.duyet ? html`<div class="bln-dd"><span class="grn">✓ Ngày thử việc — không lương</span> (không cần có trên HRM) <button type="button" class="bln-nut ht" data-hoan="${tv.k}">Hoàn tác</button></div>` : ''}${nv && !tv ? html`<div><button type="button" class="bln-nut" data-duyet="${nv.k}" data-nvv="1">Nghỉ việc, không lương</button> <span class="bln-chu">nếu là ca của người đã nghỉ việc (có đi làm, không lương, vẫn tính định biên)</span></div>` : ''}${r.nv?.duyet ? html`<div class="bln-dd" data-nvda="1"><span class="grn">✓ Nghỉ việc — có đi làm, không lương</span> (vẫn tính định biên, không cần có trên HRM) <button type="button" class="bln-nut ht" data-hoan="${r.nv.k}">Hoàn tác</button></div>` : ''}${g?.duyet ? html`<div class="bln-dd"><span class="grn">✓ Đã duyệt lệch giờ</span> — ${g.chu} <button type="button" class="bln-nut ht" data-hoan="${g.k}">Hoàn tác</button></div>` : ''}${r.lechP.map((t, j) => html`<div class="vang">${t}${dyO(r.lechPK?.[j])}</div>`)}${r.chot?.duyet ? html`<div class="bln-dd"><span class="grn">✓ Đã chốt theo ${r.chot.theo === 'hrm' ? 'HRM' : 'web'}</span> — ${r.chot.theo === 'hrm' ? 'HRM đúng, để nguyên' : 'đã sửa trên HRM, chờ tải file mới'} <button type="button" class="bln-nut ht" data-hoan="${r.chot.kd}">Hoàn tác</button></div>${[...(r.lechC || []), ...(r.lechPC || [])].map((t) => html`<div class="bln-chu">${t}</div>`)}` : r.chot ? html`<div><button type="button" class="bln-nut ch" data-ck="${r.chot.k}" title="Xem giờ hai bên rồi chọn chốt theo web hay theo HRM">Chốt</button></div>` : ''}${!r.lech.length && !r.lechP.length && !g?.duyet && !tv?.duyet && !r.nv?.duyet && !r.chot?.duyet ? (r.tt === 'khop' ? html`<div class="grn">✓ khớp</div>` : r.tienMat?.luong ? html`<div class="grn" data-tmok="1">✓ đã trả tiền mặt</div>` : html`<div class="mo">không so</div>`) : ''}${hrmGhi.map((t) => html`<div class="bln-chu">${t}</div>`)}`;
  return html`<tr class="${cls}${coCt ? ' coct' : ''}" data-tt="${r.tt}" data-nv="${r.code}"${g?.duyet ? html` data-dd="1"` : ''}${tv?.duyet ? html` data-tv="1"` : ''}${r.chot?.duyet ? html` data-chot="${r.chot.theo}"` : ''}><td class="t">${r.code} – ${r.name}${nhan}${r.e && r.cs ? html`<div><button type="button" class="bln-them" data-ktthem="${r.e}" data-ktd="${r.d}" data-ktcs="${r.cs}" title="Thêm phiếu cộng / trừ nhập tay của web cho người này">+ phiếu</button></div>` : ''}</td>${web}${hrm}<td class="t">${cuoi}</td></tr>${coCt ? html`<tr class="${cls} hctr" data-hct="${r.code}"><td colspan="8"></td><td class="h" colspan="6">${ctHrm(h)}</td><td></td></tr>` : ''}${con}${r.items.filter((i) => i.tay).map((i) => { const cg = i.cot === 'cong', id = String(i.k).replace(/^kt:/, '');
    return html`<tr class="phieu web ${cg ? 'cg' : 'tr'}" data-ktdong="${id}"><td class="t" colspan="5">└ <span class="bln-tag ${cg ? 'x2' : 'ng'}">Phiếu ${cg ? 'cộng' : 'trừ'} web</span> <strong>${vnd(i.tien)}đ</strong>${i.lyDo ? ` · ${i.lyDo}` : ''}<span class="bln-chu"> · ${i.sub.replace(/ · (cộng|trừ) vào lương .*$/, '') || 'nhập tay'}</span></td><td>${cg ? vnd(i.tien) : ''}</td><td>${cg ? '' : vnd(i.tien)}</td><td class="t"><button type="button" class="bln-nut ht" data-ktsua="${id}">Sửa</button><button type="button" class="bln-nut" data-ktxoa="${id}">Xoá</button></td><td class="h" colspan="6"></td><td class="t">${i.trang === 'co' ? html`<span class="grn">✓ HRM đã có phiếu</span>` : html`<span class="vang">HRM chưa có phiếu</span>`}</td></tr>`; })}${(h?.phieuDs || []).map((p) => html`<tr class="phieu ${p.tru ? 'tr' : 'cg'}" data-phieu="${r.code}"><td class="t" colspan="8">└ <span class="bln-tag ${p.tru ? 'ng' : 'x2'}">Phiếu ${p.tru ? 'trừ' : 'cộng'} HRM</span> <strong>${vnd(p.tien)}đ</strong>${p.ten ? ` · "${p.ten}"` : ''}${p.ghi ? ` · ghi chú trên HRM: ${p.ghi}` : ''}</td><td class="h" colspan="4"></td><td class="h">${p.tru ? '' : vnd(p.tien)}</td><td class="h">${p.tru ? vnd(p.tien) : ''}</td><td class="t">${p.khop ? html`<span class="grn">✓ ${p.khop}</span>` : html`<span class="mo">web không có khoản tương ứng</span>`}</td></tr>`)}`;
}
const COLS = [11.5, 6, 4, 6.5, 5, 5, 5, 10, 6, 4, 6.5, 6, 5.5, 4.5, 14.5];   // % bề ngang bảng
const DAU = html`<colgroup>${COLS.map((w) => html`<col style="width:${w}%">`)}</colgroup>
  <tr><th class="g" colspan="8">WEB (phiếu ca đã chốt)</th><th class="hg" colspan="6">HRM (file Báo cáo lương)</th><th class="g">So</th></tr>
  <tr><th class="t">Nhân viên</th><th>Vào – Ra</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th class="t">Ghi chú</th>
    <th class="h">Vào – Ra</th><th class="h">Giờ</th><th class="h">Lương</th><th class="h">Phạt</th><th class="h">Cộng</th><th class="h">Trừ</th><th class="t">Lệch chỗ nào</th></tr>`;
const tongDs = (ds) => ({ nguoi: new Set(ds.filter((r) => r.kieu === 'lam').map((r) => r.e)).size, lech: ds.filter((r) => r.lech.length).length, phieu: ds.filter((r) => r.lechP.length).length, chot: ds.filter((r) => r.chot?.duyet).length, chotH: ds.filter((r) => r.chot?.theo === 'hrm').length,
  wg: ds.reduce((a, r) => a + (r.kieu === 'lam' ? r.web.gio : 0), 0), wl: ds.reduce((a, r) => a + (r.kieu === 'lam' ? r.web.luong || 0 : 0), 0), wp: ds.reduce((a, r) => a + (r.web?.phat || 0), 0), wc: ds.reduce((a, r) => a + (r.web?.cong || 0), 0), wt: ds.reduce((a, r) => a + (r.web?.tru || 0), 0),
  hg: ds.reduce((a, r) => a + (r.hrm?.gio || 0) + (r.tienMat?.gio || 0), 0), hl: ds.reduce((a, r) => a + (r.hrm?.luong || 0) + (r.tienMat?.luong || 0), 0), htm: ds.reduce((a, r) => a + (r.tienMat?.luong || 0), 0), hp: ds.reduce((a, r) => a + (r.hrm?.phat || 0), 0), hc: ds.reduce((a, r) => a + (r.hrm ? r.hrm.pc + r.hrm.cong : 0), 0), ht: ds.reduce((a, r) => a + (r.hrm?.tru || 0), 0) });
const gomTm = (t) => (t.htm ? ` (gồm ${vnd(t.htm)}đ tiền mặt)` : '');   // tổng phía HRM có cộng tiền mặt đã trả (anh Tiến 10/12)
const nhanLech = (t) => (t.lech || t.phieu ? html`${t.lech ? html`<span class="red">${t.lech} dòng lệch</span>` : ''}${t.lech && t.phieu ? ' · ' : ''}${t.phieu ? html`<span class="vang">${t.phieu} dòng thiếu phiếu</span>` : ''}${t.chot ? ` · ${t.chot} dòng đã chốt` : ''}` : t.chot ? html`<span class="grn" data-chothet="1">✓ đã chốt hết (${t.chot} dòng)${t.chot > t.chotH ? ' — chờ tải file' : ''}</span>` : html`<span class="grn">khớp hết</span>`);

// ---- bảng của một ngày
// may = { W, chiMay }: W = việc máy sửa HRM của tuần (bln_may.js tuanMay; null khi tuần chưa chốt / đang nạp) · chiMay = lọc "Chỉ hiện dòng có việc máy"
function ngayHtml(B, d, chiLech, db = () => null, may = null) {
  const n = B.ngay[d], W = may?.W && !may.W.loiS && may.W.N ? may.W : null;
  const G = W ? ganViec(n?.rows || [], W.dong.filter((x) => String(x.v.d) === d)) : null, vsOf = (r) => G?.theo.get(r) || [];
  const con = (vs, ma) => html`${vs.map((x) => dongCon(x, { tu: W.tu, chu: W.chu, tien: W.N?.tien, ma }))}`;
  // việc máy không thấy dòng người cùng ngày · cơ sở: dòng người tối giản rồi tới dòng con
  const dongLe = (z) => html`<tr data-nv="${z.code}" data-le="1"><td class="t">${z.code} – ${z.ten}</td><td class="bln-giua" colspan="13">— bảng ngày không có dòng của người này ở ${z.ca ? `ca ${z.ca.toLowerCase()} ` : ''}${z.cs} —</td><td class="t"></td></tr>${con(z.vs, z.code)}`;
  if (!n) return html`<div class="st-meta" id="bln-trong">Ngày ${d.slice(8)}/${d.slice(5, 7)} chưa có phiếu ca nào đã chốt${B.coL ? ' và HRM cũng không có ca' : ''}.</div>${G?.le.length ? html`<div class="bln-cuon"><table class="bln-t">${DAU}${G.le.map(dongLe)}</table></div>` : ''}`;
  const chiMay = !!may?.chiMay, loc = chiLech || chiMay;   // bật cả hai lọc: hiện dòng lệch HOẶC dòng có việc máy
  const hien = (r) => !loc || (chiLech && (r.tt === 'lech' || r.tt === 'phieu')) || (chiMay && vsOf(r).length > 0);
  const khoi = (ca, ten) => { const ds = n.rows.filter((r) => r.ca === ca), le = (G?.le || []).filter((z) => z.ca === ca); if (!ds.length && !le.length) return ''; const t = tongDs(ds);
    const vsCa = [...ds.flatMap(vsOf), ...le.flatMap((z) => z.vs)];
    const than = CS.concat([...new Set([...ds.map((r) => r.cs), ...le.map((z) => z.cs)])].filter((c) => !CS.includes(c))).map((cs) => { const a = ds.filter((r) => r.cs === cs), lc = le.filter((z) => z.cs === cs); if (!a.length && !lc.length) return ''; const tc = tongDs(a), b = a.filter(hien); if (loc && !b.length && !(chiMay && lc.length)) return '';
      const vsCs = [...a.flatMap(vsOf), ...lc.flatMap((z) => z.vs)];
      const x = ca ? db(d, ca, cs) : null;   // so với định biên: số người lấy theo HRM + người trả ngoài (anh Tiến 10/12)
      const nguoi = x ? html`HRM ${x.hrm} người đi làm${x.tm ? ` + ${x.tm} trả ngoài` : ''}${x.tv ? ` + ${x.tv} thử việc` : ''}${x.nv ? ` + ${x.nv} nghỉ việc` : ''}${x.ch ? ` + ${x.ch} đã chốt` : ''} <span class="bln-chu" style="font-weight:400">(web ghi ${tc.nguoi}${a.some((r) => r.kieu !== 'nghi' && r.nhan.includes('kdb')) ? ' · không tính kế toán' : ''})</span>${x.need == null ? '' : html` · <span class="bln-db ${x.ok ? 'ok' : x.st}" data-db="${x.ok ? `${x.st}-ok` : x.st}">định biên ${x.need} → ${x.st === 'du' ? 'đủ' : x.st === 'thieu' ? `thiếu ${-x.diff}` : `thừa ${x.diff}`}${x.ok ? ' · anh đã đồng ý' : ''}</span>${x.st === 'du' ? '' : x.ok ? html` <button type="button" class="bln-nut ht" data-hoan="${x.k}">Hoàn tác</button>` : html` <button type="button" class="bln-nut ch" data-tk="${x.k}">Đồng ý ${x.st === 'thua' ? 'thừa' : 'thiếu'}</button>`}`}` : `${tc.nguoi} người đi làm`;
      const box = a.length > 0 && a.every((r) => r.hrmVi === 'box');   // Lela Box: web không có phiếu ca → chỉ xem số HRM (anh Tiến 10/12: "có 1 chấm công hrm đi làm là đúng r chứ" → đếm người theo HRM, không ghi 0)
      const mo = a.filter((r) => r.chot && !r.chot.duyet).map((r) => r.chot.k);   // dòng đỏ / vàng chưa chốt của khối này — từ 2 dòng thì có nút chốt một lần
      return html`<tr class="cs" data-cs="${cs}"><td colspan="15"><span class="bln-cs">${cs}</span> · ${nguoi} · ${box ? html`<span class="mo" data-box="1" style="font-weight:400">web không có phiếu ca ${cs === 'LLB' ? 'Lela Box' : cs} — chỉ xem, không so</span>` : nhanLech(tc)}${vsCs.length ? ` · ${demMay(vsCs)}` : ''}${mo.length > 1 ? html` <button type="button" class="bln-nut ch" data-chotca="${mo.join(',')}" title="Xem giờ hai bên của các dòng này rồi chọn chốt theo web hay theo HRM">Chốt cả ca (${mo.length} dòng)</button>` : ''}</td></tr>${(ca ? B.caDai?.[`${d}|${ca}|${cs}`] || [] : []).map((p) => html`<tr class="cadai" data-cadai="${p.ma}"><td colspan="15">+ <strong>${p.ma} – ${p.ten}</strong> · HRM ${p.tenCa} ${p.vao}–${p.ra || '?'} · HRM tính có mặt ở ca ${ca.toLowerCase()} (chồng giờ) nên đếm vào định biên ca này${p.caHien && p.caHien !== ca ? ` — dòng lương xem ở Ca ${p.caHien}` : ''}</td></tr>`)}${b.map((r) => dong(r, vsOf(r), W ? con(vsOf(r), r.code) : ''))}${lc.map(dongLe)}`; });
    const an = chiMay ? !ds.some(hien) && !le.length : chiLech && !t.lech && !t.phieu;   // khối ca không còn dòng nào để hiện theo lọc
    if (an) return html`<div class="bln-ca" data-ca="${ca}"><strong>${ten}</strong><span>${t.nguoi} người · ${!chiMay ? 'khớp hết (đang ẩn dòng khớp)' : chiLech ? 'khớp hết, không có việc máy (đang lọc)' : 'không có việc máy (đang lọc)'}</span></div>`;
    return html`<div class="bln-ca" data-ca="${ca}"><strong>${ten}</strong><span>${t.nguoi} người · Web ${vnd(t.wl)}đ | HRM ${vnd(t.hl)}đ${gomTm(t)} · ${nhanLech(t)}${vsCa.length ? ` · ${demMay(vsCa)}` : ''}</span></div>
      <div class="bln-cuon"><table class="bln-t">${DAU}${than}
        <tr class="tg"><td class="t" colspan="2">Cộng ${ten.toLowerCase()}</td><td>${h2(t.wg)}</td><td>${vnd(t.wl)}</td><td>${so(t.wp)}</td><td>${so(t.wc)}</td><td>${so(t.wt)}</td><td></td><td class="h"></td><td class="h">${h2(t.hg)}</td><td class="h">${vnd(t.hl)}${t.htm ? html`<div class="bln-chu" data-gomtm="1" style="white-space:normal;font-size:11px;line-height:1.3">gồm ${vnd(t.htm)} tiền mặt</div>` : ''}</td><td class="h">${so(t.hp)}</td><td class="h">${so(t.hc)}</td><td class="h">${so(t.ht)}</td><td class="t">${nhanLech(t)}</td></tr></table></div>`; };
  const cs = CS.map((c) => [c, tongDs(n.rows.filter((r) => r.cs === c))]).filter(([, t]) => t.nguoi || t.hg);
  return html`${CA.map((ca) => khoi(ca, `Ca ${ca}`))}${khoi('', 'Khoản cộng / trừ không theo ca')}
    <div class="bln-ca" style="background:#4a5a4a"><strong>Tổng cả ngày theo cơ sở</strong><span>lương chưa gồm cộng / trừ / phạt</span></div>
    <div class="bln-cuon"><table class="bln-t" id="bln-tong" style="width:760px;min-width:0"><tr><th class="t">Cơ sở</th><th>Người (web)</th><th>Giờ web</th><th>Lương web</th><th class="h">Giờ HRM</th><th class="h">Lương HRM</th><th class="t">So</th></tr>
      ${cs.map(([c, t]) => html`<tr><td class="t"><strong>${c}</strong></td><td>${t.nguoi}</td><td>${h2(t.wg)}</td><td>${vnd(t.wl)}</td><td class="h">${h2(t.hg)}</td><td class="h">${vnd(t.hl)}${t.htm ? html`<div class="bln-chu" style="white-space:normal;font-size:11px;line-height:1.3">gồm ${vnd(t.htm)}<br>tiền mặt</div>` : ''}</td><td class="t">${nhanLech(t)}</td></tr>`)}</table></div>`;
}

// ---- bảng theo nhân viên (anh Tiến chốt 10/12): mỗi người một dòng tổng tháng, bấm tên mở từng ca, hàng lọc ngay dưới tiêu đề cột
const LOC_CO = [['', 'Tất cả'], ['co', 'Có'], ['khong', 'Không có']];
const LOC_CH = [['', 'Tất cả'], ['lech', 'Chênh từ 10.000đ'], ['it', 'HRM ít hơn web'], ['nhieu', 'HRM nhiều hơn web']];
const LOC_VIEC = [['', 'Tất cả'], ['lech', 'Còn lệch'], ['phieu', 'Thiếu phiếu'], ['chot', 'Đã chốt'], ['khop', 'Khớp hết']];
const TEN_LOC = { quen: 'Quên chấm công', wPhat: 'Phạt web', wCong: 'Cộng web', wTru: 'Trừ web', hPhat: 'Phạt HRM', hCong: 'Cộng HRM', hTru: 'Trừ HRM', pc: 'Phụ cấp ca', chenh: 'Chênh', viec: 'Còn việc' };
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
  return html`<div class="bln-ca" data-xem="nv"><strong>Tháng ${ml} — theo nhân viên</strong><span id="bln-nv-so">${dangLoc.length || Lc.q ? `${ds.length} / ${tat.length} người (đang lọc${dangLoc.length ? `: ${dangLoc.map(([k]) => TEN_LOC[k]).join(', ')}` : ''})` : `${tat.length} người`} · Web ${vnd(tg.wl)}đ | HRM ${vnd(tg.hl)}đ (chưa gồm phụ cấp ca)${nL ? html` · <span class="red">${nL} người còn lệch</span>` : ''}${nP ? html` · <span class="vang">${nP} người thiếu phiếu</span>` : ''}${tg.qn ? html` · <span id="bln-nv-quen">quên chấm công ${tg.qn} lần (${vnd(tg.qt)}đ)</span>` : ''}</span></div>
    ${B.coL && !coQ ? html`<div class="alert warn" id="bln-nv-quen-cu">File Báo cáo lương đang lưu được đọc trước khi tách phạt quên check-in / check-out nên cột Quên CC chưa có số — anh tải lại file Báo cáo lương tháng ${ml} một lần.</div>` : ''}
    <div class="bln-cuon"><table class="bln-t bln-nv" id="bln-nv">
      <colgroup>${[13.6, 3.5, 4, 6.2, 4.7, 4.7, 4.3, 3.5, 4, 6.2, 4.7, 4.7, 4.3, 5.4, 6.4, 5.8, 14].map((x) => html`<col style="width:${x}%">`)}</colgroup>
      <tr><th class="g" colspan="7">WEB (phiếu ca đã chốt)</th><th class="hg" colspan="8">HRM (file Báo cáo lương)</th><th class="g" colspan="2">So</th></tr>
      <tr><th class="t">Nhân viên</th><th>Số ca</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th class="h">Số ca</th><th class="h">Giờ</th><th class="h">Lương</th><th class="h">Phạt</th><th class="h">Cộng</th><th class="h">Trừ</th><th class="h">Phụ cấp ca</th><th class="h" style="white-space:normal">Quên CC<br><span style="font-weight:400;font-size:11px">20.000đ/lần</span></th><th style="white-space:normal">Chênh<br><span style="font-weight:400;font-size:11px">HRM − Web</span></th><th class="t">Còn việc</th></tr>
      <tr class="loc"><td class="t bln-chu">Lọc ▸ ${dangLoc.length ? html`<a href="#" id="bln-nv-bo">bỏ lọc</a>` : ''}</td><td></td><td></td><td></td><td>${chon('wPhat', LOC_CO)}</td><td>${chon('wCong', LOC_CO)}</td><td>${chon('wTru', LOC_CO)}</td>
        <td class="h"></td><td class="h"></td><td class="h"></td><td class="h">${chon('hPhat', LOC_CO)}</td><td class="h">${chon('hCong', LOC_CO)}</td><td class="h">${chon('hTru', LOC_CO)}</td><td class="h">${chon('pc', LOC_CO)}</td><td class="h">${chon('quen', LOC_CO)}</td><td>${chon('chenh', LOC_CH)}</td><td class="t">${chon('viec', LOC_VIEC)}</td></tr>
      ${ds.length ? ds.map(dong) : html`<tr><td class="bln-giua" colspan="17" id="bln-nv-trong">Không có ai khớp bộ lọc.</td></tr>`}
      <tr class="tg"><td class="t">Cộng ${ds.length} người</td><td>${tg.wca}</td><td>${h2(tg.wg)}</td><td>${vnd(tg.wl)}</td><td>${so(tg.wp)}</td><td>${so(tg.wc)}</td><td>${so(tg.wt)}</td><td class="h">${tg.hca}</td><td class="h">${h2(tg.hg)}</td><td class="h">${vnd(tg.hl)}</td><td class="h">${so(tg.hp)}</td><td class="h">${so(tg.hc)}</td><td class="h">${so(tg.ht)}</td><td class="h">${so(tg.pc)}</td><td class="h">${tg.qn ? html`${tg.qn} lần<div class="bln-chu" style="font-size:11px">${vnd(tg.qt)}</div>` : so(0)}</td><td>${chenhO(tg.ch, '')}</td><td class="t">${nL ? `${nL} lệch` : ''}${nL && nP ? ' · ' : ''}${nP ? `${nP} thiếu phiếu` : ''}</td></tr></table></div>
    <div class="bln-chu" style="margin-top:6px">Chênh = (Lương + Cộng − Trừ − Phạt của HRM, không tính phụ cấp ca) − (Lương + Cộng − Trừ − Phạt của web); người lương tháng / không có số HRM không tính. Bấm tên để mở từng ca, bấm ngày để sang bảng ngày đó (Duyệt, Chốt, + phiếu làm ở bảng ngày).</div>`;
}

export async function render({ params, me }) {
  const dau = html`${CSS}<div class="page-head"><div><h1>Chốt tháng</h1></div></div>`;
  if (!['chu', 'ql_tong'].includes(me?.role)) return { title: 'Bảng lương theo ngày', html: html`${dau}<div class="card" id="bln-chu">Trang này chỉ Chủ và Quản lý tổng xem được.</div>` };
  const chu = me?.role === 'chu';
  quenNho();   // số liệu việc máy sửa HRM (napTuan) tính lại mỗi lần mở trang
  const month = thang(params.thang), ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  let W = null, loiW = '';
  let CVT = null, BU = null, G = [];   // G = mã thử việc đã ghép với mã HRM (app_bc_ma_ghep)   // BU = app_bc_hrm_bu_ds { can, ds } (tệp 303)
  let TD = null;   // TD = app_hrm_tuan_ds { tuan, hom_nay, la_chu } | { loi } — khung Chốt tuần đầu trang (../bln_tuan.js)
  let HS = null, loiHS = '';   // HS = app_hrm_so_thang { tuan_chot, so } (tệp 312): tuần đã Chốt tuần + sổ máy sửa HRM của tháng
  const [D, X, H, KT, F] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_bc_hrm', { p_month: month }).catch(() => null), rpc('app_ca_helpers').catch(() => null),
    rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : [])).catch(() => []), nhoDoc(month),
    rpc('app_bc_luong_ngay', { p_month: month }).then((r) => { W = r || []; }).catch((e) => { loiW = e.message || String(e); }),
    rpc('app_cv_thang', { p_month: month }).then((r) => { CVT = r; }).catch(() => {}),
    rpc('app_bc_hrm_bu_ds', { p_month: month }).then((r) => { BU = r; }).catch(() => {}),
    rpc('app_hrm_tuan_ds').then((r) => { TD = r; }).catch((e) => { TD = { loi: e?.message || String(e) }; }),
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
    MAYK = new Set([...MAY].filter(([, m]) => !m.giu).map(([k]) => k)); XF = new Set([...XONG].filter((x) => ![...MAYK].some((k) => dyK(k) === x)));
    FX = B && L ? fileHrm(P, L, mau, XONG, B.tu, MAYK) : null; };
  let MAYK = new Set(), XF = new Set();   // MAYK = khoá phiếu máy lo (không ô tích) · XF = dấu đồng ý trừ phiếu máy lo
  // ca thử việc đã tích ở tháng trước / tháng sau (thử việc có thể vắt qua hai tháng) — chỉ đọc khi anh bấm nút lần đầu
  let thuKhac = null;
  const docThuKhac = async () => { if (thuKhac) return thuKhac; const o = {}, [y, m] = month.split('-').map(Number), kia = [new Date(Date.UTC(y, m - 2, 1)), new Date(Date.UTC(y, m, 1))].map((d) => d.toISOString().slice(0, 7));
    for (const t of kia) { const x = await rpc('app_bc_hrm', { p_month: t }).catch(() => null); for (const k of x?.xong || []) { const p = /^blt:(\d+):/.exec(String(k)); if (p) o[p[1]] = (o[p[1]] || 0) + 1; } }
    thuKhac = o; return o; };
  tinh();
  const ds = cacNgay(month);
  let ngay = ds.includes(params.ngay) ? params.ngay : (B && ds.find((d) => B.ngay[d]?.lech)) || ds[0], chiLech = false;
  // ---- việc máy sửa HRM của tuần đã Chốt tuần (16/12 tối, ../bln_may.js): MW = thứ Hai → { p, W } · TC = các tuần đã chốt chạm tháng này · chiMay = lọc
  const phien = ++PHIEN, MW = new Map(); let chiMay = false;
  const TC = () => new Set(HS?.tuan_chot || []), mayW = (tu) => MW.get(tu)?.W || null;
  const napT = (tu) => { if (!MW.has(tu)) { const o = { W: null }; o.p = napMay(tu).catch((e) => ({ tu, loiS: e?.message || String(e) })).then((W) => { o.W = W; return W; }); MW.set(tu, o); } return MW.get(tu).p; };   // lỗi bất ngờ → thanh tuần báo lỗi, không treo "đang tính"
  const conTrang = () => $('#bln')?.dataset.phien === String(phien);
  // trang ở thẻ ẩn (tiện ích HRM mở để chạy máy) thì chưa nạp việc máy — đỡ tải máy chủ; hiện ra mới nạp
  const khiThay = (f) => { if (document.visibilityState !== 'hidden') { f(); return; } const g = () => { if (document.visibilityState === 'hidden') return; document.removeEventListener('visibilitychange', g); if (conTrang()) f(); }; document.addEventListener('visibilitychange', g); };
  const veLich = () => { const k = $('#bln-lich'); if (k) k.innerHTML = str(lichHtml()); };
  const veBang = () => { const k = $('#bln-bang'); if (!k) return; const y = scrollY; k.innerHTML = str(bangHtml()); scrollTo(0, y); };
  const xongT = (tu) => { if (!conTrang() || xem !== 'ngay') return; veLich(); if (thuHai(ngay) === tu) veBang(); };
  const napNen = () => khiThay(() => { for (const tu of TC()) napT(tu).then(() => xongT(tu)); });
  const mayDau = () => { if (!HS) return '';
    const tu = thuHai(ngay), den = c7(tu, 6), tuan = `Tuần ${dmN(tu)} – ${dmN(den)}`;
    if (TC().has(tu)) { const W = mayW(tu); if (W) return thanhTuan(W, { thang: month, d: ngay });
      return html`<div class="hm" data-hm="${tu}"><div class="st-meta">${tuan}: đang tính việc máy sửa trên HRM…</div></div>`; }
    const daMo = (HS.so || []).some((s) => String(s.ngay) >= tu && String(s.ngay) <= den);   // sổ có việc mà tuần không còn chốt = đã mở lại
    return html`<div class="st-meta" id="bln-may-chua" style="margin-bottom:8px">${tuan} ${daMo ? 'đã mở lại — máy không làm thêm; việc máy đã làm vẫn ghi ở cột Lệch chỗ nào. Chốt lại ở' : 'chưa chốt — máy chưa sửa HRM; chốt ở'} khung Chốt tuần đầu trang <button type="button" class="btn sm secondary" data-len-tuan>↑ Lên khung Chốt tuần</button></div>`; };
  const bangHtml = () => { const tu = thuHai(ngay); return html`${ngayDau()}${mayDau()}${ngayHtml(B, ngay, chiLech, db, { W: TC().has(tu) ? mayW(tu) : null, chiMay })}`; };
  const vmNgay = (d) => (mayW(thuHai(d))?.dong || []).filter((x) => String(x.v.d) === d && laViec(x)).length;   // số việc máy của một ngày (ô lịch)
  const luc = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(t || ''); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}` : (t || ''); };
  // khung Cuối tháng: Xuất file phiếu nhập HRM + Chốt bảng công tháng (chuyển từ trang Đối soát lương HRM cũ, anh Tiến 10/12)
  const nayThang = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
  const cuoi = () => { if (!B) return ''; let dbCon = 0; for (const d of ds) for (const ca of CA) for (const cs of CS) { const x = db(d, ca, cs); if (x && x.need != null && x.st !== 'du' && !x.ok) dbCon += 1; }
    return html`${loiHS ? html`<div class="alert warn" id="bln-may-loi">Chưa lấy được sổ máy sửa HRM (${loiHS}) — phiếu của tuần đã Chốt tuần có thể vào file hai lần nếu tải lúc này. Anh tải lại trang.</div>` : ''}${cuoiHtml({ B, F: FX, L, ml, month, ngayDo: ds.filter((d) => B.ngay[d]?.lech), tich: L ? phieuTich(P, phieuTrangThai(P, L, mau, B.tu).T, XF) : null, nMau, kt, chu, choDuyet: (D?.covers || []).filter((c) => !c.approved).length, dbCon, nayThang, luc })}`; };
  const fileHtml = () => (!L ? html`<div class="alert warn" id="bln-f-chua">Chưa có file Báo cáo lương HRM tháng ${ml} — bảng dưới mới có số của web. Anh chọn file để so.</div>`
    : !L.coTien ? html`<div class="alert warn" id="bln-f-cu">File HRM đang lưu ("${meta?.ten || ''}") được đọc trước khi có bảng này nên <strong>chưa có phần tiền</strong> (lương từng ca, phạt, phụ cấp). Bảng dưới mới so được ca và giờ — anh chọn lại file Báo cáo lương tháng ${ml} một lần là đủ.</div>`
    : html`<div class="alert ok" id="bln-f-ok">Báo cáo lương HRM: "${meta?.ten || ''}"${meta?.at ? ` · tải lên ${luc(meta.at)}` : ''} — có đủ phần tiền.${L.coQuen ? '' : html` <span id="bln-f-quen">Chưa tách phạt quên check-in / check-out — tải lại file một lần để có báo cáo quên chấm công.</span>`}</div>`);
  const lichHtml = () => html`<div class="bln-row" style="justify-content:space-between"><strong id="bln-so">Tháng ${ml}: ${B.tong.ngay} ngày có ca · ${B.tong.khop} ngày khớp chấm công · ${B.tong.lech} ngày còn lệch (${B.tong.dong} dòng)${B.tong.phieu ? ` · ${B.tong.phieu} dòng thiếu phiếu cộng / trừ` : ''}${B.tong.duyet ? ` · ${B.tong.duyet} ca lệch giờ đã duyệt` : ''}${B.tong.thu ? ` · ${B.tong.thu} ca thử việc không lương` : ''}${B.tong.nv ? ` · ${B.tong.nv} ca nghỉ việc không lương` : ''}${B.tong.chot - B.tong.chotH ? ` · ${B.tong.chot - B.tong.chotH} dòng đã chốt chờ tải file` : ''}${B.tong.chotH ? ` · ${B.tong.chotH} dòng đã chốt theo HRM` : ''}</strong>
      <div class="bln-row" style="gap:14px"><label class="st-meta" style="display:flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="bln-chi" ${chiLech ? 'checked' : ''}> Chỉ hiện dòng lệch</label>${TC().size ? html`<label class="st-meta" style="display:flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" id="bln-chimay" ${chiMay ? 'checked' : ''}> Chỉ hiện dòng có việc máy</label>` : ''}</div></div>
    <div class="bln-cal" id="bln-cal">${ds.map((d) => { const n = B.ngay[d], c = !n ? 'k' : n.lech ? 'l' : n.phieu ? 'p' : n.chot ? 'c' : '', qg = (n?.rows || []).filter(quenGio).length, vm = vmNgay(d);
      return html`<button type="button" class="bln-d ${c}${d === ngay ? ' cur' : ''}${TC().has(thuHai(d)) ? ' tc' : ''}" data-d="${d}"><b>${Number(d.slice(8))}</b>${!n ? '—' : n.lech ? `${n.lech} lệch` : n.phieu ? `${n.phieu} phiếu` : n.chot ? 'đã chốt' : 'khớp'}${qg ? html`<span class="qg">${qg} quên giờ</span>` : ''}${(() => { const o = dbNgay(d); return !o.co ? '' : html`${o.thieu ? html`<i class="bln-db thieu">thiếu ${o.thieu}</i>` : ''}${o.thua ? html`<i class="bln-db thua">thừa ${o.thua}</i>` : ''}${!o.thieu && !o.thua ? html`<i class="bln-db du">đủ người</i>` : ''}`; })()}${vm ? html`<i class="vm">${vm} việc máy</i>` : ''}</button>`; })}</div>
    <div class="st-meta" style="margin-top:6px">Đỏ = lệch chấm công (ca, giờ, lương, HRM tự phạt) — ca lệch giờ / lương có nút <strong>Duyệt</strong> nếu anh đồng ý để nguyên theo HRM (hoàn tác được); ca web có mà HRM chưa có, nếu là ngày thử việc thì bấm <strong>Thử việc, không lương</strong> (mỗi người tối đa 2 ca) · Vàng = chấm công khớp, còn phiếu cộng / trừ web tính mà HRM chưa có · Xanh = khớp. Dòng nào anh đã sửa trên HRM mà chưa tải lại file hoặc thấy HRM mới đúng thì bấm <strong>Chốt</strong> — hiện giờ hai bên để anh chọn <strong>Chốt theo web</strong> (web đúng, anh đã / sẽ sửa HRM; tải file mới thì dấu tự hết, còn lệch sẽ đỏ lại) hoặc <strong>Chốt theo HRM</strong> (HRM đúng, để nguyên; không sửa gì trên web). Dòng đã chốt chuyển xanh nhạt, hoàn tác được. Ca thừa / thiếu người mà anh thấy ổn thì bấm <strong>Đồng ý thừa</strong> / <strong>Đồng ý thiếu</strong> — ca đó không báo nữa (hoàn tác được). Nhãn <i class="bln-db thieu">thiếu 2</i> <i class="bln-db thua">thừa 1</i> = số người thiếu / thừa so với định biên, cộng các ca của các cơ sở trong ngày; người đi làm đếm theo chấm công HRM, cộng người trả ngoài và người thử việc anh đã tích.${TC().size ? html` Ngày có <span style="box-shadow:inset 0 -3px 0 #6b8fd6;padding:0 3px">gạch xanh</span> thuộc tuần đã Chốt tuần — máy sửa trên HRM; <span class="vm-mau">N việc máy</span> = số việc máy của ngày (xem dòng xanh "└ Máy sửa HRM" dưới từng người).` : ''} <span class="qg-mau">N quên giờ</span> = ca HRM thiếu giờ vào hoặc giờ ra (quên check-in / check-out).</div>`;
  const ngayDau = () => { const n = B.ngay[ngay];
    return html`<div class="bln-row" style="justify-content:space-between;margin-bottom:6px">
      <div class="bln-row"><button type="button" class="btn sm secondary" id="bln-truoc" ${ngay === ds[0] ? 'disabled' : ''}>‹ Ngày trước</button><strong style="font-size:17px" id="bln-ngay">${tenNgay(ngay)}</strong><button type="button" class="btn sm secondary" id="bln-sau" ${ngay === ds[ds.length - 1] ? 'disabled' : ''}>Ngày sau ›</button></div>
      ${n ? html`<div class="st-meta" id="bln-ngay-so">Cả ngày — Web: ${n.web.nguoi} người · ${h2(n.web.gio)} giờ | HRM: ${n.hrm.nguoi} người${n.hrm.tm ? ' + trả tiền mặt' : ''} · ${h2(n.hrm.gio)} giờ &nbsp; ${n.lech ? html`<span class="red">${n.lech} dòng lệch</span>` : html`<span class="grn">chấm công khớp</span>`}${n.phieu ? html` · <span class="vang">${n.phieu} dòng thiếu phiếu</span>` : ''}${n.chot ? ` · ${n.chot} dòng đã chốt` : ''}</div>` : ''}</div>
      ${(() => { const o = dbNgay(ngay); return !o.co ? '' : html`<div class="st-meta" id="bln-db-ngay" style="margin-bottom:6px"><strong>So với định biên (người đi làm theo HRM + trả ngoài + thử việc / nghỉ việc đã tích):</strong> ${o.thieu ? html`<span class="bln-db thieu">thiếu ${o.thieu} người</span> ` : ''}${o.thua ? html`<span class="bln-db thua">thừa ${o.thua} người</span> ` : ''}${!o.thieu && !o.thua ? html`<span class="bln-db du">đủ người</span> ` : ''}${o.ct.length ? `(${o.ct.join(' · ')})` : ''}</div>`; })()}`; };
  let xem = ['nv', 'phieu'].includes(params.xem) ? params.xem : 'ngay';   // + 'phieu' = thẻ Phiếu sẽ tải (anh Tiến 11/12)
  const Lp = {};   // lọc của thẻ Phiếu sẽ tải
  const ptHtml = () => { const { ds: a0, daCo } = dsPhieu(P, phieuTrangThai(P, L, mau, B?.tu).T, XF), a = a0.filter((x) => !MAYK.has(x.k)), nMay = a0.length - a.length;   // phiếu tuần đã Chốt tuần do máy lo: không ở đây
    return html`${nMay ? html`<div class="st-meta" id="bln-pt-may">${nMay} phiếu của tuần đã Chốt tuần do máy lập trên HRM — không vào file này (xem dòng "Máy sửa HRM" ở bảng Theo ngày).</div>` : ''}${phieuTaiHtml({ ds: a, daCo, L: Lp, ml, coFile: !!L })}`; };   // Theo ngày | Theo nhân viên (anh Tiến 10/12), nhớ trên địa chỉ trang (&xem=nv)
  const Lc = {}, moNv = new Set();
  const nutXem = () => html`<div class="bln-xem" role="tablist"><button type="button" id="bln-xem-ngay" class="${xem === 'ngay' ? 'on' : ''}" aria-selected="${xem === 'ngay'}">Theo ngày</button><button type="button" id="bln-xem-nv" class="${xem === 'nv' ? 'on' : ''}" aria-selected="${xem === 'nv'}">Theo nhân viên</button><button type="button" id="bln-xem-phieu" class="${xem === 'phieu' ? 'on' : ''}" aria-selected="${xem === 'phieu'}">Phiếu sẽ tải</button></div>`;
  const than = () => (loiW ? html`<div class="alert error" id="bln-loi">Chưa lấy được bảng ca của web: ${loiW}</div>`
    : xem === 'phieu' ? html`${nutXem()}<div class="bln-box" id="bln-ptk">${ptHtml()}</div>`
    : xem === 'nv' ? html`${nutXem()}<div class="bln-box bln-row" style="justify-content:space-between"><input class="input sm" id="bln-nv-q" placeholder="Tìm tên / mã nhân viên" autocomplete="off" value="${Lc.q || ''}" style="max-width:240px"><span class="bln-chu">Bấm vào tên để mở từng ca · bấm ngày để sang bảng ngày đó</span></div><div class="bln-box" id="bln-nvk">${nvHtml(B, ml, Lc, moNv)}</div>`
    : html`${nutXem()}<div class="bln-box" id="bln-lich">${lichHtml()}</div><div class="bln-box" id="bln-bang">${bangHtml()}</div>`);
  return {
    title: 'Bảng lương theo ngày',
    html: html`${dau}<div id="bln" data-phien="${phien}">
      <div class="bln-row" style="justify-content:space-between"><div><h2 style="margin:0">Bảng lương theo ngày</h2>
        <div class="st-meta">Chủ và Quản lý tổng · File HRM là chuẩn trả lương; bảng web để đối chiếu chấm công rồi sửa trên HRM. Lương web = giờ công web × lương giờ trong file HRM.</div></div></div>
      <div class="bln-box bln-row" style="justify-content:space-between"><div class="bln-row"><strong>Tháng</strong><input class="input sm" type="month" id="bln-m" value="${month}" aria-label="Tháng"><div id="bln-file">${fileHtml()}</div></div>
        <label class="btn sm secondary" style="cursor:pointer">${L ? 'Tải lại' : 'Chọn'} Báo cáo lương HRM<input type="file" id="bln-fl" accept=".xlsx,.xls" hidden></label></div>
      ${hrmSyncHtml()}
      <div id="bln-tuanw">${tuanHtml(TD)}</div>
      <div id="bln-fkq"></div><div id="bln-ghepw">${ghepHtml({ W, L, G, ml, sua: true })}</div><div id="bln-cuoiw">${cuoi()}</div><div id="bln-than">${than()}</div></div>`,
    mount: () => {
      const ve = () => { $('#bln-than').innerHTML = str(than()); $('#bln-file').innerHTML = str(fileHtml()); $('#bln-cuoiw').innerHTML = str(cuoi()); $('#bln-ghepw').innerHTML = str(ghepHtml({ W, L, G, ml, sua: true })); };
      const diaChi = () => history.replaceState(null, '', `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${ngay}${xem !== 'ngay' ? `&xem=${xem}` : ''}`);
      const doi = (d) => { if (!ds.includes(d)) return; ngay = d; diaChi(); ve(); };
      // ---- việc máy sửa HRM (thanh tuần + dòng con "└ Máy sửa HRM"): Chủ tích / Tích hết / cho máy làm / Hoàn lại / tự lập; Quản lý tổng chỉ xem (máy chủ chặn)
      // sau khi gửi: đọc lại sổ của tuần + sổ của tháng (chữ máy ở cột Lệch chỗ nào) rồi vẽ lại
      const napLai = async (tu) => { MW.delete(tu); const [hs] = await Promise.all([rpc('app_hrm_so_thang', { p_month: month }).catch(() => HS), napT(tu)]); HS = hs || HS;
        if (!conTrang()) return; const y = scrollY; tinh(); ve(); scrollTo(0, y); napNen(); };
      $('#bln').addEventListener('change', async (ev) => { const t = ev.target, tu = thuHai(ngay), W = mayW(tu);
        if (t.id === 'bln-chimay') { chiMay = t.checked; ve(); return; }
        if (t.matches?.('input[data-mtich]')) { if (!W) return;
          for (const k of tichViec(W, t.dataset.mtich, t.checked)) { const c = $(`#bln-bang input[data-mtich="${k}"]`); if (c) c.checked = t.checked; }   // gỡ lịch ↔ phiếu trừ đi cùng
          const b = $(`#bln-bang .hm[data-hm="${tu}"] .hm-tichbar`); if (b) b.innerHTML = str(tichBar(W)); return; }
        if (t.id !== 'hm-tulap') return; const bat = t.checked;
        if (!window.confirm(bat ? 'Bật "Từ nay tự lập không cần hỏi"? Tuần nào chốt xong máy ở quán tự cho làm mọi việc, tự lập phiếu / thêm lịch trên HRM.' : 'Tắt tự lập? Từ nay anh tích việc nào máy làm việc đó.')) { t.checked = !bat; return; }
        t.disabled = true;
        try { await rpc('app_hrm_tu_lap', { p_bat: bat }); for (const o of MW.values()) if (o.W?.S) o.W.S.tu_lap = bat; veBang(); }
        catch (e) { t.disabled = false; t.checked = !bat; window.alert(e?.message || String(e)); } });
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-mtichhet], button[data-mdongy], button[data-mhoan]'); if (!b) return;
        const tu = b.dataset.mtichhet || b.dataset.mdongy || thuHai(ngay), W = mayW(tu); if (!W) return;
        if (b.dataset.mtichhet) { const S = tichCua(tu); for (const x of W.cho) S.add(x.tich); veBang(); return; }
        const dy = !!b.dataset.mdongy, { chon, p } = dy ? goiGui(W) : { chon: [] }; if (dy && !chon.length) return;
        const goH = !dy && laGo(W.dong.find((x) => Number(x.s?.id) === Number(b.dataset.mhoan))?.v);
        if (!window.confirm(dy ? `Cho máy làm ${chon.length} việc đã tích trên HRM — tuần ${dmN(tu)}?` : goH ? 'Hoàn lại việc này? Máy ở quán sẽ thêm lại lịch đã gỡ trên HRM rồi tính lại lương — HRM sẽ tự phạt lại.'
          : 'Hoàn lại việc này? Máy ở quán sẽ xoá phiếu / gỡ lịch trên HRM rồi tính lại lương.')) return;
        b.disabled = true;
        try { if (dy) { await rpc('app_hrm_so_dong_y', p); tichCua(tu).clear(); } else await rpc('app_hrm_so_hoan', { p_id: Number(b.dataset.mhoan) }); await napLai(tu); }
        catch (e) { b.disabled = false; window.alert(e?.message || String(e)); } });
      // khung Chốt tuần đầu trang: Chốt tuần / Mở lại tuần → vẽ lại khung + tính lại việc máy của tuần đó (bảng ngày, file Cuối tháng); nút "Lên khung Chốt tuần" ở bảng ngày
      $('#bln').addEventListener('click', async (ev) => { if (ev.target.closest('[data-len-tuan]')) { $('#bln-tuan')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
        await bamTuan(ev, TD, async (tu) => { const k = $('#bln-tuanw'); if (k) k.innerHTML = str(tuanHtml(TD)); await napLai(tu); }); });
      napNen();   // nạp việc máy của mọi tuần đã chốt trong tháng (thẻ ẩn thì chờ hiện ra)
      const vePt = () => { const k = $('#bln-ptk'); if (k) k.innerHTML = str(ptHtml()); };
      const veNv = () => { const k = $('#bln-nvk'); if (k) k.innerHTML = str(nvHtml(B, ml, Lc, moNv)); };   // chỉ vẽ lại bảng — ô tìm giữ nguyên chữ đang gõ
      $('#bln').addEventListener('input', (ev) => { if (ev.target.id === 'bln-nv-q') { Lc.q = ev.target.value; veNv(); }
        if (ev.target.id === 'bln-pt-q') { const c = ev.target.selectionStart; Lp.q = ev.target.value; vePt(); const q = $('#bln-pt-q'); q.focus(); q.setSelectionRange(c, c); } });
      $('#bln').addEventListener('click', async (ev) => {   // Theo nhân viên: chuyển kiểu xem, mở / gập người, bỏ lọc, bấm ngày → bảng ngày
        const t = ev.target;
        if (t.closest('#bln-xem-ngay, #bln-xem-nv, #bln-xem-phieu')) { xem = t.closest('#bln-xem-nv') ? 'nv' : t.closest('#bln-xem-phieu') ? 'phieu' : 'ngay'; diaChi(); ve(); return; }
        if (t.closest('#bln-pt-bo')) { ev.preventDefault(); for (const k of Object.keys(Lp)) delete Lp[k]; vePt(); return; }
        const th = t.closest('#bln-pt-tichhet, #bln-pt-bohet');
        if (th) { const v = th.id === 'bln-pt-tichhet', ks = [...document.querySelectorAll('#bln-pt tr[data-pt-k]:not(.l) input[data-dy]')].filter((c) => c.checked !== v).map((c) => c.dataset.dy), o = $('#bln-pt-kq');
          if (!ks.length) return; document.querySelectorAll('#bln-ptk button').forEach((b) => { b.disabled = true; }); let xong = 0, loi = '';
          const chay = async () => { while (ks.length) { const k = ks.shift(); try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: v }); if (v) XONG.add(k); else XONG.delete(k); xong += 1; if (o) o.textContent = `Đang lưu ${xong}…`; } catch (e) { loi = e.message || String(e); } } };
          await Promise.all([1, 2, 3, 4, 5, 6].map(chay));
          const y = scrollY; tinh(); ve(); scrollTo(0, y);
          const kq = $('#bln-pt-kq'); if (kq) kq.innerHTML = str(loi ? html`<span class="red" id="bln-pt-loi">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu, còn phiếu chưa lưu được: ${loi}</span>` : html`<span class="grn" id="bln-pt-ok">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu.</span>`);
          return; }
        const den = t.closest('a[data-den]'); if (den) { ev.preventDefault(); xem = 'ngay'; ngay = ds.includes(den.dataset.den) ? den.dataset.den : ngay; diaChi(); ve(); $('#bln-bang')?.scrollIntoView({ block: 'start' }); return; }
        if (t.closest('#bln-nv-bo')) { ev.preventDefault(); for (const k of Object.keys(Lc)) if (k !== 'q') delete Lc[k]; veNv(); return; }
        const p = t.closest('tr[data-nvg]'); if (p && !t.closest('select, a, button')) { const g = p.dataset.nvg; if (moNv.has(g)) moNv.delete(g); else moNv.add(g); veNv(); } });
      $('#bln-m').addEventListener('change', (ev) => { if (/^\d{4}-\d\d$/.test(ev.target.value)) location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${ev.target.value}`; });
      // Bảng giờ khi bấm Chốt (anh Tiến 10/12: "chốt sẽ là có bảng giờ, chốt web hoặc chốt hrm"): giờ web cạnh giờ HRM của (các) dòng, chọn bên nào đúng. Chỉ ghi dấu — không sửa phiếu ca / giờ công trên web.
      const chotHop = (ks) => { const rs = ks.map((k) => (B.ngay[ngay]?.rows || []).find((r) => r.chot && !r.chot.duyet && r.chot.k === k)).filter(Boolean); if (!rs.length) return;
        const oW = (r) => (r.kieu === 'hrm' || !r.web ? html`<td class="nho" colspan="3" style="text-align:center">web không ghi ca này</td>` : html`<td>${r.web.in || r.web.out ? `${r.web.in || '?'} – ${r.web.out || '?'}` : '—'}</td><td>${r.kieu === 'lam' ? h2(r.web.gio) : '—'}</td><td>${r.web.luong != null ? vnd(r.web.luong) : '—'}</td>`);
        const oH = (r) => (!r.hrm || r.hrm.khongCa ? html`<td class="h nho" colspan="3" style="text-align:center">HRM không có ca này</td>` : html`<td class="h">${r.hrm.vao || '?'} – ${r.hrm.ra || '(trống)'}</td><td class="h">${h2(r.hrm.gio)}</td><td class="h">${r.hrm.luong != null ? vnd(r.hrm.luong) : '—'}</td>`);
        const d = dialog(html`<div id="bln-hop"><h3>Chốt ${rs.length > 1 ? `${rs.length} dòng` : 'ca này'} — ${tenNgay(ngay)}</h3>
          <div style="overflow-x:auto"><table><tr><th class="t">Nhân viên</th><th>Web vào – ra</th><th>Giờ</th><th>Lương</th><th class="h">HRM vào – ra</th><th class="h">Giờ</th><th class="h">Lương</th></tr>
            ${rs.map((r) => html`<tr data-hk="${r.chot.k}"><td class="t"><strong>${r.code} – ${r.name}</strong><div class="nho">${r.cs}${r.ca ? ` · Ca ${r.ca}` : ' · không theo ca'}</div>${[...r.lech, ...r.lechP].map((t) => html`<div class="do">${t}</div>`)}</td>${oW(r)}${oH(r)}</tr>`)}</table></div>
          <div class="nho" style="margin-top:10px"><strong>Chốt theo web</strong> = web đúng, anh đã / sẽ sửa HRM theo web — tải file HRM mới mà còn lệch thì dòng đỏ lại.<br><strong>Chốt theo HRM</strong> = HRM đúng, để nguyên — không sửa gì trên web; dấu giữ cả khi tải file mới.</div>
          <div class="hang"><button type="button" class="btn sm secondary" data-hop="huy">Huỷ</button><button type="button" class="btn sm" data-hop="web">Chốt theo web</button><button type="button" class="btn sm" data-hop="hrm">Chốt theo HRM</button></div></div>`);
        d.style.maxWidth = '780px';   // trình duyệt cũ chưa hiểu :has
        d.addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-hop]'); if (!b) return; if (b.dataset.hop === 'huy') { d.close(); return; }
          d.querySelectorAll('button[data-hop]').forEach((x) => { x.disabled = true; }); let loi = '';
          try { for (const r of rs) { const k = b.dataset.hop === 'hrm' ? r.chot.kh : r.chot.k; await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: true }); duyet.add(k); } } catch (e) { loi = e.message || String(e); }
          d.close(); const y = scrollY; tinh(); ve(); scrollTo(0, y); $('#bln-fkq').innerHTML = loi ? str(html`<div class="alert error" id="bln-d-loi">Chưa chốt hết được: ${loi}</div>`) : ''; }); };
      // Phiếu cộng / trừ nhập tay của web (tệp 299, dùng chung trang Đối soát lương HRM) — thêm / sửa / xoá ngay trong bảng ca (anh Tiến 10/12: "t muốn có thể thêm hoặc xoá phiếu này")
      const ktDoc = async () => { KTs = await rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : KTs)); P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs }); const y = scrollY; tinh(); ve(); scrollTo(0, y); };
      const ktHop = (k, o) => { const ten = (B.ngay[o.d]?.rows || []).find((r) => r.e === Number(o.e))?.name || '', cong = k ? k.cong : true;
        const d = dialog(html`<form class="stack" id="bln-kt-f" style="gap:10px"><h3 style="margin:0">${k ? 'Sửa phiếu cộng / trừ' : 'Thêm phiếu cộng / trừ'}</h3>
          <div class="st-meta">${ten} · ngày ${o.d.slice(8)}/${o.d.slice(5, 7)} · tính vào lương ${o.cs}</div>
          <div class="toolbar" style="gap:16px"><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="1" ${cong ? 'checked' : ''}> Cộng tiền</label><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="0" ${!cong ? 'checked' : ''}> Trừ tiền</label></div>
          <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${k ? vnd(k.tien) : ''}"></label>
          <label class="field"><span>Nội dung (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${k?.ly_do || ''}"></label><div data-err></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
        const f = d.querySelector('form'), dong = () => { d.close(); d.remove(); }, loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
        d.querySelector('[data-x]').addEventListener('click', dong);
        f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
        f.addEventListener('submit', async (ev) => { ev.preventDefault(); const nut = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), ld = f.ly_do.value.trim();
          if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi nội dung.'); return; }
          nut.disabled = true;
          try { const r = await rpc('app_bc_hrm_khoan_save', { p_id: k ? k.id : null, p_emp: Number(o.e), p_ngay: o.d, p_cs: o.cs, p_cong: f.cong.value === '1', p_tien: tien, p_ly_do: ld });
            if (!k && r?.id != null) await rpc('app_bc_hrm_xong', { p_month: month, p_k: `dkt:${r.id}`, p_xong: true }).catch(() => null);   // như trang Đối soát lương HRM: thêm là muốn lập → tự tích, vào file nhập HRM
            dong(); await ktDoc(); $('#bln-fkq').innerHTML = str(html`<div class="alert ok" id="bln-kt-ok">${k ? 'Đã sửa phiếu.' : 'Đã thêm phiếu — nhớ lập phiếu này trên HRM.'}</div>`); }
          catch (e) { nut.disabled = false; loi(e.message); } }); };
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.ktthem) { ktHop(null, { e: b.dataset.ktthem, d: b.dataset.ktd, cs: b.dataset.ktcs }); return; }
        if (b.dataset.ktsua || b.dataset.ktxoa) { const k = KTs.find((x) => String(x.id) === String(b.dataset.ktsua || b.dataset.ktxoa)); if (!k) return;
          if (b.dataset.ktsua) { ktHop(k, { e: k.e, d: k.d, cs: k.cs }); return; }
          if (!window.confirm(`Xoá phiếu ${k.cong ? 'cộng' : 'trừ'} ${vnd(k.tien)}đ (${k.ly_do})?`)) return; b.disabled = true;
          try { await rpc('app_bc_hrm_khoan_del', { p_id: k.id }); await ktDoc(); $('#bln-fkq').innerHTML = str(html`<div class="alert ok" id="bln-kt-ok">Đã xoá phiếu.</div>`); }
          catch (e) { b.disabled = false; $('#bln-fkq').innerHTML = str(html`<div class="alert error" id="bln-kt-loi">Chưa xoá được: ${e.message}</div>`); } return; }
        if (b.dataset.ck || b.dataset.chotca) { chotHop((b.dataset.ck || b.dataset.chotca).split(',').filter(Boolean)); return; }   // Chốt một dòng / cả ca: mở bảng giờ hai bên rồi chọn theo web hay theo HRM
        const kd = b.dataset.duyet || b.dataset.tk || b.dataset.hoan;   // data-tk = Đồng ý thừa (dấu riêng để không lẫn với nút Duyệt / Thử việc)
        if (kd) { const bat = !b.dataset.hoan, o = $('#bln-fkq'); b.disabled = true;   // Duyệt / Hoàn tác một ca lệch giờ: lưu lên máy chủ rồi mới đổi màu
          if (bat && kd.startsWith('blt:')) { const e = kd.split(':')[1], trong = [...duyet].filter((k) => k.startsWith(`blt:${e}:`)).length, khac = (await docThuKhac())[e] || 0;   // mỗi người tối đa 2 ca thử việc (kể cả tháng liền kề)
            if (trong + khac >= THU_TOI_DA) { tinh(); ve(); $('#bln-fkq').innerHTML = str(html`<div class="alert error" id="bln-tv-het">Nhân viên này đã tích thử việc đủ ${trong + khac} ca${khac ? ` (${khac} ca ở tháng liền kề)` : ''} — mỗi người chỉ được ${THU_TOI_DA} ca. Muốn đổi ngày thì bấm Hoàn tác ở ca đã tích trước.</div>`); return; } }
          try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: kd, p_xong: bat }); if (bat) duyet.add(kd); else duyet.delete(kd); o.innerHTML = ''; const y = scrollY; tinh(); ve(); scrollTo(0, y); }
          catch (e) { b.disabled = false; o.innerHTML = str(html`<div class="alert error" id="bln-d-loi">Chưa ${bat ? 'duyệt' : 'hoàn tác'} được: ${e.message}</div>`); }
          return; }
        if (b.dataset.d) doi(b.dataset.d); else if (b.id === 'bln-truoc') doi(ds[ds.indexOf(ngay) - 1]); else if (b.id === 'bln-sau') doi(ds[ds.indexOf(ngay) + 1]); });
      $('#bln').addEventListener('change', (ev) => { if (ev.target.id === 'bln-chi') { chiLech = ev.target.checked; ve(); return; }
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
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('#bln-cuoi button, #bln-pt-zip'); if (!b) return;   // 11/12: nút Tải tất cả của thẻ Phiếu sẽ tải nằm ngoài khung Cuối tháng const o = $('#bln-fkq');
        if ((b.id === 'bln-x-zip' || b.id === 'bln-pt-zip') && FX && L) { b.disabled = true;
          try { const X = await xlsx();
            { await loadScript('lib/jszip-3.10.1/jszip.min.js'); const zip = new window.JSZip(); for (const f of FX.files) zip.file(f.ten, X.write(sach(X, f), { type: 'array', bookType: 'xlsx' }));
              taiVe(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `Phieu-HRM-${month}.zip`); } }
          catch (e) { o.innerHTML = str(html`<div class="alert error" id="bln-x-loi">${e.message}</div>`); } b.disabled = false; return; }
        if (b.id === 'bln-chot-btn') { const con = [...document.querySelectorAll('#bln-chot-kt .bln-kt-con')].map((x) => x.textContent.trim().replace(/^• /, ''));
          if (!window.confirm(`Chốt bảng công tháng ${ml}?\n\nChốt rồi thì không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này. Cần sửa thì Chủ bấm Mở lại.${con.length ? `\n\nCòn nhắc:\n- ${con.join('\n- ')}` : ''}`)) return;
          b.disabled = true; try { await rpc('app_luong_khoa', { p_month: month }); flash(`Đã chốt bảng công tháng ${ml}.`); rerender(); } catch (e) { b.disabled = false; o.innerHTML = str(html`<div class="alert error" id="bln-chot-loi">${e.message}</div>`); } return; }
        if (b.id === 'bln-chot-mo') { const d = dialog(html`<form class="stack" id="bln-mo-f" style="gap:10px"><h2 style="margin:0">Mở lại bảng công tháng ${ml}</h2><div>Mở rồi thì sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này. Sửa xong bấm Chốt lại ở khung Cuối tháng.</div>
            <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Mở lại</button></div></form>`);
          d.querySelector('[data-x]').addEventListener('click', () => { d.close(); d.remove(); });
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
            if (!w) { loi('Ghi lý do mở lại.'); return; } s.disabled = true;
            try { await rpc('app_luong_mo', { p_month: month, p_reason: w }); d.close(); d.remove(); flash(`Đã mở lại bảng công tháng ${ml}. Sửa xong nhớ bấm Chốt lại ở khung Cuối tháng.`); rerender(); } catch (e) { s.disabled = false; loi(e.message); } }); } });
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
            $('#bln-file').innerHTML = str(fileHtml()); o.innerHTML = str(html`<div class="alert ok" id="bln-f-luu">Đã đọc file và lưu lên web.</div>`); }
          catch (e) { o.innerHTML = str(html`<div class="alert warn" id="bln-f-kluu">Đã so theo file mới, nhưng chưa lưu được file lên web (${e.message}) — mở lại trang sẽ phải chọn lại.</div>`); }
        } catch (e) { o.innerHTML = str(html`<div class="alert error" id="bln-f-loi">${e.message}</div>`); } ev.target.value = ''; });
      return mountHrmSync(month, () => rerender());   // tiện ích tự lấy HRM vừa lưu số liệu mới của tháng này → vẽ lại trang
    },
  };
}
