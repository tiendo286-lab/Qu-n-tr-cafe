// Đối soát HRM tuần — phần 3 (anh Tiến chốt 15/12/2026 23:49): danh sách việc MÁY làm trên HRM cho tuần đã Chốt tuần, so với sổ, file nạp phiếu.
// Hàm thuần. KHÔNG tính lại luật x2 / trừ / phạt (vùng khoá 2) — chỉ đọc số của phieuHrm / phieuTrangThai / bangLuongNgay:
//   · x2 người làm thay        → phiếu cộng (tiền + ghi chú như file Cuối tháng).
//   · nghỉ "nhờ quản lý tìm"   → phiếu trừ đúng số web trừ. Phần 4 (anh Tiến 17/12 "Đổi cho giống"): HRM đã tự phạt ca đó → thêm việc GỠ LỊCH ca đó
//                                (HRM bỏ phạt 200.000đ khi Tính lại lương), hai việc đi chung một ô tích. Bỏ cách 15/12 "giữ phạt + phiếu chênh" (việc bu).
//   · bỏ ca (web phạt)         → HRM đã tự phạt: thôi · HRM chưa có lịch: thêm lịch hàng ca thường đúng chi nhánh · HRM có chấm công ca đó: bỏ qua, anh xem.
// Phạt HRM theo ca: quỹ L.phatQuen['mã|ngày|chi nhánh'] (tổng phạt ngày − phạt theo ca) trước hết dành cho các ca bỏ, mỗi ca tối đa PHAT_HRM_CA;
// cùng ngày · chi nhánh người đó còn ca đi làm mà HRM không có chấm công → không rõ phạt của ca nào → ca bỏ bỏ qua, anh xem.
// Phần 4 (anh Tiến chốt 17/12/2026 khuya — "XOÁ CA"): quỹ còn lại > 0 = HRM phạt mà web không phạt → máy GỠ LỊCH HRM rồi Tính lại lương:
//   · gỡ lịch MỌI ca nghỉ đã duyệt không phạt (tự tìm / quản lý đồng ý / đổi ca cũ / nhờ quản lý tìm) của người đó ở quán đó ngày đó — ô không có người
//     thì HRM không đổi gì, nên không phải đoán 200.000đ của ca nào (việc go:<dòng nghỉ>);
//   · đổi quán: web không có dòng nào của người đó ở quán bị phạt, có ở quán khác → gỡ mọi lịch ở quán đó ngày đó (việc gq:<người>:<YYYYMMDD>:<quán>);
//   · web không ghi gì người đó cả ngày (anh chưa chốt) / cùng quán khác ca / quỹ lẻ / chưa duyệt / Chốt theo HRM: máy bỏ qua, anh xem.
// Người / ca trả ngoài: không có việc. Người anh chấm trực tiếp trên HRM (CHI_XEM): máy không sửa.
// Bước 2 (anh Tiến chốt 16–17/12/2026): ca có lịch HRM mà HRM có ĐÚNG MỘT giờ (quên chấm vào / ra) → máy điền giờ còn thiếu theo phiếu ca web,
//   tích "Phạt quên check-in / check-out" (giữ phạt PHAT_QUEN_HRM). Không có Hoàn lại (HRM không gỡ riêng một giờ được).
import { HRM_CS, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.22.12';
import { phuCa, psNgan } from './bang_cong_hrm_ca_tinh.js?v=2026.12.22.12';
import { CA, CHI_XEM } from './bang_luong_ngay_tinh.js?v=2026.12.22.12';

export const PHAT_HRM_CA = 200000;   // mức HRM tự phạt một ca có lịch mà không chấm công (anh Tiến 15/12: "nhầm 200k")
export const PHAT_QUEN_HRM = 20000;   // mức HRM phạt quên chấm vào / ra một lần — máy bù giờ vẫn giữ phạt này (anh Tiến 16/12: "Giữ phạt 20.000đ")
export const PHAT_BU_CA = 2 * PHAT_QUEN_HRM;   // bù cả ca có phạt: tích phạt quên check-in + check-out, mỗi bên PHAT_QUEN_HRM (anh Tiến 22/12: "hiện k phạt và có phạt")
export const MAX_VIEC = 60;          // một lượt máy làm tối đa ngần này việc (phiếu + lịch) của một tuần — còn lại lượt sau
// cắt một lượt (rà soát cuối 22/12, I1 — trước đây quá MAX_VIEC thì đứng cả tuần, mà mỗi việc đã được Chủ duyệt lúc Chốt ngày):
//   Hoàn lại (xoa) trước, rồi việc mới theo ngày, số sổ; con = số việc để lượt sau
export function catLuot(lam = [], xoa = [], max = MAX_VIEC) {
  const xep = (L) => [...L].sort((a, b) => String(a.ngay).localeCompare(String(b.ngay)) || Number(a.id) - Number(b.id));
  const X = xep(xoa).slice(0, max), L = xep(lam).slice(0, Math.max(0, max - X.length));
  return { lam: L, xoa: X, con: lam.length + xoa.length - L.length - X.length };
}
export const maSo = (id) => `M${Number(id)}`;   // mã sổ, ghi ở cuối ghi chú phiếu: "… · M123"
export const timMaSo = (ghi) => { const m = String(ghi ?? '').match(/·\s*M(\d+)\s*$/); return m ? Number(m[1]) : null; };
const HANG = { 'Sáng': { ten: 'Ca Sáng', gio: '06:45 - 12:30' }, 'Chiều': { ten: 'Ca chiều', gio: '12:30 - 17:30' }, 'Tối': { ten: 'Ca tối', gio: '17:30 - 23:00' } };
export const hangCa = (ca) => (HANG[ca] ? { ...HANG[ca] } : null);   // hàng ca thường trên Lịch làm việc HRM của ca web
const cong = (d, n) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const ngayTuan = (tu) => Array.from({ length: 7 }, (_, i) => cong(tu, i));   // tu = thứ Hai 'YYYY-MM-DD'
export const thangCua = (tu) => [...new Set(ngayTuan(tu).map((d) => d.slice(0, 7)))];   // tuần vắt hai tháng → hai tháng
// (rà soát I2) Tháng nào trong ms có file HRM CHƯA đủ mới cho tuần tu: đủ mới khi máy đã Tính lại lương SAU ngày cuối của tuần trong tháng đó
// (hết tuần, hoặc hết tháng khi tuần vắt tháng) rồi lấy file sau lần tính lại ấy — theo nhật ký máy nk = { 'YYYY-MM': { tinh, lay } } (giờ VN, app_hrm_may_viec.nk_thang).
// HRM chỉ tự phạt ca bỏ khi Tính lại lương: file lấy trước đó thiếu phạt / công cuối tuần → máy không làm theo file ấy.
export function fileCu(nk, tu, ms = []) {
  return (ms || []).filter((m) => {
    const x = nk?.[m] || {}, [y, t] = m.split('-').map(Number), dauSau = t === 12 ? `${y + 1}-01-01` : `${y}-${String(t + 1).padStart(2, '0')}-01`;
    const het = [cong(tu, 7), dauSau].sort()[0] + ' 00:00:00';
    return !(x.tinh && String(x.tinh) >= het && x.lay && String(x.lay) >= String(x.tinh));
  });
}
// Chốt lương theo ngày (phần việc 7, 19/12): như fileCu nhưng cho một NGÀY d — đủ mới khi máy đã Tính lại lương SAU khi hết ngày d (mốc <d+1> 00:00:00)
// rồi lấy file sau lần tính lại ấy (cùng luật app__bln_file_moi ở máy chủ). Trả các tháng trong ms chưa đủ mới.
export function fileCuNgay(nk, d, ms = []) {
  const het = `${cong(d, 1)} 00:00:00`;
  return (ms || []).filter((m) => { const x = nk?.[m] || {}; return !(x.tinh && String(x.tinh) >= het && x.lay && String(x.lay) >= String(x.tinh)); });
}
const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const dm = (d) => { const [, m, x] = String(d).split('-'); return `${x}/${m}`; };
const dmy = (d) => { const [y, m, x] = String(d).split('-'); return `${x}/${m}/${y}`; };
const kyLuong = (d) => { const [y, m] = String(d).split('-'), cuoi = new Date(Date.UTC(+y, +m, 0)).getUTCDate(); return [`01/${m}/${y}`, `${String(cuoi).padStart(2, '0')}/${m}/${y}`]; };
const CS_WEB = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k]));
const csWeb = (ten) => CS_WEB.get(String(ten ?? '').trim().toLowerCase()) || '';
const THU_NGUON = { x2: 0, tru: 1, bu: 1, go: 1, phat: 2, gq: 2, quen: 3, ca: 3 };
// Phần 4 (anh Tiến chốt 17/12/2026 khuya — "XOÁ CA"): lý do nghỉ đã duyệt mà máy gỡ lịch HRM khi HRM tự phạt (web không phạt)
const LY_GO = { tu_tim: 'tự tìm người thay', ma_chay: 'quản lý đồng ý cho nghỉ', doi_ca: 'đổi ca', nho_ql: 'nhờ quản lý tìm người' };
export const laGo = (x) => /^g[oq]:/.test(String(x?.k ?? ''));   // việc gỡ lịch: go:<dòng nghỉ> · gq:<người>:<YYYYMMDD>:<quán>
// kiểu B (phần việc 7): web không ghi gì người này cả ngày mà HRM có lịch ở quán, tự phạt — mục "máy bỏ qua" của viecTuan, anh chọn Giữ phạt HRM / Máy gỡ lịch.
// Chỉ khi máy gỡ được: quỹ phạt tròn ca, HRM không có chấm công ở quán đó (mục mang tiền quỹ phạt).
export const laKieuB = (b) => b?.nguon === 'gq' && /^Web không ghi người này/.test(String(b?.vi ?? '')) && Number(b?.tien) > 0 && Number(b.tien) % PHAT_HRM_CA === 0;
// việc gỡ mọi lịch khi anh chọn "Máy gỡ lịch" ở kiểu B — dấu b: máy chủ nhận dù web không ghi người này ở quán nào (tệp B); truoc (số HRM trước) để biết HRM đã bỏ phạt
export const viecKieuB = (b) => ({ k: b.k, loai: 'lich', nguon: 'gq', e: b.e, ma: b.ma, ten: b.ten, d: b.d, ca: '', cs: b.cs, tien: Number(b.tien),
  gc: `Gỡ lịch ở ${b.cs} ${dm(b.d)} — web không ghi người này cả ngày, anh chọn Máy gỡ lịch`, b: true, ...(b.truoc ? { truoc: b.truoc } : {}) });
