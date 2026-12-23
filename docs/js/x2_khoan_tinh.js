// Phần tính của nút "Thêm khoản cộng x2" (x2_khoan.js) — không đụng màn hình / máy chủ, thử bằng kiem_tra/x2_khoan_tinh.mjs.
import { luongGio } from './bang_cong_hrm_tinh.js?v=2026.12.23.18';

export const X2K_DAU = 'Cộng x2 làm hộ';   // đầu nội dung — dùng để nhận ra khoản đã thêm (chống thêm hai lần)
export const gio2 = (g) => String(Math.round(Number(g) * 100) / 100).replace('.', ',');
export const ngan = (n) => Number(n).toLocaleString('vi-VN');

// ---- phần tính ----
// L = data của file Báo cáo lương HRM (app_bc_hrm_file → luong.data). Không có lương giờ / không có giờ → tien = null (người bấm tự gõ).
export function x2kTinh(L, ma, ngay, gio) {
  const lg = L ? luongGio(L, ma, ngay) : null, g = Number(String(gio ?? '').replace(',', '.')) || 0;
  return { lg, gio: g, tien: lg && g > 0 ? Math.round(g * lg) : null };
}
// "Cộng x2 làm hộ <người nghỉ> ca Tối 19/12 ở LHP (5 giờ × 24.000đ)" — tối đa 200 ký tự như máy chủ
export function x2kLyDo({ thay, ca, ngay, cs, gio, lg }) {
  const d = String(ngay || ''), dm = d.length >= 10 ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d;
  const s = `${X2K_DAU}${thay ? ` ${thay}` : ''}${ca ? ` ca ${ca}` : ''} ${dm}${cs ? ` ở ${cs}` : ''}${lg && gio > 0 ? ` (${gio2(gio)} giờ × ${ngan(lg)}đ)` : ''}`;
  return s.replace(/\s+/g, ' ').trim().slice(0, 200);
}
// khoản cộng x2 đã có của người đó, ngày đó (KTs = app_bc_hrm_khoan: { id, e, d, cs, cong, tien, ly_do })
export const x2kCo = (KTs, e, ngay) => (KTs || []).filter((k) => k.cong && Number(k.e) === Number(e) && k.d === ngay && String(k.ly_do || '').startsWith(X2K_DAU));

