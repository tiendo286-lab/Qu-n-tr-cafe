// Chốt tháng › Đối soát lương HRM (#/quan-ly/chot-thang/luong-ngay?thang=&ngay=&xem=) — Chủ + Quản lý tổng. File HRM là chuẩn trả lương; trang so web với HRM
// TỪNG NGÀY rồi chốt ngày (anh Tiến chốt 18/12/2026 "chốt toàn bộ phần đối soát lương" — bản thiết kế chốt lương theo ngày; phần việc 4 lên giao diện 19/12):
//   thẻ Theo ngày = dòng Việc hôm nay + dải ngày (⚪ 🟠 🔵 🔒 ✅ 🔴) + một ngày: 3 khối ca × đủ 4 cơ sở, cột Xử lý (nút chọn · ô tích tím việc máy · ✓ + Hoàn tác),
//   thanh Chốt ngày ở cuối (../bln_ngay.js, phép tính ../bln_ngay_tinh.js); thẻ Theo nhân viên = mỗi lần một người cả tháng, chỉ xem (phần việc 13 — ../bln_nguoi.js,
//   ../bln_nguoi_tinh.js; bỏ bảng mọi người cùng lúc + hàng lọc); thẻ Theo loại việc = gom việc của mọi ngày chưa chốt đã qua thành 8 nhóm, lọc theo nhân viên, nút chọn như
//   trang ngày, Chủ "Cho máy sửa cả loạt" (anh Tiến chốt 30/12/2026 — ../bln_loai.js, ../bln_loai_tinh.js); thẻ Cuối tháng 4 bước
//   (6 khoản ngoài ca · 7 kiểm tra lần cuối · 8 Chốt tháng · 9 anh tự gửi phiếu lương; file phiếu dự phòng gập lại — ../bln_cuoi.js, ../bln_cuoi_tinh.js). Bỏ 19/12: khung Chốt tuần, lịch 31 ô kiểu cũ,
//   thanh tuần + dòng con "└ Máy sửa HRM", bảng 15 cột. Số liệu: app_bc_luong_ngay (tệp 304) + app_bang_cong + app_bc_hrm + file Báo cáo lương (app_bc_hrm_file) +
//   app_bln_thang (mục ngày: duyệt xong, file đủ mới, đã chốt, máy đang sửa). Không tính lại luật lương ở đây (vùng khoá 2) — chỉ hiện, khoá, chốt.
import { docTrang } from '../bang_cong_hrm.js?v=2026.12.31.1';
import { nhoDoc, nhoGhi } from '../bang_cong_hrm_nho.js?v=2026.12.31.1';
import { docLuongHrm, docMauHrm, dyK, fileHrm, maGon, phieuHrm, phieuTrangThai } from '../bang_cong_hrm_tinh.js?v=2026.12.31.1';
import { CUOI_CSS, apDungGhep, canGhep, cuoiHtml, dsPhieu, ganBu, ghepHtml, phieuTaiHtml, phieuTich, sach, taiVe } from '../bln_cuoi.js?v=2026.12.31.1';
import { boFile, buoc7, buocCuoi, csNhieu, maHrm, ngayCuoi, oKhoan } from '../bln_cuoi_tinh.js?v=2026.12.31.1';
import { bangLuongNgay, thongCaChotHrm, THU_TOI_DA, khoaThua, tepSo } from '../bang_luong_ngay_tinh.js?v=2026.12.31.1';
import { gioFile, khoaBoTich, mayDem, sauTinh, viecNgay, viecThang } from '../bln_ngay_tinh.js?v=2026.12.31.1';
import { NGAY_CSS, cacTrang, daiHtml, goiChot, goiSuaSom, ngayHtml, ngayMo, tienDoHtml, viecNayHtml } from '../bln_ngay.js?v=2026.12.31.1';
import { kiemThang } from '../bln_kiem.js?v=2026.12.31.1';
import { LOAI_CSS, hopHtml, loaiHtml, nhomDau } from '../bln_loai.js?v=2026.12.31.1';
import { MAY_TOI_DA, NHOM, demLoai, hopLoai, nguoiCua, nguoiLoai, quaTai, quetLoai, soSanh } from '../bln_loai_tinh.js?v=2026.12.31.1';
import { NGUOI_CSS, demChu, dsHtml, nguoiHtml, nvHtml, tenNguoi, veChon } from '../bln_nguoi.js?v=2026.12.31.1';
import { dsNguoi, motNguoi, ngayDoc, quetThang } from '../bln_nguoi_tinh.js?v=2026.12.31.1';
import { tenViec } from '../bln_sau_tinh.js?v=2026.12.31.1';
import { xlsx } from '../excel.js?v=2026.12.31.1';
import { mayLo } from '../hrm_tuan_tinh.js?v=2026.12.31.1';
import { ctCss } from '../hrm_ct.js?v=2026.12.31.1';
import { rpc } from '../sb.js?v=2026.12.31.1';
import { $, dialog, flash, html, loadScript, raw, str } from '../ui.js?v=2026.12.31.1';
import { render as rerender } from '../app.js?v=2026.12.31.1';
import { hrmSyncHtml, mountHrmSync } from '../hrm_sync.js?v=2026.12.31.1';

export const perm = 'bao_cao';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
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
#bln .bln-xem { display: flex; gap: 6px; margin: 14px 0 4px; border-bottom: 1px solid #e3d8c8; } #bln .bln-xem button { font: inherit; font-size: 15px; font-weight: 500; padding: 9px 14px 10px; border: 0; border-bottom: 3px solid transparent; margin-bottom: -1px; background: none; color: #5c5148; cursor: pointer; } #bln .bln-xem button.on { font-weight: 700; color: #2b211b; border-bottom-color: #9a5a2b; }
#bln .bln-dau { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin: 2px 0 0; }
#bln .bln-bc { font-size: 13px; color: #7a6e64; margin-bottom: 2px; } #bln h1.bln-h1 { text-transform: none; letter-spacing: 0; font-size: 30px; margin: 0 0 4px; }
#bln .bln-fline { font-size: 13px; color: #5c5148; } #bln #bln-file .alert { margin: 4px 0 0; }
#bln .bln-dau-l { flex: 1 1 480px; min-width: 0; } #bln .bln-dau-l #hrm-sync { margin-top: 4px; } #bln .bln-dau-r { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; padding-top: 22px; }
#bln .bln-ghepd { margin: 8px 0 0; font-size: 13px; } #bln .bln-ghepd > summary { cursor: pointer; text-transform: none; letter-spacing: 0; color: #5c5148; list-style: none; padding: 4px 0; } #bln .bln-ghepd > summary::-webkit-details-marker { display: none; } #bln .bln-ghepd[open] .bln-lk { display: none; }
#bln .bln-dau-p .input.sm { height: 34px; font-size: 13px; width: 172px; }
@media (max-width: 760px) { #bln .bln-xem { flex-wrap: wrap; } #bln .bln-xem button { font-size: 14px; padding: 8px 8px 9px; white-space: nowrap; } #bln .bln-dau-r { align-items: flex-start; padding-top: 0; } #bln h1.bln-h1 { font-size: 23px; } }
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
${raw(NGUOI_CSS)}
${raw(LOAI_CSS)}
</style>`;

const thang = (p) => { const nay = new Date(Date.now() + 7 * 3600e3), truoc = new Date(Date.UTC(nay.getUTCFullYear(), nay.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(p || '') ? p : truoc; };   // mặc định: tháng trước (tháng đang chấm lương)
const cacNgay = (m) => { const [y, mm] = m.split('-').map(Number), n = new Date(y, mm, 0).getDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`); };
const dmN = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;

// mã HRM anh đã chọn ở ô Ghép mà chưa bấm Ghép (mã số web → mã HRM): giữ qua mọi lần vẽ lại — cả tải lại trang sau Ghép / Bỏ ghép người khác, đổi lọc người
// (rà soát 31/12 lần 3: trước chỉ giữ khi vẽ lại thẻ, Ghép người khác xong ô quay về mã gợi ý trùng tên → nút Ghép lưu nhầm mã)
const GHEP_CHON = new Map();

