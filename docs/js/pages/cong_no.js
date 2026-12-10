// Quản lý ca › Công nợ — từ 04/12/2026 (anh Tiến: gộp vào Sổ thu chi) là khung "Ai còn nợ" ở tab Tổng của Sổ thu chi (docs/js/cong_no_khoi.js).
// Trang này chỉ còn chuyển đường cũ (dấu trang, thông báo, nút ở trang khác) sang đúng quán / nhóm / người.
import { go, html } from '../ui.js?v=2026.12.10.32';
export { GRP, GRP_SHORT, dispName } from '../cong_no_khoi.js?v=2026.12.10.32';

export const perm = 'doi_soat';

export async function render({ params }) {
  const o = { tab: 'tong', xem: 'no' };
  ['cn', 'g', 'qua', 'p'].forEach((k) => { if (params[k]) o[k] = params[k]; });
  go('/quan-ly/so-thu-chi?' + new URLSearchParams(o).toString());
  return { title: 'Đang chuyển', html: html`<div class="card">Công nợ nay ở tab Tổng của Sổ thu chi — đang chuyển…</div>` };
}
