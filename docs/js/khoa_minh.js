// Tệp 239 (C3): không tự sửa / xoá / miễn phạt, điểm, trừ lương của chính mình; khoản của quản lý chỉ cấp trên đụng. Máy chủ chặn thật — ở đây chỉ để ẩn nút.
import { rpc } from './sb.js?v=2026.12.10.30';
let KHOA = new Set(); let MINH = null; let CHU = false;
export function napKhoaMinh(me) {
  KHOA = new Set(); MINH = me?.employee_id ?? null; CHU = me?.role === 'chu';
  if (me && ['ql_tong', 'ql'].includes(me.role) && !me.must_change) rpc('app_khoa_minh').then((L) => { KHOA = new Set((L || []).map(Number)); }).catch(() => { /* chưa có tệp 239: vẫn ẩn khoản của chính mình */ });
}
export const khoaMinh = (emp) => !CHU && emp != null && (Number(emp) === Number(MINH) || KHOA.has(Number(emp)));
// Tệp 286 (anh Tiến chốt 07/12): riêng phiếu TRỪ LƯƠNG thì quản lý được tự sửa / xoá phiếu của chính mình; khoản của cấp trên vẫn khoá.
export const khoaTlMinh = (emp) => khoaMinh(emp) && Number(emp) !== Number(MINH);