export async function render({ params, me }) {
  const dau = html`${CSS}<div class="page-head"><div><h1>Chốt tháng</h1></div></div>`;
  if (!['chu', 'ql_tong'].includes(me?.role)) return { title: 'Đối soát lương HRM', html: html`${dau}<div class="card" id="bln-chu">Trang này chỉ Chủ và Quản lý tổng xem được.</div>` };
  const chu = me?.role === 'chu';
  const month = thang(params.thang), ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  let W = null, loiW = '';
  let CVT = null, BU = null, G = [];   // G = mã thử việc đã ghép với mã HRM (app_bc_ma_ghep)   // BU = app_bc_hrm_bu_ds { can, ds } (tệp 303)
  let BT = null, loiBT = '';   // BT = app_bln_thang { la_chu, hom_nay, nk_thang, thang_chot, ngay: [mục ngày: chua_duyet, file_moi, chot, trang, do_n, may…] } (chốt lương theo ngày)
  let MOI = {};   // MOI = app_bln_nguoi_moi { id người: [ngày đi làm thứ 1, thứ 2] } — người mới, 2 ngày thử việc (anh Tiến 23/12/2026)
  let HS = null, loiHS = '';   // HS = app_hrm_so_thang { tuan_chot, so } (tệp 312): tuần đã Chốt tuần + sổ máy sửa HRM của tháng
  let NH = [], loiNH = '';   // NH = app_cv_nghi_han_ds: ca Nghỉ hẳn của tháng — Chủ chọn tiền ca (Phạt 200.000đ / Trừ cả ca / Không trừ) ở trang ngày (anh Tiến 30/12/2026)
  const nhDs = (r) => (Array.isArray(r) ? r : []), nhCu = (e) => /could not find the function|does not exist/i.test(e?.message || String(e));   // máy chủ chưa có hàm: coi như không có ca nào
  // sổ máy của ngày đã chốt còn việc máy lỗi (máy chủ đếm mọi việc lỗi): đọc trước khi vẽ để lần vẽ đầu chỉ đếm việc anh phải làm (rà soát lần 6 — loiChot).
  //   Đọc lỗi thì để đó: đếm theo máy chủ, trang đọc lại ở nền (docLoiChot)
  const DOC0 = new Map(), docLoi0 = (r) => Promise.all((r?.ngay || []).filter((x) => x?.chot && Number(x.may?.loi) > 0)
    .map((x) => rpc('app_bln_ngay_doc', { p_ngay: x.d }).then((v) => { DOC0.set(x.d, v); }, () => {})));
  let [D, X, H, KT, F] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_bc_hrm', { p_month: month }).catch(() => null), rpc('app_ca_helpers').catch(() => null),
    rpc('app_bc_hrm_khoan', { p_month: month }).then((r) => (Array.isArray(r) ? r : [])).catch(() => []), nhoDoc(month),
    rpc('app_bc_luong_ngay', { p_month: month }).then((r) => { W = r || []; }).catch((e) => { loiW = e.message || String(e); }),
    rpc('app_cv_thang', { p_month: month }).then((r) => { CVT = r; }).catch(() => {}),
    rpc('app_bc_hrm_bu_ds', { p_month: month }).then((r) => { BU = r; }).catch(() => {}),
    rpc('app_bln_thang', { p_month: month }).then((r) => { BT = r; return docLoi0(r); }).catch((e) => { if (!BT) loiBT = e?.message || String(e); }),
    rpc('app_bc_ma_ghep').then((r) => { G = Array.isArray(r) ? r : []; }).catch(() => {}),
    rpc('app_bln_nguoi_moi', { p_month: month }).then((r) => { MOI = r && typeof r === 'object' && !Array.isArray(r) ? r : {}; }).catch(() => {}),
    rpc('app_hrm_so_thang', { p_month: month }).then((r) => { HS = r; }).catch((e) => { loiHS = e.message || String(e); }),
    rpc('app_cv_nghi_han_ds', { p_from: `${month}-01`, p_to: cacNgay(month).slice(-1)[0] }).then((r) => { NH = nhDs(r); }).catch((e) => { if (!nhCu(e)) loiNH = e?.message || String(e); })]);
  apDungGhep(W, D, G);   // ghép mã TV → mã HRM trước khi so / lập phiếu
  const NN = [...(H?.outside || []), ...(H?.outside_hidden || [])].map((x) => Number(x.id));
  let KTs = KT, P = phieuHrm(D, { ...(X || {}), ngoai: NN, khoan: KTs });
  let L = F?.luong?.data || null, meta = F?.luong || null, B = null;
  const duyet = new Set((X?.xong || []).filter((k) => /^bl[ntcdhv]:/.test(String(k))));   // ca lệch giờ / lương anh đã bấm Duyệt
  // XONG = mọi dấu đã tích của tháng (ô "đồng ý lập" = dyK); CAN_BU = được Bù vào web (tệp 303)
  // MAY = phiếu x2 / trừ / phạt của tuần đã Chốt tuần do máy lo trên HRM (phần 3, mayLo): k → { lop, chu, giu }. giu = máy bỏ qua → vẫn có ô tích (anh tự lập như cũ).
  // rà soát 31/12 lần 7: riêng cho từng lần dựng trang (như MUC / DOC) — trước là biến chung của tệp: anh đổi tháng khi việc của trang tháng cũ còn chạy (Chốt mọi ngày,
  //   hộp Sửa các dòng đã chọn / Cho máy sửa cả loạt…) thì việc đó gán lại dấu tháng cũ, hai trang dùng lẫn dấu của nhau (dừng oan "số liệu vừa đổi", mất dấu đã chọn)
  let XONG = new Set((X?.xong || []).map(String)), CAN_BU = false, MAY = new Map();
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
    // V0 = việc máy tính như tháng chưa khoá — chỉ để XẾP việc máy lỗi khi tháng đã Chốt tháng (V khi đó dồn mọi việc sang "bỏ qua" → trước xếp sai; rà soát lần 6)
    if (B && L) { const { T: Tv, hrmLe } = phieuTrangThai(P, L); V = viecThang({ P, T: Tv, hrmLe, L, B, month, daChot, tcNgay: tcNgay() });
      V0 = daChot ? viecThang({ P, T: Tv, hrmLe, L, B, month, daChot: false, tcNgay: tcNgay() }) : null; } else { V = { viec: [], bo: [], khop: [] }; V0 = null; } };
  let MAYK = new Set(), XF = new Set(), V = { viec: [], bo: [], khop: [] }, V0 = null;   // MAYK = khoá phiếu máy lo (không ô tích) · XF = dấu đồng ý trừ phiếu máy lo
  // ca thử việc đã tích ở tháng trước / tháng sau (thử việc có thể vắt qua hai tháng) — chỉ đọc khi anh bấm nút lần đầu
  let thuKhac = null;
  const docThuKhac = async () => { if (thuKhac) return thuKhac; const o = {}, [y, m] = month.split('-').map(Number), kia = [new Date(Date.UTC(y, m - 2, 1)), new Date(Date.UTC(y, m, 1))].map((d) => d.toISOString().slice(0, 7));
    for (const t of kia) { const x = await rpc('app_bc_hrm', { p_month: t }).catch(() => null); for (const k of x?.xong || []) { const p = /^blt:(\d+):/.exec(String(k)); if (p) o[p[1]] = (o[p[1]] || 0) + 1; } }
    thuKhac = o; return o; };
  // ---- trang ngày (../bln_ngay.js): mục ngày của máy chủ, trạng thái mọi ngày (dải ngày), ngày đang xem
  const ds = cacNgay(month), MUC = new Map((BT?.ngay || []).map((x) => [x.d, x])), DOC = new Map(DOC0);   // DOC = app_bln_ngay_doc của ngày đã chốt (sổ máy của ngày)
  const homNay = BT?.hom_nay || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), khoaThang = !!BT?.thang_chot || daChot;
  // ngày được lập phiếu tiền ăn thông ca (phần việc 7): mọi ngày của tháng (tuần Chốt tuần cũ mở khoá khi lên bản mới — anh Tiến chốt 19/12 "Mở khoá, chốt từng ngày")
  const tcNgay = () => new Set(ds);
  const rowsOf = (d) => B?.ngay?.[d]?.rows || [];
  // ca Nghỉ hẳn của người đã ghép mã thử việc: hiện / gom theo mã HRM như dòng bảng (apDungGhep) — không thì lọc người ở thẻ Theo loại việc tách làm hai (rà soát 31/12)
  const nhMa = (x) => { const g = (G || []).find((y) => Number(y.e) === Number(x?.employee_id)); return g ? { ...x, maWeb: x.code, code: g.ma } : x; };
  const ctxNgay = (d) => ({ d, duyet: XONG, boTich: XONG, thuKhac: thuKhac || {}, moi: MOI, dem: B, can: CAN, V: viecNgay(V, d), hoan: (HS?.so || []).filter((s) => String(s.ngay) === String(d)),
    nh: NH.filter((x) => String(x.date) === String(d)).map(nhMa), ...(V0 ? { V0: viecNgay(V0, d) } : {}), fileAt: fileLuc() });   // nh: ca Nghỉ hẳn của ngày — chưa chọn tiền thì ngày Cần xử lý (trangNgay), khung chọn ở đầu ngày (ngayHtml)
  // fileAt (rà soát lần 8 → 11): giờ số HRM trong file trang đang so còn đúng với HRM — gioFile: lần máy Tính lại lương cuối mà sau đó máy lấy file khớp (tinh_khop
  //   của máy chủ tệp 370), chỉ khi file trang đang so đúng là file máy chủ đang lưu lúc đọc nhật ký (nk.file_at = meta.at); không thì '' (coi như file cũ — file tải
  //   tay, file lưu mà máy chưa thấy khớp, hai lần đọc lệch nhau). Việc máy lỗi chỉ kết luận "HRM đã đủ / vẫn có, không phải làm gì" khi giờ này SAU lúc máy báo lỗi
  //   (cachLoi). BT.nk_thang chỉ thay cùng lúc đọc lại được file (napThangLai / soLai — lần 9)
  const fileLuc = () => gioFile({ at: meta?.at, nk: BT?.nk_thang?.[month] });
  // docOf: sổ máy của ngày đã chốt (đã đọc) — để đếm "máy lỗi" chỉ những việc anh phải làm (loiChot; chưa đọc / sổ cũ thì đếm theo máy chủ — rà soát lần 6)
  const trangAll = () => (B ? cacTrang({ ds, homNay, muc: (d) => MUC.get(d), rowsOf, ctxOf: ctxNgay, docOf: (d) => DOC.get(d) }) : []);
  tinh();
  let TT = trangAll(), ngay = ds.includes(params.ngay) ? params.ngay : ngayMo(TT, homNay, ds), loc = 'tat', moDong = null, hienKhop = false;   // hienKhop: ngày đã chốt — hiện cả dòng khớp
  const moCs = new Set();   // cơ sở khớp hết mà anh bấm Mở (khoá 'ca|cơ sở')
  const moLs = new Set();   // ngày đã chốt: dòng đang mở "Lịch sử HRM ca này" (khoá dòng)
  const nhDoi = new Set();   // ca Nghỉ hẳn Chủ đang bấm Đổi (id) — hiện lại 3 nút chọn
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
  const khOf = (k) => buoc7({ khoan: [k], so: HS?.so || [], P, T: trangT(), xong: XONG, fileAt: meta?.at || '' }).kh[0];   // trạng thái một khoản (bước 6) — để hỏi lại khi xoá, ô tích khi sửa
  const cuoi = () => { if (!B) return html`<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>`;
    const T = trangT(), tt = ds.map((d) => MUC.get(d)).filter(Boolean), so = HS?.so || [], NG = nguoiDs();
    const b7 = buoc7({ B, ctx: ctxNgay, ngayChot: new Set(ds.filter((d) => MUC.get(d)?.chot)), tt, khoan: KTs, xong: XONG, so, P, T, fileAt: meta?.at || '' });
    BC = buocCuoi({ tt, b7, khoan: KTs, so, thangChot: khoaThang, homNay, loi: new Map(TT.filter((t) => t.n?.loi != null).map((t) => [t.d, t.n.loi])) });   // việc máy lỗi anh phải làm (trangNgay — rà soát lần 6)
    const coViec = TT.some((t) => ['can_xu_ly', 'doi', 'san_sang', 'da_chot'].includes(t.trang));
    const dangMo = document.querySelector('#blc-xuat'); if (dangMo) xuatMo = dangMo.open;   // vẽ lại không gập khung dự phòng anh đang mở
    return html`${loiHS ? html`<div class="alert warn" id="bln-may-loi">Chưa lấy được sổ máy sửa HRM (${loiHS}) — trạng thái khoản ở bước 6 chưa đúng, phiếu máy đang lập có thể vào file dự phòng hai lần nếu tải lúc này. Anh tải lại trang.</div>` : ''}
      ${loiBT ? html`<div class="alert error" id="bln-bt-loi">Chưa lấy được trạng thái chốt ngày (${loiBT}) — dòng Hằng ngày và bước 7 chưa đúng; anh tải lại trang.</div>` : ''}
      ${cuoiHtml({ b7, bc: BC, khoan: KTs, ng: NG, nguoi: [...NG.values()].sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true })), form: FORM, sua: !khoaThang, khoaThang,
        moNgay: coViec ? ngayMo(TT, homNay, ds) : null, kiemKq: KIEM, fileLuc: L && meta?.at ? luc(meta.at) : '', ml, month, nayThang, kt, chu, luc, xuatMo, pt: ptHtml(),
        B, F: FX, L, ngayDo: ds.filter((d) => B.ngay[d]?.lech), tich: T ? phieuTich(P, T, XF) : null, nMau })}`; };
  const fileHtml = () => (!L ? html`<div class="alert warn" id="bln-f-chua">Chưa có file Báo cáo lương HRM tháng ${ml} — bảng dưới mới có số của web. Anh chọn file để so.</div>`
    : !L.coTien ? html`<div class="alert warn" id="bln-f-cu">File HRM đang lưu ("${meta?.ten || ''}") được đọc trước khi có bảng này nên <strong>chưa có phần tiền</strong> (lương từng ca, phạt, phụ cấp). Bảng dưới mới so được ca và giờ — anh chọn lại file Báo cáo lương tháng ${ml} một lần là đủ.</div>`
    : html`<div class="bln-fline" id="bln-f-ok" data-fileat="${fileLuc()}">File HRM: "${meta?.ten || ''}"${meta?.at ? html` · lấy lúc <strong>${luc(meta.at)}</strong>` : ''} — có đủ phần tiền.${L.coQuen ? '' : html` <span class="cam" id="bln-f-quen">Chưa tách phạt Thiếu check in / Thiếu check out — tải lại file Báo cáo lương một lần.</span>`}</div>`);
  let xem = params.xem === 'nv' ? 'nv' : params.xem === 'loai' ? 'loai' : ['cuoi', 'phieu'].includes(params.xem) ? 'cuoi' : 'ngay';   // 'phieu' = thẻ Phiếu sẽ tải cũ, nay ở thẻ Cuối tháng
  // thẻ Theo loại việc (anh Tiến chốt 30/12/2026): nhóm đang xem · người đang lọc (mã gọn / e<mã số web>) · phần của nhóm Nghỉ & x2 — nhớ trên địa chỉ trang (&loai= &ai= &sub=)
  let loaiK = NHOM.some(([k]) => k === params.loai) ? params.loai : null, loaiAi = params.ai ? String(params.ai) : null, loaiSub = ['chon', 'may', 'xong'].includes(params.sub) ? params.sub : 'chon', QL = null;
  const Lp = {};   // lọc của thẻ Phiếu sẽ tải
  const ptHtml = () => { const { ds: a0, daCo } = dsPhieu(P, phieuTrangThai(P, L, mau, B?.tu).T, XF), a = a0.filter((x) => !MAYK.has(x.k)), nMay = a0.length - a.length;   // phiếu tuần đã Chốt tuần do máy lo: không ở đây
    return html`${nMay ? html`<div class="st-meta" id="bln-pt-may">${nMay} phiếu do máy lập trên HRM — không vào file này.</div>` : ''}${phieuTaiHtml({ ds: a, daCo, L: Lp, ml, coFile: !!L })}`; };   // Theo ngày | Theo nhân viên (anh Tiến 10/12), nhớ trên địa chỉ trang (&xem=nv)
  // thẻ Theo nhân viên (phần việc 13, bản thiết kế mục 7): mỗi lần một người cả tháng, chỉ xem — người đang xem nhớ trên địa chỉ trang (&nv=<mã>).
  // DOCN = sổ ngày thẻ này tự nạp (ngày 🔴 + ngày có dòng của người đang xem trong dong_ls) — để riêng với DOC để trang ngày vẫn tự lưu số lúc chốt bù khi Chủ mở ngày
  const DOCN = new Map();
  let nvG = params.nv ? String(params.nv) : null, QN = null, NV = [], KH = [];   // nvG = khoá người (mã gọn / e<mã số web) · QN = quetThang · NV = dsNguoi · KH = trạng thái khoản
  const nvTinh = () => { QN = null; NV = []; KH = []; if (!B) return;
    const ls = new Map(DOCN); for (const [d, x] of DOC) if (x && !x.loi) ls.set(d, x);
    QN = quetThang({ B, ctx: ctxNgay, tt: MUC, ls, coFile: !!L?.coTien, ds }); NV = dsNguoi({ q: QN, homNay, so: HS?.so || [] });
    KH = KTs.length ? buoc7({ khoan: KTs, so: HS?.so || [], P, T: trangT(), xong: XONG, fileAt: meta?.at || '' }).kh : [];
    nvG = (nvG == null ? null : NV.find((x) => x.g === nvG || x.g === maGon(nvG))?.g) ?? NV[0]?.g ?? null; };
  const nvP = () => (QN && nvG != null ? motNguoi({ q: QN, g: nvG, homNay, so: HS?.so || [], khoan: KTs, kh: KH }) : null);
  const nvTab = () => { if (!B) return html`<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>`; nvTinh();
    return html`<div class="bln-box" id="bln-nvw">${nvHtml({ list: NV, p: nvP(), coL: !!L, ml })}</div>`; };
  const ghepW = () => { if (xem === 'loai' && loaiK === 'ghep') return '';   // thẻ Theo loại việc, nhóm Ghép: khung ghép vẽ trong nhóm (khỏi hai ô chọn trùng nhau)
    const h = ghepHtml({ W, L, G, ml, sua: true }); if (!h) return ''; const n = canGhep(W, L, G).can.length, mo = document.querySelector('#bln-ghepd')?.open;
    return html`<details class="bln-ghepd" id="bln-ghepd" ${mo ? 'open' : ''}><summary>Ghép mã thử việc — ${n ? html`<span class="cam">${n} mã trên web chưa ghép với mã HRM</span>` : 'đã ghép hết'}${(G || []).length ? ` · ${(G || []).length} mã đã ghép` : ''} <span class="bln-lk">Mở</span></summary>${h}</details>`; };
  const nutXem = () => html`<div class="bln-xem" role="tablist">${[['ngay', 'Theo ngày'], ['nv', 'Theo nhân viên'], ['loai', 'Theo loại việc'], ['cuoi', 'Cuối tháng']].map(([k, t]) => html`<button type="button" id="bln-xem-${k}" class="${xem === k ? 'on' : ''}" aria-selected="${xem === k}">${t}</button>`)}</div>`;
  const ngayO = () => { const t = TT.find((x) => x.d === ngay) || { d: ngay, trang: 'cho_duyet', vi: '', n: { chon: 0, may: 0, do: 0, dang: 0 } };
    return ngayHtml({ d: ngay, t, tt: MUC.get(ngay) || {}, rows: rowsOf(ngay), ctx: ctxNgay(ngay), loc, moCs, moDong, chu, khoaThang, doc: DOC.get(ngay) || null, ds, coFile: !!L?.coTien, moLs, hienKhop, fileLuc: L && meta?.at ? luc(meta.at) : '', nhDoi }); };
  // báo lỗi đọc ca Nghỉ hẳn của thẻ Theo ngày nằm trong khung riêng: veNgay vẽ lại khung này, tải lại được (sau Sửa các dòng đã chọn…) thì báo tự hết (rà soát lần 4)
  const nhLoiNgay = () => (loiNH ? html`<div class="alert warn" id="bln-nh-doc-loi">Chưa lấy được các ca nghỉ hẳn (${loiNH}) — khung chọn tiền ca nghỉ hẳn chưa hiện, máy chủ vẫn chặn Chốt ngày còn ca nghỉ hẳn chưa chọn; anh tải lại trang.</div>` : '');
  const ngayTab = () => html`${loiBT ? html`<div class="alert error" id="bln-bt-loi">Chưa lấy được trạng thái chốt ngày (${loiBT}) — chưa chốt được ngày nào; anh tải lại trang.</div>` : ''}
    <div id="bln-nhloiw">${nhLoiNgay()}</div>
    <div id="bln-viecw">${viecNayHtml(TT, { coChot: !loiBT && !khoaThang, homNay })}</div><div class="bln-box" id="bln-daiw">${daiHtml(TT, ngay, homNay)}</div><div id="bln-ngayw">${ngayO()}</div>`;
  // ---- thẻ Theo loại việc: quét mọi ngày chưa chốt đã qua (QL = quetLoai — dùng nguyên xuLy / định biên / sổ máy của trang ngày), vẽ nhóm đang xem
  const loaiTinh = () => { QL = B ? quetLoai({ B, ctx: ctxNgay, tt: MUC, T: TT, ds, homNay, docs: DOC }) : null; };
  // mở nhóm Nghỉ & x2: "Anh phải chọn" trống mà máy còn việc → mở thẳng "Máy làm sau khi Chốt ngày" (số trên nút nhóm = hai phần cộng lại)
  const subDau = () => { const s = demLoai(QL, { ai: loaiAi }).nghiSub; return !s.chon && s.may ? 'may' : 'chon'; };
  const loaiNoi = () => { loaiTinh(); const g = canGhep(W, L, G);
    // người đang lọc không còn ở tháng này (địa chỉ cũ, vừa ghép / bỏ ghép mã) → bỏ lọc, khỏi ô chọn ghi "Tất cả" mà danh sách vẫn lọc (rà soát 31/12)
    if (loaiAi != null && !nguoiLoai(QL, { can: g.can, giu: loaiAi }).some((p) => p.g === loaiAi)) loaiAi = null;
    if (loaiAi != null && loaiK === 'dinh') loaiK = null;   // Định biên không theo người: lọc người thì sang nhóm đầu tiên người đó còn việc
    if (!loaiK) { loaiK = nhomDau(demLoai(QL, { ai: loaiAi, can: g.can })); if (loaiK === 'nghi') loaiSub = subDau(); }   // vào thẻ: nhóm đầu tiên còn việc
    // nhóm Ghép theo người đang lọc; riêng lọc một mã CHỈ CÓ TRÊN HRM (mã chưa thuộc ai trên web — g.le) thì để khung đủ: ghép mã đó là chọn người web của nó
    //      ở khung (trước: khung trống, nút "Ghép mã" của dòng không đi tới đâu — rà soát 31/12 lần 3)
    const chiHrm = loaiAi != null && g.le.some((x) => nguoiCua({ code: x.ma }) === loaiAi);
    const chi = loaiAi == null || chiHrm ? null : (x) => nguoiCua(x) === loaiAi;
    // báo lỗi đọc ca Nghỉ hẳn nằm trong vùng thẻ: vẽ lại thẻ (sau khi gửi máy, tải lại được) thì báo tự hết (rà soát 31/12 lần 3)
    return html`${loiNH ? html`<div class="alert warn" id="bln-nh-doc-loi">Chưa lấy được các ca nghỉ hẳn (${loiNH}) — ca nghỉ hẳn chưa hiện ở nhóm Nghỉ & x2, máy chủ vẫn chặn Chốt ngày còn ca nghỉ hẳn chưa chọn; anh tải lại trang.</div>` : ''}${loaiHtml({
      Q: QL, k: loaiK, ai: loaiAi, sub: loaiSub, ghep: { html: loaiK === 'ghep' ? ghepHtml({ W, L, G, ml, sua: true, chi }) : '', can: g.can, le: g.le, loc: !!chi }, chu, khoaThang, ml, nhDoi })}`; };
  const loaiTab = () => { if (!B) return html`<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>`;
    return html`${loiBT ? html`<div class="alert error" id="bln-bt-loi">Chưa lấy được trạng thái chốt ngày (${loiBT}) — anh tải lại trang.</div>` : ''}
      <div class="bln-box" id="bln-loaiw">${loaiNoi()}</div>`; };
  const than = () => (loiW ? html`<div class="alert error" id="bln-loi">Chưa lấy được bảng ca của web: ${loiW}</div>`
    : xem === 'cuoi' ? html`<div id="bln-cuoiw">${cuoi()}</div>`
    : xem === 'nv' ? nvTab()
    : xem === 'loai' ? loaiTab()
    : !B ? html`<div class="st-meta" id="bln-trong">Chưa có bảng ca của tháng ${ml}.</div>` : ngayTab());
  // vẽ thân TRƯỚC khung ghép phía trên: thẻ Theo loại việc chọn nhóm (loaiK) trong than() — vào thẳng nhóm Ghép thì khung ghép chỉ vẽ trong nhóm,
  // không vẽ thêm khung trên đầu (hai ô chọn mã trùng data-ghepma → nút Ghép đọc nhầm ô bị gập; rà soát 31/12)
  const thanDau = than();
  return {
    title: 'Đối soát lương HRM',
    html: html`${CSS}<div id="bln">
      <div class="bln-dau"><div class="bln-dau-l"><div class="bln-bc">Tiền › Chốt tháng</div><h1 class="bln-h1">Đối soát lương HRM · Tháng ${month.slice(5)}</h1><div id="bln-file">${fileHtml()}</div>${hrmSyncHtml()}</div>
        <div class="bln-dau-r"><div class="bln-row bln-dau-p"><input class="input sm" type="month" id="bln-m" value="${month}" aria-label="Tháng" title="Đổi tháng">
          <label class="btn sm secondary" style="cursor:pointer" title="Chọn file Báo cáo lương tải tay từ HRM">${L ? 'Tải lại' : 'Chọn'} file Báo cáo lương<input type="file" id="bln-fl" accept=".xlsx,.xls" hidden></label></div></div></div>
      <div id="bln-xemw">${nutXem()}</div>
      <div id="bln-fkq"></div><div id="bln-ghepw">${ghepW()}</div><div id="bln-than">${thanDau}</div></div>`,
    mount: () => {
      // song = trang này còn đang mở: rời trang / đổi tháng (app.js gọi hàm dọn ở cuối mount) thì các việc chạy nền (đọc sổ máy, gửi máy, chọn nghỉ hẳn…)
      // không vẽ lại / không ghi địa chỉ trang nữa — trước: chúng ghi lại địa chỉ trang lương lên trang vừa mở (rà soát 31/12 lần 3)
      let song = true;
      // mở từ menu (địa chỉ chưa có tháng): ghi tháng đang xem vào địa chỉ — chỉ tháng, không ghi ngày (rà soát 31/12 lần 7: trước tháng của trang tính lại theo giờ
      //   mỗi lần hỏi → qua 00:00 ngày 1 trang tự coi như "đã đổi tháng": hộp đang mở bị đóng kèm câu báo sai, Ghép mã xong không vẽ lại, lần vẽ lại sang tháng mới)
      { const h = String(location.hash), q = new URLSearchParams(h.split('?')[1] || '');
        if (h.startsWith('#/quan-ly/chot-thang/luong-ngay') && q.get('thang') !== month) { q.set('thang', month); history.replaceState(null, '', `#/quan-ly/chot-thang/luong-ngay?${q}`); } }
      // ô Ghép: giữ mã HRM anh đã chọn (GHEP_CHON) sau mỗi lần vẽ — kể cả trang vẽ lại sau Ghép / Bỏ ghép, đổi lọc người (rà soát 31/12 lần 2–3)
      const giuGhep = () => { for (const c of document.querySelectorAll('#bln select[data-ghepma]')) { const v = GHEP_CHON.get(String(c.dataset.ghepma));
        if (v != null && v !== c.value && [...c.options].some((op) => op.value === v)) c.value = v; } };
      giuGhep();
      const ve = () => { if (!song) return; TT = trangAll(); $('#bln-xemw').innerHTML = str(nutXem()); $('#bln-than').innerHTML = str(than()); $('#bln-file').innerHTML = str(fileHtml()); $('#bln-ghepw').innerHTML = str(ghepW()); giuGhep();
        if (xem === 'loai') { diaChi(); docSau(); } docLoiChot(); };
      const diaChi = () => { if (!song || !String(location.hash).startsWith('#/quan-ly/chot-thang/luong-ngay')) return;
        history.replaceState(null, '', `#/quan-ly/chot-thang/luong-ngay?thang=${month}&ngay=${ngay}${xem !== 'ngay' ? `&xem=${xem}` : ''}${xem === 'nv' && nvG != null ? `&nv=${encodeURIComponent(nvG)}` : ''}${xem === 'loai' && loaiK
        ? `&loai=${loaiK}${loaiAi != null ? `&ai=${encodeURIComponent(loaiAi)}` : ''}${loaiK === 'nghi' && loaiSub !== 'chon' ? `&sub=${loaiSub}` : ''}` : ''}`); };
      // đang gửi máy (hộp Cho máy sửa cả loạt / Sửa các dòng đã chọn): không mở hộp thứ hai, không đổi lựa chọn / dấu tích / ghép / bù / file cho tới khi gửi xong —
      // gửi lấy số lúc bấm Gửi, đổi giữa chừng thì máy làm theo số cũ (rà soát 31/12 lần 2–3)
      let mayDang = false;
      const chan = () => { if (!mayDang) return false; bao(html`<div class="alert warn" id="blo-may-dang">Đang gửi máy — đợi báo xong rồi bấm lại.</div>`); return true; };
      // ---- thẻ Theo ngày: vẽ lại dòng Việc hôm nay + dải ngày + ngày đang xem (giữ chỗ cuộn); sổ máy của ngày đã chốt nạp sau
      const veNgay = () => { if (xem !== 'ngay' || !song) return; TT = trangAll(); const y = scrollY, a = $('#bln-viecw'), b = $('#bln-daiw'), c = $('#bln-ngayw'), n = $('#bln-nhloiw');
        if (n) n.innerHTML = str(nhLoiNgay());
        if (a) a.innerHTML = str(viecNayHtml(TT, { coChot: !loiBT && !khoaThang, homNay })); if (b) b.innerHTML = str(daiHtml(TT, ngay, homNay)); if (c) c.innerHTML = str(ngayO()); scrollTo(0, y); docLoiChot(); };
      // ngày đã chốt còn việc máy lỗi (máy chủ đếm) mà chưa có sổ máy (sổ vừa xoá sau so lại / Chốt ngày, đọc lúc tải trang lỗi): đọc ở nền rồi vẽ lại thẻ đang xem —
      //   để "máy lỗi" ở dải ngày, dòng Hằng ngày chỉ đếm việc anh phải làm (rà soát lần 6). Mỗi ngày đọc ở nền một lần (lỗi thì thôi, đếm theo máy chủ; mở ngày vẫn đọc như cũ)
      const docLoiDang = new Set(), docLoiHong = new Set();
      const docLoiChot = () => { if (!song) return; const can = ds.filter((d) => MUC.get(d)?.chot && Number(MUC.get(d)?.may?.loi) > 0 && !DOC.has(d) && !docLoiDang.has(d) && !docLoiHong.has(d));
        if (!can.length) return; for (const d of can) docLoiDang.add(d);
        Promise.all(can.map((d) => rpc('app_bln_ngay_doc', { p_ngay: d }).then((x) => { if (!DOC.has(d)) DOC.set(d, x); }, () => { docLoiHong.add(d); }).finally(() => { docLoiDang.delete(d); })))
          .then(() => { if (!song || !can.some((d) => DOC.has(d))) return;
            if (xem === 'ngay') veNgay(); else if (xem === 'loai') veLoai(); else if (xem === 'cuoi') { TT = trangAll(); if (!FORM) veCuoi(); } }); };   // khung khoản đang mở: không vẽ lại (mất chữ đang gõ)
      // vẽ lại THẺ ĐANG XEM sau khi số liệu tháng vừa thay (rà soát lần 12): lúc máy đang gửi anh có thể đã đóng hộp (Esc hai lần) rồi sang thẻ khác — chỉ vẽ thẻ của
      //   hộp (veNgay / veLoai tự bỏ qua khi không phải thẻ đang xem) thì thẻ đang xem giữ số cũ mà bên trong là số mới → lần Chốt ngày / Chốt mọi ngày sau không bắt
      //   được "Số liệu ngày … vừa đổi", chốt số anh chưa thấy. Thẻ Theo nhân viên vẽ lại cả thẻ (tính lại danh sách người); khung khoản (bước 6) đang mở thì không vẽ
      //   lại thẻ Cuối tháng (mất chữ đang gõ — như docLoiChot)
      const veHien = () => { if (!song) return; if (xem === 'ngay') veNgay(); else if (xem === 'loai') veLoai(); else if (xem === 'cuoi') { TT = trangAll(); if (!FORM) veCuoi(); } else ve(); };
      const bao = (h) => { if (!song) return; const o = $('#bln-fkq'); if (o) o.innerHTML = str(h); };   // đã rời trang: không ghi báo vào trang mới
      // ---- hộp của trang (rà soát lần 4–5): trang vẽ lại giữa chừng (tiện ích HRM lưu số mới → vẽ lại cả trang; anh bấm quay lại…) thì hộp cũ còn nằm trên trang mới.
      //      hop() đánh dấu hộp của trang này (data-bln; data-dang lúc đang gửi; data-ket khi hộp đã thành hộp báo kết quả) cho hàm dọn ở cuối mount, và tự đóng hộp chưa gửi
      //      khi anh sang trang khác (lần 5: trang đang tự vẽ lại mà anh chuyển trang thì hàm dọn đã chạy xong từ trước — hộp còn mở, bấm được trên trang khác)
      // còn ở trang lương CỦA THÁNG NÀY (rà soát lần 6: trước chỉ xét đường dẫn — đổi ô tháng rồi bấm quay lại thì hộp của tháng kia còn mở, kết quả báo ở trang tháng khác)
      const oTrang = () => { const h = String(location.hash); if (!h.startsWith('#/quan-ly/chot-thang/luong-ngay')) return false;
        return thang(new URLSearchParams(h.split('?')[1] || '').get('thang')) === month; };
      const ROI = 'Anh vừa chuyển trang (hoặc đổi tháng) nên hộp đang mở ở trang Đối soát lương HRM đã đóng — chưa lưu, chưa gửi gì.';
      const hop = (h) => { const d = dialog(h); d.dataset.bln = '1';
        // hàm vẽ trang của app.js chạy trước hàm này: trang mới dựng nhanh (không hỏi máy chủ) thì đã dựng xong, đã lấy chỗ báo rồi (bài thử L25 bắt được: câu báo lỡ,
        // để dành tới trang sau) → ghi câu báo thẳng lên đầu trang mới; trang mới còn đang dựng (vẫn thấy #bln của trang này) → để vào chỗ báo, trang mới lấy khi dựng
        const roi = () => { if (oTrang() || !d.open || d.dataset.dang === '1' || d.dataset.ket === '1') return; d.close();
          const m = !document.querySelector('#bln') && document.querySelector('#root main.main');
          if (m) m.insertAdjacentHTML('afterbegin', str(html`<div class="alert warn" role="status">${ROI}</div>`)); else if (!sessionStorage.getItem('flash')) flash(ROI, 'warn'); };
        window.addEventListener('hashchange', roi); d.addEventListener('close', () => window.removeEventListener('hashchange', roi));
        d.addEventListener('cancel', (e) => { if (d.dataset.dang === '1') e.preventDefault(); });   // đang gửi / đang lưu: Esc không đóng hộp (mọi hộp của trang — rà soát lần 6)
        return d; };
      // hộp báo kết quả (lần 5): ghi kết quả vào hộp đang mở (d), không có thì mở hộp mới — dùng khi anh đã sang trang khác lúc việc còn chạy
      //      (trước: kết quả chỉ để vào chỗ báo của lần chuyển trang sau — trang đang xem không hiện, có khi bị câu báo khác ghi đè)
      //      Lần 6: đã có hộp báo kết quả đang mở (vd đọc file xong rồi so lại các ngày đã chốt — hai câu báo liền nhau) → thêm dòng vào hộp đó, không chồng hộp thứ hai
      const ketHop = (d0, chu, kind = 'ok') => { const coD = d0?.isConnected && d0.open, cu = !coD && [...document.querySelectorAll('dialog[data-bln][data-ket="1"]')].find((x) => x.open && x.querySelector('[data-ketds]'));
        if (cu) { cu.querySelector('[data-ketds]').insertAdjacentHTML('beforeend', str(html`<div class="alert ${kind}" data-ketchu>${chu}</div>`)); return cu; }
        const h = html`<div class="stack" id="bln-ket" style="gap:10px"><h3 style="margin:0">Đối soát lương HRM</h3>
          <div class="stack" data-ketds style="gap:8px"><div class="alert ${kind}" id="bln-ket-chu">${chu}</div></div><div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm" data-ketdong>Đóng</button></div></div>`;
        let d = d0; if (coD) d.innerHTML = str(h); else d = dialog(h);
        d.dataset.bln = '1'; d.dataset.ket = '1'; delete d.dataset.dang; d.querySelector('[data-ketdong]').addEventListener('click', () => d.close()); return d; };
      // kết quả của một hộp sau khi chờ máy chủ (h = câu ở đầu trang, chu = câu chữ thường, d = hộp): trang còn mở → đóng hộp, báo ở đầu trang như cũ ·
      //   trang đã tự vẽ lại mà vẫn ở trang lương → đóng hộp, báo ở đầu trang mới (flash) và vẽ lại trang để lấy số mới (dòng vừa khoá…) ·
      //   anh đã sang trang khác → ghi kết quả vào hộp (hộp báo kết quả, bấm Đóng), không vẽ lại trang khác
      const baoSau = (h, chu, kind = 'ok', d = null) => { if (song) { if (d?.open) d.close(); bao(h); return; }
        if (oTrang()) { if (d?.open) d.close(); if (chu) flash(chu, kind); rerender(); return; }
        if (chu) ketHop(d, chu, kind); else if (d?.open) d.close(); };
      // kết quả của một nút (không có hộp) sau khi chờ máy chủ — như baoSau, câu chữ thường lấy từ câu ở đầu trang (lần 5: trước báo bằng bao() → trang đã tự vẽ lại thì
      //   mất câu báo / câu lỗi, trang mới còn số cũ — vd Chốt mọi ngày xong mà trang vẫn ghi Sẵn sàng). Việc xong không có câu báo: trang đã vẽ lại thì vẽ lại lần nữa cho số mới.
      //   Chỉ dùng cho kết quả việc anh vừa bấm (việc chạy nền không báo qua đây → không vẽ lại vòng quanh)
      const chuBao = (h) => { const s = str(h); if (!s) return { chu: '', kind: 'ok' };
        const t = document.createElement('template'); t.innerHTML = s;   // template: phần trong không chạy, không tải gì — chỉ đọc chữ
        const a = t.content.querySelector('.alert'); return { chu: t.content.textContent.replace(/\s+/g, ' ').trim(), kind: a?.classList.contains('error') ? 'error' : a?.classList.contains('warn') ? 'warn' : 'ok' }; };
      const baoK = (h) => { if (song) { bao(h); return; } const { chu: c, kind } = chuBao(h); if (!c) { if (oTrang()) rerender(); return; }
        baoSau(h, c, kind); };
      // việc đổi cả trang (Ghép mã, Chốt tháng, Mở lại tháng): còn ở trang lương → báo ở đầu trang mới + vẽ lại; đã sang trang khác → hộp báo kết quả (không vẽ lại trang khác)
      const baoVe = (chu, kind = 'ok', d = null) => { if (oTrang()) { if (d?.open) d.close(); flash(chu, kind); rerender(); } else ketHop(d, chu, kind); };
      // ---- thẻ Theo loại việc: vẽ lại thẻ (tính lại trạng thái ngày, giữ chỗ cuộn) · sổ máy của ngày chưa chốt đã qua có việc máy đã gửi trước (tệp 363) —
      //      để dòng máy đã nhận việc hiện khoá và hộp gửi máy không mời lại (ngày đọc lỗi thì đọc lại lần sau; hộp để xám ngày chưa đọc được)
      const veLoai = () => { if (xem !== 'loai' || !B || !song) return; TT = trangAll(); const y = scrollY, w = $('#bln-loaiw'); if (w) w.innerHTML = str(loaiNoi());
        const gw = $('#bln-ghepw'); if (gw) gw.innerHTML = str(ghepW()); giuGhep(); scrollTo(0, y); diaChi(); docSau(); docLoiChot(); };
      // đọc sổ máy các ngày chưa đọc (lai = đọc lại cả ngày đọc lỗi). Một lượt đọc một lúc: lượt sau chờ lượt trước xong rồi mới xét lại (rà soát 31/12)
      let docDang = null;
      const docLoai = async (lai = true) => { while (docDang) await docDang;
        const can = ds.filter((d) => d < homNay && !MUC.get(d)?.chot && Number(MUC.get(d)?.may?.tong) > 0 && (!DOC.has(d) || (lai && DOC.get(d)?.loi))); if (!can.length) return false;
        docDang = Promise.all(can.map(async (d) => { try { DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (e) { DOC.set(d, { loi: e?.message || String(e) }); } })).finally(() => { docDang = null; });
        await docDang; return true; };
      // sau mỗi lần vẽ thẻ: ngày vừa có việc máy (bấm chọn ở thẻ này, người khác gửi máy) mà chưa đọc sổ → đọc rồi vẽ lại (dòng máy đã nhận việc hiện khoá — rà soát 31/12)
      const docSau = () => { if (xem === 'loai' && song) docLoai(false).then((co) => { if (co) veLoai(); }, () => {}); };
      // sổ của ngày đã chốt (số lúc chốt, lịch sử, sổ máy) — nạp khi mở ngày; lỗi thì ghi lỗi để phần sau chốt báo "tải lại trang"
      const docNgay = async (d) => { const m = MUC.get(d); if (!(m?.chot || Number(m?.may?.tong) > 0) || DOC.has(d)) return; if (m.chot) DOC.set(d, null);   // ngày chưa chốt có việc sửa trước (tệp 363): đọc sổ ở nền, không hiện "đang đọc"
        try { DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (e) { DOC.set(d, { loi: e?.message || String(e) }); if (ngay === d) veNgay(); return; }
        if (ngay === d) veNgay(); };
      // sau một nút ở ngày đã chốt: mục ngày máy chủ trả về + đọc lại sổ của ngày (giữ sổ cũ trên màn hình tới khi có sổ mới)
      const napLai = async (d, r) => { if (r) MUC.set(d, r); try { DOC.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (_) { /* giữ sổ cũ */ } veHien(); };   // thẻ đang xem (lần 12)
      const doi = (d) => { if (!ds.includes(d)) return; ngay = d; moDong = null; hienKhop = false; moLs.clear(); diaChi(); veNgay(); docNgay(d); };
      // ---- thẻ Theo nhân viên: đổi người chỉ vẽ lại khung người (ô tên giữ nguyên chữ đang gõ). Sổ ngày (dòng đỏ, lịch sử HRM ca này) nạp sau:
      //      ngày 🔴 + ngày có dòng của người đang xem trong dong_ls — nạp xong thì tính lại danh sách (chấm màu, số người còn việc) và khung người
      const veNguoi = () => { const k = $('#bnv-nguoiw'); if (!k || xem !== 'nv' || !song) return; k.innerHTML = str(nguoiHtml(nvP(), { coL: !!L, n: NV.length, ml })); veChon(NV, nvG); };
      const docNv = async () => { if (xem !== 'nv' || !QN || !song) return; const p = NV.find((x) => x.g === nvG);
        const can = ngayDoc({ tt: MUC, p: p ? { e: p.e, ma: p.ma } : null }).filter((d) => !DOC.has(d) && !DOCN.has(d)); if (!can.length) return;
        for (const d of can) DOCN.set(d, null);
        await Promise.all(can.map(async (d) => { try { DOCN.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d })); } catch (e) { DOCN.set(d, { loi: e?.message || String(e) }); } }));
        // !song: trang đã vẽ lại lúc đang đọc → không ghi số cũ vào trang mới (rà soát lần 6)
        if (!song || xem !== 'nv' || !$('#bnv')) return; nvTinh(); const dl = $('#bnv-ds'), dem = $('#bnv-dem'), ke = $('#bnv-ke');
        if (dl) dl.innerHTML = str(dsHtml(NV)); if (dem) dem.textContent = demChu(NV); if (ke) ke.disabled = !NV.some((x) => x.viec); veNguoi(); };
      const chonNguoi = (g, ghi = true) => { if (g == null) return; nvG = g; diaChi(); veNguoi();
        if (ghi) { const q = $('#bnv-q'), p = NV.find((x) => x.g === g); if (q && p) q.value = tenNguoi(p); } docNv(); };
      docNgay(ngay); if (xem === 'nv') docNv(); if (xem === 'loai') { diaChi(); docLoai().then((co) => { if (co) veLoai(); }); } docLoiChot();
      // thanh tiến độ máy sửa HRM (anh Tiến 28/12/2026): ngày đang xem còn việc chờ máy → 30 giây vẽ lại thanh (đếm phút), 60 giây đọc lại sổ của ngày;
      // sổ đổi (máy vừa làm xong việc) thì vẽ lại cả ngày, giữ chỗ cuộn. Rời trang thì tự dừng; đang mở hộp / tab ẩn thì bỏ lượt.
      { let lan = 0; const dongHo = setInterval(async () => { if (!$('#bln') || !song) { clearInterval(dongHo); return; }   // !song: đã rời trang / đổi tháng (trang mới cũng có #bln)
          const dd = ngay, dc = DOC.get(dd), w = $('#bln-tiendo-w'); if (xem !== 'ngay' || !w || !dc || dc.loi || document.hidden) return;
          const cho = (dc.may || []).some((s) => ['cho', 'cho_xoa'].includes(s.trang)); if (!cho) return;
          lan += 1;
          if (lan % 2 === 0 && !document.querySelector('dialog[open]')) { try { const moi = await rpc('app_bln_ngay_doc', { p_ngay: dd }); if (ngay !== dd || !$('#bln') || !song) return;
              const kh = (x) => JSON.stringify((x.may || []).map((s) => [s.id, s.trang])); const doi = kh(moi) !== kh(dc); DOC.set(dd, moi);
              if (doi) { try { const T2 = await rpc('app_bln_thang', { p_month: month }); for (const x of T2?.ngay || []) MUC.set(x.d, x); } catch (_) { /* giữ mục cũ */ } veNgay(); return; } } catch (_) { /* mất mạng: lượt sau */ } }
          const w2 = song ? $('#bln-tiendo-w') : null; if (w2) w2.innerHTML = str(tienDoHtml(DOC.get(dd), Date.now() + 7 * 3600e3, dd)); }, 30000); }
      // so lại mọi ngày đã chốt với file vừa chọn bằng tay (như máy làm sau mỗi lần lấy file — kiemThang), rồi vẽ lại ngày đang xem
      const kiemSau = async () => { if (!ds.some((d) => MUC.get(d)?.chot) || !L?.coTien || !B) return;
        const them = (h) => { const o = song ? $('#bln-fkq') : null; if (o) o.insertAdjacentHTML('beforeend', str(h)); else baoK(h); };   // trang đã vẽ lại: báo như nút (lần 5)
        try { const k = await kiemThang(month, { rpc, napThang: async () => ({ L, B, at: meta?.at || '' }) });
          const T2 = await rpc('app_bln_thang', { p_month: month }); for (const x of T2?.ngay || []) MUC.set(x.d, x); DOC.clear(); DOCN.clear(); veNgay(); docNgay(ngay); if (xem === 'loai') docLoai().then(() => veLoai(), () => veLoai());
          them(html`<div class="alert ${k.do ? 'warn' : 'ok'}" id="bln-kiem-kq">${k.ngay ? `Đã so lại ${k.ngay} ngày đã chốt với file mới — ${k.do ? `${k.do} dòng HRM đổi sau chốt, xem ở từng ngày.` : 'không có dòng HRM đổi sau chốt.'}`
            : 'Đã so lại các ngày đã chốt: file này không mới hơn lần so trước nên không ghi thêm.'}</div>`); }
        catch (e) { them(html`<div class="alert warn" id="bln-kiem-kq">Chưa so lại được các ngày đã chốt với file mới: ${e.message}</div>`); } };
      // lưu một khoá chọn (app_bc_hrm_xong — máy chủ chặn khi ngày đã chốt); true = khoá đổi bảng lương (Duyệt / Thử việc / Chốt theo HRM…) → tính lại cả tháng
      const ghiKhoa = async (k, bat) => { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: bat }); if (bat) XONG.add(k); else XONG.delete(k);
        if (!/^bl[ntcdhv]:/.test(k)) return false; if (bat) duyet.add(k); else duyet.delete(k); return true; };
      // ca Nghỉ hẳn (anh Tiến 30/12/2026, VÙNG KHOÁ 2 — chỉ gọi máy chủ, không tính tiền ở web): Chủ chọn Phạt 200.000đ / Trừ cả ca / Không trừ · Đổi · Huỷ đổi.
      // Dùng chung thẻ Theo ngày (khung đầu ngày) và thẻ Theo loại việc (nhóm Nghỉ & x2 — rà soát 31/12). ve2 = vẽ lại thẻ đang xem khi bấm Đổi / Huỷ
      const bamNh = async (nb, ve2) => { if (nb.dataset.nhdoi) { nhDoi.add(nb.dataset.nhdoi); ve2(); return; }
        if (!nb.dataset.nhhuy && chan()) return;
        if (nb.dataset.nhhuy) { nhDoi.delete(nb.dataset.nhhuy); ve2(); return; }
        const id = nb.dataset.nhid, k = nb.dataset.nhchon, x = NH.find((y) => String(y.id) === String(id)); if (!x || nb.disabled) return;
        nb.closest('.nut')?.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        try { const r = await rpc('app_cv_nghi_han_chon', { p_cover: Number(x.id), p_chon: k });
          NH = NH.map((y) => (String(y.id) === String(x.id) ? { ...y, ...(r && typeof r === 'object' ? r : {}), nh_chon: r?.nh_chon ?? k } : y)); nhDoi.delete(String(x.id));
          try { await napThangLai(); } catch (_) { /* phạt / trừ mới vào bảng công ở lần tải trang sau */ }
          const y = scrollY; ve(); scrollTo(0, y);
          baoK(html`<div class="alert ok" id="bln-nh-ok">Đã chọn "${{ phat: 'Phạt 200.000đ', tru: 'Trừ cả ca', khong: 'Không trừ' }[k] || k}" cho ca nghỉ hẳn của ${nhMa(x).code} – ${x.name} ngày ${dmN(String(x.date))}.</div>`); }
        catch (e) { nb.closest('.nut')?.querySelectorAll('button').forEach((b) => { b.disabled = false; }); baoK(html`<div class="alert error" id="bln-nh-loi">Chưa lưu được cách tính tiền ca nghỉ hẳn: ${e.message}</div>`); } };
      // nút chọn / Hoàn tác của một dòng — dùng chung thẻ Theo ngày và thẻ Theo loại việc (khoá chọn đã chứa ngày của dòng nên bấm ở thẻ nào cũng lưu như nhau). ve2 = vẽ lại thẻ đang xem
      const bamChon = async (bc, ve2) => { const link = bc.dataset.link;
        if (link === 'bu') return;   // Bù vào web / Bỏ bù: hàm sẵn có (data-bu / data-bobu) ở dưới
        if (link === 'ghep') { const g = $('#bln-ghepd'); if (g) { g.open = true; $('#bln-ghepw')?.scrollIntoView({ block: 'start' }); } else $('#bln-ghep, #blo-ghep-het')?.scrollIntoView({ block: 'start' }); return; }   // thẻ Theo loại việc, nhóm Ghép: khung ghép nằm trong nhóm
        if (link === 'tm') { location.hash = '#/quan-ly/duyet-buoi?xem=tien'; return; }
        const k = bc.dataset.chon || bc.dataset.hoan, bat = !!bc.dataset.chon; if (!k || chan()) return;
        if (bat && k.startsWith('blt:')) { const e = k.split(':')[1], trong = [...duyet].filter((x) => x.startsWith(`blt:${e}:`)).length, khac = (await docThuKhac())[e] || 0;   // mỗi người tối đa 2 ca thử việc (kể cả tháng liền kề)
          if (trong + khac >= THU_TOI_DA) { ve2(); baoK(html`<div class="alert error" id="bln-tv-het">Nhân viên này đã tích thử việc đủ ${trong + khac} ca${khac ? ` (${khac} ca ở tháng liền kề)` : ''} — mỗi người chỉ được ${THU_TOI_DA} ca. Muốn đổi ngày thì bấm Hoàn tác ở ca đã tích trước.</div>`); return; } }
        bc.disabled = true;
        try { const lai = await ghiKhoa(k, bat); baoK(''); if (lai) { const y = scrollY; tinh(); ve(); scrollTo(0, y); } else ve2(); }
        catch (e) { bc.disabled = false; baoK(html`<div class="alert error" id="bln-d-loi">Chưa ${bat ? 'lưu cách xử lý' : 'hoàn tác'} được: ${e.message}</div>`); } };
      // Chốt ngày (rà soát cuối I5): tải lại số liệu ngay trước khi chốt — gói chốt khác cái anh đang nhìn (người khác vừa sửa, file HRM mới) thì không chốt ngày đó
      const napThangLai = async () => {
        const [D2, X2, K2, F2, H2, W2, BU2, T2, NH2] = await Promise.all([rpc('app_bang_cong', { p_month: month }), rpc('app_bc_hrm', { p_month: month }), rpc('app_bc_hrm_khoan', { p_month: month }), nhoDoc(month),
          rpc('app_hrm_so_thang', { p_month: month }), rpc('app_bc_luong_ngay', { p_month: month }), rpc('app_bc_hrm_bu_ds', { p_month: month }).catch(() => BU), rpc('app_bln_thang', { p_month: month }),
          rpc('app_cv_nghi_han_ds', { p_from: `${month}-01`, p_to: ds[ds.length - 1] }).then(nhDs).catch((e) => (nhCu(e) ? [] : null))]);
        // không đọc lại được file HRM (nhoDoc lỗi trả null): không chốt / không gửi máy theo file có thể đã cũ — người gọi báo "chưa tải lại được…" (chọn tiền nghỉ hẳn:
        //   bỏ qua như lỗi tải khác). Báo TRƯỚC khi thay số của trang (rà soát lần 10): lần 9 báo sau khi đã thay hết → trang vẫn vẽ số cũ mà bên trong là số mới,
        //   lần bấm Chốt ngày sau lấy "số trước khi tải lại" từ số mới chưa vẽ → không bắt được "Số liệu ngày … vừa đổi", chốt luôn số anh chưa thấy
        if (!F2) throw Error('chưa đọc lại được file HRM');
        if (NH2) { NH = NH2; loiNH = ''; }
        D = D2; X = X2; if (Array.isArray(K2)) KTs = K2; W = W2 || []; loiW = ''; BU = BU2; HS = H2; loiHS = ''; apDungGhep(W, D, G);
        // nk_thang (nhật ký máy: tinh_khop — lần Tính lại cuối mà sau đó lấy file khớp) chỉ thay cùng file vừa đọc lại (rà soát lần 9): giữ file cũ mà nhận nhật ký mới
        //   thì trang tưởng file cũ còn đúng tới lần lấy mới (việc máy lỗi thành "không phải làm gì" sai)
        if (F2?.luong?.data) { L = F2.luong.data; meta = F2.luong; if (BT && T2?.nk_thang) BT = { ...BT, nk_thang: T2.nk_thang }; }
        duyet.clear(); for (const k of X?.xong || []) if (/^bl[ntcdhv]:/.test(String(k))) duyet.add(k);
        XONG = new Set((X?.xong || []).map(String)); for (const x of T2?.ngay || []) MUC.set(x.d, x);
        tinh(); };
      const goiCua = (d, doc) => goiChot({ d, rows: rowsOf(d), ctx: ctxNgay(d), doc });
      // trả { xong: [ngày đã chốt], doi: ngày số vừa đổi (dừng ở đó) | null, loi: chữ lỗi | '' }
      const chotCac = async (cac) => {
        const doc = new Map(); for (const d of cac) doc.set(d, await rpc('app_bln_ngay_doc', { p_ngay: d }));
        const cu = new Map(cac.map((d) => [d, JSON.stringify(goiCua(d, doc.get(d)))]));
        await napThangLai();
        const xong = [];
        for (const d of cac) { const g = goiCua(d, doc.get(d)); if (JSON.stringify(g) !== cu.get(d)) return { xong, doi: d, loi: '' };
          try { MUC.set(d, await rpc('app_bln_ngay_chot', g)); DOC.delete(d); DOCN.delete(d); xong.push(d); } catch (e) { return { xong, doi: null, loi: `${dmN(d)}: ${e.message}` }; } }
        return { xong, doi: null, loi: '' }; };
      const baoDoi = (d) => html`<div class="alert warn" id="bln-chot-doi">Số liệu ngày ${dmN(d)} vừa đổi (có người sửa, hoặc file HRM mới) — em đã tải lại và chưa chốt ngày này. Anh xem lại rồi bấm Chốt ngày lần nữa.</div>`;
      $('#bln').addEventListener('click', async (ev) => {   // thẻ Theo ngày: chọn ngày, lọc, mở / gập cơ sở, nút chọn / Hoàn tác, Chốt ngày, Mở lại ngày, mở chi tiết dòng
        const t = ev.target; if (xem !== 'ngay' || !t.closest('#bln-viecw, #bln-daiw, #bln-ngayw')) return;
        const o = t.closest('.bln-dai [data-d]'); if (o) { doi(o.dataset.d); return; }
        if (t.closest('#bln-truoc')) { doi(ds[ds.indexOf(ngay) - 1]); return; }
        if (t.closest('#bln-sau')) { doi(ds[ds.indexOf(ngay) + 1]); return; }
        if (t.closest('#bln-hienkhop')) { hienKhop = !hienKhop; veNgay(); return; }
        if (t.closest('#bln-loc-tat, #bln-loc-can')) { loc = t.closest('#bln-loc-can') ? 'can' : 'tat'; veNgay(); return; }
        const mc = t.closest('[data-mocs], [data-gapcs]'); if (mc) { if (mc.dataset.mocs) moCs.add(mc.dataset.mocs); else moCs.delete(mc.dataset.gapcs); veNgay(); return; }
        if (t.closest('#bln-chot, #bln-chot-het, #bln-kiem, #bln-suasom, #bln-mo, button[data-mongay], button[data-sualai], button[data-tusua], button[data-tusuabo], button[data-thulai], button[data-modong], button[data-thulaisom]') && chan()) return;   // đang gửi máy
        const nb = t.closest('button[data-nhchon], button[data-nhdoi], button[data-nhhuy]'); if (nb) { await bamNh(nb, veNgay); return; }
        const bc = t.closest('button[data-chon], button[data-hoan]');
        if (bc) { await bamChon(bc, veNgay); return; }
        const bch = t.closest('#bln-chot'); if (bch) { if (bch.disabled) return; const tg = TT.find((x) => x.d === ngay), dd = ngay, dc = DOC.get(dd);
          // số việc máy theo sổ máy của ngày (lần 5: trước đếm cả việc máy đã nhận sớm / đã làm / đã lỗi) + việc lỗi máy không tự làm lại
          const M = mayDem({ d: dd, rows: rowsOf(dd), ctx: ctxNgay(dd), doc: dc && !dc.loi ? dc : null, nCu: tg?.n.may || 0 });
          if (!window.confirm(`Chốt ngày ${dmN(dd)}?\n\nChốt rồi thì nghỉ, làm hộ, x2, giờ và cách xử lý của ngày này khoá lại (muốn sửa: Chủ bấm Mở lại ngày). Máy làm ${M.may} việc đã tích trên HRM ở lượt kế tiếp.${M.loi
            ? `\n\nCòn ${M.loi} việc máy lỗi — máy không tự làm lại, Chốt ngày để nguyên (cách làm ghi ở mục "Việc máy lỗi", ngay trên nút Chốt ngày).` : ''}`)) return;
          bch.disabled = true;
          try { const k = await chotCac([dd]), y = scrollY; ve(); scrollTo(0, y);
            if (k.loi) throw new Error(k.loi.replace(/^[^:]*: /, ''));
            baoK(k.doi ? baoDoi(dd) : html`<div class="alert ok" id="bln-chot-ok">Đã chốt ngày ${dmN(dd)}.</div>`); docNgay(dd); }
          catch (e) { const b2 = $('#bln-chot'); if (b2) b2.disabled = false; baoK(html`<div class="alert error" id="bln-chot-loi">Chưa chốt được ngày ${dmN(dd)}: ${e.message}</div>`); }
          return; }
        const bh = t.closest('#bln-chot-het'); if (bh) { const cac = TT.filter((x) => x.trang === 'san_sang').map((x) => x.d); if (!cac.length) return;
          if (!window.confirm(`Chốt ${cac.length} ngày sẵn sàng (${cac.map(dmN).join(', ')})?\n\nMỗi ngày chốt một lần; gặp ngày lỗi thì dừng.`)) return;
          bh.disabled = true; let k = { xong: [], doi: null, loi: '' }, taiLoi = '';
          // tải lại số liệu trước khi chốt lỗi (rà soát lần 10 — trước ghép vào "Dừng ở ngày …": "Dừng ở ngày chưa tải lại được số liệu — …"): chưa chốt ngày nào
          try { k = await chotCac(cac); } catch (e) { taiLoi = e.message || String(e); }
          const { xong, doi: dd, loi } = k, y = scrollY; ve(); scrollTo(0, y);
          baoK(html`<div class="alert ${loi || taiLoi ? 'error' : dd ? 'warn' : 'ok'}" id="bln-chot-het-kq">${taiLoi ? `Chưa chốt được ngày nào: chưa tải lại được số liệu (${taiLoi}) — anh thử lại sau ít phút.`
            : xong.length ? `Đã chốt ${xong.length} ngày: ${xong.map(dmN).join(', ')}.` : 'Chưa chốt được ngày nào.'}${loi ? ` Dừng ở ngày ${loi}` : ''}${dd ? ` Dừng ở ngày ${dmN(dd)}: số liệu vừa đổi (có người sửa, hoặc file HRM mới) — em đã tải lại, anh xem lại rồi bấm lần nữa.` : ''}</div>`);
          docNgay(ngay); return; }
        // ---- ngày đã chốt (phần việc 8): Kiểm tra · Cho máy sửa lại theo số đã chốt (Chủ) · Anh tự sửa trên HRM / Hoàn tác · Thử lại việc lỗi (Chủ) · Lịch sử HRM ca này
        const bk = t.closest('#bln-kiem'); if (bk) { if (bk.disabled) return; const dd = ngay; bk.disabled = true;
          try { MUC.set(dd, await rpc('app_bln_kiem_yc', { p_ngay: dd })); baoK(''); veNgay(); }
          catch (e) { bk.disabled = false; baoK(html`<div class="alert error" id="bln-kiem-loi">Chưa gửi Kiểm tra được: ${e.message}</div>`); }
          return; }
        const bs = t.closest('button[data-sualai]'); if (bs) { const dd = ngay, dg = bs.dataset.sualai;
          const v = sauTinh({ d: dd, rows: rowsOf(dd), ctx: ctxNgay(dd), doc: DOC.get(dd), coFile: !!L?.coTien })?.sua.get(dg) || []; if (!v.length) return;
          if (!window.confirm(`Cho máy sửa lại dòng này theo số đã chốt?\n\nMáy ${v.map((y) => tenViec(y, true)).join(' + ')} trên HRM ở lượt máy kế tiếp (15 phút một lần). Việc cũ máy đã làm ghi "làm lại" trong sổ.`)) return;
          bs.disabled = true;
          try { await napLai(dd, await rpc('app_bln_viec', { p_ngay: dd, p_moi: v, p_xoa: [], p_lai: null })); baoK(html`<div class="alert ok" id="bln-sualai-ok">Đã giao máy sửa lại — máy làm ở lượt kế tiếp.</div>`); }
          catch (e) { bs.disabled = false; baoK(html`<div class="alert error" id="bln-sualai-loi">Chưa giao máy sửa lại được: ${e.message}</div>`); }
          return; }
        const bt = t.closest('button[data-tusua], button[data-tusuabo]'); if (bt) { const dd = ngay, bat = !!bt.dataset.tusua, dg = bt.dataset.tusua || bt.dataset.tusuabo; bt.disabled = true;
          try { await napLai(dd, await rpc('app_bln_dong_tu_sua', { p_ngay: dd, p_dong: dg, p_bat: bat })); baoK(''); }
          catch (e) { bt.disabled = false; baoK(html`<div class="alert error" id="bln-tusua-loi">Chưa ${bat ? 'nhận tự sửa' : 'hoàn tác'} được: ${e.message}</div>`); }
          return; }
        const bl = t.closest('button[data-thulai]'); if (bl) { const dd = ngay; bl.disabled = true;
          try { await napLai(dd, await rpc('app_bln_viec', { p_ngay: dd, p_moi: [], p_xoa: [], p_lai: [Number(bl.dataset.thulai)] })); baoK(html`<div class="alert ok" id="bln-thulai-ok">Đã cho máy thử lại — máy làm ở lượt kế tiếp.</div>`); }
          catch (e) { bl.disabled = false; baoK(html`<div class="alert error" id="bln-thulai-loi">Chưa thử lại được: ${e.message}</div>`); }
          return; }
        // ---- "Sửa các dòng đã chọn" (anh Tiến chốt 28/12/2026 — tệp 363, VÙNG KHOÁ 2): Chủ cho máy sửa HRM trước khi Chốt ngày; Mở lại dòng; Thử lại việc lỗi
        // rà soát 31/12 lần 3: luôn đọc lại sổ máy của ngày trước khi mở hộp (sổ cũ / đọc lỗi → dòng có việc cũ cùng khoá khác số bị mời nhầm, máy làm số cũ);
        //      đọc không được thì không mở hộp. Lúc bấm Cho máy sửa: tải lại số liệu + sổ, tính lại; khác lúc mở hộp thì không gửi (như Chốt ngày và hộp Cho máy sửa cả loạt).
        const bss = t.closest('#bln-suasom'); if (bss) { if (bss.disabled) return; const dd = ngay; bss.disabled = true;
          let dc; try { dc = await rpc('app_bln_ngay_doc', { p_ngay: dd }); DOC.set(dd, dc); }
          catch (e) { bss.disabled = false; baoK(html`<div class="alert error" id="bln-som-doc-loi">Chưa đọc được sổ máy của ngày ${dmN(dd)} — chưa mở được hộp: ${e.message}</div>`); return; }
          bss.disabled = false;
          const ds2 = goiSuaSom({ d: dd, rows: rowsOf(dd), ctx: ctxNgay(dd), doc: dc }); veNgay(); if (!ds2.length || ngay !== dd || !song) return;   // !song: trang đã vẽ lại lúc đang đọc sổ → không mở hộp
          const d = hop(html`<form class="stack" id="bln-som-f" style="gap:10px"><h3 style="margin:0">Sửa các dòng đã chọn · ngày ${dmN(dd)}</h3>
            <div class="st-meta">Bỏ tích dòng anh chưa chắc. Máy sửa HRM cho các dòng còn tích ở lượt máy kế tiếp (15 phút một lần); dòng đó khoá lại, muốn đổi thì bấm Mở lại dòng.</div>
            <div class="stack" style="gap:6px;max-height:50vh;overflow:auto">${ds2.map((x, i) => html`<label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="dg" value="${i}" checked>
              <span><strong>${x.r.code} – ${x.r.name}</strong> · ${x.r.cs}${x.r.ca ? ` · Ca ${x.r.ca}` : ''}<br><span class="st-meta">${x.chu || `${x.viec.length} việc máy`}</span></span></label>`)}</div>
            <div class="red" data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button type="submit" class="btn sm">Cho máy sửa</button></div></form>`);
          let dang = false; const huy = d.querySelector('[data-x]');
          huy?.addEventListener('click', () => { if (!dang) d.close(); });
          d.addEventListener('cancel', (e3) => { if (dang) e3.preventDefault(); });   // đang gửi: Esc không đóng hộp
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); if (dang || chan()) return; const s = e2.target.querySelector('[type=submit]');
            const chon = [...e2.target.querySelectorAll('input[name=dg]:checked')].map((c) => ds2[Number(c.value)]);
            if (!chon.length) { d.querySelector('[data-err]').textContent = 'Chưa tích dòng nào.'; return; }
            dang = true; mayDang = true; d.dataset.dang = '1'; s.disabled = true; if (huy) huy.disabled = true;
            // xong lượt gửi (mọi lối ra sau napThangLai: lỗi, số đổi, gửi xong): vẽ lại THẺ ĐANG XEM ngay lúc hết chặn (lần 12 — anh có thể đã đóng hộp, sang thẻ khác)
            const xong = () => { dang = false; mayDang = false; delete d.dataset.dang; s.disabled = false; if (huy) huy.disabled = false; veHien(); };
            // lỗi: vào hộp khi trang còn mở và hộp còn mở; trang đã vẽ lại giữa chừng → đóng hộp, báo ở trang mới (baoSau — rà soát lần 4)
            const loi = (t2) => { if (song && d.isConnected && d.open) d.querySelector('[data-err]').textContent = t2;
              else baoSau(html`<div class="alert error" id="bln-som-loi">${t2}</div>`, `Sửa các dòng đã chọn · ngày ${dmN(dd)}: ${t2}`, 'error', d); };
            let moi;
            try { await napThangLai(); const dc2 = await rpc('app_bln_ngay_doc', { p_ngay: dd }); DOC.set(dd, dc2);
              const ma = new Set(chon.map((x) => x.dong)); moi = goiSuaSom({ d: dd, rows: rowsOf(dd), ctx: ctxNgay(dd), doc: dc2 }).filter((y) => ma.has(y.dong)); }
            // lỗi sau khi napThangLai đã thay số (đọc sổ / gửi máy lỗi — rà soát lần 11): vẽ lại theo số mới, kẻo trang vẽ số cũ mà bên trong là số mới → lần bấm
            //   Chốt ngày sau lấy "số trước khi tải lại" từ số mới chưa vẽ, không bắt được "Số liệu ngày … vừa đổi", chốt luôn số anh chưa thấy. Lần 12: vẽ THẺ ĐANG XEM
            //   (anh có thể đã đóng hộp, sang thẻ khác) — veHien; ở mọi lối ra sau napThangLai (lỗi, số đổi, gửi xong)
            catch (x) { xong(); loi(`Chưa tải lại được số liệu — chưa gửi: ${x.message}`); return; }
            // hộp chỉ đóng khi trang còn mở — trang đã vẽ lại / anh đã sang trang khác thì baoSau đóng hộp hoặc ghi kết quả vào hộp (lần 5)
            if (moi.length !== chon.length || soSanh(moi) !== soSanh(chon)) { xong(); if (song && d.isConnected) d.close();
              const c2 = `Số liệu ngày ${dmN(dd)} vừa đổi (có người sửa, hoặc file HRM mới) — em đã tải lại và chưa gửi máy. Anh xem lại rồi bấm Sửa các dòng đã chọn lần nữa.`;
              baoSau(html`<div class="alert warn" id="bln-som-doi">${c2}</div>`, c2, 'warn', d); return; }
            try { const r = await rpc('app_bln_sua_som', { p_ngay: dd, p_moi: moi.flatMap((x) => x.viec), p_khoa: moi.map((x) => ({ dong: x.dong, ks: x.khoa })), p_lai: null });
              if (r) MUC.set(dd, r); xong(); if (song) { if (d.isConnected) d.close(); await napLai(dd, null); }   // xong() vẽ ngay số vừa tải (lúc chờ đọc sổ mới, Chốt ngày đã bấm được — lần 12)
              const c2 = `Đã giao máy sửa ${moi.length} dòng của ngày ${dmN(dd)} — máy làm ở lượt kế tiếp.`; baoSau(html`<div class="alert ok" id="bln-som-ok">${c2}</div>`, c2, 'ok', d); }
            catch (x) { xong(); loi(x.message); } });
          return; }
        const bmd = t.closest('button[data-modong]'); if (bmd) { const dd = ngay;
          if (!window.confirm('Mở lại dòng này?\n\nViệc máy chưa làm sẽ huỷ. Việc máy đã làm trên HRM giữ nguyên — nếu anh đổi ý thì tự sửa lại trên HRM.')) return;
          bmd.disabled = true;
          try { await napLai(dd, await rpc('app_bln_dong_mo', { p_ngay: dd, p_dong: bmd.dataset.modong })); baoK(html`<div class="alert ok" id="bln-modong-ok">Đã mở lại dòng.</div>`); }
          catch (e) { bmd.disabled = false; baoK(html`<div class="alert error" id="bln-modong-loi">Chưa mở lại dòng được: ${e.message}</div>`); }
          return; }
        const bts = t.closest('button[data-thulaisom]'); if (bts) { const dd = ngay; bts.disabled = true;
          try { await napLai(dd, await rpc('app_bln_sua_som', { p_ngay: dd, p_moi: [], p_khoa: [], p_lai: [Number(bts.dataset.thulaisom)] })); baoK(html`<div class="alert ok" id="bln-thulaisom-ok">Đã cho máy thử lại — máy làm ở lượt kế tiếp.</div>`); }
          catch (e) { bts.disabled = false; baoK(html`<div class="alert error" id="bln-thulaisom-loi">Chưa thử lại được: ${e.message}</div>`); }
          return; }
        const bd = t.closest('button[data-lsdong]'); if (bd) { const k = bd.dataset.lsdong; if (moLs.has(k)) moLs.delete(k); else moLs.add(k); veNgay(); return; }
        if (t.closest('#bln-mo, button[data-mongay]')) { const dd = ngay, d = hop(html`<form class="stack" id="bln-mongay-f" style="gap:10px"><h3 style="margin:0">Mở lại ngày ${dmN(dd)}</h3>
            <div class="st-meta">Mở lại thì sửa được nghỉ, làm hộ, x2, giờ và cách xử lý của ngày này; sửa xong bấm Chốt ngày lại. Lý do ghi vào lịch sử của ngày.</div>
            <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div class="red" data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button type="submit" class="btn sm">Mở lại ngày</button></div></form>`);
          const huyM = d.querySelector('[data-x]'); huyM.addEventListener('click', () => { if (d.dataset.dang !== '1') d.close(); });   // đang gửi: Huỷ / Esc không đóng hộp (rà soát lần 6)
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); if (d.dataset.dang === '1') return; const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]');
            if (!w) { d.querySelector('[data-err]').textContent = 'Ghi lý do mở lại.'; return; } s.disabled = true; huyM.disabled = true; d.dataset.dang = '1';
            try { MUC.set(dd, await rpc('app_bln_ngay_mo', { p_ngay: dd, p_ly_do: w })); DOC.delete(dd); DOCN.delete(dd); delete d.dataset.dang;
              baoSau(html`<div class="alert ok" id="bln-mo-ok">Đã mở lại ngày ${dmN(dd)}.</div>`, `Đã mở lại ngày ${dmN(dd)}.`, 'ok', d); veNgay();   // baoSau đóng hộp (lần 5)
              if (song) docNgay(dd); }   // sổ máy còn việc của lần chốt trước: đọc lại để thanh Sửa các dòng đã chọn biết dòng nào để Chốt ngày (rà soát 31/12 lần 3)
            catch (x) { s.disabled = false; huyM.disabled = false; delete d.dataset.dang;
              if (song && d.isConnected && d.open) d.querySelector('[data-err]').textContent = x.message; else baoSau(html`<div class="alert error" id="bln-mo-loi">Chưa mở lại được ngày ${dmN(dd)}: ${x.message}</div>`, `Mở lại ngày ${dmN(dd)}: ${x.message}`, 'error', d); } });
          return; }
        const tr = t.closest('tr.bln-dong'); if (tr && !t.closest('button, input, label, a, select')) { moDong = moDong === tr.dataset.dong ? null : tr.dataset.dong; veNgay(); } });
      $('#bln').addEventListener('change', async (ev) => {   // ô tích tím một việc máy: bỏ tích = khoá blb: (máy không làm việc đó khi chốt), tích lại = tắt khoá
        const c = ev.target.closest?.('input[data-tich]'); if (!c || xem !== 'ngay') return; const bo = !c.checked;
        if (chan()) { c.checked = bo; return; }   // đang gửi máy: ô tích về như cũ (bo = trạng thái trước khi bấm)
        c.disabled = true;
        try { await ghiKhoa(khoaBoTich(ngay, c.dataset.tich), bo); baoK(''); veNgay(); }
        catch (e) { c.checked = bo; c.disabled = false; baoK(html`<div class="alert error" id="bln-tich-loi">Chưa lưu được dấu tích: ${e.message}</div>`); } });
      // ---- thẻ Theo loại việc (anh Tiến chốt 30/12/2026): nút nhóm · phần của Nghỉ & x2 · ô Nhân viên / Bỏ lọc · nút chọn / Hoàn tác (bamChon — như trang ngày) ·
      //      hộp "Cho máy sửa cả loạt" (chỉ Chủ; nhóm Ca thiếu trên HRM · Nghỉ & x2 · Phạt & phiếu)
      // Hộp: dòng của "Sửa các dòng đã chọn" (goiSuaSom, tệp 363 — VÙNG KHOÁ 2, chỉ gọi máy chủ) các ngày Cần xử lý / Sẵn sàng chốt, KHÔNG tích sẵn (anh tích từng dòng).
      // Gửi: tải lại số liệu + sổ máy các ngày đã tích; ngày nào số khác lúc mở hộp thì dừng ở đó; gửi lần lượt từng ngày (app_bln_sua_som), lỗi thì dừng; báo đã gửi những ngày nào.
      const hopMay = async (bm) => { const k = loaiK, ai = loaiAi;
        if (chan()) return;   // đang gửi máy lượt trước
        bm.disabled = true;
        try { await docLoai(); } finally { bm.disabled = false; }
        if (!song) return;   // trang đã vẽ lại / rời trang lúc đang đọc sổ máy: không mở hộp (rà soát lần 4)
        veLoai(); const H = hopLoai(QL, k, { ai });   // veLoai = tính lại + vẽ lại danh sách theo sổ máy vừa đọc (dòng máy đã nhận việc hiện khoá)
        if (!H.n) { veLoai(); bao(html`<div class="alert warn" id="blo-hop-trong">Không còn dòng nào máy sửa được ngay ở nhóm này — anh xem lại danh sách.</div>`); return; }
        const d = hop(hopHtml(H, { k })), f = d.querySelector('#blo-hop-f'), gui = d.querySelector('#blo-gui'), huy = d.querySelector('[data-x]'), loi = d.querySelector('#blo-hop-loi');
        // chữ lỗi: vào hộp khi hộp còn mở; hộp đã đóng (bấm Esc hai lần) thì báo ở đầu trang
        const ghiLoi = (t) => { if (d.isConnected && d.open) loi.textContent = t; else if (t) bao(html`<div class="alert error" id="blo-gui-loi">${t}</div>`); };
        const daTich = () => [...f.querySelectorAll('input[name=blo-dg]:checked')].map((c) => { const [i, j] = c.value.split('|').map(Number); return { d: H.ngay[i].d, ...H.ngay[i].ds[j] }; });
        let dang = false;   // đang gửi: nút Gửi giữ mờ dù anh tích / bỏ tích thêm (không gửi hai lần — rà soát 31/12)
        const dem = () => { const c = daTich(), qt = quaTai(c);
          d.querySelector('#blo-hop-dem').textContent = `Đã tích ${c.length} / ${H.n} dòng · ${new Set(c.map((x) => x.d)).size} ngày`; gui.textContent = `Gửi máy (${c.length})`;
          gui.disabled = dang || !c.length || qt.length > 0;
          ghiLoi(qt.length ? `Ngày ${qt.map(dmN).join(', ')}: quá ${MAY_TOI_DA} việc máy một lần gửi — anh bỏ bớt dòng của ngày đó, gửi phần còn lại lần sau.` : ''); };
        f.addEventListener('change', dem);
        huy.addEventListener('click', () => { if (!dang) d.close(); });
        d.addEventListener('cancel', (e3) => { if (dang) e3.preventDefault(); });   // đang gửi: Esc không đóng hộp
        // xong lượt gửi (lỗi tải lại / số đổi / gửi xong / lỗi gửi): vẽ lại THẺ ĐANG XEM ngay lúc hết chặn (lần 12 — anh có thể đã đóng hộp, sang thẻ khác)
        const xongGui = () => { dang = false; mayDang = false; delete d.dataset.dang; huy.disabled = false; veHien(); };
        f.addEventListener('submit', async (e2) => { e2.preventDefault(); if (dang || mayDang) return; const c = daTich(); if (!c.length || quaTai(c).length) return;
          dang = true; mayDang = true; d.dataset.dang = '1'; gui.disabled = true; huy.disabled = true; ghiLoi('');
          const theo = new Map(); for (const x of c) { if (!theo.has(x.d)) theo.set(x.d, []); theo.get(x.d).push(x); }
          const cac = [...theo.keys()].sort(), dau = new Map(cac.map((dd) => [dd, soSanh(theo.get(dd))]));
          try { await napThangLai(); await Promise.all(cac.map(async (dd) => { DOC.set(dd, await rpc('app_bln_ngay_doc', { p_ngay: dd })); })); }
          catch (x) { xongGui(); const t2 = `Chưa tải lại được số liệu — chưa gửi ngày nào: ${x.message}`;
            if (!song) { baoSau('', `Cho máy sửa cả loạt: ${t2}`, 'error', d); return; }   // trang đã vẽ lại giữa chừng: đóng hộp cũ, báo ở trang mới (rà soát lần 4)
            // napThangLai đã thay số rồi mới lỗi đọc sổ (rà soát lần 11): xongGui() đã vẽ lại thẻ đang xem theo số mới (lần 12)
            if (d.isConnected && d.open) dem(); ghiLoi(t2); return; }
          TT = trangAll(); loaiTinh(); const H2 = hopLoai(QL, k, { ai }), xong = []; let doi = null, sai = '', nDong = 0;
          for (const dd of cac) { const ma = new Set(theo.get(dd).map((x) => x.dong)), moi = (H2.ngay.find((N) => N.d === dd)?.ds || []).filter((y) => ma.has(y.dong));
            if (moi.length !== ma.size || soSanh(moi) !== dau.get(dd)) { doi = dd; break; }
            try { const r = await rpc('app_bln_sua_som', { p_ngay: dd, p_moi: moi.flatMap((y) => y.viec), p_khoa: moi.map((y) => ({ dong: y.dong, ks: y.khoa })), p_lai: null });
              if (r) MUC.set(dd, r); xong.push(dd); nDong += moi.length;
              try { DOC.set(dd, await rpc('app_bln_ngay_doc', { p_ngay: dd })); } catch (_) { DOC.delete(dd); } }   // chưa đọc được sổ mới: lần sau đọc lại, hộp để xám ngày này
            catch (x) { sai = `${dmN(dd)}: ${x.message}`; break; } }
          xongGui();   // hộp chỉ đóng khi trang còn mở — trang đã vẽ lại: baoSau đóng hộp + vẽ lại trang (đọc sổ mới); đã sang trang khác: kết quả ghi vào hộp (lần 5)
          if (song) { if (d.isConnected) d.close(); try { await docLoai(); } catch (_) { /* ngày đọc lỗi: đầu ngày báo tải lại */ } veHien(); }   // xongGui() đã vẽ ngay; vẽ lại sau khi đọc sổ (lần 12)
          const kind = sai ? 'error' : doi ? 'warn' : 'ok', chu = `${xong.length ? `Đã giao máy sửa ${nDong} dòng của ${xong.length} ngày (${xong.map(dmN).join(', ')}) — máy làm ở lượt kế tiếp (15 phút một lần).` : 'Chưa gửi được ngày nào.'}${sai
            ? ` Dừng ở ngày ${sai}` : ''}${doi ? ` Dừng ở ngày ${dmN(doi)}: số liệu vừa đổi (có người sửa, hoặc file HRM mới) — em đã tải lại, anh xem lại rồi mở hộp lần nữa.` : ''}`;
          baoSau(html`<div class="alert ${kind}" id="blo-gui-kq">${chu}</div>`, `Cho máy sửa cả loạt: ${chu}`, kind, d);
          if (song) $('#blo-gui-kq')?.scrollIntoView({ block: 'nearest' }); }); };
      $('#bln').addEventListener('click', async (ev) => { const t = ev.target; if (xem !== 'loai' || !t.closest('#blo')) return;
        const nl = t.closest('button[data-loai]'); if (nl) { if (nl.disabled) return; loaiK = nl.dataset.loai; loaiSub = loaiK === 'nghi' ? subDau() : 'chon'; diaChi(); veLoai(); return; }
        const ns = t.closest('button[data-sub]'); if (ns) { loaiSub = ns.dataset.sub; diaChi(); veLoai(); return; }
        if (t.closest('#blo-bo')) { loaiAi = null; if (loaiK === 'nghi') loaiSub = subDau(); diaChi(); veLoai(); return; }
        const nb = t.closest('button[data-nhchon], button[data-nhdoi], button[data-nhhuy]'); if (nb) { await bamNh(nb, veLoai); return; }   // ca Nghỉ hẳn (nhóm Nghỉ & x2)
        const bc = t.closest('button[data-chon], button[data-hoan]'); if (bc) { await bamChon(bc, veLoai); return; }
        const bm = t.closest('#blo-may'); if (bm && !bm.disabled && chu && !khoaThang) await hopMay(bm); });
      $('#bln').addEventListener('change', (ev) => { if (ev.target.id !== 'blo-ai' || xem !== 'loai') return; loaiAi = ev.target.value || null;
        if (loaiK === 'nghi') loaiSub = subDau();   // Nghỉ & x2: phần "Anh phải chọn" của người này trống mà máy còn việc → mở thẳng phần máy làm (rà soát 31/12)
        diaChi(); veLoai(); });
      const vePt = () => { const k = $('#bln-ptk'); if (k) k.innerHTML = str(ptHtml()); };
      $('#bln').addEventListener('input', (ev) => {
        if (ev.target.id === 'bln-pt-q') { const c = ev.target.selectionStart; Lp.q = ev.target.value; vePt(); const q = $('#bln-pt-q'); q.focus(); q.setSelectionRange(c, c); } });
      $('#bln').addEventListener('click', async (ev) => {   // chuyển kiểu xem (Theo ngày · Theo nhân viên · Theo loại việc · Cuối tháng), file phiếu dự phòng, bấm ngày → trang ngày
        const t = ev.target;
        const bx = t.closest('#bln-xem-ngay, #bln-xem-nv, #bln-xem-loai, #bln-xem-cuoi');
        if (bx) { xem = bx.id.slice('bln-xem-'.length); ve(); diaChi(); if (xem === 'ngay') docNgay(ngay); if (xem === 'nv') docNv(); if (xem === 'loai') docLoai().then((co) => { if (co) veLoai(); }); return; }
        if (t.closest('#bln-pt-bo')) { ev.preventDefault(); for (const k of Object.keys(Lp)) delete Lp[k]; vePt(); return; }
        const th = t.closest('#bln-pt-tichhet, #bln-pt-bohet');
        if (th) { const v = th.id === 'bln-pt-tichhet', ks = [...document.querySelectorAll('#bln-pt tr[data-pt-k]:not(.l) input[data-dy]')].filter((c) => c.checked !== v).map((c) => c.dataset.dy), o = $('#bln-pt-kq');
          if (!ks.length) return; document.querySelectorAll('#bln-ptk button').forEach((b) => { b.disabled = true; }); let xong = 0, loi = '';
          const chay = async () => { while (ks.length) { const k = ks.shift(); try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: k, p_xong: v }); if (v) XONG.add(k); else XONG.delete(k); xong += 1; if (o) o.textContent = `Đang lưu ${xong}…`; } catch (e) { loi = e.message || String(e); } } };
          await Promise.all([1, 2, 3, 4, 5, 6].map(chay));
          const y = scrollY; tinh(); ve(); scrollTo(0, y);
          const kq = song ? $('#bln-pt-kq') : null; if (kq) kq.innerHTML = str(loi ? html`<span class="red" id="bln-pt-loi">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu, còn phiếu chưa lưu được: ${loi}</span>` : html`<span class="grn" id="bln-pt-ok">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu.</span>`);
          else if (!song) baoK(html`<div class="alert ${loi ? 'error' : 'ok'}">Đã ${v ? 'tích' : 'bỏ tích'} ${xong} phiếu${loi ? `, còn phiếu chưa lưu được: ${loi}` : '.'}</div>`);
          return; }
        const den = t.closest('a[data-den]'); if (den) { ev.preventDefault(); xem = 'ngay'; ngay = ds.includes(den.dataset.den) ? den.dataset.den : ngay; moDong = null; diaChi(); ve(); docNgay(ngay); $('#bln-ngayw')?.scrollIntoView({ block: 'start' }); return; }
      });
      $('#bln-m').addEventListener('change', (ev) => { if (/^\d{4}-\d\d$/.test(ev.target.value)) location.hash = `#/quan-ly/chot-thang/luong-ngay?thang=${ev.target.value}`; });
      // Phiếu cộng / trừ nhập tay = khoản ngoài ca (tệp 299; R1: không khoá theo ngày, sửa tới Chốt tháng) — thêm / sửa / xoá ở chi tiết dòng của trang ngày (hộp) và ở
      // bước 6 thẻ Cuối tháng (khung ngay dưới bảng). Ô "Đẩy lên HRM luôn" (R6, thay việc tự tích dkt:): tích = giao máy lập phiếu (app_bln_khoan_day, tệp C).
      const veCuoi = () => { const k = $('#bln-cuoiw'); if (!k || xem !== 'cuoi') return; const y = scrollY; k.innerHTML = str(cuoi()); scrollTo(0, y); };
      // ---- nút Kiểm tra (bước 7) + lượt tiện ích lấy số HRM (rà soát lần 6)
      // so lại với file HRM đang lưu: đọc lại file, khoản, sổ máy, mục ngày rồi vẽ lại. Chỉ đọc, không lưu gì → trang đã vẽ lại / rời trang / đổi tháng giữa chừng thì
      //   bỏ, không báo (trước: báo "Đã so lại…" ở trang khác, ở trang tháng khác như thể tháng đó vừa được so). vi = vì sao không lấy số HRM mới: '' (máy không có tiện ích) ·
      //   ban (tiện ích đang bận) · giong (HRM không đổi) · da_chot (tháng đã chốt bảng công) · loi (tiện ích lỗi — ct = chữ lỗi) · loi_gui (gửi lệnh không được — lần 7)
      const kiemDau = (vi, ct) => ({ ban: 'Tiện ích đang bận (máy đang sửa HRM, hoặc đang lấy tháng khác) nên chưa lấy lại số HRM — ', giong: 'Tiện ích đã lấy lại: HRM không đổi so với file đang lưu — ',
        da_chot: 'Tháng đã chốt bảng công nên tiện ích không ghi đè file — ', loi: `Tiện ích chưa lấy được số HRM${ct ? ` (${ct})` : ''} — `,
        loi_gui: 'Chưa nhờ được tiện ích (tiện ích không trả lời) — ' }[vi] || '');
      const soLai = async (vi = '', ct = '') => { let loi = '';
        try { const [F2, K2, H2, T2] = await Promise.all([nhoDoc(month), rpc('app_bc_hrm_khoan', { p_month: month }), rpc('app_hrm_so_thang', { p_month: month }), rpc('app_bln_thang', { p_month: month })]);
          if (!song) return;
          // lần lấy "HRM không đổi" chỉ ghi nhật ký máy (không lưu lại file) — fileLuc cần nhật ký mới nhất (tinh_khop); nhưng chỉ thay cùng file vừa đọc lại (rà soát
          //   lần 9: nhoDoc lỗi trả null → giữ file cũ, không nhận nhật ký mới, báo chưa so lại được)
          if (F2?.luong?.data) { L = F2.luong.data; meta = F2.luong; if (BT && T2?.nk_thang) BT = { ...BT, nk_thang: T2.nk_thang }; } else if (!F2) loi = 'chưa đọc lại được file HRM';
          if (Array.isArray(K2)) KTs = K2; HS = H2; loiHS = ''; for (const x of T2?.ngay || []) MUC.set(x.d, x); }
        catch (e) { loi = e.message || String(e); }
        if (!song) return;
        KIEM = `${kiemDau(vi, ct)}${loi ? `chưa so lại được: ${loi}` : L ? `đã so lại tháng ${ml} với file HRM lấy lúc ${luc(meta?.at) || '?'}` : `chưa có file Báo cáo lương HRM tháng ${ml} nên chưa so được`}${(vi === 'ban' || vi === 'loi_gui') && !loi ? '; lát nữa bấm Kiểm tra lại' : ''}.`;
        KIEM = KIEM.charAt(0).toUpperCase() + KIEM.slice(1);
        const y = scrollY; tinh(); ve(); scrollTo(0, y);
        // so lại lỗi mà đang xem thẻ khác (rà soát lần 10): KIEM chỉ vẽ ở thẻ Cuối tháng (bước 7) — thẻ Theo ngày / Theo loại việc / Theo nhân viên không báo gì, việc máy
        //   lỗi vẫn đỏ, đầu trang ghi lần lấy "HRM không đổi" như đã xong → báo ở khung câu báo đầu trang (ngoài phần vẽ lại)
        if (loi && xem !== 'cuoi') bao(html`<div class="alert warn" id="bln-solai-loi">Chưa so lại được với file HRM (${loi}) — anh tải lại trang rồi xem lại.</div>`);
        else if (!loi) $('#bln-solai-loi')?.remove(); };   // lần so sau được (rà soát lần 11): bỏ câu "chưa so lại được" cũ, giữ câu báo khác ở đầu trang
      // tiện ích vừa lưu số HRM mới của tháng này: vẽ lại cả trang như cũ — khung thêm / sửa khoản (bước 6) đang mở thì hoãn tới khi anh Lưu / Huỷ khoản
      //   (trước: vẽ lại ngay, khung khoản mất cùng chữ đang gõ, trang nhảy lên đầu)
      // hoanSo (rà soát lần 7) = kết quả lượt trang nhờ mà không có số mới (HRM không đổi / tháng đã chốt bảng công / lỗi) đến lúc khung khoản đang mở → khung đóng thì
      //   so lại với file đang lưu (trước: chỉ ghi chữ, đóng khung xong không so lại — bước 7 so mãi với file lúc mở trang dù web đã có file mới hơn)
      let hoanVe = false, hoanSo = null;
      const sauLay = () => { if (!song) return; if (!FORM) { rerender(); return; } hoanVe = true; hoanSo = null;
        KIEM = 'Tiện ích vừa lấy số HRM mới — anh lưu hoặc huỷ khoản đang nhập ở bước 6 rồi trang tự so lại.'; const kq = $('#blc-kiem-kq'); if (kq) kq.textContent = KIEM;
        bao(html`<div class="alert warn" id="bln-hrm-hoan">${KIEM}</div>`); };
      // khung khoản vừa đóng (Lưu / Huỷ / xoá khoản đang sửa): có số HRM mới đang hoãn → vẽ lại cả trang, câu báo của nút chuyển lên đầu trang mới. true = đã vẽ lại
      const veHoan = (h = '') => { if (FORM || !song) return false;
        if (hoanVe) { hoanVe = false; hoanSo = null; const c = chuBao(h); if (c.chu) flash(c.chu, c.kind); rerender(); return true; }
        if (hoanSo) { const k = hoanSo; hoanSo = null; soLai(k.trang, k.loi); }   // so lại ở nền, tự vẽ lại (giữ chỗ cuộn); câu báo của nút vẫn hiện như thường
        return false; };
      // lượt tiện ích chính trang này nhờ xong mà không có số mới (HRM không đổi / tháng đã chốt bảng công / lỗi): so lại với file đang lưu, ghi kết quả ở bước 7
      //   (trước: bước 7 ghi mãi "Đã nhờ tiện ích… lấy xong trang tự so lại"). Khung khoản đang mở: chỉ ghi chữ, không vẽ lại
      const ketLay = (k) => { if (!song) return; if (!FORM) { soLai(k?.trang, k?.loi); return; } if (!hoanVe) hoanSo = { trang: k?.trang, loi: k?.loi };
        KIEM = `${kiemDau(k?.trang, k?.loi)}anh lưu hoặc huỷ khoản đang nhập ở bước 6 rồi trang tự so lại.`; KIEM = KIEM.charAt(0).toUpperCase() + KIEM.slice(1);
        const kq = $('#blc-kiem-kq'); if (kq) kq.textContent = KIEM; };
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
        try { await rpc('app_bln_khoan_day', { p_id: k.id, p_bat: bat, p_viec: bat ? maHrm(nv.code, nv.name, L) : null }); if (bat) XONG.add(`dkt:${k.id}`); else XONG.delete(`dkt:${k.id}`); baoK(''); await napSo(); }
        catch (e) { if (el) { el.disabled = false; if (el.type === 'checkbox') el.checked = !bat; } baoK(html`<div class="alert error" id="blc-day-loi">Chưa ${bat ? 'giao máy lập' : 'bỏ tích'} được: ${e.message}</div>`); } };
      // xoá khoản (trang ngày + Cuối tháng): khoản đã lên HRM thì hỏi anh đã tự xoá phiếu trên HRM chưa (máy không xoá phiếu trên HRM)
      const xoaKhoan = async (k, el, ten) => { const tren = !!oKhoan(khOf(k) || {}).tren, mo = `${ten} ${k.cong ? 'cộng' : 'trừ'} ${vnd(k.tien)}đ (${k.ly_do})`;
        if (!window.confirm(tren ? `${mo} đã có trên HRM — máy không xoá phiếu trên HRM.\n\nAnh đã tự xoá phiếu trên HRM chưa? Xoá rồi thì bấm OK để xoá trên web.` : `Xoá ${mo}?`)) return;
        if (el) el.disabled = true;
        try { await rpc('app_bc_hrm_khoan_del', { p_id: k.id }); XONG.delete(`dkt:${k.id}`); if (FORM?.id === k.id) FORM = null; await ktDoc();
          const h = html`<div class="alert ok" id="bln-kt-ok">Đã xoá ${ten}.</div>`; if (!veHoan(h)) baoK(h); }
        catch (e) { if (el) el.disabled = false; baoK(html`<div class="alert error" id="bln-kt-loi">Chưa xoá được: ${e.message}</div>`); } };
      const ktHop = (k, o) => { const ten = (B.ngay[o.d]?.rows || []).find((r) => r.e === Number(o.e))?.name || '', cong = k ? k.cong : true, day = k ? !!oKhoan(khOf(k) || {}).tich : true;
        const d = hop(html`<form class="stack" id="bln-kt-f" style="gap:10px"><h3 style="margin:0">${k ? 'Sửa phiếu cộng / trừ' : 'Thêm phiếu cộng / trừ'}</h3>
          <div class="st-meta">${ten} · ngày ${o.d.slice(8)}/${o.d.slice(5, 7)} · tính vào lương ${o.cs}</div>
          <div class="toolbar" style="gap:16px"><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="1" ${cong ? 'checked' : ''}> Cộng tiền</label><label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="radio" name="cong" value="0" ${!cong ? 'checked' : ''}> Trừ tiền</label></div>
          <label class="field"><span>Số tiền (đồng)</span><input class="input" name="tien" inputmode="numeric" autocomplete="off" value="${k ? vnd(k.tien) : ''}"></label>
          <label class="field"><span>Nội dung (ghi vào phiếu trên HRM)</span><input class="input" name="ly_do" maxlength="200" autocomplete="off" value="${k?.ly_do || ''}"></label>
          <label style="display:flex;gap:6px;align-items:center;min-height:44px"><input type="checkbox" name="day" ${day ? 'checked' : ''}> Đẩy lên HRM luôn <span class="st-meta">(máy lập phiếu trên HRM ở lượt kế tiếp)</span></label><div data-err></div>
          <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Lưu</button></div></form>`);
        const f = d.querySelector('form'), huy = d.querySelector('[data-x]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
        huy.addEventListener('click', () => { if (d.dataset.dang !== '1') d.close(); });
        d.addEventListener('cancel', (e3) => { if (d.dataset.dang === '1') e3.preventDefault(); });   // đang lưu: Esc không đóng hộp
        f.tien.addEventListener('input', () => { const s = f.tien.value.replace(/\D/g, ''); f.tien.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
        f.addEventListener('submit', async (ev) => { ev.preventDefault(); if (d.dataset.dang === '1') return; const nut = f.querySelector('[type=submit]'), tien = Number(f.tien.value.replace(/\D/g, '')), ld = f.ly_do.value.trim();
          if (!(tien > 0)) { loi('Nhập số tiền.'); return; } if (!ld) { loi('Ghi nội dung.'); return; }
          const day2 = f.day.checked; nut.disabled = true; huy.disabled = true; d.dataset.dang = '1'; let r;
          try { r = await rpc('app_bc_hrm_khoan_save', { p_id: k ? k.id : null, p_emp: Number(o.e), p_ngay: o.d, p_cs: o.cs, p_cong: f.cong.value === '1', p_tien: tien, p_ly_do: ld }); }
          catch (e) { nut.disabled = false; huy.disabled = false; delete d.dataset.dang;
            if (song && d.open) loi(e.message); else baoSau(html`<div class="alert error" id="bln-kt-loi">${e.message}</div>`, `${k ? 'Sửa' : 'Thêm'} phiếu cộng / trừ: ${e.message}`, 'error', d); return; }
          // đã lưu: tải lại khoản / giao máy lập xong mới đóng hộp (lần 5: trước đóng hộp ngay — anh sang trang khác lúc này thì câu báo không hiện ở đâu)
          let canh = ''; try { canh = await sauLuu(r?.id ?? k?.id, o.e, day2, !!k); } catch (x) { canh = `Đã lưu nhưng chưa tải lại được số liệu: ${x.message}`; }
          delete d.dataset.dang; const c2 = `${k ? 'Đã sửa phiếu.' : 'Đã thêm phiếu.'} ${canh || (day2 ? 'Máy lập phiếu trên HRM ở lượt kế tiếp.' : 'Phiếu chỉ nằm trên web (chưa tích Đẩy lên HRM).')}`;
          baoSau(html`<div class="alert ${canh ? 'warn' : 'ok'}" id="bln-kt-ok">${c2}</div>`, c2, canh ? 'warn' : 'ok', d); }); };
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
      // ---- thẻ Theo nhân viên: ô tên (gõ đúng mã / "mã – tên" thì đổi người ngay; Enter / rời ô: thêm cách tìm một phần tên, chỉ một người khớp) · ‹ Người trước ·
      //      Người sau › · Người còn việc kế tiếp › (theo thứ tự danh sách, quay vòng) · bấm ô dải ngày → đánh dấu + cuộn tới ca của ngày đó (ngày ở bảng ca → trang ngày)
      const timNguoi = (s, chiDung) => { const q = gonT(s); if (!q) return null;
        const dung = NV.filter((p) => gonT(tenNguoi(p)) === q || (p.ma && gonM(p.ma) === gonM(s))); if (dung.length === 1) return dung[0]; if (chiDung) return null;
        const co = NV.filter((p) => gonT(`${p.ma} ${p.ten}`).includes(q)); return co.length === 1 ? co[0] : null; };
      $('#bln').addEventListener('input', (ev) => { if (ev.target.id !== 'bnv-q' || xem !== 'nv') return; const p = timNguoi(ev.target.value, true); if (p && p.g !== nvG) chonNguoi(p.g, false); });
      $('#bln').addEventListener('change', (ev) => { if (ev.target.id !== 'bnv-q' || xem !== 'nv') return; const p = timNguoi(ev.target.value, false); if (!p) return;
        if (p.g !== nvG) chonNguoi(p.g, false); ev.target.value = tenNguoi(p); });
      $('#bln').addEventListener('click', (ev) => { if (xem !== 'nv') return; const t = ev.target;
        const b = t.closest('#bnv-truoc, #bnv-sau, #bnv-ke'); if (b) { if (b.disabled || !NV.length) return; const n = NV.length, i = Math.max(0, NV.findIndex((x) => x.g === nvG));
          if (b.id === 'bnv-ke') { for (let j = 1; j <= n; j++) { const x = NV[(i + j) % n]; if (x.viec) { chonNguoi(x.g); return; } } return; }
          chonNguoi(NV[(i + (b.id === 'bnv-sau' ? 1 : n - 1)) % n].g); return; }
        const o = t.closest('#bnv-dai [data-dai]'); if (!o) return; document.querySelectorAll('#bnv-ca tr.sang').forEach((x) => x.classList.remove('sang'));
        const tr = [...document.querySelectorAll(`#bnv-ca tr[data-d="${o.dataset.dai}"]`)]; tr.forEach((x) => x.classList.add('sang')); tr[0]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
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
          const h = html`<div class="alert ${canh ? 'warn' : 'ok'}" id="blc-luu-kq">${sua ? 'Đã sửa khoản.' : 'Đã thêm khoản.'} ${canh || (day ? 'Máy lập phiếu trên HRM ở lượt kế tiếp.' : 'Khoản chỉ nằm trên web (chưa tích Đẩy lên HRM).')}</div>`;
          if (!veHoan(h)) baoK(h); }   // số HRM mới đang hoãn: vẽ lại cả trang, câu báo lên đầu trang mới
        catch (e) { if (nut) nut.disabled = false; if (song) loi(e.message); else baoK(html`<div class="alert error" id="blc-luu-loi">Chưa lưu được khoản: ${e.message}</div>`); } });
      $('#bln').addEventListener('change', (ev) => {
        const kp = ev.target.dataset?.pt; if (kp) { if (ev.target.value) Lp[kp] = ev.target.value; else delete Lp[kp]; vePt(); } });
      // ô "đồng ý lập" ở dòng vàng (dấu dyK, dùng chung với trang cũ) — lưu lên máy chủ rồi vẽ lại
      $('#bln').addEventListener('change', async (ev) => { const c = ev.target.closest('input[data-dy]'); if (!c) return; const v = c.checked; c.disabled = true;
        try { await rpc('app_bc_hrm_xong', { p_month: month, p_k: c.dataset.dy, p_xong: v }); if (v) XONG.add(c.dataset.dy); else XONG.delete(c.dataset.dy); baoK(''); }
        catch (e) { baoK(html`<div class="alert error" id="bln-dy-loi">Chưa lưu được dấu đồng ý lập: ${e.message}</div>`); }
        const y = scrollY; tinh(); ve(); scrollTo(0, y); });
      $('#bln').addEventListener('change', async (ev) => { if (ev.target.id !== 'bln-x-mau') return; const fs = [...(ev.target.files || [])]; if (!fs.length) return;
        try { const m = {}; for (const f of fs) Object.assign(m, docMauHrm(Object.values(await docTrang(f))[0] || [])); mau = m; nMau = fs.length; bao(''); }
        catch (e) { mau = {}; nMau = 0; baoK(html`<div class="alert error" id="bln-mau-loi">${e.message}</div>`); }
        const y = scrollY; tinh(); ve(); scrollTo(0, y); });
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('#blc button'); if (!b) return;   // nút của thẻ Cuối tháng (cả khung dự phòng)
        if ((b.id === 'bln-x-zip' || b.id === 'bln-pt-zip') && FX && L) { b.disabled = true;
          try { const X = await xlsx();
            { await loadScript('lib/jszip-3.10.1/jszip.min.js'); const zip = new window.JSZip(); for (const f of FX.files) zip.file(f.ten, X.write(sach(X, f), { type: 'array', bookType: 'xlsx' }));
              taiVe(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), `Phieu-HRM-${month}.zip`); } }
          catch (e) { baoK(html`<div class="alert error" id="bln-x-loi">${e.message}</div>`); } b.disabled = false; return; }
        if (b.id === 'blc-them') { FORM = { id: null, e: null, nvChu: '', cs: '', d: ngayCuoi(month), cong: true, tien: 0, ly_do: '', day: true, loi: '' }; veCuoi(); $('#blc-nv')?.focus(); return; }
        if (b.id === 'blc-huy') { FORM = null; if (!veHoan()) veCuoi(); return; }
        if (b.dataset.blclai) { await dayKhoan(b.dataset.blclai, true, b); return; }   // Thử lại việc lỗi = giao máy lập lại
        if (b.dataset.blcsua) { const k = KTs.find((x) => String(x.id) === b.dataset.blcsua); if (!k) return; const p = nguoiDs().get(Number(k.e)) || {};
          FORM = { id: k.id, e: Number(k.e), nvChu: `${p.code ?? ''} – ${p.name ?? ''}`, cs: k.cs, d: k.d, cong: !!k.cong, tien: Number(k.tien) || 0, ly_do: k.ly_do || '', day: !!oKhoan(khOf(k) || {}).tich, loi: '' };
          veCuoi(); $('#blc-f')?.scrollIntoView({ block: 'nearest' }); return; }
        if (b.dataset.blcxoa) { const k = KTs.find((x) => String(x.id) === b.dataset.blcxoa); if (k) await xoaKhoan(k, b, 'khoản'); return; }
        // Kiểm tra (bước 7): máy có tiện ích → nhờ tiện ích lấy số HRM ngay (lấy xong trang tự vẽ lại); không có → đọc lại file HRM đang lưu, khoản, sổ máy, mục ngày rồi so lại.
        // Lần 5: trước bấm hộ nút Lấy lại bằng .click() — tiện ích chỉ nhận bấm thật nên không chạy mà trang vẫn báo đã nhờ; nay gọi thẳng (dungHrm.chay, kèm cú bấm thật này)
        if (b.id === 'blc-kiem') { const c = $('#hrm-sync-chay'); let vi = '';
          // rà soát lần 7: nút Lấy lại đang mờ = tiện ích đang chạy một lượt — lượt của đúng tháng này thì nhận lượt đó (lấy xong trang tự so lại), lượt khác thì báo bận
          //   (trước: so lại với file cũ, ghi "Đã so lại…" như máy không có tiện ích)
          if (c && !c.hidden && c.disabled) { if (typeof dungHrm?.nhanLuot === 'function' && dungHrm.nhanLuot()) {
            KIEM = `Tiện ích đang lấy số liệu HRM tháng ${ml} — lấy xong trang tự so lại.`; const kq = $('#blc-kiem-kq'); if (kq) kq.textContent = KIEM; return; }
            vi = 'ban'; }
          else if (c && !c.hidden && typeof dungHrm?.chay === 'function') { b.disabled = true; let kq0 = 'khong';
            try { kq0 = await dungHrm.chay(ev); } catch (_) { /* coi như chưa gửi được */ } b.disabled = false;
            if (kq0 === 'huy' || !song) return;   // anh bấm Huỷ ở câu hỏi · trang đã vẽ lại / rời trang lúc chờ tiện ích: lượt (nếu có) báo ở khung Tự lấy từ HRM
            if (kq0 === 'gui') { KIEM = `Đã nhờ tiện ích lấy lại số liệu HRM tháng ${ml} — lấy xong trang tự so lại.`; const kq = $('#blc-kiem-kq'); if (kq) kq.textContent = KIEM; return; }
            if (kq0 === 'ban' || kq0 === 'loi_gui') vi = kq0; }
          // không nhờ được tiện ích (máy chưa cài, tiện ích không trả lời / đang bận / đang chạy, bấm hộ): so lại với file đang lưu
          b.disabled = true; await soLai(vi); return; }
        // Chốt tháng (bước 8, chỉ Chủ — máy chủ kiểm): bước 7 còn chênh thì nút mờ nhưng vẫn bấm được, hỏi lại kèm những chỗ còn chưa xong
        if (b.id === 'blc-chot') { const con = [];
          // rà soát lần 7: dòng Hằng ngày vào hộp cả khi mọi ngày đã chốt mà còn ngày chưa xong (máy đang sửa / còn dòng chưa khớp HRM / máy lỗi / HRM đổi sau chốt)
          if (BC) { if (!String(BC.dong).startsWith('✓') || BC.ngayCon) con.push(String(BC.dong).replace(/^[•✓] /, '')); for (const x of BC.buoc) if (x.so <= 7 && x.mau !== 'xanh') con.push(`Bước ${x.so}: ${x.chu}`); }
          if (!window.confirm(`Chốt tháng ${ml}?\n\nChốt rồi thì không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt, khoản ngoài ca của tháng này. Cần sửa thì Chủ bấm Mở lại.${con.length ? `\n\nCòn chưa xong:\n- ${con.join('\n- ')}` : ''}`)) return;
          b.disabled = true; try { await rpc('app_luong_khoa', { p_month: month }); baoVe(`Đã chốt tháng ${ml}.`); } catch (e) { b.disabled = false; baoK(html`<div class="alert error" id="bln-chot-loi">${e.message}</div>`); } return; }
        if (b.id === 'bln-chot-mo') { const d = hop(html`<form class="stack" id="bln-mo-f" style="gap:10px"><h2 style="margin:0">Mở lại tháng ${ml}</h2><div>Mở rồi thì sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt, khoản ngoài ca của tháng này. Sửa xong bấm Chốt tháng ở thẻ Cuối tháng.</div>
            <label class="field"><span>Lý do mở lại (bắt buộc)</span><input class="input" name="why" maxlength="500" autocomplete="off"></label><div data-err></div>
            <div class="toolbar" style="justify-content:flex-end"><button type="button" class="btn sm secondary" data-x>Huỷ</button><button class="btn sm" type="submit">Mở lại</button></div></form>`);
          d.querySelector('[data-x]').addEventListener('click', () => { if (d.dataset.dang !== '1') d.close(); });
          d.querySelector('form').addEventListener('submit', async (e2) => { e2.preventDefault(); const w = e2.target.why.value.trim(), s = e2.target.querySelector('[type=submit]'), loi = (t) => { d.querySelector('[data-err]').innerHTML = str(html`<div class="alert error">${t}</div>`); };
            if (!w) { loi('Ghi lý do mở lại.'); return; } s.disabled = true; d.dataset.dang = '1';
            try { await rpc('app_luong_mo', { p_month: month, p_reason: w }); delete d.dataset.dang; baoVe(`Đã mở lại tháng ${ml}. Sửa xong nhớ bấm Chốt tháng ở thẻ Cuối tháng.`, 'ok', d); }
            catch (e) { s.disabled = false; delete d.dataset.dang; if (song && d.isConnected && d.open) loi(e.message); else baoSau(html`<div class="alert error" id="bln-chot-mo-loi">Chưa mở lại được tháng ${ml}: ${e.message}</div>`, `Mở lại tháng ${ml}: ${e.message}`, 'error', d); } }); } });
      // Ghép mã thử việc / Bỏ ghép — lưu rồi tải lại trang (so lại từ đầu)
      $('#bln').addEventListener('change', (ev) => { const c = ev.target.closest?.('select[data-ghepma]'); if (c) GHEP_CHON.set(String(c.dataset.ghepma), c.value); });   // nhớ mã anh chọn
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-ghepok], button[data-ghepbo]'); if (!b || chan()) return;
        try { let ai2 = loaiAi;   // thẻ Theo loại việc đang lọc đúng người vừa ghép / bỏ ghép: lọc theo mã mới (mã HRM / mã thử việc) sau khi tải lại
          if (b.dataset.ghepok) { const ma = (b.closest('tr')?.querySelector(`select[data-ghepma="${b.dataset.ghepok}"]`) || $(`select[data-ghepma="${b.dataset.ghepok}"]`))?.value;   // ô chọn ở cùng dòng với nút
            if (!ma) { bao(html`<div class="alert error" id="bln-ghep-loi">Chọn mã HRM trước khi bấm Ghép.</div>`); return; }
            const cu = canGhep(W, L, G).can.find((x) => Number(x.e) === Number(b.dataset.ghepok)); if (cu && ai2 === nguoiCua(cu)) ai2 = nguoiCua({ code: ma, e: cu.e });
            b.disabled = true; await rpc('app_bc_ma_ghep_luu', { p_emp: Number(b.dataset.ghepok), p_ma: ma }); GHEP_CHON.delete(String(b.dataset.ghepok)); }
          else { if (!window.confirm('Bỏ ghép mã này? Web sẽ so ca của mã thử việc riêng như trước.')) return;
            const g = (G || []).find((x) => Number(x.e) === Number(b.dataset.ghepbo)); if (g && ai2 === nguoiCua({ code: g.ma, e: g.e })) ai2 = nguoiCua({ code: g.code, e: g.e });
            b.disabled = true; await rpc('app_bc_ma_ghep_bo', { p_emp: Number(b.dataset.ghepbo) }); GHEP_CHON.delete(String(b.dataset.ghepbo)); }
          if (xem === 'loai' && ai2 !== loaiAi) { loaiAi = ai2; diaChi(); }
          baoVe(b.dataset.ghepok ? 'Đã ghép mã — web so lại theo mã HRM.' : 'Đã bỏ ghép mã.'); }   // đã sang trang khác: hộp báo kết quả, không vẽ lại trang khác (lần 5)
        catch (e) { b.disabled = false; baoK(html`<div class="alert error" id="bln-ghep-loi">Chưa lưu được: ${e.message}</div>`); } });
      // Bù vào web / Bỏ bù (tệp 303, như trang cũ): dòng "HRM có công, web không ghi đi làm" — xong thì đọc lại ca web rồi so lại
      $('#bln').addEventListener('click', async (ev) => { const b = ev.target.closest('button[data-bu], button[data-bobu]'); if (!b || chan()) return;
        const rs = Object.values(B.ngay).flatMap((n) => n.rows), r = rs.find((x) => (b.dataset.bu ? x.buK === b.dataset.bu : x.daBu === b.dataset.bobu)); if (!r) return;
        const ai = `${r.code} – ${r.name}`, ngayVi = `${r.d.slice(8)}/${r.d.slice(5, 7)}`;
        if (b.dataset.bu && !window.confirm(`Bù ${ai} vào ca ${r.ca} ${r.cs} ngày ${ngayVi}?\n\nWeb ghi người này đi làm ca này: làm thêm, không x2, giờ theo HRM ${r.hrm.vao}–${r.hrm.ra}. Tiền của ca không đổi. Bấm nhầm thì Bỏ bù.`)) return;
        if (b.dataset.bobu && !window.confirm(`Bỏ bù ${ai} ở ca ${r.ca} ${r.cs} ngày ${ngayVi}?\n\nWeb bỏ người này khỏi nhân sự ca đó (như trước khi bù).`)) return;
        b.disabled = true;
        try { if (b.dataset.bu) await rpc('app_bc_hrm_bu', { p_month: month, p_k: r.buK, p_emp: Number(r.e), p_date: r.d, p_cs: r.cs, p_shift: r.ca, p_in: r.hrm.vao, p_out: r.hrm.ra });
          else await rpc('app_bc_hrm_bo_bu', { p_month: month, p_k: r.daBu });
          [W, BU] = await Promise.all([rpc('app_bc_luong_ngay', { p_month: month }), rpc('app_bc_hrm_bu_ds', { p_month: month }).catch(() => BU)]); apDungGhep(W, null, G);   // ca web đọc lại: ghép mã TV → mã HRM như lúc tải trang
          const y = scrollY; tinh(); ve(); scrollTo(0, y); baoK(html`<div class="alert ok" id="bln-bu-ok">${b.dataset.bu ? `Đã bù ${ai} vào ca ${r.ca} ${r.cs} ngày ${ngayVi}.` : `Đã bỏ bù ${ai} ở ca ${r.ca} ${r.cs} ngày ${ngayVi}.`}</div>`); }
        catch (e) { b.disabled = false; baoK(html`<div class="alert error" id="bln-bu-loi">Chưa ${b.dataset.bu ? 'bù' : 'bỏ bù'} được: ${e.message}</div>`); } });
      $('#bln-fl').addEventListener('change', async (ev) => { const f = ev.target.files?.[0]; if (!f) return;
        if (chan()) { ev.target.value = ''; return; }   // đang gửi máy
        bao(html`<div class="st-meta">Đang đọc file…</div>`);   // câu báo sau khi chờ: baoK — trang đã vẽ lại giữa chừng thì báo ở trang mới (lần 5)
        try { const l = docLuongHrm(await docTrang(f));
          if (l.thang.length && !l.thang.includes(month)) { baoK(html`<div class="alert error" id="bln-f-lech">File này là Báo cáo lương tháng ${l.thang.map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml}. Anh xuất lại đúng tháng trên HRM rồi chọn lại.</div>`); return; }
          L = l; meta = { ten: f.name, at: '' }; tinh(); ve();
          try { const r = await nhoGhi(month, 'luong', l, f.name, 1); if (r) { meta = r; tinh(); ve(); }   // dấu giờ file mới → dấu Chốt cũ tự hết
            if (song) $('#bln-file').innerHTML = str(fileHtml()); baoK(html`<div class="alert ok" id="bln-f-luu">Đã đọc file và lưu lên web.</div>`);
            if (r) await kiemSau(); }   // phần việc 8: file lưu xong → so lại các ngày đã chốt (nút "Lấy lại số liệu HRM": tiện ích đã so trước khi báo xong, trang chỉ vẽ lại)
          catch (e) { baoK(html`<div class="alert warn" id="bln-f-kluu">Đã so theo file mới, nhưng chưa lưu được file lên web (${e.message}) — mở lại trang sẽ phải chọn lại.</div>`); }
        } catch (e) { baoK(html`<div class="alert error" id="bln-f-loi">${e.message}</div>`); } ev.target.value = ''; });
      const dungHrm = mountHrmSync(month, sauLay, ketLay);   // tiện ích lấy HRM vừa lưu số liệu mới của tháng này → vẽ lại trang (khung khoản mở: hoãn) · lượt trang nhờ xong không có số mới → so lại
      return () => { song = false; if (typeof dungHrm === 'function') dungHrm();   // rời trang: việc chạy nền không vẽ / không ghi địa chỉ nữa
        // hộp của trang này còn mở lúc trang vẽ lại (rà soát lần 4): vẫn ở trang lương (tiện ích HRM lưu số mới…) thì để anh làm tiếp — gửi từ hộp vẫn tải lại số liệu,
        // so với lúc mở hộp như thường, kết quả báo ở đầu trang mới (baoSau). Sang trang khác (bấm quay lại…) thì đóng hộp chưa bấm gửi, báo ở trang mới; hộp đang gửi chạy cho xong
        if (oTrang()) return;
        let n = 0; for (const d of document.querySelectorAll('dialog[data-bln]')) if (d.open && d.dataset.dang !== '1' && d.dataset.ket !== '1') { d.close(); n += 1; }   // hộp báo kết quả: để anh đọc
        if (n && !sessionStorage.getItem('flash')) flash(ROI, 'warn'); };
    },
  };
}