// bù cả ca (anh Tiến chốt 22/12/2026 — "mã 132 cho máy tự bổ sung ca"): ca web đi làm mà HRM có lịch, không có giờ vào lẫn ra, HRM tự phạt PHAT_HRM_CA →
// mục "máy bỏ qua" nguồn 'ca' có gio = { ben: 'ca', vao, ra (giờ phiếu ca web), ca_hrm, tg } mời anh chọn Máy bù cả ca · không phạt / · phạt quên 40.000đ.
// Máy không tự làm. Mục không có gio = máy không bù được, vi ghi lý do.
export const laBuCa = (b) => b?.nguon === 'ca' && b?.gio?.ben === 'ca';
// việc bù cả ca khi anh chọn: loại 'gio' (đi đường bù giờ của máy), tiền = phạt HRM sẽ bỏ, gio.phat = nút có phạt (máy tích phạt quên check-in + check-out)
export const viecBuCa = (b, phat) => ({ k: b.k, loai: 'gio', nguon: 'ca', e: b.e, ma: b.ma, ten: b.ten, d: b.d, ca: b.ca, cs: b.cs, tien: PHAT_HRM_CA,
  gio: { ...b.gio, phat: !!phat }, gc: `Bù cả ca ${b.ca} ${dm(b.d)} ${b.cs} ${b.gio?.vao}–${b.gio?.ra} theo phiếu ca web, ${phat ? `phạt quên ${vnd(PHAT_BU_CA)}đ` : 'không phạt'}` });
// việc còn đúng để so với sổ trước khi máy làm: việc máy tự tính + việc "Máy gỡ lịch" anh đã chọn (đã vào sổ) mà kiểu B vẫn còn, cùng tiền quỹ phạt
// + việc "Máy bù cả ca" anh đã chọn (đã vào sổ) mà mục mời vẫn còn — phạt hay không theo dòng sổ mới nhất
const soMoi = (so, k) => (so || []).filter((s) => s.k === k).sort((a, b) => Number(b.id) - Number(a.id))[0] || null;
export const viecVoiB = (V, so = []) => [...(V?.viec || []), ...(V?.bo || []).filter((b) => laKieuB(b) && (so || []).some((s) => s.k === b.k)).map(viecKieuB),
  ...(V?.bo || []).filter((b) => laBuCa(b) && soMoi(so, b.k)).map((b) => viecBuCa(b, soMoi(so, b.k).gio?.phat))];
