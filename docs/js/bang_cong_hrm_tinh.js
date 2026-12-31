// Bảng công › thẻ "Việc cần làm trên HRM" (anh Tiến chốt 09/12/2026): gom mọi phiếu anh tự lập trên HRM, theo từng người.
// Chỉ bày lại số của Bảng công (app_bang_cong) + app_bc_hrm (tệp 296) — KHÔNG tính lại giờ, x2, trừ, phạt.
//   · x2  : người làm thay được x2 → phiếu cộng tiền (giờ x2 × lương giờ, anh tự nhân trên HRM).
//   · tru : người nghỉ "Nhờ quản lý tìm" → trừ đúng bằng tiền phiếu x2 của người thay; người thay không x2 → trừ 150.000đ (chỉ ghi chữ, web không đổi luật).
//   · phat: phạt bỏ ca. Phiếu ghi cơ sở của ca: x2 ở cơ sở nào thì trừ / phạt lấy từ lương cơ sở đó.
//   · am  : trừ âm tiền (phiếu trừ lương của ca).
//   · tc  : phụ cấp thông ca khác chi nhánh (HRM chỉ tự cộng 25.000đ / ngày khi làm 2 ca CÙNG chi nhánh). Anh Tiến 09/12:
//           tổng giờ làm trong ngày từ 8 tiếng; 2 chi nhánh → mỗi chi nhánh 12.500đ; 3 chi nhánh → mỗi ca 20.000đ;
//           ngày đã có chi nhánh đủ 2 ca thì bỏ (HRM tự cộng).
//           Người trả lương tiền mặt (kể cả trả tiền mặt cả tháng theo ca) không có phụ cấp thông ca (anh Tiến 11/12).
//   · tay_c / tay_t: khoản cộng / trừ NHẬP TAY (tệp 299, anh Tiến 09/12: "thêm 1 khoản … nhanh vào trang này, ví dụ tiền mở cửa sớm") — X.khoan = [{ id, e, d, cs, cong, tien, ly_do }];
//           khoá `kt:<id>`, vào file phiếu cộng / trừ của cơ sở đã chọn, ghi chú phiếu = lý do anh gõ.
// Người trả lương tiền mặt / người ngoài và x2 của ca trả tiền mặt → để riêng (không lập trên HRM).
import { lyDoX2 } from './x2_ly_do_tinh.js?v=2026.12.31.1';   // 30/12: x2 luôn có lý do (web tự ghi)

export const TRU_KHONG_X2 = 150000, TC_GIO = 8, TC_HAI = 12500, TC_BA = 20000;

const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const tien = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const ten = (s) => String(s || '').replace(/^\S+\s+–\s+/, '');   // "NV12 – Tên" → "Tên"
// Trả tiền mặt CẢ THÁNG theo ca (mọi giờ đều ở ca trả tiền mặt, HRM không có ca nào — vd người đã nghỉ): như người trả lương tiền mặt (anh Tiến 11/12: người đã nghỉ, trả tiền mặt cả tháng mà vẫn bị lập phiếu thông ca trên HRM)
const hetTm = (r) => !!r && Number(r.tm_ca) > 0 && Number(r.hours) - (Number(r.tm_hours) || 0) <= 0;

