// Bảng công › Đối soát web ↔ HRM › "Nghỉ có trừ lương / phạt" (anh Tiến 09/12/2026: "hiện thêm phần nghỉ nữa để đối soát",
// "cái t quan tâm của nghỉ này chính là có trừ lương hoặc phạt k" → cột HRM báo luôn đã có phiếu trừ / phạt chưa; ca nghỉ không trừ không phạt gập lại bên dưới).
// CHỈ BÀY LẠI: dòng nghỉ / làm thay lấy từ Bảng công (app_bang_cong → covers), luật trừ / phạt y như phieuHrm() ở bang_cong_hrm_tinh.js
// (nhờ quản lý tìm → trừ bằng tiền x2 của người thay, không x2 thì 150.000đ; bỏ ca → phạt theo `fine`). KHÔNG tính lại, không đổi luật (vùng khoá 2).
// Thêm (anh Tiến 09/12: "t muốn hiện ghi chú x2, hãy tìm các trường hợp tương tự để t biết"): dòng nghỉ ghi x2 của người thay + ai chịu;
// danh sách `x2` = mọi ca được x2 của tháng (kể cả không gắn người nghỉ), đặt cạnh HRM: người làm có công ca đó chưa, đã có phiếu CỘNG chưa.
// Thuần, không đụng trang: soNghiHrm(covers, nguoi, L, cc, { tmCover }) → { tru, chua, khong, x2, dem }.
import { phuCa } from './bang_cong_hrm_ca_tinh.js?v=2026.12.10.17';
import { HRM_CS, TRU_KHONG_X2, luongGio, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.10.17';

const CS_WEB = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k]));
const csWeb = (s) => CS_WEB.get(String(s ?? '').toLowerCase()) || String(s ?? '');
const ten = (s) => String(s || '').replace(/^\S+\s+–\s+/, '');   // "NV12 – Tên" → "Tên"
const phut = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
// ca phát sinh không quá 1 tiếng (họp, dọn…) không phải là "có công" của ca
const psNgan = (h) => { if (!h.ps) return false; const m = String(h.tg ?? '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); if (!m) return false; let d = phut(m[2]) - phut(m[1]); if (d <= 0) d += 1440; return d <= 60; };

// covers: dòng nghỉ / làm thay của tháng · nguoi: [{ employee_id, code, name, pay_cash }] · L: docLuongHrm() hoặc null · cc: các dòng Bảng chấm công hoặc null
export function soNghiHrm(covers, nguoi = [], L = null, cc = null, { tmCover = [] } = {}) {
  const NV = new Map((nguoi || []).map((r) => [Number(r.employee_id), r]));
  // phiếu TRỪ đã có trên HRM: đếm theo mã | ngày | tiền | chi nhánh — mỗi phiếu chỉ khớp một ca (như fileHrm)
  const daCo = new Map(), theoNgay = new Map();
  const daCong = new Map(), congNgay = new Map(), TM = new Set((tmCover || []).map(Number));
  for (const x of L?.phieu || []) { if (x.tru) continue; const cs = CS_WEB.get(String(x.cs).toLowerCase()) || '*', k = `${x.ma}|${x.ngay}|${x.tien}|${cs}`;
    daCong.set(k, (daCong.get(k) || 0) + 1); const kn = `${x.ma}|${x.ngay}`; if (!congNgay.has(kn)) congNgay.set(kn, []); congNgay.get(kn).push({ k, tien: x.tien }); }
  const layC = (k) => { const n = daCong.get(k) || 0; if (n) daCong.set(k, n - 1); return n > 0; };
  for (const x of L?.phieu || []) { if (!x.tru) continue; const cs = CS_WEB.get(String(x.cs).toLowerCase()) || '*', k = `${x.ma}|${x.ngay}|${x.tien}|${cs}`;
    daCo.set(k, (daCo.get(k) || 0) + 1); const kn = `${x.ma}|${x.ngay}`; if (!theoNgay.has(kn)) theoNgay.set(kn, []); theoNgay.get(kn).push({ k, tien: x.tien }); }
  const lay = (k) => { const n = daCo.get(k) || 0; if (n) daCo.set(k, n - 1); return n > 0; };
  const conLai = (ma, ngay) => (theoNgay.get(`${ma}|${ngay}`) || []).find((p) => (daCo.get(p.k) || 0) > 0);
  const caHrm = (ds, ma, c) => (ds || []).filter((h) => h.ma === ma && h.d === c.date && csWeb(h.cs) === c.branch && !psNgan(h) && phuCa(h).includes(c.shift));

  const tru = [], chua = [], khong = [], x2 = [], dem = { tru: 0, phat: 0, chua: 0, khong: 0, coCong: 0, thieuPhieu: 0, lyDo: {}, x2: 0, x2ThieuCong: 0, x2ThieuPhieu: 0, x2Chua: 0 };
  const coX2Cua = (c) => !!(c.x2 && c.helper && c.thay_tinh !== false);
  const chiuCua = (c) => (c.absent_id && c.nghi_tinh !== false && c.reason === 'nho_ql' ? 'nguoi_nghi' : 'quan');
  const ds = (covers || []).filter((c) => c.absent_id).sort((a, b) => String(a.date).localeCompare(String(b.date)) || Number(a.id) - Number(b.id));
  for (const c of ds) {
    const nv = NV.get(Number(c.absent_id)), code = nv?.code || String(c.absent || '').split(' – ')[0], ma = maGon(code), tm = !!nv?.pay_cash;
    const it = { id: c.id, d: c.date, cs: c.branch, ca: c.shift, e: Number(c.absent_id), code, name: nv?.name || ten(c.absent), lyDo: c.reason_label || c.reason || '', thay: ten(c.helper),
      duyet: !!c.approved, tm, gioTru: Number(c.deduct_hours) || 0, muc: [], lech: [], hrm: { cong: 'khong_ro', ten: '', vao: '', ra: '' } };
    // chấm công của người nghỉ trên HRM, đúng ngày · cơ sở · ca
    if (L?.caDu) { const hs = caHrm(L.ca, ma, c), h = hs.find((x) => x.ra) || hs[0];
      if (h) it.hrm = { cong: h.ra ? 'co' : h.vao ? 'thieu_ra' : 'khong', ten: String(h.tenCa || '').trim(), vao: h.vao || '', ra: h.ra || '' };
      else { const q = caHrm(cc, ma, c).find((x) => x.quen); it.hrm = q ? { cong: 'quen', ten: String(q.tenCa || '').trim(), vao: '', ra: '' } : { cong: 'khong', ten: '', vao: '', ra: '' }; }
      if (it.hrm.cong === 'co' || it.hrm.cong === 'thieu_ra') { it.lech.push('co_cong'); dem.coCong += 1; } }
    if (coX2Cua(c)) it.x2 = { gio: Number(c.hours) || 0, chiu: chiuCua(c) };
    if (!c.approved) { chua.push(it); dem.chua += 1; continue; }
    // trừ / phạt: cùng luật với phieuHrm()
    if (c.nghi_tinh !== false) {
      const coX2 = coX2Cua(c);
      if (c.reason === 'nho_ql') { let tien = TRU_KHONG_X2, vi = 'người thay không x2';
        if (coX2) { const hc = NV.get(Number(c.helper_id))?.code, l = hc ? luongGio(L, hc, c.date) : null; tien = l ? Math.round((Number(c.hours) || 0) * l) : null; vi = `bằng tiền x2 ${Number(c.hours) || 0} giờ của ${ten(c.helper)}`; }
        it.muc.push({ loai: 'tru', tien, vi }); }
      if (Number(c.fine) > 0) it.muc.push({ loai: 'phat', tien: Number(c.fine), vi: '' });
    }
    if (!it.muc.length) { khong.push(it); dem.khong += 1; dem.lyDo[it.lyDo] = (dem.lyDo[it.lyDo] || 0) + 1; continue; }
    for (const m of it.muc) {
      if (m.loai === 'tru') dem.tru += 1; else dem.phat += 1;
      if (tm) { m.phieu = 'tm'; continue; }
      if (!L || m.tien == null) { m.phieu = 'khong_ro'; continue; }
      const kk = `${ma}|${c.date}|${m.tien}|`;
      if (lay(kk + c.branch) || lay(kk + '*')) { m.phieu = 'co'; continue; }
      const p = conLai(ma, c.date); if (p) { m.phieu = 'khac'; m.khacTien = p.tien; } else m.phieu = 'chua';
      if (!it.lech.includes('thieu_phieu')) it.lech.push('thieu_phieu'); dem.thieuPhieu += 1;
    }
    tru.push(it);
  }
  // ---- mọi ca được x2 của tháng (cùng điều kiện với phiếu x2 của phieuHrm): người làm có công trên HRM chưa, có phiếu cộng chưa
  const dsX2 = (covers || []).filter((c) => coX2Cua(c) && c.helper_id && !c.outsider).sort((a, b) => String(a.date).localeCompare(String(b.date)) || Number(a.id) - Number(b.id));
  for (const c of dsX2) {
    const nv = NV.get(Number(c.helper_id)), code = nv?.code || String(c.helper || '').split(' – ')[0], ma = maGon(code), gio = Number(c.hours) || 0;
    const l = luongGio(L, code, c.date), tm = TM.has(Number(c.id)) || !!nv?.pay_cash;
    const it = { id: c.id, d: c.date, cs: c.branch, ca: c.shift, e: Number(c.helper_id), code, name: nv?.name || ten(c.helper), gio, thayCho: c.absent_id ? ten(c.absent) : '', lyDo: c.reason_label || c.reason || '',
      chiu: chiuCua(c), duyet: !!c.approved, tm, tien: l ? Math.round(gio * l) : null, phieu: 'khong_ro', lech: [], hrm: { cong: 'khong_ro', ten: '', vao: '', ra: '' } };
    if (L?.caDu) { const hs = caHrm(L.ca, ma, c), h = hs.find((x) => x.ra) || hs[0];
      if (h) it.hrm = { cong: h.ra ? 'co' : h.vao ? 'thieu_ra' : 'khong', ten: String(h.tenCa || '').trim(), vao: h.vao || '', ra: h.ra || '' };
      else { const q = caHrm(cc, ma, c).find((x) => x.quen); it.hrm = { cong: q ? 'quen' : 'khong', ten: q ? String(q.tenCa || '').trim() : '', vao: '', ra: '' }; }
      if (it.hrm.cong !== 'co' && !tm) { it.lech.push('thieu_cong'); dem.x2ThieuCong += 1; } }
    dem.x2 += 1; if (!it.duyet) dem.x2Chua += 1;
    if (tm) it.phieu = 'tm';
    else if (L && it.tien != null) { const kk = `${ma}|${c.date}|${it.tien}|`;
      if (layC(kk + c.branch) || layC(kk + '*')) it.phieu = 'co';
      else { const p = (congNgay.get(`${ma}|${c.date}`) || []).find((x) => (daCong.get(x.k) || 0) > 0); if (p) { it.phieu = 'khac'; it.khacTien = p.tien; } else it.phieu = 'chua';
        if (it.duyet) { it.lech.push('thieu_phieu'); dem.x2ThieuPhieu += 1; } } }
    x2.push(it);
  }
  // gợi ý: phiếu trừ khác của người đó còn lại trong file (khác ngày / khác tiền) — để anh nhận ra phiếu lập gộp hoặc lập lệch ngày
  for (const it of tru) if (it.lech.includes('thieu_phieu')) { const ma = maGon(it.code);
    it.phieuKhac = (L?.phieu || []).filter((x) => x.tru && x.ma === ma && x.ngay !== it.d).map((x) => ({ ngay: x.ngay, tien: x.tien })); }
  return { tru, chua, khong, x2, dem, coFile: !!L };
}

// Gộp nghỉ / x2 vào khung TỪNG NHÂN VIÊN của bảng đối soát (anh Tiến 09/12: "thêm vào cùng phần bên trên, kiểm tra từng nhân viên 1 là xong, k tách riêng ra").
// SC = kết quả soCaHrm() (sửa tại chỗ và trả lại); N = soNghiHrm(); xong = Set các khoá đã tích. Dòng thêm: khoá `ngx:<mã dòng nghỉ>` / `x2x:<mã dòng>`,
// kieu = nghi (có trừ / phạt) · nghi_cd (chưa duyệt) · nghi_cong (không trừ mà HRM vẫn có công) · x2 (trong khung của NGƯỜI LÀM), khoa = false (không khoá file phiếu).
// Ca nghỉ không trừ không phạt, không lệch: vào mục gập `khong` của người đó nếu người đó đã có khung, không thì vào SC.nghiKhac.
// HRM TỰ PHẠT ca có lịch mà không chấm công (anh Tiến 09/12: "phải hiện những ca cần phải xử lý như này") — dòng `quen_phat` của soCaHrm():
//   · web ghi NGHỈ ca đó mà không phạt (kể cả nghỉ chỉ trừ lương, nghỉ chưa duyệt) → ca nghỉ đi kèm dòng đó (`ngs`), KHÔNG gập nữa;
//   · web cũng PHẠT bỏ ca đó → HRM đã tự phạt rồi: khoản phạt ghi `phieu: 'hrm_tu'` (không báo thiếu phiếu), bỏ dòng `quen_phat`; khác mức thì báo `khac_phat`.
// SC.phatQ = { tong, tien, lam, nghi, khac, khop }: số ca HRM đang tự phạt — web có đi làm · web ghi nghỉ không phạt · web không có gì · web cũng phạt.
// Khoản cộng / trừ NHẬP TAY (tệp 299) cũng hiện trong khung từng người (anh Tiến 09/12: "t muốn khoản nhập tay hiện trong khung từng người").
// K = app_bc_hrm_khoan(tháng); dòng thêm: khoá `kt:<id>` (CHUNG với dòng phiếu ở Bước 2 — tích ở đâu cũng là "đã làm trên HRM"), kieu = khoan, khoa = false,
// kt = khoản + phieu: 'co' (HRM đã có phiếu y hệt: mã, ngày, tiền, cộng / trừ, chi nhánh) | 'chua' | 'tm' (trả tiền mặt) | 'khong_ro' (chưa có file HRM).
export function gopKhoan(SC, K, nguoi = [], L = null, xong = new Set()) {
  if (!SC || !(K || []).length) return SC;
  const NV = new Map((nguoi || []).map((r) => [Number(r.employee_id), r])), by = new Map(SC.lech.map((p) => [Number(p.e), p])), co = new Map();
  for (const x of L?.phieu || []) { const k = `${x.ma}|${x.ngay}|${x.tien}|${x.tru ? 't' : 'c'}|${CS_WEB.get(String(x.cs).toLowerCase()) || '*'}`; co.set(k, (co.get(k) || 0) + 1); }
  const lay = (k) => { const n = co.get(k) || 0; if (n) co.set(k, n - 1); return n > 0; };
  let n = 0;
  for (const k of K) { const e = Number(k.e), nv = NV.get(e), key = `kt:${k.id}`, kk = `${maGon(nv?.code)}|${k.d}|${Number(k.tien)}|${k.cong ? 'c' : 't'}|`;
    if (!by.has(e)) { const p = { e, code: nv?.code || `#${e}`, name: nv?.name || '', items: [] }; by.set(e, p); SC.lech.push(p); }
    const phieu = nv?.pay_cash ? 'tm' : !L ? 'khong_ro' : lay(kk + k.cs) || lay(kk + '*') ? 'co' : 'chua';
    by.get(e).items.push({ k: key, kieu: 'khoan', d: k.d, cs: k.cs, ca: '', xong: xong.has(key), khoa: false, them: true, kt: { ...k, phieu } }); n += 1; }
  const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });
  SC.lech.sort((a, b) => xep(a.code, b.code));
  SC.lech.forEach((p) => p.items.sort((a, b) => String(a.d).localeCompare(String(b.d)) || a.k.localeCompare(b.k)));
  SC.dem.khoan = n; SC.tong = (SC.tong || 0) + n; SC.conXem = SC.lech.flatMap((p) => p.items).filter((i) => i.them && !i.xong).length;
  return SC;
}