// việc gỡ lịch ↔ phiếu trừ của cùng dòng nghỉ nhờ quản lý tìm: đi chung một ô tích (không để HRM vừa phạt vừa trừ / gỡ mà không trừ)
export const banViec = (k) => { const m = /^(go|tru):(\d+)$/.exec(String(k ?? '')); return m ? `${m[1] === 'go' ? 'tru' : 'go'}:${m[2]}` : null; };
const hhmm = (s) => { const m = String(s ?? '').match(/^\s*(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
const phutG = (s) => { const m = /^(\d\d):(\d\d)$/.exec(String(s ?? '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const xep = (a, b) => String(a.d).localeCompare(String(b.d)) || CA.indexOf(a.ca) - CA.indexOf(b.ca) || (THU_NGUON[a.nguon] ?? 9) - (THU_NGUON[b.nguon] ?? 9)
  || String(a.cs).localeCompare(String(b.cs)) || String(a.k).localeCompare(String(b.k), 'vi', { numeric: true });

// P = phieuHrm(D, X) · T, hrmLe = phieuTrangThai(P, L) (KHÔNG truyền tu) · L = docLuongHrm(file HRM mới nhất, sau Tính lại lương) · B = bangLuongNgay(...) · tu = thứ Hai của tuần.
// Tuần vắt hai tháng: người gọi gộp P / T / L / B của cả hai tháng.
// Trả { viec, bo, khop }:
//   viec = việc máy làm: { k, loai: 'cong' | 'tru' | 'lich' | 'gio', nguon: 'x2' | 'tru' | 'phat' | 'go' | 'gq' | 'quen', e, ma (mã HRM gốc), ten, d, ca, cs, tien, gc }
//          k: x2 → 'x2:<id>' · trừ → 'tru:<id>' · chênh → 'bu:<id>' · lịch → 'lich:<id>' (id = dòng nghỉ / làm thay)
//          · bù giờ → 'gio:<phiếu ca>:<người>', thêm gio = { ben: 'ra' | 'vao', gio (giờ điền, theo phiếu ca web), cu (giờ HRM đang có), ca_hrm, tg }, tien = PHAT_QUEN_HRM (phạt giữ, không lập phiếu)
//          · bù cả ca (22/12) → 'ca:<phiếu ca>:<người>' KHÔNG tự sinh: mục bo nguồn 'ca' mời anh chọn, thành việc qua viecBuCa (loai 'gio', gio.ben 'ca')
//          · gỡ lịch (phần 4) → 'go:<dòng nghỉ>' (loai 'lich', ca web, tien = PHAT_HRM_CA HRM sẽ bỏ) · 'gq:<người>:<YYYYMMDD>:<quán>' (loai 'lich', ca '', tien = quỹ phạt ở quán đó)
//          · tiền ăn thông ca khác cơ sở (phần việc 7, 19/12) → 'tc:<người>:<YYYYMMDD>:<phiếu ca>' (loai 'cong', nguon 'tc', tiền / ghi chú như file cuối tháng),
//            CHỈ cho ngày trong tcNgay (trang: mọi ngày của tháng · máy: ngày đã Chốt ngày — app_hrm_may_viec.ngay_nut); không truyền = không có việc thông ca
//   bo   = máy bỏ qua, anh tự làm: { k, nguon, e, ma, ten, d, ca, cs, vi } (k của phiếu chênh để dưới 'tru:<id>')
//   khop = không cần làm (HRM đã có phiếu / đã tự phạt / phạt đúng bằng tiền trừ): đủ trường như viec + vi — để so với sổ
export function viecTuan({ P = null, T = null, hrmLe = [], L = null, B = null, tu, tcNgay = null } = {}) {
  const ngay = new Set(ngayTuan(tu)), viec = [], bo = [], khop = [], PQ = L?.phatQuen || null;
  // tiền ăn thông ca khác cơ sở (phần việc 7): phiếu cộng web đã tính (phieuHrm + phieuTrangThai) — HRM đã có phiếu y hệt thì "khớp"
  const thongCa = (p, i) => {
    const g = maGon(p.code), nv = L?.nv?.[g], goc = { e: Number(p.employee_id), ma: nv?.ma || String(p.code ?? ''), ten: nv?.ten || p.name || '', d: i.date, ca: i.shift, cs: i.branch };
    const boQua = (vi) => bo.push({ k: i.k, nguon: 'tc', ...goc, vi });
    if (CHI_XEM.includes(String(p.code ?? '').trim().toUpperCase())) return boQua('Người anh chấm trực tiếp trên HRM — máy không sửa');
    if (!L) return boQua('Chưa có file Báo cáo lương HRM của tháng này');
    const s = T?.get(i.k) || null;
    if (!s || s.trang === 'thieu' || !(s.tien > 0)) return boQua(s?.vi || 'Chưa tính được tiền');
    const v = { k: i.k, loai: 'cong', nguon: 'tc', ...goc, tien: s.tien, gc: s.gc };
    if (s.trang === 'co') khop.push({ ...v, vi: 'HRM đã có phiếu' }); else viec.push(v);
  };
  const quyK = (g, d, cs) => `${g}|${d}|${String(HRM_CS[cs] || cs).toLowerCase()}`;
  // HRM có chấm công người g ở ca web `ca` (trang "Lương theo ca" chỉ có ca có chấm công; ca dài phủ ca nào tính ca đó)
  const coCham = (g, d, cs, ca) => (L?.ca || []).some((h) => h.ma === g && h.d === d && h.vao && !psNgan(h) && (csWeb(h.cs) || h.cs) === cs && phuCa(h).includes(ca));
  // cùng ngày · chi nhánh người đó có ca đi làm trên web mà HRM không có chấm công
  const lamKhongCham = (g, d, cs) => (B?.ngay?.[d]?.rows || []).some((r) => r.kieu === 'lam' && maGon(r.code) === g && r.cs === cs && !r.hrm?.vao && r.hrmVi !== 'chung');
  const nhom = new Map();   // mã|ngày|quán → ca bỏ + ca nhờ quản lý tìm (chia quỹ phạt HRM)
  for (const p of P?.hrm || []) for (const i of p.items || []) {
    if (i.loai === 'tc' && !i.tm && ngay.has(i.date) && tcNgay?.has?.(i.date)) { thongCa(p, i); continue; }
    if (i.tm || !ngay.has(i.date) || !['x2', 'tru', 'phat'].includes(i.loai)) continue;
    const g = maGon(p.code), nv = L?.nv?.[g], id = String(i.k).split(':')[1], nguon = i.loai;
    const goc = { e: Number(p.employee_id), ma: nv?.ma || String(p.code ?? ''), ten: nv?.ten || p.name || '', d: i.date, ca: i.shift, cs: i.branch };
    const boQua = (vi) => bo.push({ k: `${i.loai === 'phat' ? 'lich' : i.loai}:${id}`, nguon, ...goc, vi });
    if (CHI_XEM.includes(String(p.code ?? '').trim().toUpperCase())) { boQua('Người anh chấm trực tiếp trên HRM — máy không sửa'); continue; }
    if (!L) { boQua('Chưa có file Báo cáo lương HRM của tháng này'); continue; }
    const s = T?.get(i.k) || null;
    if (i.loai === 'x2') {
      if (!s || s.trang === 'thieu' || !(s.tien > 0)) { boQua(s?.vi || 'Chưa tính được tiền'); continue; }
      const v = { k: i.k, loai: 'cong', nguon: 'x2', ...goc, tien: s.tien, gc: s.gc };
      if (s.trang === 'co') khop.push({ ...v, vi: 'HRM đã có phiếu' }); else viec.push(v);
      continue; }
    if (!PQ) { boQua('File HRM cũ, không có mức HRM tự phạt — lấy lại file'); continue; }
    const kk = `${g}|${i.date}|${i.branch}`;
    (nhom.get(kk) || nhom.set(kk, { g, d: i.date, cs: i.branch, phat: [], tru: [] }).get(kk))[i.loai].push({ i, s, goc, id, boQua });
  }
  const theoCa = (a, b) => CA.indexOf(a.i.shift) - CA.indexOf(b.i.shift) || String(a.i.k).localeCompare(String(b.i.k), 'vi', { numeric: true });
  const conQuy = new Map(), truCo = new Set();   // quỹ phạt còn lại sau ca bỏ · dòng nghỉ nhờ quản lý tìm có phiếu trừ (máy lập / HRM đã có)
  for (const n of nhom.values()) {
    let F = Number(PQ[quyK(n.g, n.d, n.cs)]) || 0;
    const mo = F > 0 && lamKhongCham(n.g, n.d, n.cs), khongRo = `HRM tự phạt ${vnd(F)}đ ngày này mà không rõ của ca nào (còn ca đi làm Thiếu chấm công) — anh xem`;
    for (const { i, s, goc, id, boQua } of n.phat.sort(theoCa)) {
      const tien = Number(i.tien) || 0, hang = hangCa(i.shift);
      const v = { k: `lich:${id}`, loai: 'lich', nguon: 'phat', ...goc, tien: PHAT_HRM_CA, gc: hang ? `Thêm lịch ${hang.ten} ${hang.gio} ${dm(i.date)} — bỏ ca, web phạt ${vnd(tien)}đ` : '' };
      if (coCham(n.g, n.d, n.cs, i.shift)) { boQua('HRM có chấm công đúng ca này mà web ghi bỏ ca — anh xem lại'); continue; }
      if (s?.trang === 'co') { khop.push({ ...v, vi: 'HRM đã có phiếu phạt' }); continue; }
      if (mo) { boQua(khongRo); continue; }
      if (F > 0) { const a = Math.min(F, PHAT_HRM_CA); F -= a;
        if (a === tien) khop.push({ ...v, vi: `HRM đã tự phạt ${vnd(a)}đ` }); else boQua(`Phạt lệch: web ${vnd(tien)}đ · HRM tự phạt ${vnd(a)}đ — anh xem`);
        continue; }
      if (tien !== PHAT_HRM_CA) { boQua(`Web phạt ${vnd(tien)}đ mà HRM tự phạt ${vnd(PHAT_HRM_CA)}đ một ca — máy không thêm lịch, anh tự làm`); continue; }
      if (!hang) { boQua(`Không có hàng ca HRM cho ca "${i.shift || ''}"`); continue; }
      if (!L.nv?.[n.g]) { boQua(`không có mã ${goc.ma} trong file HRM`); continue; }
      viec.push(v);
    }
    conQuy.set(quyK(n.g, n.d, n.cs), F);
    // nhờ quản lý tìm: luôn phiếu trừ đúng số web trừ (phần 4); HRM tự phạt ca đó thì việc gỡ lịch lập ở dưới (cùng quỹ còn lại)
    for (const { i, s, goc, id, boQua } of n.tru.sort(theoCa)) {
      if (!s || s.trang === 'thieu' || !(s.tien > 0)) { boQua(s?.vi || 'Chưa tính được tiền trừ'); continue; }
      if (coCham(n.g, n.d, n.cs, i.shift)) { boQua('HRM có chấm công đúng ca này mà web ghi nghỉ — anh xem lại'); continue; }
      const v = { k: i.k, loai: 'tru', nguon: 'tru', ...goc, tien: s.tien, gc: s.gc };
      if (s.trang === 'co') khop.push({ ...v, vi: 'HRM đã có phiếu' }); else viec.push(v);
      truCo.add(id);
    }
  }
  // bù cả ca: mục "máy bỏ qua" nguồn 'ca' của dòng ca web r (gio có = mời chọn, không = lý do); daCa = khoá đã có mục
  const daCa = new Set(), khoaCa = (r) => `ca:${Number(r.r) || 0}:${Number(r.e) || 0}`;
  const buCa = (r, vi, gio = null) => { const nv = L?.nv?.[maGon(r.code)], k = khoaCa(r); daCa.add(k);
    bo.push({ k, nguon: 'ca', e: Number(r.e), ma: nv?.ma || String(r.code ?? ''), ten: nv?.ten || r.name || '', d: r.d, ca: r.ca, cs: r.cs, ...(gio ? { tien: PHAT_HRM_CA, gio } : {}), vi }); };
  // lý do máy không bù cả ca dòng r (quỹ phạt đã khớp); '' = bù được
  const lyCa = (r) => {
    const h = r.hrm, vao = hhmm(r.web?.in), ra = hhmm(r.web?.out);
    if (r.chot?.theo === 'hrm') return 'Anh đã Chốt theo HRM ca này (HRM đúng, để nguyên) — máy không bù; muốn máy bù thì bấm Hoàn tác ở dòng đó';
    if (h && !h.khongCa) {
      if (h.ps || !String(h.tg ?? '').trim()) return 'Ca phát sinh / ca không có lịch trên HRM — máy chỉ bù ca có lịch, anh xem';
      if (h.cs !== r.cs) return `HRM để ca này ở ${h.cs}, web ghi ${r.cs} — máy không bù, anh sửa tay trên HRM`;
      if (!phuCa({ ...h, tenCa: h.ten }).includes(r.ca)) return `HRM ghi "${h.ten}" mà web ghi ca ${r.ca} — máy không bù, anh sửa tay trên HRM`;
    }
    if (!vao || !ra) return `Phiếu ca web chưa có giờ ${!vao ? 'vào' : 'ra'} — máy không bù`;
    if (!(phutG(ra) > phutG(vao))) return `Giờ ra phiếu ca web ${ra} không sau giờ vào ${vao} — máy không bù, anh sửa tay trên HRM`;
    if (!hangCa(r.ca)) return `Không có hàng ca HRM cho ca "${r.ca || ''}"`;
    if (!L?.nv?.[maGon(r.code)]) return `Không có mã ${r.code} trong file HRM — ghép mã trước`;
    if (!(Number(r.r) > 0)) return 'Không rõ phiếu ca web của ca này — máy không bù';
    return '';
  };
  // ---- phần 4: quỹ phạt còn lại của người · ngày · quán (HRM phạt mà web không phạt) → gỡ lịch HRM
  for (const [kq, t0] of Object.entries(PQ || {})) {
    const [g, d, csT] = kq.split('|'), cs = csWeb(csT), F = conQuy.has(kq) ? conQuy.get(kq) : Number(t0) || 0;
    if (!ngay.has(d) || !cs || !(F > 0)) continue;
    const rs = (B?.ngay?.[d]?.rows || []).filter((r) => maGon(r.code) === g), nv = L?.nv?.[g];
    if (rs.some((r) => r.nhan?.includes('xem') || (r.cs === cs && r.nhan?.includes('kdb')))) continue;   // người anh chấm trực tiếp trên HRM / việc kế toán: máy không sửa
    const web = (r) => r.kieu === 'lam' || r.kieu === 'nghi', tai = rs.filter((r) => r.cs === cs), khac = rs.filter((r) => r.cs !== cs && web(r));
    const tron = F % PHAT_HRM_CA === 0, le = `HRM tự phạt ${vnd(F)}đ ở ${cs} ngày này (không tròn ca ${vnd(PHAT_HRM_CA)}đ) — máy không gỡ lịch, anh xem`;
    const nguoi = (r) => ({ e: Number(r?.e) || 0, ma: nv?.ma || String(r?.code ?? g), ten: nv?.ten || r?.name || '', d });
    if (!tai.some(web)) {   // đổi quán: web không có dòng nào của người đó ở quán bị phạt
      const p = khac[0] || rs.find((r) => Number(r.e) > 0), o = nguoi(p), k = `gq:${o.e}:${d.replace(/-/g, '')}:${cs}`;
      if (!(o.e > 0)) continue;   // không có người này trên web
      const boQua = (vi, x = {}) => bo.push({ k, nguon: 'gq', ...o, ca: '', cs, vi, ...x });
      // HRM có chấm công ở quán bị phạt — dòng "chỉ HRM", hoặc giờ HRM ghép sang ca web ở quán khác (rà soát cuối I4) → gỡ mọi lịch có thể gỡ cả ca đã làm
      if (tai.some((r) => r.kieu === 'hrm') || rs.some((r) => r.hrm?.cs === cs && (hhmm(r.hrm.vao) || hhmm(r.hrm.ra)))) { boQua(`HRM có chấm công ở ${cs} ngày này mà web không ghi đi làm ở đó — máy không gỡ lịch, anh xem`); continue; }
      if (!tron) { boQua(le); continue; }
      // kiểu B (web không ghi gì người này cả ngày): máy không tự gỡ — anh chọn; mục mang tiền quỹ phạt để "Máy gỡ lịch" thành việc (phần việc 7, laKieuB / viecKieuB)
      if (!khac.length) { boQua(`Web không ghi người này ngày ${dm(d)} mà HRM có lịch ở ${cs}, tự phạt ${vnd(F)}đ (Thiếu chấm công) — anh chọn Giữ phạt HRM hoặc Máy gỡ lịch`, { tien: F }); continue; }
      const ke = [...khac].sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca)).map((r) => `${r.kieu === 'lam' ? 'làm' : 'nghỉ'} ca ${r.ca} ${r.cs}`).join(', ');
      viec.push({ k, loai: 'lich', nguon: 'gq', ...o, ca: '', cs, tien: F, gc: `Gỡ lịch ở ${cs} ${dm(d)} — hôm đó ${ke}, web không phạt` });
      continue;
    }
    const ung = tai.filter((r) => r.kieu === 'nghi' && LY_GO[r.ly] && !(Number(r.nghiPhat) > 0)).sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca));
    if (!ung.length) {
      // bù cả ca: ca đi làm ở quán đó HRM không có giờ vào lẫn ra → mời Máy bù cả ca khi quỹ phạt đúng bằng số ca thiếu × 200.000đ, không thì ghi lý do
      const thieu = tai.filter((r) => r.kieu === 'lam' && !hhmm(r.hrm?.vao) && !hhmm(r.hrm?.ra) && r.hrmVi !== 'chung');
      if (thieu.length && cs !== 'LLB') {
        const ung2 = thieu.filter((r) => !r.thu?.duyet && !r.nv?.duyet), coTm = (r) => !!r.nhan?.includes('tm'), xet = ung2.filter((r) => !coTm(r)), du = F === xet.length * PHAT_HRM_CA;
        for (const r of ung2.filter(coTm)) buCa(r, 'Ca trả tiền mặt ngoài HRM — bù thì HRM trả lương ca này lần nữa, máy không bù');
        for (const r of xet) {
          // rà soát cuối 22/12: ngày người đó có hơn một ca (dòng) ở quán → không mời (tiện ích dễ bấm nhầm khối ca kia, phạt ở dòng mang phạt bị trừ hai lần)
          const mot = tai.length > 1 ? `Hôm đó người này có ${tai.length} ca ở ${cs} — máy chỉ bù ngày có đúng một ca ở quán, anh sửa tay trên HRM` : '';
          const ly = du ? lyCa(r) || mot : `HRM tự phạt ${vnd(F)}đ ở ${cs} ngày này, không khớp ${xet.length} ca thiếu chấm công (mỗi ca ${vnd(PHAT_HRM_CA)}đ — lịch dài / lịch khác?) — máy không bù, anh sửa tay trên HRM`;
          const hang = hangCa(r.ca);
          if (ly) buCa(r, ly);
          else buCa(r, `HRM có lịch mà không chấm công ca này, tự phạt ${vnd(PHAT_HRM_CA)}đ — anh chọn Máy bù cả ca (không phạt / phạt quên ${vnd(PHAT_BU_CA)}đ) hoặc xử lý như cũ`,
            { ben: 'ca', vao: hhmm(r.web?.in), ra: hhmm(r.web?.out), ca_hrm: hang.ten, tg: hang.gio });
        }
        continue;
      }
      if (tai.some((r) => r.kieu === 'lam' && !r.hrm?.vao && r.hrmVi !== 'chung')) continue;   // còn ca đi làm HRM không chấm công (Lela Box / có một giờ): báo đỏ như cũ
      const o = nguoi(tai.find((r) => Number(r.e) > 0) || rs.find((r) => Number(r.e) > 0));
      if (o.e > 0) bo.push({ k: `gq:${o.e}:${d.replace(/-/g, '')}:${cs}`, nguon: 'gq', ...o, ca: '', cs,
        vi: `HRM tự phạt ${vnd(F)}đ ở ${cs} ngày này mà web không ghi nghỉ ca nào (không phạt) — máy không biết gỡ lịch ca nào, anh xem` });
      continue;
    }
    for (const r of ung) {
      const hang = hangCa(r.ca), k = `go:${r.cover}`, nho = r.ly === 'nho_ql', o = nguoi(r);
      const boQua = (vi) => bo.push({ k, nguon: 'go', ...o, ca: r.ca, cs, vi });
      if (!r.nghiDuyet) { boQua('Dòng nghỉ chưa duyệt (Duyệt theo buổi) — duyệt xong máy mới gỡ lịch'); continue; }
      if (r.chot?.theo === 'hrm') { boQua('Anh đã Chốt theo HRM dòng này (HRM đúng, để nguyên) — máy không gỡ lịch; muốn máy gỡ thì bấm Hoàn tác ở dòng đó'); continue; }
      if (r.hrm?.vao) { boQua('HRM có chấm công đúng ca này mà web ghi nghỉ — anh xem lại'); continue; }
      if (!tron) { boQua(le); continue; }
      if (!hang) { boQua(`Không có hàng ca HRM cho ca "${r.ca || ''}"`); continue; }
      if (nho && !truCo.has(String(r.cover))) { boQua('Phiếu trừ ca nhờ quản lý tìm chưa lập được — máy không gỡ lịch (kẻo người nghỉ không bị trừ), anh xem'); continue; }
      viec.push({ k, loai: 'lich', nguon: 'go', ...o, ca: r.ca, cs, tien: PHAT_HRM_CA,
        gc: `Gỡ lịch ${hang.ten} ${dm(d)} ${cs} — nghỉ ${LY_GO[r.ly]}, ${nho ? 'web trừ bằng phiếu trừ' : 'web không phạt'}` });
    }
  }
  // ---- bù cả ca, lượt hai: ca đi làm HRM không có giờ vào lẫn ra mà không thuộc quỹ phạt ở quán đó → chỉ ghi lý do (máy chỉ bù ca HRM có lịch, tự phạt đúng quán)
  if (PQ) for (const d of ngayTuan(tu)) for (const r of B?.ngay?.[d]?.rows || []) {
    if (r.kieu !== 'lam' || hhmm(r.hrm?.vao) || hhmm(r.hrm?.ra) || ['chung', 'tm', 'ngoai', 'box', 'chua'].includes(r.hrmVi) || r.cs === 'LLB') continue;
    if (r.thu?.duyet || r.nv?.duyet || ['xem', 'kdb', 'tm'].some((x) => r.nhan?.includes(x))) continue;
    const g = maGon(r.code); if (!L?.nv?.[g] || daCa.has(khoaCa(r))) continue;
    const phat = Object.entries(PQ).map(([kq, t]) => { const [g2, d2, csT] = kq.split('|'); return { g2, d2, cs: csWeb(csT) || csT, t: Number(t) || 0 }; }).filter((x) => x.g2 === g && x.d2 === d && x.t > 0);
    const tai = phat.filter((x) => x.cs === r.cs), khac = phat.filter((x) => x.cs !== r.cs);
    buCa(r, tai.length ? `HRM tự phạt ${vnd(tai[0].t)}đ ở ${r.cs} ngày này mà còn ca khác cần xử lý — máy không rõ phạt của ca nào, không bù; anh sửa tay trên HRM`
      : khac.length ? `HRM để lịch ở ${khac.map((x) => x.cs).join(', ')}, web ghi ${r.cs} — máy không bù, anh sửa tay trên HRM`
      : r.hrm && !r.hrm.khongCa ? 'HRM có ca này mà không có giờ vào – ra, cũng không tự phạt — máy không bù, anh xem'
      : 'HRM không tự phạt ca này (chưa có lịch?) — máy chỉ bù ca HRM có lịch; anh tự thêm trên HRM');
  }
  // ---- bù giờ quên chấm công: dòng bảng lương theo ngày (B) của ca web đi làm mà dòng HRM ghép với nó có đúng một giờ.
  // Ca dài (một dòng HRM phủ nhiều ca web — các dòng web phụ mang `chung`): giờ ra = ca web có giờ ra muộn nhất, giờ vào = ca web có giờ vào sớm nhất;
  // một ca web trong nhóm thiếu giờ đó → bỏ qua cả nhóm. k / ca theo ca web lấy giờ.
  for (const d of ngayTuan(tu)) {
    const rs = B?.ngay?.[d]?.rows || [];
    for (const r of rs) {
      const h = r.hrm;
      if (r.kieu !== 'lam' || !h || h.khongCa || r.chung || r.hrmVi === 'chung' || !hhmm(h.vao) === !hhmm(h.ra)) continue;
      if (r.nhan?.includes('xem') || r.nhan?.includes('kdb')) continue;   // người anh chấm trực tiếp trên HRM / việc kế toán: máy không sửa
      const ben = hhmm(h.vao) ? 'ra' : 'vao', cu = hhmm(h.vao) || hhmm(h.ra), phu = phuCa({ ...h, tenCa: h.ten }), nv = L?.nv?.[maGon(r.code)];
      const nhomW = [r, ...rs.filter((x) => x !== r && x.chung && x.kieu === 'lam' && x.e === r.e && x.cs === r.cs && phu.includes(x.ca))].sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca));
      const gioW = (x) => hhmm(ben === 'ra' ? x.web?.out : x.web?.in), thieu = nhomW.some((x) => !gioW(x));
      const raN = (x) => { const o = phutG(gioW(x)), i = phutG(hhmm(x.web?.in)); return o + (i != null && o < i ? 1440 : 0); };
      const src = thieu ? (ben === 'ra' ? nhomW[nhomW.length - 1] : nhomW[0])
        : nhomW.reduce((a, x) => (ben === 'ra' ? raN(x) > raN(a) : phutG(gioW(x)) < phutG(gioW(a))) ? x : a);
      const gio = gioW(src), Ra = ben === 'ra' ? 'ra' : 'vào', Co = ben === 'ra' ? 'vào' : 'ra';
      const goc = { k: `gio:${src.r}:${Number(r.e)}`, nguon: 'quen', e: Number(r.e), ma: nv?.ma || String(r.code ?? ''), ten: nv?.ten || r.name || '', d, ca: src.ca, cs: r.cs };
      const boQua = (vi) => bo.push({ ...goc, vi });
      // rà soát cuối 17/12 I1: anh đã bấm ở bảng lương theo ngày rằng HRM đúng — "Chốt theo HRM" (để nguyên) hoặc Duyệt giờ lệch (giữ số HRM) → máy không bù
      // (bù giờ không Hoàn lại được); anh bấm Hoàn tác ở dòng đó thì việc bù giờ hiện lại
      if (nhomW.some((x) => x.chot?.theo === 'hrm')) { boQua('Anh đã Chốt theo HRM ca này (HRM đúng, để nguyên) — máy không bù; muốn máy bù thì bấm Hoàn tác ở dòng đó'); continue; }
      if (nhomW.some((x) => x.gio?.duyet)) { boQua('Anh đã Duyệt giờ lệch ca này (giữ số HRM) — máy không bù; muốn máy bù thì bấm Hoàn tác ở dòng đó'); continue; }
      if (nhomW.some((x) => x.nhan?.includes('tm'))) { boQua('Ca trả tiền mặt ngoài HRM — bù giờ thì HRM trả lương ca này lần nữa, máy không bù'); continue; }
      if (h.ps || !String(h.tg ?? '').trim()) { boQua('Ca phát sinh / ca không có lịch trên HRM — máy chỉ bù ca có lịch, anh xem'); continue; }
      if (h.cs !== r.cs) { boQua(`HRM để ca này ở chi nhánh ${HRM_CS[h.cs] || h.cs}, web ghi ${r.cs} — máy không bù, anh sửa chi nhánh trên HRM`); continue; }
      if (!phu.includes(r.ca)) { boQua(`HRM ghi "${h.ten}" mà web ghi ca ${r.ca} — máy không bù, anh sửa ca trên HRM`); continue; }
      if (thieu) { boQua(`Phiếu ca web chưa có giờ ${Ra} — máy không bù`); continue; }
      if (ben === 'ra' ? !(phutG(gio) > phutG(cu)) : !(phutG(gio) < phutG(cu))) {
        boQua(ben === 'ra' ? `Giờ ra phiếu ca web ${gio} không sau giờ vào HRM ${cu} — anh xem` : `Giờ vào phiếu ca web ${gio} không trước giờ ra HRM ${cu} — anh xem`); continue; }
      viec.push({ ...goc, loai: 'gio', tien: PHAT_QUEN_HRM, gio: { ben, gio, cu, ca_hrm: h.ten, tg: h.tg },
        gc: `HRM có giờ ${Co} ${cu}, thiếu giờ ${Ra} → điền ${gio} theo phiếu ca web, giữ phạt quên chấm ${Ra} ${vnd(PHAT_QUEN_HRM)}đ` });
    }
  }
  return { viec: viec.sort(xep), bo: bo.sort(xep), khop: khop.sort(xep) };
}

