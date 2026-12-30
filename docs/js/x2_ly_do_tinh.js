// x2 luôn có lý do — web tự ghi (anh Tiến 30/12/2026: "x2 luôn có lý do" → chọn "Web tự ghi lý do", hiện ở Duyệt theo buổi,
// Bảng công + Công của tôi, Đối soát lương HRM, thông báo). Chỉ là chữ để nhìn: không đổi cách tính x2.
const NGAN = { tu_tim: 'tự tìm người thay', nho_ql: 'nhờ QL tìm', ma_chay: 'QL cho nghỉ', bo_ca: 'bỏ ca', doi_ca: 'đổi ca', nghi_han: 'nghỉ hẳn' };

// Lý do nghỉ viết ngắn: theo mã; không có mã thì lấy chữ, bỏ phần trong ngoặc ("Nhờ QL tìm (trừ cả ca)" → "nhờ QL tìm").
export const lyNgan = (ly, lyLabel = '') => NGAN[ly] || String(lyLabel || '').replace(/\s*\(.*\)\s*$/, '').trim().replace(/^./, (c) => c.toLowerCase());

// nghi: tên người nghỉ (trống = làm ngoài lịch, không thay ai); ly / lyLabel: lý do nghỉ; quanCu: người nghỉ đã đổi cơ sở (giữ x2 ở quán cũ).
export function lyDoX2({ nghi = '', ly = '', lyLabel = '', quanCu = false } = {}) {
  const n = String(nghi || '').trim();
  if (!n || ly === 'thieu_lich') return 'QL yêu cầu làm thêm';
  const l = lyNgan(ly, lyLabel);
  return `làm hộ ${n}${quanCu ? ' ở quán cũ' : ''}${l ? ` (${l})` : ' (chưa chọn lý do nghỉ)'}`;
}
