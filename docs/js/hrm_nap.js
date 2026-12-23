// Nhận Báo cáo lương HRM do tiện ích "Milano — Lấy số liệu HRM" (cong_cu/hrm_chrome) tự xuất trên HRM — anh Tiến 15/12/2026:
// "làm giống tải file Fabi", máy tự lấy không ai phải làm. Đọc + lưu đúng như nút "Chọn Báo cáo lương HRM" ở Bảng lương theo ngày (tệp 298).
// Gọi trong thẻ Milano đang đăng nhập (tiện ích không giữ khoá đăng nhập). Trả { trang: 'da_luu' | 'giong' | 'da_chot', n, at }.
//   giong   — số liệu y hệt bản đang lưu: không ghi lại (giữ dấu giờ file, các dòng đã chốt không bị xoá dấu)
//   da_chot — lượt tự chạy gặp tháng đã Chốt bảng công: không ghi đè (muốn lấy thì Chủ mở lại tháng, hoặc bấm Lấy lại trên trang)
import { docLuongHrm } from './bang_cong_hrm_tinh.js?v=2026.12.23.12';
import { nhoDoc, nhoGhi } from './bang_cong_hrm_nho.js?v=2026.12.23.12';
import { xlsx } from './excel.js?v=2026.12.23.12';
import { rpc } from './sb.js?v=2026.12.23.12';

// Khoá theo thứ tự chữ cái để so hai bản đã lưu / mới đọc (máy chủ lưu jsonb, thứ tự khoá có thể khác).
export const gon = (v) => Array.isArray(v) ? v.map(gon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, gon(v[k])])) : v;
export const giongNhau = (a, b) => JSON.stringify(gon(a)) === JSON.stringify(gon(b));

export function docBytes(X, bytes) {
  const wb = X.read(bytes, { type: 'array', raw: false });
  return Object.fromEntries(wb.SheetNames.map((n) => [n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, raw: false })]));
}

export async function napLuong({ month, base64, ten, tuDong }) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month || ''))) throw Error('Tháng không hợp lệ.');
  const ml = `${month.slice(5)}/${month.slice(0, 4)}`;
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const l = docLuongHrm(docBytes(await xlsx(), bytes));
  if (!l.thang?.length) throw Error('File HRM không có ngày nào — không nhận.');
  if (!l.thang.includes(month)) throw Error(`File HRM là tháng ${l.thang.map((t) => `${t.slice(5)}/${t.slice(0, 4)}`).join(', ')}, không phải tháng ${ml} — không nhận.`);
  const cu = await nhoDoc(month);
  if (cu?.luong?.data && giongNhau(cu.luong.data, l)) return { trang: 'giong', n: cu.luong.n ?? 1, at: cu.luong.at };
  if (tuDong) {
    const kt = (await rpc('app_bang_cong', { p_month: month }))?.khoa;
    if (kt?.qua_han && !kt?.mo) return { trang: 'da_chot' };
  }
  const r = await nhoGhi(month, 'luong', l, ten, 1);
  return { trang: 'da_luu', n: r?.n ?? 1, at: r?.at ?? null };
}