// 16/12 lịch sử "trước → sau" (anh Tiến: "nên có cột lịch sử để biết là hrm đã sửa gì so với chưa sửa"): số HRM của người · ngày · chi nhánh
// (trang "Lương theo ngày" của file HRM — L.ngayTien) lúc anh cho máy làm (lưu ở sổ, cột truoc) so với file HRM sau khi máy làm.
// x = việc / dòng sổ { ma, d, cs (mã cơ sở web) }. Chưa có file / file cũ → null; file không có dòng của người đó ngày đó → toàn 0.
export const TRUONG_HRM = [['cong', 'phiếu cộng'], ['tru', 'phiếu trừ'], ['phat', 'phạt'], ['gio', 'giờ'], ['luong', 'lương'], ['pc', 'phụ cấp'], ['thuc', 'thực nhận']];
export function anhHrm(ngayTien, x) {
  if (!ngayTien || !x) return null;
  const o = ngayTien[`${maGon(x.ma)}|${x.d}|${String(HRM_CS[x.cs] || x.cs || '').toLowerCase()}`] || {};
  return Object.fromEntries(TRUONG_HRM.map(([k]) => [k, Number(o[k]) || 0]));
}
// Trường đổi giữa hai lần chụp: [{ k, t (tên), a (trước), b (sau) }] — thiếu một bên thì rỗng
export const doiHrm = (a, b) => (!a || !b ? [] : TRUONG_HRM.filter(([k]) => (Number(a[k]) || 0) !== (Number(b[k]) || 0)).map(([k, t]) => ({ k, t, a: Number(a[k]) || 0, b: Number(b[k]) || 0 })));

