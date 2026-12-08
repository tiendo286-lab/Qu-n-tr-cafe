// Quản lý ca › Chênh lệch tiền — từ 04/12/2026 (anh Tiến: gộp vào Sổ thu chi) bảng này là khung "Chênh lệch tiền từng ca" ở tab Tổng của Sổ thu chi
// (docs/js/chenh_lech_khoi.js). Trang này chỉ còn chuyển đường cũ (dấu trang, thông báo, nút Xem ở Yêu cầu duyệt) sang đúng quán + tháng.
import { go, html } from '../ui.js?v=2026.12.08.12';

export const perm = 'doi_soat';

export async function render({ params }) {
  const o = { tab: 'tong', xem: 'lech' };
  if (/^\d{4}-\d{2}$/.test(params.thang || '')) o.thang = params.thang;
  if (params.cn && params.cn !== 'all') o.cn = params.cn;
  if (/^(cho|chu|xong|nho)$/.test(params.st || '')) o.clst = params.st;   // nút Xem ở Yêu cầu duyệt: mở sẵn lọc Chờ Chủ duyệt   // "Tất cả cơ sở" cũ → quán đang xem ở Sổ thu chi
  go('/quan-ly/so-thu-chi?' + new URLSearchParams(o).toString());
  return { title: 'Đang chuyển', html: html`<div class="card">Chênh lệch tiền nay ở tab Tổng của Sổ thu chi — đang chuyển…</div>` };
}