export function gopNghi(SC, N, xong = new Set()) {
  if (!SC || !N) return SC;
  const by = new Map(SC.lech.map((p) => [Number(p.e), p])); let n = 0;
  const nguoi = (i) => { const e = Number(i.e); if (!by.has(e)) { const p = { e, code: i.code, name: i.name, items: [] }; by.set(e, p); SC.lech.push(p); } return by.get(e); };
  const them = (i, kieu, k, o) => { nguoi(i).items.push({ k, kieu, d: i.d, cs: i.cs, ca: i.ca, xong: xong.has(k), khoa: false, them: true, ...o }); SC.dem[kieu] = (SC.dem[kieu] || 0) + 1; n += 1; };
  const timQ = (i) => (i.hrm?.cong === 'quen' ? by.get(Number(i.e))?.items.find((q) => q.kieu === 'quen_phat' && q.d === i.d && q.cs === i.cs && (q.phu || []).includes(i.ca)) : null);
  const kem = (q, i) => { (q.ngs ||= []).push(i); q.ghi = q.ngs.some((x) => !x.duyet) ? 'Web ghi nghỉ ca này nhưng chưa duyệt — duyệt ở Duyệt theo buổi rồi mới biết có phạt không.' : 'Web ghi nghỉ, không phạt. Xử lý trên HRM: xoá ca này khỏi lịch của người này (hoặc bỏ khoản phạt).'; };
  let khop = 0, khopTien = 0;
  for (const i of N.tru) { const q = timQ(i); if (!q) continue; const m = i.muc.find((x) => x.loai === 'phat' && x.phieu !== 'co' && x.phieu !== 'tm');
    if (!m) { kem(q, i); continue; }
    const thieu = m.phieu === 'chua' || m.phieu === 'khac'; m.phieu = 'hrm_tu'; m.hrmTien = q.phat ?? null; khop += 1; khopTien += q.phat || 0;
    if (thieu) { N.dem.thieuPhieu -= 1; if (!i.muc.some((x) => x.phieu === 'chua' || x.phieu === 'khac')) i.lech = i.lech.filter((x) => x !== 'thieu_phieu'); }
    if (q.phat != null && m.tien != null && q.phat !== m.tien) i.lech.push('khac_phat');
    const p = by.get(Number(i.e)); p.items.splice(p.items.indexOf(q), 1); SC.dem.quen_phat = (SC.dem.quen_phat || 1) - 1; SC.tong = (SC.tong || 1) - 1; }
  for (const i of N.chua) { const q = timQ(i); if (q) kem(q, i); }
  for (const i of N.chua) them(i, 'nghi_cd', `ngx:${i.id}`, { ng: i, nhom: 'chua' });
  for (const i of N.tru) them(i, 'nghi', `ngx:${i.id}`, { ng: i, nhom: 'tru' });
  const con = [];
  for (const i of N.khong) { const q = timQ(i); if (q) kem(q, i); else if (i.lech.includes('co_cong')) them(i, 'nghi_cong', `ngx:${i.id}`, { ng: i, nhom: 'khong' }); else con.push(i); }
  for (const i of N.x2) them(i, 'x2', `x2x:${i.id}`, { x2: i });
  SC.nghiKhac = [];
  for (const i of con) { const p = by.get(Number(i.e)); if (p) (p.khong ||= []).push(i); else SC.nghiKhac.push(i); }
  const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });
  SC.lech.sort((a, b) => xep(a.code, b.code));
  SC.lech.forEach((p) => p.items.sort((a, b) => String(a.d).localeCompare(String(b.d)) || a.k.localeCompare(b.k)));
  const tat = SC.lech.flatMap((p) => p.items), qc = tat.filter((i) => (i.kieu === 'quen_cc' || i.kieu === 'thieu_hrm' || i.kieu === 'doi_quan') && i.phat !== 0 && i.phat !== undefined), qp = tat.filter((i) => i.kieu === 'quen_phat'), qn = SC.rieng?.quenPhat || [];
  SC.phatQ = { lam: qc.length, nghi: qp.filter((i) => i.ngs).length, khac: qp.filter((i) => !i.ngs).length, ngoai: qn.length, khop, tien: khopTien + qc.concat(qp, qn).reduce((a, i) => a + (i.phat || 0), 0) };
  SC.phatQ.tong = SC.phatQ.lam + SC.phatQ.nghi + SC.phatQ.khac + SC.phatQ.ngoai + khop;
  SC.tong = (SC.tong || 0) + n; SC.ng = N.dem; SC.conXem = SC.lech.flatMap((p) => p.items).filter((i) => i.them && !i.xong).length;
  return SC;
}
