// Tab "Chờ Chủ duyệt" (anh Tiến chốt 29/11/2026) — phần tính thuần, không đụng trang / máy chủ.
// Dữ liệu vào là kết quả app_duyet_cho(): { role, counts: { <loại>: số }, items: { <loại>: [dòng] } }.

// 8 loại theo thứ tự hiện trên trang. yes / no = chữ trên nút quyết; bulk = tích nhiều dòng; viewOnly = chỉ có nút Xem
// (phải chọn thêm thông tin ở trang gốc); needReason = bấm nút "no" thì hỏi lý do (hàm duyệt sẵn có bắt buộc).
export const GROUPS = [
  { id: 'nghi', name: 'Nghỉ & làm thay', hint: 'Ca có người nghỉ, người làm thay — phân loại và duyệt ngay tại bảng theo ca.' },
  { id: 'phat', name: 'Phạt việc quá hạn', hint: 'Việc được giao không xong đúng hạn. Chọn phạt hay bỏ qua.', yes: 'Phạt', no: 'Bỏ qua', bulk: true, needReason: true },
  { id: 'fabi', name: 'Sửa số khác máy Fabi', hint: 'Quản lý ghi số khác máy bán hàng, cần duyệt mới đối soát tiếp được.', yes: 'Duyệt số sửa', no: 'Từ chối', needReason: true },
  { id: 'qc', name: 'Xin Quán chịu', hint: 'Ca thiếu tiền, quản lý xin để quán chịu thay vì trừ lương nhân viên.', yes: 'Đồng ý', no: 'Từ chối' },
  { id: 'rut', name: 'Xác nhận đã nhận tiền rút về', hint: 'Phiếu rút tiền quản lý đã ghi, chờ xác nhận đã nhận.', yes: 'Đã nhận' },
  { id: 'treo', name: 'Tiền chờ về quá 3 ngày', hint: 'Khoản chờ tiền về đã quá hạn — mở Sổ thu chi để chọn trừ tiền hay quán chịu.', viewOnly: true },
  { id: 'ghep', name: 'Ghép ca thừa với ca thiếu', hint: 'Quản lý cơ sở xin ghép tiền thừa của ca này với tiền thiếu của ca khác.', yes: 'Duyệt', no: 'Từ chối' },
  { id: 'kn', name: 'Khiếu nại nghỉ / làm thay', hint: 'Nhân viên khiếu nại lần phân loại — bấm Xem để đọc ở Lịch sử đã duyệt, trả lời ở Bảng công.', viewOnly: true },
];

// Các nhóm tài khoản này được thấy (theo khoá có trong counts), kèm số đếm và danh sách.
export function visibleGroups(data) {
  const c = data?.counts || {};
  return GROUPS.filter((g) => g.id in c).map((g) => ({ ...g, count: Number(c[g.id]) || 0, items: data?.items?.[g.id] || [] }));
}

export const total = (data) => Object.values(data?.counts || {}).reduce((t, n) => t + (Number(n) || 0), 0);

export const firstN = (items, n = 3, all = false) => (all ? [...(items || [])] : (items || []).slice(0, n));

// Đường của nút Xem. Trang Quá hạn & phạt và Chênh lệch tiền mở sẵn THÁNG HIỆN TẠI → kèm tháng của việc, không thì sang tháng mới bấm Xem ra trang trống (30/11).
const THEO_THANG = ['phat', 'qc', 'ghep'];
export function linkOf(groupId, item) {
  const link = item?.link || '', m = /^\d{4}-\d{2}/.exec(item?.date || '')?.[0];
  return !m || !THEO_THANG.includes(groupId) || /[?&]thang=/.test(link) ? link : `${link}${link.includes('?') ? '&' : '?'}thang=${m}`;
}

// Sau khi duyệt / từ chối: gỡ các dòng có id trong ids, số đếm giảm theo (không âm). Nhóm không có danh sách (nghỉ x2) giảm theo `drop`.
export function afterAction(data, groupId, ids = [], drop = 0) {
  const set = new Set((ids || []).map(String)), old = data?.items?.[groupId] || [];
  const left = old.filter((x) => !set.has(String(x.id))), gone = old.length - left.length + (Number(drop) || 0);
  return { ...data, counts: { ...(data?.counts || {}), [groupId]: Math.max(0, (Number(data?.counts?.[groupId]) || 0) - gone) },
    items: { ...(data?.items || {}), ...(groupId in (data?.items || {}) ? { [groupId]: left } : {}) } };
}