// So danh sách việc với sổ (dòng sổ: { id, k, loai, tien, d, cs, trang, … }). V = kết quả viecTuan (dùng khop, bo).
// Trả { moi: [viec], giu: [{ ...dòng sổ, v }], xoa: [{ ...dòng sổ, hanh: 'huy' | 'cho_xoa' }] }:
//   giu  = dòng sổ trùng khoá + loại + tiền + ngày + quán với một việc; hoặc đã làm / đã thấy / LỖI mà HRM đã có đúng việc đó (máy lập rồi mới báo lỗi —
//          rà soát C2: không được xoá phiếu đúng); hoặc đã làm / lỗi của việc máy đang bỏ qua (anh quyết, không tự xoá)
//   xoa  = dòng sổ không còn đúng: còn 'cho' (máy chưa làm gì trên HRM) mà việc đã khác số / HRM đã có / máy nay bỏ qua → huỷ;
//          đã làm / đã thấy / lỗi mà việc đã khác số hoặc không còn → chờ máy xoá trên HRM
//   moi  = việc chưa có dòng sổ đúng số (dòng đang chờ xoá / xoá lỗi để nguyên, không tính).
//          Việc Chủ đã Hoàn lại (dòng chờ xoá / đã hoàn lại / xoá lỗi CÙNG SỐ) không thành việc mới — máy không tự lập lại, nút Đồng ý không gửi lại;
//          số đổi (anh sửa web, chốt lại tuần) thì là việc mới.
const ON = new Set(['cho', 'da_lam', 'da_thay', 'loi']), HOAN = new Set(['cho_xoa', 'da_hoan', 'loi_xoa']);
export const laHoan = (s) => HOAN.has(s?.trang);   // dòng sổ Chủ đã Hoàn lại (đang gỡ / đã gỡ / lỗi khi gỡ)
const ho = (k) => String(k ?? '').replace(/^bu:/, 'tru:');   // phiếu chênh cùng họ với phiếu trừ của dòng nghỉ đó
// việc ↔ dòng sổ cùng số: loại, tiền, ngày, quán (dòng sổ từ máy chủ ghi ngày ở cột `ngay` — người gọi đổi sang `d`); bù giờ: thêm cùng bên, cùng giờ điền,
// cùng giờ HRM đang có và tên ca HRM (rà soát cuối I2: người sửa tay HRM sau khi Đồng ý → máy không tìm ra ô, việc giữ chờ để anh Đồng ý lại);
// máy chủ cắt tên ca HRM còn 100 chữ (tệp 316) nên so 100 chữ đầu
const caG = (x) => String(x ?? '').slice(0, 100);
export const cungViec = (v, s) => String(v.loai ?? '') === String(s.loai ?? '') && Number(v.tien) === Number(s.tien) && v.d === s.d && v.cs === s.cs
  && (v.loai !== 'lich' || String(v.ca ?? '') === String(s.ca ?? ''))   // phần 4 (Ruling R2): việc lịch đổi ca (dòng nghỉ sửa ca) → không cùng số, máy không thêm / gỡ nhầm ca
  && (v.loai !== 'gio' || (!!v.gio && !!s.gio && v.gio.ben === s.gio.ben && v.gio.gio === s.gio.gio && v.gio.cu === s.gio.cu && caG(v.gio.ca_hrm) === caG(s.gio.ca_hrm)
    && (v.gio.ben !== 'ca' || (v.gio.vao === s.gio.vao && v.gio.ra === s.gio.ra && !!v.gio.phat === !!s.gio.phat))));   // bù cả ca: cùng giờ vào – ra, cùng có / không phạt
