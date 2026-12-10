// Bảng công › "So ca với HRM" (anh Tiến chốt 09/12/2026): so từng ca THỰC TẾ trên web (app_bc_hrm_ca, tệp 297) với trang "Lương theo ca"
// của file Báo cáo lương HRM — chỉ trả ra chỗ lệch. Hàm thuần, chạy trên trình duyệt; không gửi gì lên máy chủ.
// Luật anh chốt: so có ca hay không, đúng chi nhánh, đúng ca; còn lệch CA chưa xử lý thì khoá file phiếu cộng / trừ.
// 09/12 anh đổi: "đối soát xem chấm công trên web và trên HRM lệch như nào để kiểm tra trước" + "Báo khi lệch từ 30 phút" → mỗi dòng mang đủ hai bên
// (web: ca web ghi · hrm: dòng HRM) để vẽ bảng hai cột; ca hai bên đều có mà giờ vào / giờ ra chênh từ 30 phút thì thêm dòng lệch giờ
//   gio_it   : HRM vào muộn / ra sớm hơn web (nhân viên có thể thiệt)  ·  gio_nhieu: HRM vào sớm / ra muộn hơn web — KHÔNG khoá file phiếu (em tự quyết)
//   thieu_hrm: web có đi làm, HRM không có ca          → thêm công trên HRM
//   thieu_ra : HRM có ca nhưng chưa có giờ ra (0 giờ)  → bổ sung giờ ra
//   khac_cs  : cùng ngày + ca, khác chi nhánh          → sửa chi nhánh
//   khac_ca  : cùng ngày + chi nhánh, khác ca          → sửa ca
//   thua_hrm : HRM có công, web không ghi đi làm       → anh kiểm tra
//   tm_trung : ca diện trả tiền mặt mà HRM cũng có công → anh kiểm tra (dễ trả hai lần)
// Để riêng, không tính là lệch: ca trả tiền mặt (HRM không có là đúng), người không có trong file HRM, mã chỉ có trên HRM,
// ca ở Box (web không chấm Box), ca phát sinh rất ngắn trên HRM (bấm vào sớm trước giờ ca).
// Bảng chấm công của HRM (KHÔNG bắt buộc — anh Tiến chọn 09/12 "Có, đọc thêm"): trang "Danh sách theo lịch làm việc" có thêm các ca HRM đã xếp
// nhưng "Quên chấm công" (Báo cáo lương không có). Có file này thì dòng thieu_hrm tách rõ:
//   quen_cc  : HRM đã xếp ca, quên chấm công          → chỉ cần bổ sung chấm công (cùng khoá với thieu_hrm — không mất dấu "để nguyên")
//   thieu_hrm: HRM chưa xếp ca                         → thêm ca và chấm công; hoặc Bảng chấm công đã có công → xuất lại Báo cáo lương
//   doi_quan : web ghi lịch quán A nhưng về quán B làm (w.lich = A, tệp 300), HRM vẫn xếp ca ở A và quên chấm công → chuyển ca sang B + chấm công (cùng khoá với thieu_hrm)
// HRM TỰ PHẠT ca có lịch mà không chấm công (anh Tiến 09/12: "3/11 trên hrm báo đang bị trừ 200 do bỏ ca t phải xử lý nên t muốn phải hiện những ca cần phải xử lý như này"):
//   quen_phat: HRM xếp ca, không chấm công, web KHÔNG ghi đi làm ca đó → hiện để anh xử lý (trước đây chỉ đếm "nghỉ thật, hai bên khớp" — sai, vì HRM đang phạt).
//              Không khoá file phiếu (em tự quyết). Mức phạt lấy từ L.phatQuen (null = file không cho biết mức; 0 = HRM không phạt ca đó → chỉ đếm ở phần để riêng).
//              Dòng mang `phat`, `phu` để bang_cong_hrm_nghi_tinh.js ghép với ca NGHỈ trên web.
import { HRM_CS, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.10.28';

export const GIO_LECH = 30;   // phút: giờ vào hoặc giờ ra hai bên chênh từ ngần này thì tính là lệch giờ
// 09/12 đêm (anh Tiến: "gập lệch giờ đi"): chỉ HIỆN thành dòng khi HRM ÍT giờ hơn web từ GIO_HIEN phút (nhân viên có thể thiệt);
// HRM nhiều giờ hơn, hoặc ít hơn dưới GIO_HIEN phút → rieng.gioNho (gập ở cuối bảng, không ô tích, không đếm).
export const GIO_HIEN = 60;
export const PS_NGAN = 60;   // phút: ca phát sinh HRM dài không quá ngần này thì không đem so
const CS_WEB = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k]));
export const CS_SO = { LHP: 1, 'ĐK': 2, HS: 3, LL: 4, LLB: 5 }, CA_SO = { 'Sáng': 1, 'Chiều': 2, 'Tối': 3 };
export const KIEU_SO = { thieu_hrm: 1, quen_cc: 1, doi_quan: 1, thieu_ra: 2, khac_cs: 3, khac_ca: 4, thua_hrm: 5, tm_trung: 6, gio_it: 7, gio_nhieu: 8, quen_phat: 9 };
const KHONG_KHOA = new Set(['gio_it', 'gio_nhieu', 'quen_phat']);
const tienP = (t) => (t ? ` ${t.toLocaleString('vi-VN')}đ` : '');
const lau = (p) => (p >= 60 ? `${Math.floor(p / 60)} giờ${p % 60 ? ` ${p % 60} phút` : ''}` : `${p} phút`);
const oW = (w, o = {}) => ({ cs: w.cs, ca: w.ca, in: w.in || '', out: w.out || '', tm: !!w.tm, lich: w.lich || '', r: w.r ?? null, ...o });   // cột WEB của một dòng
const oH = (h) => ({ cs: h.cs, ten: String(h.tenCa || '').trim(), tg: h.tg || '', vao: h.vao || '', ra: h.ra || '', quen: !!h.quen, gio: h.gio || 0 });   // cột HRM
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