export function phieuHrm(D, X) {
  const rows = D?.rows || [], covers = D?.covers || [];
  const NN = new Set((X?.ngoai || []).map(Number)), tmCover = new Set((X?.tm_cover || []).map(Number)), xong = new Set(X?.xong || []);
  const by = new Map();
  const nguoi = (id, nhan) => {
    const k = Number(id); if (!by.has(k)) {
      const r = rows.find((x) => Number(x.employee_id) === k);
      by.set(k, { employee_id: k, code: r?.code || String(nhan || '').split(' – ')[0], name: r?.name || ten(nhan), tienMat: !!(r?.pay_cash) || NN.has(k) || hetTm(r), items: [] });
    }
    return by.get(k);
  };
  const them = (id, nhan, it) => { const p = nguoi(id, nhan); it.xong = xong.has(it.k); it.dy = xong.has(`d${it.k}`); p.items.push(it); };   // xong = dấu cũ "đã làm" · dy = đã tích đồng ý lập (10/12)
  for (const c of covers) {
    if (!c.approved) continue;
    const noi = { date: c.date, branch: c.branch, shift: c.shift };
    const coX2 = !!(c.x2 && c.helper && c.thay_tinh !== false);
    const truNho = !!(c.absent_id && c.nghi_tinh !== false && c.reason === 'nho_ql');
    if (coX2 && c.helper_id && !c.outsider) {
      const tm = tmCover.has(Number(c.id));
      them(c.helper_id, c.helper, { k: `x2:${c.id}`, loai: 'x2', ...noi, gio: Number(c.hours) || 0, tm, thay: ten(c.absent), lyDo: c.reason_label, ly: c.reason,
        text: `Cộng x2: ${lyDoX2({ nghi: ten(c.absent), ly: c.reason, lyLabel: c.reason_label })} · ${h2(c.hours)} giờ`,
        sub: [c.absent ? `làm thay ${ten(c.absent)}` : 'làm thêm', c.reason_label, truNho ? `${ten(c.absent)} bị trừ bằng tiền phiếu này` : 'quán chịu', tm ? 'ca trả tiền mặt — đã tính ở Trả tiền mặt, không lập trên HRM' : ''].filter(Boolean).join(' · ') });
    }
    if (truNho) {
      them(c.absent_id, c.absent, coX2
        ? { k: `tru:${c.id}`, loai: 'tru', ...noi, theo: { emp: c.helper_id ? Number(c.helper_id) : null, gio: Number(c.hours) || 0, ten: ten(c.helper) }, text: `Trừ bằng tiền phiếu x2 của ${ten(c.helper)}`, sub: `${ten(c.helper)} x2 ${h2(c.hours)} giờ · Nhờ quản lý tìm · lấy từ lương ${c.branch}` }
        : { k: `tru:${c.id}`, loai: 'tru', ...noi, tien: TRU_KHONG_X2, text: `Trừ ${tien(TRU_KHONG_X2)}đ`, sub: `Nhờ quản lý tìm, người thay không x2${c.helper ? ` (${ten(c.helper)})` : ''} · lấy từ lương ${c.branch}` });
    }
    if (c.absent_id && c.nghi_tinh !== false && Number(c.fine) > 0) {
      them(c.absent_id, c.absent, { k: `phat:${c.id}`, loai: 'phat', ...noi, tien: Number(c.fine), text: `Phạt bỏ ca ${tien(c.fine)}đ`,
        sub: `lấy từ lương ${c.branch}${coX2 ? ` · x2 của ${ten(c.helper)} quán chịu` : ''}` });
    }
  }
  for (const r of rows) {
    const dem = {};
    for (const x of r.am || []) {
      const n = (dem[x.report_id] = (dem[x.report_id] || 0) + 1);
      them(r.employee_id, `${r.code} – ${r.name}`, { k: `am:${r.employee_id}:${x.report_id}:${n}`, loai: 'am', date: x.date, branch: x.branch, shift: x.shift, tien: Number(x.tien) || 0,
        text: `Trừ âm tiền ${tien(x.tien)}đ`, sub: [x.item, `lấy từ lương ${x.branch}`].filter(Boolean).join(' · '), report_id: x.report_id });
    }
  }
  for (const t of X?.thong_ca || []) {
    const ca = t.ca || [], dem = {}; ca.forEach((x) => { dem[x.branch] = (dem[x.branch] || 0) + 1; });
    const cs = Object.keys(dem), gio = ca.reduce((a, x) => a + (Number(x.gio) || 0), 0);
    if (cs.length < 2 || Object.values(dem).some((n) => n >= 2) || gio < TC_GIO) continue;   // cùng chi nhánh đủ 2 ca: HRM tự cộng · chưa đủ 8 tiếng: không được
    { const r = rows.find((x) => Number(x.employee_id) === Number(t.employee_id)); if (r?.pay_cash || NN.has(Number(t.employee_id)) || hetTm(r)) continue; }   // người trả tiền mặt: không có phụ cấp thông ca (anh Tiến 11/12)
    const muc = cs.length === 2 ? TC_HAI : TC_BA, ngay = String(t.date).replace(/-/g, '');
    const ke = ca.map((x) => `${x.branch} ca ${x.shift}${x.in ? ` ${x.in}–${x.out || '?'}` : ''}`).join(' · ');
    for (const x of ca) them(t.employee_id, '', { k: `tc:${t.employee_id}:${ngay}:${x.report_id}`, loai: 'tc', date: t.date, branch: x.branch, shift: x.shift, tien: muc,
      text: `Phụ cấp thông ca ${tien(muc)}đ`, sub: `làm ${cs.length} chi nhánh trong ngày (${h2(gio)} giờ): ${ke} · tính vào lương ${x.branch}` });
  }
  for (const k of X?.khoan || []) them(k.e, '', { k: `kt:${k.id}`, loai: k.cong ? 'tay_c' : 'tay_t', date: k.d, branch: k.cs, shift: '', tien: Number(k.tien) || 0, lyDo: k.ly_do || '',
    text: `${k.cong ? 'Cộng' : 'Trừ'} ${tien(k.tien)}đ — ${k.ly_do || ''}`, sub: `Nhập tay${k.by ? ` · ${k.by}` : ''} · ${k.cong ? 'cộng vào' : 'trừ vào'} lương ${k.cs}` });
  const ds = [...by.values()].filter((p) => p.items.length);
  ds.forEach((p) => p.items.sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.k.localeCompare(b.k)));
  ds.sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true }));
  const hrm = ds.filter((p) => !p.tienMat), tm = ds.filter((p) => p.tienMat);
  const viec = hrm.flatMap((p) => p.items.filter((i) => !i.tm));
  return { hrm, tm, tong: viec.length, daXong: viec.filter((i) => i.xong).length, choDuyet: covers.filter((c) => !c.approved).length,
    dem: { x2: viec.filter((i) => i.loai === 'x2').length, tru: viec.filter((i) => i.loai === 'tru').length, phat: viec.filter((i) => i.loai === 'phat').length, am: viec.filter((i) => i.loai === 'am').length, tc: viec.filter((i) => i.loai === 'tc').length, tay: viec.filter((i) => i.loai === 'tay_c' || i.loai === 'tay_t').length } };
}

