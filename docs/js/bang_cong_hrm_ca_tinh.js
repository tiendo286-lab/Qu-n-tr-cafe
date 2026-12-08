// Bảng công › "So ca với HRM" (anh Tiến chốt 09/12/2026): so từng ca THỰC TẾ trên web (app_bc_hrm_ca, tệp 297) với trang "Lương theo ca"
// của file Báo cáo lương HRM — chỉ trả ra chỗ lệch. Hàm thuần, chạy trên trình duyệt; không gửi gì lên máy chủ.
// Luật anh chốt: KHÔNG so giờ (chỉ so có ca hay không, đúng chi nhánh, đúng ca); còn lệch chưa xử lý thì khoá file phiếu cộng / trừ.
//   thieu_hrm: web có đi làm, HRM không có ca          → thêm công trên HRM
//   thieu_ra : HRM có ca nhưng chưa có giờ ra (0 giờ)  → bổ sung giờ ra
//   khac_cs  : cùng ngày + ca, khác chi nhánh          → sửa chi nhánh
//   khac_ca  : cùng ngày + chi nhánh, khác ca          → sửa ca
//   thua_hrm : HRM có công, web không ghi đi làm       → anh kiểm tra
//   tm_trung : ca diện trả tiền mặt mà HRM cũng có công → anh kiểm tra (dễ trả hai lần)
// Để riêng, không tính là lệch: ca trả tiền mặt (HRM không có là đúng), người không có trong file HRM, mã chỉ có trên HRM,
// ca ở Box (web không chấm Box), ca phát sinh rất ngắn trên HRM (bấm vào sớm trước giờ ca).
import { HRM_CS, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.09.3';

export const PS_NGAN = 60;   // phút: ca phát sinh HRM dài không quá ngần này thì không đem so
const CS_WEB = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k]));
const CS_SO = { LHP: 1, 'ĐK': 2, HS: 3, LL: 4, LLB: 5 }, CA_SO = { 'Sáng': 1, 'Chiều': 2, 'Tối': 3 };
const KIEU_SO = { thieu_hrm: 1, thieu_ra: 2, khac_cs: 3, khac_ca: 4, thua_hrm: 5, tm_trung: 6 };
const KHUNG = { 'Sáng': [405, 750], 'Chiều': [750, 1050], 'Tối': [1050, 1380] };   // 06:45–12:30 · 12:30–17:30 · 17:30–23:00
const phut = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const khung = (tg) => { const m = String(tg ?? '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); if (!m) return null; const a = phut(m[1]); let b = phut(m[2]); if (b <= a) b += 1440; return [a, b]; };
const theoTen = (t) => (t.includes('sáng') ? ['Sáng'] : t.includes('chiều') ? ['Chiều'] : t.includes('tối') ? ['Tối'] : []);

// Một dòng HRM ứng với (những) ca nào trên web. Ca thường: theo tên. FULL TIME / ca phát sinh: theo khung giờ
// (phủ một ca khi trùng từ 2 tiếng — "Full time ca tối" 15:00–23:00 ứng với ca Chiều + ca Tối trên web).
export function phuCa(h) {
  const t = String(h.tenCa || '').toLowerCase();
  if (!/full\s*time/.test(t) && !h.ps && theoTen(t).length) return theoTen(t);
  const k = khung(h.tg);
  if (k) { const o = Object.entries(KHUNG).map(([ca, [x, y]]) => [ca, Math.min(k[1], y) - Math.max(k[0], x)]), du = o.filter(([, p]) => p >= 120).map(([ca]) => ca);
    if (du.length) return du; const max = [...o].sort((a, b) => b[1] - a[1])[0]; if (max[1] > 0) return [max[0]]; }
  return theoTen(t);
}

// W = app_bc_hrm_ca(tháng); L = docLuongHrm(file Báo cáo lương); nguoi = danh sách nhân viên trên web ({employee_id, code, name});
// xong = các khoá đã tích "Đã xem, để nguyên". Trả { lech:[người{e, code, name, items}], rieng, dem, tong, conLech, caWeb, caHrm }.
export function soCaHrm(W, L, { thang = '', nguoi = [], xong = [] } = {}) {
  if (!L?.caDu) throw new Error('Trang "Lương theo ca" của file thiếu cột Chi nhánh / Ca làm việc / Ngày nên chưa so ca được. Anh xuất lại file Báo cáo lương từ HRM.');
  const X = new Set(xong), trong = (d) => !thang || String(d).startsWith(thang);
  const nv = new Map(); for (const p of nguoi) nv.set(maGon(p.code), { e: p.employee_id, code: p.code, name: p.name });
  for (const w of W || []) nv.set(maGon(w.code), { e: w.e, code: w.code, name: w.name });
  const rieng = { tm: 0, psNgan: 0, box: 0, ngoaiHrm: [], ngoaiWeb: [] }, dem = { khop: 0, thieu_ra: 0, thieu_hrm: 0, khac_cs: 0, khac_ca: 0, thua_hrm: 0, tm_trung: 0 };
  const nhom = new Map(), o = (g, d) => { const k = `${g}|${d}`; if (!nhom.has(k)) nhom.set(k, { g, d, hs: [], ws: [] }); return nhom.get(k); };
  let caHrm = 0, caWeb = 0;
  for (const r of L.ca) {
    if (!trong(r.d)) continue;
    const k = khung(r.tg); if (r.ps && (k ? k[1] - k[0] <= PS_NGAN : r.gio <= PS_NGAN / 60)) { rieng.psNgan += 1; continue; }
    caHrm += 1; o(r.ma, r.d).hs.push({ ...r, cs: CS_WEB.get(String(r.cs).toLowerCase()) || r.cs, phu: phuCa(r), da: new Set() });
  }
  for (const w of W || []) { if (!trong(w.d)) continue; caWeb += 1; o(maGon(w.code), w.d).ws.push(w); }
  const coBox = (W || []).some((w) => w.cs === 'LLB');
  const by = new Map(), khoa = new Set(), nHrm = new Map(), nWeb = new Map();
  const them = (g, kieu, d, cs, ca, text, sub) => {
    const p = nv.get(g); if (!by.has(g)) by.set(g, { e: p.e, code: p.code, name: p.name, items: [] });
    let so = (CS_SO[cs] || 9) * 100 + (CA_SO[ca] || 0) * 10 + KIEU_SO[kieu], k = `lc:${p.e}:${String(d).replace(/-/g, '')}:${so}`;
    while (khoa.has(k)) { so += 1000; k = `lc:${p.e}:${String(d).replace(/-/g, '')}:${so}`; }
    khoa.add(k); dem[kieu] += 1; by.get(g).items.push({ k, kieu, d, cs, ca, text, sub, xong: X.has(k) });
  };
  const gioW = (w) => (w.in ? ` ${w.in}–${w.out || '?'}` : ''), tenH = (h) => `${h.tenCa}${h.tg ? ` (${String(h.tg).replace(/\s*-\s*/, '–')})` : ''}`;
  const bamH = (h) => `HRM: vào ${h.vao || '?'}${h.ra ? ` – ra ${h.ra}` : ', chưa có giờ ra'}`;
  for (const { g, d, hs, ws } of nhom.values()) {
    if (!nv.has(g)) { const x = nWeb.get(g) || { ma: hs[0].maGoc, ten: hs[0].ten, so: 0 }; x.so += hs.length; nWeb.set(g, x); continue; }   // mã chỉ có trên HRM
    if (!L.nv[g]) {   // người không có trong file HRM
      for (const w of ws) { if (w.tm) { rieng.tm += 1; continue; } const x = nHrm.get(g) || { code: w.code, name: w.name, so: 0 }; x.so += 1; nHrm.set(g, x); }
      continue;
    }
    let con = ws.filter((w) => !w.tm);
    const ghep = (dk, lam) => { con = con.filter((w) => { const h = hs.find((x) => dk(x, w)); if (!h) return true; lam(h, w); return false; }); };
    ghep((h, w) => h.cs === w.cs && h.phu.includes(w.ca) && !h.da.has(w.ca), (h, w) => { h.da.add(w.ca);
      if (h.ra) dem.khop += 1;
      else them(g, 'thieu_ra', d, w.cs, w.ca, `Bổ sung giờ ra trên HRM: ${w.cs} · ca ${w.ca}`, `${bamH(h)} nên HRM đang tính 0 giờ · web ghi${gioW(w) || ' có đi làm'}`); });
    ghep((h, w) => !h.da.size && h.phu.includes(w.ca), (h, w) => { h.da.add(w.ca);
      them(g, 'khac_cs', d, w.cs, w.ca, `Sửa chi nhánh trên HRM: ca ${w.ca} làm ở ${w.cs}, HRM đang ghi ${h.cs}`, `web ghi ${w.cs}${gioW(w)} · ${bamH(h)}`); });
    ghep((h, w) => !h.da.size && h.cs === w.cs, (h, w) => { h.da.add('*');
      them(g, 'khac_ca', d, w.cs, w.ca, `Sửa ca trên HRM: ở ${w.cs} làm ca ${w.ca}, HRM đang ghi ${tenH(h)}`, `web ghi ca ${w.ca}${gioW(w)} · ${bamH(h)}`); });
    for (const w of con) them(g, 'thieu_hrm', d, w.cs, w.ca, `Thêm công trên HRM: ${w.cs} · ca ${w.ca}${gioW(w)}`, 'web ghi có đi làm, HRM chưa có ca này');
    for (const w of ws.filter((x) => x.tm)) {
      const h = hs.find((x) => !x.da.size && x.phu.includes(w.ca));
      if (!h) { rieng.tm += 1; continue; }
      h.da.add(w.ca); them(g, 'tm_trung', d, w.cs, w.ca, `Kiểm tra: ca trả tiền mặt nhưng HRM cũng có công — ${w.cs} · ca ${w.ca}`, `dễ trả hai lần · HRM ghi ${h.cs} · ${tenH(h)} · ${bamH(h)}`);
    }
    for (const h of hs) {
      if (h.da.size) continue;
      if (h.cs === 'LLB' && !coBox) { rieng.box += 1; continue; }
      them(g, 'thua_hrm', d, h.cs, h.phu[0] || '', `Kiểm tra: HRM có công ${h.cs} · ${tenH(h)}, web không ghi đi làm`, `${bamH(h)}${h.gio ? ` · ${h.gio.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} giờ` : ''}`);
    }
  }
  const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });
  const lech = [...by.values()].sort((a, b) => xep(a.code, b.code));
  lech.forEach((p) => p.items.sort((a, b) => String(a.d).localeCompare(String(b.d)) || a.k.localeCompare(b.k)));
  rieng.ngoaiHrm = [...nHrm.values()].sort((a, b) => xep(a.code, b.code)); rieng.ngoaiWeb = [...nWeb.values()].sort((a, b) => xep(a.ma, b.ma));
  const tat = lech.flatMap((p) => p.items);
  return { lech, rieng, dem, tong: tat.length, conLech: tat.filter((i) => !i.xong).length, caWeb, caHrm };
}
