// Phép dùng chung để ghép một dòng HRM với ca trên web: dòng HRM ứng với ca nào (phuCa), ca phát sinh rất ngắn không đem so (psNgan),
// ngưỡng lệch giờ (GIO_LECH), số cơ sở / số ca trong khoá dòng (CS_SO, CA_SO — khoá "Bù vào web" lc:<nv>:<ngày>:<cơ sở×100 + ca×10 + 5>).
// Dùng ở Bảng lương theo ngày (bang_luong_ngay_tinh.js, bln_cuoi.js) và Đối soát lương HRM tuần (hrm_tuan_tinh.js). Hàm thuần, không gọi máy chủ.
// 17/12/2026: bỏ phép "So ca với HRM" của trang Bảng công cũ (soCaHrm, docChamCongHrm — anh Tiến chốt 09/12, tệp 297) vì không trang nào dùng nữa;
// bản cũ ở tai_lieu/luu_tru/ma_da_bo_2026-12-17/.

export const GIO_LECH = 30;   // phút: giờ vào hoặc giờ ra hai bên chênh từ ngần này thì tính là lệch giờ
export const PS_NGAN = 60;   // phút: ca phát sinh HRM dài không quá ngần này thì không đem so
export const CS_SO = { LHP: 1, 'ĐK': 2, HS: 3, LL: 4, LLB: 5 }, CA_SO = { 'Sáng': 1, 'Chiều': 2, 'Tối': 3 };
const KHUNG = { 'Sáng': [405, 750], 'Chiều': [750, 1050], 'Tối': [1050, 1380] };   // 06:45–12:30 · 12:30–17:30 · 17:30–23:00
const phut = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const khung = (tg) => { const m = String(tg ?? '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); if (!m) return null; const a = phut(m[1]); let b = phut(m[2]); if (b <= a) b += 1440; return [a, b]; };
// Khung giờ THẬT của một dòng HRM. Ca phát sinh anh thêm / sửa tay trên HRM: cột khung giờ trong file có khi chỉ là phần lố sau ca (vd "12:30 - 12:46")
// trong khi chấm công đã sửa thành 12:30 – 14:30 và HRM trả 2 giờ → lấy theo giờ vào – ra (lỗi anh Tiến báo 10/12/2026: "thêm ca rồi vẫn k hiện" — ca bị coi là phát sinh rất ngắn nên bỏ qua).
export const khungThat = (h) => { const k = khung(h.tg); if (!h.ps || !h.vao || !h.ra || (Number(h.gio) || 0) * 60 <= PS_NGAN) return k;
  const t = khung(`${h.vao} - ${h.ra}`); return t && t[1] - t[0] > PS_NGAN && (!k || k[1] - k[0] <= PS_NGAN) ? t : k; };
// ca phát sinh rất ngắn (không đem so): theo khung giờ thật; không đọc được khung thì theo số giờ
export const psNgan = (h) => { if (!h.ps) return false; const k = khungThat(h); return k ? k[1] - k[0] <= PS_NGAN : (Number(h.gio) || 0) <= PS_NGAN / 60; };
const theoTen = (t) => (t.includes('sáng') ? ['Sáng'] : t.includes('chiều') ? ['Chiều'] : t.includes('tối') ? ['Tối'] : []);

// Một dòng HRM ứng với (những) ca nào trên web. Ca thường: theo tên. FULL TIME / ca phát sinh: theo khung giờ
// (phủ một ca khi trùng từ 2 tiếng — "Full time ca tối" 15:00–23:00 ứng với ca Chiều + ca Tối trên web).
export function phuCa(h) {
  const t = String(h.tenCa || '').toLowerCase();
  if (!/full\s*time/.test(t) && !h.ps && theoTen(t).length) return theoTen(t);
  const k = khungThat(h);
  if (k) { const o = Object.entries(KHUNG).map(([ca, [x, y]]) => [ca, Math.min(k[1], y) - Math.max(k[0], x)]), du = o.filter(([, p]) => p >= 120).map(([ca]) => ca);
    if (du.length) return du; const max = [...o].sort((a, b) => b[1] - a[1])[0]; if (max[1] > 0) return [max[0]]; }
  return theoTen(t);
}