// ---------- Xuất file nhập phiếu cộng / trừ tiền của HRM (anh Tiến chốt 09/12: "làm thẳng") ----------
// HRM: mỗi chi nhánh một file, mỗi phiếu một dòng. Lương giờ lấy từ file "Báo cáo lương" của HRM (không lưu trên web).
export const HRM_CS = { LHP: 'Milano coffee LHP', 'ĐK': 'Milano Coffee Đông Khê', HS: 'Milano Coffee Hồ Sen', LL: 'LeLa Cafe', LLB: 'LELA WORKING BOX' };
export const maGon = (c) => String(c ?? '').trim().replace(/^0+(?=.)/, '').toUpperCase();   // "002" ↔ "2"
const dmyDay = (d) => { const [y, m, n] = String(d).split('-'); return `${n}/${m}/${y}`; };
// Kỳ lương của phiếu = cả tháng của ngày phiếu: 01 → ngày cuối tháng (anh Tiến 11/12: "kỳ lương để từ ngày 01-30")
const kyLuong = (d) => { const [y, m] = String(d).split('-'), cuoi = new Date(Date.UTC(+y, +m, 0)).getUTCDate(); return [`01/${m}/${y}`, `${String(cuoi).padStart(2, '0')}/${m}/${y}`]; };
const ymd = (d) => { const m = String(d ?? '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(d ?? '').slice(0, 10); };
const soN = (v) => { if (typeof v === 'number') return v; let t = String(v ?? '').replace(/[^\d,.-]/g, ''); if (!t) return 0;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');   // 1.234.567,5
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');             // 1,234,567.5
  else t = t.replace(',', '.');
  return Number(t) || 0; };
const cot = (dau, ...tenCot) => { for (const t of tenCot) { const i = (dau || []).findIndex((h) => String(h ?? '').trim() === t); if (i >= 0) return i; } return -1; };   // tên đứng trước được ưu tiên

// Đọc file "Báo cáo lương" của HRM. sheets = { tên trang: mảng dòng }. Trả lương giờ từng mã, mã + tên như HRM ghi, và các phiếu đã có.
export function docLuongHrm(sheets) {
  const nv = {}, phieu = [], caHrm = []; let caDu = false, phatGv = null, coTien = false, ngayTien = null, coQuen = false;
  const ghi = (ma, o) => { const k = maGon(ma); if (!k) return null; nv[k] ||= { ma: String(ma).trim(), ten: '', email: '', luong: {}, ngay: {} }; Object.assign(nv[k], Object.fromEntries(Object.entries(o).filter(([, v]) => v))); return nv[k]; };
  const ca = sheets['Lương theo ca'] || [];
  if (ca.length) { const h = ca[0], iM = cot(h, 'Mã nhân viên'), iT = cot(h, 'Nhân viên'), iN = cot(h, 'Ngày'), iL = cot(h, 'Mức lương tính công', 'Lương cơ bản');
    if (iM < 0 || iL < 0) throw new Error('Trang "Lương theo ca" thiếu cột Mã nhân viên / Mức lương tính công.');
    const iC = cot(h, 'Chi nhánh'), iCa = cot(h, 'Ca làm việc'), iLo = cot(h, 'Loại ca'), iTg = cot(h, 'Thời gian ca làm việc'), iV = cot(h, 'Giờ check-in thực tế'), iR = cot(h, 'Giờ check-out thực tế'), iG = cot(h, 'Số giờ làm việc quy đổi');
    caDu = iC >= 0 && iCa >= 0 && iN >= 0;
    const iLg = cot(h, 'Lương'), iPc = cot(h, 'Phụ cấp ca'), iTn = cot(h, 'Thực nhận'), iLnv = cot(h, 'Loại nhân viên'), iPh = h.map((t, i) => (/^Phạt\s/.test(String(t ?? '').trim()) ? i : -1)).filter((i) => i >= 0);
    coTien = iLg >= 0;   // 10/12 Bảng lương theo ngày: tiền của từng ca (lương, các khoản phạt, phụ cấp ca, thực nhận)
    const iGv = cot(h, 'Phạt Không hoàn thành giao việc'); if (iGv >= 0) phatGv = [];
    const iQi = cot(h, 'Phạt Quên checkin'), iQo = cot(h, 'Phạt Quên checkout'); coQuen = iQi >= 0 || iQo >= 0;   // anh Tiến 11/12: quên check-in / check-out phạt 20.000đ một lần — giữ riêng để báo cáo quên chấm công (vẫn cộng trong phat)   // anh Tiến 10/12: hiện phạt "Không hoàn thành giao việc" ở bước ②
    const gioBam = (v) => { const m = String(v ?? '').match(/^\s*(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
    // 16/12 chi tiết từng ca như trang "Lương theo ca" của HRM (anh Tiến: "hiện được đầy đủ thông tin như hrm chính") — KHÔNG giữ lương cơ bản, wifi chấm công.
    // ct = { muon, som (phút), pMuon, pSom, pGv (đồng), nguon, suaBoi, suaNgay, bsBoi, bsNgay, vaoSua, raSua, lyDo, ghiChu } — bỏ khoản rỗng / 0; file không có cột chi tiết (file cũ) → không có ct
    const iMu = cot(h, 'Số giờ đi muộn'), iSo = cot(h, 'Số giờ về sớm'), iPm = cot(h, 'Phạt Đi muộn'), iPs = cot(h, 'Phạt Về sớm'), iNg = cot(h, 'Nguồn'), iSb = cot(h, 'Người sửa'), iSn = cot(h, 'Ngày sửa'),
      iBb = cot(h, 'Người bổ sung'), iBn = cot(h, 'Ngày bổ sung'), iVs = cot(h, 'Giờ check-in chỉnh sửa'), iRs = cot(h, 'Giờ check-out chỉnh sửa'), iLd = cot(h, 'Lý do chỉnh sửa'), iGc = cot(h, 'Ghi chú');
    const coCt = [iMu, iSo, iNg, iSb, iBb, iLd].some((i) => i >= 0);
    const phutO = (v) => { const m = String(v ?? '').match(/^\s*(\d+):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : 0; };
    const chuO = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : ''), soO = (r, i) => (i >= 0 ? soN(r[i]) : 0);
    const ctCa = (r) => Object.fromEntries(Object.entries({ muon: iMu >= 0 ? phutO(r[iMu]) : 0, som: iSo >= 0 ? phutO(r[iSo]) : 0, pMuon: soO(r, iPm), pSom: soO(r, iPs), pGv: soO(r, iGv),
      nguon: chuO(r, iNg), suaBoi: chuO(r, iSb), suaNgay: chuO(r, iSn), bsBoi: chuO(r, iBb), bsNgay: chuO(r, iBn), vaoSua: iVs >= 0 ? gioBam(r[iVs]) : '', raSua: iRs >= 0 ? gioBam(r[iRs]) : '',
      lyDo: chuO(r, iLd), ghiChu: chuO(r, iGc) }).filter(([, v]) => v));
    for (const r of ca.slice(1)) { if (!r?.[iM]) continue; const x = ghi(r[iM], { ten: String(r[iT] ?? '').trim() }), l = soN(r[iL]);
      if (x && caDu) caHrm.push({ ma: maGon(r[iM]), maGoc: String(r[iM]).trim(), ten: String(r[iT] ?? '').trim(), d: ymd(r[iN]), cs: String(r[iC] ?? '').trim(), tenCa: String(r[iCa] ?? '').trim(),
        ps: /phát sinh/i.test(`${r[iLo] ?? ''} ${r[iCa] ?? ''}`), tg: String(r[iTg] ?? '').trim(), vao: gioBam(r[iV]), ra: gioBam(r[iR]), gio: parseFloat(String(r[iG] ?? '').replace(',', '.')) || 0,
        ...(coTien ? { luong: soN(r[iLg]), phat: iPh.reduce((a, i) => a + soN(r[i]), 0), pc: iPc >= 0 ? soN(r[iPc]) : 0, thuc: iTn >= 0 ? soN(r[iTn]) : 0, muc: l, ft: iLnv >= 0 && /toàn thời gian/i.test(String(r[iLnv] ?? '')), qi: iQi >= 0 ? soN(r[iQi]) : 0, qo: iQo >= 0 ? soN(r[iQo]) : 0 } : {}), ...(coCt ? { ct: ctCa(r) } : {}) });
      if (phatGv && soN(r[iGv]) > 0) phatGv.push({ ma: maGon(r[iM]), maGoc: String(r[iM]).trim(), ten: String(r[iT] ?? '').trim(), d: ymd(r[iN]), cs: String(r[iC] ?? '').trim(), tenCa: String(r[iCa] ?? '').trim(), tien: soN(r[iGv]) });
      if (!x || l <= 0) continue;
      x.luong[l] = (x.luong[l] || 0) + 1; if (iN >= 0 && r[iN]) x.ngay[ymd(r[iN])] = l; } }
  for (const [tenTrang, rows] of Object.entries(sheets)) {   // trang tổng: bổ sung người không có ca nào ở trang theo ca
    if (tenTrang === 'Lương theo ca' || tenTrang.startsWith('Phiếu')) continue;
    const iDau = rows.findIndex((r) => cot(r, 'Mã nhân viên') >= 0 && cot(r, 'Lương cơ bản') >= 0); if (iDau < 0) continue;
    const h = rows[iDau], iM = cot(h, 'Mã nhân viên'), iT = cot(h, 'Nhân viên'), iL = cot(h, 'Lương cơ bản');
    for (const r of rows.slice(iDau + 1)) { if (!r?.[iM]) continue; const x = ghi(r[iM], { ten: String(r[iT] ?? '').trim() }), l = soN(r[iL]); if (x && l > 0 && !Object.keys(x.luong).length) x.luong[l] = 1; } }
  const pp = Object.entries(sheets).find(([t]) => t.startsWith('Phiếu cộng tiền'))?.[1] || [];
  if (pp.length) { const h = pp[0], iM = cot(h, 'Mã nhân viên'), iLo = cot(h, 'Loại phiếu'), iN = cot(h, 'Ngày áp dụng'), iG = cot(h, 'Giá trị'), iP = cot(h, 'Phạm vi'), iTe = cot(h, 'Tên phiếu'), iGc = cot(h, 'Ghi chú'), iNv = cot(h, 'Nhân viên');
    const chu = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '');
    for (const r of pp.slice(1)) if (r?.[iM]) phieu.push({ ma: maGon(r[iM]), maGoc: String(r[iM]).trim(), tru: /trừ/i.test(String(r[iLo] ?? '')), ngay: ymd(r[iN]), tien: soN(r[iG]), cs: String(r[iP] ?? '').trim(),
      loai: chu(r, iLo), ten: chu(r, iTe), ghi: chu(r, iGc), nv: chu(r, iNv) }); }
  // Mức HRM TỰ PHẠT ca có lịch mà không chấm công (anh Tiến 09/12): trang "Lương theo ngày" có Tổng số tiền phạt của ngày · chi nhánh;
  // trừ đi các khoản phạt đã ghi theo ca (cột "Phạt …" của "Lương theo ca": đi muộn, về sớm…) thì còn lại là phạt quên chấm công cả ca.
  // phatQuen = { 'mã|ngày|chi nhánh (chữ thường)': tiền } — null khi file không có trang / cột này (không biết mức).
  let phatQuen = null; const ng = sheets['Lương theo ngày'] || [], iDn = ng.slice(0, 15).findIndex((r) => cot(r, 'Tổng số tiền phạt') >= 0 && cot(r, 'Mã nhân viên') >= 0);
  if (iDn >= 0) { const h = ng[iDn], iM = cot(h, 'Mã nhân viên'), iN = cot(h, 'Ngày'), iC = cot(h, 'Chi nhánh'), iP = cot(h, 'Tổng số tiền phạt'), kq = (m, n, c) => `${maGon(m)}|${ymd(n)}|${String(c ?? '').trim().toLowerCase()}`;
    if (iN >= 0 && iC >= 0) { phatQuen = {};
      for (const r of ng.slice(iDn + 1)) { const p = soN(r?.[iP]); if (r?.[iM] && p > 0) { const k = kq(r[iM], r[iN], r[iC]); phatQuen[k] = (phatQuen[k] || 0) + p; } }
      const hc = ca[0] || [], jM = cot(hc, 'Mã nhân viên'), jN = cot(hc, 'Ngày'), jC = cot(hc, 'Chi nhánh'), jP = hc.map((t, i) => (/^Phạt\s/.test(String(t ?? '').trim()) ? i : -1)).filter((i) => i >= 0);
      if (jM >= 0 && jN >= 0 && jC >= 0) for (const r of ca.slice(1)) { if (!r?.[jM]) continue; const s = jP.reduce((a, i) => a + soN(r[i]), 0), k = kq(r[jM], r[jN], r[jC]); if (s > 0 && k in phatQuen) phatQuen[k] -= s; }
      for (const k of Object.keys(phatQuen)) if (!(phatQuen[k] > 0)) delete phatQuen[k]; } }
  // 10/12 Bảng lương theo ngày: tiền HRM tính cho từng người · ngày · chi nhánh (trang "Lương theo ngày") — ngayTien = { 'mã|ngày|chi nhánh (chữ thường)': { gio, luong, pc, cong, phat, tru, thuc } }, chỉ giữ dòng có số
  { const iD2 = ng.slice(0, 15).findIndex((r) => cot(r, 'Mã nhân viên') >= 0 && cot(r, 'Lương ngày') >= 0 && cot(r, 'Chi nhánh') >= 0 && cot(r, 'Ngày') >= 0);
    if (iD2 >= 0) { const h = ng[iD2], iM = cot(h, 'Mã nhân viên'), iN = cot(h, 'Ngày'), iC = cot(h, 'Chi nhánh'), c = (t) => cot(h, t), I = { gio: c('Giờ tính lương'), luong: c('Lương ngày'), pc: c('Tổng số tiền phụ cấp'), cong: c('Phiếu cộng tiền'), phat: c('Tổng số tiền phạt'), tru: c('Phiếu trừ tiền'), thuc: c('Thực nhận') };
      ngayTien = {};
      for (const r of ng.slice(iD2 + 1)) { if (!r?.[iM]) continue; const o = Object.fromEntries(Object.entries(I).map(([k, i]) => [k, i >= 0 ? (k === 'gio' ? parseFloat(String(r[i] ?? '').replace(',', '.')) || 0 : soN(r[i])) : 0]));
        if (Object.values(o).some((v) => v)) ngayTien[`${maGon(r[iM])}|${ymd(r[iN])}|${String(r[iC] ?? '').trim().toLowerCase()}`] = o; } } }
  if (!Object.keys(nv).length) throw new Error('Không đọc được lương giờ — đây có phải file "Báo cáo lương" xuất từ HRM không?');
  const thang = [...new Set(Object.values(nv).flatMap((x) => Object.keys(x.ngay).map((d) => d.slice(0, 7))))].filter((t) => /^\d{4}-\d\d$/.test(t)).sort();
  return { nv, phieu, thang, ca: caHrm, caDu, phatQuen, phatGv, docPhieu: 2, coTien, ngayTien, coQuen };   // coQuen: file có cột Phạt Quên checkin / checkout (file lưu trước 11/12 không có — phải tải lại)   // docPhieu: file đọc theo cách 10/12 (có Tên phiếu, Ghi chú, phạt giao việc) — file lưu trước đó không có   // thang: các tháng có ca trong file (web báo khi chọn nhầm tháng) · ca: từng dòng "Lương theo ca" để so ca với web (bang_cong_hrm_ca_tinh.js)
}
// Lương giờ của một mã vào một ngày: lấy mức của đúng ngày đó, không có thì mức dùng nhiều nhất. Lương tháng (từ 1 triệu) → không tính được.
export function luongGio(L, ma, ngay) {
  const x = L?.nv?.[maGon(ma)]; if (!x) return null;
  const l = x.ngay[ngay] || Number(Object.entries(x.luong).sort((a, b) => b[1] - a[1])[0]?.[0]) || 0;
  return l > 0 && l < 1000000 ? l : null;
}
// Đọc file mẫu phiếu của HRM (cột Mã NV · Email NV · Họ tên NV) hoặc file "Danh sách nhân viên" của HRM (cột Mã · Email · Nhân viên — anh Tiến 11/12) → { mã gọn: { ma, email, ten } }
export function docMauHrm(rows) {
  const h = rows?.[0] || [], iM = cot(h, 'Mã NV', 'Mã'), iE = cot(h, 'Email NV', 'Email'), iT = cot(h, 'Họ tên NV', 'Nhân viên'), o = {};
  if (iM < 0) throw new Error('File không có cột "Mã NV" / "Mã" — chọn file Danh sách nhân viên hoặc file mẫu phiếu cộng / trừ tiền tải từ HRM.');
  for (const r of rows.slice(1)) if (r?.[iM]) o[maGon(r[iM])] = { ma: String(r[iM]).trim(), email: String(r[iE] ?? '').trim(), ten: String(r[iT] ?? '').trim() };
  return o;
}
// Khoá "đồng ý lập phiếu" (anh Tiến 10/12: tích = lên phiếu, chưa tích chưa vào file). Khoá cũ x2: / tru: … nghĩa "đã làm trên HRM" — không còn tác dụng.
export const dyK = (k) => `d${k}`;
// Trạng thái từng phiếu web so với file HRM: T = Map(k → { tien, gc, laCong, trang: 'co' (HRM đã có y hệt) | 'chua' | 'thieu' (chưa tính được tiền / mã không có trên HRM), vi });
// hrmLe = phiếu trên HRM không khớp phiếu web nào (bước ② và 5b). Luật khớp: cùng mã, ngày, số tiền, cộng / trừ, chi nhánh — HRM có mấy phiếu thì khớp bấy nhiêu.
// tu = Set khoá phiếu phạt mà HRM đã tự phạt quên chấm công (gopNghi đánh `phieu: 'hrm_tu'`) → coi như HRM đã có, không vào file (khỏi phạt hai lần).
export function phieuTrangThai(P, L, mau = {}, tu = null) {
  const codeOf = new Map(P.hrm.concat(P.tm).map((p) => [p.employee_id, p.code]));
  const csHrm = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k])), daCo = new Map();
  (L?.phieu || []).forEach((x, j) => { const cs = csHrm.get(String(x.cs).toLowerCase()), k = `${x.ma}|${x.ngay}|${x.tien}|${x.tru ? 't' : 'c'}|${cs || '*'}`; (daCo.get(k) || daCo.set(k, []).get(k)).push(j); });
  const dung = new Set(), lay = (k) => { const a = daCo.get(k); if (!a?.length) return false; dung.add(a.shift()); return true; };
  const T = new Map(), ca = (i) => `${i.shift ? `ca ${i.shift} ` : ''}${dmyDay(i.date).slice(0, 5)}`;
  for (const p of P.hrm) for (const i of p.items) {
    if (i.tm) continue;
    if (tu?.has(i.k)) { T.set(i.k, { tien: i.tien ?? null, gc: '', laCong: false, trang: 'co', vi: 'HRM đã tự phạt (Thiếu chấm công)' }); continue; }
    const laCong = i.loai === 'x2' || i.loai === 'tc' || i.loai === 'tay_c', g = maGon(p.code); let t = i.tien ?? null, gc = '', vi = '';
    if (L && !L.nv[g] && !mau[g]) { T.set(i.k, { tien: t, gc, laCong, trang: 'thieu', vi: `không có mã ${p.code} trong file HRM` }); continue; }
    if (i.loai === 'x2') { const l = luongGio(L, p.code, i.date); if (l) t = Math.round(i.gio * l); else vi = L ? 'không có lương giờ trong file HRM' : 'chưa đưa file Báo cáo lương';
      gc = `x2 ${h2(i.gio)} giờ ${ca(i)} — ${lyDoX2({ nghi: i.thay, ly: i.ly, lyLabel: i.lyDo })}`; }
    else if (i.loai === 'tru' && i.theo) { const l = i.theo.emp && codeOf.has(i.theo.emp) ? luongGio(L, codeOf.get(i.theo.emp), i.date) : null;
      if (l) t = Math.round(i.theo.gio * l); else vi = L ? `không có lương giờ của ${i.theo.ten} trong file HRM` : 'chưa đưa file Báo cáo lương';
      gc = `Nghỉ nhờ quản lý tìm ${ca(i)}, trừ bằng x2 ${h2(i.theo.gio)} giờ của ${i.theo.ten}`; }
    else if (i.loai === 'tru') gc = `Nghỉ nhờ quản lý tìm ${ca(i)} (người thay không x2)`;
    else if (i.loai === 'phat') gc = `Phạt bỏ ${ca(i)}`;
    else if (i.loai === 'tay_c' || i.loai === 'tay_t') gc = i.lyDo || '';
    else if (i.loai === 'am') gc = `Trừ âm tiền ${ca(i)}${i.sub ? `: ${String(i.sub).split(' · ')[0]}` : ''}`;
    else if (i.loai === 'tc') gc = `Phụ cấp thông ca ${dmyDay(i.date).slice(0, 5)} (${String(i.sub).replace(/ · tính vào lương .*$/, '').replace(/^.*?: /, '')})`;
    if (!t || t <= 0) { T.set(i.k, { tien: null, gc, laCong, trang: 'thieu', vi: vi || 'chưa có số tiền' }); continue; }
    const kk = `${g}|${i.date}|${t}|${laCong ? 'c' : 't'}|`;
    T.set(i.k, { tien: t, gc, laCong, trang: L && (lay(kk + i.branch) || lay(kk + '*')) ? 'co' : 'chua', vi });
  }
  const hrmLe = (L?.phieu || []).map((x, j) => ({ ...x, j })).filter((x) => !dung.has(x.j));
  return { T, hrmLe };
}
// Dựng các file nhập. P = phieuHrm(...); L = docLuongHrm(...) hoặc null; mau = gộp các docMauHrm; dy = Set khoá đồng ý (dyK) — null = mọi phiếu (bài thử / Excel).
// Chỉ phiếu anh đã tích đồng ý vào file (anh Tiến 10/12); bỏ phiếu HRM đã có y hệt. Chưa tính được tiền / mã không có trên HRM → `thieu` (anh tự lập).
// may = Set khoá phiếu của tuần đã Chốt tuần do máy lập trên HRM (phần 3, 16/12 — mayLo ở hrm_tuan_tinh.js): không vào file dù đã tích, đếm bo.may.
export function fileHrm(P, L, mau = {}, dy = null, tu = null, may = null) {
  const { T } = phieuTrangThai(P, L, mau, tu);
  const dong = { cong: {}, tru: {} }, thieu = [], bo = { daCo: 0, chuaTich: 0, may: 0 };
  for (const p of P.hrm) for (const i of p.items) {
    const s = T.get(i.k); if (!s) continue;
    if (may?.has(i.k) && s.trang !== 'co') { bo.may++; continue; }
    if (dy && !dy.has(dyK(i.k))) { if (s.trang === 'co') bo.daCo++; else bo.chuaTich++; continue; }
    if (s.trang === 'thieu') { thieu.push({ ...i, code: p.code, name: p.name, vi: s.vi }); continue; }
    if (s.trang === 'co') { bo.daCo++; continue; }
    const g = maGon(p.code), nv = mau[g] || L?.nv?.[g] || {};
    ((s.laCong ? dong.cong : dong.tru)[i.branch] ||= []).push([nv.ma || p.code, nv.email || '', nv.ten || p.name, 'Ngày cụ thể', dmyDay(i.date), ...kyLuong(i.date), s.laCong ? 'Cộng tiền' : 'Trừ tiền', s.tien, s.gc]);
  }
  const files = [];
  for (const [loai, sheet, cotCho, cotNgay] of [['cong', 'Phiếu cộng tiền', 'Cộng tiền cho', 'Ngày cộng'], ['tru', 'Phiếu trừ tiền', 'Trừ tiền cho', 'Ngày trừ']])
    for (const cs of Object.keys(dong[loai]).sort()) files.push({ loai, cs, ten: `Phieu-${loai === 'cong' ? 'cong' : 'tru'}-tien--${HRM_CS[cs] || cs}.xlsx`, sheet, so: dong[loai][cs].length, tong: dong[loai][cs].reduce((a, r) => a + r[8], 0),
      rows: [['Mã NV', 'Email NV', 'Họ tên NV', cotCho, cotNgay, 'Kỳ lương từ ngày', 'Kỳ lương đến ngày', 'Loại giá trị', 'Giá trị', 'Ghi chú'], ...dong[loai][cs]] });
  return { files, thieu, bo };
}
