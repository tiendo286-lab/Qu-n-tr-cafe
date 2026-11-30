// Tab riêng "Duyệt theo buổi" (anh Tiến 30/11/2026): bảng theo ca với quy tắc mới — chuyển quán không phải duyệt, giờ sai báo đỏ, nhiều người thay, Duyệt cả buổi.
// Tab cũ (Yêu cầu duyệt, Nghỉ & làm thay) giữ nguyên để dự phòng. ?ca=YYYY-MM-DD|Ca mở thẳng một buổi. Chỉ Chủ / Quản lý tổng.
import { state } from '../app.js';
import { html, raw, str, $ } from '../ui.js';
import { mountX2Board } from './duyet_buoi_bang.js?v=2026.11.30.11';

export const perm = null;   // vào theo VAI, kiểm ở dưới và ở máy chủ
export async function render({ params } = {}) {
  if (!['chu', 'ql_tong'].includes(state.me?.role)) return { title: 'Không có quyền', html: html`<div class="card">Bạn không có quyền vào trang này.</div>` };
  return {
    title: 'Duyệt theo buổi',
    html: html`${raw('<style>#db-page{max-width:1500px;display:flex;flex-direction:column;gap:16px}#db-x2{min-width:0;overflow-x:auto}</style>')}<div id="db-page">
      <div class="page-head"><div><h1>Duyệt theo buổi</h1><div class="sub">Nghỉ và làm thay của cả bốn cơ sở trong một buổi. Người chuyển quán cùng buổi không phải duyệt. Nhờ quản lý tìm người thì người nghỉ bị trừ cả ca theo lịch. Còn giờ sai thì chưa duyệt được, xem ở <a href="#/quan-ly/gio-can-sua">Giờ cần sửa</a>.</div></div></div>
      <div id="db-x2"><div class="st-meta">Đang tải bảng theo ca…</div></div></div>`,
    async mount(root) {
      const host = $('#db-x2', root);
      try { await mountX2Board(host, { tab: 'duyet', all: true, ca: params?.ca || '' }); }
      catch (e) { host.innerHTML = str(html`<div class="alert off">Không tải được bảng theo ca: ${e?.message || e}. <a href="#/quan-ly/nghi-lam-thay?tab=duyet">Mở trang Nghỉ & làm thay</a></div>`); }
    },
  };
}