export function soVoiSo(viec = [], so = [], V = {}) {
  const giu = [], xoa = [], dung = new Set(), khop = V?.khop || [], bo = V?.bo || [];
  const cung = cungViec;
  const bo1 = (s, hanh) => xoa.push({ ...s, hanh: hanh || (s.trang === 'cho' ? 'huy' : 'cho_xoa') });
  for (const s of so || []) {
    if (!ON.has(s.trang)) continue;
    // bù giờ đã làm / đã thấy / lỗi: HRM không gỡ riêng một giờ được (không có Hoàn lại) → giữ nguyên, không đề nghị gỡ; việc cùng khoá
    // (giờ phiếu ca web đã đổi, file HRM chưa mới) không thành việc mới — máy đã điền giờ rồi, sai thì anh sửa tay trên HRM
    // phần 4: gỡ lịch đã làm / đã thấy / lỗi cũng giữ — file HRM mới hết phạt thì máy không đề nghị thêm lại; chỉ Hoàn lại (anh bấm) mới thêm lại
    if ((s.loai === 'gio' || laGo(s)) && s.trang !== 'cho') { const v = (viec || []).find((x) => x.k === s.k && !dung.has(x.k)); if (v) dung.add(v.k); giu.push({ ...s, v: v || bo.find((x) => x.k === s.k) || null }); continue; }
    const v = (viec || []).find((x) => x.k === s.k && !dung.has(x.k));
    if (v) { if (cung(v, s)) { giu.push({ ...s, v }); dung.add(v.k); } else bo1(s); continue; }
    const kh = khop.find((x) => x.k === s.k);
    if (kh) { if (!cung(kh, s)) bo1(s); else if (s.trang === 'cho') bo1(s, 'huy'); else giu.push({ ...s, v: kh }); continue; }
    const b = bo.find((x) => ho(x.k) === ho(s.k));
    if (b) { if (s.trang === 'cho') bo1(s, 'huy'); else giu.push({ ...s, v: b }); continue; }
    bo1(s);
  }
  const daHoan = (v) => (so || []).some((s) => HOAN.has(s.trang) && s.k === v.k && cung(v, s));
  return { moi: (viec || []).filter((v) => !dung.has(v.k) && !daHoan(v)), giu, xoa };
}

