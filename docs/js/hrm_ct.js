// Dòng chi tiết HRM của một ca — như trang "Lương theo ca" của HRM (anh Tiến chốt 16/12/2026: "hiện được đầy đủ thông tin như hrm chính";
// KHÔNG ghi lương cơ bản / lương giờ, KHÔNG ghi wifi chấm công). Dùng ở khung "Máy sửa trên HRM" (Chốt tuần) và Bảng lương theo ngày.
// h = dòng HRM của bảng lương ngày (oHrm ở bang_luong_ngay_tinh.js): ten, tg, ps, vao, ra, pc, qi, qo, luong, thuc, ct (docLuongHrm — file cũ không có ct).
import { html } from './ui.js?v=2026.12.16.2';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const ngan = (d) => String(d || '').replace(/^(\d{2}\/\d{2})\/\d{4}$/, '$1');   // 05/11/2026 → 05/11
const motDong = (t) => String(t || '').replace(/\s*\n\s*/g, ' — ').trim();
const phutH = (m) => (m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`);

export const ctCss = (s) => `${s} .hct{padding:5px 6px 0;text-align:left;font-size:11.5px;color:#55677a;line-height:1.5;white-space:normal;font-weight:400;overflow-wrap:anywhere}
${s} .hct .hct-sua{margin-top:2px}${s} .hct .vang{color:#8a5a00;font-weight:600}${s} .hct .red{color:#b3261e;font-weight:600}
${s} .bln-tag.sua{background:#fff0d6;color:#8a5a00;margin-left:0}`;

export function ctHrm(h) {
  const c = h?.ct || {}, A = [];
  const caTen = [h?.ten, h?.tg ? `lịch ${String(h.tg).replace(/\s*-\s*/, '–')}` : ''].filter(Boolean).join(' · ');
  if (caTen) A.push(html`<b>${caTen}</b>${h.ps ? html` <span class="bln-tag hr">ca phát sinh</span>` : ''}`);
  if (c.muon) A.push(html`<span class="vang">đi muộn ${phutH(c.muon)}</span>`);
  if (c.som) A.push(html`<span class="vang">về sớm ${phutH(c.som)}</span>`);
  for (const [t, v] of [['đi muộn', c.pMuon], ['về sớm', c.pSom], ['quên check-in', h?.qi], ['quên check-out', h?.qo], ['không hoàn thành giao việc', c.pGv]])
    if (Number(v) > 0) A.push(html`<span class="red">phạt ${t} ${vnd(v)}đ</span>`);
  if (Number(h?.pc) > 0) A.push(`phụ cấp ca ${vnd(h.pc)}đ`);
  if (h?.thuc != null && h?.luong != null) A.push(html`thực nhận <b>${vnd(h.thuc)}đ</b>`);
  if (c.nguon) A.push(/tự chấm công/i.test(c.nguon) ? 'tự chấm công' : html`<span class="vang">${c.nguon}</span>`);
  // ai bổ sung / sửa: một người làm cả hai cùng ngày thì gộp một câu; giờ sửa chỉ ghi khi khác giờ đang có; ghi chú trùng lý do thì thôi
  const ai = c.bsBoi && c.suaBoi && c.bsBoi === c.suaBoi && c.bsNgay === c.suaNgay ? [`${c.suaBoi} bổ sung, sửa ${ngan(c.suaNgay)}`]
    : [c.bsBoi && `${c.bsBoi} bổ sung ${ngan(c.bsNgay)}`, c.suaBoi && `${c.suaBoi} sửa ${ngan(c.suaNgay)}`];
  const doiGio = (c.vaoSua && c.vaoSua !== h?.vao) || (c.raSua && c.raSua !== h?.ra);
  const sua = c.suaBoi || c.bsBoi ? [...ai, doiGio && `giờ sửa ${c.vaoSua || '?'}–${c.raSua || '?'}`, c.lyDo && `lý do: ${motDong(c.lyDo)}`,
    c.ghiChu && motDong(c.ghiChu) !== motDong(c.lyDo) && `ghi chú: ${motDong(c.ghiChu)}`].filter(Boolean).join(' · ') : '';
  return html`<div class="hct"><div>${A.map((x, i) => html`${i ? ' · ' : ''}${x}`)}</div>${sua ? html`<div class="hct-sua"><span class="bln-tag sua">đã sửa</span> ${sua}</div>` : ''}</div>`;
}
