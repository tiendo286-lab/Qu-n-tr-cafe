// Phần tính thuần của tiện ích "Milano — Lấy số liệu HRM" (không gọi Chrome) — thử bằng test.mjs.
export const HRM = 'https://hrm.ipos.vn/salary-table/by-company';
export const MILANO = 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/';
export const GIO_CHAY = 8 * 60 + 30;          // tự chạy từ 08:30 (sau lượt Fabi 08:15)
export const THU_LAI_MS = 60 * 60 * 1000;     // lỗi thì 1 giờ sau thử lại trong ngày

// Giờ Việt Nam (UTC+7) không phụ thuộc múi giờ của máy.
export function vnClock(now = Date.now()) {
  const d = new Date(now + 7 * 3600000);
  return { day: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
export const hopThang = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m || ''));
// "2026-11" → { nhan: "Tháng 11 năm 2026", ky: "01/11/2026 - 30/11/2026" } — đúng chữ HRM hiện ở ô Chọn kỳ lương và thông báo tải xong.
export function kyThang(month) {
  if (!hopThang(month)) throw Error('Tháng không hợp lệ: ' + month);
  const [y, m] = month.split('-'), cuoi = new Date(Date.UTC(+y, +m, 0)).getUTCDate();
  return { nhan: `Tháng ${m} năm ${y}`, ky: `01/${m}/${y} - ${String(cuoi).padStart(2, '0')}/${m}/${y}` };
}
export const thangTruoc = (month) => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
// Lượt tự chạy: tháng này; từ ngày 1 đến ngày 5 thêm tháng trước (HRM còn sửa công tháng trước). Tháng đã Chốt bảng công thì web tự bỏ qua.
export function thangTuDong(day) {
  const m = day.slice(0, 7);
  return Number(day.slice(8)) <= 5 ? [thangTruoc(m), m] : [m];
}
// Có tới giờ tự chạy không: bật lịch, đã qua 08:30, hôm nay chưa xong, lần thử trước đã quá 1 giờ.
export function denGio(s, now = Date.now()) {
  const c = vnClock(now);
  return !!s.enabled && c.minutes >= GIO_CHAY && s.okDay !== c.day && (s.autoDay !== c.day || !s.autoAt || now - s.autoAt >= THU_LAI_MS);
}
// Trang web được điều khiển tiện ích: chỉ trang Chốt tháng › Bảng lương theo ngày.
export function trangDieuKhien(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname.replace(/index\.html$/, '') === MILANO && u.hash.slice(1).split('?')[0] === '/quan-ly/chot-thang/luong-ngay';
  } catch (_) { return false; }
}
export function lenhHopLe(m) {
  if (!m || m.v !== 1 || !['state', 'run'].includes(m.type)) return false;
  const khoa = m.type === 'run' ? ['v', 'type', 'month'] : ['v', 'type'];
  return Object.keys(m).every((k) => khoa.includes(k)) && (m.type !== 'run' || hopThang(m.month));
}
// Phần trạng thái đưa ra web: không có file, không có đường tải.
export function webView(s, version) {
  const r = s.run || {};
  return { bridgeVersion: 1, extensionVersion: version, enabled: !!s.enabled, status: r.status || 'idle', month: r.month || null,
    message: r.message || '', started: r.started || null, finished: r.finished || null, last: s.last || {} };
}
// Uint8Array → base64 theo từng khúc (file ~0,5 MB, tránh tràn ngăn xếp).
export function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