// File nạp phiếu bằng "Thêm từ Excel" của HRM: mỗi (cộng / trừ × chi nhánh) một file. rows = dòng sổ cần lập (có id). Bỏ dòng lịch.
// Cột như file Cuối tháng (fileHrm); ghi chú thêm mã sổ ở cuối để tìm đúng phiếu khi Hoàn lại và biết phiếu do máy lập.
export function fileMay(rows = []) {
  const g = new Map(), CSX = Object.keys(HRM_CS);
  for (const r of rows || []) { if (r.loai !== 'cong' && r.loai !== 'tru') continue; const k = `${r.loai}|${r.cs}`; (g.get(k) || g.set(k, { loai: r.loai, cs: r.cs, ds: [] }).get(k)).ds.push(r); }
  return [...g.values()].sort((a, b) => (a.loai === b.loai ? 0 : a.loai === 'cong' ? -1 : 1) || CSX.indexOf(a.cs) - CSX.indexOf(b.cs)).map(({ loai, cs, ds }) => {
    const c = loai === 'cong';
    return { loai, cs, ten: `Phieu-${c ? 'cong' : 'tru'}-tien--${HRM_CS[cs] || cs}--may.xlsx`, sheet: c ? 'Phiếu cộng tiền' : 'Phiếu trừ tiền', ids: ds.map((r) => Number(r.id)), n: ds.length,
      bang: [['Mã NV', 'Email NV', 'Họ tên NV', c ? 'Cộng tiền cho' : 'Trừ tiền cho', c ? 'Ngày cộng' : 'Ngày trừ', 'Kỳ lương từ ngày', 'Kỳ lương đến ngày', 'Loại giá trị', 'Giá trị', 'Ghi chú'],
        ...ds.map((r) => [String(r.ma ?? ''), r.email || '', r.ten || '', 'Ngày cụ thể', dmy(r.d), ...kyLuong(r.d), c ? 'Cộng tiền' : 'Trừ tiền', Number(r.tien), `${r.gc || ''} · ${maSo(r.id)}`.trim()])] };
  });
}