const cot = (dau, t) => (dau || []).findIndex((h) => String(h ?? '').trim() === t);
const ymd = (d) => { const m = String(d ?? '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(d ?? '').slice(0, 10); };
const gioBam = (v) => { const m = String(v ?? '').match(/^\s*(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
const COT_CC = ['Ngày', 'Mã nhân viên', 'Chi nhánh', 'Ca làm việc', 'Trạng thái'];

// Đọc file "Bảng chấm công" của HRM (sheets = { tên trang: các dòng }): lấy trang có đủ cột Ngày · Mã nhân viên · Chi nhánh · Ca làm việc · Trạng thái
// ("Danh sách theo lịch làm việc"). Trả { ca: [{ ma, maGoc, ten, d, cs, tenCa, ps, tg, quen, vao, ra }], thang }.
export function docChamCongHrm(sheets) {
  const ca = []; let co = false;
  for (const rows of Object.values(sheets || {})) {
    const iDau = (rows || []).slice(0, 15).findIndex((r) => COT_CC.every((t) => cot(r, t) >= 0)); if (iDau < 0) continue; co = true;
    const h = rows[iDau], [iN, iM, iC, iCa, iTt] = COT_CC.map((t) => cot(h, t)), iT = cot(h, 'Nhân viên'), iLo = cot(h, 'Loại ca'), iTg = cot(h, 'Thời gian ca làm việc'), iV = cot(h, 'Giờ check-in'), iR = cot(h, 'Giờ check-out');
    for (const r of rows.slice(iDau + 1)) { if (!r?.[iM] || !r?.[iN]) continue;
      ca.push({ ma: maGon(r[iM]), maGoc: String(r[iM]).trim(), ten: String(r[iT] ?? '').trim(), d: ymd(r[iN]), cs: String(r[iC] ?? '').trim(), tenCa: String(r[iCa] ?? '').trim(),
        ps: /phát sinh/i.test(`${r[iLo] ?? ''} ${r[iCa] ?? ''}`), tg: String(r[iTg] ?? '').trim(), quen: /quên/i.test(String(r[iTt] ?? '')), vao: gioBam(r[iV]), ra: gioBam(r[iR]) }); }
  }
  if (!co) throw new Error('Không thấy trang "Danh sách theo lịch làm việc" — đây có phải file "Bảng chấm công" xuất từ HRM không?');
  return { ca, thang: [...new Set(ca.map((x) => x.d.slice(0, 7)))].sort() };
}

// W = app_bc_hrm_ca(tháng); L = docLuongHrm(file Báo cáo lương); cc = docChamCongHrm(...).ca gộp các file (null = không chọn Bảng chấm công);
// nguoi = danh sách nhân viên trên web ({employee_id, code, name});
// xong = các khoá đã tích "Đã xem, để nguyên". Trả { lech:[người{e, code, name, items}], rieng, dem, tong, conLech, caWeb, caHrm }.
export function soCaHrm(W, L, { thang = '', nguoi = [], xong = [], cc = null, ds = [], cov = [] } = {}) {
  if (!L?.caDu) throw new Error('Trang "Lương theo ca" của file thiếu cột Chi nhánh / Ca làm việc / Ngày nên chưa so ca được. Anh xuất lại file Báo cáo lương từ HRM.');
  const X = new Set(xong), trong = (d) => !thang || String(d).startsWith(thang);
  const nv = new Map(); for (const p of nguoi) nv.set(maGon(p.code), { e: p.employee_id, code: p.code, name: p.name });
  for (const w of W || []) nv.set(maGon(w.code), { e: w.e, code: w.code, name: w.name });
  for (const p of ds || []) { const g = maGon(p.code); if (p.code && !nv.has(g)) nv.set(g, { e: Number(p.employee_id ?? p.id), code: p.code, name: p.name }); }   // 10/12: nhân viên đang làm cả tháng không có dòng Bảng công mà HRM có ca → vẫn so (dòng "HRM có, web không", có nút Bù), không rơi vào "mã chỉ có trên HRM"
  const rieng = { tm: 0, tmCa: [], psNgan: 0, box: 0, quenNghi: 0, gioNho: [], quenPhat: [], ngoaiHrm: [], ngoaiWeb: [], thieuRa: [] }, dem = { khop: 0, thieu_ra: 0, thieu_hrm: 0, quen_cc: 0, doi_quan: 0, khac_cs: 0, khac_ca: 0, thua_hrm: 0, tm_trung: 0, gio_it: 0, gio_nhieu: 0, quen_phat: 0 };
  const nhom = new Map(), o = (g, d) => { const k = `${g}|${d}`; if (!nhom.has(k)) nhom.set(k, { g, d, hs: [], ws: [] }); return nhom.get(k); };
  let caHrm = 0, caWeb = 0;
  for (const r of L.ca) {
    if (!trong(r.d)) continue;
    if (psNgan(r)) { rieng.psNgan += 1; continue; }
    caHrm += 1; o(r.ma, r.d).hs.push({ ...r, cs: CS_WEB.get(String(r.cs).toLowerCase()) || r.cs, phu: phuCa(r), da: new Set() });
  }
  for (const w of W || []) { if (!trong(w.d)) continue; caWeb += 1; o(maGon(w.code), w.d).ws.push(w); }
  const coBox = (W || []).some((w) => w.cs === 'LLB');
  const ccNhom = new Map();   // mã|ngày → các dòng Bảng chấm công
  const PQ = L.phatQuen || null, soQ = new Map(), kQ = (r) => `${r.ma}|${r.d}|${String(r.csGoc ?? r.cs).toLowerCase()}`;   // mức HRM tự phạt một dòng quên chấm công: chia đều cho các dòng quên cùng ngày · chi nhánh
  const phatQ = (r) => { if (!PQ) return null; const t = PQ[kQ(r)]; return t ? Math.round(t / (soQ.get(kQ(r)) || 1)) : 0; };
  for (const r of cc || []) { if (!trong(r.d)) continue; const kh = khungThat(r); if (r.ps && kh && kh[1] - kh[0] <= PS_NGAN) continue;   // ca phát sinh rất ngắn: bỏ qua như bên Báo cáo lương
    const k = `${r.ma}|${r.d}`; if (!ccNhom.has(k)) ccNhom.set(k, []);
    if (r.quen) soQ.set(kQ(r), (soQ.get(kQ(r)) || 0) + 1);
    ccNhom.get(k).push({ ...r, csGoc: r.cs, cs: CS_WEB.get(String(r.cs).toLowerCase()) || r.cs, phu: phuCa(r), da: new Set() }); }
  const by = new Map(), khoa = new Set(), nHrm = new Map(), nWeb = new Map();
  const them = (g, kieu, d, cs, ca, text, sub, o = {}) => {
    const p = nv.get(g); if (!by.has(g)) by.set(g, { e: p.e, code: p.code, name: p.name, items: [] });
    let so = (CS_SO[cs] || 9) * 100 + (CA_SO[ca] || 0) * 10 + KIEU_SO[kieu], k = `lc:${p.e}:${String(d).replace(/-/g, '')}:${so}`;
    while (khoa.has(k)) { so += 1000; k = `lc:${p.e}:${String(d).replace(/-/g, '')}:${so}`; }
    khoa.add(k); dem[kieu] += 1; by.get(g).items.push({ k, kieu, d, cs, ca, text, sub, web: o.web || null, hrm: o.hrm || null, ghi: o.ghi || '', khoa: !KHONG_KHOA.has(kieu), xong: X.has(k), ...(o.x || {}) });
  };
  const gioW = (w) => (w.in ? ` ${w.in}–${w.out || '?'}` : ''), tenH = (h) => `${h.tenCa}${h.tg ? ` (${String(h.tg).replace(/\s*-\s*/, '–')})` : ''}`;
  const bamH = (h) => `HRM: vào ${h.vao || '?'}${h.ra ? ` – ra ${h.ra}` : ', chưa có giờ ra'}`;
  // quên bấm giờ ra = HRM tính 0 giờ (mất lương): ca thiếu giờ ra mà web không so được (mã chỉ có trên HRM, ca ở Box) vẫn ghi rõ từng ca
  // 10/12 anh Tiến (ngày 20 người trả tiền mặt làm hộ mà đối soát không hiện): ghi từng ca trả tiền mặt + làm hộ ai, để bước ③ hiện rõ
  const tenCv = (s) => String(s || '').replace(/^[^–]*–\s*/, '');
  const tmGhi = (w) => { rieng.tm += 1; const cs = (cov || []).filter((x) => Number(x.report_id) === Number(w.r) && Number(x.helper_id) === Number(w.e)), co = cs.filter((c) => c.absent_id);   // một người có thể làm hộ hai người trong cùng ca
    rieng.tmCa.push({ e: Number(w.e), code: w.code, name: w.name, d: w.d, cs: w.cs, ca: w.ca, in: w.in || '', out: w.out || '', r: w.r ?? null,
      ho: cs.length ? { ten: co.map((c) => tenCv(c.absent)).filter(Boolean).join(', '), nv: co.map((c) => String(c.absent || '')).filter(Boolean).join(' · '), ly: [...new Set(cs.map((c) => c.reason_label || c.reason || '').filter(Boolean))].join(', ') } : null }); };
  const raNgoai = (h) => { if (h.vao && !h.ra) rieng.thieuRa.push({ ma: h.maGoc, ten: h.ten, d: h.d, cs: h.cs, tenCa: String(h.tenCa).trim(), vao: h.vao }); };
  for (const { g, d, hs, ws } of nhom.values()) {
    if (!nv.has(g)) { const x = nWeb.get(g) || { ma: hs[0].maGoc, ten: hs[0].ten, so: 0 }; x.so += hs.length; nWeb.set(g, x); hs.forEach(raNgoai); continue; }   // mã chỉ có trên HRM
    if (!L.nv[g]) {   // người không có trong file HRM
      for (const w of ws) { if (w.tm) { tmGhi(w); continue; } const x = nHrm.get(g) || { code: w.code, name: w.name, so: 0 }; x.so += 1; nHrm.set(g, x); }
      continue;
    }
    let con = ws.filter((w) => !w.tm);
    const ghep = (dk, lam) => { con = con.filter((w) => { const h = hs.find((x) => dk(x, w)); if (!h) return true; lam(h, w); return false; }); };
    ghep((h, w) => h.cs === w.cs && h.phu.includes(w.ca) && !h.da.has(w.ca), (h, w) => { h.da.add(w.ca);
      if (h.ra) { dem.khop += 1; (h.ws ||= []).push(w); }
      else them(g, 'thieu_ra', d, w.cs, w.ca, `Bổ sung giờ ra trên HRM: ${w.cs} · ca ${w.ca}`, `${bamH(h)} nên HRM đang tính 0 giờ · web ghi${gioW(w) || ' có đi làm'}`, { web: oW(w), hrm: oH(h), ghi: 'HRM đang tính 0 giờ' }); });
    for (const h of hs) {   // ca hai bên đều có: so giờ vào đầu – giờ ra cuối (một dòng HRM có thể ứng với hai ca web liền nhau)
      const m = (h.ws || []).filter((w) => w.in && w.out).sort((a, b) => phut(a.in) - phut(b.in)); if (!m.length || !h.vao || !h.ra) continue;
      const wi = phut(m[0].in), wo = Math.max(...m.map((w) => (phut(w.out) < phut(w.in) ? phut(w.out) + 1440 : phut(w.out)))), hv = phut(h.vao), hr = phut(h.ra) < hv ? phut(h.ra) + 1440 : phut(h.ra);
      const dv = hv - wi, dr = hr - wo; if (Math.abs(dv) < GIO_LECH && Math.abs(dr) < GIO_LECH) continue;
      const it = dv >= GIO_LECH || dr <= -GIO_LECH, ca = m.map((w) => w.ca).join(' + '), cuoi = m.reduce((a, w) => ((phut(w.out) < phut(w.in) ? phut(w.out) + 1440 : phut(w.out)) === wo ? w : a), m[0]);
      const noi = [dv >= GIO_LECH ? `vào muộn hơn ${lau(dv)}` : dv <= -GIO_LECH ? `vào sớm hơn ${lau(-dv)}` : '', dr <= -GIO_LECH ? `ra sớm hơn ${lau(-dr)}` : dr >= GIO_LECH ? `ra muộn hơn ${lau(dr)}` : ''].filter(Boolean).join(' · ');
      if (!it || Math.max(dv, -dr) < GIO_HIEN) { const p = nv.get(g); rieng.gioNho.push({ code: p.code, name: p.name, d, cs: m[0].cs, ca, in: m[0].in, out: cuoi.out, vao: h.vao, ra: h.ra, noi, it }); continue; }
      them(g, it ? 'gio_it' : 'gio_nhieu', d, m[0].cs, m[0].ca, `${it ? 'HRM ít giờ hơn web' : 'HRM nhiều giờ hơn web'}: ${m[0].cs} · ca ${ca}`, `HRM ${noi} · web ghi ${m[0].in}–${cuoi.out} · ${bamH(h)}`, { web: oW(m[0], { ca, out: cuoi.out }), hrm: oH(h), ghi: `HRM ${noi} — có chấm công nên lấy theo giờ HRM`, x: { theoHrm: true, mot: m.length === 1 } }); }
    ghep((h, w) => !h.da.size && h.phu.includes(w.ca), (h, w) => { h.da.add(w.ca);
      const co = !!(h.vao && h.ra);   // 10/12 anh Tiến: ca HRM có chấm công thì lấy theo HRM (web ghi sai quán)
      them(g, 'khac_cs', d, w.cs, w.ca, co ? `HRM chấm công ở ${h.cs} — lấy theo HRM: ca ${w.ca} làm ở ${h.cs}, web đang ghi ${w.cs}` : `Sửa chi nhánh trên HRM: ca ${w.ca} làm ở ${w.cs}, HRM đang ghi ${h.cs}${h.ra ? '' : ' — và bổ sung giờ ra'}`, `web ghi ${w.cs}${gioW(w)} · ${bamH(h)}`, { web: oW(w), hrm: oH(h), x: co ? { theoHrm: true, mot: true } : {} }); });
    ghep((h, w) => !h.da.size && h.cs === w.cs, (h, w) => { h.da.add('*');
      const co = !!(h.vao && h.ra);   // 10/12: có chấm công → lấy theo HRM (khung Sửa không chuyển buổi được nên chỉ tích)
      them(g, 'khac_ca', d, w.cs, w.ca, co ? `HRM chấm công ${tenH(h)} ở ${w.cs} — lấy theo HRM, web đang ghi ca ${w.ca}` : `Sửa ca trên HRM: ở ${w.cs} làm ca ${w.ca}, HRM đang ghi ${tenH(h)}${h.ra ? '' : ' — và bổ sung giờ ra'}`, `web ghi ca ${w.ca}${gioW(w)} · ${bamH(h)}`, { web: oW(w), hrm: oH(h), x: co ? { theoHrm: true } : {} }); });
    const cs0 = ccNhom.get(`${g}|${d}`) || [];
    for (const w of con) { const viec = `${w.cs} · ca ${w.ca}${gioW(w)}`, dung = (x) => x.cs === w.cs && x.phu.includes(w.ca) && !x.da.has(w.ca);
      if (!cc) { them(g, 'thieu_hrm', d, w.cs, w.ca, `Thêm công trên HRM: ${viec}`, 'web ghi có đi làm, HRM chưa có ca này', { web: oW(w), ghi: w.lich ? `Lịch ở ${w.lich} nhưng về ${w.cs} làm — trên HRM ca này có thể vẫn nằm ở ${w.lich}` : '' }); continue; }
      const q = cs0.find((x) => x.quen && dung(x));
      if (q) { q.da.add(w.ca); them(g, 'quen_cc', d, w.cs, w.ca, `Bổ sung chấm công trên HRM: ${viec}`, 'HRM đã xếp ca này nhưng chưa chấm công (Quên chấm công) · web ghi có đi làm', { web: oW(w), hrm: oH(q), ghi: phatQ(q) === 0 ? '' : `HRM đang phạt quên chấm công${tienP(phatQ(q))} — bổ sung chấm công thì hết phạt`, x: { phat: phatQ(q) } }); continue; }
      const co = cs0.find((x) => !x.quen && x.vao && x.ra && dung(x));
      if (co) { co.da.add(w.ca); them(g, 'thieu_hrm', d, w.cs, w.ca, `Xuất lại Báo cáo lương: Bảng chấm công đã có công ${w.cs} · ca ${w.ca}`, `Bảng chấm công: vào ${co.vao} – ra ${co.ra} · file Báo cáo lương anh chọn chưa có ca này (xuất trước khi bổ sung công?)`, { web: oW(w), hrm: oH(co), ghi: 'Bảng chấm công đã có công, Báo cáo lương chưa có' }); continue; }
      // xếp lịch quán này nhưng về quán khác làm cùng buổi (anh Tiến 09/12: "xếp làm Lela nhưng về LHP làm cần ghi rõ hơn"): web biết chắc (w.lich, tệp 300), HRM vẫn để ca ở quán cũ → chỉ rõ chuyển ca
      const ql = w.lich ? cs0.find((x) => x.quen && x.cs === w.lich && x.phu.includes(w.ca) && !x.da.size) : null;
      if (ql) { ql.da.add('*'); const t = phatQ(ql);
        them(g, 'doi_quan', d, w.cs, w.ca, `Sửa trên HRM: chuyển ca ${w.ca} từ ${w.lich} sang ${w.cs} rồi bổ sung chấm công${gioW(w)}`, `web ghi lịch ở ${w.lich}, về ${w.cs} làm · HRM vẫn xếp ${w.lich} · ${String(ql.tenCa).trim()}, chưa chấm công`,
          { web: oW(w), hrm: oH(ql), ghi: `Lịch ở ${w.lich} nhưng về ${w.cs} làm — HRM vẫn để ca ở ${w.lich} nên báo quên chấm công${t === 0 ? '' : ` · HRM đang phạt ca đó${tienP(t)} — chuyển ca và chấm công xong thì hết phạt`}`, x: { phat: t } }); continue; }
      const q2 = cs0.find((x) => x.quen && !x.da.size && !con.some((v) => v !== w && x.cs === v.cs && x.phu.includes(v.ca))); if (q2) q2.da.add('*');   // dòng quên đã ứng đúng một ca web khác trong ngày thì để cho ca đó
      them(g, 'thieu_hrm', d, w.cs, w.ca, `Thêm ca và chấm công trên HRM: ${viec}`, q2 ? `web ghi có đi làm, HRM chưa xếp ca này · hôm đó HRM xếp ${q2.cs} · ${q2.tenCa} nhưng chưa chấm công — có thể xếp nhầm chi nhánh / ca` : 'web ghi có đi làm, HRM chưa xếp ca này (Bảng chấm công cũng không có)', { x: q2 ? { phat: phatQ(q2) } : null, web: oW(w), ghi: q2 ? `hôm đó HRM xếp ${q2.cs} · ${q2.tenCa} nhưng chưa chấm công — có thể xếp nhầm chi nhánh / ca${phatQ(q2) === 0 ? '' : ` · HRM đang phạt ca quên chấm công đó${tienP(phatQ(q2))}`}` : '' }); }
    for (const w of ws.filter((x) => x.tm)) {
      const h = hs.find((x) => !x.da.size && x.phu.includes(w.ca));
      if (!h) { tmGhi(w); continue; }
      h.da.add(w.ca); them(g, 'tm_trung', d, w.cs, w.ca, `Kiểm tra: ca trả tiền mặt nhưng HRM cũng có công — ${w.cs} · ca ${w.ca}`, `dễ trả hai lần · HRM ghi ${h.cs} · ${tenH(h)} · ${bamH(h)}`, { web: oW(w), hrm: oH(h), ghi: 'dễ trả hai lần' });
    }
    for (const h of hs) {
      if (h.da.size) continue;
      if (h.cs === 'LLB' && !coBox) { rieng.box += 1; raNgoai(h); continue; }
      them(g, 'thua_hrm', d, h.cs, h.phu[0] || '', `Kiểm tra: HRM có công ${h.cs} · ${tenH(h)}, web không ghi đi làm`, `${bamH(h)}${h.gio ? ` · ${h.gio.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} giờ` : ''}`, { hrm: oH(h) });
    }
  }
  // HRM xếp ca, không ai chấm công, web cũng không ghi đi làm ca đó → nghỉ thật, hai bên khớp: chỉ đếm, không tính là lệch
  for (const [k, rows] of ccNhom) { const g = k.split('|')[0], ws = nhom.get(k)?.ws || [];
    for (const r of rows) { if (!r.quen || r.da.size || ws.some((w) => w.cs === r.cs && r.phu.includes(w.ca))) continue;
      const t = phatQ(r); if (t === 0) { rieng.quenNghi += 1; continue; }   // HRM không phạt ca này
      if (!nv.has(g)) { rieng.quenPhat.push({ ma: r.maGoc, ten: r.ten, d: r.d, cs: r.cs, tenCa: String(r.tenCa).trim(), phat: t }); continue; }   // mã chỉ có trên HRM: web không có người này, kê riêng từng ca
      them(g, 'quen_phat', r.d, r.cs, r.phu[0] || '', `HRM đang phạt quên chấm công${tienP(t)}: ${r.cs} · ${String(r.tenCa).trim()}`, 'HRM xếp ca này nhưng không có chấm công · web không ghi đi làm ca này',
        { hrm: oH(r), ghi: 'Web không có ca này, cũng không ghi nghỉ. Không phải ca của người này thì xoá ca khỏi lịch HRM; có đi làm thật thì bổ sung trên web và chấm công trên HRM.', x: { phat: t, phu: r.phu } }); } }
  const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });
  const lech = [...by.values()].sort((a, b) => xep(a.code, b.code));
  lech.forEach((p) => p.items.sort((a, b) => String(a.d).localeCompare(String(b.d)) || a.k.localeCompare(b.k)));
  rieng.gioNho.sort((a, b) => xep(a.code, b.code) || String(a.d).localeCompare(String(b.d)));
  rieng.thieuRa.sort((a, b) => xep(a.ma, b.ma) || String(a.d).localeCompare(String(b.d))); rieng.quenPhat.sort((a, b) => xep(a.ma, b.ma) || String(a.d).localeCompare(String(b.d)));
  rieng.ngoaiHrm = [...nHrm.values()].sort((a, b) => xep(a.code, b.code)); rieng.ngoaiWeb = [...nWeb.values()].sort((a, b) => xep(a.ma, b.ma));
  const tat = lech.flatMap((p) => p.items);
  // conLech = lệch CA chưa xử lý (khoá file phiếu) · conGio = lệch GIỜ chưa xem (không khoá)
  return { lech, rieng, dem, tong: tat.length, tongCa: tat.filter((i) => i.khoa).length, conLech: tat.filter((i) => i.khoa && !i.xong).length, conGio: tat.filter((i) => !i.khoa && !i.xong && i.kieu !== 'quen_phat').length, caWeb, caHrm, coCc: !!cc };
}
