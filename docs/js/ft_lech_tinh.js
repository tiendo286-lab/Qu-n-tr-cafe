// Chữ cho danh sách "Ca FULL TIME còn lệch" (tệp 368, anh Tiến 30/12/2026 "Sửa luôn"): hàm thuần, không đọc máy chủ.
// Đầu vào: một dòng của app_ft_lech — { date, branch, code, name, ft, loai: [...], parts: [{ report_id, shift, nghi, lam, gio, reason, nh_chon, fine, deduct_hours, du }], tinh, du }.
// Một ca FULL TIME nằm trên hai phiếu (Chiều + Tối, hoặc Sáng + Chiều) thì hai phiếu phải ghi giống nhau.

export const LOAI = {
  mau_thuan: 'Một phiếu ghi làm, một phiếu ghi nghỉ',
  khac_ly_do: 'Hai phần khác lý do',
  phat_hai: 'Bỏ ca bị phạt hai lần',
  gio_lech: 'Hai phiếu ghi giờ khác nhau',
};
const LY = { tu_tim: 'Tự tìm người thay', nho_ql: 'Nhờ QL tìm', ma_chay: 'QL cho nghỉ', bo_ca: 'Bỏ ca', doi_ca: 'Đổi ca', thieu_lich: 'Làm hộ', nghi_han: 'Nghỉ hẳn' };
const NHC = { phat: 'phạt 200.000đ', tru: 'trừ cả ca', khong: 'không trừ' };

// 5.5 → "5,5"; 2.75 → "2,75" (không dùng Intl để chạy được cả ngoài trình duyệt)
export const gioChu = (h) => String(Math.round((Number(h) || 0) * 100) / 100).replace('.', ',');
export const tienChu = (v) => `${String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;
const dm = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : String(d || ''));

// Một phần: "Chiều: làm 15:00–23:00" · "Tối: nghỉ — Nhờ QL tìm, trừ 5,5 giờ" · "Tối: nghỉ, chưa chọn lý do"
export function phanChu(p) {
  if (!p) return '';
  if (!p.nghi) return `${p.shift}: ${p.lam === false ? 'không có trong phiếu' : `làm ${p.gio || ''}`.trim()}`;
  if (!p.reason) return `${p.shift}: nghỉ, chưa chọn lý do`;
  if (p.nh_chon) return `${p.shift}: nghỉ — Nghỉ hẳn, Chủ đã chọn ${NHC[p.nh_chon] || p.nh_chon}`;
  const tien = Number(p.fine) > 0 ? `phạt ${tienChu(p.fine)}` : Number(p.deduct_hours) > 0 ? `trừ ${gioChu(p.deduct_hours)} giờ` : p.reason === 'bo_ca' ? 'không phạt thêm' : 'không trừ';
  return `${p.shift}: nghỉ — ${LY[p.reason] || p.reason}, ${tien}`;
}

// Một dòng của danh sách: tiêu đề (loại lệch), chi tiết hai phần, cách sửa, các buổi cần mở
export function ftLechDong(x) {
  const loai = Array.isArray(x?.loai) ? x.loai : [], parts = Array.isArray(x?.parts) ? x.parts : [];
  const tieuDe = loai.map((k) => LOAI[k] || k).join(' · ') || 'Ca FULL TIME ghi lệch';
  let chiTiet = parts.map(phanChu).filter(Boolean).join(' · ');
  if (loai.includes('gio_lech') && x?.tinh != null) chiTiet += ` · web đang tính ${gioChu(x.tinh)} giờ (dư ${gioChu(x.du)} giờ so với phiếu)`;
  const cach = loai.includes('mau_thuan')
    ? 'Sửa nhân sự phiếu ghi sai: bấm Sửa ở tên người này trong buổi đó, chọn đúng làm hay nghỉ.'
    : loai.includes('gio_lech')
      ? 'Sửa giờ ở phiếu ghi sai: bấm Sửa ở tên người này trong buổi đó.'
      : 'Mở buổi của phần có lý do đúng, bấm Sửa lại rồi Duyệt lại — phần kia tự theo, Bỏ ca chỉ phạt một lần.';
  const buoi = parts.map((p) => ({ key: `${x.date}|${p.shift}`, shift: p.shift, report_id: p.report_id }));
  return { ngay: dm(x?.date), ai: [x?.code, x?.name].filter(Boolean).join(' – '), quan: x?.branch || '', tieuDe, chiTiet, cach, buoi };
}

// Dòng của một người ở một phiếu (để tô đỏ dưới tên trong bảng); không có → null
export const ftLechCua = (L, reportId, empId) => (Array.isArray(L) ? L : []).find((x) => Number(x.employee_id) === Number(empId)
  && (x.parts || []).some((p) => Number(p.report_id) === Number(reportId))) || null;
