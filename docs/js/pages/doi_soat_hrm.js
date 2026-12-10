// Chốt tháng › Đối soát lương HRM (#/quan-ly/chot-thang/hrm?thang=) — anh Tiến 09/12/2026: "tách riêng tab này ra 1 trang riêng phần chốt tháng".
// Dời nguyên thẻ "Việc cần làm trên HRM" của Bảng công (Bước 1 đối soát chấm công web ↔ HRM, Bước 2 phiếu cộng / trừ) — nội dung và quyền giữ như cũ.
import { renderBangCong } from '../bang_cong.js?v=2026.12.10.24';

export const perm = 'bao_cao';

export const render = ({ params }) => renderBangCong(params, '', { hrm: true });