// HRM bắt buộc cột "Email NV" (thử thật 16/12: "Email NV không được để trống"); file lương HRM không có email → tiện ích đọc Danh sách nhân viên HRM
// rồi web điền vào dòng file phiếu: email + họ tên + mã như HRM ghi. nv = { mã: { ma, email, ten } } (so mã theo maGon).
// Trả { dong, thieu }: thieu = mã chưa có email hợp lệ trên HRM (mỗi mã một lần) — máy không lập file đó.
export function ganEmail(rows = [], nv = {}) {
  const m = new Map(Object.entries(nv || {}).map(([k, v]) => [maGon(k), v])), thieu = [];
  const dong = (rows || []).map((r) => {
    const x = m.get(maGon(r.ma)), email = String(x?.email ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { if (!thieu.includes(String(r.ma ?? ''))) thieu.push(String(r.ma ?? '')); return { ...r }; }
    return { ...r, ma: String(x.ma || r.ma).trim(), email, ten: String(x.ten || r.ten || '').trim() };
  });
  return { dong, thieu };
}

// Sau khi lấy file HRM mới: dòng sổ 'da_lam' / 'loi' / 'cho' nào đã thấy trên HRM → id.
//   phiếu: có phiếu cùng cộng / trừ mang mã sổ ở cuối ghi chú (chỉ máy ghi mã sổ → dòng còn "chờ" mà file đã có = máy lập rồi báo web hỏng);
//   lịch: viecTuan (trên file mới) xếp ca đó vào "HRM đã tự phạt" (khop, nguon 'phat') — dòng còn "chờ" chỉ khi máy đã thử thêm (thu_lan > 0, rà soát I4).
//   bù giờ: file có ca HRM của người · ngày · chi nhánh · tên ca đó đủ hai giờ, giờ bên đã bù = giờ việc — dòng "chờ" cũng chỉ khi máy đã thử (thu_lan > 0).
//   gỡ lịch (phần 4): phạt ngày của người · chi nhánh trong file mới ≤ số lúc anh cho làm (truoc.phat) − 200.000đ (gỡ mọi lịch ở quán: − tiền việc);
//   việc "HRM không có lịch" (co_san) thì không; dòng "chờ" chỉ khi máy đã thử.
// Dòng sổ thayMay đưa vào thayTren: việc đã làm / lỗi / chờ (như cũ) + việc gỡ lịch đã thấy / đang Hoàn lại (rà soát cuối I2 — tính vào số ca HRM đã bỏ phạt)
export const soThay = (so = []) => (so || []).filter((s) => ['da_lam', 'loi', 'cho'].includes(s.trang) || (laGo(s) && ['da_thay', 'cho_xoa', 'loi_xoa'].includes(s.trang)));
export function thayTren(L, so = [], khop = []) {
  const ma = new Map(); for (const x of L?.phieu || []) { const id = timMaSo(x.ghi); if (id != null) ma.set(id, !!x.tru); }
  const kh = new Set((khop || []).filter((x) => x.nguon === 'phat').map((x) => x.k));
  const thuong = (t) => String(t ?? '').trim().toLowerCase();
  const daBu = (s) => { const g = s.gio || {}, ben = g.ben === 'vao' ? 'vao' : 'ra', d = s.d || s.ngay;
    // bù cả ca: file có ca HRM của người · ngày · chi nhánh với giờ vào – ra đúng phiếu ca web
    if (g.ben === 'ca') return !!hhmm(g.vao) && !!hhmm(g.ra) && (L?.ca || []).some((h) => h.ma === maGon(s.ma) && h.d === d && csWeb(h.cs) === s.cs && hhmm(h.vao) === hhmm(g.vao) && hhmm(h.ra) === hhmm(g.ra));
    return !!hhmm(g.gio) && (L?.ca || []).some((h) => h.ma === maGon(s.ma) && h.d === d && csWeb(h.cs) === s.cs && hhmm(h.vao) && hhmm(h.ra)
      && thuong(h.tenCa) === thuong(g.ca_hrm) && hhmm(h[ben]) === hhmm(g.gio)); };
  // gỡ mọi lịch ở quán (gq): một việc mỗi người · ngày · quán — đã thấy khi phạt ngày đó giảm đủ tiền việc
  const daGoQ = (s) => { const t = s.truoc, a = anhHrm(L?.ngayTien, { ...s, d: s.d || s.ngay });
    return !s.co_san && !!t && !!a && Number(t.phat) > 0 && a.phat <= Number(t.phat) - (Number(s.tien) || 0); };
  // gỡ lịch một ca (go): nhiều việc cùng người · ngày · quán dùng chung số phạt (rà soát cuối I2) → chỉ nhận đúng số ca HRM đã bỏ phạt
  // (đã làm trước, chờ-đã-thử sau, lỗi sau cùng; ca đã thấy / đang Hoàn lại tính vào số đã bỏ); HRM hết phạt ngày đó → cả nhóm đã thấy
  const goThay = new Set(), nhom = new Map(), THU = { da_lam: 0, cho: 1, loi: 2 };
  for (const s of so || []) if (laGo(s) && !String(s.k).startsWith('gq:')) { const k = `${maGon(s.ma)}|${s.d || s.ngay}|${s.cs}`; (nhom.get(k) || nhom.set(k, []).get(k)).push(s); }
  for (const g of nhom.values()) {
    const t = Math.max(0, ...g.map((s) => Number(s.truoc?.phat) || 0)), a = anhHrm(L?.ngayTien, { ...g[0], d: g[0].d || g[0].ngay });
    if (!(t > 0) || !a) continue;
    const ung = g.filter((s) => !s.co_san && s.truoc && (s.trang === 'da_lam' || s.trang === 'loi' || (s.trang === 'cho' && Number(s.thu_lan) > 0)))
      .sort((x, y) => THU[x.trang] - THU[y.trang] || Number(x.id) - Number(y.id));
    const daBo = g.filter((s) => !s.co_san && ['da_thay', 'cho_xoa', 'loi_xoa'].includes(s.trang)).length;
    const n = a.phat <= 0 ? ung.length : Math.floor((t - a.phat) / PHAT_HRM_CA) - daBo;
    for (const s of ung.slice(0, Math.max(0, n))) goThay.add(Number(s.id));
  }
  return (so || []).filter((s) => (s.trang === 'da_lam' || s.trang === 'loi' || s.trang === 'cho')
    && (laGo(s) ? (String(s.k).startsWith('gq:') ? daGoQ(s) && (s.trang !== 'cho' || Number(s.thu_lan) > 0) : goThay.has(Number(s.id)))
      : s.loai === 'gio' ? daBu(s) && (s.trang !== 'cho' || Number(s.thu_lan) > 0)
      : s.loai === 'lich' ? kh.has(s.k) && (s.trang !== 'cho' || Number(s.thu_lan) > 0) : ma.has(Number(s.id)) && ma.get(Number(s.id)) === (s.loai === 'tru'))).map((s) => Number(s.id));
}

// Bảng lương theo ngày (spec ý 8): phiếu x2 / trừ / phạt của ngày thuộc tuần đang Chốt tuần do máy lo → trang không hiện ô "đồng ý lập",
// file Cuối tháng bỏ phiếu đó (Review Focus 4: tránh lập hai lần). Đầu vào như viecTuan (cùng tháng) + tuanChot (thứ Hai các tuần đang chốt,
// app_hrm_so_thang.tuan_chot) + so (dòng sổ của tháng) + khoa (tháng đã Chốt tháng trên web → máy không sửa).
// Trả Map(k phiếu web → { lop: 'cho' | 'ok' | 'do' | 'xanh', chu, giu }). giu = máy bỏ qua → trang giữ ô tích, phiếu vào file khi anh tích (anh tự lập như cũ).
const lucN = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(String(t ?? '')); return m ? `${m[3]}/${m[2]} ${m[4]}:${m[5]}` : ''; };
const khoaMay = (k) => { const [l, id] = String(k).split(':'); return l === 'x2' ? [String(k)] : l === 'tru' ? [String(k), `bu:${id}`] : l === 'phat' ? [`lich:${id}`] : []; };
function chuSo(s) {
  const lich = s.loai === 'lich', bu = String(s.k).startsWith('bu:') ? ` ${s.loai === 'cong' ? 'phiếu cộng chênh' : 'phiếu trừ thêm'} ${vnd(s.tien)}đ` : '';
  switch (s.trang) {
    case 'cho': return ['cho', lich ? 'Anh đã cho máy làm — máy sẽ thêm lịch trong lượt tới' : `Anh đã cho máy làm — máy sẽ lập${bu} trong lượt tới`];
    case 'da_lam': return ['ok', lich ? (s.co_san ? '✓ HRM có sẵn lịch ca này — máy không thêm' : `✓ Máy đã thêm lịch ${lucN(s.lam_luc)}`) : `✓ Máy đã lập${bu} trên HRM ${lucN(s.lam_luc)}`];
    case 'da_thay': return ['ok', lich ? `✓ Máy đã thêm lịch ${lucN(s.lam_luc)} · HRM đã phạt ${vnd(PHAT_HRM_CA)}đ` : `✓ Máy đã lập${bu} trên HRM ${lucN(s.lam_luc)} · đã thấy trên HRM`];
    case 'loi': return ['do', `Máy lỗi: ${s.loi || 'không rõ'} — xem dòng Máy sửa HRM`];
    case 'cho_xoa': return ['cho', `Anh đã Hoàn lại — máy sẽ ${lich ? 'gỡ lịch' : 'xoá phiếu'} trên HRM`];
    case 'da_hoan': return ['xanh', `Đã hoàn lại ${lucN(s.xoa_luc)} — ${lich && s.co_san ? 'lịch có sẵn, máy không gỡ' : `máy đã ${lich ? 'gỡ lịch' : 'xoá phiếu'} trên HRM`}, không làm lại; cần lập thì tích như cũ`, true];
    case 'loi_xoa': return ['do', `Máy lỗi khi ${lich ? 'gỡ lịch' : 'xoá phiếu'}: ${s.loi || 'không rõ'}`];
    default: return null;
  }
}
export function mayLo({ P = null, T = null, hrmLe = [], L = null, B = null, tuanChot = [], so = [], khoa = false } = {}) {
  const M = new Map(), song = (so || []).filter((s) => s.trang !== 'huy'), cuaMay = (i) => !i.tm && ['x2', 'tru', 'phat'].includes(i.loai);
  const chot = new Set(tuanChot || []), Vt = new Map();
  const viecCua = (tu) => { if (!Vt.has(tu)) Vt.set(tu, khoa || !chot.has(tu) ? null : viecTuan({ P, T, hrmLe, L, B, tu })); return Vt.get(tu); };   // việc máy làm của tuần đang chốt
  // 1. phiếu đã có dòng sổ (mọi tuần, kể cả tuần đã mở lại): chữ theo sổ — máy đã / sẽ làm trên HRM, không trả ô tích (tránh lập hai lần).
  //    Rà soát I5 / M1: dòng "chờ" mà máy sẽ không làm (tuần đã mở lại, tháng đã chốt, số liệu đã đổi) và dòng "lỗi" → trả ô tích, kẻo phiếu lọt khỏi file cuối tháng
  //    (phiếu HRM đã có thì file Cuối tháng tự bỏ như cũ).
  for (const p of P?.hrm || []) for (const i of p.items || []) {
    if (!cuaMay(i)) continue;
    const mk = khoaMay(i.k), s = song.filter((x) => mk.includes(String(x.k))).sort((a, b) => Number(b.id) - Number(a.id))[0], c = s && chuSo(s);
    if (!c) continue;
    let o = { lop: c[0], chu: c[1], giu: !!c[2] };   // đã hoàn lại: máy không làm lại → trả ô tích (anh tự lập như cũ)
    if (s.trang === 'cho') {
      const V = viecCua(s.tu), dung = !!V && V.viec.some((v) => v.k === s.k && cungViec(v, { ...s, d: s.ngay }));
      if (!dung) o = { lop: 'do', giu: true, chu: !chot.has(s.tu) ? 'Anh đã cho máy làm nhưng tuần đã mở lại — máy không lập; chốt lại tuần, hoặc tích lập như cũ'
        : khoa ? 'Tháng đã Chốt tháng — máy không sửa, anh tự lập như cũ' : 'Anh đã cho máy làm nhưng số liệu đã đổi — máy không làm; anh tích lại ở dòng Máy sửa HRM, hoặc tích lập như cũ' };
    } else if (s.trang === 'loi') o.giu = true;
    M.set(i.k, o);
  }
  // 2. phiếu chưa có dòng sổ của tuần đang chốt: máy sẽ làm / HRM đã có / máy bỏ qua
  for (const tu of tuanChot || []) {
    const ngay = new Set(ngayTuan(tu)), V = viecCua(tu);
    for (const p of P?.hrm || []) for (const i of p.items || []) {
      if (!cuaMay(i) || !ngay.has(i.date) || M.has(i.k)) continue;
      const mk = khoaMay(i.k);
      if (khoa) { M.set(i.k, { lop: 'do', chu: 'Tháng đã Chốt tháng — máy không sửa, anh tự lập như cũ', giu: true }); continue; }
      const tim = (ds) => (ds || []).find((x) => mk.includes(String(x.k)));
      const v = tim(V.viec), x = !v && tim(V.khop), b = !v && !x && tim(V.bo);
      if (v) M.set(i.k, { lop: 'cho', giu: false, chu: v.loai === 'lich' ? 'Máy sẽ thêm lịch khi anh tích ở dòng Máy sửa HRM ↓'
        : v.nguon === 'bu' ? `Máy sẽ lập ${v.loai === 'cong' ? 'phiếu cộng chênh' : 'phiếu trừ thêm'} ${vnd(v.tien)}đ khi anh tích ở dòng Máy sửa HRM ↓` : 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓' });
      else if (x) M.set(i.k, { lop: 'ok', giu: false, chu: `✓ ${x.vi}` });
      else if (b) M.set(i.k, { lop: 'do', giu: true, chu: `Máy bỏ qua: ${b.vi}` });
    }
  }
  return M;
}
