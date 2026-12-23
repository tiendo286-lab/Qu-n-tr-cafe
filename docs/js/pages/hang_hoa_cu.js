// Danh sách cũ Nhận hàng · Tổng báo cáo — dự phòng, không có trong menu (18/12/2026, tệp 318 + 319: trang Hàng hoá theo phiếu IVT thay hẳn 3 thẻ cũ;
//  trả kho chỉ làm ở trang Hàng hoá). Nút "Còn hàng lệch" của trang Hàng hoá dẫn về đây (?xem=lech).
import { cuPage } from './hang_hoa.js?v=2026.12.23.13';

export const perm = ['doi_soat', 'ke_toan'];
export const render = (ctx) => cuPage(ctx);
